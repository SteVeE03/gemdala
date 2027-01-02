// Steine (Farben) und Schliffe (Umrisse). Ohne Browser-Objekte, damit Node es testen kann.

const f = (name, farben, art = 'facetten') => ({ name, farben: farben.split(' '), art });

export const STEINE = {
  rubin: f('Ruby', '#5A0018 #C4123A #FF6E86'),
  granat: f('Garnet', '#3A0508 #8A1420 #E0525A'),
  feueropal: f('Fire Opal', '#8A1E00 #F0500E #FFB070'),
  mandarin: f('Mandarin Garnet', '#8A3A00 #F5880F #FFD08A'),
  citrin: f('Citrine', '#7A5200 #EDB51C #FFF0A0'),
  titanit: f('Titanite', '#4A3C00 #B09A10 #F5EC80'),
  peridot: f('Peridot', '#2E4A00 #8DBB1E #E2F78E'),
  smaragd: f('Emerald', '#00301C #0C8A50 #7FE8B0'),
  turmalin: f('Green Tourmaline', '#0A3A34 #2B8C7C #A6E6D8'),
  aquamarin: f('Aquamarine', '#2A6478 #86CFE0 #EAFBFF'),
  topas: f('Blue Topaz', '#04406A #1C97DA #A8E4FF'),
  saphir: f('Sapphire', '#050E4A #1C3CC0 #86A4FF'),
  tansanit: f('Tanzanite', '#1E1458 #5A4CC4 #BCB2FF'),
  amethyst: f('Amethyst', '#2C0A4A #8A3CC0 #E2B0FF'),
  rhodolith: f('Rhodolite', '#4A0636 #B8237F #FF9AD4'),
  rosenquarz: f('Rose Quartz', '#A05A6E #F0A8BC #FFE8EE', 'cabochon'),
  morganit: f('Morganite', '#9A5A48 #F2B8A2 #FFEDE4'),
  diamant: f('Diamond', '#7C8894 #DCE6EE #FFFFFF'),
  rauchquarz: f('Smoky Quartz', '#261810 #70503A #D0AE90'),
  onyx: f('Onyx', '#050508 #24242C #8A8A9C', 'cabochon'),
  tuerkis: f('Turquoise', '#0A6A70 #2CBCC0 #A4F0EC', 'cabochon'),
  opal: f('Opal', '#A8A4B4 #E6E2EA #FFFFFF', 'cabochon'),
  mondstein: f('Moonstone', '#7088A8 #C2D4EA #F8FCFF', 'cabochon'),
  perle: f('Pearl', '#A8988C #EEE4DA #FFFFFF', 'cabochon'),
};

// Übliches Verhältnis Länge zu Breite. Die Schliff-Texturen werden in diesem Verhältnis erzeugt.
export const SCHLIFFE = {
  rund: 1, oval: 1.35, navette: 2, tropfen: 1.55, quadrat: 1, baguette: 2, kissen: 1, herz: 1, trillion: 0.9, // Neues nur anhängen: Der Shader kennt das Quadrat als Nummer 4
};
/** So viele Zahlen kann ein Bild höchstens haben (Farbfelder und Ziffern im Zeichner). */
export const MAX_ZAHLEN = 32;
export const SCHLIFF_NAMEN = Object.keys(SCHLIFFE);

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const helle = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Farbe des Steins als Schrift: so weit abgedunkelt, dass sie auf Papier gut lesbar ist (mindestens 4,6 : 1). */
export function schriftfarbe(stein, papier = '#f7f1e6') {
  const [d, m] = STEINE[stein].farben.map(rgb), P = helle(rgb(papier)) + 0.05;
  let c = m;
  for (let t = 0; t <= 2; t += 0.05) {
    c = t <= 1 ? m.map((v, i) => v + (d[i] - v) * t) : d.map((v) => v * (2 - t));
    if (P / (helle(c) + 0.05) >= 4.6) break;
  }
  return `rgb(${c.map(Math.round).join(' ')})`;
}

/** Umriss als Punkte im Kasten −1…1 × −1…1, Spitze bei +x. */
function einheitsUmriss(schliff, n) {
  const p = [];
  const T = 2 * Math.PI;
  if (schliff === 'rund' || schliff === 'oval') {
    for (let i = 0; i < n; i++) p.push([Math.cos((T * i) / n), Math.sin((T * i) / n)]);
  } else if (schliff === 'navette') {
    const h = n / 2;
    for (let i = 0; i < h; i++) { const x = 1 - (2 * i) / h; p.push([x, 1 - x * x]); }
    for (let i = 0; i < h; i++) { const x = -1 + (2 * i) / h; p.push([x, x * x - 1]); }
  } else if (schliff === 'tropfen') {
    for (let i = 0; i < n; i++) {
      const t = (T * i) / n;
      p.push([Math.cos(t), (Math.sin(t) * Math.sin(t / 2)) / 0.7698]);
    }
  } else if (schliff === 'quadrat' || schliff === 'baguette') {
    const cx = schliff === 'baguette' ? 0.06 : 0.1, cy = schliff === 'baguette' ? 0.12 : 0.1;
    p.push([1, 1 - cy], [1 - cx, 1], [cx - 1, 1], [-1, 1 - cy], [-1, cy - 1], [cx - 1, -1], [1 - cx, -1], [1, cy - 1]);
  } else if (schliff === 'kissen') {
    const e = (v) => Math.sign(v) * Math.sqrt(Math.abs(v));
    for (let i = 0; i < n; i++) p.push([e(Math.cos((T * i) / n)), e(Math.sin((T * i) / n))]);
  } else if (schliff === 'herz') {
    for (let i = 0; i < n; i++) {
      const t = (T * i) / n;
      const q = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      p.push([-(q + 2.53) / 14.47, -(Math.sin(t) ** 3)]);
    }
  } else if (schliff === 'trillion') {
    // Dreieck mit gewölbten Seiten, Spitze bei +x
    const e = [[1, 0], [-0.78, 1], [-0.78, -1]], h = n / 3;
    for (let k = 0; k < 3; k++) {
      const [ax, ay] = e[k], [bx, by] = e[(k + 1) % 3], l = Math.hypot(bx - ax, by - ay);
      for (let i = 0; i < h; i++) { const t = i / h, w = 0.88 * t * (1 - t); p.push([ax + (bx - ax) * t + ((by - ay) / l) * w, ay + (by - ay) * t - ((bx - ax) / l) * w]); }
    }
  } else throw new Error(`Unbekannter Schliff: ${schliff}`);
  return p;
}

function huelle(punkte) {
  const p = [...punkte].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const halb = (q) => {
    const h = [];
    for (const c of q) {
      while (h.length > 1) {
        const [a, b] = h.slice(-2);
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-12) break;
        h.pop();
      }
      h.push(c);
    }
    h.pop();
    return h;
  };
  return [...halb(p), ...halb(p.reverse())];
}

const cache = new Map();
/** Umrisspunkte im Einheitskasten; mit konvex = true die konvexe Hülle. */
export function umriss(schliff, konvex = true, n = 24) {
  const k = `${schliff}${konvex}${n}`;
  if (!cache.has(k)) cache.set(k, konvex ? huelle(einheitsUmriss(schliff, n)) : einheitsUmriss(schliff, n));
  return cache.get(k);
}
