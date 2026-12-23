import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

interface MysqlConnection {
  host: string;
  port: string;
  user: string;
  password: string;
  database: string;
}

function parseDatabaseUrl(databaseUrl: string): MysqlConnection {
  const normalized = databaseUrl.replace(/^mysql:\/\//, 'http://');
  const url = new URL(normalized);

  return {
    host: url.hostname || 'localhost',
    port: url.port || '3306',
    user: decodeURIComponent(url.username || 'root'),
    password: decodeURIComponent(url.password || ''),
    database: url.pathname.replace(/^\//, ''),
  };
}

function formatTimestamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    'T',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('');
}

async function runMysqldump(
  connection: MysqlConnection,
  outputPath: string,
): Promise<void> {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const args = [
    '--host',
    connection.host,
    '--port',
    connection.port,
    '--user',
    connection.user,
    '--single-transaction',
    '--routines',
    '--triggers',
    '--add-drop-table',
    '--set-gtid-purged=OFF',
    '--result-file',
    outputPath,
    connection.database,
  ];

  const env = { ...process.env };
  if (connection.password) {
    env.MYSQL_PWD = connection.password;
  }

  await new Promise<void>((resolve, reject) => {
    const child = spawn('mysqldump', args, {
      env,
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    let stderr = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') {
        reject(
          new Error(
            'mysqldump was not found. Install MySQL client tools and ensure mysqldump is on your PATH.',
          ),
        );
        return;
      }
      reject(error);
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr.trim() || `mysqldump exited with code ${code}`));
    });
  });
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set.');
  }

  const connection = parseDatabaseUrl(databaseUrl);
  if (!connection.database) {
    throw new Error('DATABASE_URL must include a database name.');
  }

  const outputDir = path.resolve(
    fileURLToPath(new URL('../database', import.meta.url)),
  );
  const outputPath = path.join(
    outputDir,
    `backup-${formatTimestamp(new Date())}.sql`,
  );

  console.log(`Backing up "${connection.database}" to ${outputPath}…`);
  await runMysqldump(connection, outputPath);

  const stats = await fs.stat(outputPath);
  const sizeKb = (stats.size / 1024).toFixed(1);
  console.log(`Backup complete (${sizeKb} KB).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
