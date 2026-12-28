/* Ships, aircraft and spacecraft as small solid models. A model is a list of faces built once from lofted hulls,
   plates and boxes. For each heading it is turned, lit and drawn to a canvas of its own, and after that it is only
   copied, so a shaded airliner costs no more per frame than a flat one did. */
/* Model space: x forward, y to the right, z up, all in tiles. A tile of height is VZ pixels in this projection. */
let CRAFT_PX = 3;
const VZ = 29.4,
  TURNS = 32,
  SUN = [-0.35, 0.3, 0.887],
  EYE = [0.612, 0.612, 0.5],
  GLINT = (() => {
    const h = SUN.map((v, i) => v + EYE[i]),
      l = Math.hypot(...h);
    return h.map(v => v / l);
  })();
/* faces: { p: points, c: colour, m: a point behind the face or 0 for a two-sided plate, lit: glows at night, s: shine, b: sort bias } */
function facet(M, p, c, m, o) {
  M.push({ p, c, m, s: 0.1, b: 0, lit: 0, ...o });
}
/* a body through a row of oval sections [x, z, half width, half height, y], colour by section and angle */
function loft(M, st, col, o = {}) {
  const n = o.n || 14,
    ring = ([x, z, ry, rz, y = 0]) => Array.from({ length: n }, (_, k) => [x, y + Math.cos((k / n) * 6.2832) * ry, z + Math.sin((k / n) * 6.2832) * rz]);
  for (let j = 0; j + 1 < st.length; j++) {
    const a = ring(st[j]),
      b = ring(st[j + 1]),
      m = [(st[j][0] + st[j + 1][0]) / 2, st[j][4] || 0, (st[j][1] + st[j + 1][1]) / 2];
    for (let k = 0; k < n; k++) {
      const c = typeof col === 'function' ? col(j, k, n) : col;
      facet(M, [a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]], c, m, o);
    }
  }
}
/* the same standing upright: rings of [z, radius] */
function turned(M, st, col, o = {}) {
  const n = o.n || 16,
    [cx, cy] = o.at || [0, 0],
    ring = ([z, r]) => Array.from({ length: n }, (_, k) => [cx + Math.cos((k / n) * 6.2832) * r, cy + Math.sin((k / n) * 6.2832) * r, z]);
  for (let j = 0; j + 1 < st.length; j++) {
    const a = ring(st[j]),
      b = ring(st[j + 1]);
    for (let k = 0; k < n; k++)
      facet(M, [a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]], typeof col === 'function' ? col(j, k, n) : col, [cx, cy, (st[j][0] + st[j + 1][0]) / 2], o);
  }
}
const plate = (M, p, c, o) => facet(M, p, c, 0, o);
/* an outline [[x, y], ...] pulled up from z0 to z1; `foot` narrows it at the bottom, as a ship's side does */
function slab(M, out, z0, z1, side, top, o = {}) {
  const f = o.foot || 1,
    m = [out.reduce((a, q) => a + q[0], 0) / out.length, out.reduce((a, q) => a + q[1], 0) / out.length, (z0 + z1) / 2],
    lo = out.map(([x, y]) => [m[0] + (x - m[0]) * (o.rake || 1), m[1] + (y - m[1]) * f, z0]);
  out.forEach((q, k) => {
    const r = (k + 1) % out.length;
    facet(M, [lo[k], lo[r], [...out[r], z1], [...q, z1]], side, m, o);
  });
  if (top !== 0)
    facet(
      M,
      out.map(q => [...q, z1]),
      top || side,
      m,
      o
    );
}
const crate = (M, x0, x1, y0, y1, z0, z1, c, top, o) =>
  slab(
    M,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1]
    ],
    z0,
    z1,
    c,
    top,
    o
  );
/* a run of windows down both sides of a box or hull */
function panes(M, x0, x1, n, y, z0, z1, c = '#3f6f8c') {
  const w = (x1 - x0) / n;
  for (const s of [1, -1])
    for (let k = 0; k < n; k++)
      facet(
        M,
        [
          [x0 + (k + 0.18) * w, y * s, z0],
          [x0 + (k + 0.82) * w, y * s, z0],
          [x0 + (k + 0.82) * w, y * s, z1],
          [x0 + (k + 0.18) * w, y * s, z1]
        ],
        c,
        [x0 + (k + 0.5) * w, 0, z0],
        { lit: 1, b: 0.03 }
      );
}

/* ---------- the models ---------- */
const LIVERY = ['#d8483a', '#2f5fa8', '#1f8a70', '#e08a1c', '#6a4fa3', '#22384f'];
function mAirliner(M, v) {
  const c = LIVERY[v % 6],
    big = v > 5,
    r = big ? 0.105 : 0.088;
  loft(
    M,
    [
      [-0.86, 0.2, 0.008, 0.012],
      [-0.66, 0.185, 0.045, 0.05],
      [-0.42, 0.165, r * 0.94, r * 0.95],
      [-0.1, 0.16, r, r],
      [0.48, 0.16, r, r],
      [0.66, 0.155, r * 0.86, r * 0.84],
      [0.78, 0.145, r * 0.56, r * 0.55],
      [0.85, 0.135, 0.012, 0.012]
    ],
    (j, k, n) => (j === 0 || (j === 1 && k < n / 2) ? c : k > n * 0.58 && k < n * 0.92 ? '#aeb9c0' : j === 5 && k > 1 && k < n / 2 - 1 ? '#26343f' : '#fbfcfc'),
    { s: 0.35 }
  );
  panes(M, -0.45, 0.56, 13, r * 0.985, 0.172, 0.195, '#31566e');
  for (const s of [1, -1]) {
    plate(
      M,
      [
        [0.2, 0.06 * s, 0.13],
        [-0.02, 0.36 * s, 0.155],
        [-0.27, 0.78 * s, 0.2],
        [-0.36, 0.78 * s, 0.2],
        [-0.2, 0.34 * s, 0.152],
        [-0.16, 0.06 * s, 0.13]
      ],
      '#cfd8dd',
      { b: s > 0 ? 0.02 : -0.02, s: 0.2 }
    );
    plate(
      M,
      [
        [-0.27, 0.78 * s, 0.2],
        [-0.36, 0.8 * s, 0.29],
        [-0.42, 0.8 * s, 0.29],
        [-0.36, 0.78 * s, 0.2]
      ],
      c
    );
    plate(
      M,
      [
        [-0.62, 0.03 * s, 0.2],
        [-0.8, 0.28 * s, 0.22],
        [-0.88, 0.28 * s, 0.22],
        [-0.8, 0.03 * s, 0.2]
      ],
      '#cfd8dd'
    );
    for (const e of big ? [0.27, 0.5] : [0.3])
      loft(
        M,
        [
          [0.2 - e * 0.45, 0.1, 0.028, 0.028, e * s],
          [0.32 - e * 0.45, 0.1, 0.042, 0.042, e * s],
          [0.38 - e * 0.45, 0.1, 0.038, 0.038, e * s],
          [0.381 - e * 0.45, 0.1, 0.004, 0.004, e * s]
        ],
        j => (j > 1 ? '#2a333b' : j ? c : '#e6ebee'),
        { n: 9, s: 0.3 }
      );
  }
  plate(
    M,
    [
      [-0.52, 0, 0.21],
      [-0.75, 0, 0.47],
      [-0.86, 0, 0.47],
      [-0.82, 0, 0.21]
    ],
    c,
    { b: 0.05 }
  );
}
function mFighter(M, v) {
  const c = ['#e0483a', '#f4f4ef', '#2f5fa8', '#e0483a', '#f4f4ef'][v % 5];
  loft(
    M,
    [
      [-0.4, 0.12, 0.05, 0.045],
      [-0.1, 0.12, 0.07, 0.055],
      [0.22, 0.12, 0.05, 0.05],
      [0.5, 0.115, 0.006, 0.006]
    ],
    (j, k, n) => (j === 1 && k > 2 && k < n / 2 - 2 ? '#27465c' : c),
    { n: 12, s: 0.35 }
  );
  for (const s of [1, -1]) {
    plate(
      M,
      [
        [0.16, 0.04 * s, 0.12],
        [-0.3, 0.38 * s, 0.12],
        [-0.38, 0.38 * s, 0.12],
        [-0.36, 0.04 * s, 0.12]
      ],
      mix(c, '#ffffff', 0.18)
    );
  }
  plate(
    M,
    [
      [-0.16, 0, 0.16],
      [-0.36, 0, 0.32],
      [-0.44, 0, 0.32],
      [-0.4, 0, 0.14]
    ],
    '#22384f'
  );
}
function mAirship(M, v) {
  const c = PAINT[v % PAINT.length],
    st = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12,
      r = Math.sin(Math.PI * Math.pow(t, 0.85)) ** 0.62;
    st.push([-1.1 + t * 2.2, 0.45, 0.02 + r * 0.33, 0.02 + r * 0.33]);
  }
  loft(M, st, (j, k, n) => (k === 0 || k === n - 1 || k === n / 2 || k === n / 2 - 1 ? c : j === 11 ? c : k & 1 ? '#eef2f3' : '#e2e8ea'), { n: 18, s: 0.28 });
  for (const [y, z] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0]
  ])
    plate(
      M,
      [
        [-0.72, y * 0.2, 0.45 + z * 0.2],
        [-0.9, y * 0.46, 0.45 + z * 0.46],
        [-1.12, y * 0.46, 0.45 + z * 0.46],
        [-1.08, y * 0.05, 0.45 + z * 0.05]
      ],
      c,
      { b: 0.02 }
    );
  crate(M, -0.12, 0.34, -0.075, 0.075, 0.02, 0.13, '#4a5760', '#39434a', { b: 0.1 });
  panes(M, -0.1, 0.32, 6, 0.077, 0.06, 0.11, '#a9d4e4');
  for (const s of [1, -1])
    loft(
      M,
      [
        [-0.38, 0.22, 0.02, 0.02, 0.25 * s],
        [-0.26, 0.22, 0.045, 0.045, 0.25 * s],
        [-0.18, 0.22, 0.01, 0.01, 0.25 * s]
      ],
      '#59656b',
      { n: 8 }
    );
}
function mBalloon(M, v) {
  const c = PAINT[v % 6],
    d = ['#ffffff', '#ffd21f', '#f4f4ef', '#e0483a', '#fff3cf', '#2f5fa8'][(v * 5 + 1) % 6],
    kind = v % 3,
    st = [
      [0.4, 0.09],
      [0.5, 0.17],
      [0.66, 0.31],
      [0.84, 0.43],
      [1.02, 0.49],
      [1.2, 0.48],
      [1.36, 0.4],
      [1.48, 0.26],
      [1.54, 0.12],
      [1.56, 0.004]
    ];
  turned(M, st, (j, k) => ((kind === 0 ? (k >> 1) & 1 : kind === 1 ? j === 3 || j === 4 || (j < 2 && k & 1) : (k + j) & 2) ? d : c), { n: 20, s: 0.16 });
  crate(M, -0.07, 0.07, -0.07, 0.07, 0, 0.12, '#8a5c3a', '#4a3020');
  crate(M, -0.078, 0.078, -0.078, 0.078, 0.1, 0.125, '#5e3c24', '#4a3020', { b: 0.02 });
  for (const a of [-0.065, 0.065])
    for (const b of [-0.065, 0.065])
      plate(
        M,
        [
          [a - 0.004, b + 0.004, 0.12],
          [a + 0.004, b - 0.004, 0.12],
          [a * 1.25 + 0.004, b * 1.25 - 0.004, 0.42],
          [a * 1.25 - 0.004, b * 1.25 + 0.004, 0.42]
        ],
        '#5b4a48'
      );
}
function mCopter(M, v) {
  const c = v % 2 ? '#e0483a' : '#f4f4ef';
  loft(
    M,
    [
      [-0.5, 0.17, 0.012, 0.014],
      [-0.16, 0.15, 0.03, 0.035],
      [-0.08, 0.13, 0.09, 0.09],
      [0.08, 0.12, 0.1, 0.095],
      [0.2, 0.11, 0.06, 0.06],
      [0.24, 0.1, 0.01, 0.01]
    ],
    (j, k, n) => (j > 2 && k > 0 && k < n / 2 ? '#2b4658' : c),
    { n: 12, s: 0.35 }
  );
  plate(
    M,
    [
      [-0.42, 0, 0.17],
      [-0.52, 0, 0.3],
      [-0.57, 0, 0.3],
      [-0.52, 0, 0.16]
    ],
    '#2f5fa8'
  );
  for (const s of [1, -1]) crate(M, -0.12, 0.16, 0.085 * s - 0.008, 0.085 * s + 0.008, 0, 0.014, '#39434a');
  crate(M, -0.012, 0.012, -0.012, 0.012, 0.21, 0.26, '#39434a');
}
function mDrone(M, v) {
  const c = ['#f4f6f5', '#ffd21f', '#e0483a'][v % 3];
  loft(
    M,
    [
      [-0.16, 0.1, 0.02, 0.012],
      [-0.06, 0.1, 0.08, 0.035],
      [0.1, 0.1, 0.07, 0.032],
      [0.17, 0.1, 0.01, 0.01]
    ],
    (j, k, n) => (j === 1 && k > 1 && k < n / 2 - 1 ? '#27465c' : c),
    { n: 10, s: 0.4 }
  );
  for (const [x, y] of [
    [0.09, 0.14],
    [0.09, -0.14],
    [-0.1, 0.14],
    [-0.1, -0.14]
  ])
    turned(
      M,
      [
        [0.095, 0.05],
        [0.115, 0.05],
        [0.116, 0.004]
      ],
      '#59656b',
      { n: 8, at: [x, y] }
    );
}
/* the outline of a ship's deck: square at the stern, a fine bow */
const deck = (L, B, sharp = 0.34) => [
  [-L, B * 0.82],
  [-L * 0.93, B],
  [L * (1 - sharp), B],
  [L * (1 - sharp * 0.45), B * 0.62],
  [L, 0],
  [L * (1 - sharp * 0.45), -B * 0.62],
  [L * (1 - sharp), -B],
  [-L * 0.93, -B],
  [-L, -B * 0.82]
];
function mShip(M, v) {
  const kind = v % 3,
    c = ['#2f5fa8', '#39434a', '#b5473a', '#3f7a78'][((v / 3) | 0) % 4],
    h = (v / 12) | 0,
    CC = ['#d2533b', '#e9c46a', '#2f5fa8', '#e9eceb', '#3f9a78', '#f08a3c'];
  if (kind === 2) {
    slab(M, deck(1.05, 0.21, 0.42), 0, 0.05, '#22384f', 0, { foot: 0.86, rake: 0.95 });
    slab(M, deck(1.08, 0.215, 0.42), 0.05, 0.22, '#f7f9f9', '#d9b98a', { foot: 0.96, rake: 0.98, s: 0.25 });
    panes(M, -0.85, 0.55, 18, 0.214, 0.12, 0.15, '#3f6f8c');
    for (let k = 0; k < 4; k++) {
      const x0 = -0.86 + k * 0.06,
        x1 = 0.55 - k * 0.12,
        z = 0.22 + k * 0.085;
      crate(M, x0, x1, -0.18 + k * 0.01, 0.18 - k * 0.01, z, z + 0.075, '#ffffff', '#e3e9ea', { b: k * 0.06 });
      panes(M, x0 + 0.03, x1 - 0.03, 16 - k * 2, 0.182 - k * 0.01, z + 0.02, z + 0.055, '#4a86a3');
    }
    for (const s of [1, -1])
      for (let k = 0; k < 5; k++)
        crate(M, -0.55 + k * 0.2, -0.43 + k * 0.2, 0.185 * s - 0.018, 0.185 * s + 0.018, 0.235, 0.27, '#f08a3c', '#e9eceb', { b: s * 0.12 });
    crate(M, -0.1, 0.12, -0.07, 0.07, 0.56, 0.565, '#5cc3dd', '#5cc3dd', { b: 0.4 });
    loft(
      M,
      [
        [-0.62, 0.6, 0.02, 0.02],
        [-0.6, 0.64, 0.05, 0.1],
        [-0.44, 0.64, 0.05, 0.1],
        [-0.4, 0.6, 0.02, 0.02]
      ],
      '#e0483a',
      { n: 10, b: 0.3 }
    );
    return;
  }
  const D = deck(1, 0.21, 0.3);
  slab(M, D, 0, 0.06, '#8f3f3a', 0, { foot: 0.84, rake: 0.95 });
  slab(M, D, 0.06, 0.21, kind ? '#5b3a3a' : c, kind ? '#a9584a' : '#8b979b', { foot: 0.95, rake: 0.985, s: 0.16 });
  /* raised bow */
  slab(
    M,
    [
      [0.72, 0.18],
      [0.87, 0.12],
      [1, 0],
      [0.87, -0.12],
      [0.72, -0.18]
    ],
    0.21,
    0.27,
    kind ? '#5b3a3a' : c,
    '#a5afb2'
  );
  if (kind) {
    for (let k = 0; k < 4; k++)
      turned(
        M,
        [
          [0.21, 0.13],
          [0.27, 0.125],
          [0.33, 0.09],
          [0.36, 0.005]
        ],
        '#e3e6e2',
        { n: 14, at: [-0.4 + k * 0.29, 0], s: 0.3, b: 0.05 }
      );
    crate(M, -0.5, 0.66, -0.012, 0.012, 0.36, 0.385, '#d9a24a', '#e8bd6a', { b: 0.25 });
  } else
    for (let b = 0; b < 6; b++)
      for (let a = 0; a < 4; a++) {
        const x = -0.56 + b * 0.205,
          y = -0.18 + a * 0.09,
          n = 2 + ((b * 2 + a + h) % 3 ? 1 : 0) - (b === 5 ? 1 : 0);
        for (let z = 0; z < n; z++)
          crate(M, x, x + 0.185, y, y + 0.084, 0.21 + z * 0.075, 0.282 + z * 0.075, CC[(b * 3 + a * 2 + z + h) % 6], undefined, { b: z * 0.02 });
      }
  crate(M, -0.88, -0.66, -0.17, 0.17, 0.21, 0.6, '#f6f5ee', '#dfe3e2');
  for (let k = 0; k < 4; k++) panes(M, -0.86, -0.68, 3, 0.172, 0.27 + k * 0.08, 0.31 + k * 0.08, '#4a86a3');
  plate(
    M,
    [
      [-0.655, -0.15, 0.51],
      [-0.655, 0.15, 0.51],
      [-0.655, 0.15, 0.57],
      [-0.655, -0.15, 0.57]
    ],
    '#26465c',
    { lit: 1, b: 0.03 }
  );
  crate(M, -0.8, -0.72, -0.22, 0.22, 0.58, 0.62, '#f6f5ee', '#dfe3e2', { b: 0.1 });
  crate(M, -0.95, -0.89, -0.05, 0.05, 0.21, 0.68, c === '#39434a' ? '#e08a1c' : c, '#26343f');
}
function mFerry(M) {
  slab(M, deck(0.5, 0.16, 0.36), 0, 0.12, '#2f6f9e', '#c9b79a', { foot: 0.85, rake: 0.94, s: 0.2 });
  crate(M, -0.4, 0.24, -0.13, 0.13, 0.12, 0.24, '#f7f9f8', '#e3e9ea');
  panes(M, -0.38, 0.22, 8, 0.132, 0.15, 0.21, '#4a86a3');
  crate(M, -0.3, 0.16, -0.1, 0.1, 0.24, 0.25, '#2f6f9e', '#d6dcda', { b: 0.05 });
  crate(M, 0.02, 0.18, -0.08, 0.08, 0.25, 0.36, '#ffffff', '#dfe6e6', { b: 0.08 });
  panes(M, 0.03, 0.17, 2, 0.082, 0.29, 0.34, '#26465c');
  crate(M, -0.24, -0.16, -0.04, 0.04, 0.25, 0.41, '#e0483a', '#26343f', { b: 0.08 });
}
function mBoat(M, v) {
  const c = CARC[(v >> 1) % 6];
  if (v & 1) {
    slab(M, deck(0.44, 0.14, 0.4), 0, 0.14, c, '#c9a77a', { foot: 0.8, rake: 0.92, s: 0.15 });
    slab(M, deck(0.45, 0.145, 0.4), 0.13, 0.155, '#f4f4ef', '#c9a77a', {});
    crate(M, -0.3, -0.06, -0.09, 0.09, 0.15, 0.32, '#ffffff', c, { b: 0.04 });
    panes(M, -0.29, -0.07, 2, 0.092, 0.22, 0.29, '#3f6f8c');
    crate(M, 0.0, 0.02, -0.01, 0.01, 0.15, 0.52, '#8a5c3a', undefined, { b: 0.04 });
    crate(M, 0.1, 0.24, -0.06, 0.06, 0.15, 0.2, '#e08a1c');
    return;
  }
  slab(M, deck(0.24, 0.075, 0.5), 0, 0.08, '#ffffff', '#c9a77a', { foot: 0.7, rake: 0.85, s: 0.25 });
  slab(M, deck(0.242, 0.077, 0.5), 0.062, 0.075, c, 0, { b: 0.01 });
  crate(M, 0.03, 0.042, -0.006, 0.006, 0.08, 0.72, '#8b979b');
  /* sails a little filled by the wind, so that the two halves catch the light differently */
  plate(
    M,
    [
      [0.02, 0, 0.7],
      [0.02, 0, 0.14],
      [-0.1, 0.09, 0.14]
    ],
    '#ffffff'
  );
  plate(
    M,
    [
      [0.02, 0, 0.7],
      [-0.1, 0.09, 0.14],
      [-0.24, 0.13, 0.14]
    ],
    '#e6ecee'
  );
  plate(
    M,
    [
      [0.05, 0, 0.62],
      [0.05, 0.03, 0.14],
      [0.22, 0, 0.1]
    ],
    c
  );
}
/* v: 0 rocket, 1 starliner with boosters, 2 a booster coming home on its legs */
function mRocket(M, v) {
  const w = '#f6f8f7',
    r = v === 1 ? 0.13 : 0.1,
    H = v === 1 ? 1.5 : 1.25;
  turned(
    M,
    [
      [0, r * 0.75],
      [0.08, r],
      [0.3, r],
      [0.36, r],
      [H * 0.6, r],
      [H * 0.65, r],
      [H, r],
      ...(v === 2
        ? [[H + 0.001, 0.005]]
        : [
            [H + 0.16, r * 0.82],
            [H + 0.3, r * 0.45],
            [H + 0.38, 0.004]
          ])
    ],
    (j, k) =>
      j === 0 ? '#39434a' : j === 2 || j === 4 ? '#d8483a' : v === 2 && j < 4 ? '#8b9194' : j > 6 ? '#d8483a' : j === 3 && k % 8 === 0 ? '#2f5fa8' : w,
    { n: 18, s: 0.32 }
  );
  if (v === 1)
    for (const [x, y] of [
      [0.2, -0.02],
      [-0.02, 0.2],
      [-0.2, 0.02],
      [0.02, -0.2]
    ])
      turned(
        M,
        [
          [0, 0.045],
          [0.06, 0.066],
          [0.75, 0.066],
          [0.8, 0.066],
          [0.95, 0.004]
        ],
        j => (j === 0 ? '#39434a' : j > 1 ? '#d8483a' : '#e9eeee'),
        { n: 12, at: [x, y], s: 0.3 }
      );
  for (let k = 0; k < 4; k++) {
    const a = 0.785 * (2 * k + 1),
      u = Math.cos(a),
      q = Math.sin(a);
    if (v === 2) {
      plate(
        M,
        [
          [u * 0.1, q * 0.1, 0.34],
          [u * 0.27 - q * 0.015, q * 0.27 + u * 0.015, 0],
          [u * 0.27 + q * 0.015, q * 0.27 - u * 0.015, 0],
          [u * 0.1, q * 0.1, 0.26]
        ],
        '#59656b'
      );
      plate(
        M,
        [
          [u * 0.1, q * 0.1, 1.12],
          [u * 0.19, q * 0.19, 1.12],
          [u * 0.19, q * 0.19, 1.2],
          [u * 0.1, q * 0.1, 1.2]
        ],
        '#39434a'
      );
    } else if (!v)
      plate(
        M,
        [
          [u * 0.1, q * 0.1, 0.32],
          [u * 0.23, q * 0.23, 0.02],
          [u * 0.23, q * 0.23, -0.02],
          [u * 0.1, q * 0.1, 0.04]
        ],
        '#d8483a'
      );
  }
}
/* A long-range starship, five tiles from nose to tail: a broad leaf-shaped hull with a stepped spine, a keel slung
   under it, and two engine pods carried out and up on swept wings. v: 1 with its legs down. */
function mStarship(M, v) {
  const up = v ? 0.34 : 0.3,
    st = [],
    pl = ['#dfe6ea', '#d9e1e6', '#e4eaed', '#d6dfe4'];
  for (let k = 0; k <= 16; k++) {
    const t = k / 16,
      w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.75);
    st.push([-1.15 + t * 3.55, up + 0.26, 0.03 + w * 0.82, 0.02 + w * 0.13]);
  }
  loft(M, st, (j, k, n) => (k === 0 || k === n - 1 || k === n / 2 || k === n / 2 - 1 ? '#8b9aa6' : pl[(j * 5 + k * 3) % 4]), { n: 28, s: 0.3 });
  /* the spine, and the bridge on it */
  loft(
    M,
    [
      [-1.0, up + 0.33, 0.05, 0.03],
      [-0.5, up + 0.37, 0.26, 0.08],
      [0.4, up + 0.39, 0.33, 0.09],
      [1.1, up + 0.37, 0.2, 0.07],
      [1.5, up + 0.34, 0.03, 0.02]
    ],
    (j, k) => pl[(j * 3 + k) % 4],
    { n: 20, s: 0.3, b: 0.25 }
  );
  loft(
    M,
    [
      [0.3, up + 0.47, 0.03, 0.02],
      [0.45, up + 0.49, 0.12, 0.05],
      [0.72, up + 0.48, 0.1, 0.045],
      [0.84, up + 0.46, 0.02, 0.01]
    ],
    (j, k, n) => (j === 2 && k > 1 && k < n / 2 - 1 ? '#ffd98a' : '#eef3f5'),
    { n: 14, s: 0.3, b: 0.45, lit: 0 }
  );
  /* the keel */
  loft(
    M,
    [
      [-1.75, up + 0.2, 0.05, 0.05],
      [-1.5, up + 0.16, 0.2, 0.13],
      [-0.7, up + 0.1, 0.3, 0.16],
      [0.3, up + 0.1, 0.26, 0.14],
      [0.8, up + 0.14, 0.16, 0.09]
    ],
    (j, k) => pl[(j + k * 3) % 4],
    { n: 18, s: 0.25, b: -0.2 }
  );
  loft(
    M,
    [
      [0.8, up + 0.14, 0.16, 0.09],
      [0.83, up + 0.14, 0.02, 0.01]
    ],
    '#ffb35c',
    { n: 18, lit: 2, b: -0.2 }
  );
  for (const s of [1, -1]) {
    plate(
      M,
      [
        [-0.5, 0.2 * s, up + 0.18],
        [-1.15, 0.92 * s, up + 0.42],
        [-1.6, 0.92 * s, up + 0.42],
        [-1.3, 0.18 * s, up + 0.18]
      ],
      '#b9c6ce',
      { b: s > 0 ? 0.05 : -0.3 }
    );
    const pod = [
      [-2.35, up + 0.44, 0.03, 0.03, 0.95 * s],
      [-2.2, up + 0.45, 0.09, 0.075, 0.95 * s],
      [-1.2, up + 0.45, 0.11, 0.095, 0.95 * s],
      [-0.75, up + 0.45, 0.1, 0.085, 0.95 * s],
      [-0.58, up + 0.45, 0.07, 0.06, 0.95 * s],
      [-0.5, up + 0.45, 0.01, 0.01, 0.95 * s]
    ];
    loft(M, pod, (j, k, n) => (j > 2 ? '#3d4c58' : k === 0 || k === n - 1 || k === n / 2 || k === n / 2 - 1 ? '#6fd3ff' : '#cdd7dd'), {
      n: 14,
      s: 0.3,
      b: s > 0 ? 0.35 : -0.25
    });
    for (let k = 0; k < 9; k++) {
      const x = -0.4 + k * 0.29,
        y = 0.8 * Math.pow(Math.sin(Math.PI * Math.pow((x + 1.15) / 3.55, 0.78)), 0.75);
      plate(
        M,
        [
          [x, y * s, up + 0.28],
          [x + 0.12, y * s, up + 0.28],
          [x + 0.12, y * s, up + 0.31],
          [x, y * s, up + 0.31]
        ],
        '#5b7f96',
        { lit: 1, b: s > 0 ? 0.12 : -0.3 }
      );
    }
    if (v)
      for (const [x, y] of [
        [1.2, 0.3],
        [-0.9, 0.36]
      ]) {
        crate(M, x - 0.03, x + 0.03, y * s - 0.03, y * s + 0.03, 0.03, up + 0.15, '#59656b', undefined, { b: -0.5 });
        crate(M, x - 0.11, x + 0.11, y * s - 0.08, y * s + 0.08, 0, 0.04, '#39434a', undefined, { b: -0.5 });
      }
  }
}
const MODEL = {
  airliner: mAirliner,
  fighter: mFighter,
  airship: mAirship,
  balloon: mBalloon,
  copter: mCopter,
  drone: mDrone,
  ship: mShip,
  ferry: mFerry,
  boat: mBoat,
  rocket: mRocket,
  starship: mStarship
};

/* ---------- drawing them ---------- */
const crafts = new Map(),
  meshes = new Map();
let craftPx = 0;
/* the picture of a model at one of the headings, and its shadow on the ground beneath */
function forgetCraft() {
  for (const s of crafts.values()) s.c.width = s.sh.width = 0;
  crafts.clear();
  craftPx = 0;
}
/* The part of one outline on the screen that lies inside another, which has to be convex: its middle, or null. */
function overlap(P, Q) {
  let turn = 0;
  Q.forEach(([x, y], k) => {
    const [u, v] = Q[(k + 1) % Q.length];
    turn += x * v - u * y;
  });
  for (let k = 0; k < Q.length && P.length; k++) {
    const [ax, ay] = Q[k],
      [bx, by] = Q[(k + 1) % Q.length],
      side = ([x, y]) => ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * turn,
      o = [];
    P.forEach((p, j) => {
      const q = P[(j + 1) % P.length],
        s = side(p),
        t = side(q);
      if (s >= 0) o.push(p);
      if (s >= 0 !== t >= 0) o.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
    });
    P = o;
  }
  let a = 0,
    x = 0,
    y = 0;
  for (let k = 1; k + 1 < P.length; k++) {
    const w = (P[k][0] - P[0][0]) * (P[k + 1][1] - P[0][1]) - (P[k + 1][0] - P[0][0]) * (P[k][1] - P[0][1]);
    a += w;
    x += (w * (P[0][0] + P[k][0] + P[k + 1][0])) / 3;
    y += (w * (P[0][1] + P[k][1] + P[k + 1][1])) / 3;
  }
  return Math.abs(a) < 0.06 ? null : [x / a, y / a];
}
/* Faces from the back to the front. How far off a face's middle is says little when a ship's side is as long as the
   ship, so where two faces overlap on the screen they are compared at that very spot. */
function inOrder(l) {
  l.sort((p, q) => p.d - q.d);
  const near = (f, [sx, sy]) => {
    const x = (sx / HW + sy / HH) / 2,
      y = (sy / HH - sx / HW) / 2,
      [a, b, c] = f.nn;
    return (a * (f.mid[0] - x) + b * (f.mid[1] - y) + c * f.mid[2]) / (a * EYE[0] + b * EYE[1] + c * EYE[2]) + f.b;
  };
  for (const f of l) {
    const X = f.pts.map(p => p[0]),
      Y = f.pts.map(p => p[1]);
    f.box = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
    f.under = [];
    f.edge = Math.abs(f.nn[0] * EYE[0] + f.nn[1] * EYE[1] + f.nn[2] * EYE[2]) < 0.02;
  }
  for (let i = 0; i < l.length; i++)
    for (let j = i + 1; j < l.length; j++) {
      const p = l[i],
        q = l[j],
        a = p.box,
        b = q.box;
      if (p.edge || q.edge || a[0] >= b[1] || b[0] >= a[1] || a[2] >= b[3] || b[2] >= a[3]) continue;
      const at = q.pts.length > 4 ? overlap(q.pts, p.pts) : overlap(p.pts, q.pts);
      if (!at) continue;
      if (near(p, at) > near(q, at) + 1e-4) p.under.push(q);
      else q.under.push(p);
    }
  const o = [],
    lay = f => {
      if (f.laid) return;
      f.laid = 1;
      f.under.forEach(lay);
      o.push(f);
    };
  l.forEach(lay);
  return o;
}
function craft(name, v, turn, n, pitch = 0) {
  const key = name + v + '_' + turn + (n ? 'n' : '') + pitch,
    hit = crafts.get(key);
  if (hit) {
    hit.seen = frameN;
    return hit;
  }
  let M = meshes.get(name + v);
  if (!M) {
    MODEL[name]((M = []), v);
    meshes.set(name + v, M);
  }
  const a = (turn / TURNS) * 6.2832,
    fx = Math.cos(a),
    fy = Math.sin(a),
    pc = Math.cos(pitch * 0.2),
    ps = Math.sin(pitch * 0.2),
    put3 = ([x, y, z]) => {
      const X1 = x * pc - z * ps,
        Z1 = z * pc + x * ps;
      return [fx * X1 - fy * y, fy * X1 + fx * y, Z1];
    },
    out = [];
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  const see2 = (x, y) => {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  };
  for (const f of M) {
    const P = f.p.map(put3),
      [p, q] = P,
      r = P[P.length - 1],
      u = q.map((w, k) => w - p[k]),
      w = r.map((e, k) => e - p[k]);
    let nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    let l = Math.hypot(...nn);
    if (l < 1e-9 && P.length > 3) {
      /* two corners fall together at the tip of a hull: take the other pair */
      const a2 = P[2].map((e, k) => e - P[1][k]),
        b2 = P[3].map((e, k) => e - P[1][k]);
      nn = [a2[1] * b2[2] - a2[2] * b2[1], a2[2] * b2[0] - a2[0] * b2[2], a2[0] * b2[1] - a2[1] * b2[0]];
      l = Math.hypot(...nn);
    }
    if (l < 1e-9) continue;
    nn = nn.map(e => e / l);
    const mid = [0, 1, 2].map(k => P.reduce((s, e) => s + e[k], 0) / P.length),
      flat = P.map(([x, y]) => [(x - y) * HW, (x + y) * HH]),
      pts = P.map(([x, y, z]) => [(x - y) * HW, (x + y) * HH - z * VZ]);
    flat.forEach(e => see2(...e));
    pts.forEach(e => see2(...e));
    if (f.m) {
      const m = put3(f.m);
      if (nn[0] * (mid[0] - m[0]) + nn[1] * (mid[1] - m[1]) + nn[2] * (mid[2] - m[2]) < 0) nn = nn.map(e => -e);
    } else if (nn[0] * EYE[0] + nn[1] * EYE[1] + nn[2] * EYE[2] < 0) nn = nn.map(e => -e);
    const hid = f.m && nn[0] * EYE[0] + nn[1] * EYE[1] + nn[2] * EYE[2] <= 0,
      sun = nn[0] * SUN[0] + nn[1] * SUN[1] + nn[2] * SUN[2],
      gl = Math.max(0, nn[0] * GLINT[0] + nn[1] * GLINT[1] + nn[2] * GLINT[2]) ** 26 * f.s;
    out.push({
      flat,
      pts,
      hid,
      nn,
      mid,
      b: f.b,
      d: mid[0] * EYE[0] + mid[1] * EYE[1] + mid[2] * EYE[2] + f.b,
      col:
        f.lit && (n || f.lit > 1)
          ? f.lit > 1
            ? f.c
            : '#ffe2a0'
          : tone(gl > 0.02 ? mix(f.c, '#ffffff', Math.min(0.75, gl * 2)) : f.c, clamp(0.75 + 0.31 * sun, 0.42, 1.08), n)
    });
  }
  x0 -= 2;
  y0 -= 2;
  const Q = CRAFT_PX,
    wide = Math.ceil((x1 + 2 - x0) * Q),
    tall = Math.ceil((y1 + 2 - y0) * Q),
    sheet = () => {
      const c = document.createElement('canvas');
      c.width = wide;
      c.height = tall;
      const g = c.getContext('2d');
      g.setTransform(Q, 0, 0, Q, -x0 * Q, -y0 * Q);
      g.lineJoin = 'round';
      return [c, g];
    },
    trace = (g, p) => {
      g.beginPath();
      p.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    },
    [c, g] = sheet(),
    [sh, sg] = sheet();
  g.lineWidth = 0.35;
  for (const f of inOrder(out.filter(f => !f.hid))) {
    trace(g, f.pts);
    /* the thin stroke closes the hairlines between faces */
    g.fillStyle = g.strokeStyle = f.col;
    g.fill();
    g.stroke();
  }
  sg.fillStyle = '#0a2a40';
  for (const f of out) {
    trace(sg, f.flat);
    sg.fill();
  }
  const s = { c, sh, x: x0, y: y0, w: wide / Q, h: tall / Q, px: wide * tall * 2, seen: frameN };
  crafts.set(key, s);
  craftPx += s.px;
  if (craftPx > 24e6)
    for (const [k, o] of [...crafts].sort((p, q) => p[1].seen - q[1].seen)) {
      if (craftPx < 16e6 || o === s) break;
      crafts.delete(k);
      craftPx -= o.px;
      o.c.width = o.sh.width = 0;
    }
  return s;
}
const headingOf = (fx, fy) => ((Math.round((Math.atan2(fy, fx) / 6.2832) * TURNS) % TURNS) + TURNS) % TURNS;
/* Draw a model over tile (a, b), z pixels up. Its alpha is whatever the canvas has, so it fades as before. */
function flyCraft(name, v, a, b, z, fx, fy, sc = 1, o = {}) {
  const s = craft(name, v, headingOf(fx, fy), night > 0.5, o.pitch || 0),
    [x, y] = scr(a, b),
    al = X.globalAlpha;
  if (!o.noshade) {
    /* higher up, the shadow is softer and fainter */
    X.globalAlpha = al * (z > 0 ? Math.max(0.07, 0.2 - z / 2200) : 0.24);
    X.drawImage(s.sh, x + s.x * sc, y + s.y * sc, s.w * sc, s.h * sc);
    X.globalAlpha = al;
  }
  X.drawImage(s.c, x + s.x * sc, y - z + s.y * sc, s.w * sc, s.h * sc);
}
/* foam at the bow and a wake that spreads and fades behind */
function wake(a, b, fx, fy, L, B, v = 1) {
  if (calm) return;
  const P = (p, q) => scr(a + fx * p - fy * q, b + fy * p + fx * q),
    [x0, y0] = P(-L * 0.6, 0),
    [x1, y1] = P(-L * 2.6, 0),
    g = X.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, `rgba(255,255,255,${0.34 * v})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  X.fillStyle = g;
  X.beginPath();
  X.moveTo(...P(L * 0.95, 0));
  X.lineTo(...P(L * 0.5, B * 1.35));
  X.lineTo(...P(-L * 2.6, B * 2.6));
  X.lineTo(...P(-L * 1.7, 0));
  X.lineTo(...P(-L * 2.6, -B * 2.6));
  X.lineTo(...P(L * 0.5, -B * 1.35));
  X.fill();
}
