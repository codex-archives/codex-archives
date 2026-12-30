// Compare app/vendor avec les paquets officiels installés par npm, ou les recopie avec --copier.
import fs from 'fs';
const F = { 'purify.min.js': 'dompurify/dist/purify.min.js', 'jszip.min.js': 'jszip/dist/jszip.min.js', 'mammoth.browser.min.js': 'mammoth/mammoth.browser.min.js',
  'three.core.js': 'three/build/three.core.js', 'three.module.js': 'three/build/three.module.js', 'OrbitControls.js': 'three/examples/jsm/controls/OrbitControls.js',
  'pdfjs/pdf.min.js': 'pdfjs-dist/build/pdf.min.mjs', 'pdfjs/pdf.worker.min.js': 'pdfjs-dist/build/pdf.worker.min.mjs' };
const copy = process.argv.includes('--copier'); let bad = 0;
for (const [a, b] of Object.entries(F)) {
  const here = 'app/vendor/' + a, there = 'node_modules/' + b, same = fs.readFileSync(here).equals(fs.readFileSync(there));
  if (!same && copy) fs.copyFileSync(there, here); if (!same && !copy) bad++;
  console.log(same ? 'identique ' : copy ? 'remplacé  ' : 'DIFFÉRENT ', a);
}
process.exit(bad ? 1 : 0);
