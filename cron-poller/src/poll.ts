import { ZodError } from 'zod';

import { adapters } from './adapters';
import { delay } from './adapters/fetchJson';
import { config } from './config';
import { loadCompanies, reconcileCompany } from './db';

import type { NormalizedListing } from './adapters';
import type { CompanyRow } from './db';

/** Small delay before each feed request past the first batch, to stay polite to upstream hosts. */
const POLITE_DELAY_MS = 250;

/** Totals recorded for a completed poll run. */
interface PollTotals {
  /** Companies whose feed was fetched, reconciled, and snapshotted successfully. */
  companiesPolled: number;
  /** Total listings across all successfully polled feeds. */
  listingsSeen: number;
  /** Companies skipped because their feed fetch failed (network / non-2xx / parse error). */
  skipped: number;
  /** Companies whose feed fetched but the reconcile transaction errored (rolled back, no snapshot). */
  errored: number;
}

/**
 * Run tasks with bounded concurrency, staggering every request past the first batch by `POLITE_DELAY_MS`.
 * @param tasks - The tasks, started in order
 * @param limit - The most tasks running at once
 * @returns Resolves once every task has finished
 */
async function runWithConcurrency(
  tasks: Array<() => Promise<void>>,
  limit: number,
): Promise<void> {
  let cursor = 0;
  const workerCount = Math.max(1, Math.min(limit, tasks.length));
  const worker = async (): Promise<void> => {
    while (cursor < tasks.length) {
      const index = cursor;
      cursor += 1;
      // Stagger every request past the initial batch to avoid bursting a host.
      if (index >= workerCount) {
        await delay(POLITE_DELAY_MS);
      }
      await tasks[index]();
    }
  };
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
}

/** Outcome of polling a single company. */
interface CompanyOutcome {
  /** Whether the feed was fetched, reconciled, and snapshotted (false only on fetch failure). */
  polled: boolean;
  /** Listings reconciled for the company; 0 when skipped. */
  listingsSeen: number;
}

/**
 * A one-line reason for a failure: a schema mismatch's first issue and count, or the message (its code or name when empty) followed by its cause.
 * @param err - Any thrown value
 * @returns The reason, for the run log
 */
function describeError(err: unknown): string {
  if (err instanceof ZodError) {
    const [issue] = err.issues;
    return `${err.issues.length} schema issue(s), first at ${issue.path.join('.') || 'the root'}: ${issue.message}`;
  }
  if (!(err instanceof Error)) return String(err);
  const message = err.message || ('code' in err ? String(err.code) : err.name);
  return 'cause' in err && err.cause !== undefined ? `${message} (${describeError(err.cause)})` : message;
}

/**
 * Fetch one company's feed and reconcile it against `listings`.
 * @param company - The company to poll
 * @returns Whether the feed was read and how many listings it held, or rejects when the reconcile fails
 */
async function pollCompany(company: CompanyRow): Promise<CompanyOutcome> {
  const adapter = adapters[company.provider];

  let listings: NormalizedListing[];
  try {
    listings = await adapter(company.atsId);
  } catch (err) {
    console.warn(
      `Skipping ${company.name} (${company.provider}): feed fetch failed: ${describeError(err)}`,
    );
    return { polled: false, listingsSeen: 0 };
  }

  await reconcileCompany(company.id, listings);

  return { polled: true, listingsSeen: listings.length };
}

/**
 * Poll every curated company with bounded concurrency, isolating each company's failure.
 * @returns The run totals, a failed feed counted as `skipped` and a failed reconcile as `errored`
 */
export async function runPoll(): Promise<PollTotals> {
  const companies = await loadCompanies();

  const totals: PollTotals = { companiesPolled: 0, listingsSeen: 0, skipped: 0, errored: 0 };

  const tasks = companies.map((company) => async (): Promise<void> => {
    try {
      const outcome = await pollCompany(company);
      if (outcome.polled) {
        totals.companiesPolled += 1;
        totals.listingsSeen += outcome.listingsSeen;
      } else {
        totals.skipped += 1;
      }
    } catch (err) {
      // A DB failure while reconciling one company is isolated and counted, not fatal.
      totals.errored += 1;
      console.error(`Poll failed for ${company.name} (${company.provider}): ${describeError(err)}`);
    }
  });

  await runWithConcurrency(tasks, config.pollConcurrency);

  return totals;
}
