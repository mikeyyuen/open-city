/* What the big towers on merged plots look like. Everything is measured in tiles from the back corner of the site,
   w wide and h deep; heights are in pixels. Volumes must be drawn from the back corner to the front. */
const lotHeight = l => 30 + ((Math.max(4, Math.round(l.f / 5)) * 5 * 2.9) | 0);
/* rows of windows on the two street faces, `pitch` tiles apart */
function glazing(g, u0, v0, u1, v1, z0, z1, fh, pitch, glass, o = {}) {
  const nf = Math.floor((z1 - z0) / fh),
    ww = o.w || 0.6,
    hh = o.h || 0.6,
    lit = o.lit || 0.45,
    pane = (f, a, b, z, t, col) =>
      poly(
        g,
        f
          ? [
              [u1, a, z],
              [u1, b, z],
              [u1, b, t],
              [u1, a, t]
            ]
          : [
              [a, v1, z],
              [b, v1, z],
              [b, v1, t],
              [a, v1, t]
            ],
        col
      );
  for (const f of [0, 1]) {
    const a = f ? v0 : u0,
      b = f ? v1 : u1,
      n = Math.max(1, Math.round((b - a) / pitch)),
      s = (b - a) / n;
    for (let r = 0; r < nf; r++) {
      const z = z0 + r * fh + (fh * (1 - hh)) / 2,
        t = z + fh * hh;
      if (o.ribbon) {
        pane(f, a + 0.02, b - 0.02, z, t, T(g, glass, (f ? 0.76 : 1) * (0.94 + g.r() * 0.12)));
        if (!g.n) continue;
      }
      for (let k = 0; k < n; k++) {
        const on = g.r() < lit,
          c = g.r();
        if (o.ribbon && !on) continue;
        const q = a + s * (k + (1 - ww) / 2);
        pane(f, q, q + s * ww, z, t, g.n && on ? (g.lit || LIT)[(c * 4) | 0] : T(g, glass, (f ? 0.78 : 1) * (0.86 + c * 0.28)));
      }
    }
  }
}
/* thin upright piers on both faces */
function piers(g, u0, v0, u1, v1, z0, z1, pitch, col, wd = 1) {
  const nu = Math.max(1, Math.round((u1 - u0) / pitch)),
    nv = Math.max(1, Math.round((v1 - v0) / pitch));
  for (let j = 0; j <= nu; j++) {
    const e = u0 + ((u1 - u0) * j) / nu;
    line(
      g,
      [
        [e, v1 + 0.004, z0],
        [e, v1 + 0.004, z1]
      ],
      T(g, col),
      wd
    );
  }
  for (let j = 0; j <= nv; j++) {
    const e = v0 + ((v1 - v0) * j) / nv;
    line(
      g,
      [
        [u1 + 0.004, e, z0],
        [u1 + 0.004, e, z1]
      ],
      T(g, col, 0.78),
      wd
    );
  }
}
/* a glazed block with a parapet and plant on the roof */
function massing(g, u0, v0, u1, v1, z0, z1, s) {
  box(g, u0, v0, u1, v1, z0, z1, s.wall, s.roof || '#cfd4d2');
  glazing(g, u0, v0, u1, v1, z0 + 1, z1 - 2, s.fh || 6, s.pitch || 0.2, s.glass, s);
  if (s.pier) piers(g, u0, v0, u1, v1, z0, z1, s.bay || 0.2, s.pier);
  band(g, u0 - 0.01, v0 - 0.01, u1 + 0.012, v1 + 0.012, z1 - 2, z1, s.trim || s.wall);
}
const plant = (g, u0, v0, u1, v1, z) => {
  const a = (u1 - u0) * 0.28,
    b = (v1 - v0) * 0.28;
  box(g, u0 + a, v0 + b, u1 - a, v1 - b, z, z + 5, '#aab2b2');
  disc(g, u0 + a * 1.9, v0 + b * 1.9, 0.07, z + 5.4, '#7c8688');
};
/* the street floors: shop windows all round, lit in the evening */
function streetFloor(g, u0, v0, u1, v1, col, z = 10) {
  box(g, u0, v0, u1, v1, 0, z, col);
  glazing(g, u0, v0, u1, v1, 1, z - 1.5, z - 2.5, 0.25, '#62b6c9', { w: 0.84, h: 0.8, lit: 0.95 });
  band(g, u0 - 0.02, v0 - 0.02, u1 + 0.025, v1 + 0.025, z - 1.6, z, '#f1ede2');
}
function lamp(g, u, v, z) {
  if (!g.n) return;
  g.c.fillStyle = '#ff5a4d';
  g.c.beginPath();
  g.c.arc(g.ox + (u - v) * HW, g.oy + (u + v) * HH - z, 1.9, 0, 7);
  g.c.fill();
}
function mast(g, u, v, z, h, col = '#eef2f2') {
  box(g, u - 0.03, v - 0.03, u + 0.03, v + 0.03, z, z + h * 0.45, col);
  line(
    g,
    [
      [u, v, z + h * 0.4],
      [u, v, z + h]
    ],
    T(g, col),
    1.4
  );
  lamp(g, u, v, z + h);
}
const paveLot = (g, w, h, col = '#d9d4c6') => box(g, 0.03, 0.03, w - 0.03, h - 0.03, 0, 1.4, col);
const DARKG = ['#2f3c46', '#4a3b2e', '#27454f', '#3a3f52'],
  LITG = ['#5fb0cc', '#4f93bd', '#6bb8a8', '#8f9fd6'];

/* [name, earliest era, last era, smallest and largest site, draw(g, w, h, H, q, era)] */
const FORMS = [
  /* setbacks to a slim crown and a mast, as the light laws of the twenties asked for */
  [
    'Setback tower',
    3,
    7,
    4,
    16,
    (g, w, h, H, q) => {
      const c = STONE[q],
        s = { wall: c, glass: '#3b5566', w: 0.46, h: 0.68, pitch: 0.19, pier: '#fffaf0', trim: [GOLD, '#3f8a78', '#b5573f', '#2d5a78'][q] },
        m = Math.min(w, h),
        n = 5;
      streetFloor(g, 0.05, 0.05, w - 0.05, h - 0.05, c, 11);
      for (let k = 0; k < n; k++) {
        const i = 0.06 + m * [0, 0.06, 0.13, 0.21, 0.29][k];
        massing(g, i, i, w - i, h - i, k ? H * [0, 0.24, 0.42, 0.8, 0.93][k] : 11, H * [0.24, 0.42, 0.8, 0.93, 1][k], s);
      }
      const e = 0.06 + m * 0.36;
      spire(g, e, w - e, e, h - e, H, 20, s.trim);
      mast(g, w / 2, h / 2, H + 12, 34);
    }
  ],
  /* brick and stone with a stepped, shining crown */
  [
    'Crowned tower',
    3,
    7,
    4,
    9,
    (g, w, h, H, q) => {
      const c = [RED[0], '#d8d2c2', RED[3], '#b9b4ab'][q],
        s = { wall: c, glass: '#33505f', w: 0.42, h: 0.66, pitch: 0.18, trim: '#f4ead7' },
        a = Math.min(w, h) * 0.17;
      streetFloor(g, 0.05, 0.05, w - 0.05, h - 0.05, '#d9ccb0', 12);
      massing(g, 0.06, 0.06, w - 0.06, h - 0.06, 12, H * 0.3, s);
      massing(g, a, a, w - a, h - a, H * 0.3, H * 0.84, { ...s, pier: mix(c, '#ffffff', 0.35), bay: 0.36 });
      const cr = q % 2 ? '#5aa694' : '#dfe6e8';
      for (let k = 0; k < 5; k++) {
        const i = a + 0.03 + k * Math.min(w, h) * 0.055;
        box(g, i, i, w - i, h - i, H * 0.84 + k * 9, H * 0.84 + (k + 1) * 9, cr);
        glazing(g, i, i, w - i, h - i, H * 0.84 + k * 9 + 1, H * 0.84 + (k + 1) * 9 - 1, 7, 0.24, '#f0c96a', { w: 0.4, h: 0.8, lit: 0.95 });
      }
      const e = a + 0.03 + Math.min(w, h) * 0.25;
      spire(g, e, w - e, e, h - e, H * 0.84 + 45, 30, cr);
      lamp(g, w / 2, h / 2, H * 0.84 + 76);
    }
  ],
  /* one dark slab standing back on an open plaza */
  [
    'Slab on a plaza',
    4,
    8,
    4,
    9,
    (g, w, h, H, q) => {
      const c = DARKG[q],
        d = w >= h;
      paveLot(g, w, h);
      const [u0, v0, u1, v1] = d ? [0.12, 0.12, w - 0.12, Math.max(0.95, h * 0.56)] : [0.12, 0.12, Math.max(0.95, w * 0.56), h - 0.12];
      shade(g, u0, v0, u1, v1, H);
      box(g, u0 + 0.1, v0 + 0.1, u1 - 0.1, v1 - 0.1, 1.4, 12, g.n ? '#ffe2a0' : '#9fd0da');
      massing(g, u0, v0, u1, v1, 12, H, {
        wall: c,
        glass: mix(c, '#8fc4dc', 0.45),
        ribbon: 1,
        h: 0.62,
        fh: 6,
        pitch: 0.16,
        pier: mix(c, '#c9a66b', 0.4),
        bay: 0.24,
        trim: c,
        roof: '#59646a'
      });
      plant(g, u0, v0, u1, v1, H);
      for (let k = 0; k < 4; k++) d ? tree(g, 0.3 + (k * (w - 0.5)) / 3, h - 0.2, k, 0.6) : tree(g, w - 0.2, 0.3 + (k * (h - 0.5)) / 3, k, 0.6);
      d
        ? box(g, w * 0.4, h * 0.7, w * 0.62, h * 0.8, 1.4, 3, g.n ? '#4d8fc0' : '#7fd0e0')
        : box(g, w * 0.7, h * 0.4, w * 0.8, h * 0.62, 1.4, 3, g.n ? '#4d8fc0' : '#7fd0e0');
    }
  ],
  /* square at the street, square again at the top but turned: tall triangles of glass between */
  [
    'Faceted tower',
    5,
    9,
    4,
    9,
    (g, w, h, H, q) => {
      const gl = LITG[q],
        i = 0.12,
        z = 20;
      shade(g, i, i, w - i, h - i, H);
      streetFloor(g, i, i, w - i, h - i, '#e3e9ea', z);
      const A1 = [i, h - i],
        B = [w - i, h - i],
        C = [w - i, i],
        m0 = [i, h / 2],
        m1 = [w / 2, h - i],
        m2 = [w - i, h / 2],
        m3 = [w / 2, i],
        at = (p, r, t) => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t, z + (H - z) * t],
        tri = (a, b, c, f) => poly(g, [a, b, c], wall(g, gl, f, w / 2, h / 2, z, H));
      tri([...A1, z], [...m0, H], [...m1, H], 1.12);
      tri([...C, z], [...m2, H], [...m3, H], 0.6);
      tri([...A1, z], [...B, z], [...m1, H], 0.94);
      tri([...B, z], [...C, z], [...m2, H], 0.7);
      tri([...B, z], [...m1, H], [...m2, H], 0.83);
      const n = Math.floor((H - z) / 5.5),
        edge = (p, r, t, f) => {
          line(g, [p, r], T(g, mix(gl, '#ffffff', 0.45), f), 0.9);
          if (!g.n) return;
          for (let k = 0; k < 7; k++) {
            const e = g.r() * 0.9;
            if (g.r() < 0.6)
              line(
                g,
                [e, e + 0.08].map(x => p.map((v, j) => v + (r[j] - v) * x)),
                LIT[(g.r() * 4) | 0],
                1.8
              );
          }
        };
      for (let k = 1; k < n; k++) {
        const t = k / n;
        edge(at(A1, m1, t), at(B, m1, t), t, 0.95);
        edge(at(B, m1, t), at(B, m2, t), t, 0.85);
        edge(at(B, m2, t), at(C, m2, t), t, 0.72);
      }
      for (const [p, r] of [
        [A1, m1],
        [B, m1],
        [B, m2],
        [C, m2]
      ])
        line(
          g,
          [
            [...p, z],
            [...r, H]
          ],
          T(g, '#f4f8f8'),
          1.3
        );
      poly(
        g,
        [m0, m3, m2, m1].map(p => [...p, H]),
        T(g, snow(g, '#dfe7ea'), 1.06)
      );
      mast(g, w / 2, h / 2, H, 44);
    }
  ],
  /* boxes piled up a little out of true */
  [
    'Stacked blocks',
    6,
    9,
    4,
    9,
    (g, w, h, H, q) => {
      const n = 5,
        gl = LITG[q],
        s = { wall: '#eef2f1', glass: gl, ribbon: 1, h: 0.66, fh: 6.4, pitch: 0.2, trim: '#ffffff' };
      paveLot(g, w, h);
      shade(g, 0.1, 0.1, w - 0.1, h - 0.1, H);
      for (let k = 0; k < n; k++) {
        const j = [0.1, 0, 0.16, 0.04, 0.2][(k + q) % n] * Math.min(w, h),
          r = [0.02, 0.14, 0, 0.18, 0.08][(k + q * 2) % n] * Math.min(w, h),
          z0 = k ? 2 + ((H - 2) * k) / n : 1.4;
        massing(g, 0.08 + j, 0.08 + r, w - 0.08 - r * 0.8, h - 0.08 - j * 0.8, z0, 2 + ((H - 2) * (k + 1)) / n, s);
      }
      roofTree(g, w * 0.45, h * 0.45, H, q, 0.55);
      roofTree(g, w * 0.58, h * 0.58, H, q + 1, 0.55);
    }
  ],
  /* two of a kind over a shared base, with a bridge between them */
  [
    'Twin towers',
    5,
    9,
    6,
    16,
    (g, w, h, H, q) => {
      const gl = LITG[q],
        s = { wall: mix(gl, '#ffffff', 0.25), glass: gl, fh: 6, pitch: 0.17, w: 0.74, h: 0.72, lit: 0.5, pier: '#f4f7f7', bay: 0.34, trim: '#f4f7f7' },
        d = w >= h;
      streetFloor(g, 0.06, 0.06, w - 0.06, h - 0.06, '#e6e2d6', 14);
      const a = d ? [0.16, 0.2, w * 0.41, h - 0.2] : [0.2, 0.16, w - 0.2, h * 0.41],
        b = d ? [w * 0.59, 0.2, w - 0.16, h - 0.2] : [0.2, h * 0.59, w - 0.2, h - 0.16],
        z = H * 0.56;
      massing(g, ...a, 14, H, s);
      plant(g, ...a, H);
      if (d) massing(g, w * 0.41, h * 0.36, w * 0.59, h * 0.6, z, z + 13, { ...s, wall: '#f4f7f7' });
      else massing(g, w * 0.36, h * 0.41, w * 0.6, h * 0.59, z, z + 13, { ...s, wall: '#f4f7f7' });
      massing(g, ...b, 14, H * 0.95, s);
      plant(g, ...b, H * 0.95);
      mast(g, (a[0] + a[2]) / 2, (a[1] + a[3]) / 2, H + 5, 26);
      mast(g, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, H * 0.95 + 5, 26);
    }
  ],
  /* a thin stone slab among lower wings, round a sunken square */
  [
    'Tower and wings',
    3,
    8,
    9,
    16,
    (g, w, h, H, q) => {
      const c = STONE[(q + 2) % 4],
        s = { wall: c, glass: '#43606f', w: 0.44, h: 0.7, pitch: 0.19, pier: '#fffaf0', bay: 0.19, trim: '#e9dfc6' };
      paveLot(g, w, h);
      massing(g, 0.08, 0.08, w * 0.3, h * 0.62, 1.4, H * 0.34, s);
      shade(g, w * 0.36, 0.1, w - 0.3, h * 0.36, H);
      massing(g, w * 0.36, 0.14, w - 0.34, h * 0.38, 1.4, H * 0.7, s);
      massing(g, w * 0.42, 0.17, w - 0.52, h * 0.35, H * 0.7, H, s);
      plant(g, w * 0.42, 0.17, w - 0.52, h * 0.35, H);
      massing(g, w * 0.76, h * 0.46, w - 0.08, h - 0.08, 1.4, H * 0.24, s);
      massing(g, 0.08, h * 0.7, w * 0.3, h - 0.08, 1.4, H * 0.16, s);
      box(g, w * 0.38, h * 0.56, w * 0.68, h * 0.86, 1.4, 2.2, g.n ? '#7fb0d8' : '#cfeaf2');
      for (let k = 0; k < 4; k++) tree(g, w * (0.36 + k * 0.11), h * 0.93, k, 0.6);
      tree(g, w * 0.36, h * 0.5, 1, 0.6);
      tree(g, w * 0.71, h * 0.52, 2, 0.6);
    }
  ],
  /* a round tower on a round base */
  [
    'Round tower',
    5,
    9,
    4,
    9,
    (g, w, h, H, q) => {
      const gl = LITG[q],
        u = w / 2,
        v = h / 2,
        r = Math.min(w, h) / 2 - 0.12;
      paveLot(g, w, h);
      shade(g, 0.2, 0.2, w - 0.2, h - 0.2, H);
      cyl(g, u, v, r, 1.4, 16, '#eef2f2', { fh: 13, glass: '#7fd0e0', lit: 0.95 });
      const K = 7;
      for (let k = 0; k < K; k++) {
        const z0 = 16 + ((H - 16) * k) / K,
          z1 = 16 + ((H - 16) * (k + 1)) / K,
          e = r * (0.86 - 0.05 * k * (q % 2 ? 1 : 0.4));
        cyl(g, u, v, e, z0, z1 - 3, gl, { fh: 5.8, glass: mix(gl, '#ffffff', 0.45), lit: 0.55 });
        cyl(g, u, v, e + 0.03, z1 - 3, z1, '#f4f7f7');
      }
      const e = r * (0.86 - 0.05 * (K - 1) * (q % 2 ? 1 : 0.4));
      if (q % 2) dome(g, u, v, e * 0.9, H, 24, mix(gl, '#ffffff', 0.4));
      else cyl(g, u, v, e * 0.55, H, H + 10, '#dfe6ea');
      mast(g, u, v, H + (q % 2 ? 20 : 10), 26);
    }
  ],
  /* terraces all the way up, and all of them planted */
  [
    'Garden terraces',
    6,
    9,
    4,
    16,
    (g, w, h, H, q) => {
      const c = LEAFY[q],
        m = Math.min(w, h),
        n = 7;
      paveLot(g, w, h, '#cfd8c4');
      shade(g, 0.1, 0.1, w - 0.1, h - 0.1, H);
      for (let k = 0; k < n; k++) {
        const i = 0.08 + (m * 0.3 * k) / n,
          z0 = k ? 2 + H * (k / n) : 1.4,
          z1 = 2 + H * ((k + 1) / n);
        box(g, i, i, w - i, h - i, z0, z1, c, '#8fbf6a');
        glazing(g, i, i, w - i, h - i, z0 + 1, z1 - 3, 6.4, 0.24, '#4f9f98', { w: 0.7, h: 0.6 });
        band(g, i - 0.02, i - 0.02, w - i + 0.03, h - i + 0.03, z1 - 3, z1, g.w ? '#e9f2f4' : '#6fae58');
        const e = i + m * 0.02,
          p = { ...g, oy: g.oy - z1 };
        if (k < n - 1 || m < 2.5)
          for (let j = 0; j < w * 1.5; j++)
            blob(p, e + ((w - 2 * e) * (j + 0.5)) / (w * 1.5), h - e, 1.5, 2.4 + g.r() * 1.4, ['#4f9a48', '#6aa84a', '#3f8a4a'][(g.r() * 3) | 0]);
        if (k < n - 1 || m < 2.5)
          for (let j = 0; j < h * 1.5; j++)
            blob(p, w - e, e + ((h - 2 * e) * (j + 0.5)) / (h * 1.5), 1.5, 2.4 + g.r() * 1.4, ['#4f9a48', '#6aa84a', '#3f8a4a'][(g.r() * 3) | 0]);
      }
      for (const [a, b] of [
        [0.42, 0.42],
        [0.58, 0.45],
        [0.5, 0.58]
      ])
        roofTree(g, w * a, h * b, H + 2, q, 0.7);
    }
  ],
  /* white metal on tall legs, cut off at a slant */
  [
    'Slant-topped tower',
    4,
    9,
    4,
    9,
    (g, w, h, H, q) => {
      const c = ['#eef1f0', '#d9dee2', '#f3ead8', '#c9d6dd'][q],
        i = 0.12,
        t = Math.min(w, h) * 26;
      paveLot(g, w, h);
      shade(g, i, i, w - i, h - i, H);
      box(g, w * 0.35, h * 0.35, w * 0.65, h * 0.65, 1.4, 22, '#8d979b');
      for (const [a, b] of [
        [w / 2, i + 0.1],
        [i + 0.1, h / 2],
        [w - i - 0.1, h / 2],
        [w / 2, h - i - 0.1]
      ])
        box(g, a - 0.09, b - 0.09, a + 0.09, b + 0.09, 1.4, 22, c);
      massing(g, i, i, w - i, h - i, 22, H, { wall: c, glass: '#3f5f73', ribbon: 1, h: 0.5, fh: 6.2, pitch: 0.18, trim: c });
      const u0 = i,
        u1 = w - i,
        v0 = i,
        v1 = h - i;
      poly(
        g,
        [
          [u1, v1, H],
          [u1, v0, H],
          [u1, v0, H + t]
        ],
        T(g, c, 0.68)
      );
      poly(
        g,
        [
          [u0, v1, H],
          [u1, v1, H],
          [u1, v0, H + t],
          [u0, v0, H + t]
        ],
        T(g, snow(g, g.n ? '#4d6a8c' : '#5d86a8'), 1.02)
      );
      for (let k = 1; k < 6; k++)
        line(
          g,
          [
            [u0 + ((u1 - u0) * k) / 6, v1, H],
            [u0 + ((u1 - u0) * k) / 6, v0, H + t]
          ],
          T(g, '#dfe8ee'),
          0.8
        );
      lamp(g, w / 2, i, H + t);
    }
  ],
  /* a big block of flats round a garden court, with towers at two corners */
  [
    'Courtyard block',
    3,
    9,
    9,
    16,
    (g, w, h, H, q) => {
      const c = [RED[0], STONE[1], RED[2], '#e6e0d2'][q],
        s = { wall: c, glass: '#3d5668', w: 0.42, h: 0.62, pitch: 0.2, fh: 6.6, trim: '#f4ead7', roof: g.w ? '#e9eef0' : '#8c8f7c' },
        d = 0.27,
        lo = H * 0.42;
      paveLot(g, w, h, g.w ? '#e9f0f0' : '#8dbb66');
      massing(g, 0.08, 0.08, w - 0.08, h * d, 1.4, lo, s);
      massing(g, 0.12, 0.12, w * 0.4, h * 0.36, lo, H, s);
      mansard(g, 0.12, Math.min(w * 0.4, h * 0.36), H, 12, '#4c6f66');
      lamp(g, w * 0.2, h * 0.2, H + 14);
      massing(g, 0.08, h * d, w * d, h - 0.08, 1.4, lo, s);
      massing(g, w * 0.7, 0.12, w - 0.1, h * 0.4, lo, H * 0.88, s);
      plant(g, w * 0.7, 0.12, w - 0.1, h * 0.4, H * 0.88);
      for (let k = 0; k < 5; k++) tree(g, w * (0.42 + (k % 3) * 0.13), h * (0.46 + ((k * 2) % 3) * 0.12), k, 0.8);
      massing(g, w * (1 - d), h * 0.4, w - 0.08, h - 0.08, 1.4, lo * 0.7, s);
      massing(g, w * d, h * (1 - d), w * 0.56, h - 0.08, 1.4, lo * 0.55, s);
    }
  ],
  /* a whole quarter of towers on one deck, no two the same height */
  [
    'Tower quarter',
    5,
    9,
    9,
    16,
    (g, w, h, H, q) => {
      const deck = 13;
      streetFloor(g, 0.05, 0.05, w - 0.05, h - 0.05, '#e6e2d6', deck);
      const k0 = [LITG[q], DARKG[(q + 1) % 4], LITG[(q + 2) % 4], '#c9a27a'],
        z = [H, H * 0.62, H * 0.78, H * 0.4],
        at = [
          [0.12, 0.12, w * 0.46, h * 0.46],
          [w * 0.56, 0.14, w - 0.14, h * 0.42],
          [0.14, h * 0.56, w * 0.42, h - 0.14],
          [w * 0.6, h * 0.6, w - 0.12, h - 0.12]
        ];
      at.forEach((b, k) => {
        /* the garden between them lies behind the front tower */
        if (k === 3) for (let j = 0; j < 4; j++) roofTree(g, w * (0.46 + 0.03 * (j % 2)), h * (0.16 + 0.12 * j), deck, j, 0.6);
        const gl = k0[(k + q) % 4],
          s = {
            wall: mix(gl, '#ffffff', k % 2 ? 0.1 : 0.35),
            glass: mix(gl, '#bfe0ea', 0.3),
            fh: 6,
            pitch: 0.18,
            w: 0.72,
            h: 0.7,
            ribbon: k === 1,
            trim: '#f0f3f2',
            pier: k === 2 ? '#f4f7f7' : 0,
            bay: 0.3
          };
        massing(g, ...b, deck, z[k], s);
        if (k) return plant(g, ...b, z[k]);
        const [u0, v0, u1, v1] = b;
        poly(
          g,
          [
            [u0, v1, H],
            [u1, v1, H],
            [u1, v0, H + 34],
            [u0, v0, H + 34]
          ],
          T(g, snow(g, mix(gl, '#ffffff', 0.5)), 1.1)
        );
        poly(
          g,
          [
            [u1, v1, H],
            [u1, v0, H],
            [u1, v0, H + 34]
          ],
          T(g, gl, 0.7)
        );
        lamp(g, u1, v0, H + 34);
      });
    }
  ]
];
/* a shape of the time that suits the site, and as unlike as may be to what stands hereabouts */
function lotForm(l) {
  const n = l.w * l.h;
  let best = 0,
    bs = 1e9;
  FORMS.forEach(([, from, to, small, large], k) => {
    if (S.era < from || S.era > to || n < small || n > large || (k === 10 && l.t !== RES)) return;
    let s = R() * 2.2 + (k === 2 && l.t === RES ? 1 : 0);
    for (const o of S.lots) if (o !== l && o.m === k) s += 0.12 + 3 / (1 + Math.max(0, lotGap(o, l.x, l.y, l.w, l.h)) / 4);
    if (s < bs) {
      bs = s;
      best = k;
    }
  });
  return best;
}
const lotKey = l => 'L' + l.w + l.h + '_' + l.m + '_' + l.q + '_' + lotHeight(l);
function lotSprite(l, n, f) {
  const H = lotHeight(l),
    big = Math.max(l.w, l.h);
  return sprite(lotKey(l), H + 82, n, g => FORMS[l.m][5](g, l.w, l.h, H, l.q), f, 48 * big + 72, (l.w + l.h) * HH + 14);
}
/* The slice of a tower that stands behind the front edge of tile i, or null if the tile is not on the front edge.
   A tower is as deep as several tiles, so no single place in the order of drawing is right for all of it. Cut into
   upright slices, each drawn with the front tile it belongs to, everything in front of it and behind it comes out
   right. Slices are in columns of half a tile, counted from the back corner; the outermost take in what overhangs. */
function lotSlice(l, i) {
  const a = (i % N) - l.x,
    b = ((i / N) | 0) - l.y,
    left = b === l.h - 1,
    right = a === l.w - 1;
  if (!left && !right) return null;
  const c0 = left ? a - l.h : l.w - 1 - b,
    c1 = right ? l.w - b : a - l.h + 1;
  return [left && a === 0 ? -99 : c0, right && b === 0 ? 99 : c1, left && right ? 0 : left ? -1 : 1];
}
/* draw one slice; the tower's back corner is at (sx, sy). cut takes that much off the foot of it, for one going up. */
function blitSlice(c, q, sl, sx, sy, cut = 0) {
  /* each slice laps a little under the next one in, or a pale line would show between them */
  const lap = 1,
    x0 = Math.max(0, q.ox + sl[0] * HW - (sl[2] > 0 ? lap : 0)),
    x1 = Math.min(q.w, q.ox + sl[1] * HW + (sl[2] < 0 ? lap : 0));
  if (x1 <= x0) return;
  const k = q.sp,
    h = q.h - cut;
  c.drawImage(q.c, x0 * k, 0, (x1 - x0) * k, h * k, sx - q.ox + x0, sy - q.oy + cut, x1 - x0, h);
}
