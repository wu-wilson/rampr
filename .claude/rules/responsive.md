---
paths:
  - "client/src/**/*.tsx"
  - "client/src/**/*.css"
---

# Responsive Design

## Breakpoints

Mobile-first, with three Tailwind screens: `sm` **560px** (the hero's facts go from two columns to four, the movers tables sit side by side), `md` **760px** (the masthead shows its centred nav, the company table shows its sector column and both change columns, the company lead puts the figure beside the name and its facts row goes from two columns to five), `lg` **900px** (the hero's two panels sit side by side at one height, the Company two-column grid and the three breakdown columns form). One arbitrary step, `min-[960px]`, adds the masthead stamp's long date once the routes have room beside it. Base styles target a phone-width column; layer the wider layouts above each screen.

## The rail and full-bleed regions

- Content sits in a centred **1200px rail** (`Rail` = `max-w-rail mx-auto`, `rail` = `1200px`) with a gutter of 20px on phones and 24px from `md`, widened to the left or right safe-area inset when that is larger (a notched phone held sideways). The white paper extends past the rail with nothing marking its edges.
- The hero band and its ledger rules run edge to edge at every width, including ultra-wide, because the masthead, main, and footer each centre their own `Rail` rather than sharing one wrapper. Never break out of a rail with `100vw` and a negative margin; it fights `overflow-x: hidden` and the scrollbar.
- The companies strip sits inside the rail from `md` and runs edge to edge below it, fading out at its ends through its mask.
- **Below `md` every full-width hairline runs edge to edge** (tables, breakdown lists, Method rows, the facts row, the strip's rule, the footer's rule) by pulling the ruled element out by the phone gutter (`bleed-x md:mx-0`) while its text keeps the gutter (`gutter-x md:px-0`, or `gutter-x md:px-4` for table grids, whose 16px inset applies only inside the rail). Both read `--gutter-left` and `--gutter-right` (`index.css`), so a notched phone held sideways still gets rules to its edges and text clear of the notch. Above `md` the rules stop at the rail.

## Typography

- Base body 15px (set on `body` in `index.css`), line-height 1.5, tabular figures. Type and spacing are both px (`tailwind.config.js` converts Tailwind's spacing scale), so a larger browser font size never stretches the layout around the text.
- The lead figure, the company name and figure, and the Method heading are fluid `clamp()` sizes. Axis labels are 11.5px, table headers 12px, and small labels, source lines, and change notes 12.5px; captions are 15px. Only the search field's key hint goes smaller, at 11px, and it hides on touch screens (`pointer: coarse`), which have no key to press.

## Layout collapse

- **The company table** keeps its grid line at every width: below `md` it drops the sector column and shows one change, 30 days while the table is sorted by it and 7 days otherwise (`28px minmax(0,1fr) 64px 60px`, the number columns sized to their headers so a name keeps its room at 320px), above it shows all six (`32px minmax(0,1fr) 120px 100px 100px 100px`), set at the gutter on phones and inset 16px inside the rail above, like every table. The sector table drops its share and bar columns below `md`.
- **The hero** stacks the lead panel over the chart panel below `lg`, and the lead's facts wrap inside their columns rather than spill, since the panel is narrowest just above `lg`. Each panel's padding is even on all four sides. `useSnapToRules` keeps every panel edge at least `RULE_CLEARANCE` from a rule, so the wave never runs along a border: side by side the panels share one height, and stacked each grows to a rule span, which runs one rule down the middle of the gap between them. Until the series is in (loading or failed), the chart panel holds its caption line (with its link) and note invisibly, so nothing in it grows or shifts when the chart or a failure lands. The facts row is two columns below `sm`.
- **Company**: the figure drops beneath the name and the facts row is two columns below `md`; the company chart and the daily table stack below `lg`; the three breakdowns stack below `lg` with no dividing hairlines.
- **Charts** contain their own inline size (`contain: inline-size`) so an already-drawn svg can never hold a panel wider than the viewport; every plot runs to its container's right edge, the latest figure sits in the readout above the plot, and a line chart narrower than 480px runs at 72% height, except the hero chart, which fills its panel. The breadth chart keeps its height and instead shows only the last 30 releases below `sm` (`useMediaQuery`), with its source line naming the window.
- **Market**: the full series chart and the breadth chart are full width at every size; the sector table and the movers tables sit side by side only once each can have 520px (an auto-fit grid, so near the full rail), and the two movers tables stack below `sm`.
- **Method**: the heading sits above the rows below `lg`, and each row puts its key above its text below `sm`.
- **Masthead**: below 960px the stamp keeps only the release number, so it never crowds the centred routes, and on the narrowest phones it truncates rather than push the toggle off-screen. Below `md` the routes collapse behind a toggle that drops a short list. That list pushes the page down rather than covering it, so it closes on every route change.

## Viewport

- Never use `h-screen` / `min-h-screen` (`100vh`) — use `min-h-dvh` (dynamic viewport).
- `index.html` viewport: `viewport-fit=cover` for notched devices, and `maximum-scale=1.0` so iOS doesn't zoom into the 13px table controls when they take focus.
- Respect safe-area insets (`env(safe-area-inset-*)`): the app pads its top and bottom edges, and the rail's gutters, the phone drawer's links, and the text inside edge-to-edge blocks widen to the left and right insets; the paper fills the insets.
- Never allow horizontal overflow — `overflow-x: hidden` on html, and the strip and hero band clip their own overflow.
- Printing lays the page out at the paper's width, stacks the hero, the Company chart and daily table, the breakdowns, and the Method heading and rows on any paper, and prints every table column (on paper under 700px wide the board table narrows its number columns and the sector table its bar, so names keep their room) and the Company facts row's five columns. It drops the controls (the menu, the table controls, the range tabs, and the expand links), so a line names what a shortened table, breakdown, or chart holds (the first 15 of 100 companies, a sector or search, a breakdown's first 6 rows, a chart's window), adds the release date to the stamp, and leaves off the hero's ledger rules, whose snapping holds only on screen, and the companies strip, a marquee paper would cut mid-name. It shows every section, risen or not, keeps the bars, gated cells, and stamp separator drawn as backgrounds (`print-color-adjust: exact`), starts the company table on a new page and repeats its header on every page it runs onto, drops the space screens leave above the footer, sets section spacing as margin so a section that starts a page sits at its top, and keeps rows, table headers, the hero's panels, each chart with its caption and note, the gated panels, the short daily table, and the footer whole, headings with what follows, and the line under a table or breakdown with its last row. On `beforeprint` (`usePrinting`) every chart redraws at `PRINT_CHART_WIDTH` with no hover, the hero's plot 250px tall and the breadth chart with every release, while its box keeps its screen size. On paper its svg takes its card's width, so on a portrait page the `viewBox` scales the drawing only slightly to fit.

## States

- Every state has designed UI: loading, empty ("No company matches"), error, **day-zero** ("Before the first release", `updatedAt: null`), a company not yet counted ("Not counted yet"), a company no release in the last 90 days has read (a note in place of its trend), not found, the render-error fallback, and the **gated** state (`GatedPanel`, "builds at 14 releases", N of 14 cells). The empty-ish states are distinct.

## Scrolling

- `overscroll-behavior: none` on body to prevent pull-to-refresh.
- Avoid `overflow-x-auto` on containers holding focus-ring-bearing children — the browser also clips `overflow-y`, cropping rings.
