/* The City report: a tab per subject, a map with data layers, and small charts of the city's history. */
const fmt = v => Math.round(v).toLocaleString('en-GB'),
  pct = v => Math.round(clamp(v || 0, 0, 1) * 100) + '%',
  plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many || one + 's'}`,
  esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const count = l =>
  l
    .filter(q => q[0])
    .map(q => plural(q[0], q[1], q[2]))
    .join(', ') || 'nothing built yet';
const h3 = t => `<h3>${t}</h3>`,
  para = t => `<p class="key">${t}</p>`;
/* a labelled meter; low values are marked by a word as well as by colour */
const meter = (label, v, note, low = 0.5, bad = 'low') =>
  `<div class="sv"><span>${label}</span><i><b class="${v < low ? 'low' : ''}" style="width:${pct(v)}"></b></i><small>${pct(v)}${v < low ? ` (${bad})` : ''}${note ? ': ' + note : ''}</small></div>`;
const facts = rows =>
  `<dl class="facts">${rows
    .filter(Boolean)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('')}</dl>`;
const showBtn = (x, y, t = 'Show', z = 0) => `<button data-go="${x},${y},${z}">${esc(t)}</button>`;

/* ---------- map layers ---------- */
const LAYERS = [
  ['build', 'Buildings', '', ''],
  ['value', 'Land value', 'cheap', 'dear'],
  ['happy', 'Happiness', 'unhappy', 'happy'],
  ['poll', 'Pollution', 'clean', 'foul'],
  ['crime', 'Crime', 'safe', 'troubled'],
  ['traffic', 'Traffic', 'quiet', 'jammed'],
  ['transit', 'Public transport', 'none nearby', 'on the doorstep'],
  ['air', 'Air rights', '', ''],
  ['guard', 'Protected land', '', '']
];
/* layers of plain categories: a colour and a name each, and which one a tile is in, counting from 1 */
const SORTS = {
  guard: [
    ['#2e8b3d', 'Green belt'],
    ['#105c6e', 'Nature reserve'],
    ['#8a5a2b', 'Conservation area']
  ],
  air: [
    ['#8a5a2b', 'Sold, stays low'],
    ['#2f5fa8', 'Bought, or merged plots'],
    ['#e0a92e', 'Storeys to sell']
  ]
};
const sortOf = (k, i) => (k === 'air' ? airState(i) : belt[i] === 1 ? 1 : belt[i] === 2 ? 2 : keepOut(i) ? 3 : 0);
let layer = 'build';
const TINT = { value: [122, 62, 10], happy: [16, 92, 58], poll: [84, 40, 110], crime: [140, 24, 36], traffic: [150, 60, 0], transit: [18, 70, 140] };
const HOME = [0, [246, 205, 170], [240, 170, 140], [225, 130, 110], [200, 95, 90], [170, 60, 80], [120, 30, 70]];
function mapColour(i) {
  if (S.road[i]) return [70, 80, 88];
  if (rail[i]) return [40, 40, 40];
  if (water[i]) return wd[i] > 3 ? [20, 100, 122] : [70, 174, 180];
  if (hill[i]) return hm[i] > 0.09 ? [240, 244, 248] : [150, 150, 140];
  switch (S.type[i]) {
    case RES:
      return HOME[lvlOf(i)];
    case COM:
      return [63, 130, 200];
    case IND:
      return [150, 110, 170];
    case PARK:
      return [60, 150, 70];
    case FARM:
      return [222, 190, 80];
    case MARK:
      return [255, 210, 31];
  }
  return forest[i] && !S.cut[i] ? [70, 140, 75] : sand[i] ? [239, 214, 153] : dry ? [222, 184, 126] : [124, 186, 88];
}
/* a neighbourhood figure at one tile, shading from the middle of one cell to the next; with `lived`, only cells where
   people live have a say */
function cellAt(a, i, lived) {
  const u = ((i % N) + 0.5) / 8 - 0.5,
    v = (((i / N) | 0) + 0.5) / 8 - 0.5,
    x = Math.floor(u),
    y = Math.floor(v);
  let t = 0,
    w = 0;
  for (let k = 0; k < 4; k++) {
    const p = clamp(x + (k & 1), 0, CN - 1),
      q = clamp(y + (k >> 1), 0, CN - 1),
      c = q * CN + p;
    if (lived && !cell.pop[c]) continue;
    const f = (k & 1 ? u - x : 1 - u + x) * (k >> 1 ? v - y : 1 - v + y);
    t += a[c] * f;
    w += f;
  }
  return w ? t / w : 0;
}
function layerValue(i, layer) {
  const c = cellOf(i);
  switch (layer) {
    case 'value':
      return S.type[i] || S.road[i] ? clamp(val[i] / 1.3, 0, 1) : 0;
    case 'happy':
      return cell.pop[c] ? clamp((cellAt(cell.happy, i, 1) - 0.25) / 0.6, 0.06, 1) : 0;
    case 'poll':
      return clamp(cellAt(cell.poll, i) / 14, 0, 1);
    case 'crime':
      return cell.pop[c] ? clamp(cellAt(cell.crime, i, 1) / 0.6, 0.06, 1) : 0;
    case 'traffic':
      return S.road[i] ? clamp(traffic[i] / 1.4, 0.06, 1) : 0;
    case 'transit':
      return S.type[i] || S.road[i] ? cellAt(cell.transit, i) : 0;
  }
  return 0;
}
/* the whole region, one pixel per tile, turned to match the view */
function drawMap() {
  const m = $('mini');
  if (!m) return;
  const w = m.clientWidth,
    d = Math.min(devicePixelRatio || 1, 2),
    o = document.createElement('canvas');
  m.width = w * d;
  m.height = (w / 2) * d;
  o.width = o.height = N;
  const g = o.getContext('2d'),
    im = g.createImageData(N, N),
    p = im.data,
    ink = TINT[layer];
  for (let i = 0; i < A; i++) {
    let c;
    if (layer === 'build') c = mapColour(i);
    else {
      c = water[i] && !S.road[i] ? [203, 222, 227] : hill[i] ? [214, 216, 210] : [240, 240, 234];
      if (SORTS[layer]) {
        const s = sortOf(layer, i);
        if (s) c = rgb(SORTS[layer][s - 1][0]);
        else if (S.type[i] || S.road[i]) c = [196, 196, 188];
      } else {
        if (S.type[i] || S.road[i]) c = [222, 221, 212];
        const v = layerValue(i, layer);
        if (v > 0) c = c.map((q, k) => q + (ink[k] - q) * (0.12 + v * 0.88));
      }
    }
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
  if (layer === 'transit' || layer === 'build')
    S.mags.forEach((L, k) => {
      const [, , col] = LINE[S.mk[k] || 0];
      c.strokeStyle = col;
      c.lineWidth = (layer === 'transit' ? 2 : 1) * d;
      c.beginPath();
      L.forEach((i, n) => {
        const q = P((i % N) + 0.5, ((i / N) | 0) + 0.5);
        n ? c.lineTo(...q) : c.moveTo(...q);
      });
      c.stroke();
    });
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
  c.strokeStyle = '#fff';
  c.lineWidth = 3 * d;
  c.stroke();
  c.strokeStyle = '#14201b';
  c.lineWidth = 1.2 * d;
  c.stroke();
  $('mapKey').innerHTML = layerKey(layer);
  $('toLens').hidden = layer === 'build';
}
/* the key to a layer's colours */
function layerKey(k) {
  const l = LAYERS.find(q => q[0] === k);
  return k === 'build'
    ? 'Homes run from peach to deep red as they get taller. Offices are blue, industry purple and landmarks yellow.'
    : SORTS[k]
      ? SORTS[k].map(([c, n]) => `<span class="key"><b class="dot" style="background:${c}"></b>${n}</span> `).join('')
      : `<span class="ramp">${l[2]} <i style="background:linear-gradient(90deg,#efeee6,rgb(${TINT[k]}))"></i> ${l[3]}</span>`;
}

/* ---------- charts: one measure each, tap or hover to read a year ---------- */
let charts = [];
function chart(label, data, show, top, h = 74) {
  if (data.length < 3) return '';
  charts.push({ data, show, top, h });
  return `<figure class="ch"><figcaption>${label}<b>${show(data[data.length - 1])}</b></figcaption><svg data-ch="${charts.length - 1}" height="${h}" role="img" aria-label="${label} over time, now ${show(data[data.length - 1])}"></svg></figure>`;
}
function plotCharts(root) {
  root.querySelectorAll('svg[data-ch]').forEach(sv => {
    const { data, show, top, h } = charts[sv.dataset.ch],
      w = sv.clientWidth,
      lo = Math.min(0, ...data),
      hi = top ?? (Math.max(0, ...data) || 1),
      n = data.length - 1;
    const X1 = k => (k / n) * (w - 8) + 4,
      Y1 = v => h - 5 - ((v - lo) / (hi - lo || 1)) * (h - 12),
      pts = data.map((v, k) => X1(k).toFixed(1) + ',' + Y1(v).toFixed(1)).join(' ');
    sv.setAttribute('viewBox', `0 0 ${w} ${h}`);
    sv.innerHTML = `<polygon points="4,${Y1(0)} ${pts} ${w - 4},${Y1(0)}" fill="#00663b" opacity=".16"/><line x1="4" x2="${w - 4}" y1="${Y1(0)}" y2="${Y1(0)}" stroke="#14201b" opacity=".35"/><polyline points="${pts}" fill="none" stroke="#00663b" stroke-width="2" stroke-linejoin="round"/><g></g>`;
    const mark = sv.querySelector('g'),
      cap = sv.parentNode.querySelector('b'),
      span = year() - 1;
    sv.onpointermove = sv.onpointerdown = e => {
      const k = clamp(Math.round(((e.offsetX - 4) / (w - 8)) * n), 0, n);
      mark.innerHTML = `<line x1="${X1(k)}" x2="${X1(k)}" y1="2" y2="${h - 4}" stroke="#14201b" stroke-width="1"/><circle cx="${X1(k)}" cy="${Y1(data[k])}" r="4" fill="#00663b" stroke="#fff" stroke-width="2"/>`;
      cap.textContent = `Year ${Math.max(1, Math.round(span - n + k + 1 > 0 && n >= span - 1 ? k + 1 : (k / n) * span + 1))}: ${show(data[k])}`;
    };
    sv.onpointerleave = () => {
      mark.innerHTML = '';
      cap.textContent = show(data[n]);
    };
  });
}

/* ---------- tabs ---------- */
const TABS = {
  City() {
    const W = S.wel,
      P = S.pol,
      wage = S.mood > 0 ? 'booming' : S.mood < 0 ? 'in a slump' : 'steady';
    return (
      `<p>${plural(S.pop, 'person', 'people')} and ${plural(S.jobs, 'job')} across ${plural(S.cen.length, 'district')}, in the ${ERA[S.era].toLowerCase()}.</p>` +
      `<canvas id="mini" role="img" aria-label="Map of the whole region. Tap a spot to go there."></canvas><p class="key" id="mapKey"></p><p class="key">Tap the map to go there.</p>` +
      `<div class="chips" id="layers">${LAYERS.map(l => `<button data-layer="${l[0]}" aria-pressed="${l[0] === layer}">${l[1]}</button>`).join('')}</div>` +
      `<div class="row"><button id="toLens" hidden>Show on the city</button></div>` +
      h3('At a glance') +
      facts([
        ['Happiness', pct(W.happy)],
        ['Mayor', P.mayor ? `${esc(P.mayor)}, ${PARTY[P.party].n}` : 'None yet: the settlers decide together'],
        ['Business', wage],
        ['Visitors a year', fmt(S.guests || 0)],
        ['Life expectancy', S.ppl.life.toFixed(0) + ' years'],
        ['Next era', S.era < 9 ? `${ERA[S.era + 1]}, at about ${fmt(ERA_AT[S.era] * (1.12 - 0.3 * S.ppl.edu))} people` : 'None that anyone has imagined yet']
      ]) +
      chart('Population', S.hist, fmt, null, 100)
    );
  },
  People() {
    const P = S.ppl,
      W = S.wel,
      grown = Math.max(0, P.n - P.kid - P.old);
    return (
      facts([
        ['Children', `${fmt(P.kid)} (${pct(P.kid / (P.n || 1))})`],
        ['Working age', `${fmt(grown)} (${pct(grown / (P.n || 1))})`],
        ['Retired', `${fmt(P.old)} (${pct(P.old / (P.n || 1))})`],
        ['Born last year', fmt(P.born)],
        ['Died last year', fmt(P.died)],
        [P.moved < 0 ? 'Moved away' : 'Moved in', fmt(Math.abs(P.moved))],
        ['Out of work', (S.jobless * 100).toFixed(1) + '%'],
        ['Commute in from outside', fmt(P.inn)]
      ]) +
      h3('How people are doing') +
      meter('Happy', W.happy || 0, '', 0.45) +
      meter('Schooling', P.edu, 'how far people get with their education', 0.35) +
      meter('Health', P.hea, `life expectancy ${P.life.toFixed(0)}`, 0.35) +
      meter('Safety', 1 - (W.crime || 0), 'freedom from crime', 0.65) +
      meter('Clean air', 1 - (W.poll || 0), '', 0.65) +
      h3('Over the years') +
      chart('Happiness', S.hh.happy, pct, 1) +
      chart('Clean air', S.hh.air, pct, 1) +
      chart('Schooling', S.hh.edu, pct, 1)
    );
  },
  Services() {
    const n = S.cnt,
      E = S.e;
    const rows = [
      [
        'Power',
        'p',
        count([
          [n[14], 'power station'],
          [n[8], 'wind turbine'],
          [(n[37] / 6) | 0, 'solar farm'],
          [n[38], 'nuclear station'],
          [n[39], 'fusion reactor'],
          [n[46], 'waste burner'],
          [n[70], 'battery store'],
          [n[89], 'star beam']
        ])
      ],
      [
        'Water',
        'w',
        count([
          [n[32], 'water tower'],
          [n[41], 'waterworks', 'waterworks'],
          [n[43], 'desalination plant']
        ])
      ],
      ['Sewers', 's', count([[n[42], 'treatment works', 'treatment works']])],
      [
        'Rubbish',
        'r',
        count([
          [(n[44] / 4) | 0, 'landfill'],
          [n[45], 'recycling centre'],
          [n[46], 'waste burner']
        ])
      ],
      ['Food', 'f', plural(S.farms, 'field') + (E.fi ? ', ' + fmt(E.fi) + ' t imported' : '')]
    ];
    return (
      para('Supplies are shown against what the city needs. The bars for public services show how many people live within reach of one.') +
      rows
        .map(([t, k, d]) => {
          const [a, b] = S.sv[k] || [0, 0];
          return `<div class="sv"><span>${t}</span><i><b class="${b && a < b * 0.9 ? 'low' : ''}" style="width:${b ? Math.min(100, (a / b) * 100) : 0}%"></b></i><small>${b ? Math.round((a / b) * 100) + '% of what the city needs' : 'Not needed yet'}: ${d}</small></div>`;
        })
        .join('') +
      h3('Public services') +
      SERV.map(s =>
        S.pop < s.from && !n[s.k]
          ? `<div class="sv"><span>${s.name}</span><i></i><small>Not needed yet</small></div>`
          : meter(s.name, S.wel[s.id] || 0, n[s.k] + ' built', 0.45)
      ).join('')
    );
  },
  Money() {
    const E = S.e,
      line = E.bud || [];
    return (
      `<p>The treasury holds ${fmt(E.m)} crowns. ${E.net >= 0 ? `It took in ${fmt(E.net)} more than it spent` : `It spent ${fmt(-E.net || 0)} more than it took in`} last year, before building anything.</p>` +
      `<table>${line.map(([k, v]) => `<tr><td>${k}</td><td>${v < 0 ? '−' : '+'}${fmt(Math.abs(v))}</td></tr>`).join('')}</table>` +
      chart('Treasury', S.hh.money, v => (v < 0 ? '−' : '') + fmt(Math.abs(v))) +
      h3('Trade') +
      para(`Exports ${fmt(E.ex)} t and imports ${fmt(E.im)} t a year. Routes are ${Math.round(((E.ex + E.im) / (E.cap || 1)) * 100)}% full.`) +
      `<ul class="plain">${S.out
        .map((o, k) => {
          const m = modes(o, k),
            by = m.length > 1 ? m.slice(0, -1).join(', ') + ' and ' + m[m.length - 1] : m[0];
          return `<li><b>${o.n}</b> (${fmt(o.p || 1000)})${m.length ? ` by ${by}: sells ${SELLS[o.s]}, buys ${BUYS[o.b]}.` : ': no route yet.'}${o.deal ? ` <b>${{ pact: 'Trade pact', twin: 'Twin city', fair: 'Trade fair', tariff: 'Tariffs', strike: 'Dock strike' }[o.deal]}.</b>` : ''}</li>`;
        })
        .join('')}</ul>`
    );
  },
  Council() {
    const P = S.pol,
      laws = LAWS.filter(l => P.laws[l[0]]);
    if (!P.mayor) return para('There is no council yet. The first election comes once a few hundred people live here.');
    return (
      facts([
        ['Mayor', `${esc(P.mayor)}`],
        ['Party', `${PARTY[P.party].n}: ${PARTY[P.party].want}`],
        ['Approval', pct(P.appr)],
        ['Next election', 'Year ' + P.next]
      ]) +
      h3('The last vote') +
      P.votes
        .map(([k, v]) => `<div class="sv"><span>${PARTY[k].n}</span><i><b style="width:${v}%;background:${PARTY[k].c}"></b></i><small>${v}%</small></div>`)
        .join('') +
      h3('Laws in force') +
      (laws.length ? `<ul class="plain">${laws.map(l => `<li><b>${l[3]}</b>, year ${P.laws[l[0]]}. ${l[4]}</li>`).join('')}</ul>` : para('None yet.')) +
      h3('Past mayors') +
      `<ul class="plain">${[...P.past]
        .reverse()
        .slice(0, 12)
        .map(([y, m, k]) => `<li><b>${esc(m)}</b>, elected in year ${y} for the ${PARTY[k].n}</li>`)
        .join('')}</ul>`
    );
  },
  Discoveries() {
    const next = TECH.filter(t => t[1] <= S.era && !knows(t[0])),
      got = [...S.tech]
        .reverse()
        .map(k => TECH.find(t => t[0] === k))
        .filter(Boolean);
    return (
      para(
        `Schools, the university and science parks bring discoveries. ${
          next.length
            ? 'Being worked on: ' +
              next
                .slice(0, 3)
                .map(t => t[2].toLowerCase())
                .join(', ') +
              '.'
            : 'Everything this era has to offer has been found.'
        }`
      ) + `<ul class="plain">${got.map(t => `<li><b>${t[2]}</b> <span class="key">${ERA[t[1]]}</span></li>`).join('')}</ul>`
    );
  },
  Places() {
    return (
      para('Every district, busiest first.') +
      [...S.cen]
        .sort((a, b) => b.p + b.j - a.p - a.j)
        .map(
          c =>
            `<div class="place"><div><b>${esc(c.n)}</b><small>${CHAR[c.ch] || 'Settling in'}. ${plural(c.p || 0, 'person', 'people')}, ${plural(c.j || 0, 'job')}. ${c.p ? `Happiness ${pct(c.h)}, crime ${pct(c.k)}, pollution ${pct(c.f)}.` : ''}</small></div>${showBtn(c.x, c.y)}</div>`
        )
        .join('') +
      (S.zones.length ? h3('Industrial estates') + `<div class="row">${S.zones.map(z => showBtn(z.x, z.y, z.n)).join('')}</div>` : '')
    );
  },
  Timeline() {
    return `<ol id="list">${[...S.log]
      .reverse()
      .map(([y, t, x, z]) => `<li><b>Year ${y}</b><span>${esc(t)}</span>${x != null ? showBtn(x, z) : ''}</li>`)
      .join('')}</ol>`;
  }
};
/* planning, transport and great works add their own tabs from their own files */
Object.assign(TABS, TABS_LATER);
let tab = 'City';
const ORDER = ['City', 'People', 'Services', 'Money', 'Travel', 'Planning', 'Council', 'Works', 'Discoveries', 'Places', 'Timeline'];
function openTab(t) {
  tab = TABS[t] ? t : 'City';
  charts = [];
  $('tabs').innerHTML = ORDER.filter(k => TABS[k])
    .map(k => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${k}</button>`)
    .join('');
  const box = $('page');
  box.innerHTML = TABS[tab]();
  plotCharts(box);
  if (tab === 'City') drawMap();
  $('dLog').scrollTop = 0;
  const b = $('tabs').querySelector('[aria-selected=true]');
  $('tabs').scrollLeft = b.offsetLeft - ($('tabs').clientWidth - b.offsetWidth) / 2;
}
$('tabs').onclick = e => {
  const b = e.target.closest('button');
  if (b) openTab(b.dataset.tab);
};
$('page').onclick = e => {
  const b = e.target.closest('button');
  if (b && b.dataset.layer) {
    layer = b.dataset.layer;
    press($('layers'), b);
    drawMap();
  } else if (b && b.id === 'toLens') {
    $('dLog').close();
    setLens(layer);
  } else if (b && b.dataset.go) {
    const [x, y, z] = b.dataset.go.split(',').map(Number);
    $('dLog').close();
    goTo(x, y, z || undefined);
  } else if (e.target.id === 'mini') {
    const w = e.target.clientWidth,
      s = w / (2 * N),
      u = (e.offsetX - w / 2) / s,
      v = e.offsetY / (s / 2),
      x = (u + v) / 2,
      y = (v - u) / 2;
    if (!inn(x | 0, y | 0)) return;
    $('dLog').close();
    goTo(x, y, W < 600 ? 0.7 : 1);
  }
};
$('bLog').onclick = () => {
  $('dLog').showModal();
  openTab(tab);
};
