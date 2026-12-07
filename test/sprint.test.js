import { test } from "node:test";
import assert from "node:assert/strict";
import { capacity, commit, burndown } from "../pmpath/index.js";

const team = [{ name: "Amara" }, { name: "Jonas", daysOff: 2 }, { name: "Mei", availability: 50 }];

test("capacity scales velocity by availability and focus", () => {
  const c = capacity({ days: 10, team, velocity: [30, 34, 32], focus: 0.8 });
  assert.equal(c.personDays, 23); // 10 + 8 + 5
  assert.equal(c.averageVelocity, 32);
  assert.equal(c.points, Math.floor(32 * (23 / 30) * 0.8));
  assert.deepEqual(c.perMember.map((m) => m.days), [10, 8, 5]);
});

test("capacity rejects an empty team or zero days", () => {
  assert.throws(() => capacity({ days: 0, team, velocity: [] }), /working day/);
  assert.throws(() => capacity({ days: 5, team: [], velocity: [] }), /team member/);
});

const backlog = [
  { id: "A", title: "Login", points: 5, priority: 1 },
  { id: "B", title: "Profile", points: 3, priority: 2, deps: ["C"] },
  { id: "C", title: "Avatar upload", points: 8, priority: 5 },
  { id: "D", title: "Dark mode", points: 2, priority: 3 },
  { id: "E", title: "Ghost", points: 1, priority: 4, deps: ["Z"] },
];

test("commit pulls dependencies in with the item that needs them", () => {
  const r = commit(backlog, 16);
  assert.deepEqual(r.committed.map((i) => i.id).sort(), ["A", "B", "C"]);
  assert.equal(r.used, 16);
  assert.ok(r.skipped.some((s) => s.id === "D"));
});

test("commit skips items whose dependency is missing", () => {
  const r = commit(backlog, 100);
  assert.ok(r.skipped.find((s) => s.id === "E").reason.includes("isn't in the backlog"));
});

test("commit detects circular dependencies", () => {
  assert.throws(() => commit([{ id: "X", points: 1, deps: ["Y"] }, { id: "Y", points: 1, deps: ["X"] }], 10), /Circular/);
});

test("burndown builds ideal and actual lines and projects the finish", () => {
  const b = burndown(40, 10, [4, 4, 4, 4, 4]);
  assert.equal(b.ideal.length, 11);
  assert.equal(b.ideal[10], 0);
  assert.deepEqual(b.actual, [40, 36, 32, 28, 24, 20]);
  assert.equal(b.projectedDay, 10);
  assert.equal(b.status, "on-track");
});

test("burndown flags a sprint at risk", () => {
  const b = burndown(40, 10, [1, 0, 2, 1, 0]);
  assert.equal(b.status, "at-risk");
  assert.ok(b.projectedDay > 10);
});
