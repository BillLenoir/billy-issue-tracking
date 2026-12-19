# Billy Issue Tracking System

A small local issue tracker. Personal project and portfolio piece.
Runs locally only; no auth, no multi-user.

## Domain

- Issue: title (required, non-empty), description (Markdown, optional), parent (optional),
  workflow state (required), created at (set on creation, never changed; stored as
  integer milliseconds since the epoch).
- Tag: title (required, unique, case-insensitive).
- An issue has zero or one parent and any number of children.
- Siblings are implicit: issues that share the same parent. Nothing is stored for them.
- Issues and tags are many-to-many.

## Workflow state

- One of four values:

  | Stored value | Display label |
  |--------------|---------------|
  | backlog      | Backlog       |
  | in_progress  | In Progress   |
  | done         | Done          |
  | never_mind   | Never Mind    |

- New issues start in backlog.
- Any state can change to any other state. No transition rules for now.
- State changes happen only when the user makes them. Nothing changes state automatically.
- Store the value as text constrained to the four values above. Keep display labels
  in one place in the code, not in the database.

## Rules

- An issue cannot be its own ancestor. Reject any parent change that would create a cycle.
- Deleting an issue removes its tag links; its children remain as root issues.
- Deleting a tag removes its issue links; the issues remain.
- Attaching an existing issue-tag link or detaching a missing link is a no-op.
- Multi-tag filtering matches all selected tags (AND).
- Text filtering uses case-insensitive substring matching across title and description.
- Tag lists (all tags, and an issue's tags) are ordered by title, case-insensitive.
- Issue lists (filtered lists and an issue's children) are ordered newest first by
  creation time; issues created in the same millisecond are ordered by insertion.

## Features (MVP)

1. Issue CRUD, including changing workflow state
2. Tag CRUD
3. Attach/detach tags on an issue
4. Issue list, filterable by tag, text (title + description), parent, and workflow state
5. Tag list

Out of scope for now: users, auth, comments, attachments, transition rules,
audit trail/history (planned as a later feature).

## Stack

- TypeScript (strict), Node LTS, projen (ESM: "type": "module", TypeScript `nodenext`)
- SQLite via Drizzle; migrations checked in
- API: Apollo Server (GraphQL), code-first with Pothos
- UI: React + Vite
- Validation: Zod at the API boundary
- Tests: Vitest

## API layer

- The GraphQL API is a thin adapter over the domain services in src/domain/.
- The schema is defined code-first with Pothos, in src/api/: builder.ts for the builder,
  one file per GraphQL type, and schema.ts to assemble them.
- GraphQL enum values are upper case (BACKLOG, IN_PROGRESS); the enum definition maps them
  to the stored values. Display labels are served by the workflowStates query.
- Explicit null is accepted only where it has a meaning: clearing a description,
  making an issue a root issue (parentId: null), or filtering for root issues
  (filter parentId: null; omitting parentId means any parent). Elsewhere it is
  rejected with BAD_USER_INPUT.
- Resolvers validate arguments with plain Zod (no Pothos validation plugin), then call
  domain functions. No SQL and no domain rules in resolvers; filtering, cycle prevention,
  and tag-link behavior stay in the domain layer.
- The built schema is printed to a checked-in schema.graphql at the repository root, so
  API changes show up as schema diffs. schema.graphql is generated; never edit it by hand.
  The build fails if it is out of date.
- Map each DomainError code to a GraphQL error with that code in `extensions.code`.
- Keep the domain independent of Apollo so the API layer stays replaceable.

## Project configuration

- All project config lives in .projenrc.ts.
- Never edit package.json, tsconfig.json, .gitignore, or other generated files directly.
- After changing .projenrc.ts, run `npx projen` to regenerate.
- The app is ESM. Relative imports need an explicit extension: `./schema.js`, and
  `../db/index.js` for a directory. tsc reports any that are missing.
- .projenrc.ts and the dev task run with tsx.
- vitest.config.ts makes Vitest resolve packages with Node's export conditions. Without it,
  tests load two copies of graphql (graphql 17 has a 'development' build that only Vitest picks).

## Commands

- Dev: npx projen dev (GraphQL API at <http://localhost:4000>; set PORT to change it)
- Build: npx projen build
- Test: npx projen test (watch: npx projen test:watch)
- Generate migration: npx projen db:generate
- Run migrations: npx projen db:migrate
- Regenerate schema.graphql: npx projen api:schema

## How to work with me

- I make design decisions. When a choice isn't covered here, ask; don't pick silently.
- Explain proposed changes before making them, so I can accept or reject them.
- Do not commit, push, or create branches. I handle all git operations.
- Keep changes small and focused on the task I gave you.
- Write tests for domain rules (cycle prevention, delete behavior, filtering, default state).
- Don't add dependencies without asking.
