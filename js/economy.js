/* Land value, census, services, money and trade. */
/* what a tile does for the ground within two tiles of it */
function amenity(j) {
  const t = S.type[j];
  if (t === PARK) return 0.05;
  if (t === IND) return -0.022;
  if (water[j]) return 0.008;
  if (t !== MARK) return 0;
  const k = S.vr[j] % 100;
  return k < 20 || (k > 27 && k < 37) ? 0.04 : k === 44 || k === 46 || k === 42 || k === 14 ? -0.03 : 0;
}
/* Land value for rows y0 to y1: distance to every centre, then what is nearby. Written row by row with running
   sums, because this is the busiest loop in the simulation. */
const rowMax = new Float64Array(N),
  rowSum = new Float64Array(N),
  cols = new Float64Array(N),
  amRows = Array.from({ length: 5 }, () => new Float64Array(N));
function fields(y0 = 0, y1 = N) {
  const rad = 4.5 + Math.min(S.t / 300, 6) + Math.min(10, Math.sqrt(S.pop) / 42);
  const cs = S.cen.map((c, k) => ({
    x: c.x,
    y: c.y,
    g: Math.min(k ? 0.6 + ((c.x * 7 + c.y * 3) % 10) * 0.045 : 1, c.w + (S.t - c.t) / 600),
    r: k ? rad * (0.5 + ((c.x * 3 + c.y * 5) % 7) * 0.04) : rad
  }));
  const amRow = y => {
    const r = amRows[(y + 5) % 5];
    if (y < 0 || y >= N) r.fill(0);
    else for (let x = 0, j = y * N; x < N; x++, j++) r[x] = amenity(j);
  };
  for (let y = y0 - 2; y < y0 + 2; y++) amRow(y);
  for (let y = y0; y < y1; y++) {
    amRow(y + 2);
    rowMax.fill(0);
    rowSum.fill(0);
    for (const c of cs) {
      const r2 = c.r * c.r,
        dy = (y - c.y) ** 2,
        h = 12 * r2 - dy;
      if (h < 0) continue;
      const w = Math.sqrt(h),
        xa = Math.max(0, Math.ceil(c.x - w)),
        xb = Math.min(N - 1, Math.floor(c.x + w));
      for (let x = xa; x <= xb; x++) {
        const q = Math.exp(-((x - c.x) ** 2 + dy) / (6 * r2)),
          v = c.g * q * q * q;
        if (v > rowMax[x]) rowMax[x] = v;
        rowSum[x] += 0.12 * c.g * q * q;
      }
    }
    for (let x = 0; x < N; x++) cols[x] = amRows[0][x] + amRows[1][x] + amRows[2][x] + amRows[3][x] + amRows[4][x];
    let near = cols[0] + cols[1];
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      near += (x + 2 < N ? cols[x + 2] : 0) - (x > 2 ? cols[x - 3] : 0);
      if (hill[i] || (water[i] && !S.road[i])) val[i] = 0;
      else if (zone[i]) val[i] = 0.25;
      else {
        let v = rowMax[x] + Math.min(rowSum[x], 0.5);
        if (v > 0.02) v += near;
        val[i] = v > 0.02 ? clamp(v + (nz[i] - 0.5) * 0.35, 0, 1.6) : 0;
      }
    }
  }
}
const PEOPLE = [0, 5, 16, 70, 190, 430, 900],
  JOBS = [0, 3, 8, 30, 90, 220, 500],
  IJ = [0, 6, 16, 40];
const ppl = i => (S.type[i] === RES ? Math.round(PEOPLE[S.lvl[i]] * (0.8 + (S.vr[i] % 7) / 15)) : 0);
function census() {
  let p = 0,
    j = 0,
    v = 0,
    ij = 0,
    cj = 0,
    fm = 0,
    ur = 0;
  const c = [0, 0, 0, 0],
    n = new Array(64).fill(0);
  S.nr = roads.length;
  for (let i = 0; i < A; i++) {
    const t = S.type[i];
    if (S.road[i]) {
      if (val[i] > 0.05) ur++;
      continue;
    }
    if (t === RES) {
      p += ppl(i);
      c[1] += S.lvl[i];
    } else if (t === COM) {
      const q = JOBS[S.lvl[i]];
      j += q;
      cj += q;
      c[2] += S.lvl[i];
    } else if (t === IND) {
      const q = IJ[S.lvl[i]];
      j += q;
      ij += q;
      c[3] += S.lvl[i];
    } else if (t === MARK) {
      if (S.vr[i] < 64) n[S.vr[i]]++;
    } else {
      if (t === FARM) fm++;
      if (((!t && val[i] > 0.05) || (t === FARM && val[i] > 0.16)) && landAt(i % N, (i / N) | 0) && nearRoad(i % N, (i / N) | 0)) v++;
    }
  }
  S.pop = p;
  S.jobs = j;
  S.cap = c;
  S.vac = v;
  S.ur = ur;
  S.cnt = n;
  S.farms = fm;
  S.ij = ij;
  S.cj = cj;
  services();
}
/* ---------- services, money and trade ---------- */
const localFood = () => {
  const n = S.cnt;
  return S.farms * 14 + n[12] * 4000 + n[48] * 2500 + n[49] * 30000 + n[47] * 1500;
};
function services() {
  const n = S.cnt,
    p = S.pop,
    E = S.e,
    on = k => (p > k ? 1 : 0);
  S.fd = localFood();
  S.sv = {
    p: [(n[14] * 30000 * (E.fu ?? 1) + n[8] * 2500 + n[37] * 4000 + n[38] * 220000 + n[39] * 900000 + n[46] * 25000) | 0, (on(1200) * (p + S.jobs * 0.5)) | 0],
    w: [1500 + n[32] * 6000 + n[41] * 45000 + n[43] * 400000, on(300) * p],
    s: [2500 + n[42] * 120000, on(1500) * p],
    r: [2000 + n[44] * 12000 + n[45] * 50000 + n[46] * 90000, on(800) * p],
    f: [(localFood() + (E.fi || 0)) | 0, on(1000) * p]
  };
  let g = 1;
  for (const k in S.sv) {
    const [a, b] = S.sv[k];
    if (b) g = Math.min(g, a / b);
  }
  S.gr = clamp(g, 0.35, 1) ** 1.5;
}
function econ() {
  const E = S.e,
    p = S.pop,
    n = S.cnt,
    goods = (S.ij || 0) * 2.2 - p * 0.35,
    food = localFood() - (p > 1000 ? p : 0),
    fuel = n[14] * 5000,
    tech = S.era >= 4 ? (S.cj || 0) * 0.12 : 0;
  const wEx = Math.max(0, goods) + Math.max(0, food) + tech,
    wIm = Math.max(0, -goods) + Math.max(0, -food) + fuel,
    cap = 1500 + S.hw.length * 12000 + (S.rail.length > 12 ? 25000 : 0) + S.ports.length * 90000 + S.airs.length * 8000,
    f = Math.min(1, cap / (wEx + wIm + 1));
  E.ex = (wEx * f) | 0;
  E.im = (wIm * f) | 0;
  E.cap = cap;
  E.f = f;
  E.fi = (Math.max(0, -food) * f) | 0;
  E.fu = fuel ? Math.max(0.5, f) : 1;
  let marks = 0;
  for (let k = 0; k < 37; k++) marks += n[k] || 0;
  E.m = Math.min(150000 + p * 3, E.m + ((p * 0.12 + S.jobs * 0.08 + E.ex * 0.25 + marks * (S.airs.length ? 30 : 10)) | 0) - ((E.im * 0.25 + p * 0.04) | 0));
}
