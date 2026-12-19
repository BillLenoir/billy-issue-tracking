# Billy Issue Tracking System

A small, local-only issue tracker, built as a personal project and portfolio piece.

Issues have a title, an optional Markdown description, a workflow state (Backlog,
In Progress, Done, Never Mind), and an optional parent, so work can be broken down
into a hierarchy. Tags can be attached to any number of issues, and the issue list
can be filtered by tag, text, parent, and workflow state.

Built with TypeScript, SQLite (via Drizzle), a GraphQL API (Apollo Server), and a
React + Vite UI. It runs on your machine, with no accounts or multi-user features.
