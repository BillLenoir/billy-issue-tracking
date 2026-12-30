# Billy Issue Tracking System

A small issue tracker that runs entirely on your own machine. I built it as a personal project
and portfolio piece: a full-stack TypeScript app with SQLite, a GraphQL API and a React UI.

![The issue list, with filters for text, state, parent and tags](docs/issue-list.png)

## Features

- Issues with Markdown descriptions and a workflow state: Backlog, In Progress, Done or Never Mind
- Parent and child issues, nested to any depth
- Filters for text, state, parent and tags, which can be combined
- Tags managed in one place, so the list stays consistent
- Issues have their own URLs, so reload and the Back button work
- A warning before anything discards unsaved edits

![An open issue, showing its state, tags, Markdown description and child issues](docs/issue.png)

## Quick start

You need the Node version in [.nvmrc](.nvmrc). Install the dependencies:

```sh
npm ci
```

**To try it with sample data**, start the API:

```sh
npx projen dev-testing
```

Then start the UI in a second terminal, and open <http://localhost:5173>:

```sh
npx projen ui:dev
```

**To use it for real**, start the API with `npx projen dev` instead. It creates an empty database
the first time and updates it when the schema changes. The sample data lives in a separate
database, which `dev-testing` resets every time it starts.

## How it's built

```text
React UI  ──GraphQL──▶  API  ──▶  Domain services  ──▶  SQLite
ui/src                  src/api   src/domain            src/db
```

| Part   | Tools                                              |
| ------ | -------------------------------------------------- |
| UI     | React, Vite, Apollo Client, plain CSS              |
| API    | Apollo Server, with GQLoom and Zod for the schema  |
| Data   | SQLite, Drizzle                                    |
| Checks | TypeScript (strict), Vitest, ESLint, Prettier      |
| Config | projen: `.projenrc.ts` generates the project files |

## Design choices

**The rules live in the domain layer.** The code in `src/domain` enforces them and knows nothing
about GraphQL. The API validates input, calls the domain and translates its errors, so it could be
replaced without touching the rules.

**Types run from the API to the UI.** Zod schemas define the GraphQL schema and validate input at
runtime. The UI's query types are generated from that schema. The generated files are checked in, so
API changes show up in diffs, and the build fails if they are out of date.

**An issue can't be its own ancestor.** Changing a parent walks up the tree first and rejects any
change that would create a loop. Deleting a parent keeps its children, which become top-level issues.

**Selecting several tags narrows the list.** An issue must have all of them to match. Tags can't be
created while editing an issue, which avoids near-duplicates such as "bug" and "bugs".

**Some things are left out on purpose.** It has one user on one machine, so there are no accounts. The
UI is small enough to do without a router or a component library: the URL hash records which issue is
open, and dialogs use the browser's own `<dialog>` element.

## Development

| Command                 | What it does                                         |
| ----------------------- | ---------------------------------------------------- |
| `npx projen build`      | Lints, checks formatting, type-checks, tests, builds |
| `npx projen test`       | Runs the tests                                       |
| `npx projen eslint`     | Lints, and fixes what it can                         |
| `npx projen format`     | Formats the code with Prettier                       |
| `npx projen ui:codegen` | Regenerates the UI's query types                     |

The tests run on in-memory SQLite databases. They cover the domain rules, the database schema, the
sample data and the GraphQL API. The UI has no automated tests yet.

## Built with Claude Code

I built this with [Claude Code](https://claude.com/claude-code). I made the design decisions and
approved changes before they were made; Claude Code proposed designs and wrote much of the code.
[CLAUDE.md](CLAUDE.md) holds the rules it works from.

## What's next

- A history of changes to each issue
- Possibly, grouping tags into categories or a hierarchy

## License

[Apache 2.0](LICENSE)
