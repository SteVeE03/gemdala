// Berechnet die Schliff-Texturen einmal vorab: node werkzeug/schliffe.mjs
import fs from 'node:fs';
import { alleSchliffe, falte } from '../public/js/zeichner.js';
fs.writeFileSync(new URL('../public/bilder/schliffe.bin', import.meta.url), falte(alleSchliffe()));
