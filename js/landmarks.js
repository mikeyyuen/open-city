/* Sprites for landmarks, utilities and other one-off buildings. */
/* kinds from 60 up are described in kinds.js */
const KIND = {};
function mark(g, k) {
  if (KIND[k]) return KIND[k].art(g, k);
  const c = g.c;
  if (k === 0) {
    shade(g, 0.2, 0.1, 0.8, 0.9, 24);
    box(g, 0.25, 0.3, 0.75, 0.7, 0, 15, '#d8cdb8');
    gable(g, 0.22, 0.27, 0.78, 0.73, 15, 11, '#5d6a7c', '#d8cdb8', 1);
    box(g, 0.08, 0.36, 0.34, 0.64, 0, 30, '#e6dcc8');
    wins(g, 0.08, 0.36, 0.34, 0.64, 14, 28, 14, 1, '#3b4c66', { w: 0.4, lit: 1 });
    for (const h of [0, 1])
      poly(
        g,
        h
          ? [
              [0.34, 0.64, 30],
              [0.34, 0.36, 30],
              [0.21, 0.5, 56]
            ]
          : [
              [0.08, 0.64, 30],
              [0.34, 0.64, 30],
              [0.21, 0.5, 56]
            ],
        T(g, '#5d6a7c', h ? 0.75 : 1.05)
      );
  }
  if (k === 1) {
    shade(g, 0.3, 0.3, 0.7, 0.7, 20);
    for (let z = 0; z < 4; z++) {
      const i = 0.3 + z * 0.035;
      box(g, i, i, 1 - i, 1 - i, z * 8, z * 8 + 8, '#fbf6ea');
    }
    for (const h of [0, 1])
      poly(
        g,
        h
          ? [
              [0.6, 0.6, 32],
              [0.6, 0.4, 32],
              [0.5, 0.5, 42]
            ]
          : [
              [0.4, 0.6, 32],
              [0.6, 0.6, 32],
              [0.5, 0.5, 42]
            ],
        T(g, '#a8503f', h ? 0.75 : 1)
      );
  }
  if (k === 2) {
    shade(g, 0.06, 0.1, 0.94, 0.9, 26);
    box(g, 0.06, 0.14, 0.94, 0.86, 0, 22, '#efe2c6');
    wins(g, 0.06, 0.14, 0.94, 0.86, 3, 22, 9, 5, '#46606d', { lit: 0.8 });
    box(g, 0.03, 0.11, 0.97, 0.89, 22, 24, '#fff8e8');
    gable(g, 0.08, 0.16, 0.92, 0.84, 24, 7, '#3f8a78', '#efe2c6', 1);
    box(g, 0.4, 0.4, 0.6, 0.6, 26, 58, '#f6ead0');
    poly(
      g,
      [
        [0.44, 0.6, 46],
        [0.56, 0.6, 46],
        [0.56, 0.6, 54],
        [0.44, 0.6, 54]
      ],
      g.n ? '#fff3c4' : '#ffffff'
    );
    for (const h of [0, 1])
      poly(
        g,
        h
          ? [
              [0.62, 0.62, 58],
              [0.62, 0.38, 58],
              [0.5, 0.5, 74]
            ]
          : [
              [0.38, 0.62, 58],
              [0.62, 0.62, 58],
              [0.5, 0.5, 74]
            ],
        T(g, '#3f8a78', h ? 0.75 : 1.05)
      );
  }
  if (k === 3) {
    box(g, 0.1, 0.1, 0.9, 0.9, 0, 2, '#d9c9a6');
    box(g, 0.62, 0.62, 0.86, 0.86, 2, 9, '#e0523f');
    box(g, 0.12, 0.66, 0.34, 0.88, 2, 8, '#ffd21f');
  }
  if (k === 4) {
    shade(g, 0.05, 0.05, 0.95, 0.95, 18);
    const e = (z, a, col, f) => {
      c.fillStyle = T(g, col, f);
      c.beginPath();
      c.ellipse(36, g.oy + 12 - z, 22 * a, 11 * a, 0, 0, 7);
      c.fill();
    };
    for (let z = 0; z < 14; z++) e(z, 1, z % 5 < 1 ? '#d64f45' : '#eef0ec', 0.86);
    e(14, 1.04, '#ffffff', 1);
    e(13, 0.84, '#d64f45', 0.8);
    e(9, 0.62, g.w ? '#eaf4ee' : '#4fa84f', 1);
    if (g.n) {
      c.fillStyle = 'rgba(255,250,210,.55)';
      c.beginPath();
      c.ellipse(36, g.oy + 3, 16, 8, 0, 0, 7);
      c.fill();
    }
  }
  if (k === 5) {
    shade(g, 0.35, 0.35, 0.65, 0.65, 40);
    for (let z = 0; z < 5; z++) {
      const i = 0.34 + z * 0.02;
      box(g, i, i, 1 - i, 1 - i, z * 9, z * 9 + 9, z % 2 ? '#fff' : '#d8483a');
    }
    box(g, 0.38, 0.38, 0.62, 0.62, 45, 47, '#333c44');
    box(g, 0.43, 0.43, 0.57, 0.57, 47, 54, g.n ? '#ffffff' : '#ffe28a');
    if (g.n) {
      const q = c.createRadialGradient(36, g.oy - 38, 1, 36, g.oy - 38, 24);
      q.addColorStop(0, '#fff6c8');
      q.addColorStop(1, '#fff6c800');
      c.fillStyle = q;
      c.fillRect(8, g.oy - 66, 56, 56);
    }
    box(g, 0.43, 0.43, 0.57, 0.57, 54, 57, '#d8483a');
  }
  if (k === 6) {
    box(g, 0.2, 0.2, 0.8, 0.8, 0, 10, '#cfd8d8');
    wins(g, 0.2, 0.2, 0.8, 0.8, 1, 10, 8, 4, '#3f93b5', { lit: 1 });
    box(g, 0.42, 0.42, 0.58, 0.58, 10, 150, '#e6e9e6');
    box(g, 0.26, 0.26, 0.74, 0.74, 118, 130, '#c9d2d2');
    wins(g, 0.26, 0.26, 0.74, 0.74, 119, 130, 10, 4, '#2f6f9e', { lit: 1, w: 0.9 });
    box(g, 0.34, 0.34, 0.66, 0.66, 130, 135, '#d8483a');
    box(g, 0.48, 0.48, 0.52, 0.52, 150, 188, '#d8483a');
  }
  if (k === 7) {
    shade(g, 0.06, 0.06, 0.94, 0.94, 22);
    box(g, 0.03, 0.03, 0.97, 0.97, 0, 3, '#e9dfca');
    box(g, 0.1, 0.1, 0.9, 0.9, 3, 20, '#fbf3e2');
    for (let a = 0.14; a < 0.9; a += 0.12) {
      poly(
        g,
        [
          [a, 0.9, 3],
          [a + 0.05, 0.9, 3],
          [a + 0.05, 0.9, 18],
          [a, 0.9, 18]
        ],
        T(g, '#c9b896', 0.85)
      );
      poly(
        g,
        [
          [0.9, a, 3],
          [0.9, a + 0.05, 3],
          [0.9, a + 0.05, 18],
          [0.9, a, 18]
        ],
        T(g, '#c9b896', 0.62)
      );
    }
    box(g, 0.07, 0.07, 0.93, 0.93, 20, 22, '#fff');
    c.fillStyle = T(g, snow(g, '#4b9a8a'), 0.8);
    c.beginPath();
    c.ellipse(36, g.oy - 10, 13, 15, 0, Math.PI, 0);
    c.ellipse(36, g.oy - 10, 13, 6, 0, 0, Math.PI);
    c.fill();
    c.fillStyle = T(g, snow(g, '#4b9a8a'), 1.08);
    c.beginPath();
    c.ellipse(33, g.oy - 12, 8, 11, 0, Math.PI, 0);
    c.fill();
  }
  if (k === 8) {
    c.fillStyle = T(g, '#ffffff');
    c.beginPath();
    c.moveTo(34.4, g.oy + 12);
    c.lineTo(35.3, g.oy - 58);
    c.lineTo(36.7, g.oy - 58);
    c.lineTo(37.6, g.oy + 12);
    c.fill();
  }
  if (k === 9) {
    shade(g, 0.04, 0.1, 0.96, 0.9, 20);
    box(g, 0.04, 0.2, 0.96, 0.8, 0, 13, '#c4654a');
    wins(g, 0.04, 0.2, 0.96, 0.8, 1, 12, 11, 6, '#f0d9a0', { w: 0.5, h: 0.7, lit: 1 });
    gable(g, 0.02, 0.16, 0.98, 0.84, 13, 12, '#5d8a92', '#c4654a', 1);
    box(g, 0.4, 0.68, 0.6, 0.88, 0, 34, '#b5573f');
    poly(
      g,
      [
        [0.44, 0.885, 24],
        [0.56, 0.885, 24],
        [0.56, 0.885, 32],
        [0.44, 0.885, 32]
      ],
      g.n ? '#fff3c4' : '#ffffff'
    );
    spire(g, 0.38, 0.62, 0.66, 0.9, 34, 12, '#3f5a66');
  }
  if (k === 10) {
    shade(g, 0.05, 0.1, 0.95, 0.9, 40);
    box(g, 0.2, 0.28, 0.95, 0.72, 0, 24, '#e2d6be');
    wins(g, 0.22, 0.28, 0.95, 0.72, 3, 23, 19, 7, '#4a5f8a', { w: 0.4, h: 0.75, lit: 1 });
    gable(g, 0.18, 0.25, 0.97, 0.75, 24, 14, '#64748a', '#e2d6be', 1);
    box(g, 0.5, 0.12, 0.7, 0.88, 0, 24, '#d8cbb2');
    gable(g, 0.48, 0.1, 0.72, 0.9, 24, 13, '#64748a', '#d8cbb2', 0);
    for (const y of [0.2, 0.6]) {
      box(g, 0.04, y, 0.24, y + 0.2, 0, 46, '#eadfc8');
      wins(g, 0.04, y, 0.24, y + 0.2, 26, 44, 16, 1, '#3b4c66', { w: 0.4, h: 0.7, lit: 1 });
      spire(g, 0.03, 0.25, y - 0.01, y + 0.21, 46, 24, '#64748a');
    }
  }
  if (k === 11) {
    shade(g, 0.04, 0.04, 0.96, 0.96, 20);
    box(g, 0.04, 0.04, 0.96, 0.28, 0, 18, '#c98a6a');
    wins(g, 0.04, 0.04, 0.96, 0.28, 2, 18, 8, 6, '#3d5668', { lit: 0.8 });
    gable(g, 0.02, 0.02, 0.98, 0.3, 18, 7, '#5b4a48', '#c98a6a', 1);
    box(g, 0.04, 0.28, 0.28, 0.96, 0, 18, '#c98a6a');
    wins(g, 0.04, 0.28, 0.28, 0.96, 2, 18, 8, 4, '#3d5668', { lit: 0.8 });
    gable(g, 0.02, 0.26, 0.3, 0.98, 18, 7, '#5b4a48', '#c98a6a', 0);
    box(g, 0.08, 0.08, 0.26, 0.26, 18, 44, '#e2d6be');
    dome(g, 0.17, 0.17, 0.11, 44, 11, '#4b9a8a');
    tree(g, 0.66, 0.66, 1, 1.1);
  }
  if (k === 12) {
    box(g, 0.02, 0.02, 0.98, 0.98, 0, 2, '#b9bfbd');
    for (let z = 0; z < 3; z++)
      for (let x = 0; x < 2; x++) if (z < 2 || x) box(g, 0.08 + x * 0.3, 0.62, 0.34 + x * 0.3, 0.8, 2 + z * 6, 7.6 + z * 6, CARC2[(x * 2 + z * 3) % 5]);
    for (const [x, y] of [
      [0.2, 0.12],
      [0.2, 0.42],
      [0.6, 0.12],
      [0.6, 0.42]
    ])
      box(g, x, y, x + 0.05, y + 0.05, 2, 38, '#e0483a');
    box(g, 0.14, 0.22, 1.05, 0.32, 38, 42, '#e0483a');
    box(g, 0.5, 0.2, 0.62, 0.34, 42, 48, '#ffffff');
    box(g, 0.86, 0.26, 0.875, 0.275, 16, 38, '#39434a');
    box(g, 0.76, 0.18, 0.96, 0.36, 11, 16, '#2f5fa8');
  }
  if (k === 13) {
    shade(g, 0.15, 0.15, 0.85, 0.85, 24);
    cyl(g, 0.5, 0.5, 0.34, 0, 8, '#d8cdb8');
    cyl(g, 0.5, 0.5, 0.26, 8, 20, '#fbf6ea', { fh: 12, glass: '#46606d', lit: 0.9 });
    dome(g, 0.5, 0.5, 0.27, 20, 20, '#e9eeee');
    c.fillStyle = g.n ? '#ffe9b8' : '#39434a';
    c.beginPath();
    c.moveTo(g.ox + 1, g.oy - 9);
    c.lineTo(g.ox + 4.5, g.oy - 26);
    c.lineTo(g.ox + 8.5, g.oy - 24);
    c.lineTo(g.ox + 6, g.oy - 9);
    c.fill();
  }
  if (k === 14) {
    box(g, 0.55, 0.05, 0.95, 0.4, 0, 15, '#c3cbc8');
    wins(g, 0.55, 0.05, 0.95, 0.4, 2, 14, 11, 3, '#4c626c');
    for (const [x, y] of [
      [0.3, 0.32],
      [0.7, 0.72]
    ]) {
      cyl(g, x, y, 0.24, 0, 14, '#e6e4dc', { r1: 0.18 });
      cyl(g, x, y, 0.18, 14, 26, '#e6e4dc', { r1: 0.16 });
      cyl(g, x, y, 0.16, 26, 38, '#e6e4dc', { r1: 0.2, top: '#59656b' });
    }
  }
  if (k === 15) {
    shade(g, 0.1, 0.3, 0.9, 0.7, 34);
    box(g, 0.02, 0.02, 0.98, 0.98, 0, 1.5, '#ddd6c6');
    box(g, 0.08, 0.32, 0.34, 0.68, 1, 26, '#f1e7d0');
    box(g, 0.66, 0.32, 0.92, 0.68, 1, 26, '#f1e7d0');
    poly(
      g,
      [
        [0.34, 0.5, 1],
        [0.66, 0.5, 1],
        [0.66, 0.5, 26],
        [0.34, 0.5, 26]
      ],
      T(g, '#8a7f6a', 0.7)
    );
    box(g, 0.08, 0.32, 0.92, 0.68, 24, 36, '#f1e7d0');
    box(g, 0.05, 0.29, 0.95, 0.71, 36, 38.5, '#fff8e8');
    box(g, 0.4, 0.42, 0.6, 0.58, 38, 45, '#4b9a8a');
  }
  if (k === 16) {
    shade(g, 0.06, 0.06, 0.94, 0.94, 26);
    box(g, 0.12, 0.12, 0.88, 0.88, 0, 14, '#b8b2a4', '#9aa889');
    box(g, 0.34, 0.3, 0.64, 0.6, 14, 34, '#c9c3b4');
    wins(g, 0.34, 0.3, 0.64, 0.6, 16, 32, 14, 1, '#3b4045', { w: 0.2, h: 0.5, lit: 1 });
    for (const [x, y] of [
      [0.14, 0.14],
      [0.86, 0.14],
      [0.14, 0.86],
      [0.86, 0.86]
    ]) {
      cyl(g, x, y, 0.1, 0, 24, '#c9c3b4');
      cyl(g, x, y, 0.12, 24, 27, '#d8d2c4');
      if (x !== y || x > 0.5) cyl(g, x, y, 0.12, 27, 38, '#8f3f3a', { r1: 0.01 });
    }
    box(g, 0.488, 0.448, 0.5, 0.46, 34, 48, '#5a4a40');
    poly(
      g,
      [
        [0.5, 0.45, 47],
        [0.7, 0.45, 45],
        [0.5, 0.45, 41]
      ],
      T(g, '#e0483a')
    );
    poly(
      g,
      [
        [0.43, 0.885, 0],
        [0.57, 0.885, 0],
        [0.57, 0.885, 9],
        [0.43, 0.885, 9]
      ],
      T(g, '#4a3a30')
    );
  }
  if (k === 17) {
    box(g, 0.02, 0.02, 0.98, 0.98, 0, 1.5, '#e3ddd0');
    const G = g.n ? '#ffe3a0' : '#8fd0e0';
    poly(
      g,
      [
        [0.14, 0.86, 1.5],
        [0.86, 0.86, 1.5],
        [0.5, 0.5, 40]
      ],
      g.n ? '#f0cf86' : T(g, G, 1.05)
    );
    poly(
      g,
      [
        [0.86, 0.86, 1.5],
        [0.86, 0.14, 1.5],
        [0.5, 0.5, 40]
      ],
      g.n ? '#c9a45a' : T(g, G, 0.76)
    );
    c.strokeStyle = g.n ? '#6b6a80' : '#ffffff';
    c.lineWidth = 0.7;
    for (let j = 1; j < 6; j++) {
      const e = 0.14 + j * 0.06,
        z = 1.5 + j * 6.4,
        P = (u, v) => [g.ox + (u - v) * HW, g.oy + (u + v) * HH - z];
      c.beginPath();
      c.moveTo(...P(e, 1 - e));
      c.lineTo(...P(1 - e, 1 - e));
      c.lineTo(...P(1 - e, e));
      c.stroke();
    }
  }
  if (k === 18) {
    box(g, 0.02, 0.02, 0.98, 0.98, 0, 1.5, '#cfdcae');
    for (const [x, y, r, h] of [
      [0.32, 0.32, 0.24, 24],
      [0.68, 0.68, 0.24, 24],
      [0.5, 0.5, 0.32, 34]
    ]) {
      dome(g, x, y, r, 2, h, g.n ? '#bfe08a' : '#a9dcd0');
      c.strokeStyle = g.n ? '#4a6a50' : '#ffffff';
      c.lineWidth = 0.7;
      const X1 = g.ox + (x - y) * HW,
        Y1 = g.oy + (x + y) * HH - 2,
        w = r * 34;
      for (const q of [0.35, 0.72]) {
        c.beginPath();
        c.ellipse(X1, Y1, w * q, h, 0, Math.PI, 0);
        c.stroke();
      }
      for (const q of [0.3, 0.62]) {
        c.beginPath();
        c.ellipse(X1, Y1 - h * q, w * Math.sqrt(1 - q * q), w * 0.5 * Math.sqrt(1 - q * q), 0, 0, Math.PI);
        c.stroke();
      }
    }
  }
  if (k === 19) {
    box(g, 0.02, 0.02, 0.98, 0.98, 0, 1.5, '#e6cf9c');
    const P = t => {
        const a = t * 6.283,
          z = 16 + 14 * Math.sin(a * 2 + 0.6) + 8 * Math.sin(a * 3);
        return [0.5 + 0.4 * Math.cos(a), 0.5 + 0.4 * Math.sin(a), Math.max(4, z)];
      },
      Q = ([u, v, z]) => [g.ox + (u - v) * HW, g.oy + (u + v) * HH - z];
    c.strokeStyle = T(g, '#ffffff');
    c.lineWidth = 0.9;
    for (let j = 0; j < 26; j++) {
      const p = P(j / 26);
      c.beginPath();
      c.moveTo(...Q(p));
      c.lineTo(...Q([p[0], p[1], 1]));
      c.stroke();
    }
    c.strokeStyle = g.n ? '#ff6b5a' : T(g, '#e0483a');
    c.lineWidth = 2.2;
    c.beginPath();
    for (let j = 0; j <= 60; j++) {
      const p = Q(P(j / 60));
      j ? c.lineTo(...p) : c.moveTo(...p);
    }
    c.stroke();
    cyl(g, 0.5, 0.5, 0.14, 1, 6, '#ffd21f');
    cyl(g, 0.5, 0.5, 0.18, 6, 13, '#3f9a78', { r1: 0.02 });
  }
  if (k === 20 || k === 21) {
    const al = k === 21,
      q = (u0, v0, u1, v1, col) =>
        poly(
          g,
          al
            ? [
                [v0, u0],
                [v1, u0],
                [v1, u1],
                [v0, u1]
              ]
            : [
                [u0, v0],
                [u1, v0],
                [u1, v1],
                [u0, v1]
              ],
          col
        );
    q(-0.01, -0.01, 1.01, 1.01, T(g, g.w ? '#6d7880' : '#4d5860'));
    q(0.1, 0.48, 0.4, 0.52, '#ffffffdd');
    q(0.6, 0.48, 0.9, 0.52, '#ffffffdd');
    q(-0.01, 0.07, 1.01, 0.1, '#ffffff99');
    q(-0.01, 0.9, 1.01, 0.93, '#ffffff99');
    if (g.n)
      for (const u of [0.25, 0.75])
        for (const v of [0.04, 0.96]) {
          const [a, b] = al ? [v, u] : [u, v];
          c.fillStyle = '#ffe28a';
          c.beginPath();
          c.arc(g.ox + (a - b) * HW, g.oy + (a + b) * HH, 1.3, 0, 7);
          c.fill();
        }
  }
  /* a stand (23) has the same apron, but it is laid with the rest of the paving: see paving() */
  if (k === 22) {
    poly(
      g,
      [
        [-0.01, -0.01],
        [1.01, -0.01],
        [1.01, 1.01],
        [-0.01, 1.01]
      ],
      T(g, g.w ? '#b4bec2' : '#9aa5a8')
    );
    poly(
      g,
      [
        [0, 0.48],
        [1, 0.48],
        [1, 0.52],
        [0, 0.52]
      ],
      T(g, '#ffd21f')
    );
    poly(
      g,
      [
        [0.48, 0],
        [0.52, 0],
        [0.52, 1],
        [0.48, 1]
      ],
      T(g, '#ffd21f')
    );
  }
  if (k === 23) {
    /* on its stand, nose in to the terminal */
    const p = craft('airliner', 1, 2, g.n),
      z = 0.72;
    c.globalAlpha = 0.24;
    c.drawImage(p.sh, g.ox + p.x * z, g.oy + 12 + p.y * z, p.w * z, p.h * z);
    c.globalAlpha = 1;
    c.drawImage(p.c, g.ox + p.x * z, g.oy + 12 + p.y * z, p.w * z, p.h * z);
  }
  if (k === 24) {
    box(g, 0, 0, 1, 1, 0, 15, '#e3e8e8');
    wins(g, 0, 0, 1, 1, 1, 14, 13, 3, '#62b6c9', { w: 0.88, h: 0.82, lit: 1 });
    box(g, -0.01, -0.01, 1.01, 1.01, 15, 17, '#f6f4ec');
    box(g, 0.2, 0.2, 0.8, 0.8, 17, 20, '#9fd3dc');
  }
  if (k === 25) {
    shade(g, 0.3, 0.3, 0.7, 0.7, 40);
    cyl(g, 0.5, 0.5, 0.13, 0, 40, '#e9eceb');
    cyl(g, 0.5, 0.5, 0.27, 40, 49, '#3f93b5', { fh: 9, glass: '#bfe6f0', lit: 1, top: '#e9eceb' });
    cyl(g, 0.5, 0.5, 0.1, 49, 53, '#d8483a');
    beacon(g, 57);
  }
  if (k === 26) {
    shade(g, 0.05, 0.05, 0.95, 0.95, 14);
    box(g, 0.05, 0.05, 0.95, 0.95, 0, 11, '#c3cbc8');
    gable(g, 0.03, 0.03, 0.97, 0.97, 11, 9, '#8fa0a5', '#c3cbc8', 1);
    poly(
      g,
      [
        [0.95, 0.2, 0],
        [0.95, 0.8, 0],
        [0.95, 0.8, 9],
        [0.95, 0.2, 9]
      ],
      g.n ? '#ffd98a' : T(g, '#59656b', 0.8)
    );
  }
  if (k === 27) {
    disc(g, 0.5, 0.5, 0.47, 0.4, '#b9bfbd');
    disc(g, 0.5, 0.5, 0.2, 0.6, '#59656b');
    box(g, 0.6, 0.44, 0.7, 0.56, 0, 52, '#d8483a');
    for (let z = 6; z < 52; z += 9) box(g, 0.58, 0.42, 0.72, 0.58, z, z + 1.4, '#f6f4ec');
    box(g, 0.5, 0.47, 0.62, 0.53, 36, 38, '#39434a');
    box(g, 0.5, 0.47, 0.62, 0.53, 20, 22, '#39434a');
  }
  if (k === 28) {
    shade(g, 0.06, 0.08, 0.94, 0.52, 16);
    box(g, 0.06, 0.08, 0.94, 0.5, 0, 13, '#c98a6a');
    wins(g, 0.06, 0.08, 0.94, 0.5, 1, 13, 6.2, 6, '#f0e6c0', { w: 0.6, lit: 0.25 });
    gable(g, 0.04, 0.06, 0.96, 0.52, 13, 6, '#5b4a48', '#c98a6a', 1);
    box(g, 0.44, 0.22, 0.56, 0.34, 13, 25, '#e9ddc8');
    spire(g, 0.43, 0.57, 0.21, 0.35, 25, 7, '#3f7a78');
    poly(
      g,
      [
        [0.06, 0.58],
        [0.94, 0.58],
        [0.94, 0.96],
        [0.06, 0.96]
      ],
      T(g, g.w ? '#dfe6e6' : '#8fa3a8')
    );
    for (let j = 0; j < 3; j++)
      poly(
        g,
        [
          [0.2 + j * 0.1, 0.7],
          [0.28 + j * 0.1, 0.7],
          [0.28 + j * 0.1, 0.78],
          [0.2 + j * 0.1, 0.78]
        ],
        T(g, ['#ffd21f', '#e0483a', '#ffffff'][j])
      );
    tree(g, 0.82, 0.8, 0, 0.75);
  }
  if (k === 29) {
    shade(g, 0.1, 0.1, 0.9, 0.6, 18);
    box(g, 0.1, 0.1, 0.9, 0.6, 0, 15, '#c8493c');
    for (let j = 0; j < 3; j++)
      poly(
        g,
        [
          [0.15 + j * 0.26, 0.6, 0],
          [0.35 + j * 0.26, 0.6, 0],
          [0.35 + j * 0.26, 0.6, 10],
          [0.15 + j * 0.26, 0.6, 10]
        ],
        g.n ? '#ffe9b8' : T(g, '#f4f4ef')
      );
    box(g, 0.08, 0.08, 0.92, 0.62, 15, 17, '#f6f4ec');
    box(g, 0.1, 0.1, 0.3, 0.3, 17, 36, '#b03c30');
    box(g, 0.08, 0.08, 0.32, 0.32, 36, 38.5, '#f6f4ec');
    box(g, 0.52, 0.72, 0.84, 0.86, 1, 7, '#e0483a');
    box(g, 0.74, 0.72, 0.84, 0.86, 7, 9.5, '#f4f4ef');
    box(g, 0.52, 0.74, 0.7, 0.84, 7, 8, '#c9d2d0');
  }
  if (k === 30) {
    shade(g, 0.05, 0.05, 0.95, 0.95, 22);
    box(g, 0.04, 0.04, 0.96, 0.96, 0, 3, '#e9dfca');
    box(g, 0.12, 0.12, 0.88, 0.78, 3, 18, '#f3ead8');
    wins(g, 0.12, 0.12, 0.88, 0.78, 5, 17, 12, 1, '#4a5f8a', { w: 0.5, h: 0.6, lit: 1 });
    for (let a = 0.14; a < 0.86; a += 0.145) box(g, a, 0.8, a + 0.06, 0.87, 3, 17, '#fff8e8');
    box(g, 0.1, 0.1, 0.9, 0.9, 17, 19.5, '#fff8e8');
    gable(g, 0.1, 0.1, 0.9, 0.9, 19.5, 8, '#6b8f8a', '#f3ead8', 1);
  }
  if (k === 31) {
    shade(g, 0.08, 0.08, 0.92, 0.92, 30);
    box(g, 0.08, 0.08, 0.92, 0.92, 0, 30, '#f4f6f5');
    wins(g, 0.08, 0.08, 0.92, 0.92, 2, 30, 7, 5, '#6fb7cf', { w: 0.7, lit: 0.7 });
    box(g, 0.06, 0.06, 0.94, 0.94, 30, 32, '#dfe5e4');
    disc(g, 0.5, 0.5, 0.28, 32.2, '#59656b', 1);
    for (const [a, b, d, e] of [
      [0.4, 0.38, 0.44, 0.62],
      [0.56, 0.38, 0.6, 0.62],
      [0.44, 0.48, 0.56, 0.52]
    ])
      poly(
        g,
        [
          [a, b, 32.4],
          [d, b, 32.4],
          [d, e, 32.4],
          [a, e, 32.4]
        ],
        '#ffffff'
      );
    poly(
      g,
      [
        [0.36, 0.921, 17],
        [0.64, 0.921, 17],
        [0.64, 0.921, 29],
        [0.36, 0.921, 29]
      ],
      g.n ? '#6fa8ff' : '#2f5fa8'
    );
    for (const [a, d, z0, z1] of [
      [0.42, 0.46, 19, 27],
      [0.54, 0.58, 19, 27],
      [0.46, 0.54, 22, 24]
    ])
      poly(
        g,
        [
          [a, 0.922, z0],
          [d, 0.922, z0],
          [d, 0.922, z1],
          [a, 0.922, z1]
        ],
        '#ffffff'
      );
  }
  if (k === 32) {
    shade(g, 0.3, 0.3, 0.7, 0.7, 30);
    for (const [a, b] of [
      [0.3, 0.3],
      [0.66, 0.3],
      [0.3, 0.66],
      [0.66, 0.66]
    ])
      box(g, a, b, a + 0.04, b + 0.04, 0, 26, '#8b979b');
    cyl(g, 0.5, 0.5, 0.27, 24, 40, '#cfe0e2');
    cyl(g, 0.5, 0.5, 0.275, 30, 32.5, '#3f93b5');
    cyl(g, 0.5, 0.5, 0.28, 40, 47, '#8fa3a8', { r1: 0.02 });
  }
  if (k === 33) {
    shade(g, 0.3, 0.3, 0.7, 0.7, 50);
    box(g, 0.3, 0.3, 0.7, 0.7, 0, 46, '#d9c9a6');
    wins(g, 0.3, 0.3, 0.7, 0.7, 3, 30, 13.5, 1, '#4a5f8a', { w: 0.3, h: 0.55, lit: 1 });
    box(g, 0.27, 0.27, 0.73, 0.73, 46, 48.5, '#f6f0e0');
    for (const [u, v] of [
      [0.5, 0.7],
      [0.7, 0.5]
    ]) {
      const x = g.ox + (u - v) * HW,
        y = g.oy + (u + v) * HH - 38;
      c.fillStyle = g.n ? '#fff3c4' : '#ffffff';
      c.beginPath();
      c.ellipse(x, y, 3.6, 4.4, 0, 0, 7);
      c.fill();
      c.strokeStyle = '#2b2b2b';
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(x, y - 3);
      c.lineTo(x, y);
      c.lineTo(x + 2, y + 1);
      c.stroke();
    }
    spire(g, 0.28, 0.72, 0.28, 0.72, 48.5, 18, '#3f5a66');
  }
  if (k === 34) {
    shade(g, 0.08, 0.08, 0.92, 0.92, 20);
    cyl(g, 0.5, 0.5, 0.45, 0, 3, '#e9dfca');
    cyl(g, 0.5, 0.5, 0.38, 3, 18, '#f6ead0', { fh: 15, glass: '#f0c878', lit: 1 });
    cyl(g, 0.5, 0.5, 0.42, 18, 20.5, '#ffffff');
    dome(g, 0.5, 0.5, 0.32, 20.5, 9, '#c9764a');
  }
  if (k === 35) {
    box(g, 0.02, 0.02, 0.98, 0.98, 0, 2, '#c9b79a');
    box(g, 0.1, 0.1, 0.46, 0.4, 2, 10, '#f4f4ef');
    gable(g, 0.08, 0.08, 0.48, 0.42, 10, 5, '#2f6f9e', '#f4f4ef', 1);
    for (let j = 0; j < 3; j++) {
      const u = 0.2 + j * 0.27;
      box(g, u, 0.6, u + 0.1, 0.9, 2, 4.5, j % 2 ? '#f4f4ef' : '#2f5fa8');
      box(g, u + 0.045, 0.74, u + 0.055, 0.75, 4.5, 22, '#6b5a48');
      poly(
        g,
        [
          [u + 0.05, 0.75, 21],
          [u + 0.05, 0.9, 6],
          [u + 0.05, 0.75, 6]
        ],
        T(g, '#ffffff')
      );
    }
  }
  if (k === 36) {
    disc(g, 0.5, 0.5, 0.46, 0.3, '#e3ddd0');
    box(g, 0.4, 0.4, 0.6, 0.6, 0, 4, '#d8cdb8');
    box(g, 0.46, 0.46, 0.54, 0.54, 4, 34, '#efe6d2');
    spire(g, 0.46, 0.54, 0.46, 0.54, 34, 7, '#e9c46a');
    for (const [a, b] of [
      [0.16, 0.5],
      [0.5, 0.16],
      [0.84, 0.5],
      [0.5, 0.84]
    ])
      tree(g, a, b, 1, 0.6);
  }
  if (k === 37) {
    poly(
      g,
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1]
      ],
      T(g, g.w ? '#dfe6e6' : '#9aa58c')
    );
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 2; b++) {
        const u = 0.08 + a * 0.31,
          v = 0.1 + b * 0.45;
        poly(
          g,
          [
            [u, v, 2],
            [u + 0.24, v, 2],
            [u + 0.24, v + 0.34, 5],
            [u, v + 0.34, 5]
          ],
          g.n ? '#1c2f5e' : '#2f5fa8'
        );
        poly(
          g,
          [
            [u + 0.115, v, 2],
            [u + 0.125, v, 2],
            [u + 0.125, v + 0.34, 5],
            [u + 0.115, v + 0.34, 5]
          ],
          '#bcd4ee'
        );
      }
  }
  if (k === 38) {
    shade(g, -0.9, -0.9, 0.9, 0.9, 30);
    box(g, -0.95, -0.95, 0.95, 0.95, 0, 1.5, '#cfd3cf');
    cyl(g, -0.45, -0.45, 0.36, 1, 22, '#e9eceb');
    dome(g, -0.45, -0.45, 0.36, 22, 17, '#dfe5e4');
    cyl(g, 0.45, -0.5, 0.38, 1, 18, '#e6e4dc', { r1: 0.27 });
    cyl(g, 0.45, -0.5, 0.27, 18, 40, '#e6e4dc', { r1: 0.31, top: '#59656b' });
    box(g, -0.85, 0.2, 0.3, 0.85, 1, 15, '#c3cbc8');
    wins(g, -0.85, 0.2, 0.3, 0.85, 3, 13, 10, 5, '#4c626c', { lit: 0.8 });
    box(g, -0.87, 0.18, 0.32, 0.87, 15, 17, '#e0483a');
    box(g, 0.5, 0.35, 0.85, 0.8, 1, 9, '#aab6b8');
  }
  if (k === 39) {
    shade(g, -0.9, -0.9, 0.9, 0.9, 24);
    box(g, -0.95, -0.95, 0.95, 0.95, 0, 1.5, '#d5dadb');
    cyl(g, 0, 0, 0.86, 1, 13, '#e9eef0', { fh: 10, glass: g.n ? '#99ffff' : '#7fd9e8', lit: 1 });
    disc(g, 0, 0, 0.86, 13, '#f6f8f8');
    disc(g, 0, 0, 0.55, 13.3, g.n ? '#bff6ff' : '#7fe3f2', 1);
    disc(g, 0, 0, 0.36, 13.6, '#f6f8f8');
    cyl(g, 0, 0, 0.2, 13, 24, '#dfe6ea');
    dome(g, 0, 0, 0.2, 24, 7, g.n ? '#bff6ff' : '#9fe8f4');
  }
  if (k === 40) {
    const x = g.ox,
      y = g.oy + 12;
    c.strokeStyle = T(g, '#7d8a90');
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - 5, y);
    c.lineTo(x - 1, y - 36);
    c.lineTo(x + 1, y - 36);
    c.lineTo(x + 5, y);
    c.moveTo(x - 9, y - 30);
    c.lineTo(x + 9, y - 30);
    c.moveTo(x - 7, y - 22);
    c.lineTo(x + 7, y - 22);
    c.moveTo(x - 4, y - 9);
    c.lineTo(x + 3, y - 18);
    c.moveTo(x + 4, y - 9);
    c.lineTo(x - 3, y - 18);
    c.stroke();
  }
  if (k === 41) {
    shade(g, 0.08, 0.1, 0.92, 0.9, 14);
    box(g, 0.08, 0.12, 0.55, 0.6, 0, 12, '#b8644a');
    wins(g, 0.08, 0.12, 0.55, 0.6, 2, 11, 9, 2, '#bfe0e6', { h: 0.7, w: 0.5, lit: 0.6 });
    gable(g, 0.06, 0.1, 0.57, 0.62, 12, 5, '#5b6a70', '#b8644a', 1);
    cyl(g, 0.72, 0.4, 0.2, 0, 9, '#cfe0e2', { top: g.w ? '#dcebf0' : '#58b9d0' });
    cyl(g, 0.35, 0.8, 0.14, 0, 6, '#cfe0e2', { top: g.w ? '#dcebf0' : '#58b9d0' });
    box(g, 0.5, 0.62, 0.9, 0.68, 0, 3, '#3f93b5');
  }
  if (k === 42) {
    box(g, -0.95, -0.95, 0.95, 0.95, 0, 1, '#cfd3cf');
    for (const [a, b] of [
      [-0.45, -0.45],
      [0.45, -0.45],
      [-0.45, 0.45]
    ]) {
      cyl(g, a, b, 0.38, 1, 5, '#d8d2c4', { top: g.w ? '#cfe1e6' : '#6f9a8a' });
      c.strokeStyle = T(g, '#f4f4ef');
      c.lineWidth = 1.2;
      const x = g.ox + (a - b) * HW,
        y = g.oy + (a + b) * HH - 5;
      c.beginPath();
      c.moveTo(x - 13, y + 2);
      c.lineTo(x + 13, y - 2);
      c.stroke();
    }
    box(g, 0.2, 0.2, 0.8, 0.6, 1, 10, '#e9eceb');
    wins(g, 0.2, 0.2, 0.8, 0.6, 2, 9, 7, 3, '#4c626c', { lit: 0.7 });
    box(g, 0.18, 0.18, 0.82, 0.62, 10, 11.5, '#3f93b5');
    cyl(g, 0.5, 0.8, 0.1, 1, 8, '#aab6b8');
  }
  if (k === 43) {
    box(g, -0.95, -0.95, 0.95, 0.95, 0, 1, '#d5dadb');
    box(g, -0.85, -0.85, 0.3, -0.1, 1, 14, '#eef2f2');
    wins(g, -0.85, -0.85, 0.3, -0.1, 3, 12, 9, 5, '#3f93b5', { lit: 0.8 });
    for (let j = 0; j < 4; j++)
      poly(
        g,
        [
          [-0.8 + j * 0.28, -0.8, 14.2],
          [-0.6 + j * 0.28, -0.8, 14.2],
          [-0.6 + j * 0.28, -0.15, 14.2],
          [-0.8 + j * 0.28, -0.15, 14.2]
        ],
        T(g, '#2f5fa8')
      );
    for (const [a, b] of [
      [0.62, -0.55],
      [0.62, 0]
    ])
      cyl(g, a, b, 0.24, 1, 12, '#cfe0e2', { top: '#f6f8f8' });
    for (let j = 0; j < 5; j++) {
      const v = 0.2 + j * 0.15;
      box(g, -0.85, v, 0.4, v + 0.07, 1, 4, j % 2 ? '#3f93b5' : '#9fd3dc');
    }
    box(g, 0.5, 0.5, 0.85, 0.85, 1, 9, '#c3cbc8');
  }
  if (k === 44) {
    poly(
      g,
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1]
      ],
      T(g, g.w ? '#d9d6cc' : '#9a8b6c')
    );
    for (const [u, v, q, z] of [
      [0.4, 0.4, 0.34, 5],
      [0.62, 0.62, 0.26, 4]
    ])
      dome(g, u, v, q, 0, z, g.w ? '#e6e6e0' : '#8a7a5a');
    for (let j = 0; j < 14; j++) {
      const u = 0.12 + g.r() * 0.76,
        v = 0.12 + g.r() * 0.76;
      c.fillStyle = T(g, ['#f4f4ef', '#e0483a', '#2f5fa8', '#ffd21f', '#39434a'][j % 5]);
      c.fillRect(g.ox + (u - v) * HW, g.oy + (u + v) * HH - 3 - g.r() * 3, 1.6, 1.3);
    }
    box(g, 0.72, 0.2, 0.88, 0.32, 0, 3.5, '#ffb000');
  }
  if (k === 45) {
    shade(g, 0.06, 0.06, 0.94, 0.94, 12);
    box(g, 0.06, 0.06, 0.6, 0.6, 0, 11, '#8fb8a0');
    gable(g, 0.04, 0.04, 0.62, 0.62, 11, 5, '#5f8f78', '#8fb8a0', 1);
    poly(
      g,
      [
        [0.6, 0.18, 0],
        [0.6, 0.48, 0],
        [0.6, 0.48, 8],
        [0.6, 0.18, 8]
      ],
      g.n ? '#ffd98a' : T(g, '#3d4a4f')
    );
    for (let j = 0; j < 4; j++) box(g, 0.68, 0.08 + j * 0.2, 0.92, 0.24 + j * 0.2, 0, 5 + (j % 2) * 3, ['#2f5fa8', '#3f9a78', '#ffd21f', '#c98f55'][j]);
    for (let j = 0; j < 3; j++) box(g, 0.1 + j * 0.18, 0.72, 0.24 + j * 0.18, 0.9, 0, 4, ['#3f9a78', '#2f5fa8', '#e0483a'][j]);
  }
  if (k === 46) {
    shade(g, 0.06, 0.06, 0.94, 0.94, 24);
    cyl(g, 0.25, 0.14, 0.09, 0, 58, '#e9eceb');
    cyl(g, 0.25, 0.14, 0.092, 46, 52, '#e0483a');
    box(g, 0.06, 0.25, 0.94, 0.94, 0, 20, '#dfe3dc');
    wins(g, 0.06, 0.25, 0.94, 0.94, 2, 10, 8, 4, '#6c7f86', { lit: 0.6 });
    poly(
      g,
      [
        [0.06, 0.94, 12],
        [0.94, 0.94, 12],
        [0.94, 0.94, 19],
        [0.06, 0.94, 19]
      ],
      g.n ? '#ffb04a' : T(g, '#f08a3c')
    );
    box(g, 0.04, 0.23, 0.96, 0.96, 20, 22, '#3f9a78');
  }
  if (k === 47) {
    shade(g, 0.1, 0.1, 0.9, 0.9, 30);
    for (const u of [0.24, 0.5, 0.76]) cyl(g, u, 0.36, 0.13, 0, 30, '#e6e1d2', { top: '#cfc8b4' });
    box(g, 0.14, 0.2, 0.86, 0.52, 30, 36, '#b5473a');
    box(g, 0.4, 0.3, 0.6, 0.5, 36, 44, '#b5473a');
    box(g, 0.2, 0.62, 0.8, 0.9, 0, 8, '#c9b79a');
    gable(g, 0.18, 0.6, 0.82, 0.92, 8, 4, '#7e5a48', '#c9b79a', 1);
  }
  if (k === 48) {
    c.strokeStyle = T(g, '#f4f4ef');
    c.lineWidth = 1.3;
    for (const [u, v] of [
      [0.3, 0.3],
      [0.7, 0.36],
      [0.36, 0.72],
      [0.74, 0.76]
    ]) {
      c.beginPath();
      c.ellipse(g.ox + (u - v) * HW, g.oy + (u + v) * HH, 7, 3.5, 0, 0, 7);
      c.stroke();
    }
    box(g, 0.46, 0.46, 0.58, 0.58, 0, 3, '#b98a5e');
  }
  if (k === 49) {
    shade(g, 0.14, 0.14, 0.86, 0.86, 70);
    box(g, 0.08, 0.08, 0.92, 0.92, 0, 5, '#dfe5e4');
    for (let z = 5, j = 0; z < 68; z += 9, j++) {
      box(g, 0.16, 0.16, 0.84, 0.84, z, z + 6, g.n ? '#ff9ed2' : '#bfe9d2');
      box(g, 0.14, 0.14, 0.86, 0.86, z + 6, z + 9, j % 2 ? '#4fa84f' : '#3f9a5a');
    }
    box(g, 0.14, 0.14, 0.86, 0.86, 68, 70, '#f6f4ec');
    tree({ ...g, oy: g.oy - 70 }, 0.4, 0.5, 0, 0.6);
    tree({ ...g, oy: g.oy - 70 }, 0.66, 0.6, 1, 0.6);
  }
  if (k === 50 || k === 51) {
    const al = k === 51,
      bx = (a0, b0, a1, b1, z0, z1, col) => (al ? box(g, b0, a0, b1, a1, z0, z1, col) : box(g, a0, b0, a1, b1, z0, z1, col));
    poly(
      g,
      [
        [-0.01, -0.01],
        [1.01, -0.01],
        [1.01, 1.01],
        [-0.01, 1.01]
      ],
      T(g, g.w ? '#c9cfcf' : '#b9bfbd')
    );
    for (const b of [0.2, 0.74]) for (const a of [0.25, 0.7]) bx(a, b, a + 0.06, b + 0.06, 0, 34, '#e0483a');
    bx(0.25, 0.2, 0.31, 0.8, 29, 32, '#c63a2e');
    bx(0.7, 0.2, 0.76, 0.8, 29, 32, '#c63a2e');
    bx(-0.7, 0.43, 1.7, 0.55, 34, 37, '#e0483a');
    bx(0.4, 0.4, 0.56, 0.58, 37, 42, '#f4f4ef');
    bx(-0.42, 0.4, -0.14, 0.58, 18, 22, '#2f5fa8');
    bx(-0.3, 0.47, -0.26, 0.51, 22, 34, '#39434a');
  }
  if (k === 52 || k === 53) {
    poly(
      g,
      [
        [-0.01, -0.01],
        [1.01, -0.01],
        [1.01, 1.01],
        [-0.01, 1.01]
      ],
      T(g, g.w ? '#c9cfcf' : '#b9bfbd')
    );
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 2; x++) {
        const H = 1 + ((g.r() * 3.4) | 0);
        for (let z = 0; z < H; z++)
          box(
            g,
            0.06 + x * 0.46,
            0.06 + y * 0.31,
            0.46 + x * 0.46,
            0.28 + y * 0.31,
            z * 7,
            z * 7 + 6.6,
            ['#d2533b', '#e9c46a', '#2f5fa8', '#e9eceb', '#3f9a78', '#f08a3c'][(g.r() * 6) | 0]
          );
      }
  }
  if (k === 54) {
    shade(g, 0.04, 0.1, 0.96, 0.9, 14);
    box(g, 0.04, 0.1, 0.96, 0.9, 0, 12, '#c3cbc8');
    for (let j = 0; j < 3; j++)
      poly(
        g,
        [
          [0.12 + j * 0.28, 0.9, 0],
          [0.32 + j * 0.28, 0.9, 0],
          [0.32 + j * 0.28, 0.9, 9],
          [0.12 + j * 0.28, 0.9, 9]
        ],
        g.n ? '#ffd98a' : T(g, '#59656b')
      );
    gable(g, 0.02, 0.08, 0.98, 0.92, 12, 6, '#2f6f9e', '#c3cbc8', 1);
  }
  if (k === 55) {
    poly(
      g,
      [
        [-0.01, -0.01],
        [1.01, -0.01],
        [1.01, 1.01],
        [-0.01, 1.01]
      ],
      T(g, '#b9bfbd')
    );
    for (const [u, v] of [
      [0.28, 0.3],
      [0.72, 0.3],
      [0.5, 0.72]
    ]) {
      cyl(g, u, v, 0.2, 0, 13, '#f4f6f5');
      cyl(g, u, v, 0.203, 8, 10, '#e0483a');
    }
  }
  if (k === 56) {
    shade(g, -0.9, -0.9, 0.9, 0.9, 80);
    box(g, -0.95, -0.95, 0.95, 0.95, 0, 1.5, '#cfd3cf');
    box(g, -0.8, -0.8, 0.5, 0.3, 1, 78, '#eef0ee');
    poly(
      g,
      [
        [-0.5, 0.3, 1],
        [0.2, 0.3, 1],
        [0.2, 0.3, 66],
        [-0.5, 0.3, 66]
      ],
      T(g, '#aab6b8', 0.9)
    );
    for (let z = 12; z < 66; z += 11)
      poly(
        g,
        [
          [-0.5, 0.3, z],
          [0.2, 0.3, z],
          [0.2, 0.3, z + 0.8],
          [-0.5, 0.3, z + 0.8]
        ],
        T(g, '#7f8d92')
      );
    poly(
      g,
      [
        [0.5, -0.7, 40],
        [0.5, -0.2, 40],
        [0.5, -0.2, 70],
        [0.5, -0.7, 70]
      ],
      T(g, '#2f5fa8', 0.8)
    );
    box(g, -0.82, -0.82, 0.52, 0.32, 78, 80, '#dfe5e4');
    box(g, 0.55, 0.4, 0.9, 0.85, 1, 14, '#c3cbc8');
    wins(g, 0.55, 0.4, 0.9, 0.85, 2, 13, 6, 3, '#62b6c9', { lit: 1 });
  }
  if (k === 57) {
    disc(g, 0.5, 0.5, 0.47, 0.4, '#59656b', 1);
    c.strokeStyle = '#ffd21f';
    c.lineWidth = 1.4;
    for (const q of [0.32, 0.16]) {
      c.beginPath();
      c.ellipse(g.ox, g.oy + 11.6, q * 34, q * 17, 0, 0, 7);
      c.stroke();
    }
  }
  if (k === 58) {
    for (const [u, v, q] of [
      [0.32, 0.36, 1],
      [0.7, 0.66, 0.75]
    ]) {
      cyl(g, u, v, 0.05 * q, 0, 9 * q, '#aab6b8');
      const x = g.ox + (u - v) * HW,
        y = g.oy + (u + v) * HH - 11 * q;
      c.fillStyle = T(g, '#f4f6f5');
      c.beginPath();
      c.ellipse(x, y, 10 * q, 6.5 * q, -0.5, 0, 7);
      c.fill();
      c.fillStyle = T(g, '#cfd6d8');
      c.beginPath();
      c.ellipse(x + q, y - q, 7 * q, 4.2 * q, -0.5, 0, 7);
      c.fill();
      c.strokeStyle = T(g, '#59656b');
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 7 * q, y - 9 * q);
      c.stroke();
    }
    box(g, 0.1, 0.7, 0.34, 0.9, 0, 6, '#e9eceb');
  }
  if (k === 59) {
    shade(g, -0.9, -0.9, 0.9, 0.9, 30);
    cyl(g, 0, 0, 0.9, 0, 4, '#cfd6d8');
    cyl(g, 0, 0, 0.62, 4, 16, '#eef2f2', { fh: 11, glass: '#7fd9e8', lit: 1 });
    disc(g, 0, 0, 0.64, 16.4, '#f6f8f8');
    cyl(g, 0, 0, 0.3, 16, 34, '#dfe6ea', { r1: 0.12 });
  }
}
const BIGK = new Set([38, 39, 42, 43, 56, 59]),
  GRASSY = new Set([1, 5, 8, 13, 16, 32, 40, 44, 47, 48, 58]);
const HT = (t, l, k) =>
  t === MARK && KIND[k]
    ? KIND[k].h
    : t === RES
      ? [0, 40, 44, 62, 118, 190, 290][l]
      : t === COM
        ? [0, 40, 56, 92, 152, 262, 358][l]
        : t === IND
          ? 60
          : t === MARK
            ? [
                70, 64, 90, 40, 40, 72, 200, 56, 84, 60, 86, 70, 62, 56, 52, 58, 66, 54, 50, 52, 12, 12, 12, 22, 34, 70, 36, 74, 46, 52, 44, 48, 62, 82, 44, 40,
                56, 10, 66, 44, 44, 26, 20, 26, 14, 24, 66, 52, 10, 86, 50, 50, 30, 30, 26, 26, 92, 10, 24, 44
              ][k]
            : t === PARK
              ? 32
              : 28;
function bspr(i, n, f) {
  const t = S.type[i],
    l = S.lvl[i],
    v = t === MARK ? S.vr[i] : S.vr[i] % (t === PARK ? 12 : t === FARM ? 40 : 18);
  if (t === MARK && v > 99) return null;
  if (l === LOT) {
    const q = lotAt(i);
    return q ? lotSprite(q, n, f) : null;
  }
  const part = t === MARK && wip.size && wip.get(i);
  if (part !== undefined && part !== false && part !== 0) {
    const p = ((part * 8) | 0) / 8;
    return sprite('w' + v + '_' + p, KIND[v].h + 12, n, g => site(g, v, p), f, KIND[v].size > 1 ? 48 * KIND[v].size + 48 : 72);
  }
  const key = l < 8 ? (((t << 3) | l) << 9) | (S.vr[i] << 1) | (n ? 1 : 0) : -1,
    hit = key < 0 ? null : fastB[key];
  if (fresh(hit)) return hit;
  let q;
  if (t < 3 && S.vr[i] > 17) {
    const st = Math.min(5, (S.vr[i] / 18) | 0),
      k = (v % 3) + 3 * (((v / 3) | 0) % 4);
    q = sprite('s' + st + t + l + '_' + k, HT(t, l, v) + (st === 4 ? 44 : 14), n, drawStyled(t, l, k, st), f);
  } else
    q = sprite(
      'b' + t + l + '_' + v,
      HT(t, l, v),
      n,
      drawB(t, l, v),
      f,
      t !== MARK ? 72 : KIND[v] && KIND[v].size > 1 ? 48 * KIND[v].size + 48 : BIGK.has(v) ? 144 : 72
    );
  if (key >= 0 && q && inSeason(q)) fastB[key] = q;
  return q;
}
/* Runways, taxiways, aprons and landing fields lie flat, and what moves over them is longer than a tile. They are
   drawn before anything that stands or moves, or the next tile along would be painted over a plane's nose. */
const FLAT = new Set([20, 21, 22, 23, 64, 65, 76]);
const isFlat = i => S.type[i] === MARK && FLAT.has(S.vr[i]) && !(wip.size && wip.get(i));
const paving = (i, n, f) => (S.vr[i] === 23 ? sprite('b' + MARK + S.lvl[i] + '_22', HT(MARK, S.lvl[i], 22), n, drawB(MARK, S.lvl[i], 22), f) : bspr(i, n, f));
function tspr(k, n, f) {
  const hit = fastT[k * 2 + (n ? 1 : 0)];
  if (fresh(hit)) return hit;
  const q = tspr2(k, n, f);
  if (q && inSeason(q)) fastT[k * 2 + (n ? 1 : 0)] = q;
  return q;
}
function tspr2(k, n, f) {
  return sprite(
    't' + k,
    26,
    n,
    g => {
      const p = [
        [[0.5, 0.5]],
        [
          [0.3, 0.35],
          [0.7, 0.7]
        ],
        [
          [0.5, 0.22],
          [0.25, 0.65],
          [0.76, 0.6]
        ]
      ][k % 3];
      for (const [u, v] of p) tree(g, u, v, k > 2 ? 2 : k + ((u * 10) | 0), 1);
    },
    f
  );
}
const forestK = i => forest[i] - 1;
/* A hill tile is two flat triangles and perhaps a tree. Its shape never changes and its colours only change
   with the season, so both are worked out once and kept. */
const hillLook = [new Map(), new Map()];
let hillFor = -1;
function hillShape(i, n) {
  const x = i % N,
    y = (i / N) | 0,
    M = N + 1,
    a = hv[y * M + x],
    b = hv[y * M + x + 1],
    d = hv[(y + 1) * M + x + 1],
    e = hv[(y + 1) * M + x],
    g = { n },
    ox = (x - y) * HW,
    oy = (x + y) * HH,
    low = dry ? '#d2a066' : ['#8fbf62', '#7fb055', '#b09a52', '#e8f0f0'][season],
    sn = dry ? 1e3 : snowy() ? 16 : 46,
    q = { p: [], c: [], tree: -1, tx: ox, ty: 0 };
  const tri = (p, gx, gy) => {
    const z = (p[0][2] + p[1][2] + p[2][2]) / 3 + (hash(x, y, (p[0][2] * 3) | 0) - 0.5) * 8,
      col = z > sn ? '#f4f9fd' : z > 20 ? '#8f9088' : z > 12 ? mix(low, '#8f9088', 0.5) : low;
    for (const [u, v, h] of p) q.p.push(ox + (u - v) * HW, oy + (u + v) * HH - h);
    q.c.push(T(g, col, clamp(0.95 + gx * 0.0075 - gy * 0.0015, 0.6, 1.14)));
  };
  const A1 = [-0.01, -0.01, a],
    B = [1.01, -0.01, b],
    D = [1.01, 1.01, d],
    E = [-0.01, 1.01, e];
  if (Math.abs(a - d) < Math.abs(b - e)) {
    tri([A1, B, D], b - a, d - b);
    tri([A1, D, E], d - e, e - a);
  } else {
    tri([A1, B, E], b - a, e - a);
    tri([B, D, E], d - e, d - b);
  }
  const z = (a + b + d + e) / 4;
  if (z < 20 && hash(x, y, 45) < 0.34) {
    q.tree = 3 + ((hash(x, y, 46) * 3) | 0);
    q.ty = oy - z;
  }
  return q;
}
function drawHill(c, i, n) {
  const key = season + (dry ? 4 : 0),
    L = hillLook[n ? 1 : 0];
  if (hillFor !== key) {
    hillLook[0].clear();
    hillLook[1].clear();
    hillFor = key;
  }
  let q = L.get(i);
  if (!q) L.set(i, (q = hillShape(i, n)));
  const p = q.p;
  for (let k = 0; k < 2; k++) {
    const j = k * 6;
    c.fillStyle = q.c[k];
    c.beginPath();
    c.moveTo(p[j], p[j + 1]);
    c.lineTo(p[j + 2], p[j + 3]);
    c.lineTo(p[j + 4], p[j + 5]);
    c.fill();
  }
  if (q.tree >= 0) {
    const t = tspr(q.tree, n, 1);
    if (t) c.drawImage(t.c, q.tx - t.ox, q.ty - t.oy, t.w, t.h);
  }
}
