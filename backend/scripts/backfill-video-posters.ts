import { query, disconnectDatabase, parseJson } from '../src/db/client.js';
import type { TemplateRow } from '../src/db/types.js';
import { getStorage } from '../src/utils/storage/index.js';
import { extractVideoPosterJpeg } from '../src/utils/videoPosterProcessor.js';
import { readFile } from 'fs/promises';
import path from 'path';

type EditorJson = {
  backgroundType?: string;
  backgroundPoster?: string;
};

async function readVideoBuffer(storedUrl: string): Promise<Buffer | null> {
  const keyMatch = storedUrl.match(/\/uploads\/(backgrounds\/[^?#]+)/);
  if (!keyMatch) return null;

  const localPath = path.join(process.cwd(), 'uploads', keyMatch[1]);
  try {
    return await readFile(localPath);
  } catch {
    return null;
  }
}

async function main() {
  const rows = await query<TemplateRow>(
    `SELECT id, backgroundImage, editorJson FROM templates
     WHERE backgroundImage IS NOT NULL AND backgroundImage <> ''`,
  );

  let updated = 0;
  let skipped = 0;

  for (const row of rows) {
    const bg = row.backgroundImage?.trim();
    if (!bg || !/\.(mp4|webm|mov)(\?|#|$)/i.test(bg)) {
      skipped += 1;
      continue;
    }

    const editorJson = parseJson(row.editorJson) as EditorJson;
    if (editorJson.backgroundPoster?.trim()) {
      skipped += 1;
      continue;
    }

    const buffer = await readVideoBuffer(bg);
    if (!buffer) {
      console.warn(`Skip ${row.id}: video file not found locally (${bg})`);
      skipped += 1;
      continue;
    }

    const posterBuffer = await extractVideoPosterJpeg(buffer, path.basename(bg));
    if (!posterBuffer) {
      console.warn(`Skip ${row.id}: poster extraction failed`);
      skipped += 1;
      continue;
    }

    const posterFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: `${row.id}-poster.jpg`,
      encoding: '7bit',
      mimetype: 'image/jpeg',
      size: posterBuffer.length,
      buffer: posterBuffer,
      stream: null as unknown as Express.Multer.File['stream'],
      destination: '',
      filename: '',
      path: '',
    };

    const uploaded = await getStorage().upload(posterFile, 'backgrounds');
    const nextJson = {
      ...editorJson,
      backgroundType: editorJson.backgroundType ?? 'video',
      backgroundPoster: uploaded.url,
    };

    await query('UPDATE templates SET editorJson = ? WHERE id = ?', [
      JSON.stringify(nextJson),
      row.id,
    ]);
    updated += 1;
    console.log(`Poster saved for template ${row.id}`);
  }

  console.log(`Backfill complete. Updated: ${updated}, skipped: ${skipped}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => disconnectDatabase());
