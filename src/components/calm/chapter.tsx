import type { ReactNode } from "react";
import Seam, { type Tone } from "./seam";

interface ChapterProps {
  id: string;
  /** Couleur du chapitre ; « all » : les quatre fils pleins (Compétences) */
  tone: Tone | "all";
  kicker: string;
  title: string;
  lead?: ReactNode;
  /** Colonne large (fiches projet) */
  wide?: boolean;
  className?: string;
  children: ReactNode;
}

/** Chapitre de la page sans animation : couture, tête centrée, contenu. */
function Chapter({ id, tone, kicker, title, lead, wide = false, className = "", children }: ChapterProps) {
  const classes = ["chapter-calm", `tone-${tone}`, wide ? "chapter-calm--wide" : "", className].filter(Boolean).join(" ");
  return (
    <>
      <Seam tone={tone} />
      <section className={classes} id={id} aria-labelledby={`${id}-title`}>
        <header className="chapter-calm__head">
          <p className="chapter-calm__kicker">{kicker}</p>
          <h2 className="chapter-calm__title" id={`${id}-title`}>{title}</h2>
          {lead && <div className="chapter-calm__lead">{lead}</div>}
        </header>
        {children}
      </section>
    </>
  );
}

export default Chapter;
