/* Small life, seen close up: people on the pavements, café tables, birds, deer. Purely visual, and mostly
   worked out from the clock rather than remembered. */
const COAT = ['#c1392b', '#2f5fa8', '#e9c46a', '#3f7a58', '#f4f4ef', '#6b3f7a', '#39434a', '#d98c6a'],
  SKIN = ['#f2c9a5', '#c98f66', '#8a5a3c', '#e3b08a'];
/* Walkers keep to lines along each pavement and never turn, so a street needs no memory: every line has a
   stream of people spaced along it, moving with the clock, and a tile draws whoever is on it now. */
function walkers(i, ms, dark) {
  const x = i % N,
    y = (i / N) | 0;
  if (isWide(i)) return;
  const busyness = clamp(val[i] * 0.9 + (S.road[i] === 4 ? 0.5 : 0), 0, 1) * (dark ? (law('night') ? 0.55 : 0.3) : 1);
  if (busyness < 0.12) return;
  const ew = roadAt(x + 1, y) || roadAt(x - 1, y),
    ns = roadAt(x, y + 1) || roadAt(x, y - 1),
    t = calm ? 0 : ms / 1000;
  const lanes = S.road[i] === 4 ? [0.2, 0.42, 0.6, 0.82] : [0.13, 0.87];
  for (const ax of [0, 1]) {
    if (ax ? !ns : !ew) continue;
    const along = ax ? y : x,
      across = ax ? x : y;
    for (let k = 0; k < lanes.length; k++)
      for (let j = 0; j < 2; j++) {
        const seed8 = across * 4 + k + j * 977 + ax * 5003,
          dir = (k + j) & 1 ? 1 : -1,
          sp = 0.16 + hash(seed8, 1, 81) * 0.14,
          gap = 2.2,
          s = (t * sp * dir + hash(seed8, 2, 81) * gap) / gap,
          u = (((s * gap - along) % gap) + gap) % gap;
        if (u >= 1) continue;
        const who = Math.round((along + u - s * gap) / gap) + seed8 * 31,
          h = hash(who, 3, 82);
        if (h > busyness) continue;
        person(ax ? x + lanes[k] : x + u, ax ? y + u : y + lanes[k], who, t, dark);
      }
  }
}
/* Everyone on the pavement is copied from one small sheet: eight coats by four heads of hair across, four
   complexions down, and the same again below for the night. */
let FOLK = 3;
const HAIR = ['#2b2420', '#6b4a2e', '#d9b25a', '#b9b4ab'],
  LEGS = ['#39434a', '#2b3a55', '#6b5a48', '#39434a'];
let folk = null;
function folkSheet() {
  folk = document.createElement('canvas');
  folk.width = 32 * 4 * FOLK;
  folk.height = 8 * 8 * FOLK;
  const g = folk.getContext('2d');
  g.scale(FOLK, FOLK);
  for (let n = 0; n < 2; n++)
    for (let sk = 0; sk < 4; sk++)
      for (let co = 0; co < 8; co++)
        for (let ha = 0; ha < 4; ha++) {
          const x = (co * 4 + ha) * 4,
            y = (n * 4 + sk) * 8;
          g.fillStyle = '#0a2a4030';
          g.fillRect(x + 0.8, y + 6.7, 2.8, 1);
          g.fillStyle = tone(LEGS[ha], 1, n);
          g.fillRect(x + 1.2, y + 5.2, 1.6, 1.8);
          g.fillStyle = tone(COAT[co], 1, n);
          g.fillRect(x + 1.1, y + 3, 1.8, 2.6);
          g.fillStyle = n ? tone(SKIN[sk], 1.9, 1) : SKIN[sk];
          g.fillRect(x + 1.3, y + 1.6, 1.4, 1.4);
          g.fillStyle = tone(HAIR[ha], 1, n);
          g.fillRect(x + 1.3, y + 1.2, 1.4, 0.6);
        }
}
function person(a, b, who, t, dark) {
  if (!folk) folkSheet();
  const h = hash(who, 4, 82),
    co = season === 3 && who & 1 ? 6 : (h * 8) | 0,
    bob = calm ? 0 : Math.abs(Math.sin(t * 7 + who)) * 0.5;
  X.drawImage(
    folk,
    (co * 4 + ((h * 32) & 3)) * 4 * FOLK,
    ((dark ? 4 : 0) + (who & 3)) * 8 * FOLK,
    4 * FOLK,
    8 * FOLK,
    (a - b) * HW - 2,
    (a + b) * HH - 7 - bob,
    4,
    8
  );
}
/* cyclists share the boulevards once there are lanes for them */
function cyclist(m) {
  const [x, y] = scr(m.a, m.b);
  X.strokeStyle = '#2b2f33';
  X.lineWidth = 0.6;
  X.beginPath();
  X.arc(x - 1.8, y - 1.1, 1.1, 0, 7);
  X.moveTo(x + 3, y - 1.1);
  X.arc(x + 1.9, y - 1.1, 1.1, 0, 7);
  X.stroke();
  X.fillStyle = m.c;
  X.fillRect(x - 0.8, y - 5.4, 1.7, 3.6);
  X.fillStyle = '#f2c9a5';
  X.fillRect(x - 0.6, y - 6.8, 1.4, 1.4);
}
/* flocks cross the view now and then; deer graze in the reserves */
let flocks = [];
function wildlife(dt) {
  if (calm) return;
  if (flocks.length < 2 && night < 0.5 && rnd() < dt * 0.09) {
    const d = rnd() < 0.5 ? 1 : -1,
      n = 5 + ((rnd() * 9) | 0);
    flocks.push({ x: cam.x - d * (W / cam.z / 2 + 60), y: cam.y + (rnd() - 0.5) * (H / cam.z) * 0.8, d, v: 34 + rnd() * 16, n, w: 0, s: rnd() * 9 });
  }
  for (const f of flocks) {
    f.x += f.d * f.v * dt;
    f.y -= f.v * 0.16 * dt;
    f.w += dt;
  }
  flocks = flocks.filter(f => f.w < 70 && Math.abs(f.x - cam.x) < W / cam.z + 400);
}
function drawBirds(ms) {
  if (cam.z < 0.55 || !flocks.length || night > 0.8) return;
  X.strokeStyle = '#2b3a44';
  X.lineWidth = 0.9;
  for (const f of flocks) {
    /* flocks cross the view wherever it is, so at the edge of the map they are lost in the mist like the rest */
    X.globalAlpha = aloftAt(f.x, f.y);
    if (X.globalAlpha <= 0) continue;
    X.beginPath();
    for (let k = 0; k < f.n; k++) {
      const r = (k + 1) >> 1,
        x = f.x - f.d * r * 9,
        y = f.y + (k & 1 ? 1 : -1) * r * 4 + Math.sin(ms / 700 + k) * 2,
        w = Math.sin(ms / 110 + k + f.s) * 2;
      X.moveTo(x - 3, y - w);
      X.lineTo(x, y);
      X.lineTo(x + 3, y - w);
    }
    X.stroke();
  }
  X.globalAlpha = 1;
}
function deer(ms) {
  if (cam.z < 0.8) return;
  for (const r of S.res)
    for (let k = 0; k < 7; k++) {
      const t = ms / 26000 + k * 1.7,
        u = r.x + Math.sin(t + k * 2) * 5,
        v = r.y + Math.cos(t * 0.8 + k) * 5,
        i = id(u | 0, v | 0);
      if (water[i] || hill[i] || forest[i] || S.type[i] || S.road[i]) continue;
      const [x, y] = scr(u, v),
        d = Math.cos(t + k * 2) > 0 ? 1 : -1;
      if (!see(x, y, 10)) continue;
      X.fillStyle = '#9a6a42';
      X.fillRect(x - 2.4, y - 4, 5, 2);
      X.fillRect(x - 2.2, y - 2.4, 0.7, 2.4);
      X.fillRect(x + 1.7, y - 2.4, 0.7, 2.4);
      X.fillRect(x + (d > 0 ? 2 : -3), y - 6.4, 1.2, 2.8);
    }
}
