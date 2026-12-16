import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/lib/jwt.js';
import { calculateOrderTotals, splitVatFromInclusiveOre } from '../src/lib/money.js';
import { destroyTenantAsset } from '../src/lib/cloudinary.js';
import { createMockPrisma } from './helpers/mockPrisma.js';
import { invokeApp } from './helpers/invokeApp.js';

describe('Swedish Compliance: VAT/Öre Math, DPA Gate, SKVFS POS & Cloudinary Isolation', () => {
  let app;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    app = createApp();
  });

  it('computes Swedish statutory VAT (12% food, 25% standard) in integer öre accurately', () => {
    const foodSplit = splitVatFromInclusiveOre(11200, 1200);
    expect(foodSplit).toEqual({ subtotalOre: 10000, vatOre: 1200, totalOre: 11200 });

    const stdSplit = splitVatFromInclusiveOre(12500, 2500);
    expect(stdSplit).toEqual({ subtotalOre: 10000, vatOre: 2500, totalOre: 12500 });

    const totals = calculateOrderTotals([
      { unitPriceOre: 4500, vatRateBps: 1200, quantity: 2 },
      { unitPriceOre: 5000, vatRateBps: 2500, quantity: 1 },
    ]);
    expect(totals.totalOre).toBe(14000);
    expect(totals.subtotalOre + totals.vatTotalOre).toBe(totals.totalOre);
  });

  it('blocks Super Admin from activating a cafe without a signed GDPR DPA', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async () => ({
          id: '11111111-1111-4111-8111-111111111111',
          status: 'DRAFT',
          dpaSigned: false,
        }),
      },
    });

    const superToken = signAccessToken({
      id: '00000000-0000-4000-8000-000000000001',
      role: 'SUPER_ADMIN',
      cafeId: null,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'PATCH',
      url: '/api/super-admin/cafes/11111111-1111-4111-8111-111111111111',
      headers: { Authorization: `Bearer ${superToken}` },
      body: { status: 'ACTIVE' },
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('DPA_REQUIRED_FOR_ACTIVE');
  });

  it('blocks cross-tenant Cloudinary asset deletion', async () => {
    await expect(
      destroyTenantAsset('cafe-a', 'cafes/cafe-b/menu/item-1')
    ).rejects.toThrow(/Cross-tenant Cloudinary asset deletion blocked/);
  });

  it('allows Phase 2 POS-linked order creation ONLY when qrMenuOrder, posPayment, ACTIVE & SKVFS are true', async () => {
    const xyzCafeId = '22222222-2222-4222-8222-222222222222';
    const itemId = '55555555-5555-4555-8555-555555555555';

    createMockPrisma({
      cafe: {
        findUnique: async () => ({
          id: xyzCafeId,
          name: 'XYZ Cafe',
          slug: 'xyz-cafe',
          status: 'ACTIVE',
          enabledServices: {
            customWebsite: true,
            qrMenuView: true,
            qrMenuOrder: true,
            tableBooking: true,
            posPayment: true,
          },
          posProvider: 'TRIVEK_SE',
          posIntegrationStatus: 'ACTIVE',
          posCertifiedSkvfs: true,
          posMerchantRef: 'TRV-9042',
        }),
      },
      menuItem: {
        findMany: async () => [
          {
            id: itemId,
            cafeId: xyzCafeId,
            nameSv: 'Flat White',
            priceOre: 4900,
            vatRateBps: 1200,
            isAvailable: true,
          },
        ],
      },
      order: {
        createMany: async ({ data }) => ({
          count: Array.isArray(data) ? data.length : 1,
        }),
      },
      orderItem: {
        createMany: async ({ data }) => ({
          count: Array.isArray(data) ? data.length : 1,
        }),
      },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/public/xyz-cafe/orders',
      body: {
        paymentMethod: 'SWISH',
        items: [{ menuItemId: itemId, quantity: 2 }],
      },
    });

    expect(res.status).toBe(201);
    expect(res.body.order.totalOre).toBe(9800);
    expect(res.body.order.subtotalOre + res.body.order.vatTotalOre).toBe(9800);
    expect(res.body.order.posControlUnitId).toContain('SKV-CU-');
    expect(res.body.order.posReceiptNumber).toContain('SE-KV-');
  });

  it('blocks Super Admin from enabling posPayment/qrMenuOrder without an ACTIVE SKVFS POS', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async () => ({
          id: '11111111-1111-4111-8111-111111111111',
          posProvider: null,
          posIntegrationStatus: 'NONE',
          posCertifiedSkvfs: false,
        }),
      },
    });

    const superToken = signAccessToken({
      id: '00000000-0000-4000-8000-000000000001',
      role: 'SUPER_ADMIN',
      cafeId: null,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'PATCH',
      url: '/api/super-admin/cafes/11111111-1111-4111-8111-111111111111/services',
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        customWebsite: true,
        qrMenuView: true,
        qrMenuOrder: true,
        tableBooking: true,
        posPayment: true,
      },
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('SKATTEVERKET_POS_REQUIRED');
  });

  it('auto-revokes posPayment & qrMenuOrder when SKVFS POS integration is revoked', async () => {
    let updatedPayload = null;
    createMockPrisma({
      cafe: {
        findUnique: async () => ({
          id: '22222222-2222-4222-8222-222222222222',
          enabledServices: {
            customWebsite: true,
            qrMenuView: true,
            qrMenuOrder: true,
            tableBooking: true,
            posPayment: true,
          },
          posProvider: 'TRIVEK_SE',
          posIntegrationStatus: 'ACTIVE',
          posCertifiedSkvfs: true,
        }),
        update: async ({ data }) => {
          updatedPayload = data;
          return { id: '22222222-2222-4222-8222-222222222222', ...data };
        },
      },
    });

    const superToken = signAccessToken({
      id: '00000000-0000-4000-8000-000000000001',
      role: 'SUPER_ADMIN',
      cafeId: null,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'PATCH',
      url: '/api/super-admin/cafes/22222222-2222-4222-8222-222222222222/pos',
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        posProvider: 'TRIVEK_SE',
        posIntegrationStatus: 'REVOKED',
        posCertifiedSkvfs: false,
      },
    });

    expect(res.status).toBe(200);
    expect(updatedPayload.enabledServices.posPayment).toBe(false);
    expect(updatedPayload.enabledServices.qrMenuOrder).toBe(false);
  });

  it('rejects invalid Swedish organisationsnummer and returns Sweden compliance readiness report', async () => {
    createMockPrisma({
      cafe: {
        findMany: async () => [
          {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'ABC Cafe',
            slug: 'abc-cafe',
            status: 'ACTIVE',
            orgNumber: '559100-1122',
            dpaSigned: true,
            bookingRetentionDays: 90,
            contactEmail: 'hej@abccafe.se',
            enabledServices: {
              customWebsite: true,
              qrMenuView: true,
              qrMenuOrder: false,
              tableBooking: true,
              posPayment: false,
            },
            posIntegrationStatus: 'NONE',
            posCertifiedSkvfs: false,
          },
        ],
      },
    });

    const superToken = signAccessToken({
      id: '00000000-0000-4000-8000-000000000001',
      role: 'SUPER_ADMIN',
      cafeId: null,
      mustChangePassword: false,
    });

    const badOrgRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/super-admin/cafes',
      headers: { Authorization: `Bearer ${superToken}` },
      body: {
        name: 'Bad Org Cafe',
        slug: 'bad-org-cafe',
        orgNumber: '12345',
      },
    });
    expect(badOrgRes.status).toBe(400);
    expect(badOrgRes.body.error).toBe('VALIDATION_ERROR');

    const statusRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/super-admin/compliance-status',
      headers: { Authorization: `Bearer ${superToken}` },
    });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.euDataResidency).toBe(true);
    expect(statusRes.body.compliantCafes).toBe(1);
    expect(statusRes.body.reports[0].checks.skvfsMode).toBe('SAFE_MVP_VIEW_ONLY');
  });
});
