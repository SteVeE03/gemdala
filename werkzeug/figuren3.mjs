// Mosaike nur aus quadratischen Steinen (30.12.2026): ein lückenloses Raster, die zuletzt gemalte Form gewinnt.
import { kurve, ellipse, band, verlauf, tiefe } from './leinwand.mjs';
import { zufallAus } from '../public/js/generator.js';

const { PI, cos, sin, hypot, abs, max, min, floor, round, exp } = Math;

class Mosaik {
  /** n Steine je Seite. Farben sind Namen oder Funktionen (x, y, streu) mit Name oder null (bleibt, wie es war). */
  constructor(n, start) {
    this.n = n; this.d = floor(9900 / n) / 10; this.r = zufallAus(start);
    this.feld = Array(n * n); this.streu = Array.from(this.feld, () => this.r());
  }
  male(farbe, form) {
    const { n, d } = this;
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) - (n - 1) / 2) * d, y = (floor(i / n) - (n - 1) / 2) * d;
      if (form && tiefe(form, x, y) >= 0) continue;
      this.feld[i] = (typeof farbe === 'function' ? farbe(x, y, this.streu[i]) : farbe) ?? this.feld[i];
    }
  }
  /** Linie mit fester oder veränderlicher Dicke. */
  zug(farbe, punkte, dick) { this.male(farbe, band(kurve(punkte), typeof dick === 'function' ? dick : () => dick / 2)); }
  punkt(farbe, x, y, r = this.d * 0.6) { this.male(farbe, ellipse(x, y, r)); }
  fertig(name, titel, stufe) {
    const { n, d } = this, l = floor((d - 0.9) * 2) / 2, sorten = [...new Set(this.feld)], ort = (i) => round((i - (n - 1) / 2) * d * 10) / 10;
    const gruppen = sorten.map((s, z) => { const p = this.feld.flatMap((f, i) => (f === s ? [ort(i % n), ort(floor(i / n)), 0] : [])); return { art: 'frei', z, l, b: l, n: p.length / 3, p }; });
    return { id: `figur-${name}`, titel, art: 'quadrat', stufe, neu: 1, steine: sorten.map((stein) => ({ stein, schliff: 'quadrat' })), gruppen };
  }
}
/** Farbverlauf, dessen Übergänge ausfransen: t von 0 bis 1. */
const stufen = (liste, t, s, weich = 0.9) => liste[max(0, min(liste.length - 1, round(t * (liste.length - 1) + (s - 0.5) * weich)))];
const teile = (t) => t.split(' ');

function nordlicht() {
  const m = new Mosaik(60, 11), ufer = 215;
  const himmel = (x, y, s) => {
    for (const [f, y0, a, w, ph, h] of [[teile('peridot peridot smaragd smaragd turmalin'), -60, 62, 0.0085, 0.4, 170], [teile('tuerkis tuerkis topas'), -215, 55, 0.0075, 2.2, 95], [teile('rhodolith rhodolith amethyst amethyst'), -310, 50, 0.0095, 4.3, 130]]) {
      const u = y0 - x * 0.2 + a * sin(x * w + ph) - y, lang = h * (0.8 + 0.2 * sin(x * 0.03 + ph * 3));
      if (u > 0 && u < lang) return stufen(f, u / lang, s, 0.7);
    }
    return s > 0.965 ? 'diamant' : stufen(teile('onyx saphir saphir tansanit'), (y + 500) / 640, s, 1);
  };
  const berge = kurve([[-560, 60], [-430, -20], [-330, 90], [-215, -75], [-120, 60], [-30, 0], [70, 110], [190, -60], [300, 70], [400, 5], [560, 120]], false, 6);
  const kante = (x) => { const i = berge.findIndex((p) => p[0] >= x), [a, b] = [berge[i - 1], berge[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
  const land = (x, y, s) => { const t = y - kante(x) - 14 * sin(x * 0.09); const licht = kante(x + 14) < kante(x - 14), zacke = 26 * abs(((x + 1000) % 66) / 33 - 1); return y < kante(x) ? himmel(x, y, s) : t < 58 + zacke ? (licht ? 'diamant' : 'mondstein') : licht ? 'rauchquarz' : 'onyx'; };
  m.male((x, y, s) => (y < ufer ? land(x, y, s) : sin(y * 0.4 + sin(x * 0.02)) > 0.5 ? 'saphir' : stufen(teile('tuerkis smaragd peridot smaragd saphir'), (y - ufer) / 190, s, 1.3)));
  m.male((x, y, s) => (s > 0.4 ? 'onyx' : 'turmalin'), [[-560, 205], [-140, 212], [60, 222], [-140, 236], [-560, 250]]);
  const tanne = (x, fuss, h) => { for (let k = 0; k < 5; k++) { const o = fuss - h + (h * 0.8 * k) / 5, b = h * (0.09 + 0.058 * k); m.male((_, __, s) => (s > 0.72 ? 'turmalin' : 'onyx'), [[x, o], [x + b, o + h * 0.3], [x - b, o + h * 0.3]]); } m.male('onyx', [[x - 9, fuss - 40], [x + 9, fuss - 40], [x + 9, fuss], [x - 9, fuss]]); };
  tanne(-455, 250, 300); tanne(-360, 236, 200); tanne(-395, 330, 230);
  m.male((x, y, s) => (sin(x * 0.012 + y * 0.03) + s > 1.25 ? 'mondstein' : 'diamant'), kurve([[-560, 400], [-300, 350], [-20, 392], [220, 445], [560, 375], [560, 560], [-560, 560]], true));
  m.male('rauchquarz', [[-90, 330], [75, 330], [75, 420], [-90, 420]]); m.male('rubin', [[-125, 340], [-60, 262], [50, 262], [112, 340]]); m.male('diamant', [[-78, 284], [-60, 256], [50, 256], [70, 284]]);
  m.male('citrin', [[-62, 352], [-28, 352], [-28, 386], [-62, 386]]); m.male('mandarin', [[20, 350], [50, 350], [50, 420], [20, 420]]);
  tanne(-430, 490, 170); tanne(425, 480, 380); tanne(300, 470, 215); m.zug('rauchquarz', [[-15, 425], [-40, 460], [30, 485], [10, 540]], 34);
  return m.fertig('quadrat-nordlicht', 'Aurora Cabin', 'meister');
}

function segelabend() {
  const m = new Mosaik(60, 21), meer = 130, sx = -170, sy = 20;
  m.male((x, y, s) => {
    const r = hypot(x - sx, y - sy);
    if (y < meer) return r < 92 ? (r < 60 ? 'diamant' : 'citrin') : stufen(teile('citrin mandarin feueropal rhodolith amethyst tansanit saphir'), (r - 92) / 620, s, 0.9);
    const t = (y - meer) / 370, glanz = abs(x - sx + 20 * sin(y * 0.09)) < 46 + t * 110;
    if (glanz && s < 0.72 - t * 0.25) return s < 0.2 ? 'diamant' : s < 0.45 ? 'citrin' : 'mandarin';
    return sin(y * 0.19 + 1.4 * sin(x * 0.014 + y * 0.02)) + (s - 0.5) > 0.55 ? (t < 0.45 ? 'rhodolith' : 'topas') : stufen(teile('amethyst tansanit saphir saphir turmalin'), t, s, 0.9);
  });
  const wolke = (x, y, b, f) => { for (const [u, v, r] of [[-1, 0.1, 0.42], [-0.45, -0.12, 0.55], [0.15, -0.2, 0.62], [0.7, 0, 0.5], [1.2, 0.14, 0.32]]) m.male((_, Y, s) => (Y < y - b * 0.12 + (s - 0.5) * 14 ? f[0] : f[1]), ellipse(x + u * b, y + v * b, r * b, r * b * 0.42)); };
  wolke(190, -330, 150, ['rosenquarz', 'rhodolith']); wolke(-330, -260, 105, ['morganit', 'feueropal']); wolke(400, -130, 100, ['morganit', 'rosenquarz']); wolke(20, -200, 70, ['morganit', 'feueropal']);
  m.male((x, y, s) => (s > 0.65 ? 'turmalin' : 'onyx'), kurve([[-560, 150], [-500, 82], [-430, 60], [-375, 100], [-330, 138], [-420, 160], [-560, 165]], true));
  const bx = 190;
  m.male('onyx', [[bx - 5, -230], [bx + 13, -230], [bx + 13, 210], [bx - 5, 210]]);
  m.male((x, y) => (y > 100 && y < 135 ? 'rubin' : x + y * 0.1 > 330 ? 'morganit' : 'perle'), kurve([[bx + 26, -215], [bx + 110, -80], [bx + 185, 70], [bx + 205, 168], [bx + 26, 175]], true, 5));
  m.male((x, y, s) => (x < bx - 85 - (y - 60) * 0.2 ? 'morganit' : y > 100 && y < 135 ? 'rubin' : 'perle'), [[bx - 22, -180], [bx - 22, 172], [bx - 165, 172]]);
  m.male('rubin', [[bx + 14, -262], [bx + 72, -245], [bx + 14, -226]]);
  m.male((x, y) => (y < 222 ? 'citrin' : 'rubin'), [[bx - 195, 200], [bx + 232, 200], [bx + 175, 278], [bx - 135, 278]]);
  m.male((x, y, s) => (s < 0.45 ? 'perle' : s < 0.62 ? 'rubin' : null), kurve([[bx - 120, 296], [bx + 160, 296], [bx + 100, 385], [bx + 20, 450], [bx - 60, 380]], true));
  m.male((x, y, s) => (s > 0.4 ? 'perle' : 'topas'), [[bx - 215, 276], [bx + 245, 276], [bx + 205, 296], [bx - 180, 296]]);
  for (const [x, y, g] of [[-60, -350, 1], [-140, -400, 0.8], [30, -400, 0.7]]) { m.zug('onyx', [[x - 62 * g, y - 26 * g], [x - 30 * g, y - 32 * g], [x, y]], 16); m.zug('onyx', [[x, y], [x + 30 * g, y - 36 * g], [x + 62 * g, y - 28 * g]], 16); }
  return m.fertig('quadrat-segelabend', 'Evening Sail', 'meister');
}

function fuchs() {
  const m = new Mosaik(60, 31), X = 60, Y = 30, w = -0.16;
  const P = (p) => p.map(([u, v]) => [X + u * cos(w) - v * sin(w), Y + u * sin(w) + v * cos(w)]);
  const lichter = Array.from({ length: 24 }, () => [(m.r() * 2 - 1) * 500, (m.r() * 2 - 1) * 500, 38 + m.r() * 62, teile('citrin titanit turmalin rubin smaragd granat')[floor(m.r() * 6)]]);
  m.male((x, y, s) => stufen(teile('smaragd turmalin rauchquarz granat granat'), (y + x * 0.35 + 640) / 1280, s, 1.5));
  for (const [x, y, r, f] of lichter) m.male((a, b, s) => (hypot(a - x, b - y) > r * 0.72 && s > 0.6 ? null : f), ellipse(x, y, r));
  const fell = (x, y, s) => (s > 0.86 ? 'mandarin' : 'feueropal');
  m.male((x, y, s) => (s > 0.8 ? 'mandarin' : s < 0.16 ? 'granat' : 'feueropal'), kurve(P([[-190, 190], [-290, 330], [-340, 560], [330, 600], [300, 330], [190, 190]]), true));
  m.male((x, y, s) => (s > 0.8 ? 'diamant' : 'perle'), kurve(P([[-120, 215], [-150, 350], [-80, 560], [90, 570], [150, 350], [120, 215]]), true));
  m.male((x, y, s) => (s > 0.5 ? 'morganit' : 'rauchquarz'), ellipse(...P([[0, 250]])[0], 118, 66));
  for (const k of [-1, 1]) {
    m.male(fell, P([[k * 75, -190], [k * 262, -425], [k * 290, -60]])); m.male('onyx', P([[k * 205, -330], [k * 268, -440], [k * 282, -290]]));
    m.male((x, y, s) => (s > 0.7 ? 'rauchquarz' : 'morganit'), P([[k * 135, -195], [k * 225, -318], [k * 240, -130]]));
  }
  m.male(fell, kurve(P([[0, -235], [130, -215], [250, -90], [292, 55], [180, 130], [70, 235], [0, 275], [-70, 235], [-180, 130], [-292, 55], [-250, -90], [-130, -215]]), true));
  m.male('mandarin', kurve(P([[0, -225], [62, -150], [34, 20], [0, 90], [-34, 20], [-62, -150]]), true));
  for (const k of [-1, 1]) {
    m.male((x, y, s) => (s > 0.88 ? 'diamant' : 'perle'), kurve(P([[k * 292, 52], [k * 190, 42], [k * 95, 95], [k * 48, 165], [k * 18, 262], [k * 80, 232], [k * 185, 135]]), true));
    m.male('perle', kurve(P([[k * 150, -105], [k * 88, -78], [k * 98, -58], [k * 165, -80]]), true));
    m.male('onyx', kurve(P([[k * 62, 40], [k * 95, -18], [k * 150, -34], [k * 188, -8], [k * 150, 34], [k * 98, 42]]), true));
    m.male('citrin', ellipse(...P([[k * 124, 4]])[0], 34, 28)); m.male('onyx', ellipse(...P([[k * 122, 6]])[0], 15, 24)); m.punkt('diamant', ...P([[k * 122 + 14, -10]])[0], 9.5);
  }
  m.male((x, y, s) => (s > 0.85 ? 'diamant' : 'perle'), ellipse(...P([[0, 205]])[0], 62, 58));
  m.male('onyx', kurve(P([[-46, 150], [0, 134], [46, 150], [24, 188], [0, 200], [-24, 188]]), true)); m.punkt('diamant', ...P([[-14, 152]])[0], 9.5);
  m.zug('onyx', P([[0, 196], [0, 226]]), 15); m.zug('rauchquarz', P([[-48, 232], [-18, 242], [0, 226], [18, 242], [48, 232]]), 15);
  const blatt = (x, y, g, a, f, ader) => { const D = (u, v) => [x + g * (u * cos(a) - v * sin(a)), y + g * (u * sin(a) + v * cos(a))]; m.male((_, __, s) => (s > 0.84 ? 'mandarin' : f), [[0, -1], [0.22, -0.5], [0.62, -0.66], [0.5, -0.24], [1, -0.1], [0.56, 0.2], [0.6, 0.55], [0.12, 0.42], [0, 0.6], [-0.12, 0.42], [-0.6, 0.55], [-0.56, 0.2], [-1, -0.1], [-0.5, -0.24], [-0.62, -0.66], [-0.22, -0.5]].map((q) => D(...q))); m.zug(ader, [D(0, -0.6), D(0, 0.95)], 15); };
  blatt(-385, -330, 125, 0.5, 'rubin', 'citrin'); blatt(-395, 80, 105, -0.6, 'citrin', 'feueropal'); blatt(-350, 395, 130, 0.9, 'rubin', 'citrin'); blatt(415, 370, 118, -0.4, 'citrin', 'rubin'); blatt(430, -390, 85, 2.4, 'mandarin', 'granat');
  return m.fertig('quadrat-fuchs', 'Fox in Autumn Leaves', 'meister');
}

function tukan() {
  const m = new Mosaik(60, 41);
  m.male((x, y, s) => stufen(teile('topas tuerkis tuerkis smaragd turmalin'), (y - x * 0.3 + 640) / 1280, s, 1.2));
  const blatt = (x, y, a, l, b, f, ader) => { const D = (t, q) => [x + l * t * cos(a) - q * sin(a), y + l * t * sin(a) + q * cos(a)], h = verlauf(0, 0.72, 1, 0.92, 0.6, 0); const rand = Array.from({ length: 21 }, (_, i) => i / 20); m.male((_, __, s) => (s > 0.8 ? f[1] : f[0]), [...rand.map((t) => D(t, -b * h(t))), ...rand.reverse().map((t) => D(t, b * h(t)))]); m.zug(ader, [D(0, 0), D(0.92, 0)], 15); for (const t of [0.25, 0.42, 0.6, 0.76]) for (const k of [-1, 1]) m.zug(ader, [D(t, 0), D(t + 0.13, k * b * h(t + 0.1) * 0.85)], 13); };
  blatt(-540, -160, 0.45, 430, 92, ['turmalin', 'smaragd'], 'peridot'); blatt(-520, 300, -0.55, 420, 95, ['smaragd', 'turmalin'], 'peridot'); blatt(540, -470, 2.35, 420, 85, ['smaragd', 'turmalin'], 'peridot'); blatt(530, 190, 2.75, 330, 80, ['turmalin', 'smaragd'], 'peridot'); blatt(-330, -560, 1.35, 300, 72, ['peridot', 'smaragd'], 'turmalin'); blatt(330, 560, -1.9, 330, 80, ['peridot', 'smaragd'], 'turmalin');
  m.zug((x, y, s) => (s > 0.7 ? 'granat' : 'rauchquarz'), [[-560, 370], [-250, 330], [60, 345], [320, 300], [560, 322]], 58);
  m.male((x, y, s) => (s > 0.82 ? 'saphir' : 'onyx'), kurve([[-20, 280], [-90, 330], [-160, 500], [-90, 520], [-10, 400], [60, 300]], true));
  m.male((x, y, s) => (s > 0.86 ? 'saphir' : 'onyx'), kurve([[-60, -260], [50, -290], [130, -230], [160, -120], [180, 40], [150, 210], [70, 325], [-30, 320], [-115, 220], [-150, 60], [-135, -120]], true));
  m.male((x, y, s) => (hypot(x + 60, (y + 95) * 0.8) > 92 ? 'mandarin' : s > 0.88 ? 'diamant' : 'citrin'), kurve([[-120, -195], [-20, -175], [50, -90], [30, 20], [-60, 62], [-142, 20], [-150, -90]], true));
  m.male('rubin', kurve([[-142, 30], [-60, 72], [30, 32], [20, 72], [-60, 104], [-140, 70]], true));
  m.male((x, y, s) => (s > 0.5 ? 'saphir' : 'topas'), kurve([[95, -60], [160, -40], [170, 90], [130, 220], [70, 250], [50, 130]], true)); m.zug('onyx', [[90, -20], [118, 90], [92, 215]], 14); m.zug('onyx', [[135, -20], [148, 80], [128, 190]], 14);
  m.male((x, y, s) => { const t = (-x - 100) / 330; return t > 0.86 ? 'onyx' : y < -205 + 95 * t * t + 6 ? (t > 0.55 ? 'rubin' : 'citrin') : t > 0.6 ? 'rubin' : 'mandarin'; }, kurve([[-100, -262], [-220, -290], [-345, -250], [-425, -150], [-440, -55], [-390, -95], [-300, -140], [-190, -150], [-105, -158]], true));
  m.zug('onyx', [[-110, -205], [-240, -205], [-345, -165], [-410, -100]], 14); m.zug('onyx', [[-104, -268], [-92, -210], [-100, -150]], 18);
  m.male('topas', ellipse(-15, -212, 50, 46)); m.male('onyx', ellipse(-18, -212, 29)); m.punkt('diamant', -26, -222, 10);
  for (const x of [-52, 12]) { m.zug('topas', [[x, 300], [x - 6, 350]], 18); m.zug('topas', [[x + 25, 300], [x + 24, 350]], 18); }
  const bluete = (x, y, r, f, kern) => { for (let k = 0; k < 5; k++) { const a = 0.4 + (2 * PI * k) / 5; m.male((X, Y, s) => (hypot(X - x, Y - y) < r * 0.48 ? 'rubin' : f), ellipse(x + r * 0.62 * cos(a), y + r * 0.62 * sin(a), r * 0.5, r * 0.36, a)); } m.punkt(kern, x, y, r * 0.2); };
  bluete(330, -90, 122, 'rhodolith', 'citrin'); bluete(-355, 170, 105, 'rosenquarz', 'citrin'); bluete(285, 415, 95, 'rosenquarz', 'citrin'); bluete(225, -395, 78, 'rhodolith', 'citrin');
  return m.fertig('quadrat-tukan', 'Toucan', 'meister');
}

function koi() {
  const m = new Mosaik(60, 51);
  m.male((x, y, s) => { const v = sin(x * 0.021 + 1.8 * sin(y * 0.011)) + sin(y * 0.026 + 1.6 * sin(x * 0.013 + 1)); return abs(v - 0.95) < 0.13 ? 'aquamarin' : abs(v + 0.75) < 0.1 ? 'tuerkis' : v > 1.08 ? 'topas' : stufen(teile('topas saphir saphir tansanit'), 0.5 - v * 0.3, s, 0.8); });
  const fisch = (linie, b, f) => {
    const p = kurve(linie), n = p.length, lage = (x, y) => { let k = 0, d = 1e9; p.forEach((q, i) => { const e = hypot(q[0] - x, q[1] - y); if (e < d) { d = e; k = i; } }); return k / n; };
    const an = (t, q) => { const i = min(n - 2, floor(t * n)), [ax, ay] = p[i], [bx, by] = p[i + 1], l = hypot(bx - ax, by - ay); return [ax - (q * (by - ay)) / l, ay + (q * (bx - ax)) / l]; };
    for (const k of [-1, 1]) { m.male(f.flosse, [an(0.24, k * b * 0.5), an(0.34, k * b * 2.1), an(0.47, k * b * 1.9), an(0.4, k * b * 0.5)]); m.male(f.flosse, [an(0.62, k * b * 0.4), an(0.72, k * b * 1.35), an(0.78, k * b * 0.4)]); m.male(f.flosse, [an(0.86, 0), an(0.99, k * b * 1.55), an(0.985, k * b * 0.25)]); }
    m.male((x, y, s) => f.haut(lage(x, y), x, y, s), band(p.slice(0, round(n * 0.92)), verlauf(b * 0.55, b * 0.95, b, b * 0.92, b * 0.72, b * 0.45, b * 0.22)));
    for (const k of [-1, 1]) m.punkt('onyx', ...an(0.075, k * b * 0.62), 13);
  };
  fisch([[-250, -330], [-90, -300], [70, -190], [90, -20], [-20, 130], [-180, 210], [-270, 340]], 80, { flosse: 'morganit', haut: (t, x, y, s) => (t < 0.13 ? 'perle' : t < 0.3 ? 'feueropal' : t < 0.42 ? 'perle' : t < 0.6 ? (x * 0.6 + y > 10 ? 'rubin' : 'feueropal') : t < 0.72 ? 'perle' : 'feueropal') });
  fisch([[380, 350], [300, 210], [310, 60], [390, -70], [380, -230], [290, -350]], 60, { flosse: 'citrin', haut: (t, x, y, s) => (t < 0.12 ? 'citrin' : sin(x * 0.045) + sin(y * 0.03 + 1) > 0.75 ? 'feueropal' : s > 0.8 ? 'citrin' : 'mandarin') });
  const blatt = (x, y, r, a) => { m.male((X, Y, s) => { const w = Math.atan2(Y - y, X - x) - a, q = abs(Math.atan2(sin(w), cos(w))); return q < 0.3 ? null : hypot(X - x, Y - y) > r * 0.8 ? 'peridot' : abs(sin(w * 4)) < 0.28 ? 'peridot' : 'smaragd'; }, ellipse(x, y, r)); };
  blatt(-390, 60, 135, 0.5); blatt(110, 395, 150, -1.2); blatt(-420, 440, 100, -0.6); blatt(170, -440, 95, 1.6); blatt(465, 470, 90, 3.6);
  for (let k = 0; k < 8; k++) { const a = (2 * PI * k) / 8 + 0.2; m.male(k % 2 ? 'rosenquarz' : 'rhodolith', ellipse(110 + 62 * cos(a), 385 + 62 * sin(a), 50, 26, a)); } m.punkt('citrin', 110, 385, 30);
  return m.fertig('quadrat-koi', 'Koi in the Lily Pond', 'meister');
}

function ballon() {
  const m = new Mosaik(44, 61);
  m.male((x, y, s) => stufen(teile('topas topas aquamarin aquamarin morganit'), (y + x * 0.12 + 520) / 900, s, 0.9));
  const wolke = (x, y, b) => { for (const [u, v, r] of [[-1, 0.12, 0.45], [-0.4, -0.12, 0.62], [0.3, -0.05, 0.58], [0.95, 0.12, 0.42]]) m.male((_, Y, s) => (Y > y + b * 0.1 + (s - 0.5) * 20 ? 'morganit' : 'perle'), ellipse(x + u * b, y + v * b, r * b, r * b * 0.6)); };
  wolke(330, -400, 115); wolke(-400, 10, 105); wolke(380, 90, 90);
  const hang = (p, f) => m.male((x, y, s) => (s > 0.78 ? f[1] : f[0]), [...kurve(p), [620, 620], [-620, 620]]);
  hang([[-560, 235], [-330, 170], [-60, 255], [200, 190], [560, 265]], ['turmalin', 'smaragd']);
  m.male((x, y) => { const t = y - 335 - 40 * sin(x * 0.007 + 1); return t < 0 ? null : floor((x * 0.75 + t * 1.5 + 2000) / 66) % 2 ? 'peridot' : 'citrin'; }, [[-560, 280], [560, 280], [560, 560], [-560, 560]]);
  hang([[-560, 425], [-300, 465], [0, 440], [260, 490], [560, 420]], ['rhodolith', 'tansanit']);
  const huelle = (x, y, r, farben, muster) => {
    m.male((X, Y, s) => muster(X, Y, s) ?? farben[(floor(((Math.asin(max(-1, min(1, (X - x) / (r * cos(max(-1.2, min(1.2, ((Y - y + r * 0.15) / r) * 0.95))))))) / PI) + 0.5) * 6.99)) % farben.length], kurve([[x, y - r], [x + r * 0.55, y - r * 0.86], [x + r, y - r * 0.05], [x + r * 0.72, y + r * 0.62], [x + r * 0.26, y + r * 1.18], [x - r * 0.26, y + r * 1.18], [x - r * 0.72, y + r * 0.62], [x - r, y - r * 0.05], [x - r * 0.55, y - r * 0.86]], true));
    const k = r * 0.2, o = y + r * 1.5; for (const q of [-1, 1]) m.zug('rubin', [[x + q * r * 0.22, y + r * 1.16], [x + q * k, o]], 17);
    m.male((X, Y) => (Y < o + 20 ? 'mandarin' : 'rubin'), [[x - k - 12, o - 6], [x + k + 12, o - 6], [x + k, o + k * 1.5], [x - k, o + k * 1.5]]);
  };
  huelle(-70, -190, 235, teile('rubin citrin rhodolith peridot rubin mandarin tansanit'), (X, Y) => { const q = Y + 170 + 16 * abs(((X + 1000) % 90) / 45 - 1); return q > 0 && q < 24 ? 'perle' : q > 24 && q < 62 ? 'tansanit' : q > 62 && q < 86 ? 'perle' : null; });
  huelle(365, -165, 96, teile('mandarin perle'), () => null); huelle(-400, -330, 72, teile('rhodolith citrin'), () => null);
  return m.fertig('quadrat-ballon', 'Balloons over the Fields', 'lang');
}

export const QUADRATE = { 'quadrat-nordlicht': nordlicht, 'quadrat-tukan': tukan, 'quadrat-koi': koi, 'quadrat-fuchs': fuchs, 'quadrat-segelabend': segelabend, 'quadrat-ballon': ballon };
