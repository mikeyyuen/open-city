/* Newer one-off buildings, one entry each: name, sprite height, artwork, what the inspector says about it,
   and how far it bothers the neighbours. `size` is the side of its square plot. */
function kind(k, o) {
  KIND[k] = { h: 60, size: 1, ...o };
  LM[k] = o.n;
  if (o.note) NOTE[k] = o.note;
  if (o.near) NR[k] = o.near;
  if (o.size > 1) BIGK.add(k);
  if (o.grassy) GRASSY.add(k);
}
/* flat patch on the ground, and a small flag; both turn up all over */
const pad = (g, u0, v0, u1, v1, col, z = 0) =>
  poly(
    g,
    [
      [u0, v0, z],
      [u1, v0, z],
      [u1, v1, z],
      [u0, v1, z]
    ],
    T(g, col)
  );
function flag(g, u, v, z, h, col) {
  box(g, u - 0.012, v - 0.012, u + 0.012, v + 0.012, z, z + h, '#8b979b');
  poly(
    g,
    [
      [u, v, z + h],
      [u + 0.2, v, z + h - 2],
      [u, v, z + h - 5]
    ],
    T(g, col)
  );
}
kind(60, {
  n: 'Police station',
  h: 48,
  note: 'Watches over the streets around it.',
  art(g) {
    shade(g, 0.08, 0.1, 0.92, 0.7, 20);
    box(g, 0.08, 0.1, 0.92, 0.66, 0, 18, '#e9ddc8');
    wins(g, 0.08, 0.1, 0.92, 0.66, 2, 18, 8, 5, '#4a5f8a', { w: 0.5, lit: 0.8 });
    box(g, 0.06, 0.08, 0.94, 0.68, 18, 20, '#2f5fa8');
    box(g, 0.4, 0.66, 0.6, 0.74, 0, 10, '#2f5fa8');
    box(g, 0.45, 0.7, 0.55, 0.8, 10, 13, g.n ? '#6fa8ff' : '#7fb8ff');
    for (const u of [0.18, 0.7]) {
      box(g, u, 0.8, u + 0.2, 0.9, 0.6, 3.4, '#ffffff');
      box(g, u + 0.05, 0.81, u + 0.15, 0.89, 3.4, 5.2, '#2f5fa8');
    }
  }
});
kind(61, {
  n: 'Secondary school',
  h: 46,
  note: 'Takes the older children of about 30,000 people.',
  art(g) {
    shade(g, 0.05, 0.06, 0.95, 0.5, 22);
    box(g, 0.05, 0.06, 0.95, 0.36, 0, 20, '#b8644a');
    wins(g, 0.05, 0.06, 0.95, 0.36, 2, 20, 9, 6, '#cfe6ee', { w: 0.7, lit: 0.3 });
    box(g, 0.05, 0.36, 0.3, 0.94, 0, 13, '#c98a6a');
    wins(g, 0.05, 0.36, 0.3, 0.94, 2, 13, 9, 3, '#cfe6ee', { w: 0.7, lit: 0.3 });
    box(g, 0.03, 0.04, 0.97, 0.38, 20, 22, '#f6f0e0');
    box(g, 0.03, 0.34, 0.32, 0.96, 13, 14.5, '#f6f0e0');
    pad(g, 0.38, 0.46, 0.96, 0.96, g.w ? '#dfe6e6' : '#c8694a');
    pad(g, 0.42, 0.5, 0.92, 0.92, g.w ? '#e8f2ee' : '#5fb04f');
    pad(g, 0.66, 0.5, 0.68, 0.92, '#ffffff');
  }
});
kind(62, {
  n: 'Science park',
  h: 50,
  note: 'Its laboratories speed up new discoveries.',
  art(g) {
    pad(g, 0, 0, 1, 1, g.w ? '#e4e8e8' : '#a9cf86');
    shade(g, 0.08, 0.08, 0.62, 0.5, 20);
    box(g, 0.08, 0.08, 0.62, 0.46, 0, 20, '#eef2f2');
    wins(g, 0.08, 0.08, 0.62, 0.46, 2, 20, 6, 1, '#48a89c', { w: 0.95, h: 0.6, lit: 0.9 });
    dome(g, 0.72, 0.68, 0.22, 0, 17, g.n ? '#bff6ff' : '#9fdce4');
    cyl(g, 0.3, 0.74, 0.17, 0, 11, '#dfe6ea', { fh: 10, glass: '#48a89c', lit: 0.9 });
    box(g, 0.28, 0.2, 0.31, 0.23, 20, 34, '#aab6b8');
    tree(g, 0.9, 0.2, 1, 0.6);
  }
});
kind(63, {
  n: 'Law courts',
  h: 52,
  art(g) {
    shade(g, 0.06, 0.08, 0.94, 0.92, 24);
    box(g, 0.04, 0.06, 0.96, 0.96, 0, 3, '#ddd6c6');
    box(g, 0.1, 0.1, 0.9, 0.78, 3, 22, '#f0e8d8');
    for (let a = 0.14; a < 0.86; a += 0.12) box(g, a, 0.82, a + 0.05, 0.88, 3, 21, '#fffaf0');
    box(g, 0.08, 0.08, 0.92, 0.92, 21, 24, '#fffaf0');
    gable(g, 0.08, 0.08, 0.92, 0.92, 24, 9, '#7f8f86', '#f0e8d8', 0);
    dome(g, 0.5, 0.4, 0.16, 32, 10, '#c9a53c');
  }
});
kind(66, {
  n: 'Transport interchange',
  h: 40,
  note: 'Trams, trains and buses meet here.',
  art(g) {
    pad(g, 0, 0, 1, 1, '#c9cfcf');
    shade(g, 0.1, 0.1, 0.9, 0.9, 14);
    for (const v of [0.2, 0.5, 0.8]) {
      box(g, 0.08, v - 0.07, 0.92, v + 0.07, 0, 1.6, '#e9dfca');
      for (const u of [0.2, 0.5, 0.8]) box(g, u - 0.02, v - 0.02, u + 0.02, v + 0.02, 1.6, 11, '#8b979b');
    }
    box(g, 0.14, 0.3, 0.34, 0.38, 1, 8, '#d8352b');
    box(g, 0.5, 0.6, 0.78, 0.68, 1, 8, '#3f9a78');
    const K = 6;
    for (let k = 0; k < K; k++) {
      const a = (Math.PI * k) / K,
        b = (Math.PI * (k + 1)) / K,
        y0 = 0.5 - 0.42 * Math.cos(a),
        y1 = 0.5 - 0.42 * Math.cos(b),
        z0 = 11 + 9 * Math.sin(a),
        z1 = 11 + 9 * Math.sin(b);
      poly(
        g,
        [
          [0.06, y0, z0],
          [0.94, y0, z0],
          [0.94, y1, z1],
          [0.06, y1, z1]
        ],
        g.n ? mix('#6b6040', '#ffd98a', 0.4 + k * 0.06) : T(g, snow(g, k % 2 ? '#b7dfe8' : '#9fd0db'), 1.12 - k * 0.05)
      );
    }
  }
});
kind(70, {
  n: 'Battery store',
  h: 28,
  note: 'Evens out wind and solar power.',
  art(g) {
    pad(g, 0, 0, 1, 1, g.w ? '#dfe6e6' : '#b9bfbd');
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 2; x++) {
        box(g, 0.08 + x * 0.45, 0.08 + y * 0.31, 0.46 + x * 0.45, 0.29 + y * 0.31, 0, 9, '#eef2f2');
        poly(
          g,
          [
            [0.46 + x * 0.45, 0.12 + y * 0.31, 5],
            [0.46 + x * 0.45, 0.25 + y * 0.31, 5],
            [0.46 + x * 0.45, 0.25 + y * 0.31, 6.5],
            [0.46 + x * 0.45, 0.12 + y * 0.31, 6.5]
          ],
          g.n ? '#7dffb0' : '#3f9a78'
        );
      }
  }
});
kind(71, {
  n: 'Data centre',
  h: 36,
  note: 'Keeps the city’s records and runs its machines.',
  art(g) {
    shade(g, 0.05, 0.05, 0.95, 0.95, 18);
    box(g, 0.05, 0.05, 0.95, 0.95, 0, 17, '#39434a', '#59656b');
    for (let k = 0; k < 5; k++)
      poly(
        g,
        [
          [0.12 + k * 0.165, 0.951, 4],
          [0.2 + k * 0.165, 0.951, 4],
          [0.2 + k * 0.165, 0.951, 14],
          [0.12 + k * 0.165, 0.951, 14]
        ],
        g.n ? ['#7fe3ff', '#7dffb0'][k % 2] : T(g, '#6f9fb0')
      );
    for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) cyl(g, 0.22 + x * 0.27, 0.3 + y * 0.38, 0.1, 17, 21, '#c3cbc8', { top: '#59656b' });
  }
});
kind(72, {
  n: 'Reserve visitor centre',
  h: 34,
  note: 'Hides, footpaths and a very good café.',
  grassy: true,
  art(g) {
    box(g, 0.24, 0.28, 0.76, 0.66, 0, 7, '#9a7350');
    wins(g, 0.24, 0.28, 0.76, 0.66, 1, 7, 6, 4, '#bfe0e6', { w: 0.7, lit: 0.7 });
    gable(g, 0.18, 0.22, 0.82, 0.72, 7, 8, g.w ? '#f4faff' : '#6f9a5a', '#9a7350', 1);
    tree(g, 0.14, 0.2, 1, 0.9);
    tree(g, 0.88, 0.82, 2, 0.9);
    tree(g, 0.16, 0.84, 0, 0.8);
  }
});

/* ---------- the newer airports and the starport ---------- */
for (const al of [0, 1])
  kind(64 + al, {
    n: 'Taxiway',
    h: 6,
    art(g) {
      const q = (u0, v0, u1, v1, c) => (al ? pad(g, v0, u0, v1, u1, c) : pad(g, u0, v0, u1, v1, c));
      q(-0.01, -0.01, 1.01, 1.01, g.w ? '#e8f0ee' : '#86b45e');
      q(-0.01, 0.22, 1.01, 0.78, g.w ? '#7f8a90' : '#626d74');
      q(-0.01, 0.485, 1.01, 0.515, '#ffd21f');
      if (g.n)
        for (const u of [0.25, 0.75])
          for (const v of [0.2, 0.8]) {
            const [a, b] = al ? [v, u] : [u, v];
            g.c.fillStyle = '#6fb7ff';
            g.c.beginPath();
            g.c.arc(g.ox + (a - b) * HW, g.oy + (a + b) * HH, 1.2, 0, 7);
            g.c.fill();
          }
    }
  });
kind(73, {
  n: 'Terminal',
  h: 46,
  size: 2,
  note: 'Check in at the front, fly from the back.',
  art(g) {
    shade(g, -0.98, -0.94, 0.98, 0.94, 28);
    box(g, -1, -0.94, 1, 0.94, 0, 18, '#dfe6e8', '#c3cdd1');
    wins(g, -1, -0.94, 1, 0.94, 1, 17, 16, 12, '#5fb0c8', { w: 0.9, h: 0.86, lit: 1 });
    /* a roof like a row of waves */
    for (let k = 0; k < 4; k++) {
      const u0 = -1.02 + k * 0.51,
        n = 6;
      for (let j = 0; j < n; j++) {
        const h = t => 18 + Math.sin(Math.PI * t) * 9,
          a = j / n,
          b = (j + 1) / n;
        poly(
          g,
          [
            [u0 + a * 0.51, -1, h(a)],
            [u0 + b * 0.51, -1, h(b)],
            [u0 + b * 0.51, 1, h(b)],
            [u0 + a * 0.51, 1, h(a)]
          ],
          T(g, g.w ? '#eef4f6' : '#f3f5f3', 0.86 + 0.2 * Math.sin(Math.PI * (1 - (a + b) / 2) * 0.9))
        );
      }
      const e = [[u0, 1, 18]];
      for (let j = 0; j <= n; j++) e.push([u0 + (j / n) * 0.51, 1, 18 + Math.sin((Math.PI * j) / n) * 9]);
      poly(g, e, g.n ? '#ffe2a0' : T(g, '#8fc7d6'));
    }
  }
});
kind(74, {
  n: 'Airport station',
  h: 34,
  note: 'Trains, trams and buses, under one roof.',
  art(g) {
    pad(g, 0, 0, 1, 1, '#cfd6d6');
    shade(g, 0.08, 0.08, 0.92, 0.92, 18);
    box(g, 0.1, 0.1, 0.9, 0.9, 0, 10, '#e9eeee');
    wins(g, 0.1, 0.1, 0.9, 0.9, 1, 10, 9, 5, '#62b6c9', { w: 0.86, h: 0.8, lit: 1 });
    box(g, 0.02, 0.02, 0.98, 0.98, 12, 14.5, '#2f5fa8', '#f4f6f5');
    dome(g, 0.5, 0.5, 0.3, 14.5, 10, '#9fd3dc');
  }
});
kind(75, {
  n: 'Airport car park',
  h: 30,
  art(g) {
    shade(g, 0.05, 0.05, 0.95, 0.95, 20);
    for (let z = 0; z < 3; z++) {
      box(g, 0.05, 0.05, 0.95, 0.95, z * 6, z * 6 + 2.2, '#c3c8c4');
      box(g, 0.09, 0.09, 0.91, 0.91, z * 6 + 2.2, z * 6 + 6, g.n ? '#6d6650' : '#6a757b');
    }
    box(g, 0.05, 0.05, 0.95, 0.95, 18, 20, '#c3c8c4', '#8b979b');
    const C = ['#d8483a', '#f4f4ef', '#2f5fa8', '#39434a', '#8b979b', '#1f8a70'];
    for (let a = 0; a < 2; a++)
      for (let k = 0; k < 5; k++)
        if ((k * 3 + a) % 4) box(g, 0.14 + k * 0.155, 0.16 + a * 0.45, 0.22 + k * 0.155, 0.36 + a * 0.45, 20, 22.6, C[(k * 2 + a) % 6]);
  }
});
kind(76, {
  n: 'Starship landing field',
  h: 62,
  size: 5,
  near: 5,
  note: 'Wide enough for a ship that has been years on the way.',
  art(g) {
    pad(g, -2, -2, 3, 3, g.w ? '#c9d2d5' : '#a9b2b4');
    for (let k = -2; k < 3; k++) {
      pad(g, k - 0.01, -2, k + 0.01, 3, '#98a2a5');
      pad(g, -2, k - 0.01, 3, k + 0.01, '#98a2a5');
    }
    /* kept clear of snow */
    const bare = { ...g, w: 0, n: g.n };
    disc(bare, 0.5, 0.5, 2.36, 0.3, '#e9eeee');
    disc(bare, 0.5, 0.5, 2.26, 0.4, '#5d686f');
    disc(bare, 0.5, 0.5, 1.5, 0.5, '#e0a83a');
    disc(bare, 0.5, 0.5, 1.43, 0.6, '#667279');
    disc(bare, 0.5, 0.5, 0.52, 0.7, '#4c565d');
    for (const [a, b, c, d] of [
      [-1.55, 0.45, -0.6, 0.55],
      [1.6, 0.45, 2.55, 0.55],
      [0.45, -1.55, 0.55, -0.6],
      [0.45, 1.6, 0.55, 2.55]
    ])
      pad(g, a, b, c, d, '#f4f6f5', 0.8);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.2832,
        u = 0.5 + Math.cos(a) * 2.31,
        v = 0.5 + Math.sin(a) * 2.31;
      g.c.fillStyle = g.n ? (k & 1 ? '#7fe3ff' : '#ffb35c') : '#ffffff';
      g.c.beginPath();
      g.c.arc(g.ox + (u - v) * HW, g.oy + (u + v) * HH - 1, g.n ? 1.9 : 1.1, 0, 7);
      g.c.fill();
    }
    for (const [u, v] of [
      [-1.85, -1.85],
      [2.75, -1.85],
      [-1.85, 2.75],
      [2.75, 2.75]
    ])
      box(g, u, v, u + 0.12, v + 0.12, 0, 9, '#59656b', g.n ? '#7fe3ff' : '#e0483a');
  }
});
kind(77, {
  n: 'Starport terminal',
  h: 66,
  size: 2,
  note: 'Departures for orbit, the Moon and everywhere after that.',
  art(g) {
    shade(g, -0.9, -0.9, 0.9, 0.9, 40);
    box(g, -1, -1, 1, 1, 0, 4, '#c9d2d5', '#dfe6e8');
    cyl(g, 0, 0, 0.86, 4, 16, '#e9eeee', { fh: 6, glass: '#5fb0c8', lit: 1, r1: 0.94 });
    cyl(g, 0, 0, 0.96, 16, 19, '#f6f8f7', { top: '#dfe6e8' });
    dome(g, 0, 0, 0.62, 19, 22, '#8fcfe0');
    cyl(g, 0, 0, 0.05, 40, 56, '#f6f8f7', { r1: 0.01 });
    beacon(g, 58);
  }
});
kind(78, {
  n: 'Starport control',
  h: 84,
  art(g) {
    shade(g, 0.3, 0.3, 0.7, 0.7, 60);
    cyl(g, 0.5, 0.5, 0.3, 0, 7, '#c9d2d5');
    cyl(g, 0.5, 0.5, 0.17, 7, 56, '#f1f4f4', { r1: 0.08 });
    cyl(g, 0.5, 0.5, 0.34, 56, 64, '#3f93b5', { fh: 8, glass: '#bfe6f0', lit: 1, r1: 0.4, top: '#f6f8f7' });
    dome(g, 0.5, 0.5, 0.26, 64, 7, '#f6f8f7');
    beacon(g, 76);
  }
});
kind(79, {
  n: 'Cargo shed',
  h: 28,
  art(g) {
    shade(g, 0.03, 0.05, 0.97, 0.95, 15);
    box(g, 0.03, 0.05, 0.97, 0.95, 0, 13, '#b9c4c8', '#dfe4e4');
    for (let k = 0; k < 3; k++)
      poly(
        g,
        [
          [0.12 + k * 0.28, 0.951, 0],
          [0.32 + k * 0.28, 0.951, 0],
          [0.32 + k * 0.28, 0.951, 8],
          [0.12 + k * 0.28, 0.951, 8]
        ],
        g.n ? '#ffd98a' : T(g, ['#2f5fa8', '#e08a1c', '#2f5fa8'][k])
      );
    box(g, 0.2, 0.25, 0.4, 0.45, 13, 16, '#8b979b');
    box(g, 0.6, 0.5, 0.8, 0.7, 13, 16, '#8b979b');
  }
});
