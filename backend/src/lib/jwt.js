import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'fika_refresh_token';

/**
 * Sign short-lived Access JWT (kept in client memory, never localStorage).
 */
export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      cafeId: user.cafeId ?? null,
      mustChangePassword: Boolean(user.mustChangePassword),
    },
    env.jwtAccessSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtAccessTtl,
    }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret, {
    algorithms: ['HS256'],
  });
}

/**
 * Generate a 256-bit opaque refresh token + its SHA-256 hash.
 */
export function generateOpaqueRefreshToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashRefreshToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashRefreshToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function getRefreshCookieOptions() {
  const maxAgeMs = env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000;
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/auth',
    maxAge: maxAgeMs,
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
}

export function getClearRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/auth',
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
}
