// Malansicht: Gesten, Steine setzen, Kamerafahrten, Steinleiste, Bildschleife.
import { STEINE, SCHLIFFE, rgb, schriftfarbe } from './steine.js';
import { treffer, griff } from './bild.js';
import { Kippen } from './kippen.js';

export const ZUGABE = 10;        // Trefferzugabe in CSS-Pixeln
const WARTE_MS = 80, WARTE_PX = 6, TIPP_MS = 300;
const FACH = 66;                 // Breite eines Fachs in der Leiste

const sanft = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

export class Malen {
  /** @param dom { flaeche, kopf, name, rest, leiste, bahn, hinweis, film } */
  constructor(zeichner, ablage, dom) {
    Object.assign(this, { zeichner, ablage, dom });
    this.offen = false;
    this.zeiger = new Map();
    this.sicht = { x: 0, y: 0, s: 0.4, w: 0 };
    this.ruhig = matchMedia('(prefers-reduced-motion: reduce)');
    this.kippen = new Kippen(window, () => this.offen && this.#wecke(250));
    const f = dom.flaeche;
    f.addEventListener('pointerdown', (e) => this.#runter(e));
    f.addEventListener('pointermove', (e) => this.#zieht(e));
    f.addEventListener('pointerup', (e) => this.#hoch(e, true));
    f.addEventListener('pointercancel', (e) => this.#hoch(e, false));
    for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) f.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    f.addEventListener('wheel', (e) => { e.preventDefault(); this.fahrt = null; this.#zoome(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015), 0); this.#wecke(); }, { passive: false });
    dom.film.addEventListener('click', () => { if (this.film) this.#beendeFilm(); else this.zeigeFilm(); });
    dom.leiste.addEventListener('scroll', () => this.#wecke(), { passive: true });
    addEventListener('resize', () => this.offen && this.#vermesse());
    for (const [ziel, t] of [[document, 'visibilitychange'], [window, 'pagehide']]) ziel.addEventListener(t, () => {
      if (!this.offen) return;
      this.#sichere();
      if (document.hidden) { this.#brichAb(); cancelAnimationFrame(this.anfrage); this.anfrage = 0; } else this.#starte();
    });
    zeichner.beiRueckkehr = () => { if (this.offen) this.#starte(); };
  }

  // ---------------------------------------------------------------- Öffnen und Schließen

  oeffne(bild, steine) {
    Object.assign(this, { bild, steine, offen: true, fahrt: null, welle: -1, wellenStart: 0, wacheBis: 0, film: null, letzterStein: performance.now() });
    this.dom.hinweis.classList.remove('ruf');
    this.dom.film.hidden = true;
    const stand = this.ablage.lade(bild.id, steine.length);
    this.gesetzt = stand.gesetzt; this.zahl = stand.zahl; this.schmutzig = false;
    // Steine aus älteren Ständen ohne Reihenfolge kommen zuerst, nach Zahlen geordnet
    const bekannt = new Set(stand.reihe);
    this.reihe = [...steine.keys()].filter((i) => this.gesetzt[i] && !bekannt.has(i)).sort((a, b) => steine[a].z - steine[b].z || a - b).concat(stand.reihe);
    this.frei = bild.steine.map(() => new Set());
    this.anzahl = bild.steine.map(() => 0);
    steine.forEach((s, i) => { this.anzahl[s.z]++; if (!this.gesetzt[i]) this.frei[s.z].add(i); });
    this.fertig = this.zahl === steine.length;
    this.farben = bild.steine.map((p) => STEINE[p.stein].farben.map((f) => rgb(f).map((v) => v / 255)));
    this.gewaehlt = -1; this.gezeigt = new Set(); this.tipp = null;
    this.zeiger.clear(); this.geste = 'ruhe';
    this.null0 = performance.now();
    this.zeichner.setzeBild(bild, steine, this.gesetzt);
    this.#baueLeiste();
    this.#vermesse();
    Object.assign(this.sicht, this.#ganzesBild());
    this.dom.leiste.scrollLeft = 0;
    if (this.fertig) this.#zeigeFertig(); else this.waehle(this.frei.findIndex((f) => f.size), false);
    this.#starte();
  }

  schliesse() {
    if (!this.offen) return;
    this.#sichere();
    this.offen = false; this.film = null; this.#brichAb(); this.kippen.aus();
    clearTimeout(this.wechsel); clearTimeout(this.pulsUhr);
    cancelAnimationFrame(this.anfrage); this.anfrage = 0;
    for (const p of this.zeichner.partikel) p.rest = 0;
  }

  #sichere() { if (this.schmutzig) { this.schmutzig = false; this.ablage.sichere(this.bild.id, this.gesetzt, this.reihe); } }

  #vermesse() {
    const r = this.dom.flaeche.getBoundingClientRect();
    this.zeichner.groesse(r.width, r.height, Math.min(devicePixelRatio || 1, 2));
    this.oben = this.dom.kopf.getBoundingClientRect().bottom;
    this.unten = this.fertig ? r.height - 24 : this.dom.leiste.getBoundingClientRect().top;
    this.mx = r.width / 2; this.my = (this.oben + this.unten) / 2;
    this.sPassend = Math.min(r.width - 16, this.unten - this.oben - 12) / 1000;
    this.#wecke();
  }

  #ganzesBild() { return { x: 0, y: 0, s: this.sPassend, w: 0 }; }

  // ---------------------------------------------------------------- Leiste

  #baueLeiste() {
    const { bahn } = this.dom;
    bahn.replaceChildren();
    this.dom.leiste.hidden = false;
    this.knoepfe = this.bild.steine.map((p, z) => {
      const k = document.createElement('button');
      k.className = 'fach';
      k.style.width = `${FACH}px`;
      k.addEventListener('click', () => { if (z === this.gewaehlt) this.zeigeNaechste(); else this.waehle(z); });
      bahn.append(k);
      return k;
    });
    this.knoepfe.forEach((_, z) => this.#beschrifte(z));
  }

  #beschrifte(z) {
    const p = this.bild.steine[z], rest = this.frei[z].size;
    this.knoepfe[z].setAttribute('aria-label', `${z + 1}: ${STEINE[p.stein].name}, ${rest ? `${rest} left` : 'done'}`);
    this.knoepfe[z].setAttribute('aria-pressed', String(z === this.gewaehlt));
    if (z === this.gewaehlt) this.dom.rest.textContent = `${rest.toLocaleString('en-US')} left · picture ${Math.floor((100 * this.zahl) / this.steine.length)}%`;
  }

  #leistenDaten() {
    const r = this.dom.leiste.getBoundingClientRect(), b = this.knoepfe[0].getBoundingClientRect().left; // die Bahn ist mittig, wenn wenige Steine nicht die ganze Breite füllen
    const steine = [], marken = [];
    this.bild.steine.forEach((p, z) => {
      const x = b + FACH * (z + 0.5), wahl = z === this.gewaehlt, a = SCHLIFFE[p.schliff];
      const l = Math.min(47, 38 * Math.sqrt(a)) * (wahl ? 1.1 : 0.94);
      const quer = p.schliff === 'navette' || p.schliff === 'baguette';
      steine.push({ x, y: r.top + 36, l, b: l / a, z, w: quer ? 0 : a !== 1 || p.schliff === 'herz' ? (p.schliff === 'herz' ? Math.PI / 2 : -Math.PI / 2) : 0 });
      marken.push({ x, y: r.top + 82, r: 16, anteil: 1 - this.frei[z].size / this.anzahl[z], wahl: wahl ? 1 : 0, fertig: this.frei[z].size ? 0 : 1, z });
    });
    return { oben: r.top, steine, marken };
  }

  waehle(z, glitzer = true) {
    const vor = this.gewaehlt;
    this.gewaehlt = z; this.gezeigt.clear();
    if (vor >= 0) this.#beschrifte(vor);
    this.#beschrifte(z);
    const { name, leiste } = this.dom, f = STEINE[this.bild.steine[z].stein];
    if (glitzer && !this.ruhig.matches) {
      const r = name.getBoundingClientRect();
      for (let i = 0; i < 46; i++) this.#funke(r.left + Math.random() * r.width, r.top + r.height * (0.25 + Math.random() * 0.5), vor >= 0 ? vor : z, 46, 1.1);
      name.classList.remove('neu'); void name.offsetWidth; name.classList.add('neu');
    }
    name.textContent = f.name;
    name.style.color = schriftfarbe(this.bild.steine[z].stein);
    const x = this.knoepfe[z].offsetLeft + FACH / 2 - leiste.clientWidth / 2;
    leiste.scrollTo({ left: x, behavior: glitzer && !this.ruhig.matches ? 'smooth' : 'auto' });
    this.#wecke(700);
  }

  /** Fährt zur nächsten freien Mulde der gewählten Zahl, beliebig oft. */
  zeigeNaechste(danach) {
    if (this.fertig || this.gewaehlt < 0) return;
    // Reihum: erst wenn alle freien Mulden gezeigt wurden, beginnt es von vorn
    const frei = this.frei[this.gewaehlt];
    if ([...frei].every((i) => this.gezeigt.has(i))) this.gezeigt.clear();
    let ziel = -1, best = Infinity;
    for (const i of frei) {
      if (this.gezeigt.has(i)) continue;
      const s = this.steine[i], d = (s.x - this.sicht.x) ** 2 + (s.y - this.sicht.y) ** 2;
      if (d < best) { best = d; ziel = i; }
    }
    if (ziel < 0) return;
    this.gezeigt.add(ziel);
    const s = this.steine[ziel], k = klemme(36 / Math.min(s.l, s.b), this.sPassend * 1.6, this.#sMax());
    this.#fahre({ x: s.x, y: s.y, s: Math.max(k, Math.min(this.sicht.s, k * 1.8)), w: this.sicht.w }, 750, () => {
      danach?.(ziel);
      if (this.ruhig.matches) return;
      for (let i = 0; i < 26; i++) {
        const w = (i / 26) * 2 * Math.PI, r = griff(s) * this.sicht.s + 6;
        this.zeichner.funke(this.mx + r * Math.cos(w), this.my + r * Math.sin(w), 26 * Math.cos(w), 26 * Math.sin(w), 3.4, 0.9, this.farben[s.z][1]);
      }
    });
  }

  /** Setzt einen Stein der gewählten Zahl, falls eine Mulde einfach nicht zu treffen ist. */
  setzeEinen() {
    this.zeigeNaechste((i) => {
      const z = this.steine[i].z;
      if (this.gesetzt[i] || this.fertig) return;
      this.#setze(i, 0); this.#nachSetzen(z);
    });
  }

  /** Zeigt das ganze Bild und lässt alle freien Mulden der gewählten Zahl dreimal funkeln. */
  zeigeAlle() {
    if (this.fertig || this.gewaehlt < 0) return;
    const z = this.gewaehlt, puls = (rest) => {
      if (!this.offen || this.gewaehlt !== z || !rest) return;
      const frei = [...this.frei[z]], schritt = Math.max(1, frei.length / 130), { x, y, s, w } = this.sicht, c = Math.cos(w), n = Math.sin(w);
      for (let k = 0; k < frei.length; k += schritt) {
        const t = this.steine[frei[Math.floor(k)]], dx = (t.x - x) * s, dy = (t.y - y) * s;
        this.zeichner.funke(this.mx + dx * c - dy * n, this.my + dx * n + dy * c, 0, -8, 7, 0.9, this.farben[z][1]);
      }
      this.#wecke(1000);
      clearTimeout(this.pulsUhr); this.pulsUhr = setTimeout(() => puls(rest - 1), 750);
    };
    this.#fahre(this.#ganzesBild(), 600, () => puls(3));
  }

  // ---------------------------------------------------------------- Kamera

  #sMax() { return Math.max(6, this.sPassend * 6); }

  #fahre(ziel, dauer, danach) {
    if (this.ruhig.matches) dauer = 1;
    const von = { ...this.sicht };
    const dw = Math.atan2(Math.sin(ziel.w - von.w), Math.cos(ziel.w - von.w));
    this.fahrt = { von, ziel, dw, start: performance.now(), dauer, danach };
    this.#wecke(dauer + 200);
  }

  zeigeGanz(dauer = 700) { this.#fahre(this.#ganzesBild(), dauer); }

  #inBild(px, py) {
    const { x, y, s, w } = this.sicht, dx = (px - this.mx) / s, dy = (py - this.my) / s, c = Math.cos(w), n = Math.sin(w);
    return [x + dx * c + dy * n, y - dx * n + dy * c];
  }

  /** Zoomt und dreht um einen Punkt auf dem Schirm, der dabei stehen bleibt. */
  #zoome(px, py, faktor, drehung) {
    const [bx, by] = this.#inBild(px, py), v = this.sicht;
    v.s = klemme(v.s * faktor, this.sPassend * 0.7, this.#sMax());
    v.w += drehung;
    const [nx, ny] = this.#inBild(px, py);
    v.x = klemme(v.x + bx - nx, -520, 520); v.y = klemme(v.y + by - ny, -520, 520);
  }

  // ---------------------------------------------------------------- Gesten

  #runter(e) {
    if (!this.offen || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault();
    try { this.dom.flaeche.setPointerCapture(e.pointerId); } catch { /* künstliche Zeiger */ }
    this.fahrt = null;
    this.zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.zeiger.size === 1) {
      this.geste = 'warten';
      this.weg = [this.ansatz = [e.clientX, e.clientY]];
      this.beginn = performance.now();
      this.traf = this.bewegt = false;
    } else {
      // Zweiter Finger: Gesammeltes verwerfen, ab jetzt wird nur noch bewegt
      this.weg = null;
      this.geste = this.zeiger.size === 2 ? 'zwei' : 'gesperrt';
      this.paar = this.#paar();
    }
    this.#wecke();
  }

  #paar() {
    const [a, b] = [...this.zeiger.values()];
    return b && { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(b.x - a.x, b.y - a.y), w: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  #zieht(e) {
    const p = this.zeiger.get(e.pointerId);
    if (!p || !this.offen) return;
    const punkte = e.getCoalescedEvents?.() ?? [];
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - this.ansatz[0], p.y - this.ansatz[1]) >= WARTE_PX) this.bewegt = true;
    if (this.geste === 'warten') {
      for (const q of punkte.length ? punkte : [e]) this.weg.push([q.clientX, q.clientY]);
      if (this.bewegt) this.#beginne();
    } else if (this.geste === 'malen') {
      for (const q of punkte.length ? punkte : [e]) this.#streiche(q.clientX, q.clientY);
    } else if (this.geste === 'zwei') {
      const vor = this.paar, neu = this.#paar();
      this.sicht.x = klemme(this.sicht.x - this.#dreheZurueck(neu.x - vor.x, neu.y - vor.y)[0], -520, 520);
      this.sicht.y = klemme(this.sicht.y - this.#dreheZurueck(neu.x - vor.x, neu.y - vor.y)[1], -520, 520);
      this.#zoome(neu.x, neu.y, neu.d / Math.max(1, vor.d), Math.atan2(Math.sin(neu.w - vor.w), Math.cos(neu.w - vor.w)));
      this.paar = neu;
    }
    this.#wecke();
  }

  #dreheZurueck(dx, dy) { const { s, w } = this.sicht, c = Math.cos(w), n = Math.sin(w); return [(dx * c + dy * n) / s, (-dx * n + dy * c) / s]; }

  /** Wartezeit vorbei: ab jetzt wird gemalt, die gesammelte Strecke wird nachgeholt. */
  #beginne() {
    const weg = this.weg; this.weg = null;
    this.geste = 'malen';
    this.letzter = weg[0];
    this.#streiche(...weg[0]);
    for (const p of weg.slice(1)) this.#streiche(...p);
  }

  #hoch(e, gewollt) {
    if (!this.zeiger.delete(e.pointerId) || !this.offen) return;
    // Antippen überspringt den Zeitraffer, mit zwei Fingern lässt er sich zoomen
    if (this.film && gewollt && (this.geste === 'warten' || this.geste === 'malen')) { this.geste = 'ruhe'; this.#beendeFilm(); return; }
    if (this.geste === 'warten' && !gewollt) this.geste = 'ruhe';
    const einer = this.geste === 'warten' || this.geste === 'malen';
    if (this.geste === 'warten') this.#beginne();
    // Fingertipps dauern oft länger als WARTE_MS und gelten trotzdem als Tipp
    if (einer) { if (gewollt && !this.bewegt && performance.now() - this.beginn < TIPP_MS) this.#tippe(e.clientX, e.clientY); else this.tipp = null; }
    // Nach einer Zwei-Finger-Geste setzt der verbliebene Finger nichts mehr
    if (!this.zeiger.size) this.geste = 'ruhe';
    else { this.geste = 'gesperrt'; if (this.zeiger.size === 2) { this.geste = 'zwei'; this.paar = this.#paar(); } }
    this.#wecke();
  }

  #brichAb() { this.zeiger.clear(); this.geste = 'ruhe'; this.weg = null; }

  #tippe(x, y) {
    const jetzt = performance.now(), vor = this.tipp;
    // Nur ein gesetzter Stein zählt als Treffer: In voll besetzten Bildern gibt es kaum Stellen ohne Mulde
    if (this.traf) { this.tipp = null; return; }
    if (vor && jetzt - vor.t < 450 && Math.hypot(vor.x - x, vor.y - y) < 32) { this.tipp = null; this.zeigeGanz(); }
    else this.tipp = { x, y, t: jetzt };
  }

  // ---------------------------------------------------------------- Steine setzen

  #streiche(x, y) {
    const [lx, ly] = this.letzter;
    this.letzter = [x, y];
    if (this.fertig || this.geste !== 'malen') return;
    const [ax, ay] = this.#inBild(lx, ly), [bx, by] = this.#inBild(x, y), z = this.gewaehlt;
    const da = treffer(this.steine, this.frei[z], ax, ay, bx, by, ZUGABE / this.sicht.s);
    da.forEach((i, k) => this.#setze(i, k));
    if (!this.ruhig.matches) {
      const d = Math.hypot(x - lx, y - ly), n = Math.min(10, Math.ceil(d / 5));
      for (let i = 0; i < n; i++) { const t = Math.random(); this.#funke(lx + (x - lx) * t, ly + (y - ly) * t, z, 16, 0.75); }
    }
    if (da.length) { this.traf = true; this.#nachSetzen(z); }
  }

  #funke(x, y, z, tempo, dauer) {
    const w = Math.random() * 6.283, v = Math.random() * tempo, [, m, h] = this.farben[z], q = Math.random();
    const f = q < 0.25 ? [1, 1, 1] : q < 0.5 ? h : m;
    this.zeichner.funke(x + (Math.random() - 0.5) * 9, y + (Math.random() - 0.5) * 9, v * Math.cos(w), v * Math.sin(w) - 6, 1.1 + Math.random() * 2.3, dauer * (0.6 + Math.random() * 0.7), f);
  }

  #setze(i, k) {
    if (!this.zahl) navigator.storage?.persist?.().catch(() => {});
    this.gesetzt[i] = 1; this.zahl++; this.schmutzig = true; this.reihe.push(i);
    this.letzterStein = performance.now(); this.dom.hinweis.classList.remove('ruf');
    this.frei[this.steine[i].z].delete(i);
    if (this.ruhig.matches) { this.zeichner.flug(i, -100, 0, 0); return; }
    // Anflug von rundum, leicht von unten
    const w = Math.random() * 6.283, r = 50 + Math.random() * 70;
    const [dx, dy] = this.#dreheZurueck(r * Math.cos(w), r * Math.sin(w) + 34);
    this.zeichner.flug(i, this.#zeit() + Math.min(k, 14) * 0.022, dx, dy);
  }

  #nachSetzen(z) {
    this.#beschrifte(z);
    if (this.zahl === this.steine.length) {
      this.fertig = true; this.geste = 'gesperrt'; this.#sichere();
      clearTimeout(this.wechsel);
      this.wechsel = setTimeout(() => { this.#zeigeFertig(); this.#vermesse(); this.zeigeGanz(1100); if (this.ruhig.matches) this.wellenStart = this.#zeit(); else this.zeigeFilm(1.3); this.#wecke(5000); }, this.ruhig.matches ? 0 : 650);
    } else if (!this.frei[z].size) {
      // Der laufende Strich endet hier, sonst füllt er ungewollt die nächste Zahl
      this.geste = 'gesperrt';
      let n = z;
      do n = (n + 1) % this.frei.length; while (!this.frei[n].size);
      clearTimeout(this.wechsel);
      this.wechsel = setTimeout(() => { if (this.offen && this.gewaehlt === z) this.waehle(n); }, 450);
    }
  }

  /** Zeitraffer: Alle Steine fallen noch einmal in der Reihenfolge herein, in der sie gesetzt wurden. */
  zeigeFilm(pause = 0.5) {
    if (!this.fertig) return;
    this.wellenStart = 0; this.welle = -1;
    const n = this.reihe.length, dauer = klemme(5 + n / 90, 6, 18), los = this.#zeit() + pause;
    this.reihe.forEach((i, k) => {
      const w = Math.random() * 6.283, r = 90 + Math.random() * 150;
      this.zeichner.flug(i, los + (dauer * k) / n, r * Math.cos(w), r * Math.sin(w));
    });
    this.film = { ende: los + dauer + 0.5 };
    this.dom.film.textContent = 'Skip';
    this.zeigeGanz(600);
  }

  #beendeFilm() {
    this.film = null;
    for (const i of this.reihe) this.zeichner.flug(i, -100, 0, 0);
    this.dom.film.textContent = 'Watch replay';
    this.wellenStart = this.#zeit(); this.#wecke(4000);
  }

  #zeigeFertig() {
    this.dom.film.hidden = false; this.dom.film.textContent = 'Watch replay';
    this.gewaehlt = -1;
    this.dom.leiste.hidden = true; this.dom.hinweis.hidden = true;
    this.dom.name.textContent = this.bild.titel; this.dom.name.style.color = ''; this.dom.rest.textContent = '';
  }

  // ---------------------------------------------------------------- Bildschleife

  #zeit() { return (performance.now() - this.null0) / 1000 + 5; }

  /** Volle Bildrate für eine Weile, sonst genügen etwa 30 Bilder je Sekunde. */
  #wecke(ms = 600) { this.wacheBis = Math.max(this.wacheBis ?? 0, performance.now() + ms); }

  #starte() {
    this.dom.hinweis.hidden = this.fertig;
    this.letztes = performance.now();
    if (!this.anfrage && !document.hidden) this.anfrage = requestAnimationFrame((t) => this.#bild(t));
  }

  #bild() {
    this.anfrage = 0;
    if (!this.offen || document.hidden) return;
    this.anfrage = requestAnimationFrame((t) => this.#bild(t));
    const jetzt = performance.now(), lebhaft = jetzt < this.wacheBis || this.zeiger.size || this.zeichner.lebhaft || this.welle >= 0 || this.film;
    if (!lebhaft && jetzt - this.letztes < 30) return;
    const dt = Math.min(0.05, (jetzt - this.letztes) / 1000);
    // Länger kein Stein: die Hilfe macht leise auf sich aufmerksam
    if (!this.fertig && jetzt - this.letzterStein > 25000) { this.letzterStein = Infinity; this.dom.hinweis.classList.add('ruf'); }
    this.letztes = jetzt;

    if (this.geste === 'warten' && jetzt - this.beginn >= WARTE_MS) this.#beginne();
    if (this.fahrt) {
      const { von, ziel, dw, start, dauer, danach } = this.fahrt, t = Math.min(1, (jetzt - start) / dauer), k = sanft(t);
      this.sicht = { x: von.x + (ziel.x - von.x) * k, y: von.y + (ziel.y - von.y) * k, s: von.s * (ziel.s / von.s) ** k, w: von.w + dw * k };
      if (t >= 1) { this.fahrt = null; danach?.(); }
    }
    if (this.schmutzig) this.#sichere();

    const zeit = this.#zeit();
    if (this.film && zeit > this.film.ende) this.#beendeFilm();
    if (this.wellenStart) {
      const r = (zeit - this.wellenStart) * 330;
      this.welle = r < 0 ? -1 : r;
      if (r > 800) { this.wellenStart = 0; this.welle = -1; }
    }
    this.zeichner.zeichne({ sicht: this.sicht, mx: this.mx, my: this.my, zeit, dt, gewaehlt: this.gewaehlt, welle: this.welle, ruhig: this.ruhig.matches, kipp: this.ruhig.matches ? null : this.kippen.wert, zahlen: !this.film, voll: this.fertig && !this.film, leiste: this.fertig && this.dom.leiste.hidden ? null : this.#leistenDaten() });
  }
}
