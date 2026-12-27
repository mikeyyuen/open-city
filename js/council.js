/* The yearly council: what the city is short of, and what it builds. */
/* once a year the city looks at what it is short of and builds it, if it can pay */
function council() {
  const E = S.e,
    sv = S.sv,
    n = S.cnt,
    p = S.pop,
    er = Math.max(S.era, ERA_AT.filter(v => p >= v * (1.12 - 0.3 * S.ppl.edu)).length),
    loc = q => [(q - 1) % N, ((q - 1) / N) | 0];
  if (er > S.era) {
    S.era = er;
    /* the cars parked in the streets are of their time, and are painted on the ground */
    stale();
    say(S.name + ' enters the ' + ERA[er].toLowerCase() + '.');
    party();
  }
  const short = k => sv[k][1] && sv[k][0] < sv[k][1] * 1.1,
    gap = k => sv[k][1] * 1.2 - sv[k][0],
    C = S.cen[(R() * S.cen.length) | 0],
    broke = c => E.m - c < -Math.max(3000, p * 2);
  const mk = (c, f, msg) => {
    if (broke(c)) return 0;
    const q = f();
    if (!q) return 0;
    E.m -= c;
    if (msg) say(msg, ...loc(q));
    return q;
  };
  for (const k in ALARM) {
    const bad = sv[k][1] && sv[k][0] < sv[k][1] * 0.9;
    if (bad && !E.al[k]) say(ALARM[k].replace('%d', C.n).replace('%c', S.name), C.x, C.y);
    E.al[k] = bad ? 1 : 0;
  }
  if (short('w'))
    (er >= 4 &&
      sv.w[1] > 100000 &&
      n[43] * 400000 < sv.w[1] * 0.7 &&
      mk(50000, () => big(43, 1), 'A desalination plant starts turning seawater into drinking water.')) ||
      (p > 3500 && mk(4000, () => landmark(41), 'A waterworks starts pumping from the shore.')) ||
      mk(600, () => landmark(32), n[32] ? '' : 'A water tower rises over the rooftops.');
  if (short('p')) {
    const d = sv.p[1];
    (er >= 6 && n[39] * 900000 < d * 0.8 && mk(220000, () => grid(big(39)), 'A fusion reactor lights up: clean power for the whole region.')) ||
      (er >= 4 &&
        d > 70000 &&
        n[38] * 220000 < d * 0.6 &&
        mk(50000, () => grid(big(38)), n[38] ? 'Another nuclear power station comes on line.' : 'A nuclear power station comes on line.')) ||
      (er >= 4 && R() < 0.5 && mk(4000, solar, n[37] ? '' : 'A solar farm is switched on.')) ||
      (er >= 3 &&
        (er >= 4 || R() < 0.6) &&
        mk(
          1500,
          () => {
            turbine();
            turbine();
            return turbine();
          },
          n[8] ? '' : 'Wind turbines start to turn.'
        )) ||
      mk(2000, () => grid(landmark(14)), er > 3 ? '' : n[14] ? 'Another power station fires up.' : 'The power station fires up.');
  } else if (er >= 4 && n[14] && sv.p[0] - 30000 > sv.p[1] * 1.25 && R() < 0.3) {
    const i = S.type.findIndex((t, j) => t === MARK && S.vr[j] === 14);
    if (i >= 0) {
      put(i, PARK, 1);
      say('The old power station is pulled down and a park takes its place.', i % N, (i / N) | 0);
    }
  }
  if (short('s')) mk(4000, () => big(42), n[42] ? '' : 'A sewage treatment works opens.');
  if (short('r'))
    (er >= 4 && R() < 0.5 && mk(16000, () => landmark(46), 'An energy-from-waste plant starts turning rubbish into power.')) ||
      (er >= 3 && (er >= 4 || R() < 0.5) && mk(6000, () => landmark(45), n[45] ? '' : 'A recycling centre opens.')) ||
      mk(1200, landfill, n[44] ? '' : 'A landfill opens on the edge of town.');
  if (p > 1000 && (localFood() < p * 0.55 || short('f'))) {
    if (
      !(er >= 6 && R() < 0.5 && mk(20000, () => landmark(49), n[49] ? '' : 'A vertical farm opens: salad by the tower-load.')) &&
      !(n[12] && R() < 0.25 && mk(800, pens, n[48] ? '' : 'Fish farms are moored offshore.')) &&
      S.farms < A * 0.12
    ) {
      const q = mk(400, farmland, '');
      if (q && R() < 0.07) say('New fields are ploughed near ' + nearest(...loc(q))[0].n + '.', ...loc(q));
    }
  }
  if (S.farms > 300 * (n[47] + 1) && n[47] < 14) mk(800, () => landmark(47), n[47] ? '' : 'A grain elevator goes up beside the fields.');
  if (S.t % 24 === 0 && S.hw.length < (p > 1500) + (p > 12000) + (p > 50000) + (p > 150000))
    for (const o of S.out) {
      if (broke(2500)) break;
      if (S.hw.some(h => h.side === o.side) || (S.nohw || []).includes(o.side)) continue;
      const q = highway(o.side);
      if (q) {
        E.m -= 2500;
        say('A trunk road to ' + o.n + ' opens to lorries.', ...loc(q));
        break;
      } else (S.nohw ??= []).push(o.side);
    }
  if (S.t % 36 === 0 && S.ports.length < (p > 6000) + (p > 120000) + (p > 350000)) {
    const q = mk(12000, port, '');
    if (q)
      say(
        S.ports.length > 1
          ? 'Another container port opens to take the overflow.'
          : 'The container port opens: ships now sail for ' + S.out.find(o => o.sea).n + '.',
        ...loc(q)
      );
  }
  if (er >= 5 && !S.done.includes('sp') && mk(100000, spaceport, 'The spaceport opens: rockets will fly from here.')) S.done.push('sp');
  if (er >= 7 && S.el == null) {
    const q = mk(400000, () => big(59), 'A space elevator rises beyond the clouds.');
    if (q) S.el = q - 1;
  }
  if (er >= 6 && S.t % 60 === 0 && (S.mgN | 0) < 3) {
    const k = (S.mgN = (S.mgN | 0) + 1),
      c0 = S.cen[0],
      a = S.airs[0],
      fc = S.cen.reduce((m, c) => (Math.hypot(c.x - c0.x, c.y - c0.y) > Math.hypot(m.x - c0.x, m.y - c0.y) ? c : m), c0);
    const tg = [
      S.lz != null && [S.lz % N, (S.lz / N) | 0, 'the spaceport'],
      a && [a.ax ? a.x + 3 : a.x + 5, a.ax ? a.y + 5 : a.y + 3, 'the airport'],
      [fc.x, fc.y, fc.n]
    ].filter(Boolean)[k - 1];
    if (tg && mk(60000, () => maglev(tg[0], tg[1]), '')) say('A maglev line glides from ' + c0.n + ' to ' + tg[2] + '.', tg[0], tg[1]);
  }
  publicServices(mk);
  transit(mk);
  ferries(mk);
  towns(mk);
  wonders();
  if (er >= 5 && knows('storage') && n[70] < 1 + p / 90000 && n[37] + n[8] > 8)
    mk(6000, () => landmark(70), n[70] ? '' : 'A battery store opens, to keep the lights on when the wind drops.');
  planning();
}
