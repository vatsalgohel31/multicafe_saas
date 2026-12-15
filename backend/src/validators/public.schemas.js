import { z } from 'zod';

export const slugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid cafe slug'),
});

export const createBookingSchema = z.object({
  customerName: z.string().trim().min(2).max(150),
  customerPhone: z.string().trim().min(6).max(30),
  customerEmail: z
    .string()
    .trim()
    .email()
    .max(255)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  timeSlot: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM'),
  durationMinutes: z.number().int().min(15).max(480).default(90),
  guestCount: z.number().int().min(1).max(100),
  specialRequests: z.string().trim().max(500).optional(),
  privacyNoticeAccepted: z.boolean(),
});

export const cookieConsentSchema = z.object({
  consentToken: z.string().trim().min(8).max(64),
  essential: z.literal(true).default(true),
  analytics: z.boolean().default(false),
  marketing: z.boolean().default(false),
  policyVersion: z.string().trim().min(1).max(20).optional(),
});

export const createOrderSchema = z.object({
  tableId: z.string().uuid().optional(),
  tableNumber: z.string().trim().max(20).optional(),
  qrToken: z.string().trim().max(64).optional(),
  paymentMethod: z.enum(['SWISH', 'CARD', 'POS_TERMINAL']),
  customerName: z
    .string()
    .trim()
    .max(150)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  customerPhone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  customerEmail: z
    .string()
    .trim()
    .email()
    .max(255)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        notes: z.string().trim().max(250).optional(),
      })
    )
    .min(1)
    .max(50),
});
