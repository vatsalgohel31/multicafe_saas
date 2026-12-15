import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'URL must use http(s)')
  .optional()
  .nullable()
  .or(z.literal('').transform(() => null));

export const uuidParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  id: z.string().uuid(),
});

export const categoryCreateSchema = z.object({
  nameSv: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().max(120).optional().nullable(),
  descriptionSv: z.string().trim().max(1000).optional().nullable(),
  descriptionEn: z.string().trim().max(1000).optional().nullable(),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isActive: z.boolean().default(true),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const menuItemCreateSchema = z.object({
  categoryId: z.string().uuid(),
  nameSv: z.string().trim().min(1).max(150),
  nameEn: z.string().trim().max(150).optional().nullable(),
  descriptionSv: z.string().trim().max(1500).optional().nullable(),
  descriptionEn: z.string().trim().max(1500).optional().nullable(),
  priceOre: z.number().int().min(0).max(10_000_000),
  vatRateBps: z.number().int().refine((v) => [0, 600, 1200, 2500].includes(v), {
    message: 'VAT rate must be 0, 600 (6%), 1200 (12%), or 2500 (25%)',
  }),
  dietaryTags: z.array(z.string().trim().max(40)).max(15).default([]),
  allergens: z.array(z.string().trim().max(40)).max(20).default([]),
  imageUrl: safeHttpUrl,
  imagePublicId: z.string().trim().max(255).optional().nullable(),
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  posSku: z.string().trim().max(100).optional().nullable(),
});

export const menuItemUpdateSchema = menuItemCreateSchema.partial();

export const availabilitySchema = z.object({
  isAvailable: z.boolean(),
});

export const tableCreateSchema = z.object({
  tableNumber: z.string().trim().min(1).max(20),
  label: z.string().trim().max(100).optional().nullable(),
  capacity: z.number().int().min(1).max(100).default(2),
  isActive: z.boolean().default(true),
});

export const tableUpdateSchema = tableCreateSchema.partial();

export const bookingFilterQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']).optional(),
});

export const bookingStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']),
  tableId: z.string().uuid().optional().nullable(),
});

export const mediaSignSchema = z.object({
  target: z.enum(['menu', 'gallery', 'logo']),
});

export const galleryCreateSchema = z.object({
  imageUrl: z.string().trim().url(),
  cloudinaryPublicId: z.string().trim().min(1).max(255),
  captionSv: z.string().trim().max(255).optional().nullable(),
  captionEn: z.string().trim().max(255).optional().nullable(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const cafeSettingsUpdateSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  logoUrl: safeHttpUrl,
  logoPublicId: z.string().trim().max(255).optional().nullable(),
  addressLine: z.string().trim().max(255).optional().nullable(),
  postalCode: z.string().trim().max(20).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  contactEmail: z.string().trim().email().max(255).optional().nullable(),
  orgNumber: z
    .string()
    .trim()
    .regex(/^\d{6}-\d{4}$/, 'Swedish organisationsnummer must match NNNNNN-NNNN (e.g. 559100-1122)')
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
  googleMapsUrl: safeHttpUrl,
  googleReviewsUrl: safeHttpUrl,
  privacyPolicySv: z.string().trim().max(10000).optional().nullable(),
  privacyPolicyEn: z.string().trim().max(10000).optional().nullable(),
  bookingRetentionDays: z.number().int().min(7).max(365).optional(),
  websiteConfig: z.record(z.any()).optional(),
  openingHours: z.record(z.any()).optional(),
});

export const gdprIdentifierSchema = z.object({
  identifier: z.string().trim().min(3).max(255),
  notes: z.string().trim().max(500).optional(),
});

export const createStaffSchema = z.object({
  email: z.string().trim().email().max(255),
  fullName: z.string().trim().min(2).max(150),
  temporaryPassword: z.string().min(10).max(200),
  role: z.enum(['CAFE_ADMIN', 'CAFE_STAFF']).default('CAFE_STAFF'),
});

export const updateStaffSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(['CAFE_ADMIN', 'CAFE_STAFF']).optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(['PENDING_POS', 'PAID', 'PREPARING', 'SERVED', 'CANCELLED', 'REFUNDED']),
});
