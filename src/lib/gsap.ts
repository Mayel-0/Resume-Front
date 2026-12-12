import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// Enregistrement unique des plugins pour toute l'app
gsap.registerPlugin(ScrollTrigger, useGSAP);

// Mouvement coupé : réglage du système, ou bouton « sans animation » (data-motion posé dans index.html)
export const prefersReducedMotion = () =>
  document.documentElement.dataset.motion === "off" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Vrai curseur (souris / trackpad) : pas d'effets de survol sur tactile
export const canHover = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export { gsap, ScrollTrigger, useGSAP };
