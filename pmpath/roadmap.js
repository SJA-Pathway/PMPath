// Roadmap visualizer: quarterly roadmaps from plain lines of text.
// Format, one item per line:  Quarter(s) | Lane | Item | status
//   Q1 2027 | Platform | Single sign-on | done
//   Q2-Q3 2027 | Mobile | Offline mode | planned

const STATUSES = ["done", "in-progress", "planned", "at-risk"];
const Q_RE = /^Q([1-4])(?:\s*[-–]\s*Q([1-4]))?\s+(\d{4})$/i;

/**
 * @param {string} text
 * @returns {{ items: {lane:string, title:string, status:string, start:number, end:number, line:number}[], quarters: string[], lanes: string[], errors: {line:number, message:string}[] }}
 */
export function parseRoadmap(text) {
  const items = [], errors = [];
  String(text || "").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length < 3) { errors.push({ line: i + 1, message: "Use: Quarter | Lane | Item | status" }); return; }
    const [when, lane, title, st = "planned"] = parts;
    const m = Q_RE.exec(when);
    if (!m) { errors.push({ line: i + 1, message: `"${when}" isn't a quarter. Write it like "Q2 2027" or "Q2-Q3 2027".` }); return; }
    const year = +m[3], a = +m[1], b = +(m[2] || m[1]);
    if (b < a) { errors.push({ line: i + 1, message: `The range ${when} ends before it starts.` }); return; }
    const status = st.toLowerCase().replace(/\s+/g, "-");
    if (!STATUSES.includes(status)) { errors.push({ line: i + 1, message: `Status "${st}" should be one of: ${STATUSES.join(", ")}.` }); return; }
    if (!lane || !title) { errors.push({ line: i + 1, message: "Lane and item can't be empty." }); return; }
    items.push({ lane, title, status, start: year * 4 + a - 1, end: year * 4 + b - 1, line: i + 1 });
  });
  if (!items.length) return { items, quarters: [], lanes: [], errors };
  const min = Math.min(...items.map((x) => x.start)), max = Math.max(...items.map((x) => x.end));
  const quarters = [];
  for (let q = min; q <= max; q++) quarters.push(`Q${(q % 4) + 1} ${Math.floor(q / 4)}`);
  const lanes = [...new Set(items.map((x) => x.lane))];
  return { items: items.map((x) => ({ ...x, start: x.start - min, end: x.end - min })), quarters, lanes, errors };
}

/**
 * Pack each lane's items into rows so overlapping items don't collide.
 * @param {ReturnType<typeof parseRoadmap>} rm
 */
export function layoutRoadmap(rm) {
  return rm.lanes.map((lane) => {
    const rows = [];
    for (const item of rm.items.filter((x) => x.lane === lane).sort((a, b) => a.start - b.start)) {
      let row = rows.find((r) => r.every((o) => o.end < item.start || o.start > item.end));
      if (!row) rows.push((row = []));
      row.push(item);
    }
    return { lane, rows };
  });
}
