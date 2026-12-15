import { withTenantRls } from '../lib/prismaRls.js';

/**
 * GDPR Storage Limitation Retention Job:
 * Anonymizes table_bookings older than each cafe's `booking_retention_days` (default 90 days)
 * and deletes expired refresh tokens.
 */
export async function runGdprRetentionCleanup() {
  const now = new Date();
  let totalBookingsAnonymized = 0;

  await withTenantRls({ role: 'SUPER_ADMIN' }, async (tx) => {
    const cafes = await tx.cafe.findMany({
      select: { id: true, bookingRetentionDays: true },
    });

    for (const cafe of cafes) {
      const cutoff = new Date(now.getTime() - cafe.bookingRetentionDays * 24 * 60 * 60 * 1000);
      const result = await tx.tableBooking.updateMany({
        where: {
          cafeId: cafe.id,
          gdprAnonymizedAt: null,
          bookingDate: { lt: cutoff },
        },
        data: {
          customerName: 'Anonymized Guest',
          customerPhone: 'ANONYMIZED',
          customerEmail: null,
          specialRequests: null,
          privacyNoticeAccepted: false,
          gdprAnonymizedAt: now,
        },
      });
      totalBookingsAnonymized += result.count;
    }

    await tx.refreshToken.deleteMany({
      where: {
        expiresAt: { lt: now },
      },
    });
  });

  return { totalBookingsAnonymized, ranAt: now.toISOString() };
}

// Allow direct CLI execution via `node src/jobs/retentionCron.js`
if (process.argv[1] && process.argv[1].endsWith('retentionCron.js')) {
  runGdprRetentionCleanup()
    .then((summary) => {
      console.log('GDPR retention cleanup finished:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('GDPR retention cleanup failed:', err);
      process.exit(1);
    });
}
