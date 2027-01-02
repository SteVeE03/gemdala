// WebGL2-Zeichner: Papier, Mulden, Zahlen, Schatten, Steine, Sternreflexe, Partikel, Steinleiste.
import { STEINE, SCHLIFFE, SCHLIFF_NAMEN, MAX_ZAHLEN, rgb, umriss } from './steine.js';

const TEX = 256, RAND = 1.3, ZELLE = 72;
export const FLUGDAUER = 0.36;
const MAX_PARTIKEL = 400;

// ------------------------------------------------------------ Schliff-Texturen

const streu = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Eine Schicht: rg = Neigung der Facette, b = Randabstand (−0,3…0,7 halbe Breiten), a = Kennung der Facette. */
export function schliffBild(name, glatt) {
  const A = SCHLIFFE[name], aus = new Uint8Array(TEX * TEX * 4);
  const rand = umriss(name, false, 72).map(([x, y]) => [x * A, y]);
  const stufig = name === 'quadrat' || name === 'baguette';
  const ebenen = [];
  const lage = (stufe, n, versatz, hoehe, steigung) => {
    for (let k = 0; k < n; k++) {
      const w = versatz + (2 * Math.PI * k) / n, c = Math.cos(w), s = Math.sin(w);
      ebenen.push([c, s, Math.max(...rand.map(([x, y]) => x * c + y * s)), hoehe, steigung, streu(stufe, k + 1)]);
    }
  };
  if (stufig) { lage(1, 4, 0, 0, 1.7); lage(2, 4, 0, 0.16, 0.9); lage(3, 4, 0, 0.3, 0.42); lage(4, 4, Math.PI / 4, 0.02, 1.5); }
  else if (name === 'trillion') { lage(1, 3, Math.PI / 3, 0, 1.5); lage(2, 6, 0, 0.1, 0.95); lage(3, 3, Math.PI / 3, 0.2, 0.5); lage(4, 3, 0, 0.02, 1.2); }
  else { lage(1, 16, Math.PI / 16, 0, 1.35); lage(2, 8, 0, 0.13, 0.85); lage(3, 8, Math.PI / 8, 0.27, 0.5); }
  const tafel = stufig ? 0.46 : 0.5;
  for (let j = 0, o = 0; j < TEX; j++) for (let i = 0; i < TEX; i++, o += 4) {
    const qx = (((i + 0.5) / TEX) * 2 - 1) * RAND, qy = (((j + 0.5) / TEX) * 2 - 1) * RAND, x = qx * A, y = qy;
    let d2 = Infinity, innen = false, gx = 0, gy = 0;
    for (let a = 0, b = rand.length - 1; a < rand.length; b = a++) {
      const [ax, ay] = rand[a], [bx, by] = rand[b], ux = bx - ax, uy = by - ay, vx = x - ax, vy = y - ay;
      const t = Math.max(0, Math.min(1, (vx * ux + vy * uy) / (ux * ux + uy * uy || 1)));
      const ex = vx - t * ux, ey = vy - t * uy, q = ex * ex + ey * ey;
      if (q < d2) { d2 = q; gx = -ex; gy = -ey; }
      if (ay > y !== by > y && x < (ux * (y - ay)) / uy + ax) innen = !innen;
    }
    const d = innen ? Math.sqrt(d2) : -Math.sqrt(d2);
    let nx = 0, ny = 0, id = 0.5;
    if (glatt) {
      nx = (qx / A) * 0.8; ny = qy * 0.8;
      const saum = Math.max(0, 1 - Math.max(0, d) / 0.28), l = Math.sqrt(d2) || 1;
      nx = nx * (1 - saum * 0.6) + (gx / l) * saum * 0.6; ny = ny * (1 - saum * 0.6) + (gy / l) * saum * 0.6;
    } else {
      let z = tafel, e = null;
      for (const p of ebenen) { const h = p[3] + p[4] * (p[2] - p[0] * x - p[1] * y); if (h < z) { z = h; e = p; } }
      if (e) { const l = Math.hypot(1, e[4]); nx = (e[0] * e[4]) / l; ny = (e[1] * e[4]) / l; id = e[5]; }
      else {
        // Durch die Tafel sieht man die gespiegelten Unterseiten
        const w = Math.atan2(y, x), rho = Math.hypot(qx, qy);
        if (stufig) {
          const quer = Math.abs(qx) - 1 + (1 / A) > 0 && (Math.abs(qx) - 1) * A > Math.abs(qy) - 1, k = quer ? (qx > 0 ? 0 : 2) : qy > 0 ? 1 : 3;
          const e2 = Math.min((1 - Math.abs(qx)) * A, 1 - Math.abs(qy)), ring = Math.floor(e2 / 0.2);
          id = streu(ring + 7, k + 1); nx = [0.2, 0, -0.2, 0][k]; ny = [0, 0.2, 0, -0.2][k];
        } else {
          const k = Math.floor((w / Math.PI) * 8 + 8), ring = rho > 0.3 ? 0 : 1;
          id = ring ? streu(21, k >> 1) : streu(11, k); const m = (Math.floor(w / (Math.PI / 8)) + 0.5) * (Math.PI / 8), n = k % 2 ? 0.24 : -0.2;
          nx = Math.cos(m) * n; ny = Math.sin(m) * n;
        }
      }
    }
    aus[o] = (nx * 0.5 + 0.5) * 255; aus[o + 1] = (ny * 0.5 + 0.5) * 255;
    aus[o + 2] = Math.max(0, Math.min(1, d + 0.3)) * 255; aus[o + 3] = id * 255;
  }
  return aus;
}
let schichten = null; // überlebt einen Kontextverlust

/**
 * Lädt die vorberechneten Schliffe (werkzeug/schliffe.mjs). Sie erst auf dem Gerät auszurechnen kostet über eine Sekunde
 * und bleibt nur der Notnagel. Kanäle liegen einzeln und als Differenz zum linken Nachbarn, so packt gzip sie viel kleiner.
 */
export async function ladeSchliffe(url = 'bilder/schliffe.bin') {
  try {
    const a = await fetch(url);
    if (a.ok) schichten ??= entfalte(new Uint8Array(await a.arrayBuffer()));
  } catch { /* dann eben rechnen */ }
}
const SCHICHTEN = SCHLIFF_NAMEN.length * 2, FLAECHE = TEX * TEX;
export const alleSchliffe = () => [false, true].flatMap((g) => SCHLIFF_NAMEN.map((n) => schliffBild(n, g)));
export function falte(bilder) {
  const aus = new Uint8Array(SCHICHTEN * FLAECHE * 4); let o = 0;
  for (const b of bilder) for (let k = 0; k < 4; k++) for (let i = 0, vor = 0; i < FLAECHE; i++) { const v = b[i * 4 + k]; aus[o++] = v - vor; vor = v; }
  return aus;
}
export function entfalte(roh) {
  if (roh.length !== SCHICHTEN * FLAECHE * 4) throw new Error('Schliffe unvollständig');
  let o = 0;
  return Array.from({ length: SCHICHTEN }, () => {
    const b = new Uint8Array(FLAECHE * 4);
    for (let k = 0; k < 4; k++) for (let i = 0, v = 0; i < FLAECHE; i++) { v = (v + roh[o++]) & 255; b[i * 4 + k] = v; }
    return b;
  });
}

function papierBild() {
  const N = 256, h = new Float32Array(N * N);
  for (const [z, st] of [[4, 0.8], [8, 0.9], [32, 0.5], [128, 0.55], [256, 0.4]]) {
    const g = Array.from({ length: z * z }, (_, i) => streu(i % z, Math.floor(i / z) + z));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i / N) * z, y = (j / N) * z, xi = x | 0, yi = y | 0, f = (t) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi);
      const p = (a, b) => g[((yi + b) % z) * z + ((xi + a) % z)];
      h[j * N + i] += st * ((p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v);
    }
  }
  const a = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = h[j * N + i] - h[((j + 1) % N) * N + ((i + 1) % N)];
    a[j * N + i] = Math.max(0, Math.min(255, 128 + k * 150));
  }
  return a;
}

function zifferBild() {
  const c = document.createElement('canvas');
  c.width = ZELLE * (MAX_ZAHLEN + 1); c.height = ZELLE * 2;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  for (let r = 0; r < 2; r++) {
    x.font = `${r ? 700 : 500} ${ZELLE * 0.72}px system-ui, -apple-system, sans-serif`;
    for (let i = 0; i < MAX_ZAHLEN; i++) x.fillText(i + 1, ZELLE * (i + 0.5), ZELLE * (r + 0.54));
    x.lineWidth = ZELLE * 0.11; x.lineCap = x.lineJoin = 'round';
    x.beginPath(); x.moveTo(ZELLE * (MAX_ZAHLEN + 0.24), ZELLE * (r + 0.53)); x.lineTo(ZELLE * (MAX_ZAHLEN + 0.43), ZELLE * (r + 0.71)); x.lineTo(ZELLE * (MAX_ZAHLEN + 0.76), ZELLE * (r + 0.32)); x.stroke();
  }
  return c;
}

// ------------------------------------------------------------ Shader

const KOPF = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 u_flaeche; uniform vec4 u_sicht; uniform vec2 u_mitte; uniform float u_zeit; uniform int u_art;
uniform int u_gewaehlt; uniform float u_welle; uniform float u_ruhig;
uniform vec3 u_kipp; // Schwerkraft auf dem Bildschirm, z = 1: Sensor an. Alles 0: die Steine funkeln von selbst
const vec2 LICHT = vec2(-0.62, -0.78); const vec3 BRUCH = vec3(-.34, 0., .34);
mat2 dreh(float w){ float c=cos(w), s=sin(w); return mat2(c,s,-s,c); }
// Mit Sensor läuft die Uhr der Steine langsamer, das Kippen führt. Jeder Stein antwortet auf eine eigene Richtung.
float uhr(){ return u_zeit*(1.-.6*u_kipp.z); }
float kipp(float s){ return .55*dot(u_kipp.xy, vec2(cos(s*44.), sin(s*44.))); }
vec4 schirm(vec2 p){ return vec4(p.x/u_flaeche.x*2.-1., 1.-p.y/u_flaeche.y*2., 0., 1.); }
`;
const STEIN_ATTR = `
layout(location=0) in vec2 e; layout(location=1) in vec4 ort; layout(location=2) in vec4 form; layout(location=3) in vec4 flug;
float glanz(float s, vec2 p){
  // Zwei unabhängige Takte je Stein, ein Lichtband, das alle 13 s schräg über das Bild zieht, und ein Aufblitzen beim Landen
  float a = fract(s*7.31), b = fract(s*13.7), c = fract(s*41.3);
  float g = max(pow(max(0., sin(uhr()*(.6+.6*a) + s*97. + kipp(s)*14.)), 34.), .85*pow(max(0., sin(uhr()*(1.+.7*b) + s*211. + kipp(b)*17.)), 64.));
  float band = mod(dot(p, vec2(.8,.6)) - uhr()*150. + (u_kipp.x+u_kipp.y)*770., 1950.) - 975.;
  g += .85*exp(-band*band/11000.)*smoothstep(.25, .8, c);
  float seit = u_zeit-flug.x-${FLUGDAUER}; g += step(0., seit)*exp(-seit*3.2)*.9;
  float w = (length(p)-u_welle)/42.; return min(1.5, g + 1.2*exp(-w*w)*step(0., u_welle)*(.5+.5*b));
}
`;

const V_STEIN = `${KOPF}${STEIN_ATTR}
uniform vec3 u_dunkel[${MAX_ZAHLEN}]; uniform vec3 u_mittel[${MAX_ZAHLEN}]; uniform vec3 u_hell[${MAX_ZAHLEN}]; uniform vec2 u_wesen[${MAX_ZAHLEN}];
out vec2 q; flat out float schicht; flat out vec4 lage; flat out vec3 fd; flat out vec3 fm; flat out vec3 fh; flat out vec4 mix4; flat out float px;
void main(){
  float t = (u_zeit-flug.x)/${FLUGDAUER}; bool gesetzt = flug.w>.5; bool da = gesetzt && t>=1.;
  bool zeigen = u_art==0 ? !da : (u_art<3 ? da : gesetzt && t>=0. && t<1.);
  if(!zeigen){ gl_Position = vec4(2.,2.,0.,1.); return; }
  float g = 1., dr = ort.z; vec2 p = ort.xy, hoch = vec2(0.);
  if(u_art>=3 && u_ruhig<.5){
    float f = 1.-pow(1.-t, 2.6); g = mix(2.1, 1., f) - .1*sin(clamp((t-.72)/.28,0.,1.)*3.1416);
    p += (1.-f)*flug.yz; dr += (1.-f)*(ort.w-.5)*9.;
  }
  int z = int(form.w+.5); vec2 h = form.xy*.5*g; float w = dr+u_sicht.w;
  q = e*${RAND}; vec2 s = dreh(w)*(q*h*u_sicht.z);
  if(u_art==1) s = s*1.05 - LICHT*form.y*u_sicht.z*.12;
  if(u_art==3) s -= LICHT*form.y*u_sicht.z*(.07+.5*(g-1.));
  gl_Position = schirm(u_mitte + dreh(u_sicht.w)*((p-u_sicht.xy)*u_sicht.z) + s);
  schicht = form.z; lage = vec4(cos(w), sin(w), h); fd=u_dunkel[z]; fm=u_mittel[z]; fh=u_hell[z];
  mix4 = vec4(ort.w, glanz(ort.w, ort.xy), u_wesen[z]); px = form.y*u_sicht.z*g;
  if(u_art==0) mix4 = vec4(z==u_gewaehlt ? 1. : 0., 0., 0., 0.);
}`;

const F_STEIN = `${KOPF}
uniform sampler2DArray u_schliff;
in vec2 q; flat in float schicht; flat in vec4 lage; flat in vec3 fd; flat in vec3 fm; flat in vec3 fh; flat in vec4 mix4; flat in float px;
out vec4 aus;
vec4 lies(vec2 p){ return texture(u_schliff, vec3(p/${RAND}*.5+.5, schicht)); }
float rand(vec2 p){ return lies(p).b - .3; }
void main(){
  mat2 R = mat2(lage.x, lage.y, -lage.y, lage.x);
  if(u_art==0){
    vec2 L = transpose(R)*LICHT*lage.w/lage.zw; float d = rand(q), aa = max(1.4/px, .02);
    float drin = smoothstep(-aa, aa, d), weich = max(.1, 1.2/px);
    float schatten = 1.-smoothstep(-weich, weich*1.6, rand(q+L*.2));
    float licht = 1.-smoothstep(-weich*.6, weich, rand(q-L*.13));
    float lippe = (1.-drin)*smoothstep(-.24, -.02, rand(q+L*.1))*.75;
    float wahl = mix4.x;
    vec4 c = vec4(vec3(.27,.20,.24), 1.)*drin*(.07 + .40*schatten + wahl*(.24+.10*schatten));
    float w = max(drin*licht*(1.-schatten)*(.85-.35*wahl), lippe);
    aus = c*(1.-w) + vec4(w); return;
  }
  if(u_art==1 || u_art==3){
    float r0 = rand(q), a = smoothstep(-.27, .3, r0)*(u_art==1 ? .48 : .3);
    // Durch Glas fällt farbiges Licht in den Schatten
    float durch = mix(.85, .3, mix4.z); vec3 c = mix(vec3(.16,.08,.14), mix(fm, fh, .3), smoothstep(-.3, .02, r0)*durch);
    aus = vec4(c*a, a); return;
  }
  vec4 t = lies(q); float d = t.b-.3, aa = max(1.1/px, .012), deck = smoothstep(-aa, aa, d);
  if(deck<=0.) discard;
  float s = mix4.x, gl = mix4.y, glatt = mix4.z, bunt = mix4.w;
  vec2 n0 = t.rg*2.-1.; vec2 n = R*n0; float wackel = (s-.5)*1.1; n = dreh(wackel)*n;
  vec3 N = vec3(n, sqrt(max(.05, 1.-dot(n,n))));
  vec3 L1 = normalize(vec3(LICHT, .95)), H = normalize(L1+vec3(0.,0.,1.));
  float diff = dot(N, L1); vec3 f; float klein = 1.-smoothstep(4.5, 13., px);
  if(glatt>.5){
    float k = clamp(diff*.62+.3+.22*max(0., dot(n, -LICHT)), 0., 1.);
    f = k<.5 ? mix(fd, fm, smoothstep(-.1,.5,k)) : mix(fm, fh, (k-.5)*1.5);
    f += pow(max(0., dot(N,H)), 46.)*.95;
    vec2 lauf = vec2(cos(uhr()*.7+s*40.), sin(uhr()*.9+s*23.))*.34 + u_kipp.xy*.4;
    vec2 hin = n0-lauf; f += pow(max(0., 1.-length(hin)*1.15), 5.)*.45;
    vec3 lustre = .5+.5*cos(6.283*(vec3(0.,.33,.67) + n.x*.5 + n.y*.35 + s*3. + u_zeit*.07)); f *= bunt>.5 ? vec3(1.) : .96+.075*lustre;
    if(bunt>.5){ vec3 r = .5+.5*cos(6.283*(vec3(0.,.33,.67)+ n.x*.42+n.y*.3+s*2.+u_zeit*.03)); f = mix(f, f*(.74+.42*r), .55); }
    f = mix(f, mix(fm, fh, .45)*1.08, gl*.4) + gl*exp(-dot(hin,hin)*13.);
  } else {
    // Glasdiamant: vorn die Facetten, durch die Tafel gespiegelt die Unterseite, je Farbkanal leicht versetzt gebrochen.
    // Linear in Kennung und Neigung, damit an Facettenkanten keine falschen hellen Linien entstehen.
    float ph = s*17. + kipp(s)*7. + uhr()*(.42+.3*s) + u_sicht.w*2.;
    vec4 t2 = lies(-q*.62); vec2 n2 = t2.rg*2.-1.;
    float tafel = 1.-smoothstep(.12, .42, length(n0));
    if(int(schicht+.5)==4){
      // Prinzessschliff: Durch die Tafel des Quadrats sieht man einen Stern aus zweimal acht Facetten
      float ring = step(.5, max(abs(q.x)+abs(q.y)*.41, abs(q.y)+abs(q.x)*.41)), k = floor(atan(q.y, q.x)*1.27324+8.+ring*.5), m = (k+.5-ring*.5)*.7854;
      n2 = vec2(cos(m), sin(m))*(mod(k, 2.)<.5 ? .2 : -.17); t2.a = .3+.42*fract(k*.381+ring*.47);
      tafel = 1.15-1.15*smoothstep(.66, .7, max(abs(q.x), abs(q.y)));
    }
    vec3 vorn = .5 + (t.a-.5)*(1.1+.35*sin(ph*1.7)) + .74*(n0.x*cos(ph+BRUCH) + n0.y*sin(ph+BRUCH));
    vec3 innen = .5 + (t2.a-.5)*1.25 - .95*(n2.x*cos(ph*1.3+BRUCH*1.6) + n2.y*sin(ph*1.3+BRUCH*1.6));
    vec3 v = mix(vorn, innen, tafel*.62*(1.-klein));
    v = mix(vec3(clamp(diff*.78+.14, 0., 1.)), v, mix(.72, .5, klein));
    v = mix(smoothstep(.24, .78, v), vec3(.56+.44*(s-.5)+.24*sin(uhr()*(.7+.6*s)+s*70.+kipp(s)*12.)), klein*.6);
    // Dunkle Tiefe, satte Mitte, klares Licht: der Sprung dazwischen macht das Glas
    float farbig = smoothstep(.18, .3, max(fm.r, max(fm.g, fm.b))); // Onyx bleibt schwarz
    vec3 licht = mix(fh*mix(.7, 1., farbig), vec3(1.), .42*farbig);
    f = mix(mix(fd*.6, fm, smoothstep(.04, .5, v)), licht, pow(clamp(v*2.-1., 0., 1.), vec3(1.7)));
    f += fm*.1;
    float facette = v.g;
    f += smoothstep(.9, 1., facette)*max(0.,diff)*.75*farbig*(1.-klein);
    // Einzelne Facetten blitzen in Regenbogenfarben. Kennung unverwaschen lesen und an den Kanten ausblenden.
    float id = texelFetch(u_schliff, ivec3(clamp((q/${RAND}*.5+.5)*${TEX}., 0., ${TEX - 1}.), int(schicht+.5)), 0).a;
    float fest = (1.-smoothstep(.015, .05, abs(t.a-id)))*(1.-klein);
    float zuck = pow(max(0., sin(uhr()*(.9+1.1*fract(id*9.7+s)) + id*61. + s*83. + kipp(fract(id*9.7+s))*16.)), 10.);
    vec3 feuer = .5+.5*cos(6.283*(vec3(0.,.33,.67) + id*3. + s*5. + u_zeit*.05));
    f = mix(f, .5+feuer*.62, zuck*fest*.85);
    // Aufleuchten: satte Farbe mit weißem Kern. Nur Weiß sähe auf hellem Papier blass aus.
    vec2 m0 = q + transpose(R)*vec2(.16,.2); float weiss = mix(smoothstep(.5, .74, facette), exp(-dot(m0,m0)*4.5), klein);
    f = mix(f, mix(mix(fm, fh, .42)*1.14, vec3(1.), weiss), clamp(gl*1.15, 0., 1.)*mix(.25+.75*smoothstep(.2,.55,facette), .8, klein));
    // Glaskante: heller Saum innen, dort wo das Licht wieder austritt
    vec2 aussen = -transpose(R)*LICHT; float saum = smoothstep(.02,.07,d)*(1.-smoothstep(.07,.17,d));
    f += (fh*.6+.25)*saum*max(0., dot(normalize(q+1e-4), aussen))*.75*(1.-klein*.5);
  }
  f *= mix(.62, 1., smoothstep(0., .13, d));
  aus = vec4(min(f, 1.)*deck, deck);
}`;

const V_STERN = `${KOPF}${STEIN_ATTR}
uniform vec3 u_mittel[${MAX_ZAHLEN}]; uniform vec3 u_hell[${MAX_ZAHLEN}];
out vec2 q; out float a; flat out vec3 fm;
void main(){
  float g = glanz(ort.w, ort.xy), an = step(mix(.8, .3, smoothstep(5., 15., min(form.x,form.y)*u_sicht.z)), fract(ort.w*31.7)); a = smoothstep(.3, .95, g)*an;
  if(flug.w<.5 || u_zeit-flug.x<${FLUGDAUER} || a<=.01){ gl_Position=vec4(2.,2.,0.,1.); return; }
  float gr = clamp(min(form.x,form.y)*u_sicht.z*1.3, 9., 62.)*(.55+.45*a); q=e; int z=int(form.w+.5); fm = mix(u_mittel[z], u_hell[z], .35);
  vec2 m = LICHT*min(form.x,form.y)*u_sicht.z*.2;
  gl_Position = schirm(u_mitte + dreh(u_sicht.w)*((ort.xy-u_sicht.xy)*u_sicht.z) + m + dreh(.2)*e*gr);
}`;
const F_STERN = `${KOPF}
in vec2 q; in float a; flat in vec3 fm; out vec4 aus;
void main(){ vec2 p=abs(q); float r=max(0.,1.-length(q));
  float s = r*r*1.7*(exp(-p.x*22.)+exp(-p.y*22.)) + exp(-dot(q,q)*26.) + .22*r*r*r; s=clamp(s*a,0.,1.); aus=vec4(mix(fm, vec3(1.), smoothstep(.62,.2,length(q)))*s, s); }`;

const V_ZAHL = `${KOPF}${STEIN_ATTR}
out vec2 uv; flat out float deck; flat out float stark;
void main(){
  int z=int(form.w+.5); float h=min(form.x,form.y)*u_sicht.z; bool da = flug.w>.5 && u_zeit-flug.x>=0.;
  stark = z==u_gewaehlt ? 1. : 0.; deck = smoothstep(10.5, 14.5, h)*(stark>.5?1.:.72);
  if(da || deck<=0.){ gl_Position=vec4(2.,2.,0.,1.); return; }
  float g = min(h*.44, 17.)*(stark>.5?1.08:1.);
  uv = vec2((float(z)+e.x*.5+.5)/${MAX_ZAHLEN + 1}., (stark+e.y*.5+.5)/2.);
  gl_Position = schirm(u_mitte + dreh(u_sicht.w)*((ort.xy-u_sicht.xy)*u_sicht.z) + e*g);
}`;
const F_ZAHL = `${KOPF}
uniform sampler2D u_bild; in vec2 uv; flat in float deck; flat in float stark; out vec4 aus;
void main(){ float a=texture(u_bild,uv).a*deck; aus=vec4(mix(vec3(.36,.30,.33),vec3(.16,.08,.15),stark)*a,a); }`;

const V_VOLL = `${KOPF} layout(location=0) in vec2 e; out vec2 p; void main(){ p=(e*.5+.5)*u_flaeche; gl_Position=schirm(p); }`;
const F_PAPIER = `${KOPF}
uniform sampler2D u_bild; in vec2 p; out vec4 aus;
void main(){
  vec2 w = transpose(dreh(u_sicht.w))*(p-u_mitte)/u_sicht.z+u_sicht.xy; float z = clamp(u_sicht.z, .6, 1.6);
  float k = texture(u_bild, w*z/210.).r-.5;
  vec2 m = (p-u_mitte)/max(u_flaeche.x,u_flaeche.y); float v = dot(m,m);
  aus = vec4(vec3(.968,.945,.903)+k*.115-v*.09, 1.);
}`;
const F_LEISTE = `${KOPF}
uniform float u_oben; in vec2 p; out vec4 aus;
void main(){ float d=p.y-u_oben; float a=smoothstep(-.5,.5,d); float s=(1.-a)*.16*exp(d/7.)*step(-40.,d);
  aus=vec4(vec3(.988,.974,.945)*a + vec3(.24,.10,.22)*s, a+s); aus.rgb-=vec3(.07)*a*exp(-abs(d-.8)*1.4); }`;

const V_MARKE = `${KOPF}
layout(location=0) in vec2 e; layout(location=1) in vec4 ort; layout(location=2) in vec4 form;
out vec2 q; flat out vec4 m; flat out float z;
void main(){ q=e*ort.z; m=vec4(ort.z, ort.w, form.xy); z=form.w; gl_Position=schirm(ort.xy+q); }`;
const F_MARKE = `${KOPF}
uniform sampler2D u_bild; uniform vec3 u_mittel[${MAX_ZAHLEN}]; in vec2 q; flat in vec4 m; flat in float z; out vec4 aus;
void main(){
  float r=length(q), R=m.x-2.5, wahl=m.z, fertig=m.w; int i=int(z+.5);
  vec3 tinte=vec3(.29,.13,.29), ring=mix(u_mittel[i], tinte, .25);
  float band=1.-smoothstep(1.1,2.1,abs(r-R)); float w=atan(q.x,-q.y)/6.28318; w=w<0.?w+1.:w;
  float voll=step(w, m.y)*step(.001,m.y);
  float a=band*(voll>.5?1.:.18)*max(wahl, .0); vec3 f=ring;
  vec2 u=q/(m.x*1.15); float zelle=fertig>.5?${MAX_ZAHLEN}.:z;
  float t=abs(u.x)<1.&&abs(u.y)<1. ? texture(u_bild, vec2((zelle+u.x*.5+.5)/${MAX_ZAHLEN + 1}., (max(wahl,fertig)+u.y*.5+.5)/2.)).a : 0.;
  t*= wahl>.5||fertig>.5 ? 1. : .72;
  f=mix(f,tinte,t); a=max(a,t); aus=vec4(f*a,a);
}`;

const V_PARTIKEL = `${KOPF}
layout(location=0) in vec2 e; layout(location=1) in vec4 ort; layout(location=2) in vec4 form;
out vec2 q; flat out vec4 f; void main(){ q=e; f=form; gl_Position=schirm(ort.xy+dreh(ort.w)*e*ort.z); }`;
const F_PARTIKEL = `${KOPF}
in vec2 q; flat in vec4 f; out vec4 aus;
void main(){ float a=clamp((1.-abs(q.x)-abs(q.y))*2.2,0.,1.)*f.a; aus=vec4(f.rgb*a,a); }`;

// ------------------------------------------------------------ Zeichner

/** Ohne Facetten? Onyx und Türkis bekommen im Quadrat welche, sonst fielen sie im Mosaik als matte Kissen heraus. */
const glatt = (p) => +(STEINE[p.stein].art === 'cabochon' && !(p.schliff === 'quadrat' && ['onyx', 'tuerkis'].includes(p.stein)));

export class Zeichner {
  constructor(flaeche) {
    this.flaeche = flaeche;
    this.weg = false;
    flaeche.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.weg = true; });
    flaeche.addEventListener('webglcontextrestored', () => { this.#richteEin(); this.weg = false; this.beiRueckkehr?.(); });
    this.gl = flaeche.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
    if (!this.gl) throw new Error('WebGL2 fehlt');
    this.partikel = Array.from({ length: MAX_PARTIKEL }, () => ({ rest: 0 }));
    this.naechstes = 0;
    this.pDaten = new Float32Array(MAX_PARTIKEL * 8);
    this.breite = this.hoehe = 1; this.dichte = 1;
    this.#richteEin();
  }

  /** Erst alles übersetzen lassen, dann nachfragen: So arbeitet der Grafiktreiber die Programme nebeneinander ab. */
  #programme(quellen) {
    const gl = this.gl, da = Object.entries(quellen).map(([name, texte]) => {
      const p = gl.createProgram(), teile = texte.map((text, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); return s; });
      gl.linkProgram(p);
      return [name, p, teile];
    });
    return Object.fromEntries(da.map(([name, p, teile]) => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${teile.map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
      for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
      return [name, { p, u }];
    }));
  }

  #richteEin() {
    const gl = this.gl;
    this.prog = this.#programme({
      stein: [V_STEIN, F_STEIN], stern: [V_STERN, F_STERN], zahl: [V_ZAHL, F_ZAHL], papier: [V_VOLL, F_PAPIER],
      leiste: [V_VOLL, F_LEISTE], marke: [V_MARKE, F_MARKE], partikel: [V_PARTIKEL, F_PARTIKEL],
    });
    this.ecken = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ecken);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    schichten ??= alleSchliffe();
    this.tSchliff = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tSchliff);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, TEX, TEX, schichten.length);
    schichten.forEach((b, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TEX, TEX, 1, gl.RGBA, gl.UNSIGNED_BYTE, b));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const flach = (lade) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t); lade(); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return t;
    };
    gl.activeTexture(gl.TEXTURE1);
    this.tPapier = flach(() => { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, papierBild()); });
    this.tZiffer = flach(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, zifferBild()));

    this.haupt = this.#satz(); this.skizze = this.#satz(); this.ablage = this.#satz();
    this.marken = this.#satz(); this.staub = this.#satz();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (this.bild) this.setzeBild(this.bild, this.steine, this.gesetzt);
  }

  /** Instanzenpuffer: fester Teil (Ort, Form) und beweglicher Teil (Flug, gesetzt). */
  #satz() {
    const gl = this.gl, s = { vao: gl.createVertexArray(), fest: gl.createBuffer(), flug: gl.createBuffer(), n: 0 };
    gl.bindVertexArray(s.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ecken);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.fest);
    for (const [i, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, s.flug);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);
    return s;
  }

  #fuelle(satz, steine, paare, gesetzt) {
    const gl = this.gl, a = new Float32Array(steine.length * 8), f = new Float32Array(steine.length * 4);
    steine.forEach((s, i) => {
      const p = paare[s.z];
      a.set([s.x, s.y, s.w, s.saat ?? streu(i + 1, 3), s.l, s.b, SCHLIFF_NAMEN.indexOf(p.schliff) + SCHLIFF_NAMEN.length * glatt(p), s.z], i * 8);
      f[i * 4] = -100; f[i * 4 + 3] = gesetzt[i];
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, satz.fest); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, satz.flug); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW);
    satz.n = steine.length; satz.daten = f; satz.neu = false;
  }

  setzeBild(bild, steine, gesetzt) {
    Object.assign(this, { bild, steine, gesetzt, flugEnde: 0 });
    this.#fuelle(this.haupt, steine, bild.steine, gesetzt);
  }

  /** Stein i fliegt ab Zeitpunkt `start` (Sekunden) aus (dx, dy) heran. */
  flug(i, start, dx, dy) { this.haupt.daten.set([start, dx, dy, 1], i * 4); this.haupt.neu = true; this.flugEnde = Math.max(this.flugEnde, start + FLUGDAUER + 0.1); }

  groesse(breite, hoehe, dichte) {
    Object.assign(this, { breite, hoehe, dichte });
    const w = Math.round(breite * dichte), h = Math.round(hoehe * dichte);
    if (this.flaeche.width !== w) this.flaeche.width = w;
    if (this.flaeche.height !== h) this.flaeche.height = h;
  }

  funke(x, y, vx, vy, groesse, dauer, farbe) {
    const p = this.partikel[this.naechstes++ % MAX_PARTIKEL];
    Object.assign(p, { x, y, vx, vy, groesse, dauer, rest: dauer, w: Math.random() * 6, farbe });
  }

  #nutze(name, o) {
    const gl = this.gl, { p, u } = this.prog[name];
    gl.useProgram(p);
    gl.uniform2f(u.u_flaeche, o.b, o.h);
    if (u.u_sicht) gl.uniform4f(u.u_sicht, o.sicht.x, o.sicht.y, o.sicht.s, o.sicht.w);
    if (u.u_mitte) gl.uniform2f(u.u_mitte, o.mx, o.my);
    if (u.u_zeit) gl.uniform1f(u.u_zeit, o.zeit);
    if (u.u_kipp) gl.uniform3fv(u.u_kipp, o.kipp ? [...o.kipp, 1] : [0, 0, 0]);
    if (u.u_ruhig) gl.uniform1f(u.u_ruhig, o.ruhig ? 1 : 0);
    if (u.u_gewaehlt) gl.uniform1i(u.u_gewaehlt, o.gewaehlt ?? -1);
    if (u.u_welle) gl.uniform1f(u.u_welle, o.welle ?? -1);
    if (u.u_mittel) this.#farben(u, o.paare);
    if (u.u_schliff) gl.uniform1i(u.u_schliff, 0);
    if (u.u_bild) gl.uniform1i(u.u_bild, 1);
    return u;
  }

  #farben(u, paare) {
    const gl = this.gl;
    if (paare !== this.farbenVon) {
      this.farbenVon = paare;
      this.farbdaten = [0, 1, 2].map((k) => { const a = new Float32Array(MAX_ZAHLEN * 3); paare.forEach((p, i) => a.set(rgb(STEINE[p.stein].farben[k]).map((v) => v / 255), i * 3)); return a; });
      this.wesen = new Float32Array(MAX_ZAHLEN * 2);
      paare.forEach((p, i) => { this.wesen[i * 2] = glatt(p); this.wesen[i * 2 + 1] = p.stein === 'opal' ? 1 : 0; });
    }
    if (u.u_dunkel) gl.uniform3fv(u.u_dunkel, this.farbdaten[0]);
    gl.uniform3fv(u.u_mittel, this.farbdaten[1]);
    if (u.u_hell) gl.uniform3fv(u.u_hell, this.farbdaten[2]);
    if (u.u_wesen) gl.uniform2fv(u.u_wesen, this.wesen);
  }

  #male(satz, n = satz.n) { const gl = this.gl; gl.bindVertexArray(satz.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }

  #bildEbenen(satz, o, fluege) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tPapier);
    this.#nutze('papier', o); this.#male(satz, 1);
    if (satz.neu) { gl.bindBuffer(gl.ARRAY_BUFFER, satz.flug); gl.bufferSubData(gl.ARRAY_BUFFER, 0, satz.daten); satz.neu = false; }
    let u = this.#nutze('stein', o);
    if (!o.voll) { gl.uniform1i(u.u_art, 0); this.#male(satz); }
    if (o.zahlen && !o.voll) { gl.bindTexture(gl.TEXTURE_2D, this.tZiffer); this.#nutze('zahl', o); this.#male(satz); u = this.#nutze('stein', o); }
    for (const art of fluege ? [1, 2, 3, 4] : [1, 2]) { gl.uniform1i(u.u_art, art); this.#male(satz); }
    this.#nutze('stern', o); this.#male(satz);
  }

  /**
   * Zeichnet die Malansicht. o: { sicht:{x,y,s,w}, mx, my, zeit, dt, gewaehlt, welle, leiste }
   * leiste: { oben, steine:[{x,y,l,b,z,w}], marken:[{x,y,r,anteil,wahl,fertig,z}] }
   */
  zeichne(o) {
    const gl = this.gl;
    if (this.weg || gl.isContextLost()) return;
    Object.assign(o, { b: this.breite, h: this.hoehe, paare: this.bild.steine, zahlen: o.zahlen ?? true });
    const fliegt = o.zeit < this.flugEnde;
    o.voll &&= !fliegt;
    gl.viewport(0, 0, this.flaeche.width, this.flaeche.height);
    gl.activeTexture(gl.TEXTURE1);
    this.#bildEbenen(this.haupt, o, fliegt);
    if (o.leiste) this.#leiste(o);
    this.#partikel(o);
  }

  #leiste(o) {
    const gl = this.gl, L = o.leiste;
    const u = this.#nutze('leiste', o); gl.uniform1f(u.u_oben, L.oben); this.#male(this.haupt, 1);
    if (this.ablage.n !== L.steine.length || this.leisteVon !== o.paare) {
      this.#fuelle(this.ablage, L.steine, o.paare, L.steine.map(() => 1));
      this.leisteVon = o.paare; this.leisteDaten = new Float32Array(L.steine.length * 8);
    }
    const a = this.leisteDaten;
    L.steine.forEach((s, i) => { const p = o.paare[s.z]; a.set([s.x, s.y, s.w, 0.13 + i * 0.077, s.l, s.b, SCHLIFF_NAMEN.indexOf(p.schliff) + SCHLIFF_NAMEN.length * glatt(p), s.z], i * 8); });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ablage.fest); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a);
    const fest = { ...o, sicht: { x: 0, y: 0, s: 1, w: 0 }, mx: 0, my: 0, welle: -1 };
    const us = this.#nutze('stein', fest);
    for (const art of [1, 2]) { gl.uniform1i(us.u_art, art); this.#male(this.ablage); }
    this.#nutze('stern', fest); this.#male(this.ablage);
    const m = new Float32Array(L.marken.length * 8);
    L.marken.forEach((k, i) => m.set([k.x, k.y, k.r, k.anteil, k.wahl, k.fertig, 0, k.z], i * 8));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.marken.fest); gl.bufferData(gl.ARRAY_BUFFER, m, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.marken.flug); gl.bufferData(gl.ARRAY_BUFFER, L.marken.length * 16, gl.DYNAMIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, this.tZiffer);
    this.#nutze('marke', o); this.#male(this.marken, L.marken.length);
  }

  #partikel(o) {
    const gl = this.gl, a = this.pDaten; let n = 0;
    for (const p of this.partikel) {
      if (p.rest <= 0) continue;
      p.rest -= o.dt; p.x += p.vx * o.dt; p.y += p.vy * o.dt; p.vx *= 1 - 1.8 * o.dt; p.vy = p.vy * (1 - 1.8 * o.dt) + 26 * o.dt; p.w += o.dt * 3;
      const t = Math.max(0, p.rest / p.dauer), f = p.farbe, blink = 0.6 + 0.4 * Math.sin(p.w * 7);
      a.set([p.x, p.y, p.groesse * (0.45 + 0.55 * t), p.w, f[0], f[1], f[2], Math.min(1, t * 1.8) * blink], n++ * 8);
    }
    this.lebhaft = n > 0;
    if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.staub.fest); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.staub.flug); gl.bufferData(gl.ARRAY_BUFFER, n * 16, gl.DYNAMIC_DRAW);
    this.#nutze('partikel', o); this.#male(this.staub, n);
  }

  /** Zeichnet ein Vorschaubild und kopiert es sofort in eine gewöhnliche 2D-Fläche. */
  vorschau(ziel, bild, steine, gesetzt, deckkraft = 1) {
    const gl = this.gl, k = ziel.width;
    if (this.weg || gl.isContextLost()) return false;
    // Genau so groß wie das Vorschaubild: drawImage kopiert sonst jedes Mal die ganze Malfläche
    if (this.flaeche.width !== k) this.flaeche.width = k;
    if (this.flaeche.height !== k) this.flaeche.height = k;
    gl.viewport(0, 0, k, k);
    gl.activeTexture(gl.TEXTURE1);
    this.#fuelle(this.skizze, steine, bild.steine, gesetzt);
    this.#bildEbenen(this.skizze, { b: k, h: k, mx: k / 2, my: k / 2, sicht: { x: 0, y: 0, s: k / 1050, w: 0 }, zeit: 20, paare: bild.steine }, false);
    const x = ziel.getContext('2d');
    x.globalAlpha = deckkraft; x.drawImage(this.flaeche, 0, 0, k, k, 0, 0, k, k); x.globalAlpha = 1;
    return true;
  }
}
