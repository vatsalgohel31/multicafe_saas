import { describe, it, expect, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { hashRefreshToken, REFRESH_COOKIE_NAME, signAccessToken } from '../src/lib/jwt.js';
import { createMockPrisma } from './helpers/mockPrisma.js';
import { invokeApp } from './helpers/invokeApp.js';

describe('Authentication, Refresh Token Rotation & Reuse Detection', () => {
  let app;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    app = createApp();
  });

  it('logs in with valid bcrypt credentials, issues Access JWT + HttpOnly refresh cookie', async () => {
    const passwordHash = await bcrypt.hash('StrongPass!2026', 10);
    const mockUser = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'admin@abccafe.se',
      fullName: 'Astrid',
      passwordHash,
      role: 'CAFE_ADMIN',
      cafeId: '22222222-2222-4222-8222-222222222222',
      isActive: true,
      mustChangePassword: false,
      cafe: {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'ABC Cafe',
        slug: 'abc-cafe',
        status: 'ACTIVE',
        primaryColor: '#1E293B',
        secondaryColor: '#B45309',
        enabledServices: { qrMenuView: true },
        posIntegrationStatus: 'NONE',
        posCertifiedSkvfs: false,
      },
    };

    createMockPrisma({
      user: {
        findUnique: async () => mockUser,
        update: async () => mockUser,
      },
      refreshToken: {
        create: async ({ data }) => ({ id: 'rt-1', ...data }),
      },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/auth/login',
      body: { email: 'ADMIN@ABCCAFE.SE', password: 'StrongPass!2026' },
    });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.email).toBe('admin@abccafe.se');
    const setCookie = Array.isArray(res.headers['set-cookie'])
      ? res.headers['set-cookie'][0]
      : res.headers['set-cookie'];
    expect(setCookie).toContain(REFRESH_COOKIE_NAME);
    expect(setCookie).toContain('HttpOnly');
  });

  it('enforces mustChangePassword=true by blocking admin routes until password is changed', async () => {
    createMockPrisma();
    const tempToken = signAccessToken({
      id: '11111111-1111-4111-8111-111111111111',
      role: 'CAFE_ADMIN',
      cafeId: '22222222-2222-4222-8222-222222222222',
      mustChangePassword: true,
    });

    const res = await invokeApp(app, {
      method: 'GET',
      url: '/api/admin/abc-cafe/dashboard',
      headers: { Authorization: `Bearer ${tempToken}` },
    });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('PASSWORD_CHANGE_REQUIRED');
  });

  it('detects revoked refresh token reuse and revokes all active user refresh tokens', async () => {
    const rawToken = 'a'.repeat(64);
    const tokenHash = hashRefreshToken(rawToken);
    let updateManyArgs = null;

    createMockPrisma({
      refreshToken: {
        findUnique: async () => ({
          id: 'rt-old',
          userId: 'user-1',
          tokenHash,
          revokedAt: new Date('2026-12-01T10:00:00Z'),
          expiresAt: new Date(Date.now() + 86400_000),
          user: { id: 'user-1', isActive: true, role: 'CAFE_ADMIN' },
        }),
        updateMany: async (args) => {
          updateManyArgs = args;
          return { count: 2 };
        },
      },
    });

    const res = await invokeApp(app, {
      method: 'POST',
      url: '/api/auth/refresh',
      cookies: [`${REFRESH_COOKIE_NAME}=${rawToken}`],
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('REFRESH_TOKEN_REUSE_DETECTED');
    expect(updateManyArgs?.where).toEqual({ userId: 'user-1', revokedAt: null });
  });
});
