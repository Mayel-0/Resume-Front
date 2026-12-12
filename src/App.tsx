import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectD';
import ErrorPage from './pages/ErrorPage';
import Remount from './components/remount';

import { Routes, Route, useLocation } from "react-router-dom";
import { prefersReducedMotion } from "./lib/gsap";
import Header from "./components/header";
import Footer from "./components/footer";
import ThemeToggle from "./components/themeToggle";
import MotionToggle from "./components/motionToggle";
import useSmoothScroll from "./hooks/useSmoothScroll";
import useMagnetic from "./hooks/useMagnetic";
import useTilt from "./hooks/useTilt";

function App() {
  // Scroll smooth (Lenis) synchronisé avec GSAP ScrollTrigger
  useSmoothScroll();
  // Effet magnétique sur les boutons marqués data-magnetic
  useMagnetic();
  // Halo lumineux des cartes + inclinaison 3D (data-tilt)
  useTilt();
  // L'accueil en carte se termine sur le contact : pas de pied de page dessous (maquette)
  const { pathname } = useLocation();
  const isMapHome = pathname === "/" && !prefersReducedMotion();

  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Remount render={(recover) => <HomePage onRecovered={recover} />} />} />
        <Route path='/ProjectsD' element={<Remount render={(recover) => <ProjectPage onRecovered={recover} />} />} />
        <Route path="*" element={<ErrorPage cause="notFound" />} />
      </Routes>
      {!isMapHome && <Footer />}
      {/* Sans animation, les deux boutons sont dans l'en-tête */}
      {!prefersReducedMotion() && (
        <>
          <MotionToggle />
          <ThemeToggle />
        </>
      )}
    </>
  );
}

export default App
