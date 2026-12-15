import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { withTenantRls } from '../lib/prismaRls.js';
import { normalizeEmail } from '../lib/crypto.js';
import {
  evaluateCafeSwedenCompliance,
  isEuCompliantRegion,
} from '../lib/swedenCompliance.js';
import { enforcePasswordChanged, verifyAccessJwt } from '../middleware/auth.js';
import { invalidateCorsCache } from '../middleware/cors.js';
import { requireRole } from '../middleware/gates.js';
import { validate } from '../middleware/validate.js';
import {
  cafeIdParamSchema,
  createCafeAdminSchema,
  createCafeSchema,
  enabledServicesSchema,
  updateCafeSchema,
  updatePosSchema,
} from '../validators/superAdmin.schemas.js';

const router = Router();

const superAdminOnly = [
  verifyAccessJwt,
  enforcePasswordChanged,
  requireRole(['SUPER_ADMIN']),
];

const SAFE_MVP_SERVICES = {
  customWebsite: true,
  qrMenuView: true,
  qrMenuOrder: false,
  tableBooking: true,
  posPayment: false,
};

// GET /api/super-admin/cafes
router.get('/cafes', ...superAdminOnly, async (_req, res, next) => {
  try {
    const cafes = await withTenantRls({ role: 'SUPER_ADMIN' }, (tx) =>
      tx.cafe.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              users: true,
              menuItems: true,
              tables: true,
              tableBookings: true,
              orders: true,
            },
          },
        },
      })
    );
    return res.json({ cafes });
  } catch (err) {
    return next(err);
  }
});

// POST /api/super-admin/cafes
router.post(
  '/cafes',
  ...superAdminOnly,
  validate({ body: createCafeSchema }),
  async (req, res, next) => {
    try {
      const data = req.body;
      if (data.status === 'ACTIVE' && !data.dpaSigned) {
        return res.status(400).json({
          error: 'DPA_REQUIRED_FOR_ACTIVE',
          message: 'A signed GDPR Data Processing Agreement (DPA) is required before activating a cafe.',
        });
      }
      if (data.enabledServices?.posPayment || data.enabledServices?.qrMenuOrder) {
        return res.status(400).json({
          error: 'SKATTEVERKET_POS_REQUIRED',
          message:
            'New Swedish cafes cannot enable posPayment or qrMenuOrder until a certified SKVFS 2021:17 POS is activated.',
        });
      }

      const cafe = await withTenantRls({ role: 'SUPER_ADMIN' }, async (tx) => {
        const created = await tx.cafe.create({
          data: {
            name: data.name,
            slug: data.slug,
            customDomain: data.customDomain || null,
            status: data.status,
            primaryColor: data.primaryColor,
            secondaryColor: data.secondaryColor,
            websiteStyle: data.websiteStyle,
            defaultLocale: data.defaultLocale,
            addressLine: data.addressLine ?? null,
            postalCode: data.postalCode ?? null,
            city: data.city ?? null,
            phone: data.phone ?? null,
            contactEmail: data.contactEmail ?? null,
            googlePlaceId: data.googlePlaceId ?? null,
            googleMapsUrl: data.googleMapsUrl ?? null,
            googleReviewsUrl: data.googleReviewsUrl ?? null,
            orgNumber: data.orgNumber ?? null,
            dpaSigned: data.dpaSigned,
            dpaSignedAt: data.dpaSigned ? new Date() : null,
            dpaDocumentUrl: data.dpaDocumentUrl ?? null,
            bookingRetentionDays: data.bookingRetentionDays,
            enabledServices: data.enabledServices || SAFE_MVP_SERVICES,
            posIntegrationStatus: 'NONE',
            posCertifiedSkvfs: false,
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: created.id,
            actorUserId: req.user.id,
            action: 'CAFE_CREATED',
            entityType: 'cafes',
            entityId: created.id,
            metadata: { slug: created.slug, status: created.status, dpaSigned: created.dpaSigned },
          },
        });

        return created;
      });

      if (cafe.customDomain) invalidateCorsCache();
      return res.status(201).json({ cafe });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/super-admin/cafes/:cafeId
router.patch(
  '/cafes/:cafeId',
  ...superAdminOnly,
  validate({ params: cafeIdParamSchema, body: updateCafeSchema }),
  async (req, res, next) => {
    try {
      const result = await withTenantRls({ role: 'SUPER_ADMIN' }, async (tx) => {
        const existing = await tx.cafe.findUnique({ where: { id: req.params.cafeId } });
        if (!existing) return { error: 'CAFE_NOT_FOUND' };

        const nextDpaSigned =
          req.body.dpaSigned !== undefined ? req.body.dpaSigned : existing.dpaSigned;
        const nextStatus = req.body.status !== undefined ? req.body.status : existing.status;

        if (nextStatus === 'ACTIVE' && !nextDpaSigned) {
          return { error: 'DPA_REQUIRED_FOR_ACTIVE' };
        }

        const updateData = { ...req.body };
        if (req.body.dpaSigned === true && !existing.dpaSigned) {
          updateData.dpaSignedAt = new Date();
        } else if (req.body.dpaSigned === false) {
          updateData.dpaSignedAt = null;
        }

        const updated = await tx.cafe.update({
          where: { id: existing.id },
          data: updateData,
        });

        await tx.auditLog.create({
          data: {
            cafeId: updated.id,
            actorUserId: req.user.id,
            action:
              req.body.dpaSigned === true && !existing.dpaSigned
                ? 'DPA_CONFIRMED'
                : 'CAFE_UPDATED',
            entityType: 'cafes',
            entityId: updated.id,
            metadata: {
              updatedFields: Object.keys(req.body),
              status: updated.status,
              dpaSigned: updated.dpaSigned,
            },
          },
        });

        return { cafe: updated };
      });

      if (result.error === 'CAFE_NOT_FOUND') return res.status(404).json({ error: result.error });
      if (result.error === 'DPA_REQUIRED_FOR_ACTIVE') {
        return res.status(400).json({
          error: 'DPA_REQUIRED_FOR_ACTIVE',
          message: 'A signed GDPR Data Processing Agreement (DPA) is required before activating a cafe.',
        });
      }

      if (req.body.customDomain !== undefined || req.body.status !== undefined) {
        invalidateCorsCache();
      }
      return res.json({ cafe: result.cafe });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/super-admin/cafes/:cafeId/services
router.patch(
  '/cafes/:cafeId/services',
  ...superAdminOnly,
  validate({ params: cafeIdParamSchema, body: enabledServicesSchema }),
  async (req, res, next) => {
    try {
      const result = await withTenantRls({ role: 'SUPER_ADMIN' }, async (tx) => {
        const existing = await tx.cafe.findUnique({ where: { id: req.params.cafeId } });
        if (!existing) return { error: 'CAFE_NOT_FOUND' };

        const requestsCheckout = Boolean(req.body.posPayment || req.body.qrMenuOrder);
        const hasCertifiedPos =
          existing.posIntegrationStatus === 'ACTIVE' &&
          existing.posCertifiedSkvfs === true &&
          Boolean(existing.posProvider);

        if (requestsCheckout && !hasCertifiedPos) {
          return { error: 'SKATTEVERKET_POS_REQUIRED' };
        }

        const updated = await tx.cafe.update({
          where: { id: existing.id },
          data: { enabledServices: req.body },
        });

        await tx.auditLog.create({
          data: {
            cafeId: updated.id,
            actorUserId: req.user.id,
            action: 'SERVICE_FLAGS_UPDATED',
            entityType: 'cafes',
            entityId: updated.id,
            metadata: {
              before: existing.enabledServices,
              after: req.body,
            },
          },
        });

        return { cafe: updated };
      });

      if (result.error === 'CAFE_NOT_FOUND') return res.status(404).json({ error: result.error });
      if (result.error === 'SKATTEVERKET_POS_REQUIRED') {
        return res.status(400).json({
          error: 'SKATTEVERKET_POS_REQUIRED',
          message:
            'Cannot enable qrMenuOrder or posPayment until a certified SKVFS 2021:17 Swedish POS partner is ACTIVE.',
        });
      }
      return res.json({ cafe: result.cafe });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/super-admin/cafes/:cafeId/pos
router.patch(
  '/cafes/:cafeId/pos',
  ...superAdminOnly,
  validate({ params: cafeIdParamSchema, body: updatePosSchema }),
  async (req, res, next) => {
    try {
      const { posProvider, posIntegrationStatus, posCertifiedSkvfs, posMerchantRef } = req.body;
      if (posCertifiedSkvfs && !posProvider) {
        return res.status(400).json({
          error: 'POS_PROVIDER_REQUIRED',
          message: 'A certified Swedish POS provider identifier is required when SKVFS is enabled.',
        });
      }

      const cafe = await withTenantRls({ role: 'SUPER_ADMIN' }, async (tx) => {
        const existing = await tx.cafe.findUnique({ where: { id: req.params.cafeId } });
        if (!existing) return null;

        const posActive =
          posIntegrationStatus === 'ACTIVE' && posCertifiedSkvfs === true && Boolean(posProvider);
        const existingServices = existing.enabledServices || {};
        const nextServices = posActive
          ? existingServices
          : {
              ...existingServices,
              qrMenuOrder: false,
              posPayment: false,
            };

        const updated = await tx.cafe.update({
          where: { id: existing.id },
          data: {
            posProvider,
            posIntegrationStatus,
            posCertifiedSkvfs,
            posMerchantRef: posMerchantRef ?? null,
            enabledServices: nextServices,
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: updated.id,
            actorUserId: req.user.id,
            action: 'POS_CONFIG_UPDATED',
            entityType: 'cafes',
            entityId: updated.id,
            metadata: {
              posProvider,
              posIntegrationStatus,
              posCertifiedSkvfs,
              autoRevokedCheckoutFlags: !posActive,
            },
          },
        });

        return updated;
      });

      if (!cafe) return res.status(404).json({ error: 'CAFE_NOT_FOUND' });
      return res.json({ cafe });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/super-admin/cafes/:cafeId/admins
router.post(
  '/cafes/:cafeId/admins',
  ...superAdminOnly,
  validate({ params: cafeIdParamSchema, body: createCafeAdminSchema }),
  async (req, res, next) => {
    try {
      const email = normalizeEmail(req.body.email);
      const passwordHash = await bcrypt.hash(req.body.temporaryPassword, env.bcryptRounds);

      const user = await withTenantRls({ role: 'SUPER_ADMIN' }, async (tx) => {
        const cafe = await tx.cafe.findUnique({ where: { id: req.params.cafeId } });
        if (!cafe) return null;

        const created = await tx.user.create({
          data: {
            cafeId: cafe.id,
            email,
            fullName: req.body.fullName,
            passwordHash,
            role: 'CAFE_ADMIN',
            isActive: true,
            mustChangePassword: true,
          },
          select: {
            id: true,
            cafeId: true,
            email: true,
            fullName: true,
            role: true,
            isActive: true,
            mustChangePassword: true,
            createdAt: true,
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: cafe.id,
            actorUserId: req.user.id,
            action: 'ADMIN_CREATED',
            entityType: 'users',
            entityId: created.id,
            metadata: { email: created.email, mustChangePassword: true },
          },
        });

        return created;
      });

      if (!user) return res.status(404).json({ error: 'CAFE_NOT_FOUND' });
      return res.status(201).json({ user });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/super-admin/audit-logs
router.get('/audit-logs', ...superAdminOnly, async (req, res, next) => {
  try {
    const cafeIdFilter = req.query.cafeId ? String(req.query.cafeId) : undefined;
    const logs = await withTenantRls({ role: 'SUPER_ADMIN' }, (tx) =>
      tx.auditLog.findMany({
        where: cafeIdFilter ? { cafeId: cafeIdFilter } : undefined,
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          cafe: { select: { id: true, name: true, slug: true } },
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      })
    );
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
});

// GET /api/super-admin/compliance-status
router.get('/compliance-status', ...superAdminOnly, async (_req, res, next) => {
  try {
    const cafes = await withTenantRls({ role: 'SUPER_ADMIN' }, (tx) =>
      tx.cafe.findMany({ orderBy: { createdAt: 'desc' } })
    );
    const reports = cafes.map(evaluateCafeSwedenCompliance);
    return res.json({
      region: env.appRegion,
      euDataResidency: isEuCompliantRegion(env.appRegion),
      totalCafes: reports.length,
      compliantCafes: reports.filter((r) => r.overallStatus === 'COMPLIANT').length,
      reports,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
