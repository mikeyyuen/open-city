/* Air rights, and the big towers that stand on several plots.
   Every plot may be built to a certain height by right: more where land is dear, less in the quiet districts. Whoever
   wants to go higher has to buy the storeys that low neighbours are not using, and a neighbour that has sold stays low
   for good. So each tall tower comes with a few old, low buildings round it, and heights differ from door to door.
   A big tower (a lot) takes 2x2 to 4x4 plots, and may swallow a side street. Its tiles are ordinary homes or offices of
   level LOT; what stands there is in S.lots. Every sale is in S.deals, and airSold marks the plots that have sold. */
const LOT = 7,
  STOREYS = [0, 2, 4, 9, 24, 48, 84],
  /* how much of its ground a tower covers at full height, by plots: the bigger the site, the more goes to plazas */
  COVER = { 4: 0.72, 6: 0.62, 9: 0.5, 16: 0.4 },
  /* landmarks that have air to sell */
  AIRY = new Set([0, 2, 7, 9, 10, 15, 28, 30, 33, 34, 36, 60, 61, 63]);
/* tile -> which of S.lots stands on it, plus one; and who bought and who sold, by tile */
const lotOf = new Uint16Array(A),
  airSold = new Uint8Array(A),
  boughtBy = new Map(),
  soldBy = new Map();
const lotAt = i => (S.lvl[i] === LOT ? S.lots[lotOf[i] - 1] : undefined),
  lotTiles = l => {
    const o = [];
    for (let b = 0; b < l.h; b++) for (let a = 0; a < l.w; a++) o.push(id(l.x + a, l.y + b));
    return o;
  };
/* people or desks in a whole tower. One big floor wastes less on lifts and stairs than four small ones. */
const lotRoom = l => l.f * l.w * l.h * COVER[l.w * l.h] * (l.t === RES ? 13 : 11.5),
  lotShare = l => Math.round(lotRoom(l) / (l.w * l.h));
const lotName = l =>
  `${FAM[l.nm % 32]} ${['Tower', 'Building', 'Plaza', 'Centre', 'Court', 'House'][l.w * l.h > 6 ? 2 + (l.nm % 2) : l.t === RES ? [0, 4, 5][l.nm % 3] : l.nm % 2]}`;
const OUTLOOK = { finance: 1.25, sky: 1.12, garden: 0.7, old: 0.5, resort: 0.85, campus: 0.8 };
/* the storeys a plot may have without asking anybody */
const byRight = i => Math.round(clamp(6 + val[i] * 24, 8, 40) * (OUTLOOK[nearest(i % N, (i / N) | 0)[0].ch] || 1));
/* Tall buildings belong on main roads and corners. Most of the plots along the side streets between them may not go
   above five or so floors by themselves, which is what gives the big ones light, and somebody to buy air from. */
function sideStreet(i) {
  if (hash(i % N, (i / N) | 0, 16) > 0.85) return false;
  let n = 0;
  for (const s of [1, -1, N, -N]) {
    const r = S.road[i + s];
    if (r > 1) return false;
    if (r) n++;
  }
  return n < 2;
}
/* and those it has left to sell */
function spareAir(i) {
  const t = S.type[i],
    k = S.vr[i];
  if (airSold[i] || !t || boughtBy.has(i)) return 0;
  if (t < 3 ? S.lvl[i] > 4 : t !== MARK || !AIRY.has(k) || wip.has(i)) return 0;
  const n = byRight(i) - (t < 3 ? STOREYS[S.lvl[i]] : 4);
  return n > 5 ? n : 0;
}
/* sellers for the plot at (x, y), nearest first, until there is enough */
function sellers(x, y, w, h, need, r) {
  const l = [];
  for (let b = y - r; b < y + h + r; b++)
    for (let a = x - r; a < x + w + r; a++) {
      if (!inn(a, b) || (a >= x && a < x + w && b >= y && b < y + h)) continue;
      const n = spareAir(id(a, b));
      if (n) l.push([Math.max(x - a, a - x - w + 1, 0) + Math.max(y - b, b - y - h + 1, 0), id(a, b), n]);
    }
  l.sort((p, q) => p[0] - q[0]);
  const from = [];
  let got = 0;
  for (const [, i, n] of l) {
    if (got >= need) break;
    from.push(i);
    got += n;
  }
  return { from, got };
}
/* crowns for one storey of air here */
const airPrice = i => Math.round(60 * S.airp * (0.4 + val[i]));
/* would anybody building here pay what air costs today? */
const pays = i => S.airp < (0.7 + val[i] * 1.5) * S.boom;
function trade(to, from, f) {
  const p = f * airPrice(to),
    d = { to, from, f, p, y: year() };
  S.deals.push(d);
  boughtBy.set(to, d);
  for (const i of from) {
    airSold[i] = 1;
    soldBy.set(i, d);
  }
  S.airNow.f += f;
  S.airNow.m += p;
  S.airp = Math.min(5, S.airp * (1 + 0.004 * from.length));
  return d;
}
/* an ordinary tower wants to grow to level l: is there room by right, or air to be had next door? */
function roomFor(i, l) {
  if (boughtBy.has(i)) return true;
  if (sideStreet(i)) return false;
  const need = STOREYS[l] - byRight(i);
  if (need <= 0) return true;
  if (!pays(i)) return false;
  const q = sellers(i % N, (i / N) | 0, 1, 1, need, 2);
  if (q.got < need) {
    S.airp = Math.min(5, S.airp * 1.0004);
    return false;
  }
  trade(i, q.from, need);
  return true;
}

/* ---------- putting a site together ---------- */
/* [width, depth, earliest era, share]: wide sites are rare, and need a side street closed */
const SITES = [
  [4, 4, 4, 0.16],
  [3, 3, 3, 0.2],
  [3, 2, 3, 0.14],
  [2, 3, 3, 0.14],
  [2, 2, 3, 0.36]
];
/* can these street tiles go? Only if they are plain streets, nobody depends on them, and there is a short way round */
function closable(l) {
  const gone = new Set(l),
    ends = [];
  for (const i of l) {
    if (S.road[i] !== 1 || water[i] || rail[i] || magD[i] || stn[i] || tramD[i] || S.way[i]) return false;
    const x = i % N,
      y = (i / N) | 0;
    if (S.cen.some(c => c.x === x && c.y === y) || [...S.airs, ...S.space].some(P => P.gt && P.gt[0] === x && P.gt[1] === y)) return false;
    for (const [a, b] of DIR) {
      if (!inn(x + a, y + b)) return false;
      const j = id(x + a, y + b);
      if (gone.has(j)) continue;
      if (S.road[j]) ends.push(j);
    }
  }
  if (ends.length < 2) return true;
  const seen = new Set([ends[0]]);
  let q = [ends[0]];
  for (let n = 0; n < 26 && q.length; n++) {
    const next = [];
    for (const i of q)
      for (const s of [1, -1, N, -N]) {
        const j = i + s;
        if (j < 0 || j >= A || !S.road[j] || gone.has(j) || seen.has(j)) continue;
        seen.add(j);
        next.push(j);
      }
    if (ends.every(j => seen.has(j))) return true;
    q = next;
  }
  return false;
}
function closeStreet(l) {
  const gone = new Set(l);
  for (const i of l) S.road[i] = S.way[i] = 0;
  roads = roads.filter(i => !gone.has(i));
  S.nr = roads.length;
  for (const i of l) dirty(i % N, (i / N) | 0, 1);
}
/* the plots of a site, or nothing if one of them cannot be had */
function siteFor(x, y, w, h) {
  const plots = [],
    street = [];
  let v = 0,
    green = 0;
  for (let b = y; b < y + h; b++)
    for (let a = x; a < x + w; a++) {
      if (!landAt(a, b)) return null;
      const i = id(a, b),
        t = S.type[i];
      if (keepOut(i) || belt[i] || zone[i] || airSold[i] || rail[i] || magD[i] || stn[i]) return null;
      if (S.road[i]) street.push(i);
      else if (t === RES || t === COM) {
        if (S.lvl[i] === LOT || year() - S.yr[i] < 12 || (boughtBy.has(i) && year() - S.yr[i] < 70)) return null;
        plots.push(i);
      } else if (t === PARK && w * h > 6 && green < w) {
        /* a small park or two may go under a big scheme, which leaves open ground of its own */
        green++;
        plots.push(i);
      } else if (t) return null;
      else plots.push(i);
      v += val[i];
    }
  if (street.length > Math.max(w, h) || (street.length && w * h < 9) || (street.length && !closable(street))) return null;
  const gone = new Set(street);
  let front = 0;
  const open = (a, b) => roadAt(a, b) && !water[id(a, b)] && !gone.has(id(a, b));
  for (let a = x; a < x + w; a++) front += open(a, y - 1) + open(a, y + h);
  for (let b = y; b < y + h; b++) front += open(x - 1, b) + open(x + w, b);
  /* neighbours whose only way out was the closed street */
  for (const i of street)
    for (const [a, b] of DIR) {
      const p = (i % N) + a,
        q = ((i / N) | 0) + b;
      if ((p >= x && p < x + w && q >= y && q < y + h) || !inn(p, q) || !S.type[id(p, q)]) continue;
      if (!DIR.some(([c, d]) => open(p + c, q + d))) return null;
    }
  return front > 1 ? { x, y, w, h, plots, street, v: v / (w * h) } : null;
}
const lotGap = (l, x, y, w, h) => Math.max(x - l.x - l.w, l.x - x - w, y - l.y - l.h, l.y - y - h);
function assemble(i) {
  if (S.era < 3 || S.pop < 12000) return 0;
  let r = R(),
    z = SITES[4];
  for (const q of SITES)
    if (S.era >= q[2] && (r -= q[3]) < 0) {
      z = q;
      break;
    }
  const [w, h] = z,
    area = w * h;
  let s = null;
  for (let k = 0; k < area && !s; k++) s = siteFor((i % N) - ((R() * w) | 0), ((i / N) | 0) - ((R() * h) | 0), w, h);
  if (!s || s.v < 0.74 + (area > 6 ? 0.12 : 0) || !pays(i)) return 0;
  /* not shoulder to shoulder, and never more than about a fifth of a neighbourhood */
  let near = 0,
    like = null;
  for (const l of S.lots) {
    const g = lotGap(l, s.x, s.y, w, h);
    if (g < 1 || (g < 7 && area > 6 && l.w * l.h > 6)) return 0;
    if (g < 6) near += l.w * l.h;
    if (g < 5) like = l;
  }
  if (near + area > (area > 9 ? 56 : 42)) return 0;
  const tall = [0, 0, 0, 62, 84, 100, 118, 126, 132, 138][S.era],
    by = s.plots.reduce((n, j) => n + byRight(j), 0) + s.street.length * 12,
    was = s.plots.reduce((n, j) => n + (S.type[j] ? STOREYS[S.lvl[j]] * 0.75 : 0), 0);
  let f = clamp((24 + 100 * clamp((s.v - 0.6) / 0.75, 0, 1)) * (0.5 + R() ** 1.4 * 0.9), 28, tall);
  if (like && Math.abs(like.f - f) < 14) f = f < 50 ? f + 22 : f * 0.68;
  const cover = area * COVER[area];
  let need = Math.round(f * cover - by),
    from = [];
  if (need > 0) {
    const q = sellers(s.x, s.y, w, h, need, 3);
    if (q.got < need) {
      f = (by + q.got) / cover;
      need = q.got;
    }
    from = q.from;
  }
  /* it has to be worth pulling down what is there */
  if (f < 28 || f * cover < was * 1.02) return 0;
  const [c] = nearest(s.x, s.y),
    /* offices where work is short or the district lives by it, homes where hands are */
    desks = 0.35 + (0.85 - S.jobs / S.pop) * 2.4 + (c.ch === 'finance' ? 0.25 : 0) + (s.v - 1) * 0.3,
    t = R() < desks || (S.plan && s.plots.some(j => nu[j])) ? COM : RES,
    l = { x: s.x, y: s.y, w, h, f: Math.round(f), t, m: 0, q: (R() * 4) | 0, nm: (R() * 960) | 0, yr: year() };
  l.m = lotForm(l);
  if (s.street.length) closeStreet(s.street);
  S.lots.push(l);
  const all = lotTiles(l);
  for (const j of all) {
    boughtBy.delete(j);
    put(j, t, LOT);
    lotOf[j] = S.lots.length;
  }
  const to = id(l.x, l.y);
  if (from.length) {
    const d = trade(to, from, need),
      m = from.find(j => S.type[j] === MARK);
    if (m != null && (S.airTold ?? -99) < year() - 14) {
      S.airTold = year();
      say(`${lotLabel(m)} sells the air above it, and ${lotName(l)} rises ${l.f} storeys next door.`, l.x, l.y);
      return d;
    }
  }
  if (S.lots.length === 1) say(`${lotName(l)} goes up on ${plural(area, 'plot')} at once: the first of the big towers.`, l.x, l.y);
  else if (l.f > (S.topF || 60) + 7) say(`${lotName(l)} is now the tallest in ${S.name}, at ${l.f} storeys.`, l.x, l.y);
  else if (s.street.length && R() < 0.25) say(`A side street is closed to make way for ${lotName(l)}.`, l.x, l.y);
  S.topF = Math.max(S.topF || 60, l.f);
  return 1;
}
const lotLabel = i => LMN(S.vr[i], (hash(i % N, (i / N) | 0, 77) * 16) | 0) || 'The ' + LM[S.vr[i]].toLowerCase();

/* ---------- keeping the books ---------- */
/* Everything here can be worked out from S.lots and S.deals. A tower that has lost a plot, to a runway say, comes down
   to ordinary buildings on the rest; and when a buyer is gone, those who sold to it may build again. */
function lotsBuild() {
  lotOf.fill(0);
  const whole = l => lotTiles(l).every(i => S.lvl[i] === LOT && S.type[i] === l.t);
  if (!S.lots.every(whole)) S.lots = S.lots.filter(whole);
  S.lots.forEach((l, k) => {
    for (const i of lotTiles(l)) lotOf[i] = k + 1;
  });
  for (let i = 0; i < A; i++)
    if (S.lvl[i] === LOT && !lotOf[i]) {
      S.lvl[i] = 4;
      dirty(i % N, (i / N) | 0, 0);
    }
  boughtBy.clear();
  soldBy.clear();
  airSold.fill(0);
  S.deals = S.deals.filter(d => S.type[d.to] && S.type[d.to] < 3 && S.lvl[d.to] > 4);
  for (const d of S.deals) {
    boughtBy.set(d.to, d);
    for (const i of d.from) {
      airSold[i] = 1;
      soldBy.set(i, d);
    }
  }
}
/* once a year: the market cools, the city takes its duty, and some of the oldest towers are refaced in today's fashion */
function airYear() {
  S.airp += (0.7 - S.airp) * 0.07;
  S.airLast = S.airNow;
  S.duty = Math.round(S.airNow.m * 0.05);
  S.airNow = { f: 0, m: 0 };
  for (const l of S.lots)
    if (year() - (l.re || l.yr) > 130 && hash(l.x, l.y, 15) < 0.4 && R() < 0.008) {
      l.re = year();
      l.m = lotForm(l);
      for (const i of lotTiles(l)) {
        bornT[i] = now;
        dirty(i % N, (i / N) | 0, 0);
      }
    }
}
/* what the info bar says about air rights at a tile */
function airNote(i) {
  const l = lotAt(i),
    d = boughtBy.get(l ? id(l.x, l.y) : i),
    s = soldBy.get(i);
  if (d) return `It bought ${plural(d.f, 'storey')} of air rights from ${plural(d.from.length, 'neighbour')} in year ${d.y}.`;
  if (!s) return '';
  const b = lotAt(s.to);
  return `It sold its air rights to ${b ? lotName(b) : 'the tower next door'} in year ${s.y}, so it will never grow taller.`;
}
const airState = i => (airSold[i] ? 1 : lotAt(i) || boughtBy.has(i) ? 2 : S.era > 2 && S.pop > 12000 && spareAir(i) ? 3 : 0);
function towersTab() {
  if (!S.lots.length && !S.deals.length) return para('Nobody has needed any yet. The trade begins once steel frames and lifts make tall buildings pay.');
  const sold = S.deals.reduce((n, d) => n + d.from.length, 0);
  return (
    para(
      'Each plot may be built to a set height. To go higher, a builder buys the storeys that low neighbours are not using, and those neighbours stay low for good.'
    ) +
    facts([
      ['Price of a storey in the centre', fmt(airPrice(id(S.cen[0].x, S.cen[0].y))) + ' crowns'],
      ['Storeys sold last year', fmt((S.airLast || S.airNow).f)],
      ['Buildings that have sold and stay low', fmt(sold)],
      ['Towers on merged plots', fmt(S.lots.length)]
    ]) +
    [...S.lots]
      .sort((a, b) => b.f - a.f)
      .slice(0, 6)
      .map(
        l =>
          `<div class="place"><div><b>${esc(lotName(l))}</b><small>${l.f} storeys on ${l.w * l.h} plots, year ${l.yr}. ${l.t === RES ? 'Home to ' + fmt(lotRoom(l)) : fmt(lotRoom(l)) + ' jobs'}.</small></div>${showBtn(l.x + l.w / 2, l.y + l.h / 2)}</div>`
      )
      .join('')
  );
}
