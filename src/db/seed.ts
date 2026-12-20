// Wipes the testing database and fills it with sample issues and tags. Never touches production.
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { databaseFiles } from './databases.js';
import { createDatabase } from './index.js';
import { seedDatabase } from './seed-data.js';

if (process.env.BILLY_DB && process.env.BILLY_DB !== 'testing') {
  console.error(`db:seed only seeds the testing database; unset BILLY_DB or set it to testing.`);
  process.exit(1);
}

const path = databaseFiles.testing;
const db = createDatabase(path);
migrate(db, { migrationsFolder: join(import.meta.dirname, '../../drizzle') });
const counts = seedDatabase(db);
db.$client.close();

console.log(`Seeded ${path}: ${counts.issues} issues, ${counts.tags} tags.`);
