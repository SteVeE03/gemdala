// Vor jeder Veröffentlichung: node werkzeug/stempel.mjs trägt den Fingerabdruck aller Dateien in sw.js ein.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const ort = new URL('../public/', import.meta.url);
export function fingerabdruck() {
  const sw = fs.readFileSync(new URL('sw.js', ort), 'utf8'), h = createHash('sha256');
  for (const d of sw.match(/DATEIEN = \[([^\]]+)\]/)[1].match(/'([^']+)'/g)) h.update(d).update(fs.readFileSync(new URL(d === "'./'" ? 'index.html' : d.slice(1, -1), ort)));
  return `gemdala-${h.digest('hex').slice(0, 12)}`;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const p = new URL('sw.js', ort);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/LAGER = '[^']*'/, `LAGER = '${fingerabdruck()}'`));
  console.log(fingerabdruck());
}
