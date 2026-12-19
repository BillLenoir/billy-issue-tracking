import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { printSchema } from 'graphql';
import { schema } from './schema.js';

// Writes the Pothos schema to schema.graphql at the repository root.
// With --check, writes nothing and fails if schema.graphql is out of date.

const schemaPath = join(import.meta.dirname, '..', '..', 'schema.graphql');
const header =
  '# Generated from the Pothos schema in src/api. Do not edit by hand.\n' +
  '# Regenerate with: npx projen api:schema\n\n';
const printed = `${header}${printSchema(schema)}\n`;

if (process.argv.includes('--check')) {
  const current = existsSync(schemaPath) ? readFileSync(schemaPath, 'utf8') : '';
  if (current !== printed) {
    console.error('schema.graphql is out of date. Run: npx projen api:schema');
    process.exitCode = 1;
  }
} else {
  writeFileSync(schemaPath, printed);
}
