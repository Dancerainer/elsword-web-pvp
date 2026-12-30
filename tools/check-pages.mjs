import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const url = new URL(process.argv[2]);
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),
  args:['--enable-unsafe-swiftshader', '--disable-background-timer-throttling']
});
try {
  const page = await browser.newPage({viewport:{width:1280, height:720}});
  const failures = [];
  async function checkGuide(container) {
    const link = container.locator('a[data-offline-client]');
    await link.waitFor({state:'visible', timeout:10000});
    assert.equal(await link.getAttribute('href'), 'https://github.com/Dancerainer/elsword-web-pvp/releases/latest');
    assert.equal(await link.getAttribute('target'), '_blank');
    assert.match(await link.getAttribute('rel'), /noopener/);
    assert.match(await container.innerText(), /Desktop client[\s\S]*Offline practice/);
  }
  page.on('pageerror', error => failures.push(error.message));
  page.on('websocket', () => failures.push('Unexpected online connection'));
  page.on('request', request => {
    const target = new URL(request.url());
    if (target.origin === url.origin && target.pathname.startsWith('/api/')) failures.push(target.pathname);
  });
  page.on('console', message => {
    if (message.type() === 'error') console.error(message.text().slice(0, 250));
  });
  const start = Date.now();
  await page.goto(url.href, {waitUntil:'domcontentloaded', timeout:90000});
  const launch = page.locator('button[data-action=sparring]');
  async function lobby() {
    await page.waitForFunction(() => {
      const proof = window.webpvpLobby?.proof();
      return proof?.mode === 'lobby' && !proof.transitioning && !proof.onlineConnected &&
        document.querySelector('button[data-action=sparring]')?.disabled === false;
    }, null, {timeout:90000});
    const header = page.locator('.workbench-header');
    await checkGuide(header);
    const feedback = header.locator('a[data-offline-client] + a[data-feedback]');
    assert.ok(await feedback.isVisible());
    assert.equal(await feedback.getAttribute('href'), 'https://docs.google.com/forms/d/e/1FAIpQLSeEGxYqDK1gMJlkl_F1KJbBeBFEuHdgsMGzW2dlnx0l3YcGVw/viewform?hl=en');
    assert.equal(await feedback.getAttribute('target'), '_blank');
    assert.equal(await feedback.getAttribute('rel'), 'noopener noreferrer');
  }
  await lobby();
  console.log('Lobby ready in ' + (Date.now() - start) + ' ms');
  const language = page.locator('#language-picker');
  assert.equal(await language.locator('option').count(), 4);
  const opponent = page.locator('[data-action=sparring-opponent]');
  const selectedOpponent = await opponent.inputValue();
  const firstLabel = await launch.innerText();
  for (const code of ['ko','zh-CN','ja','en']) {
    await language.selectOption(code);
    assert.equal(await page.locator('html').getAttribute('lang'), code);
    assert.equal(await opponent.inputValue(), selectedOpponent);
    assert.equal((await launch.innerText()) === firstLabel, code === 'en');
    assert.equal(await page.locator('[data-feedback]').count(), 1);
  }
  const portraits = page.locator('.online-lobby button[data-profession-id]');
  assert.equal(await portraits.count(), 12);
  assert.equal(await page.locator('.online-lobby button[data-profession-id]:disabled').count(), 9);
  assert.ok(await page.locator('[data-action=costume]').isDisabled());
  const map = page.getByRole('combobox', {name:'Practice map', exact:true});
  assert.equal(await map.locator('option').count(), 2);
  const roof = 'elder-wally-castle-roof-stage4', center = 'elder-wally-castle-center-stage4';
  for (const [player, rival, stage] of [['RF','LK',roof],['GM','RF',center]]) {
    if (await page.evaluate(() => window.webpvpLobby.proof().professionId) !== player)
      await page.locator('[data-action=choose-profession-' + player + ']').click();
    await page.waitForFunction(id => window.webpvpLobby?.proof().professionId === id &&
      document.querySelector('button[data-action=sparring]')?.disabled === false, player);
    await page.locator('[data-action=sparring-opponent]').selectOption(rival);
    await map.selectOption(stage);
    if (stage === roof) {
      const selected = Date.now();
      await page.waitForFunction(() => document.querySelector('[data-sparring-preload]')?.dataset.state === 'ready',
        null, {timeout:240000});
      console.log('Background preload complete in ' + (Date.now() - selected) + ' ms');
    }
    const before = Date.now();
    await launch.click();
    await checkGuide(page.locator('#match-loading'));
    const state = await page.waitForFunction(() => {
      const error = document.querySelector('.load-error:not([hidden]),.lobby-entry-error,#battle-runtime-error');
      if (error) throw Error(error.textContent);
      const work = window.webPvpWorkbench;
      const view = work?.renderSnapshot();
      if (view?.mode !== 'sparring' || view.frame < 15 || document.querySelector('.pvp-hud')?.hidden !== false)
        return false;
      const actors = work.snapshot().actors;
      return {map:work.manifest().map.sceneId, player:actors.find(a => a.id === view.localPlayerId)?.professionId,
        rival:actors.find(a => a.id !== view.localPlayerId)?.professionId};
    }, null, {timeout:240000});
    assert.deepEqual(await state.jsonValue(), {player, rival, map:stage});
    console.log(player + ' vs ' + rival + ' at ' + stage + ' ready in ' + (Date.now() - before) + ' ms');
    assert.equal(await page.locator('a[data-offline-client]:visible, a[data-feedback]:visible').count(), 0);
    const frame = await page.evaluate(() => window.webPvpWorkbench.renderSnapshot().frame);
    const back = page.locator('#lobby');
    const original = await back.innerText();
    await language.selectOption(stage === roof ? 'ko' : 'ja');
    assert.notEqual(await back.innerText(), original);
    await page.waitForFunction(before => window.webPvpWorkbench.renderSnapshot().frame > before, frame);
    await back.click();
    await page.waitForSelector('button[data-action=sparring]');
    assert.equal(await language.inputValue(), stage === roof ? 'ko' : 'ja');
    await language.selectOption('en');
    await lobby();
  }
  assert.deepEqual(failures, []);

  // The release fallback also needs to work without the entry script and
  // without a functioning service worker. No download or GitHub API call.
  for (const javaScriptEnabled of [false, true]) {
    const blocked = await browser.newPage({javaScriptEnabled, serviceWorkers:'block'});
    try {
      await blocked.goto(url.href, {waitUntil:'domcontentloaded', timeout:90000});
      const panel = blocked.locator(javaScriptEnabled ? '.lobby-entry-error' : '#startup');
      await panel.waitFor({state:'visible'});
      await checkGuide(panel);
      assert.equal(await panel.locator('a[data-feedback]').count(), 0);
    } finally {
      await blocked.close();
    }
  }
  console.log('Lobby feedback verified on entry and after both matches');
  console.log('Offline client links verified in the lobby, on entry and on startup failures');
} finally {
  await browser.close();
}