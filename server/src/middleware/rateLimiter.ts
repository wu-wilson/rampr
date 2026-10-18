import rateLimit from 'express-rate-limit';

import { config } from '../config';

/** Rate limiter for the read-only /api surface: `config.readRateLimitPerHour` an hour (default 600) per IPv4 address or IPv6 /56. */
export const readLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: config.readRateLimitPerHour,
  // A provider hands each IPv6 customer a block of addresses to rotate through freely, so the whole /56 shares one count.
  ipv6Subnet: 56,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Try again later.' },
});
