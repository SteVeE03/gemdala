import test from 'node:test';
import assert from 'node:assert/strict';
import { Kippen, schwerkraft } from '../public/js/kippen.js';

const fenster = (frage) => { const h = new Set(); return { h, isSecureContext: true, DeviceOrientationEvent: frage ? { requestPermission: frage } : {}, matchMedia: () => ({ matches: true }), addEventListener: (_, f) => h.add(f), removeEventListener: (_, f) => h.delete(f), kippe: (beta, gamma) => h.forEach((f) => f({ beta, gamma })) }; };

test('Schwerkraft springt nicht, wenn das Handy über die Senkrechte kippt', () => {
  const a = schwerkraft(89, 20), b = schwerkraft(91, -20); // so melden Handys fast dieselbe Lage
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02);
});
test('Kippen: folgt der Bewegung, ruht in ruhiger Hand, Abschalten räumt auf', async () => {
  let n = 0; const w = fenster(async () => 'granted'), k = new Kippen(w, () => n++);
  assert.equal(await k.an(), 'granted');
  w.kippe(null, null); assert.equal(k.wert, null); // Rechner ohne Sensor
  w.kippe(40, 0); w.kippe(40.1, 0); assert.equal(n, 0);
  for (let i = 0; i < 90; i++) w.kippe(40, 25);
  assert.ok(n > 5 && Math.abs(k.wert[0] - schwerkraft(40, 25)[0]) < 0.001);
  k.aus(); assert.equal(w.h.size, 0); assert.equal(k.wert, null);
});
test('Kippen: ein Ruck gleitet, statt zu springen', async () => {
  const w = fenster(), k = new Kippen(w); await k.an(); w.kippe(40, -40);
  for (let i = 0; i < 20; i++) { const [x, y] = k.wert; w.kippe(40, 40); assert.ok(Math.hypot(k.wert[0] - x, k.wert[1] - y) < 0.0101); }
});
test('Kippen: abgelehnt oder ohne Berührung gerufen hört auf nichts', async () => {
  for (const [frage, soll] of [[async () => 'denied', 'denied'], [async () => { throw new Error('NotAllowedError'); }, 'spaeter']]) {
    const w = fenster(frage), k = new Kippen(w); assert.equal(await k.an(), soll); assert.equal(w.h.size, 0);
  }
  assert.equal(new Kippen({ ...fenster(), isSecureContext: false }).moeglich, false);
});
