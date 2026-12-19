// // // ============================================================
// // // SpaceExplorer 2.0 — Module B4: 3D Graphics & Lighting (page)
// // // Uses the hand-written engine in gfx3d-engine.js (GFX).
// // // ============================================================

// // const G3_QUALITY = { low: [320, 200], med: [480, 300], high: [640, 400] };

// // const G3_PLANETS = {
// //   earth:   { name: 'Earth',   tex: 'earth',   tilt: 23.4 },
// //   mars:    { name: 'Mars',    tex: 'mars',    tilt: 25.2 },
// //   jupiter: { name: 'Jupiter', tex: 'jupiter', tilt: 3.1 },
// //   saturn:  { name: 'Saturn',  tex: 'saturn',  tilt: 26.7, ring: true },
// //   moon:    { name: 'Moon',    tex: 'moon',    tilt: 6.7 },
// //   sun:     { name: 'Sun',     tex: 'sun',     tilt: 7.3, emissive: true },
// //   checker: { name: 'UV test grid', tex: 'checker', tilt: 0 }
// // };

// // const G3_SOLAR = [
// //   { name: 'Mercury', tex: 'moon',    tilt: 0,    r: 0.22, a: 3.4,  spd: 1.6,  ph: 0.5 },
// //   { name: 'Earth',   tex: 'earth',   tilt: 23.4, r: 0.40, a: 5.2,  spd: 1.0,  ph: 2.1 },
// //   { name: 'Mars',    tex: 'mars',    tilt: 25.2, r: 0.30, a: 6.9,  spd: 0.8,  ph: 4.0 },
// //   { name: 'Jupiter', tex: 'jupiter', tilt: 3.1,  r: 1.00, a: 10.0, spd: 0.45, ph: 1.0 },
// //   { name: 'Saturn',  tex: 'saturn',  tilt: 26.7, r: 0.80, a: 13.6, spd: 0.3,  ph: 3.3, ring: true }
// // ];

// // const G3_STAGES = [
// //   { g: 'vertex',   n: '1. Mesh',               d: 'Vertices, normals, UV coordinates and a triangle index list.', f: 'makeSphere(), makeRing()' },
// //   { g: 'vertex',   n: '2. Model transform',    d: 'Local space to world space: scale, spin, axial tilt, move.',   f: 'm4.scale / rotY / rotZ / translate' },
// //   { g: 'vertex',   n: '3. View transform',     d: 'World to camera space. The camera sits at the origin looking down -Z.', f: 'm4.lookAt()' },
// //   { g: 'vertex',   n: '4. Projection',         d: 'Camera space to clip space. Perspective or orthographic.',     f: 'm4.perspective() / m4.ortho()' },
// //   { g: 'geometry', n: '5. Clip and cull',      d: 'Reject triangles outside the view or facing away from the camera.', f: 'outcodes + area sign in drawObject()' },
// //   { g: 'geometry', n: '6. Perspective divide', d: 'Clip space to NDC: divide x, y, z by w.',                      f: 'inv = 1 / cw in drawObject()' },
// //   { g: 'geometry', n: '7. Viewport transform', d: 'NDC (-1..1) to pixel coordinates, with y flipped.',            f: 'sx, sy arrays in drawObject()' },
// //   { g: 'fragment', n: '8. Rasterise',          d: 'Find the pixels inside each triangle using barycentric coordinates.', f: 'edge functions b0, b1, b2' },
// //   { g: 'fragment', n: '9. Z-buffer test',      d: 'Keep a pixel only if it is nearer than what is already stored.', f: 'depth Float32Array' },
// //   { g: 'fragment', n: '10. Shade + texture',   d: 'Flat, Gouraud or Phong lighting, multiplied by the UV texel.', f: 'lightAt(), sampleTex()' },
// //   { g: 'output',   n: '11. Framebuffer',       d: 'The finished pixel array is copied to the canvas.',            f: 'ctx.putImageData()' }
// // ];

// // const g3 = {
// //   tab: 'viewer', scene: 'planet', planet: 'earth', quality: 'med',
// //   S: { shading: 'phong', mode: 'solid', projection: 'perspective', fov: 45, cull: true, textured: true, zbuffer: true,
// //        shininess: 32, ambient: 0.15, specStrength: 0.6, detail: 32, lightAz: 50, lightEl: 20 },
// //   cam: { planet: { yaw: 0.5, pitch: 0.25, dist: 3.6 }, solar: { yaw: 0.6, pitch: 0.6, dist: 26 } },
// //   spin: 0.8, time: 0, playing: true, speed: 1,
// //   trace: { lat: 25, lon: 40 },
// //   fb: null, img: null, raf: 0, dirty: true, lastT: 0, fps: 0, inited: false, meshCache: {}, ringMesh: null
// // };

// // // ── Scene building ───────────────────────────────────────────
// // const g3Rad = d => (d * Math.PI) / 180;
// // const f3 = x => Number(x).toFixed(3);

// // function g3Sphere() {
// //   const d = Math.round(g3.S.detail);
// //   return g3.meshCache[d] || (g3.meshCache[d] = GFX.makeSphere(Math.max(3, Math.round(d / 2)), d));
// // }
// // function g3Ring() { return g3.ringMesh || (g3.ringMesh = GFX.makeRing(1.3, 2.3, 96)); }

// // function g3LightPos() {
// //   const a = g3Rad(g3.S.lightAz), e = g3Rad(g3.S.lightEl);
// //   return [7 * Math.cos(e) * Math.sin(a), 7 * Math.sin(e), 7 * Math.cos(e) * Math.cos(a)];
// // }

// // function g3PlanetObjects(def, pos, radius, spin) {
// //   const { m4 } = GFX;
// //   const T = m4.translate(pos[0], pos[1], pos[2]), tilt = m4.rotZ(g3Rad(def.tilt)), Sc = m4.scale(radius, radius, radius);
// //   // Model = Translate * Tilt * Spin * Scale  (applied right to left)
// //   const model = m4.mul(T, m4.mul(tilt, m4.mul(m4.rotY(spin), Sc)));
// //   const objs = [{ name: def.name, mesh: g3Sphere(), tex: def.tex, model, emissive: !!def.emissive }];
// //   if (def.ring) {
// //     objs.push({ name: def.name + ' ring', mesh: g3Ring(), tex: 'ring', model: m4.mul(T, m4.mul(tilt, Sc)), doubleSided: true });
// //   }
// //   return objs;
// // }

// // function g3BuildScene() {
// //   if (g3.scene === 'planet') {
// //     return {
// //       objects: g3PlanetObjects(G3_PLANETS[g3.planet], [0, 0, 0], 1, g3.spin),
// //       orbits: [], cam: { ...g3.cam.planet, target: [0, 0, 0] }, light: g3LightPos()
// //     };
// //   }
// //   const objects = g3PlanetObjects({ name: 'Sun', tex: 'sun', tilt: 7.3, emissive: true }, [0, 0, 0], 1.6, g3.spin * 0.2);
// //   G3_SOLAR.forEach((p, i) => {
// //     const ang = p.ph + g3.time * p.spd * 0.5;
// //     objects.push(...g3PlanetObjects(p, [p.a * Math.cos(ang), 0, p.a * Math.sin(ang)], p.r, g3.spin * (1 + i * 0.35)));
// //   });
// //   return { objects, orbits: G3_SOLAR.map(p => p.a), cam: { ...g3.cam.solar, target: [0, 0, 0] }, light: [0, 0, 0] };
// // }

// // function g3Settings(scene) { return { ...g3.S, light: scene.light }; }

// // // ── Rendering ────────────────────────────────────────────────
// // function g3Render() {
// //   const canvas = document.getElementById('g3-canvas');
// //   if (!canvas) return;
// //   const [w, h] = G3_QUALITY[g3.quality];
// //   if (!g3.fb || g3.fb.w !== w || g3.fb.h !== h) {
// //     g3.fb = GFX.createFramebuffer(w, h);
// //     g3.img = new ImageData(g3.fb.color, w, h);
// //     canvas.width = w; canvas.height = h;
// //   }
// //   const scene = g3BuildScene(), S = g3Settings(scene);
// //   const { cm, stats } = GFX.renderScene(g3.fb, scene, S);
// //   const ctx = canvas.getContext('2d');
// //   ctx.putImageData(g3.img, 0, 0);

// //   // Light marker (planet mode only): a small yellow target where the light is.
// //   if (g3.scene === 'planet' && g3.planet !== 'sun') {
// //     const p = GFX.projectPoint(cm.vp, scene.light, w, h);
// //     if (p.visible) {
// //       ctx.strokeStyle = '#ffd700'; ctx.fillStyle = '#ffd700'; ctx.lineWidth = 1.5;
// //       ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke();
// //       ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
// //     }
// //   }
// //   const el = document.getElementById('g3-stats');
// //   if (el) el.textContent = `Triangles ${stats.tris} · after culling ${stats.drawn} · pixels shaded ${stats.pixels.toLocaleString()} · ${g3.fps} fps`;
// // }

// // function g3Loop(ts) {
// //   const canvas = document.getElementById('g3-canvas');
// //   if (!canvas || canvas.offsetParent === null) { g3.raf = 0; return; }   // viewer hidden: stop until it is opened again
// //   const dt = Math.min(0.1, (ts - (g3.lastT || ts)) / 1000);
// //   g3.lastT = ts;
// //   if (dt > 0) g3.fps = Math.round(g3.fps * 0.9 + (1 / dt) * 0.1);
// //   if (g3.playing) { g3.spin += dt * 0.6 * g3.speed; g3.time += dt * g3.speed; g3.dirty = true; }
// //   if (g3.dirty) { g3Render(); g3.dirty = false; }
// //   g3.raf = requestAnimationFrame(g3Loop);
// // }
// // function g3StartLoop() {
// //   if (g3.raf) cancelAnimationFrame(g3.raf);
// //   g3.lastT = 0; g3.dirty = true;
// //   g3.raf = requestAnimationFrame(g3Loop);
// // }

// // // ── Downloads: single screenshot and all-modes contact sheet ──
// // function g3Download(canvas, filename) {
// //   const done = url => { const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); };
// //   if (canvas.toBlob) canvas.toBlob(b => { const u = URL.createObjectURL(b); done(u); setTimeout(() => URL.revokeObjectURL(u), 2000); });
// //   else done(canvas.toDataURL('image/png'));
// // }

// // function g3SaveShot() {
// //   if (!g3.fb) return;
// //   const c = document.createElement('canvas');
// //   c.width = g3.fb.w; c.height = g3.fb.h;
// //   c.getContext('2d').putImageData(g3.img, 0, 0);
// //   const name = `${g3.scene === 'planet' ? g3.planet : 'solar-system'}-${g3.S.shading}-${g3.S.mode}-${g3.S.projection}.png`;
// //   g3Download(c, name);
// //   showToast(`Saved ${name}`, 'success');
// // }

// // function g3CaptureSheet() {
// //   const scene = g3BuildScene(), base = { ...g3Settings(scene), mode: 'solid', shading: 'phong', projection: 'perspective', textured: true, zbuffer: true, cull: true };
// //   const tiles = [
// //     ['Wireframe', { mode: 'wire' }],
// //     ['Solid + wireframe', { mode: 'both' }],
// //     ['Flat shading', { shading: 'flat' }],
// //     ['Gouraud shading', { shading: 'gouraud' }],
// //     ['Phong shading', {}],
// //     ['Orthographic projection', { projection: 'ortho' }],
// //     ['Perspective projection', {}],
// //     ['Texture off', { textured: false }],
// //     ['Z-buffer OFF + culling OFF', { zbuffer: false, cull: false }]
// //   ];
// //   const tw = 480, th = 300, lab = 28, cols = 3, rows = Math.ceil(tiles.length / cols);
// //   const sheet = document.createElement('canvas');
// //   sheet.width = tw * cols; sheet.height = (th + lab) * rows;
// //   const sctx = sheet.getContext('2d');
// //   sctx.fillStyle = '#05080f'; sctx.fillRect(0, 0, sheet.width, sheet.height);
// //   const tmp = document.createElement('canvas'); tmp.width = tw; tmp.height = th;
// //   const fb = GFX.createFramebuffer(tw, th);

// //   tiles.forEach(([label, over], i) => {
// //     GFX.renderScene(fb, scene, { ...base, ...over });
// //     tmp.getContext('2d').putImageData(new ImageData(fb.color, tw, th), 0, 0);
// //     const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + lab);
// //     sctx.drawImage(tmp, x, y + lab);
// //     sctx.fillStyle = '#00d4ff'; sctx.font = '14px monospace'; sctx.fillText(label, x + 8, y + 19);
// //   });
// //   g3Download(sheet, `b4-all-modes-${g3.scene === 'planet' ? g3.planet : 'solar'}.png`);
// //   showToast('Contact sheet with 9 modes saved', 'success');
// // }

// // // ── Live numbers for the Math and Shading tabs ───────────────
// // function g3Trace() {
// //   const scene = g3BuildScene(), S = g3Settings(scene), [w, h] = G3_QUALITY[g3.quality];
// //   const focusName = g3.scene === 'planet' ? G3_PLANETS[g3.planet].name : 'Earth';
// //   const obj = scene.objects.find(o => o.name === focusName) || scene.objects[0];
// //   const cm = GFX.getCameraMatrices(scene.cam, S, w / h);
// //   const phi = g3Rad(90 - g3.trace.lat), th = g3Rad(g3.trace.lon);
// //   const local = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
// //   const world = GFX.m4.mulVec4(obj.model, [...local, 1]);
// //   const viewv = GFX.m4.mulVec4(cm.view, world);
// //   const clip = GFX.m4.mulVec4(cm.proj, viewv);
// //   const ndc = [clip[0] / clip[3], clip[1] / clip[3], clip[2] / clip[3]];
// //   const screen = [(ndc[0] * 0.5 + 0.5) * w, (1 - (ndc[1] * 0.5 + 0.5)) * h];
// //   const nW = GFX.m4.mulVec4(obj.model, [...local, 0]);
// //   const lit = GFX.lightAt(world.slice(0, 3), nW.slice(0, 3), cm.eye, scene.light, S, false);
// //   const u = (((g3.trace.lon % 360) + 360) % 360) / 360, v = (90 - g3.trace.lat) / 180;
// //   const texel = [0, 0, 0, 255];
// //   if (obj.tex) GFX.sampleTex(GFX.getTexture(obj.tex), u, v, texel);
// //   const k = S.ambient + (1 - S.ambient) * lit.diffuse;
// //   const final = [0, 1, 2].map(i => Math.min(255, Math.round(texel[i] * k + 255 * lit.spec)));
// //   return { obj, cm, S, scene, local, world, viewv, clip, ndc, screen, lit, u, v, texel, k, final, w, h };
// // }

// // function g3MatTable(m, title) {
// //   const rows = [0, 1, 2, 3].map(r => `<tr>${[0, 1, 2, 3].map(c => `<td>${f3(m[r * 4 + c])}</td>`).join('')}</tr>`).join('');
// //   return `<div class="g3-matbox"><div class="g3-cap">${title}</div><table class="g3-mat">${rows}</table></div>`;
// // }
// // const g3Vec = (a, d = 3) => '(' + a.slice(0, a.length).map(x => Number(x).toFixed(d)).join(', ') + ')';

// // // ── Tab: Viewer ──────────────────────────────────────────────
// // function g3Seg(key, items, current) {
// //   return `<div class="g3-seg" role="group" data-k="${key}">${items.map(([val, label]) =>
// //     `<button type="button" class="filter-tab ${val === current ? 'active' : ''}" data-val="${val}" aria-pressed="${val === current}">${label}</button>`).join('')}</div>`;
// // }
// // function g3Range(key, label, min, max, step, val, unit = '') {
// //   return `<div class="g3-ctl"><label for="g3-${key}">${label}: <b data-for="${key}">${val}${unit}</b></label>
// //     <input id="g3-${key}" type="range" class="form-range" data-k="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
// // }
// // function g3Check(key, label, val) {
// //   return `<label class="g3-check"><input type="checkbox" data-k="${key}" ${val ? 'checked' : ''}> ${label}</label>`;
// // }
// // function g3Select(key, label, options, current) {
// //   return `<div class="g3-ctl"><label for="g3-${key}">${label}</label>
// //     <select id="g3-${key}" class="form-select" data-k="${key}">${options.map(([v, t]) => `<option value="${v}" ${v === current ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
// // }

// // function g3TabViewer() {
// //   const S = g3.S;
// //   return `
// //   <div class="g3-layout">
// //     <div class="card card-brackets g3-view">
// //       <canvas id="g3-canvas" class="g3-canvas" width="480" height="300" tabindex="0"
// //         aria-label="Interactive 3D view. Drag to orbit, scroll to zoom, arrow keys to orbit, plus and minus to zoom."></canvas>
// //       <div id="g3-stats" class="g3-stats"></div>
// //       <p class="proto-note">Drag to orbit · scroll to zoom · arrow keys and +/− also work when the view is focused. The yellow ring marks the light.</p>
// //     </div>

// //     <div class="card card-brackets g3-controls">
// //       <div class="section-title">Scene</div>
// //       ${g3Seg('scene', [['planet', 'Planet viewer'], ['solar', 'Solar system']], g3.scene)}
// //       <div id="g3-planet-only">${g3Select('planet', 'Planet', Object.entries(G3_PLANETS).map(([k, p]) => [k, p.name]), g3.planet)}</div>

// //       <div class="section-title">Render mode</div>
// //       ${g3Seg('S.mode', [['solid', 'Solid'], ['wire', 'Wireframe'], ['both', 'Solid + wire']], S.mode)}

// //       <div class="section-title">Shading</div>
// //       ${g3Seg('S.shading', [['flat', 'Flat'], ['gouraud', 'Gouraud'], ['phong', 'Phong']], S.shading)}
// //       ${g3Range('S.detail', 'Mesh detail (segments)', 6, 64, 2, S.detail)}
// //       ${g3Range('S.shininess', 'Shininess', 2, 128, 2, S.shininess)}

// //       <div class="section-title">Projection</div>
// //       ${g3Seg('S.projection', [['perspective', 'Perspective'], ['ortho', 'Orthographic']], S.projection)}
// //       ${g3Range('S.fov', 'Field of view', 20, 90, 1, S.fov, '°')}

// //       <div class="section-title">Light position</div>
// //       ${g3Range('S.lightAz', 'Around the planet', 0, 360, 1, S.lightAz, '°')}
// //       ${g3Range('S.lightEl', 'Height', -80, 80, 1, S.lightEl, '°')}
// //       <div class="proto-note" id="g3-light-note"></div>

// //       <div class="section-title">Options</div>
// //       <div class="g3-checks">
// //         ${g3Check('S.textured', 'Texture', S.textured)}
// //         ${g3Check('S.cull', 'Back-face culling', S.cull)}
// //         ${g3Check('S.zbuffer', 'Z-buffer', S.zbuffer)}
// //         ${g3Check('playing', 'Auto-rotate', g3.playing)}
// //       </div>
// //       ${g3Range('speed', 'Rotation speed', 0.2, 3, 0.1, g3.speed, '×')}
// //       ${g3Select('quality', 'Render quality', [['low', 'Low (320×200)'], ['med', 'Medium (480×300)'], ['high', 'High (640×400)']], g3.quality)}

// //       <div class="g3-actions">
// //         <button type="button" class="btn btn-secondary btn-sm" data-act="reset-cam">Reset camera</button>
// //         <button type="button" class="btn btn-secondary btn-sm" data-act="shot">Save screenshot</button>
// //         <button type="button" class="btn btn-primary btn-sm" data-act="sheet">Capture all modes</button>
// //       </div>
// //     </div>
// //   </div>`;
// // }

// // // ── Tab: Pipeline ────────────────────────────────────────────
// // function g3TabPipeline() {
// //   const groupName = { vertex: 'Vertex stage', geometry: 'Geometry stage', fragment: 'Fragment (pixel) stage', output: 'Output' };
// //   return `
// //     <div class="g3-legend">${Object.entries(groupName).map(([k, v]) => `<span class="g3-chip g3-${k}">${v}</span>`).join('')}</div>
// //     <div class="g3-pipe" role="list">
// //       ${G3_STAGES.map((s, i) => `
// //         <div class="g3-stage g3-${s.g}" role="listitem">
// //           <div class="g3-stage-n">${s.n}</div>
// //           <p>${s.d}</p>
// //           <code>${s.f}</code>
// //         </div>${i < G3_STAGES.length - 1 ? '<div class="g3-arrow" aria-hidden="true">→</div>' : ''}`).join('')}
// //     </div>
// //     <div class="card proto-card">
// //       <div class="section-title">Reading the diagram</div>
// //       <ul class="proto-list">
// //         <li>The <b>vertex stage</b> runs once per vertex. Matrices change coordinate spaces: local → world → camera → clip.</li>
// //         <li>The <b>geometry stage</b> works on whole triangles: it throws away what cannot be seen and maps the rest to pixels.</li>
// //         <li>The <b>fragment stage</b> runs once per pixel: depth test, then lighting and texturing.</li>
// //         <li>Change <b>Shading</b> in the viewer to move lighting between stages: flat = once per triangle, Gouraud = per vertex, Phong = per pixel.</li>
// //         <li>This renderer drops triangles that cross the near plane instead of clipping them. A full pipeline would split them (Sutherland–Hodgman).</li>
// //       </ul>
// //     </div>`;
// // }

// // // ── Tab: Math ────────────────────────────────────────────────
// // function g3TabMath() {
// //   const t = g3Trace(), proj = t.S.projection === 'ortho';
// //   const rows = [
// //     ['Local (mesh) position', g3Vec(t.local)],
// //     ['World  = Model × local', g3Vec(t.world)],
// //     ['Camera = View × world', g3Vec(t.viewv)],
// //     ['Clip   = Projection × camera', g3Vec(t.clip) + ` &nbsp; w = ${f3(t.clip[3])}`],
// //     ['NDC    = clip ÷ w', g3Vec(t.ndc)],
// //     ['Screen pixel', `(${t.screen[0].toFixed(1)}, ${t.screen[1].toFixed(1)}) of ${t.w}×${t.h}`]
// //   ];
// //   return `
// //     <div class="card card-brackets proto-card">
// //       <div class="section-title">Live vertex trace</div>
// //       <p>Pick a point on <b>${t.obj.name}</b> and follow it through the pipeline with the current camera and settings.</p>
// //       <div class="g3-trace-in">
// //         <label>Latitude <input type="number" class="form-input" id="g3-lat" min="-90" max="90" value="${g3.trace.lat}"></label>
// //         <label>Longitude <input type="number" class="form-input" id="g3-lon" min="-180" max="360" value="${g3.trace.lon}"></label>
// //       </div>
// //       <div class="data-table-wrap"><table class="data-table"><tbody>
// //         ${rows.map(r => `<tr><td>${r[0]}</td><td class="mono">${r[1]}</td></tr>`).join('')}
// //       </tbody></table></div>
// //       <p class="proto-note">With perspective, w equals the distance in front of the camera, so far points shrink after the divide. With orthographic, w is always 1.</p>
// //     </div>

// //     <div class="card proto-card">
// //       <div class="section-title">Current matrices (row-major, column vectors)</div>
// //       <div class="g3-mats">
// //         ${g3MatTable(t.obj.model, 'Model  M = T · Rz(tilt) · Ry(spin) · S')}
// //         ${g3MatTable(t.cm.view, 'View  V = lookAt(eye, target, up)')}
// //         ${g3MatTable(t.cm.proj, proj ? 'Projection  P (orthographic)' : 'Projection  P (perspective)')}
// //       </div>
// //     </div>

// //     <div class="g3-two">
// //       <div class="card proto-card">
// //         <div class="section-title">Projection formulas</div>
// //         <pre class="g3-pre">Perspective (fov, aspect a, near n, far f), t = 1/tan(fov/2)
// //  [ t/a  0    0            0       ]
// //  [ 0    t    0            0       ]
// //  [ 0    0   (f+n)/(n-f)  2fn/(n-f)]
// //  [ 0    0   -1            0       ]
// //  w_clip = -z_camera,  so  x_ndc = x_clip / w_clip

// // Orthographic (l, r, b, t, n, f)
// //  [ 2/(r-l) 0 0 -(r+l)/(r-l) ]
// //  [ 0 2/(t-b) 0 -(t+b)/(t-b) ]
// //  [ 0 0 -2/(f-n) -(f+n)/(f-n) ]
// //  [ 0 0 0 1 ]   w stays 1: no shrinking with distance</pre>
// //       </div>
// //       <div class="card proto-card">
// //         <div class="section-title">Z-buffer (hidden surface removal)</div>
// //         <pre class="g3-pre">depth[] = +infinity for every pixel
// // for each triangle:
// //   for each pixel (x, y) inside it:
// //     z = b0*z0 + b1*z1 + b2*z2      (NDC z, linear on screen)
// //     if z < depth[x, y]:
// //       depth[x, y] = z
// //       color[x, y] = shade(...)

// // Turn "Z-buffer" and "Back-face culling" off in
// // the viewer: far surfaces overwrite near ones.</pre>
// //       </div>
// //     </div>

// //     <div class="g3-two">
// //       <div class="card proto-card">
// //         <div class="section-title">Barycentric interpolation</div>
// //         <pre class="g3-pre">b0 = edge(v1, v2, p) / area
// // b1 = edge(v2, v0, p) / area
// // b2 = 1 - b0 - b1        (inside if all >= 0)

// // Perspective-correct attribute (u, v, normal, position):
// //  a = (b0*a0/w0 + b1*a1/w1 + b2*a2/w2)
// //    / (b0/w0 + b1/w1 + b2/w2)</pre>
// //       </div>
// //       <div class="card proto-card">
// //         <div class="section-title">Texture mapping (UV)</div>
// //         <pre class="g3-pre">Sphere vertex:  phi = v·π ,  theta = u·2π
// //  x = sin(phi)·cos(theta)
// //  y = cos(phi)
// //  z = sin(phi)·sin(theta)

// // Texel lookup:  (u, v) → bilinear blend of 4 texels
// //  u wraps around the planet, v is clamped at the poles
// // At this point: u = ${f3(t.u)} ,  v = ${f3(t.v)}</pre>
// //       </div>
// //     </div>`;
// // }

// // // ── Tab: Shading ─────────────────────────────────────────────
// // function g3TabShading() {
// //   const t = g3Trace(), L = t.lit, S = t.S;
// //   return `
// //     <div class="card card-brackets proto-card">
// //       <div class="section-title">Phong reflection model</div>
// //       <pre class="g3-pre">I = ka + (1 - ka)·(N · L) + ks·(R · V)^n        R = 2(N·L)N − L
// // N = surface normal   L = direction to light   V = direction to camera
// // ka = ambient (${S.ambient})   ks = specular strength (${S.specStrength})   n = shininess (${S.shininess})
// // final colour = texel × I  +  white × ks·(R·V)^n</pre>
// //       <p>Live numbers for the point at latitude ${g3.trace.lat}°, longitude ${g3.trace.lon}° on <b>${t.obj.name}</b> (change it on the Math tab):</p>
// //       <div class="data-table-wrap"><table class="data-table"><tbody>
// //         <tr><td>N (normal)</td><td class="mono">${g3Vec(L.N)}</td></tr>
// //         <tr><td>L (to light)</td><td class="mono">${g3Vec(L.L)}</td></tr>
// //         <tr><td>V (to camera)</td><td class="mono">${g3Vec(L.V)}</td></tr>
// //         <tr><td>R (reflection)</td><td class="mono">${g3Vec(L.R)}</td></tr>
// //         <tr><td>N · L</td><td class="mono">${f3(L.nl)} ${L.nl <= 0 ? ' (facing away from the light: only ambient)' : ''}</td></tr>
// //         <tr><td>R · V</td><td class="mono">${f3(L.rv)}</td></tr>
// //         <tr><td>Diffuse = max(N·L, 0)</td><td class="mono">${f3(L.diffuse)}</td></tr>
// //         <tr><td>Specular = ks·(R·V)^n</td><td class="mono">${f3(L.spec)}</td></tr>
// //         <tr><td>Texel colour (RGB)</td><td class="mono">${t.texel.slice(0, 3).map(Math.round).join(', ')}</td></tr>
// //         <tr><td>Light factor = ka + (1−ka)·diffuse</td><td class="mono">${f3(t.k)}</td></tr>
// //         <tr><td>Final colour (RGB)</td><td class="mono">${t.final.join(', ')} <span class="g3-swatch" style="background:rgb(${t.final.join(',')})"></span></td></tr>
// //       </tbody></table></div>
// //     </div>

// //     <div class="data-table-wrap">
// //       <table class="data-table">
// //         <thead><tr><th>Method</th><th>Lighting computed</th><th>Interpolated across the triangle</th><th>Cost</th><th>What you see</th></tr></thead>
// //         <tbody>
// //           <tr><td><b>Flat</b></td><td>Once per triangle (face normal)</td><td>Nothing: one colour</td><td>Lowest</td><td>Visible facets, blocky highlight</td></tr>
// //           <tr><td><b>Gouraud</b></td><td>At each vertex</td><td>The resulting colour</td><td>Medium</td><td>Smooth, but highlights can vanish or blur between vertices</td></tr>
// //           <tr><td><b>Phong</b></td><td>At every pixel</td><td>The normal and position</td><td>Highest</td><td>Smooth, round highlights even on a coarse mesh</td></tr>
// //         </tbody>
// //       </table>
// //     </div>
// //     <p class="proto-note">Try it: set Mesh detail to 8 in the viewer, then switch between Gouraud and Phong and watch the highlight.</p>`;
// // }

// // // ── Tab: Report checklist ────────────────────────────────────
// // function g3TabReport() {
// //   const shots = [
// //     ['Wireframe', 'Render mode: Wireframe'],
// //     ['Solid + wireframe', 'Render mode: Solid + wire'],
// //     ['Flat shading', 'Shading: Flat, Mesh detail 16'],
// //     ['Gouraud shading', 'Shading: Gouraud, Mesh detail 16'],
// //     ['Phong shading', 'Shading: Phong, Mesh detail 16'],
// //     ['Perspective vs orthographic', 'Projection toggle, same camera'],
// //     ['Texture on / off', 'Texture checkbox'],
// //     ['Z-buffer and culling off', 'Uncheck both options'],
// //     ['Light at three positions', 'Light slider: 0°, 90°, 180°'],
// //     ['UV test grid', 'Planet: UV test grid, to show texture mapping'],
// //     ['Solar system', 'Scene: Solar system']
// //   ];
// //   return `
// //     <div class="card card-brackets proto-card">
// //       <div class="section-title">Screenshots for the report</div>
// //       <p>"Capture all modes" saves one image with nine labelled tiles (wireframe, wire + solid, flat, Gouraud, Phong, orthographic, perspective, texture off, z-buffer off). Use "Save screenshot" for single views.</p>
// //       <div class="g3-actions">
// //         <button type="button" class="btn btn-primary btn-sm" data-act="sheet">Capture all modes</button>
// //         <button type="button" class="btn btn-ghost btn-sm" data-tab="viewer">Back to viewer</button>
// //       </div>
// //     </div>
// //     <div class="data-table-wrap"><table class="data-table">
// //       <thead><tr><th>Screenshot</th><th>How to set it up</th></tr></thead>
// //       <tbody>${shots.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td></tr>`).join('')}</tbody>
// //     </table></div>
// //     <div class="card proto-card" style="margin-top:var(--space-lg,24px)">
// //       <div class="section-title">Where each topic lives in the code</div>
// //       <ul class="proto-list">
// //         <li>Graphics pipeline: <code>drawObject()</code> and <code>renderScene()</code> in <code>gfx3d-engine.js</code></li>
// //         <li>3D transformations and camera: <code>m4.rotY / rotZ / scale / translate / lookAt</code></li>
// //         <li>Orthographic and perspective projection: <code>m4.ortho</code>, <code>m4.perspective</code></li>
// //         <li>Z-buffer: the <code>depth</code> array and the <code>z &gt;= depth[id]</code> test</li>
// //         <li>Flat, Gouraud, Phong: the three branches in the pixel loop, plus <code>lightAt()</code></li>
// //         <li>Meshes and texture mapping: <code>makeSphere()</code>, <code>makeRing()</code>, <code>sampleTex()</code></li>
// //         <li>Wireframe: <code>drawLine()</code> (Bresenham with depth)</li>
// //       </ul>
// //     </div>`;
// // }

// // // ── Shell, tabs, events ──────────────────────────────────────
// // const G3_TABS = [
// //   { id: 'viewer', label: '3D viewer', render: g3TabViewer },
// //   { id: 'pipeline', label: 'Pipeline', render: g3TabPipeline },
// //   { id: 'math', label: 'Projection & math', render: g3TabMath },
// //   { id: 'shading', label: 'Shading', render: g3TabShading },
// //   { id: 'report', label: 'Screenshots', render: g3TabReport }
// // ];

// // function g3RenderShell() {
// //   const container = document.getElementById('graphics3d-container');
// //   if (!container) return;
// //   const tab = G3_TABS.find(t => t.id === g3.tab) || G3_TABS[0];
// //   container.innerHTML = `
// //     <div class="page-header">
// //       <h1 class="glow-text">3D Graphics &amp; Lighting Lab</h1>
// //       <p>A software 3D renderer written from scratch: matrices, projection, z-buffer, shading and textures</p>
// //     </div>
// //     <div class="proto-tabs" role="tablist">
// //       ${G3_TABS.map(t => `<button type="button" role="tab" aria-selected="${t.id === tab.id}" class="filter-tab ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
// //     </div>
// //     <div class="proto-panel">${tab.render()}</div>`;

// //   if (tab.id === 'viewer') {
// //     g3.fb = null;                       // new canvas element: rebuild the framebuffer link
// //     g3AttachCanvas();
// //     g3SyncControls();
// //     g3StartLoop();
// //   }
// // }

// // function g3SyncControls() {
// //   const solar = g3.scene === 'solar';
// //   const po = document.getElementById('g3-planet-only');
// //   if (po) po.style.display = solar ? 'none' : '';
// //   ['S.lightAz', 'S.lightEl'].forEach(k => { const el = document.getElementById('g3-' + k); if (el) el.disabled = solar; });
// //   const note = document.getElementById('g3-light-note');
// //   if (note) note.textContent = solar ? 'In the solar system the Sun is the light, so the sliders are disabled.'
// //     : g3.planet === 'sun' ? 'The Sun glows by itself, so the light does not change it.' : '';
// // }

// // function g3SetPath(path, val) {
// //   const keys = path.split('.'); let o = g3;
// //   for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
// //   o[keys[keys.length - 1]] = val;
// // }

// // function g3Control(el) {
// //   const key = el.dataset.k; if (!key) return;
// //   let val;
// //   if (el.type === 'checkbox') val = el.checked;
// //   else if (el.type === 'range') val = Number(el.value);
// //   else val = el.value;
// //   g3SetPath(key, val);
// //   const lab = document.querySelector(`[data-for="${key}"]`);
// //   if (lab) lab.textContent = val + (el.dataset.unit || '');
// //   if (key === 'planet') Object.assign(g3.cam.planet, val === 'saturn' ? { dist: 5.6, pitch: 0.5 } : { dist: 3.6, pitch: 0.25 });
// //   if (key === 'quality') g3.fb = null;
// //   g3SyncControls();
// //   g3.dirty = true;
// // }

// // function g3AttachCanvas() {
// //   const canvas = document.getElementById('g3-canvas');
// //   if (!canvas) return;
// //   const cam = () => (g3.scene === 'planet' ? g3.cam.planet : g3.cam.solar);
// //   const limits = () => (g3.scene === 'planet' ? [1.8, 14] : [8, 60]);
// //   const zoom = f => { const [lo, hi] = limits(), c = cam(); c.dist = Math.min(hi, Math.max(lo, c.dist * f)); g3.dirty = true; };
// //   let drag = null;

// //   canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.focus(); };
// //   canvas.onpointermove = e => {
// //     if (!drag) return;
// //     const c = cam();
// //     c.yaw -= (e.clientX - drag.x) * 0.01;
// //     c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch + (e.clientY - drag.y) * 0.01));
// //     drag = { x: e.clientX, y: e.clientY }; g3.dirty = true;
// //   };
// //   canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
// //   canvas.onwheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); };
// //   canvas.onkeydown = e => {
// //     const c = cam(), step = 0.08;
// //     const handled = { ArrowLeft: () => (c.yaw += step), ArrowRight: () => (c.yaw -= step),
// //       ArrowUp: () => (c.pitch = Math.min(1.4, c.pitch + step)), ArrowDown: () => (c.pitch = Math.max(-1.4, c.pitch - step)),
// //       '+': () => zoom(0.9), '=': () => zoom(0.9), '-': () => zoom(1.1) }[e.key];
// //     if (handled) { e.preventDefault(); handled(); g3.dirty = true; }
// //   };
// // }

// // function initGraphics3D() {
// //   if (!g3.inited) {
// //     g3.inited = true;
// //     // Respect the Settings page: no automatic motion if the user turned it off.
// //     const b = document.body;
// //     if (b.classList.contains('reduced-motion') || b.classList.contains('animations-off')) g3.playing = false;
// //   }
// //   g3RenderShell();

// //   const container = document.getElementById('graphics3d-container');
// //   if (!container) return;

// //   container.onclick = e => {
// //     const t = e.target.closest('[data-tab],[data-act],.g3-seg [data-val]');
// //     if (!t) return;
// //     if (t.dataset.tab) { g3.tab = t.dataset.tab; g3RenderShell(); return; }
// //     if (t.dataset.act === 'reset-cam') {
// //       if (g3.scene === 'planet') g3.cam.planet = { yaw: 0.5, pitch: g3.planet === 'saturn' ? 0.5 : 0.25, dist: g3.planet === 'saturn' ? 5.6 : 3.6 };
// //       else g3.cam.solar = { yaw: 0.6, pitch: 0.6, dist: 26 };
// //       g3.dirty = true; return;
// //     }
// //     if (t.dataset.act === 'shot') { g3SaveShot(); return; }
// //     if (t.dataset.act === 'sheet') { g3CaptureSheet(); return; }
// //     if (t.dataset.val !== undefined) {
// //       const seg = t.closest('.g3-seg');
// //       seg.querySelectorAll('button').forEach(b => { const on = b === t; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
// //       g3SetPath(seg.dataset.k, t.dataset.val);
// //       g3SyncControls(); g3.dirty = true;
// //     }
// //   };

// //   const onInput = e => {
// //     if (e.target.id === 'g3-lat' || e.target.id === 'g3-lon') {
// //       const v = Number(e.target.value);
// //       if (Number.isFinite(v)) { g3.trace[e.target.id === 'g3-lat' ? 'lat' : 'lon'] = e.target.id === 'g3-lat' ? Math.max(-90, Math.min(90, v)) : v; }
// //       return;                       // numbers refresh when the tab is opened again, so typing is not interrupted
// //     }
// //     if (e.target.dataset && e.target.dataset.k) g3Control(e.target);
// //   };
// //   container.oninput = onInput;
// //   container.onchange = e => {
// //     if (e.target.id === 'g3-lat' || e.target.id === 'g3-lon') { g3RenderShell(); return; }   // refresh live numbers
// //     onInput(e);
// //   };
// // }

// // ============================================================
// // SpaceExplorer 2.0 — Module B4: 3D Graphics & Lighting (page)
// // Uses the hand-written engine in gfx3d-engine.js (GFX).
// // ============================================================

// const G3_QUALITY = { low: [320, 200], med: [480, 300], high: [640, 400] };

// const G3_PLANETS = {
//   mercury: { name: 'Mercury', tex: 'mercury', tilt: 0.03, spinRate: 0.4 },
//   venus:   { name: 'Venus',   tex: 'venus',   tilt: 3.4, spinRate: -0.35 },
//   earth:   { name: 'Earth',   tex: 'earth',   tilt: 23.4, spinRate: 1 },
//   mars:    { name: 'Mars',    tex: 'mars',    tilt: 25.2, spinRate: 0.97 },
//   jupiter: { name: 'Jupiter', tex: 'jupiter', tilt: 3.1, spinRate: 2.4 },
//   saturn:  { name: 'Saturn',  tex: 'saturn',  tilt: 26.7, spinRate: 2.2, ring: true },
//   uranus:  { name: 'Uranus',  tex: 'uranus',  tilt: 97.8, spinRate: -1.4 },
//   neptune: { name: 'Neptune', tex: 'neptune', tilt: 28.3, spinRate: 1.5 },
//   moon:    { name: 'Moon',    tex: 'moon',    tilt: 6.7, spinRate: 0.04 },
//   sun:     { name: 'Sun',     tex: 'sun',     tilt: 7.3, spinRate: 0.08, emissive: true },
//   checker: { name: 'UV test grid', tex: 'checker', tilt: 0 }
// };

// const G3_SOLAR = [
//   { name: 'Mercury', tex: 'mercury', tilt: 0.03, r: 0.22, a: 3.2,  spd: 1.6,  spinRate: 0.4,  ph: 0.5 },
//   { name: 'Venus',   tex: 'venus',   tilt: 3.4,   r: 0.34, a: 4.3,  spd: 1.25, spinRate: -0.35, ph: 2.9 },
//   { name: 'Earth',   tex: 'earth',   tilt: 23.4,  r: 0.40, a: 5.5,  spd: 1.0,  spinRate: 1,     ph: 2.1 },
//   { name: 'Mars',    tex: 'mars',    tilt: 25.2,  r: 0.30, a: 6.8,  spd: 0.8,  spinRate: 0.97,  ph: 4.0 },
//   { name: 'Jupiter', tex: 'jupiter', tilt: 3.1,   r: 0.85, a: 9.4,  spd: 0.45, spinRate: 2.4,   ph: 1.0 },
//   { name: 'Saturn',  tex: 'saturn',  tilt: 26.7,  r: 0.74, a: 12.0, spd: 0.32, spinRate: 2.2,   ph: 3.3, ring: true },
//   { name: 'Uranus',  tex: 'uranus',  tilt: 97.8,  r: 0.54, a: 14.7, spd: 0.23, spinRate: -1.4,  ph: 5.1 },
//   { name: 'Neptune', tex: 'neptune', tilt: 28.3,  r: 0.54, a: 17.2, spd: 0.18, spinRate: 1.5,   ph: 2.3 }
// ];

// const G3_STAGES = [
//   { g: 'vertex',   n: '1. Mesh',               d: 'Vertices, normals, UV coordinates and a triangle index list.', f: 'makeSphere(), makeRing()' },
//   { g: 'vertex',   n: '2. Model transform',    d: 'Local space to world space: scale, spin, axial tilt, move.',   f: 'm4.scale / rotY / rotZ / translate' },
//   { g: 'vertex',   n: '3. View transform',     d: 'World to camera space. The camera sits at the origin looking down -Z.', f: 'm4.lookAt()' },
//   { g: 'vertex',   n: '4. Projection',         d: 'Camera space to clip space. Perspective or orthographic.',     f: 'm4.perspective() / m4.ortho()' },
//   { g: 'geometry', n: '5. Clip and cull',      d: 'Reject triangles outside the view or facing away from the camera.', f: 'outcodes + area sign in drawObject()' },
//   { g: 'geometry', n: '6. Perspective divide', d: 'Clip space to NDC: divide x, y, z by w.',                      f: 'inv = 1 / cw in drawObject()' },
//   { g: 'geometry', n: '7. Viewport transform', d: 'NDC (-1..1) to pixel coordinates, with y flipped.',            f: 'sx, sy arrays in drawObject()' },
//   { g: 'fragment', n: '8. Rasterise',          d: 'Find the pixels inside each triangle using barycentric coordinates.', f: 'edge functions b0, b1, b2' },
//   { g: 'fragment', n: '9. Z-buffer test',      d: 'Keep a pixel only if it is nearer than what is already stored.', f: 'depth Float32Array' },
//   { g: 'fragment', n: '10. Shade + texture',   d: 'Flat, Gouraud or Phong lighting, multiplied by the UV texel.', f: 'lightAt(), sampleTex()' },
//   { g: 'output',   n: '11. Framebuffer',       d: 'The finished pixel array is copied to the canvas.',            f: 'ctx.putImageData()' }
// ];

// const g3 = {
//   tab: 'viewer', scene: 'planet', planet: 'earth', quality: 'med',
//   S: { shading: 'phong', mode: 'solid', projection: 'perspective', fov: 45, cull: true, textured: true, zbuffer: true,
//        shininess: 32, ambient: 0.15, specStrength: 0.6, detail: 32, lightAz: 50, lightEl: 20 },
//   cam: { planet: { yaw: 0.5, pitch: 0.25, dist: 3.6 }, solar: { yaw: 0.6, pitch: 0.6, dist: 34 } },
//   spin: 0.8, time: 0, playing: true, speed: 1,
//   trace: { lat: 25, lon: 40 },
//   fb: null, img: null, raf: 0, dirty: true, lastT: 0, fps: 0, inited: false, meshCache: {}, ringMesh: null
// };

// // ── Scene building ───────────────────────────────────────────
// const g3Rad = d => (d * Math.PI) / 180;
// const f3 = x => Number(x).toFixed(3);

// function g3Sphere() {
//   const d = Math.round(g3.S.detail);
//   return g3.meshCache[d] || (g3.meshCache[d] = GFX.makeSphere(Math.max(3, Math.round(d / 2)), d));
// }
// function g3Ring() { return g3.ringMesh || (g3.ringMesh = GFX.makeRing(1.3, 2.3, 96)); }

// function g3LightPos() {
//   const a = g3Rad(g3.S.lightAz), e = g3Rad(g3.S.lightEl);
//   return [7 * Math.cos(e) * Math.sin(a), 7 * Math.sin(e), 7 * Math.cos(e) * Math.cos(a)];
// }

// function g3PlanetObjects(def, pos, radius, spin) {
//   const { m4 } = GFX;
//   const T = m4.translate(pos[0], pos[1], pos[2]), tilt = m4.rotZ(g3Rad(def.tilt)), Sc = m4.scale(radius, radius, radius);
//   // Model = Translate * Tilt * Spin * Scale  (applied right to left)
//   const model = m4.mul(T, m4.mul(tilt, m4.mul(m4.rotY(spin), Sc)));
//   const objs = [{ name: def.name, mesh: g3Sphere(), tex: def.tex, model, emissive: !!def.emissive }];
//   if (def.ring) {
//     objs.push({ name: def.name + ' ring', mesh: g3Ring(), tex: 'ring', model: m4.mul(T, m4.mul(tilt, Sc)), doubleSided: true });
//   }
//   return objs;
// }

// function g3BuildScene() {
//   if (g3.scene === 'planet') {
//     return {
//       objects: g3PlanetObjects(G3_PLANETS[g3.planet], [0, 0, 0], 1, g3.spin * (G3_PLANETS[g3.planet].spinRate || 1)),
//       orbits: [], cam: { ...g3.cam.planet, target: [0, 0, 0] }, light: g3LightPos()
//     };
//   }
//   const objects = g3PlanetObjects(G3_PLANETS.sun, [0, 0, 0], 1.35, g3.spin * G3_PLANETS.sun.spinRate);
//   G3_SOLAR.forEach(p => {
//     const ang = p.ph + g3.time * p.spd * 0.5;
//     objects.push(...g3PlanetObjects(p, [p.a * Math.cos(ang), 0, p.a * Math.sin(ang)], p.r, g3.spin * p.spinRate));
//   });
//   return { objects, orbits: G3_SOLAR.map(p => p.a), cam: { ...g3.cam.solar, target: [0, 0, 0] }, light: [0, 0, 0] };
// }

// function g3Settings(scene) { return { ...g3.S, light: scene.light }; }

// // ── Rendering ────────────────────────────────────────────────
// function g3Render() {
//   const canvas = document.getElementById('g3-canvas');
//   if (!canvas) return;
//   const [w, h] = G3_QUALITY[g3.quality];
//   if (!g3.fb || g3.fb.w !== w || g3.fb.h !== h) {
//     g3.fb = GFX.createFramebuffer(w, h);
//     g3.img = new ImageData(g3.fb.color, w, h);
//     canvas.width = w; canvas.height = h;
//   }
//   const scene = g3BuildScene(), S = g3Settings(scene);
//   const { cm, stats } = GFX.renderScene(g3.fb, scene, S);
//   const ctx = canvas.getContext('2d');
//   ctx.putImageData(g3.img, 0, 0);

//   // Light marker (planet mode only): a small yellow target where the light is.
//   if (g3.scene === 'planet' && g3.planet !== 'sun') {
//     const p = GFX.projectPoint(cm.vp, scene.light, w, h);
//     if (p.visible) {
//       ctx.strokeStyle = '#ffd700'; ctx.fillStyle = '#ffd700'; ctx.lineWidth = 1.5;
//       ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke();
//       ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
//     }
//   }
//   const el = document.getElementById('g3-stats');
//   if (el) el.textContent = `Triangles ${stats.tris} · after culling ${stats.drawn} · pixels shaded ${stats.pixels.toLocaleString()} · ${g3.fps} fps`;
// }

// function g3Loop(ts) {
//   const canvas = document.getElementById('g3-canvas');
//   if (!canvas || canvas.offsetParent === null) { g3.raf = 0; return; }   // viewer hidden: stop until it is opened again
//   const dt = Math.min(0.1, (ts - (g3.lastT || ts)) / 1000);
//   g3.lastT = ts;
//   if (dt > 0) g3.fps = Math.round(g3.fps * 0.9 + (1 / dt) * 0.1);
//   if (g3.playing) { g3.spin += dt * 0.6 * g3.speed; g3.time += dt * g3.speed; g3.dirty = true; }
//   if (g3.dirty) { g3Render(); g3.dirty = false; }
//   g3.raf = requestAnimationFrame(g3Loop);
// }
// function g3StartLoop() {
//   if (g3.raf) cancelAnimationFrame(g3.raf);
//   g3.lastT = 0; g3.dirty = true;
//   g3.raf = requestAnimationFrame(g3Loop);
// }

// // ── Downloads: single screenshot and all-modes contact sheet ──
// function g3Download(canvas, filename) {
//   const done = url => { const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); };
//   if (canvas.toBlob) canvas.toBlob(b => { const u = URL.createObjectURL(b); done(u); setTimeout(() => URL.revokeObjectURL(u), 2000); });
//   else done(canvas.toDataURL('image/png'));
// }

// function g3SaveShot() {
//   if (!g3.fb) return;
//   const c = document.createElement('canvas');
//   c.width = g3.fb.w; c.height = g3.fb.h;
//   c.getContext('2d').putImageData(g3.img, 0, 0);
//   const name = `${g3.scene === 'planet' ? g3.planet : 'solar-system'}-${g3.S.shading}-${g3.S.mode}-${g3.S.projection}.png`;
//   g3Download(c, name);
//   showToast(`Saved ${name}`, 'success');
// }

// function g3CaptureSheet() {
//   const scene = g3BuildScene(), base = { ...g3Settings(scene), mode: 'solid', shading: 'phong', projection: 'perspective', textured: true, zbuffer: true, cull: true };
//   const tiles = [
//     ['Wireframe', { mode: 'wire' }],
//     ['Solid + wireframe', { mode: 'both' }],
//     ['Flat shading', { shading: 'flat' }],
//     ['Gouraud shading', { shading: 'gouraud' }],
//     ['Phong shading', {}],
//     ['Orthographic projection', { projection: 'ortho' }],
//     ['Perspective projection', {}],
//     ['Texture off', { textured: false }],
//     ['Z-buffer OFF + culling OFF', { zbuffer: false, cull: false }]
//   ];
//   const tw = 480, th = 300, lab = 28, cols = 3, rows = Math.ceil(tiles.length / cols);
//   const sheet = document.createElement('canvas');
//   sheet.width = tw * cols; sheet.height = (th + lab) * rows;
//   const sctx = sheet.getContext('2d');
//   sctx.fillStyle = '#05080f'; sctx.fillRect(0, 0, sheet.width, sheet.height);
//   const tmp = document.createElement('canvas'); tmp.width = tw; tmp.height = th;
//   const fb = GFX.createFramebuffer(tw, th);

//   tiles.forEach(([label, over], i) => {
//     GFX.renderScene(fb, scene, { ...base, ...over });
//     tmp.getContext('2d').putImageData(new ImageData(fb.color, tw, th), 0, 0);
//     const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + lab);
//     sctx.drawImage(tmp, x, y + lab);
//     sctx.fillStyle = '#00d4ff'; sctx.font = '14px monospace'; sctx.fillText(label, x + 8, y + 19);
//   });
//   g3Download(sheet, `b4-all-modes-${g3.scene === 'planet' ? g3.planet : 'solar'}.png`);
//   showToast('Contact sheet with 9 modes saved', 'success');
// }

// // ── Live numbers for the Math and Shading tabs ───────────────
// function g3Trace() {
//   const scene = g3BuildScene(), S = g3Settings(scene), [w, h] = G3_QUALITY[g3.quality];
//   const focusName = g3.scene === 'planet' ? G3_PLANETS[g3.planet].name : 'Earth';
//   const obj = scene.objects.find(o => o.name === focusName) || scene.objects[0];
//   const cm = GFX.getCameraMatrices(scene.cam, S, w / h);
//   const phi = g3Rad(90 - g3.trace.lat), th = g3Rad(g3.trace.lon);
//   const local = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
//   const world = GFX.m4.mulVec4(obj.model, [...local, 1]);
//   const viewv = GFX.m4.mulVec4(cm.view, world);
//   const clip = GFX.m4.mulVec4(cm.proj, viewv);
//   const ndc = [clip[0] / clip[3], clip[1] / clip[3], clip[2] / clip[3]];
//   const screen = [(ndc[0] * 0.5 + 0.5) * w, (1 - (ndc[1] * 0.5 + 0.5)) * h];
//   const nW = GFX.m4.mulVec4(obj.model, [...local, 0]);
//   const lit = GFX.lightAt(world.slice(0, 3), nW.slice(0, 3), cm.eye, scene.light, S, false);
//   const u = (((g3.trace.lon % 360) + 360) % 360) / 360, v = (90 - g3.trace.lat) / 180;
//   const texel = [0, 0, 0, 255];
//   if (obj.tex) GFX.sampleTex(GFX.getTexture(obj.tex), u, v, texel);
//   const k = S.ambient + (1 - S.ambient) * lit.diffuse;
//   const final = [0, 1, 2].map(i => Math.min(255, Math.round(texel[i] * k + 255 * lit.spec)));
//   return { obj, cm, S, scene, local, world, viewv, clip, ndc, screen, lit, u, v, texel, k, final, w, h };
// }

// function g3MatTable(m, title) {
//   const rows = [0, 1, 2, 3].map(r => `<tr>${[0, 1, 2, 3].map(c => `<td>${f3(m[r * 4 + c])}</td>`).join('')}</tr>`).join('');
//   return `<div class="g3-matbox"><div class="g3-cap">${title}</div><table class="g3-mat">${rows}</table></div>`;
// }
// const g3Vec = (a, d = 3) => '(' + a.slice(0, a.length).map(x => Number(x).toFixed(d)).join(', ') + ')';

// // ── Tab: Viewer ──────────────────────────────────────────────
// function g3Seg(key, items, current) {
//   return `<div class="g3-seg" role="group" data-k="${key}">${items.map(([val, label]) =>
//     `<button type="button" class="filter-tab ${val === current ? 'active' : ''}" data-val="${val}" aria-pressed="${val === current}">${label}</button>`).join('')}</div>`;
// }
// function g3Range(key, label, min, max, step, val, unit = '') {
//   return `<div class="g3-ctl"><label for="g3-${key}">${label}: <b data-for="${key}">${val}${unit}</b></label>
//     <input id="g3-${key}" type="range" class="form-range" data-k="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
// }
// function g3Check(key, label, val) {
//   return `<label class="g3-check"><input type="checkbox" data-k="${key}" ${val ? 'checked' : ''}> ${label}</label>`;
// }
// function g3Select(key, label, options, current) {
//   return `<div class="g3-ctl"><label for="g3-${key}">${label}</label>
//     <select id="g3-${key}" class="form-select" data-k="${key}">${options.map(([v, t]) => `<option value="${v}" ${v === current ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
// }

// function g3TabViewer() {
//   const S = g3.S;
//   return `
//   <div class="g3-layout">
//     <div class="card card-brackets g3-view">
//       <canvas id="g3-canvas" class="g3-canvas" width="480" height="300" tabindex="0"
//         aria-label="Interactive 3D planet viewer or animated solar system. Drag to orbit, scroll to zoom, arrow keys to orbit, plus and minus to zoom."></canvas>
//       <div id="g3-stats" class="g3-stats"></div>
//       <p class="proto-note">Drag to orbit · scroll to zoom · arrow keys and +/− also work when focused. Choose Solar system to watch all eight planets orbit the Sun.</p>
//     </div>

//     <div class="card card-brackets g3-controls">
//       <div class="section-title">Scene</div>
//       ${g3Seg('scene', [['planet', 'Planet viewer'], ['solar', 'Solar system']], g3.scene)}
//       <div id="g3-planet-only">${g3Select('planet', 'Planet', Object.entries(G3_PLANETS).map(([k, p]) => [k, p.name]), g3.planet)}</div>

//       <div class="section-title">Render mode</div>
//       ${g3Seg('S.mode', [['solid', 'Solid'], ['wire', 'Wireframe'], ['both', 'Solid + wire']], S.mode)}

//       <div class="section-title">Shading</div>
//       ${g3Seg('S.shading', [['flat', 'Flat'], ['gouraud', 'Gouraud'], ['phong', 'Phong']], S.shading)}
//       ${g3Range('S.detail', 'Mesh detail (segments)', 6, 64, 2, S.detail)}
//       ${g3Range('S.shininess', 'Shininess', 2, 128, 2, S.shininess)}

//       <div class="section-title">Projection</div>
//       ${g3Seg('S.projection', [['perspective', 'Perspective'], ['ortho', 'Orthographic']], S.projection)}
//       ${g3Range('S.fov', 'Field of view', 20, 90, 1, S.fov, '°')}

//       <div class="section-title">Light position</div>
//       ${g3Range('S.lightAz', 'Around the planet', 0, 360, 1, S.lightAz, '°')}
//       ${g3Range('S.lightEl', 'Height', -80, 80, 1, S.lightEl, '°')}
//       <div class="proto-note" id="g3-light-note"></div>

//       <div class="section-title">Options</div>
//       <div class="g3-checks">
//         ${g3Check('S.textured', 'Texture', S.textured)}
//         ${g3Check('S.cull', 'Back-face culling', S.cull)}
//         ${g3Check('S.zbuffer', 'Z-buffer', S.zbuffer)}
//         ${g3Check('playing', 'Auto-rotate', g3.playing)}
//       </div>
//       ${g3Range('speed', 'Rotation speed', 0.2, 3, 0.1, g3.speed, '×')}
//       ${g3Select('quality', 'Render quality', [['low', 'Low (320×200)'], ['med', 'Medium (480×300)'], ['high', 'High (640×400)']], g3.quality)}

//       <div class="g3-actions">
//         <button type="button" class="btn btn-secondary btn-sm" data-act="reset-cam">Reset camera</button>
//         <button type="button" class="btn btn-secondary btn-sm" data-act="shot">Save screenshot</button>
//         <button type="button" class="btn btn-primary btn-sm" data-act="sheet">Capture all modes</button>
//       </div>
//     </div>
//   </div>`;
// }

// // ── Tab: Pipeline ────────────────────────────────────────────
// function g3TabPipeline() {
//   const groupName = { vertex: 'Vertex stage', geometry: 'Geometry stage', fragment: 'Fragment (pixel) stage', output: 'Output' };
//   return `
//     <div class="g3-legend">${Object.entries(groupName).map(([k, v]) => `<span class="g3-chip g3-${k}">${v}</span>`).join('')}</div>
//     <div class="g3-pipe" role="list">
//       ${G3_STAGES.map((s, i) => `
//         <div class="g3-stage g3-${s.g}" role="listitem">
//           <div class="g3-stage-n">${s.n}</div>
//           <p>${s.d}</p>
//           <code>${s.f}</code>
//         </div>${i < G3_STAGES.length - 1 ? '<div class="g3-arrow" aria-hidden="true">→</div>' : ''}`).join('')}
//     </div>
//     <div class="card proto-card">
//       <div class="section-title">Reading the diagram</div>
//       <ul class="proto-list">
//         <li>The <b>vertex stage</b> runs once per vertex. Matrices change coordinate spaces: local → world → camera → clip.</li>
//         <li>The <b>geometry stage</b> works on whole triangles: it throws away what cannot be seen and maps the rest to pixels.</li>
//         <li>The <b>fragment stage</b> runs once per pixel: depth test, then lighting and texturing.</li>
//         <li>Change <b>Shading</b> in the viewer to move lighting between stages: flat = once per triangle, Gouraud = per vertex, Phong = per pixel.</li>
//         <li>This renderer drops triangles that cross the near plane instead of clipping them. A full pipeline would split them (Sutherland–Hodgman).</li>
//       </ul>
//     </div>`;
// }

// // ── Tab: Math ────────────────────────────────────────────────
// function g3TabMath() {
//   const t = g3Trace(), proj = t.S.projection === 'ortho';
//   const rows = [
//     ['Local (mesh) position', g3Vec(t.local)],
//     ['World  = Model × local', g3Vec(t.world)],
//     ['Camera = View × world', g3Vec(t.viewv)],
//     ['Clip   = Projection × camera', g3Vec(t.clip) + ` &nbsp; w = ${f3(t.clip[3])}`],
//     ['NDC    = clip ÷ w', g3Vec(t.ndc)],
//     ['Screen pixel', `(${t.screen[0].toFixed(1)}, ${t.screen[1].toFixed(1)}) of ${t.w}×${t.h}`]
//   ];
//   return `
//     <div class="card card-brackets proto-card">
//       <div class="section-title">Live vertex trace</div>
//       <p>Pick a point on <b>${t.obj.name}</b> and follow it through the pipeline with the current camera and settings.</p>
//       <div class="g3-trace-in">
//         <label>Latitude <input type="number" class="form-input" id="g3-lat" min="-90" max="90" value="${g3.trace.lat}"></label>
//         <label>Longitude <input type="number" class="form-input" id="g3-lon" min="-180" max="360" value="${g3.trace.lon}"></label>
//       </div>
//       <div class="data-table-wrap"><table class="data-table"><tbody>
//         ${rows.map(r => `<tr><td>${r[0]}</td><td class="mono">${r[1]}</td></tr>`).join('')}
//       </tbody></table></div>
//       <p class="proto-note">With perspective, w equals the distance in front of the camera, so far points shrink after the divide. With orthographic, w is always 1.</p>
//     </div>

//     <div class="card proto-card">
//       <div class="section-title">Current matrices (row-major, column vectors)</div>
//       <div class="g3-mats">
//         ${g3MatTable(t.obj.model, 'Model  M = T · Rz(tilt) · Ry(spin) · S')}
//         ${g3MatTable(t.cm.view, 'View  V = lookAt(eye, target, up)')}
//         ${g3MatTable(t.cm.proj, proj ? 'Projection  P (orthographic)' : 'Projection  P (perspective)')}
//       </div>
//     </div>

//     <div class="g3-two">
//       <div class="card proto-card">
//         <div class="section-title">Projection formulas</div>
//         <pre class="g3-pre">Perspective (fov, aspect a, near n, far f), t = 1/tan(fov/2)
//  [ t/a  0    0            0       ]
//  [ 0    t    0            0       ]
//  [ 0    0   (f+n)/(n-f)  2fn/(n-f)]
//  [ 0    0   -1            0       ]
//  w_clip = -z_camera,  so  x_ndc = x_clip / w_clip

// Orthographic (l, r, b, t, n, f)
//  [ 2/(r-l) 0 0 -(r+l)/(r-l) ]
//  [ 0 2/(t-b) 0 -(t+b)/(t-b) ]
//  [ 0 0 -2/(f-n) -(f+n)/(f-n) ]
//  [ 0 0 0 1 ]   w stays 1: no shrinking with distance</pre>
//       </div>
//       <div class="card proto-card">
//         <div class="section-title">Z-buffer (hidden surface removal)</div>
//         <pre class="g3-pre">depth[] = +infinity for every pixel
// for each triangle:
//   for each pixel (x, y) inside it:
//     z = b0*z0 + b1*z1 + b2*z2      (NDC z, linear on screen)
//     if z < depth[x, y]:
//       depth[x, y] = z
//       color[x, y] = shade(...)

// Turn "Z-buffer" and "Back-face culling" off in
// the viewer: far surfaces overwrite near ones.</pre>
//       </div>
//     </div>

//     <div class="g3-two">
//       <div class="card proto-card">
//         <div class="section-title">Barycentric interpolation</div>
//         <pre class="g3-pre">b0 = edge(v1, v2, p) / area
// b1 = edge(v2, v0, p) / area
// b2 = 1 - b0 - b1        (inside if all >= 0)

// Perspective-correct attribute (u, v, normal, position):
//  a = (b0*a0/w0 + b1*a1/w1 + b2*a2/w2)
//    / (b0/w0 + b1/w1 + b2/w2)</pre>
//       </div>
//       <div class="card proto-card">
//         <div class="section-title">Texture mapping (UV)</div>
//         <pre class="g3-pre">Sphere vertex:  phi = v·π ,  theta = u·2π
//  x = sin(phi)·cos(theta)
//  y = cos(phi)
//  z = sin(phi)·sin(theta)

// Texel lookup:  (u, v) → bilinear blend of 4 texels
//  u wraps around the planet, v is clamped at the poles
// At this point: u = ${f3(t.u)} ,  v = ${f3(t.v)}</pre>
//       </div>
//     </div>`;
// }

// // ── Tab: Shading ─────────────────────────────────────────────
// function g3TabShading() {
//   const t = g3Trace(), L = t.lit, S = t.S;
//   return `
//     <div class="card card-brackets proto-card">
//       <div class="section-title">Phong reflection model</div>
//       <pre class="g3-pre">I = ka + (1 - ka)·(N · L) + ks·(R · V)^n        R = 2(N·L)N − L
// N = surface normal   L = direction to light   V = direction to camera
// ka = ambient (${S.ambient})   ks = specular strength (${S.specStrength})   n = shininess (${S.shininess})
// final colour = texel × I  +  white × ks·(R·V)^n</pre>
//       <p>Live numbers for the point at latitude ${g3.trace.lat}°, longitude ${g3.trace.lon}° on <b>${t.obj.name}</b> (change it on the Math tab):</p>
//       <div class="data-table-wrap"><table class="data-table"><tbody>
//         <tr><td>N (normal)</td><td class="mono">${g3Vec(L.N)}</td></tr>
//         <tr><td>L (to light)</td><td class="mono">${g3Vec(L.L)}</td></tr>
//         <tr><td>V (to camera)</td><td class="mono">${g3Vec(L.V)}</td></tr>
//         <tr><td>R (reflection)</td><td class="mono">${g3Vec(L.R)}</td></tr>
//         <tr><td>N · L</td><td class="mono">${f3(L.nl)} ${L.nl <= 0 ? ' (facing away from the light: only ambient)' : ''}</td></tr>
//         <tr><td>R · V</td><td class="mono">${f3(L.rv)}</td></tr>
//         <tr><td>Diffuse = max(N·L, 0)</td><td class="mono">${f3(L.diffuse)}</td></tr>
//         <tr><td>Specular = ks·(R·V)^n</td><td class="mono">${f3(L.spec)}</td></tr>
//         <tr><td>Texel colour (RGB)</td><td class="mono">${t.texel.slice(0, 3).map(Math.round).join(', ')}</td></tr>
//         <tr><td>Light factor = ka + (1−ka)·diffuse</td><td class="mono">${f3(t.k)}</td></tr>
//         <tr><td>Final colour (RGB)</td><td class="mono">${t.final.join(', ')} <span class="g3-swatch" style="background:rgb(${t.final.join(',')})"></span></td></tr>
//       </tbody></table></div>
//     </div>

//     <div class="data-table-wrap">
//       <table class="data-table">
//         <thead><tr><th>Method</th><th>Lighting computed</th><th>Interpolated across the triangle</th><th>Cost</th><th>What you see</th></tr></thead>
//         <tbody>
//           <tr><td><b>Flat</b></td><td>Once per triangle (face normal)</td><td>Nothing: one colour</td><td>Lowest</td><td>Visible facets, blocky highlight</td></tr>
//           <tr><td><b>Gouraud</b></td><td>At each vertex</td><td>The resulting colour</td><td>Medium</td><td>Smooth, but highlights can vanish or blur between vertices</td></tr>
//           <tr><td><b>Phong</b></td><td>At every pixel</td><td>The normal and position</td><td>Highest</td><td>Smooth, round highlights even on a coarse mesh</td></tr>
//         </tbody>
//       </table>
//     </div>
//     <p class="proto-note">Try it: set Mesh detail to 8 in the viewer, then switch between Gouraud and Phong and watch the highlight.</p>`;
// }

// // ── Tab: Report checklist ────────────────────────────────────
// function g3TabReport() {
//   const shots = [
//     ['Wireframe', 'Render mode: Wireframe'],
//     ['Solid + wireframe', 'Render mode: Solid + wire'],
//     ['Flat shading', 'Shading: Flat, Mesh detail 16'],
//     ['Gouraud shading', 'Shading: Gouraud, Mesh detail 16'],
//     ['Phong shading', 'Shading: Phong, Mesh detail 16'],
//     ['Perspective vs orthographic', 'Projection toggle, same camera'],
//     ['Texture on / off', 'Texture checkbox'],
//     ['Z-buffer and culling off', 'Uncheck both options'],
//     ['Light at three positions', 'Light slider: 0°, 90°, 180°'],
//     ['UV test grid', 'Planet: UV test grid, to show texture mapping'],
//     ['Solar system', 'Scene: Solar system']
//   ];
//   return `
//     <div class="card card-brackets proto-card">
//       <div class="section-title">Screenshots for the report</div>
//       <p>"Capture all modes" saves one image with nine labelled tiles (wireframe, wire + solid, flat, Gouraud, Phong, orthographic, perspective, texture off, z-buffer off). Use "Save screenshot" for single views.</p>
//       <div class="g3-actions">
//         <button type="button" class="btn btn-primary btn-sm" data-act="sheet">Capture all modes</button>
//         <button type="button" class="btn btn-ghost btn-sm" data-tab="viewer">Back to viewer</button>
//       </div>
//     </div>
//     <div class="data-table-wrap"><table class="data-table">
//       <thead><tr><th>Screenshot</th><th>How to set it up</th></tr></thead>
//       <tbody>${shots.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td></tr>`).join('')}</tbody>
//     </table></div>
//     <div class="card proto-card" style="margin-top:var(--space-lg,24px)">
//       <div class="section-title">Where each topic lives in the code</div>
//       <ul class="proto-list">
//         <li>Graphics pipeline: <code>drawObject()</code> and <code>renderScene()</code> in <code>gfx3d-engine.js</code></li>
//         <li>3D transformations and camera: <code>m4.rotY / rotZ / scale / translate / lookAt</code></li>
//         <li>Orthographic and perspective projection: <code>m4.ortho</code>, <code>m4.perspective</code></li>
//         <li>Z-buffer: the <code>depth</code> array and the <code>z &gt;= depth[id]</code> test</li>
//         <li>Flat, Gouraud, Phong: the three branches in the pixel loop, plus <code>lightAt()</code></li>
//         <li>Meshes and texture mapping: <code>makeSphere()</code>, <code>makeRing()</code>, <code>sampleTex()</code></li>
//         <li>Wireframe: <code>drawLine()</code> (Bresenham with depth)</li>
//       </ul>
//     </div>`;
// }

// // ── Shell, tabs, events ──────────────────────────────────────
// const G3_TABS = [
//   { id: 'viewer', label: '3D viewer', render: g3TabViewer },
//   { id: 'pipeline', label: 'Pipeline', render: g3TabPipeline },
//   { id: 'math', label: 'Projection & math', render: g3TabMath },
//   { id: 'shading', label: 'Shading', render: g3TabShading },
//   { id: '2d', label: '2D algorithms', render: () => g2dTab() },
//   { id: 'report', label: 'Screenshots', render: g3TabReport }
// ];

// function g3RenderShell() {
//   const container = document.getElementById('graphics3d-container');
//   if (!container) return;
//   const tab = G3_TABS.find(t => t.id === g3.tab) || G3_TABS[0];
//   container.innerHTML = `
//     <div class="page-header">
//       <h1 class="glow-text">Graphics Lab</h1>
//       <p>2D raster algorithms and a 3D renderer, all written from scratch</p>
//     </div>
//     <div class="proto-tabs" role="tablist">
//       ${G3_TABS.map(t => `<button type="button" role="tab" aria-selected="${t.id === tab.id}" class="filter-tab ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
//     </div>
//     <div class="proto-panel">${tab.render()}</div>`;

//   if (typeof g2dStop === 'function') g2dStop();                         // stop any 2D flood-fill animation
//   if (tab.id === 'viewer') {
//     g3.fb = null;                       // new canvas element: rebuild the framebuffer link
//     g3AttachCanvas();
//     g3SyncControls();
//     g3StartLoop();
//   } else if (tab.id === '2d' && typeof g2dAfterRender === 'function') {
//     g2dAfterRender();                   // Module A3: 2D raster algorithms
//   }
// }

// function g3SyncControls() {
//   const solar = g3.scene === 'solar';
//   const po = document.getElementById('g3-planet-only');
//   if (po) po.style.display = solar ? 'none' : '';
//   ['S.lightAz', 'S.lightEl'].forEach(k => { const el = document.getElementById('g3-' + k); if (el) el.disabled = solar; });
//   const note = document.getElementById('g3-light-note');
//   if (note) note.textContent = solar ? 'In the solar system the Sun is the light, so the sliders are disabled.'
//     : g3.planet === 'sun' ? 'The Sun glows by itself, so the light does not change it.' : '';
// }

// function g3SetPath(path, val) {
//   const keys = path.split('.'); let o = g3;
//   for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
//   o[keys[keys.length - 1]] = val;
// }

// function g3Control(el) {
//   const key = el.dataset.k; if (!key) return;
//   let val;
//   if (el.type === 'checkbox') val = el.checked;
//   else if (el.type === 'range') val = Number(el.value);
//   else val = el.value;
//   g3SetPath(key, val);
//   const lab = document.querySelector(`[data-for="${key}"]`);
//   if (lab) lab.textContent = val + (el.dataset.unit || '');
//   if (key === 'planet') Object.assign(g3.cam.planet, val === 'saturn' ? { dist: 5.6, pitch: 0.5 } : { dist: 3.6, pitch: 0.25 });
//   if (key === 'quality') g3.fb = null;
//   g3SyncControls();
//   g3.dirty = true;
// }

// function g3AttachCanvas() {
//   const canvas = document.getElementById('g3-canvas');
//   if (!canvas) return;
//   const cam = () => (g3.scene === 'planet' ? g3.cam.planet : g3.cam.solar);
//   const limits = () => (g3.scene === 'planet' ? [1.8, 14] : [8, 60]);
//   const zoom = f => { const [lo, hi] = limits(), c = cam(); c.dist = Math.min(hi, Math.max(lo, c.dist * f)); g3.dirty = true; };
//   let drag = null;

//   canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.focus(); };
//   canvas.onpointermove = e => {
//     if (!drag) return;
//     const c = cam();
//     c.yaw -= (e.clientX - drag.x) * 0.01;
//     c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch + (e.clientY - drag.y) * 0.01));
//     drag = { x: e.clientX, y: e.clientY }; g3.dirty = true;
//   };
//   canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
//   canvas.onwheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); };
//   canvas.onkeydown = e => {
//     const c = cam(), step = 0.08;
//     const handled = { ArrowLeft: () => (c.yaw += step), ArrowRight: () => (c.yaw -= step),
//       ArrowUp: () => (c.pitch = Math.min(1.4, c.pitch + step)), ArrowDown: () => (c.pitch = Math.max(-1.4, c.pitch - step)),
//       '+': () => zoom(0.9), '=': () => zoom(0.9), '-': () => zoom(1.1) }[e.key];
//     if (handled) { e.preventDefault(); handled(); g3.dirty = true; }
//   };
// }

// function initGraphics3D() {
//   if (!g3.inited) {
//     g3.inited = true;
//     // Respect the Settings page: no automatic motion if the user turned it off.
//     const b = document.body;
//     if (b.classList.contains('reduced-motion') || b.classList.contains('animations-off')) g3.playing = false;
//   }
//   g3RenderShell();

//   const container = document.getElementById('graphics3d-container');
//   if (!container) return;

//   container.onclick = e => {
//     const t = e.target.closest('[data-tab],[data-act],.g3-seg [data-val]');
//     if (!t) return;
//     if (t.dataset.tab) { g3.tab = t.dataset.tab; g3RenderShell(); return; }
//     if (t.dataset.act === 'reset-cam') {
//       if (g3.scene === 'planet') g3.cam.planet = { yaw: 0.5, pitch: g3.planet === 'saturn' ? 0.5 : 0.25, dist: g3.planet === 'saturn' ? 5.6 : 3.6 };
//       else g3.cam.solar = { yaw: 0.6, pitch: 0.6, dist: 34 };
//       g3.dirty = true; return;
//     }
//     if (t.dataset.act === 'shot') { g3SaveShot(); return; }
//     if (t.dataset.act === 'sheet') { g3CaptureSheet(); return; }
//     if (t.dataset.val !== undefined) {
//       const seg = t.closest('.g3-seg');
//       seg.querySelectorAll('button').forEach(b => { const on = b === t; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
//       g3SetPath(seg.dataset.k, t.dataset.val);
//       g3SyncControls(); g3.dirty = true;
//     }
//   };

//   const onInput = e => {
//     if (e.target.id === 'g3-lat' || e.target.id === 'g3-lon') {
//       const v = Number(e.target.value);
//       if (Number.isFinite(v)) { g3.trace[e.target.id === 'g3-lat' ? 'lat' : 'lon'] = e.target.id === 'g3-lat' ? Math.max(-90, Math.min(90, v)) : v; }
//       return;                       // numbers refresh when the tab is opened again, so typing is not interrupted
//     }
//     if (e.target.dataset && e.target.dataset.k) g3Control(e.target);
//   };
//   container.oninput = onInput;
//   container.onchange = e => {
//     if (e.target.id === 'g3-lat' || e.target.id === 'g3-lon') { g3RenderShell(); return; }   // refresh live numbers
//     onInput(e);
//   };
// }

// ============================================================
// SpaceExplorer 2.0 — Graphics Lab (3D Engine + Module A3 + Module C3)
// ============================================================

const G3_QUALITY = { low: [320, 200], med: [480, 300], high: [640, 400] };

const G3_PLANETS = {
  mercury: { name: 'Mercury', tex: 'mercury', tilt: 0.03, spinRate: 0.4 },
  venus:   { name: 'Venus',   tex: 'venus',   tilt: 3.4, spinRate: -0.35 },
  earth:   { name: 'Earth',   tex: 'earth',   tilt: 23.4, spinRate: 1 },
  mars:    { name: 'Mars',    tex: 'mars',    tilt: 25.2, spinRate: 0.97 },
  jupiter: { name: 'Jupiter', tex: 'jupiter', tilt: 3.1, spinRate: 2.4 },
  saturn:  { name: 'Saturn',  tex: 'saturn',  tilt: 26.7, spinRate: 2.2, ring: true },
  uranus:  { name: 'Uranus',  tex: 'uranus',  tilt: 97.8, spinRate: -1.4 },
  neptune: { name: 'Neptune', tex: 'neptune', tilt: 28.3, spinRate: 1.5 },
  moon:    { name: 'Moon',    tex: 'moon',    tilt: 6.7, spinRate: 0.04 },
  sun:     { name: 'Sun',     tex: 'sun',     tilt: 7.3, spinRate: 0.08, emissive: true },
  checker: { name: 'UV test grid', tex: 'checker', tilt: 0 }
};

const G3_SOLAR = [
  { name: 'Mercury', tex: 'mercury', tilt: 0.03, r: 0.22, a: 3.2,  spd: 1.6,  spinRate: 0.4,  ph: 0.5 },
  { name: 'Venus',   tex: 'venus',   tilt: 3.4,   r: 0.34, a: 4.3,  spd: 1.25, spinRate: -0.35, ph: 2.9 },
  { name: 'Earth',   tex: 'earth',   tilt: 23.4,  r: 0.40, a: 5.5,  spd: 1.0,  spinRate: 1,     ph: 2.1 },
  { name: 'Mars',    tex: 'mars',    tilt: 25.2,  r: 0.30, a: 6.8,  spd: 0.8,  spinRate: 0.97,  ph: 4.0 },
  { name: 'Jupiter', tex: 'jupiter', tilt: 3.1,   r: 0.85, a: 9.4,  spd: 0.45, spinRate: 2.4,   ph: 1.0 },
  { name: 'Saturn',  tex: 'saturn',  tilt: 26.7,  r: 0.74, a: 12.0, spd: 0.32, spinRate: 2.2,   ph: 3.3, ring: true },
  { name: 'Uranus',  tex: 'uranus',  tilt: 97.8,  r: 0.54, a: 14.7, spd: 0.23, spinRate: -1.4,  ph: 5.1 },
  { name: 'Neptune', tex: 'neptune', tilt: 28.3,  r: 0.54, a: 17.2, spd: 0.18, spinRate: 1.5,   ph: 2.3 }
];

const G3_STAGES = [
  { g: 'vertex',   n: '1. Mesh',               d: 'Vertices, normals, UV coordinates and a triangle index list.', f: 'makeSphere(), makeRing()' },
  { g: 'vertex',   n: '2. Model transform',    d: 'Local space to world space: scale, spin, axial tilt, move.',   f: 'm4.scale / rotY / rotZ / translate' },
  { g: 'vertex',   n: '3. View transform',     d: 'World to camera space. The camera sits at the origin looking down -Z.', f: 'm4.lookAt()' },
  { g: 'vertex',   n: '4. Projection',         d: 'Camera space to clip space. Perspective or orthographic.',     f: 'm4.perspective() / m4.ortho()' },
  { g: 'geometry', n: '5. Clip and cull',      d: 'Reject triangles outside the view or facing away from the camera.', f: 'outcodes + area sign in drawObject()' },
  { g: 'geometry', n: '6. Perspective divide', d: 'Clip space to NDC: divide x, y, z by w.',                      f: 'inv = 1 / cw in drawObject()' },
  { g: 'geometry', n: '7. Viewport transform', d: 'NDC (-1..1) to pixel coordinates, with y flipped.',            f: 'sx, sy arrays in drawObject()' },
  { g: 'fragment', n: '8. Rasterise',          d: 'Find the pixels inside each triangle using barycentric coordinates.', f: 'edge functions b0, b1, b2' },
  { g: 'fragment', n: '9. Z-buffer test',      d: 'Keep a pixel only if it is nearer than what is already stored.', f: 'depth Float32Array' },
  { g: 'fragment', n: '10. Shade + texture',   d: 'Flat, Gouraud or Phong lighting, multiplied by the UV texel.', f: 'lightAt(), sampleTex()' },
  { g: 'output',   n: '11. Framebuffer',       d: 'The finished pixel array is copied to the canvas.',            f: 'ctx.putImageData()' }
];

const g3 = {
  tab: 'viewer', scene: 'planet', planet: 'earth', quality: 'med',
  S: { shading: 'phong', mode: 'solid', projection: 'perspective', fov: 45, cull: true, textured: true, zbuffer: true,
       shininess: 32, ambient: 0.15, specStrength: 0.6, detail: 32, lightAz: 50, lightEl: 20 },
  cam: { planet: { yaw: 0.5, pitch: 0.25, dist: 3.6 }, solar: { yaw: 0.6, pitch: 0.6, dist: 34 } },
  spin: 0.8, time: 0, playing: true, speed: 1,
  trace: { lat: 25, lon: 40 },
  fb: null, img: null, raf: 0, dirty: true, lastT: 0, fps: 0, inited: false, meshCache: {}, ringMesh: null
};

// ── Scene building ───────────────────────────────────────────
const g3Rad = d => (d * Math.PI) / 180;
const f3 = x => Number(x).toFixed(3);

function g3Sphere() {
  const d = Math.round(g3.S.detail);
  return g3.meshCache[d] || (g3.meshCache[d] = GFX.makeSphere(Math.max(3, Math.round(d / 2)), d));
}
function g3Ring() { return g3.ringMesh || (g3.ringMesh = GFX.makeRing(1.3, 2.3, 96)); }

function g3LightPos() {
  const a = g3Rad(g3.S.lightAz), e = g3Rad(g3.S.lightEl);
  return [7 * Math.cos(e) * Math.sin(a), 7 * Math.sin(e), 7 * Math.cos(e) * Math.cos(a)];
}

function g3PlanetObjects(def, pos, radius, spin) {
  const { m4 } = GFX;
  const T = m4.translate(pos[0], pos[1], pos[2]), tilt = m4.rotZ(g3Rad(def.tilt)), Sc = m4.scale(radius, radius, radius);
  const model = m4.mul(T, m4.mul(tilt, m4.mul(m4.rotY(spin), Sc)));
  const objs = [{ name: def.name, mesh: g3Sphere(), tex: def.tex, model, emissive: !!def.emissive }];
  if (def.ring) {
    objs.push({ name: def.name + ' ring', mesh: g3Ring(), tex: 'ring', model: m4.mul(T, m4.mul(tilt, Sc)), doubleSided: true });
  }
  return objs;
}

function g3BuildScene() {
  if (g3.scene === 'planet') {
    return {
      objects: g3PlanetObjects(G3_PLANETS[g3.planet], [0, 0, 0], 1, g3.spin * (G3_PLANETS[g3.planet].spinRate || 1)),
      orbits: [], cam: { ...g3.cam.planet, target: [0, 0, 0] }, light: g3LightPos()
    };
  }
  const objects = g3PlanetObjects(G3_PLANETS.sun, [0, 0, 0], 1.35, g3.spin * G3_PLANETS.sun.spinRate);
  G3_SOLAR.forEach(p => {
    const ang = p.ph + g3.time * p.spd * 0.5;
    objects.push(...g3PlanetObjects(p, [p.a * Math.cos(ang), 0, p.a * Math.sin(ang)], p.r, g3.spin * p.spinRate));
  });
  return { objects, orbits: G3_SOLAR.map(p => p.a), cam: { ...g3.cam.solar, target: [0, 0, 0] }, light: [0, 0, 0] };
}

function g3Settings(scene) { return { ...g3.S, light: scene.light }; }

// ── Rendering ────────────────────────────────────────────────
function g3Render() {
  const canvas = document.getElementById('g3-canvas');
  if (!canvas) return;
  const [w, h] = G3_QUALITY[g3.quality];
  if (!g3.fb || g3.fb.w !== w || g3.fb.h !== h) {
    g3.fb = GFX.createFramebuffer(w, h);
    g3.img = new ImageData(g3.fb.color, w, h);
    canvas.width = w; canvas.height = h;
  }
  const scene = g3BuildScene(), S = g3Settings(scene);
  const { cm, stats } = GFX.renderScene(g3.fb, scene, S);
  const ctx = canvas.getContext('2d');
  ctx.putImageData(g3.img, 0, 0);

  if (g3.scene === 'planet' && g3.planet !== 'sun') {
    const p = GFX.projectPoint(cm.vp, scene.light, w, h);
    if (p.visible) {
      ctx.strokeStyle = '#ffd700'; ctx.fillStyle = '#ffd700'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  const el = document.getElementById('g3-stats');
  if (el) el.textContent = `Triangles ${stats.tris} · after culling ${stats.drawn} · pixels shaded ${stats.pixels.toLocaleString()} · ${g3.fps} fps`;
}

function g3Loop(ts) {
  const canvas = document.getElementById('g3-canvas');
  if (!canvas || canvas.offsetParent === null) { g3.raf = 0; return; }
  const dt = Math.min(0.1, (ts - (g3.lastT || ts)) / 1000);
  g3.lastT = ts;
  if (dt > 0) g3.fps = Math.round(g3.fps * 0.9 + (1 / dt) * 0.1);
  if (g3.playing) { g3.spin += dt * 0.6 * g3.speed; g3.time += dt * g3.speed; g3.dirty = true; }
  if (g3.dirty) { g3Render(); g3.dirty = false; }
  g3.raf = requestAnimationFrame(g3Loop);
}
function g3StartLoop() {
  if (g3.raf) cancelAnimationFrame(g3.raf);
  g3.lastT = 0; g3.dirty = true;
  g3.raf = requestAnimationFrame(g3Loop);
}

// ── Downloads ────────────────────────────────────────────────
function g3Download(canvas, filename) {
  const done = url => { const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); };
  if (canvas.toBlob) canvas.toBlob(b => { const u = URL.createObjectURL(b); done(u); setTimeout(() => URL.revokeObjectURL(u), 2000); });
  else done(canvas.toDataURL('image/png'));
}

function g3SaveShot() {
  if (!g3.fb) return;
  const c = document.createElement('canvas');
  c.width = g3.fb.w; c.height = g3.fb.h;
  c.getContext('2d').putImageData(g3.img, 0, 0);
  const name = `${g3.scene === 'planet' ? g3.planet : 'solar-system'}-${g3.S.shading}-${g3.S.mode}-${g3.S.projection}.png`;
  g3Download(c, name);
  showToast(`Saved ${name}`, 'success');
}

function g3CaptureSheet() {
  const scene = g3BuildScene(), base = { ...g3Settings(scene), mode: 'solid', shading: 'phong', projection: 'perspective', textured: true, zbuffer: true, cull: true };
  const tiles = [
    ['Wireframe', { mode: 'wire' }],
    ['Solid + wireframe', { mode: 'both' }],
    ['Flat shading', { shading: 'flat' }],
    ['Gouraud shading', { shading: 'gouraud' }],
    ['Phong shading', {}],
    ['Orthographic projection', { projection: 'ortho' }],
    ['Perspective projection', {}],
    ['Texture off', { textured: false }],
    ['Z-buffer OFF + culling OFF', { zbuffer: false, cull: false }]
  ];
  const tw = 480, th = 300, lab = 28, cols = 3, rows = Math.ceil(tiles.length / cols);
  const sheet = document.createElement('canvas');
  sheet.width = tw * cols; sheet.height = (th + lab) * rows;
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#05080f'; sctx.fillRect(0, 0, sheet.width, sheet.height);
  const tmp = document.createElement('canvas'); tmp.width = tw; tmp.height = th;
  const fb = GFX.createFramebuffer(tw, th);

  tiles.forEach(([label, over], i) => {
    GFX.renderScene(fb, scene, { ...base, ...over });
    tmp.getContext('2d').putImageData(new ImageData(fb.color, tw, th), 0, 0);
    const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + lab);
    sctx.drawImage(tmp, x, y + lab);
    sctx.fillStyle = '#00d4ff'; sctx.font = '14px monospace'; sctx.fillText(label, x + 8, y + 19);
  });
  g3Download(sheet, `b4-all-modes-${g3.scene === 'planet' ? g3.planet : 'solar'}.png`);
  showToast('Contact sheet with 9 modes saved', 'success');
}

// ── Live numbers for Math and Shading tabs ───────────────────
function g3Trace() {
  const scene = g3BuildScene(), S = g3Settings(scene), [w, h] = G3_QUALITY[g3.quality];
  const focusName = g3.scene === 'planet' ? G3_PLANETS[g3.planet].name : 'Earth';
  const obj = scene.objects.find(o => o.name === focusName) || scene.objects[0];
  const cm = GFX.getCameraMatrices(scene.cam, S, w / h);
  const phi = g3Rad(90 - g3.trace.lat), th = g3Rad(g3.trace.lon);
  const local = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
  const world = GFX.m4.mulVec4(obj.model, [...local, 1]);
  const viewv = GFX.m4.mulVec4(cm.view, world);
  const clip = GFX.m4.mulVec4(cm.proj, viewv);
  const ndc = [clip[0] / clip[3], clip[1] / clip[3], clip[2] / clip[3]];
  const screen = [(ndc[0] * 0.5 + 0.5) * w, (1 - (ndc[1] * 0.5 + 0.5)) * h];
  const nW = GFX.m4.mulVec4(obj.model, [...local, 0]);
  const lit = GFX.lightAt(world.slice(0, 3), nW.slice(0, 3), cm.eye, scene.light, S, false);
  const u = (((g3.trace.lon % 360) + 360) % 360) / 360, v = (90 - g3.trace.lat) / 180;
  const texel = [0, 0, 0, 255];
  if (obj.tex) GFX.sampleTex(GFX.getTexture(obj.tex), u, v, texel);
  const k = S.ambient + (1 - S.ambient) * lit.diffuse;
  const final = [0, 1, 2].map(i => Math.min(255, Math.round(texel[i] * k + 255 * lit.spec)));
  return { obj, cm, S, scene, local, world, viewv, clip, ndc, screen, lit, u, v, texel, k, final, w, h };
}

function g3MatTable(m, title) {
  const rows = [0, 1, 2, 3].map(r => `<tr>${[0, 1, 2, 3].map(c => `<td>${f3(m[r * 4 + c])}</td>`).join('')}</tr>`).join('');
  return `<div class="g3-matbox"><div class="g3-cap">${title}</div><table class="g3-mat">${rows}</table></div>`;
}
const g3Vec = (a, d = 3) => '(' + a.slice(0, a.length).map(x => Number(x).toFixed(d)).join(', ') + ')';

// ── UI helpers ───────────────────────────────────────────────
function g3Seg(key, items, current) {
  return `<div class="g3-seg" role="group" data-k="${key}">${items.map(([val, label]) =>
    `<button type="button" class="filter-tab ${val === current ? 'active' : ''}" data-val="${val}" aria-pressed="${val === current}">${label}</button>`).join('')}</div>`;
}
function g3Range(key, label, min, max, step, val, unit = '') {
  return `<div class="g3-ctl"><label for="g3-${key}">${label}: <b data-for="${key}">${val}${unit}</b></label>
    <input id="g3-${key}" type="range" class="form-range" data-k="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
}
function g3Check(key, label, val) {
  return `<label class="g3-check"><input type="checkbox" data-k="${key}" ${val ? 'checked' : ''}> ${label}</label>`;
}
function g3Select(key, label, options, current) {
  return `<div class="g3-ctl"><label for="g3-${key}">${label}</label>
    <select id="g3-${key}" class="form-select" data-k="${key}">${options.map(([v, t]) => `<option value="${v}" ${v === current ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
}

// ── Tab: Viewer ──────────────────────────────────────────────
function g3TabViewer() {
  const S = g3.S;
  return `
  <div class="g3-layout">
    <div class="card card-brackets g3-view">
      <canvas id="g3-canvas" class="g3-canvas" width="480" height="300" tabindex="0"
        aria-label="Interactive 3D planet viewer or animated solar system. Drag to orbit, scroll to zoom, arrow keys to orbit, plus and minus to zoom."></canvas>
      <div id="g3-stats" class="g3-stats"></div>
      <p class="proto-note">Drag to orbit · scroll to zoom · arrow keys and +/− also work when focused. Choose Solar system to watch all eight planets orbit the Sun.</p>
    </div>

    <div class="card card-brackets g3-controls">
      <div class="section-title">Scene</div>
      ${g3Seg('scene', [['planet', 'Planet viewer'], ['solar', 'Solar system']], g3.scene)}
      <div id="g3-planet-only">${g3Select('planet', 'Planet', Object.entries(G3_PLANETS).map(([k, p]) => [k, p.name]), g3.planet)}</div>

      <div class="section-title">Render mode</div>
      ${g3Seg('S.mode', [['solid', 'Solid'], ['wire', 'Wireframe'], ['both', 'Solid + wire']], S.mode)}

      <div class="section-title">Shading</div>
      ${g3Seg('S.shading', [['flat', 'Flat'], ['gouraud', 'Gouraud'], ['phong', 'Phong']], S.shading)}
      ${g3Range('S.detail', 'Mesh detail (segments)', 6, 64, 2, S.detail)}
      ${g3Range('S.shininess', 'Shininess', 2, 128, 2, S.shininess)}

      <div class="section-title">Projection</div>
      ${g3Seg('S.projection', [['perspective', 'Perspective'], ['ortho', 'Orthographic']], S.projection)}
      ${g3Range('S.fov', 'Field of view', 20, 90, 1, S.fov, '°')}

      <div class="section-title">Light position</div>
      ${g3Range('S.lightAz', 'Around the planet', 0, 360, 1, S.lightAz, '°')}
      ${g3Range('S.lightEl', 'Height', -80, 80, 1, S.lightEl, '°')}
      <div class="proto-note" id="g3-light-note"></div>

      <div class="section-title">Options</div>
      <div class="g3-checks">
        ${g3Check('S.textured', 'Texture', S.textured)}
        ${g3Check('S.cull', 'Back-face culling', S.cull)}
        ${g3Check('S.zbuffer', 'Z-buffer', S.zbuffer)}
        ${g3Check('playing', 'Auto-rotate', g3.playing)}
      </div>
      ${g3Range('speed', 'Rotation speed', 0.2, 3, 0.1, g3.speed, '×')}
      ${g3Select('quality', 'Render quality', [['low', 'Low (320×200)'], ['med', 'Medium (480×300)'], ['high', 'High (640×400)']], g3.quality)}

      <div class="g3-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-act="reset-cam">Reset camera</button>
        <button type="button" class="btn btn-secondary btn-sm" data-act="shot">Save screenshot</button>
        <button type="button" class="btn btn-primary btn-sm" data-act="sheet">Capture all modes</button>
      </div>
    </div>
  </div>`;
}

// ── Tab: Pipeline ────────────────────────────────────────────
function g3TabPipeline() {
  const groupName = { vertex: 'Vertex stage', geometry: 'Geometry stage', fragment: 'Fragment (pixel) stage', output: 'Output' };
  return `
    <div class="g3-legend">${Object.entries(groupName).map(([k, v]) => `<span class="g3-chip g3-${k}">${v}</span>`).join('')}</div>
    <div class="g3-pipe" role="list">
      ${G3_STAGES.map((s, i) => `
        <div class="g3-stage g3-${s.g}" role="listitem">
          <div class="g3-stage-n">${s.n}</div>
          <p>${s.d}</p>
          <code>${s.f}</code>
        </div>${i < G3_STAGES.length - 1 ? '<div class="g3-arrow" aria-hidden="true">→</div>' : ''}`).join('')}
    </div>
    <div class="card proto-card">
      <div class="section-title">Reading the diagram</div>
      <ul class="proto-list">
        <li>The <b>vertex stage</b> runs once per vertex. Matrices change coordinate spaces: local → world → camera → clip.</li>
        <li>The <b>geometry stage</b> works on whole triangles: it throws away what cannot be seen and maps the rest to pixels.</li>
        <li>The <b>fragment stage</b> runs once per pixel: depth test, then lighting and texturing.</li>
        <li>Change <b>Shading</b> in the viewer to move lighting between stages: flat = once per triangle, Gouraud = per vertex, Phong = per pixel.</li>
        <li>This renderer drops triangles that cross the near plane instead of clipping them. A full pipeline would split them (Sutherland–Hodgman).</li>
      </ul>
    </div>`;
}

// ── Tab: Math ────────────────────────────────────────────────
function g3TabMath() {
  const t = g3Trace(), proj = t.S.projection === 'ortho';
  const rows = [
    ['Local (mesh) position', g3Vec(t.local)],
    ['World  = Model × local', g3Vec(t.world)],
    ['Camera = View × world', g3Vec(t.viewv)],
    ['Clip   = Projection × camera', g3Vec(t.clip) + ` &nbsp; w = ${f3(t.clip[3])}`],
    ['NDC    = clip ÷ w', g3Vec(t.ndc)],
    ['Screen pixel', `(${t.screen[0].toFixed(1)}, ${t.screen[1].toFixed(1)}) of ${t.w}×${t.h}`]
  ];
  return `
    <div class="card card-brackets proto-card">
      <div class="section-title">Live vertex trace</div>
      <p>Pick a point on <b>${t.obj.name}</b> and follow it through the pipeline with the current camera and settings.</p>
      <div class="g3-trace-in">
        <label>Latitude <input type="number" class="form-input" id="g3-lat" min="-90" max="90" value="${g3.trace.lat}"></label>
        <label>Longitude <input type="number" class="form-input" id="g3-lon" min="-180" max="360" value="${g3.trace.lon}"></label>
      </div>
      <div class="data-table-wrap"><table class="data-table"><tbody>
        ${rows.map(r => `<tr><td>${r[0]}</td><td class="mono">${r[1]}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="proto-note">With perspective, w equals the distance in front of the camera, so far points shrink after the divide. With orthographic, w is always 1.</p>
    </div>

    <div class="card proto-card">
      <div class="section-title">Current matrices (row-major, column vectors)</div>
      <div class="g3-mats">
        ${g3MatTable(t.obj.model, 'Model  M = T · Rz(tilt) · Ry(spin) · S')}
        ${g3MatTable(t.cm.view, 'View  V = lookAt(eye, target, up)')}
        ${g3MatTable(t.cm.proj, proj ? 'Projection  P (orthographic)' : 'Projection  P (perspective)')}
      </div>
    </div>

    <div class="g3-two">
      <div class="card proto-card">
        <div class="section-title">Projection formulas</div>
        <pre class="g3-pre">Perspective (fov, aspect a, near n, far f), t = 1/tan(fov/2)
 [ t/a  0    0            0       ]
 [ 0    t    0            0       ]
 [ 0    0   (f+n)/(n-f)  2fn/(n-f)]
 [ 0    0   -1            0       ]
 w_clip = -z_camera,  so  x_ndc = x_clip / w_clip

Orthographic (l, r, b, t, n, f)
 [ 2/(r-l) 0 0 -(r+l)/(r-l) ]
 [ 0 2/(t-b) 0 -(t+b)/(t-b) ]
 [ 0 0 -2/(f-n) -(f+n)/(f-n) ]
 [ 0 0 0 1 ]   w stays 1: no shrinking with distance</pre>
      </div>
      <div class="card proto-card">
        <div class="section-title">Z-buffer (hidden surface removal)</div>
        <pre class="g3-pre">depth[] = +infinity for every pixel
for each triangle:
  for each pixel (x, y) inside it:
    z = b0*z0 + b1*z1 + b2*z2      (NDC z, linear on screen)
    if z < depth[x, y]:
      depth[x, y] = z
      color[x, y] = shade(...)

Turn "Z-buffer" and "Back-face culling" off in
the viewer: far surfaces overwrite near ones.</pre>
      </div>
    </div>

    <div class="g3-two">
      <div class="card proto-card">
        <div class="section-title">Barycentric interpolation</div>
        <pre class="g3-pre">b0 = edge(v1, v2, p) / area
b1 = edge(v2, v0, p) / area
b2 = 1 - b0 - b1        (inside if all >= 0)

Perspective-correct attribute (u, v, normal, position):
 a = (b0*a0/w0 + b1*a1/w1 + b2*a2/w2)
   / (b0/w0 + b1/w1 + b2/w2)</pre>
      </div>
      <div class="card proto-card">
        <div class="section-title">Texture mapping (UV)</div>
        <pre class="g3-pre">Sphere vertex:  phi = v·π ,  theta = u·2π
 x = sin(phi)·cos(theta)
 y = cos(phi)
 z = sin(phi)·sin(theta)

Texel lookup:  (u, v) → bilinear blend of 4 texels
 u wraps around the planet, v is clamped at the poles
At this point: u = ${f3(t.u)} ,  v = ${f3(t.v)}</pre>
      </div>
    </div>`;
}

// ── Tab: Shading ─────────────────────────────────────────────
function g3TabShading() {
  const t = g3Trace(), L = t.lit, S = t.S;
  return `
    <div class="card card-brackets proto-card">
      <div class="section-title">Phong reflection model</div>
      <pre class="g3-pre">I = ka + (1 - ka)·(N · L) + ks·(R · V)^n        R = 2(N·L)N − L
N = surface normal   L = direction to light   V = direction to camera
ka = ambient (${S.ambient})   ks = specular strength (${S.specStrength})   n = shininess (${S.shininess})
final colour = texel × I  +  white × ks·(R·V)^n</pre>
      <p>Live numbers for the point at latitude ${g3.trace.lat}°, longitude ${g3.trace.lon}° on <b>${t.obj.name}</b> (change it on the Math tab):</p>
      <div class="data-table-wrap"><table class="data-table"><tbody>
        <tr><td>N (normal)</td><td class="mono">${g3Vec(L.N)}</td></tr>
        <tr><td>L (to light)</td><td class="mono">${g3Vec(L.L)}</td></tr>
        <tr><td>V (to camera)</td><td class="mono">${g3Vec(L.V)}</td></tr>
        <tr><td>R (reflection)</td><td class="mono">${g3Vec(L.R)}</td></tr>
        <tr><td>N · L</td><td class="mono">${f3(L.nl)} ${L.nl <= 0 ? ' (facing away from the light: only ambient)' : ''}</td></tr>
        <tr><td>R · V</td><td class="mono">${f3(L.rv)}</td></tr>
        <tr><td>Diffuse = max(N·L, 0)</td><td class="mono">${f3(L.diffuse)}</td></tr>
        <tr><td>Specular = ks·(R·V)^n</td><td class="mono">${f3(L.spec)}</td></tr>
        <tr><td>Texel colour (RGB)</td><td class="mono">${t.texel.slice(0, 3).map(Math.round).join(', ')}</td></tr>
        <tr><td>Light factor = ka + (1−ka)·diffuse</td><td class="mono">${f3(t.k)}</td></tr>
        <tr><td>Final colour (RGB)</td><td class="mono">${t.final.join(', ')} <span class="g3-swatch" style="background:rgb(${t.final.join(',')})"></span></td></tr>
      </tbody></table></div>
    </div>

    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Method</th><th>Lighting computed</th><th>Interpolated across the triangle</th><th>Cost</th><th>What you see</th></tr></thead>
        <tbody>
          <tr><td><b>Flat</b></td><td>Once per triangle (face normal)</td><td>Nothing: one colour</td><td>Lowest</td><td>Visible facets, blocky highlight</td></tr>
          <tr><td><b>Gouraud</b></td><td>At each vertex</td><td>The resulting colour</td><td>Medium</td><td>Smooth, but highlights can vanish or blur between vertices</td></tr>
          <tr><td><b>Phong</b></td><td>At every pixel</td><td>The normal and position</td><td>Highest</td><td>Smooth, round highlights even on a coarse mesh</td></tr>
        </tbody>
      </table>
    </div>
    <p class="proto-note">Try it: set Mesh detail to 8 in the viewer, then switch between Gouraud and Phong and watch the highlight.</p>`;
}

// ── Tab: Module C3 (Rocket Launch, Particle Exhaust & fBm Shader) ──
let c3RafId = null;
let c3Particles = [];
let c3IsLaunching = false;
let c3ShaderIntensity = 1.0;
let c3Gl = null;
let c3GlUniforms = null;

function g3TabEffects() {
  return `
    <div class="card card-brackets proto-card c3-effects-panel" id="c3-effects-panel" style="margin-top:0">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
        <div class="section-title" style="margin:0">Module C3 · Rocket Launch, Exhaust Particles &amp; fBm Shader</div>
        <span class="c3-meta-tag" id="c3-telemetry-readout">PAD READY · EASE: CUBIC-BEZIER(0.32, 0.04, 0.24, 1)</span>
      </div>
      <div class="c3-stage-wrap" id="c3-stage-wrap">
        <canvas class="c3-shader-canvas" id="c3-shader-canvas"></canvas>
        <canvas class="c3-particle-canvas" id="c3-particle-canvas"></canvas>
        <div class="c3-rocket-actor" id="c3-rocket-actor" aria-label="Launch vehicle">
          <div class="c3-rocket-body" id="c3-rocket-body">🚀</div>
          <div class="c3-exhaust-cone" id="c3-exhaust-cone"></div>
        </div>
      </div>
      <div class="c3-controls-bar">
        <button type="button" class="btn btn-primary btn-sm" id="c3-launch-btn">🔥 IGNITE &amp; LAUNCH</button>
        <button type="button" class="btn btn-ghost btn-sm" id="c3-reset-btn">↩ RESET PAD</button>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.75rem;color:var(--text-secondary);margin-left:6px">
          Shader fBm Gain
          <input type="range" id="c3-shader-gain" min="0.2" max="2.0" step="0.1" value="${c3ShaderIntensity}">
        </label>
      </div>
    </div>`;
}

function c3Stop() {
  if (c3RafId) { cancelAnimationFrame(c3RafId); c3RafId = null; }
  c3IsLaunching = false;
  c3Particles = [];
}

function c3AfterRender() {
  const launchBtn = document.getElementById('c3-launch-btn');
  const resetBtn  = document.getElementById('c3-reset-btn');
  const gainInput = document.getElementById('c3-shader-gain');

  if (launchBtn) launchBtn.onclick = triggerC3RocketLaunch;
  if (resetBtn)  resetBtn.onclick  = resetC3RocketPad;
  if (gainInput) {
    gainInput.oninput = () => { c3ShaderIntensity = parseFloat(gainInput.value) || 1.0; };
  }

  resizeC3Canvases();
  initC3WebGLShader();
  startC3Loop();
}

function triggerC3RocketLaunch() {
  const rocket = document.getElementById('c3-rocket-actor');
  const readout = document.getElementById('c3-telemetry-readout');
  if (!rocket) return;

  rocket.classList.remove('launching');
  void rocket.offsetWidth;
  rocket.classList.add('launching');
  c3IsLaunching = true;
  spawnC3Burst(36);
  if (readout) readout.textContent = 'LIFTOFF · KEYFRAME ASCENT (3.4s)';

  clearTimeout(triggerC3RocketLaunch._timer);
  triggerC3RocketLaunch._timer = setTimeout(() => {
    c3IsLaunching = false;
    if (readout) readout.textContent = 'ORBITAL TRAJECTORY · NOMINAL';
  }, 3400);
}

function resetC3RocketPad() {
  const rocket = document.getElementById('c3-rocket-actor');
  const readout = document.getElementById('c3-telemetry-readout');
  c3IsLaunching = false;
  c3Particles = [];
  if (rocket) { rocket.classList.remove('launching'); void rocket.offsetWidth; }
  if (readout) readout.textContent = 'PAD READY · EASE: CUBIC-BEZIER(0.32, 0.04, 0.24, 1)';
}

function resizeC3Canvases() {
  const wrap = document.getElementById('c3-stage-wrap');
  const glCanvas = document.getElementById('c3-shader-canvas');
  const pCanvas = document.getElementById('c3-particle-canvas');
  if (!wrap || !glCanvas || !pCanvas) return;

  const rect = wrap.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(200, Math.floor(rect.height));

  glCanvas.width = pCanvas.width = w;
  glCanvas.height = pCanvas.height = h;
  if (c3Gl) c3Gl.viewport(0, 0, w, h);
}

function initC3WebGLShader() {
  const canvas = document.getElementById('c3-shader-canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return;
  c3Gl = gl;

  const vsSource = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;
  const fsSource = `
    precision mediump float;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_gain;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float sum = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        sum += amp * vnoise(p);
        p *= 2.02;
        amp *= 0.5;
      }
      return sum;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res.xy;
      vec2 q = uv * 4.5;
      float n1 = fbm(q + vec2(0.0, -u_time * 0.14));
      float n2 = fbm(q * 1.8 - vec2(u_time * 0.08, u_time * 0.22));
      float nebula = smoothstep(0.28, 0.85, n1 * 0.65 + n2 * 0.55) * u_gain;

      vec3 deepSpace = vec3(0.02, 0.03, 0.08);
      vec3 cyanNebula = vec3(0.0, 0.72, 1.0) * nebula * 0.55;
      vec3 warmCore = vec3(1.0, 0.42, 0.12) * pow(nebula, 2.4) * 0.45;
      float star = step(0.996, hash21(floor(gl_FragCoord.xy * 0.5)));

      gl_FragColor = vec4(deepSpace + cyanNebula + warmCore + vec3(star * 0.85), 1.0);
    }
  `;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  c3GlUniforms = {
    res: gl.getUniformLocation(prog, 'u_res'),
    time: gl.getUniformLocation(prog, 'u_time'),
    gain: gl.getUniformLocation(prog, 'u_gain')
  };
}

function spawnC3ExhaustParticle(x, y, burst = false) {
  const spread = burst ? 130 : 48;
  const speedY = burst ? (90 + Math.random() * 140) : (65 + Math.random() * 95);
  c3Particles.push({
    x, y,
    vx: (Math.random() - 0.5) * spread,
    vy: speedY,
    radius: burst ? (4 + Math.random() * 6) : (2.5 + Math.random() * 4),
    age: 0,
    maxLife: 0.35 + Math.random() * 0.45
  });
}

function spawnC3Burst(count) {
  const rocket = document.getElementById('c3-rocket-actor');
  const wrap = document.getElementById('c3-stage-wrap');
  if (!rocket || !wrap) return;
  const rRect = rocket.getBoundingClientRect();
  const wRect = wrap.getBoundingClientRect();
  const ox = rRect.left - wRect.left + rRect.width / 2;
  const oy = rRect.bottom - wRect.top - 6;
  for (let i = 0; i < count; i++) spawnC3ExhaustParticle(ox, oy, true);
}

function updateAndDrawC3Particles(dt) {
  const canvas = document.getElementById('c3-particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rocket = document.getElementById('c3-rocket-actor');
  const wrap = document.getElementById('c3-stage-wrap');
  if (c3IsLaunching && rocket && wrap) {
    const rRect = rocket.getBoundingClientRect();
    const wRect = wrap.getBoundingClientRect();
    const ox = rRect.left - wRect.left + rRect.width / 2;
    const oy = rRect.bottom - wRect.top - 6;
    for (let i = 0; i < 3; i++) spawnC3ExhaustParticle(ox, oy, false);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const alive = [];
  for (const p of c3Particles) {
    p.age += dt;
    if (p.age >= p.maxLife) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy *= 0.98;

    const lifeRatio = p.age / p.maxLife;
    const alpha = Math.max(0, 1 - lifeRatio);
    const r = p.radius * (1 + lifeRatio * 0.75);

    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = lifeRatio < 0.35
      ? `rgba(255, 225, 130, ${alpha})`
      : `rgba(255, 110, 35, ${alpha * 0.85})`;
    ctx.fill();
    alive.push(p);
  }
  c3Particles = alive;
}

function startC3Loop() {
  if (c3RafId) cancelAnimationFrame(c3RafId);
  let last = performance.now();
  const startTime = last;

  const frame = (now) => {
    const stage = document.getElementById('c3-stage-wrap');
    if (!stage || stage.offsetParent === null) { c3RafId = null; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const elapsed = (now - startTime) / 1000;

    if (c3Gl && c3GlUniforms) {
      const c = c3Gl.canvas;
      c3Gl.uniform2f(c3GlUniforms.res, c.width, c.height);
      c3Gl.uniform1f(c3GlUniforms.time, elapsed);
      c3Gl.uniform1f(c3GlUniforms.gain, c3ShaderIntensity);
      c3Gl.drawArrays(c3Gl.TRIANGLES, 0, 6);
    }

    updateAndDrawC3Particles(dt);
    c3RafId = requestAnimationFrame(frame);
  };

  c3RafId = requestAnimationFrame(frame);
}

// ── Tab: Report checklist ────────────────────────────────────
function g3TabReport() {
  const shots = [
    ['Wireframe', 'Render mode: Wireframe'],
    ['Solid + wireframe', 'Render mode: Solid + wire'],
    ['Flat shading', 'Shading: Flat, Mesh detail 16'],
    ['Gouraud shading', 'Shading: Gouraud, Mesh detail 16'],
    ['Phong shading', 'Shading: Phong, Mesh detail 16'],
    ['Perspective vs orthographic', 'Projection toggle, same camera'],
    ['Texture on / off', 'Texture checkbox'],
    ['Z-buffer and culling off', 'Uncheck both options'],
    ['Light at three positions', 'Light slider: 0°, 90°, 180°'],
    ['UV test grid', 'Planet: UV test grid, to show texture mapping'],
    ['Solar system', 'Scene: Solar system'],
    ['C3 Rocket + fBm Shader', 'Tab: Effects & anim (C3) → IGNITE & LAUNCH']
  ];
  return `
    <div class="card card-brackets proto-card">
      <div class="section-title">Screenshots for the report</div>
      <p>"Capture all modes" saves one image with nine labelled tiles (wireframe, wire + solid, flat, Gouraud, Phong, orthographic, perspective, texture off, z-buffer off). Use "Save screenshot" for single views.</p>
      <div class="g3-actions">
        <button type="button" class="btn btn-primary btn-sm" data-act="sheet">Capture all modes</button>
        <button type="button" class="btn btn-ghost btn-sm" data-tab="viewer">Back to viewer</button>
      </div>
    </div>
    <div class="data-table-wrap"><table class="data-table">
      <thead><tr><th>Screenshot</th><th>How to set it up</th></tr></thead>
      <tbody>${shots.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td></tr>`).join('')}</tbody>
    </table></div>
    <div class="card proto-card" style="margin-top:var(--space-lg,24px)">
      <div class="section-title">Where each topic lives in the code</div>
      <ul class="proto-list">
        <li>Graphics pipeline: <code>drawObject()</code> and <code>renderScene()</code> in <code>gfx3d-engine.js</code></li>
        <li>3D transformations and camera: <code>m4.rotY / rotZ / scale / translate / lookAt</code></li>
        <li>Orthographic and perspective projection: <code>m4.ortho</code>, <code>m4.perspective</code></li>
        <li>Z-buffer: the <code>depth</code> array and the <code>z &gt;= depth[id]</code> test</li>
        <li>Flat, Gouraud, Phong: the three branches in the pixel loop, plus <code>lightAt()</code></li>
        <li>Meshes and texture mapping: <code>makeSphere()</code>, <code>makeRing()</code>, <code>sampleTex()</code></li>
        <li>Wireframe: <code>drawLine()</code> (Bresenham with depth)</li>
        <li>C3 Animation &amp; Shader: <code>g3TabEffects()</code>, <code>initC3WebGLShader()</code>, <code>updateAndDrawC3Particles()</code></li>
      </ul>
    </div>`;
}

// ── Shell, tabs, events ──────────────────────────────────────
const G3_TABS = [
  { id: 'viewer',   label: '3D viewer',          render: g3TabViewer },
  { id: 'pipeline', label: 'Pipeline',           render: g3TabPipeline },
  { id: 'math',     label: 'Projection & math',  render: g3TabMath },
  { id: 'shading',  label: 'Shading',            render: g3TabShading },
  { id: '2d',       label: '2D algorithms',      render: () => g2dTab() },
  { id: 'effects',  label: 'Effects & anim (C3)', render: g3TabEffects },
  { id: 'report',   label: 'Screenshots',        render: g3TabReport }
];

function g3RenderShell() {
  const container = document.getElementById('graphics3d-container');
  if (!container) return;
  const tab = G3_TABS.find(t => t.id === g3.tab) || G3_TABS[0];
  container.innerHTML = `
    <div class="page-header">
      <h1 class="glow-text">Graphics Lab</h1>
      <p>2D raster algorithms, a 3D renderer, and C3 animation/shader effects — all written from scratch</p>
    </div>
    <div class="proto-tabs" role="tablist">
      ${G3_TABS.map(t => `<button type="button" role="tab" aria-selected="${t.id === tab.id}" class="filter-tab ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
    </div>
    <div class="proto-panel">${tab.render()}</div>`;

  if (typeof g2dStop === 'function') g2dStop();
  c3Stop();

  if (tab.id === 'viewer') {
    g3.fb = null;
    g3AttachCanvas();
    g3SyncControls();
    g3StartLoop();
  } else if (tab.id === '2d' && typeof g2dAfterRender === 'function') {
    g2dAfterRender();
  } else if (tab.id === 'effects') {
    c3AfterRender();
  }
}

function g3SyncControls() {
  const solar = g3.scene === 'solar';
  const po = document.getElementById('g3-planet-only');
  if (po) po.style.display = solar ? 'none' : '';
  ['S.lightAz', 'S.lightEl'].forEach(k => { const el = document.getElementById('g3-' + k); if (el) el.disabled = solar; });
  const note = document.getElementById('g3-light-note');
  if (note) note.textContent = solar ? 'In the solar system the Sun is the light, so the sliders are disabled.'
    : g3.planet === 'sun' ? 'The Sun glows by itself, so the light does not change it.' : '';
}

function g3SetPath(path, val) {
  const keys = path.split('.'); let o = g3;
  for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
  o[keys[keys.length - 1]] = val;
}

function g3Control(el) {
  const key = el.dataset.k; if (!key) return;
  let val;
  if (el.type === 'checkbox') val = el.checked;
  else if (el.type === 'range') val = Number(el.value);
  else val = el.value;
  g3SetPath(key, val);
  const lab = document.querySelector(`[data-for="${key}"]`);
  if (lab) lab.textContent = val + (el.dataset.unit || '');
  if (key === 'planet') Object.assign(g3.cam.planet, val === 'saturn' ? { dist: 5.6, pitch: 0.5 } : { dist: 3.6, pitch: 0.25 });
  if (key === 'quality') g3.fb = null;
  g3SyncControls();
  g3.dirty = true;
}

function g3AttachCanvas() {
  const canvas = document.getElementById('g3-canvas');
  if (!canvas) return;
  const cam = () => (g3.scene === 'planet' ? g3.cam.planet : g3.cam.solar);
  const limits = () => (g3.scene === 'planet' ? [1.8, 14] : [8, 60]);
  const zoom = f => { const [lo, hi] = limits(), c = cam(); c.dist = Math.min(hi, Math.max(lo, c.dist * f)); g3.dirty = true; };
  let drag = null;

  canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.focus(); };
  canvas.onpointermove = e => {
    if (!drag) return;
    const c = cam();
    c.yaw -= (e.clientX - drag.x) * 0.01;
    c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch + (e.clientY - drag.y) * 0.01));
    drag = { x: e.clientX, y: e.clientY }; g3.dirty = true;
  };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
  canvas.onwheel = e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); };
  canvas.onkeydown = e => {
    const c = cam(), step = 0.08;
    const handled = { ArrowLeft: () => (c.yaw += step), ArrowRight: () => (c.yaw -= step),
      ArrowUp: () => (c.pitch = Math.min(1.4, c.pitch + step)), ArrowDown: () => (c.pitch = Math.max(-1.4, c.pitch - step)),
      '+': () => zoom(0.9), '=': () => zoom(0.9), '-': () => zoom(1.1) }[e.key];
    if (handled) { e.preventDefault(); handled(); g3.dirty = true; }
  };
}

function initGraphics3D() {
  if (!g3.inited) {
    g3.inited = true;
    const b = document.body;
    if (b.classList.contains('reduced-motion') || b.classList.contains('animations-off')) g3.playing = false;
  }
  g3RenderShell();

  const container = document.getElementById('graphics3d-container');
  if (!container) return;

  container.onclick = e => {
    const t = e.target.closest('[data-tab],[data-act],.g3-seg [data-val]');
    if (!t) return;

    if (t.dataset.tab) {
      g3.tab = t.dataset.tab;
      g3RenderShell();
      return;
    }

    if (t.dataset.act === 'reset-cam') {
      if (g3.scene === 'planet') {
        g3.cam.planet = { yaw: 0.5, pitch: g3.planet === 'saturn' ? 0.5 : 0.25, dist: g3.planet === 'saturn' ? 5.6 : 3.6 };
      } else {
        g3.cam.solar = { yaw: 0.6, pitch: 0.6, dist: 34 };
      }
      g3.dirty = true;
      return;
    }

    if (t.dataset.act === 'shot') {
      g3SaveShot();
      return;
    }

    if (t.dataset.act === 'sheet') {
      g3CaptureSheet();
      return;
    }

    if (t.dataset.val !== undefined) {
      const seg = t.closest('.g3-seg');
      if (!seg || !seg.dataset.k) return;
      g3SetPath(seg.dataset.k, t.dataset.val);
      seg.querySelectorAll('[data-val]').forEach(btn => {
        const active = btn.dataset.val === t.dataset.val;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      g3SyncControls();
      g3.dirty = true;
    }
  };

  container.oninput = e => {
    if (e.target.matches('[data-k]')) {
      g3Control(e.target);
    } else if (e.target.id === 'g3-lat' || e.target.id === 'g3-lon') {
      const v = Number(e.target.value);
      if (e.target.id === 'g3-lat') g3.trace.lat = Math.max(-90, Math.min(90, isNaN(v) ? 0 : v));
      else g3.trace.lon = Math.max(-180, Math.min(360, isNaN(v) ? 0 : v));
      g3RenderShell();
    }
  };

  container.onchange = e => {
    if (e.target.matches('[data-k]')) g3Control(e.target);
  };
}