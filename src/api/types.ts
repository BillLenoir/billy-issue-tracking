import { asEnumType, asField, asObjectType } from '@gqloom/zod';
import { GraphQLID, GraphQLList, GraphQLNonNull } from 'graphql';
import { z } from 'zod';
import { workflowStates, type WorkflowState } from '../db/schema.js';

// The Zod schemas here are the API's types: GQLoom weaves each into a GraphQL type and
// validates arguments against it before a resolver runs.
//
// Explicit null is accepted only where it means something: clearing a description,
// making an issue a root issue, or filtering for root issues. Elsewhere inputs use
// .optional(), which rejects null with BAD_USER_INPUT.

/** A required ID: a string to Zod, ID! to GraphQL. */
export const id = () => z.string().register(asField, { type: new GraphQLNonNull(GraphQLID) });

/** An ID that may be omitted, or null where null has a meaning. */
const nullableId = (description: string) =>
  z.string().nullable().optional().register(asField, { type: GraphQLID, description });

/** GraphQL names are upper case (BACKLOG); resolvers see the stored values (backlog). */
export const WorkflowStateEnum = z
  .enum(
    Object.fromEntries(workflowStates.map((state) => [state.toUpperCase(), state])) as {
      [S in WorkflowState as Uppercase<S>]: S;
    },
  )
  .register(asEnumType, { name: 'WorkflowState' });

export const WorkflowStateOption = z
  .object({ value: WorkflowStateEnum, label: z.string() })
  .register(asObjectType, { name: 'WorkflowStateOption' });

/** An issue as the domain returns it. parentId is hidden from GraphQL; Issue.parent uses it. */
export const Issue = z
  .object({
    id: id(),
    title: z.string(),
    description: z.string().nullable().describe('Markdown.'),
    state: WorkflowStateEnum,
    createdAt: z.date(),
    parentId: z.string().nullable(),
  })
  .register(asObjectType, { name: 'Issue' });

export const Tag = z
  .object({ id: id(), title: z.string() })
  .register(asObjectType, { name: 'Tag' });

export const IssueFilter = z
  .object({
    tagIds: z
      .array(z.string())
      .optional()
      .register(asField, {
        type: new GraphQLList(new GraphQLNonNull(GraphQLID)),
        description: 'Issues that have every listed tag.',
      }),
    text: z.string().optional().describe('Case-insensitive substring of the title or description.'),
    parentId: nullableId('Children of this issue. Null for root issues only; omit for any parent.'),
    state: WorkflowStateEnum.optional(),
  })
  .register(asObjectType, { name: 'IssueFilter' });

export const CreateIssueInput = z
  .object({
    title: z.string(),
    description: z.string().nullable().optional().describe('Markdown.'),
    parentId: nullableId('Parent issue. Omit or null for a root issue.'),
  })
  .register(asObjectType, {
    name: 'CreateIssueInput',
    description: 'New issues start in BACKLOG.',
  });

export const UpdateIssueInput = z
  .object({
    title: z.string().optional(),
    description: z.string().nullable().optional().describe('Markdown. Null clears it.'),
    parentId: nullableId('Null makes this a root issue.'),
    state: WorkflowStateEnum.optional(),
  })
  .register(asObjectType, {
    name: 'UpdateIssueInput',
    description: 'Omitted fields are left unchanged.',
  });

export const CreateTagInput = z
  .object({ title: z.string() })
  .register(asObjectType, { name: 'CreateTagInput' });

export const UpdateTagInput = z
  .object({ title: z.string() })
  .register(asObjectType, { name: 'UpdateTagInput' });
