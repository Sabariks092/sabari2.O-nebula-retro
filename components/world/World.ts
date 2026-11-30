import * as THREE from "three";
import type { ViewProject } from "@/lib/view";
import { DEFAULT_SHOT, SHOTS, Shot, mixShots } from "./presets";
import {
  ATMO_FRAG, CARD_FRAG, CARD_VERT, GLOBE_FRAG, LAND_FRAG, LAND_VERT,
  ORB_VERT, PLANET_FRAG, SKY_FRAG, SKY_VERT,
} from "./shaders";
import { worldStore } from "./store";
import { projectTexture, wordRingTexture } from "./textures";
import { PALETTES, WorldPalette } from "./palettes";
import { Theme, getTheme } from "@/components/theme/theme";

/**
 * Carousel direction in the Work section.
 *  1 = next card slides in from the right and exits to the left (like the reference site)
 * -1 = next card slides in from the left and exits to the right
 */
export const CAROUSEL_DIRECTION: 1 | -1 = 1;

const FOV = 40;
const CAM_Z = 10;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const halfHAt = (z: number) => Math.tan((FOV / 2) * DEG) * (CAM_Z - z);
const col = (h: string) => new THREE.Color(h);

/** Mountain depth layers, far -> near. Heights are fractions of the view height at that depth. */
const LAND_LAYERS = [
  { z: -16, seed: 23, side: 0.08, center: 0.2, amp: 0.16, freq: 0.14, spire: 0.1, fog: 0.5,
    rock: "#6a2f86", rim: "#f2a8d2", shade: "#3c1b60", sink: 0.35 },
  { z: -8, seed: 11, side: 0.3, center: 0.1, amp: 0.16, freq: 0.2, spire: 0.22, fog: 0.26,
    rock: "#4b2272", rim: "#de8ed2", shade: "#22104a", sink: 0.5 },
  { z: -2, seed: 3, side: 0.58, center: 0.02, amp: 0.13, freq: 0.28, spire: 0.32, fog: 0.03,
    rock: "#3a1d62", rim: "#c48ae0", shade: "#170b33", sink: 0.75 },
];

interface Section { top: number; bottom: number; scene: string }
interface Card { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; angle: number; setTheme: (t: Theme) => void }

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

  // sky is rendered at reduced resolution into a target, then used as the scene background
  private skyScene = new THREE.Scene();
  private skyCam = new THREE.Camera();
  private skyMat: THREE.ShaderMaterial;
  private skyRT: THREE.WebGLRenderTarget;

  private land: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; cfg: (typeof LAND_LAYERS)[number] }[] = [];

  private globeRoot = new THREE.Group();
  private tilt = new THREE.Group();
  private globe: THREE.Mesh;
  private globeMat: THREE.ShaderMaterial;
  private ring = new THREE.Group();
  private cards: Card[] = [];
  private wordRing: THREE.Mesh;
  private wordMat: THREE.MeshBasicMaterial;
  private wordTheme: (t: Theme) => void;
  private atmoMat: THREE.ShaderMaterial;
  private theme: Theme = getTheme();
  private palette: WorldPalette = PALETTES[getTheme()];

  private giant: THREE.Mesh;
  private moons: THREE.Mesh[] = [];

  private sections: Section[] = [];
  private shot: Shot = { ...SHOTS[DEFAULT_SHOT] };

  private raf = 0;
  private running = false;
  private start = performance.now();
  private last = performance.now();
  private lastScroll = 0;
  private vel = 0;
  private travel = 0;
  private mouse = new THREE.Vector2();
  private mouseTarget = new THREE.Vector2();
  private ringAngle = 0;
  private wrap: number | null = null;
  private quality = 1;
  private slowFrames = 0;
  private aspect = 1;
  private ro?: ResizeObserver;
  private themeObserver?: MutationObserver;

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: { reduced: boolean; projects: ViewProject[]; ringWords: string[] },
  ) {
    const { projects, ringWords } = opts;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    // all colours in the custom shaders are authored as final display values: no sRGB re-encoding
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.camera.position.set(0, 0, CAM_Z);

    // ---------- sky ----------
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uTravel: { value: 0 },
        uVel: { value: 0 },
        uMouse: { value: new THREE.Vector2() },
        uDeep: { value: new THREE.Vector3() },
        uMid: { value: new THREE.Vector3() },
        uWarm: { value: new THREE.Vector3() },
        uGlow: { value: new THREE.Vector3() },
        uSun: { value: new THREE.Vector2() },
        uTilt: { value: 0 },
        uCloud: { value: 0 },
        uStars: { value: 0 },
        uLight: { value: 0 },
        uStarCol: { value: new THREE.Vector3() },
        uStreakCol: { value: new THREE.Vector3() },
        uFilCol: { value: new THREE.Vector3() },
        uPaint: { value: 0 },
        uTone: { value: 0.3 },
      },
    });
    const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.skyMat);
    skyQuad.frustumCulled = false;
    this.skyScene.add(skyQuad);
    this.skyRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
    this.scene.background = this.skyRT.texture;

    // ---------- landscape ----------
    for (const cfg of LAND_LAYERS) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: LAND_VERT,
        fragmentShader: LAND_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSeed: { value: cfg.seed },
          uWidth: { value: 20 },
          uHalfW: { value: 8 },
          uSide: { value: cfg.side },
          uCenter: { value: cfg.center },
          uAmp: { value: cfg.amp },
          uFreq: { value: cfg.freq },
          uSpire: { value: cfg.spire },
          uFog: { value: cfg.fog },
          uFogCol: { value: new THREE.Color() },
          uRock: { value: col(cfg.rock) },
          uRim: { value: col(cfg.rim) },
          uShade: { value: col(cfg.shade) },
          uLightCol: { value: new THREE.Color() },
        },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      mesh.position.z = cfg.z;
      mesh.renderOrder = -10 + cfg.z * 0.01;
      this.scene.add(mesh);
      this.land.push({ mesh, mat, cfg });
    }

    // ---------- distant planets ----------
    const planet = (a: string, b: string, rim: string, seed: number) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(1, 64, 48),
        new THREE.ShaderMaterial({
          vertexShader: ORB_VERT,
          fragmentShader: PLANET_FRAG,
          uniforms: { uA: { value: col(a) }, uB: { value: col(b) }, uRim: { value: col(rim) }, uSeed: { value: seed } },
        }),
      );
    this.giant = planet("#0c3438", "#2f8a76", "#9ff3d0", 2);
    this.giant.scale.setScalar(3.2);
    this.giant.position.z = -4;
    this.scene.add(this.giant);
    for (const [s, seed] of [[0.3, 5], [0.2, 9]] as const) {
      const m = planet("#0b0820", "#1d1642", "#5a4a9a", seed);
      m.scale.setScalar(s);
      this.scene.add(m);
      this.moons.push(m);
    }

    // ---------- globe ----------
    this.globeMat = new THREE.ShaderMaterial({
      vertexShader: ORB_VERT,
      fragmentShader: GLOBE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uBaseA: { value: new THREE.Vector3() },
        uBaseB: { value: new THREE.Vector3() },
        uCloudA: { value: new THREE.Vector3() },
        uCloudB: { value: new THREE.Vector3() },
        uRimA: { value: new THREE.Vector3() },
        uRimB: { value: new THREE.Vector3() },
      },
    });
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), this.globeMat);
    this.atmoMat = new THREE.ShaderMaterial({
      vertexShader: ORB_VERT,
      fragmentShader: ATMO_FRAG,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uStrength: { value: 1.1 },
        uColA: { value: new THREE.Vector3() },
        uColB: { value: new THREE.Vector3() },
      },
    });
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.22, 64, 48), this.atmoMat);

    // word ring hugging the planet
    const word = wordRingTexture(ringWords, this.theme);
    word.tex.repeat.x = 2;
    this.wordTheme = word.setTheme;
    this.wordMat = new THREE.MeshBasicMaterial({
      map: word.tex,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.wordRing = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 0.15, 160, 1, true), this.wordMat);

    // ---------- ring of project cards ----------
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const N = Math.max(1, projects.length);
    const cardW = 1.45, cardH = 0.9;
    const R = Math.max(2.15, (N * (cardW + 0.22)) / TAU);
    projects.forEach((p, i) => {
      const geo = new THREE.PlaneGeometry(cardW, cardH, 32, 1);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < pos.count; v++) {
        const a = pos.getX(v) / R; // bend the flat card around the ring
        pos.setXYZ(v, R * Math.sin(a), pos.getY(v), R * Math.cos(a));
      }
      geo.computeVertexNormals();
      const texture = projectTexture(p, i, maxAniso, this.theme);
      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: texture.tex },
          uFocus: { value: 0 },
          uHover: { value: 0 },
          uBorder: { value: new THREE.Vector3() },
          uBackA: { value: new THREE.Vector3() },
          uBackB: { value: new THREE.Vector3() },
          uBackEdge: { value: new THREE.Vector3() },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / N) * TAU * CAROUSEL_DIRECTION;
      mesh.rotation.y = angle;
      this.ring.add(mesh);
      this.cards.push({ mesh, mat, angle, setTheme: texture.setTheme });
    });

    this.tilt.add(this.globe, atmo, this.wordRing, this.ring);
    this.globeRoot.add(this.tilt);
    this.scene.add(this.globeRoot);

    this.lastScroll = window.scrollY;
    this.travel = window.scrollY / window.innerHeight;
    this.applyPalette();
  }

  // ------------------------------------------------------------------
  // theme
  // ------------------------------------------------------------------
  private applyPalette() {
    const P = this.palette;
    this.renderer.setClearColor(P.clear, 1);

    const su = this.skyMat.uniforms;
    su.uStarCol.value.fromArray(P.sky.star);
    su.uStreakCol.value.fromArray(P.sky.streak);
    su.uFilCol.value.fromArray(P.sky.fil);
    su.uPaint.value = P.sky.paint;
    su.uTone.value = P.sky.tone;

    const gu = this.globeMat.uniforms;
    gu.uBaseA.value.fromArray(P.globe.baseA);
    gu.uBaseB.value.fromArray(P.globe.baseB);
    gu.uCloudA.value.fromArray(P.globe.cloudA);
    gu.uCloudB.value.fromArray(P.globe.cloudB);
    gu.uRimA.value.fromArray(P.globe.rimA);
    gu.uRimB.value.fromArray(P.globe.rimB);

    this.atmoMat.uniforms.uColA.value.fromArray(P.atmo.a);
    this.atmoMat.uniforms.uColB.value.fromArray(P.atmo.b);
    this.atmoMat.uniforms.uStrength.value = P.atmo.strength;

    for (const c of this.cards) {
      const u = c.mat.uniforms;
      u.uBorder.value.fromArray(P.card.border);
      u.uBackA.value.fromArray(P.card.backA);
      u.uBackB.value.fromArray(P.card.backB);
      u.uBackEdge.value.fromArray(P.card.backEdge);
    }

    this.wordMat.color.set(P.wordRing.color);
    this.wordMat.opacity = P.wordRing.opacity;
    this.wordMat.blending = P.wordRing.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    this.wordMat.needsUpdate = true;

    const setPlanet = (m: THREE.Mesh, c: { a: string; b: string; rim: string }) => {
      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.uA.value.set(c.a);
      u.uB.value.set(c.b);
      u.uRim.value.set(c.rim);
    };
    setPlanet(this.giant, P.giant);
    for (const m of this.moons) setPlanet(m, P.moon);

    this.land.forEach(({ mat }, i) => {
      const c = P.land[i];
      mat.uniforms.uRock.value.set(c.rock);
      mat.uniforms.uRim.value.set(c.rim);
      mat.uniforms.uShade.value.set(c.shade);
    });
  }

  /** Follow <html data-theme>, however it gets changed (toggle, saved preference, devtools). */
  private syncTheme = () => {
    const t = getTheme();
    if (t === this.theme) return;
    this.theme = t;
    this.palette = PALETTES[t];
    this.applyPalette();
    for (const c of this.cards) c.setTheme(t);
    this.wordTheme(t);
    this.resize(); // pixel scale differs per theme
  };

  /** Section shot, recoloured by the active theme. */
  private themedShot(s: Shot): Shot {
    return this.palette.shot ? this.palette.shot(s) : s;
  }

  // ------------------------------------------------------------------
  // layout
  // ------------------------------------------------------------------
  measure = () => {
    this.sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY, scene: el.dataset.scene || DEFAULT_SHOT };
      })
      .filter((s) => SHOTS[s.scene])
      .sort((a, b) => a.top - b.top);
  };

  private resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * this.quality * this.palette.pixelScale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();

    const sw = Math.max(2, Math.round(w * dpr * this.palette.skyScale));
    const sh = Math.max(2, Math.round(h * dpr * this.palette.skyScale));
    this.skyRT.setSize(sw, sh);
    this.skyMat.uniforms.uRes.value.set(sw, sh);

    for (const { mesh, mat, cfg } of this.land) {
      const hh = halfHAt(cfg.z);
      const hw = hh * this.aspect;
      const width = hw * 2 * 1.25; // margin for camera parallax
      mesh.scale.set(width, hh * 2, 1);
      mat.uniforms.uWidth.value = width;
      mat.uniforms.uHalfW.value = hw;
    }

    const mz = -6, mh = halfHAt(mz);
    this.moons[0].position.set(mh * this.aspect * 0.72, mh * 0.6, mz);
    this.moons[1].position.set(-mh * this.aspect * 0.15, mh * 0.82, -9);

    this.measure();
  };

  /** Scene for the current scroll position: a section owns the view, edges blend into neighbours. */
  private targetShot(): Shot {
    const s = this.sections;
    if (!s.length) return SHOTS[DEFAULT_SHOT];
    const mid = window.scrollY + window.innerHeight * 0.5;
    const band = window.innerHeight * 0.5;

    let i = s.findIndex((sec) => mid < sec.bottom);
    if (i === -1) return SHOTS[s[s.length - 1].scene];
    const cur = s[i];
    if (mid < cur.top) {
      if (i === 0) return SHOTS[cur.scene];
      const prev = s[i - 1];
      const t = clamp((mid - prev.bottom) / Math.max(1, cur.top - prev.bottom), 0, 1);
      return mixShots(SHOTS[prev.scene], SHOTS[cur.scene], t);
    }
    let shot = SHOTS[cur.scene];
    const dBottom = cur.bottom - mid;
    if (dBottom < band && s[i + 1]) shot = mixShots(shot, SHOTS[s[i + 1].scene], 0.5 * (1 - dBottom / band));
    const dTop = mid - cur.top;
    if (dTop < band && s[i - 1]) shot = mixShots(shot, SHOTS[s[i - 1].scene], 0.5 * (1 - dTop / band));
    return shot;
  }

  private onPointer = (e: PointerEvent) => {
    this.mouseTarget.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };

  // ------------------------------------------------------------------
  // frame
  // ------------------------------------------------------------------
  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const k = (rate: number) => 1 - Math.exp(-rate * dt);
    const reduced = this.opts.reduced;

    // adaptive quality
    if (dt > 1 / 40) {
      if (++this.slowFrames > 45 && this.quality > 0.55) {
        this.quality -= 0.15;
        this.slowFrames = 0;
        this.resize();
      }
    } else this.slowFrames = Math.max(0, this.slowFrames - 1);

    // scroll
    const sy = window.scrollY;
    const dy = clamp(sy - this.lastScroll, -80, 80);
    this.lastScroll = sy;
    this.vel += (dy / 80 - this.vel) * k(6);
    this.travel += (sy / window.innerHeight - this.travel) * k(5);
    const speed = Math.abs(this.vel); // 0..1

    this.mouse.lerp(this.mouseTarget, k(3));
    this.shot = mixShots(this.shot, this.themedShot(this.targetShot()), k(2.4));
    const s = this.shot;
    const time = reduced ? 0 : (now - this.start) / 1000;

    // camera: gentle pointer parallax (mountains at different depths shift against each other)
    this.camera.position.x = this.mouse.x * 0.35;
    this.camera.position.y = this.mouse.y * 0.2;
    this.camera.lookAt(0, 0, 0);

    // ---- sky ----
    const u = this.skyMat.uniforms;
    u.uTime.value = time;
    u.uTravel.value = this.travel;
    u.uVel.value = reduced ? 0 : this.vel;
    u.uMouse.value.copy(this.mouse);
    u.uDeep.value.fromArray(s.deep);
    u.uMid.value.fromArray(s.mid);
    u.uWarm.value.fromArray(s.warm);
    u.uGlow.value.fromArray(s.glow);
    u.uSun.value.fromArray(s.sun);
    u.uTilt.value = s.tilt;
    u.uCloud.value = s.cloud;
    u.uStars.value = s.stars;
    u.uLight.value = s.light;

    // ---- landscape: rises / sinks per section ----
    const fog = new THREE.Color().setRGB(
      s.mid[0] * 0.45 + s.warm[0] * 0.55, s.mid[1] * 0.45 + s.warm[1] * 0.55, s.mid[2] * 0.45 + s.warm[2] * 0.55);
    for (const { mesh, mat, cfg } of this.land) {
      const hh = halfHAt(cfg.z);
      mesh.position.y = -(1 - s.land) * cfg.sink * hh * 2 - Math.sin(this.travel * 0.4) * 0.04 * hh;
      mat.uniforms.uFogCol.value.copy(fog);
      mat.uniforms.uLightCol.value.fromArray(s.glow);
    }

    // ---- planets ----
    const gh = halfHAt(this.giant.position.z);
    this.giant.position.x = -gh * this.aspect - 3.4 + s.giant * 4.6;
    this.giant.position.y = -gh * 0.35;
    this.giant.rotation.y += dt * 0.02;

    // ---- globe: position per section, spin driven by scrolling ----
    const narrow = clamp(this.aspect / 1.7, 0.3, 1);
    this.globeRoot.position.set(s.globe[0] * narrow, s.globe[1], s.globe[2]);
    this.globeRoot.scale.setScalar(s.globeScale * (0.75 + 0.25 * narrow));
    this.tilt.rotation.x = s.ringTilt;
    this.tilt.rotation.z = 0.06;
    if (!reduced) {
      this.globe.rotation.y += dt * (0.05 + speed * 2.2);
      this.wordRing.rotation.y -= dt * (0.04 + speed * 1.2);
    }
    this.globeMat.uniforms.uTime.value = time;

    // ---- ring: free spin with scroll, or locked to the active project in the Work section ----
    const N = this.cards.length;
    const step = TAU / N;
    const engage = worldStore.work.engage;
    const free = reduced ? 0 : dt * (0.04 + speed * 1.4) * CAROUSEL_DIRECTION;
    if (engage > 0.001) {
      const want = -worldStore.work.index * step * CAROUSEL_DIRECTION;
      if (this.wrap === null) this.wrap = TAU * Math.round((this.ringAngle - want) / TAU);
      const target = want + this.wrap;
      this.ringAngle += (target - this.ringAngle) * k(7) * engage - free * (1 - engage);
    } else {
      this.wrap = null;
      this.ringAngle -= free;
    }
    this.ring.rotation.y = this.ringAngle;

    for (const c of this.cards) {
      const facing = Math.max(0, Math.cos(c.angle + this.ringAngle)); // 1 = facing camera
      const f = Math.pow(facing, 3);
      const focus = (0.6 + 0.4 * f) * (1 - engage) + f * engage;
      c.mat.uniforms.uFocus.value += (focus - c.mat.uniforms.uFocus.value) * k(8);
    }

    // ---- render: sky into its target, then the world on top ----
    this.renderer.setRenderTarget(this.skyRT);
    this.renderer.render(this.skyScene, this.skyCam);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);

    this.raf = requestAnimationFrame(this.frame);
  };

  // ------------------------------------------------------------------
  // lifecycle
  // ------------------------------------------------------------------
  private onVisibility = () => (document.hidden ? this.pause() : this.play());

  play() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  mount() {
    this.resize();
    this.shot = { ...this.themedShot(this.targetShot()) };
    window.addEventListener("resize", this.resize);
    window.addEventListener("pointermove", this.onPointer, { passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
    this.themeObserver = new MutationObserver(this.syncTheme);
    this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    this.syncTheme();
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(document.body);
    this.play();
  }

  destroy() {
    this.pause();
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("pointermove", this.onPointer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.themeObserver?.disconnect();
    this.ro?.disconnect();
    const disposeObj = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        for (const v of Object.values((mat as THREE.ShaderMaterial).uniforms ?? {})) {
          if (v.value instanceof THREE.Texture) v.value.dispose();
        }
        (mat as THREE.MeshBasicMaterial).map?.dispose();
        mat.dispose();
      }
    };
    this.scene.traverse(disposeObj);
    this.skyScene.traverse(disposeObj);
    this.skyRT.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
