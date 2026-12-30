import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { alleSchliffe, falte, entfalte } from '../public/js/zeichner.js';
import { STEINE, schriftfarbe } from '../public/js/steine.js';

test('vorberechnete Schliffe entsprechen der Berechnung', () => {
  const datei = fs.readFileSync(new URL('../public/bilder/schliffe.bin', import.meta.url)), neu = alleSchliffe();
  assert.equal(Buffer.compare(datei, Buffer.from(falte(neu))), 0, 'node werkzeug/schliffe.mjs ausführen');
  entfalte(new Uint8Array(datei)).forEach((b, i) => assert.equal(Buffer.compare(Buffer.from(b), Buffer.from(neu[i])), 0));
  assert.throws(() => entfalte(new Uint8Array(5)));
});
test('jeder Steinname ist auf Papier lesbar', () => {
  const hell = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const s of Object.keys(STEINE)) assert.ok((hell([0xf7, 0xf1, 0xe6]) + 0.05) / (hell(schriftfarbe(s).match(/\d+/g).map(Number)) + 0.05) >= 4.5, s);
});
