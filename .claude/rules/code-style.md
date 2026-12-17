---
paths:
  - "client/src/**/*.ts"
  - "client/src/**/*.tsx"
  - "server/**/*.ts"
  - "cron-poller/**/*.ts"
  - "cron-cleanup/**/*.ts"
---

# Code Style

## TypeScript

- Strict mode enabled everywhere. No `any` — use `unknown` with type narrowing. No `as` casts unless genuinely unavoidable. Parse every external ATS feed payload with Zod before use. Prefer `interface` for object shapes, `type` for unions and intersections.
- Functional components: `const` arrow functions typed via a `{ComponentName}Props` interface defined directly above the component. A subcomponent that takes its parent's props reuses the parent's interface rather than repeating it. The one class component is `ErrorBoundary`, since React only offers error boundaries as classes.
- Named exports only — no default exports.

## Docstrings

- Every exported function, hook, component, and type must have a JSDoc docstring.
- **Functions, hooks, components:** a one-line, concise overview, then `@param name - description` for each parameter, then `@returns description` (omit `@returns` only on void functions). Both tags are mandatory — never "as appropriate".
- **Types/interfaces:** one-line overview is sufficient. Add inline `/** one-line description */` on individual fields that need explanation; leave self-evident fields untagged.
- `@param`/`@returns` descriptions are prose only — don't restate the TypeScript type. Add semantic info the signature doesn't carry (units, ISO date format, UTC, null-vs-empty semantics, gated-vs-live, retry behavior).
- Don't use `@throws` — describe error/failure semantics in the overview, the `@returns` description, or via a result shape.
- A tag description that wraps continues on the next line, three spaces in after the `*`.
- Internal (non-exported) helpers need a docstring only when the name doesn't carry the whole meaning, and then it follows the same format.

## Imports

- Group with blank lines: third-party → Components → Hooks/stores → Lib/utils → Constants → Types (via `import type`).
- Alphabetical within groups.

## Naming

- Event handlers: `handle{Event}`. Hooks: `use{Name}`. Booleans read as plain adjectives or participles (`open`, `loading`, `expanded`, `gated`); prefix with `is`/`has` only when the bare word would be ambiguous.
- PascalCase component files (`CompanyRow.tsx`); camelCase for hooks, lib, util, and adapter files (`series.ts`, `greenhouse.ts`).
- SCREAMING_SNAKE_CASE constants (`GATING_DAYS`, `DEFAULT_RETENTION_DAYS`); PascalCase types.

## Patterns

- Pure functions, early returns, no deep nesting. 2-space indent, semicolons always, single quotes in code / double in JSX.
- Try/catch all async operations with meaningful error messages; `finally` for cleanup, no silent swallowing.
- In `cron-poller`, **isolate failures per company** — one feed 404/timeout must not abort the run; record it and continue. Never let a *failed* feed fetch reconcile `listings` or write a `daily_snapshots` row for that company (a feed that successfully returns zero roles, though, is a genuine `0` and is recorded).
- No dead code, unused imports, unused exports, or speculative abstractions.
- No `console.log` in client code. Server and cron workers may use `console.*` for operational logging only (run outcomes, per-company results, lifecycle, errors) — not for debugging.
