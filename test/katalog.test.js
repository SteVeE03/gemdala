import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { pruefe, anzahl, ausrollen } from '../public/js/bild.js';
import { fingerabdruck } from '../werkzeug/stempel.mjs';

const ort = new URL('../public/', import.meta.url);
const katalog = ['katalog', 'motive'].flatMap((d) => JSON.parse(fs.readFileSync(new URL(`bilder/${d}.json`, ort), 'utf8')));

test('jedes Katalogbild erfüllt alle Bedingungen', () => { for (const b of katalog) assert.deepEqual(pruefe(b), [], b.id); });
test('Umfang: mindestens 45 Mandalas, 15 Muster, 5 Schmuckmotive, Kennungen und Titel eindeutig', () => {
  const n = (a) => katalog.filter((b) => b.art === a).length;
  assert.ok(n('mandala') >= 45 && n('muster') >= 15 && n('schmuck') >= 5);
  for (const k of ['id', 'titel']) assert.equal(new Set(katalog.map((b) => b[k])).size, katalog.length, k);
});
test('der Service Worker legt genau die ausgelieferten Dateien ab', () => {
  const liste = fs.readFileSync(new URL('sw.js', ort), 'utf8').match(/DATEIEN = \[([^\]]+)\]/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
  const da = fs.readdirSync(ort, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => `${d.parentPath}/${d.name}`.split('/public/')[1].replace(/^\/+/, ''));
  assert.deepEqual(liste.filter((d) => d !== './').sort(), da.filter((d) => d !== 'sw.js' && d !== 'index.html').sort());
});
test('Veröffentlichte Bilder sind unverändert, sonst passt der gespeicherte Fortschritt nicht mehr', () => {
  const alt = JSON.parse(fs.readFileSync(new URL('veroeffentlicht.json', import.meta.url), 'utf8')), da = new Map(katalog.map((b) => [b.id, b]));
  for (const [id, h] of Object.entries(alt)) { const b = da.get(id); assert.ok(b, id); assert.equal(createHash('sha1').update(JSON.stringify([b.steine, b.gruppen])).digest('hex').slice(0, 16), h, id); }
  assert.equal(Object.keys(alt).length, katalog.length, 'neue Bilder in veroeffentlicht.json eintragen');
});
test('Steinzahl ohne Ausrollen stimmt', () => { for (const b of katalog) assert.equal(anzahl(b), ausrollen(b).length, b.id); });
test('Fingerabdruck in sw.js ist aktuell (node werkzeug/stempel.mjs)', () => assert.ok(fs.readFileSync(new URL('sw.js', ort), 'utf8').includes(`'${fingerabdruck()}'`)));
test('Motive: acht, ohne Symmetrie, bis an den Rand belegt', () => {
  const f = katalog.filter((b) => b.art === 'figur');
  assert.ok(f.length >= 8);
  for (const b of f) {
    const st = ausrollen(b), fach = new Set(st.map((s) => `${Math.floor((s.x + 470) / 60)} ${Math.floor((s.y + 470) / 60)}`));
    for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) assert.ok(fach.has(`${i} ${j}`), `${b.id}: leeres Feld ${i},${j}`);
    const innen = st.filter((s) => Math.abs(s.x) < 440 && Math.abs(s.y) < 440);
    const paar = innen.filter((s) => innen.some((t) => t.z === s.z && Math.hypot(t.x + s.x, t.y - s.y) < 2)).length;
    assert.ok(paar < innen.length * 0.1, `${b.id}: ${paar} von ${innen.length} gespiegelt`);
  }
});
test('Gruppe „frei“: Orte und Drehung in Tausendstel', () => {
  const b = { gruppen: [{ art: 'frei', z: 0, l: 9, b: 9, n: 2, p: [1, 2, 0, 3, 4, 500] }] };
  assert.deepEqual(ausrollen(b).map((s) => [s.x, s.y, s.w]), [[1, 2, 0], [3, 4, 0.5]]); assert.equal(anzahl(b), 2);
});
test('Quadratbilder: nur Quadratschliff, gleich groß, lückenloses Raster', () => {
  const q = katalog.filter((b) => b.art === 'quadrat');
  assert.ok(q.length >= 6);
  for (const b of q) {
    assert.ok(b.steine.every((p) => p.schliff === 'quadrat'), b.id);
    const st = ausrollen(b), n = Math.sqrt(st.length);
    assert.ok(Number.isInteger(n) && st.every((s) => s.l === st[0].l && s.b === s.l && s.w === 0), b.id);
    assert.equal(new Set(st.map((s) => `${Math.round((s.x / 990 + 0.5) * n - 0.5)} ${Math.round((s.y / 990 + 0.5) * n - 0.5)}`)).size, st.length, b.id);
  }
});

test('Formen sind gemischt: höchstens 80 % rund, mindestens vier Schliffe', () => {
  for (const b of katalog.filter((b) => b.art !== 'quadrat')) {
    const z = {}; for (const s of ausrollen(b)) { const f = b.steine[s.z].schliff; z[f] = (z[f] ?? 0) + 1; }
    const alle = Object.values(z).reduce((a, n) => a + n, 0);
    assert.ok((z.rund ?? 0) / alle <= 0.8 && Object.keys(z).length >= 4, `${b.titel}: ${JSON.stringify(z)}`);
  }
});

test('Titel mit Stein- oder Farbnamen zeigen diese Farbe', () => {
  const soll = { 'Gold Coins': 'citrin', 'Lime Blossom': 'peridot', 'Ruby Crown': 'rubin', 'Emerald Palace': 'smaragd', 'Garnet Wreath': 'granat', 'Royal Blue': 'saphir', 'Lemon Garden': 'citrin', 'Emerald Sun': 'smaragd', 'Turquoise Dream': 'tuerkis', 'Amethyst Garden': 'amethyst' };
  for (const [titel, stein] of Object.entries(soll)) {
    const b = katalog.find((x) => x.titel === titel); let da = 0, alle = 0;
    for (const s of ausrollen(b)) { const f = s.l * s.b; alle += f; if (b.steine[s.z].stein === stein) da += f; }
    assert.ok(da / alle >= 0.2, `${titel}: ${stein} nur ${Math.round(100 * da / alle)} %`);
  }
});
