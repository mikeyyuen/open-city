/* Founding, path finding, streets, trunk roads and the main railway. */
function found() {
  let b = null,
    bs = -1e9;
  for (let y = 20; y < N - 20; y += 2)
    for (let x = 20; x < N - 20; x += 2) {
      if (!landAt(x, y)) continue;
      let w = 0,
        l = 0;
      for (let a = -6; a <= 6; a += 2)
        for (let c = -6; c <= 6; c += 2) {
          const j = id(x + a, y + c);
          water[j] ? w++ : hill[j] ? 0 : l++;
        }
      const s = l * 0.9 + (w > 4 ? 14 : 0) - Math.hypot(x - N / 2, y - N / 2) * 0.7 + R() * 6;
      if (s > bs) {
        bs = s;
        b = [x, y];
      }
    }
  const [x, y] = b || [N / 2, N / 2];
  S.cen.push({ x, y, w: 0.75, t: 0, n: DST[(hash(5, 5, 1) * DST.length) | 0] });
  lay([[x, y]]);
  const d = R() < 0.5 ? 0 : 1;
  for (const s of [d, d + 2]) {
    const c = [];
    for (let k = 1; k < 6; k++) {
      const p = [x + DIR[s][0] * k, y + DIR[s][1] * k];
      if (!landAt(...p)) break;
      c.push(p);
    }
    lay(c);
  }
  fields();
  say('Settlers found ' + S.name + ' in ' + LW[S.land] + '.', x, y);
}
function lay(cells) {
  for (const [x, y] of cells) {
    const i = id(x, y);
    if (S.road[i]) continue;
    S.road[i] = 1;
    roads.push(i);
    S.type[i] = S.lvl[i] = 0;
    S.cut[i] = 1;
    S.nr++;
    dirty(x, y, 1);
  }
}

/* cheapest path over (cell, heading) states, with a bucket queue */
function path(from, goal, cost, must, turn) {
  const D = new Float32Array(A * 4).fill(1e9),
    P = new Int32Array(A * 4).fill(-1),
    B = [[]];
  for (let d = 0; d < 4; d++) {
    D[from * 4 + d] = 0;
    B[0].push(from * 4 + d);
  }
  for (let c = 0; c < B.length && c < 2400; c++) {
    const L = B[c];
    if (!L) continue;
    for (let q = 0; q < L.length; q++) {
      const s = L[q];
      if (D[s] < c) continue;
      const i = s >> 2,
        d = s & 3;
      if (i !== from && goal(i)) {
        const o = [];
        for (let j = s; j >= 0; j = P[j]) o.push([(j >> 2) % N, ((j >> 2) / N) | 0]);
        return o;
      }
      for (let e = 0; e < 4; e++) {
        if (e === (d + 2) % 4 || (e !== d && i !== from && must(i))) continue;
        const x = (i % N) + DIR[e][0],
          y = ((i / N) | 0) + DIR[e][1];
        if (!inn(x, y)) continue;
        const k = cost(x, y, e);
        if (k < 0) continue;
        const w = c + k + (e !== d && i !== from ? turn : 0),
          t = id(x, y) * 4 + e;
        if (w < D[t]) {
          D[t] = w;
          P[t] = s;
          (B[w] = B[w] || []).push(t);
        }
      }
    }
    B[c] = 0;
  }
  return null;
}
const crossOK = (x, y, d) => {
  const [a, b] = DIR[d];
  return railAt(x + b, y + a) && railAt(x - b, y - a) && !railAt(x + a, y + b) && !railAt(x - a, y - b) && !water[id(x, y)];
};
const bcost = j => (S.type[j] && S.type[j] < 4 ? 3 + S.lvl[j] * 2 : 2);
/* a new road from a place to the nearest street; never through a landmark, a nature reserve or the tiles in no */
const route = (tx, ty, no) =>
  path(
    id(tx, ty),
    i => S.road[i] && !water[i] && !rail[i],
    (x, y, d) => {
      const j = id(x, y);
      return (no && no.has(j)) || belt[j] === 2 || !buildable(x, y) || hill[j] || S.type[j] === MARK
        ? -1
        : rail[j]
          ? crossOK(x, y, d)
            ? 3
            : -1
          : water[j]
            ? 5
            : bcost(j);
    },
    i => rail[i] || water[i],
    2
  );
function railway() {
  const c = S.cen[0];
  let wp = -1,
    bs = -9;
  for (let y = c.y - 9; y <= c.y + 9; y++)
    for (let x = c.x - 9; x <= c.x + 9; x++) {
      if (!landAt(x, y) || S.road[id(x, y)] || S.type[id(x, y)] === MARK) continue;
      const s = -Math.abs(Math.hypot(x - c.x, y - c.y) - 6) - S.lvl[id(x, y)] + R();
      if (s > bs) {
        bs = s;
        wp = id(x, y);
      }
    }
  if (wp < 0) return;
  const used = new Set(),
    side = i => {
      const x = i % N,
        y = (i / N) | 0;
      return x === 0 ? 1 : y === 0 ? 2 : x === N - 1 ? 3 : y === N - 1 ? 4 : 0;
    };
  let s1 = 0;
  const cost = (x, y, d) => {
    const j = id(x, y),
      [a, b] = DIR[d];
    if (hill[j] > 1 || S.type[j] === MARK || used.has(j)) return -1;
    if (S.road[j]) return water[j] || roadAt(x + a, y + b) || roadAt(x - a, y - b) ? -1 : 4;
    return water[j] ? 7 : hill[j] ? 8 : bcost(j);
  };
  const go = () =>
    path(
      wp,
      i => !water[i] && side(i) && side(i) !== s1,
      cost,
      i => S.road[i] || water[i],
      9
    );
  const a = go();
  if (!a) return;
  s1 = side(id(...a[0]));
  for (const [x, y] of a) if (id(x, y) !== wp) used.add(id(x, y));
  const b = go();
  S.rail = [
    ...a.map(p => id(...p)),
    ...(b
      ? b
          .reverse()
          .slice(1)
          .map(p => id(...p))
      : [])
  ];
  for (const i of S.rail) {
    rail[i] = 1;
    S.cut[i] = 1;
    hill[i] = 0;
    S.type[i] = S.lvl[i] = 0;
  }
  mesh();
  for (const i of S.rail) dirty(i % N, (i / N) | 0, 1);
  for (const [p, q] of DIR) {
    const x = (wp % N) + p,
      y = ((wp / N) | 0) + q;
    if (landAt(x, y) && !S.road[id(x, y)] && S.type[id(x, y)] !== MARK) {
      put(id(x, y), MARK, 1);
      S.vr[id(x, y)] = 9;
      break;
    }
  }
  say('The railway arrives, with a station near ' + c.n + '.', wp % N, (wp / N) | 0);
}

/* would a road here run hard against a parallel one? */
function okRoad(x, y, d) {
  if (!buildable(x, y)) return false;
  const i = id(x, y);
  if (belt[i] || hill[i] || rail[i] || S.type[i] === MARK || (S.type[i] === PARK && R() < 0.7) || (S.type[i] && S.type[i] < 4 && S.lvl[i] > 1)) return false;
  const [dx, dy] = DIR[d];
  for (const s of [1, -1]) {
    const lx = -dy * s,
      ly = dx * s;
    if (roadAt(x + lx, y + ly) && (roadAt(x + lx - dx, y + ly - dy) || roadAt(x + lx + dx, y + ly + dy))) return false;
    if (roadAt(x + 2 * lx, y + 2 * ly) && roadAt(x + 2 * lx - dx, y + 2 * ly - dy) && R() < 0.85) return false;
  }
  return true;
}
function growRoad() {
  let best = null,
    bs = -9;
  for (let k = 0, m = (1 + R() * 6) | 0; k < m; k++) {
    const i = roads[(R() * roads.length) | 0];
    if (water[i] || rail[i] || val[i] < 0.04) continue;
    const s = val[i] + R() * 0.8;
    if (s > bs) {
      bs = s;
      best = i;
    }
  }
  if (best == null) return;
  let x = best % N,
    y = (best / N) | 0,
    d = (R() * 4) | 0;
  const L = (3 + R() * (S.pop > 3000 ? 9 : 6)) | 0,
    wig = S.pop > 4000 ? 0.04 : 0.13,
    out = [];
  let bridged = 0;
  for (let k = 0; k < L; k++) {
    if (k > 1 && R() < wig) d = (d + (R() < 0.5 ? 1 : 3)) % 4;
    const [dx, dy] = DIR[d],
      nx = x + dx,
      ny = y + dy;
    if (!inn(nx, ny)) break;
    if (roadAt(nx, ny)) {
      if (!k) return;
      break;
    }
    if (railAt(nx, ny)) {
      const ex = nx + dx,
        ey = ny + dy;
      if (!crossOK(nx, ny, d) || roadAt(nx - dy, ny - dx) || roadAt(nx + dy, ny + dx) || !landAt(ex, ey) || (!roadAt(ex, ey) && !okRoad(ex, ey, d))) break;
      out.push([nx, ny], [ex, ey]);
      x = ex;
      y = ey;
      k++;
      continue;
    }
    if (!okRoad(nx, ny, d)) break;
    if (water[id(nx, ny)]) {
      if (S.pop < 220 || R() < 0.4 || bridged) break;
      const span = [];
      let bx = nx,
        by = ny,
        ok = false;
      for (let m = 0; m < 8; m++) {
        if (!inn(bx, by) || railAt(bx, by)) break;
        if (!water[id(bx, by)]) {
          /* the far bank has to take a road as well: a bridge does not land on a landmark */
          ok = landAt(bx, by) && (roadAt(bx, by) || okRoad(bx, by, d));
          break;
        }
        /* a fish farm, a turbine or a pier in the way */
        if (S.type[id(bx, by)]) break;
        span.push([bx, by]);
        for (let s = -6; s <= 6; s++) {
          const ax = bx - dy * s,
            ay = by + dx * s;
          if (inn(ax, ay) && water[id(ax, ay)] && S.road[id(ax, ay)]) span.bad = 1;
        }
        bx += dx;
        by += dy;
      }
      if (!ok || span.bad || !span.length || (roadAt(bx, by) && span.length < 2)) break;
      out.push(...span, [bx, by]);
      x = bx;
      y = by;
      bridged = 1;
      k = Math.min(k, L - 4);
      continue;
    }
    out.push([nx, ny]);
    x = nx;
    y = ny;
  }
  if (out.length < 2) return;
  lay(out);
  if (bridged && !S.done.includes('br')) {
    S.done.push('br');
    say('The first bridge opens.', x, y);
  }
}
/* a trunk road from the edge of town to the edge of the map */
function highway(side) {
  let st = -1,
    bd = 1e9;
  const far = i => [i % N, (i / N) | 0, N - 1 - (i % N), N - 1 - ((i / N) | 0)][side];
  for (const i of roads)
    if (!water[i] && far(i) < bd) {
      bd = far(i);
      st = i;
    }
  if (st < 0) return 0;
  const p = path(
    st,
    i => far(i) === 0 && !water[i],
    (x, y, d) => {
      const j = id(x, y);
      return hill[j] > 1 || S.type[j] === MARK || belt[j] === 2
        ? -1
        : rail[j]
          ? crossOK(x, y, d)
            ? 3
            : -1
          : S.road[j]
            ? 1
            : water[j]
              ? 9
              : hill[j]
                ? 7
                : bcost(j);
    },
    i => rail[i] || water[i],
    8
  );
  if (!p) return 0;
  for (const [x, y] of p) hill[id(x, y)] = 0;
  lay(p);
  for (const [x, y] of p) {
    S.road[id(x, y)] = 2;
    dirty(x, y, 1);
  }
  mesh();
  S.hw.push({ side, i: id(...p[0]) });
  return st + 1;
}
