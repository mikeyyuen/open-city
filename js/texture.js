/* Ground texture: faint detail laid over the flat colour of a tile. Each kind has a few variants, drawn once as a
   see-through tile and then copied, and a tile always gets the same one. It all stays inside the tile, so it can
   make no seams, and it is left out when the ground is drawn too small for it to show. */
const TEXPX = 3,
  TEXN = 6;
let texOn = true;
const texes = new Map();
/* what each kind is made of. P(u, v) is a point on the tile, r a seeded random number */
const GRAIN = {
  grass(c, P, r) {
    const [lo, hi] = [
      ['#2f6b2a', '#e6f5a8'],
      ['#2a5c24', '#d8ee96'],
      ['#6b5220', '#ffe9a0'],
      ['#9fb4bd', '#ffffff']
    ][season];
    /* broad soft patches, then tufts */
    for (let k = 0; k < 3; k++) {
      const [x, y] = P(0.25 + r() * 0.5, 0.25 + r() * 0.5);
      c.globalAlpha = 0.05;
      c.fillStyle = k & 1 ? hi : lo;
      c.beginPath();
      c.ellipse(x, y, 5 + r() * 4, 2.4 + r() * 2, 0, 0, 7);
      c.fill();
    }
    c.lineWidth = 0.45;
    for (let k = 0; k < 15; k++) {
      const [x, y] = P(0.1 + r() * 0.84, 0.1 + r() * 0.84),
        h = 0.9 + r() * 1.1;
      c.globalAlpha = 0.2 + r() * 0.14;
      c.strokeStyle = r() < 0.6 ? lo : hi;
      c.beginPath();
      c.moveTo(x - 0.7, y - h * 0.8);
      c.lineTo(x, y);
      c.lineTo(x + 0.6, y - h);
      c.stroke();
    }
    if (season < 2 && r() < 0.5)
      for (let k = 0; k < 4; k++) {
        const [x, y] = P(0.15 + r() * 0.7, 0.15 + r() * 0.7);
        c.globalAlpha = 0.75;
        c.fillStyle = ['#ffffff', '#ffe36a', '#f4b6d2'][(r() * 3) | 0];
        c.fillRect(x, y, 0.8, 0.7);
      }
  },
  sand(c, P, r) {
    /* ripples blown by the wind */
    c.lineWidth = 0.5;
    for (let k = 0; k < 5; k++) {
      const v = 0.12 + k * 0.17 + r() * 0.05,
        a = 0.06 + r() * 0.3,
        b = a + 0.35 + r() * 0.25;
      for (const [o, col, al] of [
        [0, '#8a5a22', 0.17],
        [0.022, '#fff3cf', 0.24]
      ]) {
        c.globalAlpha = al;
        c.strokeStyle = col;
        c.beginPath();
        c.moveTo(...P(a, v + o));
        c.quadraticCurveTo(...P((a + b) / 2, v + o + 0.06), ...P(Math.min(0.94, b), v + o));
        c.stroke();
      }
    }
    for (let k = 0; k < 7; k++) {
      const [x, y] = P(0.08 + r() * 0.84, 0.08 + r() * 0.84);
      c.globalAlpha = 0.24;
      c.fillStyle = '#7a5226';
      c.fillRect(x, y, 0.7, 0.5);
    }
  },
  paving(c, P, r) {
    /* flagstones: thin joints, and a slab here and there a shade off the rest */
    for (let k = 0; k < 5; k++) {
      const u = ((r() * 5) | 0) / 5,
        v = ((r() * 5) | 0) / 5;
      c.globalAlpha = 0.09;
      c.fillStyle = r() < 0.5 ? '#5a4a30' : '#ffffff';
      c.beginPath();
      c.moveTo(...P(u + 0.01, v + 0.01));
      c.lineTo(...P(u + 0.19, v + 0.01));
      c.lineTo(...P(u + 0.19, v + 0.19));
      c.lineTo(...P(u + 0.01, v + 0.19));
      c.fill();
    }
    c.globalAlpha = 0.13;
    c.strokeStyle = '#4a3f2c';
    c.lineWidth = 0.4;
    c.beginPath();
    for (let k = 1; k < 5; k++) {
      c.moveTo(...P(k / 5, 0.03));
      c.lineTo(...P(k / 5, 0.97));
      c.moveTo(...P(0.03, k / 5));
      c.lineTo(...P(0.97, k / 5));
    }
    c.stroke();
  },
  water(c, P, r) {
    c.lineWidth = 0.5;
    c.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const [x, y] = P(0.18 + r() * 0.64, 0.18 + r() * 0.64),
        w = 1.4 + r() * 2.4;
      c.globalAlpha = 0.1 + r() * 0.12;
      c.strokeStyle = k & 1 ? '#0b4a5c' : '#e8fbff';
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x - w / 2, y - 0.9, x, y);
      c.quadraticCurveTo(x + w / 2, y + 0.7, x + w, y - 0.1);
      c.stroke();
    }
  },
  tar(c, P, r) {
    /* grit, and the odd mended patch; kept to the middle, which every road covers */
    for (let k = 0; k < 24; k++) {
      const [x, y] = P(0.25 + r() * 0.5, 0.25 + r() * 0.5);
      c.globalAlpha = 0.14;
      c.fillStyle = r() < 0.5 ? '#1c2328' : '#c9d2d6';
      c.fillRect(x, y, 0.6, 0.45);
    }
    if (r() < 0.4) {
      const u = 0.28 + r() * 0.2,
        v = 0.54 + r() * 0.06;
      c.globalAlpha = 0.16;
      c.fillStyle = '#1c2328';
      c.beginPath();
      c.moveTo(...P(u, v));
      c.lineTo(...P(u + 0.2, v));
      c.lineTo(...P(u + 0.2, v + 0.12));
      c.lineTo(...P(u, v + 0.12));
      c.fill();
    } else if (r() < 0.4) {
      const [x, y] = P(0.36, 0.64);
      c.globalAlpha = 0.35;
      c.fillStyle = '#20282d';
      c.beginPath();
      c.ellipse(x, y, 1.6, 0.8, 0, 0, 7);
      c.fill();
    }
  }
};
function texture(ctx, x, y, kind) {
  if (!texOn) return;
  const v = (hash(x, y, 57) * TEXN) | 0,
    key = kind + v + (kind === 'grass' ? season : '');
  let t = texes.get(key);
  if (!t) {
    t = document.createElement('canvas');
    t.width = 2 * HW * TEXPX;
    t.height = 2 * HH * TEXPX;
    const c = t.getContext('2d');
    c.scale(TEXPX, TEXPX);
    let q = v * 7919 + kind.length * 104729;
    GRAIN[kind](
      c,
      (a, b) => [HW + (a - b) * HW, (a + b) * HH],
      () => {
        q = (Math.imul(q ^ (q >>> 15), 2246822507) + 0x9e3779b9) | 0;
        return ((q ^ (q >>> 13)) >>> 0) / 4294967296;
      }
    );
    texes.set(key, t);
  }
  ctx.drawImage(t, (x - y) * HW - HW, (x + y) * HH, 2 * HW, 2 * HH);
}
