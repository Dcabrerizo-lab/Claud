// Kleiner Excel-Baustein (.xlsx) ohne npm-Abhängigkeit, für die Prüfpakete Sprachen (tools/sprachpakete.js, tools/sprachpakete-einlesen.js).
// Schreiben: Arbeitsmappe mit mehreren Blättern, Text als Inline-Strings, Spaltenbreiten, fixierte Kopfzeile, Filter, Auswahlliste (ja/nein).
// Lesen: Dateien, die Excel, LibreOffice, Numbers oder Google Tabellen gespeichert haben (gemeinsame Zeichenketten, Inline-Strings,
// Rich Text). Zip über Node (zlib: Deflate, CRC32; Node >= 22). Kein ZIP64, keine Verschlüsselung (für Prüfpakete nicht nötig).
'use strict';
const zlib = require('zlib');

// ---------- Zip ----------
const DOS_ZEIT = 0, DOS_DATUM = (2026 - 1980) << 9 | 12 << 5 | 1; // fester Zeitstempel: gleiche Eingabe → gleiche Datei
function zipPacken(dateien) {
  const teile = [], zentral = [];
  let pos = 0;
  for (const d of dateien) {
    const name = Buffer.from(d.name, 'utf8');
    const roh = Buffer.isBuffer(d.daten) ? d.daten : Buffer.from(d.daten, 'utf8');
    const gepackt = zlib.deflateRawSync(roh, { level: 9 });
    const crc = zlib.crc32(roh) >>> 0;
    const kopf = Buffer.alloc(30);
    kopf.writeUInt32LE(0x04034b50, 0); kopf.writeUInt16LE(20, 4); kopf.writeUInt16LE(0x0800, 6); kopf.writeUInt16LE(8, 8);
    kopf.writeUInt16LE(DOS_ZEIT, 10); kopf.writeUInt16LE(DOS_DATUM, 12); kopf.writeUInt32LE(crc, 14);
    kopf.writeUInt32LE(gepackt.length, 18); kopf.writeUInt32LE(roh.length, 22); kopf.writeUInt16LE(name.length, 26); kopf.writeUInt16LE(0, 28);
    const z = Buffer.alloc(46);
    z.writeUInt32LE(0x02014b50, 0); z.writeUInt16LE(20, 4); z.writeUInt16LE(20, 6); z.writeUInt16LE(0x0800, 8); z.writeUInt16LE(8, 10);
    z.writeUInt16LE(DOS_ZEIT, 12); z.writeUInt16LE(DOS_DATUM, 14); z.writeUInt32LE(crc, 16); z.writeUInt32LE(gepackt.length, 20);
    z.writeUInt32LE(roh.length, 24); z.writeUInt16LE(name.length, 28); z.writeUInt32LE(pos, 42);
    zentral.push(z, name);
    teile.push(kopf, name, gepackt);
    pos += 30 + name.length + gepackt.length;
  }
  const zBuf = Buffer.concat(zentral);
  const ende = Buffer.alloc(22);
  ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(dateien.length, 8); ende.writeUInt16LE(dateien.length, 10);
  ende.writeUInt32LE(zBuf.length, 12); ende.writeUInt32LE(pos, 16);
  return Buffer.concat([...teile, zBuf, ende]);
}
function zipLesen(buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Keine Zip-/Excel-Datei (Ende des Inhaltsverzeichnisses fehlt)');
  const anzahl = buf.readUInt16LE(e + 10);
  let p = buf.readUInt32LE(e + 16);
  const aus = {};
  for (let i = 0; i < anzahl; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Zip-Inhaltsverzeichnis beschädigt');
    const methode = buf.readUInt16LE(p + 10), gLaenge = buf.readUInt32LE(p + 20);
    const nL = buf.readUInt16LE(p + 28), xL = buf.readUInt16LE(p + 30), kL = buf.readUInt16LE(p + 32), lokal = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nL);
    const start = lokal + 30 + buf.readUInt16LE(lokal + 26) + buf.readUInt16LE(lokal + 28);
    const daten = buf.subarray(start, start + gLaenge);
    if (methode === 0) aus[name] = Buffer.from(daten);
    else if (methode === 8) aus[name] = zlib.inflateRawSync(daten);
    else throw new Error('Zip-Methode ' + methode + ' wird nicht unterstützt (' + name + ')');
    p += 46 + nL + xL + kL;
  }
  return aus;
}

// ---------- XML ----------
// Zeichen, die in XML 1.0 verboten sind (Steuerzeichen), fallen weg
const xml = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const entXml = (s) => s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e];
});
const spalte = (n) => { let s = ''; n++; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
const spaltenNr = (buchst) => { let n = 0; for (const c of buchst) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; };

// Formate (Index in cellXfs): 0 Standard, 1 Kopf, 2 Text umbrechend, 3 Ausfüllfeld (gelb, nicht gesperrt), 4 Text rechts-nach-links,
// 5 Titel, 6 Ausfüllfeld rechts-nach-links, 7 Text fett umbrechend
const STIL = { normal: 0, kopf: 1, text: 2, feld: 3, textRtl: 4, titel: 5, feldRtl: 6, fett: 7 };
const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>' +
  '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFD9E2F3"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="8">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1" applyProtection="1"><alignment vertical="top" wrapText="1"/><protection locked="0"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top" wrapText="1" readingOrder="2"/></xf>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1" applyProtection="1"><alignment horizontal="right" vertical="top" wrapText="1" readingOrder="2"/><protection locked="0"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

// Ein Blatt: { name, zeilen: [[zelle, …], …], breiten: [Zeichen, …], kopf: true (erste Zeile fixiert, Filter), auswahl: [{ spalte, werte: [...] }] }
// Zelle: Text, Zahl, null oder { v, s: 'feld' | 'kopf' | … }
function blattXml(b) {
  const z = b.zeilen;
  const cols = (b.breiten || []).map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('');
  const zeilen = z.map((r, ri) => '<row r="' + (ri + 1) + '">' + r.map((c, ci) => {
    if (c === null || c === undefined) return '';
    const o = typeof c === 'object' ? c : { v: c };
    const ref = spalte(ci) + (ri + 1), s = STIL[o.s || (b.kopf && ri === 0 ? 'kopf' : 'text')] || 0;
    if (o.v === null || o.v === undefined || o.v === '') return '<c r="' + ref + '" s="' + s + '"/>';
    if (typeof o.v === 'number') return '<c r="' + ref + '" s="' + s + '"><v>' + o.v + '</v></c>';
    return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xml(o.v) + '</t></is></c>';
  }).join('') + '</row>').join('');
  const breite = Math.max(1, ...z.map((r) => r.length));
  const letzte = spalte(breite - 1) + Math.max(1, z.length);
  const ansicht = '<sheetViews><sheetView workbookViewId="0"' + (b.rtl ? ' rightToLeft="1"' : '') + '>' +
    (b.kopf ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/>' : '') + '</sheetView></sheetViews>';
  const filter = b.kopf && z.length > 1 ? '<autoFilter ref="A1:' + letzte + '"/>' : '';
  const dv = (b.auswahl || []).filter(() => z.length > 1).map((a) => '<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="' +
    spalte(a.spalte) + '2:' + spalte(a.spalte) + z.length + '"><formula1>"' + xml(a.werte.join(',')) + '"</formula1></dataValidation>');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<dimension ref="A1:' + letzte + '"/>' + ansicht + '<sheetFormatPr defaultRowHeight="15"/>' + (cols ? '<cols>' + cols + '</cols>' : '') +
    '<sheetData>' + zeilen + '</sheetData>' + filter + (dv.length ? '<dataValidations count="' + dv.length + '">' + dv.join('') + '</dataValidations>' : '') +
    '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>';
}
const blattName = (n) => String(n).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
function xlsxSchreiben(blaetter, meta) {
  const m = meta || {};
  const dateien = [];
  dateien.push({ name: '[Content_Types].xml', daten: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
    blaetter.map((b, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' });
  dateien.push({ name: '_rels/.rels', daten: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' });
  dateien.push({ name: 'docProps/core.xml', daten: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">' +
    '<dc:title>' + xml(m.titel || '') + '</dc:title><dc:creator>SoLo</dc:creator></cp:coreProperties>' });
  const namen = blaetter.map((b) => blattName(b.name));
  const defNamen = blaetter.map((b, i) => b.kopf && b.zeilen.length > 1 ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' +
    xml(namen[i].replace(/'/g, "''")) + '\'!$A$1:$' + spalte(Math.max(...b.zeilen.map((r) => r.length)) - 1) + '$' + b.zeilen.length + '</definedName>' : '').join('');
  dateien.push({ name: 'xl/workbook.xml', daten: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<bookViews><workbookView activeTab="0"/></bookViews><sheets>' + namen.map((n, i) => '<sheet name="' + xml(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' +
    (defNamen ? '<definedNames>' + defNamen + '</definedNames>' : '') + '</workbook>' });
  dateien.push({ name: 'xl/_rels/workbook.xml.rels', daten: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    blaetter.map((b, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
    '<Relationship Id="rId' + (blaetter.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
  dateien.push({ name: 'xl/styles.xml', daten: STYLES });
  blaetter.forEach((b, i) => dateien.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', daten: blattXml(b) }));
  return zipPacken(dateien);
}

// ---------- Lesen ----------
// Text eines <si>/<is>-Elements: alle <t>, aber nicht die Lautschrift (<rPh>)
const textAus = (inhalt) => entXml((inhalt.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').match(/<t(?:\s[^>]*)?>[\s\S]*?<\/t>|<t(?:\s[^>]*)?\/>/g) || [])
  .map((t) => t.replace(/^<t(?:\s[^>]*)?>|<\/t>$|^<t(?:\s[^>]*)?\/>$/g, '')).join(''));
const attr = (tag, name) => { const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag); return m ? entXml(m[1]) : null; };
// Ergebnis: [{ name, zeilen: [[Text, …], …] }] (leere Zellen = '')
function xlsxLesen(buf) {
  const z = zipLesen(buf);
  const s = (n) => { const k = Object.keys(z).find((x) => x.replace(/^\//, '').toLowerCase() === n.toLowerCase()); return k ? z[k].toString('utf8') : null; };
  const wb = s('xl/workbook.xml');
  if (!wb) throw new Error('Keine Excel-Datei (xl/workbook.xml fehlt)');
  const rels = s('xl/_rels/workbook.xml.rels') || '';
  const ziel = {};
  (rels.match(/<Relationship\b[^>]*>/g) || []).forEach((r) => { ziel[attr(r, 'Id')] = attr(r, 'Target'); });
  const sst = s('xl/sharedStrings.xml');
  const geteilt = sst ? (sst.match(/<si\b[^>]*>[\s\S]*?<\/si>|<si\b[^>]*\/>/g) || []).map(textAus) : [];
  return (wb.match(/<sheet\b[^>]*>/g) || []).map((tag) => {
    const name = attr(tag, 'name'), rid = attr(tag, 'r:id');
    let t = ziel[rid] || '';
    t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '');
    const x = s(t) || '';
    const zeilen = [];
    let rNr = 0;
    (x.match(/<row\b[^>]*\/>|<row\b[^>]*>[\s\S]*?<\/row>/g) || []).forEach((row) => {
      const rr = attr(row.slice(0, row.indexOf('>') + 1), 'r');
      rNr = rr ? Number(rr) : rNr + 1;
      const zeile = [];
      let cNr = -1;
      (row.match(/<c\b[^>]*\/>|<c\b[^>]*>[\s\S]*?<\/c>/g) || []).forEach((c) => {
        const kopf = c.slice(0, c.indexOf('>') + 1), ref = attr(kopf, 'r'), typ = attr(kopf, 't');
        cNr = ref ? spaltenNr(ref.replace(/\d+$/, '')) : cNr + 1;
        let v = '';
        if (typ === 'inlineStr') { const m = /<is>([\s\S]*?)<\/is>/.exec(c); v = m ? textAus(m[1]) : ''; } else {
          const m = /<v>([\s\S]*?)<\/v>/.exec(c);
          if (m) v = typ === 's' ? (geteilt[Number(m[1])] || '') : entXml(m[1]);
          else { const is = /<is>([\s\S]*?)<\/is>/.exec(c); if (is) v = textAus(is[1]); }
        }
        zeile[cNr] = v;
      });
      for (let i = 0; i < zeile.length; i++) if (zeile[i] === undefined) zeile[i] = '';
      zeilen[rNr - 1] = zeile;
    });
    for (let i = 0; i < zeilen.length; i++) if (!zeilen[i]) zeilen[i] = [];
    return { name, zeilen };
  });
}

// CSV (Rückgabe aus Google Tabellen o. ä.): Trennzeichen ; , oder Tab automatisch, Anführungszeichen nach RFC 4180, BOM wird entfernt
function csvLesen(text) {
  const t = String(text).replace(/^﻿/, '');
  const ersteZeile = t.split(/\r?\n/)[0] || '';
  const trenn = [';', '\t', ','].sort((a, b) => ersteZeile.split(b).length - ersteZeile.split(a).length)[0];
  const zeilen = []; let zeile = [], feld = '', inQ = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inQ) { if (c === '"') { if (t[i + 1] === '"') { feld += '"'; i++; } else inQ = false; } else feld += c; continue; }
    if (c === '"') inQ = true;
    else if (c === trenn) { zeile.push(feld); feld = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      zeile.push(feld); zeilen.push(zeile); zeile = []; feld = '';
    } else feld += c;
  }
  if (feld !== '' || zeile.length) { zeile.push(feld); zeilen.push(zeile); }
  return zeilen;
}

module.exports = { xlsxSchreiben, xlsxLesen, csvLesen, zipPacken, zipLesen, spalte };
