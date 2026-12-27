/* Land, water, hills and woods, all derived from the seed. */
const HILLY = { valley: 0.57, fjords: 0.52, desert: 0.59, delta: 0.68, crater: 0.64 };
function terrain() {
  water = new Uint8Array(A);
  sand = new Uint8Array(A);
  wd = new Uint8Array(A);
  forest = new Uint8Array(A);
  hill = new Uint8Array(A);
  hm = new Float32Array(A);
  nz = new Float32Array(A);
  dry = S.land === 'desert';
  const K = S.land,
    an = hash(3, 3, 9) * 6.283,
    ux = Math.cos(an),
    uy = Math.sin(an),
    ph = hash(4, 4, 9) * 6.28,
    off = (hash(5, 5, 9) - 0.5) * 24,
    half = 72;
  const riv = (d, p, o) => o + Math.sin(d / 17 + p) * 9 + Math.sin(d / 7 + p * 2) * 2.5;
  for (let Y = 0; Y < N; Y++)
    for (let X = 0; X < N; X++) {
      const x = X - OFF,
        y = Y - OFF,
        i = id(X, Y),
        X0 = x - half,
        Y0 = y - half,
        d = X0 * ux + Y0 * uy,
        e = -X0 * uy + Y0 * ux,
        n = fbm(x / 26, y / 26, 20),
        f = fbm(x / 8, y / 8, 25);
      let h;
      if (K === 'coast') h = 0.64 + (n - 0.5) * 0.9 + (f - 0.5) * 0.25 - ss(0.2, 0.75, d / half + (fbm(x / 22, y / 22, 30) - 0.5) * 1.1) * 0.9;
      else if (K === 'valley') h = 0.7 + (n - 0.5) * 0.7 + (f - 0.5) * 0.2;
      else if (K === 'lakes') h = 0.43 + (n - 0.5) * 1.5 + (f - 0.5) * 0.25;
      else if (K === 'fjords') {
        h = 0.72 + (n - 0.5) * 0.6 + (f - 0.5) * 0.2 - ss(0.6, 1.15, d / half + (n - 0.5)) * 0.9;
        if (Math.abs(Math.sin(e / 15 + ph + (fbm(x / 30, y / 30, 33) - 0.5) * 5)) < 0.2 && d > -46 + (fbm(x / 12, y / 12, 34) - 0.5) * 50) h = 0.1;
      } else if (K === 'strait') {
        const w = Math.abs(e + Math.sin(d / 24 + ph) * 9 + (n - 0.5) * 34 - off * 0.4);
        h = 0.66 + (n - 0.5) * 0.7 + (f - 0.5) * 0.22 - (1 - ss(9, 17, w)) * 0.8;
      } else if (K === 'delta') h = 0.6 + (n - 0.5) * 0.7 + (f - 0.5) * 0.3 - ss(0.55, 1, d / half + (fbm(x / 20, y / 20, 31) - 0.5) * 0.7) * 0.9;
      else if (K === 'crater') h = 0.68 + (n - 0.5) * 0.6 + (f - 0.5) * 0.2 - (1 - ss(13, 21, Math.hypot(X0, Y0) + (n - 0.5) * 16)) * 0.7;
      else if (K === 'desert') h = 0.72 + (n - 0.5) * 0.5 + (f - 0.5) * 0.15 - (fbm(x / 13, y / 13, 36) > 0.74 ? 0.6 : 0);
      else h = 0.36 + (n - 0.5) * 1.9 + (f - 0.5) * 0.45;
      let r = 0;
      if (K === 'coast' || K === 'valley' || (K === 'lakes' && hash(6, 6, 9) < 0.5)) {
        r = Math.abs(e - riv(d, ph, off)) < 1.5 + ((d + half) / half) * 0.8;
        if (K === 'valley' && e > riv(d, ph, off) && Math.abs(d - riv(e, ph + 2, -off * 0.6)) < 1.3) r = 1;
      }
      if (K === 'crater') r = d > 0 && Math.abs(e - Math.sin(d / 14 + ph) * 5) < 1.6;
      if (K === 'desert') r = Math.abs(e - riv(d, ph, off)) < 2.6 + Math.sin(d / 11) * 0.8;
      if (K === 'delta') {
        const m = d + 34;
        if (m < 0) r = Math.abs(e - riv(d, ph, off)) < 3;
        else for (let k = -2; k < 3 && !r; k++) r = Math.abs(e - riv(-34, ph, off) - k * m * 0.42 - Math.sin(m / 9 + k * 2 + ph) * 3.4) < 1.5;
      }
      if (h < 0.3 || r) water[i] = 1;
      else {
        let m = fbm(x / 15, y / 15, 120) - (HILLY[K] || 0.61) - (Math.hypot(X0, Y0) < 16 ? 0.12 : 0);
        /* a crater wall, broken by three passes */
        if (K === 'crater') {
          const r0 = Math.hypot(X0, Y0) + (n - 0.5) * 14,
            gap = Math.abs(Math.sin(Math.atan2(Y0, X0) * 1.5 + ph));
          if (gap > 0.24) m = Math.max(m, 0.16 - Math.abs(r0 - 66) * 0.017);
        }
        if (m > 0 && h > 0.45) ((hm[i] = m), (hill[i] = m > 0.09 ? 3 : m > 0.045 ? 2 : 1));
      }
      nz[i] = fbm(x / 8, y / 8, 40);
    }
  if (S.old) oldIsland();
  mesh();
  depths();
  for (let i = 0; i < A; i++)
    if (!water[i] && !sand[i] && !hill[i] && !forest[i]) {
      const x = i % N,
        y = (i / N) | 0;
      const u = x - OFF,
        v = y - OFF;
      if (S.old && u >= 40 && v >= 40 && u < 104 && v < 104) continue;
      if (DIR.some(([a, b]) => inn(x + a, y + b) && water[id(x + a, y + b)]) && noise(u / 5, v / 5, 60) > 0.42) sand[i] = 1;
      else if (dry ? hash(u, v, 3) < (wet(x, y) ? 0.3 : 0.012) : fbm(u / 9, v / 9, 70) > 0.53 || hash(u, v, 3) < 0.05)
        forest[i] = 1 + ((hash(u, v, 5) * 6) | 0);
    }
}
/* within three tiles of water */
const wet = (x, y) => {
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (inn(x + a, y + b) && water[id(x + a, y + b)]) return true;
  return false;
};
function depths() {
  const q = [];
  for (let i = 0; i < A; i++) {
    wd[i] = water[i] ? 9 : 0;
    if (!water[i]) q.push(i);
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    if (wd[i] > 7) continue;
    for (const [a, b] of DIR) {
      const x = (i % N) + a,
        y = ((i / N) | 0) + b;
      if (inn(x, y) && wd[id(x, y)] > wd[i] + 1) {
        wd[id(x, y)] = wd[i] + 1;
        q.push(id(x, y));
      }
    }
  }
}
/* corner heights, so hills are one continuous low-poly surface */
function mesh() {
  hv = new Float32Array((N + 1) * (N + 1));
  for (let y = 1; y < N; y++)
    for (let x = 1; x < N; x++) {
      let m = 1;
      for (const [a, b] of [
        [0, 0],
        [-1, 0],
        [0, -1],
        [-1, -1]
      ]) {
        const i = id(x + a, y + b);
        m = Math.min(m, hill[i] ? hm[i] : 0);
      }
      if (m > 0) hv[y * (N + 1) + x] = Math.min(92, 6 + m * 420 + (hash(x - OFF, y - OFF, 44) - 0.5) * (8 + m * 170));
    }
}
/* cities saved before the map grew keep their island, now offshore of a larger region */
function oldIsland() {
  const M = 64,
    O = 40 + OFF,
    w = new Uint8Array(M * M),
    river = hash(1, 1, 9) < 0.8,
    flip = hash(2, 2, 9) < 0.5,
    ph = hash(3, 3, 9) * 6.28,
    off = (hash(4, 4, 9) - 0.5) * 14;
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const dx = (x - 31.5) / 32,
        dy = (y - 31.5) / 32,
        r = Math.max(Math.hypot(dx, dy), Math.max(Math.abs(dx), Math.abs(dy)) * 1.04);
      if (fbm(x / 11, y / 11, 20) * 0.62 + 0.5 - Math.pow(r, 2.4) * 0.95 < 0.3) w[y * M + x] = 1;
      if (river) {
        const a = flip ? x : y,
          b = flip ? y : x,
          c = 32 + off + Math.sin(a / 9 + ph) * 6 + Math.sin(a / 4 + ph) * 1.4;
        if (Math.abs(b - c) < 1.25 + a / M) w[y * M + x] = 1;
      }
    }
  const wt = (x, y) => x >= 0 && y >= 0 && x < M && y < M && w[y * M + x];
  for (let y = -5; y < M + 5; y++)
    for (let x = -5; x < M + 5; x++) {
      const i = id(x + O, y + O);
      hill[i] = 0;
      if (x < 0 || y < 0 || x >= M || y >= M) {
        water[i] = 1;
        continue;
      }
      water[i] = w[y * M + x];
      nz[i] = fbm(x / 8, y / 8, 40);
      if (water[i]) continue;
      if (DIR.some(([a, b]) => wt(x + a, y + b)) && noise(x / 5, y / 5, 60) > 0.42) sand[i] = 1;
      else if (fbm(x / 7, y / 7, 70) > 0.53 || hash(x, y, 3) < 0.05) forest[i] = 1 + ((hash(x, y, 5) * 6) | 0);
    }
}
