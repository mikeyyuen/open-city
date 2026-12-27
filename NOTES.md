# Working notes

For whoever picks this up next. Work happens on `next`; `main` is the live site.

## Done

- **Files**: the single file is split into `style.css` and ordered scripts in `js/`, formatted with Prettier (`npx prettier --write js style.css index.html`).
- **Speed**: sprites are cropped to what is painted; buildings fully hidden behind nearer ones are skipped (`drawNear()`); baked layers are drawn without their empty top; land value (`fields()`) uses running sums. Resolution drops by itself on slow devices (`pace()`).
- **Neighbourhood grid** (`cells.js`): people, pollution, crime, service cover and happiness per 8x8 tiles, rebuilt at each census and never saved. The council places schools, hospitals, libraries and police stations where cover is thinnest.
- **People** (`people.js`): ages, births, deaths, moves, schooling, health, jobs, and a named neighbour when you tap a home.
- **Research** (`research.js`), **politics** (`politics.js`): 32 discoveries, elections every five years, six parties, 18 laws that change what the city does.
- **Transport** (`transit.js`): commuting flows along the street network, boulevards, trams, metro, suburban stations, pedestrian streets.
- **Planning** (`towns.js`): green belt, nature reserves, conservation area, planned new towns, district characters.
- **Great works** (`wonders.js`): 14, paid for by subscription, built over years in scaffolding. Moon, Mars and starships after that.
- **Architecture by period** (`styles.js`): Victorian, art deco, modernist, high-tech, green.
- **Report** (`report.js`): tabs, map layers, charts.
- **Street traffic** (`traffic.js`): about thirty kinds of vehicle by era (carts and omnibuses, vintage cars, saloons, vans, lorries, buses, emergency services, pods), each in many colours, drawn once per look and heading and then blitted. Lanes run from the middle of one tile to the middle of the next; drivers pick their next turn ahead, keep their distance, give way to whoever reaches a street first, avoid dead ends and think again when held up. Parked cars are painted on the ground beside homes and shops (`parked()`).
- **More speed**: number-keyed tables in front of the sprite cache (`fastB`, `fastT`, `fastG`), hill facets and pedestrians cached, sprites shared between seasons unless their drawing reads `g.s`, `landmark()` searches only the settled part of the map, `districts()` remembers which centre each cell belongs to.
- **Looks**: tall walls shade towards the street (`wall()`), night windows come in several lamp colours (`LITS`), string courses are wall-only (`band()`), it snows in winter (`drawSnow()`).
- Two more eras, Orbital and Interstellar.
- **Maps**: strait, delta, crater and desert river join the first five. `dry` marks the desert, which keeps its sand and has no snow.
- **Outside world** (`world.js`): the six cities grow, sign pacts and put up tariffs. Ferries. Ticker gossip, which is never logged.

## In progress

- Nothing half-finished.

## Known limits

- After year 400 or so the map is full and the population levels off at roughly 700,000. Mayors, booms, renewal and starships carry on, but little new is built.
- Traffic and commuting are worked out per district in turn, so the figures lag a few years behind, and the car share in the report is an estimate from how many people live near a stop.
- A 2x2 building draws at the depth of its front tile, so a tall neighbour to its side can very occasionally be painted over.
- Speed has only been measured with software rendering on a desktop machine, never on a real phone. There, the script time per frame is about half what it was, but close up the frame rate is unchanged, because software drawing of a thousand small pictures costs as much as the polygons did. A graphics card should show the gain; nobody has measured it.
- Bridges laid by `route()` (lanes to villages, ports, new towns) have no limit on their length, unlike the ones streets grow by themselves.

## Queue

- Funiculars and cable cars for the hilly maps.
- Sound, off by default.
- Sharing a map by its number.

## Good to know

- Bump the `?v=` number on every script and the stylesheet in `index.html` when publishing, so browsers do not mix old and new files.
- `R()` is the seeded generator for the simulation. Use `rnd()` for anything that is only visual.
- `S` is the whole saved city. New fields need a default in `defaults()` in `state.js`, because older saves will not have them.
- Saves use the key `growing-city-5`. Older keys are read and left alone, so going back to the old build still works. A save that cannot be read is kept under `growing-city-unreadable`.
- Landmark kinds 68 and 69 are retired. `tidyOld()` in `save.js` clears them from older saves, so do not reuse the numbers. Kind 29 (fire station) is no longer built but still stands in older cities.
- `S.vr` packs a lot: for homes and shops it is look (0-17) + 18 x style; for industry 126 and up means listed; for landmarks it is the kind, or kind + 100 on the other tiles of a large plot.
- A 3x3 building keeps its kind on its middle tile, a 2x2 one on its front tile.
- Vehicle pictures each have a small canvas of their own (`vMap`). Do not pack them into one big sheet: drawing from a canvas just after drawing to it makes the browser copy the whole canvas, which was three times slower.
- A sprite's drawing must take the season from `g.s` and snow from `g.w`, never from the globals, or it will be shared between seasons wrongly.
- `landAt()` is false inside a nature reserve, and `route()` will not cross one. `route()` takes a set of tiles to keep off, for works whose plot is not on the map yet (the port).
- The look in `S.vr` feeds the number of people in a home, so a change to `look()` or `eraStyle()` changes how every city grows. Changes that only touch drawing leave a seed's city exactly as it was; check with the same seed before and after.
- `frame()` catches a failing frame and carries on, logging the first five. A frozen city means the loop itself has stopped.
- Because the scripts share one scope, a headless test can call `tick()`, read `S` and so on without any hook in the code.
