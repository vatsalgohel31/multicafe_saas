import { PrismaClient } from '@prisma/client';
import { createDemoPrismaClient } from './demoStore.js';

let prismaInstance = null;

const VALID_ROLES = new Set([
  'SUPER_ADMIN',
  'CAFE_ADMIN',
  'CAFE_STAFF',
  'PUBLIC',
  'TENANT_RESOLVER',
  'AUTH_LOGIN',
]);

export function getPrisma() {
  if (!prismaInstance) {
    if (process.env.DEMO_MODE === 'true' && process.env.NODE_ENV !== 'test') {
      console.log('[FikaOS] Running in DEMO_MODE (in-memory seeded Swedish multi-tenant store).');
      prismaInstance = createDemoPrismaClient();
    } else {
      prismaInstance = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
      });
    }
  }
  return prismaInstance;
}

export function setPrismaClientForTest(mockPrisma) {
  prismaInstance = mockPrisma;
}

/**
 * Runs a Prisma callback inside a PostgreSQL transaction with RLS session variables bound.
 * Uses SET LOCAL (is_local = true) so it is safe with PgBouncer / transaction pooling.
 *
 * @template T
 * @param {{ role: 'SUPER_ADMIN'|'CAFE_ADMIN'|'CAFE_STAFF'|'PUBLIC'|'TENANT_RESOLVER'|'AUTH_LOGIN', cafeId?: string|null }} ctx
 * @param {(tx: import('@prisma/client').Prisma.TransactionClient) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withTenantRls(ctx, fn) {
  if (!ctx || !VALID_ROLES.has(ctx.role)) {
    throw new Error(`Invalid RLS role context: ${ctx?.role}`);
  }
  const cafeIdValue = ctx.cafeId ? String(ctx.cafeId) : '';
  return getPrisma().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_role', ${ctx.role}, true)`;
    await tx.$executeRaw`SELECT set_config('app.current_cafe_id', ${cafeIdValue}, true)`;
    return fn(tx);
  });
}
