import { execFile } from 'child_process';
import { randomUUID } from 'crypto';
import { readFile, unlink, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join, extname } from 'path';
import { promisify } from 'util';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);
const FFMPEG_PATH = ffmpegInstaller.path;

export async function extractVideoPosterJpeg(
  buffer: Buffer,
  originalname: string,
): Promise<Buffer | null> {
  const ext = extname(originalname) || '.mp4';
  const id = randomUUID();
  const inputPath = join(tmpdir(), `bm-video-${id}${ext}`);
  const outputPath = join(tmpdir(), `bm-poster-${id}.jpg`);

  try {
    await writeFile(inputPath, buffer);
    await execFileAsync(
      FFMPEG_PATH,
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-ss',
        '0.1',
        '-i',
        inputPath,
        '-vframes',
        '1',
        '-vf',
        'scale=384:384:force_original_aspect_ratio=decrease',
        '-q:v',
        '4',
        '-y',
        outputPath,
      ],
      { timeout: 45_000, maxBuffer: 10 * 1024 * 1024 },
    );

    const raw = await readFile(outputPath);
    if (!raw.length) return null;

    return sharp(raw)
      .rotate()
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    return null;
  } finally {
    await Promise.all([unlink(inputPath).catch(() => {}), unlink(outputPath).catch(() => {})]);
  }
}
