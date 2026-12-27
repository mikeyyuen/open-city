/* Passing events and their effects. */
/* ---------- events ---------- */
let fires = [],
  whales = [],
  fests = [],
  stars = 0,
  ufo = null,
  evT = 22;
const FEST = ['lantern festival', 'harvest fair', 'midsummer night', 'founders day', 'river carnival', 'music week'];
const district = (x, y) => nearest(x, y)[0].n,
  sample = f => {
    for (let k = 0; k < 500; k++) {
      const i = (rnd() * A) | 0;
      if (f(i)) return i;
    }
    return -1;
  };
function burst(x, y) {
  const col = pickc();
  for (let j = 0; j < 34; j++) {
    const a = rnd() * 6.28,
      v = 20 + rnd() * 42;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.4, c: col });
  }
}
function party() {
  if (!calm && !booting) fests.push({ x: S.cen[0].x, y: S.cen[0].y, t: 4 });
}
function happening(r = rnd()) {
  const c = S.cen[(rnd() * S.cen.length) | 0],
    at = i => [i % N, (i / N) | 0];
  if (r < 0.2) {
    const i = sample(i => S.type[i] && S.type[i] < 4 && S.lvl[i] < 5 && val[i] > 0.2);
    if (i < 0) return;
    fires.push({ i, t: 16, h: HT(S.type[i], S.lvl[i], 0) * 0.55 });
    say('Fire breaks out at a ' + NAMES[S.type[i]][S.lvl[i]][S.vr[i] % 3].toLowerCase() + ' in ' + district(...at(i)) + '.', ...at(i));
  } else if (r < 0.36) {
    fests.push({ x: c.x, y: c.y, t: 12 });
    say('Fireworks over ' + c.n + ' for the ' + FEST[(rnd() * 6) | 0] + '.', c.x, c.y);
  } else if (r < 0.5) {
    if (S.era < 4) return;
    for (let k = 0; k < 5; k++)
      flyers.push({ x: c.x - 46 - Math.abs(k - 2) * 1.6, y: c.y + (k - 2) * 1.5, tx: c.x + 60, ty: c.y + (k - 2) * 1.5, k: 3, z: 210, v: 15, c: k });
    say('A display team streaks over ' + c.n + '.', c.x, c.y);
  } else if (r < 0.62) {
    const i = sample(i => wd[i] > 4 && !S.road[i] && !rail[i] && nearest(...at(i))[1] < 40);
    if (i < 0) return;
    whales.push({ x: (i % N) + 0.5, y: ((i / N) | 0) + 0.5, t: 14 });
    say('A whale surfaces off ' + district(...at(i)) + '.', ...at(i));
  } else if (r < 0.74) {
    const i = sample(i => wd[i] > 3 && !S.road[i] && nearest(...at(i))[1] < 30);
    if (i < 0) return;
    let n = 0;
    for (let k = 0; k < 80 && n < 14; k++) {
      const x = (i % N) + ((rnd() * 9 - 4) | 0),
        y = ((i / N) | 0) + ((rnd() * 9 - 4) | 0);
      if (isSea(x, y)) {
        boats.push({ x, y, d: (rnd() * 4) | 0, p: 0, v: 0.5 + rnd() * 0.3, st: 0.9, o: 0, c: CARC[(rnd() * 6) | 0], life: 70 });
        n++;
      }
    }
    say('Sails fill the water for the ' + district(...at(i)) + ' regatta.', ...at(i));
  } else if (r < 0.86) {
    for (let k = 0; k < 12; k++)
      balloons.push({ x: c.x - 18 + rnd() * 14, y: c.y - 8 + rnd() * 16, z: 40 + rnd() * 200, c: (rnd() * 6) | 0, v: 0.5 + rnd() * 0.5 });
    say('Balloons rise over ' + c.n + ' for the fiesta.', c.x, c.y);
  } else if (night < 0.6) return;
  else if (r < 0.94) {
    stars = 9;
    say('Shooting stars cross the sky over ' + S.name + '.');
  } else {
    const i = sample(i => S.type[i] === FARM);
    if (i < 0) return;
    ufo = { x: (i % N) + 0.5, y: ((i / N) | 0) + 0.5, t: 13 };
    say('Farmers near ' + district(...at(i)) + ' report strange lights.', ...at(i));
  }
}
function happen(dt) {
  if (!calm && S.pop > 300 && (evT -= dt * Math.min(speed, 4)) <= 0) {
    evT = 22 + rnd() * 26;
    happening();
  }
  for (const f of fires) {
    f.t -= dt;
    if (rnd() < dt * 10 && puffs.length < 240) {
      const [x, y] = scr((f.i % N) + 0.5, ((f.i / N) | 0) + 0.5);
      puffs.push({ x: x + rnd() * 14 - 7, y: y - f.h, l: 1.4, d: 1 });
    }
    if (f.t <= 0 && S.type[f.i]) {
      S.type[f.i] = S.lvl[f.i] = 0;
      dirty(f.i % N, (f.i / N) | 0, 0);
    }
  }
  fires = fires.filter(f => f.t > 0 && S.type[f.i]);
  for (const w of whales) w.t -= dt;
  whales = whales.filter(w => w.t > 0);
  for (const f of fests) {
    f.t -= dt;
    if (rnd() < dt * 2.4) burst(...scr(f.x + rnd() * 9 - 4.5, f.y + rnd() * 9 - 4.5, 110 + rnd() * 80));
  }
  fests = fests.filter(f => f.t > 0);
  stars = Math.max(0, stars - dt);
  if (ufo && (ufo.t -= dt) <= 0) ufo = null;
  if (S.pads.length && !calm && (rkT -= dt * Math.min(speed, 4)) <= 0) {
    rkT = 28 + rnd() * 36;
    const ps = S.pads.filter(i => S.type[i] === MARK && S.vr[i] === 27 && !rockets.some(q => q.i === i));
    if (ps.length) {
      const i = ps[(rnd() * ps.length) | 0];
      rockets.push({ i, t: 0, z: 0, fl: 0, big: S.era >= 6 && rnd() < 0.5 });
      if (rnd() < 0.3) say('Countdown begins at the launch pad.', i % N, (i / N) | 0);
    }
  }
  for (const q of rockets) {
    q.t += dt;
    const [x, y] = scr((q.i % N) + 0.5, ((q.i / N) | 0) + 0.5);
    if (q.land) {
      q.z = q.t < 9 ? 1500 * (1 - q.t / 9) ** 2 : 0;
      q.fl = q.t < 9 && q.t > 4 ? 1 : 0;
      if (q.fl && q.z < 200 && puffs.length < 260) puffs.push({ x: x - 10 + rnd() * 20, y: y + rnd() * 6, l: 1.2 });
      if (q.t > 16) q.dead = 1;
    } else {
      q.z = q.t > 7 ? 9 * (q.t - 7) ** 2.3 : 0;
      q.fl = q.t > 6 ? (q.t > 7 ? 1 : 0.01) : 0;
      if (q.t > 6 && q.z < 700 && puffs.length < 260) for (let k = 0; k < 2; k++) puffs.push({ x: x - 14 + rnd() * 24, y: y - q.z + 4 + rnd() * 8, l: 1.5 });
      if (q.t > 7 && !q.go) {
        q.go = 1;
        if (rnd() < 0.3)
          say(
            q.star ? '' : q.big ? 'A starliner thunders off the pad, bound for orbit.' : 'Lift-off: a rocket climbs away from the launch pad.',
            q.i % N,
            (q.i / N) | 0
          );
      }
      if (q.z > 1900) {
        if (S.lz != null && S.type[S.lz] === MARK && !rockets.some(o => o.land)) {
          q.land = 1;
          q.t = 0;
          q.i = S.lz;
          q.big = 0;
        } else q.dead = 1;
      }
    }
  }
  rockets = rockets.filter(q => !q.dead);
}
function effects(ms, see) {
  for (const f of fires) {
    const [x, y] = scr((f.i % N) + 0.5, ((f.i / N) | 0) + 0.5);
    if (!see(x, y, 300)) continue;
    if (night > 0.2) {
      X.globalAlpha = night;
      X.drawImage(glow, x - 50, y - f.h - 30, 100, 60 + f.h);
      X.globalAlpha = 1;
    }
    for (let j = 0; j < 6; j++) {
      const a = ms / 110 + j * 2.1 + f.i,
        fx = x + Math.sin(j * 2.4 + f.i) * 11,
        fy = y - f.h * (0.2 + (0.8 * ((j * 37) % 6)) / 6),
        s = 5 + 3 * Math.sin(a) + (j % 2) * 2;
      X.fillStyle = j % 2 ? '#ffd21f' : '#ff6a1a';
      X.beginPath();
      X.moveTo(fx - s * 0.6, fy);
      X.quadraticCurveTo(fx - s * 0.2, fy - s * 1.2, fx + Math.sin(a * 1.3) * 2, fy - s * 2.2);
      X.quadraticCurveTo(fx + s * 0.5, fy - s, fx + s * 0.6, fy);
      X.fill();
    }
  }
  for (const w of whales) {
    const [x, y] = scr(w.x, w.y);
    if (!see(x, y, 20)) continue;
    const p = 1 - w.t / 14,
      up = Math.sin(Math.min(1, p * 1.4) * Math.PI),
      col = night > 0.5 ? '#1d2a44' : '#33475b';
    X.fillStyle = 'rgba(255,255,255,.35)';
    X.beginPath();
    X.ellipse(x, y + 1, 17, 5, 0, 0, 7);
    X.fill();
    if (p < 0.72) {
      X.fillStyle = col;
      X.beginPath();
      X.ellipse(x, y, 15, 7 * up, 0, Math.PI, 0);
      X.fill();
      if (p > 0.15 && p < 0.42) {
        X.strokeStyle = 'rgba(255,255,255,.85)';
        X.lineWidth = 1.3;
        X.beginPath();
        for (const d of [-4, 0, 4]) {
          X.moveTo(x - 6, y - 6 * up);
          X.quadraticCurveTo(x - 6 + d * 0.4, y - 17, x - 6 + d, y - 13 - Math.abs(d));
        }
        X.stroke();
      }
    } else {
      const h = 13 * Math.sin(((p - 0.72) / 0.28) * Math.PI);
      X.fillStyle = col;
      X.beginPath();
      X.moveTo(x - 2, y);
      X.lineTo(x - 1, y - h);
      X.lineTo(x - 8, y - h - 5);
      X.lineTo(x, y - h - 2);
      X.lineTo(x + 8, y - h - 5);
      X.lineTo(x + 1, y - h);
      X.lineTo(x + 2, y);
      X.fill();
    }
  }
  if (ufo) {
    const [x, y] = scr(ufo.x, ufo.y),
      hz = y - 70 + Math.sin(ms / 500) * 3;
    X.globalAlpha = clamp(Math.min(ufo.t, 13 - ufo.t), 0, 1);
    const g = X.createLinearGradient(0, hz, 0, y);
    g.addColorStop(0, 'rgba(170,255,200,.55)');
    g.addColorStop(1, 'rgba(170,255,200,0)');
    X.fillStyle = g;
    X.beginPath();
    X.moveTo(x - 5, hz);
    X.lineTo(x + 5, hz);
    X.lineTo(x + 16, y + 4);
    X.lineTo(x - 16, y + 4);
    X.fill();
    X.fillStyle = '#aab4c8';
    X.beginPath();
    X.ellipse(x, hz, 15, 4.5, 0, 0, 7);
    X.fill();
    X.fillStyle = '#d8f6e6';
    X.beginPath();
    X.ellipse(x, hz - 2.5, 6, 4, 0, Math.PI, 0);
    X.fill();
    for (let k = 0; k < 5; k++) {
      X.fillStyle = (k + ((ms / 200) | 0)) % 2 ? '#ffe28a' : '#7fe3ff';
      X.beginPath();
      X.arc(x - 10 + k * 5, hz + 1, 1.1, 0, 7);
      X.fill();
    }
    X.globalAlpha = 1;
  }
  for (const q of rockets) {
    const [x, y] = scr((q.i % N) + (q.land ? 0.5 : 0.42), ((q.i / N) | 0) + 0.5);
    rkt(x, y - 6 - q.z, q.fl, q.land ? 0.8 : q.big ? 1.5 : 1, night > 0.5);
  }
  jets.forEach((J, k) => {
    if (J && J.a && J.a.z >= 1 && S.airs[k]) {
      const [a, b] = jp(S.airs[k], J.a);
      jet(a, b, J.a.z, S.airs[k].ax, 0.75);
    }
  });
  if (cam.z > 0.45 && S.wires.length) {
    X.strokeStyle = night > 0.5 ? '#8c93b5' : '#59656b';
    X.lineWidth = 0.7;
    X.beginPath();
    for (const [a, b] of S.wires) {
      if (S.vr[b] !== 40 || S.type[b] !== MARK) continue;
      const [x0, y0] = scr((a % N) + 0.5, ((a / N) | 0) + 0.5, S.vr[a] === 40 ? 34 : 20),
        [x1, y1] = scr((b % N) + 0.5, ((b / N) | 0) + 0.5, 34);
      if (!see(x0, y0, 0) && !see(x1, y1, 0)) continue;
      X.moveTo(x0, y0);
      X.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 7, x1, y1);
    }
    X.stroke();
  }
  if (S.el != null && S.type[S.el] === MARK) {
    const [x, y] = scr(S.el % N, (S.el / N) | 0);
    X.strokeStyle = night > 0.5 ? '#bff6ff' : '#f4f6f5';
    X.lineWidth = 1.6;
    X.beginPath();
    X.moveTo(x, y - 34);
    X.lineTo(x, y - 7000);
    X.stroke();
    for (let k = 0; k < 3; k++) {
      X.fillStyle = k % 2 ? '#ffd21f' : '#e0483a';
      X.fillRect(x - 3, y - 34 - ((ms / 30 + k * 2300) % 7000), 6, 9);
    }
  }
  for (const f of flyers) {
    const [x, y] = scr(f.x, f.y);
    if (!see(x, y, 260) || f.fx == null) continue;
    const z = y - f.z,
      ux = (f.fx - f.fy) * HW,
      uy = (f.fx + f.fy) * HH,
      d = Math.hypot(ux, uy) || 1,
      ex = ux / d,
      ey = uy / d,
      n = night > 0.5;
    if (f.k === 2) {
      X.fillStyle = '#0a2a4026';
      X.beginPath();
      X.ellipse(x, y, 24, 8, 0, 0, 7);
      X.fill();
      X.fillStyle = n ? '#8c93b5' : '#e9eef0';
      X.beginPath();
      X.ellipse(x, z, 30, 10, Math.atan2(ey, ex) * 0.4, 0, 7);
      X.fill();
      X.fillStyle = PAINT[f.c];
      X.beginPath();
      X.ellipse(x, z + 1, 30, 3, Math.atan2(ey, ex) * 0.4, 0, 7);
      X.fill();
      X.fillStyle = '#39434a';
      X.fillRect(x - 5, z + 9, 10, 3.5);
    } else if (f.k === 0) {
      X.fillStyle = '#0a2a4026';
      X.beginPath();
      X.ellipse(x, y, 6, 2.4, 0, 0, 7);
      X.fill();
      X.fillStyle = f.c % 2 ? '#e0483a' : '#f4f4ef';
      X.beginPath();
      X.ellipse(x, z, 5.5, 3, 0, 0, 7);
      X.fill();
      X.strokeStyle = '#39434a';
      X.lineWidth = 1;
      X.beginPath();
      X.moveTo(x - ex * 4, z - ey * 4);
      X.lineTo(x - ex * 11, z - ey * 11 - 1);
      const a = ms / 40;
      X.moveTo(x - Math.cos(a) * 9, z - 4 - Math.sin(a) * 2.5);
      X.lineTo(x + Math.cos(a) * 9, z - 4 + Math.sin(a) * 2.5);
      X.stroke();
    } else if (f.k === 3) jet(f.x, f.y, f.z, 0, 0.45);
    else if (cam.z > 0.5) {
      X.strokeStyle = n ? 'rgba(127,227,255,.6)' : 'rgba(255,255,255,.55)';
      X.lineWidth = 1.2;
      X.beginPath();
      X.moveTo(x, z);
      X.lineTo(x - ex * 12, z - ey * 12);
      X.stroke();
      X.fillStyle = n ? '#bff6ff' : ['#f4f6f5', '#ffd21f', '#e0483a'][f.c % 3];
      X.beginPath();
      X.ellipse(x, z, 3.2, 1.8, 0, 0, 7);
      X.fill();
    }
  }
}
function overlay(ms) {
  if (S.era >= 5 && night > 0.5) {
    X.fillStyle = '#fff';
    for (let k = 0; k < 2; k++) {
      const x = ((ms * 0.03 + k * W * 0.6) % (W + 40)) - 20;
      X.fillRect(x, H * (0.08 + k * 0.11) + x * 0.06, 1.6, 1.6);
    }
  }
  if (stars > 0 && night > 0.3) {
    X.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) {
      const q = ms / 900 + k * 0.37,
        p = q % 1,
        x = W * (0.25 + hash(k, q | 0, 91) * 0.8) - p * 150,
        y = H * 0.05 + hash(k, q | 0, 92) * H * 0.3 + p * 75,
        g = X.createLinearGradient(x, y, x + 46, y - 23);
      g.addColorStop(0, `rgba(255,255,255,${1 - p})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      X.strokeStyle = g;
      X.beginPath();
      X.moveTo(x, y);
      X.lineTo(x + 46, y - 23);
      X.stroke();
    }
  }
}
