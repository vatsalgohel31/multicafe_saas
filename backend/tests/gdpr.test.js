import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/lib/jwt.js';
import { hashSubjectIdentifier, normalizeEmail, normalizePhone } from '../src/lib/crypto.js';
import { createMockPrisma } from './helpers/mockPrisma.js';
import { invokeApp } from './helpers/invokeApp.js';

const ABC_CAFE_ID = '11111111-1111-4111-8111-111111111111';
const ABC_ADMIN_ID = '33333333-3333-4333-8333-333333333333';

const abcCafe = {
  id: ABC_CAFE_ID,
  name: 'ABC Cafe',
  slug: 'abc-cafe',
  status: 'ACTIVE',
  orgNumber: '559100-1122',
  contactEmail: 'hej@abccafe.se',
  privacyPolicyVersion: '1.0',
  bookingRetentionDays: 90,
  enabledServices: { customWebsite: true, qrMenuView: true, tableBooking: true },
};

describe('GDPR / IMY Compliance (Consent, DSAR Export, DSAR Erasure)', () => {
  let app;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    app = createApp();
  });

  it('normalizes Swedish phone numbers and emails consistently for DSAR hashing', () => {
    expect(normalizeEmail('  Guest@Example.SE ')).toBe('guest@example.se');
    expect(normalizePhone('070-123 45 67')).toBe('+46701234567');
    expect(hashSubjectIdentifier('070-123 45 67')).toBe(
      hashSubjectIdentifier('+46 70 123 45 67')
    );
  });

  it('rejects table booking if Integritetspolicy privacyNoticeAccepted is false', async () => {
    createMockPrisma({
      cafe: { findUnique: async () => abcCafe },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/public/abc-cafe/bookings',
      body: {
        customerName: 'Lars Holm',
        customerPhone: '0701112233',
        bookingDate: '2026-12-22',
        timeSlot: '17:30',
        guestCount: 3,
        privacyNoticeAccepted: false,
      },
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('PRIVACY_CONSENT_REQUIRED');
  });

  it('exports DSAR bundle with attachment header and hashed gdpr_requests log (no raw PII)', async () => {
    let createdGdprLog = null;
    createMockPrisma({
      cafe: { findUnique: async () => abcCafe },
      tableBooking: {
        findMany: async () => [
          { id: 'b1', customerName: 'Maja', customerEmail: 'maja@example.se' },
        ],
      },
      order: { findMany: async () => [] },
      gdprRequest: {
        create: async ({ data }) => {
          createdGdprLog = data;
          return { id: 'g1', ...data };
        },
      },
    });

    const token = signAccessToken({
      id: ABC_ADMIN_ID,
      role: 'CAFE_ADMIN',
      cafeId: ABC_CAFE_ID,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/admin/abc-cafe/gdpr/export',
      headers: { Authorization: `Bearer ${token}` },
      body: { identifier: 'Maja@Example.SE' },
    });

    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toContain('attachment; filename="gdpr-export-');
    expect(res.body.recordsCount).toBe(1);
    expect(createdGdprLog.requestType).toBe('EXPORT');
    expect(createdGdprLog.subjectIdentifierHash).toHaveLength(64);
    expect(createdGdprLog.subjectIdentifierHash).not.toContain('maja');
  });

  it('deletes booking PII and anonymizes order PII while preserving fiscal totals', async () => {
    let orderUpdateData = null;
    createMockPrisma({
      cafe: { findUnique: async () => abcCafe },
      tableBooking: { deleteMany: async () => ({ count: 2 }) },
      order: {
        updateMany: async ({ data }) => {
          orderUpdateData = data;
          return { count: 1 };
        },
      },
    });

    const token = signAccessToken({
      id: ABC_ADMIN_ID,
      role: 'CAFE_ADMIN',
      cafeId: ABC_CAFE_ID,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/admin/abc-cafe/gdpr/delete',
      headers: { Authorization: `Bearer ${token}` },
      body: { identifier: '070-999 88 77' },
    });

    expect(res.status).toBe(200);
    expect(res.body.bookingsDeleted).toBe(2);
    expect(res.body.ordersAnonymized).toBe(1);
    expect(res.body.recordsAffected).toBe(3);
    expect(orderUpdateData.customerName).toBeNull();
    expect(orderUpdateData.customerPhone).toBeNull();
    expect(orderUpdateData.customerEmail).toBeNull();
    expect(orderUpdateData.gdprAnonymizedAt).toBeInstanceOf(Date);
  });
});
