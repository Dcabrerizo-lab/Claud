// Android-Plugin „Vordruck“ wirklich ausführen (Java, mit kleinen Ersatzklassen für Android und Capacitor) gegen einen eigenen https-Rechner, Marke [vordruck-plugin].
//  - ein Amt, das Cookies setzt, bekommt nie eins zurück, auch wenn Capacitor für die ganze App Cookies sammelt (Gegenprobe: ohne die Weiche kommt es zurück); für die App-Adresse selbst bleiben Cookies erhalten
//  - die Anfrage nennt weder Handymodell noch Angaben; keine Weiterleitung; Fehlerseite statt PDF abgelehnt; Dateinamen und gemerkte Angaben auf dem Gerät verraten das Formular nicht
//  - behalten → beim nächsten Mal „unverändert“; Seite gesperrt (403) oder überlastet (503) → behaltene Datei; 404 → keine alte Datei; „Alles löschen“ leert den Ordner
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), https = require('https'), { spawnSync, spawn } = require('child_process'), ROOT = path.join(__dirname, '..');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [vordruck-plugin] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const gibt = (b, a) => spawnSync(b, a).status === 0;
if (!gibt('javac', ['-version']) || !gibt('openssl', ['version'])) { if (process.env.CI) { console.log('FAIL [vordruck-plugin] javac oder openssl fehlt'); process.exit(1); } console.log('Android-Plugin Vordruck: ÜBERSPRUNGEN (javac und openssl nötig)'); process.exit(0); }
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'vordruck-')), SRC = path.join(D, 'src'), PKG = 'de/sozialleistungslotse/app/', APP = path.join(ROOT, 'app/android/app/src/main/java', PKG);
const lege = (f, t) => { const z = path.join(SRC, f); fs.mkdirSync(path.dirname(z), { recursive: true }); fs.writeFileSync(z, t); };
['VordruckPlugin.java', 'AmtOhneCookies.java'].forEach((f) => lege(PKG + f, fs.readFileSync(path.join(APP, f), 'utf8')));
lege('android/util/Base64.java', 'package android.util; public class Base64 { public static final int NO_WRAP = 2; public static String encodeToString(byte[] b, int f) { return java.util.Base64.getEncoder().encodeToString(b); } }');
lege('org/json/JSONObject.java', 'package org.json; import java.util.regex.*; public class JSONObject { String s; public JSONObject(String t) { s = t; } public String optString(String k, String d) { Matcher m = Pattern.compile("\\"" + Pattern.quote(k) + "\\":\\"([^\\"]*)\\"").matcher(s); return m.find() ? m.group(1) : d; } }');
lege('com/getcapacitor/JSObject.java', 'package com.getcapacitor; public class JSObject extends java.util.HashMap<String, Object> {}');
lege('com/getcapacitor/PluginMethod.java', 'package com.getcapacitor; public @interface PluginMethod {}');
lege('com/getcapacitor/annotation/CapacitorPlugin.java', 'package com.getcapacitor.annotation; public @interface CapacitorPlugin { String name(); }');
lege('com/getcapacitor/Bridge.java', 'package com.getcapacitor; public class Bridge { public String getHost() { return "localhost"; } }');
lege('com/getcapacitor/Plugin.java', 'package com.getcapacitor; import java.io.*; public class Plugin { static final String D = System.getProperty("ordner"); public static class A { public InputStream open(String p) throws IOException { return new FileInputStream(D + "/" + p); } } public static class C { public A getAssets() { return new A(); } public File getNoBackupFilesDir() { return new File(D + "/geraet"); } } public C getContext() { return new C(); } public Bridge getBridge() { return new Bridge(); } }');
lege('com/getcapacitor/PluginCall.java', 'package com.getcapacitor; public class PluginCall { String id; public final java.util.concurrent.CompletableFuture<String> f = new java.util.concurrent.CompletableFuture<>(); public PluginCall(String i) { id = i; } public String getString(String k) { return id; } public void resolve() { f.complete("ok"); } public void resolve(JSObject o) { f.complete((String) o.get("von")); } public void reject(String m, String c) { f.complete("FEHLER " + c); } }');
// Befehle: hole:ID behalte:ID loeschen roh:Pfad@Rechner (Abruf ohne Plugin) capacitor (sammelnder CookieHandler wie CapacitorCookies.load)
lege('t/T.java', `package t; import com.getcapacitor.*; import de.sozialleistungslotse.app.VordruckPlugin; import java.net.*; import java.security.cert.X509Certificate; import javax.net.ssl.*;
public class T { public static void main(String[] a) throws Exception {
  SSLContext s = SSLContext.getInstance("TLS"); s.init(null, new TrustManager[] { new X509TrustManager() { public void checkClientTrusted(X509Certificate[] c, String t) {} public void checkServerTrusted(X509Certificate[] c, String t) {} public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; } } }, null);
  HttpsURLConnection.setDefaultSSLSocketFactory(s.getSocketFactory()); HttpsURLConnection.setDefaultHostnameVerifier((h, x) -> true); VordruckPlugin v = new VordruckPlugin();
  for (String b : a) { String[] z = b.split(":", 2); PluginCall c = new PluginCall(z.length > 1 ? z[1] : "");
    if (z[0].equals("capacitor")) { CookieHandler.setDefault(new CookieManager(null, CookiePolicy.ACCEPT_ALL)); c.resolve(); }
    else if (z[0].equals("roh")) { HttpURLConnection u = (HttpURLConnection) new URL("https://" + z[1]).openConnection(); u.getResponseCode(); u.disconnect(); c.resolve(); }
    else if (z[0].equals("hole")) v.hole(c); else if (z[0].equals("behalte")) v.behalte(c); else v.loeschen(c);
    System.out.println(c.f.get()); } System.exit(0); } }`);
fs.mkdirSync(path.join(D, 'public/daten'), { recursive: true });
const java = fs.readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith('.java')).map((f) => path.join(SRC, f)), jc = spawnSync('javac', ['-nowarn', '-d', path.join(D, 'aus')].concat(java), { encoding: 'utf8' }); ck('Plugin lässt sich übersetzen', jc.status === 0, jc.stderr); if (jc.status) process.exit(1);
spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(D, 'k.pem'), '-out', path.join(D, 'c.pem'), '-days', '2', '-subj', '/CN=localhost']);
const log = []; let lage = 200; const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(4000, 65)]);
const srv = https.createServer({ key: fs.readFileSync(path.join(D, 'k.pem')), cert: fs.readFileSync(path.join(D, 'c.pem')) }, (q, r) => {
  log.push({ pfad: q.url, kopf: q.headers }); const h = { 'set-cookie': ['amt=merkt-sich-das-geraet; Path=/; Max-Age=99999'] };
  if (/weiter/.test(q.url)) { r.writeHead(302, Object.assign(h, { location: '/gut.pdf' })); r.end(); return; } if (/html/.test(q.url)) { r.writeHead(200, h); r.end('<!doctype html>' + 'x'.repeat(3000)); return; }
  if (lage !== 200) { r.writeHead(lage, h); r.end('nein'); return; } if (q.headers['if-none-match'] === '"f1"') { r.writeHead(304, h); r.end(); return; } r.writeHead(200, Object.assign(h, { etag: '"f1"', 'content-type': 'application/pdf' })); r.end(PDF);
});
// Nicht blockierend: Der Rechner im selben Prozess muss antworten können
const lauf = (...b) => new Promise((ok) => { log.length = 0; let t = ''; const p = spawn('java', ['-Dordner=' + D, '-cp', path.join(D, 'aus'), 't.T'].concat(b)); p.stdout.on('data', (x) => { t += x; }); p.stderr.on('data', (x) => { t += x; }); p.on('close', () => ok(t.trim().split('\n').filter((z) => !/^Picked up/.test(z)))); });
const cookies = () => log.map((x) => x.kopf.cookie || ''), geraet = () => { try { return fs.readdirSync(path.join(D, 'geraet/vordrucke')); } catch (e) { return []; } };
srv.listen(0, '127.0.0.1', async () => {
  const P = srv.address().port, amt = '127.0.0.1:' + P; fs.writeFileSync(path.join(D, 'public/daten/vordruck-adressen.json'), JSON.stringify({ 'SB-BY#1': `https://${amt}/gut.pdf`, 'WEITER#1': `https://${amt}/weiter.pdf`, 'HTML#1': `https://${amt}/html.pdf`, OFFEN: `http://${amt}/gut.pdf` }));
  let r = await lauf('capacitor', 'roh:' + amt + '/a', 'roh:' + amt + '/b'); ck('Gegenprobe: ohne Weiche käme das Cookie zurück', cookies()[0] === '' && /amt=/.test(cookies()[1]), cookies());
  r = await lauf('capacitor', 'hole:SB-BY#1', 'hole:SB-BY#1', 'capacitor', 'hole:SB-BY#1'); ck('Abruf sendet nie ein Cookie, auch nicht nach neuem Handler', r.join() === 'ok,netz,netz,ok,netz' && cookies().length === 3 && cookies().every((x) => !x), [r, cookies()]);
  r = await lauf('capacitor', 'roh:' + amt + '/a', 'hole:SB-BY#1'); ck('auch kein Cookie, das vorher schon da war', log.length === 2 && !cookies()[1], cookies());
  const kopf = log[1].kopf; ck('Anfrage nennt nur „SoLo“, Formular und Rechner', kopf['user-agent'] === 'SoLo' && Object.keys(kopf).every((x) => /^(user-agent|accept|host|connection|accept-encoding|cache-control|pragma)$/.test(x)), kopf);
  r = await lauf('capacitor', 'hole:SB-BY#1', 'roh:localhost:' + P + '/a', 'roh:localhost:' + P + '/b'); ck('Cookies der App-Adresse selbst gehen weiter an Capacitor', /amt=/.test(cookies()[2]) && !cookies()[1], cookies());
  await lauf('loeschen'); r = await lauf('hole:SB-BY#1', 'behalte:SB-BY#1', 'hole:SB-BY#1'); ck('behalten: beim nächsten Mal nur nachgefragt', r.join() === 'netz,ok,geraet' && log[1].kopf['if-none-match'] === '"f1"', [r, log.map((x) => x.kopf)]);
  const namen = geraet(), inhalt = namen.filter((f) => /txt$/.test(f)).map((f) => fs.readFileSync(path.join(D, 'geraet/vordrucke', f), 'utf8')).join(); ck('Dateinamen und Notizen verraten das Formular nicht', namen.length === 2 && namen.every((f) => /^[0-9a-f]{20}\.(pdf|txt)$/.test(f)) && !/SB|https|gut/.test(inhalt), [namen, inhalt]);
  for (const c of [403, 429, 503]) { lage = c; r = await lauf('hole:SB-BY#1'); ck(c + ': behaltene gute Datei', r[0] === 'geraet', r); } lage = 404; r = await lauf('hole:SB-BY#1'); ck('404: keine alte Datei', r[0] === 'FEHLER AMT', r); lage = 200;
  r = await lauf('hole:WEITER#1', 'hole:HTML#1', 'hole:OFFEN', 'hole:../x', 'hole:NEU'); ck('Weiterleitung, Fehlerseite, http und unbekannte Kürzel abgelehnt', r.join() === 'FEHLER AMT,FEHLER AMT,FEHLER ID,FEHLER ID,FEHLER ID' && log.length === 2, [r, log.map((x) => x.pfad)]);
  r = await lauf('loeschen', 'behalte:SB-BY#1'); ck('„Alles löschen“ leert den Ordner', !geraet().length, geraet()); lage = 403; r = await lauf('hole:SB-BY#1'); ck('danach bei 403: ehrliche Meldung', r[0] === 'FEHLER AMT', r); lage = 200;
  srv.close(); srv.closeAllConnections(); r = await lauf('hole:SB-BY#1'); ck('nicht erreichbar: NETZ', r[0] === 'FEHLER NETZ', r);
  // iPhone: dieselben Regeln als Text (Swift läuft nur auf dem Mac; kompiliert wird es in „iOS Kompilierprüfung“)
  const sw = fs.readFileSync(path.join(ROOT, 'app/ios/App/App/VordruckPlugin.swift'), 'utf8'); ck('iPhone: keine Cookies, neutrale Dateinamen, 403 mit behaltener Datei, nach „Alles löschen“ nichts Neues', /httpCookieStorage = nil/.test(sw) && /httpShouldSetCookies = false/.test(sw) && /appendingPathComponent\(kurz\(id\) \+ endung\)/.test(sw) && /\[401, 403, 429\]\.contains/.test(sw) && /if stand == self\.geloescht, let neu/.test(sw) && /self\.geloescht \+= 1/.test(sw));
  fs.rmSync(D, { recursive: true, force: true }); console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (vordruck-plugin)' : 'Android-Plugin Vordruck: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
});
