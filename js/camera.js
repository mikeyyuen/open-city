/* Camera, automatic views and the tour. */
const scr = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z];
function prism(a, b, l, w, z0, z1, col, ax) {
  const u = ax ? w : l,
    v = ax ? l : w,
    g = { c: X, ox: 0, oy: 0, n: night > 0.5, w: 0 };
  box(g, a - u, b - v, a + u, b + v, z0, z1, col);
}
const pickc = () => ['#ffd21f', '#ff6b5a', '#ffffff', '#7fe3ff', '#ff9ed2'][(rnd() * 5) | 0];

/* ---------- camera ---------- */
const cam = { x: 0, y: N * HH, z: 1.2, auto: true, bb: null };
let W = 0,
  H = 0,
  dpr = 1;
let quality = 1,
  autoQuality = true;
const screenRatio = () => clamp(devicePixelRatio || 1, 1, 2);
let ratioFor = 0;
function size() {
  ratioFor = screenRatio();
  dpr = ratioFor * quality;
  W = innerWidth;
  H = innerHeight;
  /* whole pixels, and shown at exactly their own size: with the screen scaled to 125% the two would differ a little */
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.width = cv.width / dpr + 'px';
  cv.style.height = cv.height / dpr + 'px';
  place();
}
function place() {
  $('news').style.top = $('sign').offsetTop + $('sign').offsetHeight + 8 + 'px';
}
const fitZ = () => Math.min(W / (N * 48), H / (N * 24)) * 0.8;
function follow(dt, snap) {
  if (cam.tour) return tour(dt);
  if (!cam.auto) return;
  if (!cam.bb || cam.n !== roads.length) {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (const i of roads) {
      const p = (i % N) - ((i / N) | 0),
        q = (i % N) + ((i / N) | 0);
      if (p < a) a = p;
      if (p > b) b = p;
      if (q < c) c = q;
      if (q > d) d = q;
    }
    cam.bb = [a, b, c, d];
    cam.n = roads.length;
  }
  const [a, b, c, d] = cam.bb;
  const w = (b - a + 5) * HW,
    h = (d - c + 8) * HH,
    z = clamp(Math.min((W * 1.12) / w, (H - 150) / h), fitZ(), W < 600 ? 1.35 : 1.8),
    k = snap ? 1 : 1 - Math.exp(-dt * 0.8);
  cam.x += (((a + b) / 2) * HW - cam.x) * k;
  cam.y += (((c + d) / 2) * HH - 12 - cam.y) * k;
  cam.z += (z - cam.z) * k;
}
const toWorld = (px, py) => {
  const x = (px - W / 2) / cam.z + cam.x,
    y = (py - H / 2) / cam.z + cam.y;
  return [(x / HW + y / HH) / 2, (y / HH - x / HW) / 2];
};
function setView(m) {
  cam.auto = m === 'all';
  cam.tour = m === 'tour' ? { t: 0 } : null;
  $('bFit').textContent = 'View: ' + m;
}
function manual() {
  if (cam.auto || cam.tour) setView('free');
}
function goTo(x, y, z = W < 600 ? 1.1 : 1.5) {
  [cam.x, cam.y] = scr(x, y);
  cam.z = z;
  setView('free');
}
/* the tour drifts between districts, landmarks, the train and whatever just made the news */
function tour(dt) {
  const T = cam.tour,
    zs = W < 600 ? [0.85, 1.25] : [1.1, 1.7];
  T.t -= dt;
  if (poi && now - poi.t < 1500 && T.poi !== poi) {
    T.poi = poi;
    T.to = { x: poi.x, y: poi.y };
    T.z = zs[1];
    T.t = 13;
    T.tr = 0;
    T.dx = T.dy = 0;
  } else if (T.t <= 0 || !T.to) {
    T.t = 9 + rnd() * 5;
    T.z = zs[0] + rnd() * (zs[1] - zs[0]);
    T.tr = train && rnd() < 0.2;
    const q = rnd(),
      c = S.cen[(rnd() * S.cen.length) | 0];
    if (q < 0.5) T.to = { x: c.x + rnd() * 6 - 3, y: c.y + rnd() * 6 - 3 };
    else if (q < 0.78 || !(S.airs.length + S.ports.length + S.pads.length + S.zones.length)) {
      const i = sample(i => S.type[i] === MARK || S.lvl[i] > 4);
      T.to = i < 0 ? { x: c.x, y: c.y } : { x: i % N, y: (i / N) | 0 };
    } else {
      const sp = [
          ...S.airs.map(a => [a.x + 3, a.y + 3]),
          ...S.ports.map(p => [p.x, p.y]),
          ...S.pads.map(i => [i % N, (i / N) | 0]),
          ...S.zones.map(z => [z.x, z.y])
        ],
        o = sp[(rnd() * sp.length) | 0];
      T.to = { x: o[0], y: o[1] };
    }
    T.dx = (rnd() - 0.5) * 1.2;
    T.dy = (rnd() - 0.5) * 1.2;
  }
  const tc = T.tr && train && trainCars()[0];
  if (tc) T.to = { x: tc.a, y: tc.b };
  else {
    T.to.x += T.dx * dt;
    T.to.y += T.dy * dt;
  }
  const [tx, ty] = scr(T.to.x, T.to.y),
    k = 1 - Math.exp(-dt * 1.3);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.z += (T.z - cam.z) * (1 - Math.exp(-dt * 0.9));
  hold();
}
function zoomAt(px, py, f) {
  const z = clamp(cam.z * f, fitZ() * 1.05, 4);
  const x = px - W / 2,
    y = py - H / 2;
  cam.x += x / cam.z - x / z;
  cam.y += y / cam.z - y / z;
  cam.z = z;
  manual();
}
