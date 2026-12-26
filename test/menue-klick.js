// Menü mit drei Strichen (src/menue.js): Punkt im Menü wählen wie eine Person – erst „☰ Menü“ öffnen, dann tippen. Ohne Menü-Kopf (SoLo Pflege & Rente) direkt.
'use strict';
module.exports = async (p, sel) => { if (!(await p.locator(sel).first().isVisible()) && await p.locator('#mnKnopf').isVisible()) await p.click('#mnKnopf'); await p.click(sel); };
