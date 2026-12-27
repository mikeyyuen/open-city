/* Buildings by period. S.vr of homes and shops is look + 18 * style: style 0 is the plain mix every era
   uses, the others belong to the era they were built in, so the streets keep a record of when they went up. */
const STYLE = ['', 'Victorian', 'art deco', 'modernist', 'high-tech', 'green'];
/* the style a new building gets: mostly today's, some of the last one, some plain */
function eraStyle(l) {
  const now = [0, 0, 1, 2, 3, 4, 5, 5, 5, 5][S.era],
    r = R();
  /* nobody had glass towers in the age of steam */
  if (l > 2 && now && S.era < 4) return r < 0.8 ? now : 1;
  return r < 0.55 ? now : r < 0.68 ? Math.max(0, now - 1) : 0;
}
const RED = ['#a8503f', '#b8644a', '#8f4638', '#c98a5e'],
  STONE = ['#f0e4c9', '#e6d3ae', '#dfe0d6', '#f2d8bd'],
  CONC = ['#dcd9cf', '#cfd3d2', '#e6e0d2', '#c9cdca'],
  SKYB = ['#4aa3c4', '#3f7fae', '#58b3a4', '#7d8fcf'],
  LEAFY = ['#eef3ea', '#e6efe6', '#f4efe2', '#e2ecee'];
const DOOR = ['#2f5fa8', '#3f7a58', '#c1392b', '#6b3f7a'],
  GOLD = '#d9ab3c';
/* floors of windows on both visible sides */
const face = (g, a, b, z0, z1, fh, n, glass, o) => wins(g, a, a, b, b, z0, z1, fh, n, glass, o);
const roofTree = (g, u, v, z, k, s = 0.5) => tree({ ...g, oy: g.oy - z }, u, v, k, s);
function mansard(g, a, b, z, h, col) {
  const i = 0.09,
    s = snow(g, col);
  poly(
    g,
    [
      [a, b, z],
      [b, b, z],
      [b - i, b - i, z + h],
      [a + i, b - i, z + h]
    ],
    T(g, s, 0.95)
  );
  poly(
    g,
    [
      [b, b, z],
      [b, a, z],
      [b - i, a + i, z + h],
      [b - i, b - i, z + h]
    ],
    T(g, s, 0.72)
  );
  poly(
    g,
    [
      [a + i, a + i, z + h],
      [b - i, a + i, z + h],
      [b - i, b - i, z + h],
      [a + i, b - i, z + h]
    ],
    T(g, s, 1.1)
  );
}
function drawStyled(t, l, q, st) {
  const a = q % 3,
    v = ((q / 3) | 0) % 4,
    shop = t === COM;
  return g => [0, victorian, deco, modernist, hightech, leafy][st](g, l, a, v, shop);
}
/* a course round the two street walls only: a whole box would lay its top over the storeys above */
function band(g, u0, v0, u1, v1, z0, z1, col) {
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
}
const shopfront = (g, i, v, h = 8) => {
  wins(g, i, i, 1 - i, 1 - i, 0, h, h, 3, '#62b6c9', { w: 0.84, h: 0.74, lit: 0.95 });
  band(g, i - 0.02, i - 0.02, 1 - i + 0.03, 1 - i + 0.03, h, h + 1.5, DOOR[v]);
};
function victorian(g, l, a, v, shop) {
  const b = RED[v],
    trim = '#f4ead7',
    slate = ['#4c5f78', '#5b4a48', '#3f5a66', '#6b4a4a'][v],
    w = { w: 0.42, h: 0.6 };
  if (l < 3) {
    const n = l === 1 ? 2 : 4,
      h = l === 1 ? 13 : 20;
    shade(g, 0.08, 0.18, 0.92, 0.8, h);
    for (let k = 0; k < n; k++) {
      const e = 0.07 + (k * 0.86) / n,
        f = e + 0.86 / n,
        c = a === 1 ? [b, RED[(v + 1) % 4]][k % 2] : b;
      box(g, e, 0.2, f, 0.78, 0, h, c);
      wins(g, e, 0.2, f, 0.78, shop ? 9 : 1, h, 9, n === 2 ? 2 : 1, '#3d5668', w);
      if (shop)
        (poly(
          g,
          [
            [e + 0.02, 0.785, 1],
            [f - 0.02, 0.785, 1],
            [f - 0.02, 0.785, 7],
            [e + 0.02, 0.785, 7]
          ],
          g.n ? '#ffe2a0' : T(g, '#8fc4d0')
        ),
          box(g, e, 0.78, f, 0.86, 7, 8.4, DOOR[(v + k) % 4]));
      else if (a < 2) box(g, e + 0.03, 0.78, e + 0.03 + 0.4 / n, 0.85, 0, h * 0.62, trim);
      gable(g, e, 0.17, f, 0.81, h, 7, slate, c, a === 2 ? 1 : 0);
      box(g, f - 0.05, 0.44, f + 0.01, 0.54, h + 3, h + 12, '#a35a45');
    }
  } else {
    const h = [0, 0, 0, 34, 62, 100, 150][l] + v * 3,
      i = 0.08;
    shade(g, i, i, 1 - i, 1 - i, h);
    box(g, i, i, 1 - i, 1 - i, 0, h, b);
    face(g, i, 1 - i, shop ? 10 : 2, h, 8.5, 5, '#33505f', w);
    if (shop) shopfront(g, i, v);
    for (let z = 17; z < h; z += 17) band(g, i - 0.01, i - 0.01, 1 - i + 0.012, 1 - i + 0.012, z, z + 1.2, trim);
    if (a === 0) {
      mansard(g, i, 1 - i, h, 11, slate);
      for (let k = 0; k < 3; k++) box(g, 0.2 + k * 0.23, 0.84, 0.3 + k * 0.23, 0.9, h + 1, h + 7, trim);
    } else if (a === 1) {
      box(g, i, i, 1 - i, 1 - i, h, h + 2, trim);
      for (let k = 0; k < 3; k++) gable(g, i + k * 0.28, i, i + 0.28 + k * 0.28, 1 - i, h + 2, 8, slate, b, 0);
    } else {
      mansard(g, i, 1 - i, h, 8, slate);
      cyl(g, 0.84, 0.84, 0.12, 0, h + 8, b, { fh: 8.5, glass: '#33505f' });
      cyl(g, 0.84, 0.84, 0.14, h + 8, h + 22, '#4b9a8a', { r1: 0.01 });
    }
  }
}
function deco(g, l, a, v, shop) {
  const c = STONE[v],
    ac = [GOLD, '#3f8a78', '#b5573f', '#2d5a78'][v],
    gl = '#39566a';
  if (l < 3) {
    const h = l === 1 ? 11 : 22,
      i = 0.12;
    shade(g, i, i, 1 - i, 1 - i, h);
    box(g, i, i, 1 - i, 1 - i, 0, h, c);
    if (a === 0) cyl(g, 1 - i - 0.16, 1 - i - 0.16, 0.2, 0, h + 3, c, { fh: 7, glass: gl });
    face(g, i, 1 - i, 1, h, 7.5, 3, gl, { w: 0.75, h: 0.5 });
    for (const z of [h - 3, h - 6]) band(g, i - 0.005, i - 0.005, 1 - i + 0.01, 1 - i + 0.01, z, z + 0.9, ac);
    if (shop) {
      shopfront(g, i, v);
      box(g, 0.42, 0.84, 0.56, 0.94, 8, h + 13, ac);
      poly(
        g,
        [
          [0.45, 0.942, 11],
          [0.53, 0.942, 11],
          [0.53, 0.942, h + 11],
          [0.45, 0.942, h + 11]
        ],
        g.n ? '#ff9ed2' : T(g, '#fff3d6')
      );
    } else if (a === 1) tree(g, 0.93, 0.4, v, 0.6);
    return;
  }
  const h = [0, 0, 0, 42, 86, 150, 230][l] + v * 5,
    n = l < 5 ? 2 : l < 6 ? 3 : 4;
  shade(g, 0.08, 0.08, 0.92, 0.92, h);
  for (let k = 0; k < n; k++) {
    const i = 0.07 + k * (a === 1 ? 0.07 : 0.095),
      z0 = k ? h * [0, 0.45, 0.72, 0.88][k] : 0,
      z1 = k === n - 1 ? h : h * [0.45, 0.72, 0.88][k];
    box(g, i, i, 1 - i, 1 - i, z0, z1, c);
    wins(g, i, i, 1 - i, 1 - i, z0 + (k || !shop ? 1 : 10), z1 - 3, 6.2, 5 - (k >> 1), gl, { w: 0.46, h: 0.66 });
    /* piers run the full height and catch the light */
    for (let j = 0; j <= 5; j++) {
      const e = i + ((1 - 2 * i) * j) / 5;
      line(
        g,
        [
          [e, 1 - i + 0.004, z0],
          [e, 1 - i + 0.004, z1]
        ],
        T(g, '#fffaf0', 1),
        1
      );
      line(
        g,
        [
          [1 - i + 0.004, e, z0],
          [1 - i + 0.004, e, z1]
        ],
        T(g, '#fffaf0', 0.8),
        1
      );
    }
    box(g, i - 0.015, i - 0.015, 1 - i + 0.015, 1 - i + 0.015, z1 - 3, z1, ac);
  }
  if (shop) shopfront(g, 0.07, v);
  const e = 0.07 + (n - 1) * (a === 1 ? 0.07 : 0.095) + 0.05;
  if (a === 0) spire(g, e, 1 - e, e, 1 - e, h, l > 4 ? 34 : 12, ac);
  else if (a === 1) {
    for (let k = 0; k < 3; k++) box(g, e + k * 0.07, e + k * 0.07, 1 - e - k * 0.07, 1 - e - k * 0.07, h + k * 5, h + k * 5 + 5, k % 2 ? c : ac);
    if (l > 4) box(g, 0.49, 0.49, 0.51, 0.51, h + 15, h + 36, '#eef2f2');
  } else dome(g, 0.5, 0.5, 0.5 - e, h, l > 4 ? 18 : 9, ac);
  if (l > 4) beacon(g, h + 36);
}
function modernist(g, l, a, v, shop) {
  const c = CONC[v],
    pt = [PAINT[0], PAINT[1], PAINT[2], PAINT[3]][v],
    gl = '#4a6675';
  if (l < 3) {
    const h = l === 1 ? 9 : 19;
    shade(g, 0.08, 0.14, 0.92, 0.8, h);
    if (a === 0) {
      box(g, 0.1, 0.16, 0.9, 0.62, 0, h, c);
      wins(g, 0.1, 0.16, 0.9, 0.62, 1, h, 8.5, 2, gl, { w: 0.92, h: 0.52, lit: 0.6 });
      box(g, 0.06, 0.12, 0.94, 0.68, h, h + 1.6, '#f6f6f2');
      box(g, 0.1, 0.62, 0.34, 0.68, 0, h, pt);
      tree(g, 0.76, 0.86, v, 0.66);
    } else if (a === 1) {
      box(g, 0.1, 0.12, 0.52, 0.88, 0, h, '#f4f2ea');
      wins(g, 0.1, 0.12, 0.52, 0.88, 1, h, 8.5, 2, gl, { w: 0.9, h: 0.55, lit: 0.6 });
      box(g, 0.5, 0.12, 0.92, 0.5, 0, h * 0.6, pt);
      box(g, 0.08, 0.1, 0.54, 0.9, h, h + 1.6, '#cfd3d2');
      pad(g, 0.6, 0.6, 0.92, 0.9, g.w ? '#dcebf0' : '#5cc3d6');
    } else {
      for (let k = 0; k < 2; k++) {
        box(g, 0.08, 0.1 + k * 0.44, 0.92, 0.42 + k * 0.44, 0, h, k ? c : mix(c, pt, 0.5));
        wins(g, 0.08, 0.1 + k * 0.44, 0.92, 0.42 + k * 0.44, 1, h, 8.5, 5, gl, { w: 0.7, lit: 0.5 });
      }
    }
    if (shop) box(g, 0.08, 0.8, 0.9, 0.94, 7, 8.4, pt);
    return;
  }
  const h = [0, 0, 0, 40, 84, 136, 210][l] + v * 6;
  /* shops stand on a podium, which goes down first so that the block is drawn on top of it */
  if (shop) box(g, 0.02, 0.02, 0.98, 0.98, 0, 5, '#cfd6d4');
  if (a === 0) {
    /* a slab on legs */
    shade(g, 0.06, 0.22, 0.94, 0.78, h);
    box(g, 0.12, 0.3, 0.88, 0.7, 0, 7, g.n ? '#c9a45a' : '#59656b');
    for (const u of [0.1, 0.36, 0.62, 0.86]) box(g, u, 0.7, u + 0.05, 0.76, 0, 7, '#f4f2ea');
    box(g, 0.05, 0.22, 0.95, 0.78, 7, h, c);
    wins(g, 0.05, 0.22, 0.95, 0.78, 8, h, 6.4, shop ? 2 : 6, gl, { w: shop ? 0.96 : 0.7, h: 0.56, lit: 0.5 });
    if (!shop) for (let z = 12; z < h - 4; z += 12.8) box(g, 0.05, 0.78, 0.95, 0.83, z, z + 3, pt);
    box(g, 0.6, 0.34, 0.8, 0.6, h, h + 8, '#aab6b8');
  } else if (a === 1) {
    /* two blocks round a stair tower */
    shade(g, 0.08, 0.08, 0.92, 0.92, h);
    for (const [u, w, z] of [
      [0.06, 0.06, h * 0.8],
      [0.52, 0.06, h],
      [0.06, 0.52, h * 0.62],
      [0.52, 0.52, h * 0.86]
    ]) {
      box(g, u, w, u + 0.42, w + 0.42, 0, z, u === w ? c : mix(c, pt, 0.28));
      wins(g, u, w, u + 0.42, w + 0.42, 2, z, 6.6, 3, gl, { w: 0.62, lit: 0.5 });
      box(g, u, w, u + 0.42, w + 0.42, z, z + 1.8, '#f6f6f2');
    }
  } else {
    /* heavy concrete, wider at the top */
    shade(g, 0.1, 0.1, 0.9, 0.9, h);
    const n = Math.max(3, Math.round(h / 24));
    for (let k = 0; k < n; k++) {
      const i = 0.2 - (0.13 * k) / (n - 1),
        z0 = (k * h) / n,
        z1 = ((k + 1) * h) / n;
      box(g, i, i, 1 - i, 1 - i, z0, z1, c);
      wins(g, i, i, 1 - i, 1 - i, z0 + 2, z1 - 4, 6.4, 5, gl, { w: 0.6, h: 0.6, lit: 0.45 });
    }
    box(g, 0.36, 0.36, 0.64, 0.64, h, h + 7, mix(c, '#59656b', 0.4));
  }
  if (l > 4) beacon(g, h + 10);
}
function hightech(g, l, a, v, shop) {
  const gl = SKYB[v],
    q = mix(gl, '#ffffff', 0.5),
    wh = '#f4f7f7',
    o = { w: 0.86, h: 0.74, lit: 0.55 };
  if (l < 3) {
    const h = l === 1 ? 11 : 24;
    shade(g, 0.1, 0.1, 0.9, 0.9, h);
    if (a === 1) {
      cyl(g, 0.48, 0.48, 0.38, 0, h, wh, { fh: 8, glass: gl, lit: 0.7 });
      cyl(g, 0.48, 0.48, 0.41, h, h + 2, wh);
    } else {
      box(g, 0.1, 0.12, 0.9, 0.86, 0, h, gl);
      wins(g, 0.1, 0.12, 0.9, 0.86, 1, h, 7.5, 4, q, o);
      const s = snow(g, wh);
      poly(
        g,
        [
          [0.06, 0.08, h + 8],
          [0.94, 0.08, h + 2],
          [0.94, 0.92, h + 2],
          [0.06, 0.92, h + 8]
        ],
        T(g, s, 1.06)
      );
      poly(
        g,
        [
          [0.06, 0.92, h],
          [0.94, 0.92, h],
          [0.94, 0.92, h + 2],
          [0.06, 0.92, h + 8]
        ],
        T(g, wh, 0.9)
      );
      if (a === 2)
        for (let k = 0; k < 3; k++)
          poly(
            g,
            [
              [0.16 + k * 0.24, 0.2, h + 7.6 - k * 1.6],
              [0.34 + k * 0.24, 0.2, h + 6.4 - k * 1.6],
              [0.34 + k * 0.24, 0.8, h + 6.4 - k * 1.6],
              [0.16 + k * 0.24, 0.8, h + 7.6 - k * 1.6]
            ],
            T(g, '#2f5fa8')
          );
    }
    if (shop) box(g, 0.08, 0.88, 0.92, 0.95, 7, 9, g.n ? '#7fe3ff' : DOOR[v]);
    return;
  }
  const h = [0, 0, 0, 50, 100, 176, 270][l] + v * 7;
  shade(g, 0.08, 0.08, 0.92, 0.92, h);
  box(g, 0.04, 0.04, 0.96, 0.96, 0, 6, '#e3e9ea');
  if (a === 0) {
    /* a prism with its bracing on show */
    box(g, 0.12, 0.12, 0.88, 0.88, 6, h, gl);
    wins(g, 0.12, 0.12, 0.88, 0.88, 7, h, 6, 5, q, o);
    for (let z = 6; z < h - 10; z += 44) {
      const t = Math.min(h, z + 44);
      line(
        g,
        [
          [0.12, 0.885, z],
          [0.88, 0.885, t],
          [0.885, 0.12, z]
        ],
        T(g, wh),
        1.6
      );
      line(
        g,
        [
          [0.88, 0.885, z],
          [0.12, 0.885, t]
        ],
        T(g, wh),
        1.6
      );
      line(
        g,
        [
          [0.885, 0.88, z],
          [0.885, 0.12, t]
        ],
        T(g, wh, 0.8),
        1.6
      );
    }
    poly(
      g,
      [
        [0.12, 0.88, h],
        [0.88, 0.88, h],
        [0.88, 0.12, h + 18],
        [0.12, 0.12, h + 18]
      ],
      T(g, snow(g, q), 1.1)
    );
    poly(
      g,
      [
        [0.88, 0.88, h],
        [0.88, 0.12, h],
        [0.88, 0.12, h + 18]
      ],
      T(g, gl, 0.7)
    );
  } else if (a === 1) {
    /* a rounded tower that swells and narrows */
    const K = Math.max(4, Math.round(h / 24));
    for (let k = 0; k < K; k++) {
      const r = z => 0.28 + 0.15 * Math.sin(0.5 + z * 2.3),
        p = k / K,
        s = (k + 1) / K;
      cyl(g, 0.5, 0.5, r(p), 6 + p * (h - 6), 6 + s * (h - 6), k % 3 === 2 ? wh : gl, { r1: r(s), fh: 6, glass: q, lit: 0.55, top: wh });
    }
    dome(g, 0.5, 0.5, 0.28 + 0.15 * Math.sin(2.8), h, l > 4 ? 26 : 12, q);
  } else {
    /* white fins over glass, with a mast */
    box(g, 0.14, 0.14, 0.86, 0.86, 6, h, gl);
    wins(g, 0.14, 0.14, 0.86, 0.86, 7, h, 6, 4, q, o);
    for (let j = 0; j < 5; j++) {
      const e = 0.12 + j * 0.18;
      box(g, e, 0.86, e + 0.035, 0.92, 6, h + 6 + (j % 2) * 5, wh);
      box(g, 0.86, e, 0.92, e + 0.035, 6, h + 6 + (j % 2) * 5, wh);
    }
    box(g, 0.14, 0.14, 0.86, 0.86, h, h + 3, wh);
    if (l > 3) box(g, 0.49, 0.49, 0.51, 0.51, h + 3, h + 34, '#eef2f2');
  }
  if (l > 4) beacon(g, h + 34);
}
function leafy(g, l, a, v, shop) {
  const c = LEAFY[v],
    gl = ['#6fb7a8', '#7fb3c9', '#8fb58a', '#a59acb'][v],
    wood = '#b98a5e',
    green = g.w ? '#f4faff' : '#6fae52',
    glow = ['#7dffb0', '#7fe3ff', '#ffe28a', '#ff9ed2'][v],
    o = { w: 0.7, h: 0.62, lit: 0.6 };
  if (l < 3) {
    const h = l === 1 ? 10 : 21;
    shade(g, 0.12, 0.12, 0.88, 0.88, h);
    if (a === 0) {
      cyl(g, 0.46, 0.46, 0.34, 0, h, wood, { fh: 8, glass: gl, lit: 0.7 });
      dome(g, 0.46, 0.46, 0.36, h, 7, green);
    } else {
      box(g, 0.12, 0.14, 0.86, 0.74, 0, h, c);
      wins(g, 0.12, 0.14, 0.86, 0.74, 1, h, 8, 3, gl, o);
      if (a === 1) gable(g, 0.08, 0.1, 0.9, 0.78, h, 8, green, wood, 1);
      else box(g, 0.1, 0.12, 0.88, 0.76, h, h + 2, green);
    }
    roofTree(g, 0.86, 0.88, 0, v, 0.6);
    if (shop)
      line(
        g,
        [
          [0.12, 0.8, 8],
          [0.88, 0.8, 8],
          [0.88, 0.14, 8]
        ],
        g.n ? glow : T(g, wood),
        1.6
      );
    return;
  }
  const h = [0, 0, 0, 46, 96, 170, 262][l] + v * 6,
    K = Math.max(3, Math.round(h / (l > 4 ? 30 : 20))),
    fz = h / K;
  shade(g, 0.08, 0.08, 0.92, 0.92, h);
  for (let k = 0; k < K; k++) {
    const z = k * fz,
      p = k / K;
    if (a === 1) {
      const r = 0.42 - p * 0.13;
      cyl(g, 0.5, 0.5, r, z, z + fz - 3, c, { fh: 6.4, glass: gl, lit: 0.6 });
      cyl(g, 0.5, 0.5, r + 0.05, z + fz - 3, z + fz, '#f6f8f4', { top: green });
      if (k % 2) roofTree(g, 0.5 + r * 0.8, 0.5 + r * 0.55, z + fz, k, 0.42);
    } else {
      const s = a === 0 ? (k % 2) * 0.07 : p * 0.13,
        i = 0.09 + s,
        e = a === 0 ? 0.98 - (0.07 - s) - 0.07 : 0.91 - s;
      box(g, i, i, e, e, z, z + fz - 3, shop ? gl : c);
      wins(g, i, i, e, e, z + 1, z + fz - 3, 6.4, 4, shop ? mix(gl, '#ffffff', 0.5) : gl, o);
      box(g, i - 0.03, i - 0.03, e + 0.03, e + 0.03, z + fz - 3, z + fz, '#f6f8f4', green);
      if (k < K - 1 || a) roofTree(g, i + 0.14, e - 0.02, z + fz - 1, k + v, 0.42);
    }
    if (g.n && k % 2)
      line(
        g,
        a === 1
          ? [
              [0.1, 0.72, z],
              [0.72, 0.72 + 0.1, z],
              [0.8, 0.2, z]
            ]
          : [
              [0.08, 0.92, z],
              [0.92, 0.92, z],
              [0.92, 0.08, z]
            ],
        glow,
        1.1
      );
  }
  if (a === 0) for (const u of [0.35, 0.65]) roofTree(g, u, 0.55, h, v + ((u * 10) | 0), 0.7);
  else cyl(g, 0.5, 0.5, 0.12, h, h + 10, '#dfe9e6', { r1: 0.02 });
  if (l > 4) beacon(g, h + 12);
}
