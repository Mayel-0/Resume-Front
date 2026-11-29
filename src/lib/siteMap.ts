import { gsap, prefersReducedMotion } from "./gsap";
import { clamp01, smoothPath, type Point } from "./world/strands";

// Carte du site vue de loin : sert au chargement (« Le tracé ») et à la page d'erreur.
// Maquette : design/page-erreur-carte.html, fiche : design/page-erreur-carte-handoff.md.

const SVG_NS = "http://www.w3.org/2000/svg";
const SAMPLES = 320;
const MOBILE_QUERY = "(max-width: 899px)";
/** Largeur à partir de laquelle les ondulations gardent leur amplitude pleine */
const FULL_WIDTH = 1200;
/** Longueurs (px) de l'entrée des brins, de leur resserrement final et de l'effilochage */
const RAMP_IN = 140;
const PINCH_OUT = 220;
const FRAY_LENGTH = 170;
const STOP_EPSILON = 0.002;
/** Le chargement ne trace pas plus vite que ça (s pour la ligne entière) */
const MIN_LOAD_S = 1.6;
/** Tant que la page n'est pas prête, la ligne s'arrête avant Contact */
const LOAD_CAP = 0.95;
const PLUNGE_SCALE = 3.2;
/** Décalage du panneau avant son apparition (translateY de .error-card) */
const CARD_OFFSET = 28;

export type Tone = "lagon" | "menthe" | "mandarine" | "soleil" | "none";

export interface MapStop {
  /** Clé du texte (admin) et libellé de secours si les textes ne sont pas arrivés */
  textKey: string;
  fallback: string;
  tone: Exclude<Tone, "none">;
  to: string;
  /** Position en part du cadre : desktop, mobile */
  d: Point;
  m: Point;
}

/** Les cinq chapitres, mêmes couleurs et ancres que la carte de l'accueil */
export const MAP_STOPS: MapStop[] = [
  { textKey: "hero.panelLabel", fallback: "Accueil", tone: "lagon", to: "/", d: [0.07, 0.16], m: [0.14, 0.12] },
  { textKey: "about.panelLabel", fallback: "À propos", tone: "lagon", to: "/#apropos", d: [0.29, 0.09], m: [0.74, 0.24] },
  { textKey: "parcours.panelLabel", fallback: "Parcours", tone: "menthe", to: "/#parcours", d: [0.5, 0.3], m: [0.18, 0.46] },
  { textKey: "projects.panelLabel", fallback: "Projets", tone: "mandarine", to: "/#projets", d: [0.71, 0.11], m: [0.72, 0.66] },
  { textKey: "contact.panelLabel", fallback: "Contact", tone: "soleil", to: "/#contact", d: [0.88, 0.4], m: [0.3, 0.88] },
];

// Brins de la carte (fiche) : lagon devant, les secondaires ondulent et s'écartent à la coupure
const MAP_STRANDS = [
  { color: "--soleil", width: 1.5, amp: 22, wave: 220, phase: 3.1, fray: 34 },
  { color: "--menthe", width: 2, amp: 38, wave: 380, phase: 1.7, fray: -26 },
  { color: "--mandarine", width: 2, amp: 30, wave: 300, phase: 0, fray: 22 },
  { color: "--lagon", width: 3, amp: 0, wave: 1, phase: 0, fray: 0 },
] as const;

interface Sample {
  s: number;
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface MapGeo {
  width: number;
  height: number;
  mobile: boolean;
  d: string;
  length: number;
  samples: Sample[];
  /** Part du tracé où se trouve chaque arrêt */
  fracs: number[];
}

export interface Trace {
  strands: SVGPathElement[];
  frays: SVGCircleElement[];
  head: SVGCircleElement;
  end: number;
}

const isMobileMap = (): boolean => window.matchMedia(MOBILE_QUERY).matches;

const smooth = (t: number): number => {
  const k = clamp01(t);
  return k * k * (3 - 2 * k);
};

function svgEl<K extends keyof SVGElementTagNameMap>(svg: SVGSVGElement, tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, String(value)));
  svg.append(el);
  return el;
}

/** Mesure le cadre (sans les transformations), échantillonne le tracé et place les arrêts */
export function measureMap(frame: HTMLElement, svg: SVGSVGElement, stops: HTMLElement[]): MapGeo {
  const width = frame.clientWidth;
  const height = frame.clientHeight;
  const mobile = isMobileMap();
  const points = MAP_STOPS.map((stop): Point => {
    const [fx, fy] = mobile ? stop.m : stop.d;
    return [fx * width, fy * height];
  });
  const d = smoothPath(points);

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.replaceChildren();
  const probe = svgEl(svg, "path", { d });
  const length = probe.getTotalLength();
  const raw = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const s = (length * i) / SAMPLES;
    const p = probe.getPointAtLength(s);
    return { s, x: p.x, y: p.y };
  });
  probe.remove();

  const samples = raw.map((p, i) => {
    const a = raw[Math.max(0, i - 1)] ?? p;
    const b = raw[Math.min(SAMPLES, i + 1)] ?? p;
    const n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { ...p, nx: -(b.y - a.y) / n, ny: (b.x - a.x) / n };
  });
  const fracs = points.map(([x, y]) => {
    const nearest = samples.reduce((best, p) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y) ? p : best));
    return nearest.s / length;
  });

  stops.forEach((el, i) => {
    const [x, y] = points[i] ?? [0, 0];
    el.style.setProperty("--x", String(x));
    el.style.setProperty("--y", String(y));
  });
  frame.style.setProperty("--ox", `${points[0]?.[0] ?? 0}px`);
  frame.style.setProperty("--oy", `${points[0]?.[1] ?? 0}px`);

  return { width, height, mobile, d, length, samples, fracs };
}

/** Part du tracé atteinte quand `reached` chapitres sont chargés : la coupure tombe après le dernier */
export function endFor(geo: MapGeo, reached: number): number {
  if (reached <= 0) return 0;
  if (reached >= MAP_STOPS.length) return 1;
  const last = geo.fracs[reached - 1] ?? 0;
  const next = geo.fracs[reached] ?? 1;
  return last + (next - last) * 0.4;
}

function strandPath(geo: MapGeo, cfg: (typeof MAP_STRANDS)[number], end: number, frayed: boolean): string {
  const endL = end * geo.length;
  const k = Math.min(1, geo.width / FULL_WIDTH);
  return geo.samples
    .filter((p) => p.s <= endL + 0.01)
    .map((p, i) => {
      const rampIn = Math.min(1, p.s / RAMP_IN);
      const tail = smooth((p.s - (endL - FRAY_LENGTH)) / FRAY_LENGTH);
      const rampOut = frayed ? 1 + 1.2 * tail : clamp01((geo.length - p.s) / PINCH_OUT);
      const wave = cfg.amp * k * rampIn * rampOut * Math.sin((2 * Math.PI * p.s) / cfg.wave + cfg.phase);
      const off = wave + (frayed ? cfg.fray * k * tail : 0);
      return `${i ? "L" : "M"}${(p.x + p.nx * off).toFixed(1)},${(p.y + p.ny * off).toFixed(1)}`;
    })
    .join(" ");
}

/** Dessine le trajet fantôme et les brins jusqu'à `end` (non tracés : dashoffset à 1) */
export function buildTrace(svg: SVGSVGElement, geo: MapGeo, end: number, frayed: boolean): Trace {
  svg.replaceChildren();
  svgEl(svg, "path", { class: "site-map__ghost", d: geo.d });
  const strands = end <= 0 ? [] : MAP_STRANDS.map((cfg) => {
    const el = svgEl(svg, "path", { class: "site-map__strand", d: strandPath(geo, cfg, end, frayed), pathLength: 1, "stroke-dashoffset": 1 });
    el.style.stroke = `var(${cfg.color})`;
    el.style.strokeWidth = String(cfg.width);
    return el;
  });
  const frays = frayed
    ? strands.map((el, i) => {
        const p = el.getPointAtLength(el.getTotalLength());
        const dot = svgEl(svg, "circle", { class: "site-map__fray", cx: p.x, cy: p.y, r: 2.6 });
        dot.style.fill = `var(${MAP_STRANDS[i]?.color ?? "--lagon"})`;
        return dot;
      })
    : [];
  const head = svgEl(svg, "circle", { class: "site-map__head", r: 5 });
  return { strands, frays, head, end };
}

/** Avance la ligne à `p` (0 → 1 de la partie atteinte) ; les arrêts s'allument à son passage */
export function drawTo(trace: Trace, geo: MapGeo, stops: HTMLElement[], p: number): void {
  trace.strands.forEach((el) => el.setAttribute("stroke-dashoffset", String(1 - p)));
  stops.forEach((el, i) => el.classList.toggle("is-on", trace.end > 0 && p * trace.end >= (geo.fracs[i] ?? 1) - STOP_EPSILON));
  const main = trace.strands.at(-1);
  if (!main) return;
  const pt = main.getPointAtLength(main.getTotalLength() * p);
  trace.head.setAttribute("cx", String(pt.x));
  trace.head.setAttribute("cy", String(pt.y));
}

/** 404 : un détour quitte la ligne entre Parcours et Projets et descend jusqu'au panneau */
export function drawBranch(svg: SVGSVGElement, geo: MapGeo, frame: HTMLElement, card: HTMLElement, instant: boolean): gsap.core.Tween | null {
  const from = geo.samples[Math.round(SAMPLES * 0.68)];
  if (!from) return null;
  const f = frame.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const offset = card.classList.contains("is-on") ? 0 : CARD_OFFSET;
  // Miroir : le rond vit du côté opposé au panneau (à droite), hors de son emprise
  const to: Point = [f.width - (c.right - f.left - 48), c.top - f.top - offset];
  const path = svgEl(svg, "path", {
    class: "site-map__branch",
    pathLength: 1,
    "stroke-dashoffset": instant ? 0 : 1,
    d: `M${from.x},${from.y} C${from.x},${(from.y + to[1]) / 2} ${to[0] - 60},${to[1] - 80} ${to[0]},${to[1]}`,
  });
  const ring = () => svgEl(svg, "circle", { class: "site-map__ring", cx: to[0], cy: to[1], r: 5 });
  if (instant) {
    ring();
    return null;
  }
  return gsap.to(path, { attr: { "stroke-dashoffset": 0 }, duration: 0.6, ease: "power3.out", onComplete: ring });
}

/**
 * Chargement : la ligne suit la progression réelle (`target`, 0 → 1) sans jamais tracer
 * le trajet complet en moins de MIN_LOAD_S. Résout quand la ligne est arrivée à Contact.
 */
export function followLoading(target: () => number, onFrame: (p: number) => void): Promise<void> {
  const reduced = prefersReducedMotion();
  return new Promise((resolve) => {
    let p = 0;
    let last = gsap.ticker.time;
    const loop = gsap.to({}, {
      duration: 3600,
      ease: "none",
      onUpdate: () => {
        const now = gsap.ticker.time;
        const goal = clamp01(target());
        p = reduced ? goal : Math.min(goal, p + (now - last) / MIN_LOAD_S);
        last = now;
        onFrame(p);
        if (p < 1) return;
        loop.kill();
        resolve();
      },
    });
  });
}

/** Progression du chargement : capée tant que la page n'a pas signalé qu'elle est prête */
export const loadTarget = (settled: number, requested: number, ready: boolean): number =>
  ready ? 1 : requested ? Math.min(LOAD_CAP, settled / requested) : 0;

/** Plongée de caméra vers Accueil (pause 0,25 s, puis 0,9 s, fondu à mi-course) ; mouvement réduit : fondu */
export function plunge(frame: HTMLElement, fadeTarget: HTMLElement = frame): Promise<void> {
  const tl = gsap.timeline();
  if (prefersReducedMotion()) {
    tl.to(fadeTarget, { autoAlpha: 0, duration: 0.3 });
  } else {
    tl.to(frame, { scale: PLUNGE_SCALE, duration: 0.9, ease: "power4.inOut" }, 0.25)
      .to(fadeTarget, { autoAlpha: 0, duration: 0.45, ease: "power1.in" }, 0.7);
  }
  return new Promise((resolve) => {
    tl.eventCallback("onComplete", () => resolve());
  });
}

/** Fondu simple (chargement qui débouche sur une erreur ou une autre page que l'accueil) */
export function fadeOut(el: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    gsap.to(el, { autoAlpha: 0, duration: prefersReducedMotion() ? 0.2 : 0.4, ease: "power1.out", onComplete: () => resolve() });
  });
}
