import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPgClient } from './pgClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const client = createPgClient();
  await client.connect();

  try {
    const check = await client.query(
      "SELECT to_regclass('public.cafes') AS cafes_table, to_regclass('public.users') AS users_table"
    );
    const { cafes_table: cafesTable, users_table: usersTable } = check.rows[0];

    if (cafesTable && usersTable) {
      const policies = await client.query(
        "SELECT COUNT(*)::int AS cnt FROM pg_policies WHERE schemaname = 'public'"
      );
      console.log(
        `Schema already present (cafes & users exist, ${policies.rows[0].cnt} RLS policies active).`
      );
      return;
    }

    const schemaPath = path.resolve(__dirname, '../../../docs/database/schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    console.log('Applying docs/database/schema.sql to PostgreSQL...');
    await client.query(sql);
    console.log('Schema applied successfully.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Schema migration failed:', err.message);
  process.exit(1);
});
