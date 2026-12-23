import fs from 'fs/promises';
import path from 'path';
import { disconnectDatabase, getPool } from '../src/db/client.js';

function parseStatements(sql: string): string[] {
  const withoutComments = sql
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  return withoutComments
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /^CREATE\s+TABLE/i.test(s));
}

const SKIPPABLE_CODES = new Set([
  'ER_TABLE_EXISTS_ERROR',
  'ER_FK_INCOMPATIBLE_COLUMNS',
  'ER_CANT_CREATE_TABLE',
]);

async function main() {
  const schemaPath = path.resolve(import.meta.dirname, '../src/db/schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  const statements = parseStatements(sql);

  const pool = getPool();
  let applied = 0;
  let skipped = 0;

  for (const statement of statements) {
    try {
      await pool.query(statement);
      applied += 1;
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code && SKIPPABLE_CODES.has(code)) {
        const table = statement.match(/CREATE TABLE IF NOT EXISTS\s+(\w+)/i)?.[1] ?? 'table';
        console.warn(`Skip ${table} (${code})`);
        skipped += 1;
        continue;
      }
      throw err;
    }
  }

  console.log(`Schema applied (${applied} tables, ${skipped} skipped).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
