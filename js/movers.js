/* Cars, boats, trains, planes, ships and flyers. */
/* ---------- movers ---------- */
let cars = [],
  boats = [],
  puffs = [],
  sparks = [],
  flakes = [];
const CARC = ['#e0483a', '#f4f4ef', '#2f5fa8', '#ffd21f', '#39434a', '#3f9a78'];
const rnd = Math.random;
function step(m, ok, dt) {
  m.p += dt * m.v;
  while (m.p >= 1) {
    m.p -= 1;
    m.x += DIR[m.d][0];
    m.y += DIR[m.d][1];
    const o = [m.d, (m.d + 1) % 4, (m.d + 3) % 4].filter(d => ok(m.x + DIR[d][0], m.y + DIR[d][1]));
    if (!o.length) {
      const b = (m.d + 2) % 4;
      if (ok(m.x + DIR[b][0], m.y + DIR[b][1])) m.d = b;
      else return false;
    } else if (!(o[0] === m.d && rnd() < m.st)) m.d = o[(rnd() * o.length) | 0];
  }
  const [dx, dy] = DIR[m.d],
    tx = m.x + 0.5 + dx * m.p + dy * m.o,
    ty = m.y + 0.5 + dy * m.p - dx * m.o,
    k = Math.min(1, dt * m.v * 7);
  if (m.a == null) {
    m.a = tx;
    m.b = ty;
  }
  m.a += (tx - m.a) * k;
  m.b += (ty - m.b) * k;
  return ok(m.x, m.y);
}
const isRoad = (x, y) => inn(x, y) && S.road[id(x, y)] > 0 && S.road[id(x, y)] < 4,
  isSea = (x, y) => inn(x, y) && water[id(x, y)] && wd[id(x, y)] > 1 && !S.road[id(x, y)] && !S.type[id(x, y)];
/* Cars only exist near the camera: close up, streets in view fill in proportion to their traffic. */
const inView = (x, y, m) => {
  const sx = (x - y) * HW,
    sy = (x + y) * HH;
  return Math.abs(sx - cam.x) < W / cam.z / 2 + m && Math.abs(sy - cam.y) < H / cam.z / 2 + m;
};
function newCar(i) {
  const x = i % N,
    y = (i / N) | 0,
    d = (rnd() * 4) | 0,
    bike = law('cycle') && S.road[i] === 3 && rnd() < 0.3;
  if (!isRoad(x, y) || !isRoad(x + DIR[d][0], y + DIR[d][1])) return;
  const trunk = S.road[i] === 2,
    q = rnd();
  cars.push({
    x,
    y,
    d,
    p: 0,
    v: bike ? 0.8 : (S.era < 3 ? 0.6 : 1.1) + rnd() * 0.7 + (trunk ? 0.8 : 0),
    st: trunk ? 0.97 : 0.72,
    o: bike ? 0.29 : S.road[i] === 3 ? 0.17 : 0.13,
    c: CARC[(rnd() * 6) | 0],
    bike,
    cart: S.era < 3,
    lorry: S.era > 2 && q < (trunk ? 0.4 : 0.08),
    bus: S.era > 2 && q > 0.9,
    gt: S.era > 2 && q > 0.86 && q < 0.9,
    van: S.era > 2 && q > 0.7 && q < 0.86
  });
}
function traffic2(dt) {
  const near = cam.z > 0.55,
    area = Math.max(1, (W * H) / (cam.z * cam.z) / 576),
    want = calm ? 0 : near ? Math.min(240, area * 0.16) : Math.min(420, (S.nr / 6 + Math.sqrt(S.pop) / 3) | 0),
    m = 120;
  if (near)
    for (let k = 0; k < 40 && cars.length < want; k++) {
      const u = cam.x + (rnd() - 0.5) * (W / cam.z + m),
        v = cam.y + (rnd() - 0.5) * (H / cam.z + m),
        x = (u / HW + v / HH) >> 1,
        y = (v / HH - u / HW) >> 1;
      if (inn(x, y) && S.road[id(x, y)] && rnd() < 0.12 + traffic[id(x, y)] * 0.8 + (S.road[id(x, y)] === 2 ? 0.5 : 0)) newCar(id(x, y));
    }
  else for (let k = 0; k < 4 && cars.length < want; k++) newCar(roads[(rnd() * roads.length) | 0]);
  cars = cars.filter(c => step(c, isRoad, dt) && (!near || inView(c.x, c.y, m)));
  if (cars.length > want + 60) cars.length = want + 60;
}
function movers(dt) {
  traffic2(dt);
  if (!calm) ferryStep(dt);
  wildlife(dt);
  if (!calm && boats.length < Math.min(40, 6 + S.cen.length * 2))
    for (let k = 0; k < 20; k++) {
      const i = (rnd() * A) | 0,
        x = i % N,
        y = (i / N) | 0;
      if (isSea(x, y) && isSea(x + 1, y)) {
        boats.push({ x, y, d: 0, p: 0, v: 0.22 + rnd() * 0.2, st: 0.9, o: 0, big: S.pop > 8000 && rnd() < 0.4, c: CARC[(rnd() * 6) | 0] });
        break;
      }
    }
  boats = boats.filter(m => (m.life == null || (m.life -= dt) > 0) && step(m, isSea, dt));
  if (S.rail.length > 12 && !calm) {
    if (!train || train.L !== S.rail) train = { L: S.rail, s: 0, v: 1 };
    train.s += dt * 4.5 * train.v;
    if (train.s > S.rail.length + 8) {
      train.v = -1;
      train.fr = !train.fr;
    }
    if (train.s < -8) {
      train.v = 1;
      train.fr = !train.fr;
    }
  } else train = null;
  if (!calm && balloons.length < 4 && rnd() < dt * 0.1)
    balloons.push({ x: -60 + rnd() * N * 0.5, y: rnd() * N, z: 170 + rnd() * 90, c: (rnd() * 6) | 0, v: 0.7 + rnd() * 0.5 });
  for (const b of balloons) b.x += dt * b.v;
  balloons = balloons.filter(b => b.x < N + 20);
  if (!calm && !plane && S.pop > 8000 && rnd() < dt * 0.04) plane = { x: -20, y: 10 + rnd() * (N - 20) };
  if (plane) {
    plane.x += dt * 7;
    if (plane.x > N + 30) plane = null;
  }
  if (!calm)
    S.airs.forEach((P, k) => {
      const J = (jets[k] ??= { t: 6 + k * 5 });
      if (!J.a) {
        if ((J.t -= dt) <= 0) {
          J.t = 9 + rnd() * 13;
          J.a = rnd() < 0.5 ? { land: 1, s: -70, v: 11, z: 300 } : { s: 0.5, v: 0, z: 0 };
        }
      } else {
        const a = J.a,
          n = P.n;
        if (a.land) {
          a.s += a.v * dt;
          if (a.s > 0) a.v = Math.max(1.5, a.v - dt * (n > 12 ? 4.6 : 6.2));
          a.z = a.s < 0 ? -a.s * 4.2 : 0;
          if (a.s > n - 1.6) J.a = null;
        } else {
          a.v += dt * 3.6;
          a.s += a.v * dt;
          a.z = Math.max(0, a.s - n * 0.6) * 4.4;
          if (a.s > n + 80) J.a = null;
        }
      }
    });
  if (!calm)
    S.ports.forEach((P, k) => {
      const tr = S.e.ex + S.e.im;
      if (ships.filter(s => s.p === k).length < 1 + (tr > 50000) + (tr > 180000) && rnd() < dt * 0.12)
        ships.push({
          p: k,
          s: P.r.length - 1,
          st: 0,
          t: 0,
          kind: rnd() < 0.66 ? 0 : S.cnt[14] && rnd() < 0.6 ? 1 : S.era >= 4 ? 2 : 0,
          c: ['#2f5fa8', '#39434a', '#b5473a', '#3f7a78'][(rnd() * 4) | 0],
          h: (rnd() * 6) | 0
        });
    });
  for (const s of ships) {
    const P = S.ports[s.p];
    if (!P) {
      s.dead = 1;
      continue;
    }
    const L = P.r,
      busy = ships.some(o => o !== s && o.p === s.p && (o.st === 1 || (o.st === 0 && o.s < s.s && o.s < 16)));
    if (s.st === 0) {
      if (!(busy && s.s < 18)) s.s -= dt * 3.4;
      if (s.s <= 0) {
        s.s = 0;
        s.st = 1;
        s.t = 13;
        if (rnd() < 0.3) docked(s, P);
      }
    } else if (s.st === 1) {
      if ((s.t -= dt) <= 0) s.st = 2;
    } else {
      s.s += dt * 3.4;
      if (s.s >= L.length - 1) s.dead = 1;
    }
    const b = rps(L, s.s + 0.7),
      c = rps(L, s.s - 0.7);
    let fx = b[0] - c[0],
      fy = b[1] - c[1];
    if (s.st === 0) {
      fx = -fx;
      fy = -fy;
    }
    const ta = Math.hypot(fx, fy) > 0.01 ? Math.atan2(fy, fx) : s.an;
    s.an ??= ta;
    let df = ((ta - s.an + 9.4248) % 6.2832) - 3.1416;
    s.an += clamp(df, -dt * 1.3, dt * 1.3);
    s.f = [Math.cos(s.an), Math.sin(s.an)];
    s.pos = rps(L, s.s);
  }
  ships = ships.filter(s => !s.dead);
  /* line vehicles pause at stops and turn round at the ends */
  S.mags.forEach((L, k) => {
    const [, speedOf, , gap] = LINE[S.mk[k] || 0],
      m = (mgs[k] ??= { s: (k * 7) % L.length, v: 1, w: 0 });
    if (!speedOf) return;
    if (m.w > 0) return void (m.w -= dt);
    m.s += m.v * dt * speedOf;
    const j = Math.round(m.s);
    if (gap && j % gap === 0 && j !== m.ls && Math.abs(m.s - j) < 0.2) {
      m.ls = j;
      m.w = 1.1;
    }
    if (m.s > L.length - 1 || m.s < 0) {
      m.v = m.s < 0 ? 1 : -1;
      m.s = clamp(m.s, 0, L.length - 1);
      m.w = 3;
      m.ls = -1;
    }
  });
  const fw = calm ? 0 : (S.era >= 3 ? 2 : 0) + (S.era >= 4 ? 3 : 0) + (S.era >= 6 ? Math.min(46, (S.pop / 9000) | 0) : 0);
  if (flyers.length < fw && rnd() < dt * 4) {
    const k = S.era >= 6 && rnd() < 0.85 ? 1 : S.era >= 4 && rnd() < 0.6 ? 0 : 2,
      pt = () => {
        const c = S.cen[(rnd() * S.cen.length) | 0];
        return [c.x + rnd() * 16 - 8, c.y + rnd() * 16 - 8];
      },
      a = pt(),
      b = pt();
    if (k === 2) {
      a[0] -= 50;
      b[0] += 50;
    }
    flyers.push({
      x: a[0],
      y: a[1],
      tx: b[0],
      ty: b[1],
      k,
      z: k === 2 ? 150 + rnd() * 60 : k ? 50 + rnd() * 90 : 80 + rnd() * 40,
      v: k === 2 ? 1.1 : k ? 7 + rnd() * 3 : 4.5,
      c: (rnd() * 6) | 0
    });
  }
  for (const f of flyers) {
    const dx = f.tx - f.x,
      dy = f.ty - f.y,
      d = Math.hypot(dx, dy);
    if (d < 0.6) {
      f.dead = 1;
      continue;
    }
    f.x += (dx / d) * f.v * dt;
    f.y += (dy / d) * f.v * dt;
    f.fx = dx / d;
    f.fy = dy / d;
    if (f.k === 3 && puffs.length < 300 && rnd() < dt * 16) {
      const [x, y] = scr(f.x, f.y, f.z);
      puffs.push({ x, y, l: 0.9, c: ['#e0483a', '#f4f4ef', '#2f5fa8'][f.c % 3] });
    }
  }
  flyers = flyers.filter(f => !f.dead);
}
const jp = (P, a) => (P.ax ? [P.x + 0.5, P.y + a.s + 0.5] : [P.x + a.s + 0.5, P.y + 0.5]);
function rp(L, s) {
  const n = L.length - 1;
  s = clamp(s, 0, n);
  const j = Math.min(n - 1, s | 0),
    f = s - j,
    a = L[j],
    b = L[j + 1];
  return [(a % N) + 0.5 + ((b % N) - (a % N)) * f, ((a / N) | 0) + 0.5 + (((b / N) | 0) - ((a / N) | 0)) * f];
}
function rps(L, s) {
  const a = rp(L, s - 2.5),
    b = rp(L, s),
    c = rp(L, s + 2.5);
  return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
}
function docked(s, P) {
  const o = S.out.filter(p => p.sea),
    p = o[(rnd() * o.length) | 0] || S.out[0];
  news(
    s.kind === 2
      ? 'A cruise liner from ' + p.n + ' ties up and tourists pour ashore.'
      : s.kind
        ? 'A tanker from ' + p.n + ' unloads fuel at the port.'
        : 'A freighter from ' + p.n + ' docks with ' + SELLS[p.s] + '.',
    P.x,
    P.y
  );
}
/* a box turned to any heading, for ships and maglev cars */
function obox(cx, cy, fx, fy, L, Wd, z0, z1, col) {
  const P = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1]
    ].map(([a, b]) => [cx + fx * L * a - fy * Wd * b, cy + fy * L * a + fx * Wd * b]),
    g = { c: X, ox: 0, oy: 0, n: night > 0.5 };
  for (let k = 0; k < 4; k++) {
    const p = P[k],
      q = P[(k + 1) % 4],
      nx = (p[0] + q[0]) / 2 - cx,
      ny = (p[1] + q[1]) / 2 - cy;
    if (nx + ny > 0)
      poly(
        g,
        [
          [p[0], p[1], z0],
          [q[0], q[1], z0],
          [q[0], q[1], z1],
          [p[0], p[1], z1]
        ],
        T(g, col, nx > ny ? 0.7 : 0.9)
      );
  }
  poly(
    g,
    P.map(p => [p[0], p[1], z1]),
    T(g, col, 1.06)
  );
}
function ship(m) {
  const [x, y] = m.pos,
    [fx, fy] = m.f,
    [sx, sy] = scr(x, y),
    k = m.kind,
    at = (p, L, Wd, z0, z1, col) => [p, () => obox(x + fx * p, y + fy * p, fx, fy, L, Wd, z0, z1, col)];
  X.fillStyle = 'rgba(255,255,255,.2)';
  X.beginPath();
  X.ellipse(sx, sy + 2, 50, 14, Math.atan2((fx + fy) * HH, (fx - fy) * HW), 0, 7);
  X.fill();
  const CC = ['#d2533b', '#e9c46a', '#2f5fa8', '#e9eceb', '#3f9a78', '#f08a3c'],
    parts =
      k === 2
        ? [
            at(0, 0.95, 0.2, 0, 6, '#f4f6f5'),
            at(-0.05, 0.7, 0.16, 6, 12, '#ffffff'),
            at(-0.1, 0.5, 0.13, 12, 16, '#dfeef2'),
            at(-0.28, 0.07, 0.07, 16, 22, '#e0483a')
          ]
        : [
            at(0, 1, 0.21, 0, 5, k ? '#8f3f3a' : m.c),
            ...(k
              ? [at(0.12, 0.68, 0.15, 5, 6.5, '#c9764a')]
              : [-0.38, -0.08, 0.22, 0.52].flatMap((p, j) =>
                  [0, 1, 2].slice(0, 2 + ((j + m.h) % 2)).map(z => at(p + z * 0.0001, 0.14, 0.17, 5 + z * 4, 9 + z * 4, CC[(j * 2 + z + m.h) % 6]))
                )),
            at(-0.78, 0.1, 0.17, 5, 15, '#f4f4ef'),
            at(-0.78, 0.05, 0.06, 15, 19, '#39434a')
          ];
  parts.sort((a, b) => (a[0] - b[0]) * (fx + fy)).forEach(q => q[1]());
}
function mgCar(m) {
  const d = Math.hypot(m.fx, m.fy),
    fx = d > 0.01 ? m.fx / d : 1,
    fy = d > 0.01 ? m.fy / d : 0;
  if (m.mt === 2) {
    obox(m.a, m.b, fx, fy, 0.4, 0.085, 0.8, 4, '#2e8b3d');
    obox(m.a, m.b, fx, fy, 0.4, 0.085, 4, 7.4, night > 0.5 ? '#ffe9b8' : '#cfe3ea');
    obox(m.a, m.b, fx, fy, 0.4, 0.085, 7.4, 9, '#f6f4ec');
    return;
  }
  if (m.mt) {
    obox(m.a, m.b, fx, fy, 0.42, 0.11, 13.5, 16, '#b8322a');
    obox(m.a, m.b, fx, fy, 0.42, 0.11, 16, 18, night > 0.5 ? '#ffe9b8' : '#f2ead8');
    obox(m.a, m.b, fx, fy, 0.42, 0.11, 18, 18.8, '#8f3f3a');
    return;
  }
  obox(m.a, m.b, fx, fy, 0.46, 0.1, 18, 22.5, '#f6f8f8');
  obox(m.a, m.b, fx, fy, 0.47, 0.103, 19.6, 20.6, night > 0.5 ? '#7fe3ff' : '#2f6f9e');
}
let train = null,
  balloons = [],
  plane = null;
function trainCars() {
  const o = [];
  if (!train) return o;
  const L = S.rail,
    n = train.fr ? 9 : 5;
  for (let k = 0; k < n; k++) {
    const s = train.s - k * 0.86;
    if (s < 0 || s > L.length - 1.01) continue;
    const j = s | 0,
      f = s - j,
      a = L[j],
      b = L[j + 1],
      dx = (b % N) - (a % N),
      dy = ((b / N) | 0) - ((a / N) | 0);
    o.push({ a: (a % N) + 0.5 + dx * f, b: ((a / N) | 0) + 0.5 + dy * f, ax: dx ? 0 : 1, tr: 1, fr: train.fr, k, h: k === (train.v > 0 ? 0 : n - 1) });
  }
  return o;
}
function jet(a, b, z, ax, sc) {
  const [x, y] = scr(a, b);
  X.fillStyle = '#0a2a4030';
  X.beginPath();
  X.ellipse(x, y, 20 * sc, 5 * sc, ax ? -0.46 : 0.46, 0, 7);
  X.fill();
  X.save();
  X.translate(x, y - z);
  if (ax) X.scale(-1, 1);
  X.rotate(0.464);
  X.scale(sc, sc);
  X.fillStyle = night > 0.5 ? '#a6adca' : '#ffffff';
  X.beginPath();
  X.ellipse(0, 0, 24, 3.6, 0, 0, 7);
  X.moveTo(6, 0);
  X.lineTo(-8, -22);
  X.lineTo(-13, -22);
  X.lineTo(-5, 0);
  X.lineTo(-11, 17);
  X.lineTo(-6, 17);
  X.fill();
  X.fillStyle = '#e0483a';
  X.beginPath();
  X.moveTo(-15, -1);
  X.lineTo(-25, -11);
  X.lineTo(-28, -11);
  X.lineTo(-23, 0);
  X.fill();
  X.restore();
}
function rkt(x, y, fl, sc, n) {
  X.save();
  X.translate(x, y);
  X.scale(sc, sc);
  if (fl) {
    const f = 10 + rnd() * 8 + fl * 8;
    if (n) X.drawImage(glow, -40, -20, 80, 60);
    X.fillStyle = '#ffd21f';
    X.beginPath();
    X.moveTo(-3.5, 0);
    X.lineTo(0, f * 1.6);
    X.lineTo(3.5, 0);
    X.fill();
    X.fillStyle = '#ff6a1a';
    X.beginPath();
    X.moveTo(-2, 0);
    X.lineTo(0, f);
    X.lineTo(2, 0);
    X.fill();
  }
  X.fillStyle = n ? '#b9c0d8' : '#f4f6f5';
  X.fillRect(-3.5, -36, 7, 36);
  X.beginPath();
  X.moveTo(-3.5, -36);
  X.quadraticCurveTo(0, -50, 3.5, -36);
  X.fill();
  X.fillStyle = '#d8483a';
  X.fillRect(-3.5, -22, 7, 3);
  X.beginPath();
  X.moveTo(-3.5, -8);
  X.lineTo(-8, 1);
  X.lineTo(-3.5, 0);
  X.moveTo(3.5, -8);
  X.lineTo(8, 1);
  X.lineTo(3.5, 0);
  X.fill();
  X.restore();
}
function mover(m, see) {
  const [sx, sy] = scr(m.a, m.b);
  if (!see(sx, sy, 60)) return;
  if (m.jet) return jet(m.a, m.b, 0, m.ax, 0.75);
  if (m.ferry) return ferryBoat(m);
  if (m.ship) return ship(m);
  if (m.mg) return mgCar(m);
  const ax = m.tr ? m.ax : m.d % 2;
  if (m.tr && m.fr) {
    if (m.h) {
      prism(m.a, m.b, 0.4, 0.13, 1.5, 9.5, '#2f6b52', ax);
      prism(m.a, m.b, 0.2, 0.11, 9.5, 11.5, '#ffd21f', ax);
    } else {
      prism(m.a, m.b, 0.38, 0.12, 1.5, 3, '#59656b', ax);
      if (m.k % 4 !== 3) prism(m.a, m.b, 0.34, 0.11, 3, 9, CARC2[(m.k * 3) % 5], ax);
    }
    return;
  }
  if (m.tr) {
    prism(m.a, m.b, 0.4, 0.13, 1.5, 10, m.h ? '#ffd21f' : '#2f5fa8', ax);
    prism(m.a, m.b, 0.36, 0.1, 10, 11.5, '#e9eceb', ax);
    X.fillStyle = night > 0.4 ? '#ffe9b8' : '#cfe6ee';
    const g = { c: X, ox: 0, oy: 0 };
    for (let k = 0; k < 4; k++) {
      const u = -0.32 + k * 0.17;
      ax
        ? poly(
            g,
            [
              [m.a + 0.131, m.b + u, 5],
              [m.a + 0.131, m.b + u + 0.11, 5],
              [m.a + 0.131, m.b + u + 0.11, 8],
              [m.a + 0.131, m.b + u, 8]
            ],
            X.fillStyle
          )
        : poly(
            g,
            [
              [m.a + u, m.b + 0.131, 5],
              [m.a + u + 0.11, m.b + 0.131, 5],
              [m.a + u + 0.11, m.b + 0.131, 8],
              [m.a + u, m.b + 0.131, 8]
            ],
            X.fillStyle
          );
    }
    return;
  }
  if (m.boat) {
    X.fillStyle = 'rgba(255,255,255,.25)';
    X.beginPath();
    X.ellipse(sx, sy + 1, m.big ? 15 : 8, m.big ? 6 : 3, 0, 0, 7);
    X.fill();
    if (m.big) {
      prism(m.a, m.b, 0.42, 0.15, 0, 5, m.c, ax);
      prism(m.a, m.b, 0.25, 0.11, 5, 8, '#f2f2ec', ax);
      prism(m.a - DIR[m.d][0] * 0.28, m.b - DIR[m.d][1] * 0.28, 0.07, 0.1, 5, 13, '#ffffff', ax);
    } else {
      prism(m.a, m.b, 0.16, 0.07, 0, 3, '#fff', ax);
      X.fillStyle = night > 0.5 ? '#8c93b5' : '#fff';
      X.beginPath();
      X.moveTo(sx, sy - 17);
      X.lineTo(sx + 7, sy - 4);
      X.lineTo(sx, sy - 3);
      X.fill();
      X.fillStyle = m.c;
      X.beginPath();
      X.moveTo(sx - 1, sy - 15);
      X.lineTo(sx - 6, sy - 4);
      X.lineTo(sx - 1, sy - 3);
      X.fill();
    }
    return;
  }
  if (night > 0.4) {
    const [hx, hy] = scr(m.a + DIR[m.d][0] * 0.3, m.b + DIR[m.d][1] * 0.3);
    X.globalAlpha = night * 0.9;
    X.drawImage(glow, hx - 9, hy - 6, 18, 12);
    X.globalAlpha = 1;
  }
  if (m.bike) return cyclist(m);
  if (m.cart) {
    /* horse and cart */
    const [p, q] = DIR[m.d],
      horse = () => prism(m.a + p * 0.17, m.b + q * 0.17, 0.07, 0.025, 1.4, 4.4, '#7a5236', ax),
      body = () => prism(m.a - p * 0.04, m.b - q * 0.04, 0.09, 0.05, 1.2, 4, '#b98a5e', ax);
    p + q > 0 ? (body(), horse()) : (horse(), body());
    return;
  }
  if (m.lorry || m.gt) {
    const [p, q] = DIR[m.d],
      cab = () => prism(m.a + p * 0.2, m.b + q * 0.2, 0.05, 0.06, 0.8, 6, '#f4f4ef', ax),
      body = () => prism(m.a - p * 0.04, m.b - q * 0.04, 0.18, 0.065, 0.8, m.gt ? 6.5 : 8, m.gt ? '#3f9a78' : m.c, ax);
    if (p + q > 0) {
      body();
      cab();
    } else {
      cab();
      body();
    }
  } else if (m.tram) {
    prism(m.a, m.b, 0.3, 0.07, 0.8, 8.5, '#f4f4ef', ax);
    prism(m.a, m.b, 0.305, 0.073, 0.8, 3.6, '#3f9a78', ax);
  } else if (m.van) prism(m.a, m.b, 0.16, 0.07, 0.8, 7, m.c, ax);
  else if (m.bus) prism(m.a, m.b, 0.2, 0.075, 1, 8, '#d8352b', ax);
  else {
    prism(m.a, m.b, 0.12, 0.06, 0.6, 3, m.c, ax);
    prism(m.a, m.b, 0.065, 0.05, 3, 5, '#dfeef2', ax);
  }
}
function spin(X, k, x, y, ms, i, n) {
  const a = calm ? 0.4 : ms / (k === 3 ? 4200 : k === 8 ? 900 : 1500) + i;
  if (k === 3) {
    const cy = y - 24,
      r = 29;
    X.strokeStyle = n ? '#6f7ba8' : '#ffffff';
    X.lineWidth = 1.8;
    X.beginPath();
    X.moveTo(x - 11, y + 15);
    X.lineTo(x, cy);
    X.lineTo(x + 11, y + 15);
    X.stroke();
    X.strokeStyle = n ? '#ff9ed2' : '#e0483a';
    X.beginPath();
    X.ellipse(x, cy, r * 0.8, r, 0, 0, 7);
    X.stroke();
    X.lineWidth = 0.8;
    X.beginPath();
    for (let j = 0; j < 10; j++) {
      const q = a + j * 0.6283;
      X.moveTo(x, cy);
      X.lineTo(x + Math.cos(q) * r * 0.8, cy + Math.sin(q) * r);
    }
    X.stroke();
    for (let j = 0; j < 10; j++) {
      const q = a + j * 0.6283;
      X.fillStyle = n ? LIT[j % 4] : CARC[j % 4];
      X.beginPath();
      X.arc(x + Math.cos(q) * r * 0.8, cy + Math.sin(q) * r + 2, 2.6, 0, 7);
      X.fill();
    }
  }
  if (k === 1 || k === 8) {
    const cy = k === 1 ? y - 22 : y - 58,
      r = k === 1 ? 17 : 22,
      m = k === 1 ? 4 : 3;
    X.strokeStyle = n ? '#8c93b5' : k === 1 ? '#6b4a3a' : '#fff';
    X.lineWidth = k === 1 ? 2.6 : 1.8;
    X.beginPath();
    for (let j = 0; j < m; j++) {
      const q = a + (j * 6.283) / m;
      X.moveTo(x - 2, cy);
      X.lineTo(x - 2 + Math.cos(q) * r * 0.85, cy + Math.sin(q) * r);
    }
    X.stroke();
  }
}
