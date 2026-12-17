import { config } from './config';
import { closePool, deleteOldSnapshots } from './db';

/** How long (ms) the run waits after closing the pool before forcing its exit. */
const EXIT_GRACE_MS = 5000;

/**
 * Prune `daily_snapshots` past the retention window and log the deleted count; exits 1 only on a database failure.
 * @returns Resolves once the pool is closed and the exit code is set
 */
async function main(): Promise<void> {
  let exitCode = 0;

  try {
    const deleted = await deleteOldSnapshots(config.retentionDays);
    console.log(`Cleanup complete: ${deleted} snapshot(s) deleted`);
  } catch (err) {
    console.error('Cleanup failed:', err);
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
  console.error('Cleanup crashed:', err);
  process.exit(1);
});
