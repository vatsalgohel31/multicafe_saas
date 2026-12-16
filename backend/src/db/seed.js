import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { createPgClient } from './pgClient.js';

async function main() {
  const client = createPgClient();
  await client.connect();

  const bcryptRounds = Math.max(10, Number(process.env.BCRYPT_ROUNDS || 12));
  const superAdminEmail = (process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@fikaos.se')
    .trim()
    .toLowerCase();
  const superAdminPass = process.env.SEED_SUPER_ADMIN_PASSWORD || 'FikaSuperAdmin!2026';
  const cafeAdminPass = process.env.SEED_CAFE_ADMIN_PASSWORD || 'CafeAdmin!2026';
  const cafeStaffPass = process.env.SEED_CAFE_STAFF_PASSWORD || 'CafeStaff!2026';

  const [superHash, adminHash, staffHash] = await Promise.all([
    bcrypt.hash(superAdminPass, bcryptRounds),
    bcrypt.hash(cafeAdminPass, bcryptRounds),
    bcrypt.hash(cafeStaffPass, bcryptRounds),
  ]);

  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_role', 'SUPER_ADMIN', true)");
    await client.query("SELECT set_config('app.current_cafe_id', '', true)");

    // 1. Super Admin
    await client.query(
      `INSERT INTO users (email, password_hash, full_name, role, cafe_id, is_active, must_change_password)
       VALUES ($1, $2, $3, 'SUPER_ADMIN', NULL, TRUE, FALSE)
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, is_active = TRUE, must_change_password = FALSE`,
      [superAdminEmail, superHash, 'Nordic Platform Super Admin']
    );

    // 2. ABC Cafe (Stockholm, Custom 3D, Safe Sweden MVP)
    const abcRes = await client.query(
      `INSERT INTO cafes (
         name, slug, status, primary_color, secondary_color, website_style, default_locale,
         supported_locales, address_line, postal_code, city, country, phone, contact_email,
         google_maps_url, google_reviews_url, org_number, dpa_signed, dpa_signed_at,
         privacy_policy_version, booking_retention_days, privacy_policy_sv, privacy_policy_en,
         enabled_services, pos_provider, pos_integration_status, pos_certified_skvfs,
         website_config, opening_hours
       )
       VALUES (
         'ABC Cafe', 'abc-cafe', 'ACTIVE', '#1E293B', '#B45309', 'CUSTOM_3D', 'sv',
         ARRAY['sv', 'en'], 'Drottninggatan 42', '111 21', 'Stockholm', 'SE', '+46 8 555 0101', 'hej@abccafe.se',
         'https://maps.google.com/?q=Drottninggatan+42+Stockholm', 'https://search.google.com/local/writereview',
         '559100-1122', TRUE, NOW(), '1.0', 90,
         'ABC Cafe (org.nr 559100-1122) behandlar dina personuppgifter i enlighet med GDPR för att hantera bordsbokningar. Uppgifter raderas automatiskt efter 90 dagar.',
         'ABC Cafe (reg. 559100-1122) processes your personal data under GDPR to manage table reservations. Records are automatically anonymized after 90 days.',
         '{"customWebsite":true,"qrMenuView":true,"qrMenuOrder":false,"tableBooking":true,"posPayment":false}'::jsonb,
         NULL, 'NONE', FALSE,
         $1::jsonb, $2::jsonb
       )
       ON CONFLICT (slug) DO UPDATE SET status = 'ACTIVE'
       RETURNING id`,
      [
        JSON.stringify({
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
        }),
        JSON.stringify({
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
        }),
      ]
    );
    const abcId = abcRes.rows[0].id;

    await client.query(
      `INSERT INTO users (cafe_id, email, password_hash, full_name, role, is_active, must_change_password)
       VALUES
         ($1, 'admin@abccafe.se', $2, 'Astrid Lindqvist', 'CAFE_ADMIN', TRUE, FALSE),
         ($1, 'staff@abccafe.se', $3, 'Erik Johansson', 'CAFE_STAFF', TRUE, FALSE)
       ON CONFLICT (email) DO UPDATE
       SET cafe_id = EXCLUDED.cafe_id,
           password_hash = EXCLUDED.password_hash,
           is_active = TRUE,
           must_change_password = FALSE`,
      [abcId, adminHash, staffHash]
    );

    const catFikaRes = await client.query(
      `INSERT INTO menu_categories (cafe_id, name_sv, name_en, description_sv, description_en, sort_order)
       VALUES ($1, 'Hantverksfika & Bakverk', 'Artisan Fika & Pastries',
         'Bakat från grunden varje morgon med svenskt smör och ekologiskt mjöl.',
         'Baked from scratch every morning with Swedish butter and organic flour.', 1)
       ON CONFLICT (cafe_id, name_sv) DO UPDATE SET name_en = EXCLUDED.name_en
       RETURNING id`,
      [abcId]
    );
    const catCoffeeRes = await client.query(
      `INSERT INTO menu_categories (cafe_id, name_sv, name_en, description_sv, description_en, sort_order)
       VALUES ($1, 'Specialkaffe & Brygg', 'Specialty Coffee & Brews',
         'Ljusrostat enligt nordisk tradition.',
         'Light-roasted in the Nordic tradition.', 2)
       ON CONFLICT (cafe_id, name_sv) DO UPDATE SET name_en = EXCLUDED.name_en
       RETURNING id`,
      [abcId]
    );

    const abcItemsCount = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM menu_items WHERE cafe_id = $1',
      [abcId]
    );
    if (abcItemsCount.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO menu_items (cafe_id, category_id, name_sv, name_en, description_sv, description_en, price_ore, vat_rate_bps, dietary_tags, allergens, sort_order)
         VALUES
           ($1, $2, 'Klassisk Kanelbulle', 'Classic Cardamom & Cinnamon Bun', 'Surdegsbulle med nymalen kardemumma, kanel och pärlsocker.', 'Sourdough bun with freshly ground cardamom, cinnamon, and pearl sugar.', 4500, 1200, ARRAY['vegetarian'], ARRAY['gluten','milk'], 1),
           ($1, $2, 'Vegansk Kardemummabulle', 'Vegan Cardamom Knot', 'Bakad med havremjölk och ekologisk rapsolja.', 'Baked with oat milk and organic rapeseed oil.', 4800, 1200, ARRAY['vegan','lactose_free'], ARRAY['gluten'], 2),
           ($1, $3, 'Handbryggt Filterkaffe', 'Hand-Poured V60 Filter Coffee', 'Etiopien Guji — toner av jasmin, bergamott och persika.', 'Ethiopia Guji — notes of jasmine, bergamot, and white peach.', 5200, 1200, ARRAY['vegan','gluten_free','lactose_free'], ARRAY[]::text[], 1),
           ($1, $3, 'Havrelatte', 'Swedish Oat Latte', 'Dubbel espresso med ångad svensk barista-havredryck.', 'Double espresso with steamed Swedish barista oat milk.', 5800, 1200, ARRAY['vegan','lactose_free'], ARRAY[]::text[], 2)`,
        [abcId, catFikaRes.rows[0].id, catCoffeeRes.rows[0].id]
      );
    }

    for (const t of [
      { tableNumber: 'T1', label: 'Window Seat', capacity: 2 },
      { tableNumber: 'T2', label: 'Corner Table', capacity: 4 },
      { tableNumber: 'T3', label: 'Lounge', capacity: 6 },
      { tableNumber: 'Patio-1', label: 'Outdoor Patio', capacity: 4 },
    ]) {
      await client.query(
        `INSERT INTO cafe_tables (cafe_id, table_number, label, capacity, qr_token, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (cafe_id, table_number) DO NOTHING`,
        [abcId, t.tableNumber, t.label, t.capacity, crypto.randomBytes(16).toString('hex')]
      );
    }

    // 3. XYZ Cafe (Göteborg, Certified SKVFS 2021:17 POS Enabled)
    const xyzRes = await client.query(
      `INSERT INTO cafes (
         name, slug, status, primary_color, secondary_color, website_style, default_locale,
         supported_locales, address_line, postal_code, city, country, phone, contact_email,
         org_number, dpa_signed, dpa_signed_at, privacy_policy_version, booking_retention_days,
         privacy_policy_sv, privacy_policy_en, enabled_services, pos_provider,
         pos_integration_status, pos_certified_skvfs, pos_merchant_ref, website_config, opening_hours
       )
       VALUES (
         'XYZ Cafe', 'xyz-cafe', 'ACTIVE', '#0F172A', '#059669', 'STANDARD_TEMPLATE', 'sv',
         ARRAY['sv', 'en'], 'Avenyn 18', '411 36', 'Göteborg', 'SE', '+46 31 555 0202', 'info@xyzcafe.se',
         '559200-3344', TRUE, NOW(), '1.0', 90,
         'XYZ Cafe (org.nr 559200-3344) behandlar personuppgifter enligt GDPR och Bokföringslagen (7 år för kassakvitton).',
         'XYZ Cafe (reg. 559200-3344) processes personal data under GDPR and the Swedish Accounting Act (7 years for fiscal receipts).',
         '{"customWebsite":true,"qrMenuView":true,"qrMenuOrder":true,"tableBooking":true,"posPayment":true}'::jsonb,
         'TRIVEK_SE', 'ACTIVE', TRUE, 'TRV-GBG-9042',
         $1::jsonb, $2::jsonb
       )
       ON CONFLICT (slug) DO UPDATE SET status = 'ACTIVE'
       RETURNING id`,
      [
        JSON.stringify({
          hero: {
            headlineSv: 'Modernt Rosteri & Bistro i Göteborg',
            headlineEn: 'Modern Roastery & Bistro in Gothenburg',
            subheadSv: 'Snabb QR-beställning med certifierad svensk kassa.',
            subheadEn: 'Fast QR table ordering with certified Swedish fiscal POS.',
          },
          story: {
            sv: 'På Avenyn 18 kombinerar XYZ Cafe nordisk bistroklassiker med certifierad bordsbeställning.',
            en: 'On Avenyn 18, XYZ Cafe pairs Nordic bistro classics with seamless QR table ordering powered by a certified Swedish POS.',
          },
          socialLinks: { instagram: 'https://instagram.com/xyzcafe.se', facebook: '' },
        }),
        JSON.stringify({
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
        }),
      ]
    );
    const xyzId = xyzRes.rows[0].id;

    await client.query(
      `INSERT INTO users (cafe_id, email, password_hash, full_name, role, is_active, must_change_password)
       VALUES ($1, 'admin@xyzcafe.se', $2, 'Sven Bergström', 'CAFE_ADMIN', TRUE, FALSE)
       ON CONFLICT (email) DO UPDATE
       SET cafe_id = EXCLUDED.cafe_id,
           password_hash = EXCLUDED.password_hash,
           is_active = TRUE,
           must_change_password = FALSE`,
      [xyzId, adminHash]
    );

    const catXyzRes = await client.query(
      `INSERT INTO menu_categories (cafe_id, name_sv, name_en, sort_order)
       VALUES ($1, 'Bistro & Kaffe', 'Bistro & Coffee', 1)
       ON CONFLICT (cafe_id, name_sv) DO UPDATE SET name_en = EXCLUDED.name_en
       RETURNING id`,
      [xyzId]
    );

    const xyzItemsCount = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM menu_items WHERE cafe_id = $1',
      [xyzId]
    );
    if (xyzItemsCount.rows[0].cnt === 0) {
      await client.query(
        `INSERT INTO menu_items (cafe_id, category_id, name_sv, name_en, description_sv, description_en, price_ore, vat_rate_bps, dietary_tags, allergens, pos_sku, sort_order)
         VALUES
           ($1, $2, 'Räkmacka på Surdegsråg', 'West Coast Shrimp Sandwich', 'Handskalade räkor, dillmajonnäs och ekologiskt ägg.', 'Hand-peeled shrimp, dill mayo, and organic egg on sourdough rye.', 16500, 1200, ARRAY[]::text[], ARRAY['crustaceans','eggs','gluten'], 'XYZ-SHRIMP-01', 1),
           ($1, $2, 'Flat White', 'Flat White', 'Dubbel espresso med silkeslen mjölk.', 'Double espresso with microfoam milk.', 4900, 1200, ARRAY['gluten_free'], ARRAY['milk'], 'XYZ-FW-01', 2)`,
        [xyzId, catXyzRes.rows[0].id]
      );
    }

    for (const t of [
      { tableNumber: 'B1', label: 'Avenyn Window', capacity: 4 },
      { tableNumber: 'B2', label: 'Roastery Counter', capacity: 2 },
    ]) {
      await client.query(
        `INSERT INTO cafe_tables (cafe_id, table_number, label, capacity, qr_token, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (cafe_id, table_number) DO NOTHING`,
        [xyzId, t.tableNumber, t.label, t.capacity, crypto.randomBytes(16).toString('hex')]
      );
    }

    await client.query('COMMIT');
    console.log('Seed completed successfully.');
    console.log('--- Provisioned Credentials ---');
    console.log(`SUPER_ADMIN : ${superAdminEmail} / ${superAdminPass}`);
    console.log(`ABC_ADMIN   : admin@abccafe.se / ${cafeAdminPass}`);
    console.log(`ABC_STAFF   : staff@abccafe.se / ${cafeStaffPass}`);
    console.log(`XYZ_ADMIN   : admin@xyzcafe.se / ${cafeAdminPass}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
