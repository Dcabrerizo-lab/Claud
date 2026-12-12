// Auswertung des Netzmitschnitts der Android-App (tools/netz-mitschnitt.sh, Emulator mit „-tcpdump“).
//   node tools/netz-auswertung.js <ordner netz/> <mitschnitt.pcap>   → netz/bericht.md, netz/ergebnis.json; Exit 1 bei Befund oder unvollständig
//   node tools/netz-auswertung.js --selbsttest                         → prüft den pcap-Leser und die Regeln mit erzeugten Daten
//
// Entscheidung (Ergebnis):
//   „befund“        die App hat Netzverkehr: Kernel-Zähler der App-UID > 0, ein Socket der App-UID mit Ziel außerhalb des Geräts
//                   oder Android-Datenzählung der App > 0. → Job rot, Issue mit Label „pruefung-netz“.
//                   Ziele der Google-/Firebase-Diagnose (TELEMETRIE) im Mitschnitt sind nur ein Hinweis: Andere Apps des Emulator-Abbilds
//                   (z. B. Google Messages, Play-Dienste) nutzen Firebase selbst. ML Kit (gebündelt) sendet über Datatransport im
//                   App-Prozess, also unter der UID der App – das fangen die Zähler. Beleg dazu: Logcat der App „backend 'cct' is not registered“.
//                   Ausnahme „Schrift der WebView“ (Issue #275, nur Hinweis, kein Befund): Die WebView (Chromium) fragt beim Start den
//                   Schriftanbieter der Google Play-Dienste nach der Emoji-Schrift. Liegt sie dort noch nicht, laden die Play-Dienste sie von
//                   fonts.gstatic.com und rechnen den Verkehr der anfragenden App zu (Marke 0x6001). Gilt nur, wenn ALLES zutrifft:
//                   Kernel-Zähler der App bestätigt 0, kein Socket der App, die ganze Datenzählung der App trägt die Marke 0x6001,
//                   sie ist nicht größer als der Verkehr mit fonts.gstatic.com im Mitschnitt, und die Play-Dienste melden die Abfrage (FontLog).
//                   Ausnahme „IPv6-Prüfung der WebView“ (Lauf 49012663919, nur Hinweis): UDP-Socket der App zu [2001:4860:4860::8888]:443
//                   ohne ein einziges Paket (Chromium prüft so vor jeder Namensauflösung, ob IPv6 geht; Bedingungen bei IPV6_PROBE).
//   „unvollständig“ ein Beleg fehlt (keine UID-Zählung lesbar, Mitschnitt leer, ML Kit nicht ausgelöst, App nicht gestartet). → Job rot.
//   „ok“            keine Verbindung der App. Alle anderen Ziele im Mitschnitt stammen vom System des Emulators (Google Play-Dienste,
//                   Netzprüfung, Uhrzeit): Sie laufen unter anderen UIDs, deshalb bleiben die Zähler der App bei 0 (Begründung im Bericht).
'use strict';
const fs = require('fs');
const path = require('path');

// Ziele, über die Google ML Kit / Firebase / Datatransport Diagnosedaten senden (Datatransport-Backend „cct“: firebaselogging*.googleapis.com;
// vgl. docs/PLAY-DATENSICHERHEIT.md, Abschnitt 3 und 5). Tauchen sie während der App-Zeit auf, gilt das als Befund, auch wenn die UID nicht die App ist.
const TELEMETRIE = /(^|\.)(firebaselogging(-pa)?\.googleapis\.com|firebaseinstallations\.googleapis\.com|firebaseremoteconfig\.googleapis\.com|app-measurement\.com|crashlytics(reports)?\.googleapis\.com|firebase-settings\.crashlytics\.com|mlkit[a-z0-9-]*\.googleapis\.com)$/i;
// Bekannte Ziele des Emulator-Systems (nur zur Einordnung im Bericht; entscheiden tun die UID-Zähler):
const SYSTEM = [
  [/^content-autofill\.googleapis\.com$/i, 'Autofill-Vorhersagen von Google (Chromium/WebView fragt zu Formularen ab; im App-Prozess = Befund)'],
  [/^(connectivitycheck\.gstatic\.com|www\.google\.com|clients[0-9]*\.google\.com|www\.gstatic\.com)$/i, 'Android-Netzprüfung (Captive-Portal-Test des Systems, Dienst „NetworkStack“)'],
  [/(^|\.)(time\.android\.com|pool\.ntp\.org|time\.google\.com)$/i, 'Uhrzeit (NTP) des Systems'],
  [/(^|\.)(mtalk\.google\.com|android\.clients\.google\.com|android\.googleapis\.com|play\.googleapis\.com|playatoms-pa\.googleapis\.com|[a-z0-9-]+\.googleapis\.com|[a-z0-9-]+\.gstatic\.com|[a-z0-9-]+\.google\.com|[a-z0-9-]+\.gvt[0-9]\.com|dl\.google\.com|[a-z0-9-]+\.googleusercontent\.com)$/i, 'Google Play-Dienste / System von Google im Emulator-Abbild „google_apis“'],
  [/(^|\.)(android\.com|googlesyndication\.com)$/i, 'Android-System']
];

// ---------- pcap lesen (klassisches pcap, wie der Emulator es schreibt) ----------
function leseNetz(buf) {
  if (buf.length < 24) return { pakete: [], fehler: 'Datei zu kurz' };
  const m = buf.readUInt32LE(0);
  let le, nano;
  if (m === 0xa1b2c3d4) { le = true; nano = false; } else if (m === 0xa1b23c4d) { le = true; nano = true; } else if (m === 0xd4c3b2a1) { le = false; nano = false; } else if (m === 0x4d3cb2a1) { le = false; nano = true; } else return { pakete: [], fehler: 'kein klassisches pcap (Kennung ' + m.toString(16) + ')' };
  const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
  const link = u32(20) & 0x0fffffff;
  const pakete = [];
  let o = 24;
  while (o + 16 <= buf.length) {
    const ts = u32(o) + u32(o + 4) / (nano ? 1e9 : 1e6), cap = u32(o + 8);
    const d = buf.subarray(o + 16, Math.min(buf.length, o + 16 + cap));
    o += 16 + cap;
    const ip = ipAus(d, link);
    if (ip) { ip.ts = ts; pakete.push(ip); }
  }
  return { pakete, link };
}
function ipAus(d, link) {
  let off, typ;
  if (link === 1) { off = 14; typ = d.length >= 14 ? d.readUInt16BE(12) : 0; if (typ === 0x8100 && d.length >= 18) { typ = d.readUInt16BE(16); off = 18; } }
  else if (link === 101 || link === 12 || link === 228 || link === 229) { off = 0; typ = d.length && (d[0] >> 4) === 6 ? 0x86dd : 0x0800; }
  else if (link === 113) { off = 16; typ = d.length >= 16 ? d.readUInt16BE(14) : 0; }
  else if (link === 276) { off = 20; typ = d.length >= 20 ? d.readUInt16BE(0) : 0; }
  else return null;
  const b = d.subarray(off);
  let proto, src, dst, l4, ipLen = 0;
  if (typ === 0x0800 && b.length >= 20 && (b[0] >> 4) === 4) {
    const ihl = (b[0] & 15) * 4; ipLen = b.readUInt16BE(2); proto = b[9]; src = [...b.subarray(12, 16)].join('.'); dst = [...b.subarray(16, 20)].join('.'); l4 = b.subarray(ihl);
  } else if (typ === 0x86dd && b.length >= 40) {
    ipLen = 40 + b.readUInt16BE(4); proto = b[6]; src = v6(b.subarray(8, 24)); dst = v6(b.subarray(24, 40)); l4 = b.subarray(40);
  } else return null;
  const r = { proto: proto === 6 ? 'tcp' : proto === 17 ? 'udp' : proto === 1 || proto === 58 ? 'icmp' : 'ip' + proto, src, dst, sport: 0, dport: 0, ipLen };
  if ((proto === 6 || proto === 17) && l4.length >= 8) {
    r.sport = l4.readUInt16BE(0); r.dport = l4.readUInt16BE(2);
    const nutz = proto === 6 ? (l4.length >= 20 ? l4.subarray((l4[12] >> 4) * 4) : Buffer.alloc(0)) : l4.subarray(8);
    if (proto === 6) { r.syn = (l4[13] & 0x12) === 0x02; }
    r.len = nutz.length;
    if (proto === 17 && (r.dport === 53 || r.sport === 53)) r.dns = dnsAus(nutz);
    if (proto === 6 && nutz.length > 5 && nutz[0] === 0x16 && nutz[5] === 0x01) r.sni = sniAus(nutz);
    if (proto === 6 && /^(GET|POST|PUT|HEAD) /.test(nutz.subarray(0, 5).toString('latin1'))) { const h = /\r\nHost: *([^\r\n]+)/i.exec(nutz.toString('latin1')); if (h) r.host = h[1].trim(); }
  }
  return r;
}
function v6(a) { const t = []; for (let i = 0; i < 16; i += 2) t.push(((a[i] << 8) | a[i + 1]).toString(16)); return t.join(':').replace(/(^|:)0(:0)+(:|$)/, '::'); }
function dnsName(b, o, tiefe) {
  const teile = [];
  for (let n = 0; o < b.length && n < 64; n++) {
    const l = b[o];
    if (l === 0) return { name: teile.join('.'), ende: o + 1 };
    if ((l & 0xc0) === 0xc0) { if (o + 1 >= b.length || tiefe > 5) return null; const z = dnsName(b, ((l & 0x3f) << 8) | b[o + 1], tiefe + 1); if (!z) return null; teile.push(z.name); return { name: teile.filter(Boolean).join('.'), ende: o + 2 }; }
    teile.push(b.subarray(o + 1, o + 1 + l).toString('latin1')); o += 1 + l;
  }
  return null;
}
function dnsAus(b) {
  if (b.length < 12) return null;
  const antwort = (b[2] & 0x80) !== 0, qd = b.readUInt16BE(4), an = b.readUInt16BE(6);
  let o = 12; const fragen = [], ips = [];
  for (let i = 0; i < qd; i++) { const n = dnsName(b, o, 0); if (!n) return { antwort, fragen, ips }; fragen.push(n.name.toLowerCase()); o = n.ende + 4; }
  for (let i = 0; i < an && o < b.length; i++) {
    const n = dnsName(b, o, 0); if (!n || n.ende + 10 > b.length) break;
    const typ = b.readUInt16BE(n.ende), len = b.readUInt16BE(n.ende + 8), dat = b.subarray(n.ende + 10, n.ende + 10 + len);
    if (typ === 1 && len === 4) ips.push([...dat].join('.')); else if (typ === 28 && len === 16) ips.push(v6(dat));
    o = n.ende + 10 + len;
  }
  return { antwort, fragen, ips };
}
function sniAus(b) {
  try {
    let o = 5 + 4 + 2 + 32; o += 1 + b[o]; o += 2 + b.readUInt16BE(o); o += 1 + b[o];
    const ende = o + 2 + b.readUInt16BE(o); o += 2;
    while (o + 4 <= ende && o + 4 <= b.length) {
      const typ = b.readUInt16BE(o), len = b.readUInt16BE(o + 2);
      if (typ === 0) return b.subarray(o + 9, o + 9 + b.readUInt16BE(o + 7)).toString('latin1').toLowerCase();
      o += 4 + len;
    }
  } catch (e) { /* abgeschnittenes Paket */ }
  return null;
}
const SCHRIFT_MARKE = '0x6001', SCHRIFT_ZIEL = 'fonts.gstatic.com';
// Prüfung der IPv6-Erreichbarkeit der WebView (Chromium, Netz-Befund Lauf 49012663919 vom 12.12.2026). Chromium 124.0.6367.219
// (= WebView im Emulator), net/dns/host_resolver_manager.cc: Jede Namensauflösung der WebView beginnt mit StartIPv6ReachabilityCheck
// (host_resolver_manager_request_impl.cc, Zustand STATE_IPV6_REACHABILITY, auch für IP-Adressen wie den Proxy 127.0.0.1 der Netzsperre).
// Die Prüfung legt einen UDP-Socket an, ruft connect() auf kIPv6ProbeAddress = 2001:4860:4860::8888 („Google DNS address used for
// IPv6 probes“) Port 443 (GetPortForGloballyReachableCheck, Schalter UseAlternativePortForGloballyReachableCheck ab Werk aus) und liest
// nur die eigene Adresse (GetLocalAddress); gesendet wird nichts, Ergebnis 1 s zwischengespeichert. connect() bei UDP verschickt kein Paket.
// Darum nur Hinweis, wenn ALLES zutrifft: Art udp6, genau dieses Ziel, kein Paket mit dem lokalen Port im Mitschnitt, Mitschnitt vollständig
// (WLAN aus, nicht leer) und Kernel-Zähler der App bestätigt 0. Jeder TCP-Socket, jedes andere Ziel, jedes Paket bleibt Befund.
const IPV6_PROBE = { ip: '2001:4860:4860:0:0:0:0:8888', port: 443, art: 'udp6' };
// Verkehr mit fonts.gstatic.com während der App-Zeit (Bytes auf IP-Ebene, beide Richtungen; so zählt auch netstats)
function schriftVerkehr(pakete, von, bis) {
  const ips = new Set(); for (const p of pakete) if (p.dns && p.dns.antwort && p.dns.fragen[0] === SCHRIFT_ZIEL) for (const ip of p.dns.ips) ips.add(ip);
  let n = 0; for (const p of pakete) if (!p.dns && p.ts >= von && p.ts <= bis + 60 && ((ips.has(p.dst) && p.dport === 443) || (ips.has(p.src) && p.sport === 443))) n += p.ipLen || 0;
  return n;
}
const privat = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|169\.254\.|0\.|255\.|22[4-9]\.|23\d\.)/.test(ip) || /^(fe80|fc|fd|ff|::1$|::$)/i.test(ip);

// ---------- Ziele aus dem Mitschnitt ----------
function ziele(pakete, von, bis) {
  const namen = new Map(); // IP → DNS-Name
  for (const p of pakete) if (p.dns && p.dns.antwort) for (const ip of p.dns.ips) namen.set(ip, p.dns.fragen[0]);
  const z = new Map();
  const add = (schl, e) => { const a = z.get(schl); if (a) { a.pakete++; a.erstes = Math.min(a.erstes, e.ts); a.letztes = Math.max(a.letztes, e.ts); if (e.name && !a.namen.includes(e.name)) a.namen.push(e.name); } else z.set(schl, { ...e, pakete: 1, erstes: e.ts, letztes: e.ts, namen: e.name ? [e.name] : [] }); };
  for (const p of pakete) {
    if (p.dns && !p.dns.antwort) { for (const f of p.dns.fragen) add('dns ' + f, { art: 'DNS-Anfrage', ziel: f, name: f, ts: p.ts }); continue; }
    if (p.dns) continue;
    if (!privat(p.src) || privat(p.dst)) continue; // nur Pakete vom Gerät nach außen
    const name = p.sni || p.host || namen.get(p.dst) || '';
    add(p.proto + ' ' + p.dst + ':' + p.dport, { art: p.proto.toUpperCase(), ziel: p.dst + ':' + p.dport, name, ts: p.ts });
  }
  const liste = [...z.values()].map((e) => ({ ...e, phase: e.letztes < von ? 'vorher' : e.erstes > bis ? 'nachher' : 'App-Zeit' }));
  return liste.sort((a, b) => a.erstes - b.erstes);
}
function einordnen(namen) {
  for (const n of namen) { if (TELEMETRIE.test(n)) return { telemetrie: true, text: 'Diagnose-Ziel von Google/Firebase (ML Kit, Datatransport)' }; }
  for (const n of namen) for (const [re, t] of SYSTEM) if (re.test(n)) return { telemetrie: false, text: t };
  return { telemetrie: false, text: namen.length ? 'unbekannt – nicht der App zuzuordnen (UID-Zähler der App)' : 'ohne Namen – nicht der App zuzuordnen (UID-Zähler der App)' };
}

// ---------- Zähler der App-UID ----------
// Nur der Abschnitt „## ip6tables“ (zaehler() in tools/netz-mitschnitt.sh): IPv6-Zählregeln getrennt nachweisen (Ausnahme IPV6_PROBE)
function nurIp6(text) { const m = /(^|\n)## ip6tables\n([\s\S]*?)(\n## |$)/.exec(String(text || '')); return m ? m[2] : ''; }
function iptablesPakete(text, uid) {
  // Zeile der eigenen Regel: „pkts bytes target prot opt in out source destination … owner UID match <uid>“
  const r = { gefunden: 0, pakete: 0, bytes: 0 };
  for (const z of String(text || '').split('\n')) {
    if (!new RegExp('owner UID match ' + uid + '\\b').test(z)) continue;
    const m = /^\s*(\d+)\s+(\d+)/.exec(z); if (!m) continue;
    r.gefunden++; r.pakete += Number(m[1]); r.bytes += Number(m[2]);
  }
  return r;
}
function netstatsBytes(text, uid) {
  // dumpsys netstats detail: Blöcke „ident=[…] uid=<uid> set=… tag=0x0“, darunter Zeilen „st=… rb=… rp=… tb=… tp=…“
  let aktiv = false, n = 0, bytes = 0, gesehen = false;
  for (const z of String(text || '').split('\n')) {
    const u = /\buid=(-?\d+)\b.*\btag=(0x[0-9a-f]+)/i.exec(z);
    if (u) { aktiv = u[1] === String(uid) && /^0x0+$/i.test(u[2]); if (aktiv) n++; continue; }
    if (/\bst=\d+.*\brb=\d+/.test(z)) gesehen = true;
    if (!aktiv) continue;
    const m = /\brb=(\d+).*\btb=(\d+)/.exec(z); if (m) bytes += Number(m[1]) + Number(m[2]);
  }
  return { bloecke: n, bytes, lesbar: gesehen };
}
// Wie netstatsBytes, aber nur Blöcke MIT Marke (tag ≠ 0x0): Verkehr, den ein Prozess ausdrücklich markiert hat (TrafficStats).
// Liegt der ganze Verkehr einer UID unter einer Marke und der Kernel-Zähler der UID bei 0, hat ein anderer Prozess
// (z. B. Google Play-Dienste) ihn der App zugerechnet (Issue #275: Schriften für die WebView, Marke 0x6001).
function netstatsMarken(text, uid) {
  const m = new Map(); let tag = '';
  for (const z of String(text || '').split('\n')) {
    const u = /\buid=(-?\d+)\b.*\btag=(0x[0-9a-f]+)/i.exec(z);
    if (u) { tag = u[1] === String(uid) && !/^0x0+$/i.test(u[2]) ? u[2].toLowerCase() : ''; continue; }
    if (!tag) continue;
    const b = /\brb=(\d+).*\btb=(\d+)/.exec(z); if (b) m.set(tag, (m.get(tag) || 0) + Number(b[1]) + Number(b[2]));
  }
  return [...m.entries()].map(([t, bytes]) => ({ tag: t, bytes }));
}
function hexIp(h) {
  if (h.length === 8) return [6, 4, 2, 0].map((i) => parseInt(h.substr(i, 2), 16)).join('.');
  const w = []; for (let i = 0; i < 32; i += 8) { const s = h.substr(i, 8); w.push(s.substr(6, 2) + s.substr(4, 2), s.substr(2, 2) + s.substr(0, 2)); }
  const v = w.map((x) => parseInt(x, 16).toString(16)).join(':');
  const m4 = /^0:0:0:0:0:ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(v); if (m4) { const a = parseInt(m4[1], 16), b = parseInt(m4[2], 16); return [a >> 8, a & 255, b >> 8, b & 255].join('.'); }
  return v === '0:0:0:0:0:0:0:0' ? '::' : v === '0:0:0:0:0:0:0:1' ? '::1' : v;
}
function sockets(text) {
  const aussen = new Map();
  for (const z of String(text || '').split('\n')) {
    const f = z.trim().split(/\s+/);
    // Ab 12.12.2026 schreibt tools/netz-mitschnitt.sh die Art (tcp, tcp6, udp, udp6) als zweites Feld; ältere Mitschnitte ohne Art: art = ''
    const art = /^(tcp|udp)6?$/.test(f[1] || '') ? f.splice(1, 1)[0] : '';
    if (f.length < 5) continue;
    const rem = f[3], st = f[4]; const m = /^([0-9A-F]+):([0-9A-F]+)$/i.exec(rem); if (!m) continue;
    const ip = hexIp(m[1]), port = parseInt(m[2], 16);
    if (port === 0 || ip === '0.0.0.0' || ip === '::' || /^127\./.test(ip) || ip === '::1') continue;
    const lp = /:([0-9A-F]+)$/i.exec(f[2] || ''); const lport = lp ? parseInt(lp[1], 16) : 0;
    const k = ip + ':' + port; const a = aussen.get(k) || { ziel: k, ip, port, n: 0, lports: [], arten: [], zustaende: [] };
    a.n++; if (lport && !a.lports.includes(lport)) a.lports.push(lport);
    if (!a.arten.includes(art)) a.arten.push(art); if (!a.zustaende.includes(st)) a.zustaende.push(st); aussen.set(k, a);
  }
  return [...aussen.values()];
}
// Verbindungen der App im Mitschnitt: Pakete mit dem lokalen Port eines App-Sockets (Name aus TLS-SNI bzw. DNS)
// IPv6 im Mitschnitt kurz („2001:4860:4860::8888“, v6), aus /proc/net lang („2001:4860:4860:0:0:0:0:8888“, hexIp): vor dem Vergleich angleichen
function ipVoll(ip) {
  if (!ip || !ip.includes(':')) return ip;
  const [l, r] = ip.split('::'); const a = l ? l.split(':') : [], b = r !== undefined && r ? r.split(':') : [];
  const mitte = r === undefined ? [] : Array(8 - a.length - b.length).fill('0');
  return a.concat(mitte, b).map((x) => parseInt(x, 16).toString(16)).join(':');
}
function appVerbindungen(pakete, socks) {
  const namen = new Map(); for (const p of pakete) if (p.dns && p.dns.antwort) for (const ip of p.dns.ips) namen.set(ipVoll(ip), p.dns.fragen[0]);
  return socks.map((s) => {
    const r = { ziel: s.ziel, ports: s.lports, pakete: 0, bytesRaus: 0, erstes: 0, namen: [] }, sip = ipVoll(s.ip);
    for (const p of pakete) {
      const raus = ipVoll(p.dst) === sip && p.dport === s.port && s.lports.includes(p.sport);
      const rein = ipVoll(p.src) === sip && p.sport === s.port && s.lports.includes(p.dport);
      if (!raus && !rein) continue;
      r.pakete++; if (raus) r.bytesRaus += p.len || 0; if (!r.erstes) r.erstes = p.ts;
      if (p.sni && !r.namen.includes(p.sni)) r.namen.push(p.sni);
    }
    if (!r.namen.length && namen.get(sip)) r.namen.push(namen.get(sip) + ' (DNS, Adresse von mehreren Diensten genutzt)');
    return r;
  });
}

// ---------- Entscheidung ----------
function entscheide(d) {
  const gruende = [], fehlt = [];
  if (!d.installiert) fehlt.push('App wurde nicht installiert');
  if (!d.uid) fehlt.push('UID der App unbekannt');
  if (d.bedienungExit !== 0) fehlt.push('Bedienablauf unvollständig (App-Start oder ML Kit, siehe bedienung.txt)');
  const ipt = d.iptables, ns = d.netstats;
  const iptGeprueft = ipt.gefunden > 0 && d.kontrolle.pakete > 0; // Zählregeln zählen nachweislich (Kontroll-Ping von root)
  if (d.mobil === 'nein') fehlt.push('Emulator ohne Mobilfunk-Verbindung (mobil=nein): Messung nicht möglich, Lauf wiederholen');
  if (ipt.gefunden > 0 && !iptGeprueft) fehlt.push('Kontrollregel (root-Ping) hat nichts gezählt: Kernel-Zähler nicht bestätigt');
  const uidZaehlung = iptGeprueft || ns.lesbar;
  if (!uidZaehlung) fehlt.push('keine Zählung je App lesbar (iptables und netstats fehlen)');
  if (!d.pcapPakete) fehlt.push('Mitschnitt (pcap) fehlt oder ist leer');
  if (d.wlan !== 'aus') fehlt.push('WLAN war nicht aus: der Mitschnitt (nur Mobilfunk-Schnittstelle) wäre unvollständig');
  if (ipt.pakete > 0) gruende.push('Kernel-Zähler: ' + ipt.pakete + ' Pakete (' + ipt.bytes + ' Bytes) der App-UID nach außen');
  // Ausnahme „Schrift der WebView“ (Issue #275), Bedingungen siehe Kopf der Datei. SCHRIFT_MARKE ist ein Messwert, keine amtliche Angabe:
  // In fünf Läufen (47217877558, 47224784628, 47238428396, 47240796854, 47245780067) deckte sich die Zählung unter dieser Marke auf das Byte
  // und Paket mit den Verbindungen zu fonts.gstatic.com im Mitschnitt.
  const marken = d.marken || [], markenSumme = marken.reduce((x, y) => x + y.bytes, 0);
  const schrift = ns.bytes > 0 && iptGeprueft && ipt.pakete === 0 && !d.sockets.length && markenSumme === ns.bytes && marken.every((x) => x.tag === SCHRIFT_MARKE)
    && d.schriftBytes > 0 && ns.bytes <= d.schriftBytes && d.schriftAbfragen > 0;
  if (ns.bytes > 0 && !schrift) gruende.push('Android-Datenzählung: ' + ns.bytes + ' Bytes für die App');
  const probe = (s) => { const v = (d.appVerb || []).find((x) => x.ziel === s.ziel); return s.ip === IPV6_PROBE.ip && s.port === IPV6_PROBE.port && s.arten.length === 1 && s.arten[0] === IPV6_PROBE.art
    && s.lports.length > 0 && !!v && v.pakete === 0 && iptGeprueft && ipt.pakete === 0 && d.pcapPakete > 0 && d.wlan === 'aus'
    && !!d.ip6 && d.ip6.app.gefunden > 0 && d.ip6.app.pakete === 0 && d.ip6.kontrolle.pakete > 0; }; // IPv6-Zählregel der App vorhanden, durch IPv6-Kontroll-Ping bestätigt
  const proben = d.sockets.filter(probe), echteSockets = d.sockets.filter((s) => !probe(s));
  if (echteSockets.length) gruende.push('Sockets der App mit Ziel außerhalb: ' + echteSockets.map((s) => { const v = (d.appVerb || []).find((x) => x.ziel === s.ziel); return s.ziel + (v && v.namen.length ? ' (' + v.namen.join(', ') + ')' : ''); }).join(', '));
  const tele = d.ziele.filter((z) => z.phase === 'App-Zeit' && einordnen(z.namen).telemetrie);
  const hinweise = [];
  if (tele.length) hinweise.push('Diagnose-Ziele von Google/Firebase während der App-Zeit (' + (gruende.length ? 'nicht über die Sockets der App' : 'andere UID als die App, Zähler der App 0') + '): ' + tele.map((z) => z.namen.join('/') || z.ziel).join(', '));
  const markeText = (l) => l.map((x) => x.tag + ': ' + x.bytes + ' Bytes').join(', ');
  if (schrift) hinweise.push('Schrift der WebView (kein Verkehr der App): Die Google Play-Dienste haben ' + ns.bytes + ' Bytes von fonts.gstatic.com geladen und SoLo zugerechnet (Marke ' + SCHRIFT_MARKE + '). Die WebView hat beim Start Schriften (auch die Emoji-Schrift) beim Schriftanbieter der Play-Dienste angefragt (' + d.schriftAbfragen + ' Abfragen im Logcat „FontLog“). SoLo selbst hat nichts gesendet: Kernel-Zähler 0, kein Socket. In den Android-Einstellungen erscheint die Menge trotzdem unter „Datennutzung“ von SoLo (Issue #275).');
  else if (ns.bytes > 0 && ipt.pakete === 0 && iptGeprueft && !d.sockets.length && marken.length) hinweise.push('Zurechnung durch einen anderen Prozess: Der Kernel-Zähler der App steht auf 0 und die App hatte keinen Socket nach außen, die Android-Datenzählung trägt aber eine Marke (' + markeText(marken) + '). Das ist nicht als Schrift der WebView belegt (Verkehr mit fonts.gstatic.com im Mitschnitt: ' + (d.schriftBytes || 0) + ' Bytes, Abfragen im FontLog: ' + (d.schriftAbfragen || 0) + '), darum Befund.');
  if (proben.length) hinweise.push('IPv6-Prüfung der WebView (kein Verkehr der App): UDP-Socket zu ' + proben.map((s) => '[' + s.ip + ']:' + s.port + ' (lokaler Port ' + s.lports.join('/') + ', ' + s.n + ' Mal gesehen)').join(', ') + '. Chromium prüft vor jeder Namensauflösung mit connect() ohne Senden, ob IPv6 erreichbar ist (Ziel fest: Google Public DNS, Port 443). Belegt: kein Paket mit diesem Port im Mitschnitt, Kernel-Zähler der App 0.');
  const k = d.kontrollApp;
  if (k && k.pkg && k.bytes > 0) hinweise.push('Kontroll-App ' + k.pkg + ' (UID ' + k.uid + ', WebView, vor SoLo gestartet): ' + k.bytes + ' Bytes laut Android-Datenzählung' + (k.marken.length ? ' (Marke ' + markeText(k.marken) + ')' : '') + ', Kernel-Zähler ' + k.iptables.pakete + ' Pakete. Der Download entsteht also ohne SoLo.');
  return { ergebnis: gruende.length ? 'befund' : fehlt.length ? 'unvollständig' : 'ok', gruende, fehlt, hinweise };
}

function bericht(d, e) {
  const t = (s) => new Date(s * 1000).toISOString().replace('T', ' ').slice(0, 19);
  const L = [];
  L.push('# Netzmitschnitt der Android-App (Emulator)', '');
  L.push('Ergebnis: **' + (e.ergebnis === 'ok' ? 'OK – ' + (d.name || 'SoLo') + ' hat keine Verbindung aufgebaut' : e.ergebnis === 'befund' ? 'BEFUND – die App hat Netzverkehr' : 'UNVOLLSTÄNDIG – ein Beleg fehlt') + '**', '');
  for (const g of e.gruende) L.push('- Befund: ' + g);
  for (const g of e.fehlt) L.push('- Fehlt: ' + g);
  for (const g of e.hinweise) L.push('- Hinweis: ' + g);
  if (e.gruende.length || e.fehlt.length || e.hinweise.length) L.push('');
  L.push('| Beleg | Wert | Erwartet |', '|---|---|---|');
  L.push('| App-Paket / UID | ' + (d.pkg || '–') + ' / ' + (d.uid || '–') + ' | – |');
  L.push('| App-Zeit (UTC) | ' + (d.von ? t(d.von) + ' bis ' + t(d.bis) + ' (' + Math.round(d.bis - d.von) + ' s)' : '–') + ' | – |');
  L.push('| Kernel-Zähler (iptables/ip6tables, Regeln: ' + d.iptables.gefunden + ') | ' + d.iptables.pakete + ' Pakete, ' + d.iptables.bytes + ' Bytes | 0 |');
  L.push('| Kontrolle der Zählregeln (root sendet 2 Pings) | ' + d.kontrolle.pakete + ' Pakete | > 0 (Regeln zählen) |');
  L.push('| Android-Datenzählung (netstats) | ' + (d.netstats.lesbar ? d.netstats.bytes + ' Bytes' : 'nicht lesbar') + ' | 0 |');
  L.push('| davon mit Marke (von einem Prozess markiert, TrafficStats) | ' + ((d.marken || []).length ? d.marken.map((x) => x.tag + ': ' + x.bytes + ' Bytes').join(', ') : 'keine') + ' | keine |');
  if (d.kontrollApp && d.kontrollApp.pkg) { const k = d.kontrollApp; L.push('| Kontroll-App mit WebView, vor SoLo gestartet (Issue #275) | ' + k.pkg + ' / UID ' + k.uid + ': ' + k.bytes + ' Bytes laut Android-Datenzählung' + (k.marken.length ? ' (Marke ' + k.marken.map((x) => x.tag + ': ' + x.bytes).join(', ') + ')' : '') + ', Kernel-Zähler ' + k.iptables.pakete + ' Pakete, gestartet: ' + (k.gestartet ? 'ja' : 'nein') + ' | – (zeigt, ob Schriften auch ohne SoLo geladen und einer App zugerechnet werden) |'); }
  L.push('| Schriftanbieter der Play-Dienste: Abfragen der WebView (Logcat „FontLog“) / Verkehr mit fonts.gstatic.com in der App-Zeit | ' + (d.schriftAbfragen || 0) + ' / ' + (d.schriftBytes || 0) + ' Bytes | – (Play-Dienste, eigene UID; Issue #275) |');
  L.push('| Sockets der App nach außen (/proc/net, alle 0,3 s) | ' + (d.sockets.length ? d.sockets.map((s) => s.ziel + ' (' + (s.arten.filter(Boolean).join('/') || 'Art unbekannt') + ')').join(', ') : 'keine') + ' | keine (Ausnahme: IPv6-Prüfung der WebView, UDP ohne Paket) |');
  L.push('| Geplante Hintergrund-Aufgaben der App | ' + d.jobs + ' (sofort ausgeführt) | 0 |');
  L.push('| Pakete im Mitschnitt (alle Apps und System) | ' + d.pcapPakete + ' | > 0 (System des Emulators) |');
  L.push('| Autofill-Dienst des Systems / WebView | ' + (d.autofill || '–') + ' / ' + (d.webview || '–') + ' | – (Umgebung) |');
  L.push('| WLAN während der Aufzeichnung | ' + (d.wlan || '–') + ' | aus (aller Verkehr über die aufgezeichnete Mobilfunk-Schnittstelle) |');
  L.push('| Datatransport (Sendeweg von ML Kit) in der App verworfen: Logcat der App „backend \'cct\' is not registered“ | ' + d.cct + ' Mal | ≥ 1 (Ereignis verworfen statt gesendet) |');
  L.push('| ML Kit ausgelöst | ' + (d.mlkit ? 'ja: „' + d.mlkit + '“' : 'nein') + ' | ja |');
  L.push('');
  if ((d.appVerb || []).length) {
    L.push('## Verbindungen der App (über den lokalen Port der App-Sockets im Mitschnitt gefunden)', '');
    L.push('| Zeit (UTC) | Ziel | Name (TLS-SNI) | Pakete | Bytes vom Gerät (Nutzdaten) | Einordnung |', '|---|---|---|---|---|---|');
    for (const v of d.appVerb) L.push('| ' + (v.erstes ? t(v.erstes).slice(11) : '–') + ' | ' + v.ziel + ' | ' + (v.namen.join(', ') || '–') + ' | ' + v.pakete + ' | ' + v.bytesRaus + ' | ' + einordnen(v.namen.map((n) => n.split(' ')[0])).text + ' |');
    L.push('');
  }
  L.push('## Alle Ziele im Mitschnitt', '');
  L.push('Der Mitschnitt enthält den Verkehr des ganzen Emulators. Zugeordnet zur App wird nur über die UID-Zähler oben.');
  L.push('Ziele, die nicht zur App gehören, laufen unter anderen UIDs (System, Google Play-Dienste): Hätte die App sie aufgerufen, stünden die Zähler der App nicht bei 0.');
  L.push('Diagnose-Ziele von Google/Firebase sind markiert: Sie stammen von anderen Apps des Emulator-Abbilds (eigene UID); ML Kit sendet, wenn überhaupt, aus dem App-Prozess.', '');
  if (!d.ziele.length) L.push('(keine)');
  else {
    L.push('| Zeit (UTC) | Phase | Art | Ziel | Name | Pakete | Einordnung |', '|---|---|---|---|---|---|---|');
    for (const z of d.ziele) L.push('| ' + t(z.erstes).slice(11) + ' | ' + z.phase + ' | ' + z.art + ' | ' + z.ziel + ' | ' + (z.namen.join(', ') || '–') + ' | ' + z.pakete + ' | ' + einordnen(z.namen).text + ' |');
  }
  L.push('', 'Rohdaten im Artefakt: `netz-mitschnitt.pcap` (mit Wireshark lesbar), `iptables-*.txt`, `netstats-*.txt`, `sockets.txt`, `jobs.txt`, `bedienung.txt`, Bildschirmfotos.');
  return L.join('\n') + '\n';
}

function auswerten(ordner, pcapDatei) {
  const lies = (f) => { try { return fs.readFileSync(path.join(ordner, f), 'utf8'); } catch (e) { return ''; } };
  const ab = {}; for (const z of lies('ablauf.txt').split('\n')) { const m = /^([a-z_]+)=(.*)$/.exec(z.trim()); if (m) ab[m[1]] = m[2]; }
  const uid = ab.uid || '';
  let pcap = { pakete: [] };
  try { pcap = leseNetz(fs.readFileSync(pcapDatei)); } catch (e) { pcap = { pakete: [], fehler: e.message }; }
  const von = Number(ab.app_start) || 0, bis = Number(ab.app_ende) || 0;
  const bed = lies('bedienung.txt'), ml = /ML Kit erkannte: (.*)/.exec(bed);
  const nsV = netstatsBytes(lies('netstats-vorher.txt'), uid), nsN = netstatsBytes(lies('netstats-nachher.txt'), uid);
  const d = {
    // Paket und Variante aus tools/netz-mitschnitt.sh (APP_PKG/VARIANTE; SoLo Pflege & Rente: com.Sozialleistungslotse.pflege.test)
    pkg: ab.paket || 'com.Sozialleistungslotse.test', name: ab.variante === 'pflege' ? 'SoLo Pflege & Rente' : 'SoLo', uid, von, bis: bis || von,
    installiert: ab.installiert === 'ja', bedienungExit: ab.bedienung_exit === undefined ? -1 : Number(ab.bedienung_exit),
    iptables: iptablesPakete(lies('iptables-nachher.txt'), uid), kontrolle: iptablesPakete(lies('iptables-nachher.txt'), '0'),
    ip6: { app: iptablesPakete(nurIp6(lies('iptables-nachher.txt')), uid), kontrolle: iptablesPakete(nurIp6(lies('iptables-nachher.txt')), '0') },
    netstats: { lesbar: nsN.lesbar, bytes: Math.max(0, nsN.bytes - nsV.bytes) },
    marken: (() => { const v = new Map(netstatsMarken(lies('netstats-vorher.txt'), uid).map((x) => [x.tag, x.bytes])); return netstatsMarken(lies('netstats-nachher.txt'), uid).map((x) => ({ tag: x.tag, bytes: x.bytes - (v.get(x.tag) || 0) })).filter((x) => x.bytes > 0); })(),
    kontrollApp: (() => {
      const k = ab.kontrolle_paket, ku = ab.kontrolle_uid; if (!k || !ku) return null;
      const v = lies('netstats-kontrolle-vorher.txt'), n = lies('netstats-kontrolle.txt');
      const mv = new Map(netstatsMarken(v, ku).map((x) => [x.tag, x.bytes]));
      return { pkg: k, uid: ku, gestartet: !!ab.kontrolle_pid, bytes: Math.max(0, netstatsBytes(n, ku).bytes - netstatsBytes(v, ku).bytes), marken: netstatsMarken(n, ku).map((x) => ({ tag: x.tag, bytes: x.bytes - (mv.get(x.tag) || 0) })).filter((x) => x.bytes > 0), iptables: iptablesPakete(lies('iptables-nachher.txt'), ku) };
    })(),
    sockets: sockets(lies('sockets.txt')),
    jobs: Number(ab.jobs || 0), wlan: ab.wlan || '', mobil: ab.mobil || '', autofill: ab.autofill_dienst || '', webview: ab.webview || '',
    cct: (() => { const pids = String(ab.pids || '').split(/[ ,]+/).filter(Boolean); return lies('logcat-auszug.txt').split('\n').filter((z) => /backend 'cct' is not registered/.test(z) && pids.some((p) => new RegExp('^\\S+\\s+\\S+\\s+' + p + '\\s').test(z))).length; })(), mlkit: ml && /Bescheid|Jobcenter|Betrag/i.test(ml[1]) ? ml[1].trim().replace(/\|/g, '/').slice(0, 80) : '',
    pcapPakete: pcap.pakete.length, pcapFehler: pcap.fehler || ''
  };
  d.ziele = ziele(pcap.pakete, von, bis || von);
  d.schriftBytes = schriftVerkehr(pcap.pakete, von, bis || von);
  // Abfragen in der Form der WebView (Chromium AndroidFontLookupImpl.createFontQuery: „name=…&weight=…&besteffort=false“) im Logcat der Play-Dienste
  // Nur Abfragen in der App-Zeit (Logcat-Zeit ohne Jahr, Emulator läuft in UTC; Jahr aus dem App-Start).
  const jahr = new Date((von || 0) * 1000).getUTCFullYear();
  d.schriftAbfragen = lies('logcat-schrift.txt').split('\n').filter((z) => {
    if (!/FontLog\s*: Received query name=[^,]*&besteffort=false/.test(z)) return false;
    const m = /^(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)/.exec(z); if (!m) return false;
    const ts = Date.UTC(jahr, m[1] - 1, +m[2], +m[3], +m[4], +m[5]) / 1000;
    return ts >= von - 2 && ts <= (bis || von) + 2;
  }).length;
  d.appVerb = appVerbindungen(pcap.pakete, d.sockets);
  const e = entscheide(d);
  if (d.pcapFehler) e.fehlt.push('pcap: ' + d.pcapFehler);
  return { d, e, text: bericht(d, e) };
}

// ---------- Selbsttest mit erzeugten Daten ----------
function selbsttest() {
  let f = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) f++; };
  const eth = (typ, ip) => Buffer.concat([Buffer.alloc(12), Buffer.from([typ >> 8, typ & 255]), ip]);
  const ip4 = (src, dst, proto, l4) => { const h = Buffer.alloc(20); h[0] = 0x45; h.writeUInt16BE(20 + l4.length, 2); h[8] = 64; h[9] = proto; src.split('.').forEach((x, i) => { h[12 + i] = +x; }); dst.split('.').forEach((x, i) => { h[16 + i] = +x; }); return Buffer.concat([h, l4]); };
  const udp = (sp, dp, nutz) => { const h = Buffer.alloc(8); h.writeUInt16BE(sp, 0); h.writeUInt16BE(dp, 2); h.writeUInt16BE(8 + nutz.length, 4); return Buffer.concat([h, nutz]); };
  const tcp = (sp, dp, flags, nutz) => { const h = Buffer.alloc(20); h.writeUInt16BE(sp, 0); h.writeUInt16BE(dp, 2); h[12] = 0x50; h[13] = flags; return Buffer.concat([h, nutz]); };
  const qname = (n) => Buffer.concat([...n.split('.').map((l) => Buffer.concat([Buffer.from([l.length]), Buffer.from(l)])), Buffer.from([0])]);
  const dnsQ = (n) => Buffer.concat([Buffer.from([0x12, 0x34, 0x01, 0, 0, 1, 0, 0, 0, 0, 0, 0]), qname(n), Buffer.from([0, 1, 0, 1])]);
  const dnsA = (n, ip) => Buffer.concat([Buffer.from([0x12, 0x34, 0x81, 0x80, 0, 1, 0, 1, 0, 0, 0, 0]), qname(n), Buffer.from([0, 1, 0, 1, 0xc0, 12, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4]), Buffer.from(ip.split('.').map(Number))]);
  const hello = (sni) => { const name = Buffer.from(sni); const ext = Buffer.concat([Buffer.from([0, 0]), u16(name.length + 5), u16(name.length + 3), Buffer.from([0]), u16(name.length), name]);
    const body = Buffer.concat([Buffer.from([3, 3]), Buffer.alloc(32), Buffer.from([0]), u16(2), Buffer.from([0x13, 0x01]), Buffer.from([1, 0]), u16(ext.length), ext]);
    const hs = Buffer.concat([Buffer.from([1, 0, body.length >> 8, body.length & 255]), body]); return Buffer.concat([Buffer.from([0x16, 3, 1]), u16(hs.length), hs]); };
  function u16(n) { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; }
  const G = '10.0.2.15';
  const pkts = [
    [100, eth(0x0800, ip4(G, '10.0.2.3', 17, udp(40000, 53, dnsQ('connectivitycheck.gstatic.com'))))],
    [100.1, eth(0x0800, ip4('10.0.2.3', G, 17, udp(53, 40000, dnsA('connectivitycheck.gstatic.com', '142.250.1.1'))))],
    [100.2, eth(0x0800, ip4(G, '142.250.1.1', 6, tcp(50000, 80, 0x02, Buffer.alloc(0))))],
    [205, eth(0x0800, ip4(G, '10.0.2.3', 17, udp(40001, 53, dnsQ('firebaselogging-pa.googleapis.com'))))],
    [206, eth(0x0800, ip4(G, '172.217.2.2', 6, tcp(50001, 443, 0x18, hello('firebaselogging-pa.googleapis.com'))))]
  ];
  const kopf = Buffer.alloc(24); kopf.writeUInt32LE(0xa1b2c3d4, 0); kopf.writeUInt16LE(2, 4); kopf.writeUInt16LE(4, 6); kopf.writeUInt32LE(65535, 16); kopf.writeUInt32LE(1, 20);
  const pcap = Buffer.concat([kopf, ...pkts.map(([ts, d]) => { const h = Buffer.alloc(16); h.writeUInt32LE(Math.floor(ts), 0); h.writeUInt32LE(Math.round((ts % 1) * 1e6), 4); h.writeUInt32LE(d.length, 8); h.writeUInt32LE(d.length, 12); return Buffer.concat([h, d]); })]);
  const r = leseNetz(pcap);
  ok('pcap: 5 Pakete gelesen', r.pakete.length === 5, r);
  ok('DNS-Anfrage erkannt', r.pakete[0].dns && r.pakete[0].dns.fragen[0] === 'connectivitycheck.gstatic.com', r.pakete[0]);
  ok('DNS-Antwort mit IP', r.pakete[1].dns && r.pakete[1].dns.ips[0] === '142.250.1.1', r.pakete[1]);
  ok('TLS-SNI erkannt', r.pakete[4].sni === 'firebaselogging-pa.googleapis.com', r.pakete[4]);
  const z = ziele(r.pakete, 200, 300);
  const cc = z.find((x) => x.ziel === '142.250.1.1:80');
  ok('Ziel bekommt DNS-Namen und Phase „vorher“', cc && cc.namen[0] === 'connectivitycheck.gstatic.com' && cc.phase === 'vorher', z);
  ok('System-Ziel eingeordnet', /Netzprüfung/.test(einordnen(cc.namen).text));
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'netz-'));
  const schreib = (n, s) => fs.writeFileSync(path.join(tmp, n), s);
  schreib('logcat-auszug.txt', '12-03 17:05:28.698  2802  4405 W TransportRuntime: Transport backend \'cct\' is not registered\n12-03 17:05:28.698  2900  4405 W TransportRuntime: Transport backend \'cct\' is not registered\n');
  const lies0 = () => 'pids=2802 3000\ninstalliert=ja\nwlan=aus\nuid=10190\napp_start=200\nbedienung_exit=0\njobs=0\napp_ende=300\n';
  schreib('ablauf.txt', lies0());
  schreib('bedienung.txt', '      ML Kit erkannte: Bescheid Jobcenter | Betrag 123,45 EUR\n');
  schreib('iptables-nachher.txt', '## iptables\n       0        0            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 10190\n       2      168            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 0\n## ip6tables\n       0        0            all      *      !lo     ::/0                 ::/0                 owner UID match 10190\n');
  schreib('netstats-vorher.txt', 'UID stats:\n  ident=[{type=WIFI}] uid=10190 set=DEFAULT tag=0x0\n    NetworkStatsHistory: bucketDuration=7200\n      st=1 rb=0 rp=0 tb=0 tp=0 op=0\n  ident=[{type=WIFI}] uid=10050 set=DEFAULT tag=0x0\n      st=1 rb=500 rp=3 tb=20 tp=1 op=0\n');
  schreib('netstats-nachher.txt', 'UID stats:\n  ident=[{type=WIFI}] uid=10190 set=DEFAULT tag=0x0\n      st=1 rb=0 rp=0 tb=0 tp=0 op=0\n  ident=[{type=WIFI}] uid=10050 set=DEFAULT tag=0x0\n      st=1 rb=900 rp=3 tb=20 tp=1 op=0\n');
  schreib('sockets.txt', '1.0 0: 0100007F:1F90 00000000:0000 0A 00000000:00000000 00:00000000 00000000 10190\n');
  fs.writeFileSync(path.join(tmp, 'a.pcap'), pcap.subarray(0, 24 + 3 * 16 + pkts.slice(0, 3).reduce((s, x) => s + x[1].length, 0)));
  let a = auswerten(tmp, path.join(tmp, 'a.pcap'));
  ok('ohne App-Verkehr: ok', a.e.ergebnis === 'ok', a.e);
  fs.writeFileSync(path.join(tmp, 'b.pcap'), pcap);
  a = auswerten(tmp, path.join(tmp, 'b.pcap'));
  ok('Diagnose-Ziel während der App-Zeit: nur Hinweis (andere UID), Ergebnis ok', a.e.ergebnis === 'ok' && /firebaselogging/.test(a.e.hinweise.join()), a.e);
  schreib('iptables-nachher.txt', '      12     3000            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 10190\n       2      168            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 0\n');
  schreib('sockets.txt', '1.0 3: 0F02000A:C350 0202D9AC:01BB 01 00000000:00000000 00:00000000 00000000 10190\n');
  a = auswerten(tmp, path.join(tmp, 'a.pcap'));
  ok('Kernel-Zähler > 0: Befund', a.e.ergebnis === 'befund' && /12 Pakete/.test(a.e.gruende.join()), a.e);
  ok('Socket nach außen erkannt (172.217.2.2:443)', a.d.sockets.some((s) => s.ziel === '172.217.2.2:443'), a.d.sockets);
  ok('Verbindung der App mit lokalem Port 50000 aufgeführt', a.d.appVerb.length === 1 && a.d.appVerb[0].ports[0] === 50000, a.d.appVerb);
  schreib('iptables-nachher.txt', ''); schreib('netstats-nachher.txt', ''); schreib('sockets.txt', '');
  a = auswerten(tmp, path.join(tmp, 'a.pcap'));
  ok('ohne UID-Zählung: unvollständig', a.e.ergebnis === 'unvollständig', a.e);
  schreib('netstats-nachher.txt', '  ident=[{type=WIFI}] uid=10190 set=FOREGROUND tag=0x0\n      st=1 rb=40 rp=1 tb=60 tp=1 op=0\n');
  a = auswerten(tmp, path.join(tmp, 'a.pcap'));
  ok('netstats > 0: Befund', a.e.ergebnis === 'befund' && /100 Bytes/.test(a.e.gruende.join()), a.e);
  ok('Logcat: verworfene Datatransport-Ereignisse der App gezählt (nur App-Prozess)', a.d.cct === 1, a.d.cct);
  ok('Bericht enthält Tabelle der Ziele', /connectivitycheck\.gstatic\.com/.test(a.text));
  // Ausnahme „Schrift der WebView“ (#275): Marke 0x6001, Kernel-Zähler 0, kein Socket, Verkehr mit fonts.gstatic.com, FontLog
  const kern0 = '       0        0            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 10190\n       2      168            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 0\n';
  const ns = (tag, rb) => '  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0x0\n      st=1 rb=' + rb + ' rp=1 tb=0 tp=0 op=0\nUID tag stats:\n  ident=[{type=0}] uid=10190 set=FOREGROUND tag=' + tag + '\n      st=1 rb=' + rb + ' rp=1 tb=0 tp=0 op=0\n';
  const sPkts = [[210, eth(0x0800, ip4('10.0.2.3', G, 17, udp(53, 40002, dnsA('fonts.gstatic.com', '142.250.9.9'))))], [211, eth(0x0800, ip4('142.250.9.9', G, 17, udp(443, 40003, Buffer.alloc(972))))]];
  const sPcap = Buffer.concat([kopf, ...pkts.slice(0, 3).concat(sPkts).map(([ts, d]) => { const h = Buffer.alloc(16); h.writeUInt32LE(Math.floor(ts), 0); h.writeUInt32LE(Math.round((ts % 1) * 1e6), 4); h.writeUInt32LE(d.length, 8); h.writeUInt32LE(d.length, 12); return Buffer.concat([h, d]); })]);
  fs.writeFileSync(path.join(tmp, 's.pcap'), sPcap);
  const fontlog = '01-01 00:04:00.239  1172  2226 I FontLog : Received query name=Noto Color Emoji Compat&weight=400&besteffort=false, URI content://com.google.android.gms.fonts [CONTEXT service_id=132 ]\n';
  schreib('iptables-nachher.txt', kern0); schreib('sockets.txt', ''); schreib('netstats-nachher.txt', ns('0x6001', 1000)); schreib('logcat-schrift.txt', fontlog);
  a = auswerten(tmp, path.join(tmp, 's.pcap'));
  ok('Schrift der WebView (Marke 0x6001, fonts.gstatic.com, FontLog): ok mit Hinweis', a.e.ergebnis === 'ok' && /Schrift der WebView/.test(a.e.hinweise.join()) && a.d.schriftBytes === 1000, [a.e, a.d.schriftBytes]);
  schreib('netstats-nachher.txt', ns('0x6001', 1001));
  ok('Schrift: mehr zugerechnet als Verkehr mit fonts.gstatic.com: Befund', auswerten(tmp, path.join(tmp, 's.pcap')).e.ergebnis === 'befund');
  schreib('netstats-nachher.txt', ns('0x1234', 1000));
  ok('Schrift: andere Marke: Befund', auswerten(tmp, path.join(tmp, 's.pcap')).e.ergebnis === 'befund');
  schreib('netstats-nachher.txt', ns('0x6001', 1000)); schreib('logcat-schrift.txt', '');
  ok('Schrift: ohne FontLog-Abfrage: Befund', auswerten(tmp, path.join(tmp, 's.pcap')).e.ergebnis === 'befund');
  schreib('logcat-schrift.txt', fontlog.replace('00:04:00', '00:09:00'));
  ok('Schrift: FontLog-Abfrage außerhalb der App-Zeit: Befund', auswerten(tmp, path.join(tmp, 's.pcap')).e.ergebnis === 'befund');
  schreib('logcat-schrift.txt', fontlog);
  ok('Schrift: ohne Verkehr mit fonts.gstatic.com im Mitschnitt: Befund', auswerten(tmp, path.join(tmp, 'a.pcap')).e.ergebnis === 'befund');
  schreib('netstats-nachher.txt', '  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0x0\n      st=1 rb=1000 rp=1 tb=0 tp=0 op=0\n');
  ok('Schrift: Datenzählung ohne Marke: Befund', auswerten(tmp, path.join(tmp, 's.pcap')).e.ergebnis === 'befund');
  // Eigener Verkehr von SoLo bleibt ein Befund, auch wenn zugleich alle Zeichen der Schrift-Ausnahme vorliegen (unabhängige Prüfung 05.12.2026)
  const befundMit = (re) => { const x = auswerten(tmp, path.join(tmp, 's.pcap')).e; return x.ergebnis === 'befund' && re.test(x.gruende.join()) && !/Schrift der WebView \(kein Verkehr/.test(x.hinweise.join()); };
  schreib('netstats-nachher.txt', ns('0x6001', 1000));
  schreib('iptables-nachher.txt', kern0.replace('       0        0', '       3      180'));
  ok('Schrift-Zeichen, aber Kernel-Zähler der App > 0: Befund', befundMit(/Kernel-Zähler: 3 Pakete/) && befundMit(/Android-Datenzählung/));
  schreib('iptables-nachher.txt', kern0); schreib('sockets.txt', '1.0 3: 0F02000A:C350 0202D9AC:01BB 01 00000000:00000000 00:00000000 00000000 10190\n');
  ok('Schrift-Zeichen, aber Socket der App nach außen: Befund', befundMit(/Sockets der App/) && befundMit(/Android-Datenzählung/));
  schreib('sockets.txt', '');
  schreib('netstats-nachher.txt', '  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0x0\n      st=1 rb=1000 rp=1 tb=0 tp=0 op=0\nUID tag stats:\n  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0x6001\n      st=1 rb=600 rp=1 tb=0 tp=0 op=0\n');
  ok('Schrift: nur ein Teil der Datenzählung trägt die Marke (Rest eigener Verkehr): Befund', befundMit(/Android-Datenzählung: 1000 Bytes/));
  schreib('netstats-nachher.txt', '  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0x0\n      st=1 rb=1000 rp=1 tb=0 tp=0 op=0\nUID tag stats:\n  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0x6001\n      st=1 rb=600 rp=1 tb=0 tp=0 op=0\n  ident=[{type=0}] uid=10190 set=FOREGROUND tag=0xffffff01\n      st=1 rb=400 rp=1 tb=0 tp=0 op=0\n');
  ok('Schrift: zweite Marke neben 0x6001 (z. B. Download-Dienst): Befund', befundMit(/Android-Datenzählung: 1000 Bytes/));
  schreib('netstats-nachher.txt', ns('0x6001', 1000));
  schreib('iptables-nachher.txt', kern0.replace('       2      168', '       0        0'));
  ok('Schrift-Zeichen, aber Zählregeln nicht bestätigt (Kontroll-Ping 0): Befund', befundMit(/Android-Datenzählung/));
  schreib('iptables-nachher.txt', '');
  ok('Schrift-Zeichen, aber kein Kernel-Zähler vorhanden: Befund', befundMit(/Android-Datenzählung/));
  schreib('iptables-nachher.txt', kern0); schreib('logcat-schrift.txt', fontlog.replace('Received query name=Noto Color Emoji Compat&weight=400&besteffort=false', 'Download finished for https://fonts.gstatic.com/s/a/x.ttf'));
  ok('Schrift: FontLog ohne Abfrage in der Form der WebView: Befund', befundMit(/Android-Datenzählung/));
  schreib('logcat-schrift.txt', fontlog);
  ok('Schrift: Ausgangslage danach wieder ok mit Hinweis', (() => { const x = auswerten(tmp, path.join(tmp, 's.pcap')).e; return x.ergebnis === 'ok' && /Schrift der WebView/.test(x.hinweise.join()); })());
  // Ausnahme „IPv6-Prüfung der WebView“ (Lauf 49012663919): UDP-connect() ohne Paket zu [2001:4860:4860::8888]:443
  const kern6 = '## iptables\n' + kern0 + '## ip6tables\n' + kern0; // IPv4- und IPv6-Zählregeln mit Kontrolle
  const probeZeile = (art, ziel) => '250.1 ' + art + ' 1604: 0000C0FE00000000FF005450563412FE:E7A4 ' + (ziel || '60480120000060480000000088880000') + ':01BB 01 00000000:00000000 00:00000000 00000000 10190 0 29701\n';
  schreib('netstats-nachher.txt', ns('0x0', 0).split('UID tag')[0]); schreib('iptables-nachher.txt', kern6); schreib('logcat-schrift.txt', '');
  schreib('sockets.txt', probeZeile('udp6'));
  a = auswerten(tmp, path.join(tmp, 'a.pcap'));
  ok('IPv6-Prüfung der WebView (udp6, kein Paket, Kernel-Zähler 0): ok mit Hinweis', a.e.ergebnis === 'ok' && /IPv6-Prüfung der WebView/.test(a.e.hinweise.join()) && a.d.sockets[0].ip === '2001:4860:4860:0:0:0:0:8888', [a.e, a.d.sockets]);
  const befundP = (re) => { const x = auswerten(tmp, path.join(tmp, 'a.pcap')).e; return x.ergebnis === 'befund' && (re || /Sockets der App/).test(x.gruende.join()) && !/IPv6-Prüfung der WebView/.test(x.hinweise.join()); };
  schreib('sockets.txt', probeZeile('tcp6'));
  ok('IPv6-Prüfung: TCP statt UDP: Befund', befundP());
  schreib('sockets.txt', probeZeile('').replace('250.1  ', '250.1 '));
  ok('IPv6-Prüfung: alter Mitschnitt ohne Art: Befund', befundP());
  schreib('sockets.txt', probeZeile('udp6', '60480120000060480000000044880000'));
  ok('IPv6-Prüfung: anderes Ziel (8844): Befund', befundP());
  schreib('sockets.txt', probeZeile('udp6') + probeZeile('udp6').replace('01BB', '0035'));
  ok('IPv6-Prüfung: zusätzlich Port 53: Befund nur für diesen', (() => { const x = auswerten(tmp, path.join(tmp, 'a.pcap')).e; return x.ergebnis === 'befund' && /8888:53/.test(x.gruende.join()) && !/8888:443/.test(x.gruende.join()); })());
  schreib('sockets.txt', probeZeile('udp6'));
  schreib('iptables-nachher.txt', kern6.replace('       0        0', '       1       80'));
  ok('IPv6-Prüfung, aber Kernel-Zähler der App > 0: Befund', befundP(/Kernel-Zähler/) && befundP());
  schreib('iptables-nachher.txt', kern6.split('       2      168').join('       0        0'));
  ok('IPv6-Prüfung, aber Zählregeln nicht bestätigt: Befund', befundP());
  schreib('iptables-nachher.txt', kern6); schreib('ablauf.txt', lies0().replace('wlan=aus', 'wlan=an'));
  ok('IPv6-Prüfung, aber WLAN an (Mitschnitt unvollständig): Befund', befundP());
  schreib('ablauf.txt', lies0());
  schreib('iptables-nachher.txt', '## iptables\n' + kern0);
  ok('IPv6-Prüfung, aber keine ip6tables-Zählregel (nur IPv4 gezählt): Befund', befundP());
  schreib('iptables-nachher.txt', '## iptables\n' + kern0 + '## ip6tables\n' + kern0.replace('       2      168', '       0        0'));
  ok('IPv6-Prüfung, aber IPv6-Kontroll-Ping nicht gezählt: Befund', befundP());
  schreib('iptables-nachher.txt', kern6); schreib('sockets.txt', probeZeile('udp6').replace(':E7A4', ':0000'));
  ok('IPv6-Prüfung, aber ohne lokalen Port: Befund', befundP());
  schreib('sockets.txt', probeZeile('udp6'));
  // Paket mit dem lokalen Port der Prüfung im Mitschnitt → doch gesendet → Befund
  const ip6 = (src, dst, l4) => { const h = Buffer.alloc(40); h[0] = 0x60; h.writeUInt16BE(l4.length, 4); h[6] = 17; h[7] = 64; const w = (a, o) => a.split(':').forEach((x, i) => h.writeUInt16BE(parseInt(x, 16), o + 2 * i)); w(src, 8); w(dst, 24); return Buffer.concat([h, l4]); };
  const pPcap = Buffer.concat([kopf, ...pkts.slice(0, 3).concat([[250.2, eth(0x86dd, ip6('fec0:0:0:0:5054:ff:fe12:3456', '2001:4860:4860:0:0:0:0:8888', udp(0xE7A4, 443, Buffer.alloc(20))))]]).map(([ts, d]) => { const h = Buffer.alloc(16); h.writeUInt32LE(Math.floor(ts), 0); h.writeUInt32LE(Math.round((ts % 1) * 1e6), 4); h.writeUInt32LE(d.length, 8); h.writeUInt32LE(d.length, 12); return Buffer.concat([h, d]); })]);
  fs.writeFileSync(path.join(tmp, 'p.pcap'), pPcap);
  ok('IPv6-Prüfung, aber Paket mit diesem Port im Mitschnitt: Befund', (() => { const x = auswerten(tmp, path.join(tmp, 'p.pcap')); return x.e.ergebnis === 'befund' && /8888:443/.test(x.e.gruende.join()) && x.d.appVerb[0].pakete === 1; })());
  schreib('sockets.txt', '');
  schreib('netstats-nachher.txt', 'nichts');
  schreib('iptables-nachher.txt', '       0        0            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 10190\n       0        0            all  --  *      !lo     0.0.0.0/0            0.0.0.0/0            owner UID match 0\n');
  a = auswerten(tmp, path.join(tmp, 'a.pcap'));
  ok('Kontrollregel zählt nichts: unvollständig', a.e.ergebnis === 'unvollständig' && /Kontrollregel/.test(a.e.fehlt.join()), a.e);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(f ? f + ' Selbsttest(s) fehlgeschlagen' : 'Selbsttest Netz-Auswertung bestanden');
  return f ? 1 : 0;
}

if (require.main === module) {
  if (process.argv[2] === '--selbsttest') process.exit(selbsttest());
  const ordner = process.argv[2] || 'netz', pcapDatei = process.argv[3] || 'netz-mitschnitt.pcap';
  const { d, e, text } = auswerten(ordner, pcapDatei);
  fs.writeFileSync(path.join(ordner, 'bericht.md'), text);
  fs.writeFileSync(path.join(ordner, 'ergebnis.json'), JSON.stringify({ ergebnis: e.ergebnis, gruende: e.gruende, fehlt: e.fehlt, uid: d.uid, ziele: d.ziele.length, pakete: d.pcapPakete }, null, 2));
  console.log(text);
  if (e.ergebnis !== 'ok') console.log('::error::Netzmitschnitt: ' + e.ergebnis + ' – ' + e.gruende.concat(e.fehlt).join('; '));
  process.exit(e.ergebnis === 'ok' ? 0 : 1);
}
module.exports = { leseNetz, ziele, appVerbindungen, einordnen, iptablesPakete, netstatsBytes, sockets, entscheide, auswerten };
