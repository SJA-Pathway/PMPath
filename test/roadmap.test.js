import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRoadmap, layoutRoadmap } from "../pmpath/index.js";

const SRC = `# Fictional roadmap
Q1 2027 | Platform | Single sign-on | done
Q1-Q2 2027 | Platform | Audit log | in progress
Q2 2027 | Mobile | Offline mode | planned
Q4 2026 | Mobile | Push notifications | done`;

test("parses quarters, ranges and lanes", () => {
  const r = parseRoadmap(SRC);
  assert.equal(r.errors.length, 0);
  assert.deepEqual(r.quarters, ["Q4 2026", "Q1 2027", "Q2 2027"]);
  assert.deepEqual(r.lanes, ["Platform", "Mobile"]);
  const audit = r.items.find((i) => i.title === "Audit log");
  assert.deepEqual([audit.start, audit.end, audit.status], [1, 2, "in-progress"]);
});

test("reports readable errors with line numbers", () => {
  const r = parseRoadmap("Spring | Web | Thing\nQ3-Q1 2027 | Web | Backwards\nQ1 2027 | Web | X | someday\njust text");
  assert.deepEqual(r.errors.map((e) => e.line), [1, 2, 3, 4]);
  assert.match(r.errors[0].message, /isn't a quarter/);
  assert.match(r.errors[2].message, /should be one of/);
});

test("layout packs overlapping items into separate rows", () => {
  const lanes = layoutRoadmap(parseRoadmap(SRC));
  const platform = lanes.find((l) => l.lane === "Platform");
  assert.equal(platform.rows.length, 2);
  assert.equal(lanes.find((l) => l.lane === "Mobile").rows.length, 1);
});
