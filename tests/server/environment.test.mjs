import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {resolveFullAssetRoot} from '../../apps/arena/start.mjs';
import {serverLaunchOptions} from '../../apps/server/dev-server.mjs';
import {listenOptions, serverSetting} from '../../apps/server/environment.mjs';
import {stunOptionsFromEnvironment} from '../../apps/server/stun-server.mjs';
import {turnOptionsFromEnvironment} from '../../apps/server/turn-credentials.mjs';

function prefixed(prefix, values) {
  return Object.freeze(Object.fromEntries(Object.entries(values).map(([key, value]) => [prefix + key, value])));
}

for (const prefix of ['RF_', 'WEB_PVP_']) {
  test(prefix + 'settings retain the same per-option conversions and locations', () => {
    const env = prefixed(prefix, {
      HOST: 'localhost', PORT: '0', ACCESS_LOG: '1',
      ASSET_ROOT: 'assets', ACCOUNT_ROOT: 'accounts', CLIENT_UPDATE_ROOT: 'updates',
      PUBLIC_ORIGIN: 'https://pvp.example.org', REQUIRE_FULL_ROSTER: '1', RESOURCE_DELIVERY: '1',
      EGRESS_BYTES_PER_SECOND: '4096', NETWORK_PEER_MODE: 'relay', ROOM_WORKERS: '0', ROOM_CATALOG: '0',
      ONLINE_EVENT_TRANSPORT: 'poll', TRUST_LOOPBACK_PROXY: '1',
      RELAY_PACER_INTERVAL_MS: '75', RELAY_PACER_MODE: 'bounded',
      RTC_ICE_SERVERS: '[{"urls":"stun:example.org"}]',
      RTC_TURN_URLS: '["turn:example.org"]', RTC_TURN_SECRET: 'fixture', RTC_TURN_TTL_SECONDS: '300',
      RTC_STUN_HOST: 'localhost', RTC_STUN_PORT: '3478',
    });
    assert.deepEqual(serverLaunchOptions({env}), {host: 'localhost', port: 0, options: {
      accessLog: true, assetRoot: 'assets', accountRoot: 'accounts', clientUpdateRoot: 'updates',
      publicOrigin: 'https://pvp.example.org', requireFullRoster: true, resourceDeliveryEnabled: true,
      updateBandwidthOptions: {bytesPerSecond: 4096}, peerMode: 'relay', roomWorkers: false, roomCatalog: false,
      onlineEventTransport: 'poll', trustLoopbackProxy: true,
      relayPacerIntervalMs: 75, relayPacerMode: 'bounded',
      rtcIceServers: [{urls: 'stun:example.org'}],
      rtcTurn: {urls: ['turn:example.org'], secret: 'fixture', ttlSeconds: 300},
    }});
    assert.deepEqual(stunOptionsFromEnvironment(env), {host: 'localhost', port: 3478});
  });
}

test('each defined primary value wins, including zero and an explicit empty string', () => {
  const env = {
    RF_HOST: 'localhost', WEB_PVP_HOST: undefined, RF_PORT: '4197', WEB_PVP_PORT: '0',
    RF_ACCOUNT_ROOT: 'old', WEB_PVP_ACCOUNT_ROOT: path.join('private', 'accounts'),
    RF_ASSET_ROOT: 'previous', WEB_PVP_ASSET_ROOT: 'new',
    RF_CLIENT_UPDATE_ROOT: 'old-updates', WEB_PVP_CLIENT_UPDATE_ROOT: '',
    RF_RESOURCE_DELIVERY: '1', WEB_PVP_RESOURCE_DELIVERY: '0',
    RF_ROOM_WORKERS: '1', WEB_PVP_ROOM_WORKERS: '0',
    RF_RTC_STUN_PORT: '3478', WEB_PVP_RTC_STUN_PORT: '',
    RF_RTC_TURN_URLS: '["turn:example.org"]', WEB_PVP_RTC_TURN_SECRET: 'fixture',
  };
  assert.equal(serverSetting('ACCESS_LOG', env), undefined);
  assert.deepEqual(listenOptions(env), {host: 'localhost', port: 0});
  const {options} = serverLaunchOptions({env});
  assert.equal(options.assetRoot, 'new');
  assert.equal(options.accountRoot, env.WEB_PVP_ACCOUNT_ROOT);
  assert.equal(options.clientUpdateRoot, path.join('private', 'client-updates'));
  assert.equal(options.roomWorkers, false);
  assert.equal(options.roomCatalog, true);
  assert.equal(options.resourceDeliveryEnabled, false);
  assert.equal(options.rtcTurn.ttlSeconds, 600);
  assert.equal(stunOptionsFromEnvironment(env), null);
  assert.throws(() => stunOptionsFromEnvironment({...env, WEB_PVP_RTC_STUN_PORT: '0'}), /invalid-stun-env-port/);
  assert.deepEqual(listenOptions({...env, WEB_PVP_HOST: '', WEB_PVP_PORT: ''}), {host: '127.0.0.1', port: 4196});
});

test('invalid RTC options do not include input values in parser errors', () => {
  assert.throws(() => serverLaunchOptions({env: {WEB_PVP_RTC_ICE_SERVERS: 'private fixture'}}),
    {message: 'invalid-rtc-ice-servers-json'});
  const env = {RF_RTC_TURN_SECRET: 'fixture', WEB_PVP_RTC_TURN_URLS: 'private fixture'};
  assert.throws(() => turnOptionsFromEnvironment(env), {message: 'invalid-turn-urls'});
  assert.throws(() => turnOptionsFromEnvironment({...env, WEB_PVP_RTC_TURN_SECRET: ''}),
    {message: 'incomplete-turn-config'});
});

test('only the full launcher enables delivery by default on loopback', () => {
  const fullAssetRoot = 'validated';
  assert.equal(serverLaunchOptions({env: {}}).options.resourceDeliveryEnabled, false);
  for (const host of [undefined, '127.0.0.1', 'localhost', '::1', '0.0.0.0', '']) {
    const env = {WEB_PVP_HOST: host};
    const {options} = serverLaunchOptions({env, fullAssetRoot});
    assert.equal(options.resourceDeliveryEnabled, host !== '0.0.0.0' && host !== '');
  }
  for (const value of ['0', '']) {
    const env = {RF_RESOURCE_DELIVERY: '1', WEB_PVP_RESOURCE_DELIVERY: value};
    assert.equal(serverLaunchOptions({env, fullAssetRoot}).options.resourceDeliveryEnabled, false);
  }
});

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'web-pvp-env-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(path.join(root, 'dist'));
  await writeFile(path.join(root, 'dist', 'game.js'), '');
  return root;
}

test('verified --client assets take priority over either root and enforce a full roster', async t => {
  const root = await fixture(t);
  const desktop = path.join(root, 'desktop');
  const content = path.join(desktop, 'resources', 'content');
  const assets = path.join(content, 'assets');
  const env = {RF_ASSET_ROOT: path.join(root, 'legacy'), WEB_PVP_ASSET_ROOT: path.join(root, 'primary'),
    WEB_PVP_REQUIRE_FULL_ROSTER: '0'};
  const name = 'native/manifest.json';
  const hash = createHash('sha256').update('{}').digest('hex');
  for (const dir of [assets, env.RF_ASSET_ROOT, env.WEB_PVP_ASSET_ROOT]) {
    await mkdir(path.join(dir, 'native'), {recursive: true});
    await writeFile(path.join(dir, name), '{}');
  }
  await writeFile(path.join(content, 'client-manifest.json'), JSON.stringify({assets: {[name]: hash}}));
  assert.equal(await resolveFullAssetRoot([], {root, env}), env.WEB_PVP_ASSET_ROOT);
  const fullAssetRoot = await resolveFullAssetRoot(['--client', desktop], {root, env});
  assert.equal(fullAssetRoot, assets);
  const {options} = serverLaunchOptions({env, fullAssetRoot});
  assert.equal(options.assetRoot, assets);
  assert.equal(options.requireFullRoster, true);
  await writeFile(path.join(assets, name), 'damaged');
  await assert.rejects(resolveFullAssetRoot(['--client', content], {root, env}), /Damaged full client asset/);
});

test('either runtime archive setting selects local archives without a network request', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('network disabled'); });
  const root = await fixture(t);
  for (const prefix of ['RF_', 'WEB_PVP_']) {
    const env = prefixed(prefix, {RUNTIME_ARCHIVES: root});
    await assert.rejects(resolveFullAssetRoot([], {root, env}), /Missing or damaged local archive/);
  }
  assert.equal(fetch.mock.callCount(), 0);
});
