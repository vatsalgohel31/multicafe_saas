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

const VERCEL_TEAM_SUFFIX = '-vatsal-gohel-s-projects.vercel.app';

function buildAllowedVercelPrefixes(staticOrigins) {
  const prefixes = [];
  for (const origin of staticOrigins) {
    try {
      const url = new URL(origin);
      const host = url.hostname.toLowerCase();
      if (url.protocol === 'https:' && host.endsWith('.vercel.app')) {
        prefixes.push(host.slice(0, -'.vercel.app'.length));
      }
    } catch {
      // Ignore malformed origin entries
    }
  }
  return prefixes;
}

function isAllowedVercelPreviewOrigin(url, allowedPrefixes) {
  if (url.protocol !== 'https:' || allowedPrefixes.length === 0) return false;
  const hostname = url.hostname.toLowerCase();
  if (!hostname.endsWith(VERCEL_TEAM_SUFFIX)) return false;

  return allowedPrefixes.some((prefix) => hostname.startsWith(`${prefix}-`));
}

export function createDynamicCors(originConfig = env.frontendOrigin) {
  const staticOrigins = new Set(
    String(originConfig || '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );
  const vercelPrefixes = buildAllowedVercelPrefixes(staticOrigins);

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
        if (isAllowedVercelPreviewOrigin(url, vercelPrefixes)) {
          return callback(null, true);
        }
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
