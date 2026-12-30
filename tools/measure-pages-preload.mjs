// Usage: node tools/measure-pages-preload.mjs <URL of a running Pages build>
//
// The v11 profile was measured in Edge with the default frozen skill sets,
// using a fresh 1280x720 browser context for each rooftop mirror match.
// These are pack grouping hints from the web simulation. Unobserved files
// still load on demand. Scene and sound resources are handled separately.
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const classes = ['RF', 'LK', 'GM'];
const roof = 'elder-wally-castle-roof-stage4';
const output = new URL('../contracts/pages-preload-v11.json', import.meta.url);
const site = new URL(process.argv[2]);

function formatProfile(trace) {
  const paths = new Map();
  for (const id of classes) {
    for (const file of new Set(trace[id])) {
      if (/^(scene|ui\/lobby)\/|\.(ogg|wav)$/i.test(file)) continue;
      if (file.startsWith('/') || file.split('/').includes('..') || /\p{Script=Han}/u.test(file))
        throw Error('Unexpected resource path');
      if (!paths.has(file)) paths.set(file, []);
      paths.get(file).push(id);
    }
  }
  const lines = [...paths.keys()].sort().map(file => {
    const ids = paths.get(file);
    const group = ids.length === classes.length ? ['common'] : ids;
    return '  ' + JSON.stringify(file) + ': ' + JSON.stringify(group);
  });
  return '{\n' + lines.join(',\n') + '\n}\n';
}

async function observe(browser, id) {
  const page = await browser.newPage({viewport:{width:1280, height:720}});
  try {
    await page.goto(site.href, {waitUntil:'domcontentloaded', timeout:90000});
    const start = page.locator('button[data-action=sparring]');
    await start.waitFor({state:'visible', timeout:90000});
    if (await page.evaluate(() => window.webpvpLobby.proof().professionId) !== id)
      await page.locator('[data-action=choose-profession-' + id + ']').click();
    await page.waitForFunction(id => window.webpvpLobby?.proof().professionId === id &&
      document.querySelector('button[data-action=sparring]')?.disabled === false, id);
    await page.locator('[data-action=sparring-opponent]').selectOption(id);
    await page.getByRole('combobox', {name:'Practice map', exact:true}).selectOption(roof);

    const files = new Set();
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === site.origin && url.pathname.startsWith('/assets/'))
        files.add(decodeURIComponent(url.pathname.slice(8)));
    });
    await start.click();
    await page.waitForFunction(({id, roof}) => {
      const error = document.querySelector('.load-error:not([hidden]),.lobby-entry-error,#battle-runtime-error');
      if (error) throw Error(error.textContent);
      const game = window.webPvpWorkbench;
      const view = game?.renderSnapshot();
      if (view?.mode !== 'sparring' || view.frame < 5 || document.querySelector('.pvp-hud')?.hidden !== false)
        return false;
      const actors = game.snapshot().actors;
      if (game.manifest().map.sceneId !== roof || actors.length !== 2 || actors.some(a => a.professionId !== id))
        throw Error('Unexpected sparring matchup');
      return true;
    }, {id, roof}, {timeout:240000});
    if (!files.has(id.toLowerCase() + '/runtime-pose.json')) throw Error('Missing pose request for ' + id);
    console.log(id, files.size, 'distinct resources observed');
    return files;
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),
  args:['--enable-unsafe-swiftshader', '--disable-background-timer-throttling']
});
try {
  const trace = {};
  for (const id of classes) trace[id] = await observe(browser, id);
  await writeFile(output, formatProfile(trace));
} finally {
  await browser.close();
}
