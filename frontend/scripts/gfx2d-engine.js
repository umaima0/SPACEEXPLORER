// ============================================================
// SpaceExplorer 2.0 — Module A3: 2D Graphics Engine
// Raster algorithms written by hand (no canvas path drawing):
//   DDA and Bresenham lines, midpoint circle and ellipse,
//   scanline polygon fill, flood fill, RGB / HSV / CMYK maths.
//
// Coordinates: pixel (0,0) is the TOP-LEFT corner, x grows right,
// y grows DOWN (screen convention).
// ============================================================

const GFX2D = (() => {
  'use strict';

  // ── Raster = a pixel array we own ───────────────────────────
  // Colours are packed into one 32-bit number: 0xAABBGGRR (little-endian RGBA).
  const pack = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const unpack = c => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const css = c => { const [r, g, b] = unpack(c); return `rgb(${r},${g},${b})`; };

  function createRaster(w, h, bg = pack(0, 0, 0)) {
    const data = new Uint8ClampedArray(w * h * 4);
    const u32 = new Uint32Array(data.buffer);
    u32.fill(bg);
    return { w, h, data, u32, bg };
  }
  const inside = (r, x, y) => x >= 0 && y >= 0 && x < r.w && y < r.h;
  function setPx(r, x, y, c) { if (inside(r, x, y)) r.u32[y * r.w + x] = c; }
  function getPx(r, x, y) { return inside(r, x, y) ? r.u32[y * r.w + x] : -1; }
  function clear(r, c = r.bg) { r.u32.fill(c); }

  // ── 1. DDA line ─────────────────────────────────────────────
  // Step along the longer axis by 1, add a fixed fraction on the other axis, then round.
  // Returns every step so a worked example can be shown.
  function lineDDA(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const xinc = steps ? dx / steps : 0, yinc = steps ? dy / steps : 0;
    const out = [];
    let x = x0, y = y0;
    for (let i = 0; i <= steps; i++) {
      out.push({ i, fx: x, fy: y, x: Math.round(x), y: Math.round(y) });
      x += xinc; y += yinc;
    }
    return out;
  }

  // ── 2. Bresenham line (integers only, all eight octants) ─────
  // p is the decision parameter. p < 0: keep the minor coordinate. p >= 0: step it too.
  //   p0 = 2*minor - major ;  p += 2*minor (stay)  or  p += 2*minor - 2*major (step)
  function lineBresenham(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x1 >= x0 ? 1 : -1, sy = y1 >= y0 ? 1 : -1;
    const steep = dy > dx;
    const major = steep ? dy : dx, minor = steep ? dx : dy;
    let p = 2 * minor - major, x = x0, y = y0;
    const out = [];
    for (let k = 0; k <= major; k++) {
      const last = k === major;
      const stepMinor = !last && p >= 0;
      out.push({ k, p: last ? null : p, x, y, step: last ? 'end' : stepMinor ? 'diagonal' : 'straight' });
      if (last) break;
      if (stepMinor) { if (steep) x += sx; else y += sy; p += 2 * minor - 2 * major; }
      else p += 2 * minor;
      if (steep) y += sy; else x += sx;
    }
    return out;
  }

  function drawLine(r, x0, y0, x1, y1, c) {
    for (const p of lineBresenham(x0, y0, x1, y1)) setPx(r, p.x, p.y, c);
  }

  // ── 3. Midpoint circle ──────────────────────────────────────
  // First octant only (x from 0 to y); the other seven come from symmetry.
  //   p0 = 1 - r ; p < 0: p += 2x + 3 ; else y--, p += 2(x - y) + 5
  function circleSteps(radius) {
    const out = [];
    let x = 0, y = radius, p = 1 - radius, k = 0;
    while (x <= y) {
      out.push({ k, x, y, p });
      if (p < 0) p += 2 * x + 3;
      else { p += 2 * (x - y) + 5; y--; }
      x++; k++;
    }
    return out;
  }
  // Mirror one octant point into all 8 positions around the centre.
  function circleSym(cx, cy, x, y) {
    return [[cx + x, cy + y], [cx - x, cy + y], [cx + x, cy - y], [cx - x, cy - y],
            [cx + y, cy + x], [cx - y, cy + x], [cx + y, cy - x], [cx - y, cy - x]];
  }
  function drawCircle(r, cx, cy, radius, c) {
    for (const s of circleSteps(radius)) for (const q of circleSym(cx, cy, s.x, s.y)) setPx(r, q[0], q[1], c);
  }

  // ── 4. Midpoint ellipse (two regions) ───────────────────────
  // Region 1: slope magnitude < 1 (step x). Region 2: slope magnitude >= 1 (step y).
  // Returns quadrant points (x, y >= 0), each tagged with its region and decision value.
  function ellipseSteps(rx, ry) {
    const out = [], rx2 = rx * rx, ry2 = ry * ry;
    let x = 0, y = ry, k = 0;
    let dx = 2 * ry2 * x, dy = 2 * rx2 * y;
    let p = ry2 - rx2 * ry + 0.25 * rx2;
    while (dx < dy) {                                   // region 1
      out.push({ k: k++, region: 1, x, y, p });
      x++; dx += 2 * ry2;
      if (p < 0) p += dx + ry2;
      else { y--; dy -= 2 * rx2; p += dx - dy + ry2; }
    }
    p = ry2 * (x + 0.5) * (x + 0.5) + rx2 * (y - 1) * (y - 1) - rx2 * ry2;
    while (y >= 0) {                                    // region 2
      out.push({ k: k++, region: 2, x, y, p });
      y--; dy -= 2 * rx2;
      if (p > 0) p += rx2 - dy;
      else { x++; dx += 2 * ry2; p += dx - dy + rx2; }
    }
    return out;
  }
  const ellipseSym = (cx, cy, x, y) => [[cx + x, cy + y], [cx - x, cy + y], [cx + x, cy - y], [cx - x, cy - y]];
  function drawEllipse(r, cx, cy, rx, ry, c) {
    for (const s of ellipseSteps(rx, ry)) for (const q of ellipseSym(cx, cy, s.x, s.y)) setPx(r, q[0], q[1], c);
  }

  // ── 5. Filled circle / ellipse by scanlines ─────────────────
  // For each row we only need the half-width, then fill one horizontal span.
  function fillCircle(r, cx, cy, radius, c) {
    const half = new Array(radius + 1).fill(0);
    for (const s of circleSteps(radius)) { half[s.y] = Math.max(half[s.y], s.x); half[s.x] = Math.max(half[s.x], s.y); }
    for (let dy = 0; dy <= radius; dy++) {
      for (const yy of dy === 0 ? [cy] : [cy - dy, cy + dy]) {
        for (let x = cx - half[dy]; x <= cx + half[dy]; x++) setPx(r, x, yy, c);
      }
    }
  }
  function fillEllipse(r, cx, cy, rx, ry, c) {
    const half = new Array(ry + 1).fill(0);
    for (const s of ellipseSteps(rx, ry)) half[s.y] = Math.max(half[s.y], s.x);
    for (let dy = 0; dy <= ry; dy++) {
      for (const yy of dy === 0 ? [cy] : [cy - dy, cy + dy]) {
        for (let x = cx - half[dy]; x <= cx + half[dy]; x++) setPx(r, x, yy, c);
      }
    }
  }

  // ── 6. Scanline polygon fill (even-odd rule) ────────────────
  // A pixel's centre is (x+0.5, y+0.5). For each row, find where the polygon edges cross
  // the row's centre line, sort them, and fill between pairs.
  function edgeTable(poly) {
    const edges = [];
    for (let i = 0; i < poly.length; i++) {
      const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
      if (y0 === y1) continue;                          // horizontal edges never cross a scanline
      const lo = y0 < y1 ? [x0, y0] : [x1, y1], hi = y0 < y1 ? [x1, y1] : [x0, y0];
      edges.push({ ymin: lo[1], ymax: hi[1], xAtYmin: lo[0], invSlope: (hi[0] - lo[0]) / (hi[1] - lo[1]) });
    }
    return edges;
  }
  function scanlineRows(poly) {
    const edges = edgeTable(poly), rows = [];
    if (!edges.length) return rows;
    const ymin = Math.min(...edges.map(e => e.ymin)), ymax = Math.max(...edges.map(e => e.ymax));
    for (let y = ymin; y < ymax; y++) {
      const yc = y + 0.5, xs = [];
      for (const e of edges) if (yc >= e.ymin && yc < e.ymax) xs.push(e.xAtYmin + (yc - e.ymin) * e.invSlope);
      xs.sort((a, b) => a - b);
      const spans = [];
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.ceil(xs[i] - 0.5), b = Math.ceil(xs[i + 1] - 0.5) - 1;   // pixel centres inside [xa, xb)
        if (b >= a) spans.push([a, b]);
      }
      rows.push({ y, xs, spans });
    }
    return rows;
  }
  function fillPolygon(r, poly, c, upToY = Infinity) {
    for (const row of scanlineRows(poly)) {
      if (row.y >= upToY) break;
      for (const [a, b] of row.spans) for (let x = a; x <= b; x++) setPx(r, x, row.y, c);
    }
  }
  function drawPolygon(r, poly, c) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      drawLine(r, a[0], a[1], b[0], b[1], c);
    }
  }

  // ── 7. Flood fill (stack based, 4- or 8-connected) ──────────
  // Replaces every pixel that has the seed pixel's colour and is reachable from the seed.
  // Returns the order in which pixels were filled (for animation).
  function floodFill(r, sx, sy, newColor, conn = 4) {
    const target = getPx(r, sx, sy), order = [];
    if (target === -1 || target === newColor) return order;
    const stack = [[sx, sy]];
    const nb = conn === 8
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (getPx(r, x, y) !== target) continue;
      setPx(r, x, y, newColor);
      order.push([x, y]);
      for (const [dx, dy] of nb) {
        const nx = x + dx, ny = y + dy;
        if (getPx(r, nx, ny) === target) stack.push([nx, ny]);
      }
    }
    return order;
  }

  // ── 8. Colour models ────────────────────────────────────────
  // Every function returns the intermediate numbers too, so the worked example can show them.
  function rgb2hsv(R, G, B) {
    const r = R / 255, g = G / 255, b = B / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, hCase = 'Δ = 0, so the colour is grey and H = 0';
    if (d !== 0) {
      if (max === r) { h = 60 * (((g - b) / d) % 6); hCase = 'max is R: H = 60 × ((G − B) / Δ mod 6)'; }
      else if (max === g) { h = 60 * ((b - r) / d + 2); hCase = 'max is G: H = 60 × ((B − R) / Δ + 2)'; }
      else { h = 60 * ((r - g) / d + 4); hCase = 'max is B: H = 60 × ((R − G) / Δ + 4)'; }
      if (h < 0) h += 360;
    }
    return { r, g, b, max, min, delta: d, hCase, h, s: max === 0 ? 0 : d / max, v: max };
  }
  function hsv2rgb(h, s, v) {
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    const sector = Math.floor((((h % 360) + 360) % 360) / 60);
    const t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][sector];
    return [Math.round((t[0] + m) * 255), Math.round((t[1] + m) * 255), Math.round((t[2] + m) * 255)];
  }
  function rgb2cmyk(R, G, B) {
    const r = R / 255, g = G / 255, b = B / 255, k = 1 - Math.max(r, g, b);
    if (k >= 1) return { k: 1, c: 0, m: 0, y: 0 };
    return { k, c: (1 - r - k) / (1 - k), m: (1 - g - k) / (1 - k), y: (1 - b - k) / (1 - k) };
  }
  function cmyk2rgb(c, m, y, k) {
    return [Math.round(255 * (1 - c) * (1 - k)), Math.round(255 * (1 - m) * (1 - k)), Math.round(255 * (1 - y) * (1 - k))];
  }

  return {
    pack, unpack, css, createRaster, setPx, getPx, clear, inside,
    lineDDA, lineBresenham, drawLine,
    circleSteps, circleSym, drawCircle, ellipseSteps, ellipseSym, drawEllipse, fillCircle, fillEllipse,
    edgeTable, scanlineRows, fillPolygon, drawPolygon, floodFill,
    rgb2hsv, hsv2rgb, rgb2cmyk, cmyk2rgb
  };
})();

if (typeof module !== 'undefined') module.exports = GFX2D;   // lets the engine be tested in Node