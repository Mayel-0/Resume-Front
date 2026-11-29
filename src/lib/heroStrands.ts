const SVG_NS = "http://www.w3.org/2000/svg";
/** Une couleur par couche, dans l'ordre de la liste (jetons de la palette) */
export const STRAND_COLORS = ["--lagon", "--menthe", "--mandarine", "--soleil"] as const;
/** Mêmes épaisseurs que la ligne de la carte */
export const STRAND_WIDTHS = [3, 2, 2, 1.5] as const;
const MOBILE_MAX_WIDTH = 899;
const CLEARANCE_ABOVE_INTRO = 24;
/** Les fils de sortie se rejoignent à 14 px du bord droit, 64 px sous la liste : départ de la ligne de la carte */
const JOIN_INSET_X = 14;
const JOIN_BELOW_STACK = 64;
const DOT_INSET = 5;

interface Box { top: number; bottom: number; left: number; right: number; height: number; width: number }

export interface HeroStrands {
  /** Un fil par couche : de la gauche jusqu'à la pastille de gauche */
  ins: SVGPathElement[];
  /** Bureau seulement : de la pastille de droite jusqu'au départ de la ligne de la carte */
  outs: SVGPathElement[];
}

/** Position d'un élément dans le repère du hero, même quand la caméra met le hero à l'échelle */
function measure(el: Element, origin: DOMRect, scale: number): Box {
  const r = el.getBoundingClientRect();
  return {
    top: (r.top - origin.top) / scale,
    bottom: (r.bottom - origin.top) / scale,
    left: (r.left - origin.left) / scale,
    right: (r.right - origin.left) / scale,
    height: r.height / scale,
    width: r.width / scale,
  };
}

/** Tracé d'un fil : entre à gauche à hauteur du nom, ondule derrière le portrait, rejoint sa pastille. */
function pathFor(i: number, width: number, name: Box, introTop: number, end: { x: number; y: number }): string {
  const amp = 28 + i * 9;
  const off = i * 14;
  const y0 = Math.min(name.top + name.height * (0.3 + i * 0.14), introTop - CLEARANCE_ABOVE_INTRO - (amp + off) * 0.8);
  if (width <= MOBILE_MAX_WIDTH) {
    // Mobile : les fils traversent le nom, passent derrière le portrait et sortent à droite
    const top = name.bottom + 14 + i * 12;
    const mid = top + 70 + i * 10;
    return `M -20 ${top} C ${width * 0.3} ${top - amp}, ${width * 0.6} ${mid + amp}, ${width + 20} ${mid}`;
  }
  const x = (fraction: number) => width * fraction;
  return `M -20 ${y0}`
    + ` C ${x(0.16)} ${y0 - amp}, ${x(0.28)} ${y0 + amp + off}, ${x(0.42)} ${y0 + off}`
    + ` S ${x(0.6)} ${y0 + 120 - amp}, ${x(0.66)} ${(y0 + end.y) / 2 + off}`
    + ` S ${end.x - 70} ${end.y}, ${end.x} ${end.y}`;
}

/** Marge entre le bord droit de la liste et le premier fil de sortie, puis entre deux fils */
const GUTTER_GAP = 22;
const GUTTER_STEP = 8;

/**
 * Fil de sortie : sort à droite de sa pastille, longe la liste par une gouttière libre (à droite du texte le plus large),
 * puis rejoint les trois autres au bord droit du hero. Il ne passe donc jamais sur les libellés des lignes du dessous.
 */
function outFor(i: number, from: { x: number; y: number }, join: { x: number; y: number }, listRight: number): string {
  const gx = Math.min(Math.max(from.x, listRight) + GUTTER_GAP + i * GUTTER_STEP, join.x - 4);
  const midY = from.y + (join.y - from.y) * 0.5;
  return `M ${from.x} ${from.y} C ${from.x + (gx - from.x) * 0.6} ${from.y}, ${gx} ${from.y + 14}, ${gx} ${midY}`
    + ` S ${join.x - 16 + i * 2} ${join.y - 30}, ${join.x} ${join.y}`;
}

/** Crée ou réutilise un chemin : un tracé en cours d'animation ne doit pas être détruit. */
function pathAt(svg: SVGSVGElement, existing: SVGPathElement | undefined, i: number, d: string): SVGPathElement {
  const color = STRAND_COLORS[i % STRAND_COLORS.length];
  const path = existing ?? document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  path.setAttribute("stroke", `var(${color})`);
  if (!path.isConnected) {
    path.setAttribute("stroke-width", String(STRAND_WIDTHS[i % STRAND_WIDTHS.length]));
    svg.append(path);
  }
  return path;
}

/** Dessine (ou remet à jour) les fils du hero dans le SVG, un par ligne de la liste. */
export function tracePaths(hero: HTMLElement, svg: SVGSVGElement, rows: HTMLElement[]): HeroStrands {
  const origin = hero.getBoundingClientRect();
  const scale = origin.width / hero.offsetWidth || 1;
  const width = hero.offsetWidth;
  const name = measure(hero.querySelector(".hero__last") ?? hero, origin, scale);
  const intro = hero.querySelector(".hero__intro");
  const introTop = intro ? measure(intro, origin, scale).top : hero.offsetHeight;
  const stack = hero.querySelector(".stack");
  const desktop = width > MOBILE_MAX_WIDTH && stack !== null;

  svg.setAttribute("viewBox", `0 0 ${width} ${hero.offsetHeight}`);
  const existingIns = Array.from(svg.querySelectorAll<SVGPathElement>("path.is-in"));
  const existingOuts = Array.from(svg.querySelectorAll<SVGPathElement>("path.is-out"));
  const used = rows.slice(0, STRAND_COLORS.length).map((row) => measure(row, origin, scale));

  const ins = used.map((r, i) => {
    const path = pathAt(svg, existingIns[i], i, pathFor(i, width, name, introTop, { x: r.left + DOT_INSET, y: r.top + r.height / 2 }));
    path.classList.add("is-in");
    return path;
  });
  const join = stack ? { x: width - JOIN_INSET_X, y: measure(stack, origin, scale).bottom + JOIN_BELOW_STACK } : null;
  const listRight = Math.max(...used.map((r) => r.right), 0);
  const outs = desktop && join
    ? used.map((r, i) => {
        const path = pathAt(svg, existingOuts[i], i, outFor(i, { x: r.right - DOT_INSET, y: r.top + r.height / 2 }, join, listRight));
        path.classList.add("is-out");
        return path;
      })
    : [];
  // Moins de couches, ou passage bureau → mobile : les chemins en trop disparaissent
  [...existingIns.slice(ins.length), ...existingOuts.slice(outs.length)].forEach((path) => path.remove());
  return { ins, outs };
}
