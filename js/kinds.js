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
kind(68, {
  n: 'Memorial garden',
  h: 34,
  note: 'Remembers those lost in a disaster.',
  grassy: true,
  art(g) {
    pad(g, 0.05, 0.05, 0.95, 0.95, g.w ? '#e4eeee' : '#7fb865');
    pad(g, 0.44, 0.05, 0.56, 0.95, '#e6dcc4');
    pad(g, 0.05, 0.44, 0.95, 0.56, '#e6dcc4');
    cyl(g, 0.5, 0.5, 0.18, 0, 2, '#efe6d2');
    box(g, 0.45, 0.45, 0.55, 0.55, 2, 20, '#4a4f57');
    for (const [a, b] of [
      [0.22, 0.22],
      [0.78, 0.22],
      [0.22, 0.78],
      [0.78, 0.78]
    ])
      tree(g, a, b, 0, 0.62);
  }
});
kind(69, {
  n: 'Ruins',
  h: 26,
  note: 'Waiting to be cleared and built again.',
  art(g) {
    pad(g, 0, 0, 1, 1, g.w ? '#c9cdcd' : '#a39a88');
    for (let j = 0; j < 9; j++) {
      const u = 0.06 + g.r() * 0.7,
        v = 0.06 + g.r() * 0.7,
        s = 0.08 + g.r() * 0.16;
      box(g, u, v, u + s, v + s, 0, 1.5 + g.r() * 5, ['#8d867a', '#b0725c', '#6f6a62', '#c4b9a4'][(g.r() * 4) | 0]);
    }
    box(g, 0.08, 0.08, 0.5, 0.14, 0, 13, '#b0725c');
    box(g, 0.08, 0.14, 0.14, 0.44, 0, 9, '#b0725c');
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
