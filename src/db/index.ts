import Database from 'better-sqlite3';
import type { Database as BetterSqliteDatabase } from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

type DatabaseConnection = BetterSQLite3Database<typeof schema> & {
  $client: BetterSqliteDatabase;
};

export type AppDatabase = DatabaseConnection;

export function createDatabase(path = 'jira-lite.db'): DatabaseConnection {
  const client = new Database(path);
  client.pragma('foreign_keys = ON');

  return drizzle(client, { schema });
}
