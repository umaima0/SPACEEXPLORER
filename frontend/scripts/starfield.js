// ============================================================
// SpaceExplorer 2.0 — Module A3: Self-written canvas starfield
// Fixed stars stay in place while nearby stars form a web around the cursor.
// Respects the Settings page (animations off / reduced motion = still sky).
// ============================================================

(function () {
  'use strict';

  // If your old particles container has a different id, add it here.
  const HOST_SELECTORS = '#tsparticles, #particles-js, #particles, #particles-container, #starfield, .particles, .starfield';

  const LAYERS = [
    { share: 0.55, size: [0.6, 1.0], alpha: [0.25, 0.5] },   // far
    { share: 0.30, size: [0.9, 1.5], alpha: [0.4, 0.75] },   // middle
    { share: 0.15, size: [1.3, 2.2], alpha: [0.6, 1.0] }     // near
  ];
  const TINTS = ['#ffffff', '#cfefff', '#00d4ff', '#00ffcc'];            // white, pale blue, cyan, teal

  let canvas = null, ctx = null, host = null;
  let stars = [], shooting = null;
  let w = 0, h = 0, dpr = 1;
  let raf = 0, lastTs = 0, clock = 0, nextShot = 6;
  let animated = true;
  const mouse = { px: -9999, py: -9999 };

  const rand = (a, b) => a + Math.random() * (b - a);
  const reducedMotion = () => document.body.classList.contains('reduced-motion') || document.body.classList.contains('animations-off');

  // ── Set up the canvas ─────────────────────────────────────
  function mount() {
    // Safety net: if tsParticles is still loaded, shut its containers down.
    try { if (window.tsParticles && window.tsParticles.dom) window.tsParticles.dom().forEach(c => c.destroy()); } catch (e) { /* ignore */ }

    host = document.querySelector(HOST_SELECTORS);
    if (host) {
      host.innerHTML = '';
      if (host.getBoundingClientRect().height < 50) {            // the old container had no size of its own
        Object.assign(host.style, { position: 'fixed', inset: '0', zIndex: '0', pointerEvents: 'none' });
      }
    } else {
      host = document.createElement('div');
      host.id = 'starfield-host';
      Object.assign(host.style, { position: 'fixed', inset: '0', zIndex: '-1', pointerEvents: 'none' });
      document.body.prepend(host);
    }
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
    host.appendChild(canvas);
    ctx = canvas.getContext('2d');
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(1, window.innerWidth); h = Math.max(1, window.innerHeight);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    if (!animated) draw(0);
  }

  function buildStars() {
    const total = Math.max(90, Math.min(340, Math.round((w * h) / 6500)));
    stars = [];
    LAYERS.forEach((L, li) => {
      const n = Math.round(total * L.share);
      for (let i = 0; i < n; i++) {
        stars.push({
          x: Math.random(), y: Math.random(), layer: li,
          r: rand(L.size[0], L.size[1]), a: rand(L.alpha[0], L.alpha[1]),
          tw: rand(0.6, 2.4), ph: rand(0, 6.28), tint: TINTS[Math.floor(Math.random() * TINTS.length)]
        });
      }
    });
  }

  // ── Draw one frame ────────────────────────────────────────
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    const points = [];

    for (const s of stars) {
      const x = s.x * w, y = s.y * h;

      const twinkle = animated ? 0.75 + 0.25 * Math.sin(t * s.tw + s.ph) : 1;
      ctx.globalAlpha = s.a * twinkle;
      ctx.fillStyle = s.tint;
      if (s.r < 1.2) ctx.fillRect(x, y, s.r * 1.4, s.r * 1.4);
      else { ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.2832); ctx.fill(); }

      points.push([x, y, s.layer]);
      if (s.layer === 2) {
        if (s.r > 1.9) {                                        // glint: a small cross on the brightest stars
          ctx.globalAlpha = s.a * twinkle * 0.5;
          ctx.fillRect(x - s.r * 3, y - 0.4, s.r * 6, 0.8);
          ctx.fillRect(x - 0.4, y - s.r * 3, 0.8, s.r * 6);
        }
      }
    }

    // Keep the stars fixed; only draw a local web around the pointer.
    if (mouse.px > -999) {
      const webRadius = Math.min(220, Math.max(130, Math.min(w, h) * 0.22));
      const nearby = [];
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = '#00d4ff';
      for (const [x, y, layer] of points) {
        const d = Math.hypot(x - mouse.px, y - mouse.py);
        if (d < webRadius) {
          nearby.push([x, y]);
          ctx.globalAlpha = (1 - d / webRadius) * (layer === 2 ? 0.38 : 0.24);
          ctx.beginPath(); ctx.moveTo(mouse.px, mouse.py); ctx.lineTo(x, y); ctx.stroke();
        }
      }

      const linkRadius = webRadius * 0.48;
      for (let i = 0; i < nearby.length; i++) {
        for (let j = i + 1; j < nearby.length; j++) {
          const [x1, y1] = nearby[i], [x2, y2] = nearby[j];
          const d = Math.hypot(x2 - x1, y2 - y1);
          if (d < linkRadius) {
            ctx.globalAlpha = (1 - d / linkRadius) * 0.18;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          }
        }
      }
    }

    // Shooting star
    if (shooting) {
      const k = shooting.life / shooting.max;
      ctx.globalAlpha = Math.sin(Math.PI * k) * 0.8;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(shooting.x, shooting.y); ctx.lineTo(shooting.x - shooting.vx * 0.12, shooting.y - shooting.vy * 0.12); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function step(ts) {
    if (!animated) { raf = 0; return; }
    const dt = Math.min(0.1, (ts - (lastTs || ts)) / 1000);
    lastTs = ts; clock += dt;

    if (shooting) {
      shooting.x += shooting.vx * dt; shooting.y += shooting.vy * dt; shooting.life += dt;
      if (shooting.life >= shooting.max) shooting = null;
    } else if (clock > nextShot) {
      shooting = { x: rand(w * 0.1, w * 0.8), y: rand(0, h * 0.4), vx: rand(500, 800), vy: rand(200, 380), life: 0, max: rand(0.7, 1.1) };
      nextShot = clock + rand(8, 16);
    }
    draw(clock);
    raf = requestAnimationFrame(step);
  }

  function applyMotionSetting() {
    const next = !reducedMotion() && !document.hidden;
    if (next === animated && (raf || !next)) { if (!next) draw(0); return; }
    animated = next;
    cancelAnimationFrame(raf); raf = 0; lastTs = 0;
    if (animated) raf = requestAnimationFrame(step); else draw(0);
  }

  function init() {
    mount();
    resize();
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 150); });
    window.addEventListener('pointermove', e => {
      mouse.px = e.clientX; mouse.py = e.clientY;
      if (!animated) draw(0);
    }, { passive: true });
    window.addEventListener('pointerleave', () => {
      mouse.px = mouse.py = -9999;
      if (!animated) draw(0);
    });
    document.addEventListener('visibilitychange', applyMotionSetting);
    new MutationObserver(applyMotionSetting).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    animated = !reducedMotion();
    if (animated) raf = requestAnimationFrame(step); else draw(0);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.Starfield = { restart: applyMotionSetting };
})();