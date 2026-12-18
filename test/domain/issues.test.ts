import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from './test-database';
import { DomainError } from '../../src/domain/errors';
import {
  createIssue,
  deleteIssue,
  getIssue,
  listIssues,
  updateIssue,
} from '../../src/domain/issues';
import { attachTagToIssue, createTag, listTagsForIssue } from '../../src/domain/tags';

describe('issue domain operations', () => {
  let database: ReturnType<typeof createTestDatabase> | undefined;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(() => {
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

    expect(listIssues(db, { text: 'data' })).toEqual([root, child]);
    expect(listIssues(db, { text: 'database', parentId: root.id })).toEqual([child]);
    expect(listIssues(db, { parentId: null })).toEqual([root, inProgress, wildcard]);
    expect(listIssues(db, { state: 'in_progress' })).toEqual([inProgress]);
    expect(listIssues(db, { text: '100%' })).toEqual([wildcard]);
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
