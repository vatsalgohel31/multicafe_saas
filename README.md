# FikaOS — Multi-Cafe SaaS Platform (Sweden)

Production-ready 2-layer multi-tenant SaaS platform engineered for Swedish cafes with EU-hosted PostgreSQL 15+ Row-Level Security (RLS), Prisma ORM, a 4-Gate Express API, JWT/bcrypt authentication, Cloudinary signed media uploads, `qrcode.react` printable QR menus, GDPR/IMY compliance, and Skatteverket SKVFS 2021:17 POS guardrails.

## Architecture Overview

- **Layer 1 (Custom Brand Showcase)**: Tenant-branded website (`STANDARD_TEMPLATE` or `CUSTOM_3D` interactive perspective hero), Google Business Profile links, opening hours (`Europe/Stockholm`), Cloudinary CDN gallery, and opt-in GDPR cookie consent banner.
- **Layer 2 (Standardized Operations)**: Bilingual (`sv`/`en`) View-Only QR Menu, GDPR-gated Table Reservations, Cafe Admin Panel (dynamic sidebar tabs driven by `enabled_services` & role), Printable Table QR Generator (`qrcode.react`), and IMY DSAR Export/Erasure tools.
- **Super Admin Panel (`/super-admin`)**: Tenant onboarding, GDPR DPA activation gate, Gate 2 service flag matrix, SKVFS 2021:17 POS partner configuration, Cafe Admin provisioning (`mustChangePassword: true`), and platform audit logs.

## 4-Gate Express Middleware Pipeline

1. **Gate 1 (`resolveTenant`)**: Resolves `:slug` or `Host` custom domain (`404 CAFE_NOT_FOUND`, `403 CAFE_INACTIVE`).
2. **Gate 2 (`requireService`)**: Enforces `enabled_services` JSONB flags (`403 SERVICE_REVOKED`).
3. **Gate 3 (`requireRole`)**: Validates in-memory Access JWT, enforces `mustChangePassword === false`, binds `CAFE_ADMIN`/`CAFE_STAFF` to their `cafeId` (`403 TENANT_MISMATCH`), and binds PostgreSQL `SET LOCAL app.current_role` / `app.current_cafe_id` inside Prisma transactions.
4. **Gate 4 (Sweden Compliance)**: Enforces `privacyNoticeAccepted: true` on bookings and blocks `POST /api/public/:slug/orders` (`403 SKATTEVERKET_POS_REQUIRED`) unless `posPayment`, `qrMenuOrder`, `posIntegrationStatus === 'ACTIVE'`, and `posCertifiedSkvfs === true`.

## Local Setup

### 1. Database & Backend (`backend/`)
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

Run backend test suite:
```bash
npm test
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Build production bundle:
```bash
npm run build
```

## Database Artifacts
- [docs/database/schema.sql](docs/database/schema.sql) — 9 Enums, 13 Tables, Swedish VAT/öre CHECK constraints, 37 `FORCE ROW LEVEL SECURITY` policies.
- [docs/database/schema.prisma](docs/database/schema.prisma) — Synchronized 1-to-1 Prisma schema.
