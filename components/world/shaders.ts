/* All GLSL for the world. ShaderMaterial adds precision / matrices / attributes. */

const NOISE = /* glsl */ `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash2(vec2 p) { float n = hash(p); return vec2(n, hash(p + n + 17.17)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
`;

const NOISE3 = /* glsl */ `
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
                 mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
                 mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise3(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
`;

/* ------------------------------------------------------------------ */
/* Sky: full-screen painted sunset, rendered at reduced res           */
/* ------------------------------------------------------------------ */
export const SKY_VERT = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const SKY_FRAG = /* glsl */ `
uniform vec2  uRes;
uniform float uTime;
uniform float uTravel;
uniform float uVel;
uniform vec2  uMouse;
uniform vec3  uDeep;
uniform vec3  uMid;
uniform vec3  uWarm;
uniform vec3  uGlow;
uniform vec2  uSun;
uniform float uTilt;
uniform float uCloud;
uniform float uStars;
uniform float uLight;
uniform vec3  uStarCol;    // nebula: soft lilac (additive)
uniform vec3  uStreakCol;
uniform vec3  uFilCol;
uniform float uPaint;      // 0 = add light (dark skies), 1 = paint colour over (light skies)
uniform float uTone;       // soft tonemap strength
${NOISE}

float starLayer(vec2 p, float scale, float seed, float stretch) {
  p *= scale;
  vec2 cell = floor(p);
  vec2 f = fract(p) - 0.5;
  vec2 rnd = hash2(cell + seed);
  if (rnd.x > 0.3) return 0.0;
  vec2 d = f - (rnd - 0.5) * 0.7;
  d.y /= stretch;
  float r = length(d);
  float tw = 0.55 + 0.45 * sin(uTime * (1.0 + rnd.y * 3.0) + rnd.x * 40.0);
  float halo = (1.0 - smoothstep(0.0, 0.22, r)) * 0.25 * (1.0 - uPaint);
  return ((1.0 - smoothstep(0.0, 0.06, r)) + halo) * tw * (0.4 + rnd.y);
}

// thin diagonal light streaks ("/" direction), faster + brighter while scrolling
float streaks(vec2 p) {
  float a = -0.55;
  vec2 r = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  float colId = floor(r.x * 60.0);
  float rnd = hash(vec2(colId, 3.1));
  if (rnd > 0.14) return 0.0;
  float xf = fract(r.x * 60.0) - 0.5;
  float w = 1.0 - smoothstep(0.0, 0.09, abs(xf));
  float speed = 0.12 + rnd * 0.5 + abs(uVel) * 2.5;
  float y = fract(r.y * 2.2 + uTime * speed + rnd * 37.0 + uTravel * 0.8);
  float seg = smoothstep(0.0, 0.03, y) * (1.0 - smoothstep(0.03, 0.16, y));
  return w * seg * (0.4 + 0.6 * hash(vec2(colId, 9.7)));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 cam = p + uMouse * 0.03 + vec2(sin(uTime * 0.05), cos(uTime * 0.04)) * 0.015;

  float c = cos(uTilt), s = sin(uTilt);
  vec2 q = mat2(c, -s, s, c) * cam;

  // night (upper-left) -> sunset (lower-right)
  float g = clamp(0.52 - q.y * 0.9 + q.x * 0.22, 0.0, 1.0);
  vec3 col = mix(uDeep, uMid, smoothstep(0.0, 0.5, g));
  col = mix(col, uWarm, smoothstep(0.42, 1.0, g));

  // sun bloom
  float d = length((cam - uSun) * vec2(1.0, 1.3));
  col += uGlow * (0.45 * exp(-d * 2.6) + 0.35 * exp(-d * 9.0)) * uLight;

  // painted clouds stretched along the wind
  float travel = uTravel * 0.35;
  vec2 cq = vec2(q.x * 0.55, q.y * 2.4) * 1.6 + vec2(travel + uTime * 0.012, travel * 0.25);
  vec2 w = vec2(fbm(cq + vec2(0.0, uTime * 0.018)), fbm(cq + vec2(5.2, 1.3) - uTime * 0.01));
  float n = fbm(cq * 1.3 + 2.2 * w);
  float cover = mix(0.62, 0.38, uCloud);
  float cloud = smoothstep(cover, cover + 0.26, n);
  vec3 darkWisp = mix(uDeep * 0.6, uMid * 0.55, g);
  vec3 litWisp = mix(uMid * 1.15, uWarm * 1.08, g) + uGlow * 0.25 * exp(-d * 2.0) * uLight;
  float lit = smoothstep(0.32, 0.8, g + 0.25 * (n - 0.5));
  col = mix(col, mix(darkWisp, litWisp, lit), cloud * 0.75);
  float rim = smoothstep(cover + 0.02, cover + 0.1, n) - smoothstep(cover + 0.1, cover + 0.3, n);
  col += uGlow * rim * 0.22 * lit * uLight;

  // electric filaments
  float fil = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float yy = q.y + 0.1 - fi * 0.38 + 0.06 * fbm(vec2(q.x * 3.0 + uTime * 0.3 + fi * 7.0, fi));
    yy += 0.035 * sin(q.x * 9.0 + uTime * 0.6 + fi * 3.0);
    float band = 1.0 - smoothstep(0.0, 0.005, abs(yy));
    float mask = smoothstep(0.68, 0.84, noise(vec2(q.x * 1.3 - uTime * 0.12 + fi * 11.0, fi * 3.0)));
    fil += band * mask;
  }
  float fa = fil * 0.35 * (0.4 + 0.6 * g);
  col = mix(col + uFilCol * fa, mix(col, uFilCol, clamp(fa * 2.0, 0.0, 1.0)), uPaint);

  // stars
  float stretch = 1.0 + abs(uVel) * 12.0;
  float starMask = (1.0 - smoothstep(0.3, 0.9, g)) * 0.85 + 0.15;
  float st = starLayer(cam + vec2(0.0, uTravel * 0.10), 34.0, 1.0, stretch) * 0.9
           + starLayer(cam + vec2(0.0, uTravel * 0.22), 18.0, 7.0, stretch)
           + starLayer(cam + vec2(0.0, uTravel * 0.40), 9.0, 13.0, stretch) * 1.1;
  float sa = st * starMask * uStars * (1.0 - cloud * 0.6);
  col = mix(col + uStarCol * sa, mix(col, uStarCol, clamp(sa, 0.0, 1.0)), uPaint);

  // light streaks
  float ka = streaks(cam) * (0.35 + 0.65 * g) * 0.55;
  col = mix(col + uStreakCol * ka, mix(col, uStreakCol, clamp(ka * 1.5, 0.0, 1.0)), uPaint);

  col = col / (1.0 + col * uTone);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.02;
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/* Mountains: one shader, three depth layers                          */
/* uv.y spans the full visible view height at that depth              */
/* ------------------------------------------------------------------ */
export const LAND_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const LAND_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uSeed;
uniform float uWidth;    // plane width (world units)
uniform float uHalfW;    // visible half-width at this depth
uniform float uSide;     // how tall the flanks rise at the screen edges
uniform float uCenter;   // base height in the middle
uniform float uAmp;      // ridge noise amplitude
uniform float uFreq;     // ridge frequency per world unit
uniform float uSpire;    // tall needle peaks
uniform float uFog;
uniform vec3  uFogCol;
uniform vec3  uRock;
uniform vec3  uRim;
uniform vec3  uShade;
uniform vec3  uLightCol;
${NOISE}

// broad landforms (smooth fbm, 0..1)
float broad(float x) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * noise(vec2(x, uSeed + float(i) * 13.0)); x *= 2.07; a *= 0.5; }
  return v / 0.875;
}
// jagged rocky detail on top (ridged, small amplitude)
float jag(float x) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * (1.0 - abs(noise(vec2(x, uSeed + 40.0 + float(i) * 5.0)) * 2.0 - 1.0));
    x *= 2.3; a *= 0.5;
  }
  return v / 0.9375;
}
// sparse tall rock pinnacles
float spires(float wx) {
  float s = wx * uFreq * 0.9;
  float cell = floor(s), f = fract(s);
  float r = hash(vec2(cell, uSeed + 77.0));
  if (r < 0.72) return 0.0;
  float c = 0.3 + 0.4 * hash(vec2(cell, uSeed + 91.0));
  float w = 0.07 + 0.08 * hash(vec2(cell, 3.3));
  float t = max(0.0, 1.0 - abs(f - c) / w);
  return pow(t, 1.4) * (0.6 + 0.4 * r);
}

float landform(float x) {
  float wx = (x - 0.5) * uWidth;
  float side = clamp(abs(wx) / uHalfW, 0.0, 1.4);
  return uCenter + uSide * pow(side, 1.8) + uAmp * broad(wx * uFreq) * 1.1;
}

float ridge(float x) {
  float wx = (x - 0.5) * uWidth;
  float side = clamp(abs(wx) / uHalfW, 0.0, 1.4);
  float h = uCenter + uSide * pow(side, 1.8)
          + uAmp * (broad(wx * uFreq) * 1.1 + jag(wx * uFreq * 3.0) * 0.28);
  return h + uSpire * spires(wx);
}

void main() {
  float h = ridge(vUv.x);
  float y = vUv.y;
  float aa = fwidth(y) * 1.2;
  float alpha = 1.0 - smoothstep(h - aa, h + aa, y);
  if (alpha < 0.01) discard;

  float wx = (vUv.x - 0.5) * uWidth;
  // shade against the smooth landform (not the jagged ridge) so columns don't streak
  float hs = landform(vUv.x);
  float depthIn = clamp(1.0 - y / max(hs, 0.02), 0.0, 1.0);          // body gradient, 0 near top, 1 at base
  float rimIn = clamp((h - y) / 0.03, 0.0, 1.0);                      // 0 exactly on the ridge line

  // painterly: horizontal brush strokes + broad rock facets
  float strokes = fbm(vec2(wx * 0.9, y * 14.0) + uSeed);
  float faces = fbm(vec2(wx * 2.2 + y * 1.5, y * 3.0) + uSeed * 1.3);

  vec3 col = mix(uRim, uRock, smoothstep(0.0, 0.22, depthIn));
  col = mix(col, uShade, smoothstep(0.2, 1.0, depthIn) * 0.8);
  col *= 0.8 + 0.35 * strokes;

  // faces turned toward the sun (to the right) catch light
  float eps = 0.006;
  float slope = landform(vUv.x + eps) - landform(vUv.x - eps);
  float lit = clamp(-slope * 25.0, 0.0, 1.0);
  col += uLightCol * lit * (1.0 - smoothstep(0.0, 0.5, depthIn)) * 0.35;
  col += uLightCol * smoothstep(0.55, 0.8, faces) * (1.0 - depthIn) * 0.16;
  // thin glowing rim on the ridge line
  col += uLightCol * (1.0 - rimIn) * 0.3;

  col = mix(col, uFogCol, uFog);
  gl_FragColor = vec4(col, alpha);
}
`;

/* ------------------------------------------------------------------ */
/* Globe + atmosphere                                                 */
/* ------------------------------------------------------------------ */
export const ORB_VERT = /* glsl */ `
varying vec3 vObjN;
varying vec3 vN;
varying vec3 vView;
void main() {
  vObjN = normal;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const GLOBE_FRAG = /* glsl */ `
varying vec3 vObjN;
varying vec3 vN;
varying vec3 vView;
uniform float uTime;
uniform vec3 uBaseA;
uniform vec3 uBaseB;
uniform vec3 uCloudA;
uniform vec3 uCloudB;
uniform vec3 uRimA;
uniform vec3 uRimB;
${NOISE3}
void main() {
  vec3 p = normalize(vObjN);
  float n = fbm3(p * 2.0 + vec3(0.0, uTime * 0.025, 0.0));
  float n2 = fbm3(p * 3.6 + n * 1.8 + vec3(uTime * 0.02));

  vec3 base = mix(uBaseA, uBaseB, smoothstep(0.3, 0.7, n));
  vec3 cloudCol = mix(uCloudA, uCloudB, smoothstep(0.5, 0.8, n2));
  float cm = smoothstep(0.46, 0.68, n2);
  vec3 col = mix(base, cloudCol, cm * 0.85);

  // key light from the upper left, deep shadow lower right
  vec3 L = normalize(vec3(-0.55, 0.65, 0.55));
  float diff = clamp(dot(vN, L) * 0.85 + 0.3, 0.0, 1.0);
  col *= mix(0.12, 1.2, diff);

  // iridescent fresnel rim
  float fres = pow(1.0 - max(dot(vN, vView), 0.0), 2.6);
  vec3 rimCol = mix(uRimA, uRimB, vN.y * 0.5 + 0.5);
  col += rimCol * fres * 1.35;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const ATMO_FRAG = /* glsl */ `
varying vec3 vObjN;
varying vec3 vN;
varying vec3 vView;
uniform float uStrength;
uniform vec3 uColA;
uniform vec3 uColB;
void main() {
  // rendered with BackSide on a larger sphere: dot -> 0 at the outer silhouette,
  // more negative toward the planet, so the halo hugs the globe and fades outward
  float k = pow(clamp(-dot(vN, vView) * 1.5, 0.0, 1.0), 2.5);
  float ang = atan(vN.y, vN.x);
  vec3 col = mix(uColA, uColB, 0.5 + 0.5 * sin(ang * 2.0));
  gl_FragColor = vec4(col * k * uStrength, 1.0);
}
`;

/* Generic planet (big green giant, dark moons) */
export const PLANET_FRAG = /* glsl */ `
varying vec3 vObjN;
varying vec3 vN;
varying vec3 vView;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uRim;
uniform float uSeed;
${NOISE3}
void main() {
  vec3 p = normalize(vObjN);
  float n = fbm3(p * vec3(1.2, 4.0, 1.2) + uSeed);
  vec3 col = mix(uA, uB, smoothstep(0.35, 0.7, n));
  vec3 L = normalize(vec3(0.6, 0.5, 0.6));
  col *= mix(0.2, 1.1, clamp(dot(vN, L) * 0.8 + 0.3, 0.0, 1.0));
  float fres = pow(1.0 - max(dot(vN, vView), 0.0), 3.0);
  col += uRim * fres;
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/* Project cards on the ring                                          */
/* ------------------------------------------------------------------ */
export const CARD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const CARD_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uMap;
uniform float uFocus;   // 1 = facing the camera
uniform float uHover;
uniform vec3 uBorder;
uniform vec3 uBackA;
uniform vec3 uBackB;
uniform vec3 uBackEdge;
void main() {
  vec2 b = min(vUv, 1.0 - vUv);
  float edge = min(b.x * 1.6, b.y);
  if (gl_FrontFacing) {
    vec3 c = texture2D(uMap, vUv).rgb;
    c *= mix(0.5, 1.05, uFocus) + uHover * 0.12;
    // glass sheen sweeping across
    float sheen = 1.0 - smoothstep(0.0, 0.18, abs(vUv.x * 0.8 - vUv.y * 0.5 - 0.15));
    c += sheen * 0.05;
    // lit border
    float border = 1.0 - smoothstep(0.0, 0.01, edge);
    c = mix(c, uBorder, border * (0.35 + 0.5 * uFocus));
    gl_FragColor = vec4(c, 1.0);
  } else {
    vec3 c = mix(uBackA, uBackB, vUv.y);
    c += (1.0 - smoothstep(0.0, 0.012, edge)) * uBackEdge;
    gl_FragColor = vec4(c, 1.0);
  }
}
`;
