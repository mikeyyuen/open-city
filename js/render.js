/* The frame: drawing the world and the main loop. */
let sky = 0,
  clock = 0.3,
  speed = 1,
  acc = 0,
  sel = -1,
  last = 0,
  frameN = 0,
  first = true,
  dusk = 0,
  uiT = 0,
  saveT = 0;
const glow = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,205,120,.6)');
  r.addColorStop(0.4, 'rgba(255,180,90,.2)');
  r.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
})();
function blit(s, x, y, a) {
  if (a < 1) X.globalAlpha = a;
  X.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);
  if (a < 1) X.globalAlpha = 1;
}
const lerp3 = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);

/* the scales baked layers are kept at: close enough together that a layer is never drawn much smaller than it was made */
const LADDER = [0.15, 0.21, 0.3, 0.42, 0.6, 0.85, 1.2, 1.6, 2, 2.6, 3.2, 4];
/* What the camera sees this frame, in world pixels. */
const view = { L: 0, R: 0, T: 0, B: 0, v0: 1, far: false, mist: '', vis: [], want: 1, t0: 0 };
const see = (x, y, h) => x > view.L - 40 && x < view.R + 40 && y > view.T - 30 && y - h < view.B;
const busy = b => performance.now() - view.t0 > b;
const camera = () => X.setTransform(view.v0, 0, 0, view.v0, cv.width / 2 - cam.x * view.v0, cv.height / 2 - cam.y * view.v0);

/* Everything that is drawn once and then copied comes in two sizes, or it would be stretched, and so blurred, when
   seen close up. The gap between the two limits stops it changing to and fro at one of them. */
function sharpen(v0) {
  const fine = v0 > (SP > 2 ? 1.9 : 2.1) ? 2 : 1;
  if (SP === 2 * fine) return;
  SP = 2 * fine;
  VSC = 2.5 * fine;
  for (const c of vMap.values()) c.width = 0;
  vMap.clear();
  FOLK = 3 * fine;
  folk = null;
  CRAFT_PX = fine > 1 ? 5 : 3;
  forgetCraft();
}
function render(ms) {
  const v = view;
  v.v0 = cam.z * dpr;
  v.far = v.v0 < 1.1;
  v.mist = lerp3(lerp3([214, 230, 230], [240, 205, 180], dusk * 0.7), [18, 27, 58], night)
    .map(Math.round)
    .join();
  v.L = cam.x - W / 2 / cam.z;
  v.R = cam.x + W / 2 / cam.z;
  v.T = cam.y - H / 2 / cam.z;
  v.B = cam.y + H / 2 / cam.z;
  /* Layers are made at least as fine as the screen, so they are never stretched. The finest are large, and only
     used close up, where few of them are in view. */
  v.want = Math.min(LADDER.find(q => q >= v.v0 * 0.98) || 4, cam.z < 1.6 ? 2.6 : 4);
  sharpen(v.v0);
  v.t0 = performance.now();
  spent = 0;
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.globalAlpha = 1;
  X.globalCompositeOperation = 'source-over';
  X.fillStyle = `rgb(${v.mist})`;
  X.fillRect(0, 0, cv.width, cv.height);
  camera();
  drawGround(ms);
  drawWaves(ms);
  drawLight();
  const movs = collectMovers();
  if (v.far) drawFar(ms, movs);
  else drawNear(ms, movs);
  drawPuffs();
  drawCloudShade(ms);
  drawLens(ms);
  drawEdge();
  drawAir(ms);
  drawSelection();
  X.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSnow(ms);
  drawLabels();
  overlay(ms);
  first = false;
  if (++frameN % 90 === 0) tidy(ms);
}

/* the outline of the whole map */
function region() {
  X.beginPath();
  X.moveTo(0, 0);
  X.lineTo(N * HW, N * HH);
  X.lineTo(0, 2 * N * HH);
  X.lineTo(-N * HW, N * HH);
}
/* ground layers, repainted within a time budget */
function drawGround(ms) {
  const v = view;
  let made = 0;
  v.vis.length = 0;
  X.fillStyle = SEA;
  region();
  X.fill();
  for (const c of chunks) {
    if (c.X + CS * HW < v.L || c.X - CS * HW > v.R || c.Y + CS * 24 < v.T || c.Y - TOP > v.B) continue;
    c.seen = ms;
    v.vis.push(c);
    if (c.deep) continue;
    const l = c.lay[0];
    if (!l) {
      if (busy(24) && made++ && !first) {
        diamond(c, snowy() ? '#e4eeee' : grass());
        continue;
      }
      bake(c, 0, v.want);
    } else if ((l.q !== v.want || l.old || c.todo.size > 14) && (!busy(11) || !made++)) {
      /* Even in a frame that is running late one layer is made again, or on a slow machine the chunks drawn last
         would wait for ever. A layer with many tiles to patch is quicker made whole. */
      bake(c, 0, v.want);
    } else if (c.todo.size) {
      let k = 0;
      for (const i of c.todo) {
        repaint(c, i);
        c.todo.delete(i);
        if (++k > 5 || busy(12)) break;
      }
    }
    put2(c, 0);
  }
}
/* the places where wavelets glint never move, so they are worked out once per map */
let waves = null;
function wavePlaces() {
  waves = [];
  for (let k = 0; k < 2600; k++) {
    const x = hash(k, 1, 7) * N,
      y = hash(k, 2, 7) * N;
    if (wd[id(x | 0, y | 0)] > 1) waves.push([...scr(x, y), id(x | 0, y | 0), k * 1.7]);
  }
}
function drawWaves(ms) {
  if (cam.z <= 0.3) return;
  if (!waves) wavePlaces();
  X.strokeStyle = 'rgba(255,255,255,.28)';
  X.lineWidth = 1;
  X.beginPath();
  for (const [sx, sy, j, p] of waves) {
    if (!see(sx, sy, 0) || S.road[j] || rail[j] || !water[j]) continue;
    const a = Math.sin(ms / 1400 + p);
    if (a < 0 && !calm) continue;
    X.moveTo(sx - 5 * a, sy);
    X.quadraticCurveTo(sx, sy - 2, sx + 5 * a, sy);
  }
  X.stroke();
}
/* dusk and night tint the ground; sprites carry their own night colours */
function drawLight() {
  if (!(night > 0 || dusk > 0)) return;
  X.save();
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.globalCompositeOperation = 'multiply';
  X.fillStyle = `rgb(${lerp3(lerp3([255, 255, 255], [255, 196, 160], dusk * 0.75), [62, 76, 128], night).map(Math.round)})`;
  camera();
  region();
  X.fill();
  X.restore();
}
/* everything that moves at ground level, bucketed by depth so it can be drawn between buildings */
function collectMovers() {
  const bk = new Map(),
    v = view;
  if (v.far && cam.z <= 0.16) return bk;
  const add = (m, a, b, r = 0) => {
    const sx = (a - b) * HW,
      sy = (a + b) * HH;
    if (sx < v.L - 80 - r || sx > v.R + 80 + r || sy < v.T - 60 - r || sy > v.B + 80 + r) return;
    const s = Math.floor(a) + Math.floor(b),
      l = bk.get(s);
    l ? l.push(m) : bk.set(s, [m]);
  };
  for (const m of cars) add(m, m.a, m.b);
  for (const m of boats) {
    m.boat = 1;
    add(m, m.a, m.b);
  }
  for (const m of trainCars()) add(m, m.a, m.b);
  strips().forEach((P, k) => {
    const J = jets[k];
    if (J && J.a && J.a.z < 1) {
      const [a, b] = jp(P, J.a);
      add({ jet: 1, a, b, ax: P.ax, v: J.v | 0, sc: jetSize(P), f: jetFade(P, J.a) }, a, b);
    }
  });
  if (vessel && vessel.z < 1 && vessel.a != null) add({ vessel, a: vessel.a, b: vessel.b }, vessel.a, vessel.b, 160);
  if (!calm) for (const m of boatsF) if (m && m.f) add(m, m.a, m.b);
  for (const q of ships)
    if (q.pos) {
      q.ship = 1;
      q.a = q.pos[0];
      q.b = q.pos[1];
      add(q, q.a, q.b);
    }
  S.mags.forEach((L, k) => {
    const m = mgs[k],
      mt = S.mk[k];
    if (m && mt !== 3)
      for (let j = 0; j < (mt === 2 ? 2 : mt ? 4 : 3); j++) {
        const q = m.s - j * (mt ? 0.92 : 1.05) * m.v;
        if (q < 0 || q > L.length - 1) continue;
        const [a, b] = rp(L, q),
          c = rp(L, q + 0.4),
          e = rp(L, q - 0.4);
        add({ mg: 1, mt, a, b, fx: c[0] - e[0], fy: c[1] - e[1] }, a, b);
      }
  });
  return bk;
}

/* far zoom: baked object layers, a few refreshed each frame */
function drawFar(ms, movs) {
  const q = Math.min(view.want, 1.2),
    need = [],
    old = [];
  for (const c of view.vis)
    if (!c.deep)
      for (const j of [1, 2]) {
        if (j === 1 ? night >= 1 : night <= 0) continue;
        const l = c.lay[j];
        if (!l) need.push([c, j]);
        else if (l.q !== q || l.old === 2 || (l.old && ms - l.t > 900)) old.push([c, j, l.t]);
      }
  let k = 0;
  need.sort((a, b) => Math.abs(a[0].Y + 192 - cam.y) - Math.abs(b[0].Y + 192 - cam.y));
  for (const [c, j] of need) {
    if (!first && k++ && busy(34)) break;
    bake(c, j, q);
  }
  if (!need.length) {
    old.sort((a, b) => a[2] - b[2]);
    for (const [c, j] of old) {
      if (k++ && busy(12)) break;
      bake(c, j, q);
    }
  }
  /* first the paving of the airfields, then what moves, and then all that stands */
  for (const c of view.vis)
    for (const j of [1, 2]) {
      const f = !c.deep && c.lay[j] && c.lay[j].flat;
      if (!f || !f.length || (j === 1 ? night >= 1 : night <= 0)) continue;
      for (const i of f) {
        const p = isFlat(i) && paving(i, j - 1, 1);
        if (p) blit(p, ...scr(i % N, (i / N) | 0), j === 2 ? night : 1);
      }
    }
  for (const l of movs.values()) for (const m of l) mover(m, see);
  for (const c of view.vis) {
    if (c.deep) continue;
    if (night < 1 && c.lay[1]) put2(c, 1);
    if (night > 0 && c.lay[2]) {
      X.globalAlpha = night;
      put2(c, 2);
      X.globalAlpha = 1;
    }
  }
}

/* Near zoom draws tile by tile, back to front. Before that, a front-to-back pass works out what is
   completely hidden behind nearer buildings. The screen is cut into 12-pixel strips and each strip keeps
   the span already covered; a sprite whose every strip lies inside covered spans is never drawn. */
const hzT = new Float32Array(2048),
  hzB = new Float32Array(2048);
let drawList = [];
function hidden(s, sx, sy, s0, n, from = 0, to = s.ext.length) {
  const e = s.ext,
    k0 = ((sx - s.half) / 12 - s0) | 0;
  for (let k = from; k < to; k += 2) {
    if (e[k] > e[k + 1]) continue;
    const j = k0 + (k >> 1);
    if (j < 0 || j >= n) continue;
    const t = Math.max(view.T, sy + e[k]),
      b = Math.min(view.B, sy + e[k + 1]);
    if (t < b && (t < hzT[j] || b > hzB[j])) return false;
  }
  return true;
}
function cover(s, sx, sy, s0, n, from = 0, to = s.occ.length) {
  const o = s.occ,
    k0 = ((sx - s.half) / 12 - s0) | 0;
  for (let k = from; k < to; k += 2) {
    if (o[k] >= o[k + 1]) continue;
    const j = k0 + (k >> 1);
    if (j < 0 || j >= n) continue;
    const t = sy + o[k],
      b = sy + o[k + 1];
    if (t <= hzB[j] && b >= hzT[j]) {
      if (t < hzT[j]) hzT[j] = t;
      if (b > hzB[j]) hzB[j] = b;
    } else if (b - t > hzB[j] - hzT[j]) {
      hzT[j] = t;
      hzB[j] = b;
    }
  }
}
function drawNear(ms, movs) {
  const v = view,
    d0 = clamp(Math.floor(v.T / HH) - 2, 0, 2 * N - 2),
    d1 = clamp(Math.ceil((v.B + TOP) / HH) + 1, 0, 2 * N - 2),
    e0 = Math.floor(v.L / HW) - 2,
    e1 = Math.ceil(v.R / HW) + 2,
    dark = night > 0.5,
    street = cam.z > 0.95;
  if (night > 0.05) {
    X.globalCompositeOperation = 'lighter';
    X.globalAlpha = night;
    for (let s = d0 + (d0 & 1); s <= Math.min(d1, v.B / HH + 2); s += 2)
      for (let e = e0 + (e0 & 1); e <= e1; e += 2) {
        const x = (s + e) / 2,
          y = (s - e) / 2;
        if (inn(x, y) && S.road[id(x, y)]) X.drawImage(glow, e * HW - 26, (s + 1) * HH - 15, 52, 30);
      }
    X.globalAlpha = 1;
    X.globalCompositeOperation = 'source-over';
  }
  const s0 = Math.floor(v.L / 12) - 12,
    n = Math.min(2048, Math.ceil((v.R - v.L) / 12) + 24);
  hzT.fill(1e9, 0, n);
  hzB.fill(-1e9, 0, n);
  drawList.length = 0;
  for (let s = d1; s >= d0; s--) {
    const sy = s * HH,
      low = sy - 100 > v.B;
    for (let e = e0 + ((e0 + s) & 1); e <= e1; e += 2) {
      const x = (s + e) / 2,
        y = (s - e) / 2;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const i = y * N + x,
        t = S.type[i];
      if (low && (!t || (t > 2 && t !== MARK) || (S.lvl[i] < 3 && t !== MARK)) && !hill[i]) continue;
      if (!t && !hill[i] && (!forest[i] || S.cut[i]) && !magD[i] && !stn[i]) {
        if (street && S.road[i] && !water[i] && !low && sy > v.T - 40) drawList.push({ i, s, sx: 0, sy, t: -1 });
        continue;
      }
      const sx = e * HW,
        it = { i, s, sx, sy, t, D: null, n: null, grow: 0 };
      const big = lotAt(i);
      if (big) {
        if (!(it.sl = lotSlice(big, i))) continue;
        /* a tower on several plots is placed by its back corner */
        [it.sx, it.sy] = scr(big.x, big.y);
      }
      if (t && !hill[i]) {
        const p = (ms - bornT[i]) / (S.lvl[i] === LOT ? 5200 : S.lvl[i] > 2 && t < 3 ? 2600 : 900);
        if (p < 1 && p >= 0 && !calm && !(t === MARK && S.vr[i] > 99)) {
          it.grow = p || 1e-4;
          drawList.push(it);
          continue;
        }
      }
      if (!hill[i]) {
        it.D = night < 1 ? thing(i, 0) : null;
        it.n = night > 0 ? thing(i, 1) : null;
        /* the picture for the other time of day stands in until this one has been drawn */
        if (!it.n && night >= 1) it.D = thing(i, 0);
        else if (!it.D && night <= 0) it.n = thing(i, 1);
        const q = it.n || it.D;
        if (q && big) {
          const at = c => clamp(((q.half + c * HW) / 12) | 0, 0, q.ext.length / 2) * 2,
            a = at(it.sl[0]),
            b = at(it.sl[1]);
          if (hidden(q, it.sx, it.sy, s0, n, a, b)) continue;
          cover(q, it.sx, it.sy, s0, n, a, b);
        } else if (q && !magD[i] && !stn[i]) {
          /* sails, blades and the big wheel turn outside their pictures, so those are never taken as hidden */
          if (!(t === MARK && (S.vr[i] === 1 || S.vr[i] === 3 || S.vr[i] === 8)) && hidden(q, sx, sy, s0, n)) continue;
          /* paving is under everything, so it hides nothing */
          if (!isFlat(i)) cover(q, sx, sy, s0, n);
        }
      }
      drawList.push(it);
    }
  }
  let k = drawList.length - 1;
  for (let j = k; j >= 0; j--) {
    const it = drawList[j];
    if (it.t !== MARK || it.grow || hill[it.i] || !isFlat(it.i)) continue;
    const stand = S.vr[it.i] === 23,
      D = stand ? night < 1 && paving(it.i, 0) : it.D,
      n = stand ? night > 0 && paving(it.i, 1) : it.n;
    if (D) blit(D, it.sx, it.sy, 1);
    if (n) blit(n, it.sx, it.sy, D ? night : 1);
    it.laid = !stand;
  }
  for (let s = d0; s <= d1; s++) {
    for (; k >= 0 && drawList[k].s === s; k--) drawTile(drawList[k], ms, dark);
    const l = movs.get(s);
    if (l) for (const m of l) mover(m, see);
  }
}
function drawTile(it, ms, dark) {
  const { i, sx, sy, t } = it;
  if (t < 0) return walkers(i, ms, dark);
  if (magD[i] || stn[i]) {
    const q = magSprite(i, dark);
    if (q) blit(q, sx, sy, 1);
  }
  if (hill[i]) {
    if (night < 1) drawHill(X, i, 0);
    if (night > 0) {
      X.globalAlpha = night;
      drawHill(X, i, 1);
      X.globalAlpha = 1;
    }
    return;
  }
  if (it.grow) return rising(i, sx, sy, it.grow, ms, dark, it.sl);
  if (it.laid) return;
  if (it.sl) {
    if (it.D) blitSlice(X, it.D, it.sl, sx, sy);
    if (it.n) {
      if (it.D) X.globalAlpha = night;
      blitSlice(X, it.n, it.sl, sx, sy);
      X.globalAlpha = 1;
    }
    return;
  }
  if (it.D) blit(it.D, sx, sy, 1);
  if (it.n) blit(it.n, sx, sy, it.D ? night : 1);
  if (t === MARK) {
    const k = S.vr[i];
    spin(X, k, sx, sy, ms, i, dark);
    if (!calm && puffs.length < 260) {
      if (k === 14 && rnd() < 0.05) puffs.push({ x: sx - 9, y: sy - 32, l: 1.3 });
      else if (k === 38 && rnd() < 0.07) puffs.push({ x: sx + 23, y: sy - 42, l: 1.4 });
      else if (k === 46 && rnd() < 0.05) puffs.push({ x: sx + 3, y: sy - 53, l: 1.2, d: 1 });
    }
  } else if (t === IND) {
    if (S.vr[i] > 125) plaque(sx, sy);
    if (S.lvl[i] === 2 && S.vr[i] % 3 === 0 && !calm && puffs.length < 140 && rnd() < 0.02) puffs.push({ x: sx, y: sy - 42, l: 1, k: rnd() });
  } else if (t === FARM && !calm && season !== 3 && S.vr[i] % 10 < 4) {
    const x = i % N,
      y = (i / N) | 0;
    if (hash(x, y, 63) < 0.09) {
      const ph = (ms / 5000 + hash(x, y, 64) * 7) % 2,
        u = 0.12 + 0.76 * (ph < 1 ? ph : 2 - ph),
        v = 0.3 + hash(x, y, 65) * 0.4;
      prism(x + u, y + v, 0.09, 0.05, 0.5, 4, '#d8352b', 0);
      prism(x + u - 0.03, y + v, 0.04, 0.045, 4, 6.5, '#f4f4ef', 0);
    }
  }
}
/* the blue plaque of a listed building */
function plaque(sx, sy) {
  X.fillStyle = '#2f5fa8';
  X.beginPath();
  X.arc(sx, sy + 19, 2.4, 0, 7);
  X.fill();
  X.fillStyle = '#fff';
  X.beginPath();
  X.arc(sx, sy + 19, 1, 0, 7);
  X.fill();
}
/* a new building comes up out of the ground, with a crane if it is tall */
function rising(i, sx, sy, p, ms, dark, sl) {
  const q = bspr(i, dark, 1);
  if (!q) return;
  const z = 1 - (1 - p) ** 2,
    hh = q.c.height,
    cut = Math.max(0, hh - 30 * q.sp) * (1 - z);
  if (sl) {
    blitSlice(X, q, sl, sx, sy, cut / q.sp);
    /* one crane, over the front corner */
    if (sl[2]) return;
    const l = lotAt(i);
    [sx, sy] = scr(l.x + l.w - 1, l.y + l.h - 1);
  } else X.drawImage(q.c, 0, cut, q.c.width, hh - cut, sx - q.ox, sy - q.oy + cut / q.sp, q.w, (hh - cut) / q.sp);
  if (!(S.lvl[i] > 2 && S.type[i] < 3)) return;
  const top = sy - q.H * 0.95,
    a = Math.sin(ms / 700 + i) * 22;
  X.strokeStyle = '#ffb000';
  X.lineWidth = 1.6;
  X.beginPath();
  X.moveTo(sx + 17, sy + 14);
  X.lineTo(sx + 17, top);
  X.moveTo(sx + 17 - a * 0.35, top + 3);
  X.lineTo(sx + 17 + a, top + 3);
  X.moveTo(sx + 17 + a * 0.8, top + 3);
  X.lineTo(sx + 17 + a * 0.8, top + 16);
  X.stroke();
}
function drawPuffs() {
  for (const p of puffs) {
    if (!see(p.x, p.y, 0)) continue;
    X.globalAlpha = clamp(p.l * 0.4, 0, 0.5);
    X.fillStyle = p.c || (p.d ? '#3d3d42' : night > 0.5 ? '#8087a5' : '#f3f3f0');
    X.beginPath();
    X.arc(p.x + (1 - p.l) * 26, p.y - (1 - p.l) * 34, Math.max(0.5, 3.5 + (1 - p.l) * 8), 0, 7);
    X.fill();
  }
  X.globalAlpha = 1;
}
function drawCloudShade(ms) {
  if (calm || night >= 1) return;
  /* clouds drift over a box far wider than the map, but they only have the map to cast a shadow on */
  X.save();
  region();
  X.clip();
  X.globalAlpha = 0.09 * (1 - night);
  X.fillStyle = '#0a2a40';
  for (let k = 0; k < 28; k++) {
    const x = ((hash(k, 5, 3) * 17000 + ms * 0.012) % 17000) - 8500,
      y = hash(k, 6, 3) * N * 24;
    if (x > view.R + 100 || x < view.L - 290 || y > view.B + 60 || y < view.T - 60) continue;
    X.beginPath();
    for (let j = 0; j < 4; j++) X.ellipse(x + j * 62, y + (j % 2) * 18, 90, 38, 0, 0, 7);
    X.fill();
  }
  X.restore();
}
/* In winter it snows, in flurries that come and go. The flakes are a few fixed layers that drift with the wind
   and slide past as the map is moved, the nearer ones faster. */
function drawSnow(ms) {
  if (calm || !snowy()) return;
  const flurry = clamp(0.55 + 0.6 * Math.sin(ms / 19000) + 0.25 * Math.sin(ms / 4700), 0, 1),
    n = Math.min(240, ((W * H) / 6500) * flurry) | 0;
  if (!n) return;
  X.fillStyle = night > 0.5 ? '#b9c6e6' : '#ffffff';
  X.globalAlpha = 0.85;
  for (let k = 0; k < n; k++) {
    const d = 0.5 + (k % 5) * 0.22,
      x = hash(k, 1, 7) * W + Math.sin(ms / 1400 + k) * 9 * d + ms * 0.011 * d - cam.x * cam.z * d * 0.5,
      y = hash(k, 2, 7) * H + ms * 0.045 * d - cam.y * cam.z * d * 0.5,
      s = 1 + d;
    X.fillRect(((x % W) + W) % W, ((y % H) + H) % H, s, s);
  }
  X.globalAlpha = 1;
}
/* the region dissolves into mist at its edges */
function drawEdge() {
  X.transform(HW, HH, -HW, HH, 0, 0);
  const m0 = `rgba(${view.mist},0)`,
    m1 = `rgb(${view.mist})`;
  for (const [a, b, c, d, x, y, w, h] of [
    [0, 9, 0, 0, -26, -26, 35, N + 52],
    [N, N - 9, 0, 0, N - 9, -26, 35, N + 52],
    [0, 0, 0, 9, -26, -26, N + 52, 35],
    [0, 0, N, N - 9, -26, N - 9, N + 52, 35]
  ]) {
    const g = X.createLinearGradient(a, c, b, d);
    g.addColorStop(0, m1);
    g.addColorStop(0.12, m1);
    g.addColorStop(1, m0);
    X.fillStyle = g;
    X.fillRect(x, y, w, h);
  }
  camera();
}
/* How plainly a thing in the air is seen, 0 to 1, from the tile it is over and its height, which lifts it up the
   screen towards the far corner. Whatever flies is drawn over the mist at the edge of the map, so it has to come
   and go through that mist itself: beyond the edge there is no map for it to be over, and it is not drawn. */
function aloft(x, y, z = 0) {
  const k = z / (2 * HH);
  return clamp((Math.min(x - k, y - k, N - x, N - y) - 2) / 5, 0, 1);
}
/* the same, for a point on the canvas */
const aloftAt = (x, y) => aloft((x / HW + y / HH) / 2, (y / HH - x / HW) / 2);
/* sparks, effects, balloons and the odd airliner, over everything else */
function drawAir(ms) {
  for (const p of sparks) {
    X.globalAlpha = clamp(p.l, 0, 1) * aloftAt(p.x, p.y);
    X.fillStyle = p.c;
    X.beginPath();
    X.arc(p.x, p.y, 1.7, 0, 7);
    X.fill();
  }
  X.globalAlpha = 1;
  effects(ms, see);
  if (night < 0.6) for (const b of balloons) balloon(b, ms);
  deer(ms);
  drawBirds(ms);
  if (plane) {
    X.globalAlpha = aloft(plane.x, plane.y, 290);
    if (X.globalAlpha > 0) jet(plane.x, plane.y, 260, 0, 1, plane.c | 0);
    X.globalAlpha = 1;
  }
}
function balloon(b, ms) {
  const [x, y] = scr(b.x, b.y),
    z = b.z + Math.sin(ms / 2600 + b.c) * 7;
  /* one that is let go over the city, at a fiesta, is not suddenly there */
  const fade = aloft(b.x, b.y, b.z + 50) * (1 - night / 0.6) * clamp((b.t || 0) / 2, 0, 1);
  if (fade <= 0 || !see(x, y, b.z + 60)) return;
  X.globalAlpha = fade;
  flyCraft('balloon', b.c, b.x, b.y, z, 1, 0);
  /* the burner is lit now and then */
  if (Math.sin(ms / 900 + b.c * 2) > 0.75) {
    X.fillStyle = '#ffb040';
    X.beginPath();
    X.ellipse(x, y - z - 9, 1.3, 2.8, 0, 0, 7);
    X.fill();
  }
  X.globalAlpha = 1;
}
function drawSelection() {
  if (sel < 0) return;
  const l = lotAt(sel) || { x: sel % N, y: (sel / N) | 0, w: 1, h: 1 };
  X.beginPath();
  X.moveTo(...scr(l.x, l.y));
  X.lineTo(...scr(l.x + l.w, l.y));
  X.lineTo(...scr(l.x + l.w, l.y + l.h));
  X.lineTo(...scr(l.x, l.y + l.h));
  X.closePath();
  X.lineWidth = 2.5 / Math.sqrt(cam.z);
  X.strokeStyle = '#ffd21f';
  X.stroke();
}
const labelW = new Map();
/* widths measured before the lettering had loaded are wrong afterwards */
document.fonts?.ready.then(() => labelW.clear());
/* Where the controls sit, as [middle x, middle y, half width, half height], so that no name is drawn under them. */
let uiBoxes = [];
function uiRects() {
  uiBoxes = [$('sign'), $('news'), $('side'), $('speeds'), $('lens'), $('info').firstElementChild]
    .map(e => e && e.getBoundingClientRect())
    .filter(r => r && r.width && r.height)
    .map(r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2 + 4, r.height / 2 + 12]);
}
const labelled = [];
function drawLabels() {
  X.textAlign = 'center';
  X.font = '800 14px Overpass,"Trebuchet MS",sans-serif';
  const used = labelled;
  used.length = 0;
  for (const u of uiBoxes) used.push(u);
  for (let pass = 0; pass < 2; pass++)
    for (const c of pass ? S.zones : S.cen) {
      const [a, b] = scr(c.x + 0.5, c.y + 0.5),
        x = (a - cam.x) * cam.z + W / 2,
        y = (b - cam.y) * cam.z + H / 2 - (16 + S.pop ** 0.4 * 0.35) * cam.z;
      if (x < -90 || x > W + 90 || y < 0 || y > H) continue;
      let w = labelW.get(c.n);
      if (!w) labelW.set(c.n, (w = X.measureText(c.n).width / 2 + 6));
      if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < (u[3] || 20))) continue;
      used.push([x, y, w]);
      X.fillStyle = c.r ? '#5b3f7ae6' : '#14201bd9';
      X.beginPath();
      X.roundRect(x - w, y - 14, w * 2, 20, 5);
      X.fill();
      X.fillStyle = '#fff';
      X.fillText(c.n, x, y + 1);
    }
}
/* let go of layers and sprites nobody has looked at for a while */
function tidy(ms) {
  for (const c of chunks) if (ms - c.seen > 4000) drop(c);
  if (!view.far)
    for (const c of view.vis)
      for (const j of [1, 2])
        if (c.lay[j] && c.lay[j].q > 0.6 && ms - c.lay[j].t > 5000) {
          c.lay[j].c.width = 0;
          c.lay[j] = 0;
        }
  /* keep sprite memory bounded: the ones unseen for longest go first */
  if (spritePx > 26e6) {
    for (const [k, q] of [...sprites].sort((a, b) => a[1].seen - b[1].seen)) {
      if (spritePx < 18e6 || frameN - q.seen < 90) break;
      spritePx -= q.c.width * q.c.height;
      q.c.width = 0;
      q.dead = 1;
      sprites.delete(k);
    }
  }
}

/* ---------- the loop ---------- */
function setLight() {
  const c = clock;
  if (sky === 1) night = dusk = 0;
  else if (sky === 2) {
    night = 1;
    dusk = 0;
  } else {
    night = ss(0.52, 0.62, c) * (1 - ss(0.9, 0.98, c));
    dusk = Math.max(0, 1 - Math.abs(c - 0.54) / 0.09, 1 - Math.abs(c - 0.96) / 0.05);
  }
}
/* On a slow device the canvas drops to a lower resolution, but never below one pixel of it to each of the page's:
   stretched further than that everything is a blur. When frames have come quickly for a while it goes back up, and
   each time that proves too much it waits twice as long before trying again. */
let slow = 0,
  seenFrames = 0,
  quick = 0,
  patience = 15;
function pace(gap) {
  if (!autoQuality || document.hidden || gap > 0.25 || ++seenFrames < 120) return;
  slow = clamp(slow + (gap > 0.034 ? 1 : -1.5), 0, 150);
  quick = gap < 0.022 ? quick + gap : Math.max(0, quick - gap * 4);
  const low = Math.max(0.6, 1 / screenRatio());
  let to = quality;
  if (slow >= 150 && quality > low) {
    to = Math.max(low, quality - 0.2);
    if (raised) patience *= 2;
  } else if (quality < 1 && quick > patience) to = Math.min(1, quality + 0.2);
  if (to === quality) return;
  raised = to > quality;
  quality = to;
  slow = seenFrames = quick = 0;
  size();
}
let raised = false;
/* One bad frame must not stop the city: the next frame is asked for first, and a failure is reported, not fatal. */
let oopsN = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  try {
    frame2(ms);
  } catch (e) {
    if (oopsN++ < 5) console.error('A frame failed.', e);
  }
}
function frame2(ms) {
  const gap = (ms - last) / 1000 || 0,
    dt = Math.min(0.05, gap);
  last = now = ms;
  /* the window may have been moved to another screen, which not every browser reports as a change of size */
  if (screenRatio() !== ratioFor) size();
  pace(gap);
  if (!document.querySelector('dialog[open]')) {
    acc += dt * speed * 4;
    let k = 0;
    while (acc >= 1 && k < 3) {
      tick();
      acc--;
      k++;
    }
    if (acc > 3) acc = 0;
    if (speed) {
      happen(dt);
      gossip(dt);
    }
  }
  if (!calm || sky === 0) clock += dt / 100;
  if (clock >= 1) {
    clock -= 1;
    season = (season + 1) % 4;
    stale();
  }
  setLight();
  movers(speed ? dt : 0);
  follow(dt);
  for (const p of puffs) p.l -= dt * 0.4;
  puffs = puffs.filter(p => p.l > 0);
  for (const p of sparks) {
    p.l -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 26 * dt;
    p.vx *= 0.985;
  }
  sparks = sparks.filter(p => p.l > 0);
  render(ms);
  if (ms - uiT > 250) {
    uiT = ms;
    $('pop').textContent = S.pop.toLocaleString('en-GB');
    $('year').textContent = year();
    $('era').textContent = ERA[S.era];
    place();
    if (sel >= 0) inspect(sel);
    uiRects();
  }
  if (ms - saveT > 20000) {
    saveT = ms;
    save();
  }
}
