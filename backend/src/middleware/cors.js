import cors from 'cors';
import { env } from '../config/env.js';
import { withTenantRls } from '../lib/prismaRls.js';

let cachedCustomDomains = new Set();
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 60_000;

export function invalidateCorsCache() {
  cacheExpiresAt = 0;
}

async function getAllowedCustomDomains() {
  const now = Date.now();
  if (now < cacheExpiresAt) {
    return cachedCustomDomains;
  }
  try {
    const cafes = await withTenantRls({ role: 'TENANT_RESOLVER' }, (tx) =>
      tx.cafe.findMany({
        where: {
          status: 'ACTIVE',
          customDomain: { not: null },
        },
        select: { customDomain: true },
      })
    );
    cachedCustomDomains = new Set(
      cafes
        .map((c) => c.customDomain?.trim().toLowerCase())
        .filter(Boolean)
    );
    cacheExpiresAt = now + CACHE_TTL_MS;
  } catch {
    // Keep previous cache on transient DB failure
  }
  return cachedCustomDomains;
}

export function createDynamicCors() {
  const staticOrigins = new Set(
    env.frontendOrigin
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );

  return cors({
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    origin: async (origin, callback) => {
      // Allow same-origin / server-to-server / curl without Origin header
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (staticOrigins.has(normalizedOrigin)) return callback(null, true);

      try {
        const url = new URL(normalizedOrigin);
        const hostname = url.hostname.toLowerCase();
        const allowedDomains = await getAllowedCustomDomains();
        if (allowedDomains.has(hostname) && (url.protocol === 'https:' || !env.isProd)) {
          return callback(null, true);
        }
      } catch {
        // Malformed origin
      }

      return callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    },
  });
}
