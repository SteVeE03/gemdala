// Baut public/bilder/katalog.json aus der angesehenen Auswahl und den Schmuckmotiven.
//   node werkzeug/katalog.mjs             Katalog ergänzen
//   node werkzeug/katalog.mjs kandidaten  150 Kandidaten nach zwischen/kand.json schreiben
// Ein bereits veröffentlichtes Bild wird nie verändert, auch wenn der Generator inzwischen anders arbeitet:
// Die Reihenfolge der Steine ist der Schlüssel zum gespeicherten Fortschritt.
import fs from 'node:fs';
import { erzeuge } from '../public/js/generator.js';
import { pruefe } from '../public/js/bild.js';
import { schmuck } from './schmuck.mjs';
import { execFile } from 'node:child_process';
import os from 'node:os';
import { NAMEN } from './figuren.mjs';

const wurzel = new URL('../', import.meta.url);
// Seit dem 2.1.2027 mit gemischten Formen und Größen. Neue Kennungen, denn der gespeicherte Fortschritt zählt nach der Reihenfolge der Steine.
const FASSUNG = '-2';

// Startzahl, Titel und Farbwelt, ausgesucht am 29.12.2026 aus Bildübersichten
const AUSWAHL = {
  'mandala kurz': [[5000, 'Morning Dew', 'pfau'], [5001, 'Bazaar', 'orient'], [8245, 'Golden Leaves', 'herbst'], [5005, 'Polar Night', 'nacht'], [5007, 'Moon Halo', 'nacht'], [5008, 'Forest Clearing', 'wald'], [5011, 'Chestnut Blossom', 'herbst'], [5016, 'Peacock Fan', 'pfau'], [5018, 'Fire Flower', 'abend'], [5019, 'Evening Embers', 'abend'], [5021, 'Peony', 'fruehling'], [5027, 'Raspberry Wreath', 'beeren'], [5030, 'Marigold', 'wald'], [5033, 'Lantern Festival', 'abend'], [5034, 'Forget-Me-Not', 'meer'], [8177, 'Emerald Sun', 'pfau']],
  'mandala mittel': [[5002, 'Autumn Round', 'herbst'], [5004, 'Rose Window', 'rose'], [5006, 'Peacock Dance', 'pfau'], [5007, 'Celestial Clock', 'nacht'], [5009, 'Cherry Blossom', 'fruehling'], [8163, 'Lilac Wreath', 'flieder'], [5011, 'Spring Meadow', 'fruehling'], [5014, 'Fern Garden', 'wald'], [5015, 'Ember Star', 'herbst'], [5020, 'Heart Cherry', 'rose'], [5021, 'Dance of Blossoms', 'fruehling'], [5023, 'Water Lily', 'pfau'], [5024, 'Lagoon Star', 'pfau'], [5026, 'Midnight', 'nacht'], [5034, 'Frost Flower', 'winter'], [5037, 'Tea Rose', 'rose'], [5038, 'Frost Crystal', 'winter']],
  'mandala lang': [[5000, 'Arabian Nights', 'orient'], [5002, 'Harvest Wreath', 'herbst'], [5003, 'Kaleidoscope', 'orient'], [5006, 'Garden of Paradise', 'pfau'], [5009, 'Spring Festival', 'fruehling'], [5014, 'Violet Crown', 'flieder'], [5017, 'Magnolia', 'rose'], [5018, 'Palace Dome', 'orient'], [5019, 'Fireworks', 'abend'], [5021, 'Flower Clock', 'fruehling'], [5026, 'Observatory', 'nacht'], [5029, 'Solstice', 'abend']],
  'muster kurz': [[5000, 'Courtyard Tiles', 'orient'], [5003, 'Lilac Bed', 'flieder'], [5006, 'Winter Window', 'winter'], [5011, 'Garden Window', 'fruehling']],
  'muster mittel': [[5000, 'Riad', 'orient'], [5001, 'Farmhouse Parlor', 'herbst'], [5004, 'Sugar Icing', 'fruehling'], [8007, 'Royal Blue', 'nacht'], [5011, 'Fountain Court', 'orient'], [5013, 'Sun Tiles', 'orient']],
  'muster lang': [[5001, 'Flower Meadow', 'pfau'], [5004, 'Rose Carpet', 'rose'], [5005, 'Treasury', 'orient'], [5009, 'Stained Glass', 'fruehling'], [8008, 'Lemon Garden', 'pfau']],
};

// Zweite Lieferung: bunter und schwieriger, ausgesucht am 29.12.2026
const NEU = {
  'mandala meister': [[7000, 'Carousel', 'papagei'], [7001, 'Rosette Window', 'kirchenfenster'], [7002, 'Sultan\'s Palace', 'kirchenfenster'], [7004, 'Confetti Rain', 'karneval'], [7005, 'Magic Wheel', 'regenbogen'], [7006, 'Peacock Throne', 'regenbogen'], [7008, 'Night Cathedral', 'kirchenfenster'], [7009, 'Summer Party', 'regenbogen'], [7011, 'Imperial Crown', 'kirchenfenster'], [7013, 'Tropical Bloom', 'papagei'], [7014, 'Cotton Candy', 'bonbon'], [8044, 'Emerald Palace', 'karneval'], [7018, 'Catherine Wheels', 'papagei'], [7019, 'Sea of Blossoms', 'regenbogen'], [7020, 'Lagoon Magic', 'karneval'], [7022, 'Riot of Color', 'papagei']],
  'mandala mittel': [[7000, 'Forest Crown', 'kirchenfenster'], [7008, 'Masquerade', 'kirchenfenster'], [7011, 'Turquoise Dream', 'bonbon'], [7020, 'Spice Market', 'karneval'], [8069, 'Lime Blossom', 'papagei'], [7029, 'Star of Hearts', 'papagei'], [8283, 'Garnet Wreath', 'kirchenfenster']],
  'mandala lang': [[8028, 'Gold Coins', 'kirchenfenster'], [7001, 'Hummingbird', 'papagei'], [7002, 'Fairy-Tale Garden', 'bonbon'], [7008, 'Carbuncle', 'kirchenfenster'], [7011, 'Funfair', 'regenbogen'], [7013, 'Lotus Pond', 'karneval'], [8123, 'Ruby Crown', 'karneval'], [7029, 'Dahlia Wheel', 'papagei'], [7036, 'Royal Robe', 'kirchenfenster'], [7037, 'Fiesta', 'papagei']],
  'muster meister': [[7000, 'Star Carpet', 'regenbogen'], [7001, 'Amethyst Garden', 'kirchenfenster'], [7004, 'Flower Parquet', 'regenbogen'], [8002, 'Berry Meadow', 'bonbon']],
  'muster lang': [[7001, 'Fire Lilies', 'papagei'], [7003, 'Blossom Window', 'papagei'], [7011, 'Star Flowers', 'karneval'], [7016, 'Princess Garden', 'regenbogen']],
};

if (process.argv[2] === 'kandidaten') {
  const aus = [];
  for (const [art, stufe, n] of [['mandala', 'kurz', 38], ['mandala', 'mittel', 40], ['mandala', 'lang', 32], ['muster', 'kurz', 12], ['muster', 'mittel', 16], ['muster', 'lang', 12]])
    for (let i = 0; i < n; i++) { const b = erzeuge(art, stufe, 5000 + i); aus.push({ ...b, titel: `${art} ${stufe} ${5000 + i}` }); }
  fs.mkdirSync(new URL('zwischen/', wurzel), { recursive: true });
  fs.writeFileSync(new URL('zwischen/kand.json', wurzel), JSON.stringify(aus));
  process.exit();
}

const ziel = new URL('public/bilder/katalog.json', wurzel);
const alt = new Map((fs.existsSync(ziel) ? JSON.parse(fs.readFileSync(ziel, 'utf8')) : []).map((b) => [b.id, b]));
const slug = (t) => t.toLowerCase().replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[c]).replace(/[^a-z]+/g, '-');

const baue = (auswahl) => Object.entries(auswahl).map(([k, liste]) => liste.map(([start, titel, farbwelt]) => {
  const [art, stufe] = k.split(' '), id = `${art}-${slug(titel)}${FASSUNG}`;
  if (alt.has(id)) return alt.get(id);
  const { palette, ...b } = erzeuge(art, stufe, start, farbwelt);
  return { ...b, id, titel };
}));
const reihen = baue(AUSWAHL);
reihen.push(schmuck().map((b) => alt.get(b.id + FASSUNG) ?? { ...b, id: b.id + FASSUNG }));

// Gemischt über Arten und Stufen: jede Reihe gleichmäßig über den Katalog verteilen
const mische = (reihen) => reihen.flatMap((r, k) => r.map((b, i) => ({ b, ort: (i + 0.5) / r.length + k * 1e-3 }))).sort((a, b) => a.ort - b.ort).map(({ b }) => b);
const alle = [...mische(baue(NEU)), ...mische(reihen)]; // Neues zuerst
for (const id of alt.keys()) if (!alle.some((b) => b.id === id)) throw new Error(`Veröffentlichtes Bild ${id} fehlt in der Auswahl`);

// Freie Motive in eigener Datei: Sie sind groß, die Bibliothek soll nicht auf sie warten müssen
const motivZiel = new URL('public/bilder/motive.json', wurzel);
const motivAlt = new Map((fs.existsSync(motivZiel) ? JSON.parse(fs.readFileSync(motivZiel, 'utf8')) : []).map((b) => [b.id, b]));
const kennung = (n) => `figur-${n}${n.startsWith('quadrat-') ? '' : FASSUNG}`;
const fehlt = NAMEN.filter((n) => !motivAlt.has(kennung(n)));
await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 1) }, async () => {
  for (let n; (n = fehlt.shift());) {
    await new Promise((ja, nein) => execFile(process.execPath, [new URL('figuren.mjs', import.meta.url).pathname, n], (e) => (e ? nein(e) : ja())));
    motivAlt.set(kennung(n), { ...JSON.parse(fs.readFileSync(new URL(`zwischen/${n}.json`, wurzel), 'utf8'))[0], id: kennung(n) });
  }
}));
for (const id of motivAlt.keys()) if (!NAMEN.some((n) => kennung(n) === id)) throw new Error(`Veröffentlichtes Motiv ${id} fehlt`);
const motive = NAMEN.map((n) => motivAlt.get(kennung(n)));
const fehler = [...alle, ...motive].flatMap((b) => pruefe(b).map((f) => `${b.id}: ${f}`));
if (fehler.length) throw new Error(fehler.join('\n'));
fs.writeFileSync(ziel, JSON.stringify(alle));
fs.writeFileSync(motivZiel, JSON.stringify(motive));
for (const [l, z] of [[alle, ziel], [motive, motivZiel]]) console.log(`${l.length} Bilder, ${Math.round(fs.statSync(z).size / 1024)} KB`);
