/* Tile by tile building, new districts and the monthly tick. */
const nearest = (x, y) => {
  let c = S.cen[0],
    b = 1e9;
  for (const q of S.cen) {
    const d = Math.hypot(q.x - x, q.y - y);
    if (d < b) {
      b = d;
      c = q;
    }
  }
  return [c, b];
};
/* vr holds a shape (0-2) and a palette (0-5); each district leans to its own palette */
function look(x, y, l = 1) {
  const [c] = nearest(x, y),
    st = (c.x * 7 + c.y * 13) % 6;
  return 18 * (keepOut(id(x, y)) ? (R() < 0.6 ? 1 : 0) : eraStyle(l)) + ((R() * 3) | 0) + 3 * (R() < 0.55 ? st : R() < 0.5 ? (st + 2) % 6 : (R() * 6) | 0);
}
function put(i, t, l) {
  S.type[i] = t;
  S.lvl[i] = l;
  S.vr[i] = t < 3 ? look(i % N, (i / N) | 0, l) : t < 4 ? look(i % N, (i / N) | 0) % 18 : (R() * 250) | 0;
  S.yr[i] = year();
  S.cut[i] = 1;
  bornT[i] = now;
  dirty(i % N, (i / N) | 0, 0);
  if (t === FARM)
    for (const [a, b] of DIR) {
      const j = id((i % N) + a, ((i / N) | 0) + b);
      if (S.type[j] === FARM && R() < 0.6) {
        S.vr[i] = ((S.vr[j] % 40) % 10) + 10 * ((R() * 4) | 0);
        break;
      }
    }
}
function choose(i) {
  const x = i % N,
    y = (i / N) | 0,
    v = val[i],
    [, r, c, d] = S.cap,
    T = r + c + d + 6;
  let nr = 0,
    ni = 0;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const t = S.type[id(x + a, y + b)];
      if (t === RES) nr++;
      if (t === IND) ni++;
    }
  const sc = (want, have) => clamp((want * T) / (have + 1), 0.25, 2.2);
  const a = [
    0.55 * sc(0.64, r) - ni * 0.07,
    (0.12 + v * 0.75) * sc(0.25, c),
    (0.6 - v * 0.6 + (noise(x / 9, y / 9, 90) - 0.5) * 1.5 + ni * 0.13 - nr * 0.09) * sc(0.11, d)
  ].map(q => q + R() * 0.22);
  if (S.plan) {
    if (zone[i]) return IND;
    if (nu[i] > 1) return 0;
    a[2] = -9;
    if (nu[i]) a[0] = -9;
  }
  return 1 + a.indexOf(Math.max(...a));
}
const parks = (x, y) => {
  let n = 0;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (inn(x + a, y + b) && S.type[id(x + a, y + b)] === PARK) n++;
  return n;
};
function build() {
  const i = (R() * A) | 0,
    x = i % N,
    y = (i / N) | 0;
  if (!landAt(x, y) || S.road[i] || belt[i] === 2) return;
  const t = S.type[i],
    v = val[i];
  if (!t || t === FARM) {
    if (nearRoad(x, y)) {
      if (R() < (0.2 + v) * S.gr * S.pace) {
        if (belt[i] && t) return;
        if (v > 0.3 && R() < (law('trees') ? 0.09 : 0.05) && parks(x, y) < (law('trees') ? 3 : 2)) put(i, PARK, 1);
        else if (v < 0.13 && !t && R() < 0.35 && (S.fd || 0) < S.pop * 0.75 + 2000) put(i, FARM, 1);
        else if (!belt[i] && ((t !== FARM && v > 0.06) || v > 0.16)) {
          const k = choose(i);
          if (k) put(i, k, 1);
        }
      }
    } else if (!t && v < 0.4 && R() < 0.08 && !sand[i] && (S.fd || 0) < S.pop * 0.75 + 2000 && DIR.some(([a, b]) => S.type[id(x + a, y + b)] === FARM))
      put(i, FARM, 1);
    else if (!t && v > 0.3 && S.vac < S.nr * 0.3 && R() < 0.02 && parks(x, y) < 1) put(i, PARK, 1);
    return;
  }
  const L = S.lvl[i];
  if (t > 3 || L === LOT || year() - S.yr[i] < 2) return;
  if (t < 3 && v > 0.7 && R() < 0.012 * S.pace && assemble(i)) return;
  let nb = 0,
    n = 0;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      if (a || b) {
        const j = id(x + a, y + b);
        if (S.type[j] && S.type[j] < 4) {
          nb += Math.min(5, S.lvl[j]);
          n++;
        }
      }
  const avg = n ? nb / n : 0;
  if (t === IND) {
    if (S.vr[i] > 125) return;
    if (v > 0.72 && R() < 0.12) return put(i, choose(i) === RES ? RES : COM, 2);
    if (L < 3 && avg >= L - 0.6 && S.pop > 400 * L * L && R() < 0.14 && (!S.plan || zone[i])) put(i, IND, L + 1);
    return;
  }
  /* with the public housing law, small homes are rebuilt as flats a little sooner */
  const need = [0, 0.3, 0.6, 0.9, 1.13, 1.27][L] + (hash(x, y, 12) < 0.3 ? 0.4 : hash(x, y, 13) * 0.12) - (t === RES && L < 3 && law('housing') ? 0.05 : 0),
    gate = [0, 60, 450, 4000, 20000, 100000][L];
  if (L > 2 && keepOut(i)) return;
  /* most buildings are pulled down and replaced in the end; about a third are looked after */
  if (year() - S.yr[i] > 90 && hash(x, y, 14) > 0.35 && !keepOut(i) && R() < 0.012)
    /* a tower from before air rights were traded makes way for something lower */
    return put(i, t === RES && S.plan && nu[i] ? COM : t, L > 3 && S.era > 2 && !boughtBy.has(i) ? (sideStreet(i) ? 3 : 4) : L);
  if (
    L < 6 &&
    !airSold[i] &&
    v + R() * 0.12 > need &&
    S.pop > gate &&
    avg >= L - 1.1 &&
    R() < 0.3 * S.gr * S.pace &&
    (L < 3 || S.era < 3 || roomFor(i, L + 1))
  ) {
    let k = t;
    const w = choose(i);
    if (w && w !== IND && R() < 0.5) k = w;
    if (S.plan && k === RES && nu[i]) k = COM;
    put(i, k, L + 1);
  }
}
function newCentre() {
  if (S.cen.length % 2 && village()) return;
  let b = -1,
    bs = -9;
  for (const i of roads)
    if (!water[i]) {
      const x = i % N,
        y = (i / N) | 0,
        d = nearest(x, y)[1];
      if (d < 11 || nu[i]) continue;
      let n = 0;
      for (const [a, c] of DIR) if (roadAt(x + a, y + c)) n++;
      const s = n + R() * 2 - Math.abs(d - 16) * 0.12;
      if (s > bs) {
        bs = s;
        b = i;
      }
    }
  if (b >= 0) addCentre(b % N, (b / N) | 0, 0.42);
  else village();
}
function village() {
  let b = null,
    bs = -1e9;
  for (let k = 0; k < 160; k++) {
    const x = (R() * N) | 0,
      y = (R() * N) | 0;
    if (!landAt(x, y) || nu[id(x, y)] || S.road[id(x, y)] || S.type[id(x, y)] === MARK || !buildable(x - 6, y - 6) || !buildable(x + 6, y + 6)) continue;
    const d = nearest(x, y)[1];
    if (d < 18 || d > 48) continue;
    let l = 0,
      w = 0;
    for (let a = -6; a <= 6; a += 2)
      for (let c = -6; c <= 6; c += 2) {
        const j = id(x + a, y + c);
        water[j] ? w++ : hill[j] ? 0 : l++;
      }
    if (l < 20) continue;
    const s = l + (w > 3 ? 10 : 0) - d * 0.5 + R() * 8;
    if (s > bs) {
      bs = s;
      b = [x, y];
    }
  }
  if (!b) return;
  const p = route(...b);
  if (!p || p.length > 90) return;
  lay(p);
  lay([b]);
  addCentre(b[0], b[1], 0.4, 1);
  return 1;
}
function addCentre(x, y, w, v) {
  const free = DST.filter(n => !S.cen.some(c => c.n === n));
  const n = free.length ? pick(free) : pick(PRE) + pick(SUF);
  S.cen.push({ x, y, w, t: S.t, n });
  fields();
  say(v ? 'A road reaches the new village of ' + n + '.' : n + ' becomes a district.', x, y);
}
/* yearly figures for the charts, thinned out when they get long */
function remember() {
  const H = S.hh,
    W = S.wel,
    put1 = (k, v) => H[k].push(+v.toFixed(3));
  S.hist.push(S.pop);
  put1('happy', W.happy || 0.5);
  put1('air', 1 - (W.poll || 0));
  put1('edu', S.ppl.edu);
  H.money.push(Math.round(S.e.m));
  if (S.hist.length > 600) S.hist = S.hist.filter((_, i) => i % 2);
  for (const k in H) if (H[k].length > 600) H[k] = H[k].filter((_, i) => i % 2);
}
function tick() {
  S.t++;
  const n = (A * Math.min(0.07, ((6 + S.ur * 0.55) * 1.4) / 4096)) | 0;
  for (let k = 0; k < n; k++) build();
  if (S.vac < 14 + S.ur * 0.3 || R() < 0.12) for (let k = 0; k < 4 + Math.min(S.ur / 25, 50); k++) growRoad();
  const m = S.t % 12,
    rw = Math.ceil(N / 12);
  fields(m * rw, Math.min(N, m * rw + rw));
  if (S.t % 6 === 0) {
    census();
    progress();
    relane();
    for (const m of MARKS)
      if (S.pop >= m[0] && !S.done.includes(m[0])) {
        S.done.push(m[0]);
        const q = landmark(m[1]);
        if (q && m[1] === 27) S.pad = q - 1;
        if (q && m[2]) say(m[2], (q - 1) % N, ((q - 1) / N) | 0);
        break;
      }
    if (S.pop > 1200 && !S.done.includes('rail')) {
      S.done.push('rail');
      railway();
    }
    /* every district of any age has its own chapel */
    const c = S.cen[(R() * S.cen.length) | 0];
    if (!c.civ && c !== S.cen[0] && S.t - c.t > 240 && R() < 0.4 && civic(c, 0)) c.civ = 1;
    if (S.cen.length < 44 && S.pop > 420 * 1.5 ** Math.min(S.cen.length - 1, 13) * (1 + Math.max(0, S.cen.length - 14) * 0.35)) newCentre();
    else if (S.cen.length < 44 && S.t % 36 === 0 && S.pop > 3000 && S.hist.length > 15 && S.pop < S.hist[S.hist.length - 15] * 1.05) village() || newCentre();
    while (S.mile < MILE.length && S.pop >= MILE[S.mile]) {
      say(S.name + ' passes ' + MILE[S.mile].toLocaleString('en-GB') + ' people.');
      if (S.mile > 1) party();
      S.mile++;
    }
  }
  if (S.t % 12 === 0) {
    people();
    abroad();
    econ();
    research();
    politics();
    council();
    airYear();
    lotsBuild();
    remember();
  }
}
