import { Router } from 'express';

import { getBoard } from '../services/board';
import { readThrough } from '../services/cache';
import { withSnapshot } from '../services/db';

const router = Router();

router.get('/board', async (_req, res, next) => {
  try {
    const cached = await readThrough('board', () => withSnapshot(() => getBoard()));
    res.set('Cache-Control', cached.cacheControl).type('json').send(cached.body);
  } catch (err) {
    next(err);
  }
});

/** Board route: GET /api/board — the market lead and the ranked company table over `listings` + `daily_snapshots`. */
export { router as boardRouter };
