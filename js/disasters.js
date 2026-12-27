/* Disasters, which are rare and limited, and the clearing up afterwards. */
let shake = 0,
  meteor = null;
const RUIN = 69;
function wreck(i) {
  const t = S.type[i];
  if (!t || t === FARM || t === PARK || (t === MARK && (S.vr[i] > 34 || wip.has(i)))) return 0;
  const lost = t === RES ? ppl(i) : 0;
  put(i, MARK, 1);
  S.vr[i] = RUIN;
  return 1 + lost / 1e6;
}
/* knock down up to n buildings round (x,y); high ground and good fire cover save some */
function ruin(x, y, r, n, odds) {
  let c = 0;
  const l = [];
  for (let b = -r; b <= r; b++)
    for (let a = -r; a <= r; a++) if (inn(x + a, y + b) && a * a + b * b <= r * r) l.push([a * a + b * b + R() * r, id(x + a, y + b)]);
  l.sort((a, b) => a[0] - b[0]);
  for (const [, i] of l) {
    if (c >= n) break;
    if (R() < odds && wreck(i)) {
      c++;
      if (!booting && fires.length < 14 && R() < 0.3) fires.push({ i, t: 8 + R() * 8, h: 8 });
    }
  }
  return c;
}
const busiest = () => {
  const l = [...S.cen].sort((a, b) => (b.p || 0) - (a.p || 0));
  return l[(R() * Math.min(8, l.length)) | 0];
};
const DISASTER = [
  {
    /* a fire that spreads where there are too few stations */
    ok: () => S.era < 8,
    w: () => 1.6 - (S.wel.fire || 0),
    go() {
      const c = busiest(),
        cover = cell.fire[cellOf(id(c.x, c.y))],
        n = ruin(c.x + ((R() * 8 - 4) | 0), c.y + ((R() * 8 - 4) | 0), 4, Math.round(5 + 22 * (1 - cover)), 0.8);
      if (n)
        say(
          n > 14
            ? `The Great Fire of ${c.n}: ${n} buildings burn before it is put out.`
            : `A fire in ${c.n} destroys ${n} buildings. Quick work by the crews saves the rest.`,
          c.x,
          c.y
        );
      return n && c;
    }
  },
  {
    ok: () => S.pop > 3000,
    w: () => 0.6,
    go() {
      const c = busiest();
      let n = 0;
      for (let k = 0; k < 5; k++) n += ruin(c.x + ((R() * 26 - 13) | 0), c.y + ((R() * 26 - 13) | 0), 3, S.era > 4 ? 5 : 8, 0.5);
      shake = 2.6;
      if (n) say(`An earthquake shakes ${S.name}. ${n} buildings come down, most of them near ${c.n}.`, c.x, c.y);
      return n && c;
    }
  },
  {
    ok: () => S.era < 6,
    w: () => 1.1 - S.ppl.hea * 0.8,
    go() {
      const c = busiest();
      S.sick = clamp(0.9 - S.ppl.hea * 0.8, 0.1, 0.8);
      S.grief = 0.08;
      say(S.era < 4 ? `Fever spreads from the wells of ${c.n}. Schools and markets close.` : `A new strain of flu fills the hospitals of ${S.name}.`, c.x, c.y);
      return null;
    }
  },
  {
    ok: () => S.era > 2 && S.zones.length,
    w: () => 0.6,
    go() {
      const z = S.zones[(R() * S.zones.length) | 0],
        n = ruin(z.x, z.y, 3, 9, 0.8);
      shake = 1;
      if (n) say(`An explosion rips through ${z.n}. The tree belt keeps the fire away from the houses.`, z.x, z.y);
      return n && z;
    }
  },
  {
    /* water off the hills when the snow melts, on land beside rivers and the sea */
    ok: () => S.pop > 1500,
    w: () => 0.7,
    go() {
      const c = busiest();
      let n = 0;
      for (let y = c.y - 9; y <= c.y + 9 && n < 16; y++)
        for (let x = c.x - 9; x <= c.x + 9 && n < 16; x++)
          if (inn(x, y) && !water[id(x, y)] && S.lvl[id(x, y)] < 4 && DIR.some(([a, b]) => inn(x + a, y + b) && water[id(x + a, y + b)]) && R() < 0.3)
            n += wreck(id(x, y)) ? 1 : 0;
      if (n) say(`Meltwater floods the low streets of ${c.n}. ${n} buildings are past saving.`, c.x, c.y);
      return n && c;
    }
  },
  {
    ok: () => S.era > 4,
    w: () => 0.3,
    go() {
      const c = busiest(),
        x = c.x + ((R() * 18 - 9) | 0),
        y = c.y + ((R() * 18 - 9) | 0),
        n = ruin(x, y, 3, 14, 0.95);
      if (!booting) meteor = { x, y, t: 0 };
      shake = 1.6;
      say(
        n
          ? `A meteor comes down on ${c.n} and flattens ${n} buildings. Astronomers are sorry about the short notice.`
          : `A meteor misses ${c.n} and leaves a hole in a field.`,
        x,
        y
      );
      return n && c;
    }
  }
];
function disasters() {
  if (S.sick) S.sick = S.sick < 0.12 ? 0 : S.sick * 0.5;
  clearing();
  S.calm = (S.calm ?? 25 + R() * 20) - 1;
  if (S.calm > 0 || S.pop < 1200) return;
  S.calm = 22 + R() * 34;
  const l = DISASTER.filter(d => d.ok()),
    tot = l.reduce((s, d) => s + d.w(), 0);
  let r = R() * tot;
  const c = l.find(d => (r -= d.w()) <= 0).go();
  if (!c) return;
  S.grief = 0.05;
  S.e.m -= Math.min(20000, S.pop * 0.1);
  S.mourn = { x: c.x, y: c.y, n: c.n, t: S.t + 36 };
}
/* ruins are cleared over the next few years, and one plot is kept as a garden */
function clearing() {
  const l = sites[RUIN];
  for (const i of l) {
    if (S.type[i] !== MARK || S.vr[i] !== RUIN || (year() - S.yr[i] < 1 && l.length > 3) || R() < 0.45) continue;
    S.type[i] = S.lvl[i] = 0;
    dirty(i % N, (i / N) | 0, 0);
  }
  const m = S.mourn;
  if (!m || S.t < m.t) return;
  S.mourn = null;
  if (sites[68].length < 5) {
    const q = civic(m, 68);
    if (q) say(`A memorial garden opens in ${m.n}, and new houses go up around it.`, (q - 1) % N, ((q - 1) / N) | 0);
  }
}
function drawMeteor(dt) {
  if (!meteor) return;
  const m = meteor,
    [x, y] = scr(m.x + 0.5, m.y + 0.5);
  m.t += dt;
  if (m.t < 1.1) {
    const p = 1 - m.t / 1.1,
      u = x + p * 700,
      v = y - p * 900,
      g = X.createLinearGradient(u, v, u + 170, v - 220);
    g.addColorStop(0, 'rgba(255,220,140,.95)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    X.strokeStyle = g;
    X.lineWidth = 11;
    X.beginPath();
    X.moveTo(u, v);
    X.lineTo(u + 170, v - 220);
    X.stroke();
  } else {
    const p = m.t - 1.1;
    if (!m.hit) {
      m.hit = 1;
      for (let k = 0; k < 60; k++) puffs.push({ x: x + rnd() * 90 - 45, y: y + rnd() * 40 - 20, l: 1.2 + rnd() * 0.6, d: k % 2 });
    }
    X.globalAlpha = clamp(1 - p, 0, 1);
    X.fillStyle = '#fff3d0';
    X.beginPath();
    X.ellipse(x, y, 60 + p * 260, 30 + p * 130, 0, 0, 7);
    X.fill();
    X.globalAlpha = 1;
    if (p > 1) meteor = null;
  }
}
