import test from 'node:test';
import assert from 'node:assert/strict';
import { ausrollen, pruefe, treffer, ueberlappt, istBild } from '../public/js/bild.js';
import { erzeuge } from '../public/js/generator.js';
import { Ablage, packe, entpacke } from '../public/js/stand.js';
import { SCHLIFF_NAMEN } from '../public/js/steine.js';

const nah = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} statt ${b}`);
const roll = (g) => ausrollen({ gruppen: [{ z: 0, l: 10, b: 10, ...g }] });

test('ring: Spitzen zeigen nach außen', () => {
  const s = roll({ art: 'ring', n: 4, r: 100, a: 0 });
  assert.equal(s.length, 4); nah(s[1].x, 0); nah(s[1].y, 100); nah(s[1].w, Math.PI / 2);
});
test('linie: beide Enden, Spitze in Laufrichtung', () => {
  const s = roll({ art: 'linie', n: 3, x1: 0, y1: 0, x2: 0, y2: 50 });
  assert.deepEqual(s.map((q) => q.y), [0, 25, 50]); nah(s[0].w, Math.PI / 2);
});
test('bogen: offen mit beiden Enden, geschlossen ohne doppelten Stein, gleiche Abstände', () => {
  const offen = roll({ art: 'bogen', x: 0, y: 0, rx: 100, ry: 100, a0: 0, a1: Math.PI, n: 5 });
  nah(offen[0].x, 100, 0.01); nah(offen[4].x, -100, 0.01);
  const zu = roll({ art: 'bogen', x: 0, y: 0, rx: 200, ry: 80, a0: 0, a1: 2 * Math.PI, n: 24 });
  const d = zu.map((q, i) => { const p = zu[(i + 1) % 24]; return Math.hypot(p.x - q.x, p.y - q.y); });
  assert.ok(Math.min(...d) > 0.85 * Math.max(...d));
});
test('gitter: ungerade Zeilen versetzt; eins: ein Stein; rot dreht zusätzlich', () => {
  const s = roll({ art: 'gitter', x: 0, y: 0, dx: 10, dy: 20, nx: 2, ny: 2, versatz: 5 });
  assert.deepEqual(s.map((q) => [q.x, q.y]), [[0, 0], [10, 0], [5, 20], [15, 20]]);
  assert.deepEqual(roll({ art: 'eins', x: 3, y: 4, rot: 1 }).map((q) => [q.x, q.y, q.w]), [[3, 4, 1]]);
});
test('spiegel: Kopie an der senkrechten Achse, nach den eigenen Steinen', () => {
  const s = roll({ art: 'linie', n: 2, x1: 10, y1: 0, x2: 20, y2: 10, spiegel: true });
  assert.deepEqual(s.map((q) => q.x), [10, 20, -10, -20]); nah(s[2].w, Math.PI - Math.PI / 4);
});
test('unbekannte Gruppe wird abgelehnt', () => assert.throws(() => roll({ art: 'quatsch' })));

test('Überlappung: jeder Schliff mit sich selbst und mit Abstand', () => {
  for (const s of SCHLIFF_NAMEN) {
    const a = { x: 0, y: 0, w: 0.3, l: 20, b: 20 };
    assert.ok(ueberlappt(a, s, { ...a, x: 5 }, s), s);
    assert.ok(!ueberlappt(a, s, { ...a, x: 40 }, s), s);
  }
  // Zwei Rauten Ecke an Seite: Kreise allein würden hier falsch entscheiden
  const q = { x: 0, y: 0, w: 0, l: 20, b: 20 };
  assert.ok(!ueberlappt(q, 'quadrat', { ...q, x: 21, w: 0 }, 'quadrat'));
  assert.ok(ueberlappt(q, 'quadrat', { ...q, x: 21, w: Math.PI / 4 }, 'quadrat'));
});

test('pruefe erkennt schlechte Bilder', () => {
  const gut = erzeuge('mandala', 'kurz', 1);
  assert.deepEqual(pruefe(gut), []);
  const kopie = () => JSON.parse(JSON.stringify(gut));
  let b = kopie(); b.gruppen.push(b.gruppen[0]); assert.ok(pruefe(b).some((f) => f.startsWith('Überlappung')));
  b = kopie(); b.steine.push({ stein: 'onyx', schliff: 'herz' }); assert.ok(pruefe(b).some((f) => f.includes('unbenutzt')));
  b = kopie(); b.steine[1] = b.steine[0]; assert.ok(pruefe(b).includes('Stein und Schliff doppelt'));
  b = kopie(); b.gruppen[1].l = 5; assert.ok(pruefe(b).some((f) => f.startsWith('Kante')));
  assert.ok(!istBild({})); assert.ok(!istBild(null));
});
test('gleicher Start ergibt das gleiche Bild', () => assert.deepEqual(erzeuge('muster', 'mittel', 7), erzeuge('muster', 'mittel', 7)));

// ---------------------------------------------------------------- Speichern
const kasten = (voll = false) => {
  const m = new Map();
  return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k),
    setItem(k, v) { if (this.voll) throw new Error('QuotaExceeded'); m.set(k, v); }, voll };
};
test('Bitfeld hin und zurück, 2000 Steine unter 400 Zeichen', () => {
  for (const n of [1, 7, 8, 9, 2000]) { const g = Uint8Array.from({ length: n }, (_, i) => (i * 7) % 3 === 0 ? 1 : 0); assert.deepEqual(entpacke(packe(g), n), g); }
  assert.ok(packe(new Uint8Array(2000)).length < 400);
});
test('Stand sichern und laden', () => {
  const a = new Ablage(kasten(), undefined, () => 42); a.sichere('x', Uint8Array.of(1, 0, 1));
  assert.deepEqual(a.lade('x', 3), { gesetzt: Uint8Array.of(1, 0, 1), zahl: 2, zeit: 42, reihe: [] });
});
test('beschädigter oder unpassender Stand wird aufgehoben', () => {
  for (const [roh, n] of [['{kaputt', 3], ['{"n":3,"b":"AQID"}', 3], ['{"n":4,"t":1,"b":"AQ=="}', 3], ['null', 3], ['{"n":3,"b":"%%%"}', 3]]) {
    const k = kasten(); k.m.set('gemdala:stand:x', roh);
    const a = new Ablage(k); assert.equal(a.lade('x', n).zahl, 0);
    a.sichere('x', Uint8Array.of(1, 1, 1));
    assert.ok([...k.m].some(([s, v]) => s.startsWith('gemdala:alt:') && v === roh), roh);
  }
});
test('lässt sich ein beschädigter Stand nicht sichern, bleibt er unangetastet', () => {
  const k = kasten(true), rufe = []; k.m.set('gemdala:stand:x', '{kaputt');
  const a = new Ablage(k, (t) => rufe.push(t)); a.lade('x', 3); k.voll = false;
  assert.equal(a.sichere('x', Uint8Array.of(1, 1, 1)), false); assert.equal(k.m.get('gemdala:stand:x'), '{kaputt'); assert.ok(rufe.length);
});
test('Schreibfehler werden gemeldet', () => {
  const rufe = []; assert.equal(new Ablage(kasten(true), (t) => rufe.push(t)).sichere('x', new Uint8Array(3)), false);
  assert.deepEqual(rufe, ['Could not save']);
});
test('eigene Bilder: Kaputtes stört die anderen nicht, Löschen entfernt auch den Stand', () => {
  const k = kasten(), a = new Ablage(k), b = erzeuge('mandala', 'kurz', 2);
  k.m.set('gemdala:bild:schlecht', '{'); a.sichereBild(b); a.sichere(b.id, new Uint8Array(5));
  assert.deepEqual(a.eigene().map((q) => q.id), [b.id]); a.loescheBild(b.id);
  assert.deepEqual([...k.m.keys()], ['gemdala:bild:schlecht']);
});

// ---------------------------------------------------------------- Wischen
test('schnelles Wischen: auch zwischen zwei weit entfernten Punkten wird jeder Stein getroffen', () => {
  const st = roll({ art: 'linie', n: 60, x1: -400, y1: 0, x2: 400, y2: 0 }), alle = st.map((_, i) => i);
  assert.deepEqual(treffer(st, alle, -420, 3, 420, -3, 2), alle);
  assert.deepEqual(treffer(st, alle, 420, 3, -420, -3, 2), [...alle].reverse());
  assert.deepEqual(treffer(st, alle, -420, 30, 420, 30, 2), []);
  assert.deepEqual(treffer(st, [5], -420, 0, 420, 0, 2), [5]);
  assert.deepEqual(treffer(st, alle, -400, 0, -400, 0, 1), [0]);
});

test('Setzreihenfolge bleibt erhalten, Unsinn darin gefährdet den Stand nicht', () => {
  const k = kasten(), a = new Ablage(k), g = new Uint8Array(700); const reihe = [699, 3, 256, 0]; for (const i of reihe) g[i] = 1;
  a.sichere('x', g, reihe); assert.deepEqual(a.lade('x', 700).reihe, reihe);
  const e = JSON.parse(k.m.get('gemdala:stand:x'));
  for (const r of [undefined, 5, '%%%', btoa('\x00\x03\x00\x03\x00\x07\xff\xff\x01')]) {
    k.m.set('gemdala:stand:x', JSON.stringify({ ...e, r })); const s = a.lade('x', 700);
    assert.equal(s.zahl, 4); assert.ok(s.reihe.every((i) => g[i]) && new Set(s.reihe).size === s.reihe.length);
  }
});
test('Generator schrumpft sich nicht fest (Startwert 1158 lief einmal endlos)', { timeout: 20000 }, () => assert.deepEqual(pruefe(erzeuge('mandala', 'meister', 1158)), []));
