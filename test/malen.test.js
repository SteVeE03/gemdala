// Doppeltippen mit echten Fingern: Dauer, Pause und Wackeln an den Grenzen.
import test from 'node:test';
import assert from 'node:assert/strict';

let uhr = 0, bild;
const nichts = () => {};
const knoten = () => {
  const h = {};
  return { h, style: {}, classList: { add: nichts, remove: nichts }, addEventListener: (t, f) => { h[t] = f; }, setAttribute: nichts, append: nichts, replaceChildren: nichts, scrollTo: nichts, setPointerCapture: nichts, clientWidth: 400, getBoundingClientRect: () => ({ left: 0, top: 0, bottom: 0, width: 400, height: 400 }) };
};
Object.assign(globalThis, { matchMedia: () => ({ matches: true }), addEventListener: nichts, window: globalThis, document: { hidden: false, addEventListener: nichts, createElement: knoten }, requestAnimationFrame: (f) => { bild = f; return 1; }, cancelAnimationFrame: nichts, devicePixelRatio: 1 });
performance.now = () => uhr;
const { Malen } = await import('../public/js/malen.js');

function oeffne(zeichne = nichts) {
  const flaeche = knoten(), leiste = { ...knoten(), getBoundingClientRect: () => ({ top: 400, left: 0, width: 400, height: 0 }) };
  const dom = { flaeche, leiste, ...Object.fromEntries(['kopf', 'name', 'rest', 'bahn', 'hinweis', 'film'].map((n) => [n, knoten()])) };
  const m = new Malen({ zeichne, groesse: nichts, setzeBild: nichts, flug: nichts, funke: nichts, partikel: [] }, { lade: (_, n) => ({ gesetzt: new Uint8Array(n), zahl: 0, reihe: [] }), sichere: nichts }, dom);
  // Getippt wird auf eine Mulde der nicht gewählten Zahl, es setzt also keinen Stein
  m.oeffne({ id: 'x', titel: 'x', steine: [{ stein: 'perle', schliff: 'rund' }, { stein: 'onyx', schliff: 'rund' }] }, [{ x: 400, y: 400, l: 10, b: 10, z: 0, w: 0 }, { x: 0, y: 0, l: 10, b: 10, z: 1, w: 0 }]);
  return { m, dom };
}

function doppelt(dauer, pause, weg) {
  const { m, dom: { flaeche } } = oeffne();
  m.sicht.s = 3; m.fahrt = null;
  const e = (x) => ({ pointerId: 1, clientX: x, clientY: 200, preventDefault: nichts });
  for (let i = 0; i < 2; i++) {
    flaeche.h.pointerdown(e(200)); if (weg) flaeche.h.pointermove(e(200 + weg));
    uhr += dauer; flaeche.h.pointerup(e(200 + weg)); if (!i) uhr += pause;
  }
  return !!m.fahrt;
}

for (const [dauer, pause, weg, soll] of [[20, 100, 0, true], [120, 100, 0, true], [299, 100, 0, true], [300, 100, 0, false], [100, 349, 0, true], [100, 350, 0, false], [100, 100, 5, true], [100, 100, 6, false]])
  test(`Doppeltippen: ${dauer} ms gedrückt, ${pause} ms Pause, ${weg} px Weg`, () => assert.equal(doppelt(dauer, pause, weg), soll));

test('Steinleiste: gezeichnete Steine sitzen auf ihren Tasten, auch wenn die Bahn mittig steht', () => {
  let o;
  const { m } = oeffne((x) => { o = x; });
  m.knoepfe.forEach((k, z) => { k.getBoundingClientRect = () => ({ left: 88 + 66 * z }); });
  uhr += 1000; bild();
  assert.deepEqual(o.leiste.steine.map((s) => s.x), [88 + 33, 88 + 66 + 33]);
});
