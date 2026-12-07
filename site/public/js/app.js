import { capacity, commit, burndown, COLUMNS, moveTask, health, parseRoadmap, layoutRoadmap, parseNotes, toMarkdown } from "./lib/index.js";
import { initBoard, esc } from "./board.js";

const REPO = "https://github.com/SJA-Pathway/PMPath";
const $ = (s) => document.querySelector(s);

// ------------------------------------------------------------ Sample data (fictional)
const SAMPLE_TASKS = [
  { id: "T-1", title: "Draft pricing page copy", owner: "Amara", points: 2, status: "done" },
  { id: "T-2", title: "Design checkout flow", owner: "Mei", points: 5, status: "doing" },
  { id: "T-3", title: "Build checkout API", owner: "Jonas", points: 8, status: "todo", deps: ["T-2"] },
  { id: "T-4", title: "Set up payment sandbox", owner: "Jonas", points: 3, status: "review" },
  { id: "T-5", title: "Write launch email", points: 2, status: "todo" },
  { id: "T-6", title: "Usability test with 5 users", owner: "Amara", points: 3, status: "todo", deps: ["T-2"] },
  { id: "T-7", title: "Analytics events for checkout", owner: "Jonas", points: 3, status: "doing" },
];
const SAMPLE = {
  team: "Amara | 100 | 0\nJonas | 100 | 2\nMei | 50 | 0\nRavi | 80 | 1",
  backlog: `CK-1 | Checkout API | 8 | 1 | CK-3
CK-2 | Order confirmation email | 3 | 2
CK-3 | Payment provider sandbox | 5 | 1
CK-4 | Saved cards | 8 | 3 | CK-1
CK-5 | Promo codes | 5 | 4
CK-6 | Checkout analytics | 3 | 2
CK-7 | Accessibility pass on checkout | 3 | 2
CK-8 | Gift wrapping option | 2 | 6`,
  done: "3, 2, 0, 4, 3",
  roadmap: `# Fictional product: Larkspur, a booking app for small studios
Q1 2027 | Platform | Single sign-on | done
Q1-Q2 2027 | Platform | Audit log | in progress
Q3 2027 | Platform | Data residency (EU) | planned
Q1 2027 | Bookings | Waitlists | done
Q2 2027 | Bookings | Recurring classes | in progress
Q2-Q3 2027 | Bookings | Group payments | at risk
Q2 2027 | Mobile | Offline check-in | planned
Q3-Q4 2027 | Mobile | Apple and Android widgets | planned
Q4 2027 | Growth | Referral programme | planned`,
  notes: `agenda: checkout launch readiness
agenda: Q1 roadmap review
- Payment sandbox passed review, two minor bugs left
- Decided: launch checkout to 10% of users on 14 Jan
- agreed to move saved cards to the next sprint
- @jonas fix the currency rounding bug by Wednesday
- Mei will share the final checkout designs by Friday
- action: book five usability sessions
- Do we need a legal review of the new refund terms?
- Support tickets about pricing dropped 18% this month`,
};

// ------------------------------------------------------------ Sprint board (drag and drop)
let tasks = structuredClone(SAMPLE_TASKS);
const COL_NAME = { todo: "To do", doing: "Doing", review: "Review", done: "Done" };
let toastTimer;
function toast(msg, bad) {
  const t = $("#board-toast");
  t.textContent = msg; t.className = `toast show ${bad ? "bad" : ""}`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = "toast"), 2600);
}
function tryMove(id, to) {
  const from = tasks.find((t) => t.id === id)?.status;
  if (from === to) return;
  const r = moveTask(tasks, id, to);
  if (!r.ok) { toast(r.reason, true); renderBoard(id); return; }
  tasks = r.tasks; toast(`${id} moved to ${COL_NAME[to]}.`); renderBoard(id);
}
function renderBoard(flash) {
  const h = health(tasks, 2);
  $("#kanban").innerHTML = COLUMNS.map((c) => {
    const list = tasks.filter((t) => t.status === c);
    return `<section class="col" data-col="${c}" aria-label="${COL_NAME[c]}">
      <header><h4>${COL_NAME[c]}</h4><span>${list.length} · ${list.reduce((s, t) => s + t.points, 0)} pts</span></header>
      <ul>${list.map((t) => {
        const blocked = h.blocked.includes(t.id);
        const i = COLUMNS.indexOf(c);
        return `<li class="kcard${blocked ? " blocked" : ""}${flash === t.id ? " flash" : ""}" draggable="true" data-id="${t.id}">
          <div class="krow"><span class="cid">${t.id}</span><span class="pts">${t.points} pts</span></div>
          <p>${esc(t.title)}</p>
          <div class="krow"><span class="owner${t.owner ? "" : " none"}">${t.owner ? `<i aria-hidden="true">${t.owner[0]}</i>${esc(t.owner)}` : "No owner"}</span>
          ${blocked ? `<span class="blk" title="Blocked by ${t.deps.join(", ")}">Blocked by ${t.deps.join(", ")}</span>` : ""}</div>
          <div class="kmove"><button type="button" data-move="${t.id}" data-to="${COLUMNS[i - 1] || ""}" ${i === 0 ? "disabled" : ""} aria-label="Move ${t.id} left">←</button><button type="button" data-move="${t.id}" data-to="${COLUMNS[i + 1] || ""}" ${i === 3 ? "disabled" : ""} aria-label="Move ${t.id} right">→</button></div>
        </li>`;
      }).join("") || `<li class="kempty">Drop a card here</li>`}</ul>
    </section>`;
  }).join("");
  $("#board-health").innerHTML = `<div class="score"><b>${h.progress}%</b><span>of tasks done</span></div>
    <div class="bar"><span style="width:${h.progress}%"></span></div>
    <h4 class="mini-h">Work in progress</h4>
    <ul class="chips">${Object.entries(h.wip).map(([k, v]) => `<li class="chip ${v > 2 ? "bad" : "good"}">${esc(k)} · ${v}</li>`).join("") || `<li class="chip">Nobody is mid-task</li>`}</ul>
    <h4 class="mini-h">Board health</h4>
    ${h.warnings.length ? `<ul class="warns">${h.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="ok-note">Every task has an owner and nobody is overloaded.</p>`}
    <p class="hint">Rules: work can't start without an owner, blocked tasks can't move, and the WIP limit is 2 per person.</p>`;
}
function wireBoard() {
  const k = $("#kanban");
  let dragId = null;
  k.addEventListener("dragstart", (e) => { const c = e.target.closest(".kcard"); if (!c) return; dragId = c.dataset.id; c.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", dragId); });
  k.addEventListener("dragend", (e) => { e.target.closest(".kcard")?.classList.remove("dragging"); k.querySelectorAll(".col").forEach((c) => c.classList.remove("over")); });
  k.addEventListener("dragover", (e) => { const col = e.target.closest(".col"); if (!col) return; e.preventDefault(); k.querySelectorAll(".col").forEach((c) => c.classList.toggle("over", c === col)); });
  k.addEventListener("drop", (e) => { const col = e.target.closest(".col"); if (!col || !dragId) return; e.preventDefault(); tryMove(dragId, col.dataset.col); dragId = null; });
  k.addEventListener("click", (e) => { const b = e.target.closest("[data-move]"); if (b && b.dataset.to) tryMove(b.dataset.move, b.dataset.to); });
}

// ------------------------------------------------------------ Sprint planner + burndown
const rows = (txt) => txt.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => l.split("|").map((p) => p.trim()));
function burndownSvg(b, days) {
  const W = 560, H = 260, L = 40, R = 16, T = 16, B = 32;
  const max = b.ideal[0] || 1;
  const x = (d) => L + (d / days) * (W - L - R), y = (v) => T + (1 - v / max) * (H - T - B);
  const path = (arr) => arr.map((v, d) => `${d ? "L" : "M"}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const last = b.actual.length - 1;
  const proj = b.pace > 0 && b.remaining > 0 ? `<path class="bd-proj" d="M${x(last)},${y(b.remaining)}L${x(Math.min(days, b.projectedDay))},${y(Math.max(0, b.remaining - b.pace * (Math.min(days, b.projectedDay) - last)))}"/>` : "";
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => `<line x1="${L}" x2="${W - R}" y1="${y(max * f)}" y2="${y(max * f)}" class="bd-grid"/><text x="${L - 8}" y="${y(max * f) + 4}" text-anchor="end">${Math.round(max * f)}</text>`).join("");
  const xs = Array.from({ length: days + 1 }, (_, d) => d).filter((d) => d % (days > 10 ? 2 : 1) === 0).map((d) => `<text x="${x(d)}" y="${H - 10}" text-anchor="middle">${d}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="bd" role="img" aria-label="Burndown: ${b.remaining} of ${max} points left after day ${last}, status ${b.status}">
    ${grid}${xs}
    <path class="bd-ideal" d="${path(b.ideal)}"/>${proj}
    <path class="bd-actual" d="${path(b.actual)}" pathLength="1"/>
    ${b.actual.map((v, d) => `<circle cx="${x(d)}" cy="${y(v)}" r="4" class="bd-dot" style="animation-delay:${d * 80}ms"/>`).join("")}
  </svg>
  <div class="legend"><span class="lg ideal">Ideal</span><span class="lg actual">Actual</span><span class="lg proj">Projection</span></div>`;
}
function runSprint() {
  const out = $("#o-sprint");
  try {
    const days = +$("#days").value, focus = +$("#focus").value / 100;
    const team = rows($("#team").value).map(([name, a, off]) => ({ name, availability: +(a ?? 100), daysOff: +(off ?? 0) }));
    if (team.some((m) => !m.name || Number.isNaN(m.availability) || Number.isNaN(m.daysOff))) throw new Error("Each team line needs: Name | availability % | days off.");
    const velocity = $("#velocity").value.split(/[,\s]+/).filter(Boolean).map(Number);
    if (velocity.some(Number.isNaN)) throw new Error("Velocity should be numbers separated by commas, like 30, 34, 32.");
    const backlog = rows($("#backlog").value).map(([id, title, pts, pr, deps]) => ({ id, title, points: +pts, priority: +(pr || 99), deps: deps ? deps.split(/[,\s]+/).filter(Boolean) : [] }));
    if (backlog.some((b) => !b.id || !b.title || !(b.points >= 0))) throw new Error("Each backlog line needs: ID | title | points | priority | dependencies (optional).");
    const cap = capacity({ days, team, velocity, focus });
    const plan = commit(backlog, cap.points);
    const done = $("#done").value.split(/[,\s]+/).filter(Boolean).map(Number);
    const bd = burndown(plan.used, days, done);
    const STATUS = { "on-track": ["good", "On track"], slipping: ["warn", "Slipping"], "at-risk": ["bad", "At risk"], done: ["good", "Done"] };
    out.innerHTML = `<div class="kpis">
        <div><dt>Capacity</dt><dd>${cap.points}<small> pts</small></dd></div>
        <div><dt>Committed</dt><dd>${plan.used}<small> pts</small></dd></div>
        <div><dt>Team days</dt><dd>${cap.personDays}</dd></div>
        <div><dt>Avg velocity</dt><dd>${cap.averageVelocity}</dd></div>
      </div>
      <div class="bar load"><span style="width:${Math.min(100, plan.load)}%"></span></div>
      <p class="hint">${plan.load}% of capacity committed with a ${Math.round(focus * 100)}% focus factor.</p>
      <h4 class="mini-h">Committed</h4>
      <ul class="plan">${plan.committed.map((i) => `<li><span class="cid">${esc(i.id)}</span>${esc(i.title)}${i.deps.length ? `<span class="dep">needs ${esc(i.deps.join(", "))}</span>` : ""}<span class="pts">${i.points}</span></li>`).join("") || `<li class="empty">Nothing fits. Lower the focus factor or split an item.</li>`}</ul>
      ${plan.skipped.length ? `<h4 class="mini-h">Left out</h4><ul class="plan muted">${plan.skipped.map((s) => `<li><span class="cid">${esc(s.id)}</span>${esc(s.reason)}</li>`).join("")}</ul>` : ""}
      <h4 class="mini-h">Burndown <span class="chip ${STATUS[bd.status][0]}">${STATUS[bd.status][1]}</span></h4>
      ${plan.used ? burndownSvg(bd, days) : `<p class="empty">Commit some points to see the burndown.</p>`}
      <p class="hint">${bd.remaining} pts left after day ${bd.actual.length - 1}. ${Number.isFinite(bd.projectedDay) ? `At ${bd.pace} pts a day the team finishes on day ${bd.projectedDay} of ${days}.` : "No points burned yet, so there's no projection."}</p>`;
  } catch (e) {
    out.innerHTML = `<div class="err">${esc(e.message)}</div>`;
  }
}

// ------------------------------------------------------------ Roadmap
function runRoadmap() {
  const rm = parseRoadmap($("#roadmap").value);
  const out = $("#o-roadmap");
  const errs = rm.errors.length ? `<ul class="warns">${rm.errors.map((e) => `<li>Line ${e.line}: ${esc(e.message)}</li>`).join("")}</ul>` : "";
  if (!rm.items.length) { out.innerHTML = errs || `<div class="err">Add lines like “Q1 2027 | Platform | Single sign-on | done”.</div>`; return; }
  const n = rm.quarters.length;
  const lanes = layoutRoadmap(rm);
  const STATUS = { done: "Done", "in-progress": "In progress", planned: "Planned", "at-risk": "At risk" };
  out.innerHTML = `<div class="rm-scroll"><div class="rm" style="--q:${n}">
      <div class="rm-head"><span></span>${rm.quarters.map((q) => `<span>${q}</span>`).join("")}</div>
      ${lanes.map((l, li) => `<div class="rm-lane"><span class="rm-name">${esc(l.lane)}</span><div class="rm-track" style="--rows:${l.rows.length}">
        ${l.rows.map((r, ri) => r.map((it, k) => `<span class="rm-bar s-${it.status}" style="grid-row:${ri + 1};grid-column:${it.start + 1} / ${it.end + 2};animation-delay:${(li * 3 + k) * 70}ms" title="${esc(it.title)} · ${STATUS[it.status]}">${esc(it.title)}</span>`).join("")).join("")}
      </div></div>`).join("")}
    </div></div>
    <p class="hint rm-hint">Swipe sideways to see every quarter.</p>
    <div class="legend">${Object.entries(STATUS).map(([k, v]) => `<span class="lg s-${k}">${v}</span>`).join("")}</div>
    ${errs}`;
}

// ------------------------------------------------------------ Meeting notes
function mdToHtml(md) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  let html = "", open = false;
  for (const l of md.split("\n")) {
    const item = l.startsWith("- ");
    if (item && !open) { html += "<ul>"; open = true; }
    if (!item && open) { html += "</ul>"; open = false; }
    if (l.startsWith("## ")) html += `<h4>${inline(l.slice(3))}</h4>`;
    else if (l.startsWith("# ")) html += `<h3>${inline(l.slice(2))}</h3>`;
    else if (l.startsWith("- [ ] ")) html += `<li class="todo"><span class="box" aria-hidden="true"></span><span>${inline(l.slice(6))}</span></li>`;
    else if (item) html += `<li>${inline(l.slice(2))}</li>`;
    else if (l) html += `<p>${inline(l)}</p>`;
  }
  return html + (open ? "</ul>" : "");
}
function runNotes() {
  const out = $("#o-notes");
  if (!$("#notes").value.trim()) { out.innerHTML = `<div class="err">Paste your rough notes to format them.</div>`; return; }
  const n = parseNotes($("#notes").value, { title: $("#mtitle").value.trim() || undefined, date: $("#mdate").value, attendees: $("#mwho").value.split(",").map((s) => s.trim()).filter(Boolean) });
  const md = toMarkdown(n);
  out.innerHTML = `<div class="kpis three"><div><dt>Decisions</dt><dd>${n.decisions.length}</dd></div><div><dt>Actions</dt><dd>${n.actions.length}</dd></div><div><dt>Questions</dt><dd>${n.questions.length}</dd></div></div>
    ${n.warnings.length ? `<ul class="warns">${n.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
    <div class="notes-view">${mdToHtml(md)}</div>
    <div class="row"><button class="btn small" type="button" id="copy-md">Copy Markdown</button></div>`;
  $("#copy-md").addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(md); e.target.textContent = "Copied"; setTimeout(() => (e.target.textContent = "Copy Markdown"), 1600); } catch { /* clipboard blocked */ } });
}

// ------------------------------------------------------------ Tabs and init
const RUN = { board: () => renderBoard(), sprint: runSprint, roadmap: runRoadmap, notes: runNotes };
function select(name) {
  if (!Object.hasOwn(RUN, name)) return;
  document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tool === name)));
  document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === `p-${name}`));
  RUN[name]();
}
function demoFromHash() {
  const match = location.hash.match(/^#demo\/(board|sprint|roadmap|notes)$/);
  return match?.[1] || null;
}
function selectFromLocation() {
  const name = demoFromHash();
  if (!name) return;
  select(name);
  document.querySelector("#demo")?.scrollIntoView({ block: "start" });
}
function fill() {
  $("#team").value = SAMPLE.team; $("#backlog").value = SAMPLE.backlog; $("#done").value = SAMPLE.done;
  $("#days").value = 10; $("#focus").value = 80; $("#velocity").value = "34, 38, 36";
  $("#roadmap").value = SAMPLE.roadmap;
  $("#notes").value = SAMPLE.notes; $("#mtitle").value = "Checkout weekly sync"; $("#mdate").value = "2026-12-07"; $("#mwho").value = "Amara, Jonas, Mei, Ravi";
}
document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
  const name = b.dataset.tool;
  if (!Object.hasOwn(RUN, name)) return;
  if (location.hash !== `#demo/${name}`) history.pushState({ demo: name }, "", `#demo/${name}`);
  select(name);
}));
window.addEventListener("popstate", selectFromLocation);
window.addEventListener("hashchange", selectFromLocation);
document.querySelectorAll("[data-run]").forEach((b) => b.addEventListener("click", () => RUN[b.dataset.run]()));
document.querySelectorAll("[data-reset]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.reset === "board") tasks = structuredClone(SAMPLE_TASKS); else fill(); RUN[b.dataset.reset](); }));
$("#roadmap").addEventListener("input", runRoadmap);
["#days", "#focus", "#velocity", "#done"].forEach((id) => $(id).addEventListener("input", runSprint));
wireBoard();
fill();
setTimeout(() => {
  const linkedDemo = demoFromHash();
  if (linkedDemo) selectFromLocation();
  else select("board");
}, 350);
initBoard({ repo: REPO, site: "pmpath.sjapathway.com" });
