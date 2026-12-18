import { javascript, TextFile, typescript } from 'projen';

const project = new typescript.TypeScriptProject({
  name: 'jira-lite',
  defaultReleaseBranch: 'main',
  projenrcTs: true,
  packageManager: javascript.NodePackageManager.NPM,
  jest: false,
  release: false,
  tsconfig: {
    compilerOptions: {
      skipLibCheck: true,
    },
  },

  // Linting and formatting
  eslint: true,
  eslintOptions: {
    dirs: ['src'],
    devdirs: ['test'],
    prettier: true, // ESLint defers formatting rules to Prettier
  },
  prettier: true,
  prettierOptions: {
    settings: {
      singleQuote: true,
      trailingComma: javascript.TrailingComma.ALL,
      printWidth: 100,
    },
  },

  deps: ['drizzle-orm', 'better-sqlite3', 'zod'],
  devDeps: ['tsx', 'vitest', 'drizzle-kit', '@types/better-sqlite3'],
  gitignore: ['*.db', '.env'],
});

project.npmignore?.addPatterns('*.db', '.env');

project.addTask('dev', { exec: 'tsx watch src/index.ts' });
project.testTask.reset('vitest run');
project.addTask('test:watch', { exec: 'vitest' });
project.addTask('format', { exec: 'prettier --write .' });
project.addTask('db:generate', {
  exec: 'drizzle-kit generate --config=drizzle.config.ts',
});
project.addTask('db:migrate', {
  exec: 'drizzle-kit migrate --config=drizzle.config.ts',
});

new TextFile(project, 'drizzle.config.ts', {
  marker: true,
  markerCommentPrefix: '//',
  lines: [
    "import { defineConfig } from 'drizzle-kit';",
    '',
    'export default defineConfig({',
    "  dialect: 'sqlite',",
    "  schema: './src/db/schema.ts',",
    "  out: './drizzle',",
    '  dbCredentials: {',
    "    url: './jira-lite.db',",
    '  },',
    '});',
  ],
});

project.synth();
