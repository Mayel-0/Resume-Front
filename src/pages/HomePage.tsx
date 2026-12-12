import Hero from '../components/hero'
import About from '../components/about'
import Parcours from '../components/parcours'
import World from '../components/world'
import WorldPanel from '../components/worldPanel'
import ProjectsHelix from '../components/projectsHelix'
import WorldContact from '../components/worldContact'
import CalmHome from '../components/calm/calmHome'
import Services from '../components/services'
import ErrorPage from './ErrorPage'

import useApi from '../hooks/useApi'
import { prefersReducedMotion } from '../lib/gsap'
import { usePageReady } from '../context/transitionContext'
import useSiteTexts from "../hooks/useSiteTexts"

interface HomePageProps {
  /** « Réessayer » a tout rechargé : la page est remontée */
  onRecovered: () => void;
}

function HomePage({ onRecovered }: HomePageProps) {

  const siteTexts = useSiteTexts();
  const profil = useApi("/api/profil");
  const heroLayers = useApi("/api/hero-layers");
  const socials = useApi("/api/socials");
  const timeline = useApi("/api/timeline");
  const sections = useApi("/api/sections");
  const projects = useApi("/api/projects");
  const projectsTags = useApi("/api/project-tags");
  const briefs = useApi("/api/briefs");
  const skillCategories = useApi("/api/skill-categories");
  const skillsItems = useApi("/api/skill-items");
  // Facultatif : sans offres (ou API pas encore à jour), la section ne s'affiche pas
  const services = useApi("/api/services");

  const requests = [siteTexts, profil, heroLayers, socials, timeline, sections, projects, projectsTags, briefs, skillCategories, skillsItems];
  const isLoading = requests.some((request) => request.loading) || services.loading;
  const failure = requests.find((request) => request.error)?.error;

  // Le rideau (preloader / transition) se lève quand tout est chargé
  usePageReady(!isLoading);

  if (failure) return <ErrorPage cause={failure} onRecovered={onRecovered} />;
  // Les titres sont découpés au montage : il leur faut leur texte dès le départ
  if (siteTexts.loading) return <main />;

  // Sans animation : page classique, lue de haut en bas (design/sans-mouvement)
  if (prefersReducedMotion()) {
    return (
      <main>
        <CalmHome
          profil={profil.data[0]}
          heroLayers={heroLayers.data}
          socials={socials.data}
          briefs={briefs.data}
          sections={sections.data}
          timeline={timeline.data}
          skillCategories={skillCategories.data}
          skillItems={skillsItems.data}
          projects={projects.data}
          projectTags={projectsTags.data}
          services={services.data}
        />
      </main>
    )
  }

  return (
    <main>
      <World ready={!isLoading}>
        <WorldPanel kind="hero" d="0.5,0.5" label={siteTexts.t("hero.panelLabel")} tone="lagon" anchor="hero">
          <Hero profil={profil.data[0]} layers={heroLayers.data} socials={socials.data} />
        </WorldPanel>
        <About briefs={briefs.data} />
        <Parcours timeline={timeline.data} />
        <ProjectsHelix projects={projects.data} projectsTags={projectsTags.data} />
        <Services services={services.data} />
        <WorldContact socials={socials.data} />
      </World>
    </main>
  )
}

export default HomePage
