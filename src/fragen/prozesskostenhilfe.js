// Fragen-Tabelle Erklärung zur Prozess- oder Verfahrenskostenhilfe: Wortlaut und Ablage in src/recht-fragen.js (für beide Vordrucke gleich), Rechenteil src/recht-antrag.js. Auftrag David 27.12.2026.
var FragenProzesskostenhilfe = (function () {
  'use strict';
  /* global RechtFragen, RechtAntrag */
  var node = typeof module !== 'undefined' && typeof require === 'function', F = typeof RechtFragen !== 'undefined' ? RechtFragen : node ? require('../recht-fragen.js') : null, M = typeof RechtAntrag !== 'undefined' ? RechtAntrag : node ? require('../recht-antrag.js') : null;
  return F.tabelle(M.PKH);
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenProzesskostenhilfe;
