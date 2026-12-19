import { GraphQLError } from 'graphql';
import { z } from 'zod';
import { builder } from './builder.js';
import { callDomain, parseInput } from './errors.js';
import type { AppDatabase } from '../db/index.js';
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

const tagInputSchema = z.object({ title: z.string() });

builder.objectType('Tag', {
  fields: (t) => ({
    id: t.exposeID('id'),
    title: t.exposeString('title'),
  }),
});

const CreateTagInput = builder.inputType('CreateTagInput', {
  fields: (t) => ({ title: t.string({ required: true }) }),
});

const UpdateTagInput = builder.inputType('UpdateTagInput', {
  fields: (t) => ({ title: t.string({ required: true }) }),
});

builder.queryFields((t) => ({
  tag: t.field({
    type: 'Tag',
    nullable: true,
    args: { id: t.arg.id({ required: true }) },
    resolve: (_root, { id }, { db }) => getTag(db, id) ?? null,
  }),
  tags: t.field({
    type: ['Tag'],
    description: 'All tags, ordered by title.',
    resolve: (_root, _args, { db }) => listTags(db),
  }),
}));

builder.mutationFields((t) => ({
  createTag: t.field({
    type: 'Tag',
    args: { input: t.arg({ type: CreateTagInput, required: true }) },
    resolve: (_root, args, { db }) => {
      const input = parseInput(tagInputSchema, args.input);
      return callDomain(() => createTag(db, input));
    },
  }),
  updateTag: t.field({
    type: 'Tag',
    args: {
      id: t.arg.id({ required: true }),
      input: t.arg({ type: UpdateTagInput, required: true }),
    },
    resolve: (_root, args, { db }) => {
      const input = parseInput(tagInputSchema, args.input);
      return callDomain(() => updateTag(db, args.id, input));
    },
  }),
  deleteTag: t.id({
    description: 'Returns the deleted tag ID. Issues that had the tag remain.',
    args: { id: t.arg.id({ required: true }) },
    resolve: (_root, { id }, { db }) => {
      callDomain(() => deleteTag(db, id));
      return id;
    },
  }),
  attachTag: t.field({
    type: 'Issue',
    description: 'Attaching a tag the issue already has is a no-op.',
    args: { issueId: t.arg.id({ required: true }), tagId: t.arg.id({ required: true }) },
    resolve: (_root, { issueId, tagId }, { db }) => {
      callDomain(() => attachTagToIssue(db, issueId, tagId));
      return requireIssue(db, issueId);
    },
  }),
  detachTag: t.field({
    type: 'Issue',
    description: 'Detaching a tag the issue does not have is a no-op.',
    args: { issueId: t.arg.id({ required: true }), tagId: t.arg.id({ required: true }) },
    resolve: (_root, { issueId, tagId }, { db }) => {
      callDomain(() => detachTagFromIssue(db, issueId, tagId));
      return requireIssue(db, issueId);
    },
  }),
}));

function requireIssue(db: AppDatabase, issueId: string) {
  const issue = getIssue(db, issueId);
  if (!issue) {
    throw new GraphQLError(`Issue ${issueId} was not found`, {
      extensions: { code: 'ISSUE_NOT_FOUND' },
    });
  }

  return issue;
}
