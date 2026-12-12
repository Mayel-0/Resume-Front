/** Les quatre fils de la carte, figés : lagon 3 px, menthe et mandarine 2 px, soleil 1,5 px */
const STRANDS = [
  { tone: "lagon", width: 3, d: "M0 40 C200 22 380 52 600 36 S1000 24 1200 38" },
  { tone: "menthe", width: 2, d: "M0 30 C240 58 420 18 600 42 S980 54 1200 28" },
  { tone: "mandarine", width: 2, d: "M0 50 C180 30 400 62 600 30 S1020 46 1200 48" },
  { tone: "soleil", width: 1.5, d: "M0 22 C220 46 440 26 600 50 S960 14 1200 20" },
] as const;

export type Tone = (typeof STRANDS)[number]["tone"];

/** Couture entre deux chapitres : le fil du chapitre suivant est plein, les autres en retrait. */
function Seam({ tone }: { tone: Tone | "all" }) {
  return (
    <svg className="seam" viewBox="0 0 1200 72" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {STRANDS.map((strand) => (
        <path
          key={strand.tone}
          className={tone === "all" || tone === strand.tone ? "is-chapter" : undefined}
          stroke={`var(--${strand.tone})`}
          strokeWidth={strand.width}
          d={strand.d}
        />
      ))}
    </svg>
  );
}

export default Seam;
