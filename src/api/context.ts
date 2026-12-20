import type { ResolverPayload } from '@gqloom/core';
import type { AppDatabase } from '../db/index.js';

export interface ApiContext {
  db: AppDatabase;
}

// Types payload.context in every resolver and middleware.
declare module '@gqloom/core' {
  interface GQLoomRegister {
    context: ApiContext;
  }
}

/** The request's database. GQLoom passes no payload only when a resolver is called directly. */
export function dbOf(payload: ResolverPayload | undefined): AppDatabase {
  if (!payload) {
    throw new Error('Resolver was called without a GraphQL payload');
  }

  return payload.context.db;
}
