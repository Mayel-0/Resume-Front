import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "../lib/gsap";
import { getLenis, scrollToTarget } from "../lib/lenis";
import { TransitionContext, type TransitionContextValue } from "./transitionContext";
import SiteLoader from "../components/siteLoader";

// intro → idle → leaving → entering → idle
type Phase = "intro" | "idle" | "leaving" | "entering";

const PANELS = [0, 1, 2, 3, 4];

/**
 * TransitionProvider — premier chargement « Le tracé » (SiteLoader), puis
 * rideau plein écran pour les transitions entre les pages.
 *
 * Phases : intro → idle → leaving → entering → idle
 */
export default function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Chemin de la page dont les données sont prêtes
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const pageReady = readyFor === pathname;

  const rootRef = useRef<HTMLDivElement>(null);
  const phase = useRef<Phase>("intro");
  const pendingHash = useRef(window.location.hash);

  // Recalcule les ScrollTrigger puis place le scroll (ancre ou haut de page)
  const settle = () => {
    ScrollTrigger.refresh();
    const hash = pendingHash.current;
    pendingHash.current = "";
    if (hash) scrollToTarget(hash, { immediate: true });
    else if (phase.current !== "intro") scrollToTarget(0, { immediate: true });
  };

  const finish = () => {
    phase.current = "idle";
    gsap.set(rootRef.current, { autoAlpha: 0 });
  };

  // Le rideau commence à se lever : les pages lancent leurs entrées
  const open = () => {
    settle();
    flushSync(() => setRevealed(true));
  };

  // Fin du chargement : le site prend le relais
  const endLoading = useCallback(() => {
    phase.current = "idle";
    setLoading(false);
  }, []);

  // La page est prête : on lève le rideau
  useGSAP(
    () => {
      // Premier chargement : SiteLoader lève lui-même le voile
      if (!pageReady || phase.current === "intro") return;

      if (phase.current === "idle") {
        // Navigation sans transition (précédent / suivant du navigateur)
        requestAnimationFrame(() => ScrollTrigger.refresh());
        return;
      }

      if (prefersReducedMotion()) {
        settle();
        setRevealed(true);
        finish();
        return;
      }

      const tl = gsap.timeline({ onComplete: finish });

      tl.add(open, 0.05)
        .to(".curtain__mark", { autoAlpha: 0, scale: 0.8, duration: 0.3 }, 0.05)
        .to(
          ".curtain__panel",
          { yPercent: -100, duration: 0.85, ease: "power4.inOut", stagger: 0.06 },
          0.1
        );
    },
    { scope: rootRef, dependencies: [pageReady] }
  );

  // Pas de scroll tant que le rideau est baissé
  useEffect(() => {
    const lenis = getLenis();
    if (!lenis) return;
    if (revealed) lenis.start();
    else lenis.stop();
  }, [revealed]);

  // Précédent / suivant du navigateur : on repart du haut de la page
  useEffect(() => {
    if (phase.current === "idle") scrollToTarget(0, { immediate: true });
  }, [pathname]);

  const go = useCallback(
    (to: string) => {
      const url = new URL(to, window.location.href);
      if (url.origin !== window.location.origin) {
        window.location.assign(url.href);
        return;
      }
      if (phase.current !== "idle") return;

      // Même page : simple défilement vers l'ancre
      if (url.pathname === window.location.pathname) {
        scrollToTarget(url.hash || 0);
        return;
      }

      const target = url.pathname + url.search + url.hash;
      pendingHash.current = url.hash;

      if (prefersReducedMotion()) {
        phase.current = "entering";
        navigate(target);
        return;
      }

      phase.current = "leaving";
      gsap.set(rootRef.current, { autoAlpha: 1 });

      gsap
        .timeline({
          onComplete: () => {
            phase.current = "entering";
            flushSync(() => setRevealed(false));
            navigate(target);
          },
        })
        .fromTo(
          ".curtain__panel",
          { yPercent: 100 },
          { yPercent: 0, duration: 0.7, ease: "power4.inOut", stagger: 0.06 }
        )
        .fromTo(
          ".curtain__mark",
          { autoAlpha: 0, scale: 0.6 },
          { autoAlpha: 1, scale: 1, duration: 0.4, ease: "back.out(2)" },
          "-=0.35"
        );
    },
    [navigate]
  );

  const value = useMemo<TransitionContextValue>(
    () => ({ revealed, go, markReady: setReadyFor }),
    [revealed, go]
  );

  return (
    <TransitionContext.Provider value={value}>
      {children}

      {loading && (
        <SiteLoader ready={pageReady} toHome={pathname === "/"} onReveal={open} onDone={endLoading} />
      )}

      <div className="curtain" ref={rootRef} aria-hidden="true">
        <div className="curtain__panels">
          {PANELS.map((panel) => (
            <span className="curtain__panel" key={panel} />
          ))}
        </div>

        <span className="curtain__mark">ML</span>
      </div>
    </TransitionContext.Provider>
  );
}
