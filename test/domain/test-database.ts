import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { createDatabase, type AppDatabase } from '../../src/db/index.js';

export function createTestDatabase(): AppDatabase {
  const database = createDatabase(':memory:');
  migrate(database, { migrationsFolder: './drizzle' });
  return database;
}
