// Installierbare Web-App (PWA, docs/PWA.md): Service Worker anmelden und eine neue Fassung dezent anbieten.
// Steht NUR in der PWA-Fassung (scripts/build-pwa.js, dist/pwa/<Ordner>/index.html), nicht in der normalen Web-Datei und nie in
// der Android-/iOS-App (scripts/build-app.js nutzt diese Datei nicht). Zusätzliche Sperre: in Capacitor, aus Dateien (file:)
// und ohne sichere Verbindung (http außer localhost) wird nichts angemeldet.
// Der Hinweis „Neue Version – neu laden“ lädt nie von selbst neu (Eingaben bleiben stehen), erst nach Klick.
(function () {
  'use strict';
  var nav = window.navigator;
  if (!nav || !('serviceWorker' in nav)) return;
  if (window.Capacitor || !/^https?:$/.test(window.location.protocol) || !window.isSecureContext) return;
  // Kurztexte des Hinweises (eigenständig, weil der Service Worker unabhängig von den Sprachdateien ist); Sprache = <html lang>
  var TEXT = {
    de: ['Neue Version – neu laden', 'Später', 'Neue Rechenwerte – bitte jetzt neu laden'],
    en: ['New version – reload', 'Later', 'New calculation values – please reload now'],
    tr: ['Yeni sürüm – yeniden yükle', 'Sonra', 'Yeni hesaplama değerleri – lütfen şimdi yeniden yükle'],
    ar: ['إصدار جديد – إعادة التحميل', 'لاحقًا', 'قيم حساب جديدة – يرجى إعادة التحميل الآن'],
    ru: ['Новая версия – перезагрузить', 'Позже', 'Новые расчётные значения – пожалуйста, перезагрузи сейчас'],
    uk: ['Нова версія – перезавантажити', 'Пізніше', 'Нові розрахункові значення – будь ласка, перезавантаж зараз'],
    pl: ['Nowa wersja – załaduj ponownie', 'Później', 'Nowe wartości do obliczeń – załaduj teraz ponownie'],
    ro: ['Versiune nouă – reîncarcă', 'Mai târziu', 'Valori de calcul noi – te rog reîncarcă acum'],
    fr: ['Nouvelle version – recharger', 'Plus tard', 'Nouvelles valeurs de calcul – recharge maintenant'],
    'fa-AF': ['نسخهٔ جدید – لطفاً دوباره بارگذاری کنید', 'بعداً', 'ارقام محاسبه جدید – لطفاً همین حالا دوباره بارگذاری کنید'],
    fa: ['نسخهٔ جدید – لطفاً دوباره بارگذاری کنید', 'بعداً', 'مقادیر محاسبه جدید – لطفاً همین حالا دوباره بارگذاری کنید'],
    ps: ['نوې نسخه – مهرباني وکړئ بیا یې پرانیزئ', 'وروسته', 'د محاسبې نوي ارزښتونه – مهرباني وکړئ همدا اوس بیا یې پرانیزئ'],
    so: ['Nooc cusub – dib u cusbooneysii', 'Hadhow', 'Qiimayaal xisaabeed oo cusub – fadlan hadda dib u cusbooneysii']
  };
  var RTL = { ar: 1, fa: 1, 'fa-AF': 1, ps: 1 };
  var neuLaden = false;
  // Werte-Stand dieser Seite (scripts/build-pwa.js setzt ihn ein; Prüfsumme der Rechenregeln). Wartende Fassung mit anderem Stand:
  // beim Start sofort übernehmen (noch keine Eingaben), bei offener App Hinweis ohne „Später“ (Prüfer-Fund 13.12.2026)
  var WERTE_SEITE = '/*WERTE*/';
  function werteVon(w) {
    return new Promise(function (ok) {
      if (!w || typeof MessageChannel === 'undefined') { ok(null); return; }
      var k = new MessageChannel(), fertig = false;
      k.port1.onmessage = function (e) { if (!fertig) { fertig = true; ok(e.data); } };
      window.setTimeout(function () { if (!fertig) { fertig = true; ok(null); } }, 3000);
      try { w.postMessage('werte?', [k.port2]); } catch (e) { fertig = true; ok(null); }
    });
  }
  function andereWerte(w) { return werteVon(w).then(function (v) { return !!v && v !== WERTE_SEITE; }); }

  function hinweis(reg, wichtig) {
    var alt = document.getElementById('solo-pwa-neu');
    if (alt && !(wichtig && !alt.hasAttribute('data-wichtig'))) return;
    if (alt) alt.remove();
    var lang = document.documentElement.getAttribute('lang') || 'de';
    var tx = TEXT[lang] || TEXT.de;
    var box = document.createElement('div');
    box.id = 'solo-pwa-neu';
    if (wichtig) box.setAttribute('data-wichtig', '');
    box.setAttribute('role', 'status');
    box.setAttribute('lang', TEXT[lang] ? lang : 'de');
    box.setAttribute('dir', RTL[lang] ? 'rtl' : 'ltr');
    box.style.cssText = 'position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;' +
      'display:flex;gap:8px;align-items:center;max-width:calc(100% - 24px);padding:8px;border-radius:12px;' +
      'background:var(--surface,#fff);color:var(--ink,#13202b);border:1px solid var(--line,#d3dce5);box-shadow:0 4px 16px rgba(0,0,0,.18);font:inherit;font-size:15px';
    var ja = document.createElement('button');
    ja.type = 'button';
    ja.textContent = wichtig ? tx[2] : tx[0];
    ja.style.cssText = 'min-height:44px;padding:8px 14px;border-radius:8px;border:0;cursor:pointer;font:inherit;background:var(--accent,#0f6b5c);color:var(--accent-ink,#fff)';
    var spaeter = document.createElement('button');
    spaeter.type = 'button';
    spaeter.textContent = tx[1];
    spaeter.style.cssText = 'min-height:44px;padding:8px 12px;border-radius:8px;border:1px solid var(--line,#d3dce5);cursor:pointer;font:inherit;background:transparent;color:inherit';
    ja.addEventListener('click', function () {
      var w = reg.waiting;
      if (!w) { window.location.reload(); return; }
      neuLaden = true;
      w.postMessage('neu-laden');
    });
    spaeter.addEventListener('click', function () { box.remove(); });
    box.appendChild(ja);
    if (!wichtig) box.appendChild(spaeter); // neue Rechenwerte: kein „Später“
    document.body.appendChild(box);
  }

  function anmelden() {
    nav.serviceWorker.addEventListener('controllerchange', function () { if (neuLaden) window.location.reload(); });
    nav.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
      // Start der App mit wartender Fassung: andere Rechenwerte → sofort übernehmen (noch nichts eingegeben), sonst dezenter Hinweis
      if (reg.waiting && nav.serviceWorker.controller) andereWerte(reg.waiting).then(function (anders) { if (anders && reg.waiting) { neuLaden = true; reg.waiting.postMessage('neu-laden'); } else hinweis(reg, false); });
      reg.addEventListener('updatefound', function () {
        var n = reg.installing;
        if (!n) return;
        n.addEventListener('statechange', function () { if (n.state === 'installed' && nav.serviceWorker.controller) andereWerte(n).then(function (anders) { hinweis(reg, anders); }); });
      });
      // Beratungsstellen lassen die App oft tagelang offen: stündlich nach einer neuen Fassung fragen (nur sw.js, dieselbe Herkunft)
      window.setInterval(function () { reg.update().catch(function () {}); }, 3600000);
    }).catch(function () {});
  }
  if (document.readyState === 'complete') anmelden(); else window.addEventListener('load', anmelden);
})();
