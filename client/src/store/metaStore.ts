import { create } from 'zustand';

import { apiGet, toUserMessage } from '../lib/api';

import { META_REFRESH_MS } from '../constants/config';

import type { Meta } from '../types/meta';

/** The release stamp and Method-page facts, shared by the masthead and the Method page. */
interface MetaStore {
  meta: Meta | null;
  loading: boolean;
  /** Why loading failed while no stamp is held, or null; a failed refresh keeps the stamp already shown instead. */
  error: string | null;
  /** Fetch `GET /api/meta` unless a copy younger than `META_REFRESH_MS` is loaded or a request is in flight, so every caller shares one request. */
  load: () => Promise<void>;
}

/** The request in flight, so concurrent callers share it. */
let request: Promise<void> | null = null;
/** When the current `meta` arrived (`Date.now()`), so a tab left open picks up the next release. */
let fetchedAt = 0;

/**
 * Zustand store for `GET /api/meta`, sharing one request, refreshing a copy older than `META_REFRESH_MS`, and retrying a failed load on the next call.
 * @returns The meta payload (null until resolved), loading and error state, and the loader
 */
export const useMetaStore = create<MetaStore>((set, get) => ({
  meta: null,
  loading: true,
  error: null,

  load: () => {
    if (get().meta && Date.now() - fetchedAt < META_REFRESH_MS) return Promise.resolve();
    request ??= (async () => {
      // The stamp, or the last error, stays until the new answer lands, so the masthead never blanks mid-request.
      set({ loading: true });
      try {
        const meta = await apiGet<Meta>('/api/meta');
        fetchedAt = Date.now();
        set({ meta, loading: false, error: null });
      } catch (err) {
        set({ loading: false, error: get().meta ? null : toUserMessage(err, 'Couldn’t load the method.') });
      } finally {
        request = null;
      }
    })();
    return request;
  },
}));
