import { disconnectDatabase, execute } from '../src/db/client.js';

await execute('DROP TABLE IF EXISTS notifications');
console.log('Dropped table: notifications');

await disconnectDatabase();
