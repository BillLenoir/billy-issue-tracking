import { startServer } from './api/server.js';
import { selectedDatabase } from './db/databases.js';
import { createDatabase } from './db/index.js';

const port = Number(process.env.PORT ?? 4000);

let database: ReturnType<typeof selectedDatabase>;
try {
  database = selectedDatabase();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

startServer(createDatabase(database.path), port)
  .then((url) =>
    console.log(`GraphQL API ready at ${url} (${database.name} database: ${database.path})`),
  )
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
