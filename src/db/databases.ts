// The app's SQLite databases, chosen with the BILLY_DB environment variable.
// No imports, so drizzle.config.ts can load this file too.

export const databaseFiles = {
  production: 'billy-issue-tracking.db',
  testing: 'billy-issue-tracking.testing.db',
} as const;

export type DatabaseName = keyof typeof databaseFiles;

export const defaultDatabase: DatabaseName = 'production';

function isDatabaseName(value: string): value is DatabaseName {
  return Object.keys(databaseFiles).includes(value);
}

/** Reads BILLY_DB; unset or empty means the default. Throws on an unknown name. */
export function selectedDatabase(env: Record<string, string | undefined> = process.env): {
  name: DatabaseName;
  path: string;
} {
  const value = env.BILLY_DB || defaultDatabase;
  if (!isDatabaseName(value)) {
    const names = Object.keys(databaseFiles).join(', ');
    throw new Error(`Unknown BILLY_DB "${value}". Use one of: ${names}.`);
  }
  return { name: value, path: databaseFiles[value] };
}
