import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import type { RefObject } from 'react';

/** How long (ms) the announcer waits before reading a title, so its emptied state is rendered first. */
const ANNOUNCE_DELAY_MS = 100;

/** Result of {@link useRouteChange}. */
interface UseRouteChangeResult {
  /** For `main`, which takes focus when the route changes. */
  mainRef: RefObject<HTMLElement>;
  /** For the polite live region that reads the new screen's title. */
  regionRef: RefObject<HTMLParagraphElement>;
}

/**
 * On a route change, jump to the top before paint, then move focus to `main` and announce the new screen's title.
 * @returns Refs for `main` and the live region
 */
export function useRouteChange(): UseRouteChangeResult {
  const { pathname } = useLocation();
  const lastPath = useRef(pathname);
  const mainRef = useRef<HTMLElement>(null);
  const regionRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  // Called from the app shell, whose effects run after its screens', so the new screen has set its title by the time
  // this runs, and the announcement follows the title as the screen renames itself (a company's name once it loads).
  // The first load is announced by the page.
  useEffect(() => {
    const main = mainRef.current;
    const region = regionRef.current;
    if (!main || !region || lastPath.current === pathname) return;
    lastPath.current = pathname;
    // Focusable only until the reader moves on (focus leaves, or a press inside it), so a click on plain text keeps Tab
    // where the reader is rather than at the screen's top.
    const release = (): void => {
      main.removeAttribute('tabindex');
      main.removeEventListener('blur', release);
      main.removeEventListener('pointerdown', release);
    };
    main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
    main.addEventListener('blur', release);
    main.addEventListener('pointerdown', release);
    // Written directly, emptied now, and refilled a beat later (again after any rename), so even a title the region
    // already holds (one not-found page to another) reads as new and is announced.
    let timer = 0;
    const announce = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        region.textContent = document.title;
      }, ANNOUNCE_DELAY_MS);
    };
    region.textContent = '';
    announce();
    const observer = new MutationObserver(announce);
    const title = document.querySelector('title');
    if (title) observer.observe(title, { childList: true, characterData: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      main.removeEventListener('blur', release);
      main.removeEventListener('pointerdown', release);
    };
  }, [pathname]);

  return { mainRef, regionRef };
}
