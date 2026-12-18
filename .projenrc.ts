import { javascript, typescript } from 'projen';

const project = new typescript.TypeScriptProject({
  name: 'jira-lite',
  defaultReleaseBranch: 'main',
  projenrcTs: true,
  packageManager: javascript.NodePackageManager.NPM,
  jest: false,
  release: false,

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

project.addTask('dev', { exec: 'tsx watch src/index.ts' });
project.testTask.reset('vitest run');
project.addTask('test:watch', { exec: 'vitest' });
project.addTask('format', { exec: 'prettier --write .' });
project.addTask('db:generate', { exec: 'drizzle-kit generate' });
project.addTask('db:migrate', { exec: 'drizzle-kit migrate' });

project.synth();
