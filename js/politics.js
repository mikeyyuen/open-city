/* Elections, mayors, approval and the laws they pass. */
const PARTY = {
  commons: { n: 'Commons', c: '#c1121f', want: 'homes, schools and hospitals' },
  league: { n: 'Merchants’ League', c: '#2f5fa8', want: 'trade, towers and low taxes' },
  green: { n: 'Green Alliance', c: '#2e8b3d', want: 'parks and clean air' },
  heritage: { n: 'Heritage Society', c: '#8a5a2b', want: 'keeping the old town as it is' },
  works: { n: 'Builders’ Union', c: '#c77700', want: 'trams, bridges and big works' },
  future: { n: 'Futurists', c: '#7a4fb5', want: 'research and grand projects' }
};
/* id, party, earliest era, name, what it does */
const LAWS = [
  ['schools', 'commons', 2, 'Free schooling', 'Every child gets a school place.'],
  ['housing', 'commons', 3, 'Public housing', 'More flats, and fewer homes left on the wrong side of an estate.'],
  ['hours', 'commons', 5, 'Four-day week', 'People have more time to themselves.'],
  ['income', 'commons', 6, 'Citizens’ income', 'Everyone gets a basic wage.'],
  ['lowtax', 'league', 1, 'Low business rates', 'Shops and offices pay less, and trade grows.'],
  ['night', 'league', 4, 'Late licences', 'Cafés and theatres stay open into the small hours.'],
  ['visit', 'league', 3, 'Tourist board', 'The city advertises itself to visitors.'],
  ['trees', 'green', 2, 'Street trees and parks', 'More parks are laid out as the city grows.'],
  ['air', 'green', 3, 'Clean air act', 'Smoke from chimneys is cut by a third.'],
  ['belt', 'green', 3, 'Green belt', 'Open country around the city is protected from building.'],
  ['wild', 'green', 4, 'Nature reserves', 'Woods and wetlands are set aside for wildlife.'],
  ['keep', 'heritage', 3, 'Conservation area', 'Nothing tall may be built in the old town.'],
  ['square', 'heritage', 4, 'Streets for walking', 'Cars are kept out of the heart of the old town.'],
  ['trams', 'works', 3, 'Tramways act', 'The city may lay tram lines along its streets.'],
  ['cycle', 'works', 4, 'Cycle network', 'Safe lanes for bicycles on every main street.'],
  ['charge', 'works', 5, 'Congestion charge', 'Drivers pay to enter the busiest streets.'],
  ['grants', 'future', 3, 'Research grants', 'Laboratories get a quarter more to spend.'],
  ['wonders', 'future', 4, 'Office of Wonders', 'Great works are cheaper and go up sooner.']
];
const law = k => !!S.pol.laws[k];
const mayorName = () => pick(GIVEN) + ' ' + pick(FAM);
function politics() {
  const P = S.pol,
    W = S.wel,
    y = year();
  const purse = clamp(S.e.m / (S.pop * 2 + 4000), -1, 1);
  P.appr += (clamp(0.12 + (W.happy || 0.5) * 0.75 + purse * 0.08 - (S.jobless - 0.05) * 1.4 + (S.boom - 1) * 0.5, 0.05, 0.95) - P.appr) * 0.4;
  if (S.pop < 400) return;
  if (!P.next) P.next = y;
  if (y >= P.next) return election();
  if (R() < 0.05) pass(P.party);
}
function election() {
  const P = S.pol,
    W = S.wel,
    y = year(),
    old = P.party,
    crowd = Math.max(0, S.pop / Math.max(1, S.ur * 26) - 1);
  const mood = {
    commons: 1 + (1 - (W.school || 0.5)) + (1 - (W.health || 0.5)) + S.jobless * 4,
    league: 1.1 + (S.boom < 1 ? 0.7 : 0) + (S.e.m < 0 ? 0.8 : 0),
    green: 0.6 + (W.poll || 0) * 5 + (S.era > 3 ? 0.5 : 0),
    heritage: 0.5 + (S.era > 2 ? 0.5 : 0) + Math.min(0.6, crowd * 0.3),
    works: 0.8 + (W.cong || 0) * 3 + (S.gr < 0.9 ? 0.8 : 0),
    future: 0.3 + S.ppl.edu * 0.7 + (S.era > 4 ? 0.7 : 0)
  };
  let tot = 0;
  for (const k in mood) {
    mood[k] = Math.max(0.05, mood[k] * (0.65 + R() * 0.7) * (k === old ? 0.55 + P.appr * 1.1 : 1));
    tot += mood[k];
  }
  const res = Object.entries(mood)
    .map(([k, v]) => [k, Math.round((v / tot) * 100)])
    .sort((a, b) => b[1] - a[1]);
  P.votes = res;
  P.party = res[0][0];
  P.next = y + 5;
  P.terms = P.party === old && P.terms < 4 ? P.terms + 1 : 1;
  const c = S.cen[0],
    q = PARTY[P.party].n;
  if (P.terms === 1) {
    P.mayor = mayorName();
    P.appr = Math.max(P.appr, 0.5);
    P.past.push([y, P.mayor, P.party]);
    if (P.past.length > 40) P.past.shift();
    say(`${P.mayor} of the ${q} is elected mayor with ${res[0][1]}% of the vote.`, c.x, c.y);
  } else if (R() < 0.4) say(`Mayor ${P.mayor} wins a ${['', '', 'second', 'third', 'fourth'][P.terms]} term for the ${q}.`, c.x, c.y);
  if (R() < 0.75) pass(P.party);
}
/* a law from the party's own list first; a popular mayor may borrow one from a rival */
function pass(party) {
  const P = S.pol,
    open = LAWS.filter(l => l[2] <= S.era && !P.laws[l[0]]),
    own = open.filter(l => l[1] === party),
    l = own.length ? pick(own) : P.appr > 0.55 && R() < 0.2 && open.length ? pick(open) : 0;
  if (!l) return;
  P.laws[l[0]] = year();
  /* cycle lanes are painted on the ground */
  if (l[0] === 'cycle') stale();
  say(`The council passes a new law: ${l[3].toLowerCase()}. ${l[4]}`);
}
