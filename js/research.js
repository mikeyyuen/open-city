/* Discoveries. Schools, universities and laboratories earn research; each era has its own list. */
const TECH = [
  ['press', 1, 'Printing press', 'The first newspaper is printed in %c.'],
  ['rotate', 1, 'Crop rotation', 'Farmers near %c start rotating their crops, and yields go up.'],
  ['paving', 1, 'Paved streets', 'The muddiest streets of %c are paved at last.'],
  ['pumps', 2, 'Steam pumps', 'Steam pumps lift more water into the mains.'],
  ['gas', 2, 'Gas lighting', 'Lamplighters make their first rounds in %c.'],
  ['germs', 2, 'Germ theory', 'Doctors in %c start washing their hands. Fewer people die.'],
  ['telegraph', 2, 'Telegraph', 'Telegraph wires reach the other cities, and trade picks up.'],
  ['trams', 3, 'Electric traction', 'Engineers in %c show off an electric tram.'],
  ['concrete', 3, 'Reinforced concrete', 'Reinforced concrete lets architects build in new shapes.'],
  ['radio', 3, 'Radio', 'The %c wireless service goes on the air.'],
  ['vaccines', 3, 'Vaccination', 'Every child in %c is now offered vaccines.'],
  ['tunnels', 4, 'Tunnelling shields', 'A tunnelling shield is tested under the streets of %c.'],
  ['filters', 4, 'Smoke scrubbers', 'Chimneys are fitted with scrubbers, and the air clears.'],
  ['boxes', 4, 'Container shipping', 'Containers speed up the docks.'],
  ['chips', 4, 'Computers', 'The first computer in %c fills a whole basement.'],
  ['net', 5, 'The network', 'Homes across %c are wired together.'],
  ['ev', 5, 'Electric vehicles', 'Electric cars and buses take over, and the streets go quiet.'],
  ['sats', 5, 'Navigation satellites', 'Satellites guide ships and lorries to the door.'],
  ['storage', 5, 'Grid batteries', 'Great batteries steady the wind and solar supply.'],
  ['capture', 6, 'Carbon capture', 'Carbon capture scrubs what is left out of the sky.'],
  ['genes', 6, 'Gene medicine', 'Gene medicine adds healthy years to every life.'],
  ['robots', 6, 'Robot building crews', 'Robot crews start work on the building sites of %c.'],
  ['fold', 6, 'Folded timber towers', 'Towers of folded timber pass their tests.'],
  ['mining', 7, 'Asteroid mining', 'The first asteroid ore comes down the line.'],
  ['closed', 7, 'Closed ecosystems', 'A sealed garden feeds its keepers for a full year.'],
  ['gravity', 7, 'Spin habitats', 'A spinning habitat gives its crew a floor to stand on.'],
  ['ringtech', 8, 'Orbital tethers', 'A cable strong enough for a ring round the world is spun in orbit.'],
  ['mars', 8, 'Terraforming', 'Moss takes hold on Mars.'],
  ['mirrors', 8, 'Sun mirrors', 'Mirrors in space catch sunlight around the clock.'],
  ['drive', 9, 'The long drive', 'An engine for the space between stars runs for a week without stopping.'],
  ['sleep', 9, 'Cold sleep', 'A volunteer in %c wakes from a year asleep and asks for toast.'],
  ['minds', 9, 'Kind machines', 'The machines of %c ask what they can do to help.']
];
const knows = k => S.tech.includes(k);
function research() {
  const labs = sites[11].length + sites[13].length * 0.5 + sites[62].length * 1.5 + sites[71].length * 0.5;
  S.rate = (0.25 + S.ppl.edu) * (0.7 + Math.min(1.6, labs * 0.16)) * (law('grants') ? 1.25 : 1);
  S.rp += S.rate;
  const open = TECH.filter(t => t[1] <= S.era && !knows(t[0]));
  if (!open.length) S.rp = Math.min(S.rp, 6);
  const cost = 3 + S.era * 0.55;
  if (!open.length || S.rp < cost) return;
  const t = open[(R() * Math.min(3, open.length)) | 0];
  S.rp -= cost;
  S.tech.push(t[0]);
  say(t[3].replace('%c', S.name));
}
