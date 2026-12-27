import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';

/** In dev, Vite proxies /graphql to the API on :4000 (see ui/vite.config.ts). */
export const client = new ApolloClient({
  link: new HttpLink({ uri: '/graphql' }),
  cache: new InMemoryCache({
    typePolicies: {
      // A mutation returns the issue's full tag list, so it replaces the cached one.
      Issue: { fields: { tags: { merge: false } } },
    },
  }),
});
