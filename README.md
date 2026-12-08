# PMPath

### ▶️ Live: **[pmpath.sjapathway.com](https://pmpath.sjapathway.com)**

**Lightweight open planning tools: sprints, tasks, roadmaps and meeting notes.**

PMPath is an open-source project by [SJA Pathway](https://sjapathway.com) for the **Project Management** track, built in the open by the community.

## The problem it solves

Planning tools tend to be either heavyweight (configure for a week before your first sprint) or so loose that the important rules live in people's heads: who owns this, what is it waiting on, how much can we really take on, what did we decide last Tuesday. PMPath makes those rules explicit in small, readable tools that work in the browser today, and that the community is growing into a full app (TypeScript, React, Next.js, Supabase).

## The tools (all live on the site, all client-side)

| Tool | What it does |
|---|---|
| **Sprint board** | Drag-and-drop board (with arrow-button and keyboard alternatives). Work can't start without an owner, blocked tasks can't move, and a health panel flags WIP over the limit, unowned and blocked work. |
| **Sprint planner** | Capacity from each person's availability and days off, the last three velocities and a focus factor. Commits backlog items by priority while pulling in dependencies, explains what was left out, and draws a burndown with a projected finish day. |
| **Roadmap** | Type lines like `Q2-Q3 2027 \| Mobile \| Offline mode \| planned` and get a quarterly roadmap with lanes, statuses and line-numbered errors. Overlapping items stack automatically. |
| **Meeting notes** | Paste rough notes. Get agenda, decisions, action items (owner from `@name` or "Mei will…", due dates from "by Friday"), open questions and notes as clean Markdown, with warnings for actions missing an owner or date. |

All sample teams, backlogs and products on the site are fictional.

## Run it locally

Needs Node 20 or newer. The library has no dependencies, so tests run straight from a clean clone.

```bash
git clone https://github.com/SJA-Pathway/PMPath.git
cd PMPath
npm test                 # library tests (node --test)

cd site
npm install
npm run dev              # builds and serves the site at http://localhost:8787
```

Use the library directly:

```js
import { capacity, commit, burndown, moveTask, parseRoadmap, parseNotes, toMarkdown } from "./pmpath/index.js";

const cap = capacity({ days: 10, team: [{ name: "Amara" }, { name: "Jonas", daysOff: 2 }], velocity: [30, 34, 32] });
commit(backlog, cap.points).committed;     // priority order, dependencies included
moveTask(tasks, "T-3", "doing").reason;    // "T-3 is blocked by T-2."
toMarkdown(parseNotes(rawNotes));          // agenda, decisions, actions, questions
```

## Project layout

| Path | What it is |
|---|---|
| `pmpath/sprint.js` | Capacity, dependency-aware commitment and burndown |
| `pmpath/tasks.js` | Board rules: moves, blockers, ownership and WIP health |
| `pmpath/roadmap.js` | Roadmap text parser and lane layout |
| `pmpath/notes.js` | Meeting notes parser and Markdown output |
| `test/` | `node --test` suites for each module |
| `tasks.json` | The task board: 100 open tasks, the source of truth for what to work on |
| `issues.json` | The same tasks formatted as GitHub issues |
| `site/` | The live site (static assets on Cloudflare Workers) |
| `docs/architecture.md` | Current architecture, build flow, and planned application modules |

## How the site and task board work

`site/scripts/build.mjs` copies `site/public/`, the `pmpath/` library and `tasks.json` into `site/dist/`. The demo imports the library from `dist/js/lib/`, so the live tools run exactly the code the tests cover. The task board renders `tasks.json`: filter by track, feature, level, status or keyword, open a task's acceptance criteria, and click **Claim on GitHub** to open a pre-filled issue. When your PR ships a task, set its `"status"` to `"done"` in the same PR.

```bash
cd site
npm run deploy   # maintainers only: deploys the "pmpath" worker to pmpath.sjapathway.com
```

There are no hosted CI workflows in this repo. Run `npm test` (and the site build) locally before opening a PR.

## Design

PMPath shares the SJA Pathway open-source look with [AIPath](https://aipath.sjapathway.com) and [Cairn / WebPath](https://webpath.sjapathway.com): warm paper neutrals, the SJA Pathway gold as the single accent, Fraunces headings, Instrument Sans body text and JetBrains Mono for code. The hero is a living roadmap: lanes of work grow into place, dependency lines connect them, milestones appear and a "today" line drifts forward.

- Light and dark mode: follows your system setting, with a toggle in the navbar and no flash on load. Dark mode has its own palette.
- Motion: scroll reveals, card lifts, cards that pop into new columns, a burndown that draws itself, roadmap bars that grow in, skeleton loading. All of it respects `prefers-reduced-motion`.
- Phone first: checked at 390px with no horizontal page scroll and tap targets of at least 44px. The board and roadmap scroll sideways inside their own panels on small screens.

## Who can contribute

Contributing is **completely free and open to everyone**. This track is aimed at people with **2–3 years of project or product management experience**. If you have strong projects, **1 year works too**. Many tasks are code; plenty are templates, guides and design.

1. Pick an open task on the [task board](https://pmpath.sjapathway.com/#tasks). Good first issues are a gentle start.
2. Click **Claim on GitHub** so nobody duplicates your work.
3. Fork, branch as `feat/<task-id>-short-name`, commit, and open a PR with tests.
4. Mark the task `"status": "done"` in [`tasks.json`](tasks.json) in the same PR.
5. Say hello on [Discord](https://discord.gg/N2hvaYvQDS).

Guidelines: one logical change per PR, explain *why* as well as *what*, match the existing style, add tests, and be kind in reviews.

## Monthly challenge

Make **50 meaningful commits this month** and you'll get a **certificate of appreciation**, plus a feature on SJA Pathway's LinkedIn and website. Meaningful means real work: features, fixes, tests and docs.

> This is separate from the **internship certificate and reference letter** that come with the paid [internship plans](https://sjapathway.com/#pricing).

## Community

| | |
|---|---|
| Discord (100+ members) | [discord.gg/N2hvaYvQDS](https://discord.gg/N2hvaYvQDS) |
| WhatsApp channel (1,000+ followers) | [SJA Pathway on WhatsApp](https://whatsapp.com/channel/0029Vb6wksoL7UVaeAyIRA1N) |
| GitHub | [github.com/SJA-Pathway/PMPath](https://github.com/SJA-Pathway/PMPath) |
| Website | [sjapathway.com](https://sjapathway.com) |
| Contact | info@sjapathway.com |

## Deployment

The live site at [pmpath.sjapathway.com](https://pmpath.sjapathway.com) is served by one shared Cloudflare Worker that hosts every SJA Pathway Path site. Its source is in [`SJA-Pathway/AIPath` → `hub/`](https://github.com/SJA-Pathway/AIPath/tree/main/hub). `npm run deploy` in `site/` builds `site/dist` locally; maintainers then deploy from the hub (`cd hub && node build.mjs && npx wrangler deploy`), which picks up this repo's `site/` build.

## Licence

MIT. See [LICENSE](LICENSE).
