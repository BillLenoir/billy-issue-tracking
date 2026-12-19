import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const workflowStates = ['backlog', 'in_progress', 'done', 'never_mind'] as const;
export type WorkflowState = (typeof workflowStates)[number];

export const issues = sqliteTable(
  'issues',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    title: text('title').notNull(),
    description: text('description'),
    parentId: text('parent_id'),
    state: text('state', { enum: workflowStates }).notNull().default('backlog'),
    // Set by createIssue in the domain. The constant 0 default exists only so the column could
    // be added to a table with rows (SQLite rejects non-constant defaults in ADD COLUMN);
    // migration 0002 backfilled those rows. Drizzle would prefer this default over a
    // $defaultFn, so the domain sets the value explicitly.
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`0`),
  },
  (table) => [
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'issues_parent_id_fk',
    }).onDelete('set null'),
    check(
      'issues_state_check',
      sql`${table.state} in ('backlog', 'in_progress', 'done', 'never_mind')`,
    ),
    index('issues_parent_id_idx').on(table.parentId),
  ],
);

export const tags = sqliteTable(
  'tags',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    title: text('title').notNull(),
  },
  (table) => [uniqueIndex('tags_title_unique').on(sql`${table.title} collate nocase`)],
);

export const issueTags = sqliteTable(
  'issue_tags',
  {
    issueId: text('issue_id').notNull(),
    tagId: text('tag_id').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.issueId, table.tagId], name: 'issue_tags_pk' }),
    foreignKey({
      columns: [table.issueId],
      foreignColumns: [issues.id],
      name: 'issue_tags_issue_id_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.tagId],
      foreignColumns: [tags.id],
      name: 'issue_tags_tag_id_fk',
    }).onDelete('cascade'),
    index('issue_tags_tag_id_idx').on(table.tagId),
  ],
);
