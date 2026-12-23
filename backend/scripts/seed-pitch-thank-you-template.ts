/**
 * Ensures the pitch scan "Thank You Message" template exists for mfg_admin.
 * Copies editor JSON + background from production fixtures (run once per dev DB).
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { disconnectDatabase, execute } from '../src/db/client.js';
import {
  findTemplateByNameForManufacturer,
  findTemplateForManufacturer,
  findTemplateById,
} from '../src/db/templates.js';
import { env } from '../src/config/env.js';
import { resolvePitchManufacturerId } from '../src/utils/pitchManufacturer.js';

const FIXTURE_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_TEMPLATE_ID = '7d86e1b9-f62d-432a-8769-36385559d262';
const BACKGROUND_IMAGE = '/uploads/backgrounds/de791b33-2d47-49f2-9206-ebe4082dc99d.jpg';

async function main() {
  const manufacturerId = await resolvePitchManufacturerId();
  const templateName = env.PITCH_THANK_YOU_TEMPLATE_NAME;
  const templateId = env.PITCH_THANK_YOU_TEMPLATE_ID ?? DEFAULT_TEMPLATE_ID;

  const existingById = await findTemplateById(templateId);
  if (existingById && existingById.manufacturerId === manufacturerId) {
    console.log(`Pitch thank-you template already exists (${existingById.id}, "${existingById.name}")`);
    return;
  }

  const byName = await findTemplateByNameForManufacturer(manufacturerId, templateName);
  if (byName) {
    console.log(`Pitch thank-you template already exists by name (${byName.id}, "${byName.name}")`);
    return;
  }

  const editorPath = join(FIXTURE_DIR, 'fixtures/pitch-thank-you-editor.json');
  const editorJson = readFileSync(editorPath, 'utf8');

  await execute(
    `INSERT INTO templates (id, manufacturerId, name, caption, backgroundImage, visibility, publishScope, editorJson, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, 'PRIVATE', 'ALL', ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
    [templateId, manufacturerId, templateName, '...', BACKGROUND_IMAGE, editorJson],
  );

  const created = await findTemplateForManufacturer(manufacturerId, templateId);
  if (!created) {
    throw new Error('Failed to create pitch thank-you template');
  }

  console.log(`Created pitch thank-you template "${created.name}" (${created.id})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
