import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function normalizeEmail(email) {
  if (!email) return '';
  return String(email).trim().toLowerCase();
}

/**
 * Normalize Swedish or international phone numbers into compact E.164-like form.
 * E.g. "070-123 45 67" -> "+46701234567", "+46 70 123 45 67" -> "+46701234567".
 */
export function normalizePhone(phone) {
  if (!phone) return '';
  const cleaned = String(phone).trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('00')) {
    return `+${cleaned.slice(2)}`;
  }
  if (cleaned.startsWith('0') && !cleaned.startsWith('+')) {
    return `+46${cleaned.slice(1)}`;
  }
  return cleaned;
}

/**
 * Hash a normalized email or phone using SHA-256 + GDPR_HASH_PEPPER
 * so gdpr_requests proves IMY compliance without storing raw PII.
 */
export function hashSubjectIdentifier(identifier) {
  const value = String(identifier).trim();
  const normalized = value.includes('@') ? normalizeEmail(value) : normalizePhone(value);
  return crypto
    .createHmac('sha256', env.gdprHashPepper)
    .update(normalized)
    .digest('hex');
}

export function generateBookingReference() {
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BK-${code}`;
}

export function generateOrderNumber() {
  const now = new Date();
  const datePart = now.toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ORD-${datePart}-${rand}`;
}

export function generateQrToken() {
  return crypto.randomBytes(16).toString('hex');
}
