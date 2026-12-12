import type { CSSProperties } from "react";
import DOMPurify from "dompurify";
import Hero from "../hero";
import Services from "../services";
import Chapter from "./chapter";
import Seam from "./seam";
import { assetUrl, CV_FILENAME, CV_URL } from "../../lib/api";
import { splitSocials } from "../../lib/socials";
import useSiteTexts from "../../hooks/useSiteTexts";
import type { Brief, HeroLayer, Profile, Project, ProjectTag, Section, Service, SkillCategory, SkillItem, Social, TimelineItem } from "../../models";

/** Libellé fixe du bouton (non modifiable depuis l'admin), comme sur la carte */
const WRITE_LABEL = "M'écrire";
/** Une couleur par catégorie de compétences, dans l'ordre */
const SKILL_TONES = ["lagon", "menthe", "mandarine", "soleil"] as const;

export interface CalmHomeProps {
  profil?: Profile;
  heroLayers: HeroLayer[];
  socials: Social[];
  briefs: Brief[];
  sections: Section[];
  timeline: TimelineItem[];
  skillCategories: SkillCategory[];
  skillItems: SkillItem[];
  projects: Project[];
  projectTags: ProjectTag[];
  services: Service[];
}

const toneVar = (tone: string) => ({ "--c": `var(--${tone})` }) as CSSProperties;

/** Accueil sans animation (bouton ⏸ ou mouvement réduit) : une page qu'on lit de haut en bas (design/sans-mouvement). */
function CalmHome(props: CalmHomeProps) {
  const { t } = useSiteTexts();
  const parcoursIntro = props.sections.find((section) => section.sectionId === "parcours");
  const { mail, links } = splitSocials(props.socials);

  return (
    <div className="calm">
      <Hero profil={props.profil} layers={props.heroLayers} socials={props.socials} />

      <Chapter id="apropos" tone="lagon" kicker={t("chapter.about.kicker")} title={t("about.title")}>
        <div className="calm-about">
          <p className="calm-about__text">{t("about.text")}</p>
          {props.briefs.length > 0 && (
            <dl className="calm-facts">
              {props.briefs.map((brief) => (
                <div key={brief.id}><dt>{brief.title}</dt><dd>{brief.subtitle}</dd></div>
              ))}
            </dl>
          )}
        </div>
      </Chapter>

      <Chapter
        id="parcours"
        tone="menthe"
        kicker={t("chapter.parcours.kicker")}
        title={t("parcours.title")}
        lead={parcoursIntro && <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(parcoursIntro.html) }} />}
      >
        <ol className="calm-timeline">
          {props.timeline.map((item) => (
            <li className="calm-step" key={item.id}>
              <span className="calm-step__dot" aria-hidden="true" />
              <div className="calm-step__card">
                <span className="calm-step__when">{item.period}</span>
                <h3>{item.title}</h3>
                {item.subtitle && <p className="calm-step__sub">{item.subtitle}</p>}
                {item.text && <p className="calm-step__text">{item.text}</p>}
              </div>
            </li>
          ))}
        </ol>
      </Chapter>

      <Chapter id="competences" tone="all" kicker={t("chapter.skills.kicker")} title={t("chapter.skills.title")}>
        <ul className="calm-skills">
          {props.skillCategories.map((category, i) => (
            <li className="calm-skills__row" key={category.id} style={toneVar(SKILL_TONES[i % SKILL_TONES.length] ?? "lagon")}>
              <span className="calm-skills__cat">{category.title}</span>
              <span className="calm-skills__items">
                {props.skillItems.filter((item) => item.categoryId === category.id).map((item) => <span key={item.id}>{item.label}</span>)}
              </span>
            </li>
          ))}
        </ul>
      </Chapter>

      <Chapter id="projets" tone="mandarine" kicker={t("chapter.projects.kicker")} title={t("projects.helixTitle")} wide>
        <div className="calm-projects">
          {props.projects.map((project) => {
            const tags = props.projectTags.filter((tag) => tag.projectId === project.id).map((tag) => tag.tag);
            const url = project.githubUrl ?? project.liveUrl;
            return (
              <article className="calm-card" key={project.id}>
                <div className="calm-card__media">
                  {project.imageUrl && <img src={assetUrl(project.imageUrl)} alt={t("projects.imageAlt", { title: project.title })} loading="lazy" />}
                </div>
                <div className="calm-card__body">
                  {project.year && <p className="calm-card__when">{project.year}</p>}
                  <h3>{project.title}</h3>
                  {project.intro && <p className="calm-card__intro">{project.intro}</p>}
                  {tags.length > 0 && <p className="calm-card__tags">{tags.join(" · ")}</p>}
                  {url && (
                    <a className="calm-card__link" href={url} target="_blank" rel="noopener noreferrer">
                      {project.linkLabel ?? t("cta.viewProject")}
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Chapter>

      {props.services.length > 0 && (
        <>
          <Seam tone="soleil" />
          <Services services={props.services} />
        </>
      )}

      <Chapter id="contact" tone="all" kicker={t("chapter.contact.kicker")} title={t("contact.title")} lead={t("contact.lead")} className="calm-contact tone-soleil">
        <div className="calm-contact__cta-wrap">
          <svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path stroke="var(--soleil)" strokeWidth="2" d="M150 6 C250 4 296 30 294 60 S240 116 150 114 S4 92 6 58 S60 8 150 6" />
            <path stroke="var(--mandarine)" strokeWidth="1.5" opacity=".7" d="M150 13 C240 11 287 35 285 62 S236 107 150 107 S13 88 13 60 S66 15 150 13" />
            <path stroke="var(--menthe)" strokeWidth="1.5" opacity=".7" d="M150 1 C258 1 300 26 298 58 S244 120 150 119 S0 96 2 58 S54 1 150 1" />
            <path stroke="var(--lagon)" strokeWidth="1.5" opacity=".7" d="M150 9 C246 7 291 33 289 60 S238 111 150 110 S9 90 10 59 S62 11 150 9" />
          </svg>
          {mail ? (
            <a className="btn btn--full calm-contact__cta" href={mail.href}>{WRITE_LABEL}</a>
          ) : (
            <a className="btn btn--full calm-contact__cta" href={CV_URL} download={CV_FILENAME}>{t("cta.downloadCv")}</a>
          )}
        </div>
        <div className="calm-contact__links">
          {links.map((social) => (
            <a key={social.id} href={social.href} target="_blank" rel="noopener noreferrer">{social.label}</a>
          ))}
          {mail && <a href={CV_URL} download={CV_FILENAME}>{t("cta.downloadCv")}</a>}
        </div>
      </Chapter>
    </div>
  );
}

export default CalmHome;
