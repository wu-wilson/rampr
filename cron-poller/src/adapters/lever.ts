import { z } from 'zod';

import { cleanText, inferRemoteType, mapWorkplaceType } from '../normalize';
import { fetchJson } from './fetchJson';

import type { Adapter, NormalizedListing } from './types';

/** Defensive schema for a single Lever posting (`mode=json`). */
const leverPostingSchema = z.object({
  id: z.string(),
  categories: z
    .object({
      department: z.string().nullish(),
      team: z.string().nullish(),
      location: z.string().nullish(),
    })
    .nullish(),
  workplaceType: z.string().nullish(),
});

/** Lever returns a top-level array of postings. */
const leverSchema = z.array(leverPostingSchema);

/**
 * Fetch and normalize a Lever site, preferring its native `workplaceType` for the work mix.
 * @param boardToken - The Lever site slug
 * @returns Normalized listings for the site
 */
export const leverAdapter: Adapter = async (boardToken: string): Promise<NormalizedListing[]> => {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(boardToken)}?mode=json`;
  const raw = await fetchJson(url);
  const parsed = leverSchema.parse(raw);

  return parsed.map((posting) => {
    const location = cleanText(posting.categories?.location);
    return {
      externalId: posting.id,
      department: cleanText(posting.categories?.department) ?? cleanText(posting.categories?.team),
      location,
      remoteType: inferRemoteType(mapWorkplaceType(posting.workplaceType), location),
    };
  });
};
