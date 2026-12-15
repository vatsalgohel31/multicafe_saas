import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

if (env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

const ALLOWED_TARGETS = new Set(['menu', 'gallery', 'logo']);

/**
 * Generate signed upload parameters locked strictly to `cafes/${cafeId}/${target}`.
 */
export function createSignedUploadParams(cafeId, target) {
  if (!ALLOWED_TARGETS.has(target)) {
    throw new Error(`Invalid media upload target: ${target}`);
  }
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    const err = new Error('CLOUDINARY_NOT_CONFIGURED');
    err.statusCode = 503;
    throw err;
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = `cafes/${cafeId}/${target}`;
  const paramsToSign = {
    folder,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    env.cloudinary.apiSecret
  );

  return {
    timestamp,
    signature,
    apiKey: env.cloudinary.apiKey,
    cloudName: env.cloudinary.cloudName,
    folder,
  };
}

/**
 * Delete a tenant-owned Cloudinary asset safely.
 * Enforces `publicId` belongs to `cafes/${cafeId}/` before deleting.
 */
export async function destroyTenantAsset(cafeId, publicId) {
  if (!publicId) return null;
  const expectedPrefix = `cafes/${cafeId}/`;
  if (!String(publicId).startsWith(expectedPrefix)) {
    throw new Error(`Cross-tenant Cloudinary asset deletion blocked for ${publicId}`);
  }
  if (!env.cloudinary.apiSecret) return null;
  try {
    return await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn('Cloudinary cleanup warning:', err.message);
    return null;
  }
}
