import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS || 12);

async function main() {
  const superAdminPass = process.env.SEED_SUPER_ADMIN_PASSWORD || 'FikaSuperAdmin!2026';
  const cafeAdminPass = process.env.SEED_CAFE_ADMIN_PASSWORD || 'CafeAdmin!2026';
  const cafeStaffPass = process.env.SEED_CAFE_STAFF_PASSWORD || 'CafeStaff!2026';

  const [superHash, adminHash, staffHash] = await Promise.all([
    bcrypt.hash(superAdminPass, BCRYPT_ROUNDS),
    bcrypt.hash(cafeAdminPass, BCRYPT_ROUNDS),
    bcrypt.hash(cafeStaffPass, BCRYPT_ROUNDS),
  ]);

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_role', 'SUPER_ADMIN', true)`;
    await tx.$executeRaw`SELECT set_config('app.current_cafe_id', '', true)`;

    // 1. Super Admin
    await tx.user.upsert({
      where: { email: 'superadmin@fikaos.se' },
      update: {},
      create: {
        email: 'superadmin@fikaos.se',
        passwordHash: superHash,
        fullName: 'Nordic Platform Super Admin',
        role: 'SUPER_ADMIN',
        cafeId: null,
        isActive: true,
        mustChangePassword: false,
      },
    });

    // 2. ABC Cafe (Stockholm, Safe Sweden MVP: QR Menu View + Table Booking + Custom 3D)
    const abcCafe = await tx.cafe.upsert({
      where: { slug: 'abc-cafe' },
      update: {},
      create: {
        name: 'ABC Cafe',
        slug: 'abc-cafe',
        status: 'ACTIVE',
        primaryColor: '#1E293B',
        secondaryColor: '#B45309',
        websiteStyle: 'CUSTOM_3D',
        defaultLocale: 'sv',
        supportedLocales: ['sv', 'en'],
        addressLine: 'Drottninggatan 42',
        postalCode: '111 21',
        city: 'Stockholm',
        country: 'SE',
        phone: '+46 8 555 0101',
        contactEmail: 'hej@abccafe.se',
        googleMapsUrl: 'https://maps.google.com/?q=Drottninggatan+42+Stockholm',
        googleReviewsUrl: 'https://search.google.com/local/writereview',
        orgNumber: '559100-1122',
        dpaSigned: true,
        dpaSignedAt: new Date(),
        privacyPolicyVersion: '1.0',
        bookingRetentionDays: 90,
        privacyPolicySv:
          'ABC Cafe (org.nr 559100-1122) behandlar dina personuppgifter i enlighet med GDPR för att hantera bordsbokningar. Uppgifter raderas automatiskt efter 90 dagar.',
        privacyPolicyEn:
          'ABC Cafe (reg. 559100-1122) processes your personal data under GDPR to manage table reservations. Records are automatically anonymized after 90 days.',
        enabledServices: {
          customWebsite: true,
          qrMenuView: true,
          qrMenuOrder: false,
          tableBooking: true,
          posPayment: false,
        },
        posProvider: null,
        posIntegrationStatus: 'NONE',
        posCertifiedSkvfs: false,
        websiteConfig: {
          hero: {
            headlineSv: 'Hantverkskaffe & Fika i Hjärtat av Stockholm',
            headlineEn: 'Artisan Coffee & Fika in the Heart of Stockholm',
            subheadSv: 'Nyrostade bönor, surdegsbullar och en varm nordisk atmosfär.',
            subheadEn: 'Freshly roasted single-origin beans, sourdough buns, and warm Nordic hospitality.',
          },
          story: {
            sv: 'Sedan 2019 har ABC Cafe rostat specialkaffe och bakat ekologiska kanelbullar varje morgon på Drottninggatan.',
            en: 'Since 2019, ABC Cafe has roasted specialty coffee and baked organic cinnamon buns every morning on Drottninggatan.',
          },
          socialLinks: {
            instagram: 'https://instagram.com/abccafe.se',
            facebook: 'https://facebook.com/abccafe.se',
          },
          theme3d: { enabled: true, scenePreset: 'espresso-bar-warm' },
        },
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
      },
    });

    await tx.user.upsert({
      where: { email: 'admin@abccafe.se' },
      update: {},
      create: {
        cafeId: abcCafe.id,
        email: 'admin@abccafe.se',
        passwordHash: adminHash,
        fullName: 'Astrid Lindqvist',
        role: 'CAFE_ADMIN',
        isActive: true,
        mustChangePassword: false,
      },
    });

    await tx.user.upsert({
      where: { email: 'staff@abccafe.se' },
      update: {},
      create: {
        cafeId: abcCafe.id,
        email: 'staff@abccafe.se',
        passwordHash: staffHash,
        fullName: 'Erik Johansson',
        role: 'CAFE_STAFF',
        isActive: true,
        mustChangePassword: false,
      },
    });

    // Seed ABC Cafe Menu Categories & Items
    const catFika = await tx.menuCategory.upsert({
      where: { cafeId_nameSv: { cafeId: abcCafe.id, nameSv: 'Hantverksfika & Bakverk' } },
      update: {},
      create: {
        cafeId: abcCafe.id,
        nameSv: 'Hantverksfika & Bakverk',
        nameEn: 'Artisan Fika & Pastries',
        descriptionSv: 'Bakat från grunden varje morgon med svenskt smör och ekologiskt mjöl.',
        descriptionEn: 'Baked from scratch every morning with Swedish butter and organic flour.',
        sortOrder: 1,
      },
    });

    const catCoffee = await tx.menuCategory.upsert({
      where: { cafeId_nameSv: { cafeId: abcCafe.id, nameSv: 'Specialkaffe & Brygg' } },
      update: {},
      create: {
        cafeId: abcCafe.id,
        nameSv: 'Specialkaffe & Brygg',
        nameEn: 'Specialty Coffee & Brews',
        descriptionSv: 'Ljusrostat enligt nordisk tradition.',
        descriptionEn: 'Light-roasted in the Nordic tradition.',
        sortOrder: 2,
      },
    });

    const existingAbcItems = await tx.menuItem.count({ where: { cafeId: abcCafe.id } });
    if (existingAbcItems === 0) {
      await tx.menuItem.createMany({
        data: [
          {
            cafeId: abcCafe.id,
            categoryId: catFika.id,
            nameSv: 'Klassisk Kanelbulle',
            nameEn: 'Classic Cardamom & Cinnamon Bun',
            descriptionSv: 'Surdegsbulle med nymalen kardemumma, kanel och pärlsocker.',
            descriptionEn: 'Sourdough bun with freshly ground cardamom, cinnamon, and pearl sugar.',
            priceOre: 4500,
            vatRateBps: 1200,
            dietaryTags: ['vegetarian'],
            allergens: ['gluten', 'milk'],
            sortOrder: 1,
          },
          {
            cafeId: abcCafe.id,
            categoryId: catFika.id,
            nameSv: 'Vegansk Kardemummabulle',
            nameEn: 'Vegan Cardamom Knot',
            descriptionSv: 'Bakad med havremjölk och ekologisk rapsolja.',
            descriptionEn: 'Baked with oat milk and organic rapeseed oil.',
            priceOre: 4800,
            vatRateBps: 1200,
            dietaryTags: ['vegan', 'lactose_free'],
            allergens: ['gluten'],
            sortOrder: 2,
          },
          {
            cafeId: abcCafe.id,
            categoryId: catCoffee.id,
            nameSv: 'Handbryggt Filterkaffe',
            nameEn: 'Hand-Poured V60 Filter Coffee',
            descriptionSv: 'Etiopien Guji — toner av jasmin, bergamott och persika.',
            descriptionEn: 'Ethiopia Guji — notes of jasmine, bergamot, and white peach.',
            priceOre: 5200,
            vatRateBps: 1200,
            dietaryTags: ['vegan', 'gluten_free', 'lactose_free'],
            allergens: [],
            sortOrder: 1,
          },
          {
            cafeId: abcCafe.id,
            categoryId: catCoffee.id,
            nameSv: 'Havrelatte',
            nameEn: 'Swedish Oat Latte',
            descriptionSv: 'Dubbel espresso med ångad svensk barista-havredryck.',
            descriptionEn: 'Double espresso with steamed Swedish barista oat milk.',
            priceOre: 5800,
            vatRateBps: 1200,
            dietaryTags: ['vegan', 'lactose_free'],
            allergens: [],
            sortOrder: 2,
          },
        ],
      });
    }

    // Seed ABC Cafe Tables
    for (const t of [
      { tableNumber: 'T1', label: 'Fönsterplats / Window', capacity: 2 },
      { tableNumber: 'T2', label: 'Hörnbord / Corner', capacity: 4 },
      { tableNumber: 'T3', label: 'Lounge', capacity: 6 },
      { tableNumber: 'Patio-1', label: 'Uteservering / Patio', capacity: 4 },
    ]) {
      await tx.cafeTable.upsert({
        where: { cafeId_tableNumber: { cafeId: abcCafe.id, tableNumber: t.tableNumber } },
        update: {},
        create: {
          cafeId: abcCafe.id,
          tableNumber: t.tableNumber,
          label: t.label,
          capacity: t.capacity,
          qrToken: crypto.randomBytes(16).toString('hex'),
          isActive: true,
        },
      });
    }

    // 3. XYZ Cafe (Göteborg, Phase 2 Certified Swedish POS Enabled)
    const xyzCafe = await tx.cafe.upsert({
      where: { slug: 'xyz-cafe' },
      update: {},
      create: {
        name: 'XYZ Cafe',
        slug: 'xyz-cafe',
        status: 'ACTIVE',
        primaryColor: '#0F172A',
        secondaryColor: '#059669',
        websiteStyle: 'STANDARD_TEMPLATE',
        defaultLocale: 'sv',
        supportedLocales: ['sv', 'en'],
        addressLine: 'Avenyn 18',
        postalCode: '411 36',
        city: 'Göteborg',
        country: 'SE',
        phone: '+46 31 555 0202',
        contactEmail: 'info@xyzcafe.se',
        orgNumber: '559200-3344',
        dpaSigned: true,
        dpaSignedAt: new Date(),
        privacyPolicyVersion: '1.0',
        bookingRetentionDays: 90,
        privacyPolicySv:
          'XYZ Cafe (org.nr 559200-3344) behandlar personuppgifter enligt GDPR och Bokföringslagen (7 år för kassakvitton).',
        privacyPolicyEn:
          'XYZ Cafe (reg. 559200-3344) processes personal data under GDPR and the Swedish Accounting Act (7 years for fiscal receipts).',
        enabledServices: {
          customWebsite: true,
          qrMenuView: true,
          qrMenuOrder: true,
          tableBooking: true,
          posPayment: true,
        },
        posProvider: 'TRIVEK_SE',
        posIntegrationStatus: 'ACTIVE',
        posCertifiedSkvfs: true,
        posMerchantRef: 'TRV-GBG-9042',
        websiteConfig: {
          hero: {
            headlineSv: 'Modernt Rosteri & Bistro i Göteborg',
            headlineEn: 'Modern Roastery & Bistro in Gothenburg',
            subheadSv: 'Snabb QR-beställning med certifierad svensk kassa.',
            subheadEn: 'Fast QR table ordering with certified Swedish fiscal POS.',
          },
          socialLinks: { instagram: 'https://instagram.com/xyzcafe.se', facebook: '' },
        },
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
      },
    });

    await tx.user.upsert({
      where: { email: 'admin@xyzcafe.se' },
      update: {},
      create: {
        cafeId: xyzCafe.id,
        email: 'admin@xyzcafe.se',
        passwordHash: adminHash,
        fullName: 'Sven Bergström',
        role: 'CAFE_ADMIN',
        isActive: true,
        mustChangePassword: false,
      },
    });

    const catXyz = await tx.menuCategory.upsert({
      where: { cafeId_nameSv: { cafeId: xyzCafe.id, nameSv: 'Bistro & Kaffe' } },
      update: {},
      create: {
        cafeId: xyzCafe.id,
        nameSv: 'Bistro & Kaffe',
        nameEn: 'Bistro & Coffee',
        sortOrder: 1,
      },
    });

    const existingXyzItems = await tx.menuItem.count({ where: { cafeId: xyzCafe.id } });
    if (existingXyzItems === 0) {
      await tx.menuItem.createMany({
        data: [
          {
            cafeId: xyzCafe.id,
            categoryId: catXyz.id,
            nameSv: 'Räkmacka på Surdegsråg',
            nameEn: 'West Coast Shrimp Sandwich',
            descriptionSv: 'Handskalade räkor, dillmajonnäs och ekologiskt ägg.',
            descriptionEn: 'Hand-peeled shrimp, dill mayo, and organic egg on sourdough rye.',
            priceOre: 16500,
            vatRateBps: 1200,
            dietaryTags: [],
            allergens: ['crustaceans', 'eggs', 'gluten'],
            posSku: 'XYZ-SHRIMP-01',
            sortOrder: 1,
          },
          {
            cafeId: xyzCafe.id,
            categoryId: catXyz.id,
            nameSv: 'Flat White',
            nameEn: 'Flat White',
            descriptionSv: 'Dubbel espresso med silkeslen mjölk.',
            descriptionEn: 'Double espresso with microfoam milk.',
            priceOre: 4900,
            vatRateBps: 1200,
            dietaryTags: ['gluten_free'],
            allergens: ['milk'],
            posSku: 'XYZ-FW-01',
            sortOrder: 2,
          },
        ],
      });
    }

    await tx.cafeTable.upsert({
      where: { cafeId_tableNumber: { cafeId: xyzCafe.id, tableNumber: 'B1' } },
      update: {},
      create: {
        cafeId: xyzCafe.id,
        tableNumber: 'B1',
        label: 'Avenyn Window',
        capacity: 4,
        qrToken: crypto.randomBytes(16).toString('hex'),
        isActive: true,
      },
    });
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
