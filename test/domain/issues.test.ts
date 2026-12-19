import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestDatabase } from './test-database.js';
import { DomainError } from '../../src/domain/errors.js';
import {
  createIssue,
  deleteIssue,
  getIssue,
  listIssues,
  updateIssue,
} from '../../src/domain/issues.js';
import { attachTagToIssue, createTag, listTagsForIssue } from '../../src/domain/tags.js';

describe('issue domain operations', () => {
  let database: ReturnType<typeof createTestDatabase> | undefined;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(() => {
    vi.useRealTimers();
    database?.$client.close();
    database = undefined;
  });

  it('creates, reads, lists, and updates issues without automatic state transitions', () => {
    const db = getDatabase();
    const parent = createIssue(db, { title: 'Parent' });
    const issue = createIssue(db, {
      title: 'First issue',
      description: 'Details',
      parentId: parent.id,
    });

    expect(issue.state).toBe('backlog');
    expect(issue.parentId).toBe(parent.id);
    expect(getIssue(db, issue.id)).toEqual(issue);
    expect(listIssues(db)).toHaveLength(2);

    const completed = updateIssue(db, issue.id, { state: 'done' });
    const reopened = updateIssue(db, issue.id, {
      title: 'Updated issue',
      description: null,
      state: 'in_progress',
    });

    expect(completed.state).toBe('done');
    expect(reopened).toMatchObject({
      title: 'Updated issue',
      description: null,
      state: 'in_progress',
    });
  });

  it('filters by all selected tags', () => {
    const db = getDatabase();
    const bug = createTag(db, { title: 'Bug' });
    const urgent = createTag(db, { title: 'Urgent' });
    const bugOnly = createIssue(db, { title: 'Bug only' });
    const urgentOnly = createIssue(db, { title: 'Urgent only' });
    const both = createIssue(db, { title: 'Both tags' });

    attachTagToIssue(db, bugOnly.id, bug.id);
    attachTagToIssue(db, urgentOnly.id, urgent.id);
    attachTagToIssue(db, both.id, bug.id);
    attachTagToIssue(db, both.id, urgent.id);

    expect(listIssues(db, { tagIds: [bug.id, urgent.id] })).toEqual([both]);
    expect(listIssues(db, { tagIds: [bug.id, urgent.id, bug.id] })).toEqual([both]);
    expect(listIssues(db, { tagIds: [] })).toHaveLength(3);
  });

  it('filters case-insensitive substrings across title and description, parent, and state', () => {
    const db = getDatabase();
    const root = createIssue(db, { title: 'Database issue' });
    const child = createIssue(db, {
      title: 'Search details',
      description: 'Related to DATABASE behavior',
      parentId: root.id,
    });
    const otherRoot = createIssue(db, { title: 'Search issue' });
    const wildcard = createIssue(db, { title: '100% complete' });
    const inProgress = updateIssue(db, otherRoot.id, { state: 'in_progress' });

    expect(listIssues(db, { text: 'data' })).toEqual([child, root]);
    expect(listIssues(db, { text: 'database', parentId: root.id })).toEqual([child]);
    expect(listIssues(db, { parentId: null })).toEqual([wildcard, inProgress, root]);
    expect(listIssues(db, { state: 'in_progress' })).toEqual([inProgress]);
    expect(listIssues(db, { text: '100%' })).toEqual([wildcard]);
  });

  it('records the creation time and does not change it on update', () => {
    const db = getDatabase();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-01T09:00:00.000Z') });
    const issue = createIssue(db, { title: 'Issue' });
    expect(issue.createdAt).toEqual(new Date('2026-03-01T09:00:00.000Z'));

    vi.setSystemTime(new Date('2026-03-02T09:00:00.000Z'));
    expect(updateIssue(db, issue.id, { title: 'Renamed' }).createdAt).toEqual(issue.createdAt);
  });

  it('lists issues newest first, ordering same-millisecond issues by creation', () => {
    const db = getDatabase();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-02T00:00:00.000Z') });
    const newer = createIssue(db, { title: 'Newer, inserted first' });
    vi.setSystemTime(new Date('2026-03-01T00:00:00.000Z'));
    const older = createIssue(db, { title: 'Older, inserted second' });
    vi.setSystemTime(new Date('2026-03-03T00:00:00.000Z'));
    const sameTimeFirst = createIssue(db, { title: 'Same time, first' });
    const sameTimeSecond = createIssue(db, { title: 'Same time, second' });

    expect(listIssues(db).map((issue) => issue.id)).toEqual([
      sameTimeSecond.id,
      sameTimeFirst.id,
      newer.id,
      older.id,
    ]);
  });

  it('rejects empty titles and missing parents', () => {
    const db = getDatabase();

    expect(() => createIssue(db, { title: '   ' })).toThrowError(DomainError);
    expect(() => createIssue(db, { title: 'Child', parentId: 'missing' })).toThrowError(
      DomainError,
    );
    expect(() => createIssue(db, { title: 'Child', parentId: '' })).toThrowError(DomainError);
  });

  it('rejects self-parenting and moving an ancestor under its descendant', () => {
    const db = getDatabase();
    const root = createIssue(db, { title: 'Root' });
    const child = createIssue(db, { title: 'Child', parentId: root.id });
    const grandchild = createIssue(db, { title: 'Grandchild', parentId: child.id });

    expect(() => updateIssue(db, root.id, { parentId: root.id })).toThrowError(DomainError);
    let cycleError: unknown;
    try {
      updateIssue(db, root.id, { parentId: grandchild.id });
    } catch (error) {
      cycleError = error;
    }

    expect(cycleError).toBeInstanceOf(DomainError);
    expect(cycleError).toMatchObject({ code: 'ISSUE_CYCLE' });
    expect(getIssue(db, root.id)?.parentId).toBeNull();
  });

  it('deletes an issue while leaving its children and removing its tag links', () => {
    const db = getDatabase();
    const parent = createIssue(db, { title: 'Parent' });
    const child = createIssue(db, { title: 'Child', parentId: parent.id });
    const tag = createTag(db, { title: 'Bug' });
    attachTagToIssue(db, parent.id, tag.id);

    deleteIssue(db, parent.id);

    expect(getIssue(db, parent.id)).toBeUndefined();
    expect(getIssue(db, child.id)?.parentId).toBeNull();
    expect(listTagsForIssue(db, parent.id)).toEqual([]);
    expect(() => deleteIssue(db, parent.id)).toThrowError(DomainError);
  });

  function getDatabase(): ReturnType<typeof createTestDatabase> {
    if (!database) {
      throw new Error('Database was not initialized');
    }

    return database;
  }
});
