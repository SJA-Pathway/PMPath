// Hero: a living roadmap. Lanes of work grow into place quarter by quarter,
// dependency lines connect them, milestones pop, and a "today" line moves forward.
(() => {
  const cv = document.getElementById("hero-canvas");
  if (!cv) return;
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = cv.getContext("2d");
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
  // [lane, start, length, kind]  in quarters across a 6-column grid
  const BARS = [
    [0, 0, 2, "done"], [0, 2.2, 2.3, "now"], [1, 0.4, 1.6, "done"], [1, 2.4, 1.4, "plan"], [1, 4, 1.6, "plan"],
    [2, 1, 2.6, "now"], [2, 3.8, 1.8, "plan"], [3, 0.2, 1.2, "done"], [3, 1.6, 2, "now"], [4, 2.6, 2.8, "plan"], [4, 0.6, 1.6, "done"],
  ];
  const LINKS = [[0, 1], [2, 5], [7, 8], [8, 9], [5, 6]];
  const MILESTONES = [[0, 4.6], [2, 3.7], [4, 5.5]];
  let W = 0, H = 0;
  const resize = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (reduce) draw(0, true);
  };
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, Math.max(0, h), r) : ctx.rect(x, y, w, h); };
  const ease = (p) => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
  const t0 = performance.now();
  function draw(now, still) {
    const t = still ? 20 : (now - t0) / 1000;
    const accent = css("--accent"), soft = css("--accent-soft"), line = css("--line"), card = css("--card"), ink3 = css("--ink-3");
    ctx.clearRect(0, 0, W, H);
    const padX = W * 0.06, padY = H * 0.16, gw = W - padX * 2, gh = H - padY * 2;
    const col = gw / 6, lane = gh / 5, bh = Math.min(30, lane * 0.52);
    // quarter grid
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
    for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(padX + i * col, padY - 10); ctx.lineTo(padX + i * col, padY + gh + 6); ctx.stroke(); }
    ctx.setLineDash([]);
    const pos = BARS.map(([l, s, len]) => ({ x: padX + s * col, y: padY + l * lane + (lane - bh) / 2, w: len * col }));
    // dependency curves
    LINKS.forEach(([a, b], k) => {
      const p = ease((t - 1.6 - k * 0.15) / 0.8); if (!p) return;
      const A = pos[a], B = pos[b];
      const x1 = A.x + A.w, y1 = A.y + bh / 2, x2 = B.x, y2 = B.y + bh / 2;
      ctx.strokeStyle = ink3; ctx.globalAlpha = 0.55 * p; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1 + 24, y1, x2 - 24, y2, x1 + (x2 - x1) * p, y1 + (y2 - y1) * p); ctx.stroke();
      ctx.globalAlpha = 1;
    });
    // bars
    BARS.forEach(([, , , kind], i) => {
      const p = ease((t - 0.2 - i * 0.12) / 0.9); if (!p) return;
      const { x, y, w } = pos[i];
      rr(x, y, w * p, bh, bh / 2.4);
      if (kind === "done") { ctx.fillStyle = accent; ctx.fill(); }
      else if (kind === "now") { ctx.fillStyle = soft; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.stroke();
        // progress fill inside in-flight work
        const prog = 0.35 + 0.25 * Math.sin(t * 0.6 + i);
        rr(x, y, w * p * (still ? 0.55 : prog), bh, bh / 2.4); ctx.fillStyle = accent; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = card; ctx.fill(); ctx.setLineDash([4, 4]); ctx.strokeStyle = ink3; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]); }
    });
    // milestones
    MILESTONES.forEach(([l, s], k) => {
      const p = ease((t - 2.2 - k * 0.2) / 0.5); if (!p) return;
      const x = padX + s * col, y = padY + l * lane + lane / 2, r = 9 * p;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = card; ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.strokeRect(-r, -r, r * 2, r * 2); ctx.restore();
    });
    // today line drifting forward
    const today = padX + (still ? 2.9 : 2.6 + 0.6 * Math.sin(t * 0.25)) * col;
    const tp = ease((t - 1) / 0.8);
    if (tp) {
      ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.globalAlpha = tp;
      ctx.beginPath(); ctx.moveTo(today, padY - 14); ctx.lineTo(today, padY - 14 + (gh + 22) * tp); ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(today, padY - 14, 5, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (!still) requestAnimationFrame(draw);
  }
  new ResizeObserver(resize).observe(cv);
  if (reduce) { new MutationObserver(() => draw(0, true)).observe(root, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => draw(0, true)); }
  else requestAnimationFrame(draw);
})();
