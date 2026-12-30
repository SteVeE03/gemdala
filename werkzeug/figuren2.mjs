// Zweite Lieferung freier Motive (29.12.2026), Aufbau wie in figuren.mjs.
import { Leinwand, kurve, ellipse, weg, band, verlauf } from './leinwand.mjs';
import { um, spirale, blatt, stern, paisleychen } from './figuren.mjs';

const { PI, cos, sin, hypot, atan2, floor, abs, max, min } = Math;
/** 'rubin:12 citrin:11 saphir_baguette:28:13' → Ringe */
const R = (t) => t.split(' ').map((q) => { const [f, d, b] = q.split(':'); return { farbe: f.includes('/') ? f.replaceAll('_', ' ').split('/') : f.replaceAll('_', ' '), d: +(d ?? 12), ...(b ? { b: +b } : {}) }; });
/** Fläche mit Umrisskette und Füllung nach Ort. */
const F = (L, form, rand, rest, dMax = 14) => L.flaeche(form, R(rand), { randlos: form.some(([x, y]) => abs(x) > 560 || abs(y) > 560), ...(rest && { tief: R(rand).length, rest, dMax }) }); // Böden und Wasser laufen aus dem Bild
const G = (L, ringe, rest, saum) => L.grund(R(ringe), { rest: rest.split(' '), saum: saum ? R(saum)[0] : null });
/** Eigene Achsen: D(u, v) dreht und verschiebt. */
const achsen = (x, y, w, r = 1, s = 1) => { const D = (u, v) => [x + (u * cos(w) - v * s * sin(w)) * r, y + (u * sin(w) + v * s * cos(w)) * r]; D.uv = (X, Y) => { const a = (X - x) / r, b = (Y - y) / r; return [a * cos(w) + b * sin(w), (-a * sin(w) + b * cos(w)) * s]; }; D.f = (p, zu = true) => kurve(p.map((q) => D(...q)), zu); return D; };
const auge = (L, x, y, r, iris) => { L.ein('onyx', x, y, 0, r * 0.9); L.flaeche(ellipse(x, y, r), R(`${iris}:${max(7.6, r * 0.42)}`), { rest: null }); };
/** Flickenteppich: Farbe des nächsten von n zufälligen Punkten. */
const flicken = (L, n, farben, r = 480) => { const p = Array.from({ length: n }, (_, i) => [(L.zufall() * 2 - 1) * r, (L.zufall() * 2 - 1) * r, farben[i % farben.length]]); return (x, y) => p.reduce((a, q) => { const d = hypot(q[0] - x, q[1] - y); return d < a[0] ? [d, q[2]] : a; }, [1e9])[1]; };
const keime = (L, farbe, liste) => { for (const [x, y, r] of liste) L.keim(farbe, x, y, r); };
/** Blüte aus n Blättern mit Rand und Kern. */
const bluete = (L, x, y, r, n, w, [rand, innen, kern]) => {
  L.ein(kern, x, y, 0, r * 0.42); L.davor(ellipse(x, y, r * 0.22));
  for (let i = 0; i < n; i++) { const a = w + (2 * PI * i) / n, q = r * (1 + 0.1 * sin(i * 4 + x)); L.flaeche(blatt(um(x, y, r * 0.2, a), um(x, y, q, a), r * min(0.34, 1.9 / n), 0, 1.25).form, R(`${rand}:10.5 ${innen}:11`)); }
};

function fisch(L, x, y, r, w, h, art, [a, b, c]) {
  const D = achsen(x, y, w, r, abs(w) > PI / 2 ? -1 : 1);
  auge(L, ...D(0.62, -h * 0.2), max(11, r * 0.13), 'perle');
  const f = { streifen: (u) => [a, b][floor((u + 3) * 4) % 2], schuppen: (u, v) => [a, b, c][floor(hypot(u - 1, v) * 6) % 3], punkte: (u, v) => (hypot(((u + 3) * 3) % 1 - 0.5, ((v + 3) * 3) % 1 - 0.5) < 0.3 ? b : a), zonen: (u) => (u > 0.3 ? a : u > -0.25 ? b : c), laengs: (u, v) => [a, b, c][floor((v + 0.12 * sin(u * 6) + 3) * 6) % 3] }[art];
  F(L, D.f([[1, 0], [0.72, -h * 0.62], [0.1, -h], [-0.5, -h * 0.62], [-0.86, -h * 0.2], [-0.86, h * 0.2], [-0.5, h * 0.62], [0.1, h], [0.72, h * 0.62]]), `${c}:10.5`, (X, Y) => f(...D.uv(X, Y)), 13);
  F(L, D.f([[-0.82, 0], [-1.12, -h * 0.55], [-1.5, -h * 1.05], [-1.36, 0], [-1.5, h * 0.95], [-1.12, h * 0.5]]), `${c}:10 ${b}:11`);
  F(L, D.f([[0.35, -h * 0.9], [0, -h * 1.5], [-0.5, -h * 1.35], [-0.42, -h * 0.66]]), `${c}:10 ${b}:10`);
  F(L, D.f([[0.1, h * 0.95], [-0.2, h * 1.5], [-0.45, h * 1.15], [-0.3, h * 0.75]]), `${c}:10`);
}
const tang = (L, p, b, farbe, rest) => F(L, band(kurve(p), verlauf(b, b, b * 0.8, 5)), `${farbe}:11`, rest);

function riff() {
  const L = new Leinwand(21); L.rahmen('saphir baguette', 'citrin');
  fisch(L, -190, -230, 175, 0.18, 0.55, 'streifen', ['mandarin', 'perle', 'onyx']);
  fisch(L, 235, 20, 165, PI - 0.2, 0.62, 'schuppen', ['rhodolith', 'citrin', 'amethyst']);
  fisch(L, -235, 110, 128, -0.25, 0.72, 'zonen', ['citrin', 'rubin', 'saphir']);
  fisch(L, 265, -330, 112, PI + 0.15, 0.5, 'laengs', ['peridot', 'citrin', 'smaragd']);
  fisch(L, 20, 230, 88, 0.3, 0.55, 'punkte', ['citrin', 'rubin', 'mandarin']);
  fisch(L, 20, -40, 62, -0.4, 0.5, 'streifen', ['rhodolith', 'perle', 'amethyst']);
  const koralle = (x, y, l, w, b, farbe, tiefe) => { const e = um(x, y, l, w); if (tiefe) for (const d of [-0.55, 0.45]) koralle(...um(x, y, l * 0.92, w), l * 0.72, w + d, b * 0.78, farbe, tiefe - 1); F(L, band(kurve([[x, y], um((x + e[0]) / 2, (y + e[1]) / 2, l * 0.08, w + 1.5), e]), () => b), `${farbe}:11`); };
  koralle(-370, 500, 120, -1.5, 19, 'rubin', 2); koralle(395, 500, 110, -1.75, 18, 'rhodolith', 2); koralle(140, 500, 70, -1.3, 16, 'mandarin', 1);
  tang(L, [[-120, 490], [-150, 420], [-100, 350], [-140, 280], [-105, 220]], 13, 'smaragd', 'peridot'); tang(L, [[230, 490], [260, 410], [215, 330], [250, 250]], 13, 'smaragd', 'peridot');
  keime(L, 'perle', [[-420, -60, 17], [-60, -400, 16], [70, -300, 12], [430, -170, 18], [-440, -420, 14], [80, 110, 12], [-20, 380, 16], [400, 180, 13]]);
  G(L, 'aquamarin:14 topas:17 tuerkis:17 saphir:16 topas:17', 'tuerkis aquamarin'); return L.fertig('figur-riff', 'Colorful Reef', 'meister');
}

function eule() {
  const L = new Leinwand(22); L.rahmen('citrin baguette', 'rubin');
  const D = achsen(-40, 0, 0.1);
  for (const [s, r] of [[-1, 74], [1, 80]]) { const [x, y] = D(s * 82, -178); L.ein('onyx', x + 6, y + 4, 0, 40); L.flaeche(ellipse(x, y, r), R('perle:10 onyx:9 mandarin:12 citrin:12 perle:10'), { rest: 'citrin' }); }
  L.flaeche(D.f([[-19, -160], [0, -172], [19, -160], [4, -108], [-4, -108]]), R('feueropal:11'), { rest: 'mandarin' });
  for (const s of [-1, 1]) F(L, D.f([[s * 60, -262], [s * 172, -330], [s * 164, -215], [s * 150, -190]]), 'rubin:11 mandarin:11');
  for (const [s, g] of [[-1, 0], [1, 22]]) { // Flügel aus Federn
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const p = D(s * (168 - i * 8 + g * 0.3 - j * 8), -60 + i * 58 + j * 20), q = D(s * (196 - i * 26 + g - j * 34), 72 + i * 52 + j * 8); if (!L.verdeckt(...p)) F(L, blatt(p, q, 21, s * 8, 1.1).form, `${['saphir', 'tuerkis', 'rhodolith', 'amethyst'][(i + j) % 4]}:10.5`, ['citrin', 'aquamarin', 'perle', 'rosenquarz'][(i + j) % 4], 11); }
  }
  const bauch = D.f([[0, -95], [92, -50], [122, 60], [84, 185], [0, 232], [-84, 185], [-122, 60], [-92, -50]]);
  for (let j = 0; j < 9; j++) for (let i = -3; i <= 3; i++) { const p = D(i * 37 + (j % 2 ? 18 : 0), -58 + j * 31); L.ein(['mandarin tropfen', 'rubin tropfen', 'citrin tropfen'][(i + j * 2 + 9) % 3], ...p, -PI / 2 + 0.1, 32, 20, 0.6); }
  F(L, bauch, 'rubin:11', ['citrin', 'perle'], 10);
  F(L, D.f([[0, -268], [130, -262], [196, -170], [190, 0], [150, 170], [60, 262], [-60, 262], [-150, 170], [-190, 0], [-196, -170], [-130, -262]]), 'rauchquarz:11 mandarin:11 rauchquarz:12');
  for (const x of [-95, -65, 25, 58]) L.ein('mandarin navette', x, 262, PI / 2, 36, 16);
  F(L, band(kurve([[-490, 330], [-300, 292], [-80, 298], [140, 270], [330, 300], [490, 250]]), verlauf(26, 22, 25, 20, 14)), 'rauchquarz:12 granat:12');
  for (const [a, b, w] of [[[-330, 320], [-400, 440], 34], [[-200, 322], [-150, 450], 36], [[60, 306], [10, 430], 32], [[200, 300], [270, 430], 38], [[360, 285], [430, 160], 32], [[-380, 285], [-440, 170], 32], [[390, 310], [450, 420], 26]]) { const f = blatt(a, b, w, 10); L.kette('citrin', f.ader, 8.5, 8.5, { bis: 0.88 }); F(L, f.form, 'smaragd:11 peridot:12'); }
  L.flaeche(ellipse(330, -300, 112), R('perle:15 citrin:14 perle:15 morganit:15'), { rest: 'citrin' });
  keime(L, 'citrin', [[-400, -380, 17], [-330, -190, 12], [-420, 0, 15], [100, -420, 13], [270, -40, 15], [420, -90, 13], [300, 130, 12], [-120, -430, 12], [-270, 220, 11], [120, 440, 13]]);
  G(L, 'saphir:14 tansanit:17 saphir:17 amethyst:16 tansanit:17', 'tansanit saphir'); return L.fertig('figur-eule', 'Night Owl', 'meister');
}

function schildkroete() {
  const L = new Leinwand(23); L.rahmen('smaragd baguette', 'citrin');
  const D = achsen(10, 10, -0.62);
  const platten = [[0, 0, 78], [118, 40, 66], [105, -84, 62], [-20, -140, 62], [-128, -70, 64], [-122, 62, 64], [-4, 138, 62]];
  platten.forEach(([u, v, r], k) => { const f = [['rubin', 'mandarin', 'citrin'], ['amethyst', 'rhodolith', 'rosenquarz'], ['saphir', 'topas', 'aquamarin'], ['smaragd', 'peridot', 'citrin']][k % 4], form = Array.from({ length: 6 }, (_, i) => D(u + r * cos(i * PI / 3 + 0.3) * 1.02, v + r * sin(i * PI / 3 + 0.3) * 0.98)); L.ein(f[0] + ' kissen', ...D(u, v), 0.3, 30); L.flaeche(form, R(`${f[0]}:12 ${f[1]}:12 ${f[2]}:12`)); });
  L.flaeche(D.f([[210, 0], [150, 130], [0, 205], [-150, 150], [-215, 0], [-150, -150], [0, -208], [150, -140]]), R('onyx:12 citrin:12'), { rest: ['mandarin', 'citrin'] });
  for (const s of [-1, 1]) auge(L, ...D(288, s * 26), 11, 'perle');
  const haut = (X, Y) => ((floor(X / 24) + floor(Y / 24)) & 1 ? 'peridot' : 'smaragd');
  F(L, D.f([[195, -34], [250, -52], [310, -42], [338, 0], [310, 42], [250, 52], [195, 34]]), 'smaragd:11', haut);
  for (const [p, b] of [[[[130, -140], [190, -260], [110, -390], [20, -440]], 46], [[[130, 140], [250, 220], [270, 330], [200, 420]], 46], [[[-160, -130], [-230, -200], [-320, -190]], 36], [[[-165, 125], [-210, 215], [-300, 260]], 36], [[[-210, 0], [-265, 6]], 14]]) F(L, band(D.f(p, false), (t) => max(5, b * sin(PI * (0.25 + t * 0.72)))), 'smaragd:11', haut);
  for (const [x, y, r, a, u] of [[-370, -330, 78, 0, 1.5], [390, 360, 66, 2, -1.4], [-360, 180, 48, 1, 1.4], [150, -410, 44, 2, 1.3]]) if (!L.verdeckt(x, y)) { L.kette(['perle', 'aquamarin'], spirale(x, y, r, a, u, 0.2), 14, 14, { wachs: verlauf(1.1, 0.7), hinten: true }); L.flaeche(ellipse(x, y, r + 8), [], { rest: 'saphir', dMax: 12 }); }
  keime(L, 'perle', [[-430, 0, 16], [-180, 420, 18], [60, 430, 13], [430, 140, 14], [300, -420, 15], [-120, -430, 13]]);
  G(L, 'aquamarin:14 tuerkis:17 topas:17 tuerkis:18', 'tuerkis aquamarin', 'perle:10'); return L.fertig('figur-schildkroete', 'Turtle in the Current', 'meister');
}

function quallen() {
  const L = new Leinwand(24); L.rahmen('amethyst baguette', 'citrin');
  const qualle = (x, y, r, w, [a, b, c], fz) => {
    const D = achsen(x, y, w, r);
    for (let i = -2; i <= 2; i++) L.ein(c + ' tropfen', ...D(i * 0.33, -0.42 + 0.09 * i * i), w - PI / 2, r * 0.32, r * 0.2);
    F(L, D.f([[-1, 0.12], [-0.93, -0.42], [-0.55, -0.88], [0, -1.02], [0.55, -0.88], [0.93, -0.42], [1, 0.12], [0.72, 0.24], [0.5, 0.1], [0.25, 0.24], [0, 0.1], [-0.25, 0.24], [-0.5, 0.1], [-0.72, 0.24]]), `${a}:12 ${c}:11`, (X, Y) => { const [u, v] = D.uv(X, Y); return [a, b][floor((atan2(u, 0.35 - v) / PI + 1) * 9) % 2]; }, 13);
    for (let i = 0; i < fz; i++) { const u = -0.8 + (1.6 * i) / (fz - 1), l = 1.5 + 0.55 * sin(i * 2.3 + x), p = Array.from({ length: 9 }, (_, k) => [u + 0.11 * sin(k * 1.25 + i * 1.7) + u * 0.1 * k / 8, 0.3 + (l * k) / 8]); if (i % 2) F(L, band(D.f(p, false), verlauf(r * 0.085 + 5, 9, 5)), `${b}:11`); else L.kette([c, a], D.f(p, false), 12, 12, { hinten: true, wachs: verlauf(1.15, 0.7) }); }
  };
  qualle(-170, -190, 205, -0.2, ['rhodolith', 'rosenquarz', 'citrin'], 9); qualle(255, -40, 138, 0.25, ['mandarin', 'citrin', 'rubin'], 7); qualle(180, -345, 84, -0.1, ['tuerkis', 'aquamarin', 'perle'], 5); qualle(-335, 262, 84, 0.2, ['peridot', 'citrin', 'smaragd'], 5); qualle(60, 270, 78, -0.15, ['tuerkis', 'perle', 'rhodolith'], 5);
  keime(L, 'perle', [[-420, -400, 16], [410, -250, 14], [430, 300, 18], [-430, 60, 14], [20, -430, 12], [-120, 440, 14], [360, 440, 13], [60, 80, 12]]);
  G(L, 'saphir:14 tansanit:17 amethyst:16 saphir:18', 'saphir tansanit', 'onyx:9.5'); return L.fertig('figur-quallen', 'Jellyfish Dance', 'meister');
}

function flamingos() {
  const L = new Leinwand(25); L.rahmen('peridot baguette', 'rhodolith');
  const flamingo = (x, y, r, s, bein) => {
    const D = achsen(x, y, 0, r), M = (u, v) => D(u * s, v);
    const hals = kurve([M(0.72, -1.72), M(0.42, -1.95), M(0.1, -1.72), M(0.2, -1.32), M(0.55, -0.95), M(0.6, -0.5), M(0.25, -0.15)]);
    const [ax, ay] = M(0.56, -1.86); L.ein('onyx', ax, ay, 0, 10);
    F(L, [M(0.66, -1.88), M(0.95, -1.72), M(0.98, -1.4), M(0.86, -1.38), M(0.82, -1.58), M(0.62, -1.62)], 'onyx:9.5', 'perle');
    for (let i = 0; i < 4; i++) F(L, blatt(M(0.15 - i * 0.05, -0.22 + i * 0.12), M(-1.05 + i * 0.13, -0.32 + i * 0.22), r * 0.13, s * -8, 0.8).form, `${['rubin', 'rhodolith', 'feueropal', 'rubin'][i]}:10.5`, ['rosenquarz', 'morganit'][i % 2], 11);
    F(L, D.f([[0.62 * s, -0.2], [0.35 * s, -0.5], [-0.3 * s, -0.46], [-0.95 * s, -0.12], [-0.5 * s, 0.34], [0.1 * s, 0.42], [0.52 * s, 0.2]]), 'rhodolith:11 rosenquarz:12 morganit:12');
    F(L, band(hals, verlauf(r * 0.13, r * 0.12, r * 0.1, r * 0.1, r * 0.12, r * 0.18)), 'rhodolith:10.5', 'rosenquarz', 12);
    for (const [p] of bein) L.kette('feueropal', kurve(p.map((q) => M(...q))), 10, 10, { hinten: true });
  };
  flamingo(-110, -10, 215, 1, [[[[0.05, 0.42], [0.02, 1], [0.1, 1.15], [0.05, 1.85], [0.2, 1.88]]], [[[-0.2, 0.4], [-0.5, 0.85], [-0.1, 1.05]]]]);
  flamingo(275, 130, 145, -1, [[[[0.05, 0.42], [0, 1.1], [0.05, 1.9]]], [[[-0.2, 0.38], [-0.24, 1.1], [-0.18, 1.95]]]]);
  for (const [a, b, w, k] of [[[-500, -330], [-250, -430], 38, 30], [[-500, -290], [-250, -300], 40, 26], [[-500, -240], [-300, -170], 38, 20], [[500, -380], [270, -440], 36, -26], [[500, -330], [250, -330], 40, -28], [[500, -270], [330, -200], 34, -20], [[-490, -40], [-370, 40], 30, 16]]) { const f = blatt(a, b, w, k, 1); L.kette('citrin', f.ader, 9, 9, { hinten: true }); F(L, f.form, 'smaragd:11 peridot:12 smaragd:11'); }
  bluete(L, -375, 240, 68, 7, 0.2, ['amethyst', 'rosenquarz', 'citrin']); bluete(L, 40, -390, 52, 6, 0.4, ['rubin', 'mandarin', 'citrin']); bluete(L, 410, -90, 46, 6, 1, ['amethyst', 'perle', 'citrin']);
  for (const [x, y, rx] of [[-300, 410, 92], [80, 425, 62], [390, 440, 58]]) F(L, ellipse(x, y, rx, rx * 0.4, -0.05), 'smaragd:11 peridot:12');
  F(L, kurve([[-700, 800], [-620, 330], [-400, 340], [-200, 325], [0, 345], [200, 330], [420, 345], [640, 325], [700, 800]], true), 'perle:11 topas:14 aquamarin:14 saphir_baguette:26:12 topas:14 aquamarin:15 topas:14');
  keime(L, 'citrin', [[160, -230, 15], [-400, 100, 12], [130, 130, 11], [-250, 130, 11], [-150, -420, 13]]);
  G(L, 'aquamarin:14 tuerkis:17 tuerkis:18 aquamarin:16', 'tuerkis aquamarin'); return L.fertig('figur-flamingos', 'Flamingo Lagoon', 'meister');
}

function papagei() {
  const L = new Leinwand(26); L.rahmen('rubin baguette', 'citrin');
  auge(L, -92, -300, 17, 'perle');
  F(L, kurve([[-150, -322], [-196, -300], [-206, -250], [-186, -222], [-170, -262], [-140, -272]], true), 'onyx:10.5');
  F(L, ellipse(-104, -292, 46, 38), 'perle:10', 'perle');
  for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) { const a = [10 + i * 33 - j * 3, -178 + j * 42 + i * 14], b = [48 + i * 26 + j * 5, -84 + j * 57 + i * 16]; F(L, blatt(a, b, 20, 6, 1.1).form, `${['citrin', 'peridot', 'tuerkis', 'topas', 'saphir', 'saphir'][min(5, j)]}:10.5`, ['mandarin', 'citrin', 'peridot', 'aquamarin', 'topas', 'amethyst'][j], 11); }
  F(L, kurve([[-145, -330], [-80, -372], [0, -345], [56, -260], [110, -120], [130, 40], [90, 170], [20, 210], [-60, 150], [-112, 20], [-128, -120], [-150, -230]], true), 'rubin:12 feueropal:12 rubin:12 mandarin:12 feueropal:12');
  for (const [b, w, f, g] of [[[-20, 460], 26, 'rubin', 'mandarin'], [[70, 480], 27, 'saphir', 'topas'], [[150, 440], 25, 'rubin', 'citrin'], [[215, 380], 22, 'saphir', 'tuerkis']]) F(L, blatt([50, 180], b, w, 12, 1.2).form, `${f}:11 ${g}:11`);
  for (const x of [-45, -20, 20, 44]) L.ein('onyx navette', x, 212, PI / 2, 32, 14);
  F(L, band(kurve([[-490, 180], [-300, 238], [-80, 236], [160, 212], [340, 250], [490, 200]]), verlauf(20, 23, 24, 20, 14)), 'rauchquarz:12 granat:12');
  const palme = (x, y, w, l, n) => { for (let i = 0; i < n; i++) { const a = w - 0.9 + (1.8 * i) / (n - 1), f = blatt(um(x, y, 18, a), um(x, y, l * (1 - 0.18 * abs(i - (n - 1) / 2)), a), l * 0.13, 12, 0.95); if (i % 2) L.kette('citrin', f.ader, 8.5, 8.5, { hinten: true, bis: 0.9 }); F(L, f.form, i % 2 ? 'smaragd:11 peridot:11' : 'peridot:11 smaragd:11'); } };
  palme(-490, -480, 0.8, 270, 5); palme(490, -420, 2.6, 280, 6); palme(-490, 460, -0.6, 270, 5); palme(490, 480, -2.5, 230, 5);
  bluete(L, 330, 90, 84, 6, 0.3, ['rhodolith', 'rosenquarz', 'citrin']); bluete(L, -330, 60, 74, 5, 0.9, ['mandarin', 'citrin', 'rubin']); bluete(L, 230, -240, 48, 5, 0.2, ['rhodolith', 'perle', 'citrin']);
  keime(L, 'citrin', [[-300, -150, 14], [90, -420, 14], [420, -60, 13], [-180, 380, 13], [300, 340, 12], [-430, 330, 12]]);
  G(L, 'aquamarin:14 tuerkis:17 topas:17', 'tuerkis aquamarin'); return L.fertig('figur-papagei', 'Jungle Parrot', 'meister');
}

function katze() {
  const L = new Leinwand(27); L.rahmen('amethyst baguette', 'citrin');
  for (const [x, y] of [[-128, -210], [-14, -222]]) { L.ein('onyx navette', x, y, PI / 2, 38, 15); L.flaeche(ellipse(x, y, 33, 29), R('smaragd:10 citrin:10'), { rest: 'citrin' }); }
  L.ein('rubin herz', -70, -164, PI / 2, 26);
  for (const s of [-1, 1]) for (const d of [-0.18, 0.08, 0.32]) L.kette('perle', [um(-70, -160, 48, s > 0 ? d : PI - d), um(-70, -160, 168, s > 0 ? d : PI - d)], 8.5);
  const f = flicken(L, 60, ['rubin', 'mandarin', 'citrin', 'rhodolith', 'tuerkis', 'peridot', 'amethyst', 'saphir'], 460);
  bluete(L, 40, 130, 74, 7, 0.2, ['perle', 'citrin', 'rubin']); bluete(L, -90, 290, 48, 6, 0.6, ['perle', 'citrin', 'saphir']);
  F(L, band(kurve([[150, 380], [270, 400], [370, 330], [390, 210], [320, 120], [250, 150], [270, 220]]), verlauf(36, 36, 34, 30, 24, 15)), 'onyx:11', f, 14);
  F(L, kurve([[-70, -318], [-20, -322], [50, -400], [66, -290], [64, -200], [44, -130], [110, -40], [170, 90], [196, 240], [190, 400], [60, 432], [-120, 432], [-196, 400], [-180, 260], [-172, 100], [-150, -20], [-150, -110], [-196, -180], [-200, -280], [-196, -392], [-120, -322]], true), 'onyx:12', f, 15);
  F(L, kurve([[-640, 800], [-600, 400], [0, 416], [600, 396], [640, 800]], true), 'rubin:14 citrin:13 rubin:14 mandarin:13');
  L.flaeche(ellipse(330, -290, 98), R('citrin:15 perle:14 citrin:15 morganit:14'), { rest: 'perle' });
  for (const [x, y, r, a, s, k] of [[-370, -300, 56, 0.6, 1, 0], [-360, 60, 62, -0.5, 1, 1], [200, -90, 42, 1, -1, 1], [-350, 290, 42, 0.4, -1, 0], [390, 20, 44, 2.4, -1, 0]]) paisleychen(L, x, y, r, a, s, k ? ['rhodolith', 'citrin', 'rosenquarz'] : ['tuerkis', 'citrin', 'peridot'], 'perle navette');
  keime(L, 'citrin', [[130, -430, 14], [-420, -120, 13], [-260, -430, 13], [430, -130, 12]]);
  G(L, 'tansanit:14 saphir:17 tansanit:17 amethyst:16', 'tansanit saphir'); return L.fertig('figur-katze', 'Patchwork Cat', 'meister');
}

function dorf() {
  const L = new Leinwand(28); L.rahmen('rubin baguette', 'citrin');
  const haus = (x, y, b, h, w, [wand, zwei, dach, rand], art) => {
    const D = achsen(x, y, w), n = floor(h / 82);
    for (let j = 0; j < n; j++) for (const s of b > 92 ? [-1, 1] : [0]) { const [fx, fy] = D(s * b * 0.24, -h + 44 + j * 76); L.ein(['citrin quadrat', 'topas quadrat'][(j + (s > 0)) % 2], fx, fy, w, 25); L.davor([[-16, -16], [16, -16], [16, 16], [-16, 16]].map(([u, v]) => { const [p, q] = D(s * b * 0.24 + u, -h + 44 + j * 76 + v); return [p, q]; })); }
    L.ein('rauchquarz oval', ...D(b * 0.02, -20), w + PI / 2, 38, 25);
    F(L, [D(-b * 0.62, -h + 4), D(b * 0.06, -h - b * 0.78), D(b * 0.62, -h + 4)], `${rand}:11 ${dach}:12 ${rand}:12`);
    F(L, [D(-b / 2, -h), D(b / 2, -h), D(b / 2, 8), D(-b / 2, 8)], `${zwei}:11`, (X, Y) => { const [u, v] = D.uv(X, Y); return art === 0 ? wand : art === 1 ? [wand, zwei][floor((v + 900) / 26) % 2] : [wand, zwei][floor((u + 900) / 24) % 2]; }, 13);
  };
  haus(-325, 250, 130, 235, -0.09, ['rosenquarz', 'rhodolith', 'saphir', 'topas'], 0); haus(-160, 235, 112, 300, 0.07, ['citrin', 'mandarin', 'rubin', 'feueropal'], 1); haus(5, 245, 132, 190, -0.06, ['aquamarin', 'topas', 'mandarin', 'citrin'], 0); haus(165, 215, 104, 330, 0.08, ['peridot', 'smaragd', 'rhodolith', 'amethyst'], 2); haus(330, 230, 138, 220, -0.05, ['feueropal', 'rubin', 'tuerkis', 'saphir'], 1);
  const baum = (x, y, r, a, b) => { F(L, ellipse(x, y - r - 34, r), `${a}:12 ${b}:12`); F(L, [[x - 9, y - 40], [x + 9, y - 40], [x + 9, y + 6], [x - 9, y + 6]], 'rauchquarz:11'); };
  baum(-430, 330, 38, 'smaragd', 'peridot'); baum(-240, 345, 40, 'mandarin', 'citrin'); baum(85, 350, 42, 'smaragd', 'peridot'); baum(250, 350, 34, 'rhodolith', 'rosenquarz'); baum(425, 345, 36, 'smaragd', 'citrin');
  F(L, kurve([[-700, 800], [-600, 300], [-400, 330], [-180, 306], [40, 336], [260, 300], [460, 330], [640, 290], [700, 800]], true), 'smaragd:14 peridot:14 citrin:13 peridot:14 smaragd:14');
  L.ein('citrin', 330, -350, 0, 46); L.flaeche(ellipse(330, -350, 78), R('mandarin:14 citrin:14'), {}); for (let i = 0; i < 14; i++) L.ein(i % 2 ? 'mandarin tropfen' : 'citrin tropfen', ...um(330, -350, 100, i * PI / 7), i * PI / 7, 34, 16);
  for (const [x, y, r, u] of [[-330, -330, 74, 1.5], [-60, -390, 52, -1.4], [70, -250, 40, 1.3], [430, -150, 34, 1.2], [-430, -180, 34, 1.2]]) { L.kette(['perle'], spirale(x, y, r, 1, u, 0.2), 14, 14, { wachs: verlauf(1.1, 0.7) }); L.flaeche(ellipse(x, y, r + 9), [], { rest: 'aquamarin', dMax: 12 }); }
  G(L, 'perle:12 topas:17 saphir:16 topas:17 tuerkis:17', 'topas aquamarin'); return L.fertig('figur-dorf', 'Crooked Little Village', 'meister');
}

function leuchtturm() {
  const L = new Leinwand(29); L.rahmen('saphir baguette', 'rubin');
  const D = achsen(-120, 190, 0.05);
  L.ein('citrin kissen', ...D(0, -418), 0.05, 40); F(L, [D(-32, -450), D(32, -450), D(32, -390), D(-32, -390)], 'onyx:10', 'citrin'); F(L, [D(-46, -452), D(0, -512), D(46, -452)], 'rubin:12'); F(L, [D(-54, -390), D(54, -390), D(54, -368), D(-54, -368)], 'onyx:11');
  for (const [u, v] of [[8, -290], [-6, -190], [10, -90]]) L.ein('saphir oval', ...D(u, v), PI / 2, 32, 22);
  F(L, [D(-46, -366), D(46, -366), D(86, 30), D(-86, 30)], 'rubin:12', (X, Y) => (floor((D.uv(X, Y)[1] + 1000) / 66) % 2 ? 'perle' : 'rubin'), 14);
  for (const [a, b] of [[-0.36, -0.13], [0.04, 0.27], [PI - 0.12, PI + 0.15], [PI + 0.36, PI + 0.6]]) { const [x, y] = D(0, -418); F(L, [um(x, y, 62, (a + b) / 2), um(x, y, 640, a), um(x, y, 640, b)], 'citrin:12 perle:13 citrin:14 perle:14'); }
  F(L, [D(96, -86), D(196, -86), D(196, 30), D(96, 30)], 'mandarin:12', 'citrin'); F(L, [D(84, -86), D(146, -150), D(208, -86)], 'saphir:12 topas:12');
  F(L, kurve([[-520, 330], [-440, 270], [-330, 240], [-230, 205], [-60, 205], [80, 215], [150, 260], [130, 330], [60, 400], [-200, 430], [-520, 460]], true), 'smaragd:14 peridot:14 rauchquarz:15 granat:15 rauchquarz:15');
  const S = achsen(330, 260, -0.1); F(L, S.f([[-78, 0], [0, 12], [84, -6], [58, 46], [-50, 48]]), 'rauchquarz:11 mandarin:12'); F(L, [S(6, -10), S(6, -178), S(84, -16)], 'rhodolith:11 rosenquarz:12'); F(L, [S(-6, -10), S(-6, -150), S(-64, -14)], 'tuerkis:11 perle:12');
  for (let j = 0; j < 4; j++) { const p = []; for (let i = 0; i <= 26; i++) p.push([-520 + i * 40, 300 + j * 52 + 16 * sin(i * 0.9 + j * 1.6)]); F(L, [...kurve(p), [520, 800], [-520, 800]].filter((q) => j < 3 || q), ['perle:12 topas:15 tuerkis:15', 'perle:12 saphir:15 topas:15', 'perle:12 tuerkis:15 aquamarin:15', 'perle:12 saphir:15 topas:15'][j]); if (j === 0) break; }
  for (const [x, y, r, u] of [[240, -390, 64, 1.5], [400, -90, 48, -1.4], [-400, -60, 52, 1.4], [200, -40, 34, 1.2]]) if (!L.verdeckt(x, y)) { L.kette('perle', spirale(x, y, r, 1, u, 0.2), 14, 14, { wachs: verlauf(1.1, 0.7), hinten: true }); L.flaeche(ellipse(x, y, r + 9), [], { rest: 'rosenquarz', dMax: 12 }); }
  G(L, 'rosenquarz:14 amethyst:16 tansanit:17 rhodolith:15 amethyst:17', 'amethyst tansanit'); return L.fertig('figur-leuchtturm', 'Lighthouse in the Storm', 'meister');
}

function pilze() {
  const L = new Leinwand(30); L.rahmen('smaragd baguette', 'citrin');
  const pilz = (x, y, r, w, h, [a, b, c]) => {
    const D = achsen(x, y, w, r);
    for (const [u, v, q] of [[-0.55, -0.3, 0.2], [0, -0.6, 0.27], [0.5, -0.36, 0.22], [-0.12, -0.18, 0.15], [0.24, -0.86, 0.13]]) { L.ein(c, ...D(u, v), 0, r * q); L.davor(ellipse(...D(u, v), r * q * 0.52)); }
    F(L, D.f([[-1.05, 0.05], [-0.92, -0.5], [-0.5, -0.94], [0.05, -1.08], [0.56, -0.9], [0.94, -0.46], [1.05, 0.05], [0.5, 0.17], [0, 0.2], [-0.5, 0.17]]), `${a}:12 ${b}:12 ${a}:13`);
    F(L, D.f([[-0.62, 0.14], [0, 0.2], [0.62, 0.14], [0.4, 0.34], [-0.4, 0.34]]), 'rosenquarz:10.5', 'morganit');
    F(L, D.f([[-0.24, 0.2], [0.24, 0.2], [0.22, h * 0.6], [0.32, h], [-0.34, h], [-0.2, h * 0.6]]), 'perle:11 morganit:12');
  };
  pilz(-150, -110, 205, -0.1, 2.35, ['rubin', 'feueropal', 'perle']); pilz(215, 60, 150, 0.12, 2, ['amethyst', 'rhodolith', 'citrin']); pilz(-365, 185, 92, -0.16, 1.9, ['mandarin', 'citrin', 'rubin']); pilz(40, 290, 74, 0.1, 1.7, ['tuerkis', 'aquamarin', 'perle']); pilz(395, 250, 72, 0.14, 1.9, ['rubin', 'mandarin', 'citrin']); pilz(330, -250, 60, 0.2, 2.6, ['tuerkis', 'peridot', 'citrin']);
  // Schnecke
  L.kette(['citrin', 'mandarin'], spirale(-215, 330, 38, 1, 1.6, 0.15), 11, 11); F(L, ellipse(-215, 330, 48), 'rauchquarz:11', 'mandarin'); F(L, band(kurve([[-285, 390], [-220, 388], [-150, 380], [-128, 330]]), verlauf(10, 16, 14, 13)), 'citrin:11');
  for (const [x, l, w, b] of [[-460, 200, 0.2, 15], [-420, 150, -0.25, 14], [-70, 170, 0.25, 15], [-20, 130, -0.3, 13], [130, 160, -0.1, 14], [300, 150, 0.2, 14], [340, 110, -0.3, 12], [460, 190, -0.2, 15], [-300, 100, 0.3, 12]]) F(L, blatt([x, 440], um(x, 440, l, -PI / 2 + w), b, 14).form, 'peridot:10.5', 'smaragd');
  F(L, kurve([[-640, 800], [-600, 400], [-300, 418], [0, 396], [300, 420], [600, 396], [640, 800]], true), 'smaragd:14 peridot:13 smaragd:14 rauchquarz:15');
  for (const [x, y, r] of [[-390, -330, 40], [120, -370, 30], [-400, -80, 26], [60, -40, 22], [430, -60, 26], [420, -420, 22]]) stern(L, x, y, r, 'rhodolith tropfen', 'citrin', x, 6);
  keime(L, 'citrin', [[-250, -400, 16], [220, -420, 14], [30, 120, 12], [-430, -200, 12], [200, -160, 13], [-30, -420, 11], [440, 100, 13]]);
  G(L, 'saphir:14 smaragd:17 tuerkis:16 saphir:17 smaragd:17', 'smaragd saphir', 'onyx:9.5'); return L.fertig('figur-pilze', 'Enchanted Mushrooms', 'meister');
}

function planeten() {
  const L = new Leinwand(31); L.rahmen('tansanit baguette', 'citrin');
  const planet = (x, y, r, w, farben, art = 0) => { const D = achsen(x, y, w, r); F(L, ellipse(x, y, r), `${farben[0]}:12`, (X, Y) => { const [u, v] = D.uv(X, Y); return farben[floor(art === 1 ? hypot(u + 0.25, v + 0.2) * 6 : art === 2 ? (atan2(v, u) / PI + 1) * 2.5 + hypot(u, v) * 4 : (v + 0.1 * sin(u * 5) + 2) * 5.5) % farben.length]; }, 14); };
  // Ringplanet: vorderer Ringbogen, Kugel, hinterer Bogen
  const E = achsen(-140, -120, -0.35), ring = (a0, a1, f) => band(Array.from({ length: 50 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 49; return E(f * 262 * cos(a), f * 78 * sin(a)); }), () => 24);
  F(L, ring(-0.05, PI + 0.05, 1), 'citrin:12 rhodolith_baguette:22:11 citrin:12'); planet(-140, -120, 158, -0.35, ['mandarin', 'citrin', 'rubin', 'feueropal']); F(L, ring(PI + 0.1, 2 * PI - 0.1, 1), 'citrin:12 mandarin:12');
  planet(265, 205, 128, 0.5, ['tuerkis', 'saphir', 'peridot', 'aquamarin'], 2); planet(290, -300, 78, 0.2, ['rhodolith', 'rosenquarz', 'amethyst'], 1); planet(-335, 320, 88, -0.4, ['smaragd', 'peridot', 'citrin']); planet(20, 385, 48, 0, ['rubin', 'mandarin', 'citrin'], 1); planet(430, -90, 36, 0, ['perle', 'topas'], 1); planet(-420, 110, 32, 0, ['rhodolith', 'citrin'], 1);
  // Rakete
  const Q = achsen(50, 185, -0.95, 1.05); L.ein('topas', ...Q(28, 0), 0, 30); L.flaeche(ellipse(...Q(28, 0), 26), R('citrin:9.5')); F(L, Q.f([[62, -34], [112, 0], [62, 34]]), 'rubin:11'); F(L, Q.f([[70, -32], [0, -42], [-58, -28], [-58, 28], [0, 42], [70, 32]]), 'saphir:11 perle:12'); for (const s of [-1, 1]) F(L, [Q(-8, s * 42), Q(-84, s * 72), Q(-56, s * 26)], 'rubin:11'); for (const [d, l] of [[-14, 60], [0, 92], [14, 60]]) F(L, blatt(Q(-62, d), Q(-62 - l, d * 2), 12, 0, 0.8).form, `${d ? 'mandarin' : 'citrin'}:11`);
  // Komet
  for (let i = -2; i <= 2; i++) L.kette([['topas', 'perle', 'citrin', 'perle', 'topas'][i + 2]], kurve([[70 + i * 3, -350 + i * 13], [-120, -395 + i * 15], [-330, -372 + i * 22]]), 12, 12, { wachs: verlauf(1.1, 0.65), hinten: true }); bluete(L, 105, -340, 40, 7, 0.2, ['citrin', 'perle', 'mandarin']);
  for (const [x, y, r] of [[170, -120, 24], [-430, -210, 22], [-120, 210, 24], [420, 400, 24], [130, -200, 14], [-200, 440, 16], [60, -20, 18], [430, 60, 16], [-430, -430, 18], [430, -420, 16]]) stern(L, x, y, r, 'citrin tropfen', 'perle', x, 5);
  keime(L, 'perle', [[-430, 210, 11], [150, 440, 12], [180, 30, 11], [-60, 290, 11], [190, -430, 11]]);
  G(L, 'saphir:15 tansanit:17 onyx:15 saphir:17 amethyst:16', 'saphir tansanit'); return L.fertig('figur-planeten', 'Journey to the Planets', 'meister');
}

function strauss() {
  const L = new Leinwand(32); L.rahmen('rhodolith baguette', 'citrin');
  const liste = [[-110, -130, 118, 9, 0.2, ['rubin', 'mandarin', 'citrin']], [130, -210, 104, 7, 0.5, ['amethyst', 'rosenquarz', 'citrin']], [-255, -290, 88, 8, 0.1, ['citrin', 'mandarin', 'rauchquarz']], [70, 10, 88, 6, 0.8, ['rhodolith', 'perle', 'citrin']], [-10, -355, 82, 6, 0.4, ['saphir', 'topas', 'citrin']], [290, -70, 82, 8, 0.3, ['mandarin', 'citrin', 'rubin']], [-300, -60, 76, 6, 0.9, ['amethyst', 'perle', 'citrin']], [300, -340, 76, 5, 0.2, ['rubin', 'rosenquarz', 'citrin']], [-190, 60, 62, 7, 0.1, ['saphir', 'aquamarin', 'citrin']], [205, 90, 56, 6, 0.6, ['citrin', 'perle', 'rubin']]];
  for (const b of liste) bluete(L, ...b);
  const V = achsen(-15, 280, 0.04);
  F(L, V.f([[-86, -138], [86, -138], [70, -96], [112, -20], [128, 60], [84, 150], [-84, 150], [-128, 60], [-112, -20], [-70, -96]]), 'saphir:12', (X, Y) => { const [u, v] = V.uv(X, Y); const k = floor((v + 140) / 42); return k % 2 ? ['citrin', 'rubin'][floor((u + 300) / 30 + (v / 42)) & 1] : ['perle', 'topas', 'perle'][floor((v + 140) / 14) % 3]; }, 13.5);
  for (const [x, y] of [[-110, -130], [130, -210], [70, 10], [-10, -355], [290, -70], [-300, -60], [-190, 60], [205, 90], [300, -340], [-255, -290]]) L.kette('smaragd', kurve([[x, y], [x * 0.5, (y + 160) / 2 + 10], [-10 + x * 0.12, 150]]), 11, 11, { hinten: true });
  for (const [a, b, w, k] of [[[-60, 140], [-290, 190], 34, -24], [[40, 150], [280, 200], 36, 26], [[-190, -190], [-400, -190], 32, 18], [[220, -140], [430, -200], 32, -18], [[-150, -240], [-140, -440], 30, 14], [[200, -300], [170, -450], 28, -14], [[-240, 0], [-420, 70], 32, -16], [[300, 0], [430, 90], 32, 14], [[-320, -330], [-440, -400], 28, 10], [[360, -380], [450, -440], 24, 6]]) F(L, blatt(a, b, w, k).form, 'smaragd:11 peridot:12');
  F(L, kurve([[-640, 800], [-600, 380], [600, 372], [640, 800]], true), 'citrin:13 rhodolith:14 rosenquarz:14 mandarin:14');
  for (const [x, y, r] of [[-330, 330, 30], [240, 320, 26], [390, 320, 20]]) stern(L, x, y, r, 'rubin tropfen', 'citrin', x);
  G(L, 'aquamarin:14 tuerkis:17 aquamarin:17 topas:16', 'aquamarin tuerkis'); return L.fertig('figur-strauss', 'Big Bouquet', 'meister');
}

function kakteen() {
  const L = new Leinwand(33); L.rahmen('feueropal baguette', 'tuerkis');
  const saeule = (p, b, [a, c], arme = []) => { for (const [q, e] of arme) F(L, band(kurve(q), () => e), `${a}:11 ${c}:11 ${a}:11`); F(L, band(kurve(p), verlauf(b, b * 1.06, b * 0.9)), `${a}:12 ${c}:12 citrin:9 ${a}:12`); };
  bluete(L, -196, -262, 46, 7, 0.2, ['rhodolith', 'rosenquarz', 'citrin']); bluete(L, -66, -150, 32, 6, 0.2, ['rubin', 'mandarin', 'citrin']);
  saeule([[-190, 330], [-200, 100], [-190, -220]], 56, ['smaragd', 'peridot'], [[[[-150, 90], [-70, 80], [-62, -120]], 27], [[[-230, 180], [-330, 170], [-340, 10]], 27]]);
  bluete(L, 210, 40, 40, 6, 0, ['citrin', 'mandarin', 'rubin']);
  F(L, ellipse(210, 185, 112, 122), 'smaragd:12', (X) => ['peridot', 'smaragd', 'citrin'][floor(((X - 210) / 112 + 1.2) * 5.5) % 3], 13);
  for (const [x, y, rx, ry, w] of [[372, -10, 44, 62, 0.4], [420, 100, 42, 60, -0.2], [380, 220, 58, 84, 0.05]]) { stern(L, ...um(x, y, ry + 14, -PI / 2 + w), 14, 'rubin tropfen', 'citrin', x); F(L, ellipse(x, y, rx, ry, w), 'tuerkis:12 aquamarin:12 smaragd:12'); }
  F(L, ellipse(20, 262, 52, 66), 'peridot:12', (X) => ['smaragd', 'citrin'][floor((X + 300) / 15) % 2], 13); stern(L, 20, 178, 18, 'rhodolith tropfen', 'citrin', 0, 6);
  F(L, ellipse(-400, 300, 44, 60), 'peridot:12 smaragd:12'); stern(L, -400, 224, 16, 'rubin tropfen', 'citrin', 0, 6);
  F(L, kurve([[-700, 800], [-600, 330], [-380, 300], [-120, 322], [120, 296], [380, 312], [600, 280], [700, 800]], true), 'mandarin:14 citrin:14 feueropal:14 rubin:14 rhodolith:14 amethyst:15 rhodolith:14');
  L.ein('rubin', 160, -290, 0, 54); L.flaeche(ellipse(160, -290, 118), R('citrin:15 mandarin:14 citrin:14 feueropal:14'), { rest: 'citrin' });
  F(L, kurve([[-640, 420], [-520, 20], [-400, -60], [-280, 40], [-120, -40], [60, 60], [200, -60], [340, 40], [470, -70], [640, 60], [640, 420]], true), 'amethyst:14 tansanit:15 rhodolith:14 amethyst:15 tansanit:15');
  for (const [x, y, r, u] of [[-390, -290, 64, 1.4], [390, -260, 54, -1.4], [-60, -400, 46, 1.3]]) { L.kette('perle', spirale(x, y, r, 1, u, 0.2), 14, 14, { wachs: verlauf(1.1, 0.7) }); L.flaeche(ellipse(x, y, r + 9), [], { rest: 'aquamarin', dMax: 12 }); }
  G(L, 'perle:12 aquamarin:16 tuerkis:17 aquamarin:16', 'tuerkis aquamarin'); return L.fertig('figur-kakteen', 'Cactus Garden', 'meister');
}

function regatta() {
  const L = new Leinwand(34); L.rahmen('topas baguette', 'rubin');
  const boot = (x, y, r, w, art, [a, b, c, rumpf]) => {
    const D = achsen(x, y, w, r), f = { streifen: (u, v) => [a, b, c][floor((v + 4) * 5) % 3], strahlen: (u, v) => [a, b, c][floor((atan2(v + 0.05, u) / PI + 1) * 14) % 3], karo: (u, v) => [a, b][(floor((u + 4) * 6) + floor((v + 4) * 6)) % 2], ringe: (u, v) => [a, b, c][floor(hypot(u - 0.3, v + 0.7) * 8) % 3] }[art], g = (X, Y) => f(...D.uv(X, Y));
    F(L, kurve([D(0.06, -1.95), D(0.5, -1.3), D(0.86, -0.12), D(0.4, -0.05), D(0.06, -0.1), D(0.06, -1)], true), `${c}:11`, g, 13.5); F(L, kurve([D(-0.06, -1.7), D(-0.42, -1.0), D(-0.72, -0.12), D(-0.3, -0.06), D(-0.06, -0.1), D(-0.06, -0.9)], true), `${a}:11`, b, 13);
    L.kette('rauchquarz', [D(0, 0.06), D(0, -2.02)], 9, 9, { hinten: true }); L.ein('rubin tropfen', ...D(0.16, -2.1), w, 26, 14);
    F(L, D.f([[-0.95, 0.06], [-0.3, 0.12], [0.4, 0.12], [1.08, 0], [0.72, 0.42], [-0.62, 0.44]]), `${rumpf}:12 citrin:11 ${rumpf}:12`);
  };
  boot(-190, 95, 190, -0.08, 'strahlen', ['rubin', 'citrin', 'mandarin', 'granat']); boot(225, 30, 142, 0.1, 'streifen', ['amethyst', 'rosenquarz', 'rhodolith', 'saphir']); boot(60, 285, 92, -0.06, 'karo', ['smaragd', 'citrin', 'peridot', 'rauchquarz']); boot(-385, -115, 66, 0.06, 'ringe', ['saphir', 'perle', 'topas', 'rubin']); boot(405, 255, 70, 0.05, 'ringe', ['mandarin', 'citrin', 'rubin', 'saphir']);
  const wellen = (y, h, f, ph) => F(L, [...kurve(Array.from({ length: 22 }, (_, i) => [-620 + i * 59, y + h * sin(i * 1.35 + ph)])), [620, 900], [-620, 900]], f);
  wellen(410, 14, 'perle:12 saphir:15 topas:15 saphir:15', 4); wellen(300, 15, 'perle:12 saphir:15 topas_navette:26:13 saphir:15 tuerkis:15', 3); wellen(180, 14, 'perle:12 topas:15 saphir:14 topas:15 tuerkis:15', 2); wellen(60, 12, 'perle:11 tuerkis:14 topas:14 aquamarin:15 tuerkis:14', 1); wellen(-60, 9, 'perle:11 aquamarin:14 topas:14 tuerkis:14 aquamarin:14', 0);
  L.ein('mandarin', 60, -330, 0, 48); L.flaeche(ellipse(60, -330, 98), R('citrin:14 mandarin:14 citrin:14'), {});
  for (const [x, y, r, u] of [[-330, -370, 66, 1.4], [330, -330, 70, -1.4], [-150, -250, 38, 1.3]]) if (!L.verdeckt(x, y)) { L.kette('perle', spirale(x, y, r, 1, u, 0.2), 14, 14, { wachs: verlauf(1.1, 0.7), hinten: true }); L.flaeche(ellipse(x, y, r + 9), [], { rest: 'perle', dMax: 12 }); }
  G(L, 'morganit:15 rosenquarz:16 morganit:17 citrin:14', 'morganit rosenquarz'); return L.fertig('figur-regatta', 'Bright Regatta', 'meister');
}

function federn() {
  const L = new Leinwand(35); L.rahmen('citrin baguette', 'amethyst');
  const feder = (a, b, w, k, [r, f1, f2, f3], art) => {
    const { form, ader } = blatt(a, b, w, k, 1.05), W = weg(ader), l = hypot(b[0] - a[0], b[1] - a[1]), t = atan2(b[1] - a[1], b[0] - a[0]);
    if (art !== 1) { const [x, y, q] = W.ort(W.lang * 0.68); L.ein(f3 + ' tropfen', x, y, q, w * 0.75, w * 0.48); L.flaeche(ellipse(x, y, w * 0.62, w * 0.47, q), R(`citrin:9.5 ${f1}:9.5`)); }
    L.kette('perle', ader, 9.5, 9.5, { hinten: true, bis: 0.95 }); L.kette('perle', [um(...a, -4, t), um(...a, -l * 0.17, t)], 9, 9);
    F(L, form, `${r}:11.5`, (X, Y) => { const u = (X - a[0]) * cos(t) + (Y - a[1]) * sin(t), v = abs(-(X - a[0]) * sin(t) + (Y - a[1]) * cos(t)); return [f1, f2, f3, f2][floor((art === 2 ? u / 38 : (u - v * 0.9) / 24) + 40) % 4]; }, 12.5);
  };
  feder([-330, 380], [-60, -400], 80, 46, ['saphir', 'tuerkis', 'topas', 'rhodolith'], 0); feder([60, 420], [330, -190], 72, -40, ['rubin', 'mandarin', 'citrin', 'amethyst'], 1); feder([-430, 60], [-330, -400], 48, -22, ['smaragd', 'peridot', 'citrin', 'rubin'], 0); feder([430, 390], [400, -30], 46, 24, ['amethyst', 'rosenquarz', 'rhodolith', 'citrin'], 2); feder([40, -230], [390, -400], 48, 24, ['smaragd', 'tuerkis', 'peridot', 'rubin'], 0); feder([-160, 330], [70, 60], 46, 20, ['rhodolith', 'rosenquarz', 'citrin', 'saphir'], 1); feder([-410, 420], [-430, 150], 32, -10, ['mandarin', 'citrin', 'rubin', 'saphir'], 1);
  for (const [x, y, r] of [[-190, -20, 22], [140, 30, 22], [-30, 420, 24], [-200, -330, 18], [220, 430, 20], [440, -200, 22], [80, -430, 16]]) if (!L.verdeckt(x, y)) stern(L, x, y, r, 'rubin tropfen', 'citrin', x, 6);
  keime(L, 'citrin', [[160, -170, 13], [-430, -120, 12], [300, 60, 11], [-250, 440, 12], [330, 440, 11]]);
  G(L, 'amethyst:15 tansanit:16 saphir:17 tansanit:17 tuerkis:15', 'tansanit amethyst', 'perle:10'); return L.fertig('figur-federn', 'Light as a Feather', 'meister');
}

function wal() {
  const L = new Leinwand(36); L.rahmen('saphir baguette', 'perle');
  auge(L, -268, 78, 15, 'perle');
  L.kette('onyx', kurve([[-392, 92], [-330, 128], [-240, 124]]), 9.5);
  const D = achsen(0, 0, 0);
  bluete(L, -90, -20, 56, 7, 0.2, ['rhodolith', 'citrin', 'rubin']); bluete(L, 60, 40, 44, 6, 0.4, ['mandarin', 'citrin', 'rubin']); bluete(L, -190, -20, 34, 6, 0.4, ['peridot', 'citrin', 'rhodolith']); for (const [x, y, r, a, s] of [[150, -20, 34, -0.6, 1], [-20, -92, 24, 0.2, 1]]) paisleychen(L, x, y, r, a, s, ['citrin', 'rhodolith', 'mandarin'], 'perle tropfen');
  F(L, blatt([-150, 160], [-60, 330], 44, 20, 0.8).form, 'saphir:12 topas:12');
  F(L, kurve([[-396, 100], [-330, 136], [-210, 150], [-60, 170], [70, 150], [-60, 214], [-220, 226], [-340, 180]], true), 'perle:12', (X, Y) => (floor((Y - X * 0.05 + 900) / 17) % 2 ? 'aquamarin' : 'perle'), 13);
  F(L, D.f([[-404, 70], [-380, -40], [-260, -130], [-80, -160], [100, -116], [220, -40], [300, -70], [330, -150], [270, -250], [350, -240], [400, -200], [450, -262], [470, -170], [400, -80], [350, 10], [240, 90], [80, 146], [-80, 168], [-240, 150], [-370, 120]]), 'saphir:13 topas:13 tuerkis:13 saphir:14 topas:14 tuerkis:14');
  for (const [s, r] of [[-1, 62], [1, 70], [-1, 108], [1, 116]]) L.kette(['aquamarin tropfen', 'perle tropfen'], kurve([[-190, -160], [-190 + s * r * 0.15, -290], [-190 + s * r * 0.7, -365], [-190 + s * r * 1.25, -300], [-190 + s * r * 1.35, -240]]), 25, 15, { hinten: true, klein: 0.6 });
  const wellen = (y, h, f, ph) => F(L, [...kurve(Array.from({ length: 22 }, (_, i) => [-620 + i * 59, y + h * sin(i * 1.2 + ph)])), [620, 900], [-620, 900]], f);
  wellen(395, 16, 'perle:12 saphir:15 topas:15 tuerkis:15', 2.6); wellen(285, 18, 'perle:12 topas:15 tuerkis:15 topas_navette:26:13 aquamarin:15', 1.4); wellen(175, 17, 'perle:12 tuerkis:15 saphir_baguette:26:12 tuerkis:15 aquamarin:15', 0);
  L.flaeche(ellipse(180, -350, 72), R('citrin:14 perle:13 citrin:14'), {});
  for (const [x, y, r] of [[-410, -390, 24], [40, -420, 20], [330, -410, 22], [60, -240, 22], [-410, -190, 20], [440, 60, 22], [-330, -300, 14], [420, -340, 14]]) stern(L, x, y, r, 'citrin tropfen', 'mandarin', x);
  G(L, 'rosenquarz:14 amethyst:16 rhodolith:15 amethyst:17 tansanit:17', 'amethyst rosenquarz', 'perle:10'); return L.fertig('figur-wal', 'Happy Flower Whale', 'meister', ['onyx rund']);
}

export const NEUE = { eule, riff, flamingos, dorf, quallen, papagei, planeten, katze, wal, strauss, schildkroete, pilze, regatta, leuchtturm, federn, kakteen };
