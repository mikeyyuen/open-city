/* Overlays: the City report's map layers laid over the live city, with a strip of buttons and a key in the dock. */
let lens = '',
  lensLast = 'poll';
const LSTEPS = 14,
  lensAt = new Uint8Array(A),
  lensPic = document.createElement('canvas'),
  /* the whole city fades behind an even sheet, so that the colours over it are easy to read */
  VEIL = 'rgba(240,240,234,.66)';
let lensInk = [''],
  lensT = -1e9,
  lensOf = '';
lensPic.width = lensPic.height = N;
/* What each tile shows, as a number into lensInk: 0 is nothing, and the rest the scale. The
   figures move slowly, so once a second is often enough. */
function lensFill() {
  const ink = TINT[lens],
    g = lensPic.getContext('2d'),
    im = g.createImageData(N, N),
    p = im.data,
    rgba = [];
  lensInk = [''];
  if (lens === 'guard') lensInk.push('rgba(46,139,61,.72)', 'rgba(16,92,110,.72)', 'rgba(138,90,43,.72)');
  else
    for (let k = 1; k <= LSTEPS; k++) {
      const v = k / LSTEPS,
        c = [236, 235, 226].map((q, j) => Math.round(q + (ink[j] - q) * (0.15 + v * 0.85)));
      lensInk.push(`rgba(${c},${(0.42 + v * 0.22).toFixed(2)})`);
    }
  for (const s of lensInk) rgba.push(s ? s.slice(5, -1).split(',').map(Number) : [0, 0, 0, 0]);
  for (let i = 0; i < A; i++) {
    const built = S.type[i] || S.road[i];
    let k = 0;
    if (lens === 'guard') k = belt[i] === 1 ? 1 : belt[i] === 2 ? 2 : keepOut(i) ? 3 : 0;
    else if (built || !water[i] || lens === 'poll') k = Math.round(layerValue(i, lens) * LSTEPS);
    lensAt[i] = k;
    const c = rgba[k];
    p[i * 4] = c[0];
    p[i * 4 + 1] = c[1];
    p[i * 4 + 2] = c[2];
    p[i * 4 + 3] = c[3] * 255;
  }
  g.putImageData(im, 0, 0);
}
function drawLens(ms) {
  if (!lens) return;
  if (lensOf !== lens || ms - lensT > 1000 || ms < lensT) {
    lensFill();
    lensOf = lens;
    lensT = ms;
  }
  X.save();
  region();
  X.fillStyle = VEIL;
  X.fill();
  X.restore();
  if (cam.z < 0.35) {
    X.save();
    X.transform(HW, HH, -HW, HH, 0, 0);
    X.drawImage(lensPic, 0, 0);
    X.restore();
  } else {
    /* Close up a picture of one pixel to the tile would be blurred, or ragged, so the tiles are drawn as shapes: one
       path for each colour, and neighbours along a row in one piece. */
    const v = view,
      paths = lensInk.map(() => null),
      d0 = Math.floor(v.T / HH) - 2,
      d1 = Math.ceil(v.B / HH) + 1,
      e0 = Math.floor(v.L / HW) - 2,
      e1 = Math.ceil(v.R / HW) + 2;
    for (let y = Math.max(0, Math.floor((d0 - e1) / 2)); y <= Math.min(N - 1, Math.ceil((d1 - e0) / 2)); y++) {
      const a = Math.max(0, d0 - y, e0 + y),
        b = Math.min(N - 1, d1 - y, e1 + y);
      for (let x = a; x <= b;) {
        const k = lensAt[y * N + x],
          from = x;
        while (++x <= b && lensAt[y * N + x] === k);
        if (!k) continue;
        const p = (paths[k] ??= new Path2D());
        p.moveTo((from - y) * HW, (from + y) * HH);
        p.lineTo((x - y) * HW, (x + y) * HH);
        p.lineTo((x - y - 1) * HW, (x + y + 1) * HH);
        p.lineTo((from - y - 1) * HW, (from + y + 1) * HH);
        p.closePath();
      }
    }
    paths.forEach((p, k) => {
      if (!p) return;
      X.fillStyle = lensInk[k];
      X.fill(p);
    });
  }
  if (lens !== 'transit') return;
  X.lineJoin = 'round';
  for (const [w, white] of [
    [5.5, 1],
    [3, 0]
  ])
    S.mags.forEach((L, k) => {
      X.strokeStyle = white ? '#fff' : LINE[S.mk[k] || 0][2];
      X.lineWidth = w / Math.min(1, cam.z * 1.4);
      X.beginPath();
      L.forEach((i, n) => {
        const q = scr((i % N) + 0.5, ((i / N) | 0) + 0.5);
        n ? X.lineTo(...q) : X.moveTo(...q);
      });
      X.stroke();
    });
}
const lensName = k => LAYERS.find(q => q[0] === k)[1];
/* what the info bar adds about a tile while an overlay is on */
function lensNote(i) {
  if (!lens || lens === 'guard') return '';
  const v = layerValue(i, lens),
    [, name, lo, hi] = LAYERS.find(q => q[0] === lens);
  if (!v && !(S.type[i] || S.road[i])) return '';
  if (lens === 'traffic' && !S.road[i]) return '';
  if ((lens === 'happy' || lens === 'crime') && !v) return `${name}: nobody lives near enough to say.`;
  return `${name} here: ${Math.round(v * 100)} on a scale from 0 (${lo}) to 100 (${hi}).`;
}
function setLens(k) {
  lens = k;
  if (k) lensLast = k;
  const b = $('bLens'),
    box = $('lens');
  b.setAttribute('aria-pressed', !!k);
  box.hidden = !k;
  if (k) {
    box.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q.dataset.lens === k));
    /* the strip scrolls sideways on a narrow screen: keep the chosen one in sight */
    const on = box.querySelector('[aria-pressed="true"]'),
      row = on.parentNode;
    row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    $('lensKey').innerHTML = layerKey(k);
  }
  if (sel >= 0) inspect(sel);
  uiRects();
}
$('lensRow').innerHTML = LAYERS.filter(l => l[0] !== 'build')
  .map(l => `<button data-lens="${l[0]}" aria-pressed="false">${l[1]}</button>`)
  .join('');
$('lensRow').onclick = e => {
  const b = e.target.closest('button');
  if (b) setLens(b.dataset.lens);
};
$('bLens').onclick = () => setLens(lens ? '' : lensLast);
