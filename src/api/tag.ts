import { mutation, query, resolver } from '@gqloom/core';
import { z } from 'zod';
import { dbOf } from './context.js';
import { CreateTagInput, id, Issue, Tag, UpdateTagInput } from './types.js';
import type { AppDatabase } from '../db/index.js';
import { DomainError } from '../domain/errors.js';
import { getIssue } from '../domain/issues.js';
import {
  attachTagToIssue,
  createTag,
  deleteTag,
  detachTagFromIssue,
  getTag,
  listTags,
  updateTag,
} from '../domain/tags.js';

export const tagResolver = resolver.of(Tag, {
  tag: query(Tag.nullable())
    .input({ id: id() })
    .resolve(({ id: tagId }, payload) => getTag(dbOf(payload), tagId) ?? null),

  tags: query(z.array(Tag))
    .description('All tags, ordered by title.')
    .resolve((_input, payload) => listTags(dbOf(payload))),

  createTag: mutation(Tag)
    .input({ input: CreateTagInput })
    .resolve(({ input }, payload) => createTag(dbOf(payload), input)),

  updateTag: mutation(Tag)
    .input({ id: id(), input: UpdateTagInput })
    .resolve(({ id: tagId, input }, payload) => updateTag(dbOf(payload), tagId, input)),

  deleteTag: mutation(id())
    .description('Returns the deleted tag ID. Issues that had the tag remain.')
    .input({ id: id() })
    .resolve(({ id: tagId }, payload) => {
      deleteTag(dbOf(payload), tagId);
      return tagId;
    }),

  attachTag: mutation(Issue)
    .description('Attaching a tag the issue already has is a no-op.')
    .input({ issueId: id(), tagId: id() })
    .resolve(({ issueId, tagId }, payload) => {
      const db = dbOf(payload);
      attachTagToIssue(db, issueId, tagId);
      return requireIssue(db, issueId);
    }),

  detachTag: mutation(Issue)
    .description('Detaching a tag the issue does not have is a no-op.')
    .input({ issueId: id(), tagId: id() })
    .resolve(({ issueId, tagId }, payload) => {
      const db = dbOf(payload);
      detachTagFromIssue(db, issueId, tagId);
      return requireIssue(db, issueId);
    }),
});

function requireIssue(db: AppDatabase, issueId: string) {
  const issue = getIssue(db, issueId);
  if (!issue) {
    throw new DomainError('ISSUE_NOT_FOUND', `Issue ${issueId} was not found`);
  }

  return issue;
}
