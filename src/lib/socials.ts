import type { Social } from "../models";

const MAILTO = "mailto:";

/** Sépare l'adresse e-mail (bouton principal du contact) des autres liens. */
export function splitSocials(socials: Social[]): { mail: Social | undefined; links: Social[] } {
  const mail = socials.find((social) => social.href.startsWith(MAILTO));
  return { mail, links: socials.filter((social) => social !== mail) };
}
