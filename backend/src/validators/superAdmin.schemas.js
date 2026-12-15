import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'URL must use http(s)')
  .optional()
  .nullable()
  .or(z.literal('').transform(() => null));

export const cafeIdParamSchema = z.object({
  cafeId: z.string().uuid(),
});

export const enabledServicesSchema = z.object({
  customWebsite: z.boolean(),
  qrMenuView: z.boolean(),
  qrMenuOrder: z.boolean(),
  tableBooking: z.boolean(),
  posPayment: z.boolean(),
});

export const createCafeSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens'),
  customDomain: z.string().trim().toLowerCase().max(255).optional().nullable(),
  status: z.enum(['DRAFT', 'ACTIVE', 'SUSPENDED']).default('DRAFT'),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#1F2937'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#D97706'),
  websiteStyle: z.enum(['STANDARD_TEMPLATE', 'CUSTOM_3D']).default('STANDARD_TEMPLATE'),
  defaultLocale: z.enum(['sv', 'en']).default('sv'),
  addressLine: z.string().trim().max(255).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  contactEmail: z.string().trim().email().max(255).optional().nullable(),
  googlePlaceId: z.string().trim().max(255).optional().nullable(),
  googleMapsUrl: safeHttpUrl,
  googleReviewsUrl: safeHttpUrl,
  orgNumber: z
    .string()
    .trim()
    .regex(/^\d{6}-\d{4}$/, 'Swedish organisationsnummer must match NNNNNN-NNNN (e.g. 559100-1122)')
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
  dpaSigned: z.boolean().default(false),
  dpaDocumentUrl: safeHttpUrl,
  bookingRetentionDays: z.number().int().min(7).max(365).default(90),
  enabledServices: enabledServicesSchema.optional(),
});

export const updateCafeSchema = createCafeSchema.partial();

export const updatePosSchema = z.object({
  posProvider: z.string().trim().min(2).max(50).nullable(),
  posIntegrationStatus: z.enum(['NONE', 'CONFIGURING', 'ACTIVE', 'REVOKED']),
  posCertifiedSkvfs: z.boolean(),
  posMerchantRef: z.string().trim().max(255).optional().nullable(),
});

export const createCafeAdminSchema = z.object({
  email: z.string().trim().email().max(255),
  fullName: z.string().trim().min(2).max(150),
  temporaryPassword: z
    .string()
    .min(10, 'Temporary password must be at least 10 characters')
    .max(200),
});
