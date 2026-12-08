# PMPath architecture

This page describes what is implemented today and separates it from the planned application. The static site and the small planning library are the current product; the Next.js and Supabase application is a future direction, not part of the deployed site yet.

## Current architecture

```mermaid
flowchart TD
  A[`tasks.json`] --> B[Site build]
  C[`site/public/`] --> B
  D[`pmpath/` library] --> B
  B --> E[`site/dist/`]
  E --> F[Static site in browser]
  F --> G[`js/app.js`]
  G --> H[`js/lib/index.js`]
  H --> I[Sprint board and planner]
  H --> J[Roadmap parser]
  H --> K[Meeting notes parser]
  D --> L[`node --test` test suites]
```

### The planning library

The `pmpath/` directory contains the dependency-free planning rules: sprint capacity and commitment, task-board moves and health, roadmap parsing/layout, and meeting-note parsing/Markdown output. It has no runtime dependencies so the core rules stay small, portable, and easy to test with Node's built-in test runner. The browser UI and the tests exercise the same library rather than maintaining separate implementations.

### The static site

The site is built from `site/public/`. Running `node site/scripts/build.mjs` copies those assets into `site/dist/`, copies `pmpath/` into `site/dist/js/lib/`, and copies `tasks.json` into `site/dist/data/tasks.json`. The browser entry point, `site/public/js/app.js`, imports the library from `./lib/index.js`; after the build that resolves to `site/dist/js/lib/index.js`. The task board reads the generated task data. The browser tools run client-side, so sample team and backlog data are not uploaded.

### Tests

The `test/` directory contains Node test-runner suites for the library modules. From a clean clone, `npm test` runs them without installing a test framework or other package dependencies. The static site has a separate build step; see the root README for the current commands.

## Planned application direction

The following modules describe the intended Next.js + Supabase application. They are proposals for the next stage, not current features in the static site.

- **Authentication and workspaces:** sign-in, workspace membership, and workspace-level settings.
- **Projects, boards, and tasks:** persisted projects, owners, statuses, dependencies, and work-in-progress limits.
- **Sprint planning:** team availability, capacity, commitment decisions, and burndown history.
- **Roadmaps:** saved roadmap items, lanes, milestones, and status changes.
- **Meeting notes:** saved agendas, decisions, actions, owners, and due dates.
- **Imports and exports:** move planning data in and out using documented formats.

A future app could use this high-level shape:

```mermaid
flowchart TD
  U[Browser] --> N[Next.js application]
  N --> AU[Authentication and workspace access]
  N --> P[Projects, boards, and tasks]
  N --> S[Sprints and capacity]
  N --> R[Roadmaps]
  N --> M[Meeting notes]
  AU --> DB[(Supabase)]
  P --> DB
  S --> DB
  R --> DB
  M --> DB
```

The existing `pmpath/` rules can remain a focused, testable core while the future app adds accounts, persistence, and collaboration around them.
