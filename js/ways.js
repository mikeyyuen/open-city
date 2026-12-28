/* Wide roads. A dual carriageway (S.road 5, two lanes each way) and a motorway (6, three lanes each way) are two
   tiles across: one carriageway to a tile, each one-way, keeping to the left. S.way holds the headings traffic may
   take along a tile, one bit for each of DIR; 0 is a junction box or the end of the road, where it may go anywhere. */
const LANEO = { 5: [0.13, -0.24], 6: [0.16, -0.08, -0.32] };
const isWide = i => S.road[i] > 4;
/* may a car on tile (x, y) set off in heading d? Never against the flow, and across a central reservation only where
   there is a gap in it */
function mayGo(x, y, d) {
  const [dx, dy] = DIR[d],
    X1 = x + dx,
    Y1 = y + dy;
  if (!isRoad(X1, Y1)) return false;
  const i = id(x, y),
    j = id(X1, Y1),
    a = S.road[i],
    b = S.road[j];
  if (a < 5 && b < 5) return true;
  const wa = S.way[i],
    back = 1 << ((d + 2) & 3);
  if (b > 4 && S.way[j] === back) return false;
  if (a < 5 || !wa || wa & (1 << d)) return true;
  if (wa === back) return false;
  /* off to the side: a street, or over to the other carriageway */
  return b < 5 || !flowsOn(i) || gapIn(x, y, X1, Y1, dx, dy);
}
const flowOf = i => [0, 1, 2, 3].find(d => S.way[i] === 1 << d) ?? -1;
function flowsOn(i) {
  const d = flowOf(i);
  return d >= 0 && isRoad((i % N) + DIR[d][0], ((i / N) | 0) + DIR[d][1]);
}
/* (x, y) and (p, q) are the two halves of a wide road, and (dx, dy) leads from the first to the second */
function gapIn(x, y, p, q, dx, dy) {
  const least = S.road[id(x, y)] === 6 ? 5 : 1,
    side = (a, b) => inn(a, b) && S.road[id(a, b)] >= least && S.road[id(a, b)] !== 4;
  return side(x - dx, y - dy) || side(p + dx, q + dy);
}
/* which lane somebody in lane l has on tile i in heading d, and how far left of the middle that is */
const laneOn = (i, d, l) => (S.road[i] > 4 && S.way[i] & (1 << d) ? Math.min(l, S.road[i] - 4) : 0),
  laneAt = (i, d, l) => (S.road[i] > 4 && S.way[i] & (1 << d) ? LANEO[S.road[i]][l] : S.road[i] === 3 ? 0.17 : 0.13);

/* ---------- building them ---------- */
const poor = c => S.e.m - c < -Math.max(3000, S.pop * 2);
/* A motorway is cut through a hillside and carried over water where it has to be; other roads are not. */
let heavy = false;
/* can this tile become half of a wide road? wet: the road is on a bridge hereabouts */
function widens(x, y, wet) {
  if (!inn(x, y)) return false;
  const i = id(x, y);
  if (belt[i] === 2 || (hill[i] && !heavy) || tramD[i] || magD[i] || stn[i] || S.road[i] > 3) return false;
  if (rail[i]) return S.road[i] > 0 && !water[i];
  if (water[i]) return (wet || heavy) && !S.type[i] && !S.ferry.some(l => l.includes(i));
  return S.type[i] !== MARK && !(S.type[i] && S.type[i] < 4 && S.lvl[i] > 3);
}
/* Turn as much of a path of road tiles as there is room for into a wide road, the second carriageway going down one
   side of it. Returns how many tiles were widened. */
function wide(p, cls, min = 6) {
  let best = [],
    bn = 0;
  heavy = cls === 6;
  for (const s of [1, -1]) {
    const l = [];
    for (let a = 0; a < p.length; a++) {
      let b = a;
      while (b < p.length && beside(p, b, s)) b++;
      const r = halves(p, a, b - 1, s, min);
      if (r) l.push(r);
      a = Math.max(a, b);
    }
    const n = l.reduce((q, r) => q + r[0].length, 0);
    if (n > bn) {
      bn = n;
      best = l;
    }
  }
  heavy = false;
  let wet = 0,
    cut = 0;
  for (const [on, off] of best) {
    for (const q of off)
      if (hill[id(...q)]) {
        hill[id(...q)] = 0;
        cut = 1;
      }
    lay(off);
    pave(on, cls);
    pave(off, cls);
    if ([...on, ...off].some(q => water[id(...q)])) wet = 1;
  }
  if (cut) mesh();
  if (wet) relane();
  return bn;
}
/* the tiles beside step k of a path: none on the inside of a bend, three round the outside. null if one is no good */
function beside(p, k, s) {
  const [x, y] = p[k],
    dir = (a, b) => [b[0] - a[0], b[1] - a[1]],
    din = k ? dir(p[k - 1], p[k]) : dir(p[0], p[1] || p[0]),
    out = k + 1 < p.length ? dir(p[k], p[k + 1]) : din,
    /* s 1 is the left-hand side, -1 the right */
    side = ([a, b]) => [b * s, -a * s],
    [ax, ay] = side(din),
    [bx, by] = side(out),
    wet = [k - 1, k, k + 1].some(j => p[j] && water[id(...p[j])]);
  if (!widens(x, y, 1)) return null;
  let l;
  if (ax === bx && ay === by) l = [[x + ax, y + ay]];
  else if (ax === out[0] && ay === out[1]) l = [];
  else
    l = [
      [x + ax, y + ay],
      [x + ax + bx, y + ay + by],
      [x + bx, y + by]
    ];
  /* nor beside a wide road there is already, on its other side */
  if (l.length === 1 && [0, 1].every(j => inn(x - ax + out[0] * j, y - ay + out[1] * j) && isWide(id(x - ax + out[0] * j, y - ay + out[1] * j)))) return null;
  if (rail[id(x, y)] && !(l.length === 1 && railAt(...l[0]))) return null;
  for (const [u, v] of l) {
    if (!widens(u, v, wet)) {
      /* a level crossing takes the second carriageway as well, where the line runs straight across */
      if (!(rail[id(x, y)] && inn(u, v) && railAt(u, v) && !water[id(u, v)] && !magD[id(u, v)])) return null;
    }
    if (rail[id(u, v)] && !rail[id(x, y)]) return null;
    /* another road running hard alongside would be one long junction */
    if (l.length === 1 && roadAt(u + ax, v + ay) && roadAt(u + ax + out[0], v + ay + out[1])) return null;
  }
  return l;
}
function halves(p, a, b, s, min) {
  const dry = k => !water[id(...p[k])] && !rail[id(...p[k])];
  while (a < b && !dry(a)) a++;
  while (b > a && !dry(b)) b--;
  if (b - a + 1 < min) return null;
  const on = p.slice(a, b + 1),
    off = [],
    seen = new Set(on.map(q => id(...q)));
  for (let k = 0; k < on.length; k++)
    for (const q of beside(on, k, s) || []) {
      const e = off[off.length - 1];
      if (e && e[0] === q[0] && e[1] === q[1]) continue;
      if ((e && Math.abs(e[0] - q[0]) + Math.abs(e[1] - q[1]) !== 1) || seen.has(id(...q))) return null;
      seen.add(id(...q));
      off.push(q);
    }
  if (off.length < 3) return null;
  /* the left-hand one goes the way the path does */
  return s > 0 ? [on.reverse(), off] : [on, off.reverse()];
}
/* one carriageway, in the order it is driven */
function pave(l, cls) {
  l.forEach(([x, y], k) => {
    const i = id(x, y),
      q = l[k + 1];
    S.road[i] = cls;
    /* the ends are boxes, for turning round in, but not where the road runs off the map */
    const rim = x === 0 || y === 0 || x === N - 1 || y === N - 1,
      [u, v] = q || [2 * x - l[k - 1][0], 2 * y - l[k - 1][1]];
    S.way[i] = (q && k) || rim ? 1 << DIR.findIndex(([a, b]) => x + a === u && y + b === v) : 0;
    dirty(x, y, 1);
  });
}
/* the way along existing roads from one place to another, keeping to streets that could be widened */
function along(sx, sy, tx, ty, r = 6) {
  let st = -1,
    gl = -1,
    bd = r * r + 1,
    gd = r * r + 1;
  for (const i of roads) {
    if (water[i] || S.road[i] === 4) continue;
    const x = i % N,
      y = (i / N) | 0,
      d = (x - sx) ** 2 + (y - sy) ** 2,
      e = (x - tx) ** 2 + (y - ty) ** 2;
    if (d < bd) {
      bd = d;
      st = i;
    }
    if (e < gd) {
      gd = e;
      gl = i;
    }
  }
  if (st < 0 || gl < 0 || st === gl) return null;
  return path(
    st,
    i => i === gl,
    (x, y, d) => {
      const i = id(x, y),
        c = S.road[i];
      if (!c || c === 4) return -1;
      if (c > 4) return 1;
      const [a, b] = DIR[d];
      return widens(x, y, 1) && (widens(x + b, y - a, water[i]) || widens(x - b, y + a, water[i])) ? 2 : 5;
    },
    () => 0,
    6
  );
}
/* from the motor age: trunk roads become motorways, and the main streets between districts dual carriageways */
function widerRoads() {
  if (S.era < 4) return;
  if (S.t % 24 === 0)
    for (const h of S.hw) {
      if (h.w || poor(9000)) continue;
      h.w = 1;
      const n = wide(trunkFrom(h.i), 6, 12);
      if (n < 8) continue;
      S.e.m -= 4000 + n * 60;
      const o = S.out.find(o => o.side === h.side);
      say(`The trunk road to ${o ? o.n : 'the edge of the map'} is rebuilt as a motorway, three lanes each way.`, h.i % N, (h.i / N) | 0);
      break;
    }
  S.arts ??= [];
  if (S.t % 24 === 12 && S.arts.length < Math.min(16, S.pop / 9000)) {
    let b = null,
      bs = 0;
    const big = [...S.cen].sort((a, c) => c.p + c.j - a.p - a.j).slice(0, 14);
    for (const a of big)
      for (const c of big) {
        const d = Math.hypot(a.x - c.x, a.y - c.y);
        if (a === c || d < 9 || d > 60 || S.arts.includes(a.n + '|' + c.n) || S.arts.includes(c.n + '|' + a.n)) continue;
        const s = Math.sqrt(((a.p || 0) + (a.j || 0) + 1) * ((c.p || 0) + (c.j || 0) + 1)) / (d + 12);
        if (s > bs) {
          bs = s;
          b = [a, c];
        }
      }
    if (b && !poor(9000)) {
      S.arts.push(b[0].n + '|' + b[1].n);
      const p = along(b[0].x, b[0].y, b[1].x, b[1].y),
        n = p ? wide(p, 5) : 0;
      if (n) S.e.m -= 1500 + n * 40;
      if (n > 9) say(`The road from ${b[0].n} to ${b[1].n} becomes a dual carriageway.`, ...p[p.length >> 1]);
    }
  }
}
/* the longest run of trunk road that starts at the edge of the map */
function trunkFrom(st) {
  const from = new Map([[st, -1]]),
    q = [st];
  for (const i of q)
    for (const [a, b] of DIR) {
      const x = (i % N) + a,
        y = ((i / N) | 0) + b;
      if (inn(x, y) && S.road[id(x, y)] === 2 && !from.has(id(x, y))) {
        from.set(id(x, y), i);
        q.push(id(x, y));
      }
    }
  const o = [];
  for (let i = q[q.length - 1]; i >= 0; i = from.get(i)) o.push([i % N, (i / N) | 0]);
  return o;
}

/* ---------- painting one ---------- */
/* one tile of a carriageway, on the ground layer. rect fills [u0, v0, u1, v1] */
function paintWide(i, g, rect, W) {
  const x = i % N,
    y = (i / N) | 0,
    six = S.road[i] === 6,
    sn = snowy(),
    tar = six ? '#434d56' : sn ? '#66717a' : '#4f5962',
    line = '#ffffffd0',
    f = flowOf(i),
    at = d => inn(x + DIR[d][0], y + DIR[d][1]) && S.road[id(x + DIR[d][0], y + DIR[d][1])],
    from = f >= 0 && at((f + 2) & 3) > 4 && [0, 1 << f].includes(S.way[id(x - DIR[f][0], y - DIR[f][1])]);
  if (W)
    for (const [d, q, c] of [
      [1, [-0.02, 1, 1.02, 1], '#b9a88c'],
      [0, [1, -0.02, 1, 1.02], '#94846a']
    ])
      if (!at(d))
        poly(
          g,
          [
            [q[0], q[1], 0],
            [q[2], q[3], 0],
            [q[2], q[3], -5],
            [q[0], q[1], -5]
          ],
          c
        );
  if (f < 0 || !from) {
    /* a bend, a junction box or the end of the road: tarmac, with a kerb wherever no road leads on */
    const e = d => (at(d) ? -0.04 : 0.1);
    rect([-0.04 * !!at(2), -0.04 * !!at(3), 1 + 0.04 * !!at(0), 1 + 0.04 * !!at(1)], W ? '#f0e4c9' : sn ? '#e3e8e8' : '#ddd6c6');
    rect([e(2), e(3), 1 - e(0), 1 - e(1)], tar);
    return;
  }
  /* t runs along the road and o across it, left being positive, as for the cars */
  const [dx, dy] = DIR[f],
    R4 = (t0, t1, o0, o1, c) => {
      const u = [0.5 + dx * (t0 - 0.5) + dy * o0, 0.5 + dx * (t1 - 0.5) + dy * o1],
        v = [0.5 + dy * (t0 - 0.5) - dx * o0, 0.5 + dy * (t1 - 0.5) - dx * o1];
      rect([Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)], c);
    },
    a = at((f + 2) & 3) ? -0.04 : 0,
    b = at(f) ? 1.04 : 1,
    left = at((f + 3) & 3),
    rx = DIR[(f + 1) & 3];
  R4(a, b, -0.52, left ? 0.54 : 0.5, W ? '#e6dac0' : six ? grass() : sn ? '#e3e8e8' : '#ddd6c6');
  R4(a, b, -0.45, six ? 0.44 : 0.34, tar);
  /* where a side street joins, the verge opens */
  if (left) R4(0.16, 0.84, 0.3, 0.54, tar);
  if (six) {
    R4(a, b, 0.285, 0.3, line);
    R4(a, b, -0.445, -0.43, line);
    for (const o of [0.04, -0.2]) for (const t of [0.1, 0.6]) R4(t, t + 0.28, o - 0.01, o + 0.01, line);
  } else {
    R4(a, b, 0.31, 0.322, '#ffd21fa0');
    for (const t of [0.1, 0.6]) R4(t, t + 0.26, -0.067, -0.047, line);
  }
  /* the central reservation: planted along a dual carriageway, a barrier down a motorway */
  if (at((f + 1) & 3) > 4 && gapIn(x, y, x + rx[0], y + rx[1], rx[0], rx[1])) R4(0.14, 0.86, -0.54, -0.44, tar);
  else if (six) {
    R4(a, b, -0.52, -0.45, '#9aa39f');
    R4(a, b, -0.52, -0.485, '#dfe4e0');
  } else {
    R4(a, b, -0.52, -0.45, '#c9c2b2');
    R4(a, b, -0.52, -0.465, sn ? '#e8f0ee' : dry ? '#d9a865' : '#6fae52');
  }
}
