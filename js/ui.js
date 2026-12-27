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
function tell(a, b) {
  const d = document.createElement('div'),
    s = document.createElement('b');
  s.textContent = a;
  d.append(s, b ? ' ' + b : '');
  const o = $('info');
  if (o.textContent !== d.textContent) o.replaceChildren(...(a ? [d] : []));
}
function inspect(i) {
  const t = S.type[i],
    x = i % N,
    y = (i / N) | 0;
  const [c, b] = nearest(x, y),
    w = zone[i] ? 'in the ' + S.zones[zone[i] - 1].n + ' industrial estate' : b < 13 ? 'in ' + c.n : 'on the outskirts';
  if (rail[i]) return tell(S.road[i] ? 'Level crossing' : water[i] ? 'Railway bridge' : 'Railway', w + '.');
  if (S.road[i])
    return tell(
      S.road[i] === 2
        ? 'Trunk road'
        : water[i]
          ? 'Bridge'
          : magD[i] || stn[i]
            ? stn[i]
              ? 'Elevated railway station'
              : magD[i] > 15
                ? 'Street under the elevated railway'
                : 'Street under the maglev line'
            : 'Road',
      w + '.'
    );
  if (hill[i]) return tell(['Hill', 'Crag', 'Mountain'][hill[i] - 1], 'and too steep to build on.');
  if (water[i] && !t) return tell(wd[i] > 3 ? 'Open water' : 'Shallows', '');
  if (!t)
    return tell(
      sand[i] ? 'Beach' : forest[i] && !S.cut[i] ? 'Woodland' : 'Open land',
      S.plan && nu[i] > 1 ? 'kept clear as a buffer: too close to something noisy to build on.' : 'with nothing built on it yet.'
    );
  const n =
      t < 4
        ? NAMES[t][S.lvl[i]][S.vr[i] % 3]
        : t === 4
          ? PK[S.vr[i] % 12]
          : t === 5
            ? FM[(S.vr[i] % 40) % 10]
            : water[i] && S.vr[i] === 8
              ? 'Offshore wind turbine'
              : LM[S.vr[i] % 100],
    p = t === RES ? `, home to ${ppl(i)}` : t === COM ? `, ${JOBS[S.lvl[i]]} jobs` : t === IND ? `, ${IJ[S.lvl[i]]} jobs` : '';
  const h = (hash(x, y, 77) * 16) | 0,
    own = t === COM && S.lvl[i] < 3 ? `The ${N1[h]} ${N2[(hash(x, y, 78) * 16) | 0]}` : t === MARK ? LMN(S.vr[i], h) : '';
  tell(
    t === IND && S.vr[i] > 125 ? 'Listed ' + n.toLowerCase() : own || n,
    `${own && t === COM ? n.toLowerCase() + ' ' : ''}${w}, built in year ${S.yr[i]}${p}.${t === MARK && NOTE[S.vr[i] % 100] ? ' ' + NOTE[S.vr[i] % 100] : ''}${t === IND && S.vr[i] > 125 ? ' Kept as a historic exception.' : ''}`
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
  cv.setPointerCapture(e.pointerId);
  pt.set(e.pointerId, [e.clientX, e.clientY]);
  if (pt.size === 1) moved = 0;
  else moved = 99;
  pinch = 0;
};
cv.onpointermove = e => {
  const p = pt.get(e.pointerId);
  if (!p) return;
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
  if (e.target.closest('button,dialog')) return;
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
$('bLog').onclick = () => {
  const fm = v => Math.round(v).toLocaleString('en-GB'),
    n = S.cnt,
    E = S.e,
    src = l =>
      l
        .filter(q => q[0])
        .map(q => q[0] + ' ' + (q[0] > 1 ? q[2] : q[1]))
        .join(', ') || 'nothing built yet';
  $('sum').textContent =
    `${fm(S.pop)} people and ${fm(S.jobs)} jobs across ${S.cen.length} district${S.cen.length > 1 ? 's' : ''}, in the ${ERA[S.era].toLowerCase()}.`;
  const rows = [
    [
      'Power',
      'p',
      src([
        [n[14], 'power station', 'power stations'],
        [n[8], 'wind turbine', 'wind turbines'],
        [(n[37] / 6) | 0, 'solar farm', 'solar farms'],
        [n[38], 'nuclear station', 'nuclear stations'],
        [n[39], 'fusion reactor', 'fusion reactors'],
        [n[46], 'waste burner', 'waste burners']
      ])
    ],
    [
      'Water',
      'w',
      src([
        [n[32], 'water tower', 'water towers'],
        [n[41], 'waterworks', 'waterworks'],
        [n[43], 'desalination plant', 'desalination plants']
      ])
    ],
    ['Sewers', 's', src([[n[42], 'treatment works', 'treatment works']])],
    [
      'Rubbish',
      'r',
      src([
        [(n[44] / 4) | 0, 'landfill', 'landfills'],
        [n[45], 'recycling centre', 'recycling centres'],
        [n[46], 'waste burner', 'waste burners']
      ])
    ],
    ['Food', 'f', fm(S.farms) + ' fields' + (E.fi ? ', ' + fm(E.fi) + ' t imported' : '')]
  ];
  $('svc').innerHTML = rows
    .map(([t, k, d]) => {
      const [a, b] = S.sv[k] || [0, 0];
      return `<div class="sv"><span>${t}</span><i><b class="${b && a < b * 0.9 ? 'low' : ''}" style="width:${b ? Math.min(100, (a / b) * 100) : 0}%"></b></i><small>${b ? Math.round((a / b) * 100) + '% of what the city needs' : 'Not needed yet'}: ${d}</small></div>`;
    })
    .join('');
  $('tradeSum').textContent =
    `Exports ${fm(E.ex)} t and imports ${fm(E.im)} t a year. Routes are ${Math.round(((E.ex + E.im) / (E.cap || 1)) * 100)}% full. Treasury: ${fm(E.m)} crowns.`;
  $('trade').replaceChildren(
    ...S.out.map((o, k) => {
      const li = document.createElement('li'),
        b = document.createElement('b'),
        m = modes(o, k);
      b.textContent = o.n;
      li.append(
        b,
        m.length
          ? ' by ' + (m.length > 1 ? m.slice(0, -1).join(', ') + ' and ' : '') + m[m.length - 1] + ': sells ' + SELLS[o.s] + ', buys ' + BUYS[o.b] + '.'
          : ': no route yet.'
      );
      return li;
    })
  );
  $('plan').textContent = S.plan
    ? `Planning act passed in year ${S.plan}. ${S.zones.length} industrial estate${S.zones.length === 1 ? '' : 's'} set apart behind tree belts, ${S.mk.filter(Boolean).length} elevated railway line${S.mk.filter(Boolean).length === 1 ? '' : 's'}. ${fm(S.listed || 0)} old works are listed and stay as historic exceptions. ${fm(S.obj || 0)} homes are still closer to something noisy or dirty than people would like.`
    : 'No planning rules yet: homes, workshops and factories grow side by side.';
  $('list').replaceChildren(
    ...[...S.log].reverse().map(([y, t, x, z]) => {
      const l = document.createElement('li'),
        b = document.createElement('b'),
        s = document.createElement('span');
      b.textContent = 'Year ' + y;
      s.textContent = t;
      l.append(b, s);
      if (x != null) {
        const a = document.createElement('button');
        a.textContent = 'Show';
        a.onclick = () => {
          $('dLog').close();
          goTo(x, z);
        };
        l.append(a);
      }
      return l;
    })
  );
  $('goto').replaceChildren(
    ...[...S.cen, ...S.zones].map(c => {
      const b = document.createElement('button');
      b.textContent = c.n;
      b.onclick = () => {
        $('dLog').close();
        [cam.x, cam.y] = scr(c.x, c.y);
        cam.z = W < 600 ? 1.1 : 1.5;
        manual();
      };
      return b;
    })
  );
  $('dLog').showModal();
  const c = $('chart'),
    w = c.clientWidth,
    h = 110,
    d = [0, ...S.hist, S.pop],
    m = Math.max(...d, 1),
    p = d.map((v, i) => `${((i / (d.length - 1)) * w).toFixed(1)},${(h - 4 - (v / m) * (h - 12)).toFixed(1)}`).join(' ');
  c.setAttribute('viewBox', `0 0 ${w} ${h}`);
  c.innerHTML = `<polygon points="0,${h} ${p} ${w},${h}" fill="#00663b"/><polyline points="${p}" fill="none" stroke="#14201b" stroke-width="2"/>`;
  drawMap();
};
/* the whole region, one pixel per tile, turned to match the view */
function drawMap() {
  const m = $('mini'),
    w = m.clientWidth,
    d = Math.min(devicePixelRatio || 1, 2),
    o = document.createElement('canvas');
  m.width = w * d;
  m.height = (w / 2) * d;
  o.width = o.height = N;
  const g = o.getContext('2d'),
    im = g.createImageData(N, N),
    p = im.data,
    HOME = [0, [246, 205, 170], [240, 170, 140], [225, 130, 110], [200, 95, 90], [170, 60, 80], [120, 30, 70]];
  for (let i = 0; i < A; i++) {
    const t = S.type[i],
      c = S.road[i]
        ? [70, 80, 88]
        : rail[i]
          ? [40, 40, 40]
          : water[i]
            ? wd[i] > 3
              ? [20, 100, 122]
              : [70, 174, 180]
            : hill[i]
              ? hm[i] > 0.09
                ? [240, 244, 248]
                : [150, 150, 140]
              : t === RES
                ? HOME[S.lvl[i]]
                : t === COM
                  ? [63, 130, 200]
                  : t === IND
                    ? [150, 110, 170]
                    : t === PARK
                      ? [60, 150, 70]
                      : t === FARM
                        ? [222, 190, 80]
                        : t === MARK
                          ? [255, 210, 31]
                          : forest[i] && !S.cut[i]
                            ? [70, 140, 75]
                            : sand[i]
                              ? [239, 214, 153]
                              : [124, 186, 88];
    p[i * 4] = c[0];
    p[i * 4 + 1] = c[1];
    p[i * 4 + 2] = c[2];
    p[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const c = m.getContext('2d'),
    s = (w * d) / (2 * N),
    P = (x, y) => [(x - y) * s + (w * d) / 2, ((x + y) * s) / 2];
  c.imageSmoothingEnabled = false;
  c.setTransform(s, s / 2, -s, s / 2, (w * d) / 2, 0);
  c.drawImage(o, 0, 0);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.strokeStyle = '#fff';
  c.lineWidth = 3 * d;
  c.beginPath();
  [
    [0, 0],
    [W, 0],
    [W, H],
    [0, H]
  ].forEach(([a, b], k) => {
    const q = P(...toWorld(a, b));
    k ? c.lineTo(...q) : c.moveTo(...q);
  });
  c.closePath();
  c.stroke();
  c.strokeStyle = '#14201b';
  c.lineWidth = 1.2 * d;
  c.stroke();
}
$('mini').onclick = e => {
  const w = $('mini').clientWidth,
    s = w / (2 * N),
    u = (e.offsetX - w / 2) / s,
    v = e.offsetY / (s / 2),
    x = (u + v) / 2,
    y = (v - u) / 2;
  if (inn(x | 0, y | 0)) {
    $('dLog').close();
    goTo(x, y, W < 600 ? 0.7 : 1);
  }
};
