import { useEffect } from "react";

const RELEASE_FALLBACK_MS = 1400;

/**
 * Observes `.scroll-reveal` elements within `rootRef` and marks them
 * `.is-revealed` once they enter the viewport (or immediately when reduced
 * motion / missing IntersectionObserver applies).
 */
export function useScrollReveal(rootRef, triggerKey) {
  useEffect(() => {
    const root = rootRef?.current ?? document;
    const nodes = [...root.querySelectorAll(".scroll-reveal")];
    if (!nodes.length) return undefined;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const releaseCleanups = [];

    const scheduleRelease = (node) => {
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        clearTimeout(timeout);
        node.removeEventListener("transitionend", onTransitionEnd);
        node.style.removeProperty("will-change");
      };
      const onTransitionEnd = (event) => {
        if (event.target === node && event.propertyName === "transform") release();
      };
      const timeout = setTimeout(release, RELEASE_FALLBACK_MS);
      node.addEventListener("transitionend", onTransitionEnd);
      releaseCleanups.push(release);
    };

    const reveal = (node) => {
      node.dataset.revealed = "true";
      node.style.willChange = "opacity, transform";
      node.classList.add("is-revealed");
      scheduleRelease(node);
    };

    if (reducedMotion) {
      nodes.forEach((node) => {
        node.dataset.revealed = "true";
        node.classList.add("is-revealed");
      });
      return undefined;
    }

    if (typeof window === "undefined" || typeof window.IntersectionObserver !== "function") {
      nodes.forEach(reveal);
      return () => releaseCleanups.forEach((release) => release());
    }

    const revealInView = () => {
      const vh = window.innerHeight || 800;
      for (const node of nodes) {
        if (node.dataset.revealed === "true" || node.classList.contains("is-revealed")) continue;
        const rect = node.getBoundingClientRect();
        if (rect.top <= vh * 0.96 && rect.bottom >= 0) {
          reveal(node);
          observer.unobserve(node);
        }
      }
    };

    const observer = new window.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 800)) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
    revealInView();

    return () => {
      observer.disconnect();
      releaseCleanups.forEach((release) => release());
    };
  }, [rootRef, triggerKey]);
}
