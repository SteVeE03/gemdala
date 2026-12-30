import { pruefeStufe } from './hilfe.js';
// Entsteht nur in der Werkstatt, nicht in der App, und braucht je Bild Sekunden: eine Stichprobe genügt.
// Manche Startwerte (etwa 1020) enden mit „Kein passendes Bild gefunden“, weil Muster selten 12 Zahlen erreichen.
pruefeStufe('muster', 'meister', 0, 6);
