// ============================================================
// SpaceExplorer 2.0 — Module A3: "2D algorithms" tab
// Lives inside the existing Graphics Lab page (graphics3d.js),
// so no new page is needed. Uses GFX2D from gfx2d-engine.js.
// ============================================================

const G2D_GW = 40, G2D_GH = 25, G2D_CS = 20;          // 40 x 25 pixel grid, each pixel drawn as 20 x 20 screen pixels
const G2D_BG = GFX2D.pack(4, 6, 14);
const G2D_COL = {
  cyan: GFX2D.pack(0, 212, 255), orange: GFX2D.pack(255, 159, 67), green: GFX2D.pack(0, 255, 136),
  gold: GFX2D.pack(255, 215, 0), white: GFX2D.pack(232, 244, 255), purple: GFX2D.pack(200, 150, 255),
  red: GFX2D.pack(235, 64, 82), grey: GFX2D.pack(150, 160, 180)
};

const G2D_DEMOS = [
  { id: 'line',    label: 'Lines: DDA & Bresenham' },
  { id: 'circle',  label: 'Circle & ellipse' },
  { id: 'poly',    label: 'Scanline polygon fill' },
  { id: 'flood',   label: 'Flood fill' },
  { id: 'color',   label: 'Colour models' },
  { id: 'rv',      label: 'Raster vs vector' }
];

function g2dStar() {                                    // 10-point concave star, rounded to grid
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 11 : 4.6, a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([Math.round(20 + rad * Math.cos(a)), Math.round(13 + rad * Math.sin(a))]);
  }
  return pts;
}
const G2D_POLYS = {
  triangle: [[6, 3], [34, 8], [14, 22]],
  star: g2dStar(),
  arrow: [[4, 10], [22, 10], [22, 4], [36, 13], [22, 22], [22, 16], [4, 16]],
  lshape: [[8, 3], [16, 3], [16, 16], [32, 16], [32, 22], [8, 22]]
};
const G2D_LINE_PRESETS = {
  'tie case': [2, 3, 30, 12], shallow: [2, 3, 35, 10], steep: [6, 2, 14, 23], diagonal: [3, 3, 22, 22], negative: [36, 4, 4, 20], horizontal: [3, 12, 36, 12]
};
const G2D_RANGE = { x0: [0, 39], x1: [0, 39], y0: [0, 24], y1: [0, 24], cx: [0, 39], cy: [0, 24], r: [1, 20], rx: [1, 19], ry: [1, 12],
                    scanY: [0, 25], zoom: [1, 16], r_: [0, 255] };

const g2d = {
  demo: 'line',
  line: { x0: 2, y0: 3, x1: 30, y1: 12, show: 'both' },
  circle: { shape: 'circle', cx: 20, cy: 12, r: 9, rx: 15, ry: 9 },
  poly: { preset: 'star', pts: G2D_POLYS.star.map(p => p.slice()), scanY: G2D_GH },
  flood: { preset: 'house', conn: 4, color: '#00ff88', animate: true, raster: null, filled: 0, timer: null, last: null },
  color: { r: 0, g: 212, b: 255 },
  rv: { zoom: 4 },
  svCache: null
};

// ── Small helpers ────────────────────────────────────────────
const g2dEl = id => document.getElementById(id);
const g2dClamp = (v, k) => { const r = G2D_RANGE[k] || [0, 999]; return Math.max(r[0], Math.min(r[1], v)); };
const g2dN = (x, d = 2) => Number(x).toFixed(d);
const g2dHexToPack = hex => GFX2D.pack(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
const g2dHex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

function g2dStop() { if (g2d.flood.timer) { clearInterval(g2d.flood.timer); g2d.flood.timer = null; } }

function g2dSeg(path, items, current) {
  return `<div class="g3-seg" role="group">${items.map(([v, l]) =>
    `<button type="button" class="filter-tab ${String(v) === String(current) ? 'active' : ''}" data-g2set="${path}:${v}" aria-pressed="${String(v) === String(current)}">${l}</button>`).join('')}</div>`;
}
function g2dNum(path, label) {
  const key = path.split('.')[1], [lo, hi] = G2D_RANGE[key] || [0, 99];
  const [a, b] = path.split('.');
  return `<label class="g2d-field">${label}<input type="number" class="form-input g2d-num" data-g2="${path}" min="${lo}" max="${hi}" value="${g2d[a][b]}"></label>`;
}
function g2dTable(head, rows, cls = '') {
  return `<div class="g2d-tablewrap ${cls}"><table class="data-table g2d-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map(c => `<td class="mono">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// ── Grid painting ────────────────────────────────────────────
function g2dCanvasHTML() {
  return `<canvas id="g2d-canvas" class="g2d-canvas" width="${G2D_GW * G2D_CS}" height="${G2D_GH * G2D_CS}"
    aria-label="Pixel grid showing the result of the algorithm. Each square is one pixel."></canvas>
    <div class="g2d-bar"><span id="g2d-hover" class="g3-stats">Hover the grid to read pixel coordinates (x, y). The origin (0,0) is the top-left.</span>
    <button type="button" class="btn btn-ghost btn-sm" data-g2act="save">Save PNG</button></div>`;
}

function g2dPaint(raster, overlay) {
  const canvas = g2dEl('g2d-canvas'); if (!canvas) return;
  const ctx = canvas.getContext('2d'), CS = G2D_CS;
  ctx.fillStyle = GFX2D.css(G2D_BG); ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < raster.h; y++) {
    for (let x = 0; x < raster.w; x++) {
      const c = raster.u32[y * raster.w + x];
      if (c !== raster.bg) { ctx.fillStyle = GFX2D.css(c); ctx.fillRect(x * CS, y * CS, CS, CS); }
    }
  }
  ctx.strokeStyle = 'rgba(120,160,200,0.16)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x <= raster.w; x++) { ctx.moveTo(x * CS + 0.5, 0); ctx.lineTo(x * CS + 0.5, canvas.height); }
  for (let y = 0; y <= raster.h; y++) { ctx.moveTo(0, y * CS + 0.5); ctx.lineTo(canvas.width, y * CS + 0.5); }
  ctx.stroke();
  if (overlay) overlay(ctx, CS);
}
const g2dRaster = () => GFX2D.createRaster(G2D_GW, G2D_GH, G2D_BG);
const g2dCtr = (v, CS) => (v + 0.5) * CS;      // pixel index -> centre of that pixel on screen

// ── Demo: lines ──────────────────────────────────────────────
function g2dBuildLine() {
  return `
    <div class="g2d-controls">
      ${g2dNum('line.x0', 'x0')}${g2dNum('line.y0', 'y0')}${g2dNum('line.x1', 'x1')}${g2dNum('line.y1', 'y1')}
      ${g2dSeg('line.show', [['both', 'Compare both'], ['dda', 'DDA only'], ['bres', 'Bresenham only']], g2d.line.show)}
      <div class="g2d-presets">${Object.keys(G2D_LINE_PRESETS).map(k => `<button type="button" class="btn btn-ghost btn-sm" data-g2act="linePreset" data-arg="${k}">${k}</button>`).join('')}</div>
    </div>
    <p class="proto-note">Click the grid: first click sets the start point, second click sets the end point.</p>
    ${g2dCanvasHTML()}
    <div id="g2d-out"></div>`;
}
function g2dUpdateLine() {
  const L = g2d.line, dda = GFX2D.lineDDA(L.x0, L.y0, L.x1, L.y1), bres = GFX2D.lineBresenham(L.x0, L.y0, L.x1, L.y1);
  const key = p => p.x + ',' + p.y, ds = new Set(dda.map(key)), bs = new Set(bres.map(key));
  const r = g2dRaster();
  if (L.show !== 'bres') dda.forEach(p => GFX2D.setPx(r, p.x, p.y, G2D_COL.cyan));
  if (L.show !== 'dda') bres.forEach(p => GFX2D.setPx(r, p.x, p.y, L.show === 'both' && ds.has(key(p)) ? G2D_COL.green : G2D_COL.orange));
  g2dPaint(r, (ctx, CS) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(g2dCtr(L.x0, CS), g2dCtr(L.y0, CS)); ctx.lineTo(g2dCtr(L.x1, CS), g2dCtr(L.y1, CS)); ctx.stroke(); ctx.setLineDash([]);
  });
  const dx = L.x1 - L.x0, dy = L.y1 - L.y0, ax = Math.abs(dx), ay = Math.abs(dy);
  const major = Math.max(ax, ay), minor = Math.min(ax, ay);
  const diff = [...ds].filter(k => !bs.has(k)).length + [...bs].filter(k => !ds.has(k)).length;
  g2dEl('g2d-out').innerHTML = `
    <div class="g2d-legendrow"><span class="g2d-sw" style="background:#00ff88"></span>both algorithms
      <span class="g2d-sw" style="background:#00d4ff"></span>DDA only <span class="g2d-sw" style="background:#ff9f43"></span>Bresenham only
      <span class="g2d-sw dashed"></span>ideal line</div>
    <div class="g2d-two">
      <div class="card proto-card"><div class="section-title">Worked example</div>
        <pre class="g3-pre">Δx = ${dx}, Δy = ${dy}   steps = max(|Δx|, |Δy|) = ${major}

DDA:        xinc = Δx / steps = ${g2dN(major ? dx / major : 0, 3)}
            yinc = Δy / steps = ${g2dN(major ? dy / major : 0, 3)}
            each step: x += xinc, y += yinc, then round
            (uses floating point and rounding)

Bresenham:  major axis = ${ax >= ay ? 'x' : 'y'}, minor = ${ax >= ay ? 'y' : 'x'}
            p0 = 2·minor − major = 2·${minor} − ${major} = ${2 * minor - major}
            p < 0  : move along the major axis only,  p += 2·minor
            p >= 0 : also step the minor axis,        p += 2·minor − 2·major
            (integers only: no rounding, no division)

Pixels: DDA ${dda.length}, Bresenham ${bres.length}. Pixels that differ: ${diff}</pre></div>
      <div class="card proto-card"><div class="section-title">Why compare them?</div>
        <p>Both pick the pixel nearest the ideal line, so on most lines the result is identical (all green). DDA needs a floating-point add and a round for every pixel. Bresenham keeps one integer decision parameter, so it is faster and cannot drift. They only disagree when the true line passes exactly halfway between two pixels, because their tie-breaking rules differ. Click the <b>tie case</b> preset to see an orange and a cyan pixel.</p></div>
    </div>
    <div class="g2d-two">
      <div><div class="g3-cap">DDA steps</div>${g2dTable(['i', 'x', 'y', 'round(x)', 'round(y)'], dda.map(p => [p.i, g2dN(p.fx), g2dN(p.fy), p.x, p.y]), 'scroll')}</div>
      <div><div class="g3-cap">Bresenham steps</div>${g2dTable(['k', 'p_k', 'x_k', 'y_k', 'next move'], bres.map(p => [p.k, p.p === null ? '-' : p.p, p.x, p.y, p.step]), 'scroll')}</div>
    </div>`;
}

// ── Demo: circle and ellipse ─────────────────────────────────
function g2dBuildCircle() {
  const C = g2d.circle;
  return `
    <div class="g2d-controls">
      ${g2dSeg('circle.shape', [['circle', 'Circle'], ['ellipse', 'Ellipse']], C.shape)}
      ${g2dNum('circle.cx', 'centre x')}${g2dNum('circle.cy', 'centre y')}
      ${C.shape === 'circle' ? g2dNum('circle.r', 'radius r') : g2dNum('circle.rx', 'rx') + g2dNum('circle.ry', 'ry')}
    </div>
    <p class="proto-note">Click the grid to move the centre. Parts outside the 40 × 25 grid are clipped.</p>
    ${g2dCanvasHTML()}
    <div id="g2d-out"></div>`;
}
function g2dUpdateCircle() {
  const C = g2d.circle, r = g2dRaster(), isCircle = C.shape === 'circle';
  let steps, tableHTML, math;
  if (isCircle) {
    steps = GFX2D.circleSteps(C.r);
    for (const s of steps) for (const q of GFX2D.circleSym(C.cx, C.cy, s.x, s.y)) GFX2D.setPx(r, q[0], q[1], G2D_COL.cyan);
    for (const s of steps) GFX2D.setPx(r, C.cx + s.x, C.cy - s.y, G2D_COL.gold);          // the one octant we really compute
    tableHTML = g2dTable(['k', 'p_k', '(x, y) plotted'], steps.map(s => [s.k, s.p, `(${s.x}, ${s.y})`]), 'scroll');
    math = `Start at (0, r) = (0, ${C.r}).   p0 = 1 − r = ${1 - C.r}
p < 0  : next x, same y,       p += 2x + 3
p >= 0 : next x, y decreases,  p += 2(x − y) + 5
Stop when x > y (one octant done: 45°).
Each computed point (x, y) is mirrored into 8 pixels:
(±x, ±y) and (±y, ±x) around the centre.
Octant points: ${steps.length}   total pixels ≈ ${steps.length * 8}`;
  } else {
    steps = GFX2D.ellipseSteps(C.rx, C.ry);
    for (const s of steps) for (const q of GFX2D.ellipseSym(C.cx, C.cy, s.x, s.y)) GFX2D.setPx(r, q[0], q[1], G2D_COL.cyan);
    for (const s of steps) GFX2D.setPx(r, C.cx + s.x, C.cy - s.y, s.region === 1 ? G2D_COL.gold : G2D_COL.purple);
    tableHTML = g2dTable(['region', 'k', 'p', '(x, y) plotted'], steps.map(s => [s.region, s.k, g2dN(s.p, 1), `(${s.x}, ${s.y})`]), 'scroll');
    math = `Region 1 (slope magnitude < 1, step x):
  p1_0 = ry² − rx²·ry + rx²/4 = ${g2dN(C.ry ** 2 - C.rx ** 2 * C.ry + 0.25 * C.rx ** 2, 2)}
  p1 < 0 : p1 += 2ry²·x + ry²      else  y--, p1 += 2ry²·x − 2rx²·y + ry²
Region 2 (slope magnitude >= 1, step y):
  p2 = ry²(x + ½)² + rx²(y − 1)² − rx²·ry²
  p2 > 0 : y--, p2 += rx² − 2rx²·y   else  x++, y--, p2 += 2ry²·x − 2rx²·y + rx²
Each quadrant point is mirrored 4 ways: (±x, ±y).
Regions meet where 2ry²·x >= 2rx²·y.`;
  }
  g2dPaint(r, (ctx, CS) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath();
    if (isCircle) ctx.arc(g2dCtr(C.cx, CS), g2dCtr(C.cy, CS), C.r * CS, 0, Math.PI * 2);
    else ctx.ellipse(g2dCtr(C.cx, CS), g2dCtr(C.cy, CS), C.rx * CS, C.ry * CS, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.fillRect(g2dCtr(C.cx, CS) - 2, g2dCtr(C.cy, CS) - 2, 4, 4);
  });
  g2dEl('g2d-out').innerHTML = `
    <div class="g2d-legendrow"><span class="g2d-sw" style="background:#ffd700"></span>${isCircle ? 'computed octant' : 'region 1'}
      ${isCircle ? '' : '<span class="g2d-sw" style="background:#c896ff"></span>region 2'}
      <span class="g2d-sw" style="background:#00d4ff"></span>mirrored by symmetry <span class="g2d-sw dashed"></span>ideal shape</div>
    <div class="g2d-two">
      <div class="card proto-card"><div class="section-title">Worked example: midpoint ${isCircle ? 'circle' : 'ellipse'}</div><pre class="g3-pre">${math}</pre></div>
      <div><div class="g3-cap">Decision table</div>${tableHTML}</div>
    </div>`;
}

// ── Demo: scanline polygon fill ──────────────────────────────
function g2dBuildPoly() {
  const P = g2d.poly;
  return `
    <div class="g2d-controls">
      ${g2dSeg('poly.preset', [['triangle', 'Triangle'], ['star', 'Star (concave)'], ['arrow', 'Arrow'], ['lshape', 'L shape'], ['custom', 'Draw my own']], P.preset)}
      <button type="button" class="btn btn-ghost btn-sm" data-g2act="polyClear">Clear points</button>
    </div>
    <div class="g2d-slider"><label for="g2d-scan">Scanline y = <b data-g2for="poly.scanY">${P.scanY}</b> (rows above it are filled)</label>
      <input id="g2d-scan" type="range" class="form-range" data-g2="poly.scanY" min="0" max="${G2D_GH}" step="1" value="${P.scanY}"></div>
    <p class="proto-note">In "Draw my own" mode, click the grid to add vertices (at least 3). Concave shapes work because we fill between pairs of crossings (even-odd rule).</p>
    ${g2dCanvasHTML()}
    <div id="g2d-out"></div>`;
}
function g2dUpdatePoly() {
  const P = g2d.poly, pts = P.pts, r = g2dRaster();
  if (pts.length >= 3) GFX2D.fillPolygon(r, pts, G2D_COL.cyan, P.scanY);
  if (pts.length >= 2) GFX2D.drawPolygon(r, pts, G2D_COL.white);
  pts.forEach(p => GFX2D.setPx(r, p[0], p[1], G2D_COL.gold));
  g2dPaint(r, (ctx, CS) => {
    ctx.strokeStyle = '#ff9f43'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, P.scanY * CS); ctx.lineTo(G2D_GW * CS, P.scanY * CS); ctx.stroke();
    ctx.fillStyle = '#04060e'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
    pts.forEach((p, i) => ctx.fillText(String(i + 1), g2dCtr(p[0], CS), g2dCtr(p[1], CS) + 4));
  });
  const out = g2dEl('g2d-out');
  if (pts.length < 3) { out.innerHTML = '<p class="proto-note">Add at least 3 vertices to fill.</p>'; return; }
  const edges = GFX2D.edgeTable(pts), rows = GFX2D.scanlineRows(pts), row = rows.find(q => q.y === P.scanY - 1);
  out.innerHTML = `
    <div class="g2d-two">
      <div class="card proto-card"><div class="section-title">Worked example: scanline y = ${P.scanY - 1}</div>
        <pre class="g3-pre">Pixel centres sit at y + 0.5. For this row, centre line y = ${P.scanY > 0 ? P.scanY - 0.5 : '-'}
${row
  ? `Edges crossing it give x = ${row.xs.map(v => g2dN(v)).join(', ')}
Sorted pairs are the inside spans:
${row.spans.map(s => `  fill x = ${s[0]} .. ${s[1]}   (${s[1] - s[0] + 1} pixels)`).join('\n') || '  (no pixels)'}`
  : 'No edge crosses this row.'}

Algorithm: for each row from y_min to y_max
 1. find x where each active edge crosses the row centre
 2. sort the x values
 3. fill pixels between pairs (even-odd rule)</pre></div>
      <div><div class="g3-cap">Edge table (horizontal edges are skipped)</div>
        ${g2dTable(['y_min', 'y_max', 'x at y_min', '1/slope'], edges.map(e => [e.ymin, e.ymax, e.xAtYmin, g2dN(e.invSlope, 3)]), 'scroll')}</div>
    </div>`;
}

// ── Demo: flood fill ─────────────────────────────────────────
function g2dFloodReset() {
  g2dStop();
  const r = g2dRaster(), F = g2d.flood, W = G2D_COL.white;
  if (F.preset === 'house') {
    GFX2D.drawPolygon(r, [[10, 12], [30, 12], [30, 22], [10, 22]], W);
    GFX2D.drawPolygon(r, [[10, 12], [20, 3], [30, 12]], W);
  } else if (F.preset === 'diamond') {
    GFX2D.drawPolygon(r, [[20, 2], [30, 12], [20, 22], [10, 12]], W);        // pure 45° walls: touch only at corners
  } else {
    GFX2D.drawCircle(r, 20, 12, 10, W);
    GFX2D.drawEllipse(r, 20, 12, 5, 3, W);
  }
  F.raster = r; F.filled = 0; F.last = null;
}
function g2dBuildFlood() {
  const F = g2d.flood;
  if (!F.raster) g2dFloodReset();
  return `
    <div class="g2d-controls">
      ${g2dSeg('flood.preset', [['house', 'House'], ['diamond', 'Diamond (diagonal walls)'], ['circle', 'Circle + ellipse']], F.preset)}
      ${g2dSeg('flood.conn', [[4, '4-connected'], [8, '8-connected']], F.conn)}
      <label class="g2d-field">fill colour<input type="color" class="g2d-color" data-g2="flood.color" value="${F.color}"></label>
      <label class="g3-check"><input type="checkbox" data-g2="flood.animate" ${F.animate ? 'checked' : ''}> Animate</label>
      <button type="button" class="btn btn-ghost btn-sm" data-g2act="floodReset">Reset</button>
    </div>
    <p class="proto-note">Click inside a shape to flood it. Try the Diamond with 4-connected, then Reset and use 8-connected: the fill leaks through the diagonal walls.</p>
    ${g2dCanvasHTML()}
    <div id="g2d-out"></div>`;
}
function g2dUpdateFlood() {
  const F = g2d.flood;
  g2dPaint(F.raster);
  g2dEl('g2d-out').innerHTML = `
    <div class="g2d-two">
      <div class="card proto-card"><div class="section-title">Worked example</div>
        <pre class="g3-pre">${F.last ? `Seed (${F.last[0]}, ${F.last[1]}), ${F.conn}-connected: ${F.filled} pixels filled` : 'Click a pixel to choose the seed.'}

push seed on a stack
while the stack is not empty:
  pop (x, y)
  if colour(x, y) is the target colour:
     set it to the new colour
     push its neighbours
       4-connected: left, right, up, down
       8-connected: also the 4 diagonals

Why the diamond leaks: its walls are diagonal, so two wall
pixels touch only at a corner. A 4-connected fill cannot step
between them. An 8-connected fill can, and escapes.</pre></div>
      <div class="card proto-card"><div class="section-title">Flood fill vs scanline fill</div>
        <p>Scanline fill (previous tab) fills a shape from its <b>geometry</b> (vertices). Flood fill fills from the <b>pixels</b> already on screen, so it works on any drawn region, but needs a closed boundary and a seed point.</p></div>
    </div>`;
}

// ── Demo: colour models ──────────────────────────────────────
function g2dBuildColor() {
  const C = g2d.color;
  return `
    <div class="g2d-colorrow">
      <div>
        <div class="g3-cap">Saturation (→) and value (↑) at the current hue. Click to pick.</div>
        <canvas id="g2d-sv" class="g2d-sv" width="200" height="200" aria-label="Saturation and value picker"></canvas>
        <div class="g3-cap" style="margin-top:8px">Hue 0–360°. Click to pick.</div>
        <canvas id="g2d-hue" class="g2d-hue" width="360" height="22" aria-label="Hue strip"></canvas>
      </div>
      <div class="g2d-sliders">
        ${['r', 'g', 'b'].map(k => `<div class="g3-ctl"><label for="g2d-${k}">${k.toUpperCase()}: <b data-g2for="color.${k}">${C[k]}</b></label>
          <input id="g2d-${k}" type="range" class="form-range" data-g2="color.${k}" min="0" max="255" value="${C[k]}"></div>`).join('')}
        <div class="g2d-swatch" id="g2d-swatch"></div>
      </div>
    </div>
    <div id="g2d-out"></div>`;
}
function g2dUpdateColor() {
  const C = g2d.color, hsv = GFX2D.rgb2hsv(C.r, C.g, C.b), cmyk = GFX2D.rgb2cmyk(C.r, C.g, C.b);
  g2dEl('g2d-swatch').style.background = `rgb(${C.r},${C.g},${C.b})`;
  g2dEl('g2d-swatch').textContent = g2dHex(C.r, C.g, C.b);

  // Hue strip + SV square, each pixel computed with our own hsv2rgb
  const hue = g2dEl('g2d-hue').getContext('2d');
  for (let x = 0; x < 360; x++) { const [r, g, b] = GFX2D.hsv2rgb(x, 1, 1); hue.fillStyle = `rgb(${r},${g},${b})`; hue.fillRect(x, 0, 1, 22); }
  hue.fillStyle = '#fff'; hue.fillRect(Math.round(hsv.h) - 1, 0, 3, 22);
  const sv = g2dEl('g2d-sv').getContext('2d'), img = new ImageData(200, 200);
  for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) {
    const [r, g, b] = GFX2D.hsv2rgb(hsv.h, x / 199, 1 - y / 199), i = (y * 200 + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  sv.putImageData(img, 0, 0);
  const mx = Math.round(hsv.s * 199), my = Math.round((1 - hsv.v) * 199);
  sv.strokeStyle = '#fff'; sv.lineWidth = 2; sv.beginPath(); sv.arc(mx, my, 6, 0, Math.PI * 2); sv.stroke();

  g2dEl('g2d-out').innerHTML = `
    <div class="g2d-two">
      <div class="card proto-card"><div class="section-title">RGB → HSV (worked)</div>
        <pre class="g3-pre">R' = ${C.r}/255 = ${g2dN(hsv.r, 3)}   G' = ${C.g}/255 = ${g2dN(hsv.g, 3)}   B' = ${C.b}/255 = ${g2dN(hsv.b, 3)}
max = ${g2dN(hsv.max, 3)}   min = ${g2dN(hsv.min, 3)}   Δ = max − min = ${g2dN(hsv.delta, 3)}
${hsv.hCase}
H = ${g2dN(hsv.h, 1)}°
S = Δ / max = ${g2dN(hsv.s, 3)}  (${g2dN(hsv.s * 100, 1)}%)
V = max     = ${g2dN(hsv.v, 3)}  (${g2dN(hsv.v * 100, 1)}%)</pre></div>
      <div class="card proto-card"><div class="section-title">RGB → CMYK (worked)</div>
        <pre class="g3-pre">K = 1 − max(R', G', B') = ${g2dN(cmyk.k, 3)}
C = (1 − R' − K) / (1 − K) = ${g2dN(cmyk.c, 3)}
M = (1 − G' − K) / (1 − K) = ${g2dN(cmyk.m, 3)}
Y = (1 − B' − K) / (1 − K) = ${g2dN(cmyk.y, 3)}

Back again: R = 255 × (1 − C) × (1 − K) = ${GFX2D.cmyk2rgb(cmyk.c, cmyk.m, cmyk.y, cmyk.k)[0]}</pre></div>
    </div>
    ${g2dTable(['Model', 'Values', 'Type', 'Used for'], [
      ['RGB', `${C.r}, ${C.g}, ${C.b}`, 'Additive (light adds up)', 'Screens, this canvas'],
      ['HSV', `${g2dN(hsv.h, 0)}°, ${g2dN(hsv.s * 100, 0)}%, ${g2dN(hsv.v * 100, 0)}%`, 'Perceptual', 'Colour pickers, easy "make it lighter"'],
      ['CMYK', `${g2dN(cmyk.c * 100, 0)}, ${g2dN(cmyk.m * 100, 0)}, ${g2dN(cmyk.y * 100, 0)}, ${g2dN(cmyk.k * 100, 0)} %`, 'Subtractive (ink absorbs light)', 'Printing']])}`;
}

// ── Demo: raster vs vector ───────────────────────────────────
function g2dRocketRaster() {
  if (g2d.rocketCanvas) return g2d.rocketCanvas;
  const r = GFX2D.createRaster(64, 64, GFX2D.pack(4, 6, 14)), P = GFX2D.pack;
  GFX2D.fillPolygon(r, [[23, 44], [23, 56], [15, 56]], P(235, 64, 82));
  GFX2D.fillPolygon(r, [[41, 44], [41, 56], [49, 56]], P(235, 64, 82));
  GFX2D.fillPolygon(r, [[28, 52], [36, 52], [32, 62]], P(255, 159, 67));
  GFX2D.fillEllipse(r, 32, 34, 9, 18, P(215, 225, 240));
  GFX2D.fillPolygon(r, [[24, 22], [40, 22], [32, 6]], P(235, 64, 82));
  GFX2D.fillCircle(r, 32, 30, 4, P(0, 212, 255));
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  c.getContext('2d').putImageData(new ImageData(r.data, 64, 64), 0, 0);
  return (g2d.rocketCanvas = c);
}
function g2dBuildRV() {
  return `
    <div class="g2d-slider"><label for="g2d-zoom">Zoom: <b data-g2for="rv.zoom">${g2d.rv.zoom}</b>×</label>
      <input id="g2d-zoom" type="range" class="form-range" data-g2="rv.zoom" min="1" max="16" step="1" value="${g2d.rv.zoom}"></div>
    <div class="g2d-two g2d-rv">
      <div><div class="g3-cap">Raster: a 64 × 64 grid of pixels</div><canvas id="g2d-rast" class="g2d-rv-canvas" width="256" height="256"></canvas></div>
      <div><div class="g3-cap">Vector: shapes stored as geometry</div><canvas id="g2d-vect" class="g2d-rv-canvas" width="256" height="256"></canvas></div>
    </div>
    <div id="g2d-out"></div>`;
}
function g2dUpdateRV() {
  const z = g2d.rv.zoom, view = 64 / z, fx = 32, fy = 22;
  const sx = Math.max(0, Math.min(64 - view, fx - view / 2)), sy = Math.max(0, Math.min(64 - view, fy - view / 2)), k = 256 / view;
  const a = g2dEl('g2d-rast').getContext('2d');
  a.fillStyle = '#04060e'; a.fillRect(0, 0, 256, 256); a.imageSmoothingEnabled = false;
  a.drawImage(g2dRocketRaster(), sx, sy, view, view, 0, 0, 256, 256);

  const v = g2dEl('g2d-vect').getContext('2d');
  v.setTransform(1, 0, 0, 1, 0, 0); v.fillStyle = '#04060e'; v.fillRect(0, 0, 256, 256);
  v.setTransform(k, 0, 0, k, -sx * k, -sy * k);
  const poly = (pts, col) => { v.fillStyle = col; v.beginPath(); pts.forEach((p, i) => (i ? v.lineTo(p[0], p[1]) : v.moveTo(p[0], p[1]))); v.closePath(); v.fill(); };
  poly([[23, 44], [23, 56], [15, 56]], '#eb4052'); poly([[41, 44], [41, 56], [49, 56]], '#eb4052'); poly([[28, 52], [36, 52], [32, 62]], '#ff9f43');
  v.fillStyle = '#d7e1f0'; v.beginPath(); v.ellipse(32, 34, 9, 18, 0, 0, Math.PI * 2); v.fill();
  poly([[24, 22], [40, 22], [32, 6]], '#eb4052');
  v.fillStyle = '#00d4ff'; v.beginPath(); v.arc(32, 30, 4, 0, Math.PI * 2); v.fill();
  v.setTransform(1, 0, 0, 1, 0, 0);

  g2dEl('g2d-out').innerHTML = `
    <p class="proto-note">At ${z}× zoom one raster pixel covers ${g2dN(k, 1)} screen pixels, so edges become blocks. The vector version is redrawn from its shapes at the new size, so edges stay sharp.</p>
    ${g2dTable(['', 'Raster (bitmap)', 'Vector (shapes)'], [
      ['Stored as', 'Grid of pixel colours', 'Points, lines, curves, fills'],
      ['Scaling up', 'Blocky or blurry', 'Sharp at any size'],
      ['File size grows with', 'Number of pixels', 'Number of shapes'],
      ['Good for', 'Photos, textures, this app\'s starfield', 'Icons, logos, charts, fonts'],
      ['In this project', 'Orbit map, pixel grids (our own algorithms)', 'Chart.js charts, the ideal-line overlays']])}`;
}

// ── Open a demo, refresh, tab wiring ─────────────────────────
const G2D_BUILD = { line: g2dBuildLine, circle: g2dBuildCircle, poly: g2dBuildPoly, flood: g2dBuildFlood, color: g2dBuildColor, rv: g2dBuildRV };
const G2D_UPDATE = { line: g2dUpdateLine, circle: g2dUpdateCircle, poly: g2dUpdatePoly, flood: g2dUpdateFlood, color: g2dUpdateColor, rv: g2dUpdateRV };

function g2dOpen(id) {
  g2dStop();
  g2d.demo = id;
  document.querySelectorAll('#g2d-wrap [data-g2demo]').forEach(b => { const on = b.dataset.g2demo === id; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  g2dEl('g2d-root').innerHTML = G2D_BUILD[id]();
  G2D_UPDATE[id]();
}
function g2dRefresh() { G2D_UPDATE[g2d.demo](); }

function g2dTab() {
  return `<div id="g2d-wrap">
    <div class="proto-tabs g2d-nav" role="group" aria-label="2D algorithm demos">
      ${G2D_DEMOS.map(d => `<button type="button" class="filter-tab" data-g2demo="${d.id}" aria-pressed="false">${d.label}</button>`).join('')}
    </div>
    <div id="g2d-root"></div>
  </div>`;
}

function g2dSetPath(path, val) {
  const [a, b] = path.split('.');
  if (a === 'color') g2d.color[b] = Math.max(0, Math.min(255, Math.round(val)));
  else g2d[a][b] = (typeof val === 'number' && G2D_RANGE[b]) ? g2dClamp(val, b) : val;
}

function g2dAct(act, arg) {
  if (act === 'save') {
    const c = g2dEl('g2d-canvas'); if (!c) return;
    const name = `a3-${g2d.demo}.png`;
    c.toBlob(b => { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); });
    if (typeof showToast === 'function') showToast(`Saved ${name}`, 'success');
  } else if (act === 'linePreset') {
    const p = G2D_LINE_PRESETS[arg]; Object.assign(g2d.line, { x0: p[0], y0: p[1], x1: p[2], y1: p[3] }); g2dOpen('line');
  } else if (act === 'polyClear') {
    g2d.poly.preset = 'custom'; g2d.poly.pts = []; g2d.poly.scanY = G2D_GH; g2dOpen('poly');
  } else if (act === 'floodReset') { g2dFloodReset(); g2dRefresh(); }
}

function g2dGridClick(x, y) {
  x = Math.max(0, Math.min(G2D_GW - 1, x)); y = Math.max(0, Math.min(G2D_GH - 1, y));
  if (g2d.demo === 'line') {
    g2d.lineClick = !g2d.lineClick;
    if (g2d.lineClick) { g2d.line.x0 = x; g2d.line.y0 = y; g2d.line.x1 = x; g2d.line.y1 = y; }
    else { g2d.line.x1 = x; g2d.line.y1 = y; }
    g2dOpen('line');
  } else if (g2d.demo === 'circle') {
    g2d.circle.cx = x; g2d.circle.cy = y; g2dOpen('circle');
  } else if (g2d.demo === 'poly' && g2d.poly.preset === 'custom') {
    g2d.poly.pts.push([x, y]); g2dRefresh();
  } else if (g2d.demo === 'flood') {
    const F = g2d.flood; g2dStop();
    const clone = GFX2D.createRaster(G2D_GW, G2D_GH, G2D_BG); clone.u32.set(F.raster.u32);
    const colour = g2dHexToPack(F.color), order = GFX2D.floodFill(clone, x, y, colour, F.conn);
    F.last = [x, y]; F.filled = order.length;
    if (!F.animate || order.length < 30) { order.forEach(p => GFX2D.setPx(F.raster, p[0], p[1], colour)); g2dRefresh(); return; }
    let i = 0;
    F.timer = setInterval(() => {
      for (let n = 0; n < 12 && i < order.length; n++, i++) GFX2D.setPx(F.raster, order[i][0], order[i][1], colour);
      g2dPaint(F.raster);
      if (i >= order.length) { g2dStop(); g2dRefresh(); }
    }, 16);
  }
}

function g2dAfterRender() {
  const wrap = g2dEl('g2d-wrap'); if (!wrap) return;
  g2dOpen(g2d.demo);

  wrap.onclick = e => {
    const t = e.target;
    const demo = t.closest('[data-g2demo]'); if (demo) { g2dOpen(demo.dataset.g2demo); return; }
    const set = t.closest('[data-g2set]');
    if (set) {
      const [path, ...rest] = set.dataset.g2set.split(':'), raw = rest.join(':');
      const [a, b] = path.split('.');
      const wasCustom = g2d.poly.preset === 'custom';
      g2dSetPath(path, (b === 'conn') ? Number(raw) : raw);
      if (a === 'poly' && b === 'preset') {
        if (raw !== 'custom') g2d.poly.pts = G2D_POLYS[raw].map(p => p.slice());
        else if (!wasCustom) g2d.poly.pts = [];
        g2d.poly.scanY = G2D_GH;
      }
      if (a === 'flood' && (b === 'preset')) g2dFloodReset();
      g2dOpen(g2d.demo);                       // rebuild controls so the active button highlight updates
      return;
    }
    const act = t.closest('[data-g2act]'); if (act) { g2dAct(act.dataset.g2act, act.dataset.arg); return; }
    if (t.id === 'g2d-canvas') {
      const rc = t.getBoundingClientRect();
      g2dGridClick(Math.floor(((e.clientX - rc.left) / rc.width) * G2D_GW), Math.floor(((e.clientY - rc.top) / rc.height) * G2D_GH));
    } else if (t.id === 'g2d-sv' || t.id === 'g2d-hue') {
      const rc = t.getBoundingClientRect(), fx = (e.clientX - rc.left) / rc.width, fy = (e.clientY - rc.top) / rc.height;
      const cur = GFX2D.rgb2hsv(g2d.color.r, g2d.color.g, g2d.color.b);
      const rgb = t.id === 'g2d-hue' ? GFX2D.hsv2rgb(fx * 359, cur.s || 1, cur.v || 1) : GFX2D.hsv2rgb(cur.h, Math.max(0, Math.min(1, fx)), Math.max(0, Math.min(1, 1 - fy)));
      Object.assign(g2d.color, { r: rgb[0], g: rgb[1], b: rgb[2] });
      g2dOpen('color');
    }
  };

  wrap.onpointermove = e => {
    if (e.target.id !== 'g2d-canvas') return;
    const rc = e.target.getBoundingClientRect(), h = g2dEl('g2d-hover'); if (!h) return;
    const x = Math.floor(((e.clientX - rc.left) / rc.width) * G2D_GW), y = Math.floor(((e.clientY - rc.top) / rc.height) * G2D_GH);
    h.textContent = `pixel (${x}, ${y})`;
  };

  const onValue = e => {
    const t = e.target, path = t.dataset && t.dataset.g2; if (!path) return;
    const [a, b] = path.split('.');
    if (t.type === 'checkbox') { g2d[a][b] = t.checked; return; }
    if (t.type === 'color') { g2d[a][b] = t.value; return; }
    const v = Number(t.value); if (!Number.isFinite(v)) return;
    g2dSetPath(path, Math.round(v));
    if (t.type === 'number') t.value = a === 'color' ? g2d.color[b] : g2d[a][b];
    const lab = document.querySelector(`[data-g2for="${path}"]`); if (lab) lab.textContent = g2d[a][b];
    g2dRefresh();
  };
  wrap.oninput = e => { if (e.target.type === 'range') onValue(e); };
  wrap.onchange = e => { if (e.target.type !== 'range') onValue(e); };
}