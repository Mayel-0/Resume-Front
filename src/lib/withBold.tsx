import type { ReactNode } from "react";

/** `**texte**` dans un champ de l'admin : passage en gras. */
export function withBold(text: string): ReactNode[] {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}
