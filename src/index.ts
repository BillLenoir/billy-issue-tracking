import { startServer } from './api/server.js';
import { createDatabase } from './db/index.js';

const port = Number(process.env.PORT ?? 4000);

startServer(createDatabase(), port)
  .then((url) => console.log(`GraphQL API ready at ${url}`))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
