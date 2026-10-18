import { Pool } from 'pg';

import { config } from './config';

/** Releases a company's trend needs before it unlocks (keep in sync with the server's and client's `GATING_DAYS`). */
const GATING_DAYS = 14;

/** Single shared connection pool; the cron is a short-lived one-shot, so `max: 1` suffices. */
const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 1,
  connectionTimeoutMillis: 5000,
  // The statement timeout ends a slow delete on the server, and the longer client-side query timeout ends one a silent
  // Postgres never answers, so a stalled database can't hang the run.
  query_timeout: 45000,
  options: '-c timezone=UTC -c statement_timeout=30000',
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err.message);
});

/**
 * Delete `daily_snapshots` rows more than `retentionDays` plus one day behind the latest release, except each company's newest such row and its newest `GATING_DAYS` rows.
 * @param retentionDays - Days of history to keep behind the latest release
 * @returns The count of rows deleted (`0` when nothing past the window can go)
 */
export async function deleteOldSnapshots(retentionDays: number): Promise<number> {
  // A company's newest row before the cutoff is the count it carries into the window until its next read, so it stays.
  // Its newest GATING_DAYS rows stay too, so a board whose feed has failed for months never drops back under the gate
  // and reads as newly added.
  const result = await pool.query(
    `WITH cutoff AS (
       SELECT MAX(snapshot_date) - ($1::int + 1) AS day FROM daily_snapshots
     )
     DELETE FROM daily_snapshots s
      USING cutoff
      WHERE s.snapshot_date < cutoff.day
        AND EXISTS (
          SELECT 1 FROM daily_snapshots newer
           WHERE newer.company_id = s.company_id
             AND newer.snapshot_date > s.snapshot_date
             AND newer.snapshot_date < cutoff.day
        )
        AND (SELECT COUNT(*) FROM daily_snapshots newer
              WHERE newer.company_id = s.company_id
                AND newer.snapshot_date > s.snapshot_date) >= $2`,
    [retentionDays, GATING_DAYS],
  );
  return result.rowCount ?? 0;
}

/**
 * Close the connection pool at process shutdown.
 * @returns Resolves once the pool has drained
 */
export async function closePool(): Promise<void> {
  await pool.end();
}
