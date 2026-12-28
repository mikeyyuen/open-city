/* Names and tables: places, eras, building names, notes, colours of the outside world. */
const PRE = 'Wex Ash Brack Thorn Hal Marl Stan Elm Win Cold Ripple Fen Lang Hazel Kings Otter Raven Sea Whit Dun Mal Brim Hart Copper'.split(' ');
const SUF = 'combe ford mouth bury wick ham haven bridge ley ton stead worth minster pool'.split(' ');
const DST =
  'Old Quay|Northgate|Lantern Hill|Millfield|The Shambles|Saltmarsh|Cutlers Row|Rookery|Eastside|Gasworks|Orchard End|Foundry|Harbourside|Bell Lane|Kiln Park|Tanners Yard|Beacon Heath|Weavers Cross|Fox Hollow|Long Acre|Coopers Green|Swan Reach|Priory Fields|Market Cross|Chandlers|Westering|Glasshouse|Hopyard|Ropewalk|Larkrise|Stonebreak|Nettlebed|High Folly|Pump Street|Quarry Bank|Moonrakers|Saffron Hill|Tolbooth|Candlewick|Herons Rest|Marsh Gate|Paper Mill|Sugar Wharf|Nine Elms|Ravens Court|Tinkers Field|Low Water|Bakers Yard'.split(
    '|'
  );
const LANDS = ['coast', 'valley', 'lakes', 'isles', 'fjords', 'strait', 'delta', 'crater', 'desert'],
  LW = {
    coast: 'a stretch of coast',
    valley: 'a river valley',
    lakes: 'lake country',
    isles: 'a scatter of islands',
    fjords: 'fjord country',
    strait: 'the banks of a strait',
    delta: 'a river delta',
    crater: 'the bowl of an old crater',
    desert: 'the desert, beside a great river'
  };
const OUTN = 'Port Maren|Kesselgate|New Averon|Solmouth|Tarn Hollow|Vantage Bay|Greyharbour|Ironmoor|Saltpans|Highmere|Quillport|Dunmarrow'.split('|'),
  SELLS = ['fuel', 'grain', 'timber', 'ore', 'machinery', 'cloth'],
  BUYS = ['manufactured goods', 'food', 'tools', 'electronics', 'ideas'];
const ERA = ['', 'Settlement', 'Steam age', 'Electric age', 'Modern age', 'Space age', 'Future age', 'Stellar age', 'Orbital age', 'Interstellar age'];
/* population at which each era begins; a well-schooled city gets there a little sooner */
const ERA_AT = [0, 800, 6000, 25000, 70000, 130000, 250000, 450000, 700000];
const ALARM = {
  p: 'Brownouts in %d: %c is short of power.',
  w: 'Taps run dry in %d: water is short.',
  s: 'The sewers of %d are overflowing.',
  r: 'Rubbish is piling up in the streets of %d.',
  f: 'Shops in %d run low: not enough food is getting in.'
};
/* [population, sprite, message] */
const MARKS = [
  [90, 0, 'A church spire goes up.'],
  [260, 1, 'A windmill starts to turn.'],
  [700, 5, 'The lighthouse is lit.'],
  [1500, 16, 'A stone castle is restored on the edge of town.'],
  [2200, 2, 'The town hall opens its doors.'],
  [3200, 12, 'The harbour takes its first cargo.'],
  [4200, 11, 'The university admits its first students.'],
  [5500, 7, 'A domed museum opens.'],
  [7500, 10, 'The cathedral is consecrated.'],
  [9000, 13, 'An observatory opens beyond the city lights.'],
  [11000, 3, 'The big wheel takes its first riders.'],
  [21000, 15, 'A triumphal arch is unveiled.'],
  [25500, 17, 'The glass pyramid gallery opens.'],
  [30000, 4, 'The stadium hosts its first match.'],
  [38000, 18, 'The botanical dome opens to visitors.'],
  [48000, 19, 'The roller coaster opens, loudly.'],
  [60000, 6, 'The broadcast tower tops out.'],
  [80000, 0, 'A second parish church is built.'],
  [110000, 4, 'A second stadium opens across town.'],
  [3600, 33, 'The clock tower chimes for the first time.'],
  [6500, 35, 'A marina opens for small boats.'],
  [12500, 36, 'An obelisk is raised in a new square.'],
  [16000, 34, 'The concert hall opens with a gala.'],
  [150000, 7, 'A second museum opens.'],
  [200000, 3, 'Another big wheel turns by the water.'],
  [350000, 10, 'A second cathedral rises across the city.'],
  [500000, 6, 'A second broadcast tower tops out.'],
  [18000, 63, 'The law courts open. The first case is about a hedge.'],
  [55000, 62, 'A science park opens beside the ring road.'],
  [95000, 71, 'A data centre hums into life.'],
  [140000, 62, 'A second science park opens.'],
  [280000, 62, 'A third science park opens.'],
  [420000, 11, 'A second university opens its doors.'],
  [600000, 17, 'A second glass gallery opens.'],
  [650000, 62, 'A fourth science park opens.']
];
const RURAL = [1, 8, 13, 14, 16, 27, 32, 45, 46, 47, 70];
const MILE = [100, 500, 1000, 5000, 10000, 25000, 50000, 100000, 200000, 300000, 500000, 750000, 1000000];
const NR = { 14: 5, 46: 5, 44: 4, 42: 4, 38: 4, 27: 5, 20: 3, 21: 3, 45: 2, 50: 2, 51: 2, 52: 1, 53: 1, 39: 2 },
  NOISY = new Set([14, 45, 46, 27]),
  MOV = { 14: 'power station', 46: 'waste burner', 44: 'landfill', 42: 'sewage works' };
const ZN = [
  'Ironbridge Works',
  'Canalside',
  'Kiln Lane',
  'Smokestack Row',
  'Forge Park',
  'Tannery Fields',
  'Gasholder Yard',
  'Coalwharf',
  'Boiler Green',
  'Rivet Lane'
];
const NAMES = {
  1: [
    0,
    ['Cottage', 'Bungalow with a pool', 'Painted villa'],
    ['Terraced houses', 'Townhouses', 'Garden flats'],
    ['Mansion flats', 'Courtyard flats', 'Balcony flats'],
    ['Tower block', 'Round tower block', 'Stepped terraces'],
    ['Residential skyscraper', 'Round skyscraper', 'Sky gardens'],
    ['Stepped arcology', 'Garden spire', 'Linked megablocks']
  ],
  2: [
    0,
    ['Corner shop', 'Café', 'Petrol station'],
    ['High street shops', 'Market hall', 'Cinema'],
    ['Office block', 'Grand hotel', 'Multi-storey car park'],
    ['Glass tower', 'Round office tower', 'Atrium offices'],
    ['Skyscraper', 'Domed skyscraper', 'Twin towers'],
    ['Supertall spire', 'Supertall stack', 'Gateway tower']
  ],
  3: [0, ['Workshop', 'Timber yard', 'Greenhouses'], ['Factory', 'Brewery', 'Refinery'], ['Depot and silos', 'Container yard', 'Solar warehouse']]
};
const PK = [
    'Pond garden',
    'Statue garden',
    'Bandstand',
    'Football pitch',
    'Playground',
    'Flower garden',
    'Tennis courts',
    'Wood',
    'Fountain square',
    'Market square',
    'Lido',
    'Allotments'
  ],
  FM = [
    'Wheat field',
    'Vegetable field',
    'Ploughed field',
    'Lavender field',
    'Orchard',
    'Sheep pasture',
    'Vineyard',
    'Sunflower field',
    'Rice paddy',
    'Dairy farm'
  ];
const LM = [
  'Church',
  'Windmill',
  'Town hall',
  'Big wheel',
  'Stadium',
  'Lighthouse',
  'Broadcast tower',
  'Museum',
  'Wind turbine',
  'Railway station',
  'Cathedral',
  'University',
  'Harbour',
  'Observatory',
  'Power station',
  'Triumphal arch',
  'Castle',
  'Glass pyramid gallery',
  'Botanical dome',
  'Roller coaster',
  'Runway',
  'Runway',
  'Apron',
  'Apron',
  'Airport terminal',
  'Control tower',
  'Hangar',
  'Launch pad',
  'School',
  'Fire station',
  'Library',
  'Hospital',
  'Water tower',
  'Clock tower',
  'Concert hall',
  'Marina',
  'Obelisk square',
  'Solar farm',
  'Nuclear power station',
  'Fusion reactor',
  'Pylon',
  'Waterworks',
  'Sewage treatment works',
  'Desalination plant',
  'Landfill',
  'Recycling centre',
  'Energy-from-waste plant',
  'Grain elevator',
  'Fish farm',
  'Vertical farm',
  'Quay crane',
  'Quay crane',
  'Container yard',
  'Container yard',
  'Port warehouse',
  'Fuel depot',
  'Rocket assembly building',
  'Landing pad',
  'Ground station',
  'Space elevator'
];
const NOTE = {
  8: 'Powers about 1,600 people.',
  12: 'Lands fish for 4,000 people.',
  14: 'Burns imported fuel to power about 20,000 people.',
  32: 'Stores water for 6,000 people.',
  37: 'Powers about 2,700 people.',
  38: 'Powers about 145,000 people.',
  39: 'Powers about 600,000 people.',
  41: 'Pumps water for 45,000 people.',
  42: 'Cleans the waste water of 120,000 people.',
  43: 'Makes drinking water for 400,000 people.',
  44: 'Buries the rubbish of 12,000 people.',
  45: 'Sorts the rubbish of 50,000 people.',
  46: 'Burns the rubbish of 90,000 people and makes power from it.',
  47: 'Stores the harvest from the fields around it.',
  48: 'Raises fish for 2,500 people.',
  49: 'Grows food for 30,000 people.'
};
const N1 = 'Copper Golden Old Little Blue Lazy Crooked Silver Jolly Green Royal Salty Wandering Black Rusty Merry'.split(' '),
  N2 = 'Kettle Anchor Fox Lantern Bell Oak Heron Wheel Crown Badger Plough Compass Swan Hammer Pigeon Moon'.split(' '),
  SAINT = 'Hilda Oswald Aldhelm Wilfrid Bede Cuthbert Edith Mildred'.split(' ');
const LMN = (k, h) =>
  k === 0
    ? `St ${SAINT[h % 8]}’s Church`
    : k === 2
      ? `${S.name} Town Hall`
      : k === 4
        ? `${S.name} ${['United', 'Rovers', 'Athletic', 'Wanderers'][h % 4]} stadium`
        : k === 9
          ? `${S.name} Central station`
          : k === 10
            ? `${S.name} Cathedral`
            : k === 11
              ? `University of ${S.name}`
              : k === 24 || k === 73
                ? `${S.name} Airport`
                : '';
