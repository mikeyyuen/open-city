/* The people: ages, births and deaths, schooling, health and work, and the households you can tap on. */
function people() {
  const P = S.ppl,
    W = S.wel,
    pop = S.pop;
  if (!pop) return;
  if (!P.n) Object.assign(P, { n: pop, kid: pop * 0.24, old: pop * 0.1 });
  const grown = Math.max(0, P.n - P.kid - P.old);
  const born = grown * (0.034 + 0.014 * (W.happy || 0.5)) * (S.era > 4 ? 0.8 : 1),
    ill = S.sick || 0;
  const died = P.old * (0.085 - 0.045 * P.hea) + P.kid * 0.004 * (1.4 - P.hea) + P.n * ill * 0.02;
  const up = P.kid / 18,
    out = grown / 46;
  P.kid += born - up;
  P.old += out - died;
  /* whoever is missing from, or surplus to, the homes there are moves in or out */
  const natural = P.n + born - died,
    moved = pop - natural;
  if (moved > 0) {
    P.kid += moved * 0.2;
    P.old += moved * 0.05;
  } else {
    P.kid *= pop / natural;
    P.old *= pop / natural;
  }
  P.kid = clamp(P.kid, pop * 0.08, pop * 0.4);
  P.old = clamp(P.old, pop * 0.03, pop * 0.42);
  P.n = pop;
  P.born = Math.round(born);
  P.died = Math.round(died);
  P.moved = Math.round(moved);
  const uni = Math.min(1, (sites[11].length * 120000 + sites[62].length * 90000) / pop);
  const need = (v, from) => (pop < from ? 0.35 : v || 0);
  P.edu +=
    (clamp(
      0.06 +
        0.26 * need(W.school, 350) +
        0.24 * need(W.second, 4000) +
        0.22 * need(uni, 4200) +
        (law('schools') ? 0.08 : 0) +
        (knows('press') ? 0.04 : 0) +
        (knows('net') ? 0.05 : 0),
      0,
      1
    ) -
      P.edu) *
    0.07;
  P.hea +=
    (clamp(
      0.2 +
        0.4 * need(W.health, 2500) -
        0.3 * (W.poll || 0) +
        (knows('germs') ? 0.1 : 0) +
        (knows('vaccines') ? 0.12 : 0) +
        (knows('genes') ? 0.14 : 0) +
        (law('cycle') ? 0.04 : 0),
      0,
      1
    ) -
      P.hea) *
    0.1;
  P.life = 42 + 46 * P.hea + S.era * 1.2;
  /* half the city or so wants work; spare jobs draw commuters from beyond the map */
  const hands = Math.max(1, (pop - P.kid - P.old) * 0.8),
    posts = S.jobs * 0.62 + sites.reduce((n, l) => n + l.length, 0) * 14;
  S.jobless += (clamp(0.03 + ((hands - posts) / hands) * 0.35, 0.02, 0.24) - S.jobless) * 0.35;
  P.inn = Math.max(0, Math.round(Math.min(posts - hands, S.e.cap)));
  S.grief = Math.max(0, (S.grief || 0) - 0.02);
}
const FAM =
  'Archer Bell Carver Dyer Ellis Fenn Garland Harper Iveson Joyner Kettle Lomax Marsh Nash Okoro Patel Quill Rowe Singh Tranter Underhill Vance Walsh Yates Adeyemi Khan Novak Silva Rossi Chen Haddad Kowalski'.split(
    ' '
  );
const GIVEN =
  'Ada Tom Maya Joel Priya Sam Ivy Omar Rosa Finn Nell Kofi Lena Hugo Zara Ned Amina Theo June Ravi Edith Marek Bea Yusuf Clara Dev Olive Ines Walt Mina Jude Hana'.split(
    ' '
  );
const TRADES = [
  '',
  'shepherd|baker|carter|boat builder|thatcher|weaver|midwife',
  'mill hand|stoker|clerk|railway guard|teacher|seamstress|docker',
  'electrician|tram driver|typist|nurse|fitter|shopkeeper|welder',
  'bus driver|architect|engineer|chef|programmer|radiographer|crane operator',
  'satellite technician|surgeon|games designer|pilot|solar fitter|rocket welder|teacher',
  'robot minder|vertical farmer|gene nurse|drone dispatcher|fusion engineer|storyteller|maglev steward',
  'orbital rigger|asteroid surveyor|habitat gardener|star pilot|climate keeper|elevator crew',
  'ring engineer|Mars courier|habitat architect|cloud farmer|starship cook|translator',
  'swarm keeper|starship builder|archivist|terraformer|deep-space pilot|poet'
].map(s => s.split('|'));
/* the same tile always gives the same family, until it is rebuilt */
function household(i) {
  const x = i % N,
    y = (i / N) | 0,
    h = k => (hash(x, y, 300 + k + S.yr[i]) * 997) | 0,
    tr = TRADES[S.era];
  const age = 19 + (h(3) % 58),
    old = age > 66,
    who = GIVEN[h(1) % 32],
    c = cellOf(i),
    v = k => cell[k][c];
  const say = [];
  if (v('poll') > 9) say.push('The smoke gets into the washing.');
  if (v('crime') > 0.42) say.push('We lock the door twice these days.');
  if (v('traffic') > 2.2) say.push('You cannot cross the road for traffic.');
  if (S.pop > 2500 && v('health') < 0.25) say.push('The hospital is too far away.');
  if (S.pop > 500 && v('school') < 0.3) say.push('We could do with a school nearby.');
  if (S.jobless > 0.12) say.push('Work is hard to find this year.');
  if (!say.length) {
    if (v('park') > 0.7) say.push('We have the park on our doorstep.');
    if (v('transit') > 0.6) say.push('I am in the centre in ten minutes.');
    if (v('culture') > 0.7) say.push('There is always something on.');
    if (v('poll') < 2) say.push('You can smell the grass from here.');
    say.push('It suits us well enough.');
  }
  return `${who} ${FAM[h(2) % 32]}, ${age}, ${old ? 'retired' : 'a' + (/^[aeiou]/i.test(tr[h(4) % tr.length]) ? 'n ' : ' ') + tr[h(4) % tr.length]}: “${say[h(5) % say.length]}”`;
}
