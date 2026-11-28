import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "../lib/gsap";
import { useTransition } from "../context/transitionContext";
import { assetUrl, CV_URL, CV_FILENAME } from "../lib/api";
import TransitionLink from "./transitionLink";
import type { HeroLayer, Profile, Social } from "../models";
import useSiteTexts from "../hooks/useSiteTexts";
import { tracePaths, STRAND_COLORS, STRAND_WIDTHS, type HeroStrands } from "../lib/heroStrands";

interface HeroProps {
  /** Absent tant que l'API n'a pas répondu */
  profil?: Profile;
  layers?: HeroLayer[];
  socials?: Social[];
}

/** Le brin lagon porte la couche « interface » : une couleur par couche, dans l'ordre de la liste */
const rowTone = (index: number) => (index === 0 ? "" : ` stack__row--${["menthe", "mandarine", "soleil"][index - 1] ?? ""}`);

const HOVER_EXTRA_WIDTH = 2;
const DIMMED_OPACITY = 0.18;
/** Les fils de sortie se dessinent après ceux d'entrée, plus vite */
const OUT_START_S = 1.85;
const OUT_DURATION_S = 0.85;

/** `**texte**` dans un champ de l'admin : passage en gras (maquette : « Je cherche une alternance… ») */
function withBold(text: string) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}

function Hero({ profil, layers = [], socials = [] }: HeroProps) {
  const { t } = useSiteTexts();
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { revealed } = useTransition();
  const lastName = profil?.lastName ?? "";
  const ready = Boolean(profil?.firstName && lastName);

  useGSAP(
    () => {
      const hero = root.current;
      const svgEl = svg.current;
      if (!hero || !svgEl || !revealed || !ready) return;

      const rows = Array.from(hero.querySelectorAll<HTMLElement>(".stack__row"));
      const reduced = prefersReducedMotion();
      let strands: HeroStrands = tracePaths(hero, svgEl, rows);
      let cancelled = false;
      let tl: gsap.core.Timeline | undefined;

      // Survol ou focus d'une ligne : son fil s'épaissit, les autres s'effacent
      const focusRow = (index: number | null) => {
        [...strands.ins, ...strands.outs].forEach((path, j) => {
          const i = j % STRAND_COLORS.length;
          const on = index === i;
          gsap.to(path, {
            attr: { "stroke-width": (STRAND_WIDTHS[i] ?? 0) + (on ? HOVER_EXTRA_WIDTH : 0) },
            opacity: index === null || on ? 1 : DIMMED_OPACITY,
            duration: 0.35,
            overwrite: "auto",
          });
        });
      };
      const cleanups = rows.map((row, i) => {
        const enter = () => focusRow(i);
        const leave = () => focusRow(null);
        row.addEventListener("pointerenter", enter);
        row.addEventListener("pointerleave", leave);
        row.addEventListener("focus", enter);
        row.addEventListener("blur", leave);
        return () => {
          row.removeEventListener("pointerenter", enter);
          row.removeEventListener("pointerleave", leave);
          row.removeEventListener("focus", enter);
          row.removeEventListener("blur", leave);
        };
      });

      // Les fils dépendent de la taille du nom : on charge les polices du hero avant de les tracer
      const heroFonts = ['600 20px "Titre"', '400 20px "Text"'].map((font) => document.fonts.load(font));
      void Promise.all(heroFonts).then(() => {
        if (cancelled) return;
        strands = tracePaths(hero, svgEl, rows);
        if (reduced) return;

        // Un bloc absent (pas de réseaux, pas de bio…) ne doit pas faire d'animation à vide
        const from = (target: ArrayLike<Element>, vars: gsap.TweenVars, at: number) => {
          if (target.length > 0) tl?.from(target, vars, at);
        };
        const q = (sel: string) => hero.querySelectorAll(sel);
        const rise = { opacity: 0, y: 16, duration: 0.7, ease: "expo.out" };
        tl = gsap.timeline();
        from(q(".hero__where"), { ...rise, duration: 0.6 }, 0);
        from(q(".hero__first"), { opacity: 0, duration: 0.7 }, 0.15);
        from(q(".hero__last span"), { yPercent: 105, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.06 }, 0.1);
        from(q(".hero__portrait img"), { clipPath: "inset(100% 0 0 0)", y: 40, duration: 1.3, ease: "power4.inOut" }, 0.35);
        const draw = (path: SVGPathElement, duration: number, at: number) => {
          const length = path.getTotalLength();
          tl?.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, at);
        };
        strands.ins.forEach((path, i) => {
          const at = 0.55 + i * 0.14;
          draw(path, 1.5, at);
          from(rows.slice(i, i + 1), { opacity: 0.2, duration: 0.4 }, at + 1.5 * 0.85);
        });
        strands.outs.forEach((path, i) => draw(path, OUT_DURATION_S, OUT_START_S + i * 0.14));
        [".hero__statement", ".hero__bio", ".hero__actions", ".hero__links", ".stack__title"].forEach((sel, i) => {
          from(q(sel), rise, 1.5 + i * 0.08);
        });
      });

      // Le nom, la phrase ou la liste changent de taille (redimensionnement, police) : on recalcule les fils
      let frame = 0;
      const observer = new ResizeObserver(() => {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(() => { strands = tracePaths(hero, svgEl, rows); });
      });
      observer.observe(hero);
      hero.querySelectorAll(".hero__last, .hero__intro, .stack").forEach((el) => observer.observe(el));

      return () => {
        cancelled = true;
        tl?.kill();
        window.cancelAnimationFrame(frame);
        observer.disconnect();
        cleanups.forEach((cleanup) => cleanup());
      };
    },
    { scope: root, dependencies: [revealed, ready, layers.length], revertOnUpdate: true }
  );

  const stackTitle = t("hero.stackTitle");
  const bio = profil?.tagline;

  return (
    <section className="hero" id="hero" ref={root} aria-labelledby="hero-nom">
      {profil?.location && <p className="hero__where">{withBold(profil.location)}</p>}
      {socials.length > 0 && (
        <ul className="hero__links" aria-label={t("hero.linksLabel")}>
          {socials.map((social) => (
            <li key={social.id}>
              <a href={social.href} target="_blank" rel="noopener noreferrer">{social.label}</a>
            </li>
          ))}
        </ul>
      )}

      <h1 className="hero__name" id="hero-nom">
        <span className="hero__first">{profil?.firstName}</span>
        <span className="hero__last" aria-label={lastName}>
          {Array.from(lastName).map((letter, i) => (
            <span key={i} aria-hidden="true">{letter}</span>
          ))}
        </span>
      </h1>

      <svg className="hero__fils" ref={svg} aria-hidden="true" focusable="false" />

      {profil?.portraitUrl && (
        <figure className="hero__portrait">
          <img
            src={assetUrl(profil.portraitUrl)}
            alt={`Portrait de ${profil.firstName} ${lastName}`}
            width={2096}
            height={2560}
            onLoad={() => ScrollTrigger.refresh()}
          />
        </figure>
      )}

      <div className="hero__intro">
        <p className="hero__statement">{profil?.role}</p>
        {bio && <p className="hero__bio">{bio}</p>}
        <div className="hero__actions">
          <TransitionLink className="btn btn--full" to="/#projets">
            {t("cta.viewProjects")}
          </TransitionLink>
          <a className="btn" href={CV_URL} download={CV_FILENAME}>
            {t("cta.downloadCv")}
          </a>
        </div>
      </div>

      {layers.length > 0 && (
        <div className="stack">
          {stackTitle && <p className="stack__title">{stackTitle}</p>}
          <ul className="stack__list">
            {layers.slice(0, STRAND_COLORS.length).map((item, i) => (
              <li key={item.id} className={`stack__row${rowTone(i)}`} tabIndex={0}>
                <span className="stack__layer">{item.layer}</span>
                <span className="stack__tools">{item.tools}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default Hero;
