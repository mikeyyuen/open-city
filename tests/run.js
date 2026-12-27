#!/usr/bin/env node
/* Looks for visual glitches in grown cities. Opens index.html in a headless browser, grows a few cities and runs
   the probes in tests/probes.js on each.

     node tests/run.js                    the usual round: four cities, every probe
     node tests/run.js --quick            one city
     node tests/run.js --full             more maps, seeds and ages (several minutes)
     node tests/run.js --only=roadSeams,offTheMap
     node tests/run.js --city=coast:4242:150     map:seed:years, as many as wanted
     node tests/run.js --shots            save a picture of each place found, in tests/out/
     node tests/run.js --chance=7         another roll of the dice for traffic, balloons and the like
     node tests/run.js --dpr=2            as on a screen with two device pixels to each CSS pixel

   Exit code 1 if anything was found. */
const path = require('path'),
  fs = require('fs');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  console.error('Playwright is needed to run these: npm install, then npx playwright install chromium');
  process.exit(2);
}
const args = process.argv.slice(2),
  flag = n => args.includes('--' + n),
  value = n => (args.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1],
  values = n => args.filter(a => a.startsWith('--' + n + '=')).map(a => a.split('=')[1]);

const ROUNDS = {
  quick: ['coast:4242:120'],
  usual: ['coast:4242:150', 'isles:777:70', 'desert:99:35', 'fjords:31337:260'],
  full: [
    'coast:4242:150',
    'isles:777:70',
    'desert:99:35',
    'fjords:31337:260',
    'delta:5:110',
    'valley:909:20',
    'lakes:12345:400',
    'strait:8:180',
    'crater:64:90',
    'coast:1:8'
  ]
};
const cities = (values('city').length ? values('city') : ROUNDS[flag('quick') ? 'quick' : flag('full') ? 'full' : 'usual']).map(c => {
  const [land, seed, years] = c.split(':');
  return { land, seed: +seed, years: +years };
});
const only = value('only') ? value('only').split(',') : null,
  root = path.resolve(__dirname, '..'),
  outDir = path.join(__dirname, 'out');

(async () => {
  const browser = await chromium.launch();
  const found = [];
  let checks = 0;
  const t0 = Date.now();
  for (const city of cities) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: +(value('dpr') || 1) });
    const errors = [];
    page.on('pageerror', e =>
      errors.push(
        String(e.stack || e)
          .split('\n')
          .slice(0, 3)
          .join(' | ')
      )
    );
    page.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    /* chance (which car turns where, when a balloon goes up) is made repeatable, so a finding can be found again */
    await page.addInitScript(
      seed => {
        let a = seed >>> 0;
        Math.random = () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      },
      +(value('chance') || 1)
    );
    await page.goto('file://' + path.join(root, 'index.html'));
    await page.waitForFunction('typeof start === "function" && typeof S === "object"');
    await page.addScriptTag({ path: path.join(__dirname, 'probes.js') });
    const info = await page.evaluate(c => Probe.grow(c.seed, c.land, c.years), city);
    const name = `${city.land} ${city.seed}, year ${info.year}`;
    console.log(`\n${name}: ${info.pop.toLocaleString('en-GB')} people, era ${info.era}, ${info.districts} districts`);
    const probes = (await page.evaluate(() => Object.keys(Probe.all))).filter(p => !only || only.includes(p));
    for (const p of probes) {
      const t = Date.now();
      let list;
      try {
        list = await page.evaluate(([p, quick]) => Probe.run(p, quick ? { views: 6, seconds: 60 } : undefined), [p, flag('quick')]);
      } catch (e) {
        list = [{ probe: p, what: 'the probe itself failed: ' + String(e.message).split('\n')[0], n: 1, at: [] }];
      }
      checks++;
      console.log(`  ${list.length ? 'FOUND' : 'ok   '} ${p.padEnd(15)} ${((Date.now() - t) / 1000).toFixed(1)}s`);
      for (const f of list) {
        const { probe, what, n, at, ...more } = f,
          extra = Object.entries(more)
            .map(([k, v]) => `${k} ${v}`)
            .join(', ');
        console.log(
          `        ${what}${n > 1 ? ` (${n} times)` : ''}${extra ? ` [${extra}]` : ''}${at && at.length ? ' at tile ' + at.map(a => a.join(',')).join('  ') : ''}`
        );
        found.push({ city: name, ...f });
        if (flag('shots') && at && at.length) {
          fs.mkdirSync(outDir, { recursive: true });
          await page.evaluate(a => Probe.show(a), at[0]);
          await page.screenshot({ path: path.join(outDir, `${city.land}-${city.seed}-${p}-${at[0].join('_')}.png`) });
        }
      }
    }
    for (const e of [...new Set(errors)]) {
      console.log('  FOUND an error on the page: ' + e);
      found.push({ city: name, probe: 'page', what: e, n: 1 });
    }
    await page.close();
  }
  await browser.close();
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  if (!found.length) console.log(`\nNothing found: ${checks} probes over ${cities.length} cities in ${secs}s.`);
  else {
    const kinds = new Map();
    for (const f of found) kinds.set(f.probe + ': ' + f.what, (kinds.get(f.probe + ': ' + f.what) || 0) + 1);
    console.log(`\n${kinds.size} kinds of glitch found (${checks} probes over ${cities.length} cities in ${secs}s):`);
    for (const [k, n] of kinds) console.log(`  ${k}  (in ${n} ${n > 1 ? 'cities' : 'city'})`);
  }
  process.exit(found.length ? 1 : 0);
})().catch(e => {
  console.error(e);
  process.exit(2);
});
