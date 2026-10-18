/** Base URL of the rampr API; baked in at Vite build time. */
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

/** How long (ms) an API request may take before it fails, so a stalled connection shows an error instead of loading forever. */
export const API_TIMEOUT_MS = 20_000;

/** How old (ms) the release stamp may get before the next navigation refreshes it, matching the API's five-minute cache. */
export const META_REFRESH_MS = 5 * 60 * 1000;

/** GitHub repository URL surfaced in the footer link. */
export const GITHUB_URL = 'https://github.com/wu-wilson/rampr';

/** Releases a trend surface needs before it unlocks (keep in sync with the server's and the cleanup's `GATING_DAYS`). */
export const GATING_DAYS = 14;

/** Hour (UTC) of the daily release, as the poller schedules it. */
export const RELEASE_HOUR_UTC = 8;

/** Companies requested from `/api/board` in one page; must stay within the server's cap and above the seeded count. */
export const BOARD_LIMIT = 250;

/** How long (ms) a load runs before its loading text appears, so a fast load never flashes it. */
export const LOADING_DELAY_MS = 500;

/** Rows the company table shows before "Show all" expands it. */
export const TABLE_PREVIEW_ROWS = 15;

/** Days of history a series holds (keep in sync with the server's `TREND_WINDOW_DAYS`). */
export const SERIES_DAYS = 90;

/** Releases the hero chart plots (the tail of the market index). */
export const HERO_RELEASES = 30;

/** Releases the breadth chart plots on phones, where 90 bars would be too thin to read. */
export const NARROW_BREADTH_RELEASES = 30;

/** Viewports below Tailwind's `sm` screen (560px), where the breadth chart shortens its window. */
export const PHONE_QUERY = '(max-width: 559px)';

/** Width (px) every chart is drawn at for print, near the text width of a portrait Letter or A4 page, so fitting it to its card scales it only slightly. */
export const PRINT_CHART_WIDTH = 680;

/** Releases listed in the company page's daily table. */
export const DAILY_TABLE_ROWS = 7;

/** Breakdown rows shown before "See all" expands a column. */
export const BREAKDOWN_PREVIEW_ROWS = 6;

/** Spacing (px) between the ledger rules behind the hero; the hero band's height snaps to it. */
export const RULE_SPACING = 32;

/** The least distance (px) from a hero panel edge to a ledger rule: a quarter step, the most every panel height allows. */
export const RULE_CLEARANCE = RULE_SPACING / 4;
