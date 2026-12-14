#!/usr/bin/env node
// Lizenzverwaltung für SoLo-Profi-Lizenzen (Weg A, Entscheidung David 13.12.2026). Läuft nur lokal bei David.
//   node tools/lizenz.js ausstellen  --stelle "Name der Stelle" --plaetze 10 --bis 2027-12-31 [--ab 2027-01-01]
//   node tools/lizenz.js verlaengern --nummer L-2027-0001 --bis 2028-12-31 [--plaetze 12]
//   node tools/lizenz.js sperren     --nummer L-2027-0001
//   node tools/lizenz.js liste
//   node tools/lizenz.js bald        [--tage 30]
// Gemeinsame Angaben (alle wahlweise):
//   --schluessel PFAD   privater Schlüssel (sonst Umgebungsvariable SOLO_LIZENZ_SCHLUESSEL, sonst ~/.solo-lizenz/privat.jwk)
//   --liste PFAD        Liste der ausgestellten Lizenzen als CSV für Excel (Standard ~/SoLo-Lizenzen/lizenzen.csv)
//   --ziel ORDNER       Ordner für die Lizenzdateien (Standard ~/SoLo-Lizenzen)
//   --sperrliste PFAD   Sperrliste der App (Standard erweiterungen/lizenz-sperrliste.json im Repository)
//   --oeffentlich PFAD  öffentlicher Schlüssel zum Gegenprüfen (Standard erweiterungen/lizenz-schluessel.json; nur für Tests ändern)
// Sicherheit: Der private Schlüssel wird nur gelesen, nie ausgegeben, nie geschrieben, nie in eine Fehlermeldung übernommen.
// Schlüssel, Liste und Lizenzdateien dürfen nicht im Projektordner liegen (Namen der Stellen gehören nicht ins Repository).
// Die Sperrliste im Repository enthält nur Lizenznummern; sie wirkt mit dem nächsten App-Update (erweiterungen/profi.js).
// Plätze werden nicht technisch gezählt (Vertrag). Bedienung: docs/LIZENZ-VERWALTUNG.md. Tests: test/test-lizenz-verwaltung.js [lizenz-verw].
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const Lizenz = require('../erweiterungen/lizenz.js');

const REPO = path.resolve(__dirname, '..');
const HOME = os.homedir();
const STANDARD = {
  schluessel: path.join(HOME, '.solo-lizenz', 'privat.jwk'),
  liste: path.join(HOME, 'SoLo-Lizenzen', 'lizenzen.csv'),
  ziel: path.join(HOME, 'SoLo-Lizenzen'),
  sperrliste: path.join(REPO, 'erweiterungen', 'lizenz-sperrliste.json'),
  oeffentlich: path.join(REPO, 'erweiterungen', 'lizenz-schluessel.json')
};
const SPALTEN = ['Nummer', 'Stelle', 'Plätze', 'Gültig ab', 'Gültig bis', 'Status', 'Ausgestellt am', 'Letzte Änderung'];
const NUMMER = /^[A-Za-z0-9][A-Za-z0-9-]{0,39}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

class Fehler extends Error {}
const pad = (n) => String(n).padStart(2, '0');
const heuteIso = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const deDatum = (iso) => { const [y, m, d] = iso.split('-'); return d + '.' + m + '.' + y; };
function isoDatum(s, name) {
  const t = String(s || '').trim();
  let iso = t;
  const m = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) iso = m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  if (!ISO.test(iso)) throw new Fehler('Bitte ' + name + ' als Datum angeben, z. B. 2027-12-31 oder 31.12.2027.');
  const [y, mo, d] = iso.split('-').map(Number), dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) throw new Fehler('Das Datum ' + t + ' gibt es nicht.');
  return iso;
}
const tageBis = (iso, heute) => Math.round((Date.parse(iso) - Date.parse(heute)) / 864e5);
const imRepo = (p) => { const r = path.resolve(p); return r === REPO || r.startsWith(REPO + path.sep); };

// ---------- CSV (Excel, deutsch: Semikolon, UTF-8 mit BOM) ----------
// Formeln abwehren: Zellen, die mit = + - @ beginnen, bekommen ein Apostroph davor (Excel zeigt sie dann als Text)
const zelle = (v) => {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const ausZelle = (s) => (/^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s);
function csvZeilen(text) {
  const zeilen = []; let z = [], f = '', q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ';') { z.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; z.push(f); f = ''; if (z.some((x) => x !== '')) zeilen.push(z); z = []; }
    else f += c;
  }
  z.push(f); if (z.some((x) => x !== '')) zeilen.push(z);
  return zeilen;
}
function listeLesen(datei) {
  if (!fs.existsSync(datei)) return [];
  const zeilen = csvZeilen(fs.readFileSync(datei, 'utf8'));
  if (!zeilen.length) return [];
  if (zeilen[0][0] !== SPALTEN[0]) throw new Fehler('Die Liste ' + datei + ' hat nicht das erwartete Format (erste Spalte „Nummer“).');
  return zeilen.slice(1).map((z) => {
    const v = (i) => ausZelle(z[i] || '').trim();
    const dat = (i) => { try { return v(i) ? isoDatum(v(i), SPALTEN[i]) : ''; } catch (e) { return v(i); } };
    return { nummer: v(0), stelle: v(1), plaetze: Number(v(2)) || 0, ab: dat(3), bis: dat(4), status: v(5) || 'aktiv', ausgestellt: dat(6), geaendert: dat(7) };
  });
}
function listeSchreiben(datei, eintraege) {
  const zeilen = [SPALTEN.map(zelle).join(';')].concat(eintraege.map((e) => [e.nummer, e.stelle, e.plaetze, e.ab && deDatum(e.ab), e.bis && deDatum(e.bis), e.status, e.ausgestellt && deDatum(e.ausgestellt), e.geaendert ? deDatum(e.geaendert) : ''].map(zelle).join(';')));
  fs.mkdirSync(path.dirname(datei), { recursive: true });
  const tmp = datei + '.neu';
  fs.writeFileSync(tmp, '﻿' + zeilen.join('\r\n') + '\r\n');
  fs.renameSync(tmp, datei);
}
// Status zum Anzeigen: gespeichert ist nur aktiv/gesperrt; abgelaufen und noch nicht gültig ergeben sich aus dem Datum
function statusHeute(e, heute) {
  if (e.status === 'gesperrt') return 'gesperrt';
  if (e.bis && heute > e.bis) return 'abgelaufen';
  if (e.ab && heute < e.ab) return 'noch nicht gültig';
  return 'aktiv';
}

// ---------- Sperrliste (im Repository, nur Nummern) ----------
function sperrlisteLesen(datei) {
  if (!fs.existsSync(datei)) return [];
  const j = JSON.parse(fs.readFileSync(datei, 'utf8'));
  return Array.isArray(j.gesperrt) ? j.gesperrt.map(String) : [];
}
function sperrlisteSchreiben(datei, nummern) {
  const j = fs.existsSync(datei) ? JSON.parse(fs.readFileSync(datei, 'utf8')) : {};
  j.hinweis = j.hinweis || 'Gesperrte Profi-Lizenzen: NUR Lizenznummern, keine Namen. Eintragen mit node tools/lizenz.js sperren --nummer … (docs/LIZENZ-VERWALTUNG.md). Wirkt mit dem nächsten App-Update.';
  j.gesperrt = Array.from(new Set(nummern)).sort();
  fs.writeFileSync(datei, JSON.stringify(j, null, 1) + '\n');
}

// ---------- Schlüssel ----------
// Nur lesen; jede Fehlermeldung ohne Inhalt der Datei (JSON-Fehler von Node zitieren sonst Teile davon)
function schluesselLesen(pfad) {
  const p = pfad || process.env.SOLO_LIZENZ_SCHLUESSEL || STANDARD.schluessel;
  if (imRepo(p)) throw new Fehler('Der private Schlüssel darf nicht im Projektordner liegen. Bitte an einen Ort außerhalb legen, z. B. ' + STANDARD.schluessel + '.');
  if (!fs.existsSync(p)) throw new Fehler('Kein privater Schlüssel gefunden (gesucht: ' + p + ').\nOhne Schlüssel kann keine Lizenz ausgestellt werden. Pfad mit --schluessel angeben oder die Umgebungsvariable SOLO_LIZENZ_SCHLUESSEL setzen. Noch keinen Schlüssel? Einmalig: node tools/lizenz-schluessel.js');
  let k;
  try { k = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { k = null; }
  if (!k || k.kty !== 'EC' || k.crv !== 'P-256' || typeof k.d !== 'string' || !k.x || !k.y) throw new Fehler('Die Datei ' + p + ' ist kein gültiger privater SoLo-Lizenzschlüssel.');
  return k;
}
function oeffentlichLesen(pfad) {
  try { const j = JSON.parse(fs.readFileSync(pfad || STANDARD.oeffentlich, 'utf8')); return j.jwk || j; } catch (e) { throw new Fehler('Öffentlicher Schlüssel nicht lesbar: ' + (pfad || STANDARD.oeffentlich)); }
}

// ---------- Lizenz signieren, gegenprüfen, Datei schreiben ----------
async function signierenUndSchreiben(daten, o) {
  const priv = schluesselLesen(o.schluessel);
  let liz;
  try { liz = await Lizenz.signiere(daten, priv); } catch (e) { throw new Fehler('Signieren fehlgeschlagen. Ist die Schlüsseldatei beschädigt?'); }
  const p = await Lizenz.pruefe(liz, oeffentlichLesen(o.oeffentlich), daten.ab);
  if (!p.gueltig) throw new Fehler('Gegenprüfung mit dem öffentlichen Schlüssel der App fehlgeschlagen (' + p.grund + '). Passt erweiterungen/lizenz-schluessel.json zum privaten Schlüssel?');
  const ziel = o.ziel || STANDARD.ziel;
  if (imRepo(ziel)) throw new Fehler('Lizenzdateien nicht im Projektordner ablegen (sie enthalten den Namen der Stelle). Bitte --ziel außerhalb angeben.');
  fs.mkdirSync(ziel, { recursive: true });
  const datei = path.join(ziel, 'SoLo-Lizenz-' + daten.id + '-bis-' + daten.bis + '.json');
  const json = JSON.stringify(liz, null, 1) + '\n';
  fs.writeFileSync(datei, json);
  return { datei, code: Lizenz.b64u.aus(Buffer.from(JSON.stringify(liz), 'utf8')), lizenz: liz };
}
const listePfad = (o) => { const p = o.liste || STANDARD.liste; if (imRepo(p)) throw new Fehler('Die Liste enthält Namen von Stellen und darf nicht im Projektordner liegen. Bitte --liste außerhalb angeben.'); return p; };

function naechsteNummer(eintraege, gesperrt, heute) {
  const jahr = heute.slice(0, 4), re = new RegExp('^L-' + jahr + '-(\\d+)$');
  let max = 0;
  for (const n of eintraege.map((e) => e.nummer).concat(gesperrt)) { const m = String(n).match(re); if (m) max = Math.max(max, Number(m[1])); }
  return 'L-' + jahr + '-' + String(max + 1).padStart(4, '0');
}
function plaetzeLesen(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 100000) throw new Fehler('Bitte --plaetze als ganze Zahl ab 1 angeben.');
  return n;
}

async function ausstellen(o) {
  const stelle = String(o.stelle || '').trim().replace(/\s+/g, ' ');
  if (!stelle || stelle.length > 200) throw new Fehler('Bitte --stelle "Name der Beratungsstelle" angeben (höchstens 200 Zeichen).');
  const heute = heuteIso();
  const ab = o.ab ? isoDatum(o.ab, '--ab') : heute;
  if (!o.bis) throw new Fehler('Bitte --bis angeben (letzter gültiger Tag), z. B. --bis 2027-12-31.');
  const bis = isoDatum(o.bis, '--bis');
  if (bis < ab) throw new Fehler('--bis liegt vor --ab.');
  const plaetze = plaetzeLesen(o.plaetze == null ? 1 : o.plaetze);
  const lp = listePfad(o), liste = listeLesen(lp);
  schluesselLesen(o.schluessel); // vor dem Vergeben der Nummer: ohne Schlüssel nichts ändern
  const nummer = naechsteNummer(liste, sperrlisteLesen(o.sperrliste || STANDARD.sperrliste), heute);
  const daten = { v: 1, id: nummer, stelle, plaetze, ab, bis, ausgestellt: heute };
  const r = await signierenUndSchreiben(daten, o);
  liste.push({ nummer, stelle, plaetze, ab, bis, status: 'aktiv', ausgestellt: heute, geaendert: '' });
  listeSchreiben(lp, liste);
  return Object.assign(r, { nummer, daten, listePfad: lp });
}

async function verlaengern(o) {
  const nummer = String(o.nummer || '').trim();
  if (!NUMMER.test(nummer)) throw new Fehler('Bitte --nummer angeben (z. B. L-2027-0001).');
  if (!o.bis) throw new Fehler('Bitte das neue Ende mit --bis angeben.');
  const bis = isoDatum(o.bis, '--bis');
  const lp = listePfad(o), liste = listeLesen(lp);
  const e = liste.find((x) => x.nummer === nummer);
  if (!e) throw new Fehler('Die Nummer ' + nummer + ' steht nicht in der Liste ' + lp + '.');
  if (e.status === 'gesperrt' || sperrlisteLesen(o.sperrliste || STANDARD.sperrliste).includes(nummer)) throw new Fehler('Die Lizenz ' + nummer + ' ist gesperrt und kann nicht verlängert werden. Bitte eine neue Lizenz ausstellen.');
  if (bis <= e.bis) throw new Fehler('Das neue Ende (' + deDatum(bis) + ') muss nach dem bisherigen Ende (' + deDatum(e.bis) + ') liegen.');
  const plaetze = o.plaetze != null ? plaetzeLesen(o.plaetze) : e.plaetze;
  const heute = heuteIso();
  const daten = { v: 1, id: nummer, stelle: e.stelle, plaetze, ab: e.ab, bis, ausgestellt: heute };
  const r = await signierenUndSchreiben(daten, o);
  e.bis = bis; e.plaetze = plaetze; e.geaendert = heute;
  listeSchreiben(lp, liste);
  return Object.assign(r, { nummer, daten, listePfad: lp });
}

function sperren(o) {
  const nummer = String(o.nummer || '').trim();
  if (!NUMMER.test(nummer)) throw new Fehler('Bitte --nummer angeben (z. B. L-2027-0001).');
  const sp = o.sperrliste || STANDARD.sperrliste;
  const alt = sperrlisteLesen(sp);
  sperrlisteSchreiben(sp, alt.concat(nummer));
  const lp = listePfad(o), liste = listeLesen(lp);
  const e = liste.find((x) => x.nummer === nummer);
  if (e) { e.status = 'gesperrt'; e.geaendert = heuteIso(); listeSchreiben(lp, liste); }
  return { nummer, schonGesperrt: alt.includes(nummer), inListe: !!e, sperrliste: sp };
}

function liste(o) {
  const heute = heuteIso();
  return listeLesen(listePfad(o)).map((e) => Object.assign({}, e, { statusHeute: statusHeute(e, heute), tageRest: e.bis ? tageBis(e.bis, heute) : null }));
}
// Läuft in den nächsten n Tagen ab (Standard 30), nur gültige (nicht gesperrt, nicht schon abgelaufen)
function bald(o) {
  const n = o.tage == null ? 30 : Number(o.tage);
  return liste(o).filter((e) => e.statusHeute === 'aktiv' && e.tageRest != null && e.tageRest >= 0 && e.tageRest <= n);
}

// ---------- Befehlszeile ----------
function argumente(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) o[k] = true; else { o[k] = v; i++; } }
    else o._.push(a);
  }
  return o;
}
const zeile = (e) => [e.nummer, e.stelle, e.plaetze + ' Plätze', deDatum(e.ab) + ' bis ' + deDatum(e.bis), e.statusHeute].join(' | ');
const HILFE = 'SoLo-Lizenzverwaltung (Anleitung: docs/LIZENZ-VERWALTUNG.md)\n' +
  '  node tools/lizenz.js ausstellen  --stelle "Name" --plaetze 10 --bis 2027-12-31 [--ab 2027-01-01]\n' +
  '  node tools/lizenz.js verlaengern --nummer L-2027-0001 --bis 2028-12-31\n' +
  '  node tools/lizenz.js sperren     --nummer L-2027-0001\n' +
  '  node tools/lizenz.js liste\n' +
  '  node tools/lizenz.js bald        [--tage 30]';
async function main(argv) {
  const o = argumente(argv), befehl = o._[0];
  const ausgabe = (r, was) => {
    console.log(was + ': ' + r.nummer + ' für „' + r.daten.stelle + '“, ' + r.daten.plaetze + ' Plätze, gültig ' + deDatum(r.daten.ab) + ' bis ' + deDatum(r.daten.bis));
    console.log('Lizenzdatei: ' + r.datei);
    console.log('Liste: ' + r.listePfad);
    console.log('Code zum Einlesen (Einstellungen > Über die App > Für Fachkräfte: Lizenz einlesen):\n' + r.code);
  };
  if (befehl === 'ausstellen') ausgabe(await ausstellen(o), 'Lizenz ausgestellt');
  else if (befehl === 'verlaengern' || befehl === 'verlängern') ausgabe(await verlaengern(o), 'Lizenz verlängert (gleiche Nummer)');
  else if (befehl === 'sperren') {
    const r = sperren(o);
    console.log((r.schonGesperrt ? 'War schon gesperrt: ' : 'Gesperrt: ') + r.nummer + (r.inListe ? '' : ' (nicht in der Liste gefunden; trotzdem in die Sperrliste eingetragen)'));
    console.log('Sperrliste: ' + r.sperrliste + '\nWirkt mit dem nächsten App-Update: Änderung committen, Pull Request, danach neu bauen.');
  } else if (befehl === 'liste') {
    const l = liste(o);
    console.log(l.length ? l.map(zeile).join('\n') : 'Noch keine Lizenzen in der Liste.');
  } else if (befehl === 'bald') {
    const l = bald(o);
    console.log(l.length ? 'Läuft in den nächsten ' + (o.tage || 30) + ' Tagen ab:\n' + l.map((e) => zeile(e) + ' | noch ' + e.tageRest + ' Tage').join('\n') : 'Keine Lizenz läuft in den nächsten ' + (o.tage || 30) + ' Tagen ab.');
  } else { console.log(HILFE); return befehl ? 1 : 0; }
  return 0;
}
if (require.main === module) {
  main(process.argv.slice(2)).then((c) => process.exit(c), (e) => {
    // Nur eigene, geprüfte Meldungen ausgeben; unbekannte Fehler ohne Inhalt (könnten Teile von Dateien enthalten)
    console.error(e instanceof Fehler ? e.message : 'Unerwarteter Fehler (' + (e && e.code ? e.code : 'ohne Code') + '). Es wurde nichts geändert, falls die Meldung vor dem Schreiben kam.');
    process.exit(1);
  });
}
module.exports = { ausstellen, verlaengern, sperren, liste, bald, listeLesen, sperrlisteLesen, csvZeilen, naechsteNummer, statusHeute, STANDARD, SPALTEN, main, Fehler };
