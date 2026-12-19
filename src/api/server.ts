import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { schema, type ApiContext } from './schema.js';
import type { AppDatabase } from '../db/index.js';

/** Starts the GraphQL API over the given database and returns its URL. */
export async function startServer(db: AppDatabase, port: number): Promise<string> {
  const server = new ApolloServer<ApiContext>({ schema });
  const { url } = await startStandaloneServer(server, {
    listen: { port },
    context: async () => ({ db }),
  });

  return url;
}
