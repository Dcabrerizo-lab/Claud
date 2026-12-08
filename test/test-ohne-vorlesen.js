// Vorlesen ist entfernt (Entscheidung David 08.12.2026, Version 1.11.1; ersetzt „Pflege-App mit Vorlesen“ vom 24.11.2026).
// Prüft für SoLo (voll und Start-Version) und SoLo Pflege & Rente, Web und App-Paket:
//  - kein Vorlese-Code (VORLESEN, speechSynthesis, Plugin TextToSpeech) und keine Vorlese-Texte (vl.*, sux.vl.*) in der gebauten Datei
//  - im Browser (JSDOM, mit nachgebauter Gerätestimme und nachgebautem Plugin TextToSpeech): kein Vorlesen-Knopf, kein Schalter in den
//    Einstellungen, kein Wort „Vorlesen“ auf Startseite, Leistungs-Check, Brief, Einstellungen „Anzeige und Sprache“; die Stimme wird nie benutzt
//  - App: Plugin nicht mehr in app/package.json, Android-Gradle und iOS-Paket; Datei src/vorlesen.js gibt es nicht mehr
// Aufruf: node test/test-ohne-vorlesen.js
'use strict';
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { render } = require(path.join(ROOT, 'scripts', 'build.js'));

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER [ohne-vorlesen] ' + name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const lies = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ---------- Quellen und App-Hülle ----------
ok('src/vorlesen.js und src/lang/vorlesen/ gibt es nicht mehr', !fs.existsSync(path.join(ROOT, 'src', 'vorlesen.js')) && !fs.existsSync(path.join(ROOT, 'src', 'lang', 'vorlesen')));
ok('App: Plugin @capacitor-community/text-to-speech nicht in app/package.json', !/text-to-speech/.test(lies('app/package.json')));
ok('App: Plugin nicht in Android-Gradle', !/text-to-speech/.test(lies('app/android/capacitor.settings.gradle') + lies('app/android/app/capacitor.build.gradle')));
ok('App: Plugin nicht im iOS-Paket', !/TextToSpeech/.test(lies('app/ios/App/CapApp-SPM/Package.swift')));
ok('Lizenzen: Plugin nicht mehr genannt', !/text-to-speech/.test(lies('src/lizenzen.html') + lies('src/template.html')));

const FASSUNGEN = [['SoLo', { variante: 'solo', umfang: 'voll' }], ['SoLo Start', { variante: 'solo', umfang: 'start' }], ['SoLo Pflege & Rente', { variante: 'pflege' }]];

(async () => {
  for (const [name, opt] of FASSUNGEN) {
    const T = (x) => name + ': ' + x;
    for (const nativ of [false, true]) {
      const b = render(Object.assign({ native: nativ }, opt));
      const code = b.html + b.i18n;
      ok(T((nativ ? 'App' : 'Web') + ': kein Vorlese-Code'), !/VORLESEN|speechSynthesis|SpeechSynthesisUtterance|TextToSpeech|vl-knopf|vl-leiste/.test(code));
      ok(T((nativ ? 'App' : 'Web') + ': keine Vorlese-Texte (vl.*, sux.vl.*)'), !/"(sux\.)?vl\.[a-z.]+"\s*:/.test(code));
    }
    const html = render(opt).html;
    const errors = [], mem = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.vorlesenKnopf': '1', 'lotse.vorlesenTempo': 'langsam' };
    let gesprochen = 0;
    const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
      runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
      beforeParse(w) {
        w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
        Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
        Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
        Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
        w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
        // Gerät mit Stimme: auch dann darf die App nichts vorlesen
        const synth = { speaking: false, pending: false, paused: false, getVoices: () => [{ lang: 'de-DE', name: 'Test', localService: true, default: true, voiceURI: 'de' }],
          speak() { gesprochen++; }, cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {} };
        Object.defineProperty(w, 'speechSynthesis', { get: () => synth, configurable: true });
        w.SpeechSynthesisUtterance = function (t) { this.text = t; };
      }
    });
    const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
    const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const keinVl = (wo) => {
      const k = d.body.cloneNode(true); k.querySelectorAll('script, style').forEach((x) => x.remove());
      const knopf = d.querySelector('.vl-knopf, .vl-leiste, .solo-vl, .var-vl, #vlEinst, #vlZeigen, #varTempo, [aria-label*="orlese"]');
      ok(T(wo + ': kein Vorlesen-Knopf'), !knopf, knopf && knopf.outerHTML.slice(0, 120));
      ok(T(wo + ': kein Wort „Vorlesen“'), !/vorlesen|vorlese-/i.test(k.textContent), (k.textContent.match(/.{0,60}vorles.{0,60}/i) || [''])[0]);
    };
    await warte(80);
    keinVl('Startseite');
    klick(opt.variante === 'pflege' ? $('goSelbst') : $('goLeistungen')); await warte(60);
    keinVl(opt.variante === 'pflege' ? 'Ich brauche selbst Hilfe' : 'Leistungs-Check');
    klick(d.querySelector('#appnav [data-ansicht="start"]')); await warte(40);
    klick($('goBriefe')); await warte(60);
    keinVl('Brief bekommen');
    klick(d.querySelector('#appnav [data-ansicht="einst"]')); await warte(40);
    klick(d.querySelector('#einstListe .zeile[data-seite="anzeige"]')); await warte(60);
    ok(T('Einstellungen „Anzeige und Sprache“ offen (Schalter „Große Schrift“ da)'), !!$('bigBtn'));
    keinVl('Einstellungen „Anzeige und Sprache“');
    ok(T('Gerätestimme nie benutzt'), gesprochen === 0, gesprochen);
    ok(T('keine Skriptfehler'), errors.length === 0, errors);
    w.close();
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[ohne-vorlesen] Vorlesen entfernt (SoLo voll, Start, Pflege & Rente; Web und App): alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
