"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { World } from "@/components/world/World";
import type { ViewProject } from "@/lib/view";

/**
 * Fixed background stack (bottom -> top):
 *   .poster   CSS gradient fallback (fades out once WebGL is running)
 *   .gl       WebGL world: sky, mountains, planets, globe + project ring
 *   .scrim    darkening gradient so text stays readable
 *   .trail    glowing pointer trail (2D canvas)
 *   .progress scroll progress bar
 *   .cursor   custom dot + ring cursor
 */
export default function Backdrop({ projects, ringWords }: { projects: ViewProject[]; ringWords: string[] }) {
  const glHostRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World | null>(null);
  const pathname = usePathname();

  // ---------- WebGL world ----------
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.classList.add("js");
    root.classList.toggle("reduced", reduced);

    // a fresh canvas per mount: a canvas whose WebGL context was released can't be reused
    // (React Strict Mode / hot reload mount this effect more than once)
    const canvas = document.createElement("canvas");
    canvas.className = "gl";
    canvas.setAttribute("aria-hidden", "true");
    glHostRef.current!.appendChild(canvas);

    let world: World | null = null;
    try {
      world = new World(canvas, { reduced, projects, ringWords });
      world.mount();
      worldRef.current = world;
      root.classList.add("has-webgl");
    } catch (err) {
      console.warn("[backdrop] WebGL disabled:", err);
      root.classList.add("no-webgl");
    }
    // let the first frames render before cross-fading the poster away
    const t = window.setTimeout(() => root.classList.add("is-loaded"), 120);

    return () => {
      window.clearTimeout(t);
      world?.destroy();
      canvas.remove();
      worldRef.current = null;
      root.classList.remove("has-webgl", "no-webgl", "is-loaded");
    };
  }, []);

  // new page -> new set of [data-scene] sections
  useEffect(() => {
    const id = requestAnimationFrame(() => worldRef.current?.measure());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  // ---------- scroll progress ----------
  useEffect(() => {
    const bar = barRef.current!;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // ---------- cursor + trail (fine pointers only) ----------
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine) return;

    const root = document.documentElement;
    const cursor = cursorRef.current!;
    const dot = cursor.querySelector<HTMLElement>(".cur-d")!;
    const ring = cursor.querySelector<HTMLElement>(".cur-r")!;
    const label = ring.querySelector("b")!;
    const canvas = trailRef.current!;
    const ctx = canvas.getContext("2d")!;
    root.classList.add("has-cursor");

    const pts: { x: number; y: number; t: number }[] = [];
    let mx = -100, my = -100, rx = -100, ry = -100;
    let raf = 0, last = performance.now();

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    const onMove = (e: PointerEvent) => {
      mx = e.clientX; my = e.clientY;
      if (!reduced) pts.push({ x: mx, y: my, t: performance.now() });
      cursor.classList.add("on");
    };
    const onLeave = () => cursor.classList.remove("on");
    const onOver = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("a, button, [data-cursor]");
      const view = el?.dataset.cursor;
      cursor.classList.toggle("is-view", !!view);
      cursor.classList.toggle("is-link", !!el && !view);
      label.textContent = view || "";
    };

    const LIFE = 450; // ms a trail point lives
    const loop = (now: number) => {
      const k = 1 - Math.exp(-14 * Math.min(0.1, (now - last) / 1000));
      last = now;
      rx += (mx - rx) * k; ry += (my - ry) * k;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;

      while (pts.length && now - pts[0].t > LIFE) pts.shift();
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (pts.length > 1) {
        ctx.lineJoin = "round";
        const retro = root.dataset.theme === "retro";
        // retro theme draws a solid trail: no additive glow on the light background
        ctx.globalCompositeOperation = retro ? "source-over" : "lighter";
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const life = 1 - (now - b.t) / LIFE; // 1 = fresh
          const hue = i / pts.length;
          if (retro) {
            ctx.lineCap = "square";
            ctx.strokeStyle = `rgba(57, 255, 20, ${0.9 * life})`;
            ctx.lineWidth = 2 + 6 * life;
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = ctx.shadowOffsetY = 2;
            ctx.shadowColor = `rgba(17, 17, 17, ${0.8 * life})`;
          } else {
            ctx.lineCap = "round";
            ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
            ctx.strokeStyle = `rgba(${157 + 85 * hue}, ${130 + 9 * hue}, ${255 - 63 * hue}, ${0.55 * life})`;
            ctx.lineWidth = 1 + 5 * life;
            ctx.shadowBlur = 14 * life;
            ctx.shadowColor = "rgba(190,175,255,.9)";
          }
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <>
      <div className="poster" aria-hidden="true" />
      <div ref={glHostRef} style={{ display: "contents" }} />
      <div className="scrim" aria-hidden="true" />
      <canvas ref={trailRef} className="trail" aria-hidden="true" />
      <div className="progress" aria-hidden="true">
        <i ref={barRef} />
      </div>
      <div ref={cursorRef} className="cursor" aria-hidden="true">
        <span className="cur-d" />
        <span className="cur-r">
          <b />
        </span>
      </div>
    </>
  );
}
