import crypto from 'node:crypto';
import { Router } from 'express';
import { withTenantRls } from '../lib/prismaRls.js';
import {
  generateBookingReference,
  generateOrderNumber,
  normalizeEmail,
  normalizePhone,
} from '../lib/crypto.js';
import { calculateOrderTotals } from '../lib/money.js';
import { attachOptionalUser } from '../middleware/auth.js';
import {
  requireCertifiedSwedishPos,
  requirePrivacyConsent,
  requireService,
  resolveTenant,
} from '../middleware/gates.js';
import { bookingLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  cookieConsentSchema,
  createBookingSchema,
  createOrderSchema,
  slugParamSchema,
} from '../validators/public.schemas.js';

const router = Router();

function formatPublicCafeBootstrap(cafe, galleryImages) {
  return {
    id: cafe.id,
    name: cafe.name,
    slug: cafe.slug,
    customDomain: cafe.customDomain,
    status: cafe.status,
    logoUrl: cafe.logoUrl,
    primaryColor: cafe.primaryColor,
    secondaryColor: cafe.secondaryColor,
    websiteStyle: cafe.websiteStyle,
    defaultLocale: cafe.defaultLocale,
    supportedLocales: cafe.supportedLocales,
    websiteConfig: cafe.websiteConfig,
    googlePlaceId: cafe.googlePlaceId,
    googleMapsUrl: cafe.googleMapsUrl,
    googleReviewsUrl: cafe.googleReviewsUrl,
    addressLine: cafe.addressLine,
    postalCode: cafe.postalCode,
    city: cafe.city,
    country: cafe.country,
    phone: cafe.phone,
    contactEmail: cafe.contactEmail,
    openingHours: cafe.openingHours,
    enabledServices: cafe.enabledServices,
    orgNumber: cafe.orgNumber,
    privacyPolicyVersion: cafe.privacyPolicyVersion,
    bookingRetentionDays: cafe.bookingRetentionDays,
    posIntegrationStatus: cafe.posIntegrationStatus,
    posCertifiedSkvfs: cafe.posCertifiedSkvfs,
    galleryImages,
  };
}

async function handleBootstrap(req, res, next) {
  try {
    const galleryImages = await withTenantRls(
      { role: 'PUBLIC', cafeId: req.cafe.id },
      (tx) =>
        tx.cafeGalleryImage.findMany({
          where: { cafeId: req.cafe.id, isActive: true },
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            imageUrl: true,
            captionSv: true,
            captionEn: true,
            sortOrder: true,
          },
        })
    );
    return res.json({ cafe: formatPublicCafeBootstrap(req.cafe, galleryImages) });
  } catch (err) {
    return next(err);
  }
}

function handlePrivacy(req, res) {
  const c = req.cafe;
  const defaultSv = `${c.name} (org.nr ${c.orgNumber || 'ej angivet'}) är personuppgiftsansvarig enligt EU:s dataskyddsförordning (GDPR). Vi behandlar namn, telefonnummer och eventuell e-postadress för att administrera bordsbokningar. Uppgifter raderas eller anonymiseras automatiskt efter ${c.bookingRetentionDays} dagar.`;
  const defaultEn = `${c.name} (reg. no. ${c.orgNumber || 'not specified'}) is the data controller under EU GDPR. We process your name, phone number, and optional email address solely to manage table reservations. Records are automatically anonymized after ${c.bookingRetentionDays} days.`;

  return res.json({
    cafeName: c.name,
    slug: c.slug,
    orgNumber: c.orgNumber,
    contactEmail: c.contactEmail,
    addressLine: c.addressLine,
    postalCode: c.postalCode,
    city: c.city,
    bookingRetentionDays: c.bookingRetentionDays,
    privacyPolicyVersion: c.privacyPolicyVersion,
    privacyPolicySv: c.privacyPolicySv || defaultSv,
    privacyPolicyEn: c.privacyPolicyEn || defaultEn,
  });
}

async function handleMenu(req, res, next) {
  try {
    const tableParam = req.query.table ? String(req.query.table).trim() : null;
    const qrTokenParam = req.query.t ? String(req.query.t).trim() : null;

    const data = await withTenantRls({ role: 'PUBLIC', cafeId: req.cafe.id }, async (tx) => {
      const categories = await tx.menuCategory.findMany({
        where: { cafeId: req.cafe.id, isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          items: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      });

      const activeTables = await tx.cafeTable.findMany({
        where: { cafeId: req.cafe.id, isActive: true },
        orderBy: { tableNumber: 'asc' },
        select: { id: true, tableNumber: true, label: true, capacity: true },
      });

      let table = null;
      if (qrTokenParam) {
        table = await tx.cafeTable.findFirst({
          where: { cafeId: req.cafe.id, qrToken: qrTokenParam, isActive: true },
          select: { id: true, tableNumber: true, label: true, capacity: true },
        });
      } else if (tableParam) {
        table = await tx.cafeTable.findFirst({
          where: { cafeId: req.cafe.id, tableNumber: tableParam, isActive: true },
          select: { id: true, tableNumber: true, label: true, capacity: true },
        });
      }

      return { categories, table, activeTables };
    });

    return res.json({
      cafe: {
        id: req.cafe.id,
        name: req.cafe.name,
        slug: req.cafe.slug,
        orgNumber: req.cafe.orgNumber,
        addressLine: req.cafe.addressLine,
        postalCode: req.cafe.postalCode,
        city: req.cafe.city,
        primaryColor: req.cafe.primaryColor,
        secondaryColor: req.cafe.secondaryColor,
        defaultLocale: req.cafe.defaultLocale,
        enabledServices: req.cafe.enabledServices,
        posIntegrationStatus: req.cafe.posIntegrationStatus,
        posCertifiedSkvfs: req.cafe.posCertifiedSkvfs,
      },
      table: data.table,
      tables: data.activeTables,
      categories: data.categories,
    });
  } catch (err) {
    return next(err);
  }
}

async function handleCreateBooking(req, res, next) {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      bookingDate,
      timeSlot,
      durationMinutes,
      guestCount,
      specialRequests,
    } = req.body;

    const parsedDate = new Date(`${bookingDate}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: 'INVALID_BOOKING_DATE' });
    }
    const normalizedTime = timeSlot.length === 5 ? `${timeSlot}:00` : timeSlot;
    const parsedTime = new Date(`1970-01-01T${normalizedTime}.000Z`);
    if (Number.isNaN(parsedTime.getTime())) {
      return res.status(400).json({ error: 'INVALID_TIME_SLOT' });
    }

    const bookingReference = generateBookingReference();
    const now = new Date();
    const bookingId = crypto.randomUUID();

    await withTenantRls({ role: 'PUBLIC', cafeId: req.cafe.id }, (tx) =>
      tx.tableBooking.createMany({
        data: [
          {
            id: bookingId,
            cafeId: req.cafe.id,
            bookingReference,
            customerName,
            customerPhone: normalizePhone(customerPhone),
            customerEmail: customerEmail ? normalizeEmail(customerEmail) : null,
            bookingDate: parsedDate,
            timeSlot: parsedTime,
            durationMinutes,
            guestCount,
            specialRequests: specialRequests || null,
            status: 'PENDING',
            privacyNoticeAccepted: true,
            privacyNoticeVersion: req.cafe.privacyPolicyVersion || '1.0',
            consentRecordedAt: now,
          },
        ],
      })
    );

    const booking = {
      bookingReference,
      status: 'PENDING',
      bookingDate: parsedDate,
      timeSlot: parsedTime,
      guestCount,
      privacyNoticeVersion: req.cafe.privacyPolicyVersion || '1.0',
      consentRecordedAt: now,
    };

    return res.status(201).json({ booking });
  } catch (err) {
    return next(err);
  }
}

async function handleCookieConsent(req, res, next) {
  try {
    const { consentToken, essential, analytics, marketing, policyVersion } = req.body;
    const consentId = crypto.randomUUID();
    const recordedAt = new Date();
    const effectivePolicyVersion = policyVersion || req.cafe.privacyPolicyVersion || '1.0';

    await withTenantRls({ role: 'PUBLIC', cafeId: req.cafe.id }, (tx) =>
      tx.cookieConsentLog.createMany({
        data: [
          {
            id: consentId,
            cafeId: req.cafe.id,
            consentToken,
            essential: Boolean(essential),
            analytics: Boolean(analytics),
            marketing: Boolean(marketing),
            policyVersion: effectivePolicyVersion,
            recordedAt,
          },
        ],
      })
    );

    return res.status(201).json({
      consent: {
        id: consentId,
        essential: Boolean(essential),
        analytics: Boolean(analytics),
        marketing: Boolean(marketing),
        policyVersion: effectivePolicyVersion,
        recordedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function handleCreateOrder(req, res, next) {
  try {
    const {
      tableId,
      tableNumber,
      qrToken,
      paymentMethod,
      customerName,
      customerPhone,
      customerEmail,
      items,
    } = req.body;

    const orderResult = await withTenantRls({ role: 'PUBLIC', cafeId: req.cafe.id }, async (tx) => {
      let resolvedTable = null;
      if (qrToken) {
        resolvedTable = await tx.cafeTable.findFirst({
          where: { cafeId: req.cafe.id, qrToken, isActive: true },
          select: { id: true, tableNumber: true },
        });
      } else if (tableId) {
        resolvedTable = await tx.cafeTable.findFirst({
          where: { cafeId: req.cafe.id, id: tableId, isActive: true },
          select: { id: true, tableNumber: true },
        });
      } else if (tableNumber) {
        resolvedTable = await tx.cafeTable.findFirst({
          where: { cafeId: req.cafe.id, tableNumber, isActive: true },
          select: { id: true, tableNumber: true },
        });
      }

      const itemIds = [...new Set(items.map((i) => i.menuItemId))];
      const dbItems = await tx.menuItem.findMany({
        where: {
          cafeId: req.cafe.id,
          id: { in: itemIds },
          isAvailable: true,
        },
      });

      const byId = new Map(dbItems.map((m) => [m.id, m]));
      const orderLines = [];

      for (const reqItem of items) {
        const menuItem = byId.get(reqItem.menuItemId);
        if (!menuItem) {
          const err = new Error('MENU_ITEM_UNAVAILABLE');
          err.statusCode = 400;
          throw err;
        }
        orderLines.push({
          menuItemId: menuItem.id,
          itemNameSnapshot: menuItem.nameEn || menuItem.nameSv,
          unitPriceOre: menuItem.priceOre,
          vatRateBps: menuItem.vatRateBps,
          quantity: reqItem.quantity,
          lineTotalOre: menuItem.priceOre * reqItem.quantity,
          notes: reqItem.notes || null,
        });
      }

      const totals = calculateOrderTotals(orderLines);
      const orderNumber = generateOrderNumber();

      const now = new Date();
      const orderId = crypto.randomUUID();
      const posOrderId = `${req.cafe.posProvider}-${orderNumber}`;
      const posReceiptNumber = `SE-KV-${Date.now().toString().slice(-8)}`;
      const posControlUnitId = `SKV-CU-${req.cafe.posMerchantRef || 'CERT01'}`;

      await tx.order.createMany({
        data: [
          {
            id: orderId,
            cafeId: req.cafe.id,
            tableId: resolvedTable?.id ?? null,
            orderNumber,
            customerName: customerName || null,
            customerPhone: customerPhone ? normalizePhone(customerPhone) : null,
            customerEmail: customerEmail ? normalizeEmail(customerEmail) : null,
            subtotalOre: totals.subtotalOre,
            vatTotalOre: totals.vatTotalOre,
            totalOre: totals.totalOre,
            currency: 'SEK',
            status: 'PAID',
            paymentMethod,
            posOrderId,
            posReceiptNumber,
            posControlUnitId,
            posSyncedAt: now,
          },
        ],
      });

      await tx.orderItem.createMany({
        data: orderLines.map((line) => ({
          id: crypto.randomUUID(),
          cafeId: req.cafe.id,
          orderId,
          menuItemId: line.menuItemId,
          itemNameSnapshot: line.itemNameSnapshot,
          unitPriceOre: line.unitPriceOre,
          vatRateBps: line.vatRateBps,
          quantity: line.quantity,
          lineTotalOre: line.lineTotalOre,
          notes: line.notes,
        })),
      });

      return {
        id: orderId,
        orderNumber,
        subtotalOre: totals.subtotalOre,
        vatTotalOre: totals.vatTotalOre,
        totalOre: totals.totalOre,
        currency: 'SEK',
        status: 'PAID',
        paymentMethod,
        posOrderId,
        posReceiptNumber,
        posControlUnitId,
        posSyncedAt: now,
        createdAt: now,
        tableNumber: resolvedTable?.tableNumber || null,
        customerName: customerName || null,
        customerEmail: customerEmail ? normalizeEmail(customerEmail) : null,
        items: orderLines,
        cafeBilling: {
          name: req.cafe.name,
          orgNumber: req.cafe.orgNumber || null,
          addressLine: req.cafe.addressLine || null,
          postalCode: req.cafe.postalCode || null,
          city: req.cafe.city || null,
          phone: req.cafe.phone || null,
        },
      };
    });

    return res.status(201).json({ order: orderResult });
  } catch (err) {
    return next(err);
  }
}

// GET /api/public/cafes — Directory of active cafes on the platform (no PII)
router.get('/cafes', async (_req, res, next) => {
  try {
    const cafes = await withTenantRls({ role: 'TENANT_RESOLVER' }, (tx) =>
      tx.cafe.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          customDomain: true,
          logoUrl: true,
          primaryColor: true,
          secondaryColor: true,
          websiteStyle: true,
          city: true,
          enabledServices: true,
          posIntegrationStatus: true,
          posCertifiedSkvfs: true,
        },
      })
    );
    return res.json({ cafes });
  } catch (err) {
    return next(err);
  }
});

// ---------------- CUSTOM DOMAIN (HOST HEADER) ROUTES ----------------
router.get('/by-host/bootstrap', attachOptionalUser, resolveTenant, handleBootstrap);
router.get('/by-host/privacy', attachOptionalUser, resolveTenant, handlePrivacy);
router.get(
  '/by-host/menu',
  attachOptionalUser,
  resolveTenant,
  requireService('qrMenuView'),
  handleMenu
);
router.post(
  '/by-host/bookings',
  bookingLimiter,
  attachOptionalUser,
  validate({ body: createBookingSchema }),
  resolveTenant,
  requireService('tableBooking'),
  requirePrivacyConsent,
  handleCreateBooking
);
router.post(
  '/by-host/cookie-consent',
  attachOptionalUser,
  validate({ body: cookieConsentSchema }),
  resolveTenant,
  handleCookieConsent
);
router.post(
  '/by-host/orders',
  attachOptionalUser,
  validate({ body: createOrderSchema }),
  resolveTenant,
  requireService('qrMenuOrder'),
  requireService('posPayment'),
  requireCertifiedSwedishPos,
  handleCreateOrder
);

// ---------------- PLATFORM SLUG (:slug) ROUTES ----------------
router.get(
  '/:slug/bootstrap',
  attachOptionalUser,
  validate({ params: slugParamSchema }),
  resolveTenant,
  handleBootstrap
);
router.get(
  '/:slug/privacy',
  attachOptionalUser,
  validate({ params: slugParamSchema }),
  resolveTenant,
  handlePrivacy
);
router.get(
  '/:slug/menu',
  attachOptionalUser,
  validate({ params: slugParamSchema }),
  resolveTenant,
  requireService('qrMenuView'),
  handleMenu
);
router.post(
  '/:slug/bookings',
  bookingLimiter,
  attachOptionalUser,
  validate({ params: slugParamSchema, body: createBookingSchema }),
  resolveTenant,
  requireService('tableBooking'),
  requirePrivacyConsent,
  handleCreateBooking
);
router.post(
  '/:slug/cookie-consent',
  attachOptionalUser,
  validate({ params: slugParamSchema, body: cookieConsentSchema }),
  resolveTenant,
  handleCookieConsent
);
router.post(
  '/:slug/orders',
  attachOptionalUser,
  validate({ params: slugParamSchema, body: createOrderSchema }),
  resolveTenant,
  requireService('qrMenuOrder'),
  requireService('posPayment'),
  requireCertifiedSwedishPos,
  handleCreateOrder
);

export default router;
