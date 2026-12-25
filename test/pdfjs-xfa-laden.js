// pdf.js so laden, wie es ausgeliefert wird (scripts/pdfjs-xfa.js), und die XFA-Daten einer gefüllten Datei lesen (nur örtlich, braucht python3 mit pikepdf)
const fs = require('fs'), os = require('os'), path = require('path'), X = require('../scripts/pdfjs-xfa.js');
async function laden(ordner) {
  const q = path.join(ordner || path.join(__dirname, '../app/node_modules/pdfjs-dist'), 'legacy/build'), z = fs.mkdtempSync(path.join(os.tmpdir(), 'pdfjsxfa'));
  ['pdf.min.mjs', 'pdf.worker.min.mjs'].forEach((f) => fs.writeFileSync(path.join(z, f), X.repariere(fs.readFileSync(path.join(q, f), 'utf8'), f)));
  const P = await import('file://' + path.join(z, 'pdf.min.mjs')); P.GlobalWorkerOptions.workerSrc = 'file://' + path.join(z, 'pdf.worker.min.mjs'); return P;
}
const PY = `
import pikepdf,sys,json
from lxml import etree
pdf=pikepdf.open(sys.argv[1]); x=pdf.Root.AcroForm.XFA
d=etree.fromstring([x[i+1].read_bytes() for i in range(0,len(x),2) if str(x[i])=='datasets'][0].strip())
aus=[]
def w(e,p):
    k=[c for c in e if isinstance(c.tag,str)]; n=etree.QName(e).localname
    if not k: aus.append(['/'.join(p+[n]),(e.text or '').strip()])
    for c in k: w(c,p+[n] if n not in('datasets','data') else p)
w(d,[]); print(json.dumps(aus))`;
// → [[Weg, Wert]] nur ausgefüllte Datenfelder
function daten(datei) { return JSON.parse(require('child_process').execFileSync('python3', ['-I', '-c', PY, datei], { encoding: 'utf8' })).filter((x) => x[1] && x[1] !== '0'); }
// eintraege: [[Feldname, Wert]] ('1' = Kreuz). Jeder Eintrag steht genau einmal im richtigen Zweig, sonst nichts → Liste der Abweichungen
function abweichung(d, eintraege) {
  const rest = d.slice(), fehl = [];
  eintraege.forEach(([name, wert]) => {
    const t = name.replace(/\\\./g, '\u0001').split('.').map((x) => x.replace(/\u0001/g, '.').replace(/\[\d+\]$/, '')), i = rest.findIndex(([weg, w]) => { const e = weg.split('/'); if (w !== wert || e.pop() !== t[t.length - 1]) return false; let j = 0; t.slice(0, -1).forEach((n) => { if (e[j] === n) j++; }); return j === e.length; });
    if (i < 0) fehl.push('fehlt ' + name + '=' + wert); else rest.splice(i, 1);
  });
  return fehl.concat(rest.map((x) => 'zu viel ' + x.join('=')));
}
module.exports = { laden, daten, abweichung };
