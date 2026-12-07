// Meeting notes generator: turns rough notes into agenda, decisions,
// action items and open questions in one consistent format.

const DECISION = /^(?:decided|decision|agreed|we(?:'ll| will) go with|resolved)\b[:\s-]*/i;
const ACTION = /^(?:action|todo|ai|follow[- ]?up)\b[:\s-]*/i;
const OWNER = /@([A-Za-z][\w.-]*)/;
const WILL = /^([A-Z][a-z]+)\s+(?:will|to)\s+(.+)/;
const DUE = /\b(?:by|before|due)\s+((?:mon|tue|wed|thu|fri|sat|sun)[a-z]*|today|tomorrow|end of (?:day|week|sprint)|eod|eow|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[a-z]{3,9})\b/i;
const AGENDA = /^(?:agenda|topic|item)\b[:\s-]*/i;

const clean = (s) => s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * @param {string} raw
 * @param {{ title?: string, date?: string, attendees?: string[] }} [meta]
 */
export function parseNotes(raw, meta = {}) {
  const agenda = [], decisions = [], actions = [], questions = [], notes = [];
  for (const line of String(raw || "").split(/\r?\n/).map(clean).filter(Boolean)) {
    if (AGENDA.test(line)) { agenda.push(cap(line.replace(AGENDA, ""))); continue; }
    if (DECISION.test(line)) { decisions.push(cap(line.replace(DECISION, "").replace(/^to\s+/i, ""))); continue; }
    const owner = OWNER.exec(line)?.[1] || (WILL.exec(line)?.[1] ?? null);
    if (ACTION.test(line) || OWNER.test(line) || WILL.test(line)) {
      const due = DUE.exec(line)?.[1] || null;
      let task = line.replace(ACTION, "").replace(OWNER, "").replace(DUE, "");
      if (WILL.test(task.trim())) task = WILL.exec(task.trim())[2];
      actions.push({ owner, task: cap(task.replace(/\s{2,}/g, " ").replace(/^[\s:,-]+|[\s,.-]+$/g, "")), due });
      continue;
    }
    if (line.endsWith("?")) { questions.push(cap(line)); continue; }
    notes.push(cap(line));
  }
  const warnings = [];
  if (!decisions.length) warnings.push("No decisions recorded. If nothing was decided, say so explicitly.");
  actions.filter((a) => !a.owner).forEach((a) => warnings.push(`"${a.task}" has no owner.`));
  actions.filter((a) => a.owner && !a.due).forEach((a) => warnings.push(`${a.owner}'s action "${a.task}" has no due date.`));
  return { title: meta.title || "Team meeting", date: meta.date || "", attendees: meta.attendees || [], agenda, decisions, actions, questions, notes, warnings };
}

/** Render parsed notes as Markdown. */
export function toMarkdown(n) {
  const list = (xs, empty) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : `- ${empty}`);
  const head = [`# ${n.title}${n.date ? ` · ${n.date}` : ""}`];
  if (n.attendees.length) head.push(`**Attendees:** ${n.attendees.join(", ")}`);
  return [
    head.join("\n\n"),
    `## Agenda\n${list(n.agenda, "Not recorded")}`,
    `## Decisions\n${list(n.decisions, "None")}`,
    `## Action items\n${n.actions.length ? n.actions.map((a) => `- [ ] ${a.task} · **${a.owner || "unassigned"}**${a.due ? ` · due ${a.due}` : ""}`).join("\n") : "- None"}`,
    `## Open questions\n${list(n.questions, "None")}`,
    n.notes.length ? `## Notes\n${list(n.notes, "")}` : "",
  ].filter(Boolean).join("\n\n") + "\n";
}
