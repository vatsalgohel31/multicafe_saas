import { withTenantRls } from '../lib/prismaRls.js';

/**
 * Gate 1: Tenant Resolution (Slug or Whitelisted Custom Domain)
 * Attaches req.cafe; rejects unknown (404) or non-ACTIVE (403) unless SUPER_ADMIN.
 */
export async function resolveTenant(req, res, next) {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    const host = rawHost.split(',')[0].split(':')[0].trim().toLowerCase();

    if (!slug && !host) {
      return res.status(404).json({ error: 'CAFE_NOT_FOUND' });
    }

    const cafe = await withTenantRls({ role: 'TENANT_RESOLVER' }, (tx) =>
      slug
        ? tx.cafe.findUnique({ where: { slug } })
        : tx.cafe.findUnique({ where: { customDomain: host } })
    );

    if (!cafe) {
      return res.status(404).json({ error: 'CAFE_NOT_FOUND' });
    }

    if (cafe.status !== 'ACTIVE' && req.user?.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        error: 'CAFE_INACTIVE',
        message: 'This cafe storefront is currently unavailable.',
      });
    }

    req.cafe = cafe;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Gate 2: Runtime Service Flag Check
 * Checks enabled_services JSONB; returns 403 SERVICE_REVOKED if disabled.
 */
export function requireService(flagKey) {
  return (req, res, next) => {
    const flags = req.cafe?.enabledServices || {};
    if (!flags[flagKey]) {
      return res.status(403).json({
        error: 'SERVICE_REVOKED',
        message: `Service '${flagKey}' is not enabled for this cafe.`,
      });
    }
    return next();
  };
}

/**
 * Gate 2 variant: Allows access if ANY of the listed service flags is enabled.
 */
export function requireAnyService(flagKeys = []) {
  return (req, res, next) => {
    const flags = req.cafe?.enabledServices || {};
    const allowed = flagKeys.some((key) => Boolean(flags[key]));
    if (!allowed) {
      return res.status(403).json({
        error: 'SERVICE_REVOKED',
        message: `None of the required services (${flagKeys.join(', ')}) are enabled for this cafe.`,
      });
    }
    return next();
  };
}

/**
 * Gate 3: JWT Auth + Role + Tenant Binding + RLS Context Preparation
 * Locks CAFE_ADMIN and CAFE_STAFF strictly to their assigned cafeId.
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    const auth = req.user;
    if (!auth) {
      return res.status(401).json({ error: 'UNAUTHORIZED' });
    }
    if (!allowedRoles.includes(auth.role)) {
      return res.status(403).json({ error: 'FORBIDDEN_ROLE' });
    }
    if (auth.role !== 'SUPER_ADMIN' && req.cafe && auth.cafeId !== req.cafe.id) {
      return res.status(403).json({ error: 'TENANT_MISMATCH' });
    }
    if (auth.role !== 'SUPER_ADMIN' && !auth.cafeId) {
      return res.status(403).json({ error: 'TENANT_MISMATCH' });
    }

    req.rlsContext = {
      role: auth.role,
      cafeId: auth.role === 'SUPER_ADMIN' ? (req.cafe?.id ?? null) : auth.cafeId,
    };
    return next();
  };
}

/**
 * Gate 4a: GDPR Integritetspolicy Consent Guard on Table Bookings
 */
export function requirePrivacyConsent(req, res, next) {
  if (req.body?.privacyNoticeAccepted !== true) {
    return res.status(400).json({
      error: 'PRIVACY_CONSENT_REQUIRED',
      message: 'You must accept the cafe Integritetspolicy before submitting a booking.',
    });
  }
  return next();
}

/**
 * Gate 4b: Skatteverket SKVFS 2021:17 Certified Swedish POS Guard
 * Blocks in-app Swish/card checkout unless posPayment, ACTIVE integration, and SKVFS certification are all true.
 */
export function requireCertifiedSwedishPos(req, res, next) {
  const cafe = req.cafe;
  if (
    !cafe?.enabledServices?.posPayment ||
    !cafe?.enabledServices?.qrMenuOrder ||
    cafe.posIntegrationStatus !== 'ACTIVE' ||
    cafe.posCertifiedSkvfs !== true
  ) {
    return res.status(403).json({
      error: 'SKATTEVERKET_POS_REQUIRED',
      message:
        'In-app checkout is blocked until a certified SKVFS 2021:17 Swedish POS partner is active.',
    });
  }
  return next();
}
