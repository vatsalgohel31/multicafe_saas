import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { withTenantRls } from '../lib/prismaRls.js';
import {
  generateOpaqueRefreshToken,
  getRefreshCookieOptions,
  hashRefreshToken,
  REFRESH_COOKIE_NAME,
  signAccessToken,
} from '../lib/jwt.js';
import { normalizeEmail } from '../lib/crypto.js';
import { verifyAccessJwt } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, loginSchema } from '../validators/auth.schemas.js';

const router = Router();
// Precomputed dummy bcrypt hash to prevent timing side-channels on unknown email
const DUMMY_BCRYPT_HASH = '$2a$12$CwTycUXWue0Thq9StjUM0uJ8u1S5m5f4eP8Q4sK9uL3a6Z4b2n7.y';

function formatUserResponse(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    cafeId: user.cafeId ?? null,
    mustChangePassword: Boolean(user.mustChangePassword),
    cafe: user.cafe
      ? {
          id: user.cafe.id,
          name: user.cafe.name,
          slug: user.cafe.slug,
          status: user.cafe.status,
          primaryColor: user.cafe.primaryColor,
          secondaryColor: user.cafe.secondaryColor,
          enabledServices: user.cafe.enabledServices,
          posIntegrationStatus: user.cafe.posIntegrationStatus,
          posCertifiedSkvfs: user.cafe.posCertifiedSkvfs,
        }
      : null,
  };
}

// POST /api/auth/login
router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 250) || null;

    const result = await withTenantRls({ role: 'AUTH_LOGIN' }, async (tx) => {
      const user = await tx.user.findUnique({
        where: { email },
        include: {
          cafe: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              primaryColor: true,
              secondaryColor: true,
              enabledServices: true,
              posIntegrationStatus: true,
              posCertifiedSkvfs: true,
            },
          },
        },
      });

      const hashToCheck = user ? user.passwordHash : DUMMY_BCRYPT_HASH;
      const passwordMatches = await bcrypt.compare(password, hashToCheck);

      if (!user || !user.isActive || !passwordMatches) {
        return null;
      }

      const { rawToken, tokenHash } = generateOpaqueRefreshToken();
      const expiresAt = new Date(Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000);

      await tx.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
          userAgent,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      return { user, rawToken };
    });

    if (!result) {
      return res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }

    const accessToken = signAccessToken(result.user);
    res.cookie(REFRESH_COOKIE_NAME, result.rawToken, getRefreshCookieOptions());

    return res.json({
      accessToken,
      user: formatUserResponse(result.user),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!rawCookie) {
      return res.status(401).json({ error: 'NO_REFRESH_TOKEN' });
    }

    const tokenHash = hashRefreshToken(rawCookie);
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 250) || null;
    const now = new Date();

    const outcome = await withTenantRls({ role: 'AUTH_LOGIN' }, async (tx) => {
      const existing = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: {
          user: {
            include: {
              cafe: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  status: true,
                  primaryColor: true,
                  secondaryColor: true,
                  enabledServices: true,
                  posIntegrationStatus: true,
                  posCertifiedSkvfs: true,
                },
              },
            },
          },
        },
      });

      if (!existing) {
        return { error: 'INVALID_REFRESH_TOKEN' };
      }

      // Reuse detection: previously revoked refresh token replayed -> revoke entire family
      if (existing.revokedAt) {
        await tx.refreshToken.updateMany({
          where: { userId: existing.userId, revokedAt: null },
          data: { revokedAt: now },
        });
        return { error: 'REFRESH_TOKEN_REUSE_DETECTED' };
      }

      if (existing.expiresAt <= now || !existing.user?.isActive) {
        await tx.refreshToken.update({
          where: { id: existing.id },
          data: { revokedAt: now },
        });
        return { error: 'EXPIRED_REFRESH_TOKEN' };
      }

      const { rawToken, tokenHash: nextHash } = generateOpaqueRefreshToken();
      const expiresAt = new Date(Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000);

      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: now },
      });

      await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: nextHash,
          expiresAt,
          userAgent,
        },
      });

      return { user: existing.user, rawToken };
    });

    if (outcome.error) {
      res.clearCookie(REFRESH_COOKIE_NAME, {
        path: '/api/auth',
        ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
      });
      return res.status(401).json({ error: outcome.error });
    }

    const accessToken = signAccessToken(outcome.user);
    res.cookie(REFRESH_COOKIE_NAME, outcome.rawToken, getRefreshCookieOptions());

    return res.json({
      accessToken,
      user: formatUserResponse(outcome.user),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME];
    if (rawCookie) {
      const tokenHash = hashRefreshToken(rawCookie);
      await withTenantRls({ role: 'AUTH_LOGIN' }, async (tx) => {
        await tx.refreshToken.updateMany({
          where: { tokenHash, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      });
    }
    res.clearCookie(REFRESH_COOKIE_NAME, {
      path: '/api/auth',
      ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/change-password
router.post(
  '/change-password',
  verifyAccessJwt,
  validate({ body: changePasswordSchema }),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (currentPassword === newPassword) {
        return res.status(400).json({
          error: 'PASSWORD_UNCHANGED',
          message: 'New password must be different from your current password.',
        });
      }

      const rlsRole = req.user.role;
      const rlsCafeId = req.user.cafeId ?? null;

      const updated = await withTenantRls({ role: 'AUTH_LOGIN' }, async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: req.user.id },
          include: {
            cafe: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
                primaryColor: true,
                secondaryColor: true,
                enabledServices: true,
                posIntegrationStatus: true,
                posCertifiedSkvfs: true,
              },
            },
          },
        });
        if (!user || !user.isActive) return { error: 'USER_NOT_FOUND' };

        const matches = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!matches) return { error: 'INVALID_CURRENT_PASSWORD' };

        const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
        const now = new Date();

        const nextUser = await tx.user.update({
          where: { id: user.id },
          data: { passwordHash, mustChangePassword: false },
          include: {
            cafe: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
                primaryColor: true,
                secondaryColor: true,
                enabledServices: true,
                posIntegrationStatus: true,
                posCertifiedSkvfs: true,
              },
            },
          },
        });

        // Revoke all previous refresh sessions & issue a clean new one
        await tx.refreshToken.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: now },
        });

        const { rawToken, tokenHash } = generateOpaqueRefreshToken();
        const expiresAt = new Date(Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000);
        await tx.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
            userAgent: String(req.headers['user-agent'] || '').slice(0, 250) || null,
          },
        });

        return { user: nextUser, rawToken, rlsRole, rlsCafeId };
      });

      if (updated.error === 'USER_NOT_FOUND') {
        return res.status(404).json({ error: 'USER_NOT_FOUND' });
      }
      if (updated.error === 'INVALID_CURRENT_PASSWORD') {
        return res.status(400).json({
          error: 'INVALID_CURRENT_PASSWORD',
          message: 'Current password is incorrect.',
        });
      }

      const accessToken = signAccessToken(updated.user);
      res.cookie(REFRESH_COOKIE_NAME, updated.rawToken, getRefreshCookieOptions());

      return res.json({
        accessToken,
        user: formatUserResponse(updated.user),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/auth/me
router.get('/me', verifyAccessJwt, async (req, res, next) => {
  try {
    const user = await withTenantRls({ role: 'AUTH_LOGIN' }, (tx) =>
      tx.user.findUnique({
        where: { id: req.user.id },
        include: {
          cafe: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              primaryColor: true,
              secondaryColor: true,
              enabledServices: true,
              posIntegrationStatus: true,
              posCertifiedSkvfs: true,
            },
          },
        },
      })
    );

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'UNAUTHORIZED' });
    }

    return res.json({ user: formatUserResponse(user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
