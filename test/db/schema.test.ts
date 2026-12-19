import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/db/index.js';
import { issueTags, issues, tags } from '../../src/db/schema.js';

describe('database schema', () => {
  let database: ReturnType<typeof createDatabase> | undefined;

  beforeEach(() => {
    database = createDatabase(':memory:');
    migrate(database, { migrationsFolder: './drizzle' });
  });

  afterEach(() => {
    database?.$client.close();
    database = undefined;
  });

  it('defaults new issues to backlog and generates UUIDs', () => {
    const db = getDatabase();
    const issue = db.insert(issues).values({ title: 'A new issue' }).returning().get();

    expect(issue.state).toBe('backlog');
    expect(issue.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('removes only relationships when issues or tags are deleted', () => {
    const db = getDatabase();
    const parent = db.insert(issues).values({ title: 'Parent' }).returning().get();
    const child = db
      .insert(issues)
      .values({ title: 'Child', parentId: parent.id })
      .returning()
      .get();
    const taggedIssue = db.insert(issues).values({ title: 'Tagged issue' }).returning().get();
    const tag = db.insert(tags).values({ title: 'Bug' }).returning().get();

    db.insert(issueTags)
      .values([
        { issueId: parent.id, tagId: tag.id },
        { issueId: taggedIssue.id, tagId: tag.id },
      ])
      .run();

    db.delete(issues).where(eq(issues.id, parent.id)).run();

    expect(db.select().from(issues).where(eq(issues.id, child.id)).get()?.parentId).toBeNull();
    expect(db.select().from(issueTags).all()).toHaveLength(1);

    db.delete(tags).where(eq(tags.id, tag.id)).run();

    expect(db.select().from(issues).where(eq(issues.id, taggedIssue.id)).get()).toBeDefined();
    expect(db.select().from(issueTags).all()).toHaveLength(0);
  });

  it('enforces valid states and case-insensitive tag titles', () => {
    const db = getDatabase();

    expect(() => {
      db.$client
        .prepare('INSERT INTO issues (id, title, state) VALUES (?, ?, ?)')
        .run('invalid-state-id', 'Invalid state', 'invalid');
    }).toThrow();

    db.insert(tags).values({ title: 'Bug' }).run();

    expect(() => db.insert(tags).values({ title: 'bug' }).run()).toThrow();
  });

  function getDatabase(): ReturnType<typeof createDatabase> {
    if (!database) {
      throw new Error('Database was not initialized');
    }

    return database;
  }
});
