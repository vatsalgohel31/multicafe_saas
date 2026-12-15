import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');

describe('Database Schema & RLS Specification Integrity', () => {
  const schemaSql = fs.readFileSync(path.join(rootDir, 'docs', 'database', 'schema.sql'), 'utf8');
  const migrationSql = fs.readFileSync(
    path.join(
      rootDir,
      'backend',
      'prisma',
      'migrations',
      '20261212000000_init_schema',
      'migration.sql'
    ),
    'utf8'
  );
  const docsPrisma = fs.readFileSync(
    path.join(rootDir, 'docs', 'database', 'schema.prisma'),
    'utf8'
  );
  const backendPrisma = fs.readFileSync(
    path.join(rootDir, 'backend', 'prisma', 'schema.prisma'),
    'utf8'
  );

  it('contains exact 9 PostgreSQL ENUM types, 13 tables, and 37 RLS policies', () => {
    const enumMatches = schemaSql.match(/CREATE TYPE\s+\w+\s+AS ENUM/g) || [];
    const tableMatches = schemaSql.match(/CREATE TABLE\s+\w+\s*\(/g) || [];
    const policyMatches = schemaSql.match(/CREATE POLICY\s+\w+\s+ON\s+\w+/g) || [];
    const forceRlsMatches = schemaSql.match(/FORCE ROW LEVEL SECURITY;/g) || [];

    expect(enumMatches).toHaveLength(9);
    expect(tableMatches).toHaveLength(13);
    expect(policyMatches).toHaveLength(37);
    expect(forceRlsMatches).toHaveLength(12);
  });

  it('keeps migration.sql synchronized with docs/database/schema.sql', () => {
    const migrationPolicies = migrationSql.match(/CREATE POLICY\s+\w+\s+ON\s+\w+/g) || [];
    const migrationTables = migrationSql.match(/CREATE TABLE\s+\w+\s*\(/g) || [];
    expect(migrationTables).toHaveLength(13);
    expect(migrationPolicies).toHaveLength(37);
  });

  it('keeps backend/prisma/schema.prisma models and enums synchronized with docs/database/schema.prisma', () => {
    const docsModels = docsPrisma.match(/^model\s+\w+/gm) || [];
    const backendModels = backendPrisma.match(/^model\s+\w+/gm) || [];
    const docsEnums = docsPrisma.match(/^enum\s+\w+/gm) || [];
    const backendEnums = backendPrisma.match(/^enum\s+\w+/gm) || [];

    expect(docsModels).toHaveLength(13);
    expect(backendModels).toEqual(docsModels);
    expect(docsEnums).toHaveLength(9);
    expect(backendEnums).toEqual(docsEnums);
  });
});
