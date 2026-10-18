## ⚡ Overview

[**Rampr**](https://rampr.dev) shows which companies are actually ramping up hiring — it polls public ATS feeds daily, counts the open roles on each company's job board, and tracks how that count moves over time.

## 🔭 Architecture

```
┌─────────────────────────────────────────┐
│                 Browser                 │
│                                         │
│       ┌───────────┐  ┌─────────┐        │
│       │ React UI  │←→│ Zustand │        │
│       │(Tailwind) │  │  Store  │        │
│       └─────┬─────┘  └─────────┘        │
└─────────────┼───────────────────────────┘
              │ HTTPS
┌─────────────┴───────────────┐    ┌────────────────┐
│  Express API                │    │  Cron Poller   │
│  /api/board  /api/market    │    │    (daily)     │
│  /api/companies/:slug       │    │  Greenhouse /  │
│  /api/meta                  │    │ Lever / Ashby  │
└─────────────┬───────────────┘    └───────┬────────┘
              │                            │
      ┌───────┴────────────────────────────┴────┐    ┌────────────────┐
      │                Postgres                 │←───│  Cron Cleanup  │
      │  (sectors · companies · listings ·      │    │    (weekly)    │
      │   daily_snapshots)                      │    │  90-day prune  │
      └─────────────────────────────────────────┘    └────────────────┘
```

## 🚀 Stack

#### Client

- React 18 (TS)
- Tailwind CSS v3
- Zustand
- React Router
- d3-scale (chart geometry)
- Vite 5

#### Server

- Express (TS)
- pg + Zod
- express-rate-limit

#### Cron Poller

- Node.js script
- Native `fetch` + Zod
- Inline concurrency limiter
- pg driver

#### Cron Cleanup

- Node.js script
- pg driver

## 🛠️ Local Setup

#### 1. Clone the repository

```bash
git clone https://github.com/wu-wilson/rampr.git
cd rampr
```

#### 2. Set up Postgres (one-time)

```bash
brew install postgresql@18
brew services start postgresql@18
createdb rampr
psql rampr -f schema.sql
```

#### 3. Launch the app

```bash
./launch.sh
```

The script installs dependencies on first run, then starts the API server on port `3001` and the client on `http://localhost:5173`.

> Requires Node.js 20+.

The crons are not started by `launch.sh` — they're scheduled jobs that run on Railway (daily poll, weekly cleanup). To run one locally: `cd cron-poller && npm install && npm run build && npm start` (likewise for `cron-cleanup`).

## ☁️ Deployment

Deployed on [Railway](https://railway.app) as four services: the client is a Vite build served by `serve` (`rampr.dev`), the server runs as a separate API (`api.rampr.dev`), the poller runs daily to fetch the ATS feeds, and the cleanup runs weekly to prune old snapshots. DNS via [Cloudflare](https://www.cloudflare.com).

Before the first deploy:

1. Set `VITE_API_URL` on the client service before its first build. It is baked in at build time, and the default points at localhost.
2. Apply `schema.sql` and trigger the poller once on the same UTC day. The release number counts days from the day the schema was applied, so a gap between the two would shift it.
3. Keep the API hostname a DNS-only record at Cloudflare. The server trusts one proxy hop (Railway's edge); a second proxy in front would rate-limit by the proxy's addresses, so visitors would share its buckets.

## ⚙️ Configuration

Every variable the server and client read in development ships with a working default, so `./launch.sh` runs on a fresh clone with no env files; override only to change a default.

- **Local dev** — create `client/.env`, `server/.env`, `cron-poller/.env`, or `cron-cleanup/.env` (all gitignored).
- **Production (Railway)** — variables are set in each service's **Variables** tab.

#### Client (`client/`)

| Variable       | Default                 | Description                                                               |
| -------------- | ----------------------- | ------------------------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:3001` | API server URL. Baked in at **build time** — changing requires a rebuild. |
| `PORT`         | none                    | Port `serve` binds the built client to. Auto-injected by Railway; unused by `npm run dev`. |

#### Server (`server/`)

| Variable                   | Default                             | Description                                                         |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------------- |
| `PORT`                     | `3001`                              | API listen port. Auto-injected by Railway in production.            |
| `DATABASE_URL`             | `postgresql://localhost:5432/rampr` | Postgres connection, warned about when unset. Read endpoints return 503 if it is unreachable or unresponsive, or a cached copy under 15 minutes old. |
| `ALLOWED_ORIGINS`          | `*`                                 | Comma-separated CORS allowlist. Set to `https://rampr.dev` in prod. |
| `READ_RATE_LIMIT_PER_HOUR` | `600`                               | Read requests/hr per IP (IPv6 by /56) across the GET endpoints.     |
| `CACHE_TTL_SECONDS`        | `300`                               | Seconds a successful read is cached in memory and in browsers. `0` turns caching off. |

#### Cron Poller (`cron-poller/`)

| Variable             | Default                             | Description                                                        |
| -------------------- | ----------------------------------- | ------------------------------------------------------------------ |
| `DATABASE_URL`       | `postgresql://localhost:5432/rampr` | Postgres connection, warned about when unset. The poll fails loudly if unreachable. |
| `POLL_CONCURRENCY`   | `4`                                 | Max ATS feeds fetched in parallel (global cap; a small inter-request delay stays polite). |
| `REQUEST_TIMEOUT_MS` | `30000`                             | Per-request timeout for outbound feed fetches, in milliseconds; the largest Greenhouse boards run to several megabytes. |
| `USER_AGENT`         | `rampr (+https://github.com/wu-wilson/rampr)` | Identifies the poller to ATS endpoints; production sets `rampr (+https://rampr.dev)`. |

Schedule is defined in `cron-poller/railway.json` via `cronSchedule` (currently `0 8 * * *` — daily 08:00 UTC).

#### Cron Cleanup (`cron-cleanup/`)

| Variable         | Default                             | Description                                                            |
| ---------------- | ----------------------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`   | `postgresql://localhost:5432/rampr` | Postgres connection, warned about when unset. The cleanup fails loudly if unreachable. |
| `RETENTION_DAYS` | `90`                                | Snapshots more than this many days plus one behind the latest release are deleted on each run, leaving a day of slack past the window. Each company keeps its newest older snapshot, the count it carries into the window, and its newest 14, so a board whose feed fails for months never reads as newly added. |

Schedule is defined in `cron-cleanup/railway.json` via `cronSchedule` (currently `0 9 * * 0` — Sundays 09:00 UTC, after the release).
