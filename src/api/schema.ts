import type { GraphQLSchema } from 'graphql';
import { builder } from './builder.js';
import './date-time.js';
import './workflow-state.js';
import './issue.js';
import './tag.js';

export type { ApiContext } from './builder.js';

// Keep definition order (fields in a readable order, enum values in workflow order).
export const schema: GraphQLSchema = builder.toSchema({ sortSchema: false });
