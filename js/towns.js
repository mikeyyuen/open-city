/* Larger plans: the green belt, nature reserves, a conservation area, and new towns laid out all at once. */
let belt = new Uint8Array(A); /* 1 green belt, 2 nature reserve; saved with the city */
const keepOut = i => S.keep && ((i % N) - S.keep.x) ** 2 + (((i / N) | 0) - S.keep.y) ** 2 <= S.keep.r ** 2;
const RESN = 'Otter Marsh|Heron Water|Long Wood|Adder Heath|Badger Down|Curlew Moss|Wild Orchard|Kestrel Ridge'.split('|');

/* open country four to eleven tiles from the built-up edge, found by spreading outwards from it */
function greenBelt() {
  const D = new Uint8Array(A).fill(99),
    q = [];
  for (let i = 0; i < A; i++) {
    if (belt[i] === 1) belt[i] = 0;
    const t = S.type[i];
    if ((t > 0 && t < 4 && val[i] > 0.1) || (S.road[i] && val[i] > 0.16)) {
      D[i] = 0;
      q.push(i);
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % N,
      y = (i / N) | 0;
    if (D[i] > 10) continue;
    for (const [a, b] of DIR) {
      const j = id(x + a, y + b);
      if (inn(x + a, y + b) && D[j] > D[i] + 1) {
        D[j] = D[i] + 1;
        q.push(j);
      }
    }
  }
  const small = S.cen.filter(c => (c.p || 0) < 2500);
  let n = 0;
  for (let i = 0; i < A; i++) {
    const x = i % N,
      y = (i / N) | 0;
    if (D[i] < 5 || D[i] > 11 || belt[i] || zone[i] || S.road[i] || water[i] || hill[i] || rail[i] || (S.type[i] && S.type[i] !== FARM && S.type[i] !== PARK))
      continue;
    if (small.some(c => Math.abs(c.x - x) < 11 && Math.abs(c.y - y) < 11)) continue;
    belt[i] = 1;
    n++;
  }
  S.gb = S.t;
  return n;
}
function reserve() {
  let b = null,
    bs = 40;
  for (let k = 0; k < 260; k++) {
    const x = 14 + ((R() * (N - 28)) | 0),
      y = 14 + ((R() * (N - 28)) | 0),
      d = nearest(x, y)[1];
    if (d < 15 || d > 80 || S.res.some(r => Math.hypot(r.x - x, r.y - y) < 26)) continue;
    let s = 0;
    for (let a = -7; a <= 7; a += 2)
      for (let c = -7; c <= 7; c += 2) {
        const j = id(x + a, y + c);
        s += S.type[j] || S.road[j] ? -3 : forest[j] && !S.cut[j] ? 2 : hill[j] ? 1.2 : water[j] ? 0.7 : 0.2;
      }
    s -= d * 0.3;
    if (s > bs) {
      bs = s;
      b = [x, y];
    }
  }
  if (!b) return 0;
  const [x, y] = b,
    n = RESN.find(q => !S.res.some(r => r.n === q));
  if (!n) return 0;
  for (let a = -8; a <= 8; a++)
    for (let c = -8; c <= 8; c++) {
      const j = id(x + a, y + c);
      if (a * a + c * c > 66 || S.road[j] || rail[j] || (S.type[j] && S.type[j] !== FARM)) continue;
      belt[j] = 2;
      if (S.type[j] === FARM) S.type[j] = S.lvl[j] = 0;
      if (!water[j] && !hill[j] && !sand[j] && R() < 0.6) {
        forest[j] = forest[j] || 1 + ((R() * 6) | 0);
        S.cut[j] = 0;
        S.wood.push(j, forest[j]);
      }
      dirty(x + a, y + c, 0);
    }
  S.res.push({ x, y, n });
  for (let k = 0, tries = 0; k < 60 && tries < 3; k++) {
    const a = (k * 2.4) % 6.283,
      u = Math.round(x + Math.cos(a) * 9),
      v = Math.round(y + Math.sin(a) * 9),
      p = landAt(u, v) && !S.road[id(u, v)] && !S.type[id(u, v)] && ++tries && route(u, v);
    if (!p || p.length > 60) continue;
    lay(p.filter(q => q[0] !== u || q[1] !== v));
    put(id(u, v), MARK, 1);
    S.vr[id(u, v)] = 72;
    break;
  }
  say(`${n} becomes a nature reserve. Nothing will be built there.`, x, y);
  return 1;
}
/* the conservation area goes where most old, low buildings are left */
function conserve() {
  let b = null,
    bs = 12;
  for (const c of S.cen) {
    let s = 0;
    for (let y = c.y - 5; y <= c.y + 5; y++)
      for (let x = c.x - 5; x <= c.x + 5; x++) {
        const i = id(x, y),
          t = S.type[i];
        if (t > 0 && t < 4) s += S.lvl[i] < 4 && S.yr[i] < year() - 15 ? 1 : S.lvl[i] > 3 ? -1.5 : 0.2;
        else if (t === MARK && S.vr[i] < 20) s += 3;
      }
    if (s > bs) {
      bs = s;
      b = c;
    }
  }
  if (!b) return;
  S.keep = { x: b.x, y: b.y, r: 5.5, n: b.n };
  say(`The old streets of ${b.n} become a conservation area. No towers there, now or later.`, b.x, b.y);
}

/* ---------- new towns ---------- */
const SHAPE = {
  garden: 'a garden city: ring roads, a green heart and trees all round',
  grid: 'a grid of broad blocks around a central square',
  linear: 'a long, thin town strung along one main street'
};
function plan(kind, x, y) {
  const st = [],
    pk = [],
    In = (a, b, r) => a * a + b * b < r * r;
  for (let b = -12; b <= 12; b++)
    for (let a = -12; a <= 12; a++) {
      let r = 0,
        g = 0;
      if (kind === 'garden') {
        for (const q of [4.3, 9.3])
          if (
            In(a, b, q) &&
            [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
              [1, 1],
              [-1, 1],
              [1, -1],
              [-1, -1]
            ].some(([p, s]) => !In(a + p, b + s, q))
          )
            r = 1;
        if ((a === 0 || b === 0) && !In(a, b, 3.2) && In(a, b, 11)) r = 1;
        if (In(a, b, 3)) g = (a + b) & 1 ? 7 : 8;
        else if (!In(a, b, 10.2) && In(a, b, 12.2)) g = 7;
      } else if (kind === 'grid') {
        if (Math.abs(a) <= 10 && Math.abs(b) <= 10 && (a % 5 === 0 || b % 4 === 0) && Math.abs(b) <= 8) r = 1;
        if (a > 0 && a < 5 && b > 0 && b < 4) g = 1 + ((a + b) % 6);
      } else {
        if (Math.abs(b) <= 3 && Math.abs(a) <= 12 && (b === 0 || Math.abs(b) === 3)) r = 1;
        if (a % 4 === 0 && Math.abs(b) <= 3) r = 1;
        if (Math.abs(b) === 5 || Math.abs(b) === 6) g = 7;
      }
      if (r) st.push([x + a, y + b]);
      else if (g) pk.push([x + a, y + b, g]);
    }
  return [st, pk];
}
function newTown() {
  let b = null,
    bs = -1e9;
  for (let k = 0; k < 320; k++) {
    const x = 22 + ((R() * (N - 44)) | 0),
      y = 22 + ((R() * (N - 44)) | 0),
      d = nearest(x, y)[1];
    if (d < 25 || d > 70 || !landAt(x, y) || S.type[id(x, y)] === MARK || S.zones.some(z => Math.hypot(z.x - x, z.y - y) < 23)) continue;
    let bad = 0,
      wet = 0;
    for (let q = -12; q <= 12 && bad < 12; q += 2)
      for (let a = -12; a <= 12; a += 2) {
        const j = id(x + a, y + q);
        if (hill[j] || S.type[j] === MARK || rail[j] || belt[j] === 2 || S.road[j]) bad++;
        if (water[j]) wet++;
      }
    if (bad > 11 || wet > 16) continue;
    const s = -bad * 2 - Math.abs(wet - 5) - Math.abs(d - 34) * 0.4 + R() * 8;
    if (s > bs) {
      bs = s;
      b = [x, y];
    }
  }
  if (!b) return 0;
  const p = route(...b);
  if (!p || p.length > 95) return 0;
  const [x, y] = b,
    kind = pick(Object.keys(SHAPE)),
    [st, pk] = plan(kind, x, y),
    free = (u, v) => landAt(u, v) && S.type[id(u, v)] !== MARK;
  for (let v = y - 13; v <= y + 13; v++) for (let u = x - 13; u <= x + 13; u++) if (belt[id(u, v)] === 1) belt[id(u, v)] = 0;
  lay(st.filter(q => free(q[0], q[1])));
  lay(p.filter(q => !(Math.hypot(q[0] - x, q[1] - y) < 3 && kind === 'garden')));
  for (const [u, v, g] of pk)
    if (free(u, v) && !S.road[id(u, v)]) {
      put(id(u, v), PARK, 1);
      S.vr[id(u, v)] = g;
    }
  let n = pick(PRE) + pick(SUF);
  while (n === S.name || S.cen.some(c => c.n === n)) n = pick(PRE) + pick(SUF);
  S.cen.push({ x, y, w: 0.62, t: S.t, n, civ: 0, plan: kind });
  fields();
  say(`${n} is founded as a new town, laid out as ${SHAPE[kind]}.`, x, y);
  return 1;
}

/* ---------- once a year ---------- */
function towns(mk) {
  if (law('keep') && !S.keep) conserve();
  if (law('belt')) {
    if (!S.gb) {
      if (greenBelt() > 60) say('A green belt is drawn around the city. Beyond the last street, the fields will stay fields.');
    } else if (S.t - S.gb > 300) {
      greenBelt();
      if (R() < 0.35) say('The council redraws the green belt to give the city some room.');
    }
  }
  if (law('wild') && S.res.length < Math.min(6, 1 + S.pop / 60000) && S.t % 72 === 0) mk(1500, reserve, '');
  if (S.era >= 3 && S.pop > 30000 && S.t % 96 === 0 && S.cen.length < 44 && S.cen.filter(c => c.plan).length < 6) mk(9000, newTown, '');
  const c = S.cen[(R() * S.cen.length) | 0];
  if (c) character(c);
}
/* what a district is known for, from what stands in and around it */
const CHAR = {
  harbour: 'Harbour quarter',
  campus: 'University quarter',
  finance: 'Business district',
  old: 'Old town',
  works: 'Workers’ quarter',
  garden: 'Garden suburb',
  resort: 'Seaside quarter',
  sky: 'High-rise quarter',
  home: 'Residential district'
};
function character(c) {
  const near = (l, r) => l.some(i => Math.hypot((i % N) - c.x, ((i / N) | 0) - c.y) < r);
  let sea = 0,
    low = 0,
    tall = 0;
  for (let y = c.y - 7; y <= c.y + 7; y++)
    for (let x = c.x - 7; x <= c.x + 7; x++) {
      if (!inn(x, y)) continue;
      const i = id(x, y);
      if (sand[i]) sea++;
      if (S.type[i] && S.type[i] < 3) S.lvl[i] > 3 ? tall++ : low++;
    }
  c.ch =
    S.keep && S.keep.x === c.x && S.keep.y === c.y
      ? 'old'
      : c.plan === 'garden'
        ? 'garden'
        : S.ports.some(p => Math.hypot(p.x - c.x, p.y - c.y) < 13)
          ? 'harbour'
          : near(sites[11], 7) || near(sites[62], 6)
            ? 'campus'
            : (c.j || 0) > (c.p || 0) * 1.25 && c.j > 4000
              ? 'finance'
              : S.zones.some(z => Math.hypot(z.x - c.x, z.y - c.y) < 17)
                ? 'works'
                : sea > 12
                  ? 'resort'
                  : tall > low
                    ? 'sky'
                    : (c.v || 0) < 0.5
                      ? 'garden'
                      : 'home';
}
TABS_LATER.Planning = () =>
  (S.plan
    ? facts([
        ['Planning act', 'Year ' + S.plan],
        ['Industrial estates', S.zones.length],
        ['Listed old works', fmt(S.listed || 0)],
        ['Homes too near noise or dirt', fmt(S.obj || 0)],
        ['Green belt', S.gb ? fmt(belt.reduce((n, v) => n + (v === 1 ? 1 : 0), 0)) + ' tiles, last drawn in year ' + (((S.gb / 12) | 0) + 1) : 'None'],
        ['Conservation area', S.keep ? esc(S.keep.n) : 'None']
      ]) + para('Dirty industry must sit on estates behind tree belts, away from homes. A few old works are listed and stay where they are.')
    : para('No planning rules yet: homes, workshops and factories grow side by side.')) +
  h3('Air rights and tall towers') +
  towersTab() +
  h3('New towns') +
  (S.cen.some(c => c.plan)
    ? S.cen
        .filter(c => c.plan)
        .map(
          c =>
            `<div class="place"><div><b>${esc(c.n)}</b><small>Year ${((c.t / 12) | 0) + 1}, ${SHAPE[c.plan]}. ${plural(c.p || 0, 'person', 'people')}.</small></div>${showBtn(c.x, c.y)}</div>`
        )
        .join('')
    : para('None yet.')) +
  h3('Nature reserves') +
  (S.res.length ? `<div class="row">${S.res.map(r => showBtn(r.x, r.y, r.n)).join('')}</div>` : para('None yet.'));
