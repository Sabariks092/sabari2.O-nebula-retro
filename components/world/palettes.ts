import type { Theme } from "@/components/theme/theme";
import type { Shot, V3 } from "./presets";

/**
 * Colours for everything in the 3D world that is not per-section sky colour.
 * "nebula" holds the exact values the original theme was built with.
 */
export interface WorldPalette {
  clear: number;
  /** render scale; < 1 renders fewer pixels and upscales crisp (pixel look) */
  pixelScale: number;
  /** sky render-target size relative to the main buffer */
  skyScale: number;
  sky: { star: V3; streak: V3; fil: V3; paint: number; tone: number };
  globe: { baseA: V3; baseB: V3; cloudA: V3; cloudB: V3; rimA: V3; rimB: V3 };
  atmo: { a: V3; b: V3; strength: number };
  card: { border: V3; backA: V3; backB: V3; backEdge: V3 };
  wordRing: { color: string; additive: boolean; opacity: number };
  giant: { a: string; b: string; rim: string };
  moon: { a: string; b: string; rim: string };
  /** mountain colours, far -> near */
  land: { rock: string; rim: string; shade: string }[];
  /** optional override of the per-section sky colours */
  shot?: (s: Shot) => Shot;
}

const hex = (h: string): V3 => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const PALETTES: Record<Theme, WorldPalette> = {
  nebula: {
    clear: 0x030412,
    pixelScale: 1,
    skyScale: 0.5,
    sky: { star: [0.85, 0.8, 1.0], streak: [1.0, 0.88, 0.95], fil: [1.0, 0.92, 0.88], paint: 0, tone: 0.3 },
    globe: {
      baseA: [0.12, 0.06, 0.36], baseB: [0.42, 0.2, 0.78],
      cloudA: [0.86, 0.44, 0.86], cloudB: [1.0, 0.82, 0.96],
      rimA: [0.55, 0.95, 1.0], rimB: [1.0, 0.72, 0.95],
    },
    atmo: { a: [1.0, 0.7, 0.92], b: [0.6, 0.95, 1.0], strength: 1.1 },
    card: { border: [0.78, 0.72, 1.0], backA: [0.09, 0.05, 0.17], backB: [0.2, 0.11, 0.3], backEdge: [0.3, 0.22, 0.45] },
    wordRing: { color: "#ffffff", additive: true, opacity: 0.5 },
    giant: { a: "#0c3438", b: "#2f8a76", rim: "#9ff3d0" },
    moon: { a: "#0b0820", b: "#1d1642", rim: "#5a4a9a" },
    land: [
      { rock: "#6a2f86", rim: "#f2a8d2", shade: "#3c1b60" },
      { rock: "#4b2272", rim: "#de8ed2", shade: "#22104a" },
      { rock: "#3a1d62", rim: "#c48ae0", shade: "#170b33" },
    ],
  },

  // Retro Pixel / Neon Green: butter sky, olive hills, black foreground, electric green light
  retro: {
    clear: 0xfff2b8,
    pixelScale: 1,
    skyScale: 0.5,
    sky: { star: hex("#111111"), streak: hex("#39ff14"), fil: hex("#111111"), paint: 1, tone: 0 },
    globe: {
      baseA: hex("#111111"), baseB: hex("#3b3a24"),
      cloudA: hex("#39ff14"), cloudB: hex("#fff8d6"),
      rimA: hex("#39ff14"), rimB: hex("#fff2b8"),
    },
    atmo: { a: hex("#39ff14"), b: hex("#a6a36a"), strength: 0.9 },
    card: { border: hex("#39ff14"), backA: hex("#111111"), backB: hex("#2b2a1c"), backEdge: hex("#39ff14") },
    wordRing: { color: "#111111", additive: false, opacity: 0.85 },
    giant: { a: "#111111", b: "#a6a36a", rim: "#39ff14" },
    moon: { a: "#111111", b: "#2b2a1c", rim: "#a6a36a" },
    land: [
      { rock: "#d8d196", rim: "#fff8d6", shade: "#a6a36a" },
      { rock: "#a6a36a", rim: "#ebe5a8", shade: "#6c6940" },
      { rock: "#2a2a1e", rim: "#6c6940", shade: "#111111" },
    ],
    shot: (s) => ({
      ...s,
      deep: hex("#fff8d6"),
      mid: hex("#fff2b8"),
      warm: hex("#d6cf8c"),
      glow: hex("#39ff14"),
      light: s.light * 0.45,
      stars: s.stars * 0.75,
    }),
  },
};
