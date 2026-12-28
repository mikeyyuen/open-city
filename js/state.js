/* The city record `S`: a blank one, and defaults for fields that older saves lack. */
function defaults() {
  S.e ??= { m: 3000, ex: 0, im: 0, cap: 1500, f: 1, fi: 0, fu: 1, al: {} };
  S.sv ??= {};
  S.hw ??= [];
  S.way ??= new Uint8Array(A);
  S.ports ??= [];
  S.airs ??= S.air ? [S.air] : [];
  S.mags ??= [];
  S.pads ??= S.pad != null ? [S.pad] : [];
  /* airports and spaceports from before there were several generations of them */
  for (const P of S.airs) {
    P.g ??= 1;
    P.w ??= 3;
    P.t ??= 0;
    P.gt ??= P.ax ? [P.x + 3, P.y + 5] : [P.x + 5, P.y + 3];
    P.ln ??= [];
  }
  S.space ??= S.lz != null ? [{ x: (S.lz % N) - 1, y: (S.lz / N) | 0, ax: 0, n: 4, w: 2, g: 1, t: 0, gt: [(S.lz % N) - 1, (S.lz / N) | 0], ln: [] }] : [];
  S.wires ??= [];
  S.fill ??= [];
  S.era ??= 1;
  S.cnt ??= new Array(100).fill(0);
  S.farms ??= 0;
  S.gr ??= 1;
  S.ur ??= 0;
  S.zones ??= [];
  S.mk ??= [];
  if (!S.out) {
    const o = OUTN.map((n, k) => [hash(k, 7, 70), n])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 6);
    S.out = o.map(([h, n], k) => ({ n, side: k % 4, s: ((h * 997) % 6) | 0, b: ((h * 463) % 5) | 0, sea: /Port|Bay|mouth|harbour|pans|port/.test(n) }));
    if (!S.out.some(o => o.sea)) S.out[0].sea = true;
  }
  for (const c of S.cen) c.civ ??= 0;
  S.belt ??= new Uint8Array(A);
  belt = S.belt;
  S.won ??= [];
  S.res ??= [];
  S.ferry ??= [];
  S.deal ??= 1;
  S.wood ??= [];
  S.guests ??= 0;
  S.pace ??= 1;
  /* added in version 5 of the save format */
  S.wel ??= {};
  S.ppl ??= {
    n: 0,
    kid: 0,
    old: 0,
    edu: clamp(0.15 + S.era * 0.08, 0, 0.7),
    hea: clamp(0.25 + S.era * 0.07, 0, 0.7),
    life: 48,
    born: 0,
    died: 0,
    moved: 0,
    inn: 0
  };
  S.jobless ??= 0.05;
  /* big towers and air rights */
  S.lots ??= [];
  S.deals ??= [];
  S.airp ??= 1;
  S.airNow ??= { f: 0, m: 0 };
  S.boom ??= 1;
  S.tech ??= TECH.filter(t => t[1] < S.era).map(t => t[0]);
  S.rp ??= 0;
  S.pol ??= { party: '', mayor: '', appr: 0.55, laws: {}, past: [], terms: 0, votes: [] };
  S.hh ??= { happy: [], air: [], money: [], edu: [] };
}
function blank(sd, land, old) {
  seed = sd;
  rs = (sd * 7919) | 0;
  S = {
    t: 0,
    old: old ? 1 : 0,
    land: land || LANDS[(hash(9, 9, 9) * LANDS.length) | 0],
    name: '',
    road: new Uint8Array(A),
    way: new Uint8Array(A),
    type: new Uint8Array(A),
    lvl: new Uint8Array(A),
    vr: new Uint8Array(A),
    yr: new Uint16Array(A),
    cut: new Uint8Array(A),
    cen: [],
    log: [],
    hist: [],
    rail: [],
    pop: 0,
    jobs: 0,
    done: [],
    mile: 0,
    cap: [0, 0, 0, 0],
    vac: 0,
    nr: 0
  };
  terrain();
  S.name = pick(PRE) + pick(SUF);
  val = new Float32Array(A);
  bornT = new Float64Array(A).fill(-1e9);
  rail = new Uint8Array(A);
  magD = new Uint8Array(A);
  zone = new Uint8Array(A);
  nu = new Uint8Array(A);
  stn = new Uint8Array(A);
  roads = [];
  stops = [];
  wip.clear();
  lotOf.fill(0);
  airSold.fill(0);
  traffic.fill(0);
  flow.fill(0);
  flowAt = 0;
  tramD.fill(0);
  cell.poll.fill(0);
  cell.transit.fill(0);
  cell.traffic.fill(0);
  defaults();
}
/* everyday items make room for the ones worth remembering when the timeline gets long */
const MINOR =
  /primary school|police station|becomes a district|new village|term for|fields|slump|boom|picks up|waterworks|railway station|metro line|trams start|elevated railway|industrial estate|moves out|is listed|waste|ferry|strike|tariff|trade|landfill/i;
const MAJOR = /enters the|people\.$|founded as|first|planning act|railway arrives|starship|Mars|Moon/;
function say(t, x, y) {
  S.log.push(x == null ? [year(), t] : [year(), t, x, y]);
  if (S.log.length > 260) {
    /* drop whatever is most crowded by its neighbours, so every century keeps something */
    let k = 1,
      least = 1e9;
    for (let i = 1; i < 220; i++) {
      const m = S.log[i][1],
        gap = (S.log[i + 1][0] - S.log[i - 1][0] + 0.5) * (MINOR.test(m) ? 0.2 : MAJOR.test(m) ? 6 : 1);
      if (gap < least) {
        least = gap;
        k = i;
      }
    }
    S.log.splice(k, 1);
  }
  news(t, x, y);
  if (x != null && !booting) poi = { x, y, t: now };
}
