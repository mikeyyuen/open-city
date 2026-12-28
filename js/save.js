/* Saving, loading, migration and starting up. */
/* ---------- saving ---------- */
const KEY = 'growing-city-5',
  BAD = 'growing-city-unreadable',
  OLD = ['growing-city-4', 'growing-city-3', 'growing-city-2', 'growing-city-1'],
  ARR = ['road', 'way', 'type', 'lvl', 'vr', 'cut', 'belt'];
const enc = a => {
  let s = '';
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (v) s += String.fromCharCode(v);
    else {
      let n = 1;
      while (n < 255 && i + 1 < a.length && !a[i + 1]) {
        n++;
        i++;
      }
      s += '\0' + String.fromCharCode(n);
    }
  }
  return btoa(s);
};
const dec = (s, z) => {
  const b = atob(s);
  if (!z) return Uint8Array.from(b, c => c.charCodeAt(0));
  const o = [];
  for (let i = 0; i < b.length; i++) {
    const v = b.charCodeAt(i);
    if (v) o.push(v);
    else {
      let n = b.charCodeAt(++i);
      while (n--) o.push(0);
    }
  }
  return Uint8Array.from(o);
};
function pack() {
  const o = { ...S, seed, rs, yr: 0, z: 1, y0: enc(S.yr.map(v => v & 255)), y1: enc(S.yr.map(v => v >> 8)), season, clock, sky };
  for (const k of ARR) o[k] = enc(S[k]);
  return o;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(pack()));
  } catch {}
}
addEventListener('visibilitychange', () => {
  if (document.hidden && S) save();
});
/* cities saved on the earlier, smaller maps move into the middle of this one */
function upgrade(d) {
  const M = Math.sqrt(dec(d.road, d.z).length);
  if (M !== 64 && M !== 144 && M !== 224) return false;
  const O = M === 64 ? 128 : M === 144 ? 88 : 48,
    K = i => id((i % M) + O, ((i / M) | 0) + O);
  blank(d.seed, M === 64 ? 'coast' : d.land, M === 64 || d.old);
  for (const k of ARR) {
    if (!d[k]) continue;
    const a = dec(d[k], d.z);
    for (let i = 0; i < a.length; i++) S[k][K(i)] = a[i];
  }
  if (d.y0) {
    const a = dec(d.y0, d.z),
      b = dec(d.y1, d.z);
    for (let i = 0; i < a.length; i++) S.yr[K(i)] = a[i] | (b[i] << 8);
  } else d.yr.forEach((v, i) => (S.yr[K(i)] = v));
  for (const k of ['t', 'name', 'hist', 'done', 'mile']) S[k] = d[k];
  S.cen = d.cen.map(c => ({ ...c, x: c.x + O, y: c.y + O }));
  S.log = d.log.map(l => (l.length > 2 ? [l[0], l[1], l[2] + O, l[3] + O] : l));
  rs = d.rs;
  if (d.air) S.airs = [{ ...d.air, x: d.air.x + O, y: d.air.y + O }];
  if (d.pad != null) S.pads = [K(d.pad)];
  const L = (d.rail || []).map(K),
    ext = i => {
      const x = i % N,
        y = (i / N) | 0,
        u = x - O,
        v = y - O,
        e = u === 0 ? [-1, 0] : u === M - 1 ? [1, 0] : v === 0 ? [0, -1] : v === M - 1 ? [0, 1] : 0,
        o = [];
      if (e) for (let a = x + e[0], b = y + e[1]; inn(a, b); a += e[0], b += e[1]) o.push(id(a, b));
      return o;
    };
  S.rail = L.length > 1 ? [...ext(L[0]).reverse(), ...L, ...ext(L[L.length - 1])] : L;
  for (const i of S.rail) {
    rail[i] = 1;
    hill[i] = 0;
    S.cut[i] = 1;
  }
  say('The map has doubled, and the city now runs its own power, water, farms and trade.');
  return true;
}
/* Cities saved while the game still had fires, floods and the like: empty the ruined plots so they are built on
   again, turn memorial gardens into flower gardens, and drop what was only kept for them. */
const OLD_NEWS =
  /^(Fire breaks out|The Great Fire of|A fire in .* destroys|An earthquake|Fever spreads|A new strain of flu|An explosion rips|Meltwater floods|A meteor (comes|misses)|A memorial garden opens)/;
function tidyOld() {
  for (let i = 0; i < A; i++) {
    if (S.type[i] !== MARK) continue;
    if (S.vr[i] === 69) S.type[i] = S.lvl[i] = 0;
    else if (S.vr[i] === 68) {
      S.type[i] = PARK;
      S.vr[i] = 5;
    }
  }
  S.log = S.log.filter(l => !OLD_NEWS.test(l[1]));
  for (const k of ['sick', 'grief', 'calm', 'mourn']) delete S[k];
}
function start(d, sd, land) {
  booting = true;
  cars = [];
  boats = [];
  puffs = [];
  sparks = [];
  balloons = [];
  plane = train = null;
  whales = [];
  fests = [];
  ufo = null;
  rockets = [];
  jets = [];
  vessel = null;
  ships = [];
  mgs = [];
  flyers = [];
  poi = null;
  sel = -1;
  tell('', '');
  newsQ = '';
  let ok = false;
  if (d && d.seed && d.road)
    try {
      if (!upgrade(d)) {
        blank(d.seed, d.land, d.old);
        const o = { ...d };
        for (const k of ARR) if (d[k]) o[k] = dec(d[k], d.z);
        const a = dec(d.y0, d.z),
          b = dec(d.y1, d.z);
        o.yr = Uint16Array.from(a, (v, i) => v | (b[i] << 8));
        delete o.y0;
        delete o.y1;
        if (o.road.length !== A) throw 0;
        S = o;
        rs = d.rs;
        for (const i of S.fill || []) {
          water[i] = 0;
          sand[i] = 0;
        }
        for (let k = 0; k < (S.wood || []).length; k += 2) forest[S.wood[k]] = S.wood[k + 1];
        depths();
        for (const i of S.rail) {
          rail[i] = 1;
          hill[i] = 0;
        }
        mesh();
      }
      for (let i = 0; i < A; i++) if (S.road[i]) roads.push(i);
      for (const i of roads) hill[i] = 0;
      defaults();
      tidyOld();
      mesh();
      zoneBuild();
      magBuild();
      wipBuild();
      nuisance();
      season = d.season | 0;
      clock = d.clock || 0.3;
      sky = d.sky | 0;
      fields();
      census();
      /* traffic is not saved, and one round from nothing comes out a third short: every district takes
         five turns, and the districts' figures a few more, so that a loaded city is as busy as it was */
      for (let k = 0; k <= S.cen.length * 5; k++) commute();
      for (let k = 0; k < 6; k++) cellsUpdate();
      newsQ = S.log.length ? S.log[S.log.length - 1][1] : '';
      ok = true;
    } catch (e) {
      /* start afresh, but keep the save that could not be read */
      console.warn('This saved city could not be read.', e);
      try {
        localStorage.setItem(BAD, JSON.stringify(d));
      } catch {}
    }
  if (!ok) {
    blank(sd || (1 + Math.random() * 1e6) | 0, land);
    found();
    census();
    for (let k = 0; k < 150; k++) tick();
    season = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][new Date().getMonth()];
    clock = 0.3;
  }
  bornT.fill(-1e9);
  forgetSprites();
  relane();
  flocks = [];
  boatsF = [];
  waves = null;
  newChunks();
  first = true;
  booting = false;
  news(newsQ);
  $('bSky').textContent = 'Sky: ' + ['auto', 'day', 'night'][sky];
  $('name').textContent = S.name;
  $('pop').textContent = S.pop.toLocaleString('en-GB');
  $('year').textContent = year();
  cam.bb = null;
  setView('all');
  size();
  follow(0, true);
  save();
}
function boot(data) {
  let d = data && data.seed ? data : null;
  if (!d)
    try {
      d = JSON.parse([KEY, ...OLD].map(k => localStorage.getItem(k)).find(Boolean));
    } catch {}
  start(d);
  addEventListener('resize', size);
  document.fonts?.ready.then(place);
  requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => pack());
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
