import type { CSSProperties } from "react";
import type { Service } from "../models";
import useSiteTexts from "../hooks/useSiteTexts";
import { withBold } from "../lib/withBold";
import TransitionLink from "./transitionLink";
import GoPanelDemo from "./goPanelDemo";
import WorldPanel from "./worldPanel";

/** Couleur et taille suivent l'ordre : 1 = grand bloc lagon avec la démo, 2 = menthe, 3 = mandarine */
const BLOCKS = [
  { kind: "cms", tone: "lagon" },
  { kind: "build", tone: "menthe" },
  { kind: "host", tone: "mandarine" },
] as const;

const splitDetails = (details: string | null): string[] =>
  (details ?? "").split(",").map((item) => item.trim()).filter(Boolean);

/** Micro-entreprise : une carte en blocs (Go Panel, Refonte, Hébergement) et un bouton vers le contact. */
function Services({ services = [] }: { services?: Service[] }) {
  const { t } = useSiteTexts();
  if (!services.length) return null;

  // Sur la carte : un arrêt de la caméra entre l'hélice des projets et la vue d'ensemble
  return (
    <WorldPanel kind="services" label={t("services.panelLabel")} tone="soleil" anchor="services">
    <section className="services" id="services" aria-labelledby="services-title">
      <header className="services__head">
        <p className="services__kicker">{t("services.kicker")}</p>
        <h2 className="services__title" id="services-title">{t("services.title")}</h2>
        <p className="services__lead">{withBold(t("services.lead"))}</p>
      </header>

      <div className="services__panel">
        {services.slice(0, BLOCKS.length).map((service, i) => {
          const block = BLOCKS[i] ?? BLOCKS[0];
          const details = splitDetails(service.details);
          return (
            <article key={service.id} className={`block block--${block.kind}`} style={{ "--c": `var(--${block.tone})` } as CSSProperties}>
              <p className="block__tag">{service.tag}</p>
              <h3 className="block__title">{service.title}</h3>
              <p className="block__text">{service.text}</p>
              {details.length > 0 && (
                <ul className="block__details">
                  {details.map((detail) => <li key={detail}>{detail}</li>)}
                </ul>
              )}
              {block.kind === "cms" && <GoPanelDemo />}
            </article>
          );
        })}
        <div className="services__cta">
          <p>{t("services.cta.text")}</p>
          <TransitionLink className="btn btn--full" to="/#contact">{t("services.cta.button")}</TransitionLink>
        </div>
      </div>
    </section>
    </WorldPanel>
  );
}

export default Services;
