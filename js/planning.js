/* Planning: nuisance buffers, industrial estates and moving dirty things away from homes. */
/* ---------- planning: keep noisy, dirty things and homes apart ---------- */
function homesNear(x, y, r) {
  let n = 0;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (inn(x + a, y + b) && S.type[id(x + a, y + b)] === RES) n++;
  return n;
}
/* nu: 0 quiet, 1 shops and offices only, 2 nothing new, 3 right beside a plant, runway or tip */
function nuisance() {
  nu.fill(0);
  const add = (x, y, r, s) => {
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++) {
        const X = x + a,
          Y = y + b;
        if (!inn(X, Y)) continue;
        const v = Math.max(Math.abs(a), Math.abs(b)) <= r / 2 ? s : s - 1,
          j = id(X, Y);
        if (nu[j] < v) nu[j] = v;
      }
  };
  for (let i = 0; i < A; i++) {
    const t = S.type[i];
    if (t === IND) {
      if (S.lvl[i] > 1 && S.vr[i] < 126) add(i % N, (i / N) | 0, S.lvl[i] === 2 ? 3 : 2, 2);
    } else if (t === MARK) {
      const q = NR[S.vr[i]];
      if (q) add(i % N, (i / N) | 0, q, 3);
    }
  }
  for (const z of S.zones) add(z.x, z.y, z.r + 3, 2);
  hubNoise();
}
function zoneBuild() {
  zone.fill(0);
  S.zones.forEach((z, k) => {
    for (let b = -z.r; b <= z.r; b++)
      for (let a = -z.r; a <= z.r; a++) if (a * a + b * b <= z.r * z.r + 2 && inn(z.x + a, z.y + b)) zone[id(z.x + a, z.y + b)] = k + 1;
  });
}
/* an industrial estate out of town, ringed by a belt of trees */
function newZone() {
  let b = null,
    bs = -1e9;
  const fit = (x, y) => {
    if (!buildable(x - 10, y - 10) || !buildable(x + 10, y + 10)) return null;
    const d = nearest(x, y)[1];
    if (d < 13 || d > 42 || S.zones.some(z => Math.hypot(z.x - x, z.y - y) < 20)) return null;
    let land = 0,
      h = 0,
      s = 0;
    for (let a = -8; a <= 8; a++)
      for (let c = -8; c <= 8; c++) {
        const j = id(x + a, y + c);
        if (S.type[j] === RES) h++;
        else if (!water[j] && !hill[j] && S.type[j] !== MARK && S.type[j] !== PARK) land++;
        if (rail[j] || S.road[j] === 2 || S.road[j] === 6) s += 0.03;
      }
    return h > 5 || land < 150 ? null : s + land * 0.01 - h * 0.4 - Math.abs(d - 22) * 0.08 - val[id(x, y)] * 3 + R();
  };
  for (let k = 0; k < 500; k++) {
    const o = roads[(R() * roads.length) | 0];
    if (water[o] || rail[o]) continue;
    const s = fit(o % N, (o / N) | 0);
    if (s != null && s > bs) {
      bs = s;
      b = [o % N, (o / N) | 0];
    }
  }
  for (let k = 0; k < 150 && !b; k++) {
    const x = (R() * N) | 0,
      y = (R() * N) | 0;
    if (!landAt(x, y) || S.road[id(x, y)] || S.type[id(x, y)] === MARK || fit(x, y) == null) continue;
    const p = route(x, y);
    if (p && p.length < 70) {
      lay(p);
      lay([[x, y]]);
      b = [x, y];
    }
  }
  if (!b) return 0;
  const [x, y] = b,
    z = { x, y, r: 6, n: ZN.find(n => !S.zones.some(q => q.n === n)) || pick(PRE) + pick(SUF) + ' Works', t: S.t };
  S.zones.push(z);
  zoneBuild();
  for (let c = -8; c <= 8; c++)
    for (let a = -8; a <= 8; a++) {
      const X = x + a,
        Y = y + c,
        j = id(X, Y);
      if (zone[j]) {
        if (S.type[j] === RES || S.type[j] === COM) {
          S.type[j] = S.lvl[j] = 0;
          dirty(X, Y, 0);
        }
      } else if (a * a + c * c <= 68 && R() < 0.85 && landAt(X, Y) && !S.road[j] && (!S.type[j] || S.type[j] === FARM)) {
        put(j, PARK, 1);
        S.vr[j] = 7;
      }
    }
  fields();
  nuisance();
  say(z.n + ' is laid out as an industrial estate, well away from the houses.', x, y);
  return 1;
}
function metro(z) {
  const d = c => Math.hypot(c.x - z.x, c.y - z.y),
    near = S.cen.reduce((m, c) => (d(c) < d(m) ? c : m), S.cen[0]),
    to = [d(S.cen[0]) < 55 && S.cen[0], near].filter(Boolean).find(c => maglev(c.x, c.y, 1, z.x, z.y));
  if (!to) return 0;
  z.m = 1;
  S.e.m -= 8000;
  say('An elevated railway links ' + z.n + ' to ' + to.n + '.', z.x, z.y);
  return 1;
}
function planning() {
  if (!S.plan) {
    if (S.era < 3) return;
    S.plan = year();
    say(S.name + ' passes its first planning act: dirty industry must keep away from homes.');
    newZone();
  }
  nuisance();
  if (S.t % 24 === 0 && S.zones.length < Math.min(10, 1 + ((S.pop / 25000) | 0))) newZone();
  if (S.t % 24 === 0)
    for (const z of S.zones)
      if (!z.m && (z.tr | 0) < 4) {
        z.tr = (z.tr | 0) + 1;
        metro(z);
      }
  hush();
  const ind = [],
    util = [],
    bad = [],
    gap = [],
    c0 = S.cen[0];
  let obj = 0,
    listed = 0,
    n = 0;
  for (let i = 0; i < A; i++) {
    const t = S.type[i];
    if (!t) {
      if (nu[i] > 2 && !zone[i] && !S.road[i] && landAt(i % N, (i / N) | 0)) gap.push(i);
    } else if (t === RES) {
      if (nu[i] > 1) {
        obj++;
        if (nu[i] > 2) bad.push(i);
      }
    } else if (t === IND) {
      if (S.vr[i] > 125) listed++;
      else if (S.lvl[i] > 1 && !zone[i]) ind.push(i);
    } else if (t === MARK && MOV[S.vr[i]]) util.push(i);
  }
  for (let q = 0, o = (R() * ind.length) | 0; q < ind.length && n < 4 + (ind.length >> 4); q++) {
    const i = ind[(q + o) % ind.length],
      x = i % N,
      y = (i / N) | 0;
    if (!homesNear(x, y, 3) && R() < 0.7) continue;
    const nm = NAMES[IND][S.lvl[i]][S.vr[i] % 3].toLowerCase();
    n++;
    if (S.yr[i] < S.plan - 10 && (Math.hypot(x - c0.x, y - c0.y) < 6 || hash(x, y, 90) < 0.18)) {
      S.vr[i] += 126;
      listed++;
      if (R() < 0.25) say('The old ' + nm + ' in ' + district(x, y) + ' is listed: it stays as a historic exception.', x, y);
    } else {
      S.type[i] = S.lvl[i] = 0;
      dirty(x, y, 0);
      if (R() < 0.07 && S.zones.length)
        say('After complaints from the neighbours, a ' + nm + ' moves out of ' + district(x, y) + ' to ' + S.zones[(R() * S.zones.length) | 0].n + '.', x, y);
    }
  }
  for (const i of util) {
    const k = S.vr[i],
      x = i % N,
      y = (i / N) | 0;
    if (homesNear(x, y, NR[k]) < 8) continue;
    for (const [a, b] of BIGK.has(k)
      ? [
          [0, 0],
          [-1, 0],
          [0, -1],
          [-1, -1]
        ]
      : k === 44
        ? [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
            [-1, 0],
            [0, -1],
            [-1, -1],
            [1, -1],
            [-1, 1]
          ]
        : [[0, 0]]) {
      const j = id(x + a, y + b);
      if (S.type[j] === MARK && S.vr[j] % 100 === k) {
        put(j, PARK, 1);
        S.vr[j] = k === 44 ? 7 : 5;
      }
    }
    say('After years of complaints in ' + district(x, y) + ', the ' + MOV[k] + ' closes and its site becomes a park.', x, y);
    break;
  }
  n = 0;
  for (const i of bad) {
    if (n > 9) break;
    S.type[i] = S.lvl[i] = 0;
    dirty(i % N, (i / N) | 0, 0);
    n++;
  }
  if (n && R() < 0.15)
    say(
      'Homes too close to the noise in ' + district(bad[0] % N, (bad[0] / N) | 0) + ' are bought out and the land planted as a buffer.',
      bad[0] % N,
      (bad[0] / N) | 0
    );
  for (let k = 0; k < 30 && gap.length; k++) {
    const i = gap.splice((R() * gap.length) | 0, 1)[0];
    put(i, PARK, 1);
    S.vr[i] = 7;
  }
  S.obj = Math.max(0, obj - n);
  S.listed = listed;
}
