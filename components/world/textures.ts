import * as THREE from "three";
import type { ViewProject as Project } from "@/lib/view";
import type { Theme } from "@/components/theme/theme";

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const fontFamily = (theme: Theme = "nebula") =>
  theme === "retro" ? cssVar("--font-retro", "monospace") : cssVar("--font-sans", "system-ui");
const monoFamily = (theme: Theme = "nebula") =>
  theme === "retro" ? cssVar("--font-retro", "monospace") : cssVar("--font-mono", "monospace");

/** Placeholder card colours per theme (nebula = original values). */
const CARD_COLORS = {
  nebula: {
    bgA: "#0b0920", bgB: "#140c2e", glow: (p: Project) => p.accent,
    dot: (i: number, a: number) => `hsla(${(i * 7) % 360}, 90%, 70%, ${a})`,
    bar: "rgba(255,255,255,0.05)", pill: "rgba(255,255,255,0.08)", url: "rgba(255,255,255,0.45)",
    nav: "rgba(255,255,255,0.7)", navLines: "rgba(255,255,255,0.25)", navBtn: (p: Project) => p.accent,
    meta: "rgba(255,255,255,0.55)", title: "#ffffff", body: "rgba(255,255,255,0.55)",
    cta: "#ffffff", ctaText: "#130c2a", ghost: "rgba(255,255,255,0.3)", ghostText: "rgba(255,255,255,0.8)",
    foot: "rgba(255,255,255,0.06)", footText: "rgba(255,255,255,0.35)",
    titleWeight: 600, bodyWeight: 400, scale: 1,
  },
  retro: {
    bgA: "#fff8d6", bgB: "#fff2b8", glow: () => "#39ff14",
    dot: (i: number, a: number) => (i % 3 === 0 ? `rgba(57,255,20,${a})` : `rgba(17,17,17,${a * 0.8})`),
    bar: "#111111", pill: "#2b2a1c", url: "#39ff14",
    nav: "#111111", navLines: "#a6a36a", navBtn: () => "#39ff14",
    meta: "#6c6940", title: "#111111", body: "#2b2a1c",
    cta: "#111111", ctaText: "#fff2b8", ghost: "#111111", ghostText: "#111111",
    foot: "#111111", footText: "#39ff14",
    titleWeight: 400, bodyWeight: 400, scale: 1.25,
  },
};

const CARD_W = 1024;
const CARD_H = 640;

/** Draw a "website screenshot" style placeholder card for a project. */
function drawPlaceholder(ctx: CanvasRenderingContext2D, p: Project, index: number, theme: Theme = "nebula") {
  const W = CARD_W, H = CARD_H;
  const C = CARD_COLORS[theme];
  const sans = fontFamily(theme), mono = monoFamily(theme);
  const px = (n: number) => Math.round(n * C.scale);
  ctx.clearRect(0, 0, W, H);

  // page background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, C.bgA);
  bg.addColorStop(1, C.bgB);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // accent glow
  const glow = ctx.createRadialGradient(W * 0.75, H * 0.55, 10, W * 0.75, H * 0.55, W * 0.45);
  glow.addColorStop(0, C.glow(p) + (theme === "retro" ? "66" : "cc"));
  glow.addColorStop(1, C.glow(p) + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // dotted sphere decoration
  ctx.save();
  ctx.translate(W * 0.75, H * 0.56);
  for (let i = 0; i < 260; i++) {
    const t = i * 2.399963;
    const r = Math.sqrt(i / 260) * 170;
    const x = Math.cos(t) * r, y = Math.sin(t) * r * 0.95;
    ctx.fillStyle = C.dot(i, 0.25 + 0.6 * (1 - r / 170));
    if (theme === "retro") {
      ctx.fillRect(Math.round(x / 6) * 6 - 3, Math.round(y / 6) * 6 - 3, 6, 6); // pixel dots
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // browser bar
  ctx.fillStyle = C.bar;
  ctx.fillRect(0, 0, W, 46);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(26 + i * 22, 23, 6.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = C.pill;
  roundRect(ctx, 120, 12, 360, 22, theme === "retro" ? 0 : 11);
  ctx.fill();
  ctx.fillStyle = C.url;
  ctx.font = `400 ${px(13)}px ${mono}`;
  ctx.fillText(`${p.slug}.app`, 136, 28);

  // nav
  ctx.fillStyle = C.nav;
  ctx.font = `${C.titleWeight} ${px(18)}px ${sans}`;
  ctx.fillText(p.title, 48, 92);
  ctx.fillStyle = C.navLines;
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, W - 420 + i * 82, 80, 60, 10, 5);
    ctx.fill();
  }
  ctx.fillStyle = C.navBtn(p);
  roundRect(ctx, W - 96, 72, 56, 26, theme === "retro" ? 0 : 13);
  ctx.fill();

  // hero copy
  ctx.fillStyle = C.meta;
  ctx.font = `400 ${px(15)}px ${mono}`;
  ctx.fillText(`${String(index + 1).padStart(2, "0")} · ${p.category.toUpperCase()}`, 48, 190);
  ctx.fillStyle = C.title;
  ctx.font = `${C.titleWeight} ${px(68)}px ${sans}`;
  wrapText(ctx, p.title, 48, 262, 520, 70);
  ctx.fillStyle = C.body;
  ctx.font = `${C.bodyWeight} ${px(19)}px ${sans}`;
  wrapText(ctx, p.summary, 48, 380, 470, 28, 3);

  // CTA + tags
  const r = theme === "retro" ? 0 : 22;
  ctx.fillStyle = C.cta;
  roundRect(ctx, 48, 500, 150, 44, r);
  ctx.fill();
  ctx.fillStyle = C.ctaText;
  ctx.font = `${C.titleWeight} ${px(16)}px ${sans}`;
  ctx.fillText("Get started", 78, 528);
  ctx.strokeStyle = C.ghost;
  ctx.lineWidth = theme === "retro" ? 3 : 1.5;
  roundRect(ctx, 214, 500, 150, 44, r);
  ctx.stroke();
  ctx.fillStyle = C.ghostText;
  ctx.fillText("Learn more", 246, 528);

  // bottom stats row
  ctx.fillStyle = C.foot;
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = C.footText;
  ctx.font = `400 ${px(13)}px ${mono}`;
  p.tags.forEach((t, i) => ctx.fillText(t.toUpperCase(), 48 + i * 170, H - 22));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 4) {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lh);
      line = w;
      if (++lines >= maxLines) return;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y + lines * lh);
}

/**
 * Texture for a project card: the screenshot if one is set, otherwise a generated placeholder.
 * Placeholders are redrawn once web fonts finish loading.
 */
export function projectTexture(
  p: Project,
  index: number,
  maxAniso: number,
  theme: Theme,
): { tex: THREE.Texture; setTheme: (t: Theme) => void } {
  if (p.image) {
    // real screenshots are shown as-is in every theme
    const tex = new THREE.TextureLoader().load(p.image);
    tex.anisotropy = maxAniso;
    return { tex, setTheme: () => {} };
  }
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;
  let current = theme;
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  const draw = () => {
    drawPlaceholder(ctx, p, index, current);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return {
    tex,
    setTheme: (t) => {
      current = t;
      draw();
      document.fonts?.ready.then(draw); // the retro font may still be loading
    },
  };
}

/** Repeating band of words for the thin ring that circles the planet. */
export function wordRingTexture(words: string[], theme: Theme): { tex: THREE.CanvasTexture; setTheme: (t: Theme) => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  let current = theme;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = current === "retro" ? `400 80px ${fontFamily(current)}` : `500 64px ${fontFamily(current)}`;
    ctx.textBaseline = "middle";
    const line = words.join("  ·  ") + "  ·  ";
    let x = 0;
    while (x < canvas.width) {
      ctx.fillStyle = "rgba(255, 235, 250, 0.9)";
      ctx.fillText(line, x, 64);
      x += ctx.measureText(line).width;
    }
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return {
    tex,
    setTheme: (t) => {
      current = t;
      draw();
      document.fonts?.ready.then(draw);
    },
  };
}
