import { Pause, Play } from "lucide-react";
import useSiteTexts from "../hooks/useSiteTexts";

const STORAGE_KEY = "motion";
// Libellés de secours tant que les textes ne sont pas en base
const FALLBACK = { on: "Remettre les animations", off: "Couper les animations" };

const systemReduces = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Coupe toutes les animations : page classique qu'on lit de haut en bas.
// Tout le site décide de son mode au montage, d'où le rechargement.
function MotionToggle({ className = "theme-toggle theme-toggle--motion" }: { className?: string }) {
  const { t } = useSiteTexts();
  const isOff = document.documentElement.dataset.motion === "off";
  // Mouvement réduit demandé par le système : on le respecte, pas de bouton pour le forcer
  if (!isOff && systemReduces()) return null;

  const label = isOff ? t("motion.on") || FALLBACK.on : t("motion.off") || FALLBACK.off;

  const toggle = () => {
    try {
      if (isOff) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, "off");
    } catch {
      // stockage indisponible : le rechargement remettrait le mode par défaut
      return;
    }
    window.location.reload();
  };

  return (
    <button type="button" className={className} onClick={toggle} aria-pressed={isOff} aria-label={label} title={label}>
      {isOff ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
    </button>
  );
}

export default MotionToggle;
