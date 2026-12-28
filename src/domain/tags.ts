import { and, eq, ne, sql } from 'drizzle-orm';
import { DomainError } from './errors.js';
import type { AppDatabase } from '../db/index.js';
import { issueTags, issues, tags } from '../db/schema.js';

/** Tag lists are ordered by title, case-insensitive. */
const titleOrder = sql`${tags.title} collate nocase`;

export interface CreateTagInput {
  title: string;
}

export interface UpdateTagInput {
  title: string;
}

export function createTag(db: AppDatabase, input: CreateTagInput) {
  const title = normalizeTitle(input.title);
  assertUniqueTitle(db, title);

  const tag = db.insert(tags).values({ title }).returning().get();
  if (!tag) {
    throw new Error('Tag insert did not return the created tag');
  }

  return tag;
}

export function getTag(db: AppDatabase, id: string) {
  return db.select().from(tags).where(eq(tags.id, id)).get();
}

export function listTags(db: AppDatabase) {
  return db.select().from(tags).orderBy(titleOrder).all();
}

export function updateTag(db: AppDatabase, id: string, input: UpdateTagInput) {
  const title = normalizeTitle(input.title);

  return db.transaction((tx) => {
    const current = tx.select().from(tags).where(eq(tags.id, id)).get();
    if (!current) {
      throw new DomainError('TAG_NOT_FOUND', `Tag ${id} was not found`);
    }

    assertUniqueTitle(tx, title, id);

    const updated = tx.update(tags).set({ title }).where(eq(tags.id, id)).returning().get();
    if (!updated) {
      throw new Error(`Tag ${id} disappeared while it was being updated`);
    }

    return updated;
  });
}

export function deleteTag(db: AppDatabase, id: string): void {
  const result = db.delete(tags).where(eq(tags.id, id)).run();
  if (result.changes === 0) {
    throw new DomainError('TAG_NOT_FOUND', `Tag ${id} was not found`);
  }
}

export function listTagsForIssue(db: AppDatabase, issueId: string) {
  return db
    .select({ id: tags.id, title: tags.title })
    .from(issueTags)
    .innerJoin(tags, eq(issueTags.tagId, tags.id))
    .where(eq(issueTags.issueId, issueId))
    .orderBy(titleOrder)
    .all();
}

export function attachTagToIssue(db: AppDatabase, issueId: string, tagId: string): void {
  db.transaction((tx) => {
    if (!issueExists(tx, issueId)) {
      throw new DomainError('ISSUE_NOT_FOUND', `Issue ${issueId} was not found`);
    }

    if (!tx.select({ id: tags.id }).from(tags).where(eq(tags.id, tagId)).get()) {
      throw new DomainError('TAG_NOT_FOUND', `Tag ${tagId} was not found`);
    }

    tx.insert(issueTags).values({ issueId, tagId }).onConflictDoNothing().run();
  });
}

export function detachTagFromIssue(db: AppDatabase, issueId: string, tagId: string): void {
  db.transaction((tx) => {
    if (!issueExists(tx, issueId)) {
      throw new DomainError('ISSUE_NOT_FOUND', `Issue ${issueId} was not found`);
    }
    if (!tx.select({ id: tags.id }).from(tags).where(eq(tags.id, tagId)).get()) {
      throw new DomainError('TAG_NOT_FOUND', `Tag ${tagId} was not found`);
    }

    tx.delete(issueTags)
      .where(and(eq(issueTags.issueId, issueId), eq(issueTags.tagId, tagId)))
      .run();
  });
}

function assertUniqueTitle(
  db: Pick<AppDatabase, 'select'>,
  title: string,
  exceptId?: string,
): void {
  const titleMatches = sql`${tags.title} collate nocase = ${title}`;
  const duplicate =
    exceptId === undefined
      ? db.select({ id: tags.id }).from(tags).where(titleMatches).get()
      : db
          .select({ id: tags.id })
          .from(tags)
          .where(and(titleMatches, ne(tags.id, exceptId)))
          .get();

  if (duplicate) {
    throw new DomainError('TAG_TITLE_TAKEN', `A tag titled "${title}" already exists`);
  }
}

/** Trims surrounding spaces, so "Bug " and "Bug" can't be two tags. Rejects an empty title. */
function normalizeTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new DomainError('INVALID_TITLE', 'Tag title must not be empty');
  }
  return trimmed;
}

function issueExists(db: Pick<AppDatabase, 'select'>, issueId: string): boolean {
  return Boolean(db.select({ id: issues.id }).from(issues).where(eq(issues.id, issueId)).get());
}
