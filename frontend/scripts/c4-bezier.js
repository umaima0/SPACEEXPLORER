(function () {
  const DEFAULT_POINTS = [
    { x: 0.11, y: 0.80, label: 'P0 (Pad)' },
    { x: 0.24, y: 0.28, label: 'P1 (Pitch)' },
    { x: 0.63, y: 0.23, label: 'P2 (Gravity Turn)' },
    { x: 0.90, y: 0.40, label: 'P3 (Orbit)' }
  ];

  function lerp(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function evaluateDeCasteljau(pts, t) {
    const levels = [pts.map(p => ({ x: p.x, y: p.y }))];
    for (let r = 1; r < pts.length; r++) {
      const prev = levels[r - 1];
      const curr = [];
      for (let i = 0; i < prev.length - 1; i++) {
        curr.push(lerp(prev[i], prev[i + 1], t));
      }
      levels.push(curr);
    }
    return {
      point: levels[levels.length - 1][0],
      levels,
      leftCurve: levels.map(lvl => lvl[0]),
      rightCurve: levels.map(lvl => lvl[lvl.length - 1]).reverse()
    };
  }

  function evaluateBernstein(pts, t) {
    const n = pts.length - 1;
    let x = 0;
    let y = 0;
    let comb = 1;
    const invT = 1 - t;
    for (let i = 0; i <= n; i++) {
      if (i > 0) comb = (comb * (n - i + 1)) / i;
      const basis = comb * Math.pow(t, i) * Math.pow(invT, n - i);
      x += basis * pts[i].x;
      y += basis * pts[i].y;
    }
    return { x, y };
  }

  function findLaunchHost() {
    return (
      document.querySelector('#page-launch .launch-stage, #page-launch .launch-controls, #page-launch') ||
      document.querySelector('[data-page="launch"], .launch-page, .launch-container') ||
      document.body
    );
  }

  class BezierTrajectoryController {
    constructor(host) {
      this.host = host;
      this.points = DEFAULT_POINTS.map(p => ({ ...p }));
      this.t = 0;
      this.animating = false;
      this.rafId = null;
      this.lastTime = 0;
      this.activeIdx = -1;
      this.showCasteljau = true;
      this.splineDemo = true;
      this.splitT = 0.5;
      this.trail = [];

      this.mount();
      this.bindEvents();
      this.resize();
      this.render();
    }

    mount() {
      this.panel = document.createElement('section');
      this.panel.className = 'c4-trajectory-panel';
      this.panel.id = 'c4-bezier-trajectory';
      this.panel.innerHTML = `
        <div class="c4-header">
          <span class="c4-title">C4 · Bézier Flight Trajectory &amp; Spline Subdivision</span>
          <div class="c4-controls">
            <button type="button" class="btn btn-primary btn-sm" data-c4-launch>Launch Curve</button>
            <button type="button" class="btn btn-ghost btn-sm" data-c4-casteljau>de Casteljau: ON</button>
            <button type="button" class="btn btn-ghost btn-sm" data-c4-spline>Spline Split: ON</button>
            <button type="button" class="btn btn-ghost btn-sm" data-c4-reset>Reset</button>
          </div>
        </div>
        <div class="c4-stage" data-c4-stage>
          <canvas class="c4-canvas" data-c4-canvas></canvas>
          <div class="c4-rocket" data-c4-rocket aria-hidden="true">
            <svg viewBox="0 0 48 64" width="48" height="64">
              <defs>
                <linearGradient id="c4HullGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#f8fafc" />
                  <stop offset="42%" stop-color="#e2e8f0" />
                  <stop offset="72%" stop-color="#94a3b8" />
                  <stop offset="100%" stop-color="#475569" />
                </linearGradient>
                <linearGradient id="c4NoseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#f8fafc" />
                  <stop offset="100%" stop-color="#94a3b8" />
                </linearGradient>
                <linearGradient id="c4BoosterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#64748b" />
                  <stop offset="50%" stop-color="#e2e8f0" />
                  <stop offset="100%" stop-color="#475569" />
                </linearGradient>
                <linearGradient id="c4FlameGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#fef08a" />
                  <stop offset="45%" stop-color="#fb923c" />
                  <stop offset="100%" stop-color="#ef4444" stop-opacity="0" />
                </linearGradient>
              </defs>
              <!-- Exhaust plume -->
              <path class="c4-flame-outer" d="M17 45 Q20 57 24 64 Q28 57 31 45 Z" fill="url(#c4FlameGrad)" />
              <path class="c4-flame-core" d="M21 45 L24 57 L27 45 Z" fill="#fef9c3" />
              <!-- Strap-on boosters -->
              <path d="M11 27 L14 20 L17 27 V43 L14 47 L11 43 Z"
                fill="url(#c4BoosterGrad)" stroke="#cbd5e1" stroke-width="0.7" />
              <path d="M31 27 L34 20 L37 27 V43 L34 47 L31 43 Z"
                fill="url(#c4BoosterGrad)" stroke="#64748b" stroke-width="0.7" />
              <path d="M11.5 34 H16.5 M31.5 34 H36.5" stroke="#ef4444" stroke-width="1.2" />
              <!-- Booster and core fins -->
              <path d="M11 38 L7 47 L8 50 L16 46" fill="#b91c1c" stroke="#fecaca" stroke-width="0.6" />
              <path d="M37 38 L41 47 L40 50 L32 46" fill="#991b1b" stroke="#fecaca" stroke-width="0.6" />
              <!-- Core stage and interstage -->
              <path d="M17 17 H31 V42 Q31 45 28 47 H20 Q17 45 17 42 Z"
                fill="url(#c4HullGrad)" stroke="#f8fafc" stroke-width="0.7" />
              <path d="M18 34 H30 V37 H18 Z" fill="#475569" />
              <path d="M18 35 H30" stroke="#fbbf24" stroke-width="0.8" />
              <path d="M20 20 V32 M28 20 V32" stroke="#fff" stroke-opacity="0.55" stroke-width="0.7" />
              <path d="M21 39 H27" stroke="#334155" stroke-width="1" />
              <!-- Payload fairing -->
              <path d="M17 18 Q20 7 24 2 Q28 7 31 18 Z"
                fill="url(#c4NoseGrad)" stroke="#f8fafc" stroke-width="0.7" />
              <path d="M20 13 Q24 5 24 4" fill="none" stroke="#fff" stroke-opacity="0.65" stroke-width="0.8" />
              <!-- Multi-nozzle engine skirt -->
              <path d="M18 44 H30 L29 49 H25 L24 46 L23 49 H19 Z"
                fill="#334155" stroke="#cbd5e1" stroke-width="0.7" />
              <path d="M19 46 H22 M26 46 H29" stroke="#f8fafc" stroke-width="0.7" />
            </svg>
          </div>
        </div>
        <div class="c4-telemetry">
          <span data-c4-readout>t = 0.00 | B(t) = (0.11, 0.80) | Heading = 0°</span>
          <span class="c4-telemetry-badge">Bernstein + de Casteljau</span>
        </div>
      `;
      this.host.appendChild(this.panel);

      this.stage = this.panel.querySelector('[data-c4-stage]');
      this.canvas = this.panel.querySelector('[data-c4-canvas]');
      this.ctx = this.canvas.getContext('2d');
      this.rocket = this.panel.querySelector('[data-c4-rocket]');
      this.readout = this.panel.querySelector('[data-c4-readout]');
      this.btnLaunch = this.panel.querySelector('[data-c4-launch]');
      this.btnCasteljau = this.panel.querySelector('[data-c4-casteljau]');
      this.btnSpline = this.panel.querySelector('[data-c4-spline]');
      this.btnReset = this.panel.querySelector('[data-c4-reset]');
    }

    toPx(normPt) {
      return { x: normPt.x * this.width, y: normPt.y * this.height };
    }

    toNorm(pxX, pxY) {
      return {
        x: Math.min(0.95, Math.max(0.05, pxX / Math.max(1, this.width))),
        y: Math.min(0.90, Math.max(0.10, pxY / Math.max(1, this.height)))
      };
    }

    resize() {
      const rect = this.stage.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.width = Math.max(280, rect.width);
      this.height = Math.max(220, rect.height);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      this.btnLaunch.addEventListener('click', () => this.startLaunch());
      this.btnCasteljau.addEventListener('click', () => {
        this.showCasteljau = !this.showCasteljau;
        this.btnCasteljau.textContent = `de Casteljau: ${this.showCasteljau ? 'ON' : 'OFF'}`;
        this.render();
      });
      this.btnSpline.addEventListener('click', () => {
        this.splineDemo = !this.splineDemo;
        this.btnSpline.textContent = `Spline Split: ${this.splineDemo ? 'ON' : 'OFF'}`;
        this.render();
      });
      this.btnReset.addEventListener('click', () => {
        this.animating = false;
        this.rocket.classList.remove('is-launching');
        this.t = 0;
        this.trail = [];
        this.points = DEFAULT_POINTS.map(p => ({ ...p }));
        this.render();
      });

      const externalLaunchBtn = document.querySelector(
        '#page-launch [data-launch], #page-launch .launch-btn, #launch-btn, [data-action="launch"]'
      );
      if (externalLaunchBtn) {
        externalLaunchBtn.addEventListener('click', () => this.startLaunch());
      }

      this.canvas.addEventListener('pointerdown', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        let hit = -1;
        let bestDist = 18;
        this.points.forEach((p, idx) => {
          const px = this.toPx(p);
          const d = Math.hypot(px.x - x, px.y - y);
          if (d <= bestDist) {
            bestDist = d;
            hit = idx;
          }
        });
        if (hit !== -1) {
          this.activeIdx = hit;
          this.canvas.setPointerCapture(e.pointerId);
          this.canvas.classList.add('dragging');
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (this.activeIdx === -1) return;
        const rect = this.canvas.getBoundingClientRect();
        const nextNorm = this.toNorm(e.clientX - rect.left, e.clientY - rect.top);
        this.points[this.activeIdx].x = nextNorm.x;
        this.points[this.activeIdx].y = nextNorm.y;
        this.render();
      });

      const releaseDrag = (e) => {
        if (this.activeIdx !== -1) {
          this.activeIdx = -1;
          this.canvas.classList.remove('dragging');
          if (this.canvas.hasPointerCapture(e.pointerId)) {
            this.canvas.releasePointerCapture(e.pointerId);
          }
        }
      };

      this.canvas.addEventListener('pointerup', releaseDrag);
      this.canvas.addEventListener('pointercancel', releaseDrag);
    }

    startLaunch() {
      this.t = 0;
      this.trail = [];
      this.animating = true;
      this.rocket.classList.add('is-launching');
      this.lastTime = performance.now();

      if (typeof window.triggerC3Launch === 'function') {
        window.triggerC3Launch();
      } else if (window.SpaceC3 && typeof window.SpaceC3.startLaunch === 'function') {
        window.SpaceC3.startLaunch();
      }

      if (!this.rafId) {
        this.rafId = requestAnimationFrame((now) => this.step(now));
      }
    }

    step(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.animating) {
        this.t += dt * 0.24;
        const pos = evaluateBernstein(this.points, Math.min(1, this.t));
        this.trail.push({ x: pos.x, y: pos.y, alpha: 0.75 });
        if (this.trail.length > 36) this.trail.shift();
        if (this.t >= 1) {
          this.t = 1;
          this.animating = false;
          this.rocket.classList.remove('is-launching');
        }
      }

      this.trail.forEach(pt => { pt.alpha *= 0.94; });
      this.render();

      if (this.animating) {
        this.rafId = requestAnimationFrame((ts) => this.step(ts));
      } else {
        this.rafId = null;
      }
    }

    drawGrid() {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      for (let x = 0.1; x < 1; x += 0.1) {
        const px = x * this.width;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, this.height);
        ctx.stroke();
      }
      for (let y = 0.2; y < 1; y += 0.2) {
        const py = y * this.height;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(this.width, py);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPolyline(pts, strokeStyle, width, dash = []) {
      if (!pts.length) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const first = this.toPx(pts[0]);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < pts.length; i++) {
        const p = this.toPx(pts[i]);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawGrid();

      // Exhaust wake dots
      this.trail.forEach((pt, idx) => {
        const px = this.toPx(pt);
        const r = 1.6 + (idx / Math.max(1, this.trail.length)) * 3.2;
        ctx.beginPath();
        ctx.arc(px.x, px.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 146, 60, ${pt.alpha * 0.45})`;
        ctx.fill();
      });

      // Control polygon
      this.drawPolyline(this.points, 'rgba(148, 163, 184, 0.35)', 1.25, [5, 5]);

      const activeT = this.animating || this.t > 0 ? this.t : this.splitT;
      const casteljau = evaluateDeCasteljau(this.points, activeT);

      const samples = [];
      for (let s = 0; s <= 90; s++) {
        samples.push(evaluateBernstein(this.points, s / 90));
      }

      if (this.splineDemo) {
        const leftSamples = [];
        const rightSamples = [];
        for (let s = 0; s <= 45; s++) {
          leftSamples.push(evaluateBernstein(casteljau.leftCurve, s / 45));
          rightSamples.push(evaluateBernstein(casteljau.rightCurve, s / 45));
        }
        this.drawPolyline(leftSamples, '#38bdf8', 3.2);
        this.drawPolyline(rightSamples, '#f59e0b', 3.2);
        this.drawPolyline(casteljau.leftCurve, 'rgba(56, 189, 248, 0.5)', 1, [3, 3]);
        this.drawPolyline(casteljau.rightCurve, 'rgba(245, 158, 11, 0.5)', 1, [3, 3]);
      } else {
        this.drawPolyline(samples, '#38bdf8', 3);
      }

      if (this.showCasteljau) {
        const levelColors = ['rgba(167, 139, 250, 0.55)', 'rgba(52, 211, 153, 0.72)', 'rgba(251, 191, 36, 0.92)'];
        for (let r = 1; r < casteljau.levels.length - 1; r++) {
          this.drawPolyline(casteljau.levels[r], levelColors[(r - 1) % levelColors.length], 1.3);
          casteljau.levels[r].forEach((pt) => {
            const px = this.toPx(pt);
            ctx.beginPath();
            ctx.arc(px.x, px.y, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = levelColors[(r - 1) % levelColors.length];
            ctx.fill();
          });
        }
      }

      // Control points + clean labels
      this.points.forEach((pt, idx) => {
        const px = this.toPx(pt);
        const isEndpoint = idx === 0 || idx === this.points.length - 1;
        ctx.beginPath();
        ctx.arc(px.x, px.y, idx === this.activeIdx ? 9 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = isEndpoint ? '#22d3ee' : '#f472b6';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#070d19';
        ctx.stroke();

        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = '#f1f5f9';
        const offsetY = idx === 0 ? 19 : -12;
        const offsetX = idx === 3 ? -46 : 10;
        ctx.fillText(pt.label, px.x + offsetX, px.y + offsetY);
      });

      // Rocket pose & tangent heading
      const posNorm = evaluateBernstein(this.points, this.t);
      const nextNorm = evaluateBernstein(this.points, Math.min(1, this.t + 0.015));
      const posPx = this.toPx(posNorm);
      const nextPx = this.toPx(nextNorm);
      const tangentRad = Math.atan2(nextPx.y - posPx.y, nextPx.x - posPx.x);
      const headingDeg = ((tangentRad * 180) / Math.PI + 90 + 360) % 360;

      // Subtle tangent vector arrow in front of nose
      const tipX = posPx.x + Math.cos(tangentRad) * 28;
      const tipY = posPx.y + Math.sin(tangentRad) * 28;
      ctx.beginPath();
      ctx.moveTo(posPx.x, posPx.y);
      ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      this.rocket.style.transform = `translate3d(${posPx.x}px, ${posPx.y}px, 0) rotate(${headingDeg}deg)`;

      if (this.readout) {
        this.readout.textContent =
          `t = ${this.t.toFixed(2)} | B(t) = (${posNorm.x.toFixed(2)}, ${posNorm.y.toFixed(2)}) | Heading = ${Math.round(headingDeg)}°`;
      }
    }
  }

  function initC4() {
    if (document.getElementById('c4-bezier-trajectory')) return;
    const host = findLaunchHost();
    if (host) new BezierTrajectoryController(host);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initC4);
  } else {
    initC4();
  }
})();