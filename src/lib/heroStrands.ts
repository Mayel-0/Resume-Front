const SVG_NS = "http://www.w3.org/2000/svg";
/** Une couleur par couche, dans l'ordre de la liste (jetons de la palette) */
export const STRAND_COLORS = ["--lagon", "--menthe", "--mandarine", "--soleil"] as const;
/** Mêmes épaisseurs que la ligne de la carte */
export const STRAND_WIDTHS = [3, 2, 2, 1.5] as const;
const MOBILE_MAX_WIDTH = 899;
const CLEARANCE_ABOVE_INTRO = 24;

interface Box { top: number; bottom: number; left: number; height: number; width: number }

/** Position d'un élément dans le repère du hero, même quand la caméra met le hero à l'échelle */
function measure(el: Element, origin: DOMRect, scale: number): Box {
  const r = el.getBoundingClientRect();
  return {
    top: (r.top - origin.top) / scale,
    bottom: (r.bottom - origin.top) / scale,
    left: (r.left - origin.left) / scale,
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
    return `M -20 ${top} C ${width * 0.3} ${y0 - amp}, ${width * 0.6} ${mid + amp}, ${width + 20} ${mid}`;
  }
  const x = (fraction: number) => width * fraction;
  return `M -20 ${y0}`
    + ` C ${x(0.16)} ${y0 - amp}, ${x(0.28)} ${y0 + amp + off}, ${x(0.42)} ${y0 + off}`
    + ` S ${x(0.6)} ${y0 + 120 - amp}, ${x(0.66)} ${(y0 + end.y) / 2 + off}`
    + ` S ${end.x - 70} ${end.y}, ${end.x} ${end.y}`;
}

/** Dessine (ou remet à jour) les fils du hero dans le SVG, un par ligne de la liste, et renvoie les chemins. */
export function tracePaths(hero: HTMLElement, svg: SVGSVGElement, rows: HTMLElement[]): SVGPathElement[] {
  const origin = hero.getBoundingClientRect();
  const scale = origin.width / hero.offsetWidth || 1;
  const width = hero.offsetWidth;
  const name = measure(hero.querySelector(".hero__last") ?? hero, origin, scale);
  const intro = hero.querySelector(".hero__intro");
  const introTop = intro ? measure(intro, origin, scale).top : hero.offsetHeight;

  svg.setAttribute("viewBox", `0 0 ${width} ${hero.offsetHeight}`);
  const existing = Array.from(svg.querySelectorAll("path"));
  return rows.slice(0, STRAND_COLORS.length).map((row, i) => {
    const r = measure(row, origin, scale);
    // On réutilise les chemins existants : un tracé en cours d'animation ne doit pas être détruit
    const path = existing[i] ?? document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", pathFor(i, width, name, introTop, { x: r.left + 5, y: r.top + r.height / 2 }));
    path.setAttribute("stroke", `var(${STRAND_COLORS[i]})`);
    if (!existing[i]) {
      path.setAttribute("stroke-width", String(STRAND_WIDTHS[i]));
      svg.append(path);
    }
    return path;
  });
}
