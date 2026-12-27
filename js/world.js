/* The world outside: neighbouring cities that grow, sign deals and fall out, plus the ferries. */
const DEALS = [
  ['pact', 1.2, 'signs a trade pact with %c.', 'The trade pact with %o runs out.'],
  ['twin', 1.1, 'and %c become twin cities. There are speeches, and a very large cake.', ''],
  ['fair', 1.15, 'hosts a great trade fair, and %c sends its best.', 'The trade fair in %o packs up.'],
  ['tariff', 0.75, 'puts a tariff on goods from %c.', '%o lifts its tariffs.'],
  ['strike', 0.7, 'is shut by a dock strike, and orders from %c pile up.', 'The strike in %o ends.']
];
function abroad() {
  for (const o of S.out) {
    o.p ??= Math.round(900 + hash(o.n.length, o.s, 71) * 9000);
    const cap = 4e5 + hash(o.n.charCodeAt(0), o.b, 72) * 9e5;
    o.p = Math.round(Math.min(cap, o.p * (1.012 + hash(o.n.length, S.t, 73) * 0.022)));
    if (o.till && S.t >= o.till) {
      const d = DEALS.find(q => q[0] === o.deal);
      if (d && d[3]) say(d[3].replace('%o', o.n));
      o.deal = o.till = 0;
    }
  }
  S.deal = clamp(
    S.out.reduce((m, o) => m * (o.deal ? DEALS.find(q => q[0] === o.deal)[1] : 1), 1),
    0.7,
    1.35
  );
  if (S.pop < 2500 || R() > 0.1) return;
  const free = S.out.filter(o => !o.deal && modes(o, S.out.indexOf(o)).length);
  if (!free.length) return;
  const o = pick(free),
    d = R() < 0.62 ? DEALS[(R() * 3) | 0] : DEALS[3 + ((R() * 2) | 0)];
  o.deal = d[0];
  o.till = d[0] === 'twin' ? 1e9 : S.t + 12 * (2 + ((R() * 7) | 0));
  say(`${o.n} ${d[2].replace('%c', S.name)}`);
}

/* ---------- ferries ---------- */
kind(67, {
  n: 'Ferry pier',
  h: 30,
  note: 'Mind the gap. It is water.',
  art(g) {
    box(g, 0.12, 0.12, 0.88, 0.88, 0, 2.4, '#b98a5e');
    for (const [a, b] of [
      [0.16, 0.16],
      [0.8, 0.16],
      [0.16, 0.8],
      [0.8, 0.8]
    ])
      box(g, a, b, a + 0.05, b + 0.05, 2, 11, '#f4f4ef');
    box(g, 0.1, 0.1, 0.9, 0.9, 11, 12.6, '#2f6f9e');
    flag(g, 0.86, 0.14, 12, 12, '#e0483a');
  }
});
/* the shortest way over water between two piers */
function crossing(a, b) {
  const P = new Int32Array(A).fill(-2),
    q = [a];
  P[a] = -1;
  for (let h = 0; h < q.length && q.length < 30000; h++) {
    const i = q[h];
    if (i === b) {
      const o = [];
      for (let j = i; j >= 0; j = P[j]) o.push(j);
      return o;
    }
    for (const [u, v] of DIR) {
      const x = (i % N) + u,
        y = ((i / N) | 0) + v,
        j = id(x, y);
      if (inn(x, y) && P[j] === -2 && water[j] && !S.road[j] && !rail[j] && (!S.type[j] || j === b)) {
        P[j] = i;
        q.push(j);
      }
    }
  }
  return null;
}
function pier(c) {
  let b = -1,
    bd = 9;
  for (let y = c.y - 8; y <= c.y + 8; y++)
    for (let x = c.x - 8; x <= c.x + 8; x++) {
      const i = id(x, y);
      if (!buildable(x, y) || wd[i] !== 1 || S.road[i] || rail[i]) continue;
      if (S.type[i] === MARK && S.vr[i] === 67) return i;
      if (S.type[i]) continue;
      const d = Math.hypot(x - c.x, y - c.y);
      if (
        d < bd &&
        DIR.some(([u, v]) => nearRoad(x + u, y + v) && landAt(x + u, y + v)) &&
        DIR.some(([u, v]) => inn(x + u, y + v) && wd[id(x + u, y + v)] > 1)
      ) {
        bd = d;
        b = i;
      }
    }
  return b;
}
function ferries(mk) {
  if (S.pop < 2000 || S.t % 60 || S.ferry.length > Math.min(7, S.pop / 25000)) return;
  const l = S.cen
    .filter(c => (c.p || 0) > 250)
    .map(c => [c, pier(c)])
    .filter(q => q[1] >= 0);
  for (let k = 0; k < 6 && l.length > 1; k++) {
    const [c, a] = pick(l),
      [e, b] = pick(l),
      d = Math.hypot(c.x - e.x, c.y - e.y);
    if (a === b || d < 9 || d > 75 || S.ferry.some(f => (f[0] === a && f[f.length - 1] === b) || (f[0] === b && f[f.length - 1] === a))) continue;
    const p = crossing(a, b);
    if (!p || p.length < 8 || p.length > 130) continue;
    /* no money, no ferry: an old pier at one end is not enough */
    if (
      !mk(
        1200,
        () => {
          for (const i of [a, b])
            if (!S.type[i]) {
              put(i, MARK, 1);
              S.vr[i] = 67;
            }
          return a + 1;
        },
        ''
      )
    )
      return;
    S.ferry.push(p);
    reach();
    return say(`A ferry starts between ${c.n} and ${e.n}.`, a % N, (a / N) | 0);
  }
}
let boatsF = [];
function ferryStep(dt) {
  S.ferry.forEach((L, k) => {
    const m = (boatsF[k] ??= { s: (k * 11) % L.length, v: 1, w: 0 });
    if (m.w > 0) m.w -= dt;
    else m.s += m.v * dt * 1.7;
    if (m.s > L.length - 1.6 || m.s < 0.6) {
      m.v = m.s < 1 ? 1 : -1;
      m.s = clamp(m.s, 0.6, L.length - 1.6);
      m.w = 4;
    }
    const a = rps(L, m.s - 0.6),
      b = rps(L, m.s + 0.6),
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    [m.a, m.b] = rps(L, m.s);
    m.f = [((b[0] - a[0]) / d) * m.v, ((b[1] - a[1]) / d) * m.v];
    m.ferry = 1;
  });
}
function ferryBoat(m) {
  const [x, y] = scr(m.a, m.b),
    [fx, fy] = m.f;
  X.fillStyle = 'rgba(255,255,255,.22)';
  X.beginPath();
  X.ellipse(x, y + 1, 20, 7, Math.atan2((fx + fy) * HH, (fx - fy) * HW), 0, 7);
  X.fill();
  obox(m.a, m.b, fx, fy, 0.42, 0.14, 0, 3.6, '#2f6f9e');
  obox(m.a, m.b, fx, fy, 0.34, 0.12, 3.6, 7.4, night > 0.5 ? '#ffe9b8' : '#f4f6f5');
  obox(m.a + fx * 0.1, m.b + fy * 0.1, fx, fy, 0.09, 0.08, 7.4, 11, '#f4f6f5');
  obox(m.a - fx * 0.14, m.b - fy * 0.14, fx, fy, 0.05, 0.05, 7.4, 12.5, '#e0483a');
}

/* ---------- gossip: small news for the ticker, never kept in the timeline ---------- */
const GOSSIP = [
  () =>
    `${rnd1(GIVEN)} ${rnd1(FAM)} of ${rnd1(S.cen).n} turns ${100 + ((rnd() * 6) | 0)} today and puts it down to ${rnd1(['walking', 'pickled onions', 'never hurrying', 'good neighbours', 'a small glass of stout'])}.`,
  () => `A lost ${rnd1(['cat', 'parrot', 'tortoise', 'sheep', 'violin'])} turns up safe in ${rnd1(S.cen).n}.`,
  () => `The ${rnd1(N1)} ${rnd1(N2)} in ${rnd1(S.cen).n} wins a prize for its ${rnd1(['pies', 'soup', 'window boxes', 'cheese', 'dumplings'])}.`,
  () => `${rnd1(S.cen).n} beats ${rnd1(S.cen).n} ${1 + ((rnd() * 5) | 0)}–${(rnd() * 2) | 0} in the district cup.`,
  () => `${rnd1(FAM)} and ${rnd1(FAM)} open a shop in ${rnd1(S.cen).n}. Neither will say whose idea it was.`,
  () => `The oldest tree in ${rnd1(S.cen).n} is given a name: ${rnd1(['Old Tom', 'The Major', 'Gladys', 'Longshanks', 'Mossy'])}.`,
  () => S.era > 1 && `Children in ${rnd1(S.cen).n} plant ${20 + ((rnd() * 200) | 0)} trees in a morning.`,
  () => S.era > 2 && `${rnd1(GIVEN)} ${rnd1(FAM)}, ${rnd1(TRADES[S.era])}, saves a child from the water at ${rnd1(S.cen).n}.`,
  () => S.era > 3 && `A film is being shot in ${rnd1(S.cen).n}. Parking is worse than ever.`,
  () => S.era > 4 && `A drone delivers ${rnd1(['forty pizzas', 'a wedding cake', 'one sock', 'a live lobster'])} to the wrong house in ${rnd1(S.cen).n}.`,
  () => S.era > 6 && `A postcard from the Moon reaches ${rnd1(S.cen).n} after ${2 + ((rnd() * 9) | 0)} years.`,
  () =>
    S.pol.mayor &&
    `Mayor ${S.pol.mayor} is seen ${rnd1(['on the bus', 'mending a fence', 'asleep at the opera', 'judging a marrow contest', 'arguing about bins'])}.`,
  () => (S.wel.cong || 0) > 0.1 && `The queue on the main road through ${rnd1(S.cen).n} now has its own newsletter.`,
  () => S.ferry.length && 'The ferry is late. The captain blames a seal.'
];
const rnd1 = a => a[(rnd() * a.length) | 0];
let gossipT = 25;
function gossip(dt) {
  if ((gossipT -= dt * Math.min(speed, 2)) > 0) return;
  gossipT = 24 + rnd() * 30;
  const t = rnd1(GOSSIP)();
  if (t && S.pop > 150) news(t);
}
