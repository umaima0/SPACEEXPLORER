// ============================================================
// SpaceExplorer 2.0 — Module B4: 3D Graphics Engine
// A small software renderer. No Three.js, no WebGL.
// Everything below is written by hand so it can be explained:
//   vectors, 4x4 matrices, view + projection, z-buffer,
//   flat / Gouraud / Phong shading, UV texture mapping, meshes.
//
// Conventions
//   - Matrices are 16-element arrays in ROW-major order, and we
//     use COLUMN vectors:  v' = M * v   (same as OpenGL maths).
//   - Camera looks down -Z in view space. +Y is up.
//   - Front faces are counter-clockwise when seen from outside.
// ============================================================

const GFX = (() => {
  'use strict';

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  const NEAR_W = 0.01;   // vertices with w below this are treated as behind the camera

  // ── 1. Vectors ──────────────────────────────────────────────
  const v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  };

  // ── 2. 4x4 matrices (row-major, column vectors) ─────────────
  const m4 = {
    identity: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(a, b) {
      const o = new Array(16);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + a[r * 4 + 3] * b[12 + c];
        }
      }
      return o;
    },
    translate: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1],
    scale: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]; },
    rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]; },
    rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },

    // View matrix: moves the world so the camera sits at the origin looking down -Z.
    lookAt(eye, target, up) {
      const f = v3.norm(v3.sub(target, eye));      // forward
      const s = v3.norm(v3.cross(f, up));          // right
      const u = v3.cross(s, f);                    // true up
      return [
        s[0], s[1], s[2], -v3.dot(s, eye),
        u[0], u[1], u[2], -v3.dot(u, eye),
        -f[0], -f[1], -f[2], v3.dot(f, eye),
        0, 0, 0, 1
      ];
    },

    // Perspective projection: things further away get smaller (divide by w = -z_view).
    perspective(fovy, aspect, n, f) {
      const t = 1 / Math.tan(fovy / 2);
      return [
        t / aspect, 0, 0, 0,
        0, t, 0, 0,
        0, 0, (f + n) / (n - f), (2 * f * n) / (n - f),
        0, 0, -1, 0
      ];
    },

    // Orthographic projection: parallel lines stay parallel, no size change with distance (w stays 1).
    ortho(l, r, b, t, n, f) {
      return [
        2 / (r - l), 0, 0, -(r + l) / (r - l),
        0, 2 / (t - b), 0, -(t + b) / (t - b),
        0, 0, -2 / (f - n), -(f + n) / (f - n),
        0, 0, 0, 1
      ];
    },

    mulVec4(m, v) {
      const x = v[0], y = v[1], z = v[2], w = v.length > 3 ? v[3] : 1;
      return [
        m[0] * x + m[1] * y + m[2] * z + m[3] * w,
        m[4] * x + m[5] * y + m[6] * z + m[7] * w,
        m[8] * x + m[9] * y + m[10] * z + m[11] * w,
        m[12] * x + m[13] * y + m[14] * z + m[15] * w
      ];
    }
  };

  // ── 3. Meshes ───────────────────────────────────────────────
  // A mesh = vertex arrays (position, normal, uv) + a triangle index list.
  function makeSphere(latSeg, lonSeg) {
    const pos = [], nrm = [], uv = [], idx = [];
    for (let i = 0; i <= latSeg; i++) {
      const v = i / latSeg, phi = v * Math.PI;                  // phi: 0 at north pole -> PI at south pole
      for (let j = 0; j <= lonSeg; j++) {
        const u = j / lonSeg, theta = u * 2 * Math.PI;
        const x = Math.sin(phi) * Math.cos(theta), y = Math.cos(phi), z = Math.sin(phi) * Math.sin(theta);
        pos.push([x, y, z]);
        nrm.push([x, y, z]);                                    // on a unit sphere the normal equals the position
        uv.push([u, v]);                                        // the seam column is duplicated so u runs 0..1 cleanly
      }
    }
    const stride = lonSeg + 1;
    for (let i = 0; i < latSeg; i++) {
      for (let j = 0; j < lonSeg; j++) {
        const a = i * stride + j, b = a + stride;
        idx.push(a, a + 1, b);            // counter-clockwise seen from outside
        idx.push(a + 1, b + 1, b);
      }
    }
    return { pos, nrm, uv, idx };
  }

  // Flat ring (an annulus in the XZ plane), used for Saturn.
  function makeRing(inner, outer, seg) {
    const pos = [], nrm = [], uv = [], idx = [];
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg) * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th);
      pos.push([inner * c, 0, inner * s]); nrm.push([0, 1, 0]); uv.push([0, j / seg]);
      pos.push([outer * c, 0, outer * s]); nrm.push([0, 1, 0]); uv.push([1, j / seg]);
    }
    for (let j = 0; j < seg; j++) {
      const a = 2 * j, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    return { pos, nrm, uv, idx };
  }

  // ── 4. Procedural textures (so no image files are needed) ───
  function hash3(x, y, z, seed) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }
  function vnoise(x, y, z, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const h = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, seed);
    const x00 = lerp(h(0, 0, 0), h(1, 0, 0), u), x10 = lerp(h(0, 1, 0), h(1, 1, 0), u);
    const x01 = lerp(h(0, 0, 1), h(1, 0, 1), u), x11 = lerp(h(0, 1, 1), h(1, 1, 1), u);
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
  }
  function fbm(x, y, z, oct, seed) {
    let a = 0.5, f = 1, s = 0, n = 0;
    for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f, seed + i); n += a; f *= 2; a *= 0.5; }
    return s / n;
  }
  function hsv2rgb(h, s, v) {
    const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    const m = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
    return [m[0] * 255, m[1] * 255, m[2] * 255];
  }

  // Each generator gets a point (x,y,z) on the unit sphere, so textures have no seam.
  const TEXTURE_GEN = {
    mercury(x, y, z) {
      const terrain = fbm(x * 7 + 3, y * 7, z * 7, 5, 81);
      const crater = fbm(x * 2 + 11, y * 2, z * 2, 4, 83);
      let c = mix([72, 72, 77], [168, 157, 145], terrain);
      if (crater > 0.58) c = mix(c, [205, 196, 184], clamp((crater - 0.58) * 2.8, 0, 0.65));
      return [c[0], c[1], c[2], 255];
    },
    venus(x, y, z) {
      const clouds = fbm(x * 4, y * 6 + 4, z * 4, 5, 85);
      const bands = Math.sin(y * 22 + clouds * 3) * 0.5 + 0.5;
      const c = mix([155, 94, 43], [244, 205, 133], bands * 0.68 + clouds * 0.32);
      return [c[0], c[1], c[2], 255];
    },
    earth(x, y, z) {
      const n = fbm(x * 2.3 + 5, y * 2.3, z * 2.3, 5, 1), lat = Math.abs(y);
      let c;
      if (n > 0.5) {
        c = mix([60, 120, 50], [135, 108, 72], clamp(((n - 0.5) / 0.5) * 1.7, 0, 1));
        if (lat > 0.72) c = mix(c, [235, 240, 245], clamp((lat - 0.72) / 0.14, 0, 1));
      } else {
        c = mix([8, 30, 95], [25, 95, 170], n / 0.5);
      }
      if (lat > 0.9) c = [240, 245, 250];
      const cl = fbm(x * 4 + 11, y * 4, z * 4 + 3, 4, 7);
      if (cl > 0.55) c = mix(c, [255, 255, 255], clamp((cl - 0.55) * 3.2, 0, 0.85));
      return [c[0], c[1], c[2], 255];
    },
    mars(x, y, z) {
      const n = fbm(x * 3 + 2, y * 3, z * 3, 5, 21), dark = fbm(x * 1.4 + 9, y * 1.4, z * 1.4, 3, 33);
      let c = mix([188, 96, 52], [150, 72, 40], n);
      if (dark > 0.55) c = mix(c, [95, 48, 34], clamp((dark - 0.55) * 4, 0, 0.8));
      if (Math.abs(y) > 0.92) c = [245, 245, 250];
      return [c[0], c[1], c[2], 255];
    },
    jupiter(x, y, z) {
      const t = fbm(x * 3, y * 9, z * 3, 4, 41);
      const band = Math.sin(y * 15 + t * 3.2) * 0.5 + 0.5;
      const c = mix([150, 98, 66], [226, 188, 140], band);
      const w = fbm(x * 2, y * 14, z * 2, 3, 43);
      const d = mix(c, [245, 235, 220], clamp((w - 0.55) * 2, 0, 0.5));
      return [d[0], d[1], d[2], 255];
    },
    saturn(x, y, z) {
      const t = fbm(x * 2, y * 8, z * 2, 3, 51), band = Math.sin(y * 20 + t * 2) * 0.5 + 0.5;
      const c = mix([196, 168, 118], [232, 214, 168], band);
      return [c[0], c[1], c[2], 255];
    },
    uranus(x, y, z) {
      const cloud = fbm(x * 3, y * 10, z * 3, 4, 87);
      const band = Math.sin(y * 17 + cloud * 2) * 0.5 + 0.5;
      const c = mix([68, 143, 157], [157, 224, 218], band * 0.42 + cloud * 0.58);
      return [c[0], c[1], c[2], 255];
    },
    neptune(x, y, z) {
      const cloud = fbm(x * 4, y * 11, z * 4, 5, 89);
      const band = Math.sin(y * 19 + cloud * 3) * 0.5 + 0.5;
      let c = mix([25, 55, 142], [82, 145, 226], band * 0.5 + cloud * 0.5);
      if (x < -0.15 && y > 0.05 && y < 0.5 && cloud > 0.56) c = mix(c, [21, 43, 107], 0.55);
      return [c[0], c[1], c[2], 255];
    },
    moon(x, y, z) {
      const n = fbm(x * 5, y * 5, z * 5, 5, 61), m = fbm(x * 1.6 + 4, y * 1.6, z * 1.6, 3, 63);
      let g = 110 + n * 90;
      if (m > 0.55) g *= 1 - clamp((m - 0.55) * 2.5, 0, 0.45);
      return [g, g, g * 0.97, 255];
    },
    sun(x, y, z) {
      const n = fbm(x * 4, y * 4, z * 4, 5, 71);
      const c = mix([230, 90, 20], [255, 225, 90], n);
      return [c[0], c[1], c[2], 255];
    },
    // Debug texture: coloured by u, checkered. It shows exactly how UV coordinates wrap the mesh.
    checker(x, y, z, u, v) {
      const dark = (Math.floor(u * 16) + Math.floor(v * 8)) % 2 === 0;
      const c = hsv2rgb(u, 0.65, dark ? 0.95 : 0.45);
      return [c[0], c[1], c[2], 255];
    }
  };

  const texCache = {};
  function getTexture(name) {
    if (texCache[name]) return texCache[name];
    const isRing = name === 'ring';
    const w = 256, h = isRing ? 2 : 128;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const u = (px + 0.5) / w, v = (py + 0.5) / h;
        let col;
        if (isRing) {
          const gap = u > 0.5 && u < 0.58;                           // the Cassini division
          const band = 0.65 + 0.35 * vnoise(u * 45, 0.5, 0.5, 91);
          const a = gap || u < 0.03 || u > 0.97 ? 0 : 235 * (0.6 + 0.4 * band);
          col = [215 * band, 196 * band, 150 * band, a];
        } else {
          const th = u * 2 * Math.PI, ph = v * Math.PI;
          col = (TEXTURE_GEN[name] || TEXTURE_GEN.checker)(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th), u, v);
        }
        data.set(col, (py * w + px) * 4);
      }
    }
    return (texCache[name] = { w, h, data });
  }

  // Bilinear sample: u wraps around, v is clamped at the poles. Writes r,g,b,a into out[].
  function sampleTex(tex, u, v, out) {
    const x = u * tex.w - 0.5, y = v * tex.h - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const xa = ((x0 % tex.w) + tex.w) % tex.w, xb = (xa + 1) % tex.w;
    const ya = clamp(y0, 0, tex.h - 1), yb = clamp(y0 + 1, 0, tex.h - 1);
    const d = tex.data;
    const i00 = (ya * tex.w + xa) * 4, i10 = (ya * tex.w + xb) * 4, i01 = (yb * tex.w + xa) * 4, i11 = (yb * tex.w + xb) * 4;
    for (let k = 0; k < 4; k++) {
      const top = d[i00 + k] + (d[i10 + k] - d[i00 + k]) * fx;
      const bot = d[i01 + k] + (d[i11 + k] - d[i01 + k]) * fx;
      out[k] = top + (bot - top) * fy;
    }
  }

  // ── 5. Framebuffer ──────────────────────────────────────────
  function createFramebuffer(w, h) {
    return { w, h, color: new Uint8ClampedArray(w * h * 4), depth: new Float32Array(w * h) };
  }

  // ── 6. Camera matrices ──────────────────────────────────────
  // cam = { yaw, pitch, dist, target:[x,y,z] }
  function getCameraMatrices(cam, S, aspect) {
    const tgt = cam.target || [0, 0, 0];
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const eye = [tgt[0] + cam.dist * cp * Math.sin(cam.yaw), tgt[1] + cam.dist * sp, tgt[2] + cam.dist * cp * Math.cos(cam.yaw)];
    const view = m4.lookAt(eye, tgt, [0, 1, 0]);
    const fov = (S.fov * Math.PI) / 180;
    const far = cam.dist * 6 + 60;
    let proj;
    if (S.projection === 'ortho') {
      const hh = cam.dist * Math.tan(fov / 2), hw = hh * aspect;   // same framing as the perspective view
      proj = m4.ortho(-hw, hw, -hh, hh, 0.1, far);
    } else {
      proj = m4.perspective(fov, aspect, 0.1, far);
    }
    return { eye, view, proj, vp: m4.mul(proj, view) };
  }

  // Project a world point to pixel coordinates (used for overlays and the live "vertex trace").
  function projectPoint(vp, p, w, h) {
    const c = m4.mulVec4(vp, [p[0], p[1], p[2], 1]);
    if (c[3] < NEAR_W) return { x: 0, y: 0, visible: false };
    const nx = c[0] / c[3], ny = c[1] / c[3];
    return { x: (nx * 0.5 + 0.5) * w, y: (1 - (ny * 0.5 + 0.5)) * h, visible: Math.abs(nx) <= 1 && Math.abs(ny) <= 1 };
  }

  // ── 7. Lighting maths (readable version, used by the UI to show numbers) ──
  // Phong reflection model:  I = ka + kd (N.L) + ks (R.V)^n
  function lightAt(P, N, eye, light, S, doubleSided) {
    let n = v3.norm(N);
    const L = v3.norm(v3.sub(light, P)), V = v3.norm(v3.sub(eye, P));
    if (doubleSided && v3.dot(n, V) < 0) n = v3.scale(n, -1);
    const nl = v3.dot(n, L);
    const R = v3.sub(v3.scale(n, 2 * nl), L);               // R = 2(N.L)N - L
    const rv = Math.max(v3.dot(R, V), 0);
    const diffuse = Math.max(nl, 0);
    const spec = nl > 0 ? S.specStrength * Math.pow(rv, S.shininess) : 0;
    return { N: n, L, V, R, nl, rv, diffuse, spec, intensity: S.ambient + (1 - S.ambient) * diffuse };
  }

  // ── 8. Line drawing (Bresenham) with optional depth test ────
  function drawLine(fb, x0, y0, z0, x1, y1, z1, col, depthTest, bias) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    const total = Math.max(dx, -dy);
    if (total > 4000) return;
    let err = dx + dy, i = 0;
    for (;;) {
      if (x0 >= 0 && x0 < fb.w && y0 >= 0 && y0 < fb.h) {
        const z = total ? z0 + (z1 - z0) * (i / total) : z0, id = y0 * fb.w + x0;
        if (!depthTest || z - bias <= fb.depth[id]) {
          const o = id * 4; fb.color[o] = col[0]; fb.color[o + 1] = col[1]; fb.color[o + 2] = col[2]; fb.color[o + 3] = 255;
        }
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
      i++;
    }
  }

  // ── 9. Draw one object through the full pipeline ────────────
  // obj = { mesh, tex, model, color, emissive, doubleSided }
  function drawObject(fb, obj, cm, S, stats) {
    const mesh = obj.mesh, nV = mesh.pos.length, W = fb.w, H = fb.h, M = obj.model;
    const mvp = m4.mul(cm.vp, M);
    const eye = cm.eye, light = S.light;

    // --- Stage 1-6: per-vertex work (model -> world, normals, clip, divide, viewport) ---
    const wpx = new Float32Array(nV), wpy = new Float32Array(nV), wpz = new Float32Array(nV);
    const wnx = new Float32Array(nV), wny = new Float32Array(nV), wnz = new Float32Array(nV);
    const sx = new Float32Array(nV), sy = new Float32Array(nV), sz = new Float32Array(nV), iw = new Float32Array(nV);
    const oc = new Uint8Array(nV);
    const vd = new Float32Array(nV), vs = new Float32Array(nV);          // per-vertex diffuse + specular (Gouraud)
    const gouraud = S.shading === 'gouraud' && !obj.emissive;

    for (let i = 0; i < nV; i++) {
      const p = mesh.pos[i], n = mesh.nrm[i];
      const wx = M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3];
      const wy = M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7];
      const wz = M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11];
      let nx = M[0] * n[0] + M[1] * n[1] + M[2] * n[2];                    // rotation + uniform scale only, so M3x3 works as normal matrix
      let ny = M[4] * n[0] + M[5] * n[1] + M[6] * n[2];
      let nz = M[8] * n[0] + M[9] * n[1] + M[10] * n[2];
      const nl = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= nl; ny *= nl; nz *= nl;
      wpx[i] = wx; wpy[i] = wy; wpz[i] = wz; wnx[i] = nx; wny[i] = ny; wnz[i] = nz;

      const cx = mvp[0] * p[0] + mvp[1] * p[1] + mvp[2] * p[2] + mvp[3];
      const cy = mvp[4] * p[0] + mvp[5] * p[1] + mvp[6] * p[2] + mvp[7];
      const cz = mvp[8] * p[0] + mvp[9] * p[1] + mvp[10] * p[2] + mvp[11];
      const cw = mvp[12] * p[0] + mvp[13] * p[1] + mvp[14] * p[2] + mvp[15];
      let code = 0;
      if (cw < NEAR_W) code = 64;                                          // behind the camera
      else {
        if (cx < -cw) code |= 1; if (cx > cw) code |= 2;
        if (cy < -cw) code |= 4; if (cy > cw) code |= 8;
        if (cz < -cw) code |= 16; if (cz > cw) code |= 32;
        const inv = 1 / cw;                                                // perspective divide
        iw[i] = inv;
        sx[i] = (cx * inv * 0.5 + 0.5) * W;                                // viewport transform
        sy[i] = (1 - (cy * inv * 0.5 + 0.5)) * H;
        sz[i] = cz * inv;
      }
      oc[i] = code;

      if (gouraud) {
        const r = lightAt([wx, wy, wz], [nx, ny, nz], eye, light, S, obj.doubleSided);
        vd[i] = r.diffuse; vs[i] = r.spec;
      }
    }

    // --- Stage 7: assemble triangles, reject and cull ---
    const idx = mesh.idx, visible = [];
    stats.tris += idx.length / 3;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      if ((oc[a] | oc[b] | oc[c]) & 64) continue;                          // no near-plane clipping: such triangles are dropped
      if (oc[a] & oc[b] & oc[c]) continue;                                 // fully outside one frustum plane
      const area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a]);
      if (Math.abs(area) < 1e-6) continue;
      if (S.cull && !obj.doubleSided && area > 0) continue;                // screen y points down, so front faces have negative area
      visible.push(t);
    }
    stats.drawn += visible.length;

    // --- Stage 8-10: rasterise, z-test, shade ---
    if (S.mode !== 'wire') {
      const tex = S.textured && obj.tex ? getTexture(obj.tex) : null;
      const base = obj.color || [200, 205, 215];
      const texel = [0, 0, 0, 255];
      const flat = S.shading === 'flat', phong = S.shading === 'phong';
      const emissive = !!obj.emissive, ds = !!obj.doubleSided;
      const amb = S.ambient, spec = S.specStrength, shin = S.shininess;
      const Lx = light[0], Ly = light[1], Lz = light[2], Ex = eye[0], Ey = eye[1], Ez = eye[2];
      const color = fb.color, depth = fb.depth, useZ = S.zbuffer;

      for (let k = 0; k < visible.length; k++) {
        const t = visible[k], a = idx[t], b = idx[t + 1], c = idx[t + 2];
        const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[c], y2 = sy[c];
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), invA = 1 / area;

        // Flat shading: ONE light value for the whole triangle, from the face normal at its centre.
        let fd = 0, fs = 0;
        if (flat && !emissive) {
          const ux = wpx[b] - wpx[a], uy = wpy[b] - wpy[a], uz = wpz[b] - wpz[a];
          const vx = wpx[c] - wpx[a], vy = wpy[c] - wpy[a], vz = wpz[c] - wpz[a];
          const r = lightAt(
            [(wpx[a] + wpx[b] + wpx[c]) / 3, (wpy[a] + wpy[b] + wpy[c]) / 3, (wpz[a] + wpz[b] + wpz[c]) / 3],
            [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], eye, light, S, ds);
          fd = r.diffuse; fs = r.spec;
        }

        const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
        const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
        const iw0 = iw[a], iw1 = iw[b], iw2 = iw[c];
        const uv0 = mesh.uv[a], uv1 = mesh.uv[b], uv2 = mesh.uv[c];

        for (let py = minY; py <= maxY; py++) {
          const qy = py + 0.5;
          for (let px = minX; px <= maxX; px++) {
            const qx = px + 0.5;
            // Barycentric coordinates from edge functions (signed areas / total area)
            const b0 = ((x2 - x1) * (qy - y1) - (y2 - y1) * (qx - x1)) * invA;
            const b1 = ((x0 - x2) * (qy - y2) - (y0 - y2) * (qx - x2)) * invA;
            const b2 = 1 - b0 - b1;
            if (b0 < 0 || b1 < 0 || b2 < 0) continue;

            const z = b0 * sz[a] + b1 * sz[b] + b2 * sz[c];                // NDC depth is linear in screen space
            if (z < -1 || z > 1) continue;
            const id = py * W + px;
            if (useZ && z >= depth[id]) continue;                          // Z-BUFFER TEST: keep only the nearest surface

            // Perspective-correct weights: interpolate attribute/w, then divide by interpolated 1/w
            const wsum = b0 * iw0 + b1 * iw1 + b2 * iw2;
            const p0 = (b0 * iw0) / wsum, p1 = (b1 * iw1) / wsum, p2 = (b2 * iw2) / wsum;

            let r = base[0], g = base[1], bl = base[2];
            if (tex) {
              sampleTex(tex, p0 * uv0[0] + p1 * uv1[0] + p2 * uv2[0], p0 * uv0[1] + p1 * uv1[1] + p2 * uv2[1], texel);
              if (texel[3] < 128) continue;                                // transparent texel (ring gaps): no write at all
              r = texel[0]; g = texel[1]; bl = texel[2];
            }

            let d, s;
            if (emissive) { d = 1; s = 0; r *= 1.1; g *= 1.1; bl *= 1.1; }
            else if (flat) { d = fd; s = fs; }
            else if (gouraud) { d = p0 * vd[a] + p1 * vd[b] + p2 * vd[c]; s = p0 * vs[a] + p1 * vs[b] + p2 * vs[c]; }
            else {
              // PHONG SHADING: interpolate the NORMAL and POSITION, then light every pixel.
              let nx = p0 * wnx[a] + p1 * wnx[b] + p2 * wnx[c], ny = p0 * wny[a] + p1 * wny[b] + p2 * wny[c], nz = p0 * wnz[a] + p1 * wnz[b] + p2 * wnz[c];
              const qx3 = p0 * wpx[a] + p1 * wpx[b] + p2 * wpx[c], qy3 = p0 * wpy[a] + p1 * wpy[b] + p2 * wpy[c], qz3 = p0 * wpz[a] + p1 * wpz[b] + p2 * wpz[c];
              let il = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= il; ny *= il; nz *= il;
              let lx = Lx - qx3, ly = Ly - qy3, lz = Lz - qz3; il = 1 / (Math.hypot(lx, ly, lz) || 1); lx *= il; ly *= il; lz *= il;
              let vx = Ex - qx3, vy = Ey - qy3, vz = Ez - qz3; il = 1 / (Math.hypot(vx, vy, vz) || 1); vx *= il; vy *= il; vz *= il;
              if (ds && nx * vx + ny * vy + nz * vz < 0) { nx = -nx; ny = -ny; nz = -nz; }
              const nl = nx * lx + ny * ly + nz * lz;
              d = 0; s = 0;
              if (nl > 0) {
                d = nl;
                const rv = (2 * nl * nx - lx) * vx + (2 * nl * ny - ly) * vy + (2 * nl * nz - lz) * vz;
                if (rv > 0) s = spec * Math.pow(rv, shin);
              }
            }

            const k2 = emissive ? 1 : amb + (1 - amb) * d, o = id * 4;
            color[o] = r * k2 + 255 * s;                                   // Uint8ClampedArray clamps to 0..255
            color[o + 1] = g * k2 + 255 * s;
            color[o + 2] = bl * k2 + 255 * s;
            color[o + 3] = 255;
            depth[id] = z;
            stats.pixels++;
          }
        }
      }
    }

    // --- Wireframe overlay: each triangle edge drawn with Bresenham ---
    if (S.mode !== 'solid') {
      const col = S.mode === 'wire' ? [0, 229, 255] : [10, 20, 40];
      const depthTest = S.mode === 'both';
      for (let k = 0; k < visible.length; k++) {
        const t = visible[k], v = [idx[t], idx[t + 1], idx[t + 2]];
        for (let e = 0; e < 3; e++) {
          const p = v[e], q = v[(e + 1) % 3];
          drawLine(fb, sx[p], sy[p], sz[p], sx[q], sy[q], sz[q], col, depthTest, 0.0006);
        }
      }
    }
  }

  // ── 10. Orbit path as a 3D polyline (depth tested) ──────────
  function drawOrbit(fb, cm, radius, col) {
    const N = 96;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 2 * Math.PI;
      const c = m4.mulVec4(cm.vp, [radius * Math.cos(a), 0, radius * Math.sin(a), 1]);
      if (c[3] < NEAR_W) { prev = null; continue; }
      const cur = [(c[0] / c[3] * 0.5 + 0.5) * fb.w, (1 - (c[1] / c[3] * 0.5 + 0.5)) * fb.h, c[2] / c[3]];
      if (prev) drawLine(fb, prev[0], prev[1], prev[2], cur[0], cur[1], cur[2], col, true, 0.0008);
      prev = cur;
    }
  }

  // ── 11. Render a whole scene into a framebuffer ─────────────
  // scene = { objects:[...], orbits:[radius,...], cam }
  function renderScene(fb, scene, S) {
    const c = fb.color;
    for (let i = 0; i < c.length; i += 4) { c[i] = 4; c[i + 1] = 6; c[i + 2] = 14; c[i + 3] = 255; }
    fb.depth.fill(Infinity);
    const cm = getCameraMatrices(scene.cam, S, fb.w / fb.h);
    const stats = { tris: 0, drawn: 0, pixels: 0 };
    for (const obj of scene.objects) drawObject(fb, obj, cm, S, stats);
    for (const r of scene.orbits || []) drawOrbit(fb, cm, r, [60, 90, 130]);
    return { cm, stats };
  }

  return {
    v3, m4, makeSphere, makeRing, getTexture, sampleTex, createFramebuffer,
    getCameraMatrices, projectPoint, lightAt, renderScene, drawLine, TEXTURE_NAMES: Object.keys(TEXTURE_GEN)
  };
})();

if (typeof module !== 'undefined') module.exports = GFX;   // lets the engine be tested in Node