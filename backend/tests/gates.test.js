import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { createDynamicCors } from '../src/middleware/cors.js';
import { signAccessToken } from '../src/lib/jwt.js';
import { createMockPrisma } from './helpers/mockPrisma.js';
import { invokeApp } from './helpers/invokeApp.js';

const ABC_CAFE_ID = '11111111-1111-4111-8111-111111111111';
const XYZ_CAFE_ID = '22222222-2222-4222-8222-222222222222';

const activeAbcCafe = {
  id: ABC_CAFE_ID,
  name: 'ABC Cafe',
  slug: 'abc-cafe',
  customDomain: 'abccafe.se',
  status: 'ACTIVE',
  primaryColor: '#1E293B',
  secondaryColor: '#B45309',
  websiteStyle: 'CUSTOM_3D',
  defaultLocale: 'sv',
  supportedLocales: ['sv', 'en'],
  websiteConfig: {},
  openingHours: {},
  enabledServices: {
    customWebsite: true,
    qrMenuView: true,
    qrMenuOrder: false,
    tableBooking: true,
    posPayment: false,
  },
  privacyPolicyVersion: '1.0',
  bookingRetentionDays: 90,
  posProvider: null,
  posIntegrationStatus: 'NONE',
  posCertifiedSkvfs: false,
};

describe('4-Gate Middleware Pipeline & Tenant Isolation', () => {
  let app;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    app = createApp();
  });

  it('Gate 1: returns 404 CAFE_NOT_FOUND for unknown slug', async () => {
    createMockPrisma({
      cafe: { findUnique: async () => null },
    });

    const res = await invokeApp(app, {
      method: 'GET',
      url: '/api/public/non-existent-cafe/bootstrap',
    });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('CAFE_NOT_FOUND');
  });

  it('Gate 1: returns 403 CAFE_INACTIVE for DRAFT cafe when public accesses it, but allows SUPER_ADMIN', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async () => ({ ...activeAbcCafe, status: 'DRAFT' }),
      },
    });

    const publicRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/public/abc-cafe/bootstrap',
    });
    expect(publicRes.status).toBe(403);
    expect(publicRes.body.error).toBe('CAFE_INACTIVE');

    const superToken = signAccessToken({
      id: '00000000-0000-4000-8000-000000000001',
      role: 'SUPER_ADMIN',
      cafeId: null,
      mustChangePassword: false,
    });

    const superRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/public/abc-cafe/bootstrap',
      headers: { Authorization: `Bearer ${superToken}` },
    });
    expect(superRes.status).toBe(200);
    expect(superRes.body.cafe.slug).toBe('abc-cafe');
  });

  it('Gate 2: returns 403 SERVICE_REVOKED when tableBooking is disabled', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async () => ({
          ...activeAbcCafe,
          enabledServices: { ...activeAbcCafe.enabledServices, tableBooking: false },
        }),
      },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/public/abc-cafe/bookings',
      body: {
        customerName: 'Anna Svensson',
        customerPhone: '0701234567',
        bookingDate: '2026-12-20',
        timeSlot: '18:00',
        guestCount: 2,
        privacyNoticeAccepted: true,
      },
    });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('SERVICE_REVOKED');
  });

  it('Gate 3: blocks ABC Cafe admin from accessing XYZ Cafe admin routes (TENANT_MISMATCH)', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async () => ({ ...activeAbcCafe, id: XYZ_CAFE_ID, slug: 'xyz-cafe' }),
      },
    });

    const abcAdminToken = signAccessToken({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'CAFE_ADMIN',
      cafeId: ABC_CAFE_ID,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'GET',
      url: '/api/admin/xyz-cafe/dashboard',
      headers: { Authorization: `Bearer ${abcAdminToken}` },
    });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('TENANT_MISMATCH');
  });

  it('Gate 3: binds PostgreSQL SET LOCAL app.current_role and app.current_cafe_id in transactions', async () => {
    const mock = createMockPrisma({
      cafe: {
        findUnique: async () => activeAbcCafe,
      },
    });

    const abcAdminToken = signAccessToken({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'CAFE_ADMIN',
      cafeId: ABC_CAFE_ID,
      mustChangePassword: false,
    });

    const res = await invokeApp(app, {
      method: 'GET',
      url: '/api/admin/abc-cafe/dashboard',
      headers: { Authorization: `Bearer ${abcAdminToken}` },
    });

    expect(res.status).toBe(200);
    expect(mock.__setConfigs.some((c) => c.values.includes('CAFE_ADMIN'))).toBe(true);
    expect(mock.__setConfigs.some((c) => c.values.includes(ABC_CAFE_ID))).toBe(true);
  });

  it('Gate 4: blocks in-app checkout with 403 SKATTEVERKET_POS_REQUIRED in Safe MVP mode', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async () => ({
          ...activeAbcCafe,
          enabledServices: {
            ...activeAbcCafe.enabledServices,
            qrMenuOrder: true,
            posPayment: true,
          },
          posIntegrationStatus: 'NONE',
          posCertifiedSkvfs: false,
        }),
      },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/public/abc-cafe/orders',
      body: {
        paymentMethod: 'SWISH',
        items: [{ menuItemId: '44444444-4444-4444-8444-444444444444', quantity: 1 }],
      },
    });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('SKATTEVERKET_POS_REQUIRED');
  });

  it('Gate 1: resolves whitelisted custom domain via x-forwarded-host on /by-host routes', async () => {
    createMockPrisma({
      cafe: {
        findUnique: async ({ where }) =>
          where.customDomain === 'abccafe.se' ? activeAbcCafe : null,
      },
    });

    const bootRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/public/by-host/bootstrap',
      headers: { 'x-forwarded-host': 'abccafe.se' },
    });
    expect(bootRes.status).toBe(200);
    expect(bootRes.body.cafe.slug).toBe('abc-cafe');

    const menuRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/public/by-host/menu',
      headers: { 'x-forwarded-host': 'abccafe.se' },
    });
    expect(menuRes.status).toBe(200);
    expect(menuRes.body.cafe.slug).toBe('abc-cafe');
  });

  it('CORS: allows configured Vercel production & scoped preview origins while rejecting unrelated origins', async () => {
    const express = (await import('express')).default;
    const corsApp = express();
    corsApp.use(createDynamicCors('https://multi-cafe-saas-system.vercel.app'));
    corsApp.get('/ping', (_req, res) => res.json({ ok: true }));
    corsApp.use((err, _req, res, _next) => res.status(403).json({ error: err.message }));

    const prodRes = await invokeApp(corsApp, {
      method: 'GET',
      url: '/ping',
      headers: { origin: 'https://multi-cafe-saas-system.vercel.app' },
    });
    expect(prodRes.status).toBe(200);
    expect(prodRes.headers['access-control-allow-origin']).toBe('https://multi-cafe-saas-system.vercel.app');

    const previewRes = await invokeApp(corsApp, {
      method: 'GET',
      url: '/ping',
      headers: { origin: 'https://multi-cafe-saas-system-l3dvm6fyq-vatsal-gohel-s-projects.vercel.app' },
    });
    expect(previewRes.status).toBe(200);
    expect(previewRes.headers['access-control-allow-origin']).toBe(
      'https://multi-cafe-saas-system-l3dvm6fyq-vatsal-gohel-s-projects.vercel.app'
    );

    const evilRes = await invokeApp(corsApp, {
      method: 'GET',
      url: '/ping',
      headers: { origin: 'https://multi-cafe-saas-system-evil.vercel.app' },
    });
    expect(evilRes.status).toBe(403);
    expect(evilRes.body.error).toBe('CORS_ORIGIN_NOT_ALLOWED');
  });
});
