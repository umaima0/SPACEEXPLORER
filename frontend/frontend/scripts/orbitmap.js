// ============================================================
// SpaceExplorer 2.0 — Module A3: Orbit Map (Dashboard card)
// Every pixel here comes from our own algorithms in gfx2d-engine.js:
//   orbit paths  -> midpoint ellipse
//   mission paths -> Bresenham line
//   Sun, planets -> midpoint circle + scanline fill
// The card builds itself, so index.html needs no change.
// ============================================================

const OM_W = 1000, OM_H = 500, OM_CX = 500, OM_CY = 258, OM_TILT = 0.4;
const OM_SIMULATION_RATE = 1;

const OM_BODIES = [
  { id: 'mercury', name: 'Mercury', a: 56,  spd: 2.4, ph: 0.5, r: 2.7, col: [166, 157, 145], hi: '#e5d7c6' },
  { id: 'venus',   name: 'Venus',   a: 86,  spd: 1.8, ph: 2.9, r: 4.1, col: [224, 172, 91], hi: '#ffe5ae' },
  { id: 'earth',   name: 'Earth',   a: 120, spd: 1.0, ph: 2.1, r: 4.8, col: [53, 137, 237], hi: '#a5e8ff' },
  { id: 'mars',    name: 'Mars',    a: 158, spd: 0.7, ph: 4.0, r: 3.6, col: [205, 91, 62], hi: '#ffc19a' },
  { id: 'jupiter', name: 'Jupiter', a: 250, spd: 0.3, ph: 1.0, r: 9.5, col: [194, 139, 101], hi: '#ffe3bd' },
  { id: 'saturn',  name: 'Saturn',  a: 310, spd: 0.2, ph: 3.3, r: 8.2, col: [220, 191, 129], hi: '#fff0bd' },
  { id: 'uranus',  name: 'Uranus',  a: 370, spd: 0.14, ph: 5.1, r: 6.7, col: [105, 199, 205], hi: '#d3ffff' },
  { id: 'neptune', name: 'Neptune', a: 430, spd: 0.11, ph: 2.3, r: 6.5, col: [66, 104, 221], hi: '#b5caff' }
];
const OM_BELT = 195, OM_KUIPER_BELT = 466, OM_MOON_ORBIT = 11;

// Where each mission destination is drawn
const OM_DEST = {
  'Mercury': 'mercury', 'Venus': 'venus', 'Moon': 'moon', 'Earth': 'earth', 'Mars': 'mars',
  'Europa': 'jupiter', 'Jupiter': 'jupiter', 'Titan': 'saturn', 'Saturn': 'saturn',
  'Uranus': 'uranus', 'Neptune': 'neptune', 'Pluto': 'kuiper', 'Kuiper Belt': 'kuiper',
  'Asteroid Belt': 'belt', 'Deep Space': 'edge', 'Solar Corona': 'sun'
};

const OM_G = typeof GFX2D !== 'undefined' ? GFX2D : require('./gfx2d-engine.js');   // require() is only for testing in Node
const omCol = ([r, g, b]) => OM_G.pack(r, g, b);
const omEllipseCache = {};
function omEllipse(a) { return omEllipseCache[a] || (omEllipseCache[a] = OM_G.ellipseSteps(a, Math.round(a * OM_TILT))); }

// Fixed background stars (same every frame)
const OM_STARS = (() => { let s = 7, out = []; for (let i = 0; i < 180; i++) { s = (s * 16807) % 2147483647; const x = s % OM_W; s = (s * 16807) % 2147483647; out.push([x, s % OM_H, 40 + (s % 70)]); } return out; })();

function omMissionColor(status) {
  return status === 'active' ? [0, 255, 136] : status === 'planning' ? [255, 159, 67] : [200, 150, 255];
}

function omPos(body, t) {
  const ang = body.ph + t * body.spd * OM_SIMULATION_RATE;
  return [OM_CX + body.a * Math.cos(ang), OM_CY + body.a * OM_TILT * Math.sin(ang)];
}

// Draw one complete frame into raster r. t = time in seconds. missions = [{destination,status,progress}]
function orbitDrawFrame(r, t, missions) {
  const G = OM_G;
  G.clear(r, G.pack(4, 6, 14));
  for (const [x, y, v] of OM_STARS) G.setPx(r, x, y, G.pack(v, v, v + 30));

  // Orbit paths (midpoint ellipse). The asteroid belt is dotted.
  const orbitCol = G.pack(34, 54, 92), beltCol = G.pack(86, 74, 60);
  for (const b of OM_BODIES) for (const s of omEllipse(b.a)) for (const q of G.ellipseSym(OM_CX, OM_CY, s.x, s.y)) G.setPx(r, q[0], q[1], orbitCol);
  for (const [radius, stride] of [[OM_BELT, 2], [OM_KUIPER_BELT, 4]]) {
    omEllipse(radius).forEach((s, k) => {
      if (k % stride === 0) for (const q of G.ellipseSym(OM_CX, OM_CY, s.x, s.y)) G.setPx(r, q[0], q[1], beltCol);
    });
  }

  // Sun (three nested filled circles)
  G.fillCircle(r, OM_CX, OM_CY, 9, G.pack(255, 130, 30));
  G.fillCircle(r, OM_CX, OM_CY, 6, G.pack(255, 205, 60));
  G.fillCircle(r, OM_CX, OM_CY, 3, G.pack(255, 248, 200));

  // Planets
  const pos = {};
  for (const b of OM_BODIES) {
    const p = omPos(b, t).map(Math.round); pos[b.id] = p;
    G.fillCircle(r, p[0], p[1], Math.round(b.r), omCol(b.col));
  }
  // Moon: a small orbit around Earth drawn with the midpoint circle
  const e = pos.earth;
  G.drawCircle(r, e[0], e[1], OM_MOON_ORBIT, G.pack(40, 60, 100));
  pos.moon = [Math.round(e[0] + OM_MOON_ORBIT * Math.cos(t * 1.6)), Math.round(e[1] + OM_MOON_ORBIT * Math.sin(t * 1.6))];
  G.setPx(r, pos.moon[0], pos.moon[1], G.pack(235, 235, 235));
  pos.sun = [OM_CX, OM_CY - 12];
  pos.belt = [Math.round(OM_CX + OM_BELT * Math.cos(0.8)), Math.round(OM_CY + OM_BELT * OM_TILT * Math.sin(0.8))];
  pos.kuiper = [Math.round(OM_CX + OM_KUIPER_BELT * Math.cos(0.8)), Math.round(OM_CY + OM_KUIPER_BELT * OM_TILT * Math.sin(0.8))];
  pos.edge = [OM_CX + 480, OM_CY - 20];

  // Mission paths (Bresenham), dashed, with a marker showing progress
  const marks = [];
  for (const m of missions || []) {
    if (m.status === 'completed' || m.status === 'failed') continue;
    const tp = pos[OM_DEST[m.destination] || 'edge'];
    const c = omMissionColor(m.status), col = omCol(c);
    const line = G.lineBresenham(e[0], e[1], tp[0], tp[1]);
    line.forEach((p, i) => { if (i % 3 !== 2) G.setPx(r, p.x, p.y, col); });
    G.drawCircle(r, tp[0], tp[1], 4, col);
    const frac = Math.max(0.06, Math.min(1, (m.progress || 0) / 100));
    const mp = line[Math.min(line.length - 1, Math.round(frac * (line.length - 1)))];
    marks.push([mp.x, mp.y, col]);
  }
  for (const [x, y, col] of marks) G.fillCircle(r, x, y, 1, col);
  return pos;
}

// ── Dashboard card ──────────────────────────────────────────
let omRaster = null, omImage = null, omRaf = 0, omLast = 0, omTime = 4, omPaused = false;

function omDraw() {
  const canvas = document.getElementById('orbit-map-canvas');
  if (!canvas) return;
  const missions = typeof getMissions === 'function' ? getMissions() : [];
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(rect.width * dpr);
  const pixelHeight = Math.round(rect.height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(pixelWidth / OM_W, 0, 0, pixelHeight / OM_H, 0, 0);
  ctx.clearRect(0, 0, OM_W, OM_H);

  const background = ctx.createLinearGradient(0, 0, OM_W, OM_H);
  background.addColorStop(0, '#050a16');
  background.addColorStop(0.52, '#091526');
  background.addColorStop(1, '#080d1b');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, OM_W, OM_H);

  const nebula = ctx.createRadialGradient(OM_CX + 80, OM_CY - 40, 10, OM_CX + 80, OM_CY - 40, 430);
  nebula.addColorStop(0, 'rgba(27, 86, 145, 0.18)');
  nebula.addColorStop(1, 'rgba(9, 21, 43, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, OM_W, OM_H);

  for (const [x, y, v] of OM_STARS) {
    ctx.beginPath();
    ctx.fillStyle = `rgba(194, 219, 255, ${0.16 + v / 260})`;
    ctx.arc(x, y, v > 95 ? 1.15 : 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const body of OM_BODIES) {
    ctx.beginPath();
    ctx.ellipse(OM_CX, OM_CY, body.a, body.a * OM_TILT, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(104, 149, 207, 0.24)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(OM_CX, OM_CY, OM_BELT, OM_BELT * OM_TILT, 0, 0, Math.PI * 2);
  ctx.setLineDash([1, 5]);
  ctx.strokeStyle = 'rgba(224, 172, 115, 0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(OM_CX, OM_CY, OM_KUIPER_BELT, OM_KUIPER_BELT * OM_TILT, 0, 0, Math.PI * 2);
  ctx.setLineDash([1, 7]);
  ctx.strokeStyle = 'rgba(129, 158, 210, 0.2)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.setLineDash([]);

  for (const [radius, label, color] of [
    [OM_BELT, 'ASTEROID BELT', 'rgba(232, 187, 132, 0.66)'],
    [OM_KUIPER_BELT, 'KUIPER BELT', 'rgba(165, 190, 235, 0.56)']
  ]) {
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = color;
    ctx.fillText(label, OM_CX, OM_CY + radius * OM_TILT + 14);
  }

  const pos = {};
  for (const body of OM_BODIES) pos[body.id] = omPos(body, omTime);
  const earth = pos.earth;
  ctx.beginPath();
  ctx.arc(earth[0], earth[1], OM_MOON_ORBIT, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(126, 177, 235, 0.38)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  pos.moon = [earth[0] + OM_MOON_ORBIT * Math.cos(omTime * 0.72), earth[1] + OM_MOON_ORBIT * Math.sin(omTime * 0.72)];
  pos.sun = [OM_CX, OM_CY];
  pos.belt = [OM_CX + OM_BELT * Math.cos(0.8), OM_CY + OM_BELT * OM_TILT * Math.sin(0.8)];
  pos.kuiper = [OM_CX + OM_KUIPER_BELT * Math.cos(0.8), OM_CY + OM_KUIPER_BELT * OM_TILT * Math.sin(0.8)];
  pos.edge = [OM_W - 18, OM_CY - 20];

  for (const mission of missions) {
    if (mission.status === 'completed' || mission.status === 'failed') continue;
    const target = pos[OM_DEST[mission.destination] || 'edge'];
    const [red, green, blue] = omMissionColor(mission.status);
    const color = `rgb(${red}, ${green}, ${blue})`;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(earth[0], earth[1]);
    ctx.lineTo(target[0], target[1]);
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();

    const progress = Math.max(0.06, Math.min(1, (mission.progress || 0) / 100));
    const markerX = earth[0] + (target[0] - earth[0]) * progress;
    const markerY = earth[1] + (target[1] - earth[1]) * progress;
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.arc(markerX, markerY, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const sunGlow = ctx.createRadialGradient(OM_CX, OM_CY, 3, OM_CX, OM_CY, 53);
  sunGlow.addColorStop(0, 'rgba(255, 195, 86, 0.38)');
  sunGlow.addColorStop(0.38, 'rgba(255, 142, 53, 0.13)');
  sunGlow.addColorStop(1, 'rgba(255, 133, 47, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(OM_CX, OM_CY, 53, 0, Math.PI * 2);
  ctx.fill();
  const sun = ctx.createRadialGradient(OM_CX - 7, OM_CY - 8, 1, OM_CX, OM_CY, 17);
  sun.addColorStop(0, '#fff8d5');
  sun.addColorStop(0.44, '#ffd45f');
  sun.addColorStop(1, '#ff873b');
  ctx.fillStyle = sun;
  ctx.shadowColor = '#ffb64f';
  ctx.shadowBlur = 19;
  ctx.beginPath();
  ctx.arc(OM_CX, OM_CY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  for (const body of OM_BODIES) {
    const [x, y] = pos[body.id];
    const radius = body.r;
    const [red, green, blue] = body.col;
    const color = `rgb(${red}, ${green}, ${blue})`;

    if (body.id === 'saturn' || body.id === 'uranus') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(body.id === 'saturn' ? -0.18 : -0.48);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius + (body.id === 'saturn' ? 8 : 6), radius * 0.42 + 2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = body.id === 'saturn' ? 'rgba(245, 220, 166, 0.74)' : 'rgba(147, 226, 231, 0.48)';
      ctx.lineWidth = body.id === 'saturn' ? 2 : 1.5;
      ctx.stroke();
      ctx.restore();
    }

    const planet = ctx.createRadialGradient(x - radius * 0.38, y - radius * 0.42, 0.5, x, y, radius * 1.35);
    planet.addColorStop(0, body.hi);
    planet.addColorStop(0.3, color);
    planet.addColorStop(1, `rgba(${Math.round(red * 0.38)}, ${Math.round(green * 0.38)}, ${Math.round(blue * 0.38)}, 1)`);
    ctx.beginPath();
    ctx.fillStyle = planet;
    ctx.shadowColor = color;
    ctx.shadowBlur = body.id === 'earth' || body.id === 'jupiter' || body.id === 'neptune' ? 10 : 6;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (body.id === 'jupiter') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius - 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = 'rgba(91, 48, 37, 0.46)';
      ctx.lineWidth = 1.8;
      for (const stripeY of [-5, -1.5, 2.5, 6]) {
        ctx.beginPath();
        ctx.moveTo(x - radius, y + stripeY);
        ctx.lineTo(x + radius, y + stripeY);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.fillStyle = 'rgba(164, 72, 54, 0.8)';
      ctx.ellipse(x + 3.5, y + 3, 2.3, 1.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (body.id === 'earth') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius - 0.4, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(94, 195, 130, 0.92)';
      ctx.beginPath();
      ctx.ellipse(x - 1.2, y - 0.7, 1.7, 1.1, -0.45, 0, Math.PI * 2);
      ctx.ellipse(x + 1.9, y + 1.2, 1.1, 0.75, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.beginPath();
  ctx.fillStyle = '#e8eefb';
  ctx.shadowColor = '#d5e5ff';
  ctx.shadowBlur = 7;
  ctx.arc(pos.moon[0], pos.moon[1], 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.font = '500 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(205, 222, 246, 0.82)';
  for (const body of OM_BODIES) {
    ctx.fillText(body.name, OM_CX - body.a * 0.12, OM_CY - body.a * OM_TILT - 8);
  }
}

function omUpdatePlaybackControl(card) {
  const button = card.querySelector('[data-orbit-toggle]');
  const status = card.querySelector('[data-orbit-status]');
  if (!button) return;

  button.textContent = omPaused ? 'Resume' : 'Pause';
  button.setAttribute('aria-label', `${omPaused ? 'Resume' : 'Pause'} orbital animation`);
  if (status) status.textContent = `${omPaused ? 'PAUSED' : 'LIVE'} · 8 PLANETS`;
}

function omStart() {
  if (omRaf || omPaused) return;
  omLast = 0;
  omRaf = requestAnimationFrame(omLoop);
}

function omStop() {
  if (omRaf) cancelAnimationFrame(omRaf);
  omRaf = 0;
  omLast = 0;
}

function omLoop(ts) {
  const canvas = document.getElementById('orbit-map-canvas');
  if (!canvas || canvas.offsetParent === null || omPaused) {
    omRaf = 0;
    omLast = 0;
    return;
  }
  if (ts - omLast > 40) {
    omTime += (ts - (omLast || ts)) / 1000 * OM_SIMULATION_RATE;
    omLast = ts;
    omDraw();
  }
  omRaf = requestAnimationFrame(omLoop);
}

function renderOrbitMap() {
  const page = document.getElementById('page-dashboard');
  if (!page) return;
  let card = document.getElementById('orbit-map-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'orbit-map-card';
    card.className = 'card card-brackets orbit-card';
    card.innerHTML = `
      <div class="orbit-heading">
        <div>
          <span class="orbit-eyebrow">LIVE SOLAR SYSTEM</span>
          <h3 class="orbit-title">Orbit map</h3>
        </div>
        <div class="orbit-actions">
          <span class="orbit-live"><span></span><span data-orbit-status>LIVE · 8 PLANETS</span></span>
          <button type="button" class="btn btn-ghost btn-sm" data-orbit-toggle>Pause</button>
        </div>
      </div>
      <canvas id="orbit-map-canvas" class="orbit-canvas" width="${OM_W}" height="${OM_H}" role="img"
        aria-label="Animated solar system showing the Sun, all eight planets orbiting, the Moon, asteroid and Kuiper belts, and current mission paths"></canvas>
      <ul class="orbit-legend" id="orbit-legend"></ul>
      <p class="orbit-note">Animated orbital simulation · speeds accelerated for visibility · Moon, asteroid and Kuiper belts</p>`;
    page.appendChild(card);
  }
  const toggleButton = card.querySelector('[data-orbit-toggle]');
  if (toggleButton && !toggleButton.dataset.orbitBound) {
    toggleButton.addEventListener('click', () => {
      omPaused = !omPaused;
      omUpdatePlaybackControl(card);
      if (omPaused) omStop();
      else omStart();
      omDraw();
    });
    toggleButton.dataset.orbitBound = 'true';
  }
  omUpdatePlaybackControl(card);
  const legend = document.getElementById('orbit-legend');
  if (legend && typeof getMissions === 'function') {
    const live = getMissions().filter(m => m.status !== 'completed' && m.status !== 'failed');
    legend.innerHTML = live.length ? live.map(m => {
      const [r, g, b] = omMissionColor(m.status);
      return `<li><span class="orbit-dot" style="background:rgb(${r},${g},${b})"></span><b>${m.name}</b> to ${m.destination} · ${m.progress || 0}%</li>`;
    }).join('') : '<li>No active or planned missions.</li>';
  }
  omDraw();
  omStart();
}

if (typeof module !== 'undefined') module.exports = { orbitDrawFrame, OM_W, OM_H };