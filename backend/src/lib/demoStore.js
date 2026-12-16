import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

function uuid() {
  return crypto.randomUUID();
}

function clone(obj) {
  return structuredClone(obj);
}

function pickFields(row, select) {
  if (!row || !select) return clone(row);
  const out = {};
  for (const [key, enabled] of Object.entries(select)) {
    if (enabled && key in row) out[key] = clone(row[key]);
  }
  return out;
}

function matchDateValue(actual, filter) {
  if (!filter) return true;
  const ts = actual instanceof Date ? actual.getTime() : new Date(actual).getTime();
  if (typeof filter === 'object' && !(filter instanceof Date)) {
    if (filter.gte && ts < new Date(filter.gte).getTime()) return false;
    if (filter.lt && ts >= new Date(filter.lt).getTime()) return false;
    if (filter.lte && ts > new Date(filter.lte).getTime()) return false;
    if (filter.gt && ts <= new Date(filter.gt).getTime()) return false;
    return true;
  }
  return ts === new Date(filter).getTime();
}

function matchStringOrFilter(val, cond) {
  if (cond === undefined) return true;
  if (cond && typeof cond === 'object' && 'equals' in cond) {
    if (val == null) return false;
    if (cond.mode === 'insensitive') {
      return String(val).toLowerCase() === String(cond.equals).toLowerCase();
    }
    return val === cond.equals;
  }
  if (cond && typeof cond === 'object' && 'not' in cond) {
    return val !== cond.not;
  }
  return val === cond;
}

function matchSubjectWhere(row, where) {
  if (!where) return true;
  if (where.cafeId && row.cafeId !== where.cafeId) return false;
  if (where.status && row.status !== where.status) return false;
  if (where.gdprAnonymizedAt !== undefined) {
    if (where.gdprAnonymizedAt === null && row.gdprAnonymizedAt !== null) return false;
  }
  if (where.bookingDate && !matchDateValue(row.bookingDate, where.bookingDate)) return false;
  if (where.customerEmail && !matchStringOrFilter(row.customerEmail, where.customerEmail)) {
    return false;
  }
  if (where.OR && Array.isArray(where.OR)) {
    const anyMatch = where.OR.some((clause) => matchSubjectWhere(row, clause));
    if (!anyMatch) return false;
  }
  if (where.customerPhone && row.customerPhone !== where.customerPhone) return false;
  return true;
}

function sortRows(rows, orderBy) {
  if (!orderBy) return rows;
  const clauses = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const clause of clauses) {
      const [field, dir] = Object.entries(clause)[0];
      const av = a[field] instanceof Date ? a[field].getTime() : a[field];
      const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
      if (av === bv) continue;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = av < bv ? -1 : 1;
      return dir === 'desc' ? -cmp : cmp;
    }
    return 0;
  });
}

function makeGallerySvgDataUrl(title, bgStart, bgEnd) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="400" cy="260" r="110" fill="rgba(255,255,255,0.12)"/><text x="400" y="275" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="34" font-weight="bold">${title}</text><text x="400" y="325" text-anchor="middle" fill="rgba(255,255,255,0.8)" font-family="sans-serif" font-size="18">Stockholm Specialty Roastery &amp; Bakery</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createDemoPrismaClient() {
  const now = new Date();
  const abcId = '11111111-1111-4111-8111-111111111111';
  const xyzId = '22222222-2222-4222-8222-222222222222';
  const superUserId = '00000000-0000-4000-8000-000000000001';
  const abcAdminId = '33333333-3333-4333-8333-333333333333';
  const abcStaffId = '44444444-4444-4444-8444-444444444444';
  const xyzAdminId = '55555555-5555-4555-8555-555555555555';

  // Fast bcrypt hashes (rounds=10 for instant startup while exercising real bcrypt.compare)
  const superHash = bcrypt.hashSync(
    process.env.SEED_SUPER_ADMIN_PASSWORD || 'FikaSuperAdmin!2026',
    10
  );
  const adminHash = bcrypt.hashSync(
    process.env.SEED_CAFE_ADMIN_PASSWORD || 'CafeAdmin!2026',
    10
  );
  const staffHash = bcrypt.hashSync(
    process.env.SEED_CAFE_STAFF_PASSWORD || 'CafeStaff!2026',
    10
  );

  const catFikaId = 'c1111111-1111-4111-8111-111111111111';
  const catCoffeeId = 'c2222222-2222-4222-8222-222222222222';
  const catXyzId = 'c3333333-3333-4333-8333-333333333333';

  const t1Id = 'd1111111-1111-4111-8111-111111111111';
  const t2Id = 'd2222222-2222-4222-8222-222222222222';
  const t3Id = 'd3333333-3333-4333-8333-333333333333';
  const t4Id = 'd4444444-4444-4444-8444-444444444444';
  const b1Id = 'd5555555-5555-4555-8555-555555555555';

  const db = {
    cafes: [
      {
        id: abcId,
        name: 'ABC Cafe',
        slug: 'abc-cafe',
        customDomain: null,
        status: 'ACTIVE',
        logoUrl: null,
        logoPublicId: null,
        primaryColor: '#1E293B',
        secondaryColor: '#B45309',
        websiteStyle: 'CUSTOM_3D',
        defaultLocale: 'sv',
        supportedLocales: ['sv', 'en'],
        websiteConfig: {
          hero: {
            headlineSv: 'Hantverkskaffe & Fika i Hjärtat av Stockholm',
            headlineEn: 'Artisan Coffee & Fika in the Heart of Stockholm',
            subheadSv: 'Nyrostade bönor, surdegsbullar och en varm nordisk atmosfär.',
            subheadEn:
              'Freshly roasted single-origin beans, sourdough buns, and warm Nordic hospitality.',
          },
          story: {
            sv: 'Sedan 2019 har ABC Cafe rostat specialkaffe och bakat ekologiska kanelbullar varje morgon på Drottninggatan.',
            en: 'Since 2019, ABC Cafe has roasted specialty coffee and baked organic cinnamon buns every morning on Drottninggatan.',
          },
          socialLinks: { instagram: 'https://instagram.com/abccafe.se', facebook: '' },
          theme3d: { enabled: true, scenePreset: 'espresso-bar-warm' },
        },
        googlePlaceId: null,
        googleMapsUrl: 'https://maps.google.com/?q=Drottninggatan+42+Stockholm',
        googleReviewsUrl: 'https://search.google.com/local/writereview',
        addressLine: 'Drottninggatan 42',
        postalCode: '111 21',
        city: 'Stockholm',
        country: 'SE',
        phone: '+46 8 555 0101',
        contactEmail: 'hej@abccafe.se',
        openingHours: {
          timezone: 'Europe/Stockholm',
          weekly: {
            mon: { open: '07:30', close: '18:00', closed: false },
            tue: { open: '07:30', close: '18:00', closed: false },
            wed: { open: '07:30', close: '18:00', closed: false },
            thu: { open: '07:30', close: '19:00', closed: false },
            fri: { open: '07:30', close: '19:00', closed: false },
            sat: { open: '09:00', close: '18:00', closed: false },
            sun: { open: '09:00', close: '16:00', closed: false },
          },
          holidays: [{ date: '2026-12-24', closed: true, noteSv: 'Julafton', noteEn: 'Christmas Eve' }],
        },
        enabledServices: {
          customWebsite: true,
          qrMenuView: true,
          qrMenuOrder: false,
          tableBooking: true,
          posPayment: false,
        },
        orgNumber: '559100-1122',
        dpaSigned: true,
        dpaSignedAt: now,
        dpaDocumentUrl: null,
        privacyPolicySv:
          'ABC Cafe (org.nr 559100-1122) behandlar dina personuppgifter i enlighet med GDPR för att hantera bordsbokningar. Uppgifter raderas automatiskt efter 90 dagar.',
        privacyPolicyEn:
          'ABC Cafe (reg. 559100-1122) processes your personal data under GDPR to manage table reservations. Records are automatically anonymized after 90 days.',
        privacyPolicyVersion: '1.0',
        bookingRetentionDays: 90,
        posProvider: null,
        posIntegrationStatus: 'NONE',
        posCertifiedSkvfs: false,
        posMerchantRef: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: xyzId,
        name: 'XYZ Cafe',
        slug: 'xyz-cafe',
        customDomain: null,
        status: 'ACTIVE',
        logoUrl: null,
        logoPublicId: null,
        primaryColor: '#0F172A',
        secondaryColor: '#059669',
        websiteStyle: 'STANDARD_TEMPLATE',
        defaultLocale: 'sv',
        supportedLocales: ['sv', 'en'],
        websiteConfig: {
          hero: {
            headlineSv: 'Modernt Rosteri & Bistro i Göteborg',
            headlineEn: 'Modern Roastery & Bistro in Gothenburg',
            subheadSv: 'Snabb QR-beställning med certifierad svensk kassa.',
            subheadEn: 'Fast QR table ordering with certified Swedish fiscal POS.',
          },
          story: {
            sv: 'På Avenyn 18 kombinerar XYZ Cafe nordisk bistroklassiker med blixtsnabb bordsbeställning via certifierat svenskt kassasystem.',
            en: 'On Avenyn 18, XYZ Cafe pairs Nordic bistro classics with seamless QR table ordering powered by a certified Swedish POS.',
          },
        },
        googlePlaceId: null,
        googleMapsUrl: 'https://maps.google.com/?q=Kungsportsavenyn+18+Goteborg',
        googleReviewsUrl: 'https://search.google.com/local/writereview',
        addressLine: 'Avenyn 18',
        postalCode: '411 36',
        city: 'Göteborg',
        country: 'SE',
        phone: '+46 31 555 0202',
        contactEmail: 'info@xyzcafe.se',
        openingHours: {
          timezone: 'Europe/Stockholm',
          weekly: {
            mon: { open: '08:00', close: '19:00', closed: false },
            tue: { open: '08:00', close: '19:00', closed: false },
            wed: { open: '08:00', close: '19:00', closed: false },
            thu: { open: '08:00', close: '20:00', closed: false },
            fri: { open: '08:00', close: '21:00', closed: false },
            sat: { open: '09:00', close: '21:00', closed: false },
            sun: { open: '10:00', close: '17:00', closed: false },
          },
          holidays: [],
        },
        enabledServices: {
          customWebsite: true,
          qrMenuView: true,
          qrMenuOrder: true,
          tableBooking: true,
          posPayment: true,
        },
        orgNumber: '559200-3344',
        dpaSigned: true,
        dpaSignedAt: now,
        dpaDocumentUrl: null,
        privacyPolicySv:
          'XYZ Cafe (org.nr 559200-3344) behandlar personuppgifter enligt GDPR och Bokföringslagen (7 år för kassakvitton).',
        privacyPolicyEn:
          'XYZ Cafe (reg. 559200-3344) processes personal data under GDPR and the Swedish Accounting Act (7 years for fiscal receipts).',
        privacyPolicyVersion: '1.0',
        bookingRetentionDays: 90,
        posProvider: 'TRIVEK_SE',
        posIntegrationStatus: 'ACTIVE',
        posCertifiedSkvfs: true,
        posMerchantRef: 'TRV-GBG-9042',
        createdAt: now,
        updatedAt: now,
      },
    ],
    users: [
      {
        id: superUserId,
        cafeId: null,
        email: 'superadmin@fikaos.se',
        passwordHash: superHash,
        fullName: 'Nordic Platform Super Admin',
        role: 'SUPER_ADMIN',
        isActive: true,
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: abcAdminId,
        cafeId: abcId,
        email: 'admin@abccafe.se',
        passwordHash: adminHash,
        fullName: 'Astrid Lindqvist',
        role: 'CAFE_ADMIN',
        isActive: true,
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: abcStaffId,
        cafeId: abcId,
        email: 'staff@abccafe.se',
        passwordHash: staffHash,
        fullName: 'Erik Johansson',
        role: 'CAFE_STAFF',
        isActive: true,
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: xyzAdminId,
        cafeId: xyzId,
        email: 'admin@xyzcafe.se',
        passwordHash: adminHash,
        fullName: 'Sven Bergström',
        role: 'CAFE_ADMIN',
        isActive: true,
        mustChangePassword: false,
        lastLoginAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    refreshTokens: [],
    cafeGalleryImages: [
      {
        id: uuid(),
        cafeId: abcId,
        imageUrl: makeGallerySvgDataUrl('Espresso Bar', '#1E293B', '#B45309'),
        cloudinaryPublicId: `cafes/${abcId}/gallery/demo-1`,
        captionSv: 'Handbryggt specialkaffe på Drottninggatan',
        captionEn: 'Hand-poured specialty coffee on Drottninggatan',
        sortOrder: 1,
        isActive: true,
        createdAt: now,
      },
      {
        id: uuid(),
        cafeId: abcId,
        imageUrl: makeGallerySvgDataUrl('Surdegsfika', '#78350F', '#D97706'),
        cloudinaryPublicId: `cafes/${abcId}/gallery/demo-2`,
        captionSv: 'Nygräddade kanel- och kardemummabullar',
        captionEn: 'Freshly baked cinnamon and cardamom buns',
        sortOrder: 2,
        isActive: true,
        createdAt: now,
      },
    ],
    menuCategories: [
      {
        id: catFikaId,
        cafeId: abcId,
        nameSv: 'Hantverksfika & Bakverk',
        nameEn: 'Artisan Fika & Pastries',
        descriptionSv: 'Bakat från grunden varje morgon med svenskt smör och ekologiskt mjöl.',
        descriptionEn: 'Baked from scratch every morning with Swedish butter and organic flour.',
        sortOrder: 1,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: catCoffeeId,
        cafeId: abcId,
        nameSv: 'Specialkaffe & Brygg',
        nameEn: 'Specialty Coffee & Brews',
        descriptionSv: 'Ljusrostat enligt nordisk tradition.',
        descriptionEn: 'Light-roasted in the Nordic tradition.',
        sortOrder: 2,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: catXyzId,
        cafeId: xyzId,
        nameSv: 'Bistro & Kaffe',
        nameEn: 'Bistro & Coffee',
        descriptionSv: 'Göteborgs klassiker med certifierad bordsbeställning.',
        descriptionEn: 'Gothenburg classics with certified table ordering.',
        sortOrder: 1,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    menuItems: [
      {
        id: 'e1111111-1111-4111-8111-111111111111',
        cafeId: abcId,
        categoryId: catFikaId,
        nameSv: 'Klassisk Kanelbulle',
        nameEn: 'Classic Cardamom & Cinnamon Bun',
        descriptionSv: 'Surdegsbulle med nymalen kardemumma, kanel och pärlsocker.',
        descriptionEn: 'Sourdough bun with freshly ground cardamom, cinnamon, and pearl sugar.',
        priceOre: 4500,
        vatRateBps: 1200,
        dietaryTags: ['vegetarian'],
        allergens: ['gluten', 'milk'],
        imageUrl: null,
        imagePublicId: null,
        isAvailable: true,
        sortOrder: 1,
        posSku: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e2222222-2222-4222-8222-222222222222',
        cafeId: abcId,
        categoryId: catFikaId,
        nameSv: 'Vegansk Kardemummabulle',
        nameEn: 'Vegan Cardamom Knot',
        descriptionSv: 'Bakad med havremjölk och ekologisk rapsolja.',
        descriptionEn: 'Baked with oat milk and organic rapeseed oil.',
        priceOre: 4800,
        vatRateBps: 1200,
        dietaryTags: ['vegan', 'lactose_free'],
        allergens: ['gluten'],
        imageUrl: null,
        imagePublicId: null,
        isAvailable: true,
        sortOrder: 2,
        posSku: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e3333333-3333-4333-8333-333333333333',
        cafeId: abcId,
        categoryId: catCoffeeId,
        nameSv: 'Handbryggt Filterkaffe',
        nameEn: 'Hand-Poured V60 Filter Coffee',
        descriptionSv: 'Etiopien Guji — toner av jasmin, bergamott och persika.',
        descriptionEn: 'Ethiopia Guji — notes of jasmine, bergamot, and white peach.',
        priceOre: 5200,
        vatRateBps: 1200,
        dietaryTags: ['vegan', 'gluten_free', 'lactose_free'],
        allergens: [],
        imageUrl: null,
        imagePublicId: null,
        isAvailable: true,
        sortOrder: 1,
        posSku: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e4444444-4444-4444-8444-444444444444',
        cafeId: abcId,
        categoryId: catCoffeeId,
        nameSv: 'Havrelatte',
        nameEn: 'Swedish Oat Latte',
        descriptionSv: 'Dubbel espresso med ångad svensk barista-havredryck.',
        descriptionEn: 'Double espresso with steamed Swedish barista oat milk.',
        priceOre: 5800,
        vatRateBps: 1200,
        dietaryTags: ['vegan', 'lactose_free'],
        allergens: [],
        imageUrl: null,
        imagePublicId: null,
        isAvailable: true,
        sortOrder: 2,
        posSku: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e5555555-5555-4555-8555-555555555555',
        cafeId: xyzId,
        categoryId: catXyzId,
        nameSv: 'Räkmacka på Surdegsråg',
        nameEn: 'West Coast Shrimp Sandwich',
        descriptionSv: 'Handskalade räkor, dillmajonnäs och ekologiskt ägg.',
        descriptionEn: 'Hand-peeled shrimp, dill mayo, and organic egg on sourdough rye.',
        priceOre: 16500,
        vatRateBps: 1200,
        dietaryTags: [],
        allergens: ['crustaceans', 'eggs', 'gluten'],
        imageUrl: null,
        imagePublicId: null,
        isAvailable: true,
        posSku: 'XYZ-SHRIMP-01',
        sortOrder: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'e6666666-6666-4666-8666-666666666666',
        cafeId: xyzId,
        categoryId: catXyzId,
        nameSv: 'Flat White',
        nameEn: 'Flat White',
        descriptionSv: 'Dubbel espresso med silkeslen mjölk.',
        descriptionEn: 'Double espresso with microfoam milk.',
        priceOre: 4900,
        vatRateBps: 1200,
        dietaryTags: ['gluten_free'],
        allergens: ['milk'],
        imageUrl: null,
        imagePublicId: null,
        isAvailable: true,
        posSku: 'XYZ-FW-01',
        sortOrder: 2,
        createdAt: now,
        updatedAt: now,
      },
    ],
    cafeTables: [
      {
        id: t1Id,
        cafeId: abcId,
        tableNumber: 'T1',
        label: 'Fönsterplats / Window',
        capacity: 2,
        qrToken: 'abc-t1-demo-token-9f1a',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: t2Id,
        cafeId: abcId,
        tableNumber: 'T2',
        label: 'Hörnbord / Corner',
        capacity: 4,
        qrToken: 'abc-t2-demo-token-7b2c',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: t3Id,
        cafeId: abcId,
        tableNumber: 'T3',
        label: 'Lounge',
        capacity: 6,
        qrToken: 'abc-t3-demo-token-3d4e',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: t4Id,
        cafeId: abcId,
        tableNumber: 'Patio-1',
        label: 'Uteservering / Patio',
        capacity: 4,
        qrToken: 'abc-patio-demo-token-5e6f',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: b1Id,
        cafeId: xyzId,
        tableNumber: 'B1',
        label: 'Avenyn Window',
        capacity: 4,
        qrToken: 'xyz-b1-demo-token-8a9b',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    tableBookings: [
      {
        id: uuid(),
        cafeId: abcId,
        tableId: t2Id,
        bookingReference: 'BK-8F2K9A',
        customerName: 'Maja Andersson',
        customerPhone: '+46701234567',
        customerEmail: 'maja@example.se',
        bookingDate: new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z'),
        timeSlot: new Date('1970-01-01T14:00:00.000Z'),
        durationMinutes: 90,
        guestCount: 3,
        specialRequests: 'Barnstol önskas / High chair needed',
        status: 'PENDING',
        privacyNoticeAccepted: true,
        privacyNoticeVersion: '1.0',
        consentRecordedAt: now,
        gdprAnonymizedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    orders: [
      {
        id: 'f1111111-1111-4111-8111-111111111111',
        cafeId: xyzId,
        tableId: b1Id,
        orderNumber: 'ORD-261214-A1B2',
        customerName: null,
        customerPhone: null,
        customerEmail: null,
        subtotalOre: 19107,
        vatTotalOre: 2293,
        totalOre: 21400,
        currency: 'SEK',
        status: 'PAID',
        paymentMethod: 'SWISH',
        paymentProviderRef: null,
        posOrderId: 'TRIVEK_SE-ORD-261214-A1B2',
        posReceiptNumber: 'SE-KV-10420088',
        posReceiptUrl: null,
        posControlUnitId: 'SKV-CU-TRV-GBG-9042',
        posSyncedAt: now,
        gdprAnonymizedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    orderItems: [
      {
        id: uuid(),
        cafeId: xyzId,
        orderId: 'f1111111-1111-4111-8111-111111111111',
        menuItemId: 'e5555555-5555-4555-8555-555555555555',
        itemNameSnapshot: 'Räkmacka på Surdegsråg',
        unitPriceOre: 16500,
        vatRateBps: 1200,
        quantity: 1,
        lineTotalOre: 16500,
        notes: null,
        createdAt: now,
      },
      {
        id: uuid(),
        cafeId: xyzId,
        orderId: 'f1111111-1111-4111-8111-111111111111',
        menuItemId: 'e6666666-6666-4666-8666-666666666666',
        itemNameSnapshot: 'Flat White',
        unitPriceOre: 4900,
        vatRateBps: 1200,
        quantity: 1,
        lineTotalOre: 4900,
        notes: null,
        createdAt: now,
      },
    ],
    gdprRequests: [],
    auditLogs: [
      {
        id: uuid(),
        cafeId: abcId,
        actorUserId: superUserId,
        action: 'CAFE_CREATED',
        entityType: 'cafes',
        entityId: abcId,
        metadata: { slug: 'abc-cafe', status: 'ACTIVE', dpaSigned: true },
        createdAt: now,
      },
      {
        id: uuid(),
        cafeId: xyzId,
        actorUserId: superUserId,
        action: 'POS_CONFIG_UPDATED',
        entityType: 'cafes',
        entityId: xyzId,
        metadata: { posProvider: 'TRIVEK_SE', posIntegrationStatus: 'ACTIVE', posCertifiedSkvfs: true },
        createdAt: now,
      },
    ],
    cookieConsentLogs: [],
  };

  function buildTx() {
    const tx = {
      $executeRaw: async () => 1,
      cafe: {
        findUnique: async ({ where }) => {
          const row = db.cafes.find(
            (c) =>
              (where.id && c.id === where.id) ||
              (where.slug && c.slug === where.slug) ||
              (where.customDomain && c.customDomain === where.customDomain)
          );
          return row ? clone(row) : null;
        },
        findMany: async ({ where, orderBy, select, include } = {}) => {
          let rows = db.cafes.filter((c) => {
            if (!where) return true;
            if (where.status && c.status !== where.status) return false;
            if (where.customDomain && !matchStringOrFilter(c.customDomain, where.customDomain))
              return false;
            return true;
          });
          rows = sortRows(rows, orderBy);
          return rows.map((c) => {
            const base = select ? pickFields(c, select) : clone(c);
            if (include?._count?.select) {
              base._count = {
                users: db.users.filter((u) => u.cafeId === c.id).length,
                menuItems: db.menuItems.filter((m) => m.cafeId === c.id).length,
                tables: db.cafeTables.filter((t) => t.cafeId === c.id).length,
                tableBookings: db.tableBookings.filter((b) => b.cafeId === c.id).length,
                orders: db.orders.filter((o) => o.cafeId === c.id).length,
              };
            }
            return base;
          });
        },
        create: async ({ data }) => {
          if (db.cafes.some((c) => c.slug === data.slug)) {
            const err = new Error('Unique slug violation');
            err.code = 'P2002';
            throw err;
          }
          const created = {
            id: uuid(),
            logoUrl: null,
            logoPublicId: null,
            supportedLocales: ['sv', 'en'],
            websiteConfig: {},
            openingHours: {},
            country: 'SE',
            privacyPolicyVersion: '1.0',
            posProvider: null,
            posIntegrationStatus: 'NONE',
            posCertifiedSkvfs: false,
            posMerchantRef: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(data),
          };
          db.cafes.push(created);
          return clone(created);
        },
        update: async ({ where, data }) => {
          const idx = db.cafes.findIndex((c) => c.id === where.id);
          if (idx === -1) {
            const err = new Error('Not found');
            err.code = 'P2025';
            throw err;
          }
          db.cafes[idx] = { ...db.cafes[idx], ...clone(data), updatedAt: new Date() };
          return clone(db.cafes[idx]);
        },
      },
      user: {
        findUnique: async ({ where, include } = {}) => {
          const u = db.users.find(
            (row) => (where.id && row.id === where.id) || (where.email && row.email === where.email)
          );
          if (!u) return null;
          const out = clone(u);
          if (include?.cafe) {
            const cafe = db.cafes.find((c) => c.id === u.cafeId) || null;
            out.cafe = cafe
              ? include.cafe.select
                ? pickFields(cafe, include.cafe.select)
                : clone(cafe)
              : null;
          }
          return out;
        },
        findFirst: async ({ where }) => {
          const u = db.users.find(
            (row) =>
              (!where.id || row.id === where.id) && (!where.cafeId || row.cafeId === where.cafeId)
          );
          return u ? clone(u) : null;
        },
        findMany: async ({ where, orderBy, select } = {}) => {
          let rows = db.users.filter((u) => (!where?.cafeId ? true : u.cafeId === where.cafeId));
          rows = sortRows(rows, orderBy);
          return rows.map((u) => (select ? pickFields(u, select) : clone(u)));
        },
        create: async ({ data, select }) => {
          if (db.users.some((u) => u.email === data.email)) {
            const err = new Error('Email exists');
            err.code = 'P2002';
            throw err;
          }
          const created = {
            id: uuid(),
            lastLoginAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(data),
          };
          db.users.push(created);
          return select ? pickFields(created, select) : clone(created);
        },
        update: async ({ where, data, include, select }) => {
          const idx = db.users.findIndex((u) => u.id === where.id);
          if (idx === -1) {
            const err = new Error('Not found');
            err.code = 'P2025';
            throw err;
          }
          db.users[idx] = { ...db.users[idx], ...clone(data), updatedAt: new Date() };
          const out = select ? pickFields(db.users[idx], select) : clone(db.users[idx]);
          if (include?.cafe) {
            const cafe = db.cafes.find((c) => c.id === db.users[idx].cafeId) || null;
            out.cafe = cafe
              ? include.cafe.select
                ? pickFields(cafe, include.cafe.select)
                : clone(cafe)
              : null;
          }
          return out;
        },
      },
      refreshToken: {
        findUnique: async ({ where, include } = {}) => {
          const rt = db.refreshTokens.find((t) => t.tokenHash === where.tokenHash);
          if (!rt) return null;
          const out = clone(rt);
          if (include?.user) {
            out.user = await tx.user.findUnique({
              where: { id: rt.userId },
              include: include.user.include,
            });
          }
          return out;
        },
        create: async ({ data }) => {
          const created = { id: uuid(), revokedAt: null, createdAt: new Date(), ...clone(data) };
          db.refreshTokens.push(created);
          return clone(created);
        },
        update: async ({ where, data }) => {
          const idx = db.refreshTokens.findIndex((t) => t.id === where.id);
          if (idx !== -1) db.refreshTokens[idx] = { ...db.refreshTokens[idx], ...clone(data) };
          return idx !== -1 ? clone(db.refreshTokens[idx]) : null;
        },
        updateMany: async ({ where, data }) => {
          let count = 0;
          db.refreshTokens = db.refreshTokens.map((t) => {
            const matchHash = !where.tokenHash || t.tokenHash === where.tokenHash;
            const matchUser = !where.userId || t.userId === where.userId;
            const matchRevoked = where.revokedAt === undefined || t.revokedAt === where.revokedAt;
            if (matchHash && matchUser && matchRevoked) {
              count += 1;
              return { ...t, ...clone(data) };
            }
            return t;
          });
          return { count };
        },
        deleteMany: async ({ where } = {}) => {
          const before = db.refreshTokens.length;
          db.refreshTokens = db.refreshTokens.filter(
            (t) => !(where?.expiresAt && matchDateValue(t.expiresAt, where.expiresAt))
          );
          return { count: before - db.refreshTokens.length };
        },
      },
      cafeGalleryImage: {
        findMany: async ({ where, orderBy, select } = {}) => {
          let rows = db.cafeGalleryImages.filter(
            (g) =>
              (!where?.cafeId || g.cafeId === where.cafeId) &&
              (where?.isActive === undefined || g.isActive === where.isActive)
          );
          rows = sortRows(rows, orderBy);
          return rows.map((r) => (select ? pickFields(r, select) : clone(r)));
        },
        findFirst: async ({ where }) => {
          const row = db.cafeGalleryImages.find(
            (g) => (!where.id || g.id === where.id) && (!where.cafeId || g.cafeId === where.cafeId)
          );
          return row ? clone(row) : null;
        },
        create: async ({ data }) => {
          const created = { id: uuid(), isActive: true, createdAt: new Date(), ...clone(data) };
          db.cafeGalleryImages.push(created);
          return clone(created);
        },
        delete: async ({ where }) => {
          const idx = db.cafeGalleryImages.findIndex((g) => g.id === where.id);
          if (idx === -1) return null;
          const [removed] = db.cafeGalleryImages.splice(idx, 1);
          return clone(removed);
        },
      },
      menuCategory: {
        findMany: async ({ where, orderBy, include } = {}) => {
          let rows = db.menuCategories.filter(
            (c) =>
              (!where?.cafeId || c.cafeId === where.cafeId) &&
              (where?.isActive === undefined || c.isActive === where.isActive)
          );
          rows = sortRows(rows, orderBy);
          return rows.map((c) => {
            const out = clone(c);
            if (include?.items) {
              let items = db.menuItems.filter((i) => i.categoryId === c.id);
              if (include.items.orderBy) items = sortRows(items, include.items.orderBy);
              out.items = items.map(clone);
            }
            if (include?._count?.select?.items) {
              out._count = {
                items: db.menuItems.filter((i) => i.categoryId === c.id).length,
              };
            }
            return out;
          });
        },
        findFirst: async ({ where }) => {
          const row = db.menuCategories.find(
            (c) => (!where.id || c.id === where.id) && (!where.cafeId || c.cafeId === where.cafeId)
          );
          return row ? clone(row) : null;
        },
        create: async ({ data }) => {
          const created = {
            id: uuid(),
            sortOrder: 0,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(data),
          };
          db.menuCategories.push(created);
          return clone(created);
        },
        update: async ({ where, data }) => {
          const idx = db.menuCategories.findIndex((c) => c.id === where.id);
          if (idx === -1) return null;
          db.menuCategories[idx] = { ...db.menuCategories[idx], ...clone(data), updatedAt: new Date() };
          return clone(db.menuCategories[idx]);
        },
        delete: async ({ where }) => {
          const idx = db.menuCategories.findIndex((c) => c.id === where.id);
          if (idx === -1) return null;
          const [removed] = db.menuCategories.splice(idx, 1);
          db.menuItems = db.menuItems.filter((i) => i.categoryId !== where.id);
          return clone(removed);
        },
      },
      menuItem: {
        findMany: async ({ where, orderBy, include } = {}) => {
          let rows = db.menuItems.filter((i) => {
            if (where?.cafeId && i.cafeId !== where.cafeId) return false;
            if (where?.isAvailable !== undefined && i.isAvailable !== where.isAvailable)
              return false;
            if (where?.id?.in && !where.id.in.includes(i.id)) return false;
            return true;
          });
          rows = sortRows(rows, orderBy);
          return rows.map((i) => {
            const out = clone(i);
            if (include?.category) {
              const cat = db.menuCategories.find((c) => c.id === i.categoryId) || null;
              out.category = cat
                ? include.category.select
                  ? pickFields(cat, include.category.select)
                  : clone(cat)
                : null;
            }
            return out;
          });
        },
        findFirst: async ({ where }) => {
          const row = db.menuItems.find(
            (i) => (!where.id || i.id === where.id) && (!where.cafeId || i.cafeId === where.cafeId)
          );
          return row ? clone(row) : null;
        },
        count: async ({ where } = {}) =>
          db.menuItems.filter(
            (i) =>
              (!where?.cafeId || i.cafeId === where.cafeId) &&
              (where?.isAvailable === undefined || i.isAvailable === where.isAvailable)
          ).length,
        create: async ({ data }) => {
          const created = {
            id: uuid(),
            dietaryTags: [],
            allergens: [],
            isAvailable: true,
            sortOrder: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(data),
          };
          db.menuItems.push(created);
          return clone(created);
        },
        update: async ({ where, data }) => {
          const idx = db.menuItems.findIndex((i) => i.id === where.id);
          if (idx === -1) return null;
          db.menuItems[idx] = { ...db.menuItems[idx], ...clone(data), updatedAt: new Date() };
          return clone(db.menuItems[idx]);
        },
        delete: async ({ where }) => {
          const idx = db.menuItems.findIndex((i) => i.id === where.id);
          if (idx === -1) return null;
          const [removed] = db.menuItems.splice(idx, 1);
          return clone(removed);
        },
      },
      cafeTable: {
        findMany: async ({ where, orderBy, select } = {}) => {
          let rows = db.cafeTables.filter(
            (t) =>
              (!where?.cafeId || t.cafeId === where.cafeId) &&
              (where?.isActive === undefined || t.isActive === where.isActive)
          );
          rows = sortRows(rows, orderBy);
          return rows.map((r) => (select ? pickFields(r, select) : clone(r)));
        },
        findFirst: async ({ where, select } = {}) => {
          const row = db.cafeTables.find(
            (t) =>
              (!where.id || t.id === where.id) &&
              (!where.cafeId || t.cafeId === where.cafeId) &&
              (!where.qrToken || t.qrToken === where.qrToken) &&
              (!where.tableNumber || t.tableNumber === where.tableNumber) &&
              (where.isActive === undefined || t.isActive === where.isActive)
          );
          if (!row) return null;
          return select ? pickFields(row, select) : clone(row);
        },
        count: async ({ where } = {}) =>
          db.cafeTables.filter(
            (t) =>
              (!where?.cafeId || t.cafeId === where.cafeId) &&
              (where?.isActive === undefined || t.isActive === where.isActive)
          ).length,
        create: async ({ data }) => {
          if (
            db.cafeTables.some(
              (t) => t.cafeId === data.cafeId && t.tableNumber === data.tableNumber
            )
          ) {
            const err = new Error('Table number exists');
            err.code = 'P2002';
            throw err;
          }
          const created = {
            id: uuid(),
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(data),
          };
          db.cafeTables.push(created);
          return clone(created);
        },
        update: async ({ where, data }) => {
          const idx = db.cafeTables.findIndex((t) => t.id === where.id);
          if (idx === -1) return null;
          db.cafeTables[idx] = { ...db.cafeTables[idx], ...clone(data), updatedAt: new Date() };
          return clone(db.cafeTables[idx]);
        },
        delete: async ({ where }) => {
          const idx = db.cafeTables.findIndex((t) => t.id === where.id);
          if (idx === -1) return null;
          const [removed] = db.cafeTables.splice(idx, 1);
          return clone(removed);
        },
      },
      tableBooking: {
        findMany: async ({ where, orderBy, include } = {}) => {
          let rows = db.tableBookings.filter((b) => matchSubjectWhere(b, where));
          rows = sortRows(rows, orderBy);
          return rows.map((b) => {
            const out = clone(b);
            if (include?.table) {
              const t = db.cafeTables.find((tb) => tb.id === b.tableId) || null;
              out.table = t ? pickFields(t, include.table.select) : null;
            }
            return out;
          });
        },
        findFirst: async ({ where }) => {
          const row = db.tableBookings.find(
            (b) => (!where.id || b.id === where.id) && (!where.cafeId || b.cafeId === where.cafeId)
          );
          return row ? clone(row) : null;
        },
        count: async ({ where } = {}) =>
          db.tableBookings.filter((b) => matchSubjectWhere(b, where)).length,
        create: async ({ data, select }) => {
          const created = {
            id: uuid(),
            tableId: null,
            gdprAnonymizedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(data),
          };
          db.tableBookings.push(created);
          return select ? pickFields(created, select) : clone(created);
        },
        createMany: async ({ data }) => {
          const items = Array.isArray(data) ? data : [data];
          for (const row of items) {
            db.tableBookings.push({
              id: uuid(),
              tableId: null,
              gdprAnonymizedAt: null,
              createdAt: new Date(),
              updatedAt: new Date(),
              ...clone(row),
            });
          }
          return { count: items.length };
        },
        update: async ({ where, data }) => {
          const idx = db.tableBookings.findIndex((b) => b.id === where.id);
          if (idx === -1) return null;
          db.tableBookings[idx] = { ...db.tableBookings[idx], ...clone(data), updatedAt: new Date() };
          return clone(db.tableBookings[idx]);
        },
        deleteMany: async ({ where }) => {
          const before = db.tableBookings.length;
          db.tableBookings = db.tableBookings.filter((b) => !matchSubjectWhere(b, where));
          return { count: before - db.tableBookings.length };
        },
        updateMany: async ({ where, data }) => {
          let count = 0;
          db.tableBookings = db.tableBookings.map((b) => {
            if (matchSubjectWhere(b, where)) {
              count += 1;
              return { ...b, ...clone(data), updatedAt: new Date() };
            }
            return b;
          });
          return { count };
        },
      },
      order: {
        findMany: async ({ where, orderBy, take, include } = {}) => {
          let rows = db.orders.filter((o) => matchSubjectWhere(o, where));
          rows = sortRows(rows, orderBy);
          if (take) rows = rows.slice(0, take);
          return rows.map((o) => {
            const out = clone(o);
            if (include?.table) {
              const t = db.cafeTables.find((tb) => tb.id === o.tableId) || null;
              out.table = t ? pickFields(t, include.table.select) : null;
            }
            if (include?.items) {
              out.items = db.orderItems.filter((oi) => oi.orderId === o.id).map(clone);
            }
            return out;
          });
        },
        findFirst: async ({ where }) => {
          const row = db.orders.find(
            (o) => (!where.id || o.id === where.id) && (!where.cafeId || o.cafeId === where.cafeId)
          );
          return row ? clone(row) : null;
        },
        update: async ({ where, data, include } = {}) => {
          const idx = db.orders.findIndex((o) => o.id === where.id);
          if (idx === -1) return null;
          db.orders[idx] = { ...db.orders[idx], ...clone(data), updatedAt: new Date() };
          const out = clone(db.orders[idx]);
          if (include?.table) {
            const t = db.cafeTables.find((tb) => tb.id === out.tableId) || null;
            out.table = t ? pickFields(t, include.table.select) : null;
          }
          if (include?.items) {
            out.items = db.orderItems.filter((oi) => oi.orderId === out.id).map(clone);
          }
          return out;
        },
        create: async ({ data, select }) => {
          const orderId = uuid();
          const { items, ...rest } = clone(data);
          const created = {
            id: orderId,
            tableId: null,
            paymentProviderRef: null,
            posReceiptUrl: null,
            gdprAnonymizedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...rest,
          };
          db.orders.push(created);
          if (items?.create) {
            for (const line of items.create) {
              db.orderItems.push({
                id: uuid(),
                orderId,
                createdAt: new Date(),
                ...line,
              });
            }
          }
          return select ? pickFields(created, select) : clone(created);
        },
        createMany: async ({ data }) => {
          const items = Array.isArray(data) ? data : [data];
          for (const row of items) {
            db.orders.push({
              id: uuid(),
              tableId: null,
              paymentProviderRef: null,
              posReceiptUrl: null,
              gdprAnonymizedAt: null,
              createdAt: new Date(),
              updatedAt: new Date(),
              ...clone(row),
            });
          }
          return { count: items.length };
        },
        updateMany: async ({ where, data }) => {
          let count = 0;
          db.orders = db.orders.map((o) => {
            if (matchSubjectWhere(o, where)) {
              count += 1;
              return { ...o, ...clone(data), updatedAt: new Date() };
            }
            return o;
          });
          return { count };
        },
      },
      orderItem: {
        createMany: async ({ data }) => {
          const items = Array.isArray(data) ? data : [data];
          for (const line of items) {
            db.orderItems.push({
              id: uuid(),
              createdAt: new Date(),
              ...clone(line),
            });
          }
          return { count: items.length };
        },
      },
      gdprRequest: {
        findMany: async ({ where, orderBy, take, include } = {}) => {
          let rows = db.gdprRequests.filter((g) => (!where?.cafeId ? true : g.cafeId === where.cafeId));
          rows = sortRows(rows, orderBy);
          if (take) rows = rows.slice(0, take);
          return rows.map((g) => {
            const out = clone(g);
            if (include?.handledBy) {
              const u = db.users.find((usr) => usr.id === g.handledByUserId) || null;
              out.handledBy = u ? pickFields(u, include.handledBy.select) : null;
            }
            return out;
          });
        },
        count: async ({ where } = {}) =>
          db.gdprRequests.filter((g) => (!where?.cafeId ? true : g.cafeId === where.cafeId)).length,
        create: async ({ data }) => {
          const created = { id: uuid(), createdAt: new Date(), ...clone(data) };
          db.gdprRequests.push(created);
          return clone(created);
        },
      },
      auditLog: {
        findMany: async ({ where, orderBy, take, include } = {}) => {
          let rows = db.auditLogs.filter((l) => (!where?.cafeId ? true : l.cafeId === where.cafeId));
          rows = sortRows(rows, orderBy);
          if (take) rows = rows.slice(0, take);
          return rows.map((l) => {
            const out = clone(l);
            if (include?.cafe) {
              const c = db.cafes.find((cf) => cf.id === l.cafeId) || null;
              out.cafe = c ? pickFields(c, include.cafe.select) : null;
            }
            if (include?.actor) {
              const u = db.users.find((usr) => usr.id === l.actorUserId) || null;
              out.actor = u ? pickFields(u, include.actor.select) : null;
            }
            return out;
          });
        },
        create: async ({ data }) => {
          const created = { id: uuid(), metadata: {}, createdAt: new Date(), ...clone(data) };
          db.auditLogs.push(created);
          return clone(created);
        },
        createMany: async ({ data }) => {
          const items = Array.isArray(data) ? data : [data];
          for (const entry of items) {
            db.auditLogs.push({ id: uuid(), metadata: {}, createdAt: new Date(), ...clone(entry) });
          }
          return { count: items.length };
        },
      },
      cookieConsentLog: {
        create: async ({ data, select }) => {
          const created = { id: uuid(), recordedAt: new Date(), ...clone(data) };
          db.cookieConsentLogs.push(created);
          return select ? pickFields(created, select) : clone(created);
        },
        createMany: async ({ data }) => {
          const items = Array.isArray(data) ? data : [data];
          for (const row of items) {
            db.cookieConsentLogs.push({ id: uuid(), recordedAt: new Date(), ...clone(row) });
          }
          return { count: items.length };
        },
      },
    };
    return tx;
  }

  return {
    $transaction: async (cb) => cb(buildTx()),
    $disconnect: async () => {},
  };
}
