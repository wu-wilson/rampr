import { z } from 'zod';

import { cleanText, inferRemoteType, mapWorkplaceType } from '../normalize';
import { fetchJson } from './fetchJson';

import type { Adapter, NormalizedListing } from './types';

/** Defensive schema for the Ashby job-board payload. */
const ashbySchema = z.object({
  jobs: z.array(
    z.object({
      id: z.string(),
      department: z.string().nullish(),
      team: z.string().nullish(),
      location: z.string().nullish(),
      workplaceType: z.string().nullish(),
    }),
  ),
});

/**
 * Fetch and normalize an Ashby job board, preferring its native `workplaceType` for the work mix.
 * @param boardToken - The Ashby organization slug
 * @returns Normalized listings for the board
 */
export const ashbyAdapter: Adapter = async (boardToken: string): Promise<NormalizedListing[]> => {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(boardToken)}`;
  const raw = await fetchJson(url);
  const parsed = ashbySchema.parse(raw);

  return parsed.jobs.map((job) => {
    const location = cleanText(job.location);
    return {
      externalId: job.id,
      department: cleanText(job.department) ?? cleanText(job.team),
      location,
      remoteType: inferRemoteType(mapWorkplaceType(job.workplaceType), location),
    };
  });
};
