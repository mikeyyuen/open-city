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
/* Tall walls are a touch darker towards the street, which is what makes a tower look as if it stands on the ground. */
function wall(g, col, f, u, v, z0, z1) {
  const c = T(g, col, f);
  if (z1 - z0 < 34 || g.flat) return c;
  const y = g.oy + (u + v) * HH,
    gr = g.c.createLinearGradient(0, y - z0, 0, y - z0 - Math.min(z1 - z0, 150));
  gr.addColorStop(0, T(g, col, f * 0.8));
  gr.addColorStop(0.35, T(g, col, f * 0.93));
  gr.addColorStop(1, c);
  return gr;
}
function box(g, u0, v0, u1, v1, z0, z1, col, top) {
  poly(
    g,
    [
      [u0, v1, z0],
      [u1, v1, z0],
      [u1, v1, z1],
      [u0, v1, z1]
    ],
    wall(g, col, 0.9, (u0 + u1) / 2, v1, z0, z1)
  );
  poly(
    g,
    [
      [u1, v1, z0],
      [u1, v0, z0],
      [u1, v0, z1],
      [u1, v1, z1]
    ],
    wall(g, col, 0.68, u1, (v0 + v1) / 2, z0, z1)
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
/* Not every building has the same lamps: warm rooms, cool office strip lights, a television here and there,
   old amber bulbs. Each picture is given one of these sets by sprite(), going by its name. */
const LITS = [
  LIT,
  LIT,
  ['#eaf4ff', '#d5e8ff', '#fff3d6', '#c4dcf5'],
  ['#ffd98a', '#ffe9b8', '#9fc6ff', '#ffc766'],
  ['#ffc766', '#ffb347', '#ffd98a', '#ffa64d'],
  ['#fff3d6', '#ffe9b8', '#f7e3c0', '#ffd98a']
];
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
        const col = g.n && on ? (g.lit || LIT)[(c * 4) | 0] : T(g, glass, (f ? 0.78 : 1) * (0.85 + c * 0.3));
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
  /* no longer than fits in the picture's box, or the tip of the shadow is cut off square */
  const l = Math.min(0.34, h / 90, ((g.ox - 1) / HW - (u1 - v0)) / 2);
  if (l <= 0) return;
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
  if (dry && k % 3) return palm(g, x, y, s, k);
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
  blob(g, u, v, 9.5 * s, 5.4 * s, LEAF[dry ? 1 : g.s][k % 3]);
}
function palm(g, x, y, s, k) {
  const c = g.c,
    h = (13 + (k % 4)) * s,
    lean = (k & 1 ? 2 : -2) * s;
  c.strokeStyle = T(g, '#8a6a48');
  c.lineWidth = 1.5 * s;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - h * 0.6, x + lean, y - h);
  c.stroke();
  for (let j = 0; j < 7; j++) {
    const a = -0.3 + (j / 6) * 3.74,
      r = 7.5 * s;
    c.strokeStyle = T(g, j & 1 ? '#4f8f45' : '#6aa84a');
    c.lineWidth = 1.7 * s;
    c.beginPath();
    c.moveTo(x + lean, y - h);
    c.quadraticCurveTo(
      x + lean + Math.cos(a) * r * 0.7,
      y - h - Math.abs(Math.sin(a)) * r * 0.7 - 2 * s,
      x + lean + Math.cos(a) * r,
      y - h - Math.sin(a) * r * 0.3 + 1.5 * s
    );
    c.stroke();
  }
}

/* ---------- sprites ---------- */
/* Pixels to the unit that pictures are drawn at. render() doubles it when the view is close enough to need it. */
let SP = 2;
let spritePx = 0,
  sprites = new Map(),
  spent = 0;
/* Sprites are drawn once on a shared scratch canvas, then cropped to what was actually painted. Reading the
   pixels back also gives, for every 12-pixel strip, the span the sprite touches (ext) and the span it fills
   solidly (occ), which is what lets the near view skip buildings hidden behind others. */
const scratch = document.createElement('canvas');
scratch.width = 600;
scratch.height = 1200;
const scx = scratch.getContext('2d', { willReadFrequently: true });
function trim(W2, H2) {
  const w = W2 * SP,
    h = H2 * SP,
    d = scx.getImageData(0, 0, w, h).data,
    n = W2 / 12,
    ext = new Float32Array(n * 2),
    occ = new Float32Array(n * 2);
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  for (let k = 0; k < n; k++) {
    let t = h,
      b = -1,
      run = -1,
      bt = 0,
      bb = 0;
    const a = k * 12 * SP,
      e = a + 12 * SP;
    for (let y = 0; y < h; y++) {
      let any = 0,
        solid = 1;
      for (let x = a, q = (y * w + a) * 4 + 3; x < e; x++, q += 4) {
        const v = d[q];
        if (v > 3) {
          any = 1;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
        if (v < 160) solid = 0;
      }
      if (any) {
        if (y < t) t = y;
        b = y;
      }
      if (solid) {
        if (run < 0) run = y;
        if (y + 1 - run > bb - bt) {
          bt = run;
          bb = y + 1;
        }
      } else run = -1;
    }
    ext[k * 2] = t / SP;
    ext[k * 2 + 1] = (b + 1) / SP;
    occ[k * 2] = bt / SP;
    occ[k * 2 + 1] = bb / SP;
    if (t < y0) y0 = t;
    if (b > y1) y1 = b;
  }
  return { x0: Math.min(x0, x1), y0: Math.min(y0, y1), w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1), ext, occ };
}
/* where a picture that has been drawn before will lie on the scratch canvas at the present size */
function outline(q, W2, oy) {
  const x0 = Math.max(0, Math.floor((W2 / 2 - q.ox) * SP)),
    y0 = Math.max(0, Math.floor((oy - q.oy) * SP));
  return { x0, y0, w: Math.ceil((W2 / 2 - q.ox + q.w) * SP) - x0, h: Math.ceil((oy - q.oy + q.h) * SP) - y0, ext: q.ext, occ: q.occ };
}
/* Builds on demand; when a frame has spent its budget, last season's sprite (or nothing) stands in.
   Most pictures only change when it snows, so a picture is filed under the season only if drawing it asked
   which season it was (g.s); the rest are shared by spring, summer and autumn and are not drawn again. */
function sprite(key, H, n, draw, force, W2 = 72, foot = W2 > 250 ? 80 : W2 > 150 ? 50 : 32) {
  const k = key + (n ? 'n' : 'd'),
    wh = snowy(),
    any = k + (wh ? 'w' : 'a'),
    old = sprites.get(any) || sprites.get(k + season);
  if (old) {
    old.seen = frameN;
    /* one drawn for another distance does until there is time to draw it again */
    if (old.sp === SP || spent > 7 || (force && old.sp > SP)) return old;
  }
  if (!old && !force && spent > 7) return sprites.get(k + ((season + 3) % 4)) || sprites.get(k + (wh ? 'a' : 'w')) || null;
  const t0 = performance.now(),
    oy = H + 10,
    H2 = oy + foot;
  if (scratch.width < W2 * SP) scratch.width = W2 * SP;
  if (scratch.height < H2 * SP) scratch.height = H2 * SP;
  scx.setTransform(1, 0, 0, 1, 0, 0);
  scx.globalAlpha = 1;
  scx.clearRect(0, 0, W2 * SP, H2 * SP);
  scx.setTransform(SP, 0, 0, SP, 0, 0);
  let seasonal = false;
  const g = {
    c: scx,
    ox: W2 / 2,
    oy,
    n,
    w: wh,
    get s() {
      seasonal = true;
      return season;
    }
  };
  let q = 0;
  for (const h of key) q = (Math.imul(q ^ h.charCodeAt(0), 16777619) + 7) | 0;
  g.lit = LITS[((Math.imul(q ^ (q >>> 13), 2654435761) >>> 8) % LITS.length) | 0];
  g.r = () => {
    q = (Math.imul(q ^ (q >>> 15), 2246822507) + 0x9e3779b9) | 0;
    return ((q ^ (q >>> 13)) >>> 0) / 4294967296;
  };
  scx.save();
  scx.beginPath();
  scx.rect(0, 0, W2, H2);
  scx.clip();
  draw(g);
  scx.restore();
  /* the outline is slow to find, and the same at any size */
  const b = old ? outline(old, W2, oy) : trim(W2, H2),
    c = document.createElement('canvas');
  c.width = b.w;
  c.height = b.h;
  c.getContext('2d').drawImage(scratch, b.x0, b.y0, b.w, b.h, 0, 0, b.w, b.h);
  for (let k = 0; k < b.ext.length && !old; k++) {
    b.ext[k] -= oy;
    b.occ[k] -= oy;
  }
  const s = {
    c,
    H,
    ox: W2 / 2 - b.x0 / SP,
    oy: oy - b.y0 / SP,
    w: b.w / SP,
    h: b.h / SP,
    half: W2 / 2,
    foot,
    ext: b.ext,
    occ: b.occ,
    sp: SP,
    seen: frameN,
    sn: seasonal ? season : wh ? 5 : 4,
    dead: 0
  };
  spritePx += b.w * b.h;
  spent += performance.now() - t0;
  if (old) {
    /* changed in place, so that whoever is holding it this frame has the new one too */
    spritePx -= old.c.width * old.c.height;
    old.c.width = 0;
    return Object.assign(old, s);
  }
  sprites.set(seasonal ? k + season : any, s);
  return s;
}
/* Tiles ask for the same few hundred sprites every frame. These tables go straight from a small number to the
   sprite, skipping the string key; an entry is only trusted while it is this season's and has not been let go.
   A sprite's sn is the season it was drawn for, or 4 for any season without snow and 5 for any with. */
const fastB = new Array(1 << 15),
  fastT = new Array(16),
  fastG = new Array(1 << 12);
const inSeason = q => q.sn === season || q.sn === (season === 3 && !dry ? 5 : 4);
const fresh = q => q && q.sp === SP && inSeason(q) && !q.dead && ((q.seen = frameN), true);
function forgetSprites() {
  sprites.clear();
  spritePx = 0;
  fastB.fill(null);
  fastT.fill(null);
  fastG.fill(null);
  hillFor = -1;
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
        g.n && on ? (g.lit || LIT)[(c * 4) | 0] : T(g, o.glass, f * (0.95 + c * 0.3))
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
