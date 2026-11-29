import { Fragment, useState, type ReactNode } from "react";

interface RemountProps {
  /** `recover` remonte la page : ses hooks relisent le cache d'API, rempli par « Réessayer » */
  render: (recover: () => void) => ReactNode;
}

/** Remount — remonte une page après une erreur réparée (bouton « Réessayer » de ErrorPage). */
function Remount({ render }: RemountProps) {
  const [attempt, setAttempt] = useState(0);
  return <Fragment key={attempt}>{render(() => setAttempt((n) => n + 1))}</Fragment>;
}

export default Remount;
