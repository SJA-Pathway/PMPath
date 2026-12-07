import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNotes, toMarkdown } from "../pmpath/index.js";

const RAW = `agenda: launch checklist
agenda: hiring plan
- Decided: ship the beta on 14 Jan
- agreed to drop the CSV export from v1
- @lena update the release notes by Friday
- Omar will book the usability sessions
- action: fix the flaky login test
- Do we need legal review for the new terms?
- Support volume is up 12% this week`;

test("sorts lines into agenda, decisions, actions, questions and notes", () => {
  const n = parseNotes(RAW);
  assert.deepEqual(n.agenda, ["Launch checklist", "Hiring plan"]);
  assert.equal(n.decisions.length, 2);
  assert.equal(n.decisions[1], "Drop the CSV export from v1");
  assert.deepEqual(n.actions[0], { owner: "lena", task: "Update the release notes", due: "Friday" });
  assert.equal(n.actions[1].owner, "Omar");
  assert.equal(n.actions[1].task, "Book the usability sessions");
  assert.equal(n.actions[2].owner, null);
  assert.equal(n.questions.length, 1);
  assert.equal(n.notes.length, 1);
});

test("warns about actions without owners or due dates", () => {
  const n = parseNotes(RAW);
  assert.ok(n.warnings.some((w) => /has no owner/.test(w)));
  assert.ok(n.warnings.some((w) => /Omar's action .* no due date/.test(w)));
});

test("markdown has every section and checkbox actions", () => {
  const md = toMarkdown(parseNotes(RAW, { title: "Weekly sync", date: "2026-12-07", attendees: ["Lena", "Omar"] }));
  for (const h of ["# Weekly sync · 2026-12-07", "## Agenda", "## Decisions", "## Action items", "## Open questions"]) assert.ok(md.includes(h), h);
  assert.match(md, /- \[ \] Update the release notes · \*\*lena\*\* · due Friday/);
});
