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
    de: ['Neue Version – neu laden', 'Später'],
    en: ['New version – reload', 'Later'],
    tr: ['Yeni sürüm – yeniden yükle', 'Sonra'],
    ar: ['إصدار جديد – إعادة التحميل', 'لاحقًا'],
    ru: ['Новая версия – перезагрузить', 'Позже'],
    uk: ['Нова версія – перезавантажити', 'Пізніше'],
    pl: ['Nowa wersja – załaduj ponownie', 'Później'],
    ro: ['Versiune nouă – reîncarcă', 'Mai târziu'],
    fr: ['Nouvelle version – recharger', 'Plus tard'],
    'fa-AF': ['نسخهٔ جدید – لطفاً دوباره بارگذاری کنید', 'بعداً'],
    fa: ['نسخهٔ جدید – لطفاً دوباره بارگذاری کنید', 'بعداً'],
    ps: ['نوې نسخه – مهرباني وکړئ بیا یې پرانیزئ', 'وروسته'],
    so: ['Nooc cusub – dib u cusbooneysii', 'Hadhow']
  };
  var RTL = { ar: 1, fa: 1, 'fa-AF': 1, ps: 1 };
  var neuLaden = false;

  function hinweis(reg) {
    if (document.getElementById('solo-pwa-neu')) return;
    var lang = document.documentElement.getAttribute('lang') || 'de';
    var tx = TEXT[lang] || TEXT.de;
    var box = document.createElement('div');
    box.id = 'solo-pwa-neu';
    box.setAttribute('role', 'status');
    box.setAttribute('lang', TEXT[lang] ? lang : 'de');
    box.setAttribute('dir', RTL[lang] ? 'rtl' : 'ltr');
    box.style.cssText = 'position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;' +
      'display:flex;gap:8px;align-items:center;max-width:calc(100% - 24px);padding:8px;border-radius:12px;' +
      'background:var(--surface,#fff);color:var(--ink,#13202b);border:1px solid var(--line,#d3dce5);box-shadow:0 4px 16px rgba(0,0,0,.18);font:inherit;font-size:15px';
    var ja = document.createElement('button');
    ja.type = 'button';
    ja.textContent = tx[0];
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
    box.appendChild(spaeter);
    document.body.appendChild(box);
  }

  function anmelden() {
    nav.serviceWorker.addEventListener('controllerchange', function () { if (neuLaden) window.location.reload(); });
    nav.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
      if (reg.waiting && nav.serviceWorker.controller) hinweis(reg);
      reg.addEventListener('updatefound', function () {
        var n = reg.installing;
        if (!n) return;
        n.addEventListener('statechange', function () { if (n.state === 'installed' && nav.serviceWorker.controller) hinweis(reg); });
      });
      // Beratungsstellen lassen die App oft tagelang offen: stündlich nach einer neuen Fassung fragen (nur sw.js, dieselbe Herkunft)
      window.setInterval(function () { reg.update().catch(function () {}); }, 3600000);
    }).catch(function () {});
  }
  if (document.readyState === 'complete') anmelden(); else window.addEventListener('load', anmelden);
})();
