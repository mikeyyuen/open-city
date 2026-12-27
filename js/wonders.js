/* Great works. One goes up at a time, over years, and stays in scaffolding until it is done. */
/* kind, era, population, cost, years to build, by the water, what the start is called, what is said at the end */
const WON = [
  [80, 2, 7000, 4000, 4, 0, 'a great exhibition palace of iron and glass', 'The Exhibition Palace opens, and half the region comes to look.'],
  [81, 2, 11000, 6000, 5, 1, 'a colossus to stand over the water', 'The Colossus is unveiled, torch and all.'],
  [
    82,
    3,
    26000,
    11000,
    4,
    0,
    'an iron tower taller than anything before it',
    'The Iron Tower is finished. Some say it is ugly. They still queue for the lift.'
  ],
  [83, 4, 72000, 30000, 6, 1, 'an opera house with a roof like sails', 'The Sail Opera opens, late and over budget and worth it.'],
  [84, 4, 90000, 42000, 5, 0, 'a stadium under the widest dome in the world', 'The Great Dome holds its first final.'],
  [85, 5, 135000, 80000, 4, 0, 'a sphere covered in light', 'The Lantern lights up. You can see it from the hills.'],
  [86, 5, 165000, 100000, 6, 0, 'a stepped mountain of gardens', 'The Hanging Gardens open their terraces.'],
  [87, 6, 200000, 220000, 8, 0, 'an arcology: a whole town in one building', 'The Arcology is complete, and 20,000 people move in.'],
  [88, 6, 230000, 150000, 5, 0, 'a cloud terminal for the airships', 'The Cloud Terminal takes its first airship.'],
  [93, 7, 265000, 200000, 5, 0, 'a meeting place for every city on the map', 'The Assembly of Cities holds its first session.'],
  [92, 7, 310000, 260000, 6, 0, 'a sealed copy of the garden planned for Mars', 'The Mars Garden is sealed, green and breathing by itself.'],
  [89, 8, 400000, 420000, 6, 0, 'a dish to catch sunlight beamed from orbit', 'The Star Beam comes on. Night shifts will never be the same.'],
  [91, 8, 470000, 700000, 10, 0, 'the anchor of a ring around the world', 'The Orbital Ring is joined. There is a new line across the sky.'],
  [90, 9, 720000, 900000, 10, 0, 'a yard to build ships for other stars', 'The Starship Yard lays its first keel.']
];
const HOUSE = { 87: 20000 };
const STARS = 'Wren’s Star|Lantern|The Ploughman|Far Hallow|Greywater|Bright Annie|The Kettle|Morrow'.split('|');
const kindSites = k => sites[k].length;
/* the middle tile of a 3x3 plot carries the sprite, and the front tile of a 2x2 one */
function raise(k, sea) {
  const s = KIND[k].size;
  const want = (x, y, d, v) =>
    d > 34 || zone[id(x, y)] || (sea && wdNear(x, y) < 2) ? null : (sea ? 1 : 0) + (s > 2 ? -Math.abs(d - 13) * 0.05 : -d * 0.05) + v * 0.4;
  return s === 1 ? landmark(k) : block(s, s, want, k);
}
function wipBuild() {
  wip.clear();
  for (const w of S.won) if (S.t < w.t + w.d) wip.set(w.i, clamp((S.t - w.t) / w.d, 0, 0.99));
}
function wonders() {
  if (wip.size || S.pop < 5000) return;
  const w = WON.find(w => w[1] <= S.era && w[2] <= S.pop && !S.won.some(q => q.k === w[0]) && (S.wonNo?.[w[0]] || 0) < S.t);
  const cheap = law('wonders') ? 0.75 : 1;
  /* paid for by public subscription, so a great work never empties the treasury */
  S.fund = Math.min((S.fund || 0) + S.pop * 0.1, 1.5e6);
  if (!w || S.fund < w[3] * cheap || R() > 0.6) return;
  const q = raise(w[0], w[5]);
  if (!q) return void ((S.wonNo ??= {})[w[0]] = S.t + 60);
  S.fund -= w[3] * cheap;
  S.won.push({ k: w[0], i: q - 1, t: S.t, d: Math.round(w[4] * 12 * (knows('robots') ? 0.7 : 1) * (law('wonders') ? 0.8 : 1)) });
  wipBuild();
  say(`Work starts on ${w[6]}.`, (q - 1) % N, ((q - 1) / N) | 0);
}
/* twice a year: scaffolding climbs, and finished works open */
function progress() {
  /* a great work that is no longer standing (older cities lost some under bridges) may be built again */
  const n = S.won.length;
  S.won = S.won.filter(w => S.type[w.i] === MARK && S.vr[w.i] === w.k);
  if (S.won.length !== n) wipBuild();
  for (const [i, was] of [...wip]) {
    const w = S.won.find(q => q.i === i),
      p = (S.t - w.t) / w.d,
      x = i % N,
      y = (i / N) | 0;
    if (S.type[i] !== MARK || S.vr[i] !== w.k) {
      wip.delete(i);
      S.won.splice(S.won.indexOf(w), 1);
      continue;
    }
    if (p >= 1) {
      wip.delete(i);
      say(WON.find(q => q[0] === w.k)[7], x, y);
      party();
    } else wip.set(i, p);
    if (((p * 8) | 0) !== ((was * 8) | 0)) dirty(x, y, 0);
  }
  if (S.era >= 7) beyond();
}
/* the city's life off the planet */
function beyond() {
  const O = (S.off ??= { moon: 0, mars: 0, green: 0, ships: 0, next: 0 });
  if (S.pads.length && O.moon < 60000) {
    if (!O.moon) say(`The first families from ${S.name} settle on the Moon.`);
    O.moon = Math.round(O.moon * 1.02 + 40);
  }
  if (kindSites(92) || knows('mars')) {
    if (!O.mars) say(`A colony ship from ${S.name} lands on Mars.`);
    O.mars = Math.round(Math.min(2e6, O.mars * (1.012 + O.green * 0.01) + 60));
    const g = O.green;
    O.green = Math.min(1, O.green + (knows('mars') ? 0.0016 : 0.0004));
    for (const [v, t] of [
      [0.1, 'Clouds are seen over Mars for the first time.'],
      [0.3, 'Open water stays liquid on Mars through a whole summer.'],
      [0.6, 'Forests on Mars are now visible from here with a good telescope.'],
      [1, 'People walk on Mars without masks. The long work is done.']
    ])
      if (g < v && O.green >= v) say(t);
  }
  if (kindSites(90)) {
    const i = sites[90][0];
    if (!O.next) O.next = S.t + 240;
    if (S.t >= O.next) {
      O.next = S.t + 360;
      O.ships++;
      if (!booting && !calm) rockets.push({ i, t: 0, z: 0, fl: 0, big: 1, star: 1 });
      say(`A starship leaves for ${STARS[(O.ships - 1) % STARS.length]} with 5,000 people aboard. It will not be back.`, i % N, (i / N) | 0);
    }
  }
}
/* scaffolding: the finished picture cut off at the height reached so far, with poles and a crane */
function site(g, k, p) {
  const s = KIND[k].size,
    a = s > 1 ? -1 : 0,
    H = KIND[k].h,
    z = 6 + (H - 6) * p,
    c = g.c;
  pad(g, a + 0.03, a + 0.03, a + s - 0.03, a + s - 0.03, g.w ? '#d5d2c8' : '#b9a27c');
  c.save();
  c.beginPath();
  c.rect(-200, g.oy + HH - z, 600, H + 200);
  c.clip();
  KIND[k].art(g, k);
  c.restore();
  c.strokeStyle = T(g, '#c98f35');
  c.lineWidth = 0.9;
  c.beginPath();
  const P = (u, v, h) => [g.ox + (u - v) * HW, g.oy + (u + v) * HH - h],
    hi = z + 8,
    u0 = a + 0.08,
    u1 = a + s - 0.08;
  for (let q = 0; q <= s * 3; q++) {
    const e = u0 + ((u1 - u0) * q) / (s * 3);
    c.moveTo(...P(e, u1, 0));
    c.lineTo(...P(e, u1, hi));
    c.moveTo(...P(u1, e, 0));
    c.lineTo(...P(u1, e, hi));
  }
  for (let h = 9; h < hi; h += 9) {
    c.moveTo(...P(u0, u1, h));
    c.lineTo(...P(u1, u1, h));
    c.lineTo(...P(u1, u0, h));
  }
  c.stroke();
  const [x, y] = P(a + 0.3, a + 0.3, 0),
    top = y - Math.min(H, z + 34);
  c.strokeStyle = T(g, '#ffb000');
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, top);
  c.moveTo(x - 12, top + 3);
  c.lineTo(x + 34, top + 3);
  c.moveTo(x + 26, top + 3);
  c.lineTo(x + 26, top + 18);
  c.stroke();
}

/* ---------- the works themselves ---------- */
const line = (g, pts, col, w = 1) => {
  const c = g.c;
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  pts.forEach(([u, v, z], k) => {
    const x = g.ox + (u - v) * HW,
      y = g.oy + (u + v) * HH - z;
    k ? c.lineTo(x, y) : c.moveTo(x, y);
  });
  c.stroke();
};
kind(80, {
  n: 'Exhibition Palace',
  h: 84,
  size: 2,
  note: 'Iron, glass and forty thousand things to look at.',
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, g.w ? '#e4eeee' : '#8fc46c');
    const gl = g.n ? '#f0cf86' : '#a9dbe6',
      hall = (u0, v0, u1, v1, z, r, along) => {
        box(g, u0, v0, u1, v1, 0, z, gl);
        wins(g, u0, v0, u1, v1, 1, z, z / 2, along ? 12 : 6, g.n ? '#ffe3a0' : '#d7f0f5', { w: 0.8, h: 0.8, lit: 0.9 });
        const K = 7,
          m = along ? (v0 + v1) / 2 : (u0 + u1) / 2,
          w = along ? (v1 - v0) / 2 : (u1 - u0) / 2,
          end = [];
        for (let k = 0; k < K; k++) {
          const a = (Math.PI * k) / K,
            b = (Math.PI * (k + 1)) / K,
            p = m - w * Math.cos(a),
            q = m - w * Math.cos(b),
            za = z + r * Math.sin(a),
            zb = z + r * Math.sin(b),
            col = T(g, snow(g, gl), 1.12 - k * 0.05);
          poly(
            g,
            along
              ? [
                  [u0, p, za],
                  [u1, p, za],
                  [u1, q, zb],
                  [u0, q, zb]
                ]
              : [
                  [p, v0, za],
                  [p, v1, za],
                  [q, v1, zb],
                  [q, v0, zb]
                ],
            g.n ? mix('#8a7a4c', gl, 0.4 + k * 0.08) : col
          );
        }
        for (let k = 0; k <= K; k++) {
          const a = (Math.PI * k) / K,
            p = m + w * Math.cos(a),
            h = z + r * Math.sin(a);
          end.push(along ? [u1, p, h] : [p, v1, h]);
        }
        poly(g, end, g.n ? '#ffe9b8' : T(g, '#7fb9c6'));
      };
    shade(g, -0.85, -0.4, 0.85, 0.4, 30);
    hall(-0.85, -0.38, 0.85, 0.38, 16, 14, 1);
    hall(-0.32, -0.7, 0.32, 0.72, 24, 20, 0);
    for (const u of [-0.6, 0.6]) tree(g, u, 0.78, 1, 0.8);
    flag(g, 0, 0.7, 44, 14, '#e0483a');
  }
});
kind(81, {
  n: 'The Colossus',
  h: 96,
  note: 'You can climb to the torch, if your knees are up to it.',
  art(g) {
    shade(g, 0.3, 0.3, 0.7, 0.7, 50);
    box(g, 0.1, 0.1, 0.9, 0.9, 0, 5, '#cfc6b2');
    box(g, 0.24, 0.24, 0.76, 0.76, 5, 26, '#d9cfb9');
    box(g, 0.2, 0.2, 0.8, 0.8, 26, 29, '#efe6d2');
    const c = g.c,
      x = g.ox,
      y = g.oy + HH - 29,
      col = T(g, '#5fa88f'),
      dk = T(g, '#3f7f6c');
    c.fillStyle = dk;
    c.beginPath();
    c.moveTo(x - 7, y);
    c.lineTo(x - 5, y - 30);
    c.lineTo(x + 5, y - 30);
    c.lineTo(x + 8, y);
    c.fill();
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - 7, y);
    c.lineTo(x - 5, y - 30);
    c.lineTo(x + 1, y - 30);
    c.lineTo(x + 1, y);
    c.fill();
    c.fillRect(x - 6, y - 36, 11, 8);
    c.beginPath();
    c.arc(x, y - 40, 4, 0, 7);
    c.fill();
    c.strokeStyle = col;
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(x + 4, y - 34);
    c.lineTo(x + 9, y - 52);
    c.stroke();
    c.lineWidth = 1;
    for (let k = -2; k < 3; k++) {
      c.beginPath();
      c.moveTo(x, y - 41);
      c.lineTo(x + k * 3.4, y - 49 + Math.abs(k));
      c.stroke();
    }
    c.fillStyle = g.n ? '#ffe28a' : '#ffd21f';
    c.beginPath();
    c.ellipse(x + 9.5, y - 57, 3, 5, 0, 0, 7);
    c.fill();
  }
});
kind(82, {
  n: 'The Iron Tower',
  h: 200,
  size: 2,
  note: 'Built for one summer, and kept.',
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, g.w ? '#e4eeee' : '#b9cf92');
    pad(g, -0.12, -0.97, 0.12, 0.97, '#e6dcc4');
    pad(g, -0.97, -0.12, 0.97, 0.12, '#e6dcc4');
    shade(g, -0.6, -0.6, 0.6, 0.6, 40);
    const L = [
        [0.72, 0],
        [0.42, 34],
        [0.24, 74],
        [0.1, 140],
        [0.03, 186]
      ],
      dk = T(g, '#6b4a36'),
      lt = T(g, '#9a6f50');
    for (const [a, b, col] of [
      [-1, -1, dk],
      [1, -1, dk],
      [-1, 1, lt],
      [1, 1, lt]
    ])
      for (const o of [0, 0.07])
        line(
          g,
          L.map(([w, z]) => [a * w * (1 - o), b * w * (1 - o), z]),
          col,
          2.2
        );
    for (let k = 0; k < 4; k++) {
      const [w0, z0] = L[k],
        [w1, z1] = L[k + 1],
        n = k < 2 ? 3 : 5;
      for (let j = 0; j < n; j++) {
        const p = j / n,
          q = (j + 1) / n,
          a = w0 + (w1 - w0) * p,
          b = w0 + (w1 - w0) * q,
          z = z0 + (z1 - z0) * p,
          t = z0 + (z1 - z0) * q;
        if (k === 0 && j < 1) continue;
        line(
          g,
          [
            [-a, a, z],
            [b, b, t],
            [-b, b, t],
            [a, a, z]
          ],
          lt,
          0.8
        );
        line(
          g,
          [
            [a, -a, z],
            [b, b, t],
            [b, -b, t],
            [a, a, z]
          ],
          dk,
          0.8
        );
      }
    }
    for (const [w, z] of [
      [0.46, 34],
      [0.28, 74],
      [0.1, 150]
    ])
      box(g, -w, -w, w, w, z, z + 4, g.n ? '#ffd98a' : '#8a6248');
    line(
      g,
      [
        [0, 0, 184],
        [0, 0, 200]
      ],
      lt,
      1.2
    );
    beacon({ ...g, oy: g.oy - HH }, 198);
  }
});
kind(83, {
  n: 'The Sail Opera',
  h: 72,
  size: 2,
  note: 'Fourteen years of arguments and one perfect roof.',
  art(g) {
    box(g, -0.95, -0.95, 0.95, 0.95, 0, 5, '#d9c9b4');
    box(g, -0.8, -0.75, 0.8, 0.75, 5, 9, '#c9a98c');
    const c = g.c,
      sail = (u, v, w, h) => {
        const x = g.ox + (u - v) * HW,
          y = g.oy + (u + v) * HH - 9;
        c.fillStyle = T(g, '#d3dce0');
        c.beginPath();
        c.moveTo(x - w * 0.2, y + 4);
        c.quadraticCurveTo(x + w * 0.9, y - h * 0.5, x + w * 0.5, y - h);
        c.quadraticCurveTo(x + w * 1.3, y - h * 0.2, x + w, y + 1);
        c.fill();
        c.fillStyle = g.n ? '#fff0c8' : '#ffffff';
        c.beginPath();
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x - w * 0.4, y - h * 0.8, x + w * 0.5, y - h);
        c.quadraticCurveTo(x + w * 0.8, y - h * 0.3, x - w * 0.2, y + 4);
        c.fill();
      };
    for (const [v, m] of [
      [-0.42, 0.9],
      [0.38, 1]
    ])
      for (let k = 0; k < 3; k++) sail(-0.5 + k * 0.42, v, 15 * m * (1 - k * 0.12), 42 * m * (1 - k * 0.2));
  }
});
kind(84, {
  n: 'The Great Dome',
  h: 86,
  size: 3,
  note: 'Seats ninety thousand, all of them dry.',
  art(g) {
    pad(g, -0.98, -0.98, 1.98, 1.98, g.w ? '#dfe4e4' : '#d6cfbf');
    shade(g, -0.7, -0.7, 1.7, 1.7, 30);
    cyl(g, 0.5, 0.5, 1.32, 0, 20, '#eef0ec', { fh: 10, glass: '#3f93b5', lit: 0.9 });
    cyl(g, 0.5, 0.5, 1.36, 20, 24, '#e0483a');
    dome(g, 0.5, 0.5, 1.26, 24, 42, g.n ? '#ffe3b0' : '#f6f8f8');
    const c = g.c,
      x = g.ox,
      y = g.oy + HH - 24,
      w = 1.26 * HW * 1.414;
    c.strokeStyle = g.n ? '#c9a45a' : T(g, '#b9c4c8');
    c.lineWidth = 0.9;
    for (const q of [0.3, 0.62, 0.88]) {
      c.beginPath();
      c.ellipse(x, y, w * q, 42, 0, Math.PI, 0);
      c.stroke();
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283;
      flag(g, 0.5 + 1.42 * Math.cos(a), 0.5 + 1.42 * Math.sin(a), 0, 20, ['#e0483a', '#2f5fa8', '#ffd21f'][k % 3]);
    }
  }
});
kind(85, {
  n: 'The Lantern',
  h: 100,
  size: 2,
  note: 'Every panel is a lamp. It shows something new each night.',
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, '#c9cfd2');
    shade(g, -0.6, -0.6, 0.6, 0.6, 40);
    cyl(g, 0, 0, 0.6, 0, 7, '#39434a');
    const c = g.c,
      x = g.ox,
      y = g.oy - 46,
      r = 38,
      q = c.createRadialGradient(x - 12, y - 14, 4, x, y, r);
    const col = g.n
      ? [
          ['#fff2a8', '#ff7ab8', '#5a3fd0'],
          ['#c8fff0', '#38b6ff', '#1b3fa0'],
          ['#ffe0a0', '#ff7a3c', '#a01f5a'],
          ['#e8ffd0', '#4fd07a', '#0f6a6a']
        ][g.s]
      : ['#dbe6ec', '#8fa6b6', '#41566a'];
    q.addColorStop(0, col[0]);
    q.addColorStop(0.55, col[1]);
    q.addColorStop(1, col[2]);
    c.fillStyle = q;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.strokeStyle = g.n ? '#ffffff40' : '#ffffff38';
    c.lineWidth = 0.7;
    for (let k = 1; k < 6; k++) {
      c.beginPath();
      c.ellipse(x, y, (r * k) / 6, r, 0, 0, 7);
      c.stroke();
      const h = r * Math.cos((k * Math.PI) / 6),
        w = r * Math.sin((k * Math.PI) / 6);
      c.beginPath();
      c.ellipse(x, y + h, w, w * 0.22, 0, 0, Math.PI);
      c.stroke();
    }
  }
});
kind(86, {
  n: 'The Hanging Gardens',
  h: 100,
  size: 3,
  note: 'Seven terraces, watered by its own rain tanks.',
  art(g) {
    pad(g, -0.98, -0.98, 1.98, 1.98, g.w ? '#e4eeee' : '#9ccc74');
    shade(g, -0.85, -0.85, 1.85, 1.85, 40);
    for (let k = 0; k < 6; k++) {
      const a = -0.85 + k * 0.22,
        b = 1.85 - k * 0.22,
        z = k * 13;
      box(g, a, a, b, b, z, z + 13, k % 2 ? '#e6cfa8' : '#d9bb8e', g.w ? '#f4faff' : '#6fae52');
      wins(g, a, a, b, b, z + 1, z + 12, 11, Math.max(3, 9 - k), '#7a5a3c', { w: 0.45, h: 0.62, lit: 0.8 });
      const n = 8 - k;
      for (let j = 0; j < n; j++) {
        const e = a + 0.12 + ((b - a - 0.24) * j) / (n - 1 || 1);
        tree({ ...g, oy: g.oy - z - 13 }, e, b - 0.09, j + k, 0.55);
        if (j < n - 1) tree({ ...g, oy: g.oy - z - 13 }, b - 0.09, e, j + k + 1, 0.55);
      }
    }
    poly(
      g,
      [
        [0.4, 1.86, 0],
        [0.6, 1.86, 0],
        [0.6, 0.75, 78],
        [0.4, 0.75, 78]
      ],
      T(g, g.w ? '#dcebf0' : '#6fd0e0')
    );
  }
});
kind(87, {
  n: 'The Arcology',
  h: 330,
  size: 3,
  note: 'Home to 20,000 people, with its own school, farm and weather.',
  art(g) {
    pad(g, -0.98, -0.98, 1.98, 1.98, g.w ? '#e4eeee' : '#a9cf86');
    shade(g, -0.8, -0.8, 1.8, 1.8, 60);
    const K = 9,
      gl = '#3f8f9a',
      q = '#bfeef0';
    for (let k = 0; k < K; k++) {
      const r = 1.3 * Math.cos((k / K) * 1.25),
        z = k * 34,
        col = k % 3 === 2 ? '#e8f2ee' : gl;
      cyl(g, 0.5, 0.5, r, z, z + 26, col, { fh: 6.4, glass: q, lit: 0.6, top: '#f0f4f0' });
      cyl(g, 0.5, 0.5, r + 0.05, z + 26, z + 29, '#f6f8f4', { top: g.w ? '#f4faff' : '#6fae52' });
      for (let j = 0; j < 7; j++) {
        const a = -0.6 + (j / 6) * 2.75;
        tree({ ...g, oy: g.oy - z - 29 }, 0.5 + r * 0.93 * Math.cos(a), 0.5 + r * 0.93 * Math.sin(a), j + k, 0.6);
      }
    }
    cyl(g, 0.5, 0.5, 0.12, K * 34 - 4, K * 34 + 14, '#eef2f2', { r1: 0.03 });
    beacon({ ...g, oy: g.oy }, K * 34 + 20);
  }
});
kind(88, {
  n: 'The Cloud Terminal',
  h: 190,
  size: 2,
  note: 'Airships tie up at the top. Hold on to your hat.',
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, '#cfd6d8');
    shade(g, -0.4, -0.4, 0.4, 0.4, 50);
    cyl(g, 0, 0, 0.7, 0, 9, '#eef2f2', { fh: 8, glass: '#48a89c', lit: 1 });
    cyl(g, 0, 0, 0.3, 9, 130, '#e3e9ea', { r1: 0.18 });
    for (const z of [50, 90]) cyl(g, 0, 0, 0.32, z, z + 5, '#e0483a');
    cyl(g, 0, 0, 0.3, 128, 138, '#cfd8da', { r1: 0.8 });
    cyl(g, 0, 0, 0.8, 138, 148, '#f6f8f8', { fh: 9, glass: '#3f93b5', lit: 1 });
    cyl(g, 0, 0, 0.12, 148, 176, '#e3e9ea');
    for (const [a, col] of [
      [-1, '#f3c44f'],
      [1, '#7fc3b4']
    ]) {
      const c = g.c,
        x = g.ox + a * 30,
        y = g.oy - 158 + a * 6;
      c.fillStyle = T(g, col, 0.85);
      c.beginPath();
      c.ellipse(x, y, 24, 9, 0, 0, 7);
      c.fill();
      c.fillStyle = T(g, col, 1.1);
      c.beginPath();
      c.ellipse(x - 2, y - 2, 20, 6, 0, 0, 7);
      c.fill();
      c.fillStyle = T(g, '#39434a');
      c.fillRect(x - 6, y + 8, 12, 3);
    }
  }
});
kind(89, {
  n: 'The Star Beam',
  h: 80,
  size: 2,
  note: 'Turns sunlight from orbit into power for 900,000 people.',
  near: 2,
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, '#b9c2c6');
    cyl(g, 0, 0, 0.3, 0, 22, '#8b979b');
    const c = g.c,
      x = g.ox,
      y = g.oy - 34;
    c.fillStyle = T(g, '#9fb0b8');
    c.beginPath();
    c.ellipse(x, y + 5, 42, 20, 0, 0, 7);
    c.fill();
    c.fillStyle = g.n ? '#fff0b0' : T(g, '#f6f8f8');
    c.beginPath();
    c.ellipse(x, y, 42, 18, 0, 0, 7);
    c.fill();
    c.strokeStyle = g.n ? '#ffb84a' : T(g, '#c3cdd2');
    c.lineWidth = 1;
    for (const q of [0.75, 0.5, 0.25]) {
      c.beginPath();
      c.ellipse(x, y, 42 * q, 18 * q, 0, 0, 7);
      c.stroke();
    }
    for (const a of [-26, 26, 0]) {
      c.beginPath();
      c.moveTo(x + a, y + (a ? 2 : 16));
      c.lineTo(x, y - 30);
      c.stroke();
    }
    c.fillStyle = '#ffd21f';
    c.beginPath();
    c.arc(x, y - 30, 3.4, 0, 7);
    c.fill();
  }
});
kind(90, {
  n: 'The Starship Yard',
  h: 190,
  size: 3,
  note: 'Each ship takes a generation to build and carries 5,000 people.',
  art(g) {
    pad(g, -0.98, -0.98, 1.98, 1.98, '#aeb8bc');
    shade(g, -0.6, -0.6, 1.6, 1.6, 60);
    disc(g, 0.5, 0.5, 1.2, 0.6, '#59656b', 1);
    for (const [u, v] of [
      [-0.4, -0.4],
      [1.3, -0.4],
      [-0.4, 1.3]
    ]) {
      box(g, u, v, u + 0.22, v + 0.22, 0, 160, '#d8483a');
      for (let z = 12; z < 160; z += 18) box(g, u - 0.03, v - 0.03, u + 0.25, v + 0.25, z, z + 2, '#f6f4ec');
    }
    cyl(g, 0.5, 0.5, 0.62, 4, 30, '#8fa0a8', { r1: 0.46 });
    cyl(g, 0.5, 0.5, 0.46, 30, 120, '#f2f5f5', { fh: 9, glass: '#3f93b5', lit: 0.8 });
    for (const z of [44, 80]) cyl(g, 0.5, 0.5, 0.6, z, z + 8, '#dfe6ea', { top: '#f6f8f8' });
    cyl(g, 0.5, 0.5, 0.46, 120, 172, '#f2f5f5', { r1: 0.04 });
    box(g, 1.2, 1.2, 1.7, 1.75, 0, 12, '#eef2f2');
    wins(g, 1.2, 1.2, 1.7, 1.75, 1, 12, 5.5, 4, '#48a89c', { lit: 1 });
  }
});
kind(91, {
  n: 'The Ring Anchor',
  h: 130,
  size: 3,
  note: 'Holds one end of the ring that circles the world.',
  art(g) {
    pad(g, -0.98, -0.98, 1.98, 1.98, '#c3ccd0');
    shade(g, -0.8, -0.8, 1.8, 1.8, 40);
    cyl(g, 0.5, 0.5, 1.3, 0, 12, '#dfe6ea', { fh: 11, glass: '#7fd9e8', lit: 1 });
    cyl(g, 0.5, 0.5, 0.95, 12, 34, '#eef2f2', { r1: 0.6, fh: 11, glass: '#7fd9e8', lit: 1 });
    cyl(g, 0.5, 0.5, 0.6, 34, 60, '#cfd8dc', { r1: 0.36 });
    cyl(g, 0.5, 0.5, 0.36, 60, 118, '#eef2f2', { r1: 0.16 });
    disc(g, 0.5, 0.5, 0.2, 118, g.n ? '#bff6ff' : '#7fe3f2', 1);
    for (const [u, v] of [
      [-0.6, 0.5],
      [0.5, 1.6],
      [1.6, 0.5]
    ]) {
      cyl(g, u, v, 0.18, 0, 30, '#e0483a', { r1: 0.1 });
      line(
        g,
        [
          [u, v, 30],
          [0.5, 0.5, 100]
        ],
        T(g, '#59656b'),
        1.2
      );
    }
  }
});
kind(92, {
  n: 'The Mars Garden',
  h: 70,
  size: 2,
  note: 'Red soil, thin air and very stubborn moss.',
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, '#cfd6d8');
    shade(g, -0.7, -0.7, 0.7, 0.7, 24);
    cyl(g, 0, 0, 0.92, 0, 6, '#eef2f2');
    disc(g, 0, 0, 0.84, 6, '#b5542f', 1);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        r = 0.2 + (j % 3) * 0.2;
      blob({ ...g, w: 0 }, r * Math.cos(a), r * Math.sin(a), 8, 4 + (j % 3), ['#4f9a48', '#8fb34a', '#c9704a'][j % 3]);
    }
    const c = g.c,
      x = g.ox,
      y = g.oy - 6,
      w = 0.86 * HW * 1.414;
    c.fillStyle = g.n ? 'rgba(255,190,150,.4)' : 'rgba(235,250,255,.42)';
    c.beginPath();
    c.ellipse(x, y, w, 46, 0, Math.PI, 0);
    c.ellipse(x, y, w, w / 2, 0, 0, Math.PI);
    c.fill();
    c.strokeStyle = g.n ? '#ffd0b0' : '#ffffff';
    c.lineWidth = 0.9;
    for (const q of [0.35, 0.7, 1]) {
      c.beginPath();
      c.ellipse(x, y, w * q, 46, 0, Math.PI, 0);
      c.stroke();
    }
  }
});
kind(93, {
  n: 'The Assembly of Cities',
  h: 110,
  size: 2,
  note: 'Every city on the map has a seat here, and all of them talk.',
  art(g) {
    pad(g, -0.97, -0.97, 0.97, 0.97, g.w ? '#e4eeee' : '#a9cf86');
    shade(g, -0.7, -0.7, 0.7, 0.7, 40);
    box(g, -0.75, -0.75, -0.3, 0.7, 0, 84, '#dfeef2');
    wins(g, -0.75, -0.75, -0.3, 0.7, 2, 84, 5.6, 8, '#3f93b5', { w: 0.8, h: 0.7, lit: 0.6 });
    box(g, -0.77, -0.77, -0.28, 0.72, 84, 87, '#ffffff');
    cyl(g, 0.3, -0.15, 0.5, 0, 14, '#f4f6f5', { fh: 13, glass: '#3f93b5', lit: 1, r1: 0.56 });
    dome(g, 0.3, -0.15, 0.5, 14, 14, '#c9a53c');
    for (let k = 0; k < 6; k++) flag(g, -0.1 + k * 0.17, 0.82, 0, 18, ['#e0483a', '#2f5fa8', '#ffd21f', '#3f9a78', '#ffffff', '#8a5cc2'][k]);
  }
});
/* the ring itself: a thin bright arc over everything, once it is joined */
function skyRing() {
  if (!sites[91] || !sites[91].length) return;
  const g = X.createLinearGradient(0, 0, W, 0),
    a = night > 0.5 ? 0.85 : 0.5;
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.3, `rgba(255,255,255,${a})`);
  g.addColorStop(0.7, `rgba(200,240,255,${a})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  X.strokeStyle = g;
  X.lineWidth = 2.4;
  X.beginPath();
  X.ellipse(W * 0.5, H * 0.62, W * 0.95, H * 0.34, -0.12, Math.PI * 1.02, Math.PI * 1.98);
  X.stroke();
  if (night > 0.3) {
    X.fillStyle = '#fff';
    for (let k = 0; k < 14; k++) {
      const q = Math.PI * (1.1 + ((k / 14 + now / 90000) % 1) * 0.8),
        u = Math.cos(q) * W * 0.95,
        v = Math.sin(q) * H * 0.34;
      X.fillRect(W * 0.5 + u * 0.993 + v * 0.12, H * 0.62 + v * 0.993 - u * 0.12, 2, 2);
    }
  }
}
TABS_LATER.Works = () => {
  const O = S.off,
    going = S.won.filter(w => wip.has(w.i)),
    done = S.won.filter(w => !wip.has(w.i)),
    row = w =>
      `<div class="place"><div><b>${LM[w.k]}</b><small>${wip.has(w.i) ? pct(wip.get(w.i)) + ' built' : `Finished in year ${(((w.t + w.d) / 12) | 0) + 1}. ${NOTE[w.k]}`}</small></div>${showBtn(w.i % N, (w.i / N) | 0)}</div>`;
  return (
    (going.length ? h3('Going up now') + going.map(row).join('') : '') +
    h3('Great works') +
    (done.length ? done.map(row).join('') : para('None finished yet. The first come once the city has a few thousand people and money to spare.')) +
    (O
      ? h3('Beyond the sky') +
        facts([
          O.moon && ['Living on the Moon', fmt(O.moon)],
          O.mars && ['Living on Mars', fmt(O.mars)],
          O.green && ['Mars turned green', pct(O.green)],
          O.ships && ['Starships sent out', O.ships]
        ])
      : '')
  );
};
