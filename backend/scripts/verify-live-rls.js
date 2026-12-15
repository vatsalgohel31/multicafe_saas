import assert from 'node:assert/strict';
import '../src/config/env.js';
import { getPrisma, withTenantRls } from '../src/lib/prismaRls.js';

/**
 * Verifies live PostgreSQL FORCE ROW LEVEL SECURITY isolation as the non-superuser
 * runtime role (`cafe_saas_app`): authenticating as ABC Cafe and asserting 0 rows
 * are returned when querying XYZ Cafe records directly.
 */
async function main() {
  if (process.env.DEMO_MODE === 'true') {
    throw new Error('Set DEMO_MODE=false and provide PostgreSQL DATABASE_URL to verify live RLS.');
  }

  const [abcCafe, xyzCafe] = await withTenantRls({ role: 'TENANT_RESOLVER' }, (tx) =>
    Promise.all([
      tx.cafe.findUnique({ where: { slug: 'abc-cafe' } }),
      tx.cafe.findUnique({ where: { slug: 'xyz-cafe' } }),
    ])
  );

  assert(abcCafe, 'Seeded abc-cafe must exist');
  assert(xyzCafe, 'Seeded xyz-cafe must exist');

  await withTenantRls({ role: 'CAFE_ADMIN', cafeId: abcCafe.id }, async (tx) => {
    const crossMenuItems = await tx.menuItem.findMany({ where: { cafeId: xyzCafe.id } });
    const crossBookings = await tx.tableBooking.findMany({ where: { cafeId: xyzCafe.id } });
    const crossOrders = await tx.order.findMany({ where: { cafeId: xyzCafe.id } });
    const crossCafes = await tx.cafe.findMany({ where: { id: xyzCafe.id } });

    assert.equal(crossMenuItems.length, 0, 'RLS failed on menu_items');
    assert.equal(crossBookings.length, 0, 'RLS failed on table_bookings');
    assert.equal(crossOrders.length, 0, 'RLS failed on orders');
    assert.equal(crossCafes.length, 0, 'RLS failed on cafes');
  });

  console.log('Live PostgreSQL RLS isolation verified: 0 cross-tenant rows accessible.');
}

main()
  .catch((err) => {
    console.error('RLS verification failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await getPrisma().$disconnect();
  });
