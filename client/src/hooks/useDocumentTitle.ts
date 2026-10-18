import { useEffect } from 'react';

/** The site's name, which ends every tab title and is the board's whole title. */
const SITE_NAME = 'Rampr';

/**
 * Set the browser tab's title for a screen.
 * @param title - The screen's name (`Stripe` reads `Stripe, Rampr`), or null for the board, titled by the site name alone
 */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title}, ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
