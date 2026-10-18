import { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { RefObject } from 'react';

/** The measured size of an element, in CSS pixels. */
interface ElementSize {
  width: number;
  height: number;
}

/**
 * Track an element's size, measured before the first paint and kept current with a `ResizeObserver`.
 * @returns A tuple of the ref to attach and the current `{ width, height }` (0 on the first render, before the layout effect measures)
 */
export function useElementSize<T extends HTMLElement>(): [RefObject<T>, ElementSize] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = (): void => {
      const { width, height } = element.getBoundingClientRect();
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    };
    // Measure before the first paint. The observer's first notice also lands before it and is applied at once, since a
    // parent's layout effect (the hero's rule snapping) can resize the element after this measure. Later resizes render
    // normally, so an element sized from its own width (a line chart's height) never resizes inside its own callback.
    measure();
    let first = true;
    const observer = new ResizeObserver(() => {
      if (!first) {
        measure();
        return;
      }
      first = false;
      flushSync(measure);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, size];
}
