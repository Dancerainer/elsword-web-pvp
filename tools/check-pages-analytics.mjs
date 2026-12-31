// Build with GA4_MEASUREMENT_ID=G-TEST123456, serve runtime/pages under
// /elsword-web-pvp/ on loopback and pass that URL to this script.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const url = new URL(process.argv[2]);
assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname) && url.pathname === '/elsword-web-pvp/');
const tag = 'https://www.googletagmanager.com/gtag/js?id=G-TEST123456';
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),
  args:['--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']
});
try {
  const context = await browser.newContext({viewport:{width:1280, height:720}});
  const requests = [], failures = [];
  let block = false;
  // Stub the library itself. Even an accidentally configured live tag cannot reach Google.
  await context.route(target => target.origin !== url.origin, route => {
    const request = route.request();
    requests.push(request.url());
    if (request.headers().referer) failures.push('Referrer sent to tag');
    if (block || request.url() !== tag) return route.abort();
    return route.fulfill({contentType:'text/javascript', body:`
      document.cookie = 'webpvp_ga=sample; Path=/elsword-web-pvp/';
      document.cookie = 'webpvp_ga_TEST123456=sample; Path=/elsword-web-pvp/';
    `});
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => failures.push(error.message));
  const panel = page.locator('#pages-consent'), frame = page.locator('iframe[src$="analytics.html"]');
  const launch = page.locator('button[data-action=sparring]');
  const opponent = page.locator('[data-action=sparring-opponent]');
  const privacy = page.locator('#pages-privacy');
  const accept = page.locator('[data-consent=allow]'), decline = page.locator('[data-consent=decline]');
  const lobby = () => page.waitForSelector('button[data-action=sparring]:enabled', {timeout:90000});
  const observed = name => page.waitForFunction(event => document.querySelector('iframe[src$="analytics.html"]')
    ?.contentWindow.dataLayer?.some(row => row[0] === 'event' && row[1] === event), name);
  const commands = () => frame.evaluate(el => el.contentWindow.dataLayer.map(row => Array.from(row)));
  const cookies = async () => (await context.cookies(url.href)).map(c => c.name).sort();

  async function play() {
    await launch.click();
    await page.waitForFunction(() => {
      const error = document.querySelector('.load-error:not([hidden]), .lobby-entry-error, #battle-runtime-error');
      if (error) throw Error(error.textContent);
      return document.querySelector('.pvp-hud:not([hidden]) .pvp-banner')?.dataset.piece === 'FIGHT';
    }, null, {timeout:240000});
    const start = await page.evaluate(() => window.webPvpWorkbench.renderSnapshot().frame);
    await page.waitForFunction(frame => window.webPvpWorkbench.renderSnapshot().frame >= frame + 120, start);
    await page.locator('#lobby').click();
    await lobby();
  }

  await page.goto(new URL('?utm_source=private-marker#private-marker', url).href);
  await lobby();
  await panel.waitFor({state:'visible'});
  assert.equal(await frame.count(), 0);
  await decline.click();
  await page.reload();
  await lobby();
  assert.equal(await panel.isVisible(), false);
  assert.equal(await frame.count(), 0);
  assert.deepEqual(requests, []);
  assert.deepEqual(await cookies(), []);

  await opponent.selectOption('GM');
  await privacy.click();
  await accept.click();
  await observed('lobby_ready');
  assert.equal(await frame.evaluate(el => el.contentDocument.referrer), '');
  await opponent.selectOption('LK');
  await page.getByRole('combobox', {name:'Practice map'}).selectOption('elder-wally-castle-center-stage4');
  const feedback = page.locator('a[data-feedback]');
  await feedback.evaluate(link => link.addEventListener('click', event => event.preventDefault(), {once:true}));
  await feedback.click();
  await observed('feedback_click');
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', {message:'private-marker'})));
  await observed('game_error');
  await play();
  await observed('play_time');
  const log = await commands();
  assert.doesNotMatch(JSON.stringify(log), /private-marker|offline-player|docs\.google\.com/);
  assert.deepEqual(log.slice(0, 2), [
    ['consent', 'default', {ad_storage:'denied', ad_user_data:'denied',
      ad_personalization:'denied', analytics_storage:'denied'}],
    ['consent', 'update', {analytics_storage:'granted'}]
  ]);
  const config = log.find(row => row[0] === 'config')[2];
  assert.deepEqual(log[2], ['set', config]);
  assert.equal(log[3][0], 'js');
  assert.equal(config.cookie_prefix, 'webpvp');
  assert.equal(config.cookie_expires, 180 * 86400);
  assert.equal(config.cookie_domain, 'none');
  assert.equal(config.send_page_view, false);
  assert.equal(config.cookie_path, url.pathname);
  assert.equal(config.allow_google_signals, false);
  assert.equal(config.allow_ad_personalization_signals, false);
  const events = log.filter(row => row[0] === 'event');
  assert.deepEqual(events.map(row => row[1]), ['page_view', 'lobby_ready', 'character_select', 'map_select',
    'feedback_click', 'game_error', 'match_requested', 'game_loaded', 'match_start', 'play_time']);
  const params = Object.fromEntries(events.map(([,name, data]) => [name, data]));
  assert.equal(params.character_select.side, 'opponent');
  assert.equal(params.map_select.map_id, 'elder-wally-castle-center-stage4');
  assert.ok(params.game_error.error_kind);
  assert.equal(params.match_start.class_id, 'RF');
  assert.equal(params.match_start.opponent_id, 'LK');
  assert.ok(params.play_time.play_seconds > 0);
  assert.deepEqual(requests, [tag]);

  // Consent survives another visit. Revocation removes only cookies for this game.
  const peer = await context.newPage();
  await peer.goto(new URL('#privacy', url).href);
  await peer.locator('#pages-consent').waitFor({state:'visible'});
  await peer.waitForFunction(() => document.querySelector('iframe[src$="analytics.html"]')
    ?.contentWindow.dataLayer?.some(row => row[0] === 'event' && row[1] === 'lobby_ready'));
  await page.bringToFront();
  await page.evaluate(() => { document.cookie = '_ga=unrelated; Path=/'; });
  assert.deepEqual(await cookies(), ['_ga', 'webpvp_ga', 'webpvp_ga_TEST123456']);
  await privacy.click();
  await decline.click();
  await frame.waitFor({state:'detached'});
  await peer.locator('iframe[src$="analytics.html"]').waitFor({state:'detached'});
  await peer.close();
  assert.deepEqual(await cookies(), ['_ga']);
  assert.deepEqual(requests, [tag, tag]);

  block = true;
  await privacy.click();
  const blocked = page.waitForEvent('requestfailed', request => request.url() === tag);
  await accept.click();
  await blocked;
  await frame.waitFor({state:'detached'});
  await play();
  assert.deepEqual(requests, [tag, tag, tag]);
  assert.deepEqual(failures, []);
  console.log('Verified opt-in, event order, early exit, cookie removal and gameplay with the tag blocked.');
} finally {
  await browser.close();
}
