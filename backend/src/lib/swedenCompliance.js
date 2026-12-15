import { env } from '../config/env.js';

export const EU_APPROVED_REGIONS = new Set([
  'eu-north-1', // Stockholm
  'eu-central-1', // Frankfurt
  'eu-west-1', // Ireland
  'eu-west-3', // Paris
  'arn1', // Vercel Stockholm
  'fra1', // Vercel Frankfurt
]);

export function isEuCompliantRegion(region = env.appRegion) {
  return EU_APPROVED_REGIONS.has(String(region || '').trim().toLowerCase());
}

/**
 * Evaluates a cafe's readiness against Sweden Skatteverket (SKVFS 2021:17)
 * and GDPR / IMY requirements.
 */
export function evaluateCafeSwedenCompliance(cafe) {
  const services = cafe.enabledServices || {};
  const euDataResidency = isEuCompliantRegion(env.appRegion);
  const dpaExecuted = Boolean(cafe.dpaSigned);
  const orgNumberValid = !cafe.orgNumber || /^\d{6}-\d{4}$/.test(cafe.orgNumber);
  const retentionPolicyValid =
    Number.isInteger(cafe.bookingRetentionDays) &&
    cafe.bookingRetentionDays >= 7 &&
    cafe.bookingRetentionDays <= 365;
  const privacyNoticeConfigured = Boolean(cafe.contactEmail || cafe.privacyPolicySv);

  const inSafeMvpMode = !services.posPayment && !services.qrMenuOrder;
  const hasCertifiedPos =
    cafe.posIntegrationStatus === 'ACTIVE' &&
    cafe.posCertifiedSkvfs === true &&
    Boolean(cafe.posProvider);

  const skvfsCompliant = inSafeMvpMode || hasCertifiedPos;

  const checks = {
    euDataResidency,
    dpaExecuted,
    orgNumberValid,
    retentionPolicyValid,
    privacyNoticeConfigured,
    skvfsCompliant,
    skvfsMode: hasCertifiedPos ? 'CERTIFIED_POS_ACTIVE' : 'SAFE_MVP_VIEW_ONLY',
  };

  const allPassed =
    euDataResidency &&
    (cafe.status !== 'ACTIVE' || dpaExecuted) &&
    orgNumberValid &&
    retentionPolicyValid &&
    skvfsCompliant;

  return {
    cafeId: cafe.id,
    name: cafe.name,
    slug: cafe.slug,
    status: cafe.status,
    overallStatus: allPassed ? 'COMPLIANT' : 'ACTION_REQUIRED',
    checks,
  };
}
