import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';

/** In dev, Vite proxies /graphql to the API on :4000 (see ui/vite.config.ts). */
export const client = new ApolloClient({
  link: new HttpLink({ uri: '/graphql' }),
  cache: new InMemoryCache(),
});
