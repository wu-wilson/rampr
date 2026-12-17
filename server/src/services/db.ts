import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool } from 'pg';

import { config } from '../config';

import type { PoolClient, QueryResult } from 'pg';

/** The shared pool, which connects on first use, so the server starts whether or not Postgres is up. */
const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  connectionTimeoutMillis: 5000,
  // UTC, like the poller and the cleanup. The statement timeout ends a slow query on the server, and the longer
  // client-side query timeout ends one a silent Postgres never answers, so neither holds a request open.
  query_timeout: 15000,
  options: '-c timezone=UTC -c statement_timeout=10000',
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err.message);
});

/** The connection holding the current request's snapshot, which `query` reads through while `withSnapshot` runs. */
const snapshot = new AsyncLocalStorage<PoolClient>();

/** Postgres SQLSTATE / Node socket codes that mean the connection is gone or unusable, as opposed to a genuine query error. */
const CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN', 'EPIPE',
  '08000', '08001', '08003', '08004', '08006', '08007', '08P01',
  '57P01', '57P02', '57P03',
]);

/** SQLSTATE `query_canceled`, raised when `statement_timeout` cancels a statement: Postgres is overloaded, but the connection still works. */
const QUERY_CANCELED = '57014';

/** Error thrown by `query` and `withSnapshot` when Postgres is unreachable or unresponsive; carries a 503 + `isPublic` so the tail handler degrades gracefully instead of leaking a 500. */
export class DatabaseUnavailableError extends Error {
  readonly status = 503;
  readonly isPublic = true;
  /** The underlying failure, kept for the logs and never sent to the client. */
  readonly cause: unknown;

  constructor(cause: unknown) {
    super('Service temporarily unavailable');
    this.name = 'DatabaseUnavailableError';
    this.cause = cause;
  }
}

/**
 * Whether an error means the connection is gone or unusable (Postgres down, restarting, unresponsive, or a FATAL error), so the client must be discarded.
 * @param err - Any thrown value
 * @returns True when the connection can't be reused
 */
function isConnectionError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  if ('code' in err && typeof err.code === 'string' && CONNECTION_ERROR_CODES.has(err.code)) return true;
  // A FATAL or PANIC error ends the session whatever its code.
  if ('severity' in err && (err.severity === 'FATAL' || err.severity === 'PANIC')) return true;
  return (
    'message' in err &&
    typeof err.message === 'string' &&
    /Connection terminated|server closed the connection|ECONNREFUSED|timeout expired|timeout exceeded when trying to connect|Query read timeout/i.test(err.message)
  );
}

/**
 * Whether an error should read as the database being unavailable: a lost connection, or a statement timeout.
 * @param err - Any thrown value
 * @returns True when the request should fail with a 503
 */
function isUnavailable(err: unknown): boolean {
  return isConnectionError(err) || (typeof err === 'object' && err !== null && 'code' in err && err.code === QUERY_CANCELED);
}

/**
 * A short, log-safe description of an error.
 * @param err - Any thrown value
 * @returns Its message, or its code or name when the message is empty (a refused connection to a host with several addresses is an AggregateError with no message)
 */
export function describeError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  return err.message || ('code' in err ? String(err.code) : err.name);
}

/**
 * Probe the database once at startup and log whether it answered.
 * @returns Resolves after the probe, whether it succeeded or failed; reads return 503 until Postgres is reachable
 */
export async function probeDb(): Promise<void> {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to Postgres');
  } catch (err) {
    console.warn(`Postgres not reachable, so read endpoints return 503 until it recovers: ${describeError(err)}`);
  }
}

/**
 * Run a parameterized query, mapping an unavailable database (a lost connection or a statement timeout) to a 503 so reads degrade gracefully.
 * @param text - SQL with `$1`, `$2`, ... placeholders; never interpolate input
 * @param params - Values bound to the placeholders, in order
 * @returns The result set, each row a column map whose values the caller coerces; any other SQL error rejects as a 500
 */
export async function query(text: string, params?: unknown[]): Promise<QueryResult<Record<string, unknown>>> {
  try {
    return await (snapshot.getStore() ?? pool).query<Record<string, unknown>>(text, params);
  } catch (err) {
    throw isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
  }
}

/**
 * Run a request's reads against one read-only database snapshot, so separate queries agree even while the poller commits mid-request.
 * @param read - The reads, made through `query` as usual
 * @returns Whatever `read` resolves to
 */
export async function withSnapshot<T>(read: () => Promise<T>): Promise<T> {
  let client: PoolClient;
  try {
    client = await pool.connect();
  } catch (err) {
    throw isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
  }
  // A checked-out client has no pool listener, so a dropped connection would otherwise crash the process; the next
  // query fails instead and the request degrades to a 503.
  let broken = false;
  const handleError = (): void => {
    broken = true;
  };
  client.on('error', handleError);
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const result = await snapshot.run(client, read);
    // The transaction is read-only, so a failed COMMIT loses nothing: the result stands and only the connection goes.
    await client.query('COMMIT').catch((err: unknown) => {
      broken = true;
      console.warn(`COMMIT failed after a read-only snapshot, discarding the connection: ${describeError(err)}`);
    });
    return result;
  } catch (err) {
    // `query` has already wrapped a failure inside `read`, so judge the connection by the underlying error.
    const cause = err instanceof DatabaseUnavailableError ? err.cause : err;
    broken = broken || isConnectionError(cause);
    const failure = err instanceof DatabaseUnavailableError ? err : broken || isUnavailable(err) ? new DatabaseUnavailableError(err) : err;
    // A statement timeout leaves the connection usable, so it is rolled back and reused; a ROLLBACK that fails (say,
    // timing out on a silent Postgres) leaves it unusable, so it is discarded too.
    if (!broken) {
      await client.query('ROLLBACK').catch(() => {
        broken = true;
      });
    }
    throw failure;
  } finally {
    // A connection that failed mid-request is discarded rather than returned to the pool.
    client.off('error', handleError);
    client.release(broken);
  }
}

/**
 * Coerce a nullable numeric pg column to a number.
 * @param value - The raw column value, a number, numeric string, `null`, or absent
 * @returns The number, or `null` when the column was `null` or absent
 */
export function toNullableInt(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}
