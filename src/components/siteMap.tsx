import type { Ref } from "react";
import TransitionLink from "./transitionLink";
import { MAP_STOPS } from "../lib/siteMap";
import type { MapText } from "../hooks/useMapTexts";

interface SiteMapProps {
  frameRef: Ref<HTMLDivElement>;
  svgRef: Ref<SVGSVGElement>;
  stopsRef: Ref<HTMLUListElement>;
  /** Vrai sur la page d'erreur : les arrêts sont la navigation. Faux pendant le chargement. */
  linked: boolean;
  /** Arrêts dont les données sont arrivées ; les autres portent « (pas chargé) » */
  reached: number;
  text: MapText;
}

/**
 * SiteMap — la carte du site vue de loin : trajet en pointillé, ligne à quatre brins
 * (dessinée par lib/siteMap) et un arrêt par chapitre.
 */
function SiteMap({ frameRef, svgRef, stopsRef, linked, reached, text }: SiteMapProps) {
  const stops = MAP_STOPS.map((stop, i) => {
    const label = text(stop.textKey) || stop.fallback;
    return (
      <li key={stop.to} className={`site-map__stop site-map__stop--${stop.tone}`}>
        {linked ? (
          <TransitionLink to={stop.to}>
            <span>{label}</span>
            {i >= reached && <b className="sr-only"> {text("error.notLoaded")}</b>}
          </TransitionLink>
        ) : (
          <p><span>{label}</span></p>
        )}
      </li>
    );
  });

  return (
    <div className="site-map" ref={frameRef}>
      <svg className="site-map__trace" ref={svgRef} aria-hidden="true" focusable="false" />
      {linked ? (
        <nav aria-label={text("error.mapLabel")}>
          <ul className="site-map__stops" ref={stopsRef}>{stops}</ul>
        </nav>
      ) : (
        <ul className="site-map__stops" ref={stopsRef} aria-hidden="true">{stops}</ul>
      )}
    </div>
  );
}

interface MapHudProps {
  label: string;
  countRef?: Ref<HTMLSpanElement>;
  barRef: Ref<HTMLSpanElement>;
}

/** HUD de la carte : libellé annoncé poliment, compteur et barre décoratifs (mis à jour par GSAP) */
export function MapHud({ label, countRef, barRef }: MapHudProps) {
  return (
    <div className="hud" role="status" aria-live="polite">
      <span className="hud__label">{label}</span>
      <span className="hud__count" ref={countRef} aria-hidden="true" />
      <span className="hud__bar" aria-hidden="true"><span ref={barRef} /></span>
    </div>
  );
}

export default SiteMap;
