/* Probes for visual glitches. This file is injected into the page by tests/run.js and shares the city's global
   scope, so it can grow a city, draw parts of a frame and read the canvas back. Each probe returns a list of
   findings: { probe, what, where?, at?: [tile x, tile y], n? }. An empty list means nothing was found. */
window.Probe = (() => {
  const MS = 1e6; /* a fixed clock for drawing, so animations stand still */
  const stubbed = [];
  /* swap global functions for the length of a probe; the scripts are ordinary ones, so their functions can be replaced */
  function stub(map) {
    const keep = {};
    for (const k in map) {
      keep[k] = window[k];
      window[k] = map[k];
    }
    stubbed.push(keep);
  }
  function unstub() {
    const keep = stubbed.pop();
    for (const k in keep) window[k] = keep[k];
  }
  const nothing = () => {};
  /* the paving of the airfields */
  const FLATS = new Set([20, 21, 22, 64, 65, 76]);
  const GROUND_ONLY = {
    drawWaves: nothing,
    drawLight: nothing,
    collectMovers: () => new Map(),
    drawFar: nothing,
    drawNear: nothing,
    drawPuffs: nothing,
    drawCloudShade: nothing,
    drawEdge: nothing,
    drawAir: nothing,
    drawSelection: nothing,
    drawSnow: nothing,
    drawLabels: nothing,
    overlay: nothing,
    tidy: nothing,
    /* parked cars are part of the ground picture, and would hide what the seam probes look at */
    parked: nothing
  };

  /* ---------- setting up ---------- */
  function grow(seed, land, years) {
    /* the page's own loop is stopped: every frame from here on is drawn by a probe */
    frame2 = nothing;
    autoQuality = false;
    start(null, seed, land);
    booting = true;
    for (let k = 0; k < years * 12; k++) tick();
    booting = false;
    /* through a save and back, as a returning visitor would see it */
    start(JSON.parse(JSON.stringify(pack())));
    look(1, 1);
    return { seed, land, years, pop: S.pop, era: S.era, year: year(), districts: S.cen.length, roads: roads.length };
  }
  /* sky: 1 day, 2 night; season: 0 spring .. 3 winter */
  function look(skyNo, seasonNo) {
    sky = skyNo;
    if (season !== seasonNo) {
      season = seasonNo;
      stale();
    }
    setLight();
  }
  function aim(wx, wy, z) {
    cam.x = wx;
    cam.y = wy;
    cam.z = z;
    cam.auto = false;
    cam.tour = null;
  }
  /* Draw until every ground layer in view is made at the scale the view wants, and every tile waiting to be
     repainted has been. Repainting is rationed by the clock, and without a graphics card every frame here runs
     late: so once it has been seen to make headway, the rest of the queue is worked off directly. */
  function settle() {
    let first = -1,
      waited = 0,
      stalled = false;
    for (let k = 0; k < 400; k++) {
      render(MS);
      let baking = 0,
        left = 0;
      for (const c of view.vis) {
        if (c.deep) continue;
        const l = c.lay[0];
        if (!l || l.q !== view.want || l.old) baking++;
        else left += c.todo.size;
      }
      if (!baking && !left) return !stalled;
      if (baking || !left) continue;
      if (first < 0) first = left;
      if (++waited < 3) continue;
      if (left >= first) stalled = true;
      for (const c of view.vis)
        if (!c.deep && c.lay[0] && !c.lay[0].old) {
          for (const i of c.todo) repaint(c, i);
          c.todo.clear();
        }
    }
    return false;
  }
  /* draw until the buildings in view have their pictures */
  function settleNear() {
    let same = 0,
      last = -1;
    for (let k = 0; k < 900 && same < 3; k++) {
      render(MS);
      const n = sprites.size;
      same = n === last && spent < 1 ? same + 1 : 0;
      last = n;
    }
  }
  const grab = () => X.getImageData(0, 0, cv.width, cv.height);
  /* tile coordinates to canvas pixels, for the camera as it stands */
  function px(u, v, z = 0) {
    const [sx, sy] = scr(u, v, z);
    return [Math.round((sx - cam.x) * view.v0 + cv.width / 2), Math.round((sy - cam.y) * view.v0 + cv.height / 2)];
  }
  const rgb = (img, x, y) => {
    const o = (y * img.width + x) * 4;
    return [img.data[o], img.data[o + 1], img.data[o + 2]];
  };
  const far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  const inside = (img, x, y, m = 3) => x >= m && y >= m && x < img.width - m && y < img.height - m;
  /* camera positions that between them cover every tile in the list, at one zoom */
  function viewsOver(tiles, z, most) {
    const vw = (W / z) * 0.9,
      vh = (H / z) * 0.88,
      seen = new Map();
    for (const i of tiles) {
      const [sx, sy] = scr((i % N) + 0.5, ((i / N) | 0) + 0.5),
        k = Math.floor(sx / vw) + ',' + Math.floor(sy / vh);
      seen.set(k, (seen.get(k) || 0) + 1);
    }
    let l = [...seen].map(([k, n]) => {
      const [a, b] = k.split(',').map(Number);
      return [(a + 0.5) * vw, (b + 0.5) * vh, n];
    });
    if (l.length > most) {
      /* an even spread, not just the busiest */
      const step = l.length / most;
      l = Array.from({ length: most }, (_, k) => l[Math.floor(k * step)]);
    }
    return l;
  }
  const visible = (u, v) => {
    const [sx, sy] = scr(u, v);
    return Math.abs(sx - cam.x) < W / cam.z / 2 - 30 && Math.abs(sy - cam.y) < H / cam.z / 2 - 30;
  };
  const district = (x, y) => (S.cen.length ? nearest(x, y)[0].n : '');
  /* keep the report readable: the first few of each kind, and a count */
  function gather(probe) {
    const kinds = new Map();
    return {
      add(what, at, extra) {
        let k = kinds.get(what);
        if (!k) kinds.set(what, (k = { probe, what, n: 0, at: [], ...extra }));
        k.n++;
        if (at && k.at.length < 6) k.at.push(at);
      },
      list: () => [...kinds.values()]
    };
  }

  /* ---------- 1. ground showing through a road ---------- */
  /* The ground is drawn with every tile's own ground swapped for one loud colour that no road has, and the roads
     laid on it as usual. Where one road tile meets the next the carriageway must cover the join: a pixel there
     with the loud colour in it is a gap. On a bridge the ground is water, which is the "water between the roads"
     glitch. Looked at fresh, and again after tiles have been repainted one at a time, as they are while the
     city grows. */
  function roadSeams(opt = {}) {
    const out = gather('roadSeams'),
      zooms = opt.zooms || [0.5, 1, 1.5, 2.2],
      most = opt.views || 12,
      real = paint;
    stub({
      ...GROUND_ONLY,
      paint(i, ctx, E = 0.02, part = 0) {
        if (part !== 2) {
          const x = i % N,
            y = (i / N) | 0,
            e = Math.min(E, 0.02),
            P = (u, v) => [(x + u - y - v) * HW, (x + u + y + v) * HH];
          ctx.fillStyle = '#ff00ff';
          ctx.beginPath();
          ctx.moveTo(...P(-e, -e));
          ctx.lineTo(...P(1 + E, -e));
          ctx.lineTo(...P(1 + E, 1 + E));
          ctx.lineTo(...P(-e, 1 + E));
          ctx.fill();
        }
        if (part !== 1) real(i, ctx, E, 2);
      }
    });
    try {
      stale();
      const pairs = [];
      for (const i of roads) {
        const x = i % N,
          y = (i / N) | 0;
        if (!S.road[i]) continue;
        if (x < N - 1 && S.road[i + 1]) pairs.push([i, 0]);
        if (y < N - 1 && S.road[i + N]) pairs.push([i, 1]);
      }
      for (const z of zooms)
        for (const pass of opt.edits === false ? [0] : [0, 1]) {
          for (const [wx, wy] of viewsOver(roads, z, most)) {
            aim(wx, wy, z);
            let done = settle();
            if (pass) {
              for (let k = 0; k < roads.length; k += 3)
                if (visible((roads[k] % N) + 0.5, ((roads[k] / N) | 0) + 0.5)) dirty(roads[k] % N, (roads[k] / N) | 0, 0);
              done = settle();
            }
            if (!done) {
              out.add('the ground never finished being drawn', null, { zoom: z });
              continue;
            }
            const img = grab();
            for (const [i, south] of pairs) {
              const x = i % N,
                y = (i / N) | 0;
              if (!visible(x + 1, y + 1)) continue;
              let worst = 0;
              for (const side of [0.36, 0.62])
                for (let t = 0.9; t <= 1.1001; t += 0.01) {
                  const [a, b] = south ? px(x + side, y + t) : px(x + t, y + side);
                  if (!inside(img, a, b)) continue;
                  const p = rgb(img, a, b);
                  worst = Math.max(worst, (Math.min(p[0], p[2]) - p[1]) / 255);
                }
              if (worst > 0.25) {
                const wet = water[i] || water[south ? i + N : i + 1],
                  edge = (south ? y + 1 : x + 1) % CS === 0;
                out.add(
                  (wet ? 'water' : 'ground') + ' shows through the road' + (edge ? ' where two ground chunks meet' : '') + (pass ? ', after a repaint' : ''),
                  [x, y],
                  {
                    zoom: z,
                    share: +worst.toFixed(2)
                  }
                );
              }
            }
          }
        }
    } finally {
      unstub();
      stale();
    }
    return out.list();
  }

  /* ---------- 2. the backdrop showing through the ground ---------- */
  /* Under the ground lies a backdrop the colour of deep sea, which should only ever be seen where there is deep
     sea. The ground is drawn twice, the second time over a backdrop of a loud colour: wherever the two pictures
     differ, the backdrop is showing. Over land and shallow water that is a seam: a sea-coloured hairline between
     tiles, or between the chunks the ground is drawn in. */
  function groundSeams(opt = {}) {
    const out = gather('groundSeams'),
      real = region,
      /* a tile well inside the drawn ground: it and all round it are on the map and not in a chunk skipped as open sea */
      solid = new Uint8Array(A);
    for (let y = 1; y < N - 1; y++)
      for (let x = 1; x < N - 1; x++) {
        let ok = 1;
        for (let b = -1; b < 2 && ok; b++) for (let a = -1; a < 2 && ok; a++) if (chunks.at_[(((y + b) / CS) | 0) * NC + (((x + a) / CS) | 0)].deep) ok = 0;
        solid[id(x, y)] = ok;
      }
    stub(GROUND_ONLY);
    try {
      const tiles = [];
      for (let i = 0; i < A; i++) if (solid[i] && nearest(i % N, (i / N) | 0)[1] < 40) tiles.push(i);
      for (const z of opt.zooms || [0.2, 0.33, 0.55, 0.8, 1, 1.37, 1.9, 2.6, 3.4])
        for (const [wx, wy] of viewsOver(tiles, z, opt.views || 3)) {
          aim(wx, wy, z);
          if (!settle()) {
            out.add('the ground never finished being drawn', null, { zoom: z });
            continue;
          }
          const a = grab().data;
          stub({
            region() {
              real();
              X.fillStyle = '#ff00ff';
            }
          });
          render(MS);
          unstub();
          const b = grab().data,
            bad = new Map();
          for (let y = 2, o = 0; y < cv.height - 2; y++)
            for (let x = 0, o = y * cv.width * 4; x < cv.width; x++, o += 4) {
              if (Math.abs(a[o] - b[o]) < 36) continue;
              const [u, v] = toWorld(x / dpr, y / dpr);
              if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1 || !solid[id(u | 0, v | 0)]) continue;
              const k = id(u | 0, v | 0);
              bad.set(k, (bad.get(k) || 0) + 1);
            }
          for (const [k, n] of bad) {
            if (n < 2) continue;
            const x = k % N,
              y = (k / N) | 0,
              edge = x % CS === 0 || y % CS === 0 || x % CS === CS - 1 || y % CS === CS - 1;
            out.add(
              'the sea-coloured backdrop shows through ' +
                (water[k] ? 'shallow water' : S.road[k] ? 'a road' : 'the ground') +
                (edge ? ', where two ground chunks meet' : ', between tiles'),
              [x, y],
              { zoom: z }
            );
          }
        }
    } finally {
      unstub();
      stale();
    }
    return out.list();
  }

  /* ---------- 3. parts of the map that are never drawn ---------- */
  /* Chunks of open sea are skipped when drawing. Nothing may stand in one. */
  function skippedChunks() {
    const out = gather('skippedChunks');
    for (const c of chunks) {
      if (!c.deep) continue;
      for (let y = 0; y < CS; y++)
        for (let x = 0; x < CS; x++) {
          const X1 = c.cx * CS + x,
            Y1 = c.cy * CS + y,
            i = id(X1, Y1);
          if (S.road[i]) out.add('a road in a chunk that is skipped as open sea', [X1, Y1]);
          else if (S.type[i]) out.add('a building (kind ' + S.vr[i] + ') in a chunk that is skipped as open sea', [X1, Y1]);
          else if (rail[i] || magD[i] || stn[i]) out.add('a railway in a chunk that is skipped as open sea', [X1, Y1]);
          else if (!water[i]) out.add('land in a chunk that is skipped as open sea', [X1, Y1]);
        }
    }
    return out.list();
  }

  /* ---------- 4. things drawn off the map ---------- */
  /* Beyond the map's edge there is only mist. Two ways of looking for anything else there.
     First the whole map is put in view and the city left to run for a few minutes, by day and then by night, and
     every couple of seconds the picture is searched for anything painted outside the map: an airliner coming in,
     a jet on its way to the airport, smoke, a cloud's shadow.
     Then each corner and edge is looked at close up, with balloons, blimps, helicopters, drones, display jets,
     fireworks and birds stood in rows across it and well beyond it, and only the air drawn.
     Rockets and the lift to orbit are meant to leave the map, and are left out. */
  function offTheMap(opt = {}) {
    const out = gather('offTheMap'),
      seconds = opt.seconds || 200,
      keepEra = S.era,
      keepEl = S.el,
      names = ['a helicopter', 'a drone', 'a blimp', 'a display jet'];
    /* the stray pixels of a picture: those that are not mist, and lie more than a few pixels outside the map */
    const strays = () => {
      const img = grab(),
        d = img.data,
        m = view.mist.split(',').map(Number),
        reach = 0.2 / view.v0;
      let n = 0,
        at = null;
      for (let y = 0, o = 0; y < img.height; y++)
        for (let x = 0; x < img.width; x++, o += 4) {
          if (Math.abs(d[o] - m[0]) + Math.abs(d[o + 1] - m[1]) + Math.abs(d[o + 2] - m[2]) < 24) continue;
          const [u, v] = toWorld(x / dpr, y / dpr);
          if (Math.min(u, v, N - u, N - v) > -reach) continue;
          n++;
          at = [x, y];
        }
      return [n, at];
    };
    /* which flying thing has its picture nearest a pixel */
    const nearestThing = ([hx, hy]) => {
      const all = [
        ...balloons.map(b => ['a balloon', b.x, b.y, b.z]),
        ...flyers.map(q => [names[q.k] || 'a flyer', q.x, q.y, q.z]),
        ...(plane ? [['an airliner', plane.x, plane.y, 260]] : []),
        ...strips()
          .map((P, k) => jets[k] && jets[k].a && ['a jet using the airport', ...jp(P, jets[k].a), jets[k].a.z])
          .filter(Boolean),
        ...(vessel && vessel.a != null ? [['a starship', vessel.a, vessel.b, vessel.z]] : []),
        ...(ufo ? [['a flying saucer', ufo.x, ufo.y, 70]] : [])
      ];
      let name = 'something',
        best = 50;
      for (const [n, u, v, h] of all) {
        const [a, b] = px(u, v, h),
          [a0, b0] = px(u, v),
          e = Math.min(Math.hypot(a - hx, b - hy), Math.hypot(a0 - hx, b0 - hy));
        if (e < best) {
          best = e;
          name = n;
        }
      }
      return name;
    };
    const tile = ([hx, hy]) => toWorld(hx / dpr, hy / dpr).map(Math.round);
    const glass = { drawSnow: nothing, drawLabels: nothing, overlay: nothing, tidy: nothing, drawSelection: nothing };
    stub(glass);
    try {
      S.el = null;
      look(1, 1);
      aim(0, N * HH, Math.min(W / (N * 48), H / (N * 24)) * 0.86);
      balloons = [];
      flyers = [];
      plane = null;
      const dt = 1 / 20,
        frames = seconds / dt;
      for (let f = 0; f < frames; f++) {
        if (f === Math.floor(frames * 0.65)) look(2, 1);
        /* every kind of flyer gets its turn: blimps and biplanes in the early years, drones later */
        S.era = f < frames * 0.4 ? Math.min(keepEra, 5) : keepEra;
        movers(dt);
        happen(dt);
        rockets.length = 0;
        /* a starship every so often, whether or not the city has got that far */
        if (f % 1700 === 200) vessel = { x: [30.5, N - 30.5][(f / 1700) & 1], y: N / 2 + 0.5, ax: (f / 3400) & 1, t: 0 };
        if (f % 600 === 300 && S.cen.length) {
          /* a balloon fiesta over each district in turn, as events.js holds them */
          const c = S.cen[((f / 600) | 0) % S.cen.length];
          for (let k = 0; k < 12; k++)
            balloons.push({ x: c.x - 18 + rnd() * 14, y: c.y - 8 + rnd() * 16, z: 40 + rnd() * 200, c: (rnd() * 6) | 0, v: 0.5 + rnd() * 0.5 });
        }
        if (f % 40) continue;
        render(MS + f * dt * 1000);
        const [n, at] = strays();
        if (n) out.add(nearestThing(at) + ' is drawn outside the map' + (sky === 2 ? ', at night' : ''), tile(at));
      }
      /* close up, with the air full */
      unstub();
      /* there is only ever one airliner, so to see many places at once it is drawn once for each */
      const air = window.drawAir;
      let shots = [];
      stub({
        ...GROUND_ONLY,
        drawGround: nothing,
        parked: window.parked,
        drawAir(ms) {
          if (!shots.length) return air(ms);
          for (const p of shots) {
            plane = p;
            air(ms);
          }
        }
      });
      S.era = keepEra;
      look(1, 1);
      const z = 0.7,
        spots = [
          [0, 0],
          [N, 0],
          [0, N],
          [N, N],
          [N / 2, 0],
          [0, N / 2],
          [N, N / 2],
          [N / 2, N]
        ];
      for (const [cu, cv2] of spots)
        for (const what of ['balloons', 'flyers', 'airliners', 'fireworks', 'birds']) {
          aim(...scr(cu, cv2), z);
          balloons = [];
          flyers = [];
          sparks = [];
          flocks = [];
          plane = null;
          ufo = null;
          /* rows of them, on the ground and at every height, across everything in view */
          const r = 70,
            grid = [];
          for (let u = cu - r; u <= cu + r; u += 3.5) for (let v = cv2 - r; v <= cv2 + r; v += 3.5) grid.push([u, v, grid.length]);
          shots = [];
          if (what === 'balloons') balloons = grid.map(([u, v, k]) => ({ x: u, y: v, z: 40 + (k % 5) * 55, c: k % 6, v: 1, t: 9 }));
          else if (what === 'flyers')
            flyers = grid.map(([u, v, k]) => ({
              x: u,
              y: v,
              tx: u + 9,
              ty: v + 2,
              fx: 0.97,
              fy: 0.22,
              k: k % 4,
              z: [70, 30, 180, 210][k % 4],
              v: 1,
              c: k % 5
            }));
          else if (what === 'fireworks')
            sparks = grid.map(([u, v, k]) => ({ x: (u - v) * HW, y: (u + v) * HH - 60 - (k % 4) * 30, vx: 0, vy: 0, l: 1, c: '#ffd21f' }));
          else if (what === 'birds')
            flocks = grid.filter(q => q[2] % 3 === 0).map(([u, v, k]) => ({ x: (u - v) * HW, y: (u + v) * HH, d: k % 2 ? 1 : -1, v: 40, n: 7, w: 0, s: k }));
          else for (const [u, v, k] of grid) if (k % 2 === 0) shots.push({ x: u, y: v });
          render(MS);
          const [n, at] = strays();
          if (n) {
            const name = { balloons: 'a balloon', flyers: nearestThing(at), airliners: 'an airliner', fireworks: 'a firework', birds: 'a flock of birds' }[
              what
            ];
            out.add(name + ' is drawn outside the map', tile(at));
          }
        }
    } finally {
      S.era = keepEra;
      S.el = keepEl;
      balloons = [];
      flyers = [];
      sparks = [];
      flocks = [];
      plane = null;
      unstub();
      look(1, 1);
    }
    return out.list();
  }

  /* ---------- aircraft with the ground painted over them ---------- */
  /* Each plane on a runway, and the starship on its field, is swapped for a loud flat strip as long as it is. With
     everything that stands taken away, nothing may cover any of the strip, wherever between two tiles it is. */
  function onTheGround() {
    const out = gather('onTheGround'),
      was = [jets, vessel],
      loud = (a, b, ax, r) => {
        const P = (u, v) => (ax ? scr(a + v, b + u) : scr(a + u, b + v));
        X.globalAlpha = 1;
        X.fillStyle = '#ff00ff';
        X.beginPath();
        X.moveTo(...P(-r, -0.2));
        X.lineTo(...P(r, -0.2));
        X.lineTo(...P(r, 0.2));
        X.lineTo(...P(-r, 0.2));
        X.fill();
      },
      over = { ...GROUND_ONLY },
      real = thing,
      covered = (a, b, ax, r, what, z) => {
        const d = X.getImageData(0, 0, cv.width, cv.height).data;
        for (let u = -r + 0.1; u < r - 0.05; u += 0.1) {
          const [x, y] = ax ? px(a, b + u) : px(a + u, b),
            o = (y * cv.width + x) * 4;
          if (d[o] > 200 && d[o + 1] < 60 && d[o + 2] > 200) continue;
          return out.add('the ground painted over ' + what, [a | 0, b | 0], { zoom: z, from: u.toFixed(1) });
        }
      };
    for (const k of ['drawFar', 'drawNear', 'collectMovers']) delete over[k];
    over.thing = (i, n, f) => (S.type[i] === MARK && FLATS.has(S.vr[i]) ? real(i, n, f) : null);
    over.jet = (a, b, z, ax) => loud(a, b, ax, 0.7);
    over.drawVessel = v => loud(v.a, v.b, v.ax, 2.2);
    stub(over);
    try {
      look(1, 1);
      cars.length = 0;
      for (const z of [0.7, 2]) {
        strips().forEach((P, k) => {
          for (const s of [3, 3.3, 3.6, 3.95]) {
            vessel = null;
            jets = [];
            jets[k] = { t: 9, v: 0, a: { s, z: 0, v: 0, age: 9, land: 0 } };
            const [a, b] = jp(P, jets[k].a);
            aim(...scr(a, b), z);
            settle();
            for (let q = 0; q < 12; q++) render(MS);
            covered(a, b, P.ax, 0.7, 'a plane on the runway', z);
          }
        });
        for (const [x, y] of fields5()) {
          jets = [];
          vessel = { x: x + 0.5, y: y + 0.5, a: x + 0.5, b: y + 0.5, ax: 0, t: 19, z: 0, f: 1, legs: 1 };
          aim(...scr(x, y), z);
          settle();
          for (let q = 0; q < 12; q++) render(MS);
          covered(x + 0.5, y + 0.5, 0, 2.2, 'the starship on its field', z);
        }
      }
    } finally {
      unstub();
      [jets, vessel] = was;
      stale();
    }
    return out.list();
  }

  /* ---------- overlays ---------- */
  /* Every overlay, by both ways of drawing it, must colour each tile as its figures say and leave the space beyond
     the map alone; and its strip must not lie over the other controls. */
  function overlays() {
    const out = gather('overlays'),
      was = lens,
      dot = (x, y) => {
        const [a, b] = px(x + 0.5, y + 0.5);
        return a < 2 || b < 2 || a > cv.width - 3 || b > cv.height - 3 ? null : [...X.getImageData(a, b, 1, 1).data];
      },
      paint = z => {
        aim(0, N * HH, z);
        lensT = -1e9;
        render(MS);
        X.setTransform(1, 0, 0, 1, 0, 0);
        X.globalAlpha = 1;
        X.fillStyle = '#000';
        X.fillRect(0, 0, cv.width, cv.height);
        camera();
        drawLens(MS);
      },
      over = (c, s) => {
        const [r, g, b, a] = s.slice(5, -1).split(',').map(Number);
        return [r, g, b].map((q, k) => q * a + c[k] * (1 - a));
      };
    try {
      for (const [k] of LAYERS) {
        if (k === 'build') continue;
        setLens(k);
        /* the lines of the network are drawn over the colours, and would be taken for faults */
        const lines = S.mags;
        S.mags = [];
        for (const z of [0.2, 0.36, 1.3]) {
          paint(z);
          let seen = 0;
          for (let q = 0; q < 700 && seen < 160; q++) {
            const r = z > 1 ? 14 : N / 2,
              x = Math.floor(N / 2 - r + hash(q, 1, 5) * 2 * r),
              y = Math.floor(N / 2 - r + hash(q, 2, 5) * 2 * r),
              d = dot(x, y);
            if (!d) continue;
            seen++;
            const e = lensInk[lensAt[id(x, y)]],
              base = over([0, 0, 0], VEIL),
              want = e ? over(base, e) : base;
            /* from far off a pixel is wider than half a tile, so only tiles like their neighbours can be judged */
            if (DIR.some(([a, b]) => !inn(x + a, y + b) || lensAt[id(x + a, y + b)] !== lensAt[id(x, y)])) continue;
            if (want.some((w, j) => Math.abs(w - d[j]) > 12)) out.add('an overlay colours a tile wrongly', [x, y], { overlay: k, zoom: z });
          }
          const off = dot(-6, N / 2) || dot(N / 2, -6);
          if (off && off[0] + off[1] + off[2]) out.add('an overlay spills off the map', null, { overlay: k, zoom: z });
        }
        S.mags = lines;
        const box = $('lens').getBoundingClientRect();
        for (const o of ['sign', 'news', 'side', 'speeds']) {
          const r = $(o).getBoundingClientRect();
          if (r.width && r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top)
            out.add('the overlay strip lies over the ' + o, null, { overlay: k });
        }
        if (box.left < 0 || box.right > innerWidth + 1) out.add('the overlay strip runs off the screen', null, { overlay: k });
      }
    } finally {
      setLens(was);
      stale();
    }
    return out.list();
  }

  /* ---------- pictures stretched until they blur ---------- */
  /* Nearly everything is drawn once and then copied. A copy that lands on more pixels than it was made with is
     blurred, so every copy made for a frame is measured. Glows and cloud shadows are soft on purpose. */
  function blur(opt = {}) {
    const out = gather('blur'),
      real = X.drawImage,
      was = [cam.x, cam.y, cam.z, dpr, quality, autoQuality, W, H],
      c0 = S.cen[0] || { x: N / 2, y: N / 2 };
    let worst;
    X.drawImage = function (c, ...a) {
      if (c !== glow && c.width) {
        const [w, dw] = a.length > 4 ? [a[2], a[6]] : [c.width, a.length > 2 ? a[2] : c.width],
          k = (dw * Math.abs(X.getTransform().a)) / w;
        if (k > worst[0]) worst = [k, c];
      }
      return real.call(X, c, ...a);
    };
    try {
      autoQuality = false;
      /* a small window is enough, and a good deal quicker */
      W = 800;
      H = 500;
      for (const d of opt.dprs || [1, 2])
        for (const z of opt.zooms || [0.8, 1.05, 1.8, 2.5, 4]) {
          dpr = d;
          cv.width = W * d;
          cv.height = H * d;
          aim(...scr(c0.x, c0.y), z);
          /* on a fine screen, the closest views may be stretched a little: the pixels are too small for it to show */
          const most = d > 1 ? (z > 2 ? 2.05 : z > 1.2 ? 1.4 : 1.06) : 1.06;
          for (let k = 0; k < 20; k++) movers(1 / 20);
          /* new pictures are made a few to the frame; three findings are enough to stop waiting for more */
          for (let k = 0; k < (out.list().length && out.list()[0].n > 2 ? 1 : 200); k++) {
            worst = [0];
            render(1e6 + k * 16);
            if (worst[0] <= most) break;
          }
          if (worst[0] > most)
            out.add('a picture stretched to more than its own size', [c0.x, c0.y], {
              zoom: z,
              screen: d,
              times: worst[0].toFixed(2),
              of: worst[1].width + 'x' + worst[1].height
            });
        }
      /* a long run of slow frames must not take the canvas below the page's own pixels, and a quick one brings it back */
      autoQuality = true;
      quality = 1;
      size();
      const full = cv.width;
      for (let k = 0; k < 3000; k++) pace(0.05);
      if (cv.width < Math.floor(W)) out.add('the canvas is coarser than the page after slow frames', null, { canvas: cv.width, page: W });
      for (let k = 0; k < 20000; k++) pace(0.016);
      if (cv.width !== full) out.add('the canvas stays coarse once the frames are quick again', null, { canvas: cv.width, full });
    } finally {
      delete X.drawImage;
      [cam.x, cam.y, cam.z] = was;
      quality = was[4];
      autoQuality = was[5];
      size();
      /* back to pictures of the ordinary size, or the probes after this one draw everything large */
      for (const s of sprites.values()) s.c.width = 0;
      forgetSprites();
      sharpen(1);
      stale();
    }
    return out.list();
  }

  /* ---------- ships and aircraft with their near sides in front ---------- */
  /* Every face of a model gets a colour of its own and the model is drawn. Then, point by point, the face that
     should be seen there is worked out from the solid shape, whatever order the faces were painted in. */
  function models(opt = {}) {
    const out = gather('models'),
      LOOKS = { airliner: [0, 7], rocket: [0, 1, 2], ship: [0, 1, 2], starship: [0, 1], balloon: [0, 1, 2] },
      keep = [...crafts];
    crafts.clear();
    try {
      for (const name in MODEL)
        for (const v of LOOKS[name] || [0]) {
          const M = [];
          MODEL[name](M, v);
          const real = meshes.get(name + v);
          M.forEach((f, k) => {
            f.c = '#' + ((((k % 32) * 8) << 16) | (((k >> 5) * 8) << 8) | 128).toString(16).padStart(6, '0');
            /* a light, which is drawn in just the colour it is given */
            f.lit = 2;
          });
          meshes.set(name + v, M);
          for (let t = 1; t < TURNS; t += opt.step || 3) {
            const s = craft(name, v, t, false),
              px = s.c.getContext('2d').getImageData(0, 0, s.c.width, s.c.height).data,
              q = s.c.width / s.w,
              a = (t / TURNS) * 6.2832,
              /* triangles as they lie on the screen, with how near each corner is */
              tri = [];
            M.forEach((f, k) => {
              const p = f.p.map(([x, y, z]) => {
                const X1 = Math.cos(a) * x - Math.sin(a) * y,
                  Y1 = Math.sin(a) * x + Math.cos(a) * y;
                return [(X1 - Y1) * HW, (X1 + Y1) * HH - z * VZ, X1 * EYE[0] + Y1 * EYE[1] + z * EYE[2]];
              });
              for (let j = 1; j + 1 < p.length; j++) tri.push([k, p[0], p[j], p[j + 1]]);
            });
            let bad = 0,
              all = 0;
            for (let y = 1; y < s.c.height; y += 4)
              for (let x = 1; x < s.c.width; x += 4) {
                const o = (y * s.c.width + x) * 4;
                if (px[o + 3] < 255 || px[o + 2] !== 128 || px[o] % 8 || px[o + 1] % 8) continue;
                const seen = px[o] / 8 + (px[o + 1] / 8) * 32,
                  X1 = s.x + (x + 0.5) / q,
                  Y1 = s.y + (y + 0.5) / q;
                let near = -9,
                  own = -9;
                for (const [k, A, B, C] of tri) {
                  const d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
                  if (Math.abs(d) < 0.01) continue;
                  const u = ((X1 - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y1 - A[1])) / d,
                    w = ((B[0] - A[0]) * (Y1 - A[1]) - (X1 - A[0]) * (B[1] - A[1])) / d;
                  if (u < 0 || w < 0 || u + w > 1) continue;
                  const h = A[2] + u * (B[2] - A[2]) + w * (C[2] - A[2]);
                  if (h > near) near = h;
                  if (k === seen && h > own) own = h;
                }
                if (own < -8) continue;
                all++;
                /* a twentieth of a tile is let pass: windows are set a little proud of the wall, and wings run into hulls */
                if (near - own > 0.05) bad++;
              }
            if (!all) out.add('nothing of a ' + name + ' could be checked', [v, t]);
            if (bad > 4 + all * 0.02) out.add('the far side of a ' + name + ' painted over the near side', [v, t], { points: bad, of: all });
          }
          if (real) meshes.set(name + v, real);
          else meshes.delete(name + v);
        }
    } finally {
      crafts.clear();
      for (const [k, s] of keep) crafts.set(k, s);
    }
    return out.list();
  }

  /* ---------- wide roads and the sites they serve ---------- */
  /* Every carriageway leads somewhere, runs beside one going the other way, and is only driven along the right way. */
  function wideRoads(opt = {}) {
    const out = gather('wideRoads'),
      at = i => [i % N, (i / N) | 0],
      step1 = (i, d) => {
        const x = (i % N) + DIR[d][0],
          y = ((i / N) | 0) + DIR[d][1];
        return inn(x, y) ? id(x, y) : -1;
      },
      wides = roads.filter(i => S.road[i] > 4);
    for (const i of roads) if (S.road[i] < 5 && S.way[i]) out.add('an ordinary street that is one-way', at(i));
    for (const i of wides) {
      if (!S.way[i]) continue;
      const d = flowOf(i);
      if (d < 0) {
        out.add('a carriageway with no one direction', at(i));
        continue;
      }
      const f = step1(i, d),
        r = step1(i, (d + 1) & 3);
      if (f >= 0 && !S.road[f]) out.add('a carriageway that leads off the road', at(i));
      if (f >= 0 && S.way[f] === 1 << ((d + 2) & 3)) out.add('two carriageways meet head on', at(i));
      if (r < 0 || !S.road[r]) {
        /* on the outside of a right-hand bend there is nothing opposite */
        const b = step1(i, (d + 2) & 3);
        if (b >= 0 && S.way[b] === 1 << d && f >= 0 && S.way[f] === 1 << d) out.add('half a wide road, with nothing going the other way', at(i));
      }
    }
    /* nobody can be trapped: from anywhere on a wide road there is a way back to the ordinary streets */
    const free = new Uint8Array(A),
      q = roads.filter(i => S.road[i] < 4);
    for (const i of q) free[i] = 1;
    for (const j of q)
      for (let d = 0; d < 4; d++) {
        const i = step1(j, (d + 2) & 3);
        if (i >= 0 && !free[i] && S.road[i] > 4 && mayGo(i % N, (i / N) | 0, d)) {
          free[i] = 1;
          q.push(i);
        }
      }
    for (const i of wides) {
      const [x, y] = at(i);
      if (!free[i] && x > 0 && y > 0 && x < N - 1 && y < N - 1) {
        /* the way off the map is a way out too */
        let j = i,
          n = 0;
        while (j >= 0 && S.way[j] && n++ < 2 * N) j = step1(j, flowOf(j));
        if (j >= 0 && (n > 2 * N || (j % N > 1 && j % N < N - 2 && j / N > 1 && ((j / N) | 0) < N - 2))) out.add('no way off this wide road', [x, y]);
      }
    }
    for (const cls of [5, 6]) {
      const l = wides.filter(i => S.road[i] === cls);
      if (!l.length) continue;
      const i = l[l.length >> 1];
      aim(...scr(i % N, (i / N) | 0), 0.9);
      cars.length = 0;
      let gone = 0,
        seen = 0;
      for (let f = 0; f < (opt.seconds || 60) * 20; f++) {
        movers(1 / 20);
        for (const c of cars) {
          const j = id(c.x, c.y);
          if (c.out === 1) {
            gone++;
            c.out = 2;
          }
          if (S.way[j] && S.way[j] === 1 << ((c.d + 2) & 3)) out.add('a vehicle going the wrong way along a wide road', [c.x, c.y]);
        }
        seen = Math.max(seen, cars.length);
      }
      if (!seen) out.add('no traffic near a wide road', at(i));
      if (gone > 6 + seen * 0.1) out.add('traffic jams solid near a wide road', at(i), { gaveUp: gone, cars: seen });
    }
    return out.list();
  }
  /* Airports and spaceports are whole, can be reached, keep new homes out of their noise, and leave nothing behind. */
  function hubSites() {
    const out = gather('hubSites'),
      reachable = new Uint8Array(A),
      c = S.cen[0];
    const st = roads.reduce((b, i) => (Math.hypot((i % N) - c.x, ((i / N) | 0) - c.y) < Math.hypot((b % N) - c.x, ((b / N) | 0) - c.y) ? i : b), roads[0]),
      q = [st];
    reachable[st] = 1;
    for (const i of q)
      for (const d of [1, -1, N, -N]) {
        const j = i + d;
        if (j >= 0 && j < A && S.road[j] && !reachable[j]) {
          reachable[j] = 1;
          q.push(j);
        }
      }
    nuisance();
    for (const P of [...S.airs, ...S.space]) {
      const star = S.space.includes(P),
        name = hubName(P);
      for (let u = 0; u < P.n; u++)
        for (let w = 0; w < P.w; w++) {
          const [x, y] = siteAt(P, u, w),
            i = id(x, y);
          if (hubOf(P, star).runs.includes(w) && !(S.type[i] === MARK && S.vr[i] === 20 + P.ax)) out.add('a hole in the runway of ' + name, [x, y]);
          if (water[i]) out.add(name + ' has water on it', [x, y]);
        }
      if (P.t && !S.road[id(...P.gt)]) out.add(name + ' has no road at the gate', P.gt);
      if (P.t && S.road[id(...P.gt)] && !reachable[id(...P.gt)]) out.add(name + ' cannot be reached by road', P.gt);
      if (P.t)
        for (const [x0, y0, x1, y1] of roar(P, star))
          for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++)
            for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++)
              if (S.type[id(x, y)] === RES && S.yr[id(x, y)] > P.t / 12 + 2) out.add('a new home in the noise of ' + name, [x, y]);
    }
    /* close them all, look for leftovers, and put the city back */
    const keep = JSON.parse(JSON.stringify(pack()));
    while (S.airs.length) closeHub(S.airs[0], false);
    while (S.space.length) closeHub(S.space[0], true);
    for (let i = 0; i < A; i++)
      if (S.type[i] === MARK && HUBK.has(S.vr[i] % 100) && ![22, 56].includes(S.vr[i] % 100))
        out.add('left behind when a site closed: ' + LM[S.vr[i] % 100], at0(i));
    if (S.pads.length || S.lz != null) out.add('rockets still fly from a closed spaceport');
    start(keep);
    look(1, 1);
    return out.list();
  }
  const at0 = i => [i % N, (i / N) | 0];

  /* ---------- 5. things that move, on the wrong ground ---------- */
  function wrongGround(opt = {}) {
    const out = gather('wrongGround'),
      dt = 1 / 20,
      /* well up on something that is not open water: the middle of the hull, and a fifth of a tile all round it */
      ashore = (u, v) =>
        [-0.2, 0.2].every(a =>
          [-0.2, 0.2].every(b => {
            const j = id(clamp((u + a) | 0, 0, N - 1), clamp((v + b) | 0, 0, N - 1));
            return !water[j] || S.road[j] || S.type[j];
          })
        );
    /* routes that are fixed once laid: none may cross land */
    S.ferry.forEach((L, k) => {
      for (const i of L.slice(1, -1)) if (!water[i]) out.add('a ferry route crosses dry land', [i % N, (i / N) | 0], { route: k });
    });
    S.ports.forEach((P, k) => {
      /* a port cut off from the sea has a shorter lane, to an anchorage, or none */
      for (const i of (seaway.has(k) ? seaway.get(k) : P.r) || [])
        if (!water[i]) out.add('a ship lane crosses dry land', [i % N, (i / N) | 0], { port: k });
        else if (S.road[i]) out.add('a ship lane runs through a bridge', [i % N, (i / N) | 0], { port: k });
        else if (S.type[i]) out.add('a ship lane runs through something built on the water', [i % N, (i / N) | 0], { port: k });
    });
    for (const [wx, wy, z] of [
      [...scr(S.cen[0].x, S.cen[0].y), 1.2],
      [...scr(S.cen[S.cen.length >> 1].x, S.cen[S.cen.length >> 1].y), 0.4]
    ]) {
      aim(wx, wy, z);
      for (let f = 0; f < (opt.seconds || 90) / dt; f++) {
        movers(dt);
        for (const c of cars) {
          if (!Number.isFinite(c.a + c.b)) out.add('a vehicle with no position', [c.x, c.y]);
          else if (!S.road[id(c.x, c.y)]) out.add('a vehicle off the road', [c.x, c.y]);
          else if (!c.bike && water[id(c.x, c.y)] && !S.road[id(c.x, c.y)]) out.add('a vehicle on water', [c.x, c.y]);
        }
        for (const b of boats) if (!inn(b.x, b.y) || !water[id(b.x, b.y)]) out.add('a boat on dry land', [b.x, b.y]);
        for (const s of ships)
          if (s.pos) {
            const [u, v] = s.pos;
            if (!inn(u | 0, v | 0)) out.add('a ship outside the map', [u | 0, v | 0]);
            else if (s.st !== 1 && ashore(u, v))
              out.add('a ship sailing over ' + (water[id(u | 0, v | 0)] ? 'a bridge or a building' : 'land'), [u | 0, v | 0]);
          }
        S.ferry.forEach((L, k) => {
          const m = boatsF[k];
          if (m && m.f && m.s > 1.5 && m.s < L.length - 2.5 && ashore(m.a, m.b)) out.add('a ferry sailing over land', [m.a | 0, m.b | 0]);
        });
        if (f % 20 === 0) {
          /* vehicles in one lane must not sit inside one another */
          const lanes = new Map();
          for (const c of cars) {
            if (c.bike) continue;
            const k = laneKey(c.y * N + c.x, c.d, c.l);
            (lanes.get(k) || lanes.set(k, []).get(k)).push(c);
          }
          for (const l of lanes.values())
            for (let a = 0; a < l.length; a++)
              for (let b = a + 1; b < l.length; b++)
                if (Math.abs(l[a].p - l[b].p) - l[a].L - l[b].L < -0.03) out.add('two vehicles overlap in one lane', [l[a].x, l[a].y]);
        }
      }
    }
    return out.list();
  }

  /* the page's own tidying does not run while a probe draws every picture there is, so let them go now and
     then. The browser only really lets go of them between frames, so wait for one. */
  async function letGo() {
    for (const q of sprites.values()) {
      q.c.width = 0;
      q.dead = 1;
    }
    forgetSprites();
    await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
  }

  /* ---------- 6. buildings: missing or cut off ---------- */
  /* Every kind of thing standing in this city gets its picture drawn, by day and by night. A picture that
     reaches the top of the box it is drawn in has probably been cut off there. */
  async function pictures() {
    const out = gather('pictures'),
      seen = new Set();
    for (const n of [0, 1])
      for (let i = 0; i < A; i++) {
        const t = S.type[i];
        if ((!t && !(forest[i] && !S.cut[i])) || hill[i]) continue;
        if (t === MARK && S.vr[i] > 99) continue; /* the other tiles of a large plot carry no picture */
        const k = t + '_' + S.lvl[i] + '_' + (lotAt(i) ? lotKey(lotAt(i)) : t ? S.vr[i] : forestK(i)) + '_' + n + (wip.has(i) ? 'w' : '');
        if (seen.has(k)) continue;
        seen.add(k);
        if (spritePx > 25e6) await letGo();
        const at = [i % N, (i / N) | 0],
          what = lotAt(i)
            ? FORMS[lotAt(i).m][0].toLowerCase() + ' on ' + lotAt(i).w + 'x' + lotAt(i).h + ' plots'
            : t === MARK
              ? 'landmark ' + S.vr[i]
              : t
                ? ['', 'home', 'shop', 'works', 'park', 'farm'][t] + ' level ' + S.lvl[i] + ' look ' + S.vr[i]
                : 'tree';
        let q;
        try {
          q = thing(i, n, 1);
        } catch (e) {
          out.add('drawing a ' + what + ' fails: ' + e.message, at);
          continue;
        }
        if (!q) {
          out.add('no picture for a ' + what, at);
          continue;
        }
        if (!(q.w > 0 && q.h > 0) || !q.c.width) {
          out.add('an empty picture for a ' + what, at);
          continue;
        }
        /* a picture is drawn in a box and then trimmed to what was painted: paint that reaches a side of the box
           has probably been cut off there */
        const top = q.H + 10 - q.oy,
          left = q.half - q.ox,
          sides = [
            top < 0.4 && 'top',
            left < 0.4 && 'left side',
            left + q.w > 2 * q.half - 0.4 && 'right side',
            top + q.h > q.H + 10 + q.foot - 0.4 && 'bottom'
          ].filter(Boolean);
        if (sides.length)
          out.add('the ' + sides.join(' and ') + ' of a ' + what.replace(/ level.*/, '') + ' is cut off by the box it is drawn in', at, { eg: what });
      }
    return out.list();
  }

  /* ---------- 6b. buildings cut off when zoomed out ---------- */
  /* Seen from far off, each chunk of the map has its buildings drawn once onto a layer, and the layer is only so
     big. A tower too tall for it, or a wide landmark at the corner of a chunk, would lose a piece. */
  async function farLayers() {
    const out = gather('farLayers');
    for (const n of [0, 1])
      for (let i = 0; i < A; i++) {
        if (!S.type[i] || hill[i] || (S.type[i] === MARK && S.vr[i] > 99)) continue;
        if (spritePx > 25e6) await letGo();
        const q = thing(i, n, 1);
        if (!q) continue;
        /* a tower on several plots is drawn a slice at a time, each by the tile in front of it */
        const x = i % N,
          y = (i / N) | 0,
          big = lotAt(i),
          sl = big && lotSlice(big, i);
        if (big && !sl) continue;
        const c = chunks.at_[((y / CS) | 0) * NC + ((x / CS) | 0)],
          [a, b] = big ? scr(big.x, big.y) : scr(x, y),
          west = Math.max(-q.ox, sl ? sl[0] * HW : -1e9),
          east = Math.min(q.w - q.ox, sl ? sl[1] * HW : 1e9),
          over = [
            c.Y - (big ? TOP : TOP1) - (b - q.oy),
            b - q.oy + q.h - (c.Y + CS * 24 + 24),
            c.X - CS * HW - 48 - (a + west),
            a + east - (c.X + CS * HW + 48)
          ],
          worst = Math.max(...over);
        if (worst > 1) {
          const what = S.type[i] === MARK ? 'landmark ' + S.vr[i] : ['', 'home', 'shop', 'works', 'park', 'farm'][S.type[i]];
          out.add(
            'the ' + ['top', 'bottom', 'left side', 'right side'][over.indexOf(worst)] + ' of a ' + what + ' is cut off when seen from far away',
            [x, y],
            { by: Math.round(worst) + 'px' }
          );
        }
      }
    return out.list();
  }

  /* ---------- 7. buildings missing from a frame ---------- */
  /* Close up, once the pictures are made, every building in view must be drawn; and it must still be drawn in
     the first frame after night falls or the season turns, when new pictures are wanted all at once. */
  function missingInFrame(opt = {}) {
    const out = gather('missingInFrame');
    const lacking = () => {
      let n = 0,
        at = null;
      for (const it of drawList) {
        if (it.t <= 0 || it.grow || hill[it.i] || !S.type[it.i]) continue;
        if (S.type[it.i] === MARK && S.vr[it.i] > 99) continue;
        if (!it.D && !it.n) {
          n++;
          at = [it.i % N, (it.i / N) | 0];
        }
      }
      return [n, at];
    };
    stub({ drawLabels: nothing, tidy: nothing });
    try {
      for (const c of [S.cen[0], S.cen[S.cen.length - 1]]) {
        look(1, 1);
        aim(...scr(c.x, c.y), opt.zoom || 1.3);
        settleNear();
        let [n, at] = lacking();
        if (n) out.add('buildings in view with no picture, by day', at, { count: n });
        look(2, 1);
        render(MS);
        [n, at] = lacking();
        if (n) out.add('buildings vanish in the first frame of night', at, { count: n });
        settleNear();
        [n, at] = lacking();
        if (n) out.add('buildings in view with no picture, by night', at, { count: n });
        look(1, 2);
        render(MS);
        [n, at] = lacking();
        if (n) out.add('buildings vanish in the first frame of a new season', at, { count: n });
      }
    } finally {
      unstub();
      look(1, 1);
    }
    return out.list();
  }

  /* ---------- 8. whole frames ---------- */
  /* Every zoom, by day and night, in summer and winter: no frame may throw, leave the canvas in an odd state, or
     leave part of the map undrawn. Labels must not sit on one another or under the controls. */
  function frames(opt = {}) {
    const out = gather('frames');
    const c = S.cen[0],
      before = oopsN;
    uiRects();
    for (const z of opt.zooms || [0.08, 0.2, 0.45, 0.8, 1.2, 2, 3.5])
      for (const [sk, sn] of [
        [1, 1],
        [2, 1],
        [1, 3],
        [2, 3]
      ]) {
        look(sk, sn);
        aim(...scr(c.x, c.y), z);
        const tag = { zoom: z, sky: sk === 2 ? 'night' : 'day', season: ['spring', 'summer', 'autumn', 'winter'][sn] };
        try {
          for (let k = 0; k < 4; k++) {
            movers(1 / 30);
            render(MS + k * 33);
          }
        } catch (e) {
          out.add('a frame throws: ' + e.message, [c.x, c.y], tag);
          continue;
        }
        if (X.globalAlpha !== 1) out.add('a frame leaves the canvas half transparent', null, tag);
        if (X.globalCompositeOperation !== 'source-over') out.add('a frame leaves the canvas in a blending mode', null, tag);
        if (!Number.isFinite(cam.x + cam.y + cam.z)) out.add('the camera is lost', null, tag);
        /* names: [middle x, middle y, half width, half height?], the controls first */
        for (let a = 0; a < labelled.length; a++)
          for (let b = Math.max(a + 1, uiBoxes.length); b < labelled.length; b++) {
            const p = labelled[a],
              q = labelled[b];
            if (Math.abs(p[0] - q[0]) < p[2] + q[2] - 1 && Math.abs(p[1] - q[1]) < (p[3] || 20) - 1)
              out.add(a < uiBoxes.length ? 'a district name is drawn under the controls' : 'two district names overlap', null, tag);
          }
        /* the middle of the screen is over the city: it must have been painted with something other than the backdrop */
        const img = X.getImageData(cv.width / 2 - 40, cv.height / 2 - 40, 80, 80).data,
          m = view.mist.split(',').map(Number);
        let blank = 0;
        for (let o = 0; o < img.length; o += 4) if (Math.abs(img[o] - m[0]) + Math.abs(img[o + 1] - m[1]) + Math.abs(img[o + 2] - m[2]) < 4) blank++;
        if (blank > 80 * 80 * 0.5) out.add('the middle of the city is not drawn', [c.x, c.y], tag);
      }
    if (oopsN !== before) out.add('frames failed inside the loop');
    look(1, 1);
    return out.list();
  }

  /* ---------- 9. things standing where they cannot ---------- */
  function standing() {
    const out = gather('standing'),
      /* landmarks that belong on the water: turbines, fish farms, piers */
      wet = new Set([8, 48, 67]);
    for (let i = 0; i < A; i++) {
      const t = S.type[i],
        at = [i % N, (i / N) | 0];
      if (!t) continue;
      if (S.road[i]) out.add('a building and a road on one tile', at);
      if (t !== MARK && water[i]) out.add('a ' + ['', 'home', 'shop', 'works', 'park', 'farm'][t] + ' standing in the water', at);
      if (t === MARK && water[i] && !wet.has(S.vr[i] % 100)) out.add('landmark ' + (S.vr[i] % 100) + ' standing in the water', at);
      if (t !== MARK && hill[i]) out.add('a building on a hill tile', at);
      if (!buildable(...at)) out.add('a building in the mist at the edge of the map', at);
    }
    for (const i of roads) {
      if (!S.road[i]) out.add('the road list names a tile with no road', [i % N, (i / N) | 0]);
      else if (hill[i]) out.add('a road over a hill tile', [i % N, (i / N) | 0]);
    }
    return out.list();
  }

  /* ---------- 9b. towers on several plots, and the air rights behind them ---------- */
  /* Every big tower must stand whole on its own plots, by a street; whoever sold air must have stayed low, and sold it
     only once; and the slices a tower is drawn in must add up to its picture, with no gaps and no visible joins. */
  function towers() {
    const out = gather('towers'),
      taken = new Map(),
      at = i => [i % N, (i / N) | 0];
    S.lots.forEach((l, k) => {
      const all = lotTiles(l);
      for (const i of all) {
        if (taken.has(i)) out.add('two big towers on one plot', at(i));
        taken.set(i, k);
        if (S.lvl[i] !== LOT || S.type[i] !== l.t) out.add('a big tower has lost a plot', at(i));
        if (S.road[i] || water[i] || hill[i] || rail[i]) out.add('a big tower on a road, a railway, water or a hill', at(i));
        if (lotAt(i) !== l) out.add('a plot belongs to the wrong tower', at(i));
      }
      if (!all.some(i => DIR.some(([a, b]) => roadAt((i % N) + a, ((i / N) | 0) + b)))) out.add('a big tower with no street beside it', [l.x, l.y]);
    });
    for (let i = 0; i < A; i++) if (S.lvl[i] === LOT && S.type[i] && !taken.has(i)) out.add('part of a big tower with no tower to it', at(i));
    const sold = new Set();
    for (const d of S.deals) {
      if (!(S.lvl[d.to] > 4)) out.add('air rights bought for a building that is not tall', at(d.to));
      for (const i of d.from) {
        if (sold.has(i)) out.add('a plot has sold its air twice', at(i));
        sold.add(i);
        if (S.type[i] && S.type[i] < 3 && S.lvl[i] > 4) out.add('a plot that has sold its air is built high', at(i));
      }
    }
    const seen = new Set(),
      draw = (z, w, h, f) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.setTransform(z, 0, 0, z, 0, 0);
        f(g);
        return g.getImageData(0, 0, w, h).data;
      };
    for (const l of S.lots) {
      const key = l.w + '_' + l.h + '_' + l.m;
      if (seen.has(key)) continue;
      seen.add(key);
      const q = lotSprite(l, 0, 1);
      for (const z of [0.83, 1.37]) {
        const w = Math.ceil(q.w * z) + 4,
          h = Math.ceil(q.h * z) + 4,
          a = draw(z, w, h, g => g.drawImage(q.c, 0, 0, q.w, q.h)),
          b = draw(z, w, h, g => {
            for (const i of lotTiles(l)) {
              const sl = lotSlice(l, i);
              if (sl) blitSlice(g, q, sl, q.ox, q.oy);
            }
          });
        /* a join shows as a column in which many pixels differ */
        for (let x = 0; x < w; x++) {
          let n = 0;
          for (let y = 0; y < h; y++) {
            const o = (y * w + x) * 4;
            if (Math.abs(a[o + 3] - b[o + 3]) > 60 || Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2]) > 200) n++;
          }
          if (n > h * 0.2) {
            out.add('the slices of a ' + FORMS[l.m][0].toLowerCase() + ' do not add up to its picture', [l.x, l.y], { zoom: z, size: l.w + 'x' + l.h });
            break;
          }
        }
      }
    }
    return out.list();
  }

  /* ---------- 10. the ground after it has been patched ---------- */
  /* While the city grows, the ground is repainted a tile at a time. However it got there, it must end up looking
     as it would if it were drawn from nothing. First every tile in view is repainted with nothing changed; then
     the city is left to grow for a few years, patching as it goes. Each time the result is compared with a fresh
     drawing of the same view. This one moves the city on, so it runs last. */
  function repaints(opt = {}) {
    const out = gather('repaints'),
      ground = { ...GROUND_ONLY, parked: window.parked };
    stub(ground);
    try {
      const compare = (patched, fresh, z, how) => {
        const bad = new Map(),
          a = patched.data,
          b = fresh.data;
        for (let y = 4, w = patched.width; y < patched.height - 4; y += 1)
          for (let x = 4; x < w - 4; x++) {
            const o = (y * w + x) * 4;
            if (Math.abs(a[o] - b[o]) < 50 && Math.abs(a[o + 1] - b[o + 1]) < 50 && Math.abs(a[o + 2] - b[o + 2]) < 50) continue;
            const [u, v] = toWorld(x / dpr, y / dpr),
              k = (v | 0) * N + (u | 0);
            bad.set(k, (bad.get(k) || 0) + 1);
          }
        for (const [k, n] of bad) {
          if (n < 5 * z * z) continue;
          const x = k % N,
            y = (k / N) | 0;
          /* the outermost row lies wholly under the mist, which is left out here */
          if (Math.min(x, y, N - 1 - x, N - 1 - y) < 1) continue;
          const i = id(clamp(x, 0, N - 1), clamp(y, 0, N - 1)),
            on = S.road[i] ? 'a road' : water[i] ? 'water' : rail[i] ? 'the railway' : S.type[i] ? 'a built plot' : 'open ground',
            edge = x % CS === 0 || y % CS === 0 || x % CS === CS - 1 || y % CS === CS - 1;
          out.add('the ground on ' + on + ' looks different ' + how + ' than freshly drawn' + (edge ? ' (at the edge of a ground chunk)' : ''), [x, y], {
            zoom: z
          });
        }
      };
      const tiles = roads.filter((_, k) => k % 3 === 0);
      for (const z of opt.zooms || [1, 2]) {
        for (const [wx, wy] of viewsOver(tiles, z, opt.views || 6)) {
          aim(wx, wy, z);
          stale();
          if (!settle()) continue;
          const fresh = grab();
          /* every tile in view, in a scattered order */
          const [u0, v0] = toWorld(W / 2, H / 2),
            r = Math.ceil(W / z / HW / 2) + 2;
          for (let k = 0; k < (2 * r + 1) ** 2; k++) {
            const j = (k * 7919) % (2 * r + 1) ** 2,
              x = Math.round(u0) - r + (j % (2 * r + 1)),
              y = Math.round(v0) - r + ((j / (2 * r + 1)) | 0);
            if (inn(x, y) && visible(x + 0.5, y + 0.5)) dirty(x, y, 0);
          }
          settle();
          compare(grab(), fresh, z, 'after being repainted');
        }
      }
      for (const z of opt.zooms || [1, 2])
        for (const [wx, wy] of viewsOver(tiles, z, opt.views || 6)) {
          aim(wx, wy, z);
          stale();
          if (!settle()) continue;
          for (let m = 0; m < (opt.months || 30); m++) {
            tick();
            if (m % 3 === 0) settle();
          }
          settle();
          const patched = grab();
          stale();
          settle();
          compare(patched, grab(), z, 'after the city has grown');
        }
    } finally {
      unstub();
      stale();
    }
    return out.list();
  }

  /* a picture of the place a finding points at, for the report */
  function show(at, z = 2) {
    look(1, 1);
    aim(...scr(at[0] + 0.5, at[1] + 0.5), z);
    stub({ drawLabels: nothing, tidy: nothing });
    settleNear();
    unstub();
    return district(at[0], at[1]);
  }

  const all = {
    roadSeams,
    groundSeams,
    skippedChunks,
    offTheMap,
    wrongGround,
    wideRoads,
    hubSites,
    models,
    onTheGround,
    overlays,
    blur,
    pictures,
    farLayers,
    missingInFrame,
    frames,
    standing,
    towers,
    repaints
  };
  return { grow, look, aim, show, all, run: (name, opt) => all[name](opt) };
})();
