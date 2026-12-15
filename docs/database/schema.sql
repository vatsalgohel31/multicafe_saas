-- ============================================================================
-- Multi-Cafe SaaS Platform (Sweden) — Production PostgreSQL 15+ Schema & RLS
-- ============================================================================
-- Target Region : EU (Stockholm eu-north-1 / Frankfurt eu-central-1)
-- Compliance    : Skatteverket (Kassaregister & SKVFS 2021:17), GDPR / IMY
-- Stack         : PostgreSQL 15+, Prisma ORM, Node.js + Express, JWT + bcrypt
-- Multi-Tenancy : Shared database, shared schema, strict cafe_id + Postgres RLS
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. EXTENSIONS
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 2. CUSTOM ENUM TYPES (9 Enums)
-- ----------------------------------------------------------------------------
CREATE TYPE cafe_status AS ENUM (
    'DRAFT',
    'ACTIVE',
    'SUSPENDED'
);

CREATE TYPE website_style AS ENUM (
    'STANDARD_TEMPLATE',
    'CUSTOM_3D'
);

CREATE TYPE pos_integration_status AS ENUM (
    'NONE',
    'CONFIGURING',
    'ACTIVE',
    'REVOKED'
);

CREATE TYPE user_role AS ENUM (
    'SUPER_ADMIN',
    'CAFE_ADMIN',
    'CAFE_STAFF'
);

CREATE TYPE booking_status AS ENUM (
    'PENDING',
    'CONFIRMED',
    'CANCELLED',
    'COMPLETED',
    'NO_SHOW'
);

CREATE TYPE order_status AS ENUM (
    'PENDING_POS',
    'PAID',
    'PREPARING',
    'SERVED',
    'CANCELLED',
    'REFUNDED'
);

CREATE TYPE payment_method AS ENUM (
    'SWISH',
    'CARD',
    'POS_TERMINAL'
);

CREATE TYPE gdpr_request_type AS ENUM (
    'EXPORT',
    'DELETE',
    'ANONYMIZE'
);

CREATE TYPE gdpr_request_status AS ENUM (
    'COMPLETED',
    'FAILED'
);

-- ----------------------------------------------------------------------------
-- 3. UTILITY TRIGGER FUNCTION (updated_at)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 4. RLS SESSION HELPER FUNCTIONS
--    Express sets these via `SET LOCAL` inside each Prisma transaction.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_current_role()
RETURNS TEXT AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_role', TRUE), '');
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION app_current_cafe_id()
RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_cafe_id', TRUE), '')::UUID;
END;
$$ LANGUAGE plpgsql STABLE;

-- ----------------------------------------------------------------------------
-- 5. TABLES (13 Tables)
-- ----------------------------------------------------------------------------

-- 5.1 CAFES (Root Tenant Table)
CREATE TABLE cafes (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                    VARCHAR(150) NOT NULL,
    slug                    VARCHAR(100) NOT NULL UNIQUE,
    custom_domain           VARCHAR(255) UNIQUE,
    status                  cafe_status NOT NULL DEFAULT 'DRAFT',

    -- Layer 1 Branding & Showcase Website
    logo_url                TEXT,
    logo_public_id          VARCHAR(255),
    primary_color           VARCHAR(7) NOT NULL DEFAULT '#1F2937',
    secondary_color         VARCHAR(7) NOT NULL DEFAULT '#D97706',
    website_style           website_style NOT NULL DEFAULT 'STANDARD_TEMPLATE',
    default_locale          VARCHAR(5) NOT NULL DEFAULT 'sv',
    supported_locales       TEXT[] NOT NULL DEFAULT ARRAY['sv', 'en'],
    website_config          JSONB NOT NULL DEFAULT '{}'::JSONB,

    -- Google Business Profile & Location
    google_place_id         VARCHAR(255),
    google_maps_url         TEXT,
    google_reviews_url      TEXT,
    address_line            VARCHAR(255),
    postal_code             VARCHAR(20),
    city                    VARCHAR(100),
    country                 CHAR(2) NOT NULL DEFAULT 'SE',
    phone                   VARCHAR(30),
    contact_email           VARCHAR(255),
    opening_hours           JSONB NOT NULL DEFAULT '{}'::JSONB,

    -- Gate 2: Runtime Service Flags (Safe Sweden MVP defaults)
    enabled_services        JSONB NOT NULL DEFAULT '{
        "customWebsite": true,
        "qrMenuView": true,
        "qrMenuOrder": false,
        "tableBooking": true,
        "posPayment": false
    }'::JSONB,

    -- Gate 4: GDPR / IMY Compliance
    org_number              VARCHAR(20),
    dpa_signed              BOOLEAN NOT NULL DEFAULT FALSE,
    dpa_signed_at           TIMESTAMPTZ,
    dpa_document_url        TEXT,
    privacy_policy_sv       TEXT,
    privacy_policy_en       TEXT,
    privacy_policy_version  VARCHAR(20) NOT NULL DEFAULT '1.0',
    booking_retention_days  INTEGER NOT NULL DEFAULT 90,

    -- Gate 4: Skatteverket SKVFS 2021:17 POS Certification Guard
    pos_provider            VARCHAR(50),
    pos_integration_status  pos_integration_status NOT NULL DEFAULT 'NONE',
    pos_certified_skvfs     BOOLEAN NOT NULL DEFAULT FALSE,
    pos_merchant_ref        VARCHAR(255),

    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_cafes_slug_format
        CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    CONSTRAINT chk_cafes_primary_color_hex
        CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT chk_cafes_secondary_color_hex
        CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT chk_cafes_retention_days
        CHECK (booking_retention_days BETWEEN 7 AND 365),
    CONSTRAINT chk_cafes_dpa_timestamp
        CHECK (dpa_signed = FALSE OR dpa_signed_at IS NOT NULL),
    CONSTRAINT chk_cafes_pos_provider_when_certified
        CHECK (pos_certified_skvfs = FALSE OR pos_provider IS NOT NULL)
);

CREATE INDEX idx_cafes_status ON cafes (status);
CREATE INDEX idx_cafes_enabled_services_gin ON cafes USING GIN (enabled_services);

CREATE TRIGGER trg_cafes_updated_at
    BEFORE UPDATE ON cafes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.2 USERS (Super Admin, Cafe Admins, Cafe Staff)
CREATE TABLE users (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID REFERENCES cafes (id) ON DELETE CASCADE,
    email                   VARCHAR(255) NOT NULL UNIQUE,
    password_hash           TEXT NOT NULL,
    full_name               VARCHAR(150) NOT NULL,
    role                    user_role NOT NULL,
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password    BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at           TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_users_role_tenant_binding CHECK (
        (role = 'SUPER_ADMIN' AND cafe_id IS NULL) OR
        (role IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id IS NOT NULL)
    )
);

CREATE INDEX idx_users_cafe_id ON users (cafe_id);
CREATE INDEX idx_users_role ON users (role);

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.3 REFRESH TOKENS (JWT Session Rotation & Revocation)
CREATE TABLE refresh_tokens (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash              CHAR(64) NOT NULL UNIQUE,
    expires_at              TIMESTAMPTZ NOT NULL,
    revoked_at              TIMESTAMPTZ,
    user_agent              VARCHAR(255),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens (expires_at);

-- 5.4 CAFE GALLERY IMAGES (Layer 1 Showcase Media — Cloudinary)
CREATE TABLE cafe_gallery_images (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    image_url               TEXT NOT NULL,
    cloudinary_public_id    VARCHAR(255) NOT NULL,
    caption_sv              VARCHAR(255),
    caption_en              VARCHAR(255),
    sort_order              INTEGER NOT NULL DEFAULT 0,
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gallery_cafe_order ON cafe_gallery_images (cafe_id, sort_order);

-- 5.5 MENU CATEGORIES (Layer 2 QR Menu)
CREATE TABLE menu_categories (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    name_sv                 VARCHAR(120) NOT NULL,
    name_en                 VARCHAR(120),
    description_sv          TEXT,
    description_en          TEXT,
    sort_order              INTEGER NOT NULL DEFAULT 0,
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_menu_categories_cafe_name_sv UNIQUE (cafe_id, name_sv)
);

CREATE INDEX idx_menu_categories_cafe_order ON menu_categories (cafe_id, sort_order);

CREATE TRIGGER trg_menu_categories_updated_at
    BEFORE UPDATE ON menu_categories
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.6 MENU ITEMS (Layer 2 QR Menu Items — SEK öre + Swedish VAT)
CREATE TABLE menu_items (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    category_id             UUID NOT NULL REFERENCES menu_categories (id) ON DELETE CASCADE,
    name_sv                 VARCHAR(150) NOT NULL,
    name_en                 VARCHAR(150),
    description_sv          TEXT,
    description_en          TEXT,
    -- Price stored in Swedish öre (1 SEK = 100 öre), VAT-inclusive as displayed to Swedish consumers
    price_ore               INTEGER NOT NULL,
    -- Sweden statutory VAT rates in basis points: 1200 = 12% (food/cafe), 2500 = 25% (alcohol/other), 600 = 6%, 0 = 0%
    vat_rate_bps            INTEGER NOT NULL DEFAULT 1200,
    dietary_tags            TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    allergens               TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    image_url               TEXT,
    image_public_id         VARCHAR(255),
    is_available            BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order              INTEGER NOT NULL DEFAULT 0,
    pos_sku                 VARCHAR(100),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_menu_items_price_non_negative CHECK (price_ore >= 0),
    CONSTRAINT chk_menu_items_valid_se_vat CHECK (vat_rate_bps IN (0, 600, 1200, 2500))
);

CREATE INDEX idx_menu_items_cafe_category ON menu_items (cafe_id, category_id, sort_order);
CREATE INDEX idx_menu_items_cafe_available ON menu_items (cafe_id, is_available);

CREATE TRIGGER trg_menu_items_updated_at
    BEFORE UPDATE ON menu_items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.7 CAFE TABLES (Physical Tables & QR Code Targets for qrcode.react)
CREATE TABLE cafe_tables (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    table_number            VARCHAR(20) NOT NULL,
    label                   VARCHAR(100),
    capacity                INTEGER NOT NULL DEFAULT 2,
    qr_token                VARCHAR(64) NOT NULL UNIQUE,
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_cafe_tables_cafe_number UNIQUE (cafe_id, table_number),
    CONSTRAINT chk_cafe_tables_capacity CHECK (capacity BETWEEN 1 AND 100)
);

CREATE INDEX idx_cafe_tables_cafe_active ON cafe_tables (cafe_id, is_active);

CREATE TRIGGER trg_cafe_tables_updated_at
    BEFORE UPDATE ON cafe_tables
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.8 TABLE BOOKINGS (Layer 2 Table Reservations — Contains GDPR PII)
CREATE TABLE table_bookings (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    table_id                UUID REFERENCES cafe_tables (id) ON DELETE SET NULL,
    booking_reference       VARCHAR(20) NOT NULL,
    customer_name           VARCHAR(150) NOT NULL,
    customer_phone          VARCHAR(30) NOT NULL,
    customer_email          VARCHAR(255),
    booking_date            DATE NOT NULL,
    time_slot               TIME NOT NULL,
    duration_minutes        INTEGER NOT NULL DEFAULT 90,
    guest_count             INTEGER NOT NULL,
    special_requests        TEXT,
    status                  booking_status NOT NULL DEFAULT 'PENDING',

    -- GDPR Integritetspolicy Consent Capture
    privacy_notice_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    privacy_notice_version  VARCHAR(20) NOT NULL DEFAULT '1.0',
    consent_recorded_at     TIMESTAMPTZ,
    gdpr_anonymized_at      TIMESTAMPTZ,

    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_table_bookings_cafe_ref UNIQUE (cafe_id, booking_reference),
    CONSTRAINT chk_table_bookings_guests CHECK (guest_count BETWEEN 1 AND 100),
    CONSTRAINT chk_table_bookings_duration CHECK (duration_minutes BETWEEN 15 AND 480),
    CONSTRAINT chk_table_bookings_privacy_consent CHECK (
        privacy_notice_accepted = TRUE OR gdpr_anonymized_at IS NOT NULL
    )
);

CREATE INDEX idx_table_bookings_cafe_date_status
    ON table_bookings (cafe_id, booking_date, status);

-- Dedicated GDPR DSAR Lookup Indexes
CREATE INDEX idx_table_bookings_cafe_email_lower
    ON table_bookings (cafe_id, LOWER(customer_email));
CREATE INDEX idx_table_bookings_cafe_phone
    ON table_bookings (cafe_id, customer_phone);

CREATE TRIGGER trg_table_bookings_updated_at
    BEFORE UPDATE ON table_bookings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.9 ORDERS (Phase 2: POS-Linked Ordering & Skatteverket SKVFS 2021:17 Fiscalization)
-- Blocked at Gate 2 & Gate 4 unless cafe has enabled_services.posPayment = true
-- AND pos_integration_status = 'ACTIVE' AND pos_certified_skvfs = true.
CREATE TABLE orders (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    table_id                UUID REFERENCES cafe_tables (id) ON DELETE SET NULL,
    order_number            VARCHAR(30) NOT NULL,

    -- Optional customer PII (anonymized on GDPR delete while retaining fiscal totals)
    customer_name           VARCHAR(150),
    customer_phone          VARCHAR(30),
    customer_email          VARCHAR(255),

    -- Amounts in Swedish öre (total_ore = subtotal_ore + vat_total_ore)
    subtotal_ore            INTEGER NOT NULL,
    vat_total_ore           INTEGER NOT NULL,
    total_ore               INTEGER NOT NULL,
    currency                CHAR(3) NOT NULL DEFAULT 'SEK',

    status                  order_status NOT NULL DEFAULT 'PENDING_POS',
    payment_method          payment_method,
    payment_provider_ref    VARCHAR(255),

    -- Certified Swedish POS / Skatteverket Receipt Metadata
    pos_order_id            VARCHAR(255),
    pos_receipt_number      VARCHAR(120),
    pos_receipt_url         TEXT,
    pos_control_unit_id     VARCHAR(120),
    pos_synced_at           TIMESTAMPTZ,

    gdpr_anonymized_at      TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_orders_cafe_order_number UNIQUE (cafe_id, order_number),
    CONSTRAINT chk_orders_amounts CHECK (
        subtotal_ore >= 0 AND
        vat_total_ore >= 0 AND
        total_ore = subtotal_ore + vat_total_ore
    )
);

CREATE INDEX idx_orders_cafe_created ON orders (cafe_id, created_at DESC);
CREATE INDEX idx_orders_cafe_status ON orders (cafe_id, status);
CREATE INDEX idx_orders_cafe_email_lower ON orders (cafe_id, LOWER(customer_email));
CREATE INDEX idx_orders_cafe_phone ON orders (cafe_id, customer_phone);

CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5.10 ORDER ITEMS (Immutable Snapshot Lines for Fiscal Integrity)
CREATE TABLE order_items (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    order_id                UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    menu_item_id            UUID REFERENCES menu_items (id) ON DELETE SET NULL,
    item_name_snapshot      VARCHAR(150) NOT NULL,
    unit_price_ore          INTEGER NOT NULL,
    vat_rate_bps            INTEGER NOT NULL DEFAULT 1200,
    quantity                INTEGER NOT NULL,
    line_total_ore          INTEGER NOT NULL,
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_order_items_qty CHECK (quantity > 0),
    CONSTRAINT chk_order_items_price CHECK (unit_price_ore >= 0),
    CONSTRAINT chk_order_items_line_total CHECK (line_total_ore = unit_price_ore * quantity),
    CONSTRAINT chk_order_items_valid_se_vat CHECK (vat_rate_bps IN (0, 600, 1200, 2500))
);

CREATE INDEX idx_order_items_order_id ON order_items (order_id);
CREATE INDEX idx_order_items_cafe_id ON order_items (cafe_id);

-- 5.11 GDPR REQUESTS (IMY Data Subject Access/Erasure Audit Trail — Zero Raw PII)
CREATE TABLE gdpr_requests (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    handled_by_user_id      UUID REFERENCES users (id) ON DELETE SET NULL,
    request_type            gdpr_request_type NOT NULL,
    -- SHA-256 hash of normalized (lowercase/trimmed) email or E.164 phone
    subject_identifier_hash CHAR(64) NOT NULL,
    records_affected        INTEGER NOT NULL DEFAULT 0,
    status                  gdpr_request_status NOT NULL DEFAULT 'COMPLETED',
    notes                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_gdpr_requests_affected CHECK (records_affected >= 0)
);

CREATE INDEX idx_gdpr_requests_cafe_created ON gdpr_requests (cafe_id, created_at DESC);

-- 5.12 AUDIT LOGS (Platform & Cafe Admin Security Trail)
CREATE TABLE audit_logs (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID REFERENCES cafes (id) ON DELETE SET NULL,
    actor_user_id           UUID REFERENCES users (id) ON DELETE SET NULL,
    action                  VARCHAR(100) NOT NULL,
    entity_type             VARCHAR(50) NOT NULL,
    entity_id               UUID,
    metadata                JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_cafe_created ON audit_logs (cafe_id, created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs (action);

-- 5.13 COOKIE CONSENT LOGS (Anonymous Opt-In Proof — Zero PII)
CREATE TABLE cookie_consent_logs (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cafe_id                 UUID NOT NULL REFERENCES cafes (id) ON DELETE CASCADE,
    consent_token           VARCHAR(64) NOT NULL,
    essential               BOOLEAN NOT NULL DEFAULT TRUE,
    analytics               BOOLEAN NOT NULL DEFAULT FALSE,
    marketing               BOOLEAN NOT NULL DEFAULT FALSE,
    policy_version          VARCHAR(20) NOT NULL DEFAULT '1.0',
    recorded_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cookie_consent_cafe_token ON cookie_consent_logs (cafe_id, consent_token);

-- ----------------------------------------------------------------------------
-- 6. ROW-LEVEL SECURITY (RLS) POLICIES (37 Policies)
--    Gate 3 Database-Level Tenant Isolation
-- ----------------------------------------------------------------------------
-- IMPORTANT:
-- In production, connect Express/Prisma using a NON-SUPERUSER role (`cafe_saas_app`)
-- without BYPASSRLS so PostgreSQL enforces every policy below unconditionally.

-- Enable & Force RLS across all tenant tables
ALTER TABLE cafes               ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafes               FORCE ROW LEVEL SECURITY;

ALTER TABLE users               ENABLE ROW LEVEL SECURITY;
ALTER TABLE users               FORCE ROW LEVEL SECURITY;

ALTER TABLE cafe_gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_gallery_images FORCE ROW LEVEL SECURITY;

ALTER TABLE menu_categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_categories     FORCE ROW LEVEL SECURITY;

ALTER TABLE menu_items          ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items          FORCE ROW LEVEL SECURITY;

ALTER TABLE cafe_tables         ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_tables         FORCE ROW LEVEL SECURITY;

ALTER TABLE table_bookings      ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_bookings      FORCE ROW LEVEL SECURITY;

ALTER TABLE orders              ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders              FORCE ROW LEVEL SECURITY;

ALTER TABLE order_items         ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items         FORCE ROW LEVEL SECURITY;

ALTER TABLE gdpr_requests       ENABLE ROW LEVEL SECURITY;
ALTER TABLE gdpr_requests       FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_logs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs          FORCE ROW LEVEL SECURITY;

ALTER TABLE cookie_consent_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE cookie_consent_logs FORCE ROW LEVEL SECURITY;

-- 6.1 CAFES Policies (4)
CREATE POLICY cafes_super_admin_all ON cafes
    FOR ALL
    USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

-- Tenant resolution bootstrap & public storefront reads use role 'TENANT_RESOLVER' or 'PUBLIC'
CREATE POLICY cafes_tenant_resolver_select ON cafes
    FOR SELECT
    USING (app_current_role() = 'TENANT_RESOLVER');

CREATE POLICY cafes_tenant_scoped_select ON cafes
    FOR SELECT
    USING (
        app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF', 'PUBLIC')
        AND id = app_current_cafe_id()
    );

CREATE POLICY cafes_admin_scoped_update ON cafes
    FOR UPDATE
    USING (app_current_role() = 'CAFE_ADMIN' AND id = app_current_cafe_id())
    WITH CHECK (app_current_role() = 'CAFE_ADMIN' AND id = app_current_cafe_id());

-- 6.2 USERS Policies (4)
CREATE POLICY users_super_admin_all ON users
    FOR ALL
    USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

-- Dedicated login lookup context before JWT exists
CREATE POLICY users_auth_lookup_select ON users
    FOR SELECT
    USING (app_current_role() = 'AUTH_LOGIN');

CREATE POLICY users_cafe_admin_manage ON users
    FOR ALL
    USING (app_current_role() = 'CAFE_ADMIN' AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() = 'CAFE_ADMIN' AND cafe_id = app_current_cafe_id());

CREATE POLICY users_cafe_staff_read ON users
    FOR SELECT
    USING (app_current_role() = 'CAFE_STAFF' AND cafe_id = app_current_cafe_id());

-- 6.3 Standard Tenant-Isolated Policies (Gallery, Menu, Tables) (12)
-- cafe_gallery_images (3)
CREATE POLICY gallery_super_admin_all ON cafe_gallery_images
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY gallery_public_select ON cafe_gallery_images
    FOR SELECT USING (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id() AND is_active = TRUE);

CREATE POLICY gallery_cafe_admin_all ON cafe_gallery_images
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- menu_categories (3)
CREATE POLICY menu_categories_super_admin_all ON menu_categories
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY menu_categories_public_select ON menu_categories
    FOR SELECT USING (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id() AND is_active = TRUE);

CREATE POLICY menu_categories_cafe_all ON menu_categories
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- menu_items (3)
CREATE POLICY menu_items_super_admin_all ON menu_items
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY menu_items_public_select ON menu_items
    FOR SELECT USING (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id());

CREATE POLICY menu_items_cafe_all ON menu_items
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- cafe_tables (3)
CREATE POLICY cafe_tables_super_admin_all ON cafe_tables
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY cafe_tables_public_select ON cafe_tables
    FOR SELECT USING (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id() AND is_active = TRUE);

CREATE POLICY cafe_tables_cafe_all ON cafe_tables
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- 6.4 TABLE BOOKINGS Policies (3) (Public can INSERT only; never SELECT other guests' PII!)
CREATE POLICY bookings_super_admin_all ON table_bookings
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY bookings_public_insert ON table_bookings
    FOR INSERT WITH CHECK (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id());

CREATE POLICY bookings_cafe_all ON table_bookings
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- 6.5 ORDERS & ORDER ITEMS Policies (6)
CREATE POLICY orders_super_admin_all ON orders
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY orders_public_insert ON orders
    FOR INSERT WITH CHECK (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id());

CREATE POLICY orders_cafe_all ON orders
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

CREATE POLICY order_items_super_admin_all ON order_items
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY order_items_public_insert ON order_items
    FOR INSERT WITH CHECK (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id());

CREATE POLICY order_items_cafe_all ON order_items
    FOR ALL USING (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- 6.6 GDPR REQUESTS & AUDIT LOGS Policies (5)
CREATE POLICY gdpr_requests_super_admin_all ON gdpr_requests
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY gdpr_requests_cafe_admin_all ON gdpr_requests
    FOR ALL USING (app_current_role() = 'CAFE_ADMIN' AND cafe_id = app_current_cafe_id())
    WITH CHECK (app_current_role() = 'CAFE_ADMIN' AND cafe_id = app_current_cafe_id());

CREATE POLICY audit_logs_super_admin_all ON audit_logs
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY audit_logs_cafe_admin_select_insert ON audit_logs
    FOR SELECT USING (app_current_role() = 'CAFE_ADMIN' AND cafe_id = app_current_cafe_id());

CREATE POLICY audit_logs_cafe_insert ON audit_logs
    FOR INSERT WITH CHECK (app_current_role() IN ('CAFE_ADMIN', 'CAFE_STAFF') AND cafe_id = app_current_cafe_id());

-- 6.7 COOKIE CONSENT LOGS Policies (3)
CREATE POLICY cookie_consent_super_admin_all ON cookie_consent_logs
    FOR ALL USING (app_current_role() = 'SUPER_ADMIN')
    WITH CHECK (app_current_role() = 'SUPER_ADMIN');

CREATE POLICY cookie_consent_public_insert ON cookie_consent_logs
    FOR INSERT WITH CHECK (app_current_role() = 'PUBLIC' AND cafe_id = app_current_cafe_id());

CREATE POLICY cookie_consent_cafe_select ON cookie_consent_logs
    FOR SELECT USING (app_current_role() = 'CAFE_ADMIN' AND cafe_id = app_current_cafe_id());

-- ----------------------------------------------------------------------------
-- 7. NON-SUPERUSER APPLICATION ROLE (Run once by DB owner during provisioning)
-- ----------------------------------------------------------------------------
/*
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cafe_saas_app') THEN
        CREATE ROLE cafe_saas_app LOGIN PASSWORD 'CHANGE_ME_STRONG_PASSWORD' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO cafe_saas_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cafe_saas_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO cafe_saas_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cafe_saas_app;
*/

COMMIT;
