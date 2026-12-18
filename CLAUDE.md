# Jira-lite

A small local issue tracker. Personal project and portfolio piece.
Runs locally only; no auth, no multi-user.

## Domain

- Issue: title (required, non-empty), description (Markdown, optional), parent (optional),
  workflow state (required).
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

## Features (MVP)

1. Issue CRUD, including changing workflow state
2. Tag CRUD
3. Attach/detach tags on an issue
4. Issue list, filterable by tag, text (title + description), parent, and workflow state
5. Tag list

Out of scope for now: users, auth, comments, attachments, transition rules,
audit trail/history (planned as a later feature).

## Stack

- TypeScript (strict), Node LTS, projen (CommonJS output)
- SQLite via Drizzle; migrations checked in
- API: TBD (deferred)
- UI: React + Vite
- Validation: Zod at the API boundary
- Tests: Vitest

## Project configuration

- All project config lives in .projenrc.ts.
- Never edit package.json, tsconfig.json, .gitignore, or other generated files directly.
- After changing .projenrc.ts, run `npx projen` to regenerate.

## Commands

- Dev: npx projen dev
- Build: npx projen build
- Test: npx projen test (watch: npx projen test:watch)
- Generate migration: npx projen db:generate
- Run migrations: npx projen db:migrate

## How to work with me

- I make design decisions. When a choice isn't covered here, ask; don't pick silently.
- Explain proposed changes before making them, so I can accept or reject them.
- Do not commit, push, or create branches. I handle all git operations.
- Keep changes small and focused on the task I gave you.
- Write tests for domain rules (cycle prevention, delete behavior, filtering, default state).
- Don't add dependencies without asking.
