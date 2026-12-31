// Bewegungssensor: Die Steine funkeln, wenn das Handy gekippt wird. Browser geben ihn nur über HTTPS frei.

/** Richtung der Schwerkraft auf dem Bildschirm. Anders als die rohen Winkel springt sie nie. */
export function schwerkraft(beta, gamma) {
  const b = (beta * Math.PI) / 180, g = (gamma * Math.PI) / 180;
  return [Math.cos(b) * Math.sin(g), Math.sin(b)];
}

const TEMPO = 0.01; // bei 60 Meldungen je Sekunde rund 35 Grad je Sekunde

export class Kippen {
  /** @param fenster window oder etwas mit gleicher Bedienung  @param bewegt() wird bei spürbarer Bewegung gerufen */
  constructor(fenster, bewegt = () => {}) {
    Object.assign(this, { fenster, bewegt, laeuft: false, wert: null });
    this.hoere = (e) => this.#nimm(e);
  }

  get moeglich() { return !!this.fenster.isSecureContext && !!this.fenster.DeviceOrientationEvent && this.fenster.matchMedia('(pointer: coarse)').matches; }

  /** Muss direkt in einer Berührung gerufen werden, sonst fragt das iPhone nicht. Ergebnis: 'granted', 'denied' oder 'spaeter'. */
  async an() {
    const frage = this.fenster.DeviceOrientationEvent.requestPermission;
    let darf = 'granted';
    try { if (frage) darf = await frage.call(this.fenster.DeviceOrientationEvent); } catch { darf = 'spaeter'; }
    if (darf === 'granted' && !this.laeuft) { this.laeuft = true; this.fenster.addEventListener('deviceorientation', this.hoere); }
    return darf;
  }
  aus() { this.laeuft = false; this.wert = null; this.fenster.removeEventListener('deviceorientation', this.hoere); }

  #nimm({ beta, gamma }) {
    if (!this.laeuft || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    const [x, y] = schwerkraft(beta, gamma), w = this.wert;
    if (!w) { this.wert = [x, y]; return; }
    // Weich gegen das Zittern der Hand, höchstens TEMPO je Meldung: Schnelles Wackeln gleitet, statt zu flackern
    const dx = (x - w[0]) * 0.12, dy = (y - w[1]) * 0.12;
    const weit = Math.hypot(dx, dy), bremse = Math.min(1, TEMPO / (weit || 1));
    w[0] += dx * bremse; w[1] += dy * bremse;
    if (weit > 0.0008) this.bewegt();
  }
}
