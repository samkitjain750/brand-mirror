import type { RowDataPacket } from 'mysql2/promise';
import { disconnectDatabase, execute, queryOne } from '../src/db/client.js';

const TABLES = [
  'template_group_targets',
  'retailer_group_members',
  'asset_shares',
  'templates',
  'retailer_groups',
  'retailers',
  'manufacturer_logos',
  'manufacturers',
  'password_reset_logs',
  'refresh_tokens',
  'users',
] as const;

await execute('SET FOREIGN_KEY_CHECKS = 0');
for (const table of TABLES) {
  await execute(`TRUNCATE TABLE \`${table}\``);
}
await execute('SET FOREIGN_KEY_CHECKS = 1');

console.log('Database data cleared (schema unchanged):\n');
for (const table of TABLES) {
  const row = await queryOne<RowDataPacket & { c: number }>(
    `SELECT COUNT(*) AS c FROM \`${table}\``,
  );
  console.log(`  ${table}: ${Number(row?.c ?? 0)} rows`);
}
console.log('\nRun npm run db:seed for bootstrap accounts (mfg_admin, ret_user, admin).');

await disconnectDatabase();
