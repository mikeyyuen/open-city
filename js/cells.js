/* Neighbourhood figures on a coarse grid: one cell is 8x8 tiles. People, jobs, pollution, crime, cover by
   services and happiness all live here, are rebuilt at every census, and are never saved. */
const CN = N / 8,
  CC = CN * CN;
const CELL = 'pop jobs ind green built land poll crime happy school second health police culture park traffic transit'.split(' ');
const cell = Object.fromEntries(CELL.map(k => [k, new Float32Array(CC)]));
const cellOf = i => ((i / N) >> 3) * CN + ((i % N) >> 3);
/* tiles of every landmark kind that is finished and in use */
let sites = [];
/* wonders still going up, by the tile their sprite stands on: tile -> 0..1 */
const wip = new Map();

/* what each public service covers: tile kinds, people per building, reach in cells, population it starts at, cost */
const SERV = [
  { id: 'school', k: 28, cap: 8000, r: 1.7, from: 350, cost: 300, name: 'Primary schools', one: 'primary school' },
  { id: 'police', k: 60, cap: 20000, r: 2.4, from: 1500, cost: 500, name: 'Police stations', one: 'police station' },
  { id: 'health', k: 31, cap: 25000, r: 2.8, from: 2500, cost: 1200, name: 'Hospitals', one: 'hospital' },
  { id: 'second', k: 61, cap: 30000, r: 3.2, from: 4000, cost: 900, name: 'Secondary schools', one: 'secondary school' },
  { id: 'culture', k: 30, cap: 45000, r: 3, from: 6000, cost: 800, name: 'Libraries', one: 'library' }
];
const DIRTY = { 14: 34, 46: 10, 44: 4, 42: 4, 24: 3, 50: 2, 51: 2, 54: 2, 55: 3, 27: 5 };

function cellsReset() {
  for (const k of ['pop', 'jobs', 'ind', 'green', 'built', 'land']) cell[k].fill(0);
  sites = Array.from({ length: 100 }, () => []);
}
const blurA = new Float32Array(CC);
/* one pass of a 3x3 blur, leaning with the prevailing wind */
function blur(a) {
  const wx = hash(1, 2, 55) < 0.5 ? 1 : -1;
  blurA.set(a);
  for (let y = 0; y < CN; y++)
    for (let x = 0; x < CN; x++) {
      const at = (p, q) => (p < 0 || q < 0 || p >= CN || q >= CN ? 0 : blurA[q * CN + p]);
      a[y * CN + x] = at(x, y) * 0.4 + at(x - wx, y) * 0.24 + at(x + wx, y) * 0.08 + at(x, y - 1) * 0.14 + at(x, y + 1) * 0.14;
    }
}
/* spread the reach of buildings over the grid; returns nothing below zero or above one */
function spread(out, list, r, w = 1) {
  out.fill(0);
  const m = Math.ceil(r * 2);
  for (const i of list) {
    const cx = (i % N) >> 3,
      cy = (i / N) >> 3;
    for (let y = Math.max(0, cy - m); y <= Math.min(CN - 1, cy + m); y++)
      for (let x = Math.max(0, cx - m); x <= Math.min(CN - 1, cx + m); x++) out[y * CN + x] += w * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r));
  }
  for (let k = 0; k < CC; k++) if (out[k] > 1) out[k] = 1;
}
const servCap = s => sites[s.k].length * s.cap * (1 + S.era * 0.2);
function cellsUpdate() {
  const c = cell,
    W = S.wel;
  for (const s of SERV) {
    spread(c[s.id], sites[s.k], s.r, 1.25);
    const ratio = S.pop ? Math.min(1, servCap(s) / S.pop) : 1;
    if (ratio < 1) for (let k = 0; k < CC; k++) c[s.id][k] *= ratio;
  }
  /* pollution: what is put out, less what trees take in, carried on the wind */
  const clean = (law('air') ? 0.7 : 1) * (knows('filters') ? 0.65 : 1) * (knows('capture') ? 0.5 : 1),
    car = knows('ev') ? 0.25 : 1;
  for (let k = 0; k < CC; k++) c.poll[k] = c.poll[k] * 0.35 + c.ind[k] * 0.55 * clean + c.traffic[k] * 1.6 * car + c.pop[k] * 0.0006 * (S.era < 4 ? 1.6 : 0.5);
  for (const k in DIRTY) for (const i of sites[k]) c.poll[cellOf(i)] += DIRTY[k] * clean;
  blur(c.poll);
  blur(c.poll);
  let pw = 0,
    hw = 0,
    cw = 0,
    cong = 0;
  const cover = Object.fromEntries(SERV.map(s => [s.id, 0])),
    jobless = S.jobless ?? 0.05,
    edu = S.ppl.edu;
  for (let k = 0; k < CC; k++) {
    c.poll[k] = Math.max(0, c.poll[k] - c.green[k] * 0.05);
    c.park[k] = Math.min(1, c.green[k] / 9);
  }
  for (let k = 0; k < CC; k++) {
    const p = c.pop[k],
      foul = Math.min(1, c.poll[k] / 14);
    const crime = clamp(
      0.22 + Math.min(0.3, p / 40000) + jobless * 1.8 - c.police[k] * 0.3 - edu * 0.18 - c.culture[k] * 0.04 + (law('night') ? 0.03 : 0),
      0.02,
      1
    );
    c.crime[k] = p ? crime : 0;
    const want = (s, on) => (S.pop < on ? 1 : s);
    c.happy[k] = p
      ? clamp(
          0.24 +
            0.09 * want(c.school[k], 350) +
            0.06 * want(c.second[k], 4000) +
            0.12 * want(c.health[k], 2500) +
            0.05 * want(c.culture[k], 6000) +
            0.12 * c.park[k] +
            0.08 * c.transit[k] -
            0.3 * foul -
            0.3 * crime -
            0.14 * Math.min(1, c.traffic[k] / 3) +
            0.12 * S.gr +
            (law('hours') ? 0.04 : 0) +
            (law('income') ? 0.04 : 0),
          0,
          1
        )
      : 0;
    if (!p) continue;
    pw += p * Math.min(1, c.poll[k] / 14);
    hw += p * c.happy[k];
    cw += p * crime;
    cong += p * Math.min(1, c.traffic[k] / 3);
    for (const s of SERV) cover[s.id] += p * c[s.id][k];
  }
  const q = S.pop || 1;
  W.poll = pw / q;
  W.happy = S.pop ? hw / q : 0.6;
  W.crime = cw / q;
  W.cong = cong / q;
  for (const s of SERV) W[s.id] = cover[s.id] / q;
  districts();
}
/* sums per district: every cell belongs to its nearest centre */
let cellCen = new Uint16Array(CC),
  cellCenOf = null,
  cellCenN = -1;
function districts() {
  for (const d of S.cen) d.p = d.h = d.j = d.f = d.v = d.k = 0;
  /* districts are only ever added, so which one a cell belongs to is worked out again only when one is */
  if (cellCenOf !== S.cen || cellCenN !== S.cen.length) {
    cellCenOf = S.cen;
    cellCenN = S.cen.length;
    for (let k = 0; k < CC; k++) cellCen[k] = S.cen.indexOf(nearest((k % CN) * 8 + 4, ((k / CN) | 0) * 8 + 4)[0]);
  }
  for (let k = 0; k < CC; k++) {
    const p = cell.pop[k],
      j = cell.jobs[k];
    if (!p && !j) continue;
    const d = S.cen[cellCen[k]];
    d.p += p;
    d.j += j;
    d.h += p * cell.happy[k];
    d.f += p * Math.min(1, cell.poll[k] / 14);
    d.k += p * cell.crime[k];
    d.v = Math.max(d.v, cell.land[k] / Math.max(6, cell.built[k]));
  }
  for (const d of S.cen) for (const q of ['h', 'f', 'k']) d[q] = d.p ? +(d[q] / d.p).toFixed(3) : 0;
}
/* The council looks for the cell with most people and least cover, and builds there. */
function publicServices(mk) {
  for (const s of SERV) {
    if (S.pop < s.from) continue;
    const short = servCap(s) < S.pop * 1.05,
      thin = (S.wel[s.id] || 0) < 0.62;
    if (!short && !(thin && S.t % 24 === 0 && sites[s.k].length < 4 + S.pop / (s.cap * 0.5))) continue;
    for (let n = 0; n < 1 + S.pop / 90000; n++) {
      if (n && servCap(s) + n * s.cap > S.pop * 1.05) break;
      let b = -1,
        bs = 0;
      for (let k = 0; k < CC; k++) {
        const w = cell.pop[k] * (1.05 - cell[s.id][k]) * (0.8 + R() * 0.4);
        if (w > bs) {
          bs = w;
          b = k;
        }
      }
      if (b < 0) break;
      const x = (b % CN) * 8 + 4,
        y = ((b / CN) | 0) * 8 + 4,
        first = !sites[s.k].length,
        q = mk(s.cost, () => civic({ x, y }, s.k), '');
      if (!q) break;
      spread(cell[s.id], [...sites[s.k], q - 1], s.r, 1.25);
      sites[s.k].push(q - 1);
      if (first) say(`The first ${s.one} opens, in ${nearest(x, y)[0].n}.`, (q - 1) % N, ((q - 1) / N) | 0);
      else if (R() < 0.06) say(`A new ${s.one} opens in ${nearest(x, y)[0].n}.`, (q - 1) % N, ((q - 1) / N) | 0);
    }
  }
}
