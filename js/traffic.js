/* Road traffic: what drives on the streets in each era, what it looks like, and how it keeps its distance. */
/* Every vehicle is a few stacked boxes. Each look (kind, colour, heading, day or night) is drawn once onto a
   small canvas of its own and copied from there, so a street full of traffic costs one drawImage per vehicle.
   One canvas each, rather than one big sheet, because a browser copies a whole canvas again whenever it is
   drawn from after being drawn to. */
let VSC = 2.5;
const VW = 24,
  VH = 26,
  VBASE = VH - 8.5,
  TYRE = '#23272b',
  VGLASS = '#8fb7c9',
  LAMP = '#ffb52e',
  BLUE = '#2f6fd8';
const vMap = new Map();
/* paint: the ordinary run of car colours, commonest first, and how often each is seen */
const CARS = [
    '#f4f4ef',
    '#23272b',
    '#4a5157',
    '#7d868c',
    '#c3c9cc',
    '#27477f',
    '#2f5fa8',
    '#6fb1d8',
    '#e0483a',
    '#8a2f3a',
    '#f08a3c',
    '#ffd21f',
    '#2f6b52',
    '#3f9a78',
    '#9ccb4a',
    '#2a8f96',
    '#d9c7a3',
    '#7a5236',
    '#6b3f7a',
    '#e88fb0',
    '#a9dcc8',
    '#f3e6c4',
    '#c9a23a'
  ],
  CARW = [14, 11, 9, 9, 10, 6, 8, 3, 9, 3, 2, 2, 3, 2, 1, 2, 2, 2, 1, 1, 1, 1, 1],
  /* the fifties liked pastels */
  CARW_OLD = [5, 6, 3, 4, 3, 4, 5, 6, 7, 5, 2, 2, 5, 3, 1, 4, 5, 3, 1, 3, 7, 8, 1],
  VANS = ['#f4f4ef', '#f4f4ef', '#c3c9cc', '#e0483a', '#ffd21f', '#2f5fa8', '#3f9a78', '#23272b', '#f08a3c', '#7a5236'],
  HAUL = ['#f4f4ef', '#f3e6c4', '#d2533b', '#2f5fa8', '#3f9a78', '#ffd21f', '#f08a3c', '#7d868c', '#2a8f96', '#6b3f7a', '#7a5236', '#27477f'],
  CABS = ['#f4f4ef', '#e0483a', '#2f5fa8', '#ffd21f', '#3f9a78', '#23272b'],
  BOXES = ['#d2533b', '#e9c46a', '#2f5fa8', '#3f9a78', '#f08a3c', '#8a2f3a', '#2a8f96', '#7d868c'],
  BUSES = ['#d8352b', '#d8352b', '#2f7d4f', '#2f5fa8', '#7a2e36', '#f2b632', '#2a8f96'],
  HORSES = ['#7a5236', '#2e2a28', '#b9b4ab', '#a5633a'],
  LOADS = [
    ['#e3c45a', 3.2],
    ['#d8cdb4', 2],
    ['#8b5a3c', 2.4],
    ['#efe9da', 3.6],
    ['', 0]
  ],
  COACHES = ['#23272b', '#5e2a2a', '#234a3a', '#1f3a66', '#6b4a2e'],
  VINTAGE = ['#23272b', '#23272b', '#23272b', '#5e2a2a', '#234a3a', '#1f3a66', '#f3e6c4', '#7d868c', '#8a2f3a'],
  NEON = ['#3fe0ff', '#ff5ad1', '#a6ff4d', '#ffb52e', '#9a7bff', '#ffffff'],
  SHELL = ['#f4f6f5', '#c9d2d6', '#3a4148'];
/* a column of boxes on one footprint: z, colour, z, colour, z ... */
const pile = (a0, a1, w, ...q) => {
  const o = [];
  for (let k = 0; k + 2 < q.length; k += 2) if (q[k + 1]) o.push([a0, a1, w, q[k], q[k + 2], q[k + 1]]);
  return o;
};
const tyres = (a0, a1, w, z = 0.9) => [a0, a1, w, 0, z, TYRE];
/* the body of an ordinary car: length, width, height of the waist, where the cabin sits and how tall it is */
const carBody = (L, W, zb, c0, c1, zc) => c => [
  [tyres(-L, L, W - 0.004), [-L, L, W, 0.9, zb, c], [c0, c1, W - 0.008, zb, zc, 'G'], [c0 + 0.004, c1 - 0.004, W - 0.008, zc, zc + 0.45, c]]
];
const horse = h => [
  [0.12, 0.23, 0.018, 0, 1.9, mix(h, '#000000', 0.25)],
  [0.11, 0.24, 0.028, 1.9, 4.4, h],
  [0.21, 0.27, 0.019, 4.4, 5.9, h]
];
const cabOf = (a0, a1, w, z0, c) => [...pile(a0, a1, w, z0, c, z0 + 2.4, 'G', z0 + 4.3), [a0, a1 - 0.006, w, z0 + 4.3, z0 + 4.9, c]];
/* kinds: L half length (for keeping a distance), v speed range, n colours to choose from, lit: front, rear and
   width of the lamps, top: where a blue light sits, make: groups of boxes from back to front */
const VK = [];
const kindOf = o => VK.push(o) - 1;
const K_SALOON = kindOf({ L: 0.125, v: [1.1, 1.8], pal: CARS, lit: [0.125, 0.125, 0.06], make: c => carBody(0.125, 0.06, 2.7, -0.085, 0.04, 4.3)(CARS[c]) }),
  K_HATCH = kindOf({ L: 0.105, v: [1.1, 1.7], pal: CARS, lit: [0.105, 0.105, 0.058], make: c => carBody(0.105, 0.058, 2.7, -0.1, 0.03, 4.4)(CARS[c]) }),
  K_SUV = kindOf({ L: 0.125, v: [1.1, 1.7], pal: CARS, lit: [0.125, 0.125, 0.062], make: c => carBody(0.125, 0.062, 3.2, -0.118, 0.045, 5.1)(CARS[c]) }),
  K_SPORT = kindOf({
    L: 0.125,
    v: [1.6, 2.2],
    pal: CARS,
    lit: [0.125, 0.125, 0.06],
    make: c => [
      [
        tyres(-0.125, 0.125, 0.056, 0.7),
        [-0.125, 0.125, 0.06, 0.7, 2.2, CARS[c]],
        [-0.07, 0.015, 0.048, 2.2, 3.3, 'G'],
        [-0.066, 0.011, 0.048, 3.3, 3.6, CARS[c]]
      ]
    ]
  }),
  K_TAXI = kindOf({
    L: 0.125,
    v: [1.1, 1.6],
    pal: ['#1d1f22', '#1d1f22', '#3a2a4a'],
    lit: [0.125, 0.125, 0.06],
    make: (c, K) => [[...carBody(0.125, 0.06, 2.9, -0.095, 0.04, 4.7)(K.pal[c])[0], [-0.04, -0.01, 0.022, 5.15, 5.75, '!' + LAMP]]]
  }),
  K_VAN = kindOf({
    L: 0.155,
    v: [1, 1.5],
    pal: VANS,
    lit: [0.155, 0.155, 0.064],
    make: c => [
      [tyres(-0.155, 0.05, 0.06), [-0.155, 0.05, 0.064, 0.9, 6.2, VANS[c]]],
      [tyres(0.05, 0.155, 0.06), ...cabOf(0.05, 0.155, 0.064, 0.9, VANS[c])]
    ]
  }),
  K_PICKUP = kindOf({
    L: 0.14,
    v: [1, 1.6],
    pal: CARS,
    lit: [0.14, 0.14, 0.06],
    make: c => [
      [tyres(-0.14, 0.01, 0.056), [-0.14, 0.01, 0.06, 0.9, 2.7, CARS[c], '#3a3f44']],
      [tyres(0.01, 0.14, 0.056), [0.01, 0.14, 0.06, 0.9, 2.8, CARS[c]], [0.01, 0.09, 0.054, 2.8, 4.5, 'G'], [0.014, 0.086, 0.054, 4.5, 4.9, CARS[c]]]
    ]
  }),
  K_LORRY = kindOf({
    L: 0.25,
    v: [0.9, 1.3],
    pal: HAUL,
    lit: [0.25, 0.25, 0.064],
    make: c => [
      [tyres(-0.25, 0.11, 0.062, 1.5), [-0.25, 0.11, 0.068, 1.5, 8, HAUL[c], mix(HAUL[c], '#ffffff', 0.35)]],
      [tyres(0.13, 0.25, 0.06, 1.5), ...cabOf(0.13, 0.25, 0.064, 1.5, CABS[c % 6])]
    ]
  }),
  K_TANKER = kindOf({
    L: 0.25,
    v: [0.9, 1.2],
    pal: CABS,
    lit: [0.25, 0.25, 0.064],
    make: c => [
      [
        tyres(-0.25, 0.11, 0.06, 1.5),
        [-0.25, 0.11, 0.064, 1.5, 2.2, '#3a3f44'],
        [-0.25, 0.11, 0.058, 2.2, 6.4, '#cfd6d9'],
        [-0.25, 0.11, 0.032, 6.4, 7, '#e9eef0']
      ],
      [tyres(0.13, 0.25, 0.06, 1.5), ...cabOf(0.13, 0.25, 0.064, 1.5, CABS[c])]
    ]
  }),
  K_BOX = kindOf({
    L: 0.25,
    v: [0.9, 1.3],
    pal: BOXES,
    lit: [0.25, 0.25, 0.064],
    make: c => [
      [tyres(-0.25, 0.11, 0.06, 1.5), [-0.25, 0.11, 0.064, 1.5, 2.3, '#3a3f44'], [-0.24, 0.1, 0.062, 2.3, 7.6, BOXES[c], mix(BOXES[c], '#ffffff', 0.2)]],
      [tyres(0.13, 0.25, 0.06, 1.5), ...cabOf(0.13, 0.25, 0.064, 1.5, CABS[(c * 5 + 1) % 6])]
    ]
  }),
  K_DECKER = kindOf({
    L: 0.2,
    v: [0.8, 1.1],
    pal: BUSES,
    lit: [0.2, 0.2, 0.066],
    make: c => [[tyres(-0.2, 0.2, 0.062, 1), ...pile(-0.2, 0.2, 0.068, 1, BUSES[c], 3, 'B', 4.6, BUSES[c], 5.6, 'B', 7.3, mix(BUSES[c], '#ffffff', 0.25), 7.9)]]
  }),
  K_BUS = kindOf({
    L: 0.2,
    v: [0.8, 1.15],
    pal: BUSES,
    lit: [0.2, 0.2, 0.066],
    make: c => [[tyres(-0.2, 0.2, 0.062, 1), ...pile(-0.2, 0.2, 0.068, 1, BUSES[c], 3.2, 'B', 5.3, '#f3efe4', 6)]]
  }),
  K_COACH = kindOf({
    L: 0.23,
    v: [1, 1.4],
    pal: BUSES,
    lit: [0.23, 0.23, 0.066],
    make: c => [[tyres(-0.23, 0.23, 0.062, 1), ...pile(-0.23, 0.23, 0.068, 1, BUSES[c], 2.4, '#f4f4ef', 3.6, 'G', 5.6, '#f4f4ef', 6.3)]]
  }),
  K_POLICE = kindOf({
    L: 0.125,
    v: [1.2, 1.8],
    pal: [''],
    lit: [0.125, 0.125, 0.06],
    top: 5.4,
    make: () => [
      [
        tyres(-0.125, 0.125, 0.056),
        ...pile(-0.125, 0.125, 0.06, 0.9, '#f4f4ef', 1.6, BLUE, 2.3, '#ffd21f', 2.8),
        [-0.095, 0.04, 0.052, 2.8, 4.4, 'G'],
        [-0.091, 0.036, 0.052, 4.4, 4.8, '#f4f4ef'],
        [-0.045, -0.015, 0.046, 4.8, 5.4, '!' + BLUE]
      ]
    ]
  }),
  K_AMBO = kindOf({
    L: 0.16,
    v: [1.1, 1.6],
    pal: [''],
    lit: [0.16, 0.16, 0.066],
    top: 7.1,
    make: () => [
      [tyres(-0.16, 0.05, 0.062), ...pile(-0.16, 0.05, 0.066, 0.9, '#f2e24a', 2.6, '#2f9a58', 3.6, '#f2e24a', 6.6)],
      [tyres(0.05, 0.16, 0.062), ...cabOf(0.05, 0.16, 0.066, 0.9, '#f2e24a'), [0.07, 0.1, 0.05, 5.8, 6.4, '!' + BLUE]]
    ]
  }),
  K_FIRE = kindOf({
    L: 0.22,
    v: [1.1, 1.6],
    pal: [''],
    lit: [0.22, 0.22, 0.066],
    top: 7.4,
    make: () => [
      [tyres(-0.22, 0.08, 0.062, 1.5), ...pile(-0.22, 0.08, 0.066, 1.5, '#d8352b', 3, '#f4f4ef', 3.5, '#d8352b', 6.2), [-0.2, 0.06, 0.03, 6.2, 7, '#cfd6d9']],
      [tyres(0.08, 0.22, 0.062, 1.5), ...cabOf(0.08, 0.22, 0.066, 1.5, '#d8352b'), [0.1, 0.13, 0.05, 6.4, 7, '!' + BLUE]]
    ]
  }),
  K_BIN = kindOf({
    L: 0.24,
    v: [0.5, 0.75],
    pal: ['#3f7a58', '#2a8f96', '#f08a3c'],
    lit: [0.21, 0.25, 0.06],
    make: (c, K) => [
      [[-0.25, -0.2, 0.06, 1.5, 5.2, mix(K.pal[c], '#000000', 0.3)]],
      [tyres(-0.2, 0.09, 0.062, 1.5), [-0.2, 0.09, 0.066, 1.5, 7, K.pal[c]]],
      [tyres(0.1, 0.21, 0.06, 1.5), ...cabOf(0.1, 0.21, 0.064, 1.5, '#f4f4ef')]
    ]
  }),
  K_MOTO = kindOf({
    L: 0.06,
    v: [1.4, 2.1],
    pal: ['#23272b', '#e0483a', '#2f5fa8', '#ffd21f', '#f4f4ef', '#3f9a78'],
    lit: [0.06, 0.06, 0.012],
    make: (c, K) => [
      [
        [-0.065, 0.065, 0.014, 0, 1.7, TYRE],
        [-0.03, 0.035, 0.02, 1.7, 2.3, K.pal[c]],
        [-0.03, 0.015, 0.024, 2.3, 4.4, c ? K.pal[c] : '#4a5157'],
        [-0.012, 0.018, 0.018, 4.4, 5.6, K.pal[(c + 1) % 6]]
      ]
    ]
  }),
  K_CART = kindOf({
    L: 0.2,
    v: [0.45, 0.75],
    pal: 20,
    make: c => {
      const [lc, lh] = LOADS[c % 5];
      return [
        [
          [-0.13, 0.05, 0.056, 0, 1.3, '#5a4030'],
          [-0.14, 0.06, 0.05, 1.3, 2.8, '#b98a5e'],
          ...(lh ? [[-0.125, 0.03, 0.044, 2.8, 2.8 + lh, lc]] : []),
          [0.035, 0.06, 0.02, 2.8, 5.2, '#39434a']
        ],
        horse(HORSES[(c / 5) | 0])
      ];
    }
  }),
  K_COACH_H = kindOf({
    L: 0.2,
    v: [0.6, 0.95],
    pal: 20,
    make: c => {
      const b = COACHES[c % 5];
      return [
        [
          [-0.13, 0.04, 0.054, 0, 1.6, '#3a2a22'],
          [-0.13, 0.04, 0.05, 1.6, 3.2, b],
          [-0.11, 0.02, 0.048, 3.2, 4.6, 'G'],
          [-0.13, 0.04, 0.05, 4.6, 5.1, b],
          [0.045, 0.08, 0.03, 1.6, 5.3, '#39434a']
        ],
        horse(HORSES[(c / 5) | 0])
      ];
    }
  }),
  K_OMNI = kindOf({
    L: 0.22,
    v: [0.5, 0.7],
    pal: 16,
    make: c => {
      const b = ['#b8322a', '#2f7d4f', '#f2b632', '#27477f'][c % 4];
      return [
        [[-0.17, 0.05, 0.058, 0, 1.6, '#3a2a22'], ...pile(-0.17, 0.05, 0.056, 1.6, b, 3, 'B', 4.5, '#f3e6c4', 5), [-0.16, 0.04, 0.05, 5, 5.9, b]],
        horse(HORSES[(c / 4) | 0])
      ];
    }
  }),
  K_OLDCAR = kindOf({
    L: 0.115,
    v: [0.8, 1.2],
    pal: VINTAGE,
    lit: [0.115, 0.115, 0.05],
    make: c => [
      [
        [-0.115, 0.03, 0.054, 0, 1.2, TYRE],
        [-0.115, 0.03, 0.05, 1.2, 3.4, VINTAGE[c]],
        [-0.09, 0.025, 0.048, 3.4, 4.8, 'G'],
        [-0.1, 0.035, 0.052, 4.8, 5.2, '#23272b']
      ],
      [
        [0.03, 0.115, 0.054, 0, 1.2, TYRE],
        [0.03, 0.115, 0.04, 1.2, 2.9, VINTAGE[c]]
      ]
    ]
  }),
  K_OLDLORRY = kindOf({
    L: 0.17,
    v: [0.6, 0.9],
    pal: 15,
    lit: [0.17, 0.17, 0.05],
    make: c => {
      const b = ['#5e2a2a', '#234a3a', '#1f3a66', '#23272b', '#8a2f3a'][c % 5],
        [lc, lh] = LOADS[(c / 5) | 0];
      return [
        [
          [-0.17, 0.02, 0.056, 0, 1.3, TYRE],
          [-0.17, 0.02, 0.056, 1.3, 2.4, '#b98a5e'],
          [-0.16, 0.01, 0.05, 2.4, 2.4 + lh + 0.6, lc]
        ],
        [
          [0.02, 0.17, 0.054, 0, 1.3, TYRE],
          [0.02, 0.1, 0.052, 1.3, 3.4, b],
          [0.02, 0.1, 0.05, 3.4, 4.9, 'G'],
          [0.015, 0.105, 0.054, 4.9, 5.3, '#23272b'],
          [0.1, 0.17, 0.042, 1.3, 3, b]
        ]
      ];
    }
  }),
  K_OLDBUS = kindOf({
    L: 0.17,
    v: [0.6, 0.85],
    pal: ['#b8322a', '#2f7d4f', '#f2b632', '#27477f'],
    lit: [0.17, 0.17, 0.062],
    make: (c, K) => [
      [
        tyres(-0.17, 0.17, 0.06, 1.1),
        ...pile(-0.17, 0.17, 0.064, 1.1, K.pal[c], 2.8, 'B', 4.4, '#f3e6c4', 4.9),
        [-0.16, 0.12, 0.064, 4.9, 5.7, K.pal[c], '#6b5a48']
      ]
    ]
  }),
  K_POD = kindOf({
    L: 0.11,
    v: [1.3, 1.9],
    pal: 18,
    hover: 1,
    lit: [0.11, 0.11, 0.056],
    make: c => {
      const b = SHELL[(c / 6) | 0];
      return [
        [
          [-0.11, 0.11, 0.058, 1.4, 1.9, '!' + NEON[c % 6]],
          [-0.11, 0.11, 0.056, 1.9, 3.4, b],
          [-0.085, 0.07, 0.05, 3.4, 4.7, 'G'],
          [-0.075, 0.06, 0.05, 4.7, 5, b]
        ]
      ];
    }
  }),
  K_PODBUS = kindOf({
    L: 0.2,
    v: [0.9, 1.25],
    pal: 6,
    hover: 1,
    lit: [0.2, 0.2, 0.066],
    make: c => [[...pile(-0.2, 0.2, 0.068, 1.4, '!' + NEON[c], 1.9, '#f4f6f5', 3.2, 'B', 5.6, '#f4f6f5', 6.2)]]
  }),
  K_HAULPOD = kindOf({
    L: 0.22,
    v: [1, 1.4],
    pal: 12,
    hover: 1,
    lit: [0.22, 0.22, 0.066],
    make: c => {
      const b = ['#f4f6f5', '#3a4148'][(c / 6) | 0];
      return [
        [...pile(-0.22, 0.14, 0.068, 1.4, '!' + NEON[c % 6], 1.9, b, 7)],
        [...pile(0.14, 0.22, 0.068, 1.4, '!' + NEON[c % 6], 1.9, b, 4, 'G', 5.6, b, 7)]
      ];
    }
  });
/* what is on the road in each era: [kind, share], on ordinary streets and on trunk roads */
const MODERN = [
    [K_SALOON, 26],
    [K_HATCH, 18],
    [K_SUV, 14],
    [K_SPORT, 3],
    [K_TAXI, 5],
    [K_VAN, 11],
    [K_PICKUP, 3],
    [K_LORRY, 4],
    [K_TANKER, 1],
    [K_BOX, 2],
    [K_DECKER, 3.5],
    [K_BUS, 2],
    [K_COACH, 1],
    [K_POLICE, 0.8],
    [K_AMBO, 0.5],
    [K_FIRE, 0.3],
    [K_BIN, 0.6],
    [K_MOTO, 2.5]
  ],
  MODERN_TRUNK = [
    [K_SALOON, 22],
    [K_HATCH, 10],
    [K_SUV, 12],
    [K_SPORT, 3],
    [K_VAN, 12],
    [K_PICKUP, 3],
    [K_LORRY, 16],
    [K_TANKER, 5],
    [K_BOX, 10],
    [K_COACH, 4],
    [K_POLICE, 0.6],
    [K_MOTO, 2]
  ],
  FUTURE = [
    [K_POD, 40],
    [K_PODBUS, 7],
    [K_HAULPOD, 8],
    [K_SALOON, 8],
    [K_HATCH, 5],
    [K_SUV, 6],
    [K_SPORT, 2],
    [K_VAN, 5],
    [K_TAXI, 2],
    [K_DECKER, 2],
    [K_LORRY, 2],
    [K_POLICE, 0.8],
    [K_AMBO, 0.5],
    [K_FIRE, 0.3],
    [K_BIN, 0.5]
  ],
  FUTURE_TRUNK = [
    [K_POD, 34],
    [K_HAULPOD, 30],
    [K_PODBUS, 4],
    [K_SALOON, 6],
    [K_SUV, 5],
    [K_LORRY, 6],
    [K_BOX, 5],
    [K_POLICE, 0.6]
  ],
  FLEET = [
    0,
    [
      [K_CART, 9],
      [K_COACH_H, 1]
    ],
    [
      [K_CART, 5.5],
      [K_COACH_H, 3],
      [K_OMNI, 1.5]
    ],
    [
      [K_OLDCAR, 5.5],
      [K_OLDLORRY, 1.6],
      [K_OLDBUS, 1],
      [K_CART, 1.1],
      [K_MOTO, 0.5],
      [K_COACH_H, 0.3]
    ]
  ];
const fleet = trunk => (S.era < 4 ? FLEET[S.era] || FLEET[1] : S.era < 6 ? (trunk ? MODERN_TRUNK : MODERN) : trunk ? FUTURE_TRUNK : FUTURE);
/* one of a weighted list of [thing, weight] pairs, or an index from a list of weights */
function weighed(list, r) {
  let t = 0;
  for (const q of list) t += q[1];
  r *= t;
  for (const q of list) if ((r -= q[1]) < 0) return q[0];
  return list[list.length - 1][0];
}
function weighedIx(w, r) {
  let t = 0;
  for (const q of w) t += q;
  r *= t;
  for (let k = 0; k < w.length; k++) if ((r -= w[k]) < 0) return k;
  return w.length - 1;
}
const paintOf = (k, r) => {
  const p = VK[k].pal;
  if (p === CARS) return weighedIx(S.era === 4 ? CARW_OLD : CARW, r);
  return (r * (p.length || p)) | 0;
};

/* ---------- the sheet of vehicle pictures ---------- */
function vbox(g, d, b) {
  const [dx, dy] = DIR[d];
  let [a0, a1, w, z0, z1, col, top] = b,
    q = g;
  if (col === 'G') col = VGLASS;
  else if (col === 'B') {
    col = g.n ? '#ffe9b8' : VGLASS;
    q = g.day;
  } else if (col[0] === '!') {
    col = col.slice(1);
    q = g.day;
  }
  if (dx + dy < 0) [a0, a1] = [-a1, -a0];
  dx ? box(q, a0, -w, a1, w, z0, z1, col, top) : box(q, -w, a0, w, a1, z0, z1, col, top);
}
function vdraw(k, c, d, n) {
  const K = VK[k],
    cv2 = document.createElement('canvas');
  cv2.width = VW * VSC;
  cv2.height = VH * VSC;
  const x = cv2.getContext('2d'),
    g = { c: x, ox: VW / 2, oy: VBASE, n, w: 0 };
  g.day = { ...g, n: 0 };
  x.scale(VSC, VSC);
  const [dx, dy] = DIR[d],
    L = K.L,
    W = 0.07;
  /* a soft shadow on the road */
  x.fillStyle = n ? 'rgba(2,6,24,.3)' : 'rgba(12,30,40,.22)';
  x.beginPath();
  x.ellipse(g.ox + (K.hover ? 0 : 1), g.oy + 0.7, L * 27 + 1.5, W * 20 + 1.2, dx ? 0.464 : -0.464, 0, 7);
  x.fill();
  const groups = K.make(c, K);
  if (dx + dy < 0) groups.reverse();
  for (const grp of groups) for (const b of grp) vbox(g, d, b);
  if (K.lit) {
    /* lamps on whichever end faces the camera: headlamps going towards it, tail lamps going away */
    const fwd = d < 2,
      e = fwd ? K.lit[0] : K.lit[1],
      w = K.lit[2],
      z = K.hover ? 2.2 : 1.3,
      col = fwd ? (n ? '#fff6d0' : '#fbf6dc') : n ? '#ff4a3d' : '#b3261e';
    for (const s of w < 0.03 ? [0] : [-1, 1]) {
      const p0 = s * (w - 0.02) - 0.011,
        p1 = p0 + 0.022;
      if (n) {
        /* after dark the lamps are most of what you see of a car */
        const u = dx ? e : p0 + 0.011,
          v = dx ? p0 + 0.011 : e,
          hx = g.ox + (u - v) * HW,
          hy = g.oy + (u + v) * HH - z - 0.45,
          gr = x.createRadialGradient(hx, hy, 0, hx, hy, fwd ? 2.6 : 2.1);
        gr.addColorStop(0, fwd ? 'rgba(255,244,200,.75)' : 'rgba(255,70,55,.7)');
        gr.addColorStop(1, fwd ? 'rgba(255,244,200,0)' : 'rgba(255,70,55,0)');
        x.fillStyle = gr;
        x.fillRect(hx - 3, hy - 3, 6, 6);
      }
      poly(
        g,
        dx
          ? [
              [e, p0, z],
              [e, p1, z],
              [e, p1, z + 0.9],
              [e, p0, z + 0.9]
            ]
          : [
              [p0, e, z],
              [p1, e, z],
              [p1, e, z + 0.9],
              [p0, e, z + 0.9]
            ],
        col
      );
    }
  }
  return cv2;
}
/* the picture of a look, drawn the first time anybody needs it */
function vcell(k, c, d, n) {
  const key = ((((k << 6) | c) << 2) | d) * 2 + (n ? 1 : 0);
  let q = vMap.get(key);
  if (!q) {
    if (vMap.size > 1500) {
      for (const o of vMap.values()) o.width = 0;
      vMap.clear();
    }
    vMap.set(key, (q = vdraw(k, c, d, n)));
  }
  return q;
}
const vblit = (ctx, q, x, y) => ctx.drawImage(q, x - VW / 2, y - VBASE, VW, VH);
/* a moving vehicle, with its lights */
function vehicle(m, sx, sy) {
  const n = night > 0.5,
    K = VK[m.k];
  if (m.g < 0.4) X.globalAlpha = m.g * 2.5;
  if (night > 0.4 && K.lit) {
    const [dx, dy] = DIR[m.d];
    X.globalAlpha *= night * 0.9;
    X.drawImage(glow, sx + (dx - dy) * 7.2 - 9, sy + (dx + dy) * 3.6 - 6, 18, 12);
    X.globalAlpha = m.g < 0.4 ? m.g * 2.5 : 1;
  }
  vblit(X, vcell(m.k, m.c, m.d, n), sx, sy);
  if (m.hot && !calm) {
    /* blue lights */
    const on = ((now / 170 + m.q) | 0) & 1;
    if (n) {
      X.fillStyle = on ? 'rgba(80,150,255,.3)' : 'rgba(160,200,255,.16)';
      X.beginPath();
      X.arc(sx, sy - K.top, 5.5, 0, 7);
      X.fill();
    }
    X.fillStyle = on ? '#8fc0ff' : '#1f4fd0';
    X.fillRect(sx - 1.3, sy - K.top - 1, 2.6, 1.5);
  }
  if (m.g < 0.4) X.globalAlpha = 1;
}

/* bicycles keep off the wide roads */
const isLane = (x, y) => isRoad(x, y) && !isWide(id(x, y));
/* ---------- the traffic itself ---------- */
function newCar(i) {
  const x = i % N,
    y = (i / N) | 0,
    rd = S.road[i],
    fw = rd > 4 ? flowOf(i) : -1,
    d = fw < 0 ? (rnd() * 4) | 0 : fw;
  if (!isRoad(x, y) || !mayGo(x, y, d) || cars.length > 990) return;
  /* a wide road that ends not far ahead gives all its lanes to one street, so few set out towards an end */
  if (fw >= 0 && rnd() < 0.9) {
    let j = i,
      k = 0;
    while (k < 30 && S.way[j]) {
      const f = DIR[flowOf(j)],
        u = (j % N) + f[0],
        v = ((j / N) | 0) + f[1];
      if (!inn(u, v)) {
        k = 30;
        break;
      }
      j = id(u, v);
      k++;
    }
    if (k < 30) return;
  }
  /* not where the lanes are already filling up: what comes on to a wide road has to get off it again */
  if (fw >= 0) for (let l = 0; l < rd - 3; l++) if (lanes.has(laneKey(i, d, l)) || lanes.has(laneKey(i + DIR[d][0] + DIR[d][1] * N, d, l))) return;
  const trunk = rd === 2 || rd === 6,
    bike = rd === 3 && rnd() < 0.3 && law('cycle'),
    m = { x, y, d, nd: d, l: laneOn(i, d, (rnd() * 3) | 0), lc: 0, p: rnd() * 0.9, a: null, b: null, g: 0, s: 1, w: 0, j: 0, room: 9, q: (rnd() * 64) | 0 };
  if (bike) {
    m.bike = 1;
    m.v = 0.7 + rnd() * 0.25;
    m.st = 0.9;
    m.o = 0.29;
    m.c = COAT[(rnd() * COAT.length) | 0];
    m.L = 0;
  } else {
    const k = weighed(fleet(trunk), rnd()),
      K = VK[k],
      l = laneKey(i, d, m.l);
    /* not on top of somebody who is already there */
    const head = lanes.get(l) ?? -1;
    for (let j = head; j >= 0; j = laneNext[j]) if (Math.abs(cars[j].p - m.p) < cars[j].L + K.L + 0.15) return;
    laneNext[cars.length] = head;
    lanes.set(l, cars.length);
    m.k = k;
    m.c = paintOf(k, rnd());
    m.v = K.v[0] + rnd() * (K.v[1] - K.v[0]) + (trunk && K.lit ? 0.8 : 0);
    m.st = trunk ? 0.97 : K.L > 0.19 ? 0.82 : 0.72;
    m.o = laneAt(i, d, m.l);
    m.L = K.L;
    /* now and then one of the emergency services is in a hurry */
    if (K.top && rnd() < 0.45) {
      m.hot = 1;
      m.v += 0.7;
      m.st = 0.85;
    }
    m.nd = turn(m);
  }
  cars.push(m);
}
/* A driver decides which way to go at the next junction before getting there, so that the way in can be
   checked for room. Nobody turns into a dead end if there is anywhere else to go. -1 means nowhere at all. */
const through = (x, y, d) => x < 1 || y < 1 || x > N - 2 || y > N - 2 || mayGo(x, y, d) || mayGo(x, y, (d + 1) & 3) || mayGo(x, y, (d + 3) & 3);
const turnTo = [0, 0, 0];
function turn(m) {
  const x = m.x + DIR[m.d][0],
    y = m.y + DIR[m.d][1],
    here = inn(x, y) ? id(x, y) : -1,
    f = here >= 0 && isWide(here) ? flowOf(here) : -1;
  let n = 0,
    blind = -1,
    slip = -1,
    on = 0;
  for (let k = 0; k < 3; k++) {
    const d = (m.d + (k === 2 ? 3 : k)) & 3,
      ax = x + DIR[d][0],
      ay = y + DIR[d][1];
    if (here < 0 || !mayGo(x, y, d)) continue;
    /* nobody leaves a wide road from the far lane */
    if (f === m.d && d !== f && (k === 2 ? m.l > 0 : m.l < S.road[here] - 4)) continue;
    if (d === f) on = 1;
    if (f < 0 && isWide(id(ax, ay)) && flowOf(id(ax, ay)) === d) slip = d;
    if (through(ax, ay, d)) turnTo[n++] = d;
    else blind = d;
  }
  if (!n) return blind >= 0 ? blind : here >= 0 && mayGo(x, y, (m.d + 2) & 3) ? (m.d + 2) & 3 : -1;
  if (on && rnd() < 0.93) return f;
  /* where a wide road begins, most take it, or those coming off it have to share the streets with everybody */
  if (slip >= 0 && rnd() < 0.9) return slip;
  if (turnTo[0] === m.d && rnd() < m.st) return m.d;
  return turnTo[(rnd() * n) | 0];
}
/* move along the lane, turning as decided at each tile centre; false when the road has gone from under it */
function drive(m, dt) {
  /* never further than the room there is, however late the brakes went on */
  m.p += Math.min(dt * m.v * m.s * (S.road[id(m.x, m.y)] > 4 ? 1.35 + m.l * 0.22 : 1), Math.max(0, m.room - 0.03));
  while (m.p >= 1) {
    m.p -= 1;
    m.x += DIR[m.d][0];
    m.y += DIR[m.d][1];
    /* off the edge of the map, or out of road */
    if (m.nd < 0 || m.x < 1 || m.y < 1 || m.x > N - 2 || m.y > N - 2) return false;
    m.d = m.nd;
    /* a street has only lane 0, so whoever turns out of one into a wide road starts in the slow lane */
    m.l = laneOn(id(m.x, m.y), m.d, m.l);
    m.o = laneAt(id(m.x, m.y), m.d, m.l);
    m.nd = turn(m);
  }
  const dx = DIR[m.d][0],
    dy = DIR[m.d][1],
    tx = m.x + 0.5 + dx * m.p + dy * m.o,
    ty = m.y + 0.5 + dy * m.p - dx * m.o,
    k = Math.min(1, dt * m.v * 7);
  if (m.a == null) {
    m.a = tx;
    m.b = ty;
  }
  m.a += (tx - m.a) * k;
  m.b += (ty - m.b) * k;
  return isRoad(m.x, m.y);
}
/* Vehicles keep their distance. A lane is a tile and a heading, running from the middle of that tile to the
   middle of the next. Every frame the cars in each lane are chained together, and so are the cars making for
   each lane, so that two drivers turning into the same street from different sides do not arrive together. */
const laneKey = (i, d, l) => ((i << 2) | d) * 3 + l;
const lanes = new Map(),
  bound = new Map(),
  laneNext = new Int16Array(1024),
  boundNext = new Int16Array(1024);
/* how far it is from position p to the nearest vehicle ahead in a chain; k is the car asking */
function ahead(j, next, p, k, L) {
  let best = 9;
  for (; j >= 0; j = next[j]) {
    if (j === k) continue;
    const o = cars[j],
      gap = o.p - p;
    if ((gap > 0 || (gap === 0 && j < k)) && gap - o.L - L < best) best = gap - o.L - L;
  }
  return best;
}
/* is there room beside c in lane l, on this tile and on the ones before and after? */
function laneFree(c, l) {
  const [dx, dy] = DIR[c.d];
  for (const s of [-1, 0, 1]) {
    const x = c.x + dx * s,
      y = c.y + dy * s;
    if (!inn(x, y)) continue;
    const i = id(x, y);
    for (let j = lanes.get(laneKey(i, c.d, laneOn(i, c.d, l))) ?? -1; j >= 0; j = laneNext[j]) {
      const o = cars[j];
      if (o !== c && Math.abs(o.p + s - c.p) < o.L + c.L + (o.p + s < c.p ? 0.35 : 0.2)) return false;
    }
    /* and anybody about to turn into it */
    for (let j = bound.get(laneKey(i, c.d, laneOn(i, c.d, l))) ?? -1; j >= 0; j = boundNext[j]) {
      const o = cars[j];
      if (o !== c && Math.abs(o.p - 1 + s - c.p) < o.L + c.L + 0.35) return false;
    }
  }
  return true;
}
/* streets are quieter at night and fuller at either end of the working day */
function bustle() {
  let f = 1 - 0.5 * night;
  if (sky === 0) f += 0.35 * Math.max(0, 1 - Math.abs(clock - 0.08) / 0.07, 1 - Math.abs(clock - 0.47) / 0.06);
  return f * [0, 0.45, 0.6, 0.8, 1, 1, 1, 1, 1, 1][S.era];
}
/* How many vehicles the roads in view have room for. A motorway holds fewer to the tile than its lanes could take,
   because sooner or later all of them have to leave it by a single one. Counted afresh now and then. */
/* queues: the share of the vehicles in view that are standing still, lately. From a twelfth
   of them on fewer set out, and at over a quarter none do, until the streets have cleared a little */
let queues = 0,
  roomAt = 0,
  roomN = 0;
function roomInView() {
  if (roomAt-- > 0) return roomN;
  roomAt = 30;
  roomN = 4;
  for (const i of roads) if (inView(i % N, (i / N) | 0, 60)) roomN += S.road[i] > 4 ? 0.4 : 0.7;
  return roomN;
}
function streetTraffic(dt) {
  const near = cam.z > 0.55,
    area = Math.max(1, (W * H) / (cam.z * cam.z) / 576),
    want = calm
      ? 0
      : near
        ? Math.min(340, area * 0.2 * bustle(), roomInView() * bustle()) | 0
        : Math.min(420, (S.nr / 6 + Math.sqrt(S.pop) / 3) * bustle()) | 0,
    m = 120;
  if (cars.length > 1000) cars.length = 1000;
  let still = 0;
  for (const c of cars) if (c.s < 0.1) still++;
  const q = still / Math.max(12, cars.length);
  /* quick to notice a jam, and slow to believe that it has gone */
  queues += (q - queues) * Math.min(1, dt / (q > queues ? 2 : 25));
  lanes.clear();
  bound.clear();
  for (let k = 0; k < cars.length; k++) {
    const c = cars[k];
    if (c.bike) continue;
    const l = laneKey(c.y * N + c.x, c.d, c.l);
    laneNext[k] = lanes.get(l) ?? -1;
    lanes.set(l, k);
  }
  if (near)
    for (let k = 0; k < 40 && cars.length < want; k++) {
      const u = cam.x + (rnd() - 0.5) * (W / cam.z + m),
        v = cam.y + (rnd() - 0.5) * (H / cam.z + m),
        x = (u / HW + v / HH) >> 1,
        y = (v / HH - u / HW) >> 1;
      if (
        inn(x, y) &&
        S.road[id(x, y)] &&
        rnd() < 0.12 + traffic[id(x, y)] * 0.8 + (S.road[id(x, y)] === 2 ? 0.5 : isWide(id(x, y)) ? 0.4 : 0) &&
        rnd() < 1.4 - queues * 5
      )
        newCar(id(x, y));
    }
  else if (roads.length) for (let k = 0; k < 4 && cars.length < want; k++) newCar(roads[(rnd() * roads.length) | 0]);
  const n = cars.length;
  let moved = 0;
  for (let k = 0; k < n; k++) {
    const c = cars[k];
    if (c.bike || c.nd < 0) continue;
    const to = (c.y + DIR[c.d][1]) * N + c.x + DIR[c.d][0],
      t = laneKey(to, c.nd, laneOn(to, c.nd, c.l));
    c.t = t;
    boundNext[k] = bound.get(t) ?? -1;
    bound.set(t, k);
  }
  for (let k = 0; k < n; k++) {
    const c = cars[k];
    if (c.bike) continue;
    let gap = ahead(lanes.get(laneKey(c.y * N + c.x, c.d, c.l)) ?? -1, laneNext, c.p, k, c.L);
    /* held up by the one in front, in a queue, and not by the junction */
    const queued = gap < 0.06;
    if (c.nd >= 0) {
      /* nobody in the way on this stretch: is there room where it means to go next? */
      if (gap > 1) gap = ahead(lanes.get(c.t) ?? -1, laneNext, c.p - 1, -1, c.L);
      /* and near the junction, does somebody else get to that street first? */
      if (c.p > 0.45) gap = Math.min(gap, ahead(bound.get(c.t) ?? -1, boundNext, c.p, k, c.L));
    }
    /* on a wide road: pull out to pass, and back in again later. One driver a frame, so that no two take the same gap, and never going into a bend */
    if ((c.lc -= dt) <= 0 && !moved && c.nd === c.d && c.p < 0.8 && isWide(c.y * N + c.x)) {
      const to = gap < 0.5 ? c.l + 1 : c.l > 0 && rnd() < dt * 0.25 ? c.l - 1 : c.l;
      if (to !== c.l && laneOn(c.y * N + c.x, c.d, to) === to && laneFree(c, to)) {
        c.l = to;
        c.o = laneAt(c.y * N + c.x, c.d, to);
        c.lc = 1.6;
        moved = 1;
        c.nd = turn(c);
      }
    }
    let aim = clamp((gap - 0.05) / 0.22, 0, 1);
    c.room = gap;
    /* Held up for a while, a driver thinks again about which way to turn, which is what undoes most knots.
       One at the head of a queue that has still not moved after a long wait gives up and is gone, fading out as
       it faded in, and those behind move up. (It used to edge through regardless, straight through the others.) */
    if (aim < 0.05) {
      if (!queued) c.j += dt;
      if ((c.w += dt) > 2) {
        c.w = 0;
        if (c.p > 0.3) c.nd = turn(c);
      }
    } else c.j = c.w = 0;
    if (c.j > 10) c.out = 1;
    c.s += (aim - c.s) * Math.min(1, dt * (aim < c.s ? 9 : 3.5));
  }
  /* then everyone moves, and the list is packed down in place */
  let keep = 0;
  for (let k = 0; k < n; k++) {
    const c = cars[k];
    if (c.out) {
      if ((c.g = Math.min(c.g, 0.4) - dt) > 0) cars[keep++] = c;
      continue;
    }
    c.g += dt;
    if ((c.bike ? step(c, isLane, dt) : drive(c, dt)) && (!near || inView(c.x, c.y, m))) cars[keep++] = c;
  }
  cars.length = Math.min(keep, want + 60);
}

/* ---------- parked cars, painted onto the ground beside homes and shops ---------- */
const PARKED = [K_SALOON, K_HATCH, K_SUV, K_SALOON, K_HATCH, K_VAN, K_PICKUP, K_SPORT],
  PARKED_OLD = [K_OLDCAR, K_OLDCAR, K_OLDCAR, K_OLDLORRY],
  PARKED_NEW = [K_POD, K_POD, K_SALOON, K_HATCH, K_SUV, K_POD, K_VAN, K_POD];
function parked(ctx, x, y) {
  if (S.era < 3) return;
  const i = id(x, y),
    ew = roadAt(x + 1, y) && roadAt(x - 1, y),
    ns = roadAt(x, y + 1) && roadAt(x, y - 1);
  if (ew === ns || S.road[i] !== 1 || water[i] || rail[i] || tramD[i]) return;
  if (ew ? roadAt(x, y + 1) || roadAt(x, y - 1) : roadAt(x + 1, y) || roadAt(x - 1, y)) return;
  const kinds = S.era === 3 ? PARKED_OLD : S.era < 6 ? PARKED : PARKED_NEW,
    fill = S.era === 3 ? 0.45 : 1;
  /* far kerb first, so the near one is painted over it */
  for (const side of [-1, 1]) {
    const j = ew ? id(x, y + side) : id(x + side, y),
      t = S.type[j],
      share = (t === RES ? (S.lvl[j] > 2 ? 0.5 : 0.34) : t === COM ? 0.46 : t === IND ? 0.2 : t === MARK ? 0.25 : 0) * fill;
    if (!share) continue;
    for (const along of [0.27, 0.73]) {
      const h = hash(x * 2 + (along > 0.5 ? 1 : 0), y * 2 + (side > 0 ? 1 : 0), 91);
      if (h > share) continue;
      const k = kinds[(hash(x, y, 92 + side + (along > 0.5 ? 7 : 0)) * kinds.length) | 0],
        c = paintOf(k, hash(x + side, y, 93 + (along > 0.5 ? 5 : 0))),
        /* facing the way the traffic on that side goes */
        d = ew ? (side < 0 ? 0 : 2) : side > 0 ? 1 : 3,
        u = ew ? x + along : x + 0.5 + side * 0.232,
        v = ew ? y + 0.5 + side * 0.232 : y + along;
      vblit(ctx, vcell(k, c, d, 0), (u - v) * HW, (u + v) * HH);
    }
  }
}
