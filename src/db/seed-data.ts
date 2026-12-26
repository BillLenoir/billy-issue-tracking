import type { AppDatabase } from './index.js';
import { issueTags, issues, tags } from './schema.js';
import type { WorkflowState } from './schema.js';
import { createIssue, updateIssue } from '../domain/issues.js';
import { attachTagToIssue, createTag } from '../domain/tags.js';

const tagTitles = ['API', 'Bug', 'Documentation', 'Feature', 'Performance', 'UI'] as const;
type TagTitle = (typeof tagTitles)[number];

interface SeedIssue {
  title: string;
  description?: string;
  state?: WorkflowState;
  tags?: TagTitle[];
  children?: SeedIssue[];
}

// Covers every workflow state, three levels of parents, and issues with several tags.
const seedIssues: SeedIssue[] = [
  {
    title: 'Build the issue list page',
    // Exercises the Markdown rendering: heading, table, task list, quote, code, link.
    description: [
      'A read-only list first. Editing comes later.',
      '',
      '## Columns',
      '',
      '| Column | Source |',
      '| --- | --- |',
      '| Title | `issue.title` |',
      '| State | `workflowStates` label |',
      '',
      '- [x] Title, state, tags, created',
      '- [ ] Parent filter',
      '',
      '> Keep it **plain CSS** for now.',
      '',
      '```ts',
      'const filter = toIssueFilter(values);',
      '```',
      '',
      'See the [React docs](https://react.dev).',
    ].join('\n'),
    state: 'in_progress',
    tags: ['Feature', 'UI'],
    children: [
      { title: 'Show tags on each issue', state: 'done', tags: ['UI'] },
      {
        title: 'Filter issues by text, state and tag',
        description: 'Tags match **all** selected.',
        state: 'in_progress',
        tags: ['Feature', 'UI'],
        children: [
          { title: 'Debounce the search box', state: 'done', tags: ['Performance', 'UI'] },
          { title: 'Add a parent filter', tags: ['Feature', 'UI'] },
        ],
      },
      { title: 'Empty and error states', state: 'done', tags: ['UI'] },
    ],
  },
  {
    title: 'Issue create and edit forms',
    tags: ['Feature', 'UI'],
    children: [{ title: 'Markdown preview for descriptions', tags: ['Feature', 'UI'] }],
  },
  {
    title: 'GraphQL API',
    state: 'done',
    tags: ['API'],
    children: [
      { title: 'Map domain errors to GraphQL error codes', state: 'done', tags: ['API'] },
      {
        title: 'Reject null where it has no meaning',
        description: 'Allowed only for `description`, `parentId` and the roots filter.',
        state: 'done',
        tags: ['API', 'Bug'],
      },
    ],
  },
  {
    title: 'Text search is slow with many issues',
    description: 'Substring matching scans every row. Measure before optimizing.',
    tags: ['Bug', 'Performance'],
  },
  { title: 'Write the README', state: 'in_progress', tags: ['Documentation'] },
  {
    title: 'Dark mode badge colors are hard to read',
    description: 'Could not reproduce.',
    state: 'never_mind',
    tags: ['Bug', 'UI'],
  },
  { title: 'Export issues to CSV', state: 'never_mind', tags: ['Feature'] },
];

/** Deletes every issue and tag, then inserts the seed set through the domain functions. */
export function seedDatabase(db: AppDatabase): { issues: number; tags: number } {
  db.transaction((tx) => {
    tx.delete(issueTags).run();
    tx.delete(issues).run();
    tx.delete(tags).run();
  });

  const tagIds = Object.fromEntries(
    tagTitles.map((title) => [title, createTag(db, { title }).id]),
  ) as Record<TagTitle, string>;

  let issueCount = 0;
  const insert = (seed: SeedIssue, parentId: string | null) => {
    const issue = createIssue(db, { title: seed.title, description: seed.description, parentId });
    issueCount += 1;
    if (seed.state) {
      updateIssue(db, issue.id, { state: seed.state });
    }
    for (const title of seed.tags ?? []) {
      attachTagToIssue(db, issue.id, tagIds[title]);
    }
    for (const child of seed.children ?? []) {
      insert(child, issue.id);
    }
  };
  for (const seed of seedIssues) {
    insert(seed, null);
  }

  return { issues: issueCount, tags: tagTitles.length };
}
