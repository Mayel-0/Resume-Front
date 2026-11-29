import { API_URL, ApiRequestError, getCached } from "./api";
import type { ApiEndpoint } from "../models";

// Ce que la page d'erreur déduit de la cause : état, chapitres atteints, détails techniques.

export type ErrorKind = "404" | "api" | "500" | "offline";
/** Route inconnue (routeur) ; sinon l'erreur levée par fetchApi */
export type ErrorCause = "notFound" | Error;

/** Données de chaque chapitre de la carte, dans l'ordre du trajet */
export const CHAPTER_ENDPOINTS: ApiEndpoint[][] = [
  ["/api/site-texts", "/api/profil", "/api/hero-layers"],
  ["/api/briefs"],
  ["/api/timeline", "/api/sections", "/api/skill-categories", "/api/skill-items"],
  ["/api/projects", "/api/project-tags"],
  ["/api/socials"],
];

export const HOME_ENDPOINTS: ApiEndpoint[] = CHAPTER_ENDPOINTS.flat();

export function errorKindOf(cause: ErrorCause): ErrorKind {
  if (cause === "notFound") return "404";
  if (!navigator.onLine || cause instanceof TypeError) return "offline";
  if (cause instanceof ApiRequestError && cause.status === 404) return "api";
  return "500";
}

/** Nombre de chapitres dont toutes les données sont arrivées, en partant d'Accueil */
export function reachedChapters(kind: ErrorKind): number {
  if (kind === "404") return CHAPTER_ENDPOINTS.length;
  if (kind === "offline") return 0;
  const missing = CHAPTER_ENDPOINTS.findIndex((endpoints) => endpoints.some((endpoint) => !getCached(endpoint)));
  return missing === -1 ? CHAPTER_ENDPOINTS.length : missing;
}

/** Ligne « Détails techniques » : méthode, URL et statut */
export function errorDetail(cause: ErrorCause, pathname: string): string {
  if (cause === "notFound") return `GET ${pathname} → 404`;
  if (cause instanceof ApiRequestError) return `GET ${API_URL}${cause.endpoint} → ${cause.status}`;
  return `fetch → ${cause.name} : ${cause.message}`;
}

/**
 * Textes de secours (maquette, objet STATES) : l'admin peut les remplacer avec les mêmes clés
 * dans les textes du site. Ils restent indispensables : hors ligne, les textes n'arrivent pas.
 */
export const ERROR_FALLBACK_TEXTS: Record<string, string> = {
  "error.404.title": "Cette adresse n'est pas sur la carte.",
  "error.404.message": "La page a peut-être changé de nom, ou n'a jamais existé. Les chapitres du site sont tous sur la carte : choisissez-en un.",
  "error.404.hud": "Hors carte · 404",
  "error.api.title": "Une partie de la carte manque.",
  "error.api.message": "Le serveur répond, mais certains contenus ne sont pas arrivés. Une mise à jour est peut-être en cours : réessayez dans quelques minutes.",
  "error.api.hud": "Tracé interrompu",
  "error.500.title": "La carte n'a pas pu se charger.",
  "error.500.message": "Une erreur est survenue de mon côté, pas du vôtre. Réessayez dans un instant.",
  "error.500.hud": "Tracé interrompu · {status}",
  "error.offline.title": "Vous êtes hors ligne.",
  "error.offline.message": "La page est là, mais elle n'arrive pas à joindre le serveur. Vérifiez votre connexion, puis réessayez.",
  "error.offline.hud": "Hors ligne",
  "error.retry": "Réessayer",
  "error.home": "Revenir à l'accueil",
  "error.details": "Détails techniques",
  "error.notLoaded": "(pas chargé)",
  "error.mapLabel": "Chapitres du site",
  "loader.label": "Chargement",
};
