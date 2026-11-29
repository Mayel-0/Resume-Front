import { CV_FILENAME, CV_URL } from "../lib/api";
import { useWorldActive } from "../context/worldContext";
import useSiteTexts from "../hooks/useSiteTexts";
import type { Social } from "../models";
import WorldPanel from "./worldPanel";

/** Libellé fixe du bouton (non modifiable depuis l'admin) */
const WRITE_LABEL = "M'écrire";

const MAILTO = "mailto:";

/** Fin du parcours : la ligne se referme autour du bouton « M'écrire ». Hors du monde, la section classique prend le relais. */
function WorldContact({ socials = [] }: { socials?: Social[] }) {
  const world = useWorldActive();
  const { t } = useSiteTexts();
  if (!world) return null;

  const mail = socials.find((social) => social.href.startsWith(MAILTO));
  const links = socials.filter((social) => social !== mail);
  // Sans adresse e-mail, le CV devient le bouton principal : la ligne a toujours un bouton autour duquel se refermer

  return (
    <WorldPanel kind="contact" label={t("contact.panelLabel")} tone="soleil" anchor="contact">
      <section className="contact-end" id="contact">
        <h2>{t("contact.title")}</h2>
        <p>{t("contact.lead")}</p>
        {mail ? (
          <a className="btn btn--full contact-end__cta" href={mail.href} data-cta>
            {WRITE_LABEL}
          </a>
        ) : (
          <a className="btn btn--full contact-end__cta" href={CV_URL} download={CV_FILENAME} data-cta>
            {t("cta.downloadCv")}
          </a>
        )}
        <div className="contact-end__links">
          {links.map((social) => (
            <a key={social.id} href={social.href} target="_blank" rel="noopener noreferrer">{social.label}</a>
          ))}
          {mail && <a href={CV_URL} download={CV_FILENAME}>{t("cta.downloadCv")}</a>}
        </div>
      </section>
    </WorldPanel>
  );
}

export default WorldContact;
