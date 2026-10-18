import { useEffect, useState } from 'react';

import { LOADING_DELAY_MS } from '../constants/config';

/**
 * Whether a load has stayed in flight for `LOADING_DELAY_MS`, so its loading text never flashes on a fast load.
 * @param loading - True while the load is in flight
 * @returns True once `loading` has stayed true for `LOADING_DELAY_MS`, counted from when this component first sees it, and false again as soon as it ends
 */
export function useSlowLoad(loading: boolean): boolean {
  const [slow, setSlow] = useState(false);

  // Each load starts its own timer, and ending a load resets the flag so the next one waits the full delay again.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setSlow(true), LOADING_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  // Gate on `loading` too, so the render that ends a load returns false before the reset effect runs.
  return loading && slow;
}
