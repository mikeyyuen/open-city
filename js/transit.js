/* Getting about: traffic on the streets, boulevards, trams, the metro, suburban stations. */
/* kinds of line in S.mk: name, speed in tiles a second, colour, tiles between stops, how far a stop reaches (cells), pull */
const LINE = [
  ['Maglev', 8, '#0a8ea0', 0, 1.2, 0.8],
  ['Elevated railway', 4.5, '#b8322a', 8, 1, 0.7],
  ['Tram', 3, '#2e8b3d', 5, 0.8, 0.55],
  ['Metro', 0, '#2f5fa8', 6, 1.2, 0.95]
];
let traffic = new Float32Array(A),
  tramD = new Uint8Array(A),
  flow = new Float32Array(A),
  flowAt = 0,
  stops = [];
const walkOnly = i => S.road[i] === 4;

/* low nibble of magD: maglev directions; high nibble: elevated railway. stn: 1 elevated, 2 tram stop, 4 metro */
function magBuild() {
  magD.fill(0);
  stn.fill(0);
  tramD.fill(0);
  stops = [];
  S.fleet = 0;
  S.mags.forEach((L, q) => {
    const k = S.mk[q] || 0,
      gap = LINE[k][3],
      n = L.length;
    S.fleet += n * [14, 8, 5, 16][k];
    for (let j = 0; j < n; j++) {
      const a = L[j];
      if ((gap ? j % gap === 0 || j === n - 1 : j === 0 || j === n - 1) && !(k > 1 && water[a])) {
        if (k) stn[a] |= [0, 1, 2, 4][k];
        stops.push([a, k]);
      }
      if (j === n - 1 || k === 3) continue;
      const b = L[j + 1],
        d = DIR.findIndex(([p, r]) => a + p + r * N === b);
      if (d < 0) continue;
      const D = k === 2 ? tramD : magD,
        sh = k === 1 ? 4 : 0;
      D[a] |= 1 << (d + sh);
      D[b] |= 1 << (((d + 2) % 4) + sh);
    }
  });
  reach();
}
function reach() {
  cell.transit.fill(0);
  const add = (i, r, w) => {
    const cx = (i % N) >> 3,
      cy = (i / N) >> 3;
    for (let y = Math.max(0, cy - 3); y <= Math.min(CN - 1, cy + 3); y++)
      for (let x = Math.max(0, cx - 3); x <= Math.min(CN - 1, cx + 3); x++) {
        const k = y * CN + x;
        cell.transit[k] = Math.min(1, cell.transit[k] + w * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r)));
      }
  };
  for (const [i, k] of stops) add(i, LINE[k][4], LINE[k][5]);
  for (let i = 0; i < A; i++) if (S.type[i] === MARK && (S.vr[i] === 9 || S.vr[i] === 66 || S.vr[i] === 67 || S.vr[i] === 74)) add(i, 1.4, 0.9);
}

/* Commuting. At each census one district takes a turn: a breadth-first search spreads out from it along the
   streets, then everyone within range walks back down the tree, so each street carries all those upstream of it. */
const treeP = new Int32Array(A),
  treeQ = new Int32Array(A),
  treeL = new Float32Array(A),
  treeD = new Uint16Array(A),
  ROOM = [0, 1, 3, 2.2, 1, 4.5, 8];
function commute() {
  if (!S.cen.length || !roads.length) return;
  if (flowAt >= S.cen.length) {
    flowAt = 0;
    for (const i of roads) {
      traffic[i] = traffic[i] * 0.3 + (flow[i] / ROOM[S.road[i]]) * 0.7;
      flow[i] = 0;
    }
    cell.traffic.fill(0);
    for (const i of roads) cell.traffic[cellOf(i)] += Math.max(0, traffic[i] - 0.35) * 0.3;
  }
  const c = S.cen[flowAt++];
  let root = -1,
    bd = 1e9;
  for (let y = c.y - 4; y <= c.y + 4; y++)
    for (let x = c.x - 4; x <= c.x + 4; x++)
      if (roadAt(x, y) && Math.abs(x - c.x) + Math.abs(y - c.y) < bd) {
        bd = Math.abs(x - c.x) + Math.abs(y - c.y);
        root = id(x, y);
      }
  if (root < 0) return;
  treeP.fill(-2);
  treeP[root] = -1;
  treeQ[0] = root;
  treeD[root] = 0;
  let n = 1;
  for (let h = 0; h < n; h++) {
    const i = treeQ[h],
      d = treeD[i] + 1;
    if (d > 70) break;
    for (const s of [1, N, -1, -N]) {
      const j = i + s;
      if (j < 0 || j >= A || !S.road[j] || treeP[j] !== -2) continue;
      treeP[j] = i;
      treeD[j] = d;
      treeL[j] = 0;
      treeQ[n++] = j;
    }
  }
  treeL[root] = 0;
  const drive = [0, 0.12, 0.25, 0.55, 1, 1, 0.85, 0.75, 0.7, 0.65][S.era] * (law('charge') ? 0.8 : 1) * (law('cycle') ? 0.9 : 1);
  const draw = ((c.j || 0) + 40) / (S.jobs + 400);
  for (let h = n - 1; h > 0; h--) {
    const i = treeQ[h];
    let p = 0;
    for (const s of [1, N, -1, -N]) {
      const j = i + s,
        t = S.type[j];
      if (t === RES) p += ppl(j) * 0.4;
      else if (t === IND) p += IJ[S.lvl[j]] * 0.3;
    }
    if (p) treeL[i] += (p * drive * draw * (1 - 0.7 * cell.transit[cellOf(i)])) / (1 + (treeD[i] / 22) ** 2);
    flow[i] += treeL[i] / 160;
    treeL[treeP[i]] += treeL[i];
  }
}

const lines = k => S.mk.reduce((n, q, j) => n + ((q || 0) === k && S.mags[j] ? 1 : 0), 0);
/* the pair of districts a new line would do most for */
function bestPair(lo, hi, kind) {
  const linked = (a, c) =>
    S.mags.some((L, k) => (S.mk[k] || 0) === kind && [a, c].every(d => [L[0], L[L.length - 1]].some(i => Math.hypot((i % N) - d.x, ((i / N) | 0) - d.y) < 6)));
  let b = null,
    bs = 0;
  const big = [...S.cen]
      .filter(c => c.p + c.j > 400)
      .sort((a, c) => c.p + c.j - a.p - a.j)
      .slice(0, 14),
    at = c => cell.transit[cellOf(id(c.x, c.y))];
  for (const a of big)
    for (const c of big) {
      const d = Math.hypot(a.x - c.x, a.y - c.y);
      if (a === c || d < lo || d > hi || linked(a, c)) continue;
      const s = Math.sqrt((a.p + a.j) * (c.p + c.j)) * (2.1 - at(a) - at(c)) * (0.8 + R() * 0.4) * (a === S.cen[0] || c === S.cen[0] ? 1.4 : 1);
      if (s > bs) {
        bs = s;
        b = [a, c];
      }
    }
  return b;
}
function transit(mk) {
  const p = S.pop;
  if (S.era >= 3) widen();
  widerRoads();
  if (S.t % 24 === 0 && S.era >= 3 && knows('trams') && (law('trams') || p > 60000) && lines(2) < Math.min(9, 1 + p / 26000)) {
    const q = bestPair(8, 40, 2);
    if (q && mk(5000, () => maglev(q[0].x, q[0].y, 2, q[1].x, q[1].y), '')) say(`Trams start running between ${q[1].n} and ${q[0].n}.`, q[0].x, q[0].y);
  }
  if (S.t % 36 === 12 && S.era >= 4 && knows('tunnels') && lines(3) - S.airs.concat(S.space).reduce((n, P) => n + P.ln.length, 0) < Math.min(8, p / 45000)) {
    const q = bestPair(16, 75, 3);
    if (q && mk(26000, () => maglev(q[0].x, q[0].y, 3, q[1].x, q[1].y), ''))
      say(
        lines(3) > 1
          ? `Metro line ${lines(3)} opens from ${q[1].n} to ${q[0].n}.`
          : `The first metro trains run under the streets, from ${q[1].n} to ${q[0].n}.`,
        q[0].x,
        q[0].y
      );
  }
  if (S.t % 24 === 12 && S.era >= 3 && S.rail.length > 12) halts(mk);
  if (!sites[66].length && lines(2) + lines(3) + lines(1) > 4)
    mk(4000, () => civic(S.cen[0], 66), 'A great interchange brings trams, metro and buses under one roof.');
  if (law('square') && !S.walk) walkStreets();
}
/* the most crowded streets are widened into boulevards */
function widen() {
  const l = roads
    .filter(i => S.road[i] === 1 && traffic[i] > 1 && !water[i] && !rail[i])
    .sort((a, b) => traffic[b] - traffic[a])
    .slice(0, 70);
  if (l.length < 6 || S.e.m < 0) return;
  for (const i of l) {
    S.road[i] = 3;
    dirty(i % N, (i / N) | 0, 1);
  }
  S.e.m -= l.length * 15;
  const i = l[0];
  if (!S.done.includes('bv')) {
    S.done.push('bv');
    say(`The busiest streets of ${district(i % N, (i / N) | 0)} are widened into tree-lined boulevards.`, i % N, (i / N) | 0);
  }
}
/* districts the main line runs past get a station of their own */
function halts(mk) {
  for (const c of S.cen) {
    if (c.halt || (c.p || 0) < 900) continue;
    let b = -1,
      bd = 8;
    for (const i of S.rail) {
      if (water[i]) continue;
      const x = i % N,
        y = (i / N) | 0,
        d = Math.hypot(x - c.x, y - c.y);
      if (d > bd) continue;
      for (const [p, q] of DIR) {
        const j = id(x + p, y + q);
        if (landAt(x + p, y + q) && !S.road[j] && S.type[j] !== MARK && nearRoad(x + p, y + q)) {
          bd = d;
          b = j;
        }
      }
    }
    if (b < 0) continue;
    if (sites[9].some(i => Math.hypot((i % N) - (b % N), ((i / N) | 0) - ((b / N) | 0)) < 9)) {
      c.halt = 1;
      continue;
    }
    /* a district that cannot pay for its station this year asks again */
    if (!mk(1500, () => (put(b, MARK, 1), (S.vr[b] = 9), b + 1), '')) continue;
    c.halt = 1;
    reach();
    say(`${c.n} gets a railway station of its own.`, b % N, (b / N) | 0);
    return;
  }
}
/* the heart of the old town is closed to cars and paved over */
function walkStreets() {
  const c = S.keep || S.cen[0],
    r = 4,
    l = [];
  for (let y = c.y - r; y <= c.y + r; y++)
    for (let x = c.x - r; x <= c.x + r; x++) {
      const i = id(x, y);
      if (inn(x, y) && S.road[i] === 1 && !water[i] && !rail[i] && !tramD[i] && Math.hypot(x - c.x, y - c.y) <= r) l.push(i);
    }
  S.walk = 1;
  if (l.length < 6) return;
  for (const i of l) {
    S.road[i] = 4;
    dirty(i % N, (i / N) | 0, 1);
  }
  say(`Cars are kept out of the old streets around ${nearest(c.x, c.y)[0].n}, and café tables take their place.`, c.x, c.y);
}
const roadName = i => {
  const r = S.road[i],
    over = water[i] ? 1 : 0;
  if (stn[i] & 4) return 'Metro station';
  if (stn[i] & 1) return 'Elevated railway station';
  if (stn[i] & 2) return 'Tram stop';
  return over
    ? 'Bridge'
    : r > 4
      ? r > 5
        ? 'Motorway'
        : 'Dual carriageway'
      : r === 2
        ? 'Trunk road'
        : r === 3
          ? 'Boulevard'
          : r === 4
            ? 'Pedestrian street'
            : magD[i] > 15
              ? 'Street under the elevated railway'
              : magD[i]
                ? 'Street under the maglev line'
                : tramD[i]
                  ? 'Tram street'
                  : 'Street';
};
const roadNote = i =>
  walkOnly(i)
    ? ' No cars here.'
    : traffic[i] > 1.2
      ? ' Jammed at busy times.'
      : traffic[i] > 0.6
        ? ' Busy.'
        : traffic[i] > 0.15
          ? ' Traffic flows freely.'
          : ' Quiet.';
TABS_LATER.Travel = () => {
  const P = S.wel,
    share = clamp(cellsMean('transit') * 0.62, 0, 0.8),
    walk = clamp(0.5 - S.era * 0.05 + (law('cycle') ? 0.08 : 0) + (law('square') ? 0.03 : 0), 0.1, 0.9) * (1 - share),
    car = Math.max(0, 1 - share - walk);
  const name = k => `${LINE[k][0]}${k === 1 || k === 0 ? '' : ' line'}`;
  return (
    para('How people get to work.') +
    meter('By car', car, '', 0) +
    meter('Public transport', share, '', 0) +
    meter('On foot or by bike', walk, '', 0) +
    h3('On the streets') +
    facts([
      ['Streets', fmt(S.nr) + ' tiles'],
      ['Boulevards', fmt(roads.filter(i => S.road[i] === 3).length) + ' tiles'],
      ['Dual carriageways', fmt(roads.filter(i => S.road[i] === 5).length >> 1) + ' tiles long'],
      ['Motorways', fmt(roads.filter(i => S.road[i] === 6).length >> 1) + ' tiles long'],
      ['Living beside heavy traffic', pct(P.cong)],
      ['Railway stations', fmt(sites[9].length)],
      ['Container ports', S.ports.length]
    ]) +
    (S.airs.length + S.space.length
      ? h3('Airports and spaceports') +
        `<ul class="plain">${[...S.airs, ...S.space]
          .map(P => {
            const star = S.space.includes(P),
              nm = star ? ['', 'Spaceport', 'Starport'][P.g] : ['', 'Airport', 'International airport', 'Hub airport'][P.g];
            return `<li><b>${nm}</b> near ${esc(district(P.x + 2, P.y + 2))}: ${fmt(P.pax || 0)} passengers a year, ${pct(P.use || 0)} full${P.ln.length ? `, straight lines to ${esc(P.ln.join(', '))}` : ''}${P.low > 1 ? '. Losing its trade, and may close' : ''}</li>`;
          })
          .join('')}</ul>` +
        facts([['Homes still under the noise', fmt(S.under || 0)]])
      : '') +
    (S.ferry.length
      ? h3('Ferries') +
        `<ul class="plain">${S.ferry.map(L => `<li>${esc(district(L[0] % N, (L[0] / N) | 0))} to ${esc(district(L[L.length - 1] % N, (L[L.length - 1] / N) | 0))}, ${L.length} tiles</li>`).join('')}</ul>`
      : '') +
    h3('Lines') +
    (S.mags.length
      ? `<ul class="plain">${S.mags
          .map((L, k) => {
            const q = S.mk[k] || 0,
              a = L[0],
              b = L[L.length - 1],
              n = i => district(i % N, (i / N) | 0);
            return `<li><b class="dot" style="background:${LINE[q][2]}"></b><b>${name(q)}</b>: ${esc(n(b))} to ${esc(n(a))}, ${L.length} tiles</li>`;
          })
          .join('')}</ul>`
      : para('No trams, metro or elevated railways yet.'))
  );
};
/* mean of a grid over the people living in it */
function cellsMean(k) {
  let s = 0,
    p = 0;
  for (let i = 0; i < CC; i++) {
    s += cell[k][i] * cell.pop[i];
    p += cell.pop[i];
  }
  return p ? s / p : 0;
}
