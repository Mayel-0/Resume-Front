import { useEffect, useRef } from "react";
import SiteMap, { MapHud } from "./siteMap";
import useMapTexts from "../hooks/useMapTexts";
import { getLoadStats, onLoadChange } from "../lib/api";
import { useGSAP } from "../lib/gsap";
import { buildTrace, drawTo, fadeOut, followLoading, loadTarget, measureMap, plunge } from "../lib/siteMap";

interface SiteLoaderProps {
  /** La page affichée a ses données (ou son erreur) */
  ready: boolean;
  /** Vrai sur l'accueil : la caméra plonge vers Accueil ; sinon simple fondu */
  toHome: boolean;
  /** Le site peut lancer ses entrées (début de la plongée) */
  onReveal: () => void;
  /** Le chargement a disparu */
  onDone: () => void;
}

/**
 * SiteLoader — premier chargement « Le tracé » : la ligne se trace d'Accueil à Contact au rythme
 * des requêtes (au moins 1,6 s), le HUD compte de 000 à 100, puis la caméra plonge vers Accueil.
 * Si une requête a échoué, simple fondu : la page d'erreur prend le relais avec sa propre ligne.
 */
function SiteLoader({ ready, toHome, onReveal, onDone }: SiteLoaderProps) {
  const text = useMapTexts();
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const stopsRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  // Lu à chaque image : la ligne ne dépasse pas ce que les données autorisent
  const readyRef = useRef(ready);
  const stats = useRef(getLoadStats());
  const callbacks = useRef({ toHome, onReveal, onDone });

  useEffect(() => {
    readyRef.current = ready;
    callbacks.current = { toHome, onReveal, onDone };
  });

  useEffect(() => onLoadChange(() => { stats.current = getLoadStats(); }), []);

  useGSAP(
    () => {
      const root = rootRef.current;
      const frame = frameRef.current;
      const svg = svgRef.current;
      if (!root || !frame || !svg) return;

      const stops = Array.from(stopsRef.current?.children ?? []).filter((el): el is HTMLElement => el instanceof HTMLElement);
      const geo = measureMap(frame, svg, stops);
      const trace = buildTrace(svg, geo, 1, false);
      trace.head.classList.add("is-on");

      const target = () => loadTarget(stats.current.settled, stats.current.requested, readyRef.current);
      void followLoading(target, (p) => {
        drawTo(trace, geo, stops, p);
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
        if (countRef.current) countRef.current.textContent = ` · ${String(Math.round(p * 100)).padStart(3, "0")}`;
      }).then(async () => {
        trace.head.classList.remove("is-on");
        const { toHome: home, onReveal: reveal, onDone: done } = callbacks.current;
        const failed = stats.current.failed > 0;
        reveal();
        await (home && !failed ? plunge(frame, root) : fadeOut(root));
        done();
      });
    },
    { scope: rootRef }
  );

  return (
    <div className="site-loader" ref={rootRef}>
      <SiteMap frameRef={frameRef} svgRef={svgRef} stopsRef={stopsRef} linked={false} reached={0} text={text} />
      <MapHud label={text("loader.label")} countRef={countRef} barRef={barRef} />
    </div>
  );
}

export default SiteLoader;
