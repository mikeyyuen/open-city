/* Shared helpers, constants and world state. Loaded first: everything after it can use these names. */
/* report tabs that live beside the thing they report on; report.js collects them */
const TABS_LATER = {};
const $ = i => document.getElementById(i);
/* ---------- world ---------- */
const N = 320,
  OFF = 88,
  A = N * N,
  HW = 24,
  HH = 12,
  EDGE = 7,
  DIR = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1]
  ];
const RES = 1,
  COM = 2,
  IND = 3,
  PARK = 4,
  FARM = 5,
  MARK = 6;
/* a desert region keeps its sand and palms all year */
let dry = false;
const snowy = () => season === 3 && !dry;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed,
  rs,
  S,
  nz,
  water,
  sand,
  wd,
  forest,
  hill,
  hm,
  hv,
  rail,
  val,
  bornT,
  roads = [],
  poi = null,
  magD,
  zone,
  nu,
  stn,
  ships = [],
  mgs = [],
  jets = [],
  flyers = [],
  rockets = [],
  rkT = 20;
const id = (x, y) => y * N + x,
  inn = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const R = () => {
  rs = (rs + 0x6d2b79f5) | 0;
  let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = a => a[(R() * a.length) | 0],
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => {
  v = clamp((v - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};
const hash = (x, y, k = 0) => {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(k + seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y, k) => {
  const a = Math.floor(x),
    b = Math.floor(y),
    f = x - a,
    g = y - b,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return (hash(a, b, k) * (1 - u) + hash(a + 1, b, k) * u) * (1 - v) + (hash(a, b + 1, k) * (1 - u) + hash(a + 1, b + 1, k) * u) * v;
};
const fbm = (x, y, k) => noise(x, y, k) * 0.55 + noise(x * 2.1, y * 2.1, k + 1) * 0.3 + noise(x * 4.3, y * 4.3, k + 2) * 0.15;
const buildable = (x, y) => x >= EDGE && y >= EDGE && x < N - EDGE && y < N - EDGE;
/* dry, level ground that may be built on: never water, hills, the railway or a nature reserve */
const landAt = (x, y) => buildable(x, y) && !water[id(x, y)] && !hill[id(x, y)] && !rail[id(x, y)] && belt[id(x, y)] !== 2;
const roadAt = (x, y) => inn(x, y) && S.road[id(x, y)],
  railAt = (x, y) => inn(x, y) && rail[id(x, y)];
const nearRoad = (x, y) => DIR.some(([a, b]) => roadAt(x + a, y + b) && !water[id(x + a, y + b)]);
const year = () => ((S.t / 12) | 0) + 1;
