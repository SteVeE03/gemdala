// Handgemachte Schmuckmotive. Jede Funktion beschreibt ein Motiv von Hand;
// `Bau` rundet die Werte und weist überlappende Gruppen ab (Meldung auf der Konsole).
import { Bau } from '../public/js/generator.js';
import { ausrollen, STUFEN } from '../public/js/bild.js';

const PI = Math.PI;

function motiv(id, titel, paare, male) {
  const steine = paare.map((p) => { const [stein, schliff] = p.split(' '); return { stein, schliff }; });
  const bau = new Bau(steine, 0.8), fehler = [];
  const lege = (art, z, l, b, rest) => {
    if (bau.setze([{ art, z, l, b, ...rest }])) return;
    // Wo schon etwas liegt, wird die Reihe unterbrochen: die übrigen Steine einzeln setzen
    const { spiegel, ...ohne } = rest;
    const st = ausrollen({ gruppen: [{ art, z, l, b, ...ohne }] });
    const weg = st.filter((s) => !bau.setze([{ art: 'eins', z, l, b, x: s.x, y: s.y, rot: s.w, ...(spiegel && { spiegel }) }])).length;
    if (weg) fehler.push(`${id}: ${weg} von ${st.length} (${art}, Zahl ${z + 1}) bei ${JSON.stringify(rest)}`);
  };
  const h = {
    eins: (z, l, b, x, y, rot = 0, spiegel = false) => lege('eins', z, l, b, { x, y, rot, ...(spiegel && { spiegel }) }),
    linie: (z, l, b, x1, y1, x2, y2, n, rot = 0, spiegel = false) => lege('linie', z, l, b, { x1, y1, x2, y2, n, rot, ...(spiegel && { spiegel }) }),
    // Höchstens so viele, wie nebeneinander passen. rot = PI / 2 legt längliche Steine in Laufrichtung.
    bogen: (z, l, b, x, y, rx, ry, a0, a1, n, rot = 0, spiegel = false) => {
      let weg = 0;
      for (let i = 0; i < 400; i++) { const w = (k) => a0 + ((a1 - a0) * k) / 400; weg += Math.hypot(rx * (Math.cos(w(i + 1)) - Math.cos(w(i))), ry * (Math.sin(w(i + 1)) - Math.sin(w(i)))); }
      n = Math.min(n, Math.floor(weg / ((rot === PI / 2 ? l : b) + 1.1)));
      lege('bogen', z, l, b, { x, y, rx, ry, a0, a1, n, rot, ...(spiegel && { spiegel }) });
    },
  };
  /** Geschlossener Kranz um (x, y). */
  h.kranz = (z, l, b, x, y, r, n, a = 0, rot = 0, spiegel = false) => h.bogen(z, l, b, x, y, r, r, a, a + 2 * PI, n, rot, spiegel);
  male(h);
  for (const f of fehler) console.warn('abgewiesen:', f);
  const n = ausrollen({ gruppen: bau.gruppen }).length;
  const stufe = Object.keys(STUFEN).find((s) => n >= STUFEN[s].steine[0] && n <= STUFEN[s].steine[1]);
  if (!stufe) console.warn(id, 'passt mit', n, 'Steinen in keine Stufe');
  return { id, titel, art: 'schmuck', stufe: stufe ?? 'kurz', steine, gruppen: bau.gruppen };
}

export const schmuck = () => [
  motiv('schmuck-collier-1', '“Sunset Glow” Necklace', ['perle rund', 'rubin rund', 'rubin tropfen', 'citrin rund', 'diamant navette', 'granat kissen', 'rubin oval', 'diamant baguette', 'citrin quadrat'], ({ eins, bogen, kranz }) => {
    const y = -190, a0 = -0.42, a1 = PI + 0.42;
    bogen(0, 13, 13, 0, y, 318, 300, a0, a1, 99);
    bogen(6, 22, 18, 0, y, 338, 320, a0, a1, 199, PI / 2);
    bogen(0, 13, 13, 0, y, 358, 340, a0, a1, 199);
    // Behang, zur Mitte hin größer
    for (const [w, l] of [[0.12, 40], [0.34, 46], [0.56, 52], [0.78, 58], [1.0, 64], [1.21, 70]]) {
      const r = (q) => [Math.cos(w) * (358 + q), y + Math.sin(w) * (340 + q)];
      eins(3, 15, 15, ...r(17), 0, true);
      eins(2, l, l / 1.6, ...r(27 + l / 2), w + PI, true);
      eins(3, 12, 12, ...r(36 + l), 0, true);
    }
    // Anhänger
    eins(5, 60, 60, 0, 196, PI / 4);
    kranz(3, 12, 12, 0, 196, 52, 24, 0);
    eins(2, 118, 74, 0, 326, -PI / 2);
    bogen(0, 12, 12, 0, 338, 58, 70, -0.62, PI + 0.62, 25);
    eins(4, 38, 19, 0, 434, PI / 2);
    eins(3, 14, 14, 0, 464);
    // Innere Kette
    bogen(8, 10, 10, 0, y - 10, 236, 208, -0.3, PI + 0.3, 99);
    bogen(7, 17, 10, 0, y - 10, 222, 194, -0.3, PI + 0.3, 99, PI / 2);
    bogen(3, 11, 11, 0, y - 10, 208, 180, -0.3, PI + 0.3, 99);
    for (const w of [0.3, 0.72, 1.14]) eins(4, 40, 19, Math.cos(w) * 262, y - 10 + Math.sin(w) * 234, w, true);
    eins(4, 44, 21, 0, y + 226, PI / 2);
    for (const w of [0.51, 0.93, 1.35]) eins(1, 20, 20, Math.cos(w) * 254, y - 10 + Math.sin(w) * 226, 0, true);
  }),

  motiv('schmuck-ohrringe-1', '“Lagoon” Earrings', ['tuerkis tropfen', 'diamant rund', 'saphir rund', 'topas navette', 'citrin rund', 'saphir oval', 'citrin trillion', 'saphir quadrat'], ({ eins, linie, bogen, kranz }) => {
    const x = 238, s = true;
    bogen(4, 11, 11, x + 18, -424, 34, 44, -PI * 1.08, PI * 0.2, 11, 0, s);
    // Blüte
    eins(2, 46, 46, x, -300, 0, s);
    kranz(3, 44, 21, x, -300, 48, 10, PI / 10, 0, s);
    kranz(1, 14, 14, x, -300, 68, 10, 0, 0, s);
    kranz(6, 21, 23, x, -300, 87, 20, 0, 0, s);
    // Glieder
    eins(1, 13, 13, x, -200, 0, s);
    eins(3, 44, 22, x, -168, PI / 2, s);
    eins(1, 20, 20, x, -134, 0, s);
    // Großer Tropfen mit doppeltem Rand
    eins(0, 164, 104, x, -6, -PI / 2, s);
    bogen(1, 16, 16, x, 12, 69, 81, -PI / 2 + 0.44, PI * 1.5 - 0.44, 21, 0, s);
    bogen(7, 15, 15, x, 12, 91, 103, -PI / 2 + 0.36, PI * 1.5 - 0.36, 30, 0, s);
    // Fransen
    for (const [dx, y0, n, l] of [[0, 130, 6, 62], [-40, 122, 5, 54], [40, 122, 5, 54], [-78, 98, 4, 46], [78, 98, 4, 46]]) {
      linie(4, 12, 12, x + dx, y0 + 4, x + dx, y0 + 4 + (n - 1) * 14, n, 0, s);
      const y1 = y0 + n * 14 + 6;
      eins(1, 18, 18, x + dx, y1, 0, s);
      eins(5, l, l / 1.6, x + dx, y1 + 13 + l / 2, PI / 2, s);
      eins(4, 12, 12, x + dx, y1 + 22 + l, 0, s);
    }
  }),

  motiv('schmuck-brosche-1', '“Butterfly” Brooch', ['amethyst quadrat', 'opal rund', 'rhodolith tropfen', 'tansanit navette', 'citrin rund', 'smaragd oval', 'rosenquarz tropfen', 'citrin trillion'], ({ eins, bogen, kranz }) => {
    // Körper auf der Achse, deshalb ohne Spiegel
    eins(4, 44, 44, 0, -150);
    eins(5, 92, 46, 0, -78, PI / 2);
    eins(5, 78, 38, 0, 10, PI / 2);
    for (const [y, d] of [[64, 28], [92, 24], [116, 20], [136, 16]]) eins(4, d, d, 0, y);
    // Fühler
    bogen(4, 11, 11, 78, -186, 62, 150, PI + 0.05, PI * 1.5, 15, 0, true);
    eins(1, 18, 18, 84, -353, 0, true);
    for (const [x, yy] of [[44, -60], [40, 6], [36, 70]]) eins(1, 14, 14, x, yy, 0, true);
    // Flügel als Kontur aus Perlen; Punkte entlang einer geschlossenen Kurve in gleichen Abständen
    const kontur = (z, d, cx, cy, a, b, w, spitz) => {
      const p = (t) => { const r = 1 + spitz * Math.cos(t), u = a * Math.cos(t) * r, v = b * Math.sin(t); return [cx + u * Math.cos(w) - v * Math.sin(w), cy + u * Math.sin(w) + v * Math.cos(w)]; };
      const weg = [0], N = 720;
      for (let i = 1; i <= N; i++) { const [x0, y0] = p(((i - 1) / N) * 2 * PI), [x1, y1] = p((i / N) * 2 * PI); weg.push(weg[i - 1] + Math.hypot(x1 - x0, y1 - y0)); }
      const n = Math.floor(weg[N] / (d * 1.15));
      for (let i = 0, k = 0; i < n; i++) { while (weg[k] < (weg[N] * i) / n) k++; const [x, y] = p((k / N) * 2 * PI), [x1, y1] = p(((k + 1) / N) * 2 * PI); eins(z, d, d, x, y, z === 0 ? Math.atan2(y1 - y, x1 - x) : 0, true); }
    };
    const oben = [212, -190, 192, 118, -0.62], unten = [170, 136, 146, 104, 0.72];
    for (const [f, z, d] of [[1, 0, 12], [0.845, 1, 12]]) {
      kontur(z, d, oben[0], oben[1], oben[2] * f, oben[3] * f, oben[4], 0.12);
      kontur(z, d, unten[0], unten[1], unten[2] * f, unten[3] * f, unten[4], 0.12);
    }
    // Zeichnung der Flügel
    const im = ([cx, cy, , , w], u, v) => [cx + u * Math.cos(w) - v * Math.sin(w), cy + u * Math.sin(w) + v * Math.cos(w)];
    eins(2, 118, 74, ...im(oben, 62, 0), oben[4], true);
    for (const v of [-1, 1]) {
      eins(3, 86, 34, ...im(oben, -34, v * 40), oben[4] + v * 0.22, true);
      eins(7, 24, 26, ...im(oben, 24, v * 56), oben[4] + (v * PI) / 2, true);
      eins(4, 16, 16, ...im(oben, 102, v * 52), 0, true);
    }
    eins(3, 90, 34, ...im(oben, -58, 0), oben[4], true);
    eins(7, 24, 26, ...im(oben, 140, 0), oben[4], true);
    eins(6, 90, 58, ...im(unten, 40, 0), unten[4], true);
    for (const v of [-1, 1]) {
      eins(3, 62, 26, ...im(unten, -26, v * 34), unten[4] + v * 0.25, true);
      eins(4, 16, 16, ...im(unten, 22, v * 50), 0, true);
    }
    eins(3, 62, 26, ...im(unten, -44, 0), unten[4], true);
    eins(4, 16, 16, ...im(unten, 100, 0), 0, true);
    // Hängende Tropfen
    for (const [x, y, l] of [[0, 186, 50], [68, 300, 52], [130, 330, 58], [192, 330, 52]]) { eins(1, 13, 13, x, y - l / 2 - 9, 0, x > 0); eins(6, l, l / 1.6, x, y, -PI / 2, x > 0); }
    void kranz;
  }),

  motiv('schmuck-armreif-1', '“Rose Garden” Bangle', ['perle rund', 'granat rund', 'rosenquarz oval', 'peridot navette', 'rhodolith tropfen', 'citrin rund', 'granat oval', 'smaragd quadrat'], ({ eins, bogen, kranz }) => {
    // Reif schräg von vorn: hinten schmal, vorn breit
    const y = -60, auf = [-PI / 2 + 0.03, PI / 2], s = true;
    // Große Blüte vorn auf der Achse
    const my = 196;
    eins(1, 60, 60, 0, my);
    kranz(5, 12, 12, 0, my, 40, 18);
    kranz(4, 72, 44, 0, my, 87, 10, PI / 2);
    kranz(0, 16, 16, 0, my, 116, 10, PI / 2 + PI / 10);
    kranz(5, 13, 13, 0, my, 134, 10, PI / 2);
    // Zwei Nebenblüten
    for (const [x, yy, k] of [[214, 146, 1], [330, 74, 0.8]]) {
      eins(5, 32 * k, 32 * k, x, yy, 0, true);
      kranz(2, 40 * k, 28 * k, x, yy, 40 * k, 7, 0.3, 0, true);
      kranz(0, 11, 11, x, yy, 66 * k, 14, 0.3 + PI / 14, 0, true);
    }
    // Blätter
    for (const [x, yy, w] of [[152, 226, 0.5], [160, 268, 0.75], [120, 296, 1.05], [68, 334, 1.3], [270, 214, 0.35], [254, 236, 0.9], [330, 150, 0.4]]) eins(3, 54, 24, x, yy, w, true);
    eins(3, 46, 21, 0, 358, PI / 2);
    for (const [x, yy] of [[26, 384], [72, 372], [122, 354], [232, 268], [292, 224]]) eins(5, 13, 13, x, yy, 0, true);
    for (const [x, yy] of [[36, 350], [100, 326], [166, 294], [212, 254], [300, 192], [262, 236], [128, 252]]) eins(1, 16, 16, x, yy, 0, true);
    // Reif zuletzt, er verschwindet hinter den Blüten
    bogen(0, 14, 14, 0, y, 446, 266, ...auf, 199, 0, s);
    bogen(6, 25, 20, 0, y, 424, 246, ...auf, 199, PI / 2, s);
    bogen(7, 11.5, 11.5, 0, y, 402, 226, ...auf, 199, 0, s);
    bogen(5, 11, 11, 0, y, 387, 212, ...auf, 199, 0, s);
  }),

  motiv('schmuck-haarkamm-1', '“Moonflower” Hair Comb', ['mondstein rund', 'saphir navette', 'aquamarin tropfen', 'diamant rund', 'tansanit oval', 'onyx baguette', 'topas herz', 'tansanit baguette', 'mondstein trillion'], ({ eins, linie, bogen, kranz }) => {
    // Zinken
    for (let i = 0; i < 6; i++) linie(5, 40, 17, 40 + i * 64, 176, 40 + i * 64 - i * 3, 176 + 43 * (5 - (i > 3 ? i - 3 : 0)), 6 - (i > 3 ? i - 3 : 0), 0, true);
    for (let i = 0; i < 6; i++) eins(0, 18, 18, 40 + i * 61, i > 3 ? 336 + (5 - i) * 43 : 422, 0, true);
    // Steg
    linie(3, 14, 14, -392, 140, 392, 140, 53);
    linie(7, 34, 20, -380, 119, 380, 119, 22);
    linie(3, 14, 14, -392, 98, 392, 98, 53);
    // Bogen darüber
    bogen(3, 13, 13, 0, 84, 384, 420, PI + 0.03, 2 * PI - 0.03, 199);
    bogen(8, 15.5, 16, 0, 84, 366, 402, PI + 0.06, 2 * PI - 0.06, 199);
    // Mittlere Blüte
    const my = -106;
    eins(4, 62, 46, 0, my, PI / 2);
    kranz(3, 11, 11, 0, my, 45, 22);
    kranz(2, 78, 46, 0, my, 97, 10, PI / 2);
    kranz(1, 42, 19, 0, my, 128, 10, PI / 2 + PI / 10);
    kranz(3, 13, 13, 0, my, 152, 10, PI / 2);
    // Nebenblüten
    for (const [x, y, k] of [[222, -14, 1], [304, 46, 0.55]]) {
      eins(3, 26 * k, 26 * k, x, y, 0, true);
      kranz(6, 40 * k, 38 * k, x, y, 40 * k, 6, PI / 6, PI, true);
      kranz(0, 13, 13, x, y, 68 * k, 12, PI / 12, 0, true);
    }
    // Ranken
    for (const [x, y, w] of [[196, -120, -0.7], [150, -200, -0.95], [92, -262, -1.2], [120, 62, 0.2], [184, 74, 0.1]]) eins(1, 52, 23, x, y, w, true);
    eins(1, 46, 21, 0, -290, PI / 2);
    eins(4, 40, 28, 58, 70, 0, true);
    eins(4, 40, 28, 0, 70, 0);
    for (const [x, y] of [[46, -286], [140, -252], [204, -174], [276, -136], [324, -60], [236, -204], [92, -312], [330, -14]]) eins(0, 18, 18, x, y, 0, true);
    // Krönung
    for (const w of [0.12, 0.36, 0.6, 0.84, 1.08]) eins(3, 15, 15, Math.sin(w) * 400, 84 - Math.cos(w) * 436, 0, true);
    eins(2, 78, 50, 0, -404, -PI / 2);
    for (const [w, l] of [[0.24, 52], [0.48, 46], [0.72, 40], [0.96, 36]]) eins(2, l, l / 1.6, Math.sin(w) * (397 + l / 2), 84 - Math.cos(w) * (433 + l / 2), w - PI / 2, true);
  }),
];
