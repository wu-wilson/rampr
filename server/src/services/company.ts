import { changeSince } from './board';
import { query, toNullableInt } from './db';

import { GATING_DAYS, TREND_WINDOW_DAYS } from '../constants';

/** The ATS providers rampr polls (mirrors the `ats_provider` check constraint). */
type AtsSource = 'greenhouse' | 'lever' | 'ashby';

/** Identity + standing for a single company. */
interface CompanyProfile {
  name: string;
  /** Human sector label. */
  sectorLabel: string;
  /** Global position by open-role count across all companies (1 = most open roles, boards not yet read last). */
  rank: number;
  /** Companies tracked in all, the denominator for `rank`. */
  companyCount: number;
  /** Position by open-role count within the company's sector (1 = most open roles in the sector, boards not yet read last). */
  sectorRank: number;
  /** Companies tracked in the same sector, the denominator for `sectorRank`. */
  sectorCompanyCount: number;
  /** Live open roles across the whole sector, the denominator for the company's share of it. */
  sectorOpen: number;
  /** Date tracking began (`YYYY-MM-DD`). */
  trackedSince: string;
  /** Link to the company's own board, or `null` when unknown. */
  careersUrl: string | null;
  /** The ATS the company is polled from. */
  source: AtsSource;
}

/** One row of a department/location breakdown. */
interface BreakdownEntry {
  /** Department or location label; `'Unknown'` when the source field is null. */
  name: string;
  count: number;
}

/** One slice of the remote/hybrid/onsite/unknown work mix. */
interface WorkMixSlice {
  /** Integer percent of open roles. */
  pct: number;
  count: number;
}

/** Shares of open roles by work arrangement; `unknown` is a residual slice. */
interface WorkMix {
  remote: WorkMixSlice;
  hybrid: WorkMixSlice;
  onsite: WorkMixSlice;
  unknown: WorkMixSlice;
}

/** Live department, location, and work-mix breakdowns — always sum to `open`. */
interface Breakdowns {
  departments: BreakdownEntry[];
  locations: BreakdownEntry[];
  workMix: WorkMix;
}

/** One point on the company's open-count trajectory. */
interface TrajectoryPoint {
  /** Snapshot date (`YYYY-MM-DD`). */
  date: string;
  /** Open-role count on that date. */
  count: number;
}

/** The company's open-count time series (the last 90 days); empty while gated. */
interface Trajectory {
  gated: boolean;
  daysTracked: number;
  points: TrajectoryPoint[];
}

/** Response body for `GET /api/companies/:slug`. */
interface CompanyResponse {
  company: CompanyProfile;
  /** Live open-role count (`COUNT(listings)`). */
  open: number;
  /** Signed change vs. the snapshot on or before 7 days before the latest release; `null` only while gated, since a company past the gate always has that snapshot. */
  delta7d: number | null;
  breakdowns: Breakdowns;
  trajectory: Trajectory;
}

/**
 * Map a raw `GROUP BY` breakdown row to a `BreakdownEntry`.
 * @param row - One department or location group
 * @returns Its name and count
 */
function toBreakdownEntry(row: Record<string, unknown>): BreakdownEntry {
  return { name: String(row.name), count: Number(row.count) };
}

/**
 * Narrow the `ats_provider` column to an `AtsSource`; its check constraint allows nothing else, so any other value throws.
 * @param value - The raw column value
 * @returns The provider
 */
function toAtsSource(value: unknown): AtsSource {
  if (value === 'greenhouse' || value === 'lever' || value === 'ashby') return value;
  throw new Error(`Unknown ATS provider: ${String(value)}`);
}

/** The work-mix slices in display order. */
const WORK_MIX_KEYS: Array<keyof WorkMix> = ['remote', 'hybrid', 'onsite', 'unknown'];

/**
 * Split the open roles into work-mix slices whose whole percents add to exactly 100, or are all 0 when none are open.
 * @param counts - Open roles by work arrangement
 * @returns Each slice's count and integer percent
 */
function toWorkMix(counts: Record<keyof WorkMix, number>): WorkMix {
  const total = WORK_MIX_KEYS.reduce((sum, key) => sum + counts[key], 0);
  const scaled = WORK_MIX_KEYS.map((key) => counts[key] * 100);
  const pcts = scaled.map(() => 0);
  if (total > 0) {
    // Largest remainder: round every share down, then hand the leftover points to the shares that lost the most. The
    // remainders are whole numbers, so equal shares tie exactly and the stable sort keeps them in display order.
    scaled.forEach((value, i) => {
      pcts[i] = Math.floor(value / total);
    });
    const leftover = 100 - pcts.reduce((sum, pct) => sum + pct, 0);
    const byRemainder = scaled.map((_, i) => i).sort((a, b) => (scaled[b] % total) - (scaled[a] % total));
    byRemainder.slice(0, leftover).forEach((i) => {
      pcts[i] += 1;
    });
  }
  const slice = (i: number): WorkMixSlice => ({ pct: pcts[i], count: counts[WORK_MIX_KEYS[i]] });
  return { remote: slice(0), hybrid: slice(1), onsite: slice(2), unknown: slice(3) };
}

/**
 * Load a company's detail: profile and ranks, live count and breakdowns, and the gated change and trajectory.
 * @param slug - The company slug from the route param
 * @returns The full response body, or `null` when no company has that slug (the route maps `null` to 404)
 */
export async function getCompany(slug: string): Promise<CompanyResponse | null> {
  // A board no release has read yet (no snapshot, nothing open) ranks after every counted one, as on the board.
  const baseResult = await query(
    `WITH open_counts AS (
       SELECT c.id, c.name, COUNT(l.external_id) AS open_now,
              COUNT(l.external_id) > 0 OR EXISTS (SELECT 1 FROM daily_snapshots s WHERE s.company_id = c.id) AS counted
         FROM companies c
         LEFT JOIN listings l ON l.company_id = c.id
        GROUP BY c.id
     ),
     ranked AS (
       SELECT oc.id,
              oc.open_now::int AS open_now,
              (ROW_NUMBER() OVER (ORDER BY oc.counted DESC, oc.open_now DESC, oc.name ASC, c.slug ASC))::int AS rank,
              (ROW_NUMBER() OVER (PARTITION BY c.sector_slug ORDER BY oc.counted DESC, oc.open_now DESC, oc.name ASC, c.slug ASC))::int AS sector_rank,
              (COUNT(*) OVER (PARTITION BY c.sector_slug))::int AS sector_company_count,
              (SUM(oc.open_now) OVER (PARTITION BY c.sector_slug))::int AS sector_open
         FROM open_counts oc
         JOIN companies c ON c.id = oc.id
     )
     SELECT
       c.id,
       c.name,
       s.label AS sector_label,
       c.careers_url,
       c.ats_provider,
       to_char(c.tracked_since, 'YYYY-MM-DD') AS tracked_since,
       r.rank,
       (SELECT COUNT(*)::int FROM companies) AS company_count,
       r.sector_rank,
       r.sector_company_count,
       r.sector_open,
       r.open_now,
       (SELECT COUNT(*)::int FROM daily_snapshots WHERE company_id = c.id) AS days_tracked,
       (SELECT open_count FROM daily_snapshots
          WHERE company_id = c.id AND snapshot_date <= (SELECT MAX(snapshot_date) FROM daily_snapshots) - 7
          ORDER BY snapshot_date DESC LIMIT 1) AS prior_open
     FROM companies c
     JOIN sectors s ON s.slug = c.sector_slug
     JOIN ranked r ON r.id = c.id
     WHERE c.slug = $1`,
    [slug],
  );

  if (baseResult.rows.length === 0) {
    return null;
  }
  const base = baseResult.rows[0];
  const companyId = Number(base.id);
  const open = Number(base.open_now);
  const daysTracked = Number(base.days_tracked);
  const gated = daysTracked < GATING_DAYS;

  const departmentsResult = await query(
    `SELECT COALESCE(department, 'Unknown') AS name, COUNT(*)::int AS count
       FROM listings
      WHERE company_id = $1
      GROUP BY COALESCE(department, 'Unknown')
      ORDER BY count DESC, name ASC`,
    [companyId],
  );

  const locationsResult = await query(
    `SELECT COALESCE(location, 'Unknown') AS name, COUNT(*)::int AS count
       FROM listings
      WHERE company_id = $1
      GROUP BY COALESCE(location, 'Unknown')
      ORDER BY count DESC, name ASC`,
    [companyId],
  );

  const workMixResult = await query(
    `SELECT
       COUNT(*) FILTER (WHERE remote_type = 'remote')::int  AS remote,
       COUNT(*) FILTER (WHERE remote_type = 'hybrid')::int  AS hybrid,
       COUNT(*) FILTER (WHERE remote_type = 'onsite')::int  AS onsite,
       COUNT(*) FILTER (WHERE remote_type = 'unknown')::int AS unknown
     FROM listings
     WHERE company_id = $1`,
    [companyId],
  );

  const trajectoryResult = gated
    ? null
    : await query(
        `SELECT to_char(snapshot_date, 'YYYY-MM-DD') AS date, open_count AS count
           FROM daily_snapshots
          WHERE company_id = $1 AND snapshot_date > (SELECT MAX(snapshot_date) FROM daily_snapshots) - $2::int
          ORDER BY snapshot_date ASC`,
        [companyId, TREND_WINDOW_DAYS],
      );

  const mixRow = workMixResult.rows[0];
  const remote = Number(mixRow.remote);
  const hybrid = Number(mixRow.hybrid);
  const onsite = Number(mixRow.onsite);
  const unknown = Number(mixRow.unknown);

  const trajectory: Trajectory = {
    gated,
    daysTracked,
    points: trajectoryResult
      ? trajectoryResult.rows.map((row) => ({
          date: String(row.date),
          count: Number(row.count),
        }))
      : [],
  };

  const response: CompanyResponse = {
    company: {
      name: String(base.name),
      sectorLabel: String(base.sector_label),
      rank: Number(base.rank),
      companyCount: Number(base.company_count),
      sectorRank: Number(base.sector_rank),
      sectorCompanyCount: Number(base.sector_company_count),
      sectorOpen: Number(base.sector_open),
      trackedSince: String(base.tracked_since),
      careersUrl: base.careers_url === null ? null : String(base.careers_url),
      source: toAtsSource(base.ats_provider),
    },
    open,
    delta7d: changeSince(open, toNullableInt(base.prior_open), daysTracked),
    breakdowns: {
      departments: departmentsResult.rows.map(toBreakdownEntry),
      locations: locationsResult.rows.map(toBreakdownEntry),
      workMix: toWorkMix({ remote, hybrid, onsite, unknown }),
    },
    trajectory,
  };

  return response;
}
