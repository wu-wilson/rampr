---
name: ats-feeds
description: Greenhouse / Lever / Ashby public feed endpoints, response shapes, the fields rampr extracts, and remote-type inference. Read before writing or changing a poller adapter.
---

# ATS feeds

All three are public JSON, no auth. Each adapter fetches one board token and returns `NormalizedListing[]`:
`{ externalId, department, location, remoteType }` (`remoteType ∈ 'remote'|'hybrid'|'onsite'|'unknown'`). Title is not persisted — rampr only counts and breaks down roles. **One posting = one open role; never dedup.** Parse defensively with Zod; a missing optional field becomes `null` / `'unknown'`, not a throw. Department and location are trimmed and stripped of NUL characters, which Postgres text rejects, and a blank one becomes `null` (`cleanText`), so a blank department falls back to the team where a feed has one.

## Greenhouse

`GET https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true`

```jsonc
{ "jobs": [ { "id": 123, "title": "…",
              "location": { "name": "San Francisco, CA" },
              "departments": [ { "name": "Engineering" } ] } ] }
```
- `content=true` is what adds `departments`, along with each job's full description, which is why the largest boards run to several megabytes
- `externalId` = `String(job.id)`
- `department` = first `departments[].name` that isn't empty or `"No Department"`, else `null`
- `location` = `location.name`
- `remoteType` — no native flag; infer from `location.name` (see below)

## Lever

`GET https://api.lever.co/v0/postings/{token}?mode=json` → a **JSON array**.

```jsonc
[ { "id": "abc-123", "text": "Senior Engineer",
    "categories": { "department": "Engineering", "team": "Core", "location": "Remote - US" },
    "workplaceType": "remote" } ]
```
- `externalId` = `id` (already a string)
- `department` = `categories.department`, else `categories.team`
- `location` = `categories.location`
- `remoteType` — prefer native `workplaceType`: `remote → remote`, `hybrid → hybrid`, `on-site`/`onsite → onsite`; else infer from `location`.

## Ashby

`GET https://api.ashbyhq.com/posting-api/job-board/{token}`

```jsonc
{ "jobs": [ { "id": "uuid", "title": "…", "department": "Engineering",
              "team": "Core", "location": "New York", "workplaceType": "Hybrid" } ] }
```
- `externalId` = `id` (already a string)
- `department` = `department`, else `team`
- `location` = `location`
- `remoteType` — prefer native `workplaceType`: `Remote → remote`, `Hybrid → hybrid`, `OnSite → onsite` (the same `mapWorkplaceType` as Lever); else infer from `location`. Ignore `isRemote`, which is true for hybrid roles too.

## Remote-type inference (shared helper)

Given a native flag (if any) and a location string, in order:
1. Native provider flag wins (`workplaceType`).
2. Else match the location string, case-insensitive: contains `hybrid` → `hybrid`; contains `remote` or `distributed` (Cloudflare's label for a remote role tied to a region) → `remote`; non-empty otherwise → `onsite`.
3. Else → `unknown`.

Keep the fallback conservative — `unknown` is honest and surfaces as a residual work-mix slice, whereas guessing skews the remote share.

## Fetching

Use native `fetch` with a descriptive `User-Agent` (`config.userAgent`), an `AbortController` timeout (`config.requestTimeoutMs`), and a couple of retries with exponential backoff; treat non-2xx as retryable. A feed that fails after retries throws — the poller isolates and skips that company (no reconcile or snapshot) so an outage can't zero it. A fetch that *succeeds* with zero roles is a genuine `0` and is reconciled normally.

## Workday

Intentionally **not** implemented. Several well-known companies use Workday/SmartRecruiters and are simply left out of the seed rather than adapted.
