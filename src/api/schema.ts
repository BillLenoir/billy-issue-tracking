import { weave } from '@gqloom/core';
import { ZodWeaver } from '@gqloom/zod';
import type { GraphQLSchema } from 'graphql';
import { z } from 'zod';
import { DateTime } from './date-time.js';
import { errorCodes } from './errors.js';
import { issueResolver } from './issue.js';
import { tagResolver } from './tag.js';
import { workflowStateResolver } from './workflow-state.js';

export type { ApiContext } from './context.js';

const zodConfig = ZodWeaver.config({
  presetGraphQLType: (schema) => (schema instanceof z.ZodDate ? DateTime : undefined),
});

export const schema: GraphQLSchema = weave(
  ZodWeaver,
  zodConfig,
  workflowStateResolver,
  issueResolver,
  tagResolver,
  errorCodes,
);
