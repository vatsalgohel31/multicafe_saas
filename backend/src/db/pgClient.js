import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const { Client } = pg;

function isValidUrl(val) {
  return Boolean(val && !val.includes('CHANGE_ME_'));
}

function isLocalUrl(val) {
  return val.includes('localhost') || val.includes('127.0.0.1');
}

export function getDatabaseUrl() {
  const runtime = isValidUrl(process.env.DATABASE_URL) ? process.env.DATABASE_URL : null;
  const direct = isValidUrl(process.env.DIRECT_DATABASE_URL)
    ? process.env.DIRECT_DATABASE_URL
    : null;

  // Prefer explicit remote URL over a leftover localhost entry from local .env
  if (runtime && !isLocalUrl(runtime)) return runtime;
  if (direct && !isLocalUrl(direct)) return direct;

  const url = direct || runtime;
  if (!url) {
    throw new Error(
      'Missing valid DATABASE_URL or DIRECT_DATABASE_URL. Set $env:DATABASE_URL before running.'
    );
  }
  return url;
}

export function createPgClient(connectionString = getDatabaseUrl()) {
  const isLocal = isLocalUrl(connectionString) || connectionString.includes('sslmode=disable');

  const needsSsl =
    !isLocal &&
    (connectionString.includes('.render.com') ||
      connectionString.includes('sslmode=require') ||
      connectionString.includes('neon.tech') ||
      connectionString.includes('supabase') ||
      process.env.PGSSLMODE === 'require');

  return new Client({
    connectionString,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
  });
}
