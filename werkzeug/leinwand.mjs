// Zeichenbrett für freie, asymmetrische Motive: Flächen und Linien werden mit Steinen belegt.
// Was zuerst gezeichnet wird, liegt vorn; Späteres hält Abstand. Liefert Bilder aus frei liegenden Steinen.
import { Bau, abstand, zufallAus } from '../public/js/generator.js';
import { SCHLIFFE, MAX_ZAHLEN } from '../public/js/steine.js';

const { PI, cos, sin, hypot, min, max, floor, round, atan2 } = Math;

/** Glatte Kurve durch die Punkte (Catmull-Rom), als dichte Punktfolge. */
export function kurve(p, zu = false, fein = 14) {
  const n = p.length, q = [], h = (i) => (zu ? p[(i + n) % n] : p[max(0, min(n - 1, i))]);
  for (let i = 0; i < (zu ? n : n - 1); i++) {
    const [a, b, c, d] = [h(i - 1), h(i), h(i + 1), h(i + 2)];
    for (let k = 0; k < fein; k++) {
      const t = k / fein;
      q.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
  }
  if (!zu) q.push(p[n - 1]);
  return q;
}
export const ellipse = (x, y, rx, ry = rx, w = 0, n = 40) => Array.from({ length: n }, (_, i) => { const a = (2 * PI * i) / n, u = rx * cos(a), v = ry * sin(a); return [x + u * cos(w) - v * sin(w), y + u * sin(w) + v * cos(w)]; });

/** Weg mit Länge: ort(s) liefert x, y und Richtung nach der Strecke s. */
export function weg(linie, zu = false) {
  const p = zu ? [...linie, linie[0]] : linie, l = [0];
  for (let i = 1; i < p.length; i++) l.push(l[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const lang = l.at(-1);
  return { lang, ort(s) {
    let a = 0, b = l.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (l[m] <= s) a = m; else b = m; }
    const t = max(0, min(1, (s - l[a]) / (l[b] - l[a] || 1)));
    const w = (i) => atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
    return [p[a][0] + (p[b][0] - p[a][0]) * t, p[a][1] + (p[b][1] - p[a][1]) * t, w(a)];
  } };
}

/** Band um eine Mittellinie; breite(t) mit t von 0 bis 1 ist der halbe Querschnitt. Runde Enden. */
export function band(mitte, breite) {
  const w = weg(mitte), n = max(12, round(w.lang / 9)), links = [], rechts = [];
  for (let i = 0; i <= n; i++) {
    const [x, y, a] = w.ort((w.lang * i) / n), h = breite(i / n);
    links.push([x + h * sin(a), y - h * cos(a)]); rechts.push([x - h * sin(a), y + h * cos(a)]);
  }
  const kappe = (s, vor) => { const [x, y, a] = w.ort(s), h = breite(vor > 0 ? 1 : 0), k = []; for (let i = 1; i < 6; i++) { const b = a + (vor > 0 ? -PI / 2 : PI / 2) + (PI * i) / 6; k.push([x + h * cos(b), y + h * sin(b)]); } return k; };
  return [...links, ...kappe(w.lang, 1), ...rechts.reverse(), ...kappe(0, -1)];
}

/** Zwischenwerte aus einer Liste, t von 0 bis 1. */
export const verlauf = (...v) => (t) => { const k = max(0, min(1, t)) * (v.length - 1), i = min(v.length - 2, floor(k)); return v[i] + (v[i + 1] - v[i]) * (k - i); };

/** Vorzeichenbehafteter Abstand zum Vieleck, innen negativ. */
export function tiefe(form, x, y) {
  let d = Infinity, um = 0;
  for (let i = 0, j = form.length - 1; i < form.length; j = i++) {
    const [ax, ay] = form[j], [bx, by] = form[i], ux = bx - ax, uy = by - ay, px = x - ax, py = y - ay;
    const t = max(0, min(1, (px * ux + py * uy) / (ux * ux + uy * uy || 1)));
    d = min(d, (px - t * ux) ** 2 + (py - t * uy) ** 2);
    const q = ux * py - uy * px;
    if (ay <= y ? by > y && q > 0 : by <= y && q < 0) um += ay <= y ? 1 : -1;
  }
  return um ? -Math.sqrt(d) : Math.sqrt(d);
}
const kasten = (f) => [min(...f.map((p) => p[0])), min(...f.map((p) => p[1])), max(...f.map((p) => p[0])), max(...f.map((p) => p[1]))];

/** Höhenlinien eines Feldes als geschlossene oder offene Punktfolgen. */
function hoehenlinien(feld, nx, ny, x0, y0, g, stufe) {
  const kanten = new Map(), punkt = new Map(), dazu = (a, b) => { for (const [u, v] of [[a, b], [b, a]]) { if (!kanten.has(u)) kanten.set(u, []); kanten.get(u).push(v); } };
  const v = (i, j) => feld[j * nx + i] - stufe;
  const schnitt = (i, j, q) => { // q: 0 waagrecht, 1 senkrecht
    const k = (j * nx + i) * 2 + q;
    if (!punkt.has(k)) { const a = v(i, j), b = q ? v(i, j + 1) : v(i + 1, j), t = a / (a - b); punkt.set(k, [x0 + (i + (q ? 0 : t)) * g, y0 + (j + (q ? t : 0)) * g]); }
    return k;
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = v(i, j) < 0, b = v(i + 1, j) < 0, c = v(i + 1, j + 1) < 0, d = v(i, j + 1) < 0, s = [];
    if (a !== b) s.push(schnitt(i, j, 0)); if (b !== c) s.push(schnitt(i + 1, j, 1));
    if (c !== d) s.push(schnitt(i, j + 1, 0)); if (d !== a) s.push(schnitt(i, j, 1));
    if (s.length === 2) dazu(s[0], s[1]);
    if (s.length === 4) { if (a) { dazu(s[0], s[3]); dazu(s[1], s[2]); } else { dazu(s[0], s[1]); dazu(s[2], s[3]); } }
  }
  const linien = [], da = new Set();
  const starts = [...kanten.keys()].sort((a, b) => kanten.get(a).length - kanten.get(b).length); // offene Enden zuerst
  for (const s of starts) {
    if (da.has(s)) continue;
    const l = [s]; da.add(s);
    for (let k = s; ;) { const n = kanten.get(k).find((q) => !da.has(q)); if (n === undefined) break; da.add(n); l.push(n); k = n; }
    linien.push({ p: l.map((k) => punkt.get(k)), zu: l.length > 3 && kanten.get(s).length === 2 });
  }
  return linien;
}

// Bahnen wechseln Form und Größe: Schliff, Breite der Bahn im Verhältnis zur gezeichneten Perle
const BAHNEN = [['trillion', 1.75], ['rund', 0.72], ['quadrat', 1.25], ['rund', 1.5], ['oval', 1.3], ['rund', 0.72], ['trillion', 1.45], ['baguette', 0.95], ['kissen', 1.7], ['navette', 1.2]];
const WINKEL = Array.from({ length: 12 }, (_, i) => (i * PI) / 6);

export class Leinwand {
  constructor(start, statt = {}, luft = 0.9) { this.statt = statt; this.bau = new Bau([], luft);
    // Orte auf Zehntel, Größen auf Halbe: spart gut ein Drittel der Datei und liegt weit unter dem Abstand der Steine
    const setze = this.bau.setze.bind(this.bau);
    this.bau.setze = (g) => { for (const s of g) { s.x = round(s.x * 10) / 10; s.y = round(s.y * 10) / 10; s.l = floor(s.l * 2 + 1e-6) / 2; s.b = floor(s.b * 2 + 1e-6) / 2; if (s.rot) s.rot = round(s.rot * 100) / 100; } return setze(g); };
    this.luft = luft; this.vorn = []; this.zufall = zufallAus(start); this.formen = new Map(); this.folge = start; this.vorrat = 9; this.namen = new Map(); this.grenze = 484; }

  /** Nummer zu „stein schliff“, bei Bedarf neu. */
  z(name) {
    name = this.statt[name] ?? name; // seltene Sorten zusammenlegen
    if (!this.namen.has(name)) { const [stein, schliff = 'rund'] = name.split(' '); this.namen.set(name, this.bau.paare.length); this.bau.paare.push({ stein, schliff }); }
    return this.namen.get(name);
  }
  /** farbe: Name, Liste (reihum) oder Funktion (x, y, i) mit Name oder Liste. */
  #farbe(farbe, x, y, i) {
    if (typeof farbe === 'function') return this.#farbe(farbe(x, y, i), x, y, i);
    return Array.isArray(farbe) ? farbe[i % farbe.length] : farbe;
  }
  /** Jeder Stein hat höchstens zwei Schliffe neben dem runden und alle zusammen nur `vorrat` (der Grund bekommt eigene). Sonst reichen die 32 Zahlen nicht. */
  #form(name, schliff) {
    if (!/^\w+$/.test(name) || schliff === 'rund') return name;
    if (!this.formen.has(name)) this.formen.set(name, new Set());
    const da = this.formen.get(name);
    if (da.size < 2 && !da.has(schliff) && this.vorrat > 0) { da.add(schliff); this.vorrat--; }
    return da.has(schliff) ? `${name} ${schliff}` : name;
  }
  /** Nächste Bahn aus der Folge, die in die Resttiefe passt und die der Stein schon kennt oder noch annehmen darf. */
  #bahn(r, linie, platz) {
    if (r.b || r.fest) return null;
    const [x, y] = linie[0], name = this.#farbe(r.farbe, x, y, 0);
    if (!/^\w+$/.test(name)) return null;
    for (let k = 0; k < BAHNEN.length; k++) {
      const [schliff, f] = BAHNEN[this.folge++ % BAHNEN.length], B = max(7.4, r.d * f);
      if (B <= platz && this.#form(name, schliff) !== name === (schliff !== 'rund')) return { schliff, B };
    }
    return null;
  }
  /** Eine Bahn in dieser Form. Dreiecke greifen abwechselnd ineinander. */
  #ziehe(farbe, linie, { schliff, B }, zu, klein) {
    const a = SCHLIFFE[schliff], drei = schliff === 'trillion', L = drei ? B * 0.94 : B * a;
    this.kette((x, y, i) => this.#form(this.#farbe(farbe, x, y, i), schliff), linie, L, B, { zu, klein, teil: drei ? B * 0.72 : L, dreh: drei ? (i) => (i % 2 ? PI / 2 : -PI / 2) : 0 });
  }
  /** Füllt eine Lücke mit dem größten passenden Dreieck, Quadrat oder Oval in der Farbe des Ortes. */
  #luecke(rest, dMax) {
    let i = 0;
    return (p, d) => {
      const n = this.#farbe(rest, p.x, p.y, i++);
      if (!/^\w+$/.test(n)) return false;
      const z = [...new Set(['trillion', 'quadrat', 'oval'].map((s) => this.#form(n, s)))].filter((q) => q !== n).map((q) => this.z(q));
      return this.bau.schmiege(z, p.x, p.y, 0, min(d, dMax), WINKEL, (z, l, b, w) => [{ art: 'eins', z, l, b, x: p.x, y: p.y, rot: w }], 1, 2);
    };
  }
  verdeckt(x, y, ab = this.vorn.length) { for (let k = 0; k < ab; k++) { const { f, k: [a, b, c, d] } = this.vorn[k]; if (x > a && x < c && y > b && y < d && tiefe(f, x, y) < 0) return true; } return false; }

  /** Setzt einen Stein, notfalls etwas kleiner. */
  ein(farbe, x, y, w = 0, l = 12, b = l, klein = 0.72) {
    const z = this.z(farbe);
    if (this.bau.paare[z].schliff === 'rund') { l = b = min(l, b); w = 0; }
    w = round(atan2(sin(w), cos(w)) * 1000) / 1000;
    for (let f = 1; f >= klein; f *= 0.94) if (min(l, b) * f >= 7 && this.bau.setze([{ art: 'eins', z, l: l * f, b: b * f, x, y, rot: w }])) return true;
    return false;
  }
  /** Steine in gleichen Abständen entlang einer Linie. dreh: Winkel zur Laufrichtung. */
  kette(farbe, linie, l = 10, b = l, { zu = false, dreh = 0, quer = 0, von = 0, bis = 1, dicht = 1.03, teil = l, klein = 0.8, hinten = false, wachs = null } = {}) {
    const w = weg(linie, zu), lang = w.lang * (bis - von), n = zu ? floor(lang / (teil * dicht + this.luft)) : max(1, floor(lang / (teil * dicht + this.luft)));
    if (zu && n < 3) return;
    for (let i = 0; i < (zu ? n : n + 1); i++) {
      const t = i / n, [x0, y0, a] = w.ort(w.lang * von + lang * t), f = wachs ? wachs(t) : 1, x = x0 - quer * sin(a), y = y0 + quer * cos(a);
      if (!hinten || !this.verdeckt(x, y)) this.ein(this.#farbe(farbe, x, y, i), x, y, a + (typeof dreh === 'function' ? dreh(i) : dreh), l * f, b * f, klein);
    }
  }
  /** Merkt eine Form als vorn liegend, ohne sie zu füllen. */
  davor(form) { this.vorn.push({ f: form, k: kasten(form) }); }

  /** Belegt eine Fläche von außen nach innen mit Ringen, die ihrer Form folgen, und füllt den Rest. */
  flaeche(form, ringe, { rest = ringe.at(-1)?.farbe, dMax = 16, dMin = 7.4, tief = 99, merke = true, randlos = false } = {}) {
    const g = 3, [a, b, c, d] = kasten(form), x0 = max(-486, a) - g * 2, y0 = max(-486, b) - g * 2, nx = floor((min(486, c) - x0) / g) + 4, ny = floor((min(486, d) - y0) / g) + 4;
    const feld = new Float32Array(nx * ny), nah = this.vorn.filter(({ k }) => k[0] < c && k[2] > a && k[1] < d && k[3] > b);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * g, y = y0 + j * g;
      let t = tiefe(form, x, y);
      if (!randlos) t = max(t, Math.abs(x) - this.grenze, Math.abs(y) - this.grenze); // randlos: Linien laufen aus dem Bild hinaus
      if (t < 0) for (const v of nah) t = max(t, this.luft - tiefe(v.f, x, y));
      feld[j * nx + i] = t;
    }
    let ab = 0;
    const klein = min(c - a, d - b) < 150; // Augen und andere Kleinigkeiten bleiben, wie sie gezeichnet sind
    const ganz = -feld.reduce((m, v) => min(m, v), 0);
    for (let k = 0; k < tief; k++) {
      const r = ringe[min(k, ringe.length - 1)];
      if (!r) break;
      // Der Umriss bleibt eine feine Perlenreihe, damit das Motiv klar lesbar ist. Innen wechseln die Formen.
      const probe = k && tief > 1 && !klein ? hoehenlinien(feld, nx, ny, x0, y0, g, -(ab + r.d / 2))[0] : null;
      const neu = probe && this.#bahn(r, probe.p, 2 * (ganz - ab) * 0.95), B = neu?.B ?? r.b ?? r.d, L = r.d;
      const linien = hoehenlinien(feld, nx, ny, x0, y0, g, -(ab + B / 2)).filter((q) => q.p.length > 3);
      if (!linien.length) break;
      for (const q of linien) neu ? this.#ziehe(r.farbe, q.p, neu, q.zu, 0.8) : this.kette(r.farbe, q.p, L, B, { zu: q.zu, klein: 0.9 });
      ab += B + this.luft;
    }
    if (rest) {
      const punkte = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (feld[j * nx + i] < -dMin * 0.45) punkte.push({ x: x0 + i * g, y: y0 + j * g, rang: 0 });
      let i = 0;
      this.bau.fuelle(punkte, dMin, dMax, 1e9, (p, s) => { let n = this.#farbe(rest, p.x, p.y, i++); if (!/^\w+$/.test(n)) n = this.rund ?? 'perle'; return [{ art: 'eins', z: this.z(n), l: s, b: s, x: p.x, y: p.y }]; }, undefined, klein ? undefined : this.#luecke(rest, 22));
    }
    if (merke) this.davor(form);
  }

  /** Rahmen aus Baguettes, zuerst zeichnen. */
  rahmen(farbe, ecke) {
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.ein(ecke, x * 477, y * 477, 0, 21);
    for (const [a, b] of [[[-463, -481], [463, -481]], [[481, -463], [481, 463]], [[463, 481], [-463, 481]], [[-481, 463], [-481, -463]]]) this.kette(farbe, kurve([a, b]), 30, 13, { von: 0.018, bis: 0.982 });
    this.grenze = 473;
  }

  /** Großer Stein, um den der Hintergrund Kreise zieht. */
  keim(farbe, x, y, r) { if (this.verdeckt(x, y)) return; if (this.ein(farbe, x, y, 0, r * 2, r * 2, 0.4)) this.davor(ellipse(x, y, r)); }

  /** Füllt eine Form in versetzten Reihen; farbe hängt vom Ort ab. */
  reihen(form, farbe, d = 13, rand = null) {
    if (rand) this.flaeche(form, [{ farbe: rand, d: 11 }], { tief: 1, rest: null, merke: false });
    const [a, b, c, e] = kasten(form), ab = rand ? 11 + d / 2 : d / 2;
    // Jede Farbe hat ihre Form, so bleibt das Muster lesbar
    const eigen = new Map(), art = (n) => { if (!eigen.has(n)) eigen.set(n, ['quadrat', 'rund', 'trillion'][eigen.size % 3]); return eigen.get(n); };
    for (let y = b + d / 2, j = 0; y < e; y += d + this.luft, j++) for (let x = a + (j % 2 ? d / 2 : 0), i = 0; x < c; x += d + this.luft + 0.1, i++) {
      if (tiefe(form, x, y) >= -ab || this.verdeckt(x, y)) continue;
      const n = this.#farbe(farbe, x, y, 0);
      this.ein(this.#form(n, art(n)), x, y, art(n) === 'trillion' ? -PI / 2 : 0, d, d, 0.8);
    }
    this.flaeche(form, [], { rest: farbe, dMax: d });
  }

  /** Belegt alles Übrige: Bahnen laufen in gleichem Abstand um jede Figur und jeden Keim, dazwischen kleine Steine. */
  grund(ringe, { rest, saum = null, dMin = 9, dMax = 17 } = {}) {
    this.vorrat = 6;
    const g = 3, x0 = -480, n = 321, feld = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = x0 + i * g, y = x0 + j * g;
      let d = 1e3;
      for (const { f, k } of this.vorn) if (max(k[0] - x, x - k[2], k[1] - y, y - k[3]) < d) d = min(d, tiefe(f, x, y));
      feld[j * n + i] = this.luft - d;
    }
    let ab = 0;
    for (let k = 0; k < 60; k++) {
      const r = saum ? (k ? ringe[(k - 1) % ringe.length] : saum) : ringe[k % ringe.length], probe = r === saum ? null : hoehenlinien(feld, n, n, x0, x0, g, -(ab + r.d / 2))[0];
      const neu = probe && this.#bahn(r, probe.p, 40), B = neu?.B ?? r.b ?? r.d, linien = hoehenlinien(feld, n, n, x0, x0, g, -(ab + B / 2)).filter((q) => q.p.length > 3);
      if (!linien.length) break;
      for (const q of linien) neu ? this.#ziehe(r.farbe, q.p, neu, q.zu, 0.75) : this.kette(r.farbe, q.p, r.d, B, { zu: q.zu, klein: 0.85 });
      ab += B + this.luft;
    }
    const punkte = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (feld[j * n + i] < -3) punkte.push({ x: x0 + i * g, y: x0 + j * g, rang: 0 });
    let i = 0;
    this.bau.fuelle(punkte, dMin, dMax, 1e9, (p, s) => [{ art: 'eins', z: this.z(this.#farbe(rest, p.x, p.y, i++)), l: s, b: s, x: p.x, y: p.y }], undefined, this.#luecke(rest, 24));
  }

  /** Höchstens 32 Zahlen: Sorten gehen in der ähnlichsten Farbe gleichen Schliffs auf, wenige Steine und nahe Farben zuerst. Einzelstücke nur, wenn die Farbe fast gleich ist. */
  sammle(behalte) {
    for (;;) {
      const n = new Map(); for (const g of this.bau.gruppen) n.set(g.z, (n.get(g.z) ?? 0) + 1);
      const P = this.bau.paare, paare = [];
      for (const z of n.keys()) if (!behalte.includes(`${P[z].stein} ${P[z].schliff}`)) for (const q of n.keys()) if (q !== z && P[q].schliff === P[z].schliff) {
        const d = abstand(P[z].stein, P[q].stein); paare.push({ z, q, wert: d * Math.sqrt(n.get(z)), eng: n.get(z) < 4 && d < 30 });
      }
      paare.sort((x, y) => x.wert - y.wert);
      const weg = n.size > MAX_ZAHLEN ? paare[0] : paare.find((x) => x.eng);
      if (!weg) return;
      for (const g of this.bau.gruppen) if (g.z === weg.z) g.z = weg.q;
    }
  }

  /** behalte: Sorten, die nie in einer anderen aufgehen, etwa die Steine von Augen */
  fertig(id, titel, stufe, behalte = []) {
    if (!this.unberuehrt) this.sammle(behalte);
    const neu = new Map(), gleich = new Map();
    for (const g of this.bau.gruppen) if (!neu.has(g.z)) neu.set(g.z, neu.size);
    for (const g of this.bau.gruppen) {
      const k = `${neu.get(g.z)} ${g.l} ${g.b}`;
      if (!gleich.has(k)) gleich.set(k, { art: 'frei', z: neu.get(g.z), l: g.l, b: g.b, n: 0, p: [] });
      const h = gleich.get(k); h.n++; h.p.push(g.x, g.y, round((g.rot ?? 0) * 1000));
    }
    const gruppen = [...gleich.values()];
    return { id, titel, art: 'figur', stufe, steine: [...neu.keys()].map((z) => this.bau.paare[z]), gruppen };
  }
}
