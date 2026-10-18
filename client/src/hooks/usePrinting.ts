import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * Track whether the page is printing, from the browser's `beforeprint` event to its `afterprint`.
 * @returns True while printing
 */
export function usePrinting(): boolean {
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    // Applied at once, since the browser lays the page out for paper as soon as the event returns.
    const handleBeforePrint = (): void => flushSync(() => setPrinting(true));
    const handleAfterPrint = (): void => setPrinting(false);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  return printing;
}
