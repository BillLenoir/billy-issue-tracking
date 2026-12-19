import { graphql } from 'graphql';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { schema } from '../../src/api/schema.js';
import type { AppDatabase } from '../../src/db/index.js';
import { getIssue } from '../../src/domain/issues.js';
import { createTestDatabase } from '../domain/test-database.js';

describe('GraphQL API', () => {
  let database: AppDatabase | undefined;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(() => {
    vi.useRealTimers();
    database?.$client.close();
    database = undefined;
  });

  it('serves workflow states with labels, in workflow order', async () => {
    const result = await execute('{ workflowStates { value label } }');

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({
      workflowStates: [
        { value: 'BACKLOG', label: 'Backlog' },
        { value: 'IN_PROGRESS', label: 'In Progress' },
        { value: 'DONE', label: 'Done' },
        { value: 'NEVER_MIND', label: 'Never Mind' },
      ],
    });
  });

  it('creates issues in BACKLOG and stores upper-case states as their stored values', async () => {
    const created = await execute(
      'mutation { createIssue(input: { title: "First" }) { id state } }',
    );
    const { id, state } = (created.data as { createIssue: { id: string; state: string } })
      .createIssue;
    expect(state).toBe('BACKLOG');

    const updated = await execute(
      'mutation ($id: ID!) { updateIssue(id: $id, input: { state: IN_PROGRESS }) { state } }',
      { id },
    );

    expect(updated.errors).toBeUndefined();
    expect(updated.data).toEqual({ updateIssue: { state: 'IN_PROGRESS' } });
    expect(getIssue(getDatabase(), id)?.state).toBe('in_progress');
  });

  it('serves createdAt as an ISO 8601 DateTime and lists issues newest first', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-01T09:00:00.000Z') });
    await createIssue('Older');
    vi.setSystemTime(new Date('2026-03-02T09:00:00.000Z'));
    await createIssue('Newer');

    const result = await execute('{ issues { title createdAt } }');

    expect(result.data).toEqual({
      issues: [
        { title: 'Newer', createdAt: '2026-03-02T09:00:00.000Z' },
        { title: 'Older', createdAt: '2026-03-01T09:00:00.000Z' },
      ],
    });
  });

  it('maps domain errors to GraphQL errors with the same code', async () => {
    const parent = await createIssue('Parent');
    const child = await createIssue('Child', parent);

    const result = await execute(
      'mutation ($id: ID!, $parentId: ID) { updateIssue(id: $id, input: { parentId: $parentId }) { id } }',
      { id: parent, parentId: child },
    );

    expect(result.errors?.map((error) => error.extensions.code)).toEqual(['ISSUE_CYCLE']);
  });

  it('rejects explicit null where it has no meaning, with BAD_USER_INPUT', async () => {
    const id = await createIssue('Issue');

    const result = await execute(
      'mutation ($id: ID!) { updateIssue(id: $id, input: { title: null }) { id } }',
      { id },
    );

    expect(result.errors?.map((error) => error.extensions.code)).toEqual(['BAD_USER_INPUT']);
    expect(getIssue(getDatabase(), id)?.title).toBe('Issue');
  });

  it('accepts explicit null to clear a description and to make an issue a root', async () => {
    const parent = await createIssue('Parent');
    const child = await createIssue('Child', parent);

    const result = await execute(
      `mutation ($id: ID!) {
        updateIssue(id: $id, input: { description: null, parentId: null }) {
          description
          parent { id }
        }
      }`,
      { id: child },
    );

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ updateIssue: { description: null, parent: null } });
  });

  it('filters for root issues with parentId: null, and any parent when omitted', async () => {
    const root = await createIssue('Root');
    await createIssue('Child', root);

    const roots = await execute('{ issues(filter: { parentId: null }) { title } }');
    const all = await execute('{ issues { title } }');

    expect(roots.data).toEqual({ issues: [{ title: 'Root' }] });
    expect((all.data as { issues: unknown[] }).issues).toHaveLength(2);
  });

  it('attaches and detaches tags, returning the updated issue', async () => {
    const issueId = await createIssue('Issue');
    const tagResult = await execute('mutation { createTag(input: { title: "Bug" }) { id } }');
    const tagId = (tagResult.data as { createTag: { id: string } }).createTag.id;

    const attached = await execute(
      'mutation ($i: ID!, $t: ID!) { attachTag(issueId: $i, tagId: $t) { tags { title } } }',
      { i: issueId, t: tagId },
    );
    expect(attached.data).toEqual({ attachTag: { tags: [{ title: 'Bug' }] } });

    const detached = await execute(
      'mutation ($i: ID!, $t: ID!) { detachTag(issueId: $i, tagId: $t) { tags { title } } }',
      { i: issueId, t: tagId },
    );
    expect(detached.data).toEqual({ detachTag: { tags: [] } });
  });

  it('returns null for a missing issue and the ID for a deleted one', async () => {
    const id = await createIssue('Issue');

    const deleted = await execute('mutation ($id: ID!) { deleteIssue(id: $id) }', { id });
    const missing = await execute('query ($id: ID!) { issue(id: $id) { id } }', { id });
    const deletedAgain = await execute('mutation ($id: ID!) { deleteIssue(id: $id) }', { id });

    expect(deleted.data).toEqual({ deleteIssue: id });
    expect(missing.data).toEqual({ issue: null });
    expect(deletedAgain.errors?.map((error) => error.extensions.code)).toEqual(['ISSUE_NOT_FOUND']);
  });

  async function createIssue(title: string, parentId?: string): Promise<string> {
    const result = await execute(
      'mutation ($title: String!, $parentId: ID) { createIssue(input: { title: $title, parentId: $parentId }) { id } }',
      { title, parentId },
    );
    expect(result.errors).toBeUndefined();
    return (result.data as { createIssue: { id: string } }).createIssue.id;
  }

  function execute(source: string, variableValues?: Record<string, unknown>) {
    return graphql({ schema, source, variableValues, contextValue: { db: getDatabase() } });
  }

  function getDatabase(): AppDatabase {
    if (!database) {
      throw new Error('Database was not initialized');
    }

    return database;
  }
});
