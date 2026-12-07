// Task tracker rules: a minimal board where dependencies and ownership are explicit.

export const COLUMNS = ["todo", "doing", "review", "done"];

/**
 * Check whether a task may move to a column. Work can't start, or finish,
 * while something it depends on is unfinished, and nothing moves past To do without an owner.
 * @param {{ id:string, deps?:string[], owner?:string, status:string }[]} tasks
 * @param {string} id
 * @param {string} to
 * @returns {{ ok: boolean, reason?: string }}
 */
export function canMove(tasks, id, to) {
  const t = tasks.find((x) => x.id === id);
  if (!t) return { ok: false, reason: `No task with id ${id}.` };
  if (!COLUMNS.includes(to)) return { ok: false, reason: `Unknown column "${to}".` };
  if (to === "todo") return { ok: true };
  if (!t.owner) return { ok: false, reason: `${t.id} needs an owner before work starts.` };
  const blockers = (t.deps || []).map((d) => tasks.find((x) => x.id === d)).filter((d) => d && d.status !== "done");
  if (blockers.length) return { ok: false, reason: `${t.id} is blocked by ${blockers.map((b) => b.id).join(", ")}.` };
  return { ok: true };
}

/** Move a task if allowed. Returns a new array; the input is not changed. */
export function moveTask(tasks, id, to) {
  const check = canMove(tasks, id, to);
  if (!check.ok) return { tasks, ...check };
  return { tasks: tasks.map((t) => (t.id === id ? { ...t, status: to } : t)), ok: true };
}

/**
 * Board health: work in progress per person, tasks without owners, and blocked tasks.
 * @param {{ id:string, deps?:string[], owner?:string, status:string }[]} tasks
 * @param {number} wipLimit  Max tasks per person in Doing + Review.
 */
export function health(tasks, wipLimit = 2) {
  const wip = {};
  for (const t of tasks) if (t.owner && (t.status === "doing" || t.status === "review")) wip[t.owner] = (wip[t.owner] || 0) + 1;
  const warnings = [];
  for (const [who, n] of Object.entries(wip)) if (n > wipLimit) warnings.push(`${who} has ${n} tasks in progress (limit ${wipLimit}).`);
  const unowned = tasks.filter((t) => !t.owner && t.status !== "done");
  if (unowned.length) warnings.push(`${unowned.length} open task${unowned.length > 1 ? "s have" : " has"} no owner.`);
  const blocked = tasks.filter((t) => t.status !== "done" && (t.deps || []).some((d) => tasks.find((x) => x.id === d)?.status !== "done"));
  const done = tasks.filter((t) => t.status === "done").length;
  return { wip, warnings, blocked: blocked.map((t) => t.id), progress: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
}
