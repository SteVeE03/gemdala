import test from 'node:test';
import assert from 'node:assert/strict';
import { erzeuge } from '../public/js/generator.js';
import { pruefe } from '../public/js/bild.js';

/** Frische Bilder von..bis einer Art und Stufe. Je Datei ein Teil, damit Node sie nebeneinander prüft; zusammen 200. */
export function pruefeStufe(art, stufe, von = 0, bis = 200) {
  test(`frische Bilder ${von} bis ${bis}: ${art} ${stufe}`, () => {
    for (let i = von; i < bis; i++) assert.deepEqual(pruefe(erzeuge(art, stufe, 1000 + i)), [], `${art} ${stufe}, Start ${1000 + i}`);
  });
}
