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

// Startzahl und Titel, ausgesucht am 29.12.2026 aus Bildübersichten
const AUSWAHL = {
  'mandala kurz': [[5000, 'Morning Dew'], [5001, 'Bazaar'], [5002, 'Golden Leaves'], [5005, 'Polar Night'], [5007, 'Moon Halo'], [5008, 'Forest Clearing'], [5011, 'Chestnut Blossom'], [5016, 'Peacock Fan'], [5018, 'Fire Flower'], [5019, 'Evening Embers'], [5021, 'Peony'], [5027, 'Raspberry Wreath'], [5030, 'Marigold'], [5033, 'Lantern Festival'], [5034, 'Forget-Me-Not'], [5037, 'Emerald Sun']],
  'mandala mittel': [[5002, 'Autumn Round'], [5004, 'Rose Window'], [5006, 'Peacock Dance'], [5007, 'Celestial Clock'], [5009, 'Cherry Blossom'], [5010, 'Lilac Wreath'], [5011, 'Spring Meadow'], [5014, 'Fern Garden'], [5015, 'Ember Star'], [5020, 'Heart Cherry'], [5021, 'Dance of Blossoms'], [5023, 'Water Lily'], [5024, 'Lagoon Star'], [5026, 'Midnight'], [5034, 'Frost Flower'], [5037, 'Tea Rose'], [5038, 'Frost Crystal']],
  'mandala lang': [[5000, 'Arabian Nights'], [5002, 'Harvest Wreath'], [5003, 'Kaleidoscope'], [5006, 'Garden of Paradise'], [5009, 'Spring Festival'], [5014, 'Violet Crown'], [5017, 'Magnolia'], [5018, 'Palace Dome'], [5019, 'Fireworks'], [5021, 'Flower Clock'], [5026, 'Observatory'], [5029, 'Solstice']],
  'muster kurz': [[5000, 'Courtyard Tiles'], [5003, 'Lilac Bed'], [5006, 'Winter Window'], [5011, 'Garden Window']],
  'muster mittel': [[5000, 'Riad'], [5001, 'Farmhouse Parlor'], [5004, 'Sugar Icing'], [5006, 'Royal Blue'], [5011, 'Fountain Court'], [5013, 'Sun Tiles']],
  'muster lang': [[5001, 'Flower Meadow'], [5004, 'Rose Carpet'], [5005, 'Treasury'], [5009, 'Stained Glass'], [5011, 'Lemon Garden']],
};

// Zweite Lieferung: bunter und schwieriger, ausgesucht am 29.12.2026
const NEU = {
  'mandala meister': [[7000, 'Carousel'], [7001, 'Rosette Window'], [7002, 'Sultan\'s Palace'], [7004, 'Confetti Rain'], [7005, 'Magic Wheel'], [7006, 'Peacock Throne'], [7008, 'Night Cathedral'], [7009, 'Summer Party'], [7011, 'Imperial Crown'], [7013, 'Tropical Bloom'], [7014, 'Cotton Candy'], [7017, 'Emerald Palace'], [7018, 'Catherine Wheels'], [7019, 'Sea of Blossoms'], [7020, 'Lagoon Magic'], [7022, 'Riot of Color']],
  'mandala mittel': [[7000, 'Forest Crown'], [7008, 'Masquerade'], [7011, 'Turquoise Dream'], [7020, 'Spice Market'], [7026, 'Lime Blossom'], [7029, 'Star of Hearts'], [7036, 'Garnet Wreath']],
  'mandala lang': [[7000, 'Gold Coins'], [7001, 'Hummingbird'], [7002, 'Fairy-Tale Garden'], [7008, 'Carbuncle'], [7011, 'Funfair'], [7013, 'Lotus Pond'], [7020, 'Ruby Crown'], [7029, 'Dahlia Wheel'], [7036, 'Royal Robe'], [7037, 'Fiesta']],
  'muster meister': [[7000, 'Star Carpet'], [7001, 'Amethyst Garden'], [7004, 'Flower Parquet'], [7005, 'Berry Meadow']],
  'muster lang': [[7001, 'Fire Lilies'], [7003, 'Blossom Window'], [7011, 'Star Flowers'], [7016, 'Princess Garden']],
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

const baue = (auswahl) => Object.entries(auswahl).map(([k, liste]) => liste.map(([start, titel]) => {
  const [art, stufe] = k.split(' '), id = `${art}-${slug(titel)}`;
  if (alt.has(id)) return alt.get(id);
  const { palette, ...b } = erzeuge(art, stufe, start);
  return { ...b, id, titel };
}));
const reihen = baue(AUSWAHL);
reihen.push(schmuck().map((b) => alt.get(b.id) ?? b));

// Gemischt über Arten und Stufen: jede Reihe gleichmäßig über den Katalog verteilen
const mische = (reihen) => reihen.flatMap((r, k) => r.map((b, i) => ({ b, ort: (i + 0.5) / r.length + k * 1e-3 }))).sort((a, b) => a.ort - b.ort).map(({ b }) => b);
const alle = [...mische(baue(NEU)), ...mische(reihen)]; // Neues zuerst
for (const id of alt.keys()) if (!alle.some((b) => b.id === id)) throw new Error(`Veröffentlichtes Bild ${id} fehlt in der Auswahl`);

// Freie Motive in eigener Datei: Sie sind groß, die Bibliothek soll nicht auf sie warten müssen
const motivZiel = new URL('public/bilder/motive.json', wurzel);
const motivAlt = new Map((fs.existsSync(motivZiel) ? JSON.parse(fs.readFileSync(motivZiel, 'utf8')) : []).map((b) => [b.id, b]));
const fehlt = NAMEN.filter((n) => !motivAlt.has(`figur-${n}`));
await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 1) }, async () => {
  for (let n; (n = fehlt.shift());) {
    await new Promise((ja, nein) => execFile(process.execPath, [new URL('figuren.mjs', import.meta.url).pathname, n], (e) => (e ? nein(e) : ja())));
    motivAlt.set(`figur-${n}`, JSON.parse(fs.readFileSync(new URL(`zwischen/${n}.json`, wurzel), 'utf8'))[0]);
  }
}));
for (const id of motivAlt.keys()) if (!NAMEN.includes(id.slice(6))) throw new Error(`Veröffentlichtes Motiv ${id} fehlt`);
const motive = NAMEN.map((n) => motivAlt.get(`figur-${n}`));
const fehler = [...alle, ...motive].flatMap((b) => pruefe(b).map((f) => `${b.id}: ${f}`));
if (fehler.length) throw new Error(fehler.join('\n'));
fs.writeFileSync(ziel, JSON.stringify(alle));
fs.writeFileSync(motivZiel, JSON.stringify(motive));
for (const [l, z] of [[alle, ziel], [motive, motivZiel]]) console.log(`${l.length} Bilder, ${Math.round(fs.statSync(z).size / 1024)} KB`);
