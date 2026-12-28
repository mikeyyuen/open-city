/* Airports and spaceports: how they are laid out, where they go, the roads and lines that serve them, the noise
   they make, and which of them the passengers choose. S.airs and S.space hold { x, y, ax, n, w, g, t, gt }: corner,
   axis of the runway (0 along x, 1 along y), length, depth, generation, month opened and the road at the gate. */

/* ---------- layouts ---------- */
/* Tiles by [u along, w across]: k is the building, size 1 unless given. rr is the first of the two rows that hold the
   dual carriageway through the site, runs the rows with a runway. */
const HUB = {
  a1: {
    L: 11,
    W: 3,
    runs: [0],
    at: (u, w, L) => (w === 0 ? 'run' : w === 1 ? (u % 3 === 1 ? 23 : 22) : u >= 3 && u <= 6 ? 24 : u === 7 ? 25 : u === 1 || u === L - 2 ? 26 : 22)
  },
  a2: {
    L: 20,
    W: 8,
    rr: 5,
    runs: [0],
    big: [5, 7, 9, 11, 13].map(u => [u, 3, 2, 73]),
    at: (u, w) =>
      w === 0
        ? 'run'
        : w === 1
          ? 'taxi'
          : w === 2
            ? u > 4 && u < 15 && u % 2
              ? 23
              : 22
            : w < 5
              ? u < 3
                ? 26
                : u > 16
                  ? 79
                  : u === 4 && w === 3
                    ? 25
                    : 22
              : u === 9 || u === 10
                ? 74
                : u > 4 && u < 15
                  ? 75
                  : 0
  },
  a3: {
    L: 28,
    W: 12,
    rr: 5,
    runs: [0, 11],
    big: [8, 10, 12, 14, 16, 18].flatMap(u => [
      [u, 3, 2, 73],
      [u, 7, 2, 73]
    ]),
    at: (u, w) =>
      w === 0 || w === 11
        ? 'run'
        : w === 1 || w === 10
          ? 'taxi'
          : w === 2 || w === 9
            ? u > 6 && u < 21 && u % 2
              ? 23
              : 22
            : u < 3
              ? 26
              : u > 24
                ? 79
                : u === 4 && w === 3
                  ? 25
                  : (u === 7 || u === 20) && (w === 4 || w === 7)
                    ? 74
                    : u > 4 && u < 23 && (w === 4 || w === 7)
                      ? 75
                      : 22
  },
  s1: { L: 4, W: 2, runs: [], at: (u, w) => [27, 57, 156, 156, 27, 58, 156, 56][w * 4 + u] },
  s2: {
    L: 15,
    W: 10,
    rr: 7,
    runs: [],
    big: [
      [0, 0, 5, 76],
      [5, 0, 5, 76],
      [3, 5, 2, 77],
      [5, 5, 2, 77],
      [7, 5, 2, 77]
    ],
    at: (u, w) =>
      w < 5
        ? w === 1 && (u === 11 || u === 13)
          ? 27
          : w === 3 && u === 12
            ? 57
            : 22
        : w < 7
          ? u === 1 && w === 5
            ? 78
            : u === 11 && w === 6
              ? 58
              : u > 11 && w === 5
                ? 79
                : u === 9 && w === 6
                  ? 74
                  : 22
          : u === 7
            ? 74
            : u > 2 && u < 12
              ? 75
              : 0
  }
};
const hubOf = (P, star) => HUB[(star ? 's' : 'a') + P.g];
/* where the tile [u, w] of a site falls on the map */
const siteAt = (P, u, w) => (P.ax ? [P.x + w, P.y + u] : [P.x + u, P.y + w]);
/* every runway there is, for the jets */
const strips = () =>
  S.airs.flatMap(P =>
    HUB['a' + P.g].runs.map(w => {
      const [x, y] = siteAt(P, 0, w);
      return { x, y, ax: P.ax, n: P.n, g: P.g };
    })
  );

/* ---------- noise ---------- */
/* loud: tiles where nobody should have to live. How far it carries, by generation, to the sides and past the ends */
const ROAR = { a: [0, 5, 8, 10], s: [0, 9, 12] },
  ENDS = [0, 7, 11, 15];
let loud = new Uint8Array(A);
/* the rectangles the noise of a site covers, [x0, y0, x1, y1] */
function roar(P, star) {
  const r = ROAR[star ? 's' : 'a'][P.g],
    box4 = (u0, w0, u1, w1) => [...siteAt(P, u0, w0), ...siteAt(P, u1, w1)];
  return [box4(-r, -r, P.n - 1 + r, P.w - 1 + r), ...hubOf(P, star).runs.map(w => box4(-ENDS[P.g] - r, w - 3, P.n - 1 + ENDS[P.g] + r, w + 3))];
}
function hubNoise() {
  loud.fill(0);
  const fill = ([x0, y0, x1, y1], v) => {
    for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) {
        const i = id(x, y);
        loud[i] = 1;
        if (nu[i] < v) nu[i] = v;
      }
  };
  for (const [l, star] of [
    [S.airs, 0],
    [S.space, 1]
  ])
    for (const P of l) for (const r of roar(P, star)) fill(r, 1);
}
/* homes under the flight paths are bought out a few at a time: small ones make way for trees, the bigger blocks
   are turned over to offices */
function hush() {
  const l = [];
  for (let i = 0; i < A; i++) if (loud[i] && S.type[i] === RES) l.push(i);
  S.under = l.length;
  for (let k = 0; k < 14 && l.length; k++) {
    const i = l.splice((R() * l.length) | 0, 1)[0];
    const q = lotAt(i);
    if (q) {
      q.t = COM;
      for (const j of lotTiles(q)) S.type[j] = COM;
    } else if (S.lvl[i] > 2) put(i, COM, S.lvl[i]);
    else {
      put(i, PARK, 1);
      S.vr[i] = 7;
    }
  }
}

/* ---------- finding room and building ---------- */
/* A site for a layout, or null. Some of it may be reclaimed from shallow water. */
function findSite(H, star, g) {
  /* homes in any rectangle, from running sums */
  const M = N + 1,
    sum = new Int32Array(M * M);
  for (let y = 0; y < N; y++) {
    let row = 0;
    for (let x = 0; x < N; x++) {
      if (S.type[id(x, y)] === RES) row += S.lvl[id(x, y)];
      sum[(y + 1) * M + x + 1] = sum[y * M + x + 1] + row;
    }
  }
  const homes = ([x0, y0, x1, y1]) => {
    const a = Math.max(0, x0),
      b = Math.max(0, y0),
      c = Math.min(N, x1 + 1),
      d = Math.min(N, y1 + 1);
    return sum[d * M + c] - sum[b * M + c] - sum[d * M + a] + sum[b * M + a];
  };
  const keep = new Set([...S.ports.flatMap(p => p.r), ...S.ferry.flat()]),
    { L, W } = H,
    want = g > 1 ? 30 : 20,
    far = g > 1 ? 85 : 50,
    wetMax = g > 1 ? L * W * 0.45 : 0;
  let best = null,
    bs = -1e9;
  for (let k = 0; k < (g > 1 ? 4000 : 900); k++) {
    const ax = R() < 0.5 ? 0 : 1,
      a = ax ? W : L,
      b = ax ? L : W,
      x = (EDGE + 2 + R() * (N - 2 * EDGE - a - 4)) | 0,
      y = (EDGE + 2 + R() * (N - 2 * EDGE - b - 4)) | 0,
      d = nearest(x + (a >> 1), y + (b >> 1))[1];
    if (d < 9 || d > far) continue;
    const P = { x, y, ax, n: L, w: W, g };
    let s = -Math.abs(d - want) * 0.8 + R() * 4 - roar(P, star).reduce((q, r) => q + homes(r), 0) * 0.12,
      wet = 0;
    if (s <= bs) continue;
    for (let v = y - 1; v <= y + b && s > bs; v++)
      for (let u = x - 1; u <= x + a; u++) {
        const j = id(u, v),
          inside = u >= x && v >= y && u < x + a && v < y + b;
        if (hill[j] || rail[j] || S.road[j] || S.type[j] === MARK || S.lvl[j] > 3 || belt[j] === 2 || zone[j] || keep.has(j) || (water[j] && wd[j] > 4)) {
          s = -1e9;
          break;
        }
        if (water[j] && inside && (s -= 0.25) && ++wet > wetMax) {
          s = -1e9;
          break;
        }
        if (S.type[j]) s -= S.type[j] === FARM ? 0.05 : 0.6;
      }
    if (s > bs) {
      bs = s;
      best = P;
    }
  }
  return best;
}
function buildHub(star, g) {
  const H = HUB[(star ? 's' : 'a') + g],
    P = findSite(H, star, g);
  if (!P) return 0;
  const { L, W } = H,
    own = new Set();
  for (let u = 0; u < L; u++) for (let w = 0; w < W; w++) own.add(id(...siteAt(P, u, w)));
  /* the gate: at either end of the road through the site, or in front of a small one */
  const gates = (
    H.rr
      ? [
          [-1, H.rr],
          [L, H.rr],
          [-1, H.rr + 1],
          [L, H.rr + 1]
        ]
      : [
          [L >> 1, W],
          [L >> 1, -1]
        ]
  )
    .slice(0, star || H.rr ? 4 : 1)
    .map(q => siteAt(P, ...q))
    .filter(q => landAt(...q))
    .map(q => [q, route(...q, own)])
    .filter(q => q[1] && q[1].length < 110)
    .sort((p, q) => p[1].length - q[1].length);
  if (!gates.length) return 0;
  let filled = 0;
  for (const j of own) {
    if (water[j]) {
      water[j] = sand[j] = 0;
      S.fill.push(j);
      filled = 1;
    }
    S.type[j] = S.lvl[j] = 0;
    S.cut[j] = 1;
  }
  if (filled) depths();
  const set = (u, w, k) => {
    const j = id(...siteAt(P, u, w));
    put(j, MARK, 1);
    S.vr[j] = k;
  };
  const done = new Set();
  for (const [u, w, z, k] of H.big || [])
    for (let a = 0; a < z; a++)
      for (let b = 0; b < z; b++) {
        const f = z > 2 ? z >> 1 : z - 1;
        set(u + a, w + b, a === f && b === f ? k : k + 100);
        done.add((u + a) * 99 + w + b);
      }
  for (let u = 0; u < L; u++)
    for (let w = 0; w < W; w++) {
      if (done.has(u * 99 + w) || (H.rr && (w === H.rr || w === H.rr + 1))) continue;
      const k = H.at(u, w, L);
      if (k) set(u, w, k === 'run' ? 20 + P.ax : k === 'taxi' ? 64 + P.ax : k);
      else {
        const j = id(...siteAt(P, u, w));
        put(j, PARK, 1);
        S.vr[j] = 7;
      }
    }
  if (H.rr) {
    const row = w => Array.from({ length: L }, (_, u) => siteAt(P, u, w));
    lay([...row(H.rr), ...row(H.rr + 1)]);
    wide(row(H.rr), 5);
  }
  /* a big one is reached from both ends, if it can be */
  const near = q => Math.hypot(q[0] - siteAt(P, 0, 0)[0], q[1] - siteAt(P, 0, 0)[1]) < L / 2,
    other = H.rr && gates.find(e => near(e[0]) !== near(gates[0][0]));
  for (const [q, p] of other ? [gates[0], other] : [gates[0]]) {
    if (p.some(([a, b]) => S.type[id(a, b)] === MARK)) continue;
    lay(p);
    lay([q]);
    if (H.rr) wide(p, 5, 5);
  }
  P.t = S.t;
  P.gt = gates[0][0];
  P.ln = [];
  P.low = 0;
  P.use = 0.5;
  for (let u = -2; u <= L + 1; u++)
    for (let w = -2; w <= W + 1; w++) {
      const [x, y] = siteAt(P, u, w);
      if (inn(x, y)) dirty(x, y, 0);
    }
  if (filled) relane();
  (star ? S.space : S.airs).push(P);
  jets = [];
  if (star) pads();
  nuisance();
  return id(...siteAt(P, L >> 1, W >> 1)) + 1;
}
/* where rockets fly from and land, from the sites that are open */
function pads() {
  S.pads = [];
  S.lz = null;
  for (const P of S.space)
    for (let u = 0; u < P.n; u++)
      for (let w = 0; w < P.w; w++) {
        const i = id(...siteAt(P, u, w));
        if (S.type[i] !== MARK) continue;
        if (S.vr[i] === 27) S.pads.push(i);
        if (S.vr[i] === 57) S.lz = i;
      }
}
/* the middles of the starship landing fields */
const fields5 = () =>
  S.space.flatMap(P =>
    P.g > 1
      ? [
          [2, 2],
          [7, 2]
        ].map(([u, w]) => siteAt(P, u, w))
      : []
  );

/* ---------- the market ---------- */
/* passengers a year each generation can handle, and how much people like using it */
const ROOMY = { a: [0, 70000, 320000, 1500000], s: [0, 60000, 900000] },
  LIKED = { a: [0, 1, 6, 20], s: [0, 1, 14] };
const flights = () => Math.round((S.pop * [0, 0, 0.1, 0.3, 0.9, 1.5, 1.9, 2.1, 2.3, 2.4][S.era] + S.guests * 0.5) * (law('visit') ? 1.1 : 1)),
  launches = () => Math.round(S.pop * [0, 0, 0, 0, 0, 0.08, 0.16, 0.5, 0.9, 1.2][S.era]);
/* everyone picks the airport that is newest, biggest and easiest to reach; what does not fit goes elsewhere */
function market(l, k, all) {
  const pull = l.map(P => LIKED[k][P.g] * Math.max(0.2, Math.exp(-(S.t - P.t) / 720)) * (0.7 + Math.min(0.9, (P.ln || []).length * 0.18)));
  for (const P of l) P.pax = 0;
  for (let pass = 0; pass < 4 && all > 1; pass++) {
    let T = 0;
    l.forEach((P, j) => (P.pax < ROOMY[k][P.g] ? (T += pull[j]) : 0));
    if (!T) break;
    let left = 0;
    l.forEach((P, j) => {
      if (P.pax >= ROOMY[k][P.g]) return;
      const w = P.pax + (all * pull[j]) / T;
      P.pax = Math.min(w, ROOMY[k][P.g]);
      left += w - P.pax;
    });
    all = left;
  }
  for (const P of l) {
    P.pax = Math.round(P.pax);
    P.use = P.pax / ROOMY[k][P.g];
  }
}
/* one that has stood half empty for years, while a better one has room for everybody, shuts */
function closures(l, k) {
  for (const P of l) {
    const room = l.some(Q => Q !== P && Q.g > P.g && S.t - Q.t > 60 && ROOMY[k][Q.g] - Q.pax > P.pax);
    P.low = room && P.use < 0.45 ? (P.low || 0) + 1 : Math.max(0, (P.low || 0) - 1);
  }
  const P = l.find(P => P.low >= 6 && S.t - P.t > 360);
  if (P) closeHub(P, k === 's');
}
function closeHub(P, star) {
  const l = star ? S.space : S.airs,
    to = l.filter(Q => Q !== P).sort((a, b) => b.g - a.g || b.pax - a.pax)[0];
  l.splice(l.indexOf(P), 1);
  const [cx, cy] = siteAt(P, P.n >> 1, P.w >> 1),
    was = district(cx, cy);
  let green = 0;
  for (let u = 0; u < P.n; u++)
    for (let w = 0; w < P.w; w++) {
      const [x, y] = siteAt(P, u, w),
        i = id(x, y);
      if (S.type[i] !== MARK || !HUBK.has(S.vr[i] % 100)) continue;
      S.type[i] = S.lvl[i] = 0;
      /* the runway becomes a long park, and the rest is up for building */
      if (hubOf(P, star).runs.includes(w) && R() < 0.75 && ++green) put(i, PARK, 1);
      dirty(x, y, 1);
    }
  jets = [];
  if (star) pads();
  nuisance();
  if (nearest(cx, cy)[1] > 12 && S.cen.length < 48 && !nu[id(cx, cy)]) addCentre(cx, cy, 0.4);
  say(
    star
      ? `The last rocket has flown from the old spaceport near ${was}. The starport has taken its trade, and the ground is given back to the city.`
      : `The old airport near ${was} closes: its passengers have moved to ${to && to.g > 2 ? 'the hub airport' : 'the newer airport'}.${green ? ' The runway becomes a park.' : ''}`,
    cx,
    cy
  );
}
const HUBK = new Set([20, 21, 22, 23, 24, 25, 26, 27, 56, 57, 58, 64, 65, 73, 74, 75, 76, 77, 78, 79]);
/* once a year: who flew from where, what shuts, and whether something bigger is needed */
function hubs(mk) {
  const er = S.era,
    p = S.pop;
  market(S.airs, 'a', flights());
  market(S.space, 's', launches());
  closures(S.airs, 'a');
  closures(S.space, 's');
  const best = l => l.reduce((m, P) => Math.max(m, P.g), 0),
    room = (l, k) => l.reduce((n, P) => n + ROOMY[k][P.g], 0),
    fresh = l => l.every(P => S.t - P.t > 168);
  if (p > 20000 && er >= 3 && S.t >= (S.noair || 0) && S.airs.length < 6 && fresh(S.airs)) {
    const g = er >= 6 && p > 160000 ? 3 : er >= 4 && p > 60000 ? 2 : 1;
    if (g > best(S.airs) || (S.airs.length < 4 && flights() > room(S.airs, 'a') * 0.9)) {
      const first = !S.airs.length;
      let q = 0;
      for (let h = g; h > 0 && !q; h--) {
        /* a smaller one will do, but not one that adds nothing */
        if (h < g && h < 2 && !first) break;
        if (h < g && h <= best(S.airs) && flights() < room(S.airs, 'a') * 0.9) break;
        /* the first one may be built on credit; the big ones wait until they can be paid for */
        const cost = [0, 20000, 70000, 200000][h];
        if (h > 1 && S.e.m < cost) continue;
        q = mk(cost, () => buildHub(0, h), '');
        if (q)
          say(
            h > 2
              ? `${S.name} opens a hub airport: two runways, two terminals and a station of its own.`
              : h > 1
                ? 'An international airport opens, planned from the start with its own dual carriageway and station.'
                : 'The airport opens to its first flight.',
            (q - 1) % N,
            ((q - 1) / N) | 0
          );
      }
      if (!q) S.noair = S.t + 36;
    }
  }
  if (er >= 5 && S.t >= (S.nopad || 0) && fresh(S.space)) {
    const g = er >= 7 && p > 120000 ? 2 : 1;
    if (g > best(S.space) && (g < 2 || S.e.m > 300000)) {
      const q = mk(
        g > 1 ? 300000 : 100000,
        () => buildHub(1, g),
        g > 1 ? 'The starport opens, with landing fields wide enough for a long-range starship.' : 'The spaceport opens: rockets will fly from here.'
      );
      if (!q) S.nopad = S.t + 36;
    }
  }
  for (const P of [...S.airs, ...S.space]) if (linkUp(P, mk)) break;
}

/* ---------- getting there ---------- */
/* One thing a year for each: first a dual carriageway into town, then one to the motorway, then lines straight to
   the biggest districts, wherever they are. True once something has been built. */
const hubName = P => (S.space.includes(P) ? (P.g > 1 ? 'the starport' : 'the spaceport') : P.g > 2 ? 'the hub airport' : 'the airport');
function linkUp(P, mk) {
  if (!P.gt) return 0;
  const [x, y] = P.gt,
    nm = hubName(P),
    star = S.space.includes(P),
    c0 = S.cen[0];
  P.ln ??= [];
  if (S.era >= 4 && !P.rd && !poor(6000)) {
    P.rd = 1;
    const c = P.g > 1 ? c0 : nearest(x, y)[0],
      p = along(x, y, c.x, c.y),
      n = p ? wide(p, 5) : 0;
    S.e.m -= n * 40;
    if (n > 7) {
      say(`A dual carriageway links ${nm} to ${c.n}.`, x, y);
      return 1;
    }
  }
  if (S.era >= 4 && P.g > 1 && !P.mw && !poor(6000)) {
    P.mw = 1;
    let b = -1,
      bd = 80;
    for (const i of roads) {
      const d = Math.hypot((i % N) - x, ((i / N) | 0) - y);
      if ((S.road[i] === 6 || S.road[i] === 2) && !water[i] && d < bd) {
        bd = d;
        b = i;
      }
    }
    const p = b >= 0 && bd > 5 && along(x, y, b % N, (b / N) | 0),
      n = p ? wide(p, 5) : 0;
    S.e.m -= n * 40;
    if (n > 7) {
      say(`${nm[0].toUpperCase() + nm.slice(1)} gets its own link to the motorway.`, x, y);
      return 1;
    }
  }
  const goal = star ? P.g * 2 - 1 : [0, 1, 3, 6][P.g];
  if (P.ln.length >= goal || (P.miss || 0) > 8 || !(knows('trams') || S.era > 3)) return 0;
  const c = [...S.cen]
    .filter(c => !P.ln.includes(c.n) && Math.hypot(c.x - x, c.y - y) > 9)
    .sort((a, b) => (b.p + b.j || 0) * (b === c0 ? 3 : 1) - (a.p + a.j || 0) * (a === c0 ? 3 : 1))[P.miss || 0];
  if (!c) return 0;
  const fast = S.era >= 6 && c === c0 && P.g > 1,
    kinds = [fast && 0, knows('tunnels') && 3, 1].filter(k => k !== false);
  if (S.e.m < 30000) return 0;
  for (const k of kinds)
    if (mk([30000, 6000, 0, 14000][k], () => maglev(x, y, k, c.x, c.y), '')) {
      P.ln.push(c.n);
      say(`${['A maglev', 'An elevated railway', '', 'A metro line'][k]} now runs straight from ${c.n} to ${nm}.`, x, y);
      return 1;
    }
  P.miss = (P.miss || 0) + 1;
  return 0;
}
/* what the airports are worth to trade and tourism, in small airports */
const airWorth = () => S.airs.reduce((n, P) => n + [0, 1, 3, 7][P.g], 0);

/* ---------- the starship ---------- */
/* one at a time: down out of the sky, a long glide, then settling on its legs; half a minute later up and away */
let vessel = null,
  vesselT = 12;
function sail(dt) {
  if (!vessel) {
    if (calm || (vesselT -= dt) > 0) return;
    vesselT = 25 + rnd() * 30;
    const l = fields5();
    if (!l.length) return;
    const [x, y] = l[(rnd() * l.length) | 0],
      /* along whichever axis has more map to come in over */
      ax = Math.min(x, N - x) > Math.min(y, N - y) ? 0 : 1;
    vessel = { x: x + 0.5, y: y + 0.5, ax, t: 0 };
    if (rnd() < 0.35) news('A long-range starship is cleared to land at the starport.', x, y);
  }
  const v = vessel,
    was = v.t;
  v.t += dt;
  const { t } = v;
  let d = 0,
    z = 0;
  if (t < 12) {
    d = -46 * (1 - t / 12) ** 2;
    z = 70 + 330 * (1 - t / 12) ** 1.6;
  } else if (t < 18) z = 70 * (1 - (t - 12) / 6) ** 2;
  else if (t < 46) z = 0;
  else if (t < 51) z = 70 * ((t - 46) / 5) ** 2;
  else {
    d = 1.1 * (t - 51) ** 2.2;
    z = 70 + 7 * (t - 51) ** 2;
  }
  v.a = v.x + (v.ax ? 0 : d);
  v.b = v.y + (v.ax ? d : 0);
  v.z = z;
  v.legs = t > 9 && t < 52 ? 1 : 0;
  v.f = clamp(t / 2.5, 0, 1);
  if (((t > 15 && t < 18.4) || (t > 45.6 && t < 48)) && puffs.length < 260) {
    const q = rnd() * 6.28,
      [px, py] = scr(v.x + Math.cos(q) * 1.9, v.y + Math.sin(q) * 1.3);
    puffs.push({ x: px, y: py, l: 1.1 });
  }
  if (was < 46 && t >= 46 && rnd() < 0.3) news('The starship lifts off, outbound for the long dark.', v.x | 0, v.y | 0);
  if (t > 75 || v.a > N || v.b > N) vessel = null;
}
function drawVessel(v) {
  const n = night > 0.5;
  X.globalAlpha = aloft(v.a, v.b, v.z + 40) * v.f;
  if (X.globalAlpha > 0) {
    flyCraft('starship', v.legs, v.a, v.b, v.z, v.ax ? 0 : 1, v.ax ? 1 : 0);
    if (n || v.z > 0) {
      /* the engine pods glow, more when they are working */
      const w = v.z > 0 ? 26 : 14;
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha *= v.z > 0 ? 0.5 : 0.3;
      for (const s of [1, -1]) {
        const [x, y] = scr(v.a + (v.ax ? 0.95 * s : -2.2), v.b + (v.ax ? -2.2 : 0.95 * s), v.z + 22);
        X.drawImage(glow, x - w, y - w * 0.7, w * 2, w * 1.4);
      }
      X.globalCompositeOperation = 'source-over';
    }
  }
  X.globalAlpha = 1;
}
