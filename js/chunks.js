/* Ground painting and the baked 16x16-tile layers used at far zoom. */
/* ---------- ground and baked layers, in 16x16 tile chunks ---------- */
const CS = 16,
  NC = N / CS,
  SEA = '#14647a',
  GRASS = ['#8cc45e', '#74b04e', '#b3a24e', '#edf4f4'],
  TOP = 500,
  /* and how much of that a layer needs that has none of the big towers in it */
  TOP1 = 372;
let chunks = [];
function newChunks() {
  for (const k of chunks) drop(k);
  chunks = [];
  for (let cy = 0; cy < NC; cy++)
    for (let cx = 0; cx < NC; cx++) {
      let deep = 1;
      for (let y = 0; y < CS && deep; y++)
        for (let x = 0; x < CS; x++)
          if (wd[id(cx * CS + x, cy * CS + y)] < 6) {
            deep = 0;
            break;
          }
      chunks.push({ cx, cy, deep, X: (cx - cy) * CS * HW, Y: (cx + cy) * CS * HH, todo: new Set(), lay: [0, 0, 0], seen: 0 });
    }
  chunks.sort((a, b) => a.cx + a.cy - b.cx - b.cy);
  chunks.at_ = new Array(NC * NC);
  for (const c of chunks) chunks.at_[c.cy * NC + c.cx] = c;
}
function drop(k) {
  for (let j = 0; j < 3; j++)
    if (k.lay[j]) {
      k.lay[j].c.width = 0;
      k.lay[j] = 0;
    }
  k.todo.clear();
}
function dirty(x, y, r) {
  if (booting) return;
  for (let a = -r; a <= r; a++)
    for (let b = -r; b <= r; b++)
      if (inn(x + a, y + b) && (!a || !b)) {
        const c = chunks.at_[(((y + b) / CS) | 0) * NC + (((x + a) / CS) | 0)];
        c.deep = 0;
        c.todo.add(id(x + a, y + b));
        for (const j of [1, 2]) if (c.lay[j]) c.lay[j].old = 1;
        /* cars are parked in a street by what stands beside it, so the streets round a changed tile change too */
        for (const [u, v] of DIR) {
          const j = inn(x + a + u, y + b + v) ? id(x + a + u, y + b + v) : -1;
          if (j >= 0 && S.road[j] === 1) chunks.at_[(((y + b + v) / CS) | 0) * NC + (((x + a + u) / CS) | 0)].todo.add(j);
          /* and the central reservation of a wide road opens for a street that joins on the far side */
          if (j >= 0 && S.road[j] > 4)
            for (const [p, q] of [[0, 0], ...DIR]) {
              const X1 = x + a + u + p,
                Y1 = y + b + v + q;
              if (inn(X1, Y1) && S.road[id(X1, Y1)] > 4) chunks.at_[((Y1 / CS) | 0) * NC + ((X1 / CS) | 0)].todo.add(id(X1, Y1));
            }
        }
      }
}
function stale() {
  for (const c of chunks) for (const l of c.lay) if (l) l.old = 2;
}
/* layer 0 ground, 1 objects by day, 2 objects by night */
function bake(c, j, q) {
  let pad = 8;
  if (j) {
    pad = TOP1;
    for (let k = 0; k < CS * CS && pad < TOP; k++) if (S.lvl[id(c.cx * CS + (k % CS), c.cy * CS + ((k / CS) | 0))] === LOT) pad = TOP;
  }
  const w = ((CS * 48 + 96) * q) | 0,
    h = ((CS * 24 + pad + 24) * q) | 0;
  let l = c.lay[j];
  if (!l || l.q !== q || l.pad !== pad) {
    if (l) l.c.width = 0;
    l = c.lay[j] = { c: document.createElement('canvas'), q, pad };
    l.c.width = w;
    l.c.height = h;
    l.g = l.c.getContext('2d');
  }
  const g = l.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  g.setTransform(q, 0, 0, q, (CS * HW + 48 - c.X) * q, (pad - c.Y) * q);
  l.old = 0;
  l.t = now;
  const x0 = c.cx * CS,
    y0 = c.cy * CS;
  if (!j) {
    ground(c, g, () => 1);
    c.todo.clear();
    return;
  }
  const n = j === 2;
  l.flat = [];
  let top = c.Y + CS * 24;
  if (n)
    for (let y = 0; y < CS; y++)
      for (let x = 0; x < CS; x++)
        if (S.road[id(x0 + x, y0 + y)] && (x + y) % 2 === 0) {
          const [a, b] = scr(x0 + x + 0.5, y0 + y + 0.5);
          g.drawImage(glow, a - 26, b - 15, 52, 30);
        }
  for (let s = 0; s < 2 * CS - 1; s++)
    for (let x = Math.max(0, s - CS + 1); x <= Math.min(s, CS - 1); x++) {
      const X1 = x0 + x,
        Y1 = y0 + s - x,
        i = id(X1, Y1);
      if (hill[i]) {
        drawHill(g, i, n);
        top = Math.min(top, (X1 + Y1) * HH - 125);
        continue;
      }
      const [a, b] = scr(X1, Y1);
      if (magD[i] || stn[i]) {
        const m = magSprite(i, n, 1);
        g.drawImage(m.c, a - m.ox, b - m.oy, m.w, m.h);
        top = Math.min(top, b - 40);
      }
      if (isFlat(i)) {
        l.flat.push(i);
        if (S.vr[i] !== 23) continue;
      }
      const big = lotAt(i),
        sl = big && lotSlice(big, i);
      if (big && !sl) continue;
      const p = thing(i, n, 1);
      if (!p) continue;
      if (big) {
        const [u, v] = scr(big.x, big.y);
        blitSlice(g, p, sl, u, v);
        /* these pictures are large and rarely shared; now it is on the layer, this one may be the first to go */
        p.seen = Math.min(p.seen, frameN - 90);
        if (v - p.oy < top) top = v - p.oy;
        continue;
      }
      g.drawImage(p.c, a - p.ox, b - p.oy, p.w, p.h);
      if (b - p.oy < top) top = b - p.oy;
      if (S.type[i] === MARK) {
        spin(g, S.vr[i], a, b, 0, i, n);
        top = Math.min(top, b - 90);
      }
    }
  l.top = Math.max(c.Y - pad, top - 2);
}
/* The ground of a chunk, or of the tiles of it that are wanted. All the ground goes down first and then everything
   that lies on it, so that no tile's ground covers the end of its neighbour's road. The tiles along the far edges
   are painted wide: the chunks beyond are drawn later and over this one, and have soft edges that want ground
   under them and not the sea. The near edges are not, or they would lie across the roads of the chunks before. */
function ground(c, g, want) {
  const x0 = c.cx * CS,
    y0 = c.cy * CS,
    /* Each tile's ground laps under the tiles painted after it by about a pixel of the layer, however small the
       layer is: two soft edges that only just meet let the backdrop show through as a faint grid. */
    lap = Math.max(0.02, 0.047 / g.getTransform().a);
  texOn = g.getTransform().a > 0.6;
  for (const part of [1, 2])
    for (let y = 0; y < CS; y++)
      for (let x = 0; x < CS; x++)
        if (want(x0 + x, y0 + y)) paint(id(x0 + x, y0 + y), g, part === 1 ? (x === CS - 1 || y === CS - 1 ? Math.max(0.1, lap) : lap) : 0.02, part);
}
/* One tile of a ground layer painted again, after something on it has changed. What shows on a tile is not all
   its own: roads reach in from next door, a bridge's shadow or a parked car's roof lies across the edge. So a box
   of whole pixels round the tile is wiped, and every tile that could show in it is painted afresh, in the same
   order as when the layer was made. Inside the box the result is what making it again would give. */
function repaint(c, i) {
  const l = c.lay[0],
    g = l.g,
    x = i % N,
    y = (i / N) | 0,
    m = g.getTransform(),
    X0 = Math.floor(m.a * ((x - y - 1) * HW - 3) + m.e),
    X1 = Math.ceil(m.a * ((x - y + 1) * HW + 3) + m.e),
    Y0 = Math.floor(m.d * ((x + y) * HH - 9) + m.f),
    Y1 = Math.ceil(m.d * ((x + y + 2) * HH + 10) + m.f),
    /* how far away a tile can be and still have something of its own in the box: a soft edge reaches a pixel
       further than the shape it belongs to, and that is a long way when the layer is small */
    soft = 1.5 / m.a;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.beginPath();
  g.rect(X0, Y0, X1 - X0, Y1 - Y0);
  g.clip();
  g.clearRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.setTransform(m);
  ground(c, g, (u, v) => Math.abs(u - v - x + y) * HW < 2 * HW + 6 + soft && Math.abs(u + v - x - y) * HH < 2 * HH + 19 + soft);
  g.restore();
}
/* the sprite standing on a tile, if any */
function thing(i, n, f) {
  return S.type[i] ? bspr(i, n, f) : forest[i] && !S.cut[i] ? tspr(forestK(i), n, f) : null;
}
/* object layers have room above for towers; only the part that is used gets drawn */
function put2(c, j) {
  const l = c.lay[j],
    q = l.q,
    y0 = c.Y - l.pad,
    skip = j ? Math.max(0, Math.floor((l.top - y0) * q)) : 0,
    h = l.c.height - skip;
  if (h > 0) X.drawImage(l.c, 0, skip, l.c.width, h, c.X - CS * HW - 48, y0 + skip / q, l.c.width / q, h / q);
}
const grass = () => (dry ? '#e2bd80' : GRASS[season]);
function diamond(c, col) {
  X.fillStyle = col;
  const w = CS * HW + 0.6,
    h = CS * HH + 0.3;
  X.beginPath();
  X.moveTo(c.X, c.Y - 0.3);
  X.lineTo(c.X + w, c.Y + h);
  X.lineTo(c.X, c.Y + 2 * h);
  X.lineTo(c.X - w, c.Y + h);
  X.fill();
}
/* part 1 paints only the ground, part 2 only what lies on it (roads, rails), and 0 both */
function paint(i, ctx, E = 0.02, part = 0) {
  const x = i % N,
    y = (i / N) | 0,
    g = { c: ctx, ox: (x - y) * HW, oy: (x + y) * HH };
  /* E is how far the ground reaches past the tile on its far sides; on the near sides it never reaches far */
  const e = Math.min(E, 0.02),
    D = [
      [-e, -e],
      [1 + E, -e],
      [1 + E, 1 + E],
      [-e, 1 + E]
    ];
  const land = (a, b) => inn(a, b) && !water[id(a, b)],
    t = S.type[i],
    h = hash(x, y, 8);
  if (part === 2) {
  } else if (water[i]) {
    const d = wd[i];
    poly(g, D, d > 5 ? SEA : mix(snowy() ? '#5fb3bd' : '#46aeb4', SEA, ss(0, 1, (d - 1 + hash(x, y, 31) * 0.7) / 4.7)));
    if (d < 6) texture(ctx, x, y, 'water');
    const bank = snowy() ? '#c9d3d2' : '#c2a468';
    if (land(x - 1, y)) {
      poly(
        g,
        [
          [0, 0],
          [0, 1],
          [0, 1, -5],
          [0, 0, -5]
        ],
        mix(bank, '#5a4a30', 0.2)
      );
      poly(
        g,
        [
          [0.0, 0.0, -5],
          [0, 1, -5],
          [0.09, 1, -5],
          [0.09, 0, -5]
        ],
        '#ffffff66'
      );
    }
    if (land(x, y - 1)) {
      poly(
        g,
        [
          [0, 0],
          [1, 0],
          [1, 0, -5],
          [0, 0, -5]
        ],
        mix(bank, '#5a4a30', 0.02)
      );
      poly(
        g,
        [
          [0, 0, -5],
          [1, 0, -5],
          [1, 0.09, -5],
          [0, 0.09, -5]
        ],
        '#ffffff66'
      );
    }
  } else {
    let c = sand[i] ? (snowy() ? '#e9e6d6' : '#efd699') : mix(grass(), snowy() ? '#d3e3e6' : dry ? '#cf9f62' : '#4f8f45', nz[i] * 0.5 + h * 0.1);
    if (t === COM || t === IND || (t === RES && S.lvl[i] > 2) || (t === MARK && !GRASSY.has(S.vr[i] % 100))) c = snowy() ? '#d9dfde' : '#d6cfbf';
    poly(g, D, c);
    if (!S.road[i])
      texture(
        ctx,
        x,
        y,
        sand[i] || (dry && (!t || t === PARK))
          ? 'sand'
          : t === COM || t === IND || (t === RES && S.lvl[i] > 2) || (t === MARK && !GRASSY.has(S.vr[i] % 100))
            ? 'paving'
            : 'grass'
      );
    if (!t && !sand[i] && !S.road[i] && h > 0.6)
      poly(
        g,
        [
          [h * 0.6, 0.3],
          [h * 0.6 + 0.2, 0.3],
          [h * 0.6 + 0.2, 0.42],
          [h * 0.6, 0.42]
        ],
        snowy() ? '#ffffff' : '#ffffff22'
      );
    if (sand[i] && !t && !S.road[i] && season === 1 && val[i] > 0.12 && h > 0.4)
      for (const [u, v] of [
        [0.3, 0.35],
        [0.7, 0.62]
      ]) {
        const C = g.c,
          px = g.ox + (u - v) * HW,
          py = g.oy + (u + v) * HH;
        C.fillStyle = '#ffffffcc';
        C.fillRect(px + 3, py - 1, 5, 2.4);
        C.fillStyle = '#6b5a48';
        C.fillRect(px - 0.4, py - 5, 0.8, 5);
        C.fillStyle = ['#e0483a', '#ffd21f', '#2f5fa8', '#ffffff'][((h * 40 + u * 10) | 0) % 4];
        C.beginPath();
        C.ellipse(px, py - 5, 4.4, 2.3, 0, 0, 7);
        C.fill();
        C.fillStyle = '#ffffffaa';
        C.beginPath();
        C.ellipse(px, py - 5.6, 1.7, 0.9, 0, 0, 7);
        C.fill();
      }
  }
  if (hill[i] && part !== 2) poly(g, D, snowy() ? '#e8f0f0' : dry ? '#cf9a62' : ['#8fbf62', '#7fb055', '#b09a52'][season]);
  if (part === 1) return;
  /* The shadow of a bridge lies on the water, a third of a tile off. None of it may fall on land, and it is
     see-through, so its pieces overlap as little as they can. */
  const shade = r => {
    const s = [r[0] + 1 / 3, r[1] + 1 / 3, r[2] + 1 / 3, r[3] + 1 / 3],
      q = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1]
      ].filter(([a, b]) => inn(x + a, y + b) && water[id(x + a, y + b)]);
    for (const [a, b] of q.length === 4 ? [[0, 0]] : q) {
      const t = q.length === 4 ? s : [Math.max(s[0], a), Math.max(s[1], b), Math.min(s[2], a + 1), Math.min(s[3], b + 1)];
      if (t[2] > t[0] && t[3] > t[1])
        poly(
          g,
          [
            [t[0], t[1]],
            [t[2], t[1]],
            [t[2], t[3]],
            [t[0], t[3]]
          ],
          '#0d4a5c88'
        );
    }
  };
  if (S.road[i]) {
    const n = DIR.map(([a, b]) => roadAt(x + a, y + b)),
      W = water[i],
      /* An arm reaches a little way into the next tile, which has an arm reaching back: a join that only just
         met would show the ground through it as a hairline. */
      arm = (p, q, o = 0.04) => {
        const r = [[p, p, q, q]];
        if (n[0]) r.push([q - 0.01, p, 1 + o, q]);
        if (n[1]) r.push([p, q - 0.01, q, 1 + o]);
        if (n[2]) r.push([-o, p, p + 0.01, q]);
        if (n[3]) r.push([p, -o, q, p + 0.01]);
        return r;
      };
    const rect = (r, c, z = 0) =>
      poly(
        g,
        [
          [r[0], r[1], z],
          [r[2], r[1], z],
          [r[2], r[3], z],
          [r[0], r[3], z]
        ],
        c
      );
    if (S.road[i] > 4) {
      if (W) shade([0, 0, 1, 1]);
      paintWide(i, g, rect, W);
      return texture(ctx, x, y, 'tar');
    }
    if (W) {
      for (const r of arm(0.12, 0.88, 0.01)) shade(r);
      for (const r of arm(0.12, 0.88)) {
        poly(
          g,
          [
            [r[0], r[3], 0],
            [r[2], r[3], 0],
            [r[2], r[3], -4],
            [r[0], r[3], -4]
          ],
          '#b9a88c'
        );
        poly(
          g,
          [
            [r[2], r[1], 0],
            [r[2], r[3], 0],
            [r[2], r[3], -4],
            [r[2], r[1], -4]
          ],
          '#94846a'
        );
      }
    }
    const pv = arm(0.1, 0.9);
    for (const r of pv) rect(r, W ? '#f0e4c9' : snowy() ? '#e3e8e8' : '#ddd6c6');
    if (S.road[i] === 4) {
      /* a paved street for walking, with café tables here and there */
      for (const r of arm(0.1, 0.9)) rect(r, snowy() ? '#dfe0dc' : '#e0c9a6');
      for (let k = 0; k < 5; k++)
        for (let j = k & 1; j < 5; j += 2)
          rect([0.12 + k * 0.155, 0.12 + j * 0.155, 0.12 + (k + 1) * 0.155, 0.12 + (j + 1) * 0.155], snowy() ? '#d2d4d0' : '#d3b48c');
      if (h < 0.45)
        for (const [u, v] of [
          [0.32, 0.34],
          [0.66, 0.62]
        ]) {
          disc({ ...g, w: 0, n: 0 }, u, v, 0.09, 6, ['#e0483a', '#f4f4ef', '#2f5fa8', '#ffd21f'][((h * 40 + u * 10) | 0) % 4]);
        }
      return;
    }
    const hw = S.road[i] === 2,
      bv = S.road[i] === 3 && !W,
      bike = bv && law('cycle');
    for (const r of arm(hw || bv ? 0.15 : 0.22, hw || bv ? 0.85 : 0.78)) rect(r, hw ? '#454f58' : snowy() ? '#6d7880' : '#5b6670');
    texture(ctx, x, y, 'tar');
    if (bike)
      for (const [p, q] of [
        [0.17, 0.23],
        [0.77, 0.83]
      ]) {
        if (n[0] && n[2]) rect([-0.04, p, 1.04, q], '#b5533f');
        if (n[1] && n[3]) rect([p, -0.04, q, 1.04], '#b5533f');
      }
    const tr = tramD[i];
    if (tr)
      for (const o of [0.44, 0.56]) {
        if (tr & 1) rect([0.5, o - 0.012, 1.04, o + 0.012], '#c9d2d6');
        if (tr & 4) rect([-0.04, o - 0.012, 0.5, o + 0.012], '#c9d2d6');
        if (tr & 2) rect([o - 0.012, 0.5, o + 0.012, 1.04], '#c9d2d6');
        if (tr & 8) rect([o - 0.012, -0.04, o + 0.012, 0.5], '#c9d2d6');
      }
    const c = hw ? '#ffd21fee' : '#ffffffcc',
      ew = n[0] && n[2] && !n[1] && !n[3],
      ns = n[1] && n[3] && !n[0] && !n[2];
    if (bv && !tr && (ew || ns)) rect(ew ? [-0.04, 0.46, 1.04, 0.54] : [0.46, -0.04, 0.54, 1.04], snowy() ? '#e8f0ee' : '#6fae52');
    else if (tr) {
    } else if (n[0] && n[2] && !n[1] && !n[3]) {
      rect([0.12, 0.48, 0.38, 0.52], c);
      rect([0.62, 0.48, 0.88, 0.52], c);
    } else if (n[1] && n[3] && !n[0] && !n[2]) {
      rect([0.48, 0.12, 0.52, 0.38], c);
      rect([0.48, 0.62, 0.52, 0.88], c);
    } else if (n.filter(Boolean).length > 2) {
      if (n[0]) for (let k = 0; k < 4; k++) rect([0.84, 0.26 + k * 0.13, 0.96, 0.32 + k * 0.13], c);
      if (n[1]) for (let k = 0; k < 4; k++) rect([0.26 + k * 0.13, 0.84, 0.32 + k * 0.13, 0.96], c);
    }
    parked(ctx, x, y);
  }
  if (rail[i]) {
    const n = DIR.map(([a, b]) => railAt(x + a, y + b) || !inn(x + a, y + b)),
      q = (u0, v0, u1, v1, c, z = 0) =>
        poly(
          g,
          [
            [u0, v0, z],
            [u1, v0, z],
            [u1, v1, z],
            [u0, v1, z]
          ],
          c
        );
    if (!n[0] && !n[2] && n[1] !== n[3]) n[1] = n[3] = 1;
    if (water[i]) {
      const L = n[0] || n[2] ? [-0.04, 0.2, 1.04, 0.8] : [0.2, -0.04, 0.8, 1.04];
      shade(n[0] || n[2] ? [-0.01, 0.2, 1.01, 0.8] : [0.2, -0.01, 0.8, 1.01]);
      poly(
        g,
        [
          [L[0], L[3]],
          [L[2], L[3]],
          [L[2], L[3], -6],
          [L[0], L[3], -6]
        ],
        '#a35a45'
      );
      poly(
        g,
        [
          [L[2], L[1]],
          [L[2], L[3]],
          [L[2], L[3], -6],
          [L[2], L[1], -6]
        ],
        '#7f4536'
      );
      q(...L, '#c9b79a');
    } else if (!S.road[i]) {
      if (n[0]) q(0.3, 0.25, 1.04, 0.75, '#b3a48c');
      if (n[2]) q(-0.04, 0.25, 0.7, 0.75, '#b3a48c');
      if (n[1]) q(0.25, 0.3, 0.75, 1.04, '#b3a48c');
      if (n[3]) q(0.25, -0.04, 0.75, 0.7, '#b3a48c');
    }
    const c = g.c,
      P = (u, v) => [g.ox + (u - v) * HW, g.oy + (u + v) * HH];
    if (!S.road[i]) {
      c.strokeStyle = '#6d5a48';
      c.lineWidth = 1.5;
      c.beginPath();
      for (let k = 0; k < 3; k++) {
        const e = 0.57 + k * 0.17,
          f = 0.09 + k * 0.17;
        for (const [on, t] of [
          [n[0], e],
          [n[2], f]
        ])
          if (on) {
            c.moveTo(...P(t, 0.3));
            c.lineTo(...P(t, 0.7));
          }
        for (const [on, t] of [
          [n[1], e],
          [n[3], f]
        ])
          if (on) {
            c.moveTo(...P(0.3, t));
            c.lineTo(...P(0.7, t));
          }
      }
      c.stroke();
    }
    c.strokeStyle = '#e4e8ea';
    c.lineWidth = 1.1;
    c.beginPath();
    const st = n[0] && n[2] ? 0 : n[1] && n[3] ? 1 : 2;
    for (const o of [0.4, 0.6]) {
      if (st === 0) {
        c.moveTo(...P(-0.03, o));
        c.lineTo(...P(1.03, o));
      } else if (st === 1) {
        c.moveTo(...P(o, -0.03));
        c.lineTo(...P(o, 1.03));
      } else {
        const a = n[0] ? 1 : 0,
          b = n[1] ? 1 : 0,
          k = n[0] === n[1] || !!n[0] === !!n[1] ? o : 1 - o;
        c.moveTo(...P(a, b ? (a ? o : 1 - o) : a ? 1 - o : o));
        const vv = b ? (a ? o : 1 - o) : a ? 1 - o : o;
        c.quadraticCurveTo(...P(o, vv), ...P(o, b));
      }
    }
    c.stroke();
  }
}

/* elevated lines: piers, deck and stations, as one sprite per shape of junction */
function magPiece(g, m, st) {
  const ml = m & 15,
    mt = m >> 4;
  const arm = (dirs, w, z0, z1, col) => {
    for (let d = 0; d < 4; d++)
      if ((dirs >> d) & 1) {
        const [a, b] = DIR[d],
          p = 0.5 + a * 0.52,
          q = 0.5 + b * 0.52,
          u = a ? 0 : w,
          v = b ? 0 : w;
        box(g, Math.min(0.5, p) - u, Math.min(0.5, q) - v, Math.max(0.5, p) + u, Math.max(0.5, q) + v, z0, z1, col);
      }
  };
  if (mt || st & 1) {
    box(g, 0.45, 0.45, 0.55, 0.55, 0, 11, '#6f7c82');
    arm(mt, 0.1, 11, 13.5, '#55626b');
    if (st & 1) {
      box(g, 0.2, 0.2, 0.8, 0.8, 13.5, 14.5, '#e9dfca');
      for (const a of [0.22, 0.74]) for (const b of [0.22, 0.74]) box(g, a, b, a + 0.04, b + 0.04, 14.5, 20, '#8b979b');
      box(g, 0.18, 0.18, 0.82, 0.82, 20, 21.2, '#c8493c');
    }
  }
  /* a tram shelter, and the way down to the metro, both on the pavement corner */
  if (st & 2) {
    box(g, 0.86, 0.62, 0.98, 0.9, 0, 0.8, '#d8d2c4');
    box(g, 0.95, 0.64, 0.97, 0.88, 0.8, 7, '#8fc4d0');
    box(g, 0.85, 0.6, 0.99, 0.92, 7, 8, '#2e8b3d');
  }
  if (st & 4) {
    box(g, 0.02, 0.82, 0.2, 0.98, 0, 5, '#5b6670', '#23292e');
    box(g, 0.0, 0.8, 0.22, 1, 8.5, 9.6, '#2f5fa8');
    box(g, 0.18, 0.94, 0.2, 0.96, 0, 17, '#8b979b');
    const c = g.c,
      x = g.ox + (0.19 - 0.95) * HW,
      y = g.oy + (0.19 + 0.95) * HH - 18;
    c.fillStyle = g.n ? '#6fa8ff' : '#2f5fa8';
    c.beginPath();
    c.arc(x, y, 3.2, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.fillRect(x - 2, y - 0.8, 4, 1.6);
  }
  if (ml) {
    box(g, 0.46, 0.46, 0.54, 0.54, 0, 15, '#aab6b8');
    arm(ml, 0.07, 15, 18, '#e9eef0');
  }
}
function magSprite(i, n, f) {
  const key = (((magD[i] << 3) | stn[i]) << 1) | (n ? 1 : 0),
    hit = fastG[key];
  if (fresh(hit)) return hit;
  const q = sprite('g' + magD[i] + '_' + stn[i], 30, n, g => magPiece({ ...g, w: 0 }, magD[i], stn[i]), f);
  if (q && inSeason(q)) fastG[key] = q;
  return q;
}
