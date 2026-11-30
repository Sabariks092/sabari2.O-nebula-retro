/**
 * Per-section "shots" for the 3D world. Every <section data-scene="..."> maps to one.
 * While scrolling, the world blends between the shot above and below the viewport centre.
 *
 * Camera sits at (0, 0, 10) looking down -Z with a 40° FOV, so at z = 0 the view is
 * ~7.3 units tall: y = +3.6 is the top edge, x = ±3.6 * aspect the sides.
 */

export type V3 = [number, number, number];
export type V2 = [number, number];

export interface Shot {
  // sky
  deep: V3;
  mid: V3;
  warm: V3;
  glow: V3;
  sun: V2;
  tilt: number;
  cloud: number;
  stars: number;
  light: number;
  // globe
  globe: V3; // position
  globeScale: number;
  ringTilt: number; // x-rotation of the ring plane (0 = edge-on, looking at it from the side)
  // landscape
  land: number; // 0 = sunk out of view, 1 = fully risen
  giant: number; // visibility of the big green planet (0..1)
}

const hex = (h: string): V3 => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const sunset = {
  deep: hex("#1a0a3c"),
  mid: hex("#8b2f8f"),
  warm: hex("#f2877e"),
  glow: hex("#ffd2a8"),
};

export const SHOTS: Record<string, Shot> = {
  hero: {
    ...sunset,
    sun: [0.32, 0.02], tilt: 0.34, cloud: 0.6, stars: 1.0, light: 0.9,
    globe: [1.05, 1.35, 0], globeScale: 1.0, ringTilt: 0.3,
    land: 1, giant: 0,
  },
  about: {
    ...sunset,
    warm: hex("#ee7f9a"),
    sun: [0.45, 0.12], tilt: 0.28, cloud: 0.58, stars: 1.1, light: 0.8,
    globe: [1.5, 1.85, -1], globeScale: 0.95, ringTilt: 0.34,
    land: 1, giant: 0.6,
  },
  toolkit: {
    ...sunset,
    mid: hex("#9a3092"),
    sun: [0.5, -0.05], tilt: 0.36, cloud: 0.55, stars: 1.0, light: 0.85,
    globe: [1.45, 1.4, 0.4], globeScale: 1.05, ringTilt: 0.26,
    land: 0.85, giant: 0,
  },
  services: {
    ...sunset,
    deep: hex("#14093a"),
    mid: hex("#7b2ea0"),
    sun: [0.2, 0.15], tilt: 0.3, cloud: 0.62, stars: 1.1, light: 0.75,
    globe: [1.2, 1.2, 0], globeScale: 1.1, ringTilt: 0.2,
    land: 0.7, giant: 0,
  },
  work: {
    ...sunset,
    mid: hex("#8a2c95"),
    warm: hex("#e9879a"),
    sun: [0.55, 0.3], tilt: 0.32, cloud: 0.5, stars: 1.3, light: 0.6,
    globe: [1.35, -0.05, 3.2], globeScale: 1.25, ringTilt: 0.05,
    land: 0.15, giant: 0,
  },
  gallery: {
    ...sunset,
    sun: [0.55, 0.3], tilt: 0.32, cloud: 0.5, stars: 1.3, light: 0.6,
    globe: [1.35, -0.05, 3.2], globeScale: 1.25, ringTilt: 0.05,
    land: 0.15, giant: 0,
  },
  experience: {
    ...sunset,
    warm: hex("#f0907a"),
    sun: [0.1, 0.0], tilt: 0.4, cloud: 0.6, stars: 1.0, light: 0.95,
    globe: [0.6, 2.7, -0.5], globeScale: 1.0, ringTilt: 0.34,
    land: 1, giant: 1,
  },
  education: {
    ...sunset,
    warm: hex("#ec8a8c"),
    sun: [-0.3, 0.05], tilt: 0.3, cloud: 0.58, stars: 1.1, light: 0.85,
    globe: [-1.7, 1.75, -1], globeScale: 0.9, ringTilt: 0.36,
    land: 0.9, giant: 0.2,
  },
  contact: {
    ...sunset,
    deep: hex("#120830"),
    sun: [0.0, 0.05], tilt: 0.34, cloud: 0.65, stars: 1.0, light: 0.85,
    globe: [-0.35, 0.9, -1.5], globeScale: 0.8, ringTilt: 0.32,
    land: 1, giant: 0.4,
  },
};

export const DEFAULT_SHOT = "hero";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => lerp(v, b[i], t)) as T;

export function mixShots(a: Shot, b: Shot, t: number): Shot {
  const out = {} as Shot;
  for (const key of Object.keys(a) as (keyof Shot)[]) {
    const av = a[key], bv = b[key];
    (out as unknown as Record<string, unknown>)[key] = Array.isArray(av)
      ? lerpV(av as number[], bv as number[], t)
      : lerp(av as number, bv as number, t);
  }
  return out;
}
