import type { RemoteType } from './adapters/types';

/** A feed's own workplace signal (Lever's and Ashby's `workplaceType`), or null to fall back to the location. */
type NativeRemoteFlag = 'remote' | 'hybrid' | 'onsite' | null;

/**
 * Map a feed's `workplaceType` (Lever's `remote`/`hybrid`/`on-site`, Ashby's `Remote`/`Hybrid`/`OnSite`) to a native flag.
 * @param workplaceType - The raw value, or null/undefined when the feed omits it
 * @returns The flag, or null for anything else so the caller falls back to the location
 */
export function mapWorkplaceType(workplaceType: string | null | undefined): NativeRemoteFlag {
  switch ((workplaceType ?? '').trim().toLowerCase()) {
    case 'remote':
      return 'remote';
    case 'hybrid':
      return 'hybrid';
    case 'on-site':
    case 'onsite':
      return 'onsite';
    default:
      return null;
  }
}

/**
 * Classify a role's work mix: a native flag wins, else the location string, else `unknown`.
 * @param nativeFlag - The provider's native workplace signal, or null when none is given
 * @param location - The role's location string, or null when the feed omitted it
 * @returns The inferred work mix classification
 */
export function inferRemoteType(
  nativeFlag: NativeRemoteFlag,
  location: string | null,
): RemoteType {
  if (nativeFlag) {
    return nativeFlag;
  }

  const normalized = (location ?? '').trim().toLowerCase();
  if (!normalized) {
    return 'unknown';
  }
  if (normalized.includes('hybrid')) {
    return 'hybrid';
  }
  // Cloudflare labels a remote role tied to a region "Distributed".
  if (normalized.includes('remote') || normalized.includes('distributed')) {
    return 'remote';
  }
  return 'onsite';
}

/**
 * Trim a raw department, team, or location from a feed, dropping NUL characters Postgres text rejects, and coalesce a blank one to null.
 * @param raw - The raw value from a feed, or null/undefined
 * @returns The cleaned text, or null when absent or blank
 */
export function cleanText(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? '').replace(/\u0000/g, '').trim();
  return trimmed.length > 0 ? trimmed : null;
}
