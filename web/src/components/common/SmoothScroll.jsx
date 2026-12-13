
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';

export default function SmoothScroll() {
  const { pathname, hash } = useLocation();

  // Enable Lenis only on the landing page
  useEffect(() => {
    if (pathname !== '/') {
      return;
    }

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reducedMotion) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 0.85,
      anchors: true,
    });

    let frameId;

    const raf = (time) => {
      lenis.raf(time);
      frameId = requestAnimationFrame(raf);
    };

    frameId = requestAnimationFrame(raf);

    // Destroy Lenis when leaving the landing page
    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
    };
  }, [pathname]);

  // Handle route changes and anchor navigation
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (hash) {
        let id = hash.slice(1);

        try {
          id = decodeURIComponent(id);
        } catch {
          // Keep the original ID if decoding fails
        }

        const element = document.getElementById(id);

        if (element) {
          element.scrollIntoView({
            behavior: reducedMotion ? 'instant' : 'smooth',
          });
        }
      } else {
        window.scrollTo({
          top: 0,
          behavior: 'instant',
        });
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [pathname, hash]);

  return null;
}
