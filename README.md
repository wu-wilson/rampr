## ⚡ Overview

**Rampr** was a daily hiring board. Every morning it read the public job boards of about 100 companies on Greenhouse, Lever and Ashby, counted the open roles on each, and tracked how those counts moved over time.

Rampr is retired. It ran at rampr.dev from July to December 2026, and the site and its data are no longer online. The code stays here as a record and still runs locally.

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

The crons aren't started by `launch.sh`. To run one by hand, use `cd cron-poller && npm install && npm run build && npm start`, and the same for `cron-cleanup`. A fresh database holds no counts until the first poll, and the trend views fill in after 14 days of polls.

## ⚙️ Configuration

Every variable the server and client read in development ships with a working default, so `./launch.sh` runs on a fresh clone with no env files. To override one, create `client/.env`, `server/.env`, `cron-poller/.env` or `cron-cleanup/.env`, which are all gitignored.

#### Client (`client/`)

| Variable       | Default                 | Description                                                               |
| -------------- | ----------------------- | ------------------------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:3001` | API server URL. It's baked in at **build time**, so changing it requires a rebuild. |
| `PORT`         | `3000`                  | Port `serve` binds the built client to. `npm run dev` doesn't use it.     |

#### Server (`server/`)

| Variable                   | Default                             | Description                                                         |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------------- |
| `PORT`                     | `3001`                              | API listen port.                                                    |
| `DATABASE_URL`             | `postgresql://localhost:5432/rampr` | Postgres connection, warned about when unset. Read endpoints return 503 if it is unreachable or unresponsive, or a cached copy under 15 minutes old. |
| `ALLOWED_ORIGINS`          | `*`                                 | Comma-separated CORS allowlist.                                     |
| `READ_RATE_LIMIT_PER_HOUR` | `600`                               | Read requests/hr per IP (IPv6 by /56) across the GET endpoints.     |
| `CACHE_TTL_SECONDS`        | `300`                               | Seconds a successful read is cached in memory and in browsers. `0` turns caching off. |

#### Cron Poller (`cron-poller/`)

| Variable             | Default                             | Description                                                        |
| -------------------- | ----------------------------------- | ------------------------------------------------------------------ |
| `DATABASE_URL`       | `postgresql://localhost:5432/rampr` | Postgres connection, warned about when unset. The poll fails loudly if unreachable. |
| `POLL_CONCURRENCY`   | `4`                                 | Max ATS feeds fetched in parallel across the run, with a small delay between requests to stay polite. |
| `REQUEST_TIMEOUT_MS` | `30000`                             | Per-request timeout for feed fetches, in milliseconds. The largest Greenhouse boards run to several megabytes. |
| `USER_AGENT`         | `rampr (+https://github.com/wu-wilson/rampr)` | Identifies the poller to ATS endpoints.                            |

#### Cron Cleanup (`cron-cleanup/`)

| Variable         | Default                             | Description                                                            |
| ---------------- | ----------------------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`   | `postgresql://localhost:5432/rampr` | Postgres connection, warned about when unset. The cleanup fails loudly if unreachable. |
| `RETENTION_DAYS` | `90`                                | Snapshots more than this many days plus one behind the latest release are deleted on each run, leaving a day of slack past the window. Each company keeps its newest older snapshot, the count it carries into the window, and its newest 14, so a board whose feed fails for months never reads as newly added. |
