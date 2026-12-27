/* The frame: drawing the world and the main loop. */
/* ---------- frame ---------- */
let sky = 0,
  clock = 0.3,
  speed = 1,
  acc = 0,
  sel = -1,
  last = 0,
  frameN = 0;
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
  X.drawImage(s.c, x - s.ox, y - s.oy, s.c.width / SP, s.c.height / SP);
  if (a < 1) X.globalAlpha = 1;
}
const lerp3 = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
function render(ms) {
  const v0 = cam.z * dpr,
    far = v0 < 1.1,
    mist = lerp3(lerp3([214, 230, 230], [240, 205, 180], dusk * 0.7), [18, 27, 58], night).map(Math.round);
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.fillStyle = `rgb(${mist})`;
  X.fillRect(0, 0, cv.width, cv.height);
  const cam0 = () => X.setTransform(v0, 0, 0, v0, cv.width / 2 - cam.x * v0, cv.height / 2 - cam.y * v0);
  cam0();
  const L = cam.x - W / 2 / cam.z,
    Rr = cam.x + W / 2 / cam.z,
    Tt = cam.y - H / 2 / cam.z,
    B = cam.y + H / 2 / cam.z,
    see = (x, y, h) => x > L - 40 && x < Rr + 40 && y > Tt - 30 && y - h < B;
  /* ground, repainted within a time budget */
  const t0 = performance.now();
  let made = 0;
  const want = [0.15, 0.3, 0.6, 1.2, 2, 2.6].find(q => q >= v0 * 0.9) || 2.6,
    vis = [],
    busy = b => performance.now() - t0 > b;
  spent = 0;
  for (const c of chunks) {
    if (c.X + CS * HW < L || c.X - CS * HW > Rr || c.Y + CS * 24 < Tt || c.Y - TOP > B) continue;
    c.seen = ms;
    vis.push(c);
    if (c.deep) {
      diamond(c, SEA);
      continue;
    }
    let l = c.lay[0];
    if (!l) {
      if (busy(24) && made++ && !first) {
        diamond(c, season === 3 ? '#e4eeee' : GRASS[season]);
        continue;
      }
      bake(c, 0, want);
    } else if ((l.q !== want || l.old) && !busy(11)) bake(c, 0, want);
    else if (c.todo.size) {
      const g = c.lay[0].g;
      let k = 0;
      for (const i of c.todo) {
        paint(i, g);
        c.todo.delete(i);
        if (++k > 5) break;
      }
    }
    put2(c, 0);
  }
  X.strokeStyle = 'rgba(255,255,255,.28)';
  X.lineWidth = 1;
  X.beginPath();
  if (cam.z > 0.3)
    for (let k = 0; k < 2600; k++) {
      const x = hash(k, 1, 7) * N,
        y = hash(k, 2, 7) * N,
        j = id(x | 0, y | 0);
      if (wd[j] < 2 || S.road[j] || rail[j]) continue;
      const [sx, sy] = scr(x, y);
      if (!see(sx, sy, 0)) continue;
      const a = Math.sin(ms / 1400 + k * 1.7);
      if (a < 0 && !calm) continue;
      X.moveTo(sx - 5 * a, sy);
      X.quadraticCurveTo(sx, sy - 2, sx + 5 * a, sy);
    }
  X.stroke();
  if (night > 0 || dusk > 0) {
    X.save();
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalCompositeOperation = 'multiply';
    const c = lerp3(lerp3([255, 255, 255], [255, 196, 160], dusk * 0.75), [62, 76, 128], night).map(Math.round);
    X.fillStyle = `rgb(${c})`;
    X.fillRect(0, 0, cv.width, cv.height);
    X.restore();
  }
  const d0 = clamp(Math.floor(Tt / HH) - 2, 0, 2 * N - 2),
    d1 = clamp(Math.ceil((B + TOP) / HH) + 1, 0, 2 * N - 2),
    e0 = Math.floor(L / HW) - 2,
    e1 = Math.ceil(Rr / HW) + 2;
  const bk = new Map(),
    add = (m, a, b) => {
      const s = Math.floor(a) + Math.floor(b);
      bk.has(s) ? bk.get(s).push(m) : bk.set(s, [m]);
    };
  for (const m of cars) add(m, m.a, m.b);
  for (const m of boats) {
    m.boat = 1;
    add(m, m.a, m.b);
  }
  for (const m of trainCars()) add(m, m.a, m.b);
  jets.forEach((J, k) => {
    if (J && J.a && J.a.z < 1 && S.airs[k]) {
      const [a, b] = jp(S.airs[k], J.a);
      add({ jet: 1, a, b, ax: S.airs[k].ax }, a, b);
    }
  });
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
    if (m)
      for (let j = 0; j < (mt ? 4 : 3); j++) {
        const q = m.s - j * (mt ? 0.92 : 1.05) * m.v;
        if (q < 0 || q > L.length - 1) continue;
        const [a, b] = rp(L, q),
          c = rp(L, q + 0.4),
          e = rp(L, q - 0.4);
        add({ mg: 1, mt, a, b, fx: c[0] - e[0], fy: c[1] - e[1] }, a, b);
      }
  });
  if (far) {
    if (cam.z > 0.16) for (const l of bk.values()) for (const m of l) mover(m, see);
    const q = Math.min(want, 1),
      need = [],
      old = [];
    for (const c of vis)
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
    for (const c of vis) {
      if (c.deep) continue;
      if (night < 1 && c.lay[1]) put2(c, 1);
      if (night > 0 && c.lay[2]) {
        X.globalAlpha = night;
        put2(c, 2);
        X.globalAlpha = 1;
      }
    }
  } else {
    if (night > 0.05) {
      X.globalCompositeOperation = 'lighter';
      X.globalAlpha = night;
      for (let s = d0; s <= d1; s += 1 + (s % 2 ? 0 : 1))
        if (s % 2 === 0)
          for (let e = e0; e <= e1; e++) {
            if ((s + e) & 1) continue;
            const x = (s + e) / 2,
              y = (s - e) / 2;
            if (!inn(x, y) || !S.road[id(x, y)]) continue;
            const [a, b] = scr(x + 0.5, y + 0.5);
            X.drawImage(glow, a - 26, b - 15, 52, 30);
          }
      X.globalAlpha = 1;
      X.globalCompositeOperation = 'source-over';
    }
    for (let s = d0; s <= d1; s++) {
      for (let e = e0 + ((e0 + s) & 1); e <= e1; e += 2) {
        const x = (s + e) / 2,
          y = (s - e) / 2;
        if (!inn(x, y)) continue;
        const i = id(x, y),
          t = S.type[i];
        if (!t && !hill[i] && (!forest[i] || S.cut[i]) && !magD[i]) continue;
        const [sx, sy] = scr(x, y);
        if (magD[i]) {
          magPiece(X, i, night > 0.5);
          if (!t) continue;
        }
        if (hill[i]) {
          if (night < 1) drawHill(X, i, 0);
          if (night > 0) {
            X.globalAlpha = night;
            drawHill(X, i, 1);
            X.globalAlpha = 1;
          }
          continue;
        }
        const tall = S.lvl[i] > 2 && t < 3,
          p = (ms - bornT[i]) / (tall ? 2600 : 900);
        if (t && p < 1 && p >= 0 && !calm && !(t === MARK && S.vr[i] > 99)) {
          const q = bspr(i, night > 0.5, 1),
            z = 1 - (1 - p) ** 2,
            hh = (q.H + 42) * SP,
            cut = (hh - 30 * SP) * (1 - z);
          X.drawImage(q.c, 0, cut, q.c.width, hh - cut, sx - q.ox, sy - q.oy + cut / SP, q.c.width / SP, (hh - cut) / SP);
          if (tall) {
            const top = sy - q.H * 0.95;
            X.strokeStyle = '#ffb000';
            X.lineWidth = 1.6;
            X.beginPath();
            X.moveTo(sx + 17, sy + 14);
            X.lineTo(sx + 17, top);
            const a = Math.sin(ms / 700 + i) * 22;
            X.moveTo(sx + 17 - a * 0.35, top + 3);
            X.lineTo(sx + 17 + a, top + 3);
            X.moveTo(sx + 17 + a * 0.8, top + 3);
            X.lineTo(sx + 17 + a * 0.8, top + 16);
            X.stroke();
          }
          continue;
        }
        const D = night < 1 && thing(i, 0),
          n = night > 0 && thing(i, 1);
        if (D) blit(D, sx, sy, 1);
        if (n) blit(n, sx, sy, D ? night : 1);
        if (t === MARK) {
          const k = S.vr[i];
          spin(X, k, sx, sy, ms, i, night > 0.5);
          if (!calm && puffs.length < 260) {
            if (k === 14 && rnd() < 0.05) puffs.push({ x: sx - 9, y: sy - 32, l: 1.3 });
            else if (k === 38 && rnd() < 0.07) puffs.push({ x: sx + 23, y: sy - 42, l: 1.4 });
            else if (k === 46 && rnd() < 0.05) puffs.push({ x: sx + 3, y: sy - 53, l: 1.2, d: 1 });
          }
        }
        if (t === IND && S.vr[i] > 125) {
          X.fillStyle = '#2f5fa8';
          X.beginPath();
          X.arc(sx, sy + 19, 2.4, 0, 7);
          X.fill();
          X.fillStyle = '#fff';
          X.beginPath();
          X.arc(sx, sy + 19, 1, 0, 7);
          X.fill();
        }
        if (t === FARM && !calm && season !== 3 && S.vr[i] % 10 < 4 && hash(x, y, 63) < 0.09) {
          const ph = (ms / 5000 + hash(x, y, 64) * 7) % 2,
            u = 0.12 + 0.76 * (ph < 1 ? ph : 2 - ph),
            v = 0.3 + hash(x, y, 65) * 0.4;
          prism(x + u, y + v, 0.09, 0.05, 0.5, 4, '#d8352b', 0);
          prism(x + u - 0.03, y + v, 0.04, 0.045, 4, 6.5, '#f4f4ef', 0);
        }
        if (t === IND && S.lvl[i] === 2 && S.vr[i] % 3 === 0 && !calm && rnd() < 0.02 && puffs.length < 140) puffs.push({ x: sx, y: sy - 42, l: 1, k: rnd() });
      }
      const l = bk.get(s);
      if (l) for (const m of l) mover(m, see);
    }
  }
  for (const p of puffs) {
    X.globalAlpha = clamp(p.l * 0.4, 0, 0.5);
    X.fillStyle = p.c || (p.d ? '#3d3d42' : night > 0.5 ? '#8087a5' : '#f3f3f0');
    X.beginPath();
    X.arc(p.x + (1 - p.l) * 26, p.y - (1 - p.l) * 34, Math.max(0.5, 3.5 + (1 - p.l) * 8), 0, 7);
    X.fill();
  }
  if (!calm) {
    X.globalAlpha = 0.09 * (1 - night);
    X.fillStyle = '#0a2a40';
    for (let k = 0; k < 28; k++) {
      const x = ((hash(k, 5, 3) * 17000 + ms * 0.012) % 17000) - 8500,
        y = hash(k, 6, 3) * N * 24;
      X.beginPath();
      for (let j = 0; j < 4; j++) X.ellipse(x + j * 62, y + (j % 2) * 18, 90, 38, 0, 0, 7);
      X.fill();
    }
  }
  X.globalAlpha = 1;
  /* the region dissolves into mist at its edges */
  X.transform(HW, HH, -HW, HH, 0, 0);
  const m0 = `rgba(${mist},0)`,
    m1 = `rgb(${mist})`,
    G = [
      [0, 9, 0, 0],
      [N, N - 9, 0, 0],
      [0, 0, 0, 9],
      [0, 0, N, N - 9]
    ];
  for (let k = 0; k < 4; k++) {
    const [a, b, c, d] = G[k],
      g = X.createLinearGradient(a, c, b, d);
    g.addColorStop(0, m1);
    g.addColorStop(0.12, m1);
    g.addColorStop(1, m0);
    X.fillStyle = g;
    k === 0
      ? X.fillRect(-26, -26, 35, N + 52)
      : k === 1
        ? X.fillRect(N - 9, -26, 35, N + 52)
        : k === 2
          ? X.fillRect(-26, -26, N + 52, 35)
          : X.fillRect(-26, N - 9, N + 52, 35);
  }
  cam0();
  for (const p of sparks) {
    X.globalAlpha = clamp(p.l, 0, 1);
    X.fillStyle = p.c;
    X.beginPath();
    X.arc(p.x, p.y, 1.7, 0, 7);
    X.fill();
  }
  X.globalAlpha = 1;
  effects(ms, see);
  if (night < 0.6)
    for (const b of balloons) {
      const [x, y] = scr(b.x, b.y),
        z = y - b.z - Math.sin(ms / 2600 + b.c) * 7,
        g = { c: X, n: 0 };
      X.globalAlpha = 1 - night / 0.6;
      X.fillStyle = '#0a2a4022';
      X.beginPath();
      X.ellipse(x, y, 12, 5, 0, 0, 7);
      X.fill();
      X.fillStyle = PAINT[b.c];
      X.beginPath();
      X.arc(x, z, 15, Math.PI * 0.9, Math.PI * 0.1);
      X.quadraticCurveTo(x + 11, z + 13, x + 3, z + 20);
      X.lineTo(x - 3, z + 20);
      X.quadraticCurveTo(x - 11, z + 13, x - 14.3, z + 4);
      X.fill();
      X.fillStyle = '#ffffffb0';
      X.beginPath();
      X.ellipse(x, z, 5, 15, 0, Math.PI, 0);
      X.quadraticCurveTo(x + 4, z + 13, x + 1, z + 20);
      X.lineTo(x - 1, z + 20);
      X.quadraticCurveTo(x - 4, z + 13, x - 5, z);
      X.fill();
      X.fillStyle = '#7a5236';
      X.fillRect(x - 3, z + 24, 6, 5);
      X.globalAlpha = 1;
    }
  if (plane) jet(plane.x, plane.y, 260, 0, 1);
  if (sel >= 0) {
    const x = sel % N,
      y = (sel / N) | 0;
    X.beginPath();
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    ].forEach(([a, b], k) => {
      const [p, q] = scr(x + a, y + b);
      k ? X.lineTo(p, q) : X.moveTo(p, q);
    });
    X.closePath();
    X.lineWidth = 2.5 / Math.sqrt(cam.z);
    X.strokeStyle = '#ffd21f';
    X.stroke();
  }
  X.setTransform(dpr, 0, 0, dpr, 0, 0);
  X.textAlign = 'center';
  X.font = '800 14px Overpass,"Trebuchet MS",sans-serif';
  const used = [];
  for (const c of [...S.cen, ...S.zones]) {
    const [a, b] = scr(c.x + 0.5, c.y + 0.5),
      x = (a - cam.x) * cam.z + W / 2,
      y = (b - cam.y) * cam.z + H / 2 - (16 + S.pop ** 0.4 * 0.35) * cam.z,
      w = X.measureText(c.n).width / 2 + 6;
    if (x < -90 || x > W + 90 || y < 0 || y > H || used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 20)) continue;
    used.push([x, y, w]);
    X.fillStyle = c.r ? '#5b3f7ae6' : '#14201bd9';
    X.beginPath();
    X.roundRect(x - w, y - 14, w * 2, 20, 5);
    X.fill();
    X.fillStyle = '#fff';
    X.fillText(c.n, x, y + 1);
  }
  overlay(ms);
  first = false;
  if (++frameN % 90 === 0) {
    for (const c of chunks) if (ms - c.seen > 4000) drop(c);
    if (!far)
      for (const c of vis)
        for (const j of [1, 2])
          if (c.lay[j] && c.lay[j].q > 0.6 && ms - c.lay[j].t > 5000) {
            c.lay[j].c.width = 0;
            c.lay[j] = 0;
          }
    if (sprites.size > 900) for (const k of sprites.keys()) if (!k.endsWith(season)) sprites.delete(k);
  }
}
let first = true;
let dusk = 0,
  uiT = 0,
  saveT = 0;
function setLight() {
  const c = clock;
  if (sky === 1) {
    night = 0;
    dusk = 0;
  } else if (sky === 2) {
    night = 1;
    dusk = 0;
  } else {
    night = ss(0.52, 0.62, c) * (1 - ss(0.9, 0.98, c));
    dusk = Math.max(0, 1 - Math.abs(c - 0.54) / 0.09, 1 - Math.abs(c - 0.96) / 0.05);
  }
}
function frame(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000 || 0);
  last = ms;
  now = ms;
  if (!document.querySelector('dialog[open]')) {
    acc += dt * speed * 4;
    let k = 0;
    while (acc >= 1 && k < 3) {
      tick();
      acc--;
      k++;
    }
    if (acc > 3) acc = 0;
    if (speed) happen(dt);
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
    if (sel >= 0) inspect(sel);
  }
  if (ms - saveT > 20000) {
    saveT = ms;
    save();
  }
  requestAnimationFrame(frame);
}
