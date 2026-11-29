import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import SiteMap, { MapHud } from "../components/siteMap";
import TransitionLink from "../components/transitionLink";
import useMapTexts from "../hooks/useMapTexts";
import { usePageReady, useTransition } from "../context/transitionContext";
import { ApiRequestError, fetchApi } from "../lib/api";
import { gsap, useGSAP, prefersReducedMotion } from "../lib/gsap";
import {
  MAP_STOPS, buildTrace, drawBranch, drawTo, endFor, followLoading, loadTarget, measureMap, plunge, type Tone,
} from "../lib/siteMap";
import { HOME_ENDPOINTS, errorDetail, errorKindOf, reachedChapters, type ErrorCause } from "../lib/siteErrors";
import type { ApiEndpoint } from "../models";

const RESIZE_DELAY_MS = 200;
/** Durée du tracé jusqu'à la coupure : 1,5 s × part atteinte, au moins 0,5 s */
const DRAW_S = 1.5;
const MIN_DRAW_PART = 1 / 3;

interface ErrorPageProps {
  /** Route inconnue (« notFound ») ou erreur levée par fetchApi */
  cause: ErrorCause;
  /** Données à recharger quand on clique sur « Réessayer » */
  endpoints?: ApiEndpoint[];
  /** Tout est revenu : la page parente réaffiche son contenu */
  onRecovered?: () => void;
}

const toError = (reason: unknown): Error => (reason instanceof Error ? reason : new Error(String(reason)));

function setHud(bar: HTMLElement | null, p: number, tone: Tone): void {
  if (!bar) return;
  bar.style.transform = `scaleX(${p})`;
  bar.parentElement?.style.setProperty("--tone", `var(--${tone === "none" ? "text-2" : tone})`);
}

const stopElements = (list: HTMLUListElement | null): HTMLElement[] =>
  list ? Array.from(list.children).filter((el): el is HTMLElement => el instanceof HTMLElement) : [];

/**
 * ErrorPage — page d'erreur unique « Hors de la carte » (404 du routeur et erreurs d'API).
 * La ligne se trace jusqu'au dernier chapitre chargé, puis le panneau se découvre.
 * « Réessayer » rejoue le chargement « Le tracé » : succès → plongée vers le site, échec → erreur.
 */
function ErrorPage({ cause: initialCause, endpoints = HOME_ENDPOINTS, onRecovered }: ErrorPageProps) {
  const text = useMapTexts();
  const { pathname } = useLocation();
  const { revealed } = useTransition();
  usePageReady(true);

  const [cause, setCause] = useState<ErrorCause>(initialCause);
  const [attempt, setAttempt] = useState(0);
  const [layout, setLayout] = useState(0);
  const [loading, setLoading] = useState(false);
  const [cardOn, setCardOn] = useState(false);
  const instant = useRef(false);

  const rootRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const stopsRef = useRef<HTMLUListElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  const kind = errorKindOf(cause);
  const reached = reachedChapters(kind);
  const lastStop = MAP_STOPS[reached - 1];
  const tone: Tone = kind === "404" ? "lagon" : lastStop?.tone ?? "none";
  const status = cause instanceof ApiRequestError ? cause.status : 500;
  const canRetry = kind !== "404";
  // Sur l'accueil en erreur, « Revenir à l'accueil » ne mènerait nulle part
  const showHome = kind === "404" || pathname !== "/";

  // Le cadre change de taille : on remesure et on redessine l'état final, sans animation
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    let timer: number | undefined;
    let size = `${frame.clientWidth}x${frame.clientHeight}`;
    const observer = new ResizeObserver(() => {
      const next = `${frame.clientWidth}x${frame.clientHeight}`;
      if (next === size) return;
      size = next;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        instant.current = true;
        setLayout((n) => n + 1);
      }, RESIZE_DELAY_MS);
    });
    observer.observe(frame);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useGSAP(
    () => {
      const frame = frameRef.current;
      const svg = svgRef.current;
      const card = cardRef.current;
      if (!revealed || !frame || !svg || !card) return;

      const stops = stopElements(stopsRef.current);
      const geo = measureMap(frame, svg, stops);
      const end = kind === "404" ? 1 : endFor(geo, reached);
      const trace = buildTrace(svg, geo, end, end > 0 && end < 1);
      // Mobile : le panneau est juste sous la carte, pas de détour
      const branch = kind === "404" && !geo.mobile;
      if (countRef.current) countRef.current.textContent = "";

      if (instant.current || prefersReducedMotion()) {
        instant.current = false;
        drawTo(trace, geo, stops, 1);
        trace.frays.forEach((dot) => dot.classList.add("is-on"));
        setHud(barRef.current, end, tone);
        if (branch) drawBranch(svg, geo, frame, card, true);
        setCardOn(true);
        return;
      }

      const line = { p: 0 };
      const tl = gsap.timeline();
      tl.to(line, {
        p: 1,
        duration: DRAW_S * Math.max(end, MIN_DRAW_PART),
        ease: "power2.inOut",
        onUpdate: () => {
          drawTo(trace, geo, stops, line.p);
          setHud(barRef.current, line.p * end, tone);
        },
      }).call(() => trace.frays.forEach((dot) => dot.classList.add("is-on")));
      if (branch) {
        tl.call(() => {
          drawBranch(svg, geo, frame, card, false);
        }).to({}, { duration: 0.6 });
      }
      tl.call(() => setCardOn(true));
    },
    { scope: rootRef, dependencies: [revealed, attempt, layout], revertOnUpdate: true }
  );

  // Événement : les tweens lancés ici s'arrêtent d'eux-mêmes (fin du tracé, de la plongée)
  const retry = async () => {
    const frame = frameRef.current;
    const svg = svgRef.current;
    if (!frame || !svg || loading) return;

    setCardOn(false);
    setLoading(true);
    const stops = stopElements(stopsRef.current);
    const geo = measureMap(frame, svg, stops);
    const trace = buildTrace(svg, geo, 1, false);
    trace.head.classList.add("is-on");

    let settled = 0;
    let done = false;
    const results = Promise.allSettled(
      endpoints.map((endpoint) => fetchApi(endpoint).finally(() => { settled += 1; }))
    ).then((all) => {
      done = true;
      return all;
    });

    await followLoading(
      () => loadTarget(settled, endpoints.length, done),
      (p) => {
        drawTo(trace, geo, stops, p);
        setHud(barRef.current, p, "lagon");
        if (countRef.current) countRef.current.textContent = ` · ${String(Math.round(p * 100)).padStart(3, "0")}`;
      }
    );
    trace.head.classList.remove("is-on");
    if (!rootRef.current?.isConnected) return; // page quittée pendant le chargement

    const failure = (await results).find((result) => result.status === "rejected");
    if (!failure) {
      await plunge(frame, rootRef.current ?? frame);
      onRecovered?.();
      return;
    }
    setLoading(false);
    setCause(toError(failure.reason));
    setAttempt((n) => n + 1);
  };

  return (
    <main className="error-page" aria-labelledby="error-title" ref={rootRef}>
      <SiteMap frameRef={frameRef} svgRef={svgRef} stopsRef={stopsRef} linked reached={reached} text={text} />

      <article className={`error-card lift tone-${tone}${cardOn ? " is-on" : ""}`} ref={cardRef}>
        <h1 className="error-card__title" id="error-title">{text(`error.${kind}.title`)}</h1>
        <p className="error-card__message">{text(`error.${kind}.message`)}</p>
        <div className="error-card__actions">
          {canRetry && (
            <button className="btn btn--full" type="button" onClick={() => void retry()} disabled={loading}>
              {text("error.retry")}
            </button>
          )}
          {showHome && <TransitionLink className="btn" to="/">{text("error.home")}</TransitionLink>}
        </div>
        <details className="error-card__detail">
          <summary>{text("error.details")}</summary>
          <code>{errorDetail(cause, pathname)}</code>
        </details>
      </article>

      <MapHud
        label={loading ? text("loader.label") : text(`error.${kind}.hud`, { status })}
        countRef={countRef}
        barRef={barRef}
      />
    </main>
  );
}

export default ErrorPage;
