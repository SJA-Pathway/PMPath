// Sprint planning: capacity from the team's availability and past velocity,
// then a commitment that respects priority and dependencies.

/**
 * @typedef {{ name: string, availability?: number, daysOff?: number }} Member
 * @typedef {{ id: string, title: string, points: number, priority?: number, deps?: string[], owner?: string }} Item
 */

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Points the team can take on this sprint.
 * Capacity = average velocity × (available person-days ÷ full person-days) × focus factor.
 * @param {{ days: number, team: Member[], velocity: number[], focus?: number }} opts
 */
export function capacity({ days, team, velocity, focus = 0.8 }) {
  if (!(days > 0)) throw new Error("A sprint needs at least one working day.");
  if (!team.length) throw new Error("Add at least one team member.");
  const full = days * team.length;
  const available = team.reduce((s, m) => s + Math.max(0, days - (m.daysOff || 0)) * ((m.availability ?? 100) / 100), 0);
  const recent = velocity.filter((v) => v >= 0).slice(-3);
  const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  return {
    personDays: round1(available),
    ratio: round1((available / full) * 100) / 100,
    averageVelocity: round1(avg),
    points: Math.floor(avg * (available / full) * focus),
    perMember: team.map((m) => ({ name: m.name, days: round1(Math.max(0, days - (m.daysOff || 0)) * ((m.availability ?? 100) / 100)) })),
  };
}

/**
 * Pick backlog items in priority order until capacity is used, never committing
 * an item whose dependencies are left out.
 * @param {Item[]} backlog
 * @param {number} points
 */
export function commit(backlog, points) {
  const byId = new Map(backlog.map((i) => [i.id, i]));
  const order = [...backlog].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
  const chosen = new Set();
  let used = 0;
  const skipped = [];
  // The item plus every dependency not chosen yet, dependencies first. null if one is missing.
  const withDeps = (item, path = []) => {
    if (path.includes(item.id)) throw new Error(`Circular dependency: ${[...path, item.id].join(" → ")}.`);
    const out = [];
    for (const d of item.deps || []) {
      if (chosen.has(d)) continue;
      const dep = byId.get(d);
      if (!dep) return null;
      const sub = withDeps(dep, [...path, item.id]);
      if (!sub) return null;
      sub.forEach((x) => out.some((o) => o.id === x.id) || out.push(x));
    }
    out.push(item);
    return out;
  };
  for (const item of order) {
    if (chosen.has(item.id)) continue;
    const bundle = withDeps(item);
    if (!bundle) { skipped.push({ id: item.id, reason: "depends on an item that isn't in the backlog" }); continue; }
    const cost = bundle.filter((x) => !chosen.has(x.id)).reduce((s, x) => s + x.points, 0);
    if (used + cost > points) { skipped.push({ id: item.id, reason: `needs ${cost} pts, ${points - used} left` }); continue; }
    bundle.forEach((x) => chosen.add(x.id));
    used += cost;
  }
  const committed = order.filter((i) => chosen.has(i.id));
  return { committed, used, left: points - used, skipped, load: points ? Math.round((used / points) * 100) : 0 };
}

/**
 * Ideal and actual burndown lines, plus a projection from the recent pace.
 * @param {number} total   Committed points.
 * @param {number} days    Working days in the sprint.
 * @param {number[]} done  Points completed on each day so far.
 */
export function burndown(total, days, done) {
  const ideal = Array.from({ length: days + 1 }, (_, d) => round1(total - (total / days) * d));
  const actual = [total];
  done.slice(0, days).forEach((p) => actual.push(round1(Math.max(0, actual[actual.length - 1] - p))));
  const elapsed = actual.length - 1;
  const remaining = actual[elapsed];
  const pace = elapsed ? (total - remaining) / elapsed : 0;
  const projected = pace > 0 ? Math.ceil(remaining / pace) + elapsed : Infinity;
  const behind = round1(remaining - ideal[elapsed]);
  const status = remaining === 0 ? "done" : projected <= days ? "on-track" : behind > total * 0.15 ? "at-risk" : "slipping";
  return { ideal, actual, remaining, pace: round1(pace), projectedDay: projected, behind, status };
}
