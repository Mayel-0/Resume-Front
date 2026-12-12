import { useRef } from "react";
import { Check } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion } from "../lib/gsap";

/** Timings de la fiche section-micro-entreprise (secondes) */
const CHIP_S = 0.18;
const PAUSE_S = 0.35;
const OUT_S = 0.25;
const IN_S = 0.4;
const GAP_S = 0.35;
const SWAP_Y = 8;
/** La démo part quand le panneau a fini d'apparaître */
const START_DELAY_MS = 1200;
const SITE_EASE = "expo.out";

/** Les étapes : quel champ s'encadre, quels contenus changent */
const STEPS = [
  { field: "text", swaps: ['[data-field="text"] .swap'] },
  { field: "img", swaps: ['[data-field="img"]'] },
  { field: "promo", swaps: ['[data-field="promo"] .swap', '[data-field="banner"] .swap'] },
] as const;

// Contenus décoratifs de la démo : une boutique fictive, pas un vrai client (fiche section-micro-entreprise)
const DEMO = {
  site: "Site de démonstration",
  mode: "Mode édition",
  bannerOld: "Nouvelle collection",
  bannerNew: "−20 % sur tout le site ce week-end",
  nameOld: "Tasse en grès",
  nameNew: "Bol en grès émaillé",
  desc: "Fait main, pièce unique",
  priceOld: "24 €",
  priceNew: "19 €",
  badge: "−20 %",
  version: "Version du jour, 14 h 32",
  saved: "Enregistré",
  label: "Démonstration de Go Panel : sur une boutique de démonstration, on clique sur un texte, une image ou un prix pour le modifier",
} as const;

/**
 * Fenêtre de l'éditeur Go Panel. Affichée dans son état final (après les modifications) :
 * `.swap > .old` est masqué en CSS, le champ Promo reste encadré.
 */
function GoPanelDemo() {
  const root = useRef<HTMLElement>(null);

  // Démo jouée une fois quand le panneau de la carte apparaît, rejouée au survol. Sans animation : état final.
  useGSAP(
    () => {
      const editor = root.current;
      const panel = editor?.closest<HTMLElement>(".panel");
      if (!editor || !panel || prefersReducedMotion()) return undefined;

      const q = <T extends Element>(sel: string) => Array.from(editor.querySelectorAll<T>(sel));
      const field = (name: string) => editor.querySelector<HTMLElement>(`[data-field="${name}"]`);
      const saved = editor.querySelector(".editor__saved");

      const build = () => {
        const tl = gsap.timeline({ paused: true });
        // Point de départ : anciens contenus, aucun champ encadré, pas encore enregistré
        // Les étiquettes reprennent leur style CSS (visibles seulement sur le champ encadré)
        const clearChip = (el: HTMLElement | null) => gsap.set(el?.querySelector(".field__chip") ?? [], { clearProps: "opacity,visibility,transform" });
        tl.call(() => q<HTMLElement>(".field").forEach((el) => {
          el.classList.remove("is-active");
          clearChip(el);
        }));
        tl.set(q(".swap > .old"), { autoAlpha: 1, y: 0 });
        tl.set(q(".swap > .new"), { autoAlpha: 0, y: SWAP_Y });
        tl.set(saved, { autoAlpha: 0, y: -6 });
        STEPS.forEach((step, i) => {
          const el = field(step.field);
          const previous = i > 0 ? field(STEPS[i - 1]?.field ?? "") : null;
          tl.call(() => {
            previous?.classList.remove("is-active");
            clearChip(previous);
            el?.classList.add("is-active");
          });
          tl.fromTo(el?.querySelector(".field__chip") ?? [], { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: CHIP_S, ease: "power2.out" });
          const olds = step.swaps.flatMap((sel) => q(`${sel} > .old`));
          const news = step.swaps.flatMap((sel) => q(`${sel} > .new`));
          tl.to(olds, { autoAlpha: 0, y: -SWAP_Y, duration: OUT_S, ease: "power2.in" }, `+=${PAUSE_S}`);
          tl.to(news, { autoAlpha: 1, y: 0, duration: IN_S, ease: SITE_EASE });
          tl.to({}, { duration: GAP_S });
        });
        tl.to(saved, { autoAlpha: 1, y: 0, duration: 0.2, ease: "power2.out" });
        return tl;
      };

      const tl = build();
      let timer = 0;
      const play = () => {
        if (!tl.isActive()) tl.restart();
      };
      const start = () => {
        if (!panel.classList.contains("is-on") || tl.progress() > 0) return;
        timer = window.setTimeout(play, START_DELAY_MS);
        observer.disconnect();
      };
      const observer = new MutationObserver(start);
      observer.observe(panel, { attributes: true, attributeFilter: ["class"] });
      start();
      editor.addEventListener("pointerenter", play);

      return () => {
        window.clearTimeout(timer);
        observer.disconnect();
        editor.removeEventListener("pointerenter", play);
        tl.kill();
      };
    },
    { scope: root }
  );

  return (
    <figure className="editor" aria-label={DEMO.label} ref={root}>
      <div className="editor__bar" aria-hidden="true">
        <span>{DEMO.site}</span>
        <span className="editor__mode">{DEMO.mode}</span>
      </div>
      <div className="editor__page" aria-hidden="true">
        <div className="field shop__banner" data-field="banner">
          <span className="swap"><span className="old">{DEMO.bannerOld}</span><span className="new">{DEMO.bannerNew}</span></span>
        </div>
        <div className="shop__body">
          <div className="field shop__img swap" data-field="img">
            <span className="field__chip">Image</span>
            <svg className="old" viewBox="0 0 100 100"><rect width="100" height="100" fill="#d9c9b0" /><rect x="28" y="34" width="38" height="40" rx="6" fill="#8a6a4f" /><path d="M66 44 h6 a8 8 0 0 1 0 16 h-6" fill="none" stroke="#8a6a4f" strokeWidth="5" /><ellipse cx="47" cy="34" rx="19" ry="4" fill="#6e5440" /></svg>
            <svg className="new" viewBox="0 0 100 100"><rect width="100" height="100" fill="#bcd3d8" /><path d="M22 46 h56 a28 24 0 0 1 -56 0z" fill="#2f6f7e" /><ellipse cx="50" cy="46" rx="28" ry="5" fill="#245866" /></svg>
          </div>
          <div>
            <div className="field" data-field="text">
              <span className="field__chip">Texte</span>
              <p className="shop__name swap"><span className="old">{DEMO.nameOld}</span><span className="new">{DEMO.nameNew}</span></p>
            </div>
            <p className="shop__desc">{DEMO.desc}</p>
            <div className="field field--inline is-active" data-field="promo">
              <span className="field__chip">Promo</span>
              <p className="shop__price swap">
                <span className="old">{DEMO.priceOld}</span>
                <span className="new">{DEMO.priceNew} <s>{DEMO.priceOld}</s> <span className="shop__badge">{DEMO.badge}</span></span>
              </p>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="editor__status" aria-hidden="true">
        <span>{DEMO.version}</span>
        <span className="editor__saved"><Check size={14} strokeWidth={2.5} aria-hidden="true" />{DEMO.saved}</span>
      </figcaption>
    </figure>
  );
}

export default GoPanelDemo;
