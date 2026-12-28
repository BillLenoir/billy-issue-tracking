import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from './test-database.js';
import { DomainError } from '../../src/domain/errors.js';
import { createIssue, getIssue } from '../../src/domain/issues.js';
import {
  attachTagToIssue,
  createTag,
  deleteTag,
  detachTagFromIssue,
  getTag,
  listTags,
  listTagsForIssue,
  updateTag,
} from '../../src/domain/tags.js';

describe('tag domain operations', () => {
  let database: ReturnType<typeof createTestDatabase> | undefined;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(() => {
    database?.$client.close();
    database = undefined;
  });

  it('creates, reads, lists, updates, and deletes tags', () => {
    const db = getDatabase();
    const tag = createTag(db, { title: 'Bug' });

    expect(getTag(db, tag.id)).toEqual(tag);
    expect(listTags(db)).toEqual([tag]);

    const updated = updateTag(db, tag.id, { title: 'Defect' });
    expect(updated.title).toBe('Defect');

    deleteTag(db, tag.id);
    expect(getTag(db, tag.id)).toBeUndefined();
    expect(() => deleteTag(db, tag.id)).toThrowError(DomainError);
  });

  it('rejects blank and duplicate tag titles case-insensitively', () => {
    const db = getDatabase();
    const tag = createTag(db, { title: 'Bug' });

    expect(() => createTag(db, { title: '   ' })).toThrowError(DomainError);
    expect(() => createTag(db, { title: 'bug' })).toThrowError(DomainError);
    expect(() => updateTag(db, tag.id, { title: '   ' })).toThrowError(DomainError);

    const anotherTag = createTag(db, { title: 'Feature' });
    expect(() => updateTag(db, anotherTag.id, { title: 'BUG' })).toThrowError(DomainError);
  });

  it('trims tag titles before storing and comparing them', () => {
    const db = getDatabase();
    const tag = createTag(db, { title: '  Bug ' });

    expect(tag.title).toBe('Bug');
    expect(() => createTag(db, { title: 'bug ' })).toThrowError(DomainError);

    expect(updateTag(db, tag.id, { title: ' Defect  ' }).title).toBe('Defect');
    const anotherTag = createTag(db, { title: 'Feature' });
    expect(() => updateTag(db, anotherTag.id, { title: ' defect' })).toThrowError(DomainError);
  });

  it('attaches and detaches tags idempotently', () => {
    const db = getDatabase();
    const issue = createIssue(db, { title: 'Issue' });
    const tag = createTag(db, { title: 'Bug' });

    attachTagToIssue(db, issue.id, tag.id);
    attachTagToIssue(db, issue.id, tag.id);
    expect(listTagsForIssue(db, issue.id)).toEqual([{ id: tag.id, title: tag.title }]);

    detachTagFromIssue(db, issue.id, tag.id);
    detachTagFromIssue(db, issue.id, tag.id);
    expect(listTagsForIssue(db, issue.id)).toEqual([]);
    expect(getIssue(db, issue.id)).toBeDefined();
    expect(getTag(db, tag.id)).toBeDefined();
  });

  it('lists tags ordered by title, case-insensitively', () => {
    const db = getDatabase();
    const issue = createIssue(db, { title: 'Issue' });
    for (const title of ['feature', 'Bug', 'chore']) {
      attachTagToIssue(db, issue.id, createTag(db, { title }).id);
    }

    expect(listTags(db).map((tag) => tag.title)).toEqual(['Bug', 'chore', 'feature']);
    expect(listTagsForIssue(db, issue.id).map((tag) => tag.title)).toEqual([
      'Bug',
      'chore',
      'feature',
    ]);
  });

  it('deleting a tag removes its links but preserves issues', () => {
    const db = getDatabase();
    const issue = createIssue(db, { title: 'Issue' });
    const tag = createTag(db, { title: 'Bug' });
    attachTagToIssue(db, issue.id, tag.id);

    deleteTag(db, tag.id);

    expect(getIssue(db, issue.id)).toBeDefined();
    expect(listTagsForIssue(db, issue.id)).toEqual([]);
  });

  function getDatabase(): ReturnType<typeof createTestDatabase> {
    if (!database) {
      throw new Error('Database was not initialized');
    }

    return database;
  }
});
