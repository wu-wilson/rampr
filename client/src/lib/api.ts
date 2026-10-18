import { API_TIMEOUT_MS, API_URL } from '../constants/config';

/** An HTTP-level failure from the rampr API, carrying the response status for 404 handling. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Fetch and parse JSON from a rampr API path, throwing an `ApiError` with the status on any non-2xx response.
 * @param path - API path beginning with `/api`, e.g. `/api/meta`
 * @returns The parsed JSON body; rejects with an `AbortError` once the request outlasts `API_TIMEOUT_MS`
 */
export async function apiGet<T>(path: string): Promise<T> {
  // A controller and timer rather than `AbortSignal.timeout`, which Safari before 16 and Chrome before 103 lack.
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, { signal: controller.signal });
    if (!response.ok) {
      throw new ApiError(response.status, `Request to ${path} failed (${response.status})`);
    }
    // The API contract fixes each endpoint's JSON shape; the single cast is centralized here.
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Turn a thrown fetch or API error into a short reader-safe message, never a URL, status, or stack.
 * @param err - The value thrown by {@link apiGet} (usually an {@link ApiError}) or the fetch layer
 * @param fallback - A friendly, screen-specific default for otherwise-unclassified errors
 * @returns A user-facing message
 */
export function toUserMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.status === 503) {
      return 'Temporarily unavailable. Try again shortly.';
    }
    if (err.status === 429) {
      return 'Too many requests. Give it a moment.';
    }
    return fallback;
  }
  // A network failure rejects with a TypeError, and a request that outlasts its timeout with an AbortError.
  const unreachable = err instanceof TypeError || (err instanceof DOMException && err.name === 'AbortError');
  return unreachable ? 'Couldn’t reach Rampr. Check your connection.' : fallback;
}
