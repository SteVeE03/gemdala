// Bibliothek, Galerie, Navigation.
import { anzahl, ausrollen, istBild, STUFEN } from './bild.js';
import { STEINE } from './steine.js';
import { erzeuge } from './generator.js';
import { Ablage } from './stand.js';
import { Zeichner, ladeSchliffe } from './zeichner.js';
import { Malen } from './malen.js';

// Alles, was der Start braucht, sofort und gleichzeitig holen
const katalogHolen = fetch('bilder/katalog.json').then((a) => { if (!a.ok) throw new Error(a.status); return a.json(); });
katalogHolen.catch(() => {}); // wird in starte() gemeldet
const motiveHolen = fetch('bilder/motive.json').then((a) => { if (!a.ok) throw new Error(a.status); return a.json(); })
  .catch((e) => { console.error(e); melde('Some pictures could not be loaded, please reopen'); return []; });
const schliffeHolen = ladeSchliffe();

const $ = (id) => document.getElementById(id);
const el = (art, klasse, text) => { const e = document.createElement(art); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; };

let meldeUhr;
function melde(text) {
  $('meldung').textContent = text; $('meldung').hidden = false;
  clearTimeout(meldeUhr); meldeUhr = setTimeout(() => { $('meldung').hidden = true; }, 4000);
}

/** localStorage kann schon beim Zugriff scheitern. */
const speicher = (() => {
  try { return localStorage; } catch { const f = () => { throw new Error('kein Speicher'); }; return { getItem: f, setItem: f, removeItem: f, key: f, length: 0 }; }
})();
const ablage = new Ablage(speicher, melde);

let zeichner, malen, katalog = [];
let ansicht = 'bibliothek', art = 'alle', stufe = 'alle';
const gerollt = new Map();
const steineVon = (bild) => { if (!gerollt.has(bild.id)) gerollt.set(bild.id, ausrollen(bild)); return gerollt.get(bild.id); };
const eigen = (b) => b.art === 'eigen' || b.eigen;

// ---------------------------------------------------------------- Vorschaubilder

const wartend = new Set();
const bilder = new Map(); // fertige Vorschauen, zuletzt gezeigte hinten
const HOECHSTENS = 48;    // je etwa 0,7 MB
let laeuft = false;
const blick = new IntersectionObserver((liste) => {
  for (const { target: c, isIntersecting } of liste) {
    c.sichtbar = isIntersecting;
    if (!isIntersecting) { wartend.delete(c); continue; }
    if (c.fertig) { bilder.delete(c.kennung); bilder.set(c.kennung, c); } else { wartend.add(c); arbeite(); }
  }
}, { root: $('regal'), rootMargin: '700px 0px' });

function arbeite() {
  if (laeuft || !zeichner) return;
  laeuft = true;
  requestAnimationFrame(function schritt() {
    // So viele Vorschauen, wie in ein halbes Bild passen, damit das Scrollen flüssig bleibt
    for (const ende = performance.now() + 7; ;) {
      const c = wartend.values().next().value;
      if (!c || ansicht === 'malen') { laeuft = false; return; }
      wartend.delete(c);
      c.width = c.height = 420;
      c.fertig = male(c);
      if (c.fertig) merke(c); else wartend.add(c);
      if (performance.now() > ende || !c.fertig) break;
    }
    requestAnimationFrame(schritt);
  });
}

/** Unberührte Bilder zeigen über der Prägung zart, wie bunt sie werden. Begonnene zeigen genau ihren Stand. */
function male(c) {
  const steine = steineVon(c.bild);
  return zeichner.vorschau(c, c.bild, steine, c.gesetzt) && (c.zahl > 0 || zeichner.vorschau(c, c.bild, steine, new Uint8Array(steine.length).fill(1), 0.55));
}

function merke(c) {
  bilder.delete(c.kennung); bilder.set(c.kennung, c);
  for (const [k, alt] of bilder) {
    if (bilder.size <= HOECHSTENS) break;
    if (alt.sichtbar && alt.isConnected) continue;
    bilder.delete(k); alt.width = 0; alt.fertig = false; // Speicher freigeben
  }
}

/** Vorschaufläche für ein Bild; eine fertige wird wiederverwendet, solange sich nichts geändert hat. */
function flaecheFuer(bild, stand, zusatz = '') {
  const kennung = zusatz + bild.id, da = bilder.get(kennung);
  if (da?.fertig && da.zahl === stand.zahl) return da;
  const c = el('canvas'); c.width = c.height = 1;
  return Object.assign(c, { kennung, bild, gesetzt: stand.gesetzt, zahl: stand.zahl, fertig: false });
}

// ---------------------------------------------------------------- Regal

function kachel(bild, stand, mitTasten) {
  const n = stand.gesetzt.length, fertig = stand.zahl === n;
  const c = flaecheFuer(bild, stand);
  const zeile = el('p'); zeile.append(el('span', '', `${STUFEN[bild.stufe].name} · ${n.toLocaleString('en-US')}`));
  const farben = el('div', 'farben');
  for (const s of new Set(bild.steine.map((p) => p.stein))) { const i = el('i'); i.style.background = STEINE[s].farben[1]; farben.append(i); }
  if (stand.zahl) { const b = el('b', '', fertig ? '✓ Done' : `${Math.max(1, Math.floor((100 * stand.zahl) / n))}%`); zeile.append(b); }
  const oeffner = el('button', mitTasten ? 'ansehen' : 'kachel');
  oeffner.setAttribute('aria-label', `${bild.titel}, ${STUFEN[bild.stufe].name}, ${n} gems${stand.zahl ? `, ${zeile.lastChild.textContent}` : ''}`);
  oeffner.append(c, el('h3', '', bild.titel), farben, zeile);
  oeffner.addEventListener('click', () => oeffne(bild));
  blick.observe(c);
  if (!mitTasten) return oeffner;
  const k = el('div', 'kachel'), t = el('div', 'tasten');
  const taste = (text, tu) => { const b = el('button', '', text); b.addEventListener('click', tu); t.append(b); };
  if (stand.zahl) taste('Start over', () => frage('Start over?', `This removes every gem you placed in “${bild.titel}”.`, 'Start over', () => { ablage.vergiss(bild.id); zeige(ansicht); }));
  if (eigen(bild)) taste('Delete', () => loesche(bild));
  k.append(oeffner, t);
  return k;
}

const loesche = (bild) => frage('Delete picture?', `“${bild.titel}” and all its gems will be deleted.`, 'Delete', () => { ablage.loescheBild(bild.id); gerollt.delete(bild.id); zeige(ansicht); });

/** Das zuletzt bemalte, unfertige Bild ganz oben: ein Tipp genügt zum Weitermalen. */
function weitermalen(liste) {
  const w = liste.filter(({ s }) => s.zahl && s.zahl < s.gesetzt.length).sort((a, b) => b.s.zeit - a.s.zeit)[0];
  if (!w) return [];
  const { b, s } = w, k = el('button', 'weiter'), c = flaecheFuer(b, s, 'weiter:'), t = el('span'), prozent = Math.max(1, Math.floor((100 * s.zahl) / s.gesetzt.length));
  const balken = el('span', 'balken'), voll = el('i'); voll.style.width = `${prozent}%`; balken.append(voll);
  t.append('Continue', el('h3', '', b.titel), `${prozent}%`, balken);
  k.append(c, t); k.addEventListener('click', () => oeffne(b)); blick.observe(c);
  return [k];
}

const ARTEN = { alle: 'All', figur: 'Scenes', quadrat: 'Squares', mandala: 'Mandalas', muster: 'Patterns', schmuck: 'Jewelry', eigen: 'Mine' };

function zeige(ziel, behalte = false) {
  ansicht = ziel;
  document.body.dataset.ansicht = ziel;
  const inhalt = $('inhalt'), oben = $('regal').scrollTop;
  blick.disconnect(); wartend.clear();
  inhalt.replaceChildren();
  $('ueberschrift').textContent = ziel === 'galerie' ? 'Gallery' : 'Library';
  $('arten').hidden = $('stufen').hidden = ziel === 'galerie';
  for (const b of $('reiter').children) b.dataset.ziel === ziel ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const eigene = ablage.eigene().map((b) => ({ ...b, eigen: true }));
  const alle = [...eigene, ...katalog], stand = (b) => ablage.lade(b.id, anzahl(b));
  const raster = (liste, tasten) => { const r = el('div', 'raster'); r.append(...liste.map(({ b, s }) => kachel(b, s, tasten))); return r; };
  if (ziel === 'bibliothek') {
    for (const b of $('arten').children) b.setAttribute('aria-pressed', String(b.dataset.art === art));
    for (const b of $('stufen').children) b.setAttribute('aria-pressed', String(b.dataset.stufe === stufe));
    const vonArt = alle.filter((b) => art === 'alle' || (art === 'eigen' ? b.eigen : b.art === art && !b.eigen)).map((b) => ({ b, s: stand(b) }));
    const liste = vonArt.filter(({ b }) => stufe === 'alle' || b.stufe === stufe);
    if (art === 'alle' && stufe === 'alle') inhalt.append(...weitermalen(vonArt));
    inhalt.append(liste.length ? raster(liste, art === 'eigen') : el('p', 'leer', vonArt.length ? 'Nothing here in this size yet. Choose “All sizes” above.' : 'Your own mandalas live here. Tap “New mandala” above.'));
  } else {
    const da = alle.map((b) => ({ b, s: stand(b) })).filter(({ s }) => s.zahl).sort((a, b) => b.s.zeit - a.s.zeit);
    for (const [titel, liste, leer] of [
      ['In progress', da.filter(({ s }) => s.zahl < s.gesetzt.length), 'Nothing started yet. Pick a picture from the library.'],
      ['Finished', da.filter(({ s }) => s.zahl === s.gesetzt.length), 'Your finished pictures keep sparkling here.'],
    ]) inhalt.append(el('h2', 'abschnitt', titel), liste.length ? raster(liste, true) : el('p', 'leer', leer));
  }
  $('regal').scrollTop = behalte ? oben : 0;
}

let zurueckZu = 'bibliothek', rollhoehe = 0;
async function oeffne(bild) {
  kippeMit(); // vor jedem await, sonst zählt die Berührung nicht mehr
  if (!malen) { await bereit; if (!malen || ansicht === 'malen') return; }
  zurueckZu = ansicht === 'malen' ? zurueckZu : ansicht;
  rollhoehe = $('regal').scrollTop;
  ansicht = 'malen';
  document.body.dataset.ansicht = 'malen';
  history.replaceState(null, '', `#${bild.id}`);
  malen.oeffne(bild, steineVon(bild));
  try { if (!speicher.getItem('gemdala:kennt')) { speicher.setItem('gemdala:kennt', '1'); melde('Swipe across the dark slots'); } } catch { /* nur ein Tipp */ }
}

// ---------------------------------------------------------------- Kippen

const KIPPEN = 'gemdala:kippen', merkeKippen = (an) => { try { speicher.setItem(KIPPEN, an ? '1' : '0'); } catch { /* nur eine Vorliebe */ } };
const kippenWahl = () => { try { return speicher.getItem(KIPPEN); } catch { return '0'; } };
const kannKippen = () => !!malen?.kippen.moeglich && !malen.ruhig.matches;

async function kippenAn() {
  const darf = await malen.kippen.an();
  if (ansicht !== 'malen') malen.kippen.aus(); // inzwischen zurück in der Bibliothek
  if (darf === 'denied') { merkeKippen(false); melde('Motion sensor not allowed'); }
  // Ohne Berührung geöffnet, etwa über die Adresse: beim nächsten Tippen noch einmal
  if (darf === 'spaeter') addEventListener('touchend', () => { if (ansicht === 'malen') kippenAn(); }, { once: true });
}
function kippeMit() {
  if (!kannKippen()) return;
  const wahl = kippenWahl();
  if (wahl === '1') kippenAn();
  if (wahl !== null) return;
  merkeKippen(false); // nur einmal fragen, später geht es über die Hilfe
  dialog('Sparkle on tilt', 'The gems can sparkle when you move your phone. It may ask for access to the motion sensor.', [
    ['voll', 'Turn on', () => { merkeKippen(true); kippenAn(); }], ['ab', 'Not now'],
  ]);
}

function zurueck() {
  malen.schliesse();
  history.replaceState(null, '', location.pathname);
  zeige(zurueckZu);
  $('regal').scrollTop = rollhoehe;
}

// ---------------------------------------------------------------- Dialoge

function dialog(titel, text, tasten) {
  const d = $('wahl'); d.replaceChildren(); d.className = '';
  const h = el('h2', '', titel); h.id = 'wahl-titel';
  d.append(h); if (text) d.append(el('p', '', text));
  for (const [klasse, inhalt, tu] of tasten) {
    const b = el('button', klasse); b.append(...[inhalt].flat());
    b.addEventListener('click', () => { d.close(); tu?.(); });
    d.append(b);
  }
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.showModal();
}
const frage = (titel, text, ja, tu) => dialog(titel, text, [['voll', ja, tu], ['ab', 'Cancel']]);

function hilfe() {
  const liste = el('ul');
  liste.append(...['Swipe with one finger or the mouse: place gems of the selected number', 'Two fingers: move, zoom and rotate. Mouse wheel: zoom', 'Double-tap: show the whole picture', 'Tap the selected number below: go to the next empty slot'].map((t) => el('li', '', t)));
  dialog('Help', '', [
    ['voll', 'Show the next empty slot', () => malen.zeigeNaechste()],
    ['reihe', 'Make all empty slots sparkle', () => malen.zeigeAlle()],
    ['reihe', 'Place one gem for me', () => malen.setzeEinen()],
    ['reihe', 'Show the whole picture', () => malen.zeigeGanz()],
    ...(kannKippen() ? [['reihe', `Turn ${malen.kippen.laeuft ? 'off' : 'on'} sparkle on tilt`, () => { const an = !malen.kippen.laeuft; merkeKippen(an); an ? kippenAn() : malen.kippen.aus(); }]] : []),
    ['ab', 'Close'],
  ]);
  $('wahl').lastChild.before(liste);
}

function neuesMandala() {
  dialog('New mandala', 'How big should it be?', [
    ...Object.entries(STUFEN).map(([stufe, s]) => ['stufe', [s.name, el('span', '', `${s.steine[0]} to ${s.steine[1]} gems`)], () => {
      const bild = erzeuge('mandala', stufe, Math.floor(Math.random() * 2 ** 32));
      bild.id = `eigen-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
      bild.erstellt = Date.now();
      // Ungespeichert ginge der Fortschritt verloren, deshalb nur nach Erfolg öffnen
      if (ablage.sichereBild(bild)) { art = 'eigen'; oeffne(bild); }
    }]),
    ['ab', 'Cancel'],
  ]);
}

// ---------------------------------------------------------------- Start

let macheBereit;
const bereit = new Promise((f) => { macheBereit = f; });

async function starte() {
  for (const [k, name] of Object.entries(ARTEN)) {
    const b = el('button', '', name); b.dataset.art = k;
    b.addEventListener('click', () => { art = k; zeige('bibliothek'); });
    $('arten').append(b);
  }
  for (const [k, name] of [['alle', 'All sizes'], ...Object.entries(STUFEN).map(([k, v]) => [k, v.name])]) {
    const b = el('button', '', name); b.dataset.stufe = k;
    b.addEventListener('click', () => { stufe = k; zeige('bibliothek'); });
    $('stufen').append(b);
  }
  $('hinweis').addEventListener('click', hilfe);
  for (const b of $('reiter').querySelectorAll('[data-ziel]')) b.addEventListener('click', () => zeige(b.dataset.ziel));
  $('neu').addEventListener('click', neuesMandala);
  $('zurueck').addEventListener('click', zurueck);
  addEventListener('storage', () => { if (ansicht !== 'malen') zeige(ansicht, true); });

  const alsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const iPhone = /iPhone|iPad/.test(navigator.userAgent);
  $('tipp').hidden = alsApp || !iPhone;
  $('tipp-zu').addEventListener('click', () => { $('tipp').hidden = true; });

  try { katalog = (await katalogHolen).filter(istBild); }
  catch (e) { console.error(e); melde('Pictures could not be loaded'); }
  // Die großen Motive stehen vorn. Dauert ihr Laden, erscheint die Bibliothek schon ohne sie.
  let zuSpaet = false;
  const mitMotiven = motiveHolen.then((m) => { katalog = [...m.filter(istBild), ...katalog]; if (zuSpaet && ansicht !== 'malen') zeige(ansicht, true); });
  await Promise.race([mitMotiven, new Promise((f) => { setTimeout(f, 500); })]);
  zuSpaet = true;
  zeige('bibliothek'); // steht schon, während die Grafik noch aufbaut
  await schliffeHolen;
  try { zeichner = new Zeichner($('flaeche')); }
  catch (e) { console.error(e); $('inhalt').prepend(el('p', 'leer', 'Sorry, this device cannot draw the gems (WebGL2 is missing).')); macheBereit(); return; }
  malen = new Malen(zeichner, ablage, { flaeche: $('flaeche'), kopf: $('kopf'), name: $('name'), rest: $('rest'), leiste: $('leiste'), bahn: $('bahn'), hinweis: $('hinweis'), film: $('film') });
  const nachRueckkehr = zeichner.beiRueckkehr;
  zeichner.beiRueckkehr = () => { nachRueckkehr(); if (ansicht !== 'malen') arbeite(); };
  macheBereit(); arbeite();
  if (location.hash.startsWith('#figur-')) await mitMotiven;
  const offen = [...ablage.eigene().map((b) => ({ ...b, eigen: true })), ...katalog].find((b) => `#${b.id}` === location.hash);
  if (offen && ansicht !== 'malen') oeffne(offen);

  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
}
starte();
