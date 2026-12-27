/* Drawing kit: colours, boxes, roofs, windows, trees and the sprite cache. */
/* ---------- drawing helpers ---------- */
const cv = $('c'),
  X = cv.getContext('2d', { alpha: false });
let night = 0,
  season = 0,
  now = 0,
  booting = false;
const rgb = h =>
  h.length === 4 ? rgb('#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]) : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => {
  const p = rgb(a),
    q = rgb(b);
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(v + (q[i] - v) * t)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};
const tone = (h, f, n) => {
  const c = rgb(h);
  return `rgb(${c.map((v, i) => Math.min(255, v * f * (n ? [0.27, 0.32, 0.52][i] : 1)) | 0).join()})`;
};
function poly(g, ps, fill) {
  const c = g.c;
  c.beginPath();
  for (let i = 0; i < ps.length; i++) {
    const [u, v, z = 0] = ps[i];
    const x = g.ox + (u - v) * HW,
      y = g.oy + (u + v) * HH - z;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
const T = (g, h, f = 1) => tone(h, f, g.n);
const snow = (g, h) => (g.w ? mix(h, '#f6fbff', 0.8) : h);
function box(g, u0, v0, u1, v1, z0, z1, col, top) {
  poly(
    g,
    [
      [u0, v1, z0],
      [u1, v1, z0],
      [u1, v1, z1],
      [u0, v1, z1]
    ],
    T(g, col, 0.9)
  );
  poly(
    g,
    [
      [u1, v1, z0],
      [u1, v0, z0],
      [u1, v0, z1],
      [u1, v1, z1]
    ],
    T(g, col, 0.68)
  );
  poly(
    g,
    [
      [u0, v0, z1],
      [u1, v0, z1],
      [u1, v1, z1],
      [u0, v1, z1]
    ],
    T(g, snow(g, top || col), 1.06)
  );
}
function gable(g, u0, v0, u1, v1, z, h, col, wall, along) {
  const s = snow(g, col);
  if (along) {
    const m = (v0 + v1) / 2;
    poly(
      g,
      [
        [u0, v0, z],
        [u1, v0, z],
        [u1, m, z + h],
        [u0, m, z + h]
      ],
      T(g, s, 1.1)
    );
    poly(
      g,
      [
        [u1, v1, z],
        [u1, v0, z],
        [u1, m, z + h]
      ],
      T(g, wall, 0.7)
    );
    poly(
      g,
      [
        [u0, v1, z],
        [u1, v1, z],
        [u1, m, z + h],
        [u0, m, z + h]
      ],
      T(g, s, 0.92)
    );
  } else {
    const m = (u0 + u1) / 2;
    poly(
      g,
      [
        [u0, v0, z],
        [u0, v1, z],
        [m, v1, z + h],
        [m, v0, z + h]
      ],
      T(g, s, 1.1)
    );
    poly(
      g,
      [
        [u0, v1, z],
        [u1, v1, z],
        [m, v1, z + h]
      ],
      T(g, wall, 0.92)
    );
    poly(
      g,
      [
        [u1, v1, z],
        [u1, v0, z],
        [m, v0, z + h],
        [m, v1, z + h]
      ],
      T(g, s, 0.74)
    );
  }
}
const LIT = ['#ffd98a', '#ffe9b8', '#ffc766', '#fff3d6'];
function wins(g, u0, v0, u1, v1, z0, z1, fh, cols, glass, o = {}) {
  const nf = Math.floor((z1 - z0) / fh),
    w = o.w || 0.56,
    hh = o.h || 0.55,
    p = o.lit || 0.45;
  for (const f of [0, 1]) {
    const a = f ? v1 : u0,
      b = f ? v0 : u1;
    for (let r = 0; r < nf; r++)
      for (let k = 0; k < cols; k++) {
        const s = (b - a) / cols,
          q = a + s * (k + (1 - w) / 2),
          e = q + s * w,
          z = z0 + r * fh + (fh * (1 - hh)) / 2,
          t = z + fh * hh,
          on = g.r() < p,
          c = g.r();
        const col = g.n && on ? LIT[(c * 4) | 0] : T(g, glass, (f ? 0.78 : 1) * (0.85 + c * 0.3));
        poly(
          g,
          f
            ? [
                [u1, q, z],
                [u1, e, z],
                [u1, e, t],
                [u1, q, t]
              ]
            : [
                [q, v1, z],
                [e, v1, z],
                [e, v1, t],
                [q, v1, t]
              ],
          col
        );
      }
  }
}
function shade(g, u0, v0, u1, v1, h) {
  const l = Math.min(0.34, h / 90);
  poly(
    g,
    [
      [u0, v0],
      [u0 + l, v0 - l],
      [u1 + l, v0 - l],
      [u1 + l, v1 - l],
      [u1, v1]
    ],
    g.n ? 'rgba(4,8,30,.25)' : 'rgba(20,40,50,.2)'
  );
}
function blob(g, u, v, z, r, col) {
  const c = g.c,
    x = g.ox + (u - v) * HW,
    y = g.oy + (u + v) * HH - z;
  c.fillStyle = T(g, col, 0.78);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.fillStyle = T(g, col, 1.05);
  c.beginPath();
  c.arc(x - r * 0.18, y - r * 0.2, r * 0.78, 0, 7);
  c.fill();
  if (g.w) {
    c.fillStyle = T(g, '#f4faff');
    c.beginPath();
    c.ellipse(x - r * 0.1, y - r * 0.5, r * 0.72, r * 0.42, 0, 0, 7);
    c.fill();
  }
}
const LEAF = [
  ['#f2a7bd', '#7fbf5a', '#93c96a'],
  ['#4f9a48', '#3f8a4a', '#6aa84a'],
  ['#e0862f', '#c9502f', '#e3b23a'],
  ['#7c8f7a', '#5f7f6d', '#8a9a86']
];
function tree(g, u, v, k, s = 1) {
  const c = g.c,
    x = g.ox + (u - v) * HW,
    y = g.oy + (u + v) * HH;
  c.fillStyle = 'rgba(15,40,40,.2)';
  c.beginPath();
  c.ellipse(x + 3 * s, y, 6 * s, 2.6 * s, 0, 0, 7);
  c.fill();
  if (k % 3 === 2) {
    for (let i = 0; i < 3; i++) {
      const w = (6.5 - i * 1.5) * s,
        b = y - 3 * s - i * 4.6 * s;
      for (const h of [0, 1]) {
        c.fillStyle = T(g, g.w ? mix('#2f6b52', '#f4faff', 0.25 + i * 0.22) : '#2f7050', h ? 0.75 : 1.05);
        c.beginPath();
        c.moveTo(x, b - 9 * s);
        c.lineTo(x + (h ? w : -w), b);
        c.lineTo(x, b + 1.6 * s);
        c.fill();
      }
    }
    return;
  }
  c.fillStyle = T(g, '#6d4c36');
  c.fillRect(x - 0.8 * s, y - 6 * s, 1.6 * s, 6 * s);
  blob(g, u, v, 9.5 * s, 5.4 * s, LEAF[g.s][k % 3]);
}

/* ---------- sprites ---------- */
const SP = 2;
let sprites = new Map(),
  spent = 0;
/* builds on demand; when a frame has spent its budget, last season's sprite (or nothing) stands in */
function sprite(key, H, n, draw, force, W2 = 72) {
  const k = key + (n ? 'n' : 'd'),
    f = k + season;
  let s = sprites.get(f);
  if (s) return s;
  if (!force && spent > 7) return sprites.get(k + ((season + 3) % 4)) || null;
  const t0 = performance.now(),
    c = document.createElement('canvas');
  c.width = W2 * SP;
  c.height = (H + 42) * SP;
  const g = { c: c.getContext('2d'), ox: W2 / 2, oy: H + 10, n, w: season === 3, s: season };
  g.c.scale(SP, SP);
  let q = 0;
  for (const h of key) q = (Math.imul(q ^ h.charCodeAt(0), 16777619) + 7) | 0;
  g.r = () => {
    q = (Math.imul(q ^ (q >>> 15), 2246822507) + 0x9e3779b9) | 0;
    return ((q ^ (q >>> 13)) >>> 0) / 4294967296;
  };
  draw(g);
  s = { c, H, ox: W2 / 2, oy: H + 10 };
  sprites.set(f, s);
  spent += performance.now() - t0;
  return s;
}
const ROOF = ['#d2533b', '#8f3f3a', '#4c5f78', '#e07b3c', '#6b4a4a', '#3f7a78'],
  WALL = ['#fbf3e2', '#f6d9a8', '#f2b8a0', '#cfe0e2', '#ffffff', '#e9c46a'],
  BRICK = ['#c4654a', '#e6b87d', '#a8503f', '#e9ddc8', '#d98c6a', '#7f97a3'],
  GLASS = ['#3f93b5', '#2f6f9e', '#48a89c', '#6b7fc0', '#2d5a78', '#c98a4a'],
  PAINT = ['#ef8f7a', '#f3c44f', '#7fc3b4', '#8fb4dc', '#e7a5bb', '#b9cf7a'];
/* round walls: facets from the right edge (dark) to the left edge (light) */
const arcP = (u, v, r, a) => [u + r * Math.cos(a), v + r * Math.sin(a)];
function cyl(g, u, v, r, z0, z1, col, o = {}) {
  const K = 10,
    a0 = -Math.PI / 4,
    r1 = o.r1 ?? r,
    nf = o.fh ? Math.floor((z1 - z0) / o.fh) : 0;
  for (let k = 0; k < K; k++) {
    const a = a0 + (Math.PI * k) / K,
      b = a0 + (Math.PI * (k + 1)) / K + 0.02,
      f = 0.6 + (0.36 * (k + 0.5)) / K,
      [p, q] = arcP(u, v, r, a),
      [s, t] = arcP(u, v, r, b),
      [p1, q1] = arcP(u, v, r1, a),
      [s1, t1] = arcP(u, v, r1, b);
    poly(
      g,
      [
        [p, q, z0],
        [s, t, z0],
        [s1, t1, z1],
        [p1, q1, z1]
      ],
      T(g, col, f)
    );
    for (let j = 0; j < nf; j++) {
      const z = z0 + j * o.fh + o.fh * 0.22,
        h = o.fh * 0.56,
        on = g.r() < (o.lit || 0.5),
        c = g.r(),
        m = a + (b - a) * 0.12,
        e = a + (b - a) * 0.88,
        A1 = arcP(u, v, r, m),
        B1 = arcP(u, v, r, e);
      poly(
        g,
        [
          [...A1, z],
          [...B1, z],
          [...B1, z + h],
          [...A1, z + h]
        ],
        g.n && on ? LIT[(c * 4) | 0] : T(g, o.glass, f * (0.95 + c * 0.3))
      );
    }
  }
  disc(g, u, v, r1, z1, o.top || col);
}
function disc(g, u, v, r, z, col, f = 1.06) {
  const c = g.c;
  c.fillStyle = T(g, snow(g, col), f);
  c.beginPath();
  c.ellipse(g.ox + (u - v) * HW, g.oy + (u + v) * HH - z, r * HW * 1.414, r * HH * 1.414, 0, 0, 7);
  c.fill();
}
function dome(g, u, v, r, z, h, col) {
  const c = g.c,
    x = g.ox + (u - v) * HW,
    y = g.oy + (u + v) * HH - z,
    w = r * HW * 1.414;
  c.fillStyle = T(g, col, 0.78);
  c.beginPath();
  c.ellipse(x, y, w, h, 0, Math.PI, 0);
  c.ellipse(x, y, w, w / 2, 0, 0, Math.PI);
  c.fill();
  c.fillStyle = T(g, col, 1.08);
  c.beginPath();
  c.ellipse(x - w * 0.2, y - h * 0.08, w * 0.62, h * 0.76, 0, Math.PI, 0);
  c.ellipse(x - w * 0.2, y - h * 0.08, w * 0.62, w * 0.2, 0, 0, Math.PI);
  c.fill();
}
function spire(g, i0, i1, j0, j1, z, h, col) {
  const m = (i0 + i1) / 2,
    n = (j0 + j1) / 2;
  poly(
    g,
    [
      [i0, j1, z],
      [i1, j1, z],
      [m, n, z + h]
    ],
    T(g, col, 1.02)
  );
  poly(
    g,
    [
      [i1, j1, z],
      [i1, j0, z],
      [m, n, z + h]
    ],
    T(g, col, 0.72)
  );
}
function beacon(g, z) {
  if (g.n) {
    g.c.fillStyle = '#ff5a4d';
    g.c.beginPath();
    g.c.arc(g.ox, g.oy + HH - z, 1.8, 0, 7);
    g.c.fill();
  }
}
const CARC2 = ['#e0483a', '#f4f4ef', '#2f5fa8', '#ffd21f', '#8d979b'];
