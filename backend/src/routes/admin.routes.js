import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { withTenantRls } from '../lib/prismaRls.js';
import { createSignedUploadParams, destroyTenantAsset } from '../lib/cloudinary.js';
import {
  generateQrToken,
  hashSubjectIdentifier,
  normalizeEmail,
  normalizePhone,
} from '../lib/crypto.js';
import { enforcePasswordChanged, verifyAccessJwt } from '../middleware/auth.js';
import {
  requireAnyService,
  requireRole,
  requireService,
  resolveTenant,
} from '../middleware/gates.js';
import { validate } from '../middleware/validate.js';
import {
  availabilitySchema,
  bookingFilterQuerySchema,
  bookingStatusSchema,
  cafeSettingsUpdateSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  createStaffSchema,
  galleryCreateSchema,
  gdprIdentifierSchema,
  mediaSignSchema,
  menuItemCreateSchema,
  menuItemUpdateSchema,
  orderStatusSchema,
  tableCreateSchema,
  tableUpdateSchema,
  updateStaffSchema,
  uuidParamSchema,
} from '../validators/admin.schemas.js';
import { slugParamSchema } from '../validators/public.schemas.js';

const router = Router();

const validateSlugPreservingSubParams = validate({ params: slugParamSchema.passthrough() });

// All /api/admin/:slug/* routes require valid JWT, changed temporary password, Gate 1 tenant, Gate 3 role+tenant
const adminBase = [
  verifyAccessJwt,
  enforcePasswordChanged,
  validateSlugPreservingSubParams,
  resolveTenant,
  requireRole(['CAFE_ADMIN', 'CAFE_STAFF']),
];

const cafeAdminOnly = [
  verifyAccessJwt,
  enforcePasswordChanged,
  validateSlugPreservingSubParams,
  resolveTenant,
  requireRole(['CAFE_ADMIN']),
];

function buildSubjectWhere(cafeId, identifier) {
  const trimmed = String(identifier).trim();
  if (trimmed.includes('@')) {
    const normEmail = normalizeEmail(trimmed);
    return {
      cafeId,
      customerEmail: { equals: normEmail, mode: 'insensitive' },
    };
  }
  const normPhone = normalizePhone(trimmed);
  return {
    cafeId,
    OR: [{ customerPhone: normPhone }, { customerPhone: trimmed }],
  };
}

// GET /api/admin/:slug/dashboard
router.get('/:slug/dashboard', ...adminBase, async (req, res, next) => {
  try {
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setUTCDate(todayEnd.getUTCDate() + 1);

    const summary = await withTenantRls(req.rlsContext, async (tx) => {
      const [
        todayBookingsCount,
        pendingBookingsCount,
        activeMenuItemsCount,
        totalTablesCount,
        recentGdprCount,
      ] = await Promise.all([
        tx.tableBooking.count({
          where: {
            cafeId: req.cafe.id,
            bookingDate: { gte: todayStart, lt: todayEnd },
          },
        }),
        tx.tableBooking.count({
          where: { cafeId: req.cafe.id, status: 'PENDING' },
        }),
        tx.menuItem.count({
          where: { cafeId: req.cafe.id, isAvailable: true },
        }),
        tx.cafeTable.count({
          where: { cafeId: req.cafe.id, isActive: true },
        }),
        tx.gdprRequest.count({
          where: { cafeId: req.cafe.id },
        }),
      ]);

      return {
        todayBookingsCount,
        pendingBookingsCount,
        activeMenuItemsCount,
        totalTablesCount,
        recentGdprCount,
      };
    });

    return res.json({
      cafe: {
        id: req.cafe.id,
        name: req.cafe.name,
        slug: req.cafe.slug,
        status: req.cafe.status,
        customDomain: req.cafe.customDomain,
        primaryColor: req.cafe.primaryColor,
        secondaryColor: req.cafe.secondaryColor,
        logoUrl: req.cafe.logoUrl,
        websiteStyle: req.cafe.websiteStyle,
        enabledServices: req.cafe.enabledServices,
        posProvider: req.cafe.posProvider,
        posIntegrationStatus: req.cafe.posIntegrationStatus,
        posCertifiedSkvfs: req.cafe.posCertifiedSkvfs,
        dpaSigned: req.cafe.dpaSigned,
        bookingRetentionDays: req.cafe.bookingRetentionDays,
      },
      summary,
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------- MENU CATEGORIES ----------------
router.get(
  '/:slug/menu/categories',
  ...adminBase,
  requireService('qrMenuView'),
  async (req, res, next) => {
    try {
      const categories = await withTenantRls(req.rlsContext, (tx) =>
        tx.menuCategory.findMany({
          where: { cafeId: req.cafe.id },
          orderBy: { sortOrder: 'asc' },
          include: { _count: { select: { items: true } } },
        })
      );
      return res.json({ categories });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:slug/menu/categories',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ body: categoryCreateSchema }),
  async (req, res, next) => {
    try {
      const category = await withTenantRls(req.rlsContext, (tx) =>
        tx.menuCategory.create({
          data: {
            cafeId: req.cafe.id,
            nameSv: req.body.nameSv,
            nameEn: req.body.nameEn ?? null,
            descriptionSv: req.body.descriptionSv ?? null,
            descriptionEn: req.body.descriptionEn ?? null,
            sortOrder: req.body.sortOrder,
            isActive: req.body.isActive,
          },
        })
      );
      return res.status(201).json({ category });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/menu/categories/:id',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ params: uuidParamSchema, body: categoryUpdateSchema }),
  async (req, res, next) => {
    try {
      const category = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.menuCategory.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        return tx.menuCategory.update({
          where: { id: existing.id },
          data: req.body,
        });
      });
      if (!category) return res.status(404).json({ error: 'CATEGORY_NOT_FOUND' });
      return res.json({ category });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:slug/menu/categories/:id',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const deleted = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.menuCategory.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        return tx.menuCategory.delete({ where: { id: existing.id } });
      });
      if (!deleted) return res.status(404).json({ error: 'CATEGORY_NOT_FOUND' });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- MENU ITEMS ----------------
router.get(
  '/:slug/menu/items',
  ...adminBase,
  requireService('qrMenuView'),
  async (req, res, next) => {
    try {
      const items = await withTenantRls(req.rlsContext, (tx) =>
        tx.menuItem.findMany({
          where: { cafeId: req.cafe.id },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: {
            category: { select: { id: true, nameSv: true, nameEn: true } },
          },
        })
      );
      return res.json({ items });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:slug/menu/items',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ body: menuItemCreateSchema }),
  async (req, res, next) => {
    try {
      const created = await withTenantRls(req.rlsContext, async (tx) => {
        const category = await tx.menuCategory.findFirst({
          where: { id: req.body.categoryId, cafeId: req.cafe.id },
        });
        if (!category) return null;

        const item = await tx.menuItem.create({
          data: {
            cafeId: req.cafe.id,
            categoryId: category.id,
            nameSv: req.body.nameSv,
            nameEn: req.body.nameEn ?? null,
            descriptionSv: req.body.descriptionSv ?? null,
            descriptionEn: req.body.descriptionEn ?? null,
            priceOre: req.body.priceOre,
            vatRateBps: req.body.vatRateBps,
            dietaryTags: req.body.dietaryTags,
            allergens: req.body.allergens,
            imageUrl: req.body.imageUrl ?? null,
            imagePublicId: req.body.imagePublicId ?? null,
            isAvailable: req.body.isAvailable,
            sortOrder: req.body.sortOrder,
            posSku: req.body.posSku ?? null,
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'MENU_ITEM_CREATED',
            entityType: 'menu_items',
            entityId: item.id,
            metadata: { nameSv: item.nameSv, priceOre: item.priceOre },
          },
        });

        return item;
      });

      if (!created) return res.status(400).json({ error: 'INVALID_CATEGORY' });
      return res.status(201).json({ item: created });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/menu/items/:id',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ params: uuidParamSchema, body: menuItemUpdateSchema }),
  async (req, res, next) => {
    try {
      const result = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.menuItem.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return { error: 'ITEM_NOT_FOUND' };

        if (req.body.categoryId) {
          const cat = await tx.menuCategory.findFirst({
            where: { id: req.body.categoryId, cafeId: req.cafe.id },
          });
          if (!cat) return { error: 'INVALID_CATEGORY' };
        }

        const item = await tx.menuItem.update({
          where: { id: existing.id },
          data: req.body,
        });

        await tx.auditLog.create({
          data: {
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'MENU_ITEM_UPDATED',
            entityType: 'menu_items',
            entityId: item.id,
            metadata: { beforePriceOre: existing.priceOre, afterPriceOre: item.priceOre },
          },
        });

        return { item, oldPublicId: existing.imagePublicId };
      });

      if (result.error === 'ITEM_NOT_FOUND') return res.status(404).json({ error: result.error });
      if (result.error === 'INVALID_CATEGORY') return res.status(400).json({ error: result.error });

      if (
        result.oldPublicId &&
        req.body.imagePublicId &&
        result.oldPublicId !== req.body.imagePublicId
      ) {
        await destroyTenantAsset(req.cafe.id, result.oldPublicId);
      }

      return res.json({ item: result.item });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/menu/items/:id/availability',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ params: uuidParamSchema, body: availabilitySchema }),
  async (req, res, next) => {
    try {
      const item = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.menuItem.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        return tx.menuItem.update({
          where: { id: existing.id },
          data: { isAvailable: req.body.isAvailable },
        });
      });
      if (!item) return res.status(404).json({ error: 'ITEM_NOT_FOUND' });
      return res.json({ item });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:slug/menu/items/:id',
  ...adminBase,
  requireService('qrMenuView'),
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const oldPublicId = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.menuItem.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return undefined;
        await tx.menuItem.delete({ where: { id: existing.id } });
        return existing.imagePublicId || null;
      });

      if (oldPublicId === undefined) return res.status(404).json({ error: 'ITEM_NOT_FOUND' });
      if (oldPublicId) await destroyTenantAsset(req.cafe.id, oldPublicId);
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- CAFE TABLES & QR CODES ----------------
router.get(
  '/:slug/tables',
  ...adminBase,
  requireAnyService(['qrMenuView', 'tableBooking']),
  async (req, res, next) => {
    try {
      const tables = await withTenantRls(req.rlsContext, (tx) =>
        tx.cafeTable.findMany({
          where: { cafeId: req.cafe.id },
          orderBy: { tableNumber: 'asc' },
        })
      );
      return res.json({ tables });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:slug/tables',
  ...adminBase,
  requireAnyService(['qrMenuView', 'tableBooking']),
  validate({ body: tableCreateSchema }),
  async (req, res, next) => {
    try {
      const table = await withTenantRls(req.rlsContext, (tx) =>
        tx.cafeTable.create({
          data: {
            cafeId: req.cafe.id,
            tableNumber: req.body.tableNumber,
            label: req.body.label ?? null,
            capacity: req.body.capacity,
            isActive: req.body.isActive,
            qrToken: generateQrToken(),
          },
        })
      );
      return res.status(201).json({ table });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/tables/:id',
  ...adminBase,
  requireAnyService(['qrMenuView', 'tableBooking']),
  validate({ params: uuidParamSchema, body: tableUpdateSchema }),
  async (req, res, next) => {
    try {
      const table = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.cafeTable.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        return tx.cafeTable.update({
          where: { id: existing.id },
          data: req.body,
        });
      });
      if (!table) return res.status(404).json({ error: 'TABLE_NOT_FOUND' });
      return res.json({ table });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:slug/tables/:id',
  ...adminBase,
  requireAnyService(['qrMenuView', 'tableBooking']),
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const deleted = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.cafeTable.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        return tx.cafeTable.delete({ where: { id: existing.id } });
      });
      if (!deleted) return res.status(404).json({ error: 'TABLE_NOT_FOUND' });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- BOOKINGS ----------------
router.get(
  '/:slug/bookings',
  ...adminBase,
  requireService('tableBooking'),
  validate({ query: bookingFilterQuerySchema }),
  async (req, res, next) => {
    try {
      const { date, status } = req.query;
      const where = { cafeId: req.cafe.id };
      if (status) where.status = status;
      if (date) {
        const start = new Date(`${date}T00:00:00.000Z`);
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 1);
        where.bookingDate = { gte: start, lt: end };
      }

      const bookings = await withTenantRls(req.rlsContext, (tx) =>
        tx.tableBooking.findMany({
          where,
          orderBy: [{ bookingDate: 'asc' }, { timeSlot: 'asc' }],
          include: { table: { select: { id: true, tableNumber: true, label: true } } },
        })
      );
      return res.json({ bookings });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/bookings/:id/status',
  ...adminBase,
  requireService('tableBooking'),
  validate({ params: uuidParamSchema, body: bookingStatusSchema }),
  async (req, res, next) => {
    try {
      const booking = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.tableBooking.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;

        if (req.body.tableId) {
          const table = await tx.cafeTable.findFirst({
            where: { id: req.body.tableId, cafeId: req.cafe.id },
          });
          if (!table) {
            const err = new Error('INVALID_TABLE');
            err.statusCode = 400;
            throw err;
          }
        }

        const updated = await tx.tableBooking.update({
          where: { id: existing.id },
          data: {
            status: req.body.status,
            ...(req.body.tableId !== undefined ? { tableId: req.body.tableId } : {}),
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'BOOKING_STATUS_CHANGED',
            entityType: 'table_bookings',
            entityId: updated.id,
            metadata: { before: existing.status, after: updated.status },
          },
        });

        return updated;
      });

      if (!booking) return res.status(404).json({ error: 'BOOKING_NOT_FOUND' });
      return res.json({ booking });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- MEDIA SIGNING & GALLERY ----------------
router.post(
  '/:slug/media/sign',
  ...cafeAdminOnly,
  validate({ body: mediaSignSchema }),
  (req, res, next) => {
    try {
      const signed = createSignedUploadParams(req.cafe.id, req.body.target);
      return res.json(signed);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:slug/gallery', ...adminBase, async (req, res, next) => {
  try {
    const images = await withTenantRls(req.rlsContext, (tx) =>
      tx.cafeGalleryImage.findMany({
        where: { cafeId: req.cafe.id },
        orderBy: { sortOrder: 'asc' },
      })
    );
    return res.json({ images });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:slug/gallery',
  ...cafeAdminOnly,
  validate({ body: galleryCreateSchema }),
  async (req, res, next) => {
    try {
      if (!req.body.cloudinaryPublicId.startsWith(`cafes/${req.cafe.id}/`)) {
        return res.status(403).json({ error: 'INVALID_CLOUDINARY_FOLDER' });
      }
      const image = await withTenantRls(req.rlsContext, (tx) =>
        tx.cafeGalleryImage.create({
          data: {
            cafeId: req.cafe.id,
            imageUrl: req.body.imageUrl,
            cloudinaryPublicId: req.body.cloudinaryPublicId,
            captionSv: req.body.captionSv ?? null,
            captionEn: req.body.captionEn ?? null,
            sortOrder: req.body.sortOrder,
          },
        })
      );
      return res.status(201).json({ image });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:slug/gallery/:id',
  ...cafeAdminOnly,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const publicId = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.cafeGalleryImage.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        await tx.cafeGalleryImage.delete({ where: { id: existing.id } });
        return existing.cloudinaryPublicId;
      });
      if (!publicId) return res.status(404).json({ error: 'IMAGE_NOT_FOUND' });
      await destroyTenantAsset(req.cafe.id, publicId);
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- CAFE SETTINGS ----------------
router.patch(
  '/:slug/settings',
  ...cafeAdminOnly,
  validate({ body: cafeSettingsUpdateSchema }),
  async (req, res, next) => {
    try {
      const oldLogoPublicId = req.cafe.logoPublicId;
      const cafe = await withTenantRls(req.rlsContext, async (tx) => {
        const updated = await tx.cafe.update({
          where: { id: req.cafe.id },
          data: req.body,
        });
        await tx.auditLog.create({
          data: {
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'CAFE_SETTINGS_UPDATED',
            entityType: 'cafes',
            entityId: req.cafe.id,
            metadata: { updatedFields: Object.keys(req.body) },
          },
        });
        return updated;
      });

      if (
        oldLogoPublicId &&
        req.body.logoPublicId &&
        oldLogoPublicId !== req.body.logoPublicId
      ) {
        await destroyTenantAsset(req.cafe.id, oldLogoPublicId);
      }

      return res.json({ cafe });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- STAFF MANAGEMENT (CAFE_ADMIN only) ----------------
router.get('/:slug/staff', ...cafeAdminOnly, async (req, res, next) => {
  try {
    const users = await withTenantRls(req.rlsContext, (tx) =>
      tx.user.findMany({
        where: { cafeId: req.cafe.id },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          mustChangePassword: true,
          lastLoginAt: true,
          createdAt: true,
        },
      })
    );
    return res.json({ staff: users });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:slug/staff',
  ...cafeAdminOnly,
  validate({ body: createStaffSchema }),
  async (req, res, next) => {
    try {
      const email = normalizeEmail(req.body.email);
      const passwordHash = await bcrypt.hash(req.body.temporaryPassword, env.bcryptRounds);
      const user = await withTenantRls(req.rlsContext, async (tx) => {
        const created = await tx.user.create({
          data: {
            cafeId: req.cafe.id,
            email,
            fullName: req.body.fullName,
            passwordHash,
            role: req.body.role,
            isActive: true,
            mustChangePassword: true,
          },
          select: {
            id: true,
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
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'STAFF_CREATED',
            entityType: 'users',
            entityId: created.id,
            metadata: { role: created.role },
          },
        });
        return created;
      });
      return res.status(201).json({ user });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/staff/:id',
  ...cafeAdminOnly,
  validate({ params: uuidParamSchema, body: updateStaffSchema }),
  async (req, res, next) => {
    try {
      if (req.params.id === req.user.id && req.body.isActive === false) {
        return res.status(400).json({ error: 'CANNOT_DEACTIVATE_SELF' });
      }
      const user = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.user.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;
        return tx.user.update({
          where: { id: existing.id },
          data: req.body,
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            isActive: true,
            mustChangePassword: true,
          },
        });
      });
      if (!user) return res.status(404).json({ error: 'USER_NOT_FOUND' });
      return res.json({ user });
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- GDPR / IMY DSAR PANEL (CAFE_ADMIN only) ----------------
router.get('/:slug/gdpr/requests', ...cafeAdminOnly, async (req, res, next) => {
  try {
    const requests = await withTenantRls(req.rlsContext, (tx) =>
      tx.gdprRequest.findMany({
        where: { cafeId: req.cafe.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          handledBy: { select: { id: true, fullName: true, email: true } },
        },
      })
    );
    return res.json({ requests });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:slug/gdpr/search',
  ...cafeAdminOnly,
  validate({ body: gdprIdentifierSchema }),
  async (req, res, next) => {
    try {
      const subjectWhere = buildSubjectWhere(req.cafe.id, req.body.identifier);

      const data = await withTenantRls(req.rlsContext, async (tx) => {
        const [bookings, orders] = await Promise.all([
          tx.tableBooking.findMany({
            where: subjectWhere,
            orderBy: { bookingDate: 'desc' },
          }),
          tx.order.findMany({
            where: subjectWhere,
            orderBy: { createdAt: 'desc' },
            include: { items: true },
          }),
        ]);
        return { bookings, orders };
      });

      return res.json(data);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:slug/gdpr/export',
  ...cafeAdminOnly,
  validate({ body: gdprIdentifierSchema }),
  async (req, res, next) => {
    try {
      const subjectWhere = buildSubjectWhere(req.cafe.id, req.body.identifier);
      const subjectIdentifierHash = hashSubjectIdentifier(req.body.identifier);

      const bundle = await withTenantRls(req.rlsContext, async (tx) => {
        const [bookings, orders] = await Promise.all([
          tx.tableBooking.findMany({
            where: subjectWhere,
            orderBy: { bookingDate: 'desc' },
          }),
          tx.order.findMany({
            where: subjectWhere,
            orderBy: { createdAt: 'desc' },
            include: { items: true },
          }),
        ]);

        const recordsAffected = bookings.length + orders.length;
        await tx.gdprRequest.create({
          data: {
            cafeId: req.cafe.id,
            handledByUserId: req.user.id,
            requestType: 'EXPORT',
            subjectIdentifierHash,
            recordsAffected,
            status: 'COMPLETED',
            notes: req.body.notes || 'DSAR portable JSON export',
          },
        });

        return {
          exportedAt: new Date().toISOString(),
          dataController: {
            name: req.cafe.name,
            orgNumber: req.cafe.orgNumber,
            contactEmail: req.cafe.contactEmail,
          },
          recordsCount: recordsAffected,
          tableBookings: bookings,
          orders,
        };
      });

      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Disposition', `attachment; filename="gdpr-export-${dateStr}.json"`);
      return res.json(bundle);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:slug/gdpr/delete',
  ...cafeAdminOnly,
  validate({ body: gdprIdentifierSchema }),
  async (req, res, next) => {
    try {
      const subjectWhere = buildSubjectWhere(req.cafe.id, req.body.identifier);
      const subjectIdentifierHash = hashSubjectIdentifier(req.body.identifier);
      const now = new Date();

      const result = await withTenantRls(req.rlsContext, async (tx) => {
        const deletedBookings = await tx.tableBooking.deleteMany({
          where: subjectWhere,
        });

        // Anonymize orders while preserving fiscal totals & Skatteverket receipts (Bokföringslagen 7 yrs)
        const anonymizedOrders = await tx.order.updateMany({
          where: subjectWhere,
          data: {
            customerName: null,
            customerPhone: null,
            customerEmail: null,
            gdprAnonymizedAt: now,
          },
        });

        const recordsAffected = deletedBookings.count + anonymizedOrders.count;

        const gdprLog = await tx.gdprRequest.create({
          data: {
            cafeId: req.cafe.id,
            handledByUserId: req.user.id,
            requestType: 'DELETE',
            subjectIdentifierHash,
            recordsAffected,
            status: 'COMPLETED',
            notes: req.body.notes || 'DSAR erasure (bookings deleted, orders anonymized)',
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'GDPR_ERASURE_EXECUTED',
            entityType: 'gdpr_requests',
            entityId: gdprLog.id,
            metadata: {
              bookingsDeleted: deletedBookings.count,
              ordersAnonymized: anonymizedOrders.count,
            },
          },
        });

        return {
          bookingsDeleted: deletedBookings.count,
          ordersAnonymized: anonymizedOrders.count,
          recordsAffected,
          gdprRequestId: gdprLog.id,
        };
      });

      return res.json(result);
    } catch (err) {
      return next(err);
    }
  }
);

// ---------------- PHASE 2 POS ORDERS MONITOR ----------------
router.get(
  '/:slug/orders',
  ...adminBase,
  requireService('posPayment'),
  async (req, res, next) => {
    try {
      const orders = await withTenantRls(req.rlsContext, (tx) =>
        tx.order.findMany({
          where: { cafeId: req.cafe.id },
          orderBy: { createdAt: 'desc' },
          take: 100,
          include: {
            table: { select: { id: true, tableNumber: true } },
            items: true,
          },
        })
      );
      return res.json({ orders });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:slug/orders/:id/status',
  ...adminBase,
  requireService('posPayment'),
  validate({ params: uuidParamSchema, body: orderStatusSchema }),
  async (req, res, next) => {
    try {
      const order = await withTenantRls(req.rlsContext, async (tx) => {
        const existing = await tx.order.findFirst({
          where: { id: req.params.id, cafeId: req.cafe.id },
        });
        if (!existing) return null;

        const updated = await tx.order.update({
          where: { id: existing.id },
          data: { status: req.body.status },
          include: {
            table: { select: { id: true, tableNumber: true } },
            items: true,
          },
        });

        await tx.auditLog.create({
          data: {
            cafeId: req.cafe.id,
            actorUserId: req.user.id,
            action: 'ORDER_STATUS_CHANGED',
            entityType: 'orders',
            entityId: updated.id,
            metadata: { before: existing.status, after: updated.status },
          },
        });

        return updated;
      });

      if (!order) return res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      return res.json({ order });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
