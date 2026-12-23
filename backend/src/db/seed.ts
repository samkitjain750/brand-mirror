import { disconnectDatabase } from './client.js';
import { runBootstrapSeed } from './seedBootstrap.js';

async function main() {
  console.log('Bootstrapping database (accounts only, no demo content)...\n');
  await runBootstrapSeed();
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
