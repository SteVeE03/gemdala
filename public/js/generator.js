// Erzeugt Mandalas und Muster im Bildformat. Ohne Browser-Objekte, wiederholbar über eine Startzahl.
import { STEINE, SCHLIFFE, MAX_ZAHLEN, rgb } from './steine.js';
import { ausrollen, ecken, ueberlappt, umkreis, Raster, STUFEN } from './bild.js';

const PI = Math.PI;

/** Startbarer Zufall (mulberry32): liefert Zahlen in [0, 1). */
export function zufallAus(start) {
  let a = start >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ruhe = Perlen und Füllung, haupt = tragende Farben, akzent = Funken dazwischen
export const PALETTEN = {
  pfau: { name: 'Peacock', ruhe: ['citrin', 'perle'], haupt: ['saphir', 'tuerkis', 'smaragd', 'topas'], akzent: ['amethyst', 'peridot'] },
  beeren: { name: 'Berry', ruhe: ['perle', 'rosenquarz'], haupt: ['rubin', 'amethyst', 'rhodolith'], akzent: ['peridot', 'granat'] },
  winter: { name: 'Winter', ruhe: ['diamant', 'mondstein'], haupt: ['topas', 'saphir', 'aquamarin'], akzent: ['tansanit', 'perle'] },
  abend: { name: 'Sunset', ruhe: ['citrin', 'morganit'], haupt: ['feueropal', 'rubin', 'amethyst', 'mandarin'], akzent: ['rhodolith', 'tansanit'] },
  wald: { name: 'Forest', ruhe: ['perle', 'citrin'], haupt: ['smaragd', 'peridot', 'turmalin'], akzent: ['rauchquarz', 'mandarin'] },
  rose: { name: 'Rosé', ruhe: ['perle', 'diamant'], haupt: ['rosenquarz', 'rhodolith', 'morganit'], akzent: ['granat', 'turmalin'] },
  meer: { name: 'Ocean', ruhe: ['perle', 'aquamarin'], haupt: ['tuerkis', 'topas', 'turmalin', 'saphir'], akzent: ['morganit', 'opal'] },
  nacht: { name: 'Starry Night', ruhe: ['diamant', 'citrin'], haupt: ['saphir', 'tansanit', 'onyx'], akzent: ['topas', 'amethyst'] },
  herbst: { name: 'Autumn', ruhe: ['citrin', 'morganit'], haupt: ['granat', 'mandarin', 'rauchquarz', 'titanit'], akzent: ['turmalin', 'feueropal'] },
  flieder: { name: 'Lilac', ruhe: ['mondstein', 'perle'], haupt: ['amethyst', 'tansanit', 'rosenquarz'], akzent: ['peridot', 'rhodolith'] },
  orient: { name: 'Orient', ruhe: ['citrin', 'perle'], haupt: ['rubin', 'tuerkis', 'saphir'], akzent: ['smaragd', 'feueropal'] },
  fruehling: { name: 'Spring', ruhe: ['perle', 'citrin'], haupt: ['peridot', 'rosenquarz', 'aquamarin', 'rhodolith'], akzent: ['amethyst', 'smaragd'] },
  regenbogen: { name: 'Rainbow', bunt: true, ruhe: ['citrin', 'diamant'], haupt: ['rubin', 'mandarin', 'smaragd', 'topas', 'amethyst', 'rhodolith', 'saphir'], akzent: ['peridot', 'tuerkis', 'feueropal'] },
  papagei: { name: 'Parrot', bunt: true, ruhe: ['citrin', 'perle'], haupt: ['feueropal', 'topas', 'peridot', 'rhodolith', 'tuerkis', 'saphir'], akzent: ['rubin', 'smaragd', 'mandarin'] },
  karneval: { name: 'Carnival', bunt: true, ruhe: ['diamant', 'mandarin'], haupt: ['amethyst', 'rubin', 'tuerkis', 'peridot', 'rhodolith', 'topas'], akzent: ['citrin', 'saphir', 'smaragd'] },
  bonbon: { name: 'Candy', bunt: true, ruhe: ['perle', 'rosenquarz'], haupt: ['rhodolith', 'tuerkis', 'mandarin', 'tansanit', 'peridot', 'aquamarin'], akzent: ['citrin', 'rubin', 'amethyst'] },
  kirchenfenster: { name: 'Cathedral', bunt: true, ruhe: ['citrin', 'onyx'], haupt: ['saphir', 'rubin', 'smaragd', 'mandarin', 'amethyst', 'topas'], akzent: ['tuerkis', 'granat', 'peridot'] },
};

const TITEL = {
  mandala: ['Blossom', 'Rosette', 'Star', 'Crown', 'Kaleidoscope', 'Wheel', 'Wreath', 'Sun', 'Garden', 'Mirror'],
  muster: ['Tiles', 'Carpet', 'Window', 'Mosaic', 'Weave', 'Brocade', 'Parquet', 'Jewel Box'],
};

/** Farbabstand (Lab), damit sich benachbarte Bänder sichtbar unterscheiden. */
const lab = (() => {
  const m = new Map();
  return (stein) => {
    if (!m.has(stein)) {
      const [r, g, b] = rgb(STEINE[stein].farben[1]).map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
      const h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
      const x = h((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = h(0.2126 * r + 0.7152 * g + 0.0722 * b), z = h((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
      m.set(stein, [116 * y - 16, 500 * (x - y), 200 * (y - z)]);
    }
    return m.get(stein);
  };
})();
export const abstand = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

/** So viel größer darf der Kasten sein, damit die Fläche der eines Rechtecks gleicht. */
const FUELLE = { trillion: 1.25, navette: 1.2, tropfen: 1.15, oval: 1.1, herz: 1.2 };

const r2 = (v) => Math.round(v * 100) / 100;
const r5 = (v) => Math.round(v * 1e5) / 1e5;

/** Sammelt Gruppen und nimmt nur auf, was nirgends überlappt und im Feld bleibt. */
export class Bau {
  constructor(paare, luft, hoechstens = MAX_ZAHLEN) { Object.assign(this, { paare, luft, hoechstens, gruppen: [], raster: new Raster(40), zahl: 0 }); }

  /** Nimmt alle Gruppen auf oder keine. `sektor`: so viele Kopien je Ring sind gleichwertig. */
  setze(gruppen, sektor = 1) {
    const neu = [], proben = [];
    for (const g of gruppen) {
      for (const k in g) if (typeof g[k] === 'number' && k !== 'a0' && k !== 'a1') g[k] = (k === 'a' || k === 'rot' ? r5 : r2)(g[k]); // a0 und a1 bleiben genau, sonst schließt ein Kreis nicht
      if (Math.min(g.l, g.b) < 7) return false;
      const st = ausrollen({ gruppen: [g] });
      const teil = g.art === 'ring' && g.n % sektor === 0 ? g.n / sektor : st.length;
      st.forEach((s, i) => { neu.push(s); if (i < teil) proben.push(s); });
    }
    const art = (s) => this.paare[s.z].schliff;
    for (const s of proben) {
      const r = umkreis(s, art(s));
      // Bei Ringen steht der Prüfling für alle Drehungen, deshalb zählt dort der Abstand zur Mitte
      if (Math.hypot(s.x, s.y) + r > 485 && ecken(s, art(s)).some(([x, y]) => (sektor > 1 ? Math.hypot(x, y) : Math.max(Math.abs(x), Math.abs(y))) > 490)) return false;
      for (const t of this.raster.nahe(s.x, s.y, r + this.luft)) if (ueberlappt(s, art(s), t, art(t), this.luft)) return false;
    }
    for (const s of neu) this.raster.rein(s, umkreis(s, art(s)));
    for (const s of proben) {
      const r = umkreis(s, art(s));
      for (const t of this.raster.nahe(s.x, s.y, r + this.luft))
        if (t !== s && ueberlappt(s, art(s), t, art(t), this.luft)) {
          for (const q of neu) this.raster.raus(q, umkreis(q, art(q)));
          return false;
        }
    }
    this.gruppen.push(...gruppen);
    this.zahl += neu.length;
    return true;
  }

  /** Größter freier Radius um einen Punkt, höchstens `max`. */
  frei(x, y, max) {
    let f = Math.min(max, 488 - Math.abs(x), 488 - Math.abs(y));
    for (const t of this.raster.nahe(x, y, max + this.luft)) {
      const schliff = this.paare[t.z].schliff, d = Math.hypot(x - t.x, y - t.y);
      if (d - umkreis(t, schliff) - this.luft >= f) continue;
      if (schliff === 'rund') { f = Math.min(f, d - t.l / 2 - this.luft); continue; }
      const e = (t.ecken ??= ecken(t, schliff));
      let innen = true, m = Infinity;
      for (let i = 0; i < e.length; i++) {
        const [ax, ay] = e[i], [bx, by] = e[(i + 1) % e.length], ux = bx - ax, uy = by - ay;
        if (ux * (y - ay) - uy * (x - ax) < 0) innen = false;
        const k = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)));
        m = Math.min(m, Math.hypot(ax + k * ux - x, ay + k * uy - y));
      }
      if (innen) return -1;
      f = Math.min(f, m - this.luft);
      if (f <= 0) return f;
    }
    return f;
  }

  /** Runder Stein, der sich von den nächsten Nachbarn abhebt; im Zweifel die ruhige Perle. */
  fuellfarbe(x, y, d) {
    const nah = this.raster.nahe(x, y, d * 2).filter((t) => Math.hypot(t.x - x, t.y - y) < d * 1.3 + t.l / 2);
    let beste = 0, wert = -1;
    this.paare.forEach((p, z) => {
      if (p.schliff !== 'rund') return;
      // Gleiche Füllperlen dürfen beieinander liegen, das ergibt ruhige Flächen
      const w = Math.min(60, ...nah.map((t) => (t.z === z ? 38 : abstand(p.stein, this.paare[t.z].stein)))) - z * 4;
      if (w > wert) { wert = w; beste = z; }
    });
    return beste;
  }

  /** Nummer des Steins in diesem Schliff, bei Bedarf neu; -1, wenn das Bild schon genug Zahlen hat. */
  paar(stein, schliff) {
    const z = this.paare.findIndex((p) => p.stein === stein && p.schliff === schliff);
    return z >= 0 || this.paare.length >= this.hoechstens ? z : this.paare.push({ stein, schliff }) - 1;
  }

  /**
   * Setzt den größten Stein, der in die Lücke passt: Dreiecke, Quadrate und Navetten füllen Zwickel besser als Kreise.
   * x, y, dreh: Ort und Grundrichtung. d: Durchmesser des Kreises, der sicher passt. lege(z, l, b, w) liefert die Gruppen aller gleichwertigen Orte.
   */
  schmiege(nummern, x, y, dreh, d, winkel, lege, sektor, hoechstens = 2.4) {
    for (let f = hoechstens; f >= 1.05; f *= 0.84) for (const z of nummern) {
      const a = SCHLIFFE[this.paare[z].schliff], b = d * Math.sqrt((f * PI) / 4 / a) * (FUELLE[this.paare[z].schliff] ?? 1);
      if (Math.min(b, b * a) < 7.5) continue;
      for (const w of winkel) {
        // Erst nur den einen Stein prüfen, das verwirft fast alle Versuche schnell
        const s = { z, x, y, w: dreh + w, l: b * a, b }, schliff = this.paare[z].schliff, r = umkreis(s, schliff);
        if (this.raster.nahe(x, y, r + this.luft).some((t) => ueberlappt(s, schliff, t, this.paare[t.z].schliff, this.luft))) continue;
        if (this.setze(lege(z, b * a, b, w), sektor)) return true;
      }
    }
    return false;
  }

  /** Füllt freie Stellen mit runden Steinen. bahn(p, d) liefert die Gruppen aller gleichwertigen Orte. form(p, d) darf vorher etwas Passenderes setzen. */
  fuelle(punkte, dMin, dMax, hoechstens, bahn, sektor, form) {
    let offen = punkte.map((p) => ({ p, f: this.frei(p.x, p.y, dMax / 2) })).filter((o) => o.f >= dMin / 2);
    offen.sort((a, b) => b.f - a.f || a.p.rang - b.p.rang);
    while (offen.length && this.zahl < hoechstens) {
      const o = offen.shift();
      const f = this.frei(o.p.x, o.p.y, dMax / 2);
      if (f < dMin / 2) continue;
      if (f < o.f - 0.3) {
        o.f = f;
        const i = offen.findIndex((q) => q.f < f);
        offen.splice(i < 0 ? offen.length : i, 0, o);
        continue;
      }
      if (form?.(o.p, 2 * f)) continue;
      // Nur wenige Größen, das wirkt ruhiger
      let d = dMin;
      while (d * 1.35 <= 2 * f && d * 1.35 <= dMax) d *= 1.35;
      this.setze(bahn(o.p, d), sektor);
    }
  }
}

function wahl(zufall, liste) { return liste[Math.floor(zufall() * liste.length)]; }
function mische(zufall, liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

/** Legt vorab fest, welche Paare aus Stein und Schliff ein Bild benutzen darf. */
function planePaare(zufall, stufe, palette) {
  const P = PALETTEN[palette], paare = [];
  const ruhe = mische(zufall, P.ruhe), haupt = mische(zufall, P.haupt), akzent = mische(zufall, P.akzent);
  const i = { kurz: 0, mittel: 1, lang: 2, meister: 3 }[stufe];
  const dazu = (stein, schliff) => { if (!paare.some((p) => p.stein === stein && p.schliff === schliff)) paare.push({ stein, schliff }); };
  dazu(ruhe[0], 'rund');
  dazu(haupt[0], 'rund');
  if (i > 0) dazu(akzent[0], 'rund');
  if (i > 1) dazu(ruhe[1], 'rund');
  if (i > 2) { dazu(haupt[1], 'rund'); dazu(akzent[1], 'rund'); }
  const gross = mische(zufall, ['navette', 'tropfen', 'navette', 'tropfen', 'oval', 'herz']);
  const farben = [...haupt.slice(1), haupt[0], ...akzent];
  for (let k = 0; k < [3, 4, 6, 7][i]; k++) dazu(farben[k % farben.length], gross[k % gross.length]);
  const kachel = mische(zufall, ['quadrat', 'baguette', 'kissen']);
  for (let k = 0; k < [1, 2, 2, 3][i]; k++) dazu(k === 2 ? haupt[1] : k ? haupt[haupt.length - 1] : wahl(zufall, [haupt[0], akzent[0]]), kachel[k]);
  return paare.slice(0, [6, 9, 12, 16][i]);
}

/** Sucht ein Paar mit einem der Schliffe, das sich von der Nachbarfarbe abhebt. */
function waehlePaar(zufall, paare, schliffe, neben, benutzt) {
  const k = paare.map((p, z) => ({ z, p })).filter(({ p }) => schliffe.includes(p.schliff));
  if (!k.length) return -1;
  const klar = k.filter(({ p }) => !neben || abstand(p.stein, neben) > 32);
  if (!klar.length) return k.sort((a, b) => abstand(b.p.stein, neben) - abstand(a.p.stein, neben))[0].z;
  const neu = klar.filter(({ z }) => !benutzt.has(z));
  return wahl(zufall, neu.length && zufall() < 0.75 ? neu : klar).z;
}

/** Entfernt unbenutzte Paare und nummeriert lückenlos in der Reihenfolge des Auftretens. */
function abschluss(bau) {
  const neu = new Map();
  for (const g of bau.gruppen) if (!neu.has(g.z)) neu.set(g.z, neu.size);
  return {
    steine: [...neu.keys()].map((z) => bau.paare[z]),
    gruppen: bau.gruppen.map((g) => ({ ...g, z: neu.get(g.z) })),
  };
}

// So weit darf verkleinert werden. Darunter wären gewöhnliche Perlen kürzer als 7 Einheiten und würden alle abgelehnt:
// Das Bild würde leerer statt voller und der nächste Versuch noch kleiner, ohne Ende.
const KLEINST = { kurz: 0.29, mittel: 0.47, lang: 0.69, meister: 0.84 };

/** Dreiecke, Quadrate und Navetten für die Lücken, in den Farben des Bildes. */
function planeFuellung(bau, zufall, stufe, palette) {
  const P = PALETTEN[palette], i = { kurz: 0, mittel: 1, lang: 2, meister: 3 }[stufe];
  const farben = mische(zufall, [...P.haupt, ...P.akzent, ...P.ruhe]), formen = ['trillion', 'quadrat', 'navette', 'trillion', 'oval', 'trillion'];
  return Array.from({ length: [2, 3, 4, 6][i] }, (_, k) => bau.paar(farben[k % farben.length], formen[k])).filter((z) => z >= 0);
}
/** Die zwei Füllsteine, die sich am besten von den Nachbarn abheben. */
const klarste = (bau, nummern, x, y, d) => {
  const nah = bau.raster.nahe(x, y, d * 1.5).filter((t) => Math.hypot(t.x - x, t.y - y) < d + t.l / 2);
  const wert = (z) => Math.min(45, ...nah.map((t) => abstand(bau.paare[z].stein, bau.paare[t.z].stein)));
  return nummern.map((z) => [wert(z), z]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((e) => e[1]);
};

function bis(stufe, zufall, art, versuch, fest) {
  const namen = Object.keys(PALETTEN).filter((p) => stufe !== 'meister' || PALETTEN[p].bunt);
  const [n0, n1] = STUFEN[stufe].steine, [z0] = STUFEN[stufe].zahlen;
  let faktor = 1;
  for (let i = 0; i < 60; i++) {
    const gewuerfelt = wahl(zufall, namen), palette = fest ?? gewuerfelt;
    const bau = versuch(palette, faktor);
    const { steine, gruppen } = abschluss(bau);
    if (bau.zahl > n1) { faktor *= Math.min(1.25, Math.sqrt(bau.zahl / n1) * 1.05); continue; }
    if (bau.zahl < n0) { faktor = Math.max(KLEINST[stufe], faktor * Math.max(0.8, Math.sqrt(bau.zahl / n0) * 0.95)); continue; }
    if (steine.length < z0) continue;
    const kennung = Math.floor(zufall() * 2 ** 31).toString(36);
    return { id: `${art}-${kennung}`, titel: `${PALETTEN[palette].name} ${wahl(zufall, TITEL[art])}`, art, stufe, palette, steine, gruppen };
  }
  throw new Error('Kein passendes Bild gefunden');
}

// ---------------------------------------------------------------- Mandala

// `spiel` ist ein zweiter Zufall nur für Formen und Größen. So bleiben Farben und Aufbau eines Bildes dieselben.
export function mandala(stufe, zufall, spiel, fest) {
  return bis(stufe, zufall, 'mandala', (palette, faktor) => {
    const paare = planePaare(zufall, stufe, palette);
    const n = wahl(zufall, { kurz: [8, 8, 10, 12], mittel: [8, 10, 12, 12], lang: [10, 12, 12, 16], meister: [12, 16, 16] }[stufe]);
    const u = { kurz: 27, mittel: 16.5, lang: 11.2, meister: 9.1 }[stufe] * faktor; // Durchmesser einer gewöhnlichen Perle
    const bau = new Bau(paare, Math.max(0.8, u * 0.05), STUFEN[stufe].zahlen[1]), grundzahl = paare.length;
    const fuellung = planeFuellung(bau, spiel, stufe, palette);
    const R = 484, benutzt = new Set();
    let phase = 0, neben = null, r = 0;

    const nimm = (...schliffe) => waehlePaar(zufall, paare.slice(0, grundzahl), schliffe, neben, benutzt);
    const merke = (z) => { benutzt.add(z); neben = paare[z].stein; };
    const fein = () => (paare[0].stein === neben || (zufall() < 0.35 && paare[1].schliff === 'rund') ? 1 : 0);
    /** Stein im Sektor: rho nach außen, t quer dazu. Liegt er neben der Achse, kommt sein Spiegelbild dazu. */
    const ort = (ph, rho, t, w, l, b, z) => {
      const rr = Math.hypot(rho, t), d = Math.atan2(t, rho);
      const g = [{ art: 'ring', z, l, b, n, r: rr, a: ph + d, rot: w - d }];
      if (Math.abs(t) > 0.01) g.push({ art: 'ring', z, l, b, n, r: rr, a: ph - d, rot: d - w });
      return g;
    };
    /** Verkleinert, bis es passt. */
    const passend = (mache, stufen = 8, schritt = 0.92) => {
      for (let i = 0, f = 1; i < stufen; i++, f *= schritt) { const g = mache(f); if (g && bau.setze(g, n)) return f; }
      return 0;
    };
    /** Perlen in gleichen Abständen entlang einer Kurve p(s), s von 0 bis 1. Kurve beginnt und endet auf der Achse. */
    const kette = (ph, p, d, z, endeAufAchse = true, groesse = () => 1) => {
      const N = 240, weg = [0];
      for (let i = 1; i <= N; i++) { const a = p((i - 1) / N), b = p(i / N); weg.push(weg[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]) / groesse((i - 0.5) / N)); }
      const m = Math.max(2, Math.floor(weg[N] / (d * 1.12))), g = [];
      for (let i = 0, k = 1; i <= m; i++) {
        const ziel = (weg[N] * i) / m;
        while (k < N && weg[k] < ziel) k++;
        const s = (k - 1 + (ziel - weg[k - 1]) / (weg[k] - weg[k - 1])) / N, [rho, t] = p(s), e = d * groesse(s);
        if (i === m && endeAufAchse) g.push(...ort(ph, rho, 0, 0, e, e, z)); else g.push(...ort(ph, rho, i === 0 ? 0 : t, 0, e, e, z));
      }
      return g;
    };

    const baender = {
      perlen(platz) {
        const z = nimm('rund'); if (z < 0) return 0;
        const d0 = Math.min(u * wahl(zufall, [0.85, 1, 1.35]), platz);
        const m = n * Math.max(1, Math.round((2 * PI * (r + d0 / 2)) / (d0 * 1.14) / n));
        const anders = spiel() < 0.85 && r > u * 2 ? baender.abwechslung(z, d0, platz) : 0;
        if (anders) { merke(z); return anders; }
        let d = d0;
        const ok = passend((f) => { d = Math.min(d0 * 1.15, 2 * (r + d0 / 2) * Math.sin(PI / m) * 0.94) * f; return [{ art: 'ring', z, l: d, b: d, n: m, r: r + d / 2, a: phase }]; }, 4);
        if (ok) merke(z);
        return ok ? d : 0;
      },
      /** Steht statt einer Perlenreihe: gleiche Farbe, andere Form oder Größe. 0: passt nicht. */
      abwechslung(z, d, platz) {
        const stein = paare[z].stein, rund = (b) => n * Math.max(1, Math.floor((2 * PI * r) / b / n));
        const arten = {
          quadrat() {
            const q = bau.paar(stein, 'quadrat'), b = Math.min(d * wahl(spiel, [1, 1.35]), platz - bau.luft), m = rund(b * 1.08);
            return q < 0 ? 0 : b * passend((f) => [{ art: 'ring', z: q, l: b * f, b: b * f, n: m, r: r + (b * f) / 2 + bau.luft, a: phase }], 5);
          },
          dreieck() {
            // Spitze außen, Spitze innen, ineinander verzahnt
            const q = bau.paar(stein, 'trillion'), b = Math.min(d * wahl(spiel, [1.5, 1.9]), platz - bau.luft), m = rund(b * 1.5), m2 = r + b / 2 + bau.luft;
            const g = (f, w, a) => ({ art: 'ring', z: q, l: b * 0.94 * f, b: b * f, n: m, r: m2, a: phase + a, rot: w });
            return q < 0 ? 0 : b * passend((f) => [g(f, 0, 0), g(f, PI, PI / m)], 6);
          },
          laengs() {
            const s = wahl(spiel, ['oval', 'navette', 'baguette']), q = bau.paar(stein, s), a = SCHLIFFE[s], b = Math.min(d * (s === 'oval' ? 1.4 : 1.1), platz - bau.luft), m = rund(b * a * 1.08);
            return q < 0 ? 0 : b * passend((f) => [{ art: 'ring', z: q, l: b * a * f, b: b * f, n: m, r: r + (b * f) / 2 + bau.luft, a: phase, rot: PI / 2 }], 6);
          },
          grossKlein() {
            const ruhig0 = paare[0].stein === stein ? 1 : 0, D = Math.min(d * wahl(spiel, [1.7, 2.1]), platz), k = Math.max(7, d * 0.7), m = rund((D + k) * 1.08);
            return D * passend((f) => [{ art: 'ring', z, l: D * f, b: D * f, n: m, r: r + D / 2, a: phase }, { art: 'ring', z: ruhig0, l: k * f, b: k * f, n: m, r: r + D / 2, a: phase + PI / m }], 5);
          },
        };
        for (const k of mische(spiel, Object.keys(arten)).slice(0, 2)) { const h = arten[k](); if (h) return h; }
        return 0;
      },
      doppel(platz) {
        const z = nimm('rund'); if (z < 0) return 0;
        const d = u * 0.95; if (platz < 1.9 * d) return 0;
        const m = n * Math.max(1, Math.floor((2 * PI * (r + d / 2)) / (d * 1.12) / n));
        const anders = spiel() < 0.8 ? baender.abwechslung(z, d * 1.3, platz) : 0;
        if (anders) { merke(z); return anders; }
        const zz = fein();
        if (!bau.setze([{ art: 'ring', z, l: d, b: d, n: m, r: r + d / 2, a: phase }], n)) return 0;
        merke(z);
        const ok = bau.setze([{ art: 'ring', z: zz, l: d, b: d, n: m, r: r + d * 1.45, a: phase + PI / m }], n);
        if (ok) merke(zz);
        return ok ? d * 1.95 : d;
      },
      kacheln(platz) {
        const z = nimm('quadrat', 'baguette', 'kissen'); if (z < 0) return 0;
        const flach = paare[z].schliff === 'baguette';
        const quer = u * (flach ? wahl(zufall, [2.2, 2.8]) : wahl(zufall, [1.5, 2]));
        const m = n * Math.max(1, Math.round((2 * PI * r) / (quer * 1.1) / n));
        const l = Math.min(quer * 1.3, 2 * r * Math.sin(PI / m) * 0.93), b = flach ? l / 2.1 : l;
        if (b > platz || l < 7) return 0;
        const ok = passend((f) => [{ art: 'ring', z, l: l * f, b: b * f, n: m, r: r + b / 2 + bau.luft, a: phase, rot: flach ? PI / 2 : 0 }], 4);
        if (ok) merke(z);
        return ok ? b + 2 * bau.luft : 0;
      },
      bluete(platz) {
        const z = nimm('navette', 'tropfen', 'oval'); if (z < 0) return 0;
        const s = paare[z].schliff, k = n * (r > u * 6 && zufall() < 0.45 ? 2 : 1);
        const L = Math.min(platz, u * (2.6 + zufall() * 2.6), (r + u) * 1.1);
        const aus = zufall() < 0.75 ? 0 : PI;
        let l = L;
        const ok = passend((f) => {
          const b = Math.min(L / SCHLIFFE[s], 2 * (r + L * 0.42) * Math.sin(PI / k) * 0.95) * f;
          l = Math.min(L, b * SCHLIFFE[s] * 1.25);
          return [{ art: 'ring', z, l, b, n: k, r: r + l / 2, a: phase, rot: aus }];
        }, 10);
        if (!ok) return 0;
        merke(z);
        const zf = fein();
        if (k === n) passend((f) => ort(phase + PI / n, r + l - (u * 1.7 * f) / 2, 0, 0, u * 1.7 * f, u * 1.7 * f, zf), 8);
        else passend((f) => [{ art: 'ring', z: zf, l: u * f, b: u * f, n: k, r: r + l - (u * f) / 2, a: phase + PI / k }], 6);
        return l;
      },
      herzen(platz) {
        const z = nimm('herz'); if (z < 0 || platz < u * 2) return 0;
        const k = n * (r > u * 9 ? 2 : 1), b = Math.min(u * 3.2, 2 * r * Math.sin(PI / k) * 0.9, platz);
        const ok = passend((f) => [{ art: 'ring', z, l: b * f, b: b * f, n: k, r: r + b / 2, a: phase, rot: PI }], 5);
        if (!ok) return 0;
        merke(z);
        const zf = fein();
        passend((f) => [{ art: 'ring', z: zf, l: u * f, b: u * f, n: k, r: r + (u * f) / 2 + bau.luft, a: phase + PI / k }], 6);
        return b;
      },
      blatt(platz) {
        const d = u * 0.92, H = Math.min(platz, u * (6 + zufall() * 5));
        if (H < u * 5 || r < u * 2.5) return 0;
        const w = Math.min((r + H * 0.5) * Math.tan(PI / n) - d * 0.62, H * 0.42);
        if (w < d * 1.3) return 0;
        const z = nimm('rund'), spitz = 0.8 + zufall() * 0.5;
        const p = (s) => [r + d / 2 + s * (H - d), w * Math.sin(PI * s ** spitz) ** 0.85];
        // Perlen wachsen zur Blattmitte hin, wie bei einer Verlaufskette
        if (!bau.setze(kette(phase, p, d, z, true, (s) => 0.85 + 0.55 * Math.sin(PI * s)), n) && !bau.setze(kette(phase, p, d, z), n)) return 0;
        merke(z);
        const zi = nimm('tropfen', 'navette', 'oval');
        if (zi >= 0) {
          const a = SCHLIFFE[paare[zi].schliff];
          const ok = passend((f) => { const b = Math.min(2 * (w - d * 0.7), (H * 0.72) / a) * f; return ort(phase, r + H * (spitz > 1 ? 0.56 : 0.47), 0, 0, b * a, b, zi); }, 14);
          if (ok) merke(zi);
        }
        const za = nimm('tropfen', 'herz', 'oval', 'navette');
        if (za >= 0 && passend((f) => { const b = Math.min(u * 2.6, H * 0.3) * f, l = b * SCHLIFFE[paare[za].schliff]; return ort(phase + PI / n, r + H - l / 2, 0, paare[za].schliff === 'herz' ? PI : 0, l, b, za); }, 9)) benutzt.add(za);
        return H;
      },
      faecher(platz) {
        const d = u * 0.95;
        const R0 = Math.min((r + platz * 0.45) * Math.sin(PI / n) - d * 0.56, platz * 0.62 - d);
        if (R0 < d * 1.6) return 0;
        const m = r + Math.min(platz - R0 - d / 2 - 1, R0 * 0.75);
        const z = nimm('rund'), weit = 1.75;
        const p = (s) => { const w = weit * (1 - s); return [m + R0 * Math.cos(w), R0 * Math.sin(w)]; };
        // Der Bogen beginnt seitlich, nicht auf der Achse
        const g = [], anz = Math.floor((weit * R0) / (d * 1.1));
        for (let i = 0; i <= anz; i++) { const [rho, t] = p(1 - i / anz); g.push(...ort(phase, rho, i ? t : 0, 0, d, d, z)); }
        if (!bau.setze(g, n)) return 0;
        merke(z);
        const zi = nimm('herz', 'tropfen', 'oval', 'kissen', 'rund');
        const a = SCHLIFFE[paare[zi].schliff], hz = paare[zi].schliff === 'herz';
        if (passend((f) => { const b = ((R0 - d * 0.6) * 1.75 * f) / Math.max(1, a * 0.85); return ort(phase, m + (hz ? 0 : -R0 * 0.08), 0, hz ? PI : 0, b * a, b, zi); }, 14)) merke(zi);
        return m + R0 + d / 2 - r;
      },
      rosetten(platz) {
        const q = wahl(zufall, [6, 8]);
        const R0 = Math.min((r + platz * 0.4) * Math.sin(PI / n) * 0.95, platz / 2, u * 3.2);
        if (R0 < u * 1.5) return 0;
        const zb = nimm('navette', 'tropfen', 'rund'), s = paare[zb].schliff, m = r + R0 + bau.luft;
        const kern = R0 * (s === 'rund' ? 0.95 : 0.62), L = R0 - kern / 2 - bau.luft * 1.5;
        const b0 = s === 'rund' ? L : L / SCHLIFFE[s] * 1.15;
        const ok = passend((f) => {
          const b = Math.min(b0, 2 * (kern / 2 + L * 0.5) * Math.sin(PI / q) * 0.9) * f, l = s === 'rund' ? b : L * f, g = [];
          for (let i = 0; i <= q / 2; i++) {
            const w = (2 * PI * i) / q, a = kern / 2 + bau.luft * 1.4 + l / 2;
            g.push(...ort(phase, m + a * Math.cos(w), i === 0 || i === q / 2 ? 0 : a * Math.sin(w), w, l, b, zb));
          }
          return g;
        }, 8);
        if (!ok) return 0;
        merke(zb);
        const zk = nimm('rund');
        if (passend((f) => ort(phase, m, 0, 0, kern * f, kern * f, zk), 6)) merke(zk);
        return 2 * R0 + bau.luft;
      },
    };

    // Mitte
    const kern = u * wahl(zufall, [2.6, 3.2, 4]);
    const zk = nimm('rund');
    bau.setze([{ art: 'eins', z: zk, l: kern, b: kern, x: 0, y: 0 }]);
    merke(zk);
    r = kern / 2 + bau.luft;

    const ruhig = ['perlen', 'kacheln', 'perlen', 'doppel'];
    const gross = ['bluete', 'blatt', 'faecher', 'rosetten', 'herzen', 'bluete', 'blatt'];
    let letzter = '', dicht = 0, dran = zufall() < 0.5;
    for (let sperre = 0; r < R - u * 0.9 && sperre < 60; sperre++) {
      const rest = R - r;
      // Der Rand soll eine schöne Silhouette haben
      const auswahl = rest < u * 1.6 ? ['perlen']
        : rest < u * 7 ? mische(zufall, ['faecher', 'bluete', 'rosetten']).concat('perlen')
          : dran ? mische(zufall, gross).filter((b) => b !== letzter) : mische(zufall, ruhig);
      let h = 0;
      for (const b of auswahl) {
        h = baender[b](rest);
        if (h) { letzter = b; dran = ruhig.includes(b); if (dran) dicht = r + h; break; }
      }
      if (!h) { dran = !dran; r += u * 0.15; continue; }
      // Blüten auf Lücke dürfen ineinandergreifen, wenn die Überlappungsprüfung es zulässt
      r += h + bau.luft * 1.2;
      if (h > u * 1.5) phase = phase ? 0 : PI / n;
    }

    // Zwickel füllen
    const punkte = [], schritt = u / 3.2;
    for (let rho = u; rho < R; rho += schritt) {
      const bogen = (rho * PI) / n, m = Math.max(1, Math.round(bogen / schritt));
      for (let i = 0; i <= m; i++) {
        const w = ((PI / n) * i) / m, achse = i === 0 || i === m;
        // Außerhalb des letzten geschlossenen Rings nur auf den Achsen, sonst franst der Rand aus
        if (achse || rho < dicht) punkte.push({ x: rho * Math.cos(w), y: rho * Math.sin(w), rho, w, achse, rang: rho });
      }
    }
    const hoechstens = Math.min(STUFEN[stufe].steine[1] - 2 * n, bau.zahl * 1.32);
    bau.fuelle(punkte, Math.max(7, u * 0.8), u * 1.9, hoechstens, (p, d) => {
      const z = bau.fuellfarbe(p.x, p.y, d);
      return p.achse ? [{ art: 'ring', z, l: d, b: d, n, r: p.rho, a: p.w }]
        : [{ art: 'ring', z, l: d, b: d, n, r: p.rho, a: p.w }, { art: 'ring', z, l: d, b: d, n, r: p.rho, a: -p.w }];
    }, n, (p, d) => bau.schmiege(klarste(bau, fuellung, p.x, p.y, d), p.x, p.y, p.w, Math.min(d, u * 2.6), p.achse ? [0, PI] : [0, PI, PI / 3, -PI / 3, 2 * PI / 3, -2 * PI / 3], (z, l, b, w) => (p.achse
      ? [{ art: 'ring', z, l, b, n, r: p.rho, a: p.w, rot: w }] : [{ art: 'ring', z, l, b, n, r: p.rho, a: p.w, rot: w }, { art: 'ring', z, l, b, n, r: p.rho, a: -p.w, rot: -w }]), n));
    return bau;
  }, fest);
}

// ---------------------------------------------------------------- Muster

const WINKEL = Array.from({ length: 8 }, (_, i) => (i * PI) / 4);

export function muster(stufe, zufall, spiel, fest) {
  return bis(stufe, zufall, 'muster', (palette, faktor) => {
    const paare = planePaare(zufall, stufe, palette);
    const u = { kurz: 30, mittel: 17.5, lang: 11.5, meister: 9.4 }[stufe] * faktor;
    const bau = new Bau(paare, Math.max(0.8, u * 0.05), STUFEN[stufe].zahlen[1]), grundzahl = paare.length;
    const fuellung = planeFuellung(bau, spiel, stufe, palette);
    const benutzt = new Set();
    let neben = null;
    const nimm = (...s) => waehlePaar(zufall, paare.slice(0, grundzahl), s, neben, benutzt);
    const merke = (z) => { benutzt.add(z); neben = paare[z].stein; };
    const passend = (mache, stufen = 10, schritt = 0.92) => {
      for (let i = 0, f = 1; i < stufen; i++, f *= schritt) if (bau.setze(mache(f))) return f;
      return 0;
    };

    // Rahmen von außen nach innen
    let innen = 484;
    const reihe = (z, l, b, luecke) => {
      // Seiten ohne Ecken, damit sich keine zwei Linien einen Punkt teilen
      const m = innen - b / 2, halb = innen - b - luecke, k = Math.max(2, Math.round((2 * halb + luecke) / (l + luecke)));
      const ll = Math.min(l * 1.25, (2 * halb + luecke) / k - luecke), e = halb - ll / 2;
      const s = (x1, y1, x2, y2) => ({ art: 'linie', z, l: ll, b: l === b ? ll : b, n: k, x1, y1, x2, y2 });
      return [s(-e, -m, e, -m), s(-e, m, e, m), s(-m, -e, -m, e), s(m, -e, m, e)];
    };
    const ecke = (z, b) => { const m = innen - b / 2; return [{ art: 'gitter', z, l: b, b, x: -m, y: -m, dx: 2 * m, dy: 2 * m, nx: 2, ny: 2 }]; };
    const leisten = wahl(zufall, { kurz: [['p'], ['b']], mittel: [['p', 'b'], ['p', 'b', 'p'], ['b', 'p']], lang: [['p', 'b', 'p'], ['p', 'q', 'p'], ['p', 'b', 'p', 'p']], meister: [['p', 'b', 'p', 'q', 'p'], ['p', 'q', 'p', 'b', 'p']] }[stufe]);
    for (const art of leisten) {
      const z = art === 'p' ? nimm('rund') : nimm('baguette', 'quadrat', 'kissen');
      if (z < 0) continue;
      // Perlenleisten wechseln sich mit geschliffenen Reihen derselben Farbe ab
      const s = wahl(spiel, ['rund', 'quadrat', 'oval', 'baguette']), q = art === 'p' && s !== 'rund' ? bau.paar(paare[z].stein, s) : -1;
      if (q >= 0) { const b = u * (s === 'quadrat' ? 1.15 : 1.05); if (bau.setze(reihe(q, b * SCHLIFFE[s], b, bau.luft * 1.4))) { merke(z); passend((f) => ecke(z, b * f), 5); innen -= b + bau.luft * 2; continue; } }
      const flach = paare[z].schliff === 'baguette', b = art === 'p' ? u * 0.95 : flach ? u * 1.3 : u * 1.7, l = flach ? b * 2.1 : b;
      if (!bau.setze(reihe(z, l, b, bau.luft * 1.4))) continue;
      merke(z);
      const ze = nimm('rund', 'quadrat', 'kissen');
      if (ze >= 0) passend((f) => ecke(['rund', 'quadrat', 'kissen'].includes(paare[ze].schliff) ? ze : z, b * f), 5);
      innen -= b + bau.luft * 2;
    }

    // Kachelfeld
    const feld = 2 * innen;
    const k = wahl(zufall, { kurz: [2, 3], mittel: [3, 4], lang: [4, 5, 6], meister: [6, 8] }[stufe]), c = feld / k, k2 = k % 2 === 0;
    const start = -innen + c / 2;
    /** Kopien eines Steins in allen Kacheln einer Sorte: 'alle', 'hell', 'dunkel' (Schachbrett), 'ecken' (Knoten dazwischen). */
    const lege = (sorte, x, y, w, l, b, z) => {
      const g = { art: 'gitter', z, l, b, rot: w };
      if (sorte === 'ecken') return [{ ...g, x: start + c / 2 + x, y: start + c / 2 + y, dx: c, dy: c, nx: k - 1, ny: k - 1 }];
      if (sorte === 'alle' || !k2) return [{ ...g, x: start + x, y: start + y, dx: c, dy: c, nx: k, ny: k }];
      const v = sorte === 'hell' ? 0 : c;
      return [{ ...g, x: start + v + x, y: start + y, dx: 2 * c, dy: c, nx: k / 2, ny: k, versatz: v ? -c : c }];
    };
    /** q Steine im Kreis um die Kachelmitte. */
    const kranz = (sorte, q, a, r, l, b, z, rot = 0) => {
      const g = [];
      for (let i = 0; i < q; i++) { const w = a + (2 * PI * i) / q; g.push(...lege(sorte, r * Math.cos(w), r * Math.sin(w), w + rot, l, b, z)); }
      return g;
    };

    const motive = {
      rosette(s, R) {
        const zk = nimm('rund', 'kissen'), d = R * 0.42;
        if (bau.setze(lege(s, 0, 0, 0, d, d, zk))) merke(zk);
        const zb = nimm('tropfen', 'navette', 'oval'), a = SCHLIFFE[paare[zb]?.schliff] ?? 1;
        const L = R * 0.55;
        if (zb >= 0 && passend((f) => kranz(s, 8, 0, d / 2 + (L * f) / 2 + bau.luft * 1.5, L * f, Math.min((L * f) / a, L * 0.5), zb))) merke(zb);
        const zp = nimm('rund');
        const m = Math.max(8, 8 * Math.floor((2 * PI * R * 0.9) / (u * 1.1) / 8));
        if (passend((f) => kranz(s, m, PI / m, R * 0.98 - u * 0.45, u * 0.92 * f, u * 0.92 * f, zp), 4)) merke(zp);
      },
      stern(s, R) {
        const z = nimm('navette', 'tropfen');
        const a = SCHLIFFE[paare[z]?.schliff] ?? 2, d = Math.max(u * 0.9, R * 0.2);
        const zk = nimm('rund');
        if (bau.setze(lege(s, 0, 0, 0, d, d, zk))) merke(zk);
        const L = R * 0.86 - d / 2;
        if (z >= 0 && passend((f) => kranz(s, 8, 0, d / 2 + L / 2 + bau.luft * 2, L, (L / a) * f, z), 16)) merke(z);
        const zz = nimm('tropfen', 'oval', 'herz', 'rund'), az = SCHLIFFE[paare[zz].schliff], hz = paare[zz].schliff === 'herz';
        if (passend((f) => kranz(s, 8, PI / 8, R * 0.98 - (R * 0.26 * f * az) / 2, R * 0.26 * f * az, R * 0.26 * f, zz, hz ? PI : 0), 10)) merke(zz);
      },
      raute(s, R) {
        const z = nimm('quadrat', 'kissen');
        if (z >= 0 && bau.setze(lege(s, 0, 0, PI / 4, R * 0.62, R * 0.62, z))) merke(z);
        const zp = nimm('rund'), g = [], m = Math.max(3, Math.floor((R * 1.38) / (u * 1.1)));
        const e = R * 0.96 - u * 0.4;
        for (let q = 0; q < 4; q++) for (let i = 0; i < m; i++) {
          const t = i / m, w = (q * PI) / 2, x = e * (1 - t), y = e * t;
          g.push(...lege(s, x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w), 0, u * 0.9, u * 0.9, zp));
        }
        if (bau.setze(g)) merke(zp);
      },
      kreuz(s, R) {
        const zh = nimm('herz', 'tropfen', 'oval'), a = SCHLIFFE[paare[zh]?.schliff] ?? 1, hz = paare[zh]?.schliff === 'herz';
        const d = R * 0.26, zk = nimm('rund');
        if (bau.setze(lege(s, 0, 0, 0, d, d, zk))) merke(zk);
        const L = R * 0.74;
        if (zh >= 0 && passend((f) => kranz(s, 4, 0, d / 2 + (L * f) / 2 + bau.luft * 2, L * f, (L * f) / a, zh, hz ? PI : 0))) merke(zh);
        const zn = nimm('navette', 'tropfen', 'rund'), an = SCHLIFFE[paare[zn].schliff];
        if (passend((f) => kranz(s, 4, PI / 4, d / 2 + R * 0.45, R * 0.72 * f, (R * 0.72 * f) / an, zn), 14)) merke(zn);
      },
    };

    let zelle = null; // bei Schuppen und Wellen: Wiederholfeld für die Füllung
    const sorteFeld = zufall();
    if (sorteFeld < 0.68) {
      const [m1, m2] = mische(zufall, Object.keys(motive));
      if (k2) { motive[m1]('hell', c / 2 - bau.luft); neben = null; motive[m2]('dunkel', c / 2 - bau.luft); }
      else motive[m1]('alle', c / 2 - bau.luft);
      neben = null;
      // Knoten zwischen den Kacheln: Stern aus Navetten oder ein großer Stein
      const z = nimm('kissen', 'quadrat', 'rund', 'herz'), kn = paare[z].schliff === 'herz' ? nimm('rund') : z;
      if (passend((f) => lege('ecken', 0, 0, PI / 4, c * 0.4 * f, c * 0.4 * f, kn), 16)) merke(kn);
    } else if (sorteFeld < 0.86) {
      // Fischschuppen: versetzte Bögen mit Tropfen darin
      const nx = k + 1, w = feld / nx;
      const zp = [nimm('rund'), 0], zt = [nimm('tropfen', 'oval', 'herz'), -1];
      merke(zp[0]); zp[1] = nimm('rund');
      if (zt[0] >= 0) { merke(zt[0]); zt[1] = nimm('tropfen', 'oval', 'herz', 'navette'); }
      const RR = w / 2 - bau.luft / 2, d = u * 0.95, frei = feld - RR - w * 0.18;
      const ny = 1 + Math.round(frei / (w * 0.62)), h = frei / (ny - 1), oben = -innen + w * 0.14;
      const anz = Math.floor((PI * (RR - d / 2)) / (d * 1.1));
      for (let j = 0; j < 2; j++) {
        const zeile = (dx, dy, rot, l, b, z) => ({ art: 'gitter', z, l, b, rot, x: -innen + w / 2 + (j ? w / 2 : 0) + dx, y: oben + j * h + dy, dx: w, dy: 2 * h, nx: nx - j, ny: Math.ceil((ny - j) / 2) });
        for (let i = 0; i <= anz; i++) {
          const a = (PI * i) / anz, rr = RR - d / 2;
          bau.setze([zeile(rr * Math.cos(a), rr * Math.sin(a), 0, d, d, zp[j])]);
        }
        benutzt.add(zp[j]);
        if (zt[j] >= 0) {
          const s = paare[zt[j]].schliff, a = SCHLIFFE[s];
          if (passend((f) => { const l = RR * 0.9 * f; return [zeile(0, RR * 0.3, PI / 2, l, l / a, zt[j])]; }, 16)) benutzt.add(zt[j]);
        }
      }
      zelle = { b: w, h, lege: (x, y, d, z) => [0, 1].map((j) => ({ art: 'gitter', z, l: d, b: d, x: -innen + w / 2 + (j ? w / 2 : 0) + x, y: oben + j * h + y, dx: w, dy: 2 * h, nx: nx - j, ny: Math.ceil((ny - j) / 2) })) };
    } else {
      // Wellen: Perlenbänder, dazwischen große Steine in den Tälern
      const wx = feld / k, zeilen = k + 1, wy = feld / zeilen, h = wy * 0.24, d = u * 0.95;
      const farben = [nimm('rund')]; merke(farben[0]); farben.push(nimm('rund')); merke(farben[1]);
      const m = 2 * Math.floor((wx * 1.12) / (d * 1.12) / 2);
      const zt = nimm('oval', 'tropfen', 'herz', 'navette'), zu = nimm('navette', 'oval', 'tropfen', 'quadrat');
      for (let j = 0; j < 2; j++) {
        const lage = (dx, dy, rot, l, b, z, nx = k) => ({ art: 'gitter', z, l, b, rot, x: -innen + dx, y: -innen + wy * (j + 0.5) + dy, dx: wx, dy: 2 * wy, nx, ny: Math.ceil((zeilen - j) / 2) });
        const g = [];
        for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; g.push(lage(t * wx, -h * Math.cos(2 * PI * t), 0, d, d, farben[j])); }
        if (bau.setze(g)) benutzt.add(farben[j]); else for (const e of g) bau.setze([e]);
        for (const [z, x, y] of [[zt, wx / 2, -wy * 0.1], [zu, wx, wy * 0.1]]) {
          if (z < 0) continue;
          const a = SCHLIFFE[paare[z].schliff];
          if (passend((f) => { const l = wy * 0.75 * f; return [lage(x, y, y > 0 ? PI / 2 : -PI / 2, l, l / a, z, x === wx ? k - 1 : k)]; }, 16)) benutzt.add(z);
        }
      }
      zelle = { b: wx, h: wy, lege: (x, y, d, z) => [0, 1].map((j) => ({ art: 'gitter', z, l: d, b: d, x: -innen + wx / 2 + x, y: -innen + wy * (j + 0.5) + y, dx: wx, dy: 2 * wy, nx: k, ny: Math.ceil((zeilen - j) / 2) })) };
    }
    const grenze = STUFEN[stufe].steine[1] + 1;
    if (zelle) {
      const punkte = [], schritt = u / 4;
      for (let x = 0; x <= zelle.b / 2; x += schritt) for (let y = -zelle.h / 2; y <= zelle.h; y += schritt) {
        const q = zelle.lege(x, y, u, 0)[1]; // zweite Reihe, dort stimmen die Nachbarn oben und unten
        punkte.push({ x: q.x, y: q.y, zx: x, zy: y, rang: x });
      }
      bau.fuelle(punkte, u * 0.85, u * 1.9, grenze, (p, d) => {
        const z = bau.fuellfarbe(p.x, p.y, d);
        return [...zelle.lege(p.zx, p.zy, d, z), ...(p.zx > 0 ? zelle.lege(-p.zx, p.zy, d, z) : [])];
      }, undefined, (p, d) => bau.schmiege(klarste(bau, fuellung, p.x, p.y, d), p.x, p.y, 0, Math.min(d, u * 2.6), p.zx > 0 ? WINKEL : [PI / 2, -PI / 2], (z, l, b, w) => {
        const g = (x, rot) => zelle.lege(x, p.zy, 1, z).map((q) => ({ ...q, l, b, rot }));
        return [...g(p.zx, w), ...(p.zx > 0 ? g(-p.zx, PI - w) : [])];
      }));
      // Am Rand, wo die versetzten Reihen enden, bleiben halbe Felder offen: gespiegelt an der Mitte füllen
      const offen = [], e = u / 2;
      for (let x = e; x <= innen; x += e) for (let y = -innen; y <= innen; y += e) offen.push({ x, y, rang: -x });
      const paarweise = (x, y, z, l, b, w) => [{ art: 'eins', z, l, b, x, y, rot: w }, { art: 'eins', z, l, b, x: -x, y, rot: PI - w }];
      bau.fuelle(offen, u * 0.85, u * 1.9, grenze, (p, d) => paarweise(p.x, p.y, bau.fuellfarbe(p.x, p.y, d), d, d, 0), undefined,
        (p, d) => bau.schmiege(klarste(bau, fuellung, p.x, p.y, d), p.x, p.y, 0, Math.min(d, u * 2.6), WINKEL, (z, l, b, w) => paarweise(p.x, p.y, z, l, b, w)));
      return bau;
    }

    // Lücken füllen: Punkte in einem Achtel des Feldes, dazu alle Spiegelungen. Ein Schachbrett spiegelt sich nur an den Diagonalen.
    const acht = !k2;
    const punkte = [], schritt = u / 2.6;
    const m = Math.ceil(innen / schritt), s = innen / m;
    for (let i = 0; i <= m; i++) for (let j = acht ? 0 : -i; j <= i; j++) {
      punkte.push({ x: i * s, y: j * s, rang: i * i + j * j });
    }
    const bahn = (p, d) => {
      const z = bau.fuellfarbe(p.x, p.y, d), orte = new Map();
      const o = (x, y) => orte.set(`${r2(x)}|${r2(y)}`, { art: 'eins', z, l: d, b: d, x, y });
      const { x, y } = p;
      if (acht) for (const [a, b] of [[x, y], [y, x]]) { o(a, b); o(-a || 0, b); o(a, -b || 0); o(-a || 0, -b || 0); }
      else { o(x, y); o(y, x); o(-x || 0, -y || 0); o(-y || 0, -x || 0); }
      return [...orte.values()];
    };
    const form = (p, d) => bau.schmiege(klarste(bau, fuellung, p.x, p.y, d), p.x, p.y, 0, Math.min(d, u * 2.6), WINKEL, (z, l, b, w) => {
      const orte = new Map(), o = (x, y, rot) => orte.set(`${r2(x)}|${r2(y)}`, { art: 'eins', z, l, b, x, y, rot });
      const { x, y } = p;
      for (const [a, c, q] of [[x, y, w], [y, x, PI / 2 - w]]) { o(a, c, q); o(-a || 0, -c || 0, PI + q); if (acht) { o(-a || 0, c, PI - q); o(a, -c || 0, -q); } }
      return [...orte.values()];
    });
    bau.fuelle(punkte, u * 0.85, u * 1.9, grenze, bahn, undefined, form);
    return bau;
  }, fest);
}

/** palette: feste Farbwelt, sonst entscheidet der Zufall. */
export const erzeuge = (art, stufe, start, palette) => (art === 'mandala' ? mandala : muster)(stufe, zufallAus(start), zufallAus(start ^ 0x5eed), palette);
