import { and, desc, eq, exists, isNull, sql, type SQL } from 'drizzle-orm';
import { DomainError } from './errors.js';
import type { AppDatabase } from '../db/index.js';
import { issueTags, issues, workflowStates } from '../db/schema.js';
import type { WorkflowState } from '../db/schema.js';

export interface CreateIssueInput {
  title: string;
  description?: string | null;
  parentId?: string | null;
}

export interface UpdateIssueInput {
  title?: string;
  description?: string | null;
  parentId?: string | null;
  state?: WorkflowState;
}

export interface ListIssuesFilters {
  tagIds?: readonly string[];
  text?: string;
  parentId?: string | null;
  state?: WorkflowState;
}

export function createIssue(db: AppDatabase, input: CreateIssueInput) {
  validateTitle(input.title);

  return db.transaction((tx) => {
    if (input.parentId !== undefined && input.parentId !== null) {
      const parent = tx
        .select({ id: issues.id })
        .from(issues)
        .where(eq(issues.id, input.parentId))
        .get();
      if (!parent) {
        throw new DomainError('ISSUE_NOT_FOUND', `Parent issue ${input.parentId} was not found`);
      }
    }

    const issue = tx
      .insert(issues)
      .values({
        title: input.title,
        description: input.description ?? null,
        parentId: input.parentId ?? null,
        createdAt: new Date(),
      })
      .returning()
      .get();
    if (!issue) {
      throw new Error('Issue insert did not return the created issue');
    }

    return issue;
  });
}

export function getIssue(db: AppDatabase, id: string) {
  return db.select().from(issues).where(eq(issues.id, id)).get();
}

export function listIssues(db: AppDatabase, filters: ListIssuesFilters = {}) {
  const conditions: SQL[] = [];

  if (filters.parentId !== undefined) {
    conditions.push(
      filters.parentId === null ? isNull(issues.parentId) : eq(issues.parentId, filters.parentId),
    );
  }

  if (filters.state !== undefined) {
    conditions.push(eq(issues.state, filters.state));
  }

  for (const tagId of new Set(filters.tagIds ?? [])) {
    conditions.push(
      exists(
        db
          .select({ issueId: issueTags.issueId })
          .from(issueTags)
          .where(and(eq(issueTags.issueId, issues.id), eq(issueTags.tagId, tagId))),
      ),
    );
  }

  const text = filters.text?.trim();
  if (text) {
    const escapedText = text.replace(/[\\%_]/g, '\\$&');
    const pattern = `%${escapedText}%`;
    const escapeCharacter = '\\';
    conditions.push(
      sql`(
        ${issues.title} LIKE ${pattern} ESCAPE ${escapeCharacter}
        OR ${issues.description} LIKE ${pattern} ESCAPE ${escapeCharacter}
      )`,
    );
  }

  return db
    .select()
    .from(issues)
    .where(and(...conditions))
    .orderBy(...newestFirst)
    .all();
}

/** Issue lists are ordered newest first; issues created in the same millisecond by insertion. */
const newestFirst = [desc(issues.createdAt), desc(sql`${issues}.rowid`)];

export function updateIssue(db: AppDatabase, id: string, input: UpdateIssueInput) {
  return db.transaction((tx) => {
    const current = tx.select().from(issues).where(eq(issues.id, id)).get();
    if (!current) {
      throw new DomainError('ISSUE_NOT_FOUND', `Issue ${id} was not found`);
    }

    const changes: Partial<typeof issues.$inferInsert> = {};

    if (input.title !== undefined) {
      validateTitle(input.title);
      changes.title = input.title;
    }

    if (input.description !== undefined) {
      changes.description = input.description;
    }

    if (input.parentId !== undefined) {
      if (input.parentId !== null) {
        validateParentChange(tx, id, input.parentId);
      }
      changes.parentId = input.parentId;
    }

    if (input.state !== undefined) {
      if (!isWorkflowState(input.state)) {
        throw new DomainError(
          'INVALID_WORKFLOW_STATE',
          `Workflow state ${String(input.state)} is not allowed`,
        );
      }
      changes.state = input.state;
    }

    if (Object.keys(changes).length === 0) {
      return current;
    }

    const updated = tx.update(issues).set(changes).where(eq(issues.id, id)).returning().get();
    if (!updated) {
      throw new Error(`Issue ${id} disappeared while it was being updated`);
    }

    return updated;
  });
}

export function deleteIssue(db: AppDatabase, id: string): void {
  const result = db.delete(issues).where(eq(issues.id, id)).run();
  if (result.changes === 0) {
    throw new DomainError('ISSUE_NOT_FOUND', `Issue ${id} was not found`);
  }
}

function validateParentChange(
  db: Pick<AppDatabase, 'select'>,
  issueId: string,
  parentId: string,
): void {
  const visited = new Set<string>();
  let ancestorId: string | null = parentId;

  while (ancestorId !== null) {
    if (ancestorId === issueId || visited.has(ancestorId)) {
      throw new DomainError('ISSUE_CYCLE', 'The parent change would create an issue cycle');
    }

    visited.add(ancestorId);
    const ancestor = db
      .select({ parentId: issues.parentId })
      .from(issues)
      .where(eq(issues.id, ancestorId))
      .get();
    if (!ancestor) {
      throw new DomainError('ISSUE_NOT_FOUND', `Parent issue ${ancestorId} was not found`);
    }
    ancestorId = ancestor.parentId;
  }
}

function validateTitle(title: string): void {
  if (title.trim().length === 0) {
    throw new DomainError('INVALID_TITLE', 'Issue title must not be empty');
  }
}

function isWorkflowState(state: string): state is WorkflowState {
  return workflowStates.some((allowed) => allowed === state);
}
