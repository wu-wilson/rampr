---
paths:
  - "client/src/**/*.tsx"
  - "client/src/**/*.ts"
---

# Component Patterns

## File Structure

1. Imports
2. Constants, helper functions, and subcomponents (each subcomponent's Props interface directly above it, unless it reuses the component's own)
3. Props interface (with JSDoc on non-obvious props)
4. Component (with JSDoc above)

## State Management

- `useState` for local UI state (the search draft before it commits, "show all" expansion, the chart range and its crossfade, a mark that failed to load). `useMediaQuery` for the one layout decision CSS can't make, the breadth chart's phone window, and `usePrinting` for what paper redraws (the charts and the breadth chart's window).
- Zustand for state shared across components: the company table's sector, sort (column + direction), and search, kept URL-synced (`useFilterUrlSync`) so a filtered or sorted board is linkable, and the release stamp (`metaStore`), which the masthead and the Method page both read. Anything spanning components lives in the store, not prop-drilled. React Router owns the four screens (Board / Company / Market / Method at `/about`). Each screen names its tab through `useDocumentTitle` (`Stripe, Rampr`, the board just `Rampr`), and a route change (`useRouteChange`) scrolls to the top, moves focus to `main` (focusable only until the reader moves on), and announces the new title in a polite live region.
- `useMemo` for derived values computed client-side from what the API returns: the ordered and filtered rows of the company table, the sector options (from the board rows), a series' 90-day high and low (`seriesExtremes`), and chart geometry off the measured container (`lib/chart.ts`). Never request extra fields or endpoints for values you can derive.

## Data Fetching

- `use*` hooks own fetch + loading/error state for each endpoint (`/api/board`, `/api/companies/:slug`, `/api/market`, `/api/meta`). Company detail is fetched per route by slug, and the Company screen keys its page by slug so each company starts from fresh state; `useMeta` reads the shared meta store, which refreshes on navigation once its copy is `META_REFRESH_MS` old and retries a failed load. `apiGet` fails a request that outlasts `API_TIMEOUT_MS`, so a stalled connection shows an error.
- Every per-screen fetch hook (`useBoard`, `useCompany`, `useMarket`) guards against a stale response with a **cancelled flag** in its effect — set `let cancelled = false`, bail on `cancelled` before calling `setState`, and return `() => { cancelled = true }` so a route switch can't apply an out-of-order result.
- The Board fetches the whole board once (`limit=BOARD_LIMIT`, no sector, search, or sort params) and reorders and narrows it locally, so rows can slide to their new places. There is no pagination; the company table shows 15 rows until expanded.
- Every fetch hook surfaces loading, empty, and error states. Distinguish **day-zero** (`updatedAt: null`, before the first release) from the **gated** state (`gated: true`, `GatedPanel`) — they are different designed UIs, never a blank screen. A company no release has read yet (no snapshot and no open postings) gets its own "Not counted yet" state rather than a count of zero, and reads "new", unranked and last unless the table is sorted by name, in the company table. One past the gate that no release in the last 90 days has read (a feed failing for months, which the cleanup never trims back under the gate) shows a note in place of its chart and daily table, and its lead gives the count from its last read with no seven-day move.
- Loading text (`StatusNote`, the hero's "Reading the series.") waits `LOADING_DELAY_MS` through `useSlowLoad`, so a fast load never flashes it. Errors show at once.
- `ErrorBoundary` wraps the routes, so a screen that throws while rendering shows a designed fallback under the masthead instead of a blank page. It resets on every navigation (the location key), so any link out of it recovers, and its own link back to the board reloads the page for a clean start.

## Motion hooks

- Section reveals go through `Reveal` (a wrapper) and `useRevealPhase` (context) rather than per-component observers. FLIP reorders go through `useFlipReorder` on the rows container; sliding underlines through `useSlidingIndicator`; the hero's snapping through `useSnapToRules`; the ledger wave through `useRuleWave`. Do not add ad hoc `animate()` calls in components.

## Limits

- Components under 150 lines. Extract sub-components or hooks beyond that.
- Extract hooks when logic exceeds ~20 lines or is reused.
