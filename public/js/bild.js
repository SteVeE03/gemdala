// Bildformat: Gruppen zu einzelnen Steinen ausrollen, Bilder prüfen, Treffer finden.
import { STEINE, SCHLIFFE, MAX_ZAHLEN, umriss } from './steine.js';

/** Rollt die Gruppen eines Bildes zu Steinen aus. Die Reihenfolge ist der Schlüssel zum Spielstand. */
export function ausrollen(bild) {
  const steine = [];
  for (const g of bild.gruppen) {
    const neu = [];
    const setze = (x, y, w) => neu.push({ z: g.z, l: g.l, b: g.b, x, y, w: w + (g.rot ?? 0) });
    if (g.art === 'ring') {
      for (let i = 0; i < g.n; i++) {
        const w = g.a + (2 * Math.PI * i) / g.n;
        setze(g.r * Math.cos(w), g.r * Math.sin(w), w);
      }
    } else if (g.art === 'linie') {
      const w = Math.atan2(g.y2 - g.y1, g.x2 - g.x1);
      for (let i = 0; i < g.n; i++) {
        const t = i / (g.n - 1);
        setze(g.x1 + (g.x2 - g.x1) * t, g.y1 + (g.y2 - g.y1) * t, w);
      }
    } else if (g.art === 'bogen') {
      const N = 720, punkt = (w) => [g.x + g.rx * Math.cos(w), g.y + g.ry * Math.sin(w)];
      const winkel = (k) => g.a0 + ((g.a1 - g.a0) * k) / N;
      const weg = [0];
      for (let k = 1; k <= N; k++) {
        const [ax, ay] = punkt(winkel(k - 1)), [bx, by] = punkt(winkel(k));
        weg.push(weg[k - 1] + Math.hypot(bx - ax, by - ay));
      }
      const rund = Math.abs(Math.abs(g.a1 - g.a0) - 2 * Math.PI) < 1e-9; // geschlossen: Anfang = Ende
      for (let i = 0, k = 1; i < g.n; i++) {
        const ziel = (weg[N] * i) / (rund ? g.n : g.n - 1);
        while (k < N && weg[k] < ziel) k++;
        const w = winkel(k - 1 + (ziel - weg[k - 1]) / (weg[k] - weg[k - 1]));
        setze(...punkt(w), Math.atan2(Math.sin(w) / g.ry, Math.cos(w) / g.rx));
      }
    } else if (g.art === 'gitter') {
      for (let j = 0; j < g.ny; j++)
        for (let i = 0; i < g.nx; i++)
          setze(g.x + i * g.dx + (j % 2 ? g.versatz ?? 0 : 0), g.y + j * g.dy, 0);
    } else if (g.art === 'frei') { // gleiche Steine an freien Orten: x, y, Drehung in Tausendstel
      for (let i = 0; i < g.n; i++) setze(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2] / 1000);
    } else if (g.art === 'eins') {
      setze(g.x, g.y, 0);
    } else {
      throw new Error(`Unbekannte Gruppe: ${g.art}`);
    }
    for (const s of neu) steine.push(s);
    if (g.spiegel) for (const s of neu) steine.push({ ...s, x: -s.x, w: Math.PI - s.w });
  }
  return steine;
}

/** Anzahl der Steine, ohne sie auszurollen. */
export const anzahl = (bild) => bild.gruppen.reduce((n, g) => n + (g.art === 'gitter' ? g.nx * g.ny : g.art === 'eins' ? 1 : g.n) * (g.spiegel ? 2 : 1), 0);

/** Eckpunkte eines Steins im Bild (konvexe Hülle), rundum um `luft` vergrößert. */
export function ecken(s, schliff, luft = 0) {
  const c = Math.cos(s.w), n = Math.sin(s.w), hl = s.l / 2 + luft, hb = s.b / 2 + luft;
  return umriss(schliff).map(([x, y]) => [s.x + x * hl * c - y * hb * n, s.y + x * hl * n + y * hb * c]);
}

const eckig = { quadrat: 1, baguette: 1, kissen: 1, trillion: 1 };
/** Radius des kleinsten Kreises um die Mitte, der den Stein sicher enthält. */
export const umkreis = (s, schliff) => (eckig[schliff] ? Math.hypot(s.l, s.b) : Math.max(s.l, s.b) * (schliff === 'herz' ? 1.2 : 1)) / 2;

function getrennt(A, B) {
  const n = A.length, m = B.length;
  let ax = A[n - 1][0], ay = A[n - 1][1];
  for (let i = 0; i < n; i++) {
    const bx = A[i][0], by = A[i][1], nx = by - ay, ny = ax - bx, len = Math.sqrt(nx * nx + ny * ny);
    if (len >= 1e-9) {
      // A liegt auf der Seite <= grenze, da die Hülle gegen den Uhrzeigersinn läuft
      const grenze = nx * ax + ny * ay - 0.01 * len;
      let k = 0;
      while (k < m && nx * B[k][0] + ny * B[k][1] >= grenze) k++;
      if (k === m) return true;
    }
    ax = bx; ay = by;
  }
  return false;
}

/** Überlappen sich zwei Steine? `luft` ist der verlangte Mindestabstand. */
export function ueberlappt(s, ss, t, ts, luft = 0) {
  const d = Math.hypot(s.x - t.x, s.y - t.y);
  if (d >= umkreis(s, ss) + umkreis(t, ts) + luft) return false;
  if (ss === 'rund' && ts === 'rund') return d < (s.l + t.l) / 2 + luft - 0.01;
  const A = ecken(s, ss, luft), B = (t.ecken ??= ecken(t, ts));
  return !getrennt(A, B) && !getrennt(B, A);
}

/** Raster für schnelle Nachbarsuche. Bewusst ohne Set und Iteratoren, das ist die heißeste Stelle des Generators. */
export class Raster {
  constructor(zelle = 50) { this.zelle = zelle; this.fach = new Map(); this.runde = 0; }
  #jedes(x, y, r, tu) {
    const z = this.zelle, i0 = Math.floor((x - r) / z), i1 = Math.floor((x + r) / z), j1 = Math.floor((y + r) / z);
    for (let j = Math.floor((y - r) / z); j <= j1; j++) for (let i = i0; i <= i1; i++) tu(i * 1000 + j);
  }
  rein(s, r) { this.#jedes(s.x, s.y, r, (k) => { const f = this.fach.get(k); if (f) f.push(s); else this.fach.set(k, [s]); }); }
  raus(s, r) { this.#jedes(s.x, s.y, r, (k) => { const f = this.fach.get(k); f.splice(f.lastIndexOf(s), 1); }); }
  /** Alle Steine in den berührten Fächern, jeder einmal. */
  nahe(x, y, r) {
    const m = [], runde = ++this.runde;
    this.#jedes(x, y, r, (k) => {
      const f = this.fach.get(k);
      if (f) for (let i = 0; i < f.length; i++) if (f[i].runde !== runde) { f[i].runde = runde; m.push(f[i]); }
    });
    return m;
  }
}

export const STUFEN = {
  kurz: { name: 'Short', steine: [150, 300], zahlen: [4, 9] },
  mittel: { name: 'Medium', steine: [500, 900], zahlen: [6, 14] },
  lang: { name: 'Long', steine: [1500, 2500], zahlen: [8, 20] },
  meister: { name: 'Master', steine: [2600, 3800], zahlen: [12, MAX_ZAHLEN] },
};

/** Nur die Form: Lässt sich das Bild gefahrlos anzeigen? */
export function istBild(b) {
  return !!b && typeof b.id === 'string' && typeof b.titel === 'string' && !!STUFEN[b.stufe]
    && Array.isArray(b.steine) && b.steine.every((p) => STEINE[p.stein] && SCHLIFFE[p.schliff])
    && Array.isArray(b.gruppen) && b.gruppen.length > 0
    && b.gruppen.every((g) => b.steine[g.z] && g.l > 0 && g.b > 0);
}

/** Prüft alle Bedingungen an ein gutes Bild (Figuren sind bis zum Rand belegt und dürfen mehr Steine haben) und liefert die Verstöße als Texte. */
export function pruefe(bild) {
  if (!istBild(bild)) return ['Form ungültig'];
  const f = [], st = ausrollen(bild), stufe = STUFEN[bild.stufe];
  const [n0, n] = stufe.steine, n1 = bild.art === 'figur' ? 4500 : n, [z0, z1] = stufe.zahlen;
  if (st.length < n0 || st.length > n1) f.push(`${st.length} Steine`);
  if (bild.steine.length < z0 || bild.steine.length > z1) f.push(`${bild.steine.length} Zahlen`);
  const benutzt = new Set(st.map((s) => s.z));
  for (let z = 0; z < bild.steine.length; z++) if (!benutzt.has(z)) f.push(`Zahl ${z + 1} unbenutzt`);
  if (new Set(bild.steine.map((p) => p.stein + p.schliff)).size < bild.steine.length) f.push('Stein und Schliff doppelt');
  const raster = new Raster();
  for (const s of st) {
    const schliff = bild.steine[s.z].schliff, r = umkreis(s, schliff);
    if (![s.x, s.y, s.w].every(Number.isFinite)) { f.push('Keine Zahl'); break; }
    if (Math.min(s.l, s.b) < 7) f.push(`Kante ${Math.min(s.l, s.b)}`);
    if (ecken(s, schliff).some(([x, y]) => Math.abs(x) > 500 || Math.abs(y) > 500)) f.push('Außerhalb');
    for (const t of raster.nahe(s.x, s.y, r))
      if (ueberlappt(s, schliff, t, bild.steine[t.z].schliff)) f.push(`Überlappung bei ${s.x.toFixed()},${s.y.toFixed()}`);
    raster.rein(s, r);
  }
  return f;
}

/** Halbmesser, mit dem ein Stein auf den Finger reagiert (ohne Zugabe). */
export const griff = (s) => (s.l + s.b) / 4;

/**
 * Welche der Steine `auswahl` (Nummern) liegen auf der Strecke von (x0,y0) nach (x1,y1)?
 * Alles in Bildkoordinaten. Ergebnis in der Reihenfolge entlang der Strecke.
 */
export function treffer(steine, auswahl, x0, y0, x1, y1, zugabe) {
  const dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy, gefunden = [];
  for (const i of auswahl) {
    const s = steine[i], r = griff(s) + zugabe;
    const t = q ? Math.max(0, Math.min(1, ((s.x - x0) * dx + (s.y - y0) * dy) / q)) : 0;
    if ((x0 + t * dx - s.x) ** 2 + (y0 + t * dy - s.y) ** 2 <= r * r) gefunden.push([t, i]);
  }
  return gefunden.sort((a, b) => a[0] - b[0]).map((g) => g[1]);
}
