import { closePool } from './db';
import { runPoll } from './poll';

/** The share of boards that may fail (skipped or errored) before a run counts as failed. */
const MAX_FAILED_SHARE = 0.1;

/** How long (ms) the run waits after closing the pool before forcing its exit. */
const EXIT_GRACE_MS = 5000;

/**
 * Poll every curated company and log the run totals; exits 1 when the company list cannot be loaded, no board could be read, or more than a tenth of boards failed.
 * @returns Resolves once the pool is closed and the exit code is set
 */
async function main(): Promise<void> {
  let exitCode = 0;

  try {
    const totals = await runPoll();
    console.log(
      `Poll complete: ${totals.companiesPolled} polled, ` +
        `${totals.listingsSeen} listings seen, ${totals.skipped} skipped, ${totals.errored} errored`,
    );
    // A morning where no board was read, or many failed, is a failed release rather than a quiet success.
    const failures = totals.skipped + totals.errored;
    if (totals.companiesPolled === 0 || failures > (totals.companiesPolled + failures) * MAX_FAILED_SHARE) exitCode = 1;
  } catch (err) {
    console.error('Poll failed:', err);
    exitCode = 1;
  } finally {
    try {
      await closePool();
    } catch (err) {
      console.error('Pool close failed:', err);
    }
  }

  // Exit once the logs have flushed, or after a grace period if a pooled socket left half-closed by a silent Postgres
  // would otherwise keep the process alive.
  process.exitCode = exitCode;
  setTimeout(() => process.exit(exitCode), EXIT_GRACE_MS).unref();
}

main().catch((err) => {
  console.error('Poll crashed:', err);
  process.exit(1);
});
