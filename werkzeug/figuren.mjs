// Acht freie Motive ohne Symmetrie. Wünsche vom 29.12.2026: extravaganter, weniger gleichförmig, schwerer zu füllen,
// auch der Hintergrund voller Steine mit abstrakten Mustern, Heißluftballons, Muscheln.
//   node werkzeug/figuren.mjs   schreibt sie zur Ansicht nach zwischen/figuren.json
import fs from 'node:fs';
import { Leinwand, kurve, ellipse, weg, band, verlauf } from './leinwand.mjs';
import { NEUE } from './figuren2.mjs';
import { QUADRATE } from './figuren3.mjs';
import { pruefe } from '../public/js/bild.js';

const { PI, cos, sin, hypot, atan2 } = Math;
/** Punkt in Polarkoordinaten um (x, y). */
export const um = (x, y, r, a) => [x + r * cos(a), y + r * sin(a)];
/** Spirale von außen nach innen. */
export const spirale = (x, y, r, a, umlauf, bis = 0.15) => Array.from({ length: 40 }, (_, i) => um(x, y, r * (1 - (1 - bis) * (i / 39)), a + (umlauf * 2 * PI * i) / 39));
/** Blattform von a nach b, seitlich gebogen. */
export const blatt = (a, b, breit, bogen = 0, spitz = 0.9) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy), m = [(a[0] + b[0]) / 2 - (dy / l) * bogen, (a[1] + b[1]) / 2 + (dx / l) * bogen];
  return { form: band(kurve([a, m, b]), (t) => Math.max(1, breit * sin(PI * t ** spitz) ** 0.8)), ader: kurve([a, m, b]) };
};

// Tropfen mit gerollter Spitze: Kreis, dann schmaler werdendes, gebogenes Band
export const rolle = (x, y, r, a, seite) => {
  const p = [[x, y]]; let w = a, px = x, py = y; const n = 26, s = (r * 2.75) / n;
  for (let i = 1; i <= n; i++) { w += seite * (0.012 + 0.0085 * i); px += s * cos(w); py += s * sin(w); p.push([px, py]); }
  return { mitte: p, form: band(p, (t) => Math.max(5, r * (1 - t) ** 0.72 * (1 + 0.35 * t))) };
};
/** Kleiner Paisley für den Hintergrund. */
export function paisleychen(L, x, y, r, a, seite, ringe, herz) { const t = rolle(x, y, r, a, seite); L.ein(herz, x, y, a, r * 0.62, r * 0.42); L.flaeche(t.form, ringe.map((farbe) => ({ farbe, d: 10.5 }))); }

export function pfau() {
  const L = new Leinwand(1, { 'citrin navette': 'rhodolith tropfen', 'topas': 'saphir', 'turmalin navette': 'smaragd navette', 'onyx': 'saphir', 'topas tropfen': 'rhodolith tropfen' });
  L.rahmen('amethyst baguette', 'citrin');
  // Kopf, Hals und Rumpf
  const hals = kurve([[-262, -318], [-222, -300], [-212, -225], [-236, -140], [-205, -45], [-120, 20], [-20, 40]]);
  L.ein('onyx', -258, -318, 0, 13);
  L.ein('citrin navette', -302, -312, PI - 0.15, 34, 14);
  for (let i = 0; i < 5; i++) { const a = -2.15 + i * 0.33, r = 74 + (i % 2) * 14; L.kette('citrin', [um(-250, -325, 33, a), um(-250, -325, r - 15, a)], 7.4); L.ein('topas tropfen', ...um(-250, -325, r + 2, a), a + PI, 26, 15); }
  const rumpf = band(hals, verlauf(24, 27, 25, 34, 52, 66, 62, 38));
  L.flaeche(rumpf, [{ farbe: 'saphir', d: 11 }, { farbe: ['topas', 'saphir', 'topas'], d: 12 }, { farbe: 'tuerkis', d: 13 }, { farbe: ['topas', 'tuerkis'], d: 13 }]);
  // Schleppe: zwei Lagen Federn, jede anders gebogen und verschieden lang
  const O = [-60, 40], federn = [];
  const lang = [440, 505, 470, 540, 490, 515, 575, 520, 560, 470, 440];
  for (let i = 0; i < 11; i++) federn.push([-1.13 + i * 0.262, lang[i], 41 - (i % 3) * 4, 0.13 + 0.02 * i]);
  for (let i = 0; i < 10; i++) federn.push([-1.0 + i * 0.262, lang[i] * 0.62 + (i % 3) * 18, 28, 0.13 + 0.02 * i]);
  const adern = federn.map(([a, l, r, bogen]) => {
    const [x, y] = um(...O, l, a), ex = Math.min(424, x), ey = Math.max(-424, Math.min(426, y)), q = um(...O, l * 0.55, a - bogen);
    const p = kurve([um(...O, 46, a - bogen * 1.4), q, [ex, ey]]), w = weg(p).ort(1e9)[2];
    const auge = ellipse(ex, ey, r * 1.2, r, w);
    L.ein('saphir herz', ex + 2 * cos(w), ey + 2 * sin(w), w + PI, r * 0.92, r * 0.92);
    L.flaeche(auge, [{ farbe: 'citrin', d: 8.6 }, { farbe: ['tuerkis', 'rhodolith'], d: 9 }], { rest: 'mandarin' });
    return { p, r, gross: l > 400 };
  });
  for (const { p } of adern) L.kette(['citrin', 'mandarin'], p, 8, 8, { hinten: true });
  adern.forEach(({ p, r, gross }, k) => {
    for (const s of [-1, 1]) {
      const f = gross ? ['smaragd navette', 'peridot navette', 'smaragd navette', 'turmalin navette'] : ['peridot navette', 'turmalin navette'];
      L.kette(f, p, 25, 10.5, { quer: s * 15, dreh: s * 0.62, teil: 13, von: 0.14, bis: 0.97, hinten: true, klein: 0.7 });
      if (gross) L.kette(['amethyst', 'peridot', 'amethyst'], p, 11, 11, { quer: s * 31, teil: 15, von: 0.45, bis: 0.93, hinten: true, klein: 0.65 });
    }
  });
  for (const { p, gross } of adern) L.flaeche(band(p, verlauf(8, 24, gross ? 36 : 26, gross ? 36 : 24)), [], { rest: ['smaragd', 'smaragd', 'peridot'], dMax: 10 });
  // Ast, Füße und Blätter
  const ast = kurve([[-470, 262], [-370, 232], [-260, 252], [-150, 218], [-75, 250]]);
  for (const [x, u] of [[-150, -175], [-118, -120]]) L.kette('mandarin', kurve([[x, 72], [x - 14, 140], [u, 222]]), 9, 9, { hinten: true });
  L.flaeche(band(ast, verlauf(19, 15, 17, 12, 6)), [{ farbe: ['rauchquarz', 'rauchquarz', 'mandarin'], d: 11 }]);
  for (const [a, b, w, k] of [[[-400, 252], [-452, 360], 25, 14], [[-330, 250], [-300, 372], 28, -16], [[-420, 220], [-458, 120], 21, -12], [[-225, 262], [-190, 400], 28, 18], [[-330, 218], [-345, 105], 22, 10], [[-150, 238], [-60, 330], 27, 16], [[-250, 235], [-282, 80], 24, -14]]) {
    const f = blatt(a, b, w + 6, k); L.kette('citrin', f.ader, 8, 8, { von: 0.08, bis: 0.86 }); L.flaeche(f.form, [{ farbe: 'smaragd', d: 10 }, { farbe: 'peridot', d: 11 }]);
  }
  for (const [x, y, r] of [[-270, 425, 20], [-410, 425, 15], [-395, -60, 17], [-110, -330, 18], [-60, -205, 13], [-380, -420, 14], [20, -440, 14], [-440, 20, 26], [-440, -200, 20], [-60, -420, 24], [-140, -200, 20], [-345, 448, 15]]) stern(L, x, y, r, 'rhodolith tropfen', 'citrin', x);
  for (const [x, y, r] of [[-400, -250, 17], [-90, -120, 15], [-430, 160, 13], [-160, 360, 15], [-20, -330, 14], [-350, 60, 13]]) L.keim('citrin', x, y, r);
  L.grund([{ farbe: 'rosenquarz', d: 15 }, { farbe: 'morganit', d: 17 }, { farbe: 'rosenquarz', d: 18 }, { farbe: 'amethyst baguette', d: 28, b: 13 }], { rest: ['morganit', 'rosenquarz'] });
  return L.fertig('figur-pfau', 'Proud Peacock', 'meister');
}

/** Kleine Streublüte, jede anders gedreht. */
export function stern(L, x, y, r, blaetter, mitte, dreh = 0, n = 5) {
  L.ein(mitte, x, y, 0, r * 0.62 < 7.2 ? 7.2 : r * 0.62);
  for (let i = 0; i < n; i++) { const a = dreh + (2 * PI * i) / n; L.ein(blaetter, ...um(x, y, r * 1.12, a), a + PI, r * 1.35, r * 0.84); }
}

export function drache() {
  const L = new Leinwand(2, { 'onyx': 'saphir', 'turmalin tropfen': 'smaragd tropfen', 'rubin tropfen': 'feueropal tropfen', 'mandarin tropfen': 'feueropal tropfen', 'rubin oval': 'saphir', 'diamant tropfen': 'aquamarin tropfen', 'mandarin': 'feueropal', 'tuerkis kissen': 'peridot tropfen', 'citrin tropfen': 'feueropal tropfen', 'topas': 'saphir', 'perle': 'aquamarin' });
  const mitte = kurve([[-196, -262], [-292, -212], [-352, -90], [-300, 40], [-160, 82], [-40, 0], [40, -120], [180, -172], [306, -92], [312, 62], [190, 156], [70, 240], [92, 366], [230, 416], [362, 372], [420, 262]]);
  L.rahmen('citrin baguette', 'feueropal');
  const breit = verlauf(38, 42, 46, 50, 52, 52, 52, 50, 46, 42, 36, 30, 23, 15, 7);
  const w = weg(mitte);
  // Kopf nach rechts, Maul offen
  const kopf = kurve([[-240, -290], [-226, -346], [-170, -380], [-116, -372], [-84, -346], [-40, -350], [-2, -340], [8, -312], [-20, -300], [-70, -302], [-122, -284], [-74, -256], [-34, -248], [-22, -226], [-60, -206], [-130, -204], [-200, -214]], true);
  L.ein('onyx', -140, -330, 0, 19); L.davor(ellipse(-140, -330, 11)); L.kette('perle', ellipse(-140, -330, 16), 8, 8, { zu: true }); L.ein('onyx', -14, -328, 0, 9);
  for (const [x, y] of [[-26, -288], [-52, -289], [-78, -286]]) L.ein('diamant tropfen', x, y, PI / 2, 22, 13);
  for (const [x, y] of [[-44, -262], [-68, -268]]) L.ein('diamant tropfen', x, y, -PI / 2, 17, 10.5);
  // Mähne
  for (let i = 0; i < 7; i++) { const a = 2.35 + i * 0.23, [x, y] = um(-160, -285, 84 + (i % 2) * 4, a), f = blatt([x, y], um(x, y, 74 - (i % 3) * 14, a + 0.35), 13, 9, 0.7); L.flaeche(f.form, [{ farbe: i % 2 ? 'feueropal' : 'citrin', d: 10 }]); }
  L.flaeche(kopf, [{ farbe: 'smaragd', d: 11 }, { farbe: ['peridot', 'smaragd'], d: 12 }, { farbe: 'citrin', d: 12 }]);
  for (const [p, b] of [[[[-205, -366], [-240, -420], [-310, -446], [-372, -430]], 15], [[[-152, -380], [-160, -430], [-200, -474]], 12]]) L.flaeche(band(kurve(p), verlauf(b, b * 0.8, 4)), [{ farbe: ['citrin', 'mandarin'], d: 10 }]);
  L.kette('citrin', kurve([[-4, -350], [40, -410], [110, -420], [150, -384], [128, -346], [98, -360]]), 8.4);
  L.kette('citrin', kurve([[-50, -200], [-10, -178], [20, -200], [14, -232], [-6, -224]]), 8.4);
  // Flammen aus dem Maul
  for (const [b, br, k] of [[[214, -304], 32, 20], [[182, -226], 25, -18]]) { const f = blatt([8, -276], b, br, k, 0.75); L.flaeche(f.form, [{ farbe: 'rubin', d: 10 }, { farbe: 'feueropal', d: 11 }, { farbe: 'citrin', d: 11 }]); }
  // Beine mit Krallen
  for (const [p, a] of [[[[-318, 20], [-400, 92], [-392, 172]], 1.7], [[[-120, 96], [-92, 190], [-150, 246]], 2.3], [[[330, -10], [420, 20], [440, 96]], 1.4], [[[150, 190], [230, 240], [312, 226]], 0]]) {
    const q = kurve(p), e = p.at(-1);
    for (let i = -1.5; i < 2; i++) L.ein('citrin tropfen', ...um(...e, 32, a + i * 0.52), a + i * 0.52, 27, 13);
    L.flaeche(band(q, verlauf(25, 20, 15)), [{ farbe: 'smaragd', d: 11 }, { farbe: 'peridot', d: 12 }]);
  }
  // Rückenkamm, Schuppen und Bauch
  const rand = (seite, plus) => { const p = []; for (let i = 0; i <= 150; i++) { const [x, y, a] = w.ort((w.lang * i) / 150), h = (breit(i / 150) + plus) * seite; p.push([x - h * sin(a), y + h * cos(a)]); } return p; };
  L.kette(['feueropal tropfen', 'mandarin tropfen'], rand(-1, 15), 31, 18, { dreh: -PI / 2 - 0.5, teil: 23, von: 0.02, bis: 0.97, klein: 0.5, wachs: verlauf(1, 1.1, 1.1, 1, 0.8, 0.55), hinten: true });
  const leib = band(mitte, breit);
  for (let s = 12, k = 0; s < w.lang - 30; k++) {
    const [x, y, a] = w.ort(s), h = breit(s / w.lang), punkt = (q) => [x - q * sin(a), y + q * cos(a)];
    const [bx, by] = punkt(h - 10); if (!L.verdeckt(bx, by)) L.ein('citrin baguette', bx, by, a + PI / 2, Math.min(21, h * 0.7), 10.5, 0.6);
    const n = Math.max(1, Math.round((h * 2 - 30) / 21));
    for (let i = 0; i < n; i++) {
      const q = -h + 10 + (i + (k % 2 ? 0.95 : 0.45)) * ((h * 2 - 30) / n), [sx, sy] = punkt(q), f = ['smaragd tropfen', 'turmalin tropfen', 'smaragd tropfen', 'peridot tropfen', 'tuerkis kissen'][(i * 2 + k + (k % 7 === 0)) % 5];
      if (!L.verdeckt(sx, sy)) f.endsWith('kissen') ? L.ein(f, sx, sy, a + PI / 4, 15, 15, 0.6) : L.ein(f, sx, sy, a, 25, 16, 0.55);
    }
    s += 12.8;
  }
  L.flaeche(leib, [{ farbe: 'smaragd', d: 8.5 }], { tief: 0, rest: ['smaragd', 'peridot'], dMax: 11 });
  L.flaeche(blatt([410, 292], [440, 150], 26, -20).form, [{ farbe: 'feueropal', d: 10 }, { farbe: 'citrin', d: 10 }]);
  L.davor(band(mitte, (t) => breit(t) + 4));
  // Perle und Wolken
  L.ein('perle', 342, -340, 0, 58);
  L.flaeche(ellipse(342, -340, 68), [{ farbe: ['topas', 'saphir'], d: 13 }], { tief: 1 });
  for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.55; L.ein(i % 2 ? 'feueropal tropfen' : 'rubin tropfen', ...um(342, -340, 88 + (i % 3) * 7, a), a, 30, 15); }
  for (const [x, y, r, a, u] of [[-100, 372, 74, 2.8, 1.5], [-330, 330, 60, 0.4, -1.4], [-250, 440, 34, 3, 1.2], [200, 20, 48, 1, 1.3], [-190, -90, 46, 2, -1.3], [-440, -300, 34, 1, 1.2], [440, -180, 34, 4, 1.2]]) { const p = spirale(x, y, r, a, u, 0.2); L.kette(['saphir', 'topas', 'aquamarin'], p, 13, 13, { wachs: verlauf(1.1, 0.75), hinten: true }); L.kette('aquamarin', p, 9, 9, { quer: u > 0 ? -14 : 14, bis: 0.55, hinten: true, teil: 11 }); if (!L.verdeckt(x, y)) L.flaeche(ellipse(x, y, r + 9), [], { rest: 'aquamarin', dMax: 12 }); }
  L.flaeche(ellipse(342, -340, 88), [], { rest: 'citrin', dMax: 12 });
  L.grund([{ farbe: 'granat', d: 16 }, { farbe: 'rubin', d: 18 }, { farbe: 'rubin', d: 18 }, { farbe: ['granat', 'citrin'], d: 15 }], { rest: ['granat', 'rubin'], saum: { farbe: 'onyx', d: 9.5 } });
  return L.fertig('figur-drache', 'Dragon Dance', 'meister');
}

/** Fisch entlang einer Mittellinie, Kopf am Anfang. */
function koi(L, mitte, dick, fleck, flossen) {
  const w = weg(mitte), h = (t) => dick * Math.max(0.16, sin(PI * Math.min(1, t * 0.92 + 0.13) ** 0.8) ** 0.75), ende = w.ort(w.lang);
  for (const s of [-1, 1]) { const [x, y, a] = w.ort(dick * 0.62); L.ein('onyx', x - s * dick * 0.5 * sin(a), y + s * dick * 0.5 * cos(a), 0, 10); }
  for (let s = dick * 1.15, k = 0; s < w.lang * 0.93; s += 12.5, k++) {
    const [x, y, a] = w.ort(s), H = h(s / w.lang) - 12, n = Math.max(1, Math.round((2 * H) / 18));
    for (let i = 0; i < n + (k % 2); i++) { const q = n + (k % 2) === 1 ? 0 : -H + (2 * H * i) / (n - 1 + (k % 2)); L.ein(fleck(s / w.lang, q / dick) + ' tropfen', x - q * sin(a), y + q * cos(a), a + PI, 22, 15, 0.6); }
  }
  L.flaeche(band(mitte, h), [{ farbe: 'onyx', d: 8.6 }], { tief: 1, rest: 'feueropal', dMax: 12 });
  const [x, y, a] = ende;
  for (const [d, l] of flossen) { const f = blatt([x, y], um(x, y, l, a + d), l * 0.17, l * 0.1 * Math.sign(d), 0.65); L.flaeche(f.form, [{ farbe: 'feueropal', d: 9.5 }, { farbe: 'morganit', d: 10 }]); }
  for (const s of [-1, 1]) { const [fx, fy, fa] = w.ort(w.lang * 0.33), H = h(0.33); const p = [fx - s * H * sin(fa), fy + s * H * cos(fa)]; const f = blatt(p, um(...p, dick * 1.25, fa + s * 0.95), dick * 0.33, 0, 0.7); L.flaeche(f.form, [{ farbe: 'feueropal', d: 9.5 }, { farbe: 'morganit', d: 10 }]); }
}

export function welle() {
  const L = new Leinwand(3, { 'rubin kissen': 'feueropal', 'rubin tropfen': 'feueropal tropfen', 'mandarin': 'feueropal', 'tansanit navette': 'topas navette', 'diamant': 'perle' });
  L.rahmen('saphir baguette', 'citrin');
  koi(L, kurve([[262, -128], [190, -112], [128, -46], [120, 44], [176, 112]]), 50, (t, q) => (sin(t * 11 + q * 2) > 0.1 ? 'feueropal' : 'perle'), [[-0.55, 105], [0.35, 118]]);
  koi(L, kurve([[-60, 330], [10, 300], [92, 318], [160, 366], [240, 372]]), 36, (t, q) => (sin(t * 9 + 2 - q) > 0.35 ? 'rubin' : 'perle'), [[-0.5, 74], [0.45, 84]]);
  // Schaumkrallen am Kamm
  const kamm = kurve([[-210, -420], [-90, -440], [30, -408], [106, -330], [120, -238], [84, -176]]), wk = weg(kamm);
  for (let i = 0; i < 9; i++) { const [x, y, a] = wk.ort(wk.lang * (0.12 + i * 0.108)), r = 26 + ((i * 2) % 3) * 9, q = [x + r * 0.5 * sin(a), y - r * 0.5 * cos(a)]; L.flaeche(ellipse(...q, r * 0.92), [{ farbe: 'perle', d: 11 + (i % 2) * 2 }, { farbe: 'aquamarin', d: 11 }], { rest: 'topas' }); }
  // Wasser: jede Bahn folgt der Welle
  const grund = [[-700, 760], [-620, 120], [-452, -130], [-350, -300], [-210, -414], [-90, -428], [20, -396], [86, -326], [92, -240], [58, -180], [30, -196], [34, -262], [-14, -314], [-90, -322], [-160, -280], [-200, -180], [-196, -50], [-150, 80], [-60, 180], [60, 226], [210, 232], [350, 190], [470, 110], [640, 40], [760, 760]];
  const form = kurve(grund, true);
  const bahn = [['perle', 11], ['saphir', 13], ['topas navette', 25, 12], ['tuerkis', 13], ['saphir baguette', 23, 12], ['aquamarin', 13], ['topas', 14], ['tansanit navette', 26, 13], ['tuerkis', 14], ['saphir', 15], ['aquamarin', 14], ['topas navette', 28, 14], ['saphir baguette', 26, 13], ['tuerkis', 15]];
  L.rund = 'aquamarin';
  L.flaeche(form, [...bahn, ...bahn.slice(1)].map(([farbe, d, b]) => ({ farbe, d, b })), { rest: ['aquamarin', 'topas', 'saphir'], dMax: 13, dMin: 8, randlos: true });
  // Sonne und Gischt
  L.ein('rubin kissen', 352, -346, 0.4, 44);
  L.flaeche(ellipse(352, -346, 84), [{ farbe: 'feueropal', d: 14 }, { farbe: ['mandarin', 'citrin'], d: 14 }, { farbe: 'citrin', d: 14 }]);
  // Himmel aus Paisley, dahinter Ringe um Sonne und Tropfen
  for (const [x, y, r, a, s, k] of [[-90, -190, 46, 0.7, 1, 0], [-60, 40, 44, -0.6, 1, 1], [30, 160, 28, 2, -1, 0], [380, -170, 46, 1.4, 1, 1], [400, 40, 34, 2.4, -1, 0], [205, -400, 34, 0.4, 1, 1], [-400, -400, 48, 0.5, 1, 0], [-250, -454, 20, 0, 1, 1], [290, 120, 30, 1.7, -1, 1]]) if (!L.verdeckt(x, y)) paisleychen(L, x, y, r, a, s, k ? ['amethyst', 'citrin', 'rosenquarz'] : ['feueropal', 'citrin', 'amethyst'], k ? 'feueropal tropfen' : 'perle tropfen');
  L.grund([{ farbe: 'rosenquarz', d: 15 }, { farbe: 'morganit', d: 17 }, { farbe: 'citrin', d: 16 }, { farbe: 'morganit', d: 18 }], { rest: ['morganit', 'rosenquarz'] });
  return L.fertig('figur-welle', 'Koi in the Wave', 'meister');
}

export function zweig() {
  const L = new Leinwand(4, { 'smaragd navette': 'rhodolith tropfen', 'turmalin': 'smaragd', 'granat': 'rauchquarz' });
  L.rahmen('saphir baguette', 'rhodolith');
  const bluete = (x, y, r, dreh, flach, [rand, innen, herz], n = 5) => {
    const neig = dreh * 1.7, stauch = (px, py) => { const u = px * cos(neig) + py * sin(neig), v = (-px * sin(neig) + py * cos(neig)) * flach; return [x + u * cos(neig) - v * sin(neig), y + u * sin(neig) + v * cos(neig)]; };
    L.ein('citrin', x, y, 0, r * 0.2);
    for (let i = 0; i < 9; i++) { const a = dreh + (i * 2 * PI) / 9; L.ein(i % 2 ? 'mandarin' : 'citrin', ...stauch(...um(0, 0, r * (0.23 + (i % 3) * 0.05), a)), 0, Math.max(7.4, r * 0.1)); }
    L.davor(ellipse(x, y, r * 0.2));
    for (let i = 0; i < n; i++) {
      const a = dreh + (2 * PI * i) / n + 0.09 * sin(i * 5 + x), R = r * (1 + 0.09 * cos(i * 3 + y)), b = PI / n;
      const p = kurve([um(0, 0, R * 0.2, a), um(0, 0, R * 0.5, a - b * 0.74), um(0, 0, R * 0.8, a - b * 0.82), um(0, 0, R * 1.02, a - b * 0.38), um(0, 0, R * 0.95, a), um(0, 0, R * 1.04, a + b * 0.36), um(0, 0, R * 0.8, a + b * 0.82), um(0, 0, R * 0.5, a + b * 0.74)].map((q) => stauch(...q)), true);
      const m = stauch(...um(0, 0, R * 0.56, a)), aa = atan2(m[1] - y, m[0] - x);
      L.ein(herz, ...m, aa, r * 0.4, r * 0.24);
      L.flaeche(p, [{ farbe: rand, d: 10.5 }, { farbe: innen, d: 11.5 }]);
    }
  };
  const rosa = ['rhodolith', 'rosenquarz', 'rubin tropfen'], hell = ['rosenquarz', 'perle', 'rhodolith tropfen'], lila = ['amethyst', 'rosenquarz', 'rhodolith tropfen'];
  bluete(-130, 60, 168, 0.3, 0.92, rosa); bluete(205, -190, 142, 1.1, 0.8, hell); bluete(-330, 330, 108, 2, 0.85, lila);
  bluete(70, 270, 106, 0.8, 0.7, hell); bluete(-150, -270, 100, 2.6, 0.75, lila); bluete(385, 30, 84, 0.1, 0.8, rosa);
  const aeste = [[kurve([[-484, 470], [-380, 420], [-230, 290], [-60, 210], [60, 90], [190, -30], [270, -170], [330, -330], [430, -470]]), 21, 7], [kurve([[-60, 200], [60, 180], [190, 180], [300, 260], [430, 270]]), 13, 4], [kurve([[-210, 270], [-300, 130], [-290, -60], [-200, -200], [-190, -400]]), 14, 4], [kurve([[190, -40], [300, 0], [390, 30], [470, -80]]), 11, 4], [kurve([[-290, -60], [-380, -130], [-400, -260]]), 10, 4]];
  // Knospen und Blätter zuerst, sie liegen vor dem Holz
  for (const [a, b, w, k] of [[[-300, 130], [-440, 90], 32, 18], [[-392, -190], [-462, -330], 27, 14], [[290, 250], [330, 390], 32, -20], [[190, 182], [210, 330], 0, 0], [[-40, 215], [-110, 380], 34, 20], [[330, -330], [220, -430], 30, -16], [[60, 95], [30, -60], 30, 16], [[-196, -390], [-60, -440], 27, -14], [[-290, -60], [-420, -30], 26, -14], [[400, 275], [450, 390], 24, -14]]) {
    if (!w) continue;
    const f = blatt(a, b, w, k); L.kette('citrin', f.ader, 8, 8, { von: 0.06, bis: 0.86, hinten: true }); L.flaeche(f.form, [{ farbe: 'smaragd', d: 11 }, { farbe: ['peridot', 'turmalin'], d: 12 }]);
  }
  for (const [x, y, a] of [[-190, -430, -1.6], [-405, -290, -1.7], [470, -110, -1], [452, 262, -0.2], [440, -452, 2.6], [-330, 190, 2.4], [330, -60, -0.9]]) { L.ein('rhodolith tropfen', ...um(x, y, 14, a), a, 40, 25); for (const d of [-0.7, 0.7]) L.ein('smaragd navette', ...um(x, y, 6, a + d * 2.4), a + d * 0.6, 26, 11); }
  for (const [p, b0, b1] of aeste) L.flaeche(band(p, verlauf(b0, (b0 + b1) / 1.7, b1)), [{ farbe: ['rauchquarz', 'rauchquarz', 'granat'], d: 11 }, { farbe: 'mandarin', d: 10 }], { rest: 'rauchquarz' });
  for (const [x, y, a] of [[-20, 440, 0.4], [150, 420, 2], [-220, 440, 1.1], [250, 440, 3.6], [430, 180, 5], [40, -330, 2.2], [-10, -190, 0.8], [-440, 210, 4], [90, -440, 1], [-320, -400, 0.2], [380, 450, 1.8]]) { if (L.verdeckt(x, y)) continue; L.ein('rosenquarz herz', x, y, a, 30, 30, 0.5); L.ein('rubin tropfen', ...um(x, y, 34, a + 2), a, 23, 13, 0.5); }
  for (const [x, y, r] of [[-400, 40, 14], [0, -380, 16], [340, 330, 14], [130, 60, 11], [420, -260, 15], [-420, -420, 16], [-250, 440, 12], [150, 430, 13], [40, -120, 13]]) L.keim('citrin', x, y, r);
  L.grund([{ farbe: 'aquamarin', d: 14 }, { farbe: 'tuerkis', d: 16 }, { farbe: 'topas', d: 17 }, { farbe: 'saphir baguette', d: 26, b: 12 }, { farbe: 'topas', d: 16 }, { farbe: 'tuerkis', d: 17 }], { rest: ['tuerkis', 'aquamarin'] });
  return L.fertig('figur-zweig', 'Cherry Branch in the Wind', 'meister');
}

export function falter() {
  const L = new Leinwand(5, { 'topas oval': 'topas tropfen', 'amethyst kissen': 'topas tropfen', 'mandarin kissen': 'rhodolith tropfen', 'rubin': 'feueropal', 'peridot': 'tuerkis', 'diamant': 'perle' });
  L.rahmen('peridot baguette', 'rhodolith');
  const leib = kurve([[52, -150], [22, -70], [-22, 30], [-92, 160]]);
  L.ein('rubin', 58, -168, 0, 27); for (const s of [-1, 1]) L.ein('onyx', 58 + s * 21, -170 + s * 6, 0, 11);
  for (let i = 0; i < 9; i++) { const [x, y, a] = weg(leib).ort(18 + i * 38); L.ein(i % 2 ? 'mandarin kissen' : 'amethyst kissen', x, y, a, 25 - i * 1.5, 25 - i * 1.5); }
  L.flaeche(band(leib, verlauf(17, 27, 22, 15, 7)), [{ farbe: 'onyx', d: 10 }]);
  for (const p of [[[66, -186], [100, -290], [180, -356], [214, -318], [184, -300]], [[46, -190], [28, -300], [-30, -380], [-76, -368], [-62, -336]]]) L.kette(['onyx', 'onyx', 'citrin'], kurve(p), 9);
  const farbe = (o, liste, q = 1) => (x, y) => liste[Math.max(0, Math.min(liste.length - 1, Math.floor((hypot(x - o[0], y - o[1]) / q) * liste.length + 0.35 * sin(x * 0.045) + 0.35 * sin(y * 0.06))))];
  const fluegel = (o, rand, liste, adern, augen, q) => {
    const form = kurve(rand, true, 10), f = farbe(o, liste, q);
    for (const [x, y, r, w] of augen) { L.ein('topas oval', x, y, w, r * 0.95, r * 0.7); L.flaeche(ellipse(x, y, r, r * 0.82, w), [{ farbe: ['citrin', 'citrin', 'perle'], d: 9 }, { farbe: 'saphir', d: 8.5 }], { rest: 'tuerkis' }); }
    for (const p of adern) L.kette('onyx', kurve([o, ...p]), 9, 9, { hinten: true, von: 0.07 });
    // Rand mit Perlen, dann Farbverlauf von der Wurzel nach außen
    L.flaeche(form, [{ farbe: 'onyx', d: 12 }, { farbe: ['perle', liste[1]], d: 11.5 }, { farbe: f, d: 13 }], { dMax: 15, dMin: 7.6 });
  };
  const warm = ['citrin', 'mandarin', 'mandarin', 'feueropal', 'rubin', 'rhodolith'], kuehl = ['peridot', 'tuerkis', 'topas', 'saphir', 'amethyst'];
  fluegel([48, -112], [[40, -128], [110, -250], [240, -390], [380, -452], [462, -420], [466, -300], [420, -160], [330, -50], [200, -20], [80, -50]], warm, [[[180, -240], [330, -400]], [[230, -200], [440, -340]], [[230, -140], [432, -190]], [[180, -90], [330, -60]]], [[352, -298, 42, -0.7], [270, -130, 29, 0]], 520);
  fluegel([18, -40], [[24, -42], [120, -10], [240, 10], [330, 90], [340, 200], [262, 262], [214, 300], [226, 400], [184, 440], [150, 330], [80, 250], [10, 130], [-14, 40]], kuehl, [[[130, 50], [310, 110]], [[130, 110], [300, 230]], [[80, 110], [170, 290]]], [[222, 152, 40, 0.7]], 400);
  fluegel([22, -112], [[18, -122], [-60, -220], [-190, -330], [-320, -376], [-396, -330], [-390, -220], [-318, -120], [-200, -62], [-70, -50]], warm, [[[-130, -230], [-300, -350]], [[-170, -190], [-380, -260]], [[-140, -110], [-290, -110]]], [[-286, -240, 35, 0.6]], 440);
  fluegel([-14, -8], [[-18, -28], [-110, -44], [-230, -30], [-316, 40], [-322, 140], [-256, 204], [-240, 300], [-276, 372], [-216, 372], [-170, 260], [-110, 190], [-60, 80]], kuehl, [[[-130, 20], [-300, 70]], [[-130, 70], [-250, 180]]], [[-220, 84, 33, -0.4]], 350);
  // Flugspur und Blüten
  L.kette(['citrin', 'diamant', 'rhodolith'], kurve([[-100, 210], [-90, 320], [-10, 390], [70, 370], [70, 310], [20, 300]]), 12, 12, { wachs: verlauf(1.1, 0.7), hinten: true });
  for (const [x, y, r] of [[-400, 300, 38], [-420, 420, 24], [-330, 440, 18], [330, 400, 40], [424, 340, 24], [420, 445, 20], [-440, -80, 20], [440, 20, 20], [30, 450, 18], [-120, -430, 18], [-440, -440, 18]]) stern(L, x, y, r, 'rhodolith tropfen', 'citrin', x, 5 + (Math.abs(y) % 2));
  for (const [x, y, r] of [[-250, 0, 13], [60, -430, 16], [-60, -260, 14], [400, -20, 14], [-150, 420, 15], [250, -430, 15], [-430, 200, 15], [130, 430, 14], [-30, 250, 13]]) L.keim('citrin', x, y, r);
  L.grund([{ farbe: 'peridot', d: 16 }, { farbe: 'smaragd', d: 18 }, { farbe: 'peridot', d: 18 }, { farbe: ['smaragd', 'citrin'], d: 16 }], { rest: ['peridot', 'smaragd'] });
  return L.fertig('figur-falter', 'Butterfly in Flight', 'meister');
}

export function paisley() {
  const L = new Leinwand(6, { 'saphir tropfen': 'rubin tropfen', 'tuerkis tropfen': 'rubin tropfen', 'rubin navette': 'saphir navette', 'amethyst navette': 'saphir navette', 'mandarin': 'feueropal', 'amethyst tropfen': 'rhodolith tropfen' });
  L.rahmen('saphir baguette', 'citrin');
  const liste = [
    [-150, 130, 172, -1.15, 1, ['saphir', 'citrin', 'tuerkis', 'saphir navette', 'perle', 'rhodolith'], 'rubin', 'mandarin'],
    [225, -150, 142, 2.05, 1, ['rubin', 'citrin', 'feueropal', 'rubin navette', 'perle', 'mandarin'], 'amethyst', 'peridot'],
    [235, 262, 112, -0.55, -1, ['smaragd', 'citrin', 'peridot', 'smaragd navette', 'perle', 'tuerkis'], 'rhodolith', 'citrin'],
    [-275, -300, 104, 0.35, 1, ['amethyst', 'citrin', 'rhodolith', 'amethyst navette', 'perle'], 'tuerkis', 'citrin'],
    [-370, 388, 60, 0.1, -1, ['feueropal', 'citrin', 'rubin'], 'saphir', 'citrin'],
    [418, 60, 50, 1.2, -1, ['tuerkis', 'citrin', 'saphir'], 'rubin', 'citrin'],
    [30, -395, 56, 0.25, 1, ['peridot', 'citrin', 'smaragd'], 'rubin', 'citrin'],
    [-400, -20, 60, 0.3, -1, ['rubin', 'citrin', 'feueropal'], 'tuerkis', 'citrin'],
    [60, 420, 54, 3.3, 1, ['amethyst', 'citrin', 'rhodolith'], 'tuerkis', 'citrin'],
    [415, -410, 50, 1.9, 1, ['saphir', 'citrin', 'tuerkis'], 'rubin', 'citrin'],
  ];
  for (const [x, y, r, a, s, ringe, blueten, herz] of liste) {
    const t = rolle(x, y, r, a, s), n = r > 120 ? 8 : 6, k = r * 0.13;
    if (r > 80) { L.ein(herz, x, y, 0, k * 1.5); for (let i = 0; i < n; i++) { const w = a + (i * 2 * PI) / n; L.ein(blueten + ' tropfen', ...um(x, y, k * 2, w), w + PI, k * 2.2, k * 1.2); } L.davor(ellipse(x, y, k * 3.15)); }
    else { L.ein(blueten + ' tropfen', x, y, a, r * 0.6, r * 0.4); }
    const e = r > 80 ? 1 : 0.82;
    L.flaeche(t.form, ringe.map((f) => (f.includes('navette') ? { farbe: f, d: 25, b: 13 } : { farbe: f, d: 12.5 * e })), { rest: ringe.slice(0, 3), dMax: 14 });
    // Zackenkranz außen
    const aussen = band(t.mitte, (q) => Math.max(5, r * (1 - q) ** 0.72 * (1 + 0.35 * q)) + 13);
    if (r > 80) L.davor(band(t.mitte, (q) => Math.max(5, r * (1 - q) ** 0.72 * (1 + 0.35 * q)) + 9));
    if (r > 80) L.kette([blueten + ' tropfen', 'citrin'], aussen, 21, 13, { zu: true, dreh: -PI / 2 + PI, teil: 17, klein: 0.5, hinten: true });
  }
  // Ranken dazwischen
  for (const [x, y, r, a, u] of [[-440, 130, 44, 1.2, 1.4], [60, 60, 52, 0.4, 1.3], [170, -390, 44, 2, -1.4], [-190, 420, 48, 1, 1.4], [440, 200, 36, 1, 1.3], [-250, 340, 34, 1, -1.2], [-110, -170, 46, 0.6, -1.3], [440, 420, 40, 3, 1.3], [-440, -140, 40, 5, -1.2], [-130, 430, 40, 0, 1.2], [440, -60, 30, 0, 1.2], [-440, -440, 36, 0, 1.2]]) {
    const p = spirale(x, y, r, a, u, 0.2); L.kette(['citrin', 'peridot'], p, 11, 11, { wachs: verlauf(1.1, 0.75), hinten: true, klein: 0.6 }); L.kette('smaragd navette', p, 22, 11, { quer: u > 0 ? -17 : 17, dreh: 0.6 * Math.sign(u), bis: 0.6, teil: 22, hinten: true, klein: 0.6 });
  }
  for (const [x, y, r] of [[110, -310, 22], [-30, -60, 22], [90, 180, 22], [-330, 270, 18], [350, 130, 20], [-250, -140, 20], [130, 440, 18], [-20, 330, 20], [370, -300, 20], [-420, 230, 18], [-160, -430, 18], [330, 420, 18], [160, -440, 18]]) if (!L.verdeckt(x, y)) stern(L, x, y, r, 'rhodolith tropfen', 'mandarin', y);
  L.grund([{ farbe: 'tansanit', d: 14 }, { farbe: 'amethyst', d: 15 }, { farbe: 'tansanit', d: 15 }], { rest: ['tansanit', 'amethyst'] });
  return L.fertig('figur-paisley', 'Paisley Swirl', 'meister');
}

export function ballons() {
  const L = new Leinwand(7);
  L.rahmen('saphir baguette', 'citrin');
  const ballon = (x, y, r, neig, art, [a, b, c]) => {
    const D = (u, v) => [x + (u * cos(neig) - v * sin(neig)) * r, y + (u * sin(neig) + v * cos(neig)) * r];
    const huelle = kurve([D(0, -1), D(0.72, -0.72), D(1, -0.02), D(0.72, 0.68), D(0.26, 1.24), D(-0.26, 1.24), D(-0.72, 0.68), D(-1, -0.02), D(-0.72, -0.72)], true);
    // Korb mit Seilen
    const kb = D(0, 1.72); for (const s of [-0.12, 0.12]) L.ein('rauchquarz kissen', ...D(s, 1.72), neig, r * 0.22, r * 0.22, 0.5);
    L.davor([D(-0.25, 1.6), D(0.25, 1.6), D(0.25, 1.86), D(-0.25, 1.86)]);
    for (const s of [-1, 1]) L.kette('citrin', [D(s * 0.24, 1.31), D(s * 0.2, 1.56)], 7.4);
    const uv = (px, py) => { const dx = (px - x) / r, dy = (py - y) / r; return [dx * cos(neig) + dy * sin(neig), -dx * sin(neig) + dy * cos(neig)]; };
    const halb = (v) => (v < 0 ? Math.sqrt(Math.max(0.02, 1 - v * v)) : Math.max(0.24, cos(v * 1.08)));
    const f = {
      streifen: (u, v) => [a, b, a, c][Math.floor(((u / halb(v) + 1) * 3.5)) & 3],
      zacken: (u, v) => [a, b, c][Math.floor((v + 1.6 + Math.abs(((u * 2.6 + 10) % 1) - 0.5) * 0.7) * 4) % 3],
      karo: (u, v) => ((Math.floor((u + v) * 3 + 20) + Math.floor((u - v) * 3 + 20)) & 1 ? a : (Math.floor((u + v) * 3 + 20) & 1 ? b : c)),
      ringe: (u, v) => [a, b, c][Math.floor(hypot(u - 0.15, v + 0.2) * 5.5) % 3],
      wirbel: (u, v) => [a, b, c][Math.floor(((atan2(v + 0.1, u) / PI + 1) * 3 + hypot(u, v) * 2.4)) % 3],
      wellen: (u, v) => [a, b, a, c][Math.floor((v + 2 + 0.13 * sin(u * 7)) * 5) & 3],
    }[art];
    // Schmucksteine in der Mitte, dann das Muster
    if (r > 90) for (let i = -2; i <= 2; i++) L.ein(i % 2 ? 'rubin herz' : 'rhodolith tropfen', ...D(i * 0.33, 0.06 + 0.05 * i * i * 0.4), neig + (i % 2 ? PI / 2 : -PI / 2), r * 0.24, r * (i % 2 ? 0.24 : 0.16));
    L.reihen(huelle, (px, py) => f(...uv(px, py)), 12.5, c);
  };
  ballon(-215, -190, 168, -0.12, 'streifen', ['rubin', 'citrin', 'saphir']);
  ballon(190, -10, 146, 0.1, 'zacken', ['amethyst', 'feueropal', 'citrin']);
  ballon(255, -345, 84, 0.16, 'karo', ['smaragd', 'citrin', 'rubin']);
  ballon(-330, 205, 82, 0.08, 'ringe', ['feueropal', 'citrin', 'rhodolith']);
  ballon(-60, 155, 74, -0.14, 'wirbel', ['smaragd', 'citrin', 'amethyst']);
  ballon(415, -165, 46, -0.1, 'wellen', ['rhodolith', 'citrin', 'saphir']);
  ballon(15, -395, 46, 0.1, 'streifen', ['feueropal', 'citrin', 'smaragd']);
  // Hügel
  L.flaeche(kurve([[-640, 760], [-560, 420], [-400, 398], [-230, 420], [-60, 372], [90, 392], [240, 340], [380, 366], [600, 300], [640, 760]], true), [{ farbe: 'smaragd', d: 13 }, { farbe: 'peridot', d: 14 }, { farbe: 'citrin', d: 13 }, { farbe: 'peridot', d: 14 }, { farbe: 'smaragd', d: 14 }], { randlos: true });
  for (const [x, y, r] of [[-20, -230, 20], [-420, 20, 17], [400, 210, 18], [30, 20, 15], [-430, -400, 18], [130, -230, 14], [110, 290, 13]]) L.keim('perle', x, y, r);
  const him = (x, y) => (y < -230 ? 'saphir' : y < 60 ? 'topas' : 'tuerkis');
  L.grund([{ farbe: 'perle', d: 13 }, { farbe: him, d: 17 }, { farbe: 'aquamarin', d: 16 }, { farbe: him, d: 18 }], { rest: ['aquamarin', 'topas'] });
  return L.fertig('figur-ballons', 'Balloon Ride', 'meister');
}

export function muscheln() {
  const L = new Leinwand(8, { 'rosenquarz tropfen': 'amethyst tropfen', 'mandarin tropfen': 'amethyst tropfen' });
  L.rahmen('saphir baguette', 'perle');
  // Fächer: Rippen vom Schloss (x, y) in Richtung w, dazwischen Perlenreihen, außen ein gewellter Saum
  const faecher = (x, y, r, w, weit, n, [hell, dunkel, rippe, saum], perle) => {
    if (perle) { L.ein('perle', ...um(x, y, r * 0.24, w), 0, r * 0.25); L.davor(ellipse(...um(x, y, r * 0.24, w), r * 0.135)); }
    const R = (u) => r * (1 - 0.13 * u * u), rand = [];
    for (let i = 0; i <= n * 8; i++) { const u = i / (n * 4) - 1; rand.push(um(x, y, R(u) * (0.965 + 0.05 * Math.abs(sin((i * PI) / 8))), w + u * weit)); }
    L.kette(saum, rand, 12.5, 12.5);
    for (let i = 0; i <= n; i++) { const u = (2 * i) / n - 1; L.kette(rippe, [um(x, y, r * 0.09, w + u * weit * 0.8), um(x, y, R(u) * 0.91, w + u * weit)], 9.5, 9.5, { hinten: true, wachs: verlauf(0.8, 1.15) }); }
    const form = [...rand, um(x, y, r * 0.05, w + PI)];
    L.flaeche(form, [], { dMax: r > 200 ? 15 : 13, rest: (X, Y) => { let u = atan2(Y - y, X - x) - w; u = atan2(sin(u), cos(u)) / weit; return Math.floor(((u + 1) / 2) * n) % 2 ? dunkel : hell; } });
    for (const s of [-1, 1]) L.flaeche([um(x, y, r * 0.03, w), um(x, y, r * 0.24, w + s * 1.45), um(x, y, r * 0.27, w + s * 2.05), um(x, y, r * 0.07, w + PI)], [{ farbe: saum, d: 11 }], { rest: hell });
  };
  faecher(-215, -60, 262, -1.75, 1.12, 9, ['rosenquarz', 'rhodolith', 'perle', 'amethyst'], true);
  faecher(300, 380, 158, -1.2, 1.1, 7, ['citrin', 'mandarin', 'rubin', 'rubin']);
  faecher(-385, 395, 108, -0.9, 1.05, 5, ['rosenquarz', 'amethyst', 'citrin', 'rhodolith']);
  // Nautilus: Band auf einer Spirale, Kammern nach Winkel gefärbt
  const nautilus = (x, y, r, a0, s) => {
    const N = 90, mitte = Array.from({ length: N }, (_, i) => um(x, y, r * 0.64 * Math.exp((-2.0 * i) / N), a0 + (s * i * 2.15 * PI) / N));
    const breit = (t) => r * 0.36 * Math.exp(-2.0 * t);
    L.ein('perle', x, y, 0, r * 0.12);
    L.flaeche(band(mitte, breit), [{ farbe: 'rubin', d: 11.5 }, { farbe: (X, Y) => ['perle', 'mandarin'][Math.floor((atan2(Y - y, X - x) / PI + 1) * 8 + hypot(X - x, Y - y) * 0.03) % 2], d: 12.5 }]);
    L.flaeche(ellipse(x, y, r * 0.33), [{ farbe: 'rubin', d: 11 }], { rest: 'citrin' });
  };
  nautilus(225, -245, 192, 2.5, 1);
  // Turmschnecke: Windungen von der Spitze her, jede liegt über der nächsten größeren
  const turm = (x, y, l, w, r, n, farben) => { for (let i = n - 1; i >= 0; i--) { const t = i / n, R = r * (1 - t) + 9; L.flaeche(ellipse(...um(x, y, l * t, w), R * 0.55, R, w + 0.25), [{ farbe: farben[2], d: 10 }], { tief: 1, rest: farben[i % 2], dMax: 14 }); } };
  turm(-130, 345, 285, -0.3, 74, 7, ['citrin', 'perle', 'amethyst']);
  turm(410, 50, 170, 2.6, 46, 5, ['mandarin', 'rosenquarz', 'rubin']);
  // Seestern, Seeigel, Tang
  const arme = []; for (let i = 0; i < 10; i++) arme.push(um(-330, 165, i % 2 ? 42 : 112 + 14 * sin(i * 2), 0.25 + (i * PI) / 5));
  L.ein('citrin', -330, 165, 0, 25); L.flaeche(kurve(arme, true), [{ farbe: 'rubin', d: 11.5 }, { farbe: ['mandarin', 'citrin'], d: 12 }]);
  L.ein('citrin', 105, 130, 0, 22); for (let k = 1; k < 5; k++) L.kette([['amethyst', 'perle', 'amethyst', 'rhodolith'][k - 1]], ellipse(105, 130, 8 + k * 14), 12.5, 12.5, { zu: true }); L.davor(ellipse(105, 130, 71));
  L.kette(['amethyst tropfen'], ellipse(105, 130, 85), 24, 11, { zu: true, dreh: -PI / 2, teil: 15 }); L.davor(ellipse(105, 130, 96));
  for (const [p, b] of [[[[-20, 480], [10, 400], [-40, 330], [-10, 240], [-50, 180]], 13], [[[-470, 60], [-430, -20], [-462, -110], [-420, -200], [-450, -290]], 13], [[[455, 330], [430, 260], [462, 190], [430, 130]], 12], [[[20, -470], [44, -400], [10, -330], [30, -260]], 12]]) L.flaeche(band(kurve(p), verlauf(b, b, 5)), [{ farbe: 'smaragd', d: 11.5 }]);
  for (const [x, y, r] of [[-20, -30, 19], [-70, 60, 12], [340, 190, 17], [420, -420, 18], [-430, -420, 19], [60, 260, 13], [150, 440, 15], [-200, 440, 15], [50, -180, 12]]) L.keim('perle', x, y, r);
  L.grund([{ farbe: 'aquamarin', d: 14 }, { farbe: 'tuerkis', d: 17 }, { farbe: 'topas', d: 17 }, { farbe: 'saphir baguette', d: 28, b: 13 }, { farbe: 'topas', d: 17 }, { farbe: 'tuerkis', d: 17 }], { rest: ['tuerkis', 'aquamarin'], saum: { farbe: 'saphir', d: 10 } });
  return L.fertig('figur-muscheln', 'Seashell Treasure', 'meister');
}

// Neueste Lieferung zuerst
const ALLE = { ...QUADRATE, ...NEUE, welle, ballons, pfau, muscheln, drache, falter, zweig, paisley };
/** Reihenfolge in der App. Die Kennung ist figur-NAME. */
export const NAMEN = Object.keys(ALLE);

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const nur = process.argv.slice(2), alle = NAMEN.filter((n) => !nur.length || nur.includes(n)).map((n) => ALLE[n]());
  for (const b of alle) console.log(b.titel, b.gruppen.length, 'Steine', b.steine.length, 'Zahlen', `${Math.round(JSON.stringify(b).length / 1024)} KB`, pruefe(b).slice(0, 3));
  fs.writeFileSync(new URL(`../zwischen/${nur.length ? nur.join('-') : 'figuren'}.json`, import.meta.url), JSON.stringify(alle));
}
