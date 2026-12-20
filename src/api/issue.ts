import { field, mutation, query, resolver } from '@gqloom/core';
import { z } from 'zod';
import { dbOf } from './context.js';
import { CreateIssueInput, id, Issue, IssueFilter, Tag, UpdateIssueInput } from './types.js';
import { createIssue, deleteIssue, getIssue, listIssues, updateIssue } from '../domain/issues.js';
import { listTagsForIssue } from '../domain/tags.js';

export const issueResolver = resolver.of(Issue, {
  parentId: field.hidden,

  parent: field(Issue.nullable()).resolve((issue, _input, payload) =>
    issue.parentId === null ? null : (getIssue(dbOf(payload), issue.parentId) ?? null),
  ),

  children: field(z.array(Issue))
    .description('Newest first.')
    .resolve((issue, _input, payload) => listIssues(dbOf(payload), { parentId: issue.id })),

  tags: field(z.array(Tag)).resolve((issue, _input, payload) =>
    listTagsForIssue(dbOf(payload), issue.id),
  ),

  issue: query(Issue.nullable())
    .input({ id: id() })
    .resolve(({ id: issueId }, payload) => getIssue(dbOf(payload), issueId) ?? null),

  issues: query(z.array(Issue))
    .description('Issues matching the filter, newest first.')
    .input({ filter: IssueFilter.optional() })
    .resolve(({ filter }, payload) => listIssues(dbOf(payload), filter)),

  createIssue: mutation(Issue)
    .input({ input: CreateIssueInput })
    .resolve(({ input }, payload) => createIssue(dbOf(payload), input)),

  updateIssue: mutation(Issue)
    .input({ id: id(), input: UpdateIssueInput })
    .resolve(({ id: issueId, input }, payload) => updateIssue(dbOf(payload), issueId, input)),

  deleteIssue: mutation(id())
    .description('Returns the deleted issue ID. Its children become root issues.')
    .input({ id: id() })
    .resolve(({ id: issueId }, payload) => {
      deleteIssue(dbOf(payload), issueId);
      return issueId;
    }),
});
