/* News, inspector, buttons, touch and the City report. */
let newsQ = '',
  newsAt = null;
function news(t, x, y) {
  newsQ = t;
  newsAt = x == null ? null : [x, y];
  if (!booting) $('news').textContent = t + (newsAt ? ' ›' : '');
}
const modes = (o, k) =>
  [S.hw.some(h => h.side === o.side) && 'road', S.rail.length > 12 && k % 3 === 0 && 'rail', S.ports.length && o.sea && 'sea', S.airs.length && 'air'].filter(
    Boolean
  );
function tell(a, b, c) {
  const o = $('info'),
    /* with an overlay on, what it says about this spot */
    e = a && sel >= 0 ? lensNote(sel) : '',
    key = a + '|' + (b || '') + '|' + (c || '') + '|' + e;
  if (o.dataset.key === key) return;
  o.dataset.key = key;
  if (!a) return o.replaceChildren();
  const d = document.createElement('div'),
    s = document.createElement('b');
  s.textContent = a;
  d.append(s, b ? ' ' + b : '');
  for (const t of [c, e]) {
    if (!t) continue;
    const q = document.createElement('p');
    q.textContent = t;
    d.append(q);
  }
  o.replaceChildren(d);
}
/* what the info bar says about a tile: a name, then a sentence, then perhaps a neighbour's view */
function inspect(i) {
  const t = S.type[i],
    x = i % N,
    y = (i / N) | 0,
    [c, far] = nearest(x, y);
  const where = zone[i] ? `in the ${S.zones[zone[i] - 1].n} industrial estate` : far < 13 ? 'in ' + c.n : 'on the outskirts';
  if (rail[i]) return tell(S.road[i] ? 'Level crossing' : water[i] ? 'Railway bridge' : 'Railway', where + '.');
  if (S.road[i]) return tell(roadName(i), where + '.' + roadNote(i));
  if (hill[i]) return tell(['Hill', 'Crag', 'Mountain'][hill[i] - 1], 'and too steep to build on.');
  if (water[i] && !t) return tell(wd[i] > 3 ? 'Open water' : 'Shallows', '');
  if (!t) {
    const why =
      belt[i] === 1
        ? 'protected as green belt.'
        : belt[i] === 2
          ? 'protected as a nature reserve.'
          : S.plan && nu[i] > 1
            ? 'kept clear as a buffer: too close to something noisy to build on.'
            : 'with nothing built on it yet.';
    return tell(sand[i] ? 'Beach' : forest[i] && !S.cut[i] ? 'Woodland' : 'Open land', why);
  }
  const k = S.vr[i] % 100,
    h = (hash(x, y, 77) * 16) | 0,
    listed = t === IND && S.vr[i] > 125;
  if (t === MARK) {
    const w = S.won.find(q => q.i === i || (KIND[k] && KIND[k].size > 1 && q.k === k && wip.has(q.i)));
    if (w && wip.has(w.i)) return tell(LM[k], `${where}, ${pct(wip.get(w.i))} built.`);
    const name = water[i] && k === 8 ? 'Offshore wind turbine' : LMN(k, h) || LM[k];
    return tell(name, `${where}, built in year ${S.yr[i]}.${NOTE[k] ? ' ' + NOTE[k] : ''}`, airNote(i));
  }
  const big = lotAt(i);
  if (big) {
    const n = fmt(lotRoom(big));
    return tell(
      lotName(big),
      `${where}, ${big.f} storeys on ${big.w * big.h} plots, built in year ${big.yr}, ${t === RES ? 'home to ' + n : n + ' jobs'}.`,
      [airNote(i), t === RES ? household(i) : ''].filter(Boolean).join(' ')
    );
  }
  const name = t < 4 ? NAMES[t][lvlOf(i)][S.vr[i] % 3] : t === PARK ? PK[S.vr[i] % 12] : FM[(S.vr[i] % 40) % 10];
  const size = t === RES ? `, home to ${ppl(i)}` : t === COM ? `, ${jobsIn(i)} jobs` : t === IND ? `, ${IJ[S.lvl[i]]} jobs` : '';
  const own = t === COM && S.lvl[i] < 3 ? `The ${N1[h]} ${N2[(hash(x, y, 78) * 16) | 0]}` : '';
  tell(
    listed ? 'Listed ' + name.toLowerCase() : own || name,
    `${own ? name.toLowerCase() + ' ' : ''}${where}, built in year ${S.yr[i]}${size}.${listed ? ' Kept as a historic exception.' : ''}`,
    [airNote(i), t === RES ? household(i) : ''].filter(Boolean).join(' ')
  );
}
$('speeds').innerHTML = [
  [0, 'Pause'],
  [1, '1×'],
  [4, '4×'],
  [16, '16×']
]
  .map(s => `<button id="s-${s[0]}" aria-pressed="${s[0] === 1}">${s[1]}</button>`)
  .join('');
const press = (box, b) => box.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b));
let lastSpeed = 1;
function setSpeed(n) {
  if (n) lastSpeed = n;
  speed = n;
  press($('speeds'), $('s-' + n));
}
$('speeds').onclick = e => {
  const b = e.target.closest('button');
  if (b) setSpeed(+b.id.slice(2));
};
$('bSky').onclick = () => {
  sky = (sky + 1) % 3;
  $('bSky').textContent = 'Sky: ' + ['auto', 'day', 'night'][sky];
};
$('bFit').onclick = () => setView(cam.auto ? 'tour' : 'all');
$('news').onclick = () => {
  if (newsAt) goTo(...newsAt);
};
function act(px, py) {
  const [fx, fy] = toWorld(px, py),
    x = Math.floor(fx),
    y = Math.floor(fy);
  if (!inn(x, y) || sel === id(x, y)) {
    sel = -1;
    return tell('', '');
  }
  sel = id(x, y);
  inspect(sel);
}
const pt = new Map();
let moved = 0,
  pinch = 0;
cv.onpointerdown = e => {
  /* the main button only, and two fingers at most: a third would make the pinch jump */
  if (e.button || pt.size >= 2) return;
  cv.setPointerCapture(e.pointerId);
  pt.set(e.pointerId, [e.clientX, e.clientY]);
  if (pt.size === 1) moved = 0;
  else moved = 99;
  pinch = 0;
};
cv.onpointermove = e => {
  const p = pt.get(e.pointerId);
  if (!p) return;
  /* a mouse button let go somewhere we never heard about */
  if (e.pointerType === 'mouse' && !e.buttons) return void pt.delete(e.pointerId);
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  if (pt.size === 1) {
    moved += Math.hypot(dx, dy);
    if (moved > 7) {
      cam.x -= dx / cam.z;
      cam.y -= dy / cam.z;
      manual();
    }
    p[0] = e.clientX;
    p[1] = e.clientY;
  } else {
    const o = [...pt.entries()].find(q => q[0] !== e.pointerId)[1];
    const m0 = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2];
    p[0] = e.clientX;
    p[1] = e.clientY;
    const m = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2],
      d = Math.hypot(p[0] - o[0], p[1] - o[1]);
    cam.x -= (m[0] - m0[0]) / cam.z;
    cam.y -= (m[1] - m0[1]) / cam.z;
    if (pinch) zoomAt(m[0], m[1], d / pinch);
    pinch = d;
  }
  hold();
};
function hold() {
  cam.x = clamp(cam.x, -N * HW * 0.9, N * HW * 0.9);
  const m = (Math.abs(cam.x) / HW) * HH;
  cam.y = clamp(cam.y, m + 20, N * 24 - m - 20);
}
cv.onpointerup = e => {
  if (!pt.has(e.pointerId)) return;
  if (pt.size === 1 && moved <= 7) act(e.clientX, e.clientY);
  pt.delete(e.pointerId);
  pinch = 0;
};
cv.onpointercancel = e => {
  pt.delete(e.pointerId);
  pinch = 0;
};
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
  },
  { passive: false }
);
addEventListener('keydown', e => {
  /* the browser's own shortcuts are left alone, and so is Space on a button that has the focus */
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('dialog,input,select,textarea')) return;
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button,a')) return;
  const k = e.key,
    m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (m) {
    cam.x += (m[0] * 60) / cam.z;
    cam.y += (m[1] * 60) / cam.z;
    hold();
    manual();
  } else if (k === ' ') setSpeed(speed ? 0 : lastSpeed);
  else if (k === '+' || k === '=') zoomAt(W / 2, H / 2, 1.2);
  else if (k === '-') zoomAt(W / 2, H / 2, 1 / 1.2);
  else if (k === 'o' || (k === 'Escape' && lens)) setLens(lens ? '' : lensLast);
  else return;
  e.preventDefault();
});
document.querySelectorAll('[data-x]').forEach(b => (b.onclick = () => b.closest('dialog').close()));
$('bNew').onclick = () => $('dNew').showModal();
$('lands').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  $('dNew').close();
  start(null, (1 + Math.random() * 1e6) | 0, b.dataset.l);
};
