import { test } from "node:test";
import assert from "node:assert/strict";
import { canMove, moveTask, health } from "../pmpath/index.js";

const tasks = [
  { id: "T1", owner: "Amara", status: "done" },
  { id: "T2", owner: "Jonas", status: "doing", deps: ["T1"] },
  { id: "T3", owner: "Jonas", status: "todo", deps: ["T2"] },
  { id: "T4", status: "todo" },
  { id: "T5", owner: "Jonas", status: "review" },
  { id: "T6", owner: "Jonas", status: "doing" },
];

test("blocked tasks can't start", () => {
  const r = canMove(tasks, "T3", "doing");
  assert.equal(r.ok, false);
  assert.match(r.reason, /blocked by T2/);
});

test("tasks need an owner before work starts", () => {
  assert.match(canMove(tasks, "T4", "doing").reason, /needs an owner/);
  assert.equal(canMove(tasks, "T4", "todo").ok, true);
});

test("moveTask returns a new array and leaves the input alone", () => {
  const r = moveTask(tasks, "T2", "review");
  assert.equal(r.ok, true);
  assert.equal(r.tasks.find((t) => t.id === "T2").status, "review");
  assert.equal(tasks.find((t) => t.id === "T2").status, "doing");
});

test("health reports WIP over the limit, unowned and blocked tasks", () => {
  const h = health(tasks, 2);
  assert.equal(h.wip.Jonas, 3);
  assert.ok(h.warnings.some((w) => /Jonas has 3/.test(w)));
  assert.ok(h.warnings.some((w) => /no owner/.test(w)));
  assert.deepEqual(h.blocked, ["T3"]);
  assert.equal(h.progress, 17);
});
