import { z } from 'zod';
import { builder } from './builder.js';
import { callDomain, parseInput } from './errors.js';
import { WorkflowStateEnum } from './workflow-state.js';
import { workflowStates } from '../db/schema.js';
import { createIssue, deleteIssue, getIssue, listIssues, updateIssue } from '../domain/issues.js';
import { listTagsForIssue } from '../domain/tags.js';

// Explicit null is accepted only where it means something: clearing a description,
// making an issue a root issue, or filtering for root issues. Anywhere else it is rejected.

const workflowState = z.enum(workflowStates);

const issueFilterSchema = z
  .object({
    tagIds: z.array(z.string()).optional(),
    text: z.string().optional(),
    parentId: z.string().nullable().optional(),
    state: workflowState.optional(),
  })
  .optional();

const createIssueSchema = z.object({
  title: z.string(),
  description: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
});

const updateIssueSchema = z.object({
  title: z.string().optional(),
  description: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  state: workflowState.optional(),
});

builder.objectType('Issue', {
  fields: (t) => ({
    id: t.exposeID('id'),
    title: t.exposeString('title'),
    description: t.exposeString('description', {
      nullable: true,
      description: 'Markdown.',
    }),
    state: t.expose('state', { type: WorkflowStateEnum }),
    createdAt: t.expose('createdAt', { type: 'DateTime' }),
    parent: t.field({
      type: 'Issue',
      nullable: true,
      resolve: (issue, _args, { db }) =>
        issue.parentId === null ? null : (getIssue(db, issue.parentId) ?? null),
    }),
    children: t.field({
      type: ['Issue'],
      description: 'Newest first.',
      resolve: (issue, _args, { db }) => listIssues(db, { parentId: issue.id }),
    }),
    tags: t.field({
      type: ['Tag'],
      resolve: (issue, _args, { db }) => listTagsForIssue(db, issue.id),
    }),
  }),
});

const IssueFilter = builder.inputType('IssueFilter', {
  fields: (t) => ({
    tagIds: t.idList({ description: 'Issues that have every listed tag.' }),
    text: t.string({
      description: 'Case-insensitive substring of the title or description.',
    }),
    parentId: t.id({
      description: 'Children of this issue. Null for root issues only; omit for any parent.',
    }),
    state: t.field({ type: WorkflowStateEnum }),
  }),
});

const CreateIssueInput = builder.inputType('CreateIssueInput', {
  description: 'New issues start in BACKLOG.',
  fields: (t) => ({
    title: t.string({ required: true }),
    description: t.string({ description: 'Markdown.' }),
    parentId: t.id(),
  }),
});

const UpdateIssueInput = builder.inputType('UpdateIssueInput', {
  description: 'Omitted fields are left unchanged.',
  fields: (t) => ({
    title: t.string(),
    description: t.string({ description: 'Markdown. Null clears it.' }),
    parentId: t.id({ description: 'Null makes this a root issue.' }),
    state: t.field({ type: WorkflowStateEnum }),
  }),
});

builder.queryFields((t) => ({
  issue: t.field({
    type: 'Issue',
    nullable: true,
    args: { id: t.arg.id({ required: true }) },
    resolve: (_root, { id }, { db }) => getIssue(db, id) ?? null,
  }),
  issues: t.field({
    type: ['Issue'],
    description: 'Issues matching the filter, newest first.',
    args: { filter: t.arg({ type: IssueFilter }) },
    resolve: (_root, args, { db }) => listIssues(db, parseInput(issueFilterSchema, args.filter)),
  }),
}));

builder.mutationFields((t) => ({
  createIssue: t.field({
    type: 'Issue',
    args: { input: t.arg({ type: CreateIssueInput, required: true }) },
    resolve: (_root, args, { db }) => {
      const input = parseInput(createIssueSchema, args.input);
      return callDomain(() => createIssue(db, input));
    },
  }),
  updateIssue: t.field({
    type: 'Issue',
    args: {
      id: t.arg.id({ required: true }),
      input: t.arg({ type: UpdateIssueInput, required: true }),
    },
    resolve: (_root, args, { db }) => {
      const input = parseInput(updateIssueSchema, args.input);
      return callDomain(() => updateIssue(db, args.id, input));
    },
  }),
  deleteIssue: t.id({
    description: 'Returns the deleted issue ID. Its children become root issues.',
    args: { id: t.arg.id({ required: true }) },
    resolve: (_root, { id }, { db }) => {
      callDomain(() => deleteIssue(db, id));
      return id;
    },
  }),
}));
