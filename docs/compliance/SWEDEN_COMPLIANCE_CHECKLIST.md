# Sweden Regulatory Compliance Readiness Checklist

## 1. Skatteverket Cash Register Rules (`Kassaregister` & `SKVFS 2021:17`)
- [x] **Safe Sweden MVP Defaults**: All newly onboarded cafes default to `qrMenuView: true`, `tableBooking: true`, `customWebsite: true`, `qrMenuOrder: false`, `posPayment: false`, `posIntegrationStatus: 'NONE'`, `posCertifiedSkvfs: false`.
- [x] **Hard Super Admin Service Lock**: `POST /api/super-admin/cafes` and `PATCH /api/super-admin/cafes/:cafeId/services` reject enabling `posPayment` or `qrMenuOrder` (`400 SKATTEVERKET_POS_REQUIRED`) unless a certified SKVFS 2021:17 Swedish POS partner is `ACTIVE`.
- [x] **Auto-Revocation on POS Deactivation**: Revoking or disabling POS in `PATCH /api/super-admin/cafes/:cafeId/pos` automatically revokes `qrMenuOrder` and `posPayment` in `enabled_services`.
- [x] **Gate 4 Checkout Guard**: `POST /api/public/:slug/orders` returns `403 SKATTEVERKET_POS_REQUIRED` unless `qrMenuOrder`, `posPayment`, `posIntegrationStatus === 'ACTIVE'`, and `posCertifiedSkvfs === true` all hold simultaneously.
- [x] **Swedish Öre & Statutory VAT Precision**: Menu prices stored as integer öre (`INTEGER >= 0`) with `vat_rate_bps` restricted by PostgreSQL `CHECK` constraint to Swedish statutory rates (`0`, `600`, `1200`, `2500`).

## 2. GDPR & IMY (`Integritetsskyddsmyndigheten`)
- [x] **EU Data Residency**: Hosted in EU (`eu-central-1` / `eu-north-1` / `arn1` / `fra1`), verified via `GET /api/super-admin/compliance-status`.
- [x] **DPA Onboarding Gate**: `cafes` cannot transition to `ACTIVE` without `dpa_signed = TRUE` (`400 DPA_REQUIRED_FOR_ACTIVE`, plus PostgreSQL `chk_cafes_dpa_timestamp`).
- [x] **Opt-In Cookie Consent**: Analytics/marketing cookies blocked by default until explicit visitor consent, recorded anonymously in `cookie_consent_logs` with zero PII.
- [x] **Integritetspolicy Route & Booking Consent**: `/:slug/privacy` is always accessible; `POST /api/public/:slug/bookings` requires `privacyNoticeAccepted: true` (enforced at Express Gate 4 + PostgreSQL `chk_table_bookings_privacy_consent`).
- [x] **DSAR Export & Erasure**: Cafe Admin (`CAFE_ADMIN`) can export portable JSON (`gdpr-export-YYYY-MM-DD.json`) and erase booking PII + anonymize order PII in a single ACID transaction, logging only a salted SHA-256 hash in `gdpr_requests`.
- [x] **Bokföringslagen (7-Year Retention)**: Anonymizing order PII clears `customer_name`, `customer_phone`, `customer_email` while keeping `subtotal_ore`, `vat_total_ore`, `total_ore`, and Skatteverket receipt metadata intact.
- [x] **Automated Retention Job**: `backend/src/jobs/retentionCron.js` anonymizes expired bookings older than `booking_retention_days` (CHECK `7..365`) and deletes expired refresh tokens.

## 3. Multi-Tenant Isolation (PostgreSQL RLS + App Binding)
- [x] **37 FORCE RLS Policies** across all 12 tenant tables.
- [x] **Non-Superuser App Role**: [provision_rls_role.sql](../database/provision_rls_role.sql) provisions `cafe_saas_app` with `NOSUPERUSER NOBYPASSRLS`.
- [x] **Transaction-Scoped `SET LOCAL`**: `withTenantRls` binds `app.current_role` and `app.current_cafe_id` per Prisma transaction.
