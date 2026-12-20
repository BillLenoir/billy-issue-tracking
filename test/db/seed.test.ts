import { describe, expect, it } from 'vitest';
import { seedDatabase } from '../../src/db/seed-data.js';
import { listIssues } from '../../src/domain/issues.js';
import { createTag, listTags } from '../../src/domain/tags.js';
import { createTestDatabase } from '../domain/test-database.js';

describe('seedDatabase', () => {
  it('replaces existing records with the seed set', () => {
    const db = createTestDatabase();
    createTag(db, { title: 'Leftover' });

    const first = seedDatabase(db);
    const second = seedDatabase(db);

    expect(second).toEqual(first);
    expect(listIssues(db)).toHaveLength(first.issues);
    expect(listTags(db).map((tag) => tag.title)).not.toContain('Leftover');
    expect(listTags(db)).toHaveLength(first.tags);
  });

  it('covers every workflow state and nested parents', () => {
    const db = createTestDatabase();
    seedDatabase(db);
    const all = listIssues(db);

    expect(new Set(all.map((issue) => issue.state))).toEqual(
      new Set(['backlog', 'in_progress', 'done', 'never_mind']),
    );
    const byId = new Map(all.map((issue) => [issue.id, issue]));
    const hasGrandparent = all.some((issue) => {
      const parent = issue.parentId ? byId.get(issue.parentId) : undefined;
      return parent?.parentId != null;
    });
    expect(hasGrandparent).toBe(true);
  });
});
