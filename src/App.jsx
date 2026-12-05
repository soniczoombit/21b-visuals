import React, { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Navbar from './components/Navbar';
import CameraScrollHero from './components/CameraScrollHero';
import CategoryCylinderStage from './components/CategoryCylinderStage';
import EnquirePage from './components/EnquirePage';
import CampaignPage from './components/CampaignPage';

gsap.registerPlugin(ScrollTrigger);

function normalizePath(pathname) {
  if (pathname.startsWith('/enquire')) return '/enquire';
  if (pathname.startsWith('/campaign/')) return pathname;
  return '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname)
  );

  // Smooth inertial scrolling paired tightly with GSAP ScrollTrigger (no touch hijack)
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.088,
      smoothWheel: true,
      wheelMultiplier: 1,
      syncTouch: false,
    });
    window.__lenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (window.__lenis === lenis) delete window.__lenis;
    };
  }, []);

  useEffect(() => {
    if (window.__lenis) {
      window.__lenis.resize();
    }
    ScrollTrigger.refresh();
  }, [currentPath]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((route, hash) => {
    const nextPath = normalizePath(route || '/');
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(nextPath);

    const lenis = window.__lenis;
    const jumpTop = () => {
      if (lenis) lenis.scrollTo(0, { immediate: true });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    };

    if (nextPath === '/enquire' || nextPath.startsWith('/campaign/')) {
      jumpTop();
      return;
    }

    if (hash && hash.startsWith('#')) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (hash === '#opening') {
            if (lenis) lenis.scrollTo(0, { duration: 1.05 });
            else window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            const targetEl = document.querySelector(hash);
            if (targetEl) {
              if (lenis) lenis.scrollTo(targetEl, { duration: 1.05 });
              else targetEl.scrollIntoView({ behavior: 'smooth' });
            }
          }
        }, 40);
      });
    } else {
      jumpTop();
    }
  }, []);

  const campaignMatch = currentPath.startsWith('/campaign/')
    ? currentPath.replace('/campaign/', '').split('/')[0]
    : null;

  return (
    <div className="min-h-viewport bg-[#010101] text-white">
      <Navbar currentPath={currentPath} onNavigate={navigate} />

      {currentPath === '/enquire' ? (
        <EnquirePage onNavigate={navigate} />
      ) : campaignMatch ? (
        <CampaignPage categoryId={campaignMatch} onNavigate={navigate} />
      ) : (
        <main>
          {/* Scroll 1: WebGL Sony FX30 Opening with dynamic LCD & Flip Screen */}
          <CameraScrollHero onNavigate={navigate} />

          {/* Scroll 2: Concave Inside-the-Circle 3D Panoramic Stage (final scrollable section) */}
          <CategoryCylinderStage onNavigate={navigate} />
        </main>
      )}
    </div>
  );
}
