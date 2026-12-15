import { verifyAccessToken } from '../lib/jwt.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function verifyAccessJwt(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing access token.' });
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      cafeId: payload.cafeId ?? null,
      mustChangePassword: Boolean(payload.mustChangePassword),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid or expired access token.' });
  }
}

/**
 * Optional authentication used prior to Gate 1 so SUPER_ADMIN can inspect DRAFT/SUSPENDED cafes.
 */
export function attachOptionalUser(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      cafeId: payload.cafeId ?? null,
      mustChangePassword: Boolean(payload.mustChangePassword),
    };
  } catch {
    // Ignore invalid optional token on public routes
  }
  return next();
}

export function enforcePasswordChanged(req, res, next) {
  if (req.user?.mustChangePassword) {
    return res.status(403).json({
      error: 'PASSWORD_CHANGE_REQUIRED',
      message: 'You must update your temporary password before accessing this resource.',
    });
  }
  return next();
}
