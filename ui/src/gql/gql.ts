/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query Issue($id: ID!) {\n    issue(id: $id) {\n      id\n      title\n      description\n      state\n      createdAt\n      parent {\n        id\n        title\n      }\n      children {\n        id\n        title\n        state\n      }\n      tags {\n        id\n        title\n      }\n    }\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n  }\n": typeof types.IssueDocument,
    "\n  mutation UpdateIssue($id: ID!, $input: UpdateIssueInput!) {\n    updateIssue(id: $id, input: $input) {\n      id\n      title\n      description\n      state\n      parent {\n        id\n        title\n      }\n    }\n  }\n": typeof types.UpdateIssueDocument,
    "\n  mutation DeleteIssue($id: ID!) {\n    deleteIssue(id: $id)\n  }\n": typeof types.DeleteIssueDocument,
    "\n  query ParentOptions {\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n": typeof types.ParentOptionsDocument,
    "\n  mutation AttachTag($issueId: ID!, $tagId: ID!) {\n    attachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n": typeof types.AttachTagDocument,
    "\n  mutation DetachTag($issueId: ID!, $tagId: ID!) {\n    detachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n": typeof types.DetachTagDocument,
    "\n  query FilterOptions {\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n": typeof types.FilterOptionsDocument,
    "\n  query Issues($filter: IssueFilter) {\n    issues(filter: $filter) {\n      id\n      title\n      state\n      createdAt\n      tags {\n        id\n        title\n      }\n    }\n  }\n": typeof types.IssuesDocument,
    "\n  mutation CreateIssue($input: CreateIssueInput!) {\n    createIssue(input: $input) {\n      id\n    }\n  }\n": typeof types.CreateIssueDocument,
    "\n  query TagList {\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      tags {\n        id\n      }\n    }\n  }\n": typeof types.TagListDocument,
    "\n  mutation CreateTag($input: CreateTagInput!) {\n    createTag(input: $input) {\n      id\n      title\n    }\n  }\n": typeof types.CreateTagDocument,
    "\n  mutation UpdateTag($id: ID!, $input: UpdateTagInput!) {\n    updateTag(id: $id, input: $input) {\n      id\n      title\n    }\n  }\n": typeof types.UpdateTagDocument,
    "\n  mutation DeleteTag($id: ID!) {\n    deleteTag(id: $id)\n  }\n": typeof types.DeleteTagDocument,
};
const documents: Documents = {
    "\n  query Issue($id: ID!) {\n    issue(id: $id) {\n      id\n      title\n      description\n      state\n      createdAt\n      parent {\n        id\n        title\n      }\n      children {\n        id\n        title\n        state\n      }\n      tags {\n        id\n        title\n      }\n    }\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n  }\n": types.IssueDocument,
    "\n  mutation UpdateIssue($id: ID!, $input: UpdateIssueInput!) {\n    updateIssue(id: $id, input: $input) {\n      id\n      title\n      description\n      state\n      parent {\n        id\n        title\n      }\n    }\n  }\n": types.UpdateIssueDocument,
    "\n  mutation DeleteIssue($id: ID!) {\n    deleteIssue(id: $id)\n  }\n": types.DeleteIssueDocument,
    "\n  query ParentOptions {\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n": types.ParentOptionsDocument,
    "\n  mutation AttachTag($issueId: ID!, $tagId: ID!) {\n    attachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n": types.AttachTagDocument,
    "\n  mutation DetachTag($issueId: ID!, $tagId: ID!) {\n    detachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n": types.DetachTagDocument,
    "\n  query FilterOptions {\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n": types.FilterOptionsDocument,
    "\n  query Issues($filter: IssueFilter) {\n    issues(filter: $filter) {\n      id\n      title\n      state\n      createdAt\n      tags {\n        id\n        title\n      }\n    }\n  }\n": types.IssuesDocument,
    "\n  mutation CreateIssue($input: CreateIssueInput!) {\n    createIssue(input: $input) {\n      id\n    }\n  }\n": types.CreateIssueDocument,
    "\n  query TagList {\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      tags {\n        id\n      }\n    }\n  }\n": types.TagListDocument,
    "\n  mutation CreateTag($input: CreateTagInput!) {\n    createTag(input: $input) {\n      id\n      title\n    }\n  }\n": types.CreateTagDocument,
    "\n  mutation UpdateTag($id: ID!, $input: UpdateTagInput!) {\n    updateTag(id: $id, input: $input) {\n      id\n      title\n    }\n  }\n": types.UpdateTagDocument,
    "\n  mutation DeleteTag($id: ID!) {\n    deleteTag(id: $id)\n  }\n": types.DeleteTagDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Issue($id: ID!) {\n    issue(id: $id) {\n      id\n      title\n      description\n      state\n      createdAt\n      parent {\n        id\n        title\n      }\n      children {\n        id\n        title\n        state\n      }\n      tags {\n        id\n        title\n      }\n    }\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n  }\n"): (typeof documents)["\n  query Issue($id: ID!) {\n    issue(id: $id) {\n      id\n      title\n      description\n      state\n      createdAt\n      parent {\n        id\n        title\n      }\n      children {\n        id\n        title\n        state\n      }\n      tags {\n        id\n        title\n      }\n    }\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateIssue($id: ID!, $input: UpdateIssueInput!) {\n    updateIssue(id: $id, input: $input) {\n      id\n      title\n      description\n      state\n      parent {\n        id\n        title\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateIssue($id: ID!, $input: UpdateIssueInput!) {\n    updateIssue(id: $id, input: $input) {\n      id\n      title\n      description\n      state\n      parent {\n        id\n        title\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteIssue($id: ID!) {\n    deleteIssue(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteIssue($id: ID!) {\n    deleteIssue(id: $id)\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query ParentOptions {\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  query ParentOptions {\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AttachTag($issueId: ID!, $tagId: ID!) {\n    attachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation AttachTag($issueId: ID!, $tagId: ID!) {\n    attachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DetachTag($issueId: ID!, $tagId: ID!) {\n    detachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n"): (typeof documents)["\n  mutation DetachTag($issueId: ID!, $tagId: ID!) {\n    detachTag(issueId: $issueId, tagId: $tagId) {\n      id\n      tags {\n        id\n        title\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query FilterOptions {\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  query FilterOptions {\n    workflowStates {\n      value\n      label\n    }\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      title\n      parent {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Issues($filter: IssueFilter) {\n    issues(filter: $filter) {\n      id\n      title\n      state\n      createdAt\n      tags {\n        id\n        title\n      }\n    }\n  }\n"): (typeof documents)["\n  query Issues($filter: IssueFilter) {\n    issues(filter: $filter) {\n      id\n      title\n      state\n      createdAt\n      tags {\n        id\n        title\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateIssue($input: CreateIssueInput!) {\n    createIssue(input: $input) {\n      id\n    }\n  }\n"): (typeof documents)["\n  mutation CreateIssue($input: CreateIssueInput!) {\n    createIssue(input: $input) {\n      id\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query TagList {\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      tags {\n        id\n      }\n    }\n  }\n"): (typeof documents)["\n  query TagList {\n    tags {\n      id\n      title\n    }\n    issues {\n      id\n      tags {\n        id\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreateTag($input: CreateTagInput!) {\n    createTag(input: $input) {\n      id\n      title\n    }\n  }\n"): (typeof documents)["\n  mutation CreateTag($input: CreateTagInput!) {\n    createTag(input: $input) {\n      id\n      title\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdateTag($id: ID!, $input: UpdateTagInput!) {\n    updateTag(id: $id, input: $input) {\n      id\n      title\n    }\n  }\n"): (typeof documents)["\n  mutation UpdateTag($id: ID!, $input: UpdateTagInput!) {\n    updateTag(id: $id, input: $input) {\n      id\n      title\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeleteTag($id: ID!) {\n    deleteTag(id: $id)\n  }\n"): (typeof documents)["\n  mutation DeleteTag($id: ID!) {\n    deleteTag(id: $id)\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;