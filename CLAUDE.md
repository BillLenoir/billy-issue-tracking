# Billy Issue Tracking System

A small local issue tracker. Personal project and portfolio piece.
Runs locally only; no auth, no multi-user.

## Domain

- Issue: title (required, non-empty), description (Markdown, optional), parent (optional),
  workflow state (required), created at (set on creation, never changed; stored as
  integer milliseconds since the epoch).
- Tag: title (required, unique, case-insensitive; surrounding spaces are trimmed).
- An issue has zero or one parent and any number of children.
- Siblings are implicit: issues that share the same parent. Nothing is stored for them.
- Issues and tags are many-to-many.

## Workflow state

- One of four values:

  | Stored value | Display label |
  | ------------ | ------------- |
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
- Tags are a controlled vocabulary: they are created, renamed and deleted only in tag
  management, never while editing an issue.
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
- Two local databases: production (billy-issue-tracking.db) and testing
  (billy-issue-tracking.testing.db). `dev` runs on production; `dev-testing` reseeds testing
  and runs on it. Underneath, the BILLY_DB environment variable selects the database
  (production when unset). The file names live only in src/db/databases.ts. Vitest uses
  neither; tests run on in-memory databases.
- API: Apollo Server (GraphQL), code-first with GQLoom (Zod weaver; versions pinned exactly)
- UI: React + Vite, Apollo Client 4, GraphQL Code Generator (client preset)
- Validation: Zod at the API boundary
- Tests: Vitest

## API layer

- The GraphQL API is a thin adapter over the domain services in src/domain/.
- The schema is defined code-first with GQLoom. Zod schemas are the API's types: GQLoom
  weaves each into a GraphQL type and validates arguments against it before a resolver runs.
- Layout of src/api/: types.ts for the Zod schemas (object, enum and input types),
  one resolver file per GraphQL type (issue.ts, tag.ts, workflow-state.ts), errors.ts for
  the error middleware, context.ts for the request context, and schema.ts to weave them.
- GraphQL enum values are upper case (BACKLOG, IN_PROGRESS); the Zod enum's keys are the
  GraphQL names and its values are the stored values. Display labels are served by the
  workflowStates query.
- Explicit null is accepted only where it has a meaning: clearing a description,
  making an issue a root issue (parentId: null), or filtering for root issues
  (filter parentId: null; omitting parentId means any parent). Elsewhere it is
  rejected with BAD_USER_INPUT.
- Resolvers call domain functions. No SQL and no domain rules in resolvers; filtering,
  cycle prevention, and tag-link behavior stay in the domain layer. Don't use
  @gqloom/drizzle's resolver factory: it writes SQL from resolvers, bypassing the domain.
- The built schema is printed to a checked-in schema.graphql at the repository root, so
  API changes show up as schema diffs. schema.graphql is generated; never edit it by hand.
  The build fails if it is out of date.
- Map each DomainError code to a GraphQL error with that code in `extensions.code`. One
  global middleware (errors.ts) does this, and gives Zod input failures BAD_USER_INPUT.
- Keep the domain independent of Apollo so the API layer stays replaceable.

## UI

- The UI lives in ui/ in this package: ui/index.html, ui/src/ for the app. Its tsconfig,
  vite.config.ts and codegen.ts are generated from .projenrc.ts.
- Queries are written with `graphql()` from ui/src/gql, in .tsx files. Codegen reads
  schema.graphql plus those queries and generates typed documents into ui/src/gql/.
  ui/src/gql/ is generated and checked in; never edit it by hand. Run ui:codegen after
  changing a query or schema.graphql; the build fails if ui/src/gql is out of date.
- In dev, Vite proxies /graphql to the API on :4000, so the API must be running too.
- Send only the filters that are set: the API rejects null for most input fields.
- No router, no UI component library, plain CSS (ui/src/styles.css) for now.
- One issue opens in a modal layer over the list (native `<dialog>`), which is also the edit
  and create view. Tag management opens in the same kind of layer. The URL hash records it:
  `#issue/<id>`, `#new` or `#tags`, so Back and reload work. Anything that would lose unsaved
  edits asks first, including Back and reload (useHashRoute.ts).
- Times are shown on a 24-hour clock, whatever the locale (ui/src/issues/format.ts).
- Descriptions render with react-markdown + remark-gfm. Raw HTML in Markdown is not rendered.

## Project configuration

- All project config lives in .projenrc.ts.
- Never edit package.json, tsconfig.json, .gitignore, or other generated files directly.
- After changing .projenrc.ts, run `npx projen` to regenerate.
- The app is ESM. In src/ and test/ (Node), relative imports need an explicit extension:
  `./schema.js`, and `../db/index.js` for a directory. tsc reports any that are missing.
  ui/ is bundled by Vite (bundler resolution), so its imports have no extension.
- .projenrc.ts and the dev task run with tsx.
- Prettier owns layout; ESLint owns code problems, including React hooks in ui/src. Files a
  tool writes are ignored by Prettier; config files whose contents are written out in
  .projenrc.ts are checked.
- vitest.config.ts makes Vitest resolve packages with Node's export conditions. Without it,
  tests load two copies of graphql (graphql 17 has a 'development' build that only Vitest picks).

## Commands

- Dev: npx projen dev (production database, applying any new migrations first; GraphQL API at
  <http://localhost:4000>; set PORT to change it)
- Dev on the testing database: npx projen dev-testing (empties and reseeds it first)
- UI dev: npx projen ui:dev (UI at <http://localhost:5173>; run alongside npx projen dev)
- Regenerate UI query types: npx projen ui:codegen
- Build: npx projen build (runs ESLint and the format check first)
- Lint: npx projen eslint (fixes what it can)
- Format: npx projen format (check only: npx projen format:check)
- Test: npx projen test (watch: npx projen test:watch)
- Generate migration: npx projen db:generate
- Run migrations: npx projen db:migrate (production; BILLY_DB=testing for the testing database)
- Seed the testing database: npx projen db:seed (wipes it first; never touches production)
- Regenerate schema.graphql: npx projen api:schema

## How to work with me

- I make design decisions. When a choice isn't covered here, ask; don't pick silently.
- Explain proposed changes before making them, so I can accept or reject them.
- Do not commit, push, or create branches. I handle all git operations.
- Keep changes small and focused on the task I gave you.
- Write tests for domain rules (cycle prevention, delete behavior, filtering, default state).
- Don't add dependencies without asking.
