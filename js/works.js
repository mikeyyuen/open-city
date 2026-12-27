/* Placing big things: utilities, farms, ports, airports, landmarks and elevated lines. */
const samp = f => {
  for (let k = 0; k < 400; k++) {
    const i = (R() * A) | 0;
    if (f(i)) return i;
  }
  return -1;
};
/* a free w by h block beside a road; BIG kinds draw one large sprite on the front tile */
function block(w, h, want, all) {
  let best = null,
    bs = -1e9;
  for (let k = 0; k < 700; k++) {
    const o = roads[(R() * roads.length) | 0],
      x = (o % N) + ((R() * (w + 2)) | 0) - w,
      y = ((o / N) | 0) + ((R() * (h + 2)) | 0) - h,
      cx = x + (w >> 1),
      cy = y + (h >> 1);
    if (!buildable(x, y) || !buildable(x + w, y + h)) continue;
    let s = want(cx, cy, nearest(cx, cy)[1], val[id(cx, cy)]);
    if (s == null || (S.plan && all[0] !== 37 && homesNear(cx, cy, 5))) continue;
    let ok = 1,
      nr = 0;
    for (let b = 0; b < h && ok; b++)
      for (let a = 0; a < w; a++) {
        const X = x + a,
          Y = y + b,
          j = id(X, Y);
        if (!landAt(X, Y) || S.road[j] || S.type[j] === MARK || S.lvl[j] > 2) {
          ok = 0;
          break;
        }
        if (S.type[j] && S.type[j] < 4) s -= 0.4;
        if (nearRoad(X, Y)) nr = 1;
      }
    if (ok && nr && (s += R() * 0.3) > bs) {
      bs = s;
      best = [x, y];
    }
  }
  if (!best) return 0;
  const [x, y] = best;
  let q = 0;
  for (let b = 0; b < h; b++)
    for (let a = 0; a < w; a++) {
      const j = id(x + a, y + b),
        f = w === 3 && h === 3 ? a === 1 && b === 1 : a === w - 1 && b === h - 1;
      put(j, MARK, 1);
      S.vr[j] = typeof all === 'number' ? (f ? all : all + 100) : all[b * w + a];
      if (f) q = j + 1;
    }
  return q;
}
const rural = (x, y, d, v) => (d < 7 || d > 48 ? null : -Math.abs(v - 0.08) * 4 - Math.abs(d - 16) * 0.02);
const big = (k, coast) => block(2, 2, (x, y, d, v) => (coast && wdNear(x, y) < 3 ? null : rural(x, y, d, v)), k),
  solar = () => block(3, 2, rural, [37, 37, 37, 37, 37, 37]),
  landfill = () => block(2, 2, rural, [44, 44, 44, 44]);
function turbine() {
  if (R() < 0.45) {
    const i = samp(
      i => water[i] && wd[i] > 1 && wd[i] < 5 && !S.type[i] && !S.road[i] && !rail[i] && buildable(i % N, (i / N) | 0) && nearest(i % N, (i / N) | 0)[1] < 40
    );
    if (i >= 0) {
      put(i, MARK, 1);
      S.vr[i] = 8;
      return i + 1;
    }
  }
  return landmark(8);
}
function pens() {
  const i = samp(i => water[i] && wd[i] === 2 && !S.type[i] && !S.road[i] && !rail[i] && buildable(i % N, (i / N) | 0) && nearest(i % N, (i / N) | 0)[1] < 28);
  if (i < 0) return 0;
  put(i, MARK, 1);
  S.vr[i] = 48;
  return i + 1;
}
/* pylons march from a new plant towards the nearest district */
function grid(q) {
  if (!q) return 0;
  let i = q - 1,
    x = i % N,
    y = (i / N) | 0,
    last = i,
    n = 0;
  const c = nearest(x, y)[0];
  for (let k = 0; k < 70; k++) {
    const dx = c.x - x,
      dy = c.y - y;
    if (Math.hypot(dx, dy) < 5) break;
    if (Math.abs(dx) > Math.abs(dy)) x += Math.sign(dx);
    else y += Math.sign(dy);
    if (++n % 3) continue;
    const j = id(x, y);
    if (val[j] > 0.55) break;
    if (landAt(x, y) && !S.road[j] && (!S.type[j] || S.type[j] === FARM)) {
      put(j, MARK, 1);
      S.vr[j] = 40;
      if (S.wires.length < 500) S.wires.push([last, j]);
      last = j;
    }
  }
  return q;
}
/* a patch of fields in open country, with a lane back to the nearest road */
function farmland() {
  let b = null,
    bs = -1e9;
  for (let k = 0; k < 200; k++) {
    const o = roads[(R() * roads.length) | 0],
      x = (o % N) + ((R() * 28 - 14) | 0),
      y = ((o / N) | 0) + ((R() * 28 - 14) | 0);
    if (!buildable(x - 7, y - 7) || !buildable(x + 7, y + 7)) continue;
    const d = nearest(x, y)[1];
    if (d < 12) continue;
    let n = 0;
    for (let a = -6; a <= 6; a += 2)
      for (let c = -6; c <= 6; c += 2) {
        const j = id(x + a, y + c);
        if (!water[j] && !hill[j] && !S.type[j] && !S.road[j]) n++;
      }
    const s = n - d * 0.25 + R() * 6;
    if (n > 26 && s > bs) {
      bs = s;
      b = [x, y];
    }
  }
  if (!b) return 0;
  const [x, y] = b,
    crop = (R() * 10) | 0;
  let m = 0;
  if (landAt(x, y) && !S.road[id(x, y)] && S.type[id(x, y)] !== MARK) {
    const p = route(x, y);
    if (p && p.length < 40) lay(p);
  }
  for (let a = -6; a <= 6; a++)
    for (let c = -6; c <= 6; c++) {
      if (a * a + c * c > 40 + R() * 12) continue;
      const X = x + a,
        Y = y + c,
        j = id(X, Y);
      if (!landAt(X, Y) || S.road[j] || S.type[j] || sand[j]) continue;
      put(j, FARM, 1);
      const h = hash(X, Y, 62);
      S.vr[j] = ((crop + (((X >> 2) * 3 + (Y >> 2) * 5) % 3)) % 10) + 10 * (h < 0.06 ? 1 : h < 0.1 ? 2 : 0);
      m++;
    }
  return m > 20 ? id(x, y) + 1 : 0;
}
function seaRoute(i0, no) {
  const P = new Int32Array(A).fill(-2),
    q = [i0];
  P[i0] = -1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % N,
      y = (i / N) | 0;
    if (x < 2 || y < 2 || x > N - 3 || y > N - 3) {
      const o = [];
      for (let j = i; j >= 0; j = P[j]) o.push(j);
      return o.reverse();
    }
    for (const [a, b] of DIR) {
      const j = id(x + a, y + b);
      if (P[j] === -2 && water[j] && !S.road[j] && !rail[j] && !S.type[j] && !(no && no.has(j))) {
        P[j] = i;
        q.push(j);
      }
    }
  }
  return null;
}
/* A bridge or anything else built across a sea lane closes it: ships would be seen sailing through the deck. The
   port finds another way out to sea. If there is none, its ships come only as far as the last thing in the way,
   lie at anchor there and go back: `seaway` holds that shorter lane, or nothing where there is no room for one. */
const seaway = new Map();
function relane() {
  const shutAt = i => S.road[i] || S.type[i] || !water[i];
  for (const k of [...seaway.keys()]) if (!S.ports[k]) seaway.delete(k);
  S.ports.forEach((P, k) => {
    const was = seaway.has(k) ? seaway.get(k) : P.r;
    if (P.r.some(shutAt)) {
      const r = seaRoute(P.r[0]);
      if (r) {
        P.r = r;
        seaway.delete(k);
      } else {
        let last = P.r.length - 1;
        while (!shutAt(P.r[last])) last--;
        const out = P.r.slice(last + 3);
        seaway.set(k, out.length > 12 ? out : null);
      }
    } else seaway.delete(k);
    /* ships on a lane that has changed are gone, and others come by the new one */
    const now = seaway.has(k) ? seaway.get(k) : P.r;
    if (!now || !was || now.length !== was.length || now.some((i, j) => i !== was[j])) ships = ships.filter(s => s.p !== k);
  });
}
/* a container port on reclaimed land: cranes on the quay, stacks and sheds behind, a sea lane to the edge */
function port() {
  const cand = [],
    /* the sea lanes of the ports there already are, which no new quay may fill in */
    lanes = new Set();
  for (const o of S.ports) for (const j of o.r) lanes.add(j);
  for (let k = 0; k < 3000; k++) {
    const x = (EDGE + 5 + R() * (N - 2 * EDGE - 10)) | 0,
      y = (EDGE + 5 + R() * (N - 2 * EDGE - 10)) | 0;
    if (wd[id(x, y)] !== 1 || S.road[id(x, y)]) continue;
    const d = nearest(x, y)[1];
    if (d < 5 || d > 38) continue;
    for (let e = 0; e < 4; e++) {
      const [dx, dy] = DIR[e],
        ax = -dy,
        ay = dx,
        T = (u, w) => [x + ax * u + dx * w, y + ay * u + dy * w];
      let ok = landAt(...T(0, 4)) && !S.road[id(...T(0, 4))] && S.type[id(...T(0, 4))] !== MARK,
        s = -Math.abs(d - 13) + R() * 3,
        land = 0;
      for (let u = -3; u <= 3 && ok; u++)
        for (let w = -2; w <= 3; w++) {
          const [X, Y] = T(u, w),
            j = id(X, Y);
          if (
            w < 1
              ? !water[j] || S.road[j] || rail[j] || S.type[j]
              : !(landAt(X, Y) || (water[j] && wd[j] < 4 && !rail[j] && belt[j] !== 2)) || S.road[j] || S.type[j] === MARK || S.lvl[j] > 2 || lanes.has(j)
          ) {
            ok = 0;
            break;
          }
          if (w > 0) {
            if (!water[j]) land++;
            if (S.type[j] && S.type[j] < 4) s -= 1;
          }
        }
      if (ok && land > 9) cand.push([s + land * 0.2, x, y, e]);
    }
  }
  cand.sort((a, b) => b[0] - a[0]);
  for (const [, x, y, e] of cand.slice(0, 4)) {
    const [dx, dy] = DIR[e],
      ax = -dy,
      ay = dx,
      T = (u, w) => [x + ax * u + dx * w, y + ay * u + dy * w],
      /* the port is not there yet, so its road and its sea lane are told to keep off its plot */
      own = new Set(),
      quay = new Set();
    for (let u = -3; u <= 3; u++)
      for (let w = -2; w <= 3; w++) {
        own.add(id(...T(u, w)));
        if (w > 0) quay.add(id(...T(u, w)));
      }
    const sea = seaRoute(id(...T(0, -1)), quay);
    if (!sea) continue;
    const p = route(...T(0, 4), own);
    if (!p || p.length > 70) continue;
    for (let u = -3; u <= 3; u++)
      for (let w = 1; w <= 3; w++) {
        const j = id(...T(u, w));
        if (water[j]) {
          water[j] = 0;
          sand[j] = 0;
          S.fill.push(j);
        }
      }
    depths();
    for (let u = -3; u <= 3; u++)
      for (let w = 1; w <= 3; w++) {
        const [X, Y] = T(u, w),
          j = id(X, Y);
        put(j, MARK, 1);
        S.vr[j] =
          w === 1
            ? u % 2
              ? 52 + (((u + 3) >> 1) & 1)
              : dy
                ? 51
                : 50
            : w === 2
              ? 52 + ((u + 3) & 1)
              : u === 0
                ? 52
                : Math.abs(u) === 3
                  ? 55
                  : Math.abs(u) === 1
                    ? 54
                    : 53;
      }
    for (let a = -6; a <= 6; a++)
      for (let b = -5; b <= 6; b++) {
        const [X, Y] = T(a, b);
        if (inn(X, Y)) dirty(X, Y, 0);
      }
    lay(p);
    S.ports.push({ x: T(0, 1)[0], y: T(0, 1)[1], r: [id(...T(2, -1)), id(...T(1, -1)), ...sea] });
    return id(...T(0, 1)) + 1;
  }
  return 0;
}
function spaceport() {
  const q = block(4, 2, rural, [27, 57, 156, 156, 27, 58, 156, 56]);
  if (!q) return 0;
  const i = q - 1,
    x = (i % N) - 3,
    y = ((i / N) | 0) - 1;
  S.pads.push(id(x, y), id(x, y + 1));
  S.lz = id(x + 1, y);
  return q;
}
/* an elevated line that follows the streets between two places */
function maglev(tx, ty, kind = 0, sx = S.cen[0].x, sy = S.cen[0].y) {
  let st = -1,
    bd = 1e9,
    gl = -1,
    gd = 1e9;
  for (const i of roads) {
    if (water[i]) continue;
    const x = i % N,
      y = (i / N) | 0,
      d = Math.hypot(x - sx, y - sy),
      e = Math.hypot(x - tx, y - ty);
    if (d < bd) {
      bd = d;
      st = i;
    }
    if (e < gd) {
      gd = e;
      gl = i;
    }
  }
  if (st < 0 || gl < 0 || gd > 6 || bd > 6 || st === gl) return 0;
  const p = path(
    st,
    i => i === gl,
    (x, y) => (S.road[id(x, y)] ? 1 : -1),
    () => 0,
    5
  );
  if (!p || p.length < 12) return 0;
  S.mags.push(p.map(([x, y]) => id(x, y)));
  S.mk[S.mags.length - 1] = kind;
  magBuild();
  for (const [x, y] of p) dirty(x, y, 0);
  return gl + 1;
}
function landmark(k) {
  let b = -1,
    bs = -9;
  /* Everything but the lighthouse stands beside a road or within reach of a district, so only that part of the
     map is searched. The tiles left out are ones that would have been turned down anyway. */
  let x0 = 0,
    y0 = 0,
    x1 = N - 1,
    y1 = N - 1;
  if (k !== 5) {
    x0 = y0 = N;
    x1 = y1 = 0;
    for (const c of S.cen) {
      x0 = Math.min(x0, c.x - 35);
      x1 = Math.max(x1, c.x + 35);
      y0 = Math.min(y0, c.y - 35);
      y1 = Math.max(y1, c.y + 35);
    }
    for (const i of roads) {
      const x = i % N,
        y = (i / N) | 0;
      if (x - 1 < x0) x0 = x - 1;
      if (x + 1 > x1) x1 = x + 1;
      if (y - 1 < y0) y0 = y - 1;
      if (y + 1 > y1) y1 = y + 1;
    }
    x0 = Math.max(0, x0);
    y0 = Math.max(0, y0);
    x1 = Math.min(N - 1, x1);
    y1 = Math.min(N - 1, y1);
  }
  const far = RURAL.includes(k);
  for (let y = y0; y <= y1; y++)
    for (let x = x0, i = y * N + x0; x <= x1; x++, i++) {
      if (!landAt(x, y) || S.road[i] || S.type[i] === MARK || (S.type[i] && S.type[i] < 4 && S.lvl[i] > 3)) continue;
      const nr = nearRoad(x, y);
      let sea = 0;
      for (const [a, c] of DIR) if (water[id(x + a, y + c)]) sea = 1;
      let s;
      if (k === 5 || k === 12 || k === 35 || k === 41 || k === 81) {
        if (!sea || (k === 5 ? nr : !nr)) continue;
        const D = wdNear(x, y);
        if (D < (k === 41 ? 1 : 3)) continue;
        s = k === 5 ? D * 0.3 - val[i] : D * 0.12 + val[i] * 0.4;
      } else if (far) {
        /* cheap test first: could this tile beat the best so far? */
        if (0.8 - Math.abs(val[i] - 0.1) * 4 <= bs) continue;
        const [, d] = nearest(x, y);
        if (d > 34) continue;
        s = 0.6 - Math.abs(val[i] - 0.1) * 4 - (S.type[i] && S.type[i] < 4 ? 1 : 0) - (k !== 8 && !nr ? 0.6 : 0);
      } else {
        if (!nr) continue;
        s = k === 3 ? val[i] * 0.6 + sea * 0.6 : val[i] * (k === 4 || k === 19 ? 0.6 : 1);
      }
      s += R() * 0.2;
      if (s <= bs || (S.plan && NOISY.has(k) && homesNear(x, y, 5))) continue;
      for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) if (S.type[id(x + a, y + c)] === MARK && !(far && S.vr[id(x + a, y + c)] === k)) s -= 0.35;
      if (s > bs) {
        bs = s;
        b = i;
      }
    }
  if (b >= 0) {
    put(b, MARK, 1);
    S.vr[b] = k;
    return b + 1;
  }
}
/* a public building near c, on the least valuable plot that has a street; in a packed centre it replaces a tower */
function civic(c, k) {
  let b = -1,
    bs = -9;
  for (let y = c.y - 6; y <= c.y + 6; y++)
    for (let x = c.x - 6; x <= c.x + 6; x++) {
      if (!landAt(x, y)) continue;
      const i = id(x, y);
      if (S.road[i] || S.type[i] === MARK || nu[i] || !nearRoad(x, y)) continue;
      const s = R() - Math.hypot(x - c.x, y - c.y) * 0.08 - S.lvl[i] * 0.1 - (S.lvl[i] > 3 ? 2 : 0);
      if (s > bs) {
        bs = s;
        b = i;
      }
    }
  if (b < 0) return 0;
  put(b, MARK, 1);
  S.vr[b] = k;
  return b + 1;
}
/* runway, apron, terminal, tower and hangars on a 11 by 3 strip, joined to the road network */
function airport(L = 11) {
  let best = null,
    bs = -1e9;
  for (let k = 0; k < 700; k++) {
    const ax = R() < 0.5 ? 0 : 1,
      x = (EDGE + 2 + R() * (N - 2 * EDGE - L - 6)) | 0,
      y = (EDGE + 2 + R() * (N - 2 * EDGE - L - 6)) | 0,
      d = nearest(x, y)[1];
    if (d < 9 || d > 50) continue;
    let s = -Math.abs(d - 20) * 1.5 + R() * 4,
      ok = 1;
    for (let u = -1; u <= L && ok; u++)
      for (let w = -1; w < 5; w++) {
        const X = ax ? x + w : x + u,
          Y = ax ? y + u : y + w,
          j = id(X, Y);
        if (!buildable(X, Y) || water[j] || hill[j] || rail[j] || S.road[j] || S.type[j] === MARK || S.lvl[j] > 2 || belt[j] === 2) {
          ok = 0;
          break;
        }
        if (S.type[j]) s -= S.type[j] === FARM ? 0.2 : 2;
      }
    if (ok && s > bs) {
      bs = s;
      best = [x, y, ax];
    }
  }
  if (!best) return 0;
  const [x, y, ax] = best,
    T = (u, w) => (ax ? [x + w, y + u] : [x + u, y + w]),
    undo = [],
    set = (u, w, k) => {
      const [X, Y] = T(u, w),
        j = id(X, Y);
      put(j, MARK, 1);
      S.vr[j] = k;
    };
  for (let u = -1; u <= L; u++)
    for (let w = -1; w < 5; w++) {
      const [X, Y] = T(u, w),
        j = id(X, Y);
      undo.push([j, S.type[j], S.lvl[j], S.vr[j], S.yr[j], S.cut[j]]);
      S.type[j] = S.lvl[j] = 0;
      S.cut[j] = 1;
      dirty(X, Y, 0);
    }
  for (let u = 0; u < L; u++) {
    set(u, 0, 20 + ax);
    set(u, 1, u % 3 === 1 ? 23 : 22);
    set(u, 2, (u >= 3 && u <= 6) || (L > 12 && u >= 9 && u <= 12) ? 24 : u === 7 ? 25 : u === 1 || u === L - 2 ? 26 : 22);
  }
  const gate = T(5, 3),
    p = route(...gate);
  if (!p || p.length > 70) {
    /* no road can reach it: the farms and woods that were cleared for it are put back as they were */
    for (const [j, t, l, v, yr, c] of undo) {
      S.type[j] = t;
      S.lvl[j] = l;
      S.vr[j] = v;
      S.yr[j] = yr;
      S.cut[j] = c;
      dirty(j % N, (j / N) | 0, 0);
    }
    return 0;
  }
  lay(p);
  lay([gate]);
  S.airs.push({ x, y, ax, n: L });
  S.e.m -= 20000;
  say(S.airs.length > 1 ? 'A bigger, international airport opens.' : 'The airport opens to its first flight.', ...T(5, 2));
  return 1;
}
const wdNear = (x, y) => {
  let m = 0;
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (inn(x + a, y + b)) m = Math.max(m, wd[id(x + a, y + b)]);
  return m;
};
