# Working notes

For whoever picks this up next. Work happens on `next`; `main` is the live site.

## Done

- **Files**: the single file is split into `style.css` and ordered scripts in `js/`, formatted with Prettier (`npx prettier --write js style.css index.html`).
- **Speed**: sprites are cropped to what is painted; buildings fully hidden behind nearer ones are skipped (`drawNear()`); baked layers are drawn without their empty top; land value (`fields()`) uses running sums. Resolution drops by itself on slow devices (`pace()`), never below the page's own pixels, and goes back up.
- **Neighbourhood grid** (`cells.js`): people, pollution, crime, service cover and happiness per 8x8 tiles, rebuilt at each census and never saved. The council places schools, hospitals, libraries and police stations where cover is thinnest.
- **People** (`people.js`): ages, births, deaths, moves, schooling, health, jobs, and a named neighbour when you tap a home.
- **Research** (`research.js`), **politics** (`politics.js`): 32 discoveries, elections every five years, six parties, 18 laws that change what the city does.
- **Transport** (`transit.js`): commuting flows along the street network, boulevards, trams, metro, suburban stations, pedestrian streets.
- **Planning** (`towns.js`): green belt, nature reserves, conservation area, planned new towns, district characters.
- **Great works** (`wonders.js`): 14, paid for by subscription, built over years in scaffolding. Moon, Mars and starships after that.
- **Architecture by period** (`styles.js`): Victorian, art deco, modernist, high-tech, green.
- **Report** (`report.js`): tabs, map layers, charts. **Overlays** (`lens.js`): the same map layers over the live city; a new layer goes in `LAYERS`, `TINT` and `layerValue`, and shows in both.
- **Street traffic** (`traffic.js`): about thirty kinds of vehicle by era (carts and omnibuses, vintage cars, saloons, vans, lorries, buses, emergency services, pods), each in many colours, drawn once per look and heading and then blitted. Lanes run from the middle of one tile to the middle of the next; drivers pick their next turn ahead, keep their distance, give way to whoever reaches a street first, avoid dead ends and think again when held up. Parked cars are painted on the ground beside homes and shops (`parked()`).
- **More speed**: number-keyed tables in front of the sprite cache (`fastB`, `fastT`, `fastG`), hill facets and pedestrians cached, sprites shared between seasons unless their drawing reads `g.s`, `landmark()` searches only the settled part of the map, `districts()` remembers which centre each cell belongs to.
- **Looks**: tall walls shade towards the street (`wall()`), night windows come in several lamp colours (`LITS`), string courses are wall-only (`band()`), it snows in winter (`drawSnow()`).
- **Glitch tests** (`tests/`): `npm test` grows a few cities in a headless browser and probes them for things that look wrong. See below.
- Two more eras, Orbital and Interstellar.
- **Maps**: strait, delta, crater and desert river join the first five. `dry` marks the desert, which keeps its sand and has no snow.
- **Outside world** (`world.js`): the six cities grow, sign pacts and put up tariffs. Ferries. Ticker gossip, which is never logged.
- **Wide roads** (`ways.js`): dual carriageways (class 5) between busy districts and motorways (class 6) in place of trunk roads, from the Modern age on. `widerRoads()` builds them.
- **Airports and spaceports** (`hubs.js`): layouts in `HUB`, noise in `hubNoise()` and `hush()`, passengers shared out by `market()`, closures by `closures()`, roads and lines by `linkUp()`. The starport and its starship live here too.
- **Craft** (`craft.js`): ships, aircraft and spacecraft are small solid models, turned, lit and drawn once per heading. `texture.js` draws the faint grain on grass, sand, paving, tarmac and shallow water.

- **Air rights and big towers** (`towers.js`, drawn by `highrise.js`): towers on 2x2 to 4x4 plots in twelve shapes (`FORMS`), some over a closed side street. `byRight()` is what a plot may build unasked; anything taller buys spare storeys from low neighbours (`trade()`), who then stay low for good. Plots on side streets (`sideStreet()`) stay low anyway. Price, deals and tallest towers are on the Planning tab, and there is an Air rights overlay.

## In progress

- Nothing half-finished.

## Known limits

- After year 400 or so the map is full and the population levels off, at somewhere between 450,000 and 900,000 depending on the map. Mayors, booms, renewal and starships carry on, but little new is built.
- Traffic and commuting are worked out per district in turn, so the figures lag a few years behind, and the car share in the report is an estimate from how many people live near a stop.
- A 2x2 landmark draws at the depth of its front tile, so a tall neighbour to its side can very occasionally be painted over.
- Speed has only been measured with software rendering on a desktop machine, never on a real phone. There, the script time per frame is about half what it was, but close up the frame rate is unchanged, because software drawing of a thousand small pictures costs as much as the polygons did. A graphics card should show the gain; nobody has measured it.
- Bridges laid by `route()` (lanes to villages, ports, new towns) have no limit on their length, unlike the ones streets grow by themselves.

## Queue

- Funiculars and cable cars for the hilly maps.
- Sound, off by default.
- Sharing a map by its number.

## Tests

`node tests/run.js` (or `npm test`) opens `index.html` from disk with Playwright, grows cities by calling `tick()`, and runs each probe in `tests/probes.js`. A probe stubs the drawing stages it does not want (they are plain global functions), draws frames itself with `render()`, and reads the canvas back. Chance is seeded (`--chance=`), so a finding can be found again. What they look for:

- `roadSeams`: the ground is swapped for one loud colour and the roads laid on it; any of that colour on the join between two road tiles is a gap. Fresh, and again after single-tile repaints.
- `groundSeams`: the ground drawn over two different backdrops; where the pictures differ over land or shallow water, the backdrop is showing through.
- `repaints`: the ground after tiles have been patched one at a time, and after the city has grown for a few years, against a fresh drawing of the same view.
- `skippedChunks`: nothing may stand in a chunk that is skipped as open sea.
- `offTheMap`: the whole map in view while the city runs, by day and night, then each corner close up with balloons, blimps, helicopters, drones, jets, fireworks and birds stood in rows across and beyond it. Nothing may be drawn outside the map.
- `wrongGround`: vehicles on roads and not inside one another, boats, ferries and ships on open water, lanes clear of bridges.
- `pictures`, `farLayers`: every building has a picture, by day and night, that is not cut off by the box it is drawn in or by the layer it is baked into when seen from far off.
- `missingInFrame`: no building goes missing in the first frame of night or of a new season.
- `frames`: every zoom, day and night, summer and winter: nothing throws, the canvas is left as it was found, names do not overlap or sit under the controls.
- `wideRoads`: carriageways come in pairs, run opposite ways and lead somewhere; nobody drives the wrong way, and traffic does not lock solid.
- `hubSites`: airports and spaceports are whole, reached by road, and get no new homes under the noise.
- `models`: the nearest face of every ship and aircraft is the one that is seen, at a third of the headings.
- `onTheGround`: no part of a plane on a runway, or of the starship on its field, has the ground painted over it.
- `overlays`: every overlay colours the right tiles at every zoom, stays on the map, and its strip is clear of the other controls.
- `blur`: nothing is copied to the screen at more than the size it was drawn, on an ordinary screen and a fine one, and slow frames never take the canvas below the page's own pixels for good.
- `standing`: nothing built in the water, on a hill, on a road or in the mist.
- `towers`: big towers are whole and stand by a street, nobody sells their air twice or builds high after selling it, and the slices a tower is drawn in add up to its picture.

When a probe finds something, check it against a magnified screenshot before believing it. A new probe should be shown to fail first: break the thing it guards (make `aloft()` return 1, say) and see that it notices.

## Good to know

- The ground of a chunk is painted in two passes, all the ground and then all the roads and rails (`ground()`), so no tile's ground covers the end of its neighbour's road. A tile's ground overlaps only on its far sides, where later tiles and chunks are drawn over it. Keep it that way: an overlap on the near side lies across the roads of the chunk before.
- A changed tile is patched by `repaint()`: a box of whole pixels round it is wiped and every tile that shows in the box is painted again, in the same order as a fresh layer. If something painted on the ground depends on anything beyond the four tiles round it, or on a value that changes without `dirty()` being called (land value, the era), call `dirty()` or `stale()` when it changes, as `fields()` does for beach sunshades.
- Anything that flies is drawn over the mist at the map's edge, so it must fade through that mist itself: multiply its alpha by `aloft(x, y, z)` (or `aloftAt()` for a point on the canvas). Rockets and the lift to orbit are the exceptions.
- A sea lane that gets a bridge across it is re-routed by `relane()`. If there is no other way out, the port's ships come only as far as the bridge, lie at anchor and go back (`seaway`).
- A car stuck at the head of a queue for ten seconds fades out. It must not push through: that is two cars drawn inside one another.
- A wide road is two tiles across with one one-way carriageway on each, driving on the left. `S.way` holds the headings allowed on a tile as bits, and 0 means a junction box or an end, where any turn goes. Ask `mayGo()` before sending anything from one tile to the next.
- All the lanes of a wide road end in one ordinary street, so few cars set out towards an end, most drivers at a box take the way out, and `queues` thins the traffic when too much of it stands still. Without all three the ends lock solid.
- Faces of a model are ordered by `inOrder()`, which compares two faces where they overlap on the screen. Sorting by the distance of a face's middle paints a ship's side over its bridge.
- Pictures that are drawn once and copied (`SP` for buildings, `VSC` vehicles, `FOLK` people, `CRAFT_PX` ships and aircraft) are drawn at twice the size close up. `sharpen()` switches them all together. Sprites are redrawn in place a few to the frame, and the old one does until then, so read a sprite's own `sp` and not `SP` when cutting one up.
- Things are drawn in order of their middle tile, so anything longer than a tile gets the next tile painted over its nose, unless that tile is laid first. Airfield paving (`FLAT` in `landmarks.js`) is drawn before all that moves or stands; add any new flat plot to it.
- Bump the `?v=` number on every script and the stylesheet in `index.html` when publishing, so browsers do not mix old and new files.
- `R()` is the seeded generator for the simulation. Use `rnd()` for anything that is only visual.
- `S` is the whole saved city. New fields need a default in `defaults()` in `state.js`, because older saves will not have them.
- Saves use the key `growing-city-5`. Older keys are read and left alone, so going back to the old build still works. A save that cannot be read is kept under `growing-city-unreadable`.
- Landmark kinds 68 and 69 are retired. `tidyOld()` in `save.js` clears them from older saves, so do not reuse the numbers. Kind 29 (fire station) is no longer built but still stands in older cities.
- `S.vr` packs a lot: for homes and shops it is look (0-17) + 18 x style; for industry 126 and up means listed; for landmarks it is the kind, or kind + 100 on the other tiles of a large plot.
- A 3x3 landmark keeps its kind on its middle tile, a 2x2 one on its front tile.
- `S.lvl` is 1-6 for a building on one plot and `LOT` (7) on every tile of a big tower; what stands there is in `S.lots` (`lotAt(i)`). Do not use a level as an index without allowing for 7: `lvlOf()`, `ppl()` and `jobsIn()` do.
- `S.lots` and `S.deals` are saved. `lotOf`, `airSold`, `boughtBy` and `soldBy` are worked out from them by `lotsBuild()`, at each census and each year. A tower that loses a plot comes down to ordinary buildings there.
- A big tower is drawn in upright slices, one with each tile along its front edges (`lotSlice()`, `blitSlice()`), because no single place in the drawing order is right for something several tiles deep.
- How crowded the skyline is depends mostly on `sideStreet()`, the spacing rules in `assemble()` and the shares in `SITES`; how many people fit, on `lotRoom()`. Compare populations over 400 years on a few seeds after changing any of them.
- Vehicle pictures each have a small canvas of their own (`vMap`). Do not pack them into one big sheet: drawing from a canvas just after drawing to it makes the browser copy the whole canvas, which was three times slower.
- A sprite's drawing must take the season from `g.s` and snow from `g.w`, never from the globals, or it will be shared between seasons wrongly.
- `landAt()` is false inside a nature reserve, and `route()` will not cross one. `route()` takes a set of tiles to keep off, for works whose plot is not on the map yet (the port).
- The look in `S.vr` feeds the number of people in a home, so a change to `look()` or `eraStyle()` changes how every city grows. Changes that only touch drawing leave a seed's city exactly as it was; check with the same seed before and after.
- `frame()` catches a failing frame and carries on, logging the first five. A frozen city means the loop itself has stopped.
- Because the scripts share one scope, a headless test can call `tick()`, read `S` and so on without any hook in the code.
