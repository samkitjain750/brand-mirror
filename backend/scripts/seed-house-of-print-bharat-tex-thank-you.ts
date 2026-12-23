/**
 * Ensures House of Print · Bharat Tex thank-you template exists for the pitch manufacturer.
 * Name box is intentionally empty (no store name overlay).
 *
 * Upserts by template ID so re-runs refresh background + editor JSON.
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { disconnectDatabase, execute, queryOne } from '../src/db/client.js';
import {
  findTemplateById,
  findTemplateForManufacturer,
} from '../src/db/templates.js';
import { resolvePitchManufacturerId } from '../src/utils/pitchManufacturer.js';

const FIXTURE_DIR = dirname(fileURLToPath(import.meta.url));

/** Stable production ID for this exhibition template. */
export const HOP_BHARAT_TEX_TEMPLATE_ID = 'a8f3c2e1-4b7d-4e9a-9c1f-6d2e8b0a5f47';
export const HOP_BHARAT_TEX_TEMPLATE_NAME = 'Thank You — House of Print · Bharat Tex';
export const HOP_BHARAT_TEX_BACKGROUND =
  '/uploads/backgrounds/hop-bharat-tex-thank-you-v2.jpg';

async function main() {
  const manufacturerId = await resolvePitchManufacturerId();
  const editorPath = join(
    FIXTURE_DIR,
    'fixtures/house-of-print-bharat-tex-thank-you-editor.json',
  );
  const editorJson = readFileSync(editorPath, 'utf8');
  const caption = 'House of Print thank-you for Bharat Tex 2026 — empty name box.';

  const existing = await findTemplateById(HOP_BHARAT_TEX_TEMPLATE_ID);
  if (existing) {
    await execute(
      `UPDATE templates
       SET name = ?, caption = ?, backgroundImage = ?, editorJson = ?, visibility = 'PRIVATE', updatedAt = CURRENT_TIMESTAMP(3)
       WHERE id = ?`,
      [
        HOP_BHARAT_TEX_TEMPLATE_NAME,
        caption,
        HOP_BHARAT_TEX_BACKGROUND,
        editorJson,
        HOP_BHARAT_TEX_TEMPLATE_ID,
      ],
    );
    console.log(
      `Updated House of Print Bharat Tex thank-you (${HOP_BHARAT_TEX_TEMPLATE_ID})`,
    );
  } else {
    await execute(
      `INSERT INTO templates (id, manufacturerId, name, caption, backgroundImage, visibility, publishScope, editorJson, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, 'PRIVATE', 'ALL', ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
      [
        HOP_BHARAT_TEX_TEMPLATE_ID,
        manufacturerId,
        HOP_BHARAT_TEX_TEMPLATE_NAME,
        caption,
        HOP_BHARAT_TEX_BACKGROUND,
        editorJson,
      ],
    );
    console.log(
      `Created House of Print Bharat Tex thank-you (${HOP_BHARAT_TEX_TEMPLATE_ID})`,
    );
  }

  const created = await findTemplateForManufacturer(
    manufacturerId,
    HOP_BHARAT_TEX_TEMPLATE_ID,
  );
  if (!created) {
    throw new Error('Failed to upsert House of Print Bharat Tex thank-you template');
  }

  const pitchId = await queryOne<{ id: string }>(
    'SELECT id FROM templates WHERE id = ? LIMIT 1',
    [HOP_BHARAT_TEX_TEMPLATE_ID],
  );
  console.log(`Pitch thank-you ready: "${created.name}" (${pitchId?.id})`);
  console.log(`Set PITCH_THANK_YOU_TEMPLATE_ID=${HOP_BHARAT_TEX_TEMPLATE_ID}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
