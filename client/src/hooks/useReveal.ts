import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { prefersReducedMotion } from '../lib/motion';

import type { RefObject } from 'react';

/** A revealed section's life: `static` never animates, `pending` waits below the fold, `shown` has risen once. */
export type RevealPhase = 'static' | 'pending' | 'shown';

/** How far above the viewport's bottom edge a section must reach before it reveals. */
const ROOT_MARGIN = '0px 0px -8% 0px';

/**
 * Track a section's reveal phase: `static` if in view on mount, else `pending` until it first enters view.
 * @param ref - The section element
 * @returns The section's reveal phase
 */
export function useReveal<T extends HTMLElement>(ref: RefObject<T>): RevealPhase {
  const [phase, setPhase] = useState<RevealPhase>('static');

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) return;

    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    // Judge the section once this commit's layout-effect re-renders have settled (a chart above taking its measured
    // height) but still before the first paint, so it is placed where it will first be drawn.
    queueMicrotask(() => {
      if (cancelled || element.getBoundingClientRect().top <= window.innerHeight) return;
      flushSync(() => setPhase('pending'));
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setPhase('shown');
            observer?.disconnect();
          }
        },
        { rootMargin: ROOT_MARGIN },
      );
      observer.observe(element);
    });
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [ref]);

  return phase;
}
