-- ============================================================================
-- Non-Superuser Application Role Provisioning for PostgreSQL RLS Enforcement
-- ============================================================================
-- Run ONCE as the database owner / superuser AFTER `npx prisma migrate deploy`.
-- Replace 'REPLACE_WITH_STRONG_PASSWORD' before running in EU production.
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cafe_saas_app') THEN
        CREATE ROLE cafe_saas_app
            LOGIN
            PASSWORD 'REPLACE_WITH_STRONG_PASSWORD'
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOBYPASSRLS;
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO cafe_saas_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO cafe_saas_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO cafe_saas_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cafe_saas_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO cafe_saas_app;
