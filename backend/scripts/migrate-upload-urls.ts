/**
 * Normalizes upload URLs in the database to /uploads/... paths.
 * Run: npm run db:migrate-uploads
 */
import { disconnectDatabase, execute, query } from '../src/db/client.js';
import { normalizeStoredAssetUrl } from '../src/utils/storage/assetUrl.js';

function shouldNormalize(value: string): boolean {
  return value.includes('/uploads/') && !value.startsWith('/uploads/');
}

async function main() {
  const tables: Array<{ table: string; column: string }> = [
    { table: 'manufacturers', column: 'logo' },
    { table: 'retailers', column: 'logo' },
    { table: 'manufacturer_logos', column: 'url' },
    { table: 'templates', column: 'backgroundImage' },
  ];

  let total = 0;
  for (const { table, column } of tables) {
    const rows = await query<{ id: string; value: string | null }>(
      `SELECT id, ${column} AS value FROM ${table} WHERE ${column} IS NOT NULL`,
    );
    for (const row of rows) {
      if (!row.value || !shouldNormalize(row.value)) continue;
      const next = normalizeStoredAssetUrl(row.value);
      if (next === row.value) continue;
      await execute(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, [next, row.id]);
      total += 1;
      console.log(`${table}.${column} ${row.id}: ${row.value} -> ${next}`);
    }
  }

  console.log(`Migration complete. ${total} rows updated.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
