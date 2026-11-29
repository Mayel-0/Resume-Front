import useSiteTexts from "./useSiteTexts";
import { ERROR_FALLBACK_TEXTS } from "../lib/siteErrors";

export type MapText = (key: string, vars?: Record<string, string | number>) => string;

/** Textes de l'admin, avec le texte de la maquette en secours (hors ligne, rien n'arrive) */
export default function useMapTexts(): MapText {
  const { t } = useSiteTexts();
  return (key, vars = {}) =>
    t(key, vars) ||
    (ERROR_FALLBACK_TEXTS[key] ?? "").replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match));
}
