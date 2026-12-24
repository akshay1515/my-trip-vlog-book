import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface UseIntersectionRevealOptions {
  /** Fraction of target visible before triggering (default 0.06) */
  threshold?: number;
  /** Viewport root margin (default triggers slightly before reaching bottom edge) */
  rootMargin?: string;
  /** Optional key that resets reveal evaluation when switching days */
  resetKey?: string | number;
}

/**
 * Lightweight IntersectionObserver hook for subtle GPU-composited fade-up entrance animations.
 * Respects prefers-reduced-motion and ensures cards above/within the viewport are never trapped hidden.
 */
export function useIntersectionReveal<T extends HTMLElement = HTMLDivElement>({
  threshold = 0.06,
  rootMargin = '0px 0px -24px 0px',
  resetKey,
}: UseIntersectionRevealOptions = {}) {
  const ref = useRef<T | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState<boolean>(() => Boolean(prefersReducedMotion));

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    const node = ref.current;
    if (!node || typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    // Check immediately if already in or scrolled past the viewport
    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96 && rect.bottom >= 0) {
      setIsVisible(true);
      return;
    }

    setIsVisible(false);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [prefersReducedMotion, threshold, rootMargin, resetKey]);

  return {
    ref,
    isVisible: Boolean(prefersReducedMotion) || isVisible,
    prefersReducedMotion: Boolean(prefersReducedMotion),
  };
}
