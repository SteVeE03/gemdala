// Spielstand und eigene Bilder. Der Speicher wird übergeben, damit Node es testen kann.
import { istBild } from './bild.js';

export function packe(gesetzt) {
  let s = '';
  for (let i = 0; i < gesetzt.length; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k++) if (gesetzt[i + k]) b |= 1 << k;
    s += String.fromCharCode(b);
  }
  return btoa(s);
}

export function entpacke(text, n) {
  const s = atob(text);
  if (s.length !== Math.ceil(n / 8)) throw new Error('Länge passt nicht');
  const g = new Uint8Array(n);
  for (let i = 0; i < n; i++) g[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return g;
}

/** Setzreihenfolge für den Zeitraffer, zwei Byte je Stein. */
export function packeReihe(reihe) {
  let s = '';
  for (const i of reihe) s += String.fromCharCode(i >> 8, i & 255);
  return btoa(s);
}

/** Nur Beiwerk: Unlesbares ergibt eine leere Reihe und darf den Stand selbst nie gefährden. */
export function entpackeReihe(text, gesetzt) {
  try {
    const s = atob(text), da = new Set();
    for (let k = 0; k + 1 < s.length; k += 2) { const i = (s.charCodeAt(k) << 8) | s.charCodeAt(k + 1); if (gesetzt[i]) da.add(i); }
    return [...da];
  } catch { return []; }
}

const STAND = 'gemdala:stand:', BILD = 'gemdala:bild:', ALT = 'gemdala:alt:';

export class Ablage {
  /** @param speicher localStorage oder etwas mit gleicher Bedienung  @param melde(text) zeigt Fehler an */
  constructor(speicher, melde = () => {}, jetzt = Date.now) {
    Object.assign(this, { speicher, melde, jetzt });
    this.gesperrt = new Set(); // beschädigte Einträge, die sich nicht sichern ließen
  }

  #schreibe(k, v) {
    try { this.speicher.setItem(k, v); return true; }
    catch { this.melde('Could not save'); return false; }
  }
  #lies(k) {
    try { return this.speicher.getItem(k); }
    catch { this.melde('Could not read storage'); return null; }
  }
  #beiseite(k, roh) {
    if (this.#schreibe(`${ALT}${k}:${this.jetzt()}`, roh)) { try { this.speicher.removeItem(k); } catch { /* bleibt liegen */ } }
    else this.gesperrt.add(k);
  }

  /** Stand eines Bildes mit n Steinen. Beschädigtes wird aufgehoben, nie überschrieben. */
  lade(id, n) {
    const k = STAND + id, roh = this.#lies(k);
    if (roh !== null) {
      try {
        const e = JSON.parse(roh);
        if (e.n !== n) throw new Error('Anzahl passt nicht');
        const gesetzt = entpacke(e.b, n);
        return { gesetzt, zahl: gesetzt.reduce((a, b) => a + b, 0), zeit: Number(e.t) || 0, reihe: entpackeReihe(e.r ?? '', gesetzt) };
      } catch { this.#beiseite(k, roh); }
    }
    return { gesetzt: new Uint8Array(n), zahl: 0, zeit: 0, reihe: [] };
  }

  sichere(id, gesetzt, reihe = []) {
    if (this.gesperrt.has(STAND + id)) { this.melde('Could not save'); return false; }
    return this.#schreibe(STAND + id, JSON.stringify({ n: gesetzt.length, t: this.jetzt(), b: packe(gesetzt), r: packeReihe(reihe) }));
  }

  vergiss(id) { try { this.speicher.removeItem(STAND + id); } catch { this.melde('Could not save'); } }

  /** Alle eigenen Bilder, neueste zuerst. Unlesbares bleibt unberührt liegen. */
  eigene() {
    const liste = [];
    try {
      for (let i = 0; i < this.speicher.length; i++) {
        const k = this.speicher.key(i);
        if (!k?.startsWith(BILD)) continue;
        try { const b = JSON.parse(this.speicher.getItem(k)); if (istBild(b)) liste.push(b); } catch { /* überspringen */ }
      }
    } catch { this.melde('Could not read storage'); }
    return liste.sort((a, b) => (b.erstellt ?? 0) - (a.erstellt ?? 0));
  }

  sichereBild(bild) { return this.#schreibe(BILD + bild.id, JSON.stringify(bild)); }
  loescheBild(id) { this.vergiss(id); try { this.speicher.removeItem(BILD + id); } catch { this.melde('Could not save'); } }
}
