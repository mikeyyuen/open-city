# Working notes

For whoever picks this up next. Work happens on `next`; `main` is the live site.

## Done

- Split the single file into `style.css` and ordered scripts in `js/`, formatted with Prettier (`npx prettier --write js style.css index.html`). Checked against the old build: the same seed grows an identical city.
- Renderer: sprites cropped to what is painted; buildings fully hidden behind nearer ones are skipped; baked layers drawn without their empty top; open sea drawn as one shape. Resolution drops by itself on slow devices (`pace()` in `render.js`).
- Simulation: `fields()` (land value) rewritten row by row with running sums, same results.

## In progress

- See the queue.

## Queue

- Citizens and wellbeing, politics, transport, architecture by era, wonders, disasters, new maps, a bigger City report.

## Good to know

- Bump the `?v=` number on every script and the stylesheet in `index.html` when publishing, so browsers do not mix old and new files.
- `R()` is the seeded generator for the simulation. Use `rnd()` for anything that is only visual.
- `S` is the whole saved city. New fields need a default in `defaults()` in `state.js`, because older saves will not have them.
