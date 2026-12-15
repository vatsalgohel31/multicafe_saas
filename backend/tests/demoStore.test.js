import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { setPrismaClientForTest } from '../src/lib/prismaRls.js';
import { createDemoPrismaClient } from '../src/lib/demoStore.js';
import { invokeApp } from './helpers/invokeApp.js';

describe('End-to-End Demo Store Flow (Public, Auth, Admin, GDPR, Super Admin)', () => {
  let app;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    setPrismaClientForTest(createDemoPrismaClient());
    app = createApp();
  });

  it('lists active cafes, serves Layer 1 bootstrap, QR menu, and creates GDPR booking', async () => {
    const cafesRes = await invokeApp(app, { method: 'GET', url: '/api/public/cafes' });
    expect(cafesRes.status).toBe(200);
    expect(cafesRes.body.cafes.length).toBe(2);

    const menuRes = await invokeApp(app, { method: 'GET', url: '/api/public/abc-cafe/menu' });
    expect(menuRes.status).toBe(200);
    expect(menuRes.body.categories.length).toBe(2);

    const bookRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/public/abc-cafe/bookings',
      body: {
        customerName: 'Nils Ekström',
        customerPhone: '070-222 33 44',
        customerEmail: 'nils@example.se',
        bookingDate: '2026-12-28',
        timeSlot: '18:00',
        guestCount: 4,
        privacyNoticeAccepted: true,
      },
    });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.bookingReference).toMatch(/^BK-/);
  });

  it('logs in as ABC Admin, checks dashboard, runs GDPR DSAR export & erasure', async () => {
    const loginRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/auth/login',
      body: { email: 'admin@abccafe.se', password: 'CafeAdmin!2026' },
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.accessToken;

    const dashRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/admin/abc-cafe/dashboard',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.summary.activeMenuItemsCount).toBe(4);

    const exportRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/admin/abc-cafe/gdpr/export',
      headers: { Authorization: `Bearer ${token}` },
      body: { identifier: 'maja@example.se' },
    });
    expect(exportRes.status).toBe(200);
    expect(exportRes.body.recordsCount).toBe(1);

    const delRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/admin/abc-cafe/gdpr/delete',
      headers: { Authorization: `Bearer ${token}` },
      body: { identifier: 'maja@example.se' },
    });
    expect(delRes.status).toBe(200);
    expect(delRes.body.bookingsDeleted).toBe(1);
  });

  it('logs in as Super Admin and inspects Sweden compliance report', async () => {
    const loginRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/auth/login',
      body: { email: 'superadmin@fikaos.se', password: 'FikaSuperAdmin!2026' },
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.accessToken;

    const compRes = await invokeApp(app, {
      method: 'GET',
      url: '/api/super-admin/compliance-status',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(compRes.status).toBe(200);
    expect(compRes.body.euDataResidency).toBe(true);
    expect(compRes.body.compliantCafes).toBe(2);
  });

  it('creates an itemized POS order at XYZ Cafe and updates order billing status as XYZ Admin', async () => {
    const orderRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/public/xyz-cafe/orders',
      body: {
        tableNumber: 'B1',
        paymentMethod: 'SWISH',
        customerName: 'Sven Bergström',
        items: [
          { menuItemId: 'e5555555-5555-4555-8555-555555555555', quantity: 1 },
          { menuItemId: 'e6666666-6666-4666-8666-666666666666', quantity: 2 },
        ],
      },
    });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.totalOre).toBe(26300);
    expect(orderRes.body.order.tableNumber).toBe('B1');
    expect(orderRes.body.order.items).toHaveLength(2);
    expect(orderRes.body.order.cafeBilling.orgNumber).toBe('559200-3344');

    const loginRes = await invokeApp(app, {
      method: 'POST',
      url: '/api/auth/login',
      body: { email: 'admin@xyzcafe.se', password: 'CafeAdmin!2026' },
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.accessToken;

    const statusRes = await invokeApp(app, {
      method: 'PATCH',
      url: `/api/admin/xyz-cafe/orders/${orderRes.body.order.id}/status`,
      headers: { Authorization: `Bearer ${token}` },
      body: { status: 'PREPARING' },
    });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.order.status).toBe('PREPARING');

    const itemAvailRes = await invokeApp(app, {
      method: 'PATCH',
      url: '/api/admin/xyz-cafe/menu/items/e6666666-6666-4666-8666-666666666666/availability',
      headers: { Authorization: `Bearer ${token}` },
      body: { isAvailable: false },
    });
    expect(itemAvailRes.status).toBe(200);
    expect(itemAvailRes.body.item.isAvailable).toBe(false);
  });
});
