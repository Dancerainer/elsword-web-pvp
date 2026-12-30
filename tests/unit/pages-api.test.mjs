import test from 'node:test';
import assert from 'node:assert/strict';
import {createPagesApi, pagesSkills} from '../../apps/web/pages-api.mjs';
import {createLobbyConfiguration} from '../../apps/web/lobby-configuration.mjs';
import {normalize} from '../../apps/server/skill-preferences.mjs';
import {getProfessionProfile, getProfessionPreset} from '../../packages/professions/profiles.mjs';
import {DEFAULT_KEY_BINDINGS} from '../../packages/input/key-bindings.mjs';
import {createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import metadata from '../../contracts/lobby-config-v45.json' with {type:'json'};

const skills = pagesSkills(metadata, createSparringLoadout);
const files = {'native/manifest.json':'a'.repeat(64)};
const open = storage => createPagesApi({buildVersion:'test', files, storage, skills});
const write = (method, data) => ({method, body:JSON.stringify(data)});
async function request(api, path, init) {
  const response = await api('/api/' + path, init);
  assert.equal(response.status, 200, path);
  return response.json();
}
function memory() {
  const data = new Map();
  return {data, getItem:key => data.get(key), setItem:(key, value) => data.set(key, value)};
}

test('static sessions enable only the three sparring classes and two castle stages', async () => {
  const api = open(null);
  const session = await request(api, 'session');
  assert.equal(session.buildVersion, 'test');
  assert.equal(session.offlinePractice, true);
  assert.equal(session.sparringOnly, true);
  assert.equal(session.professionId, 'RF');
  assert.deepEqual(session.professionFlags, {LK:true, RF:true, GM:true});
  assert.deepEqual(session.professions, session.professionFlags);
  const {maps, defaultSceneId} = await request(api, 'practice/maps');
  assert.equal(defaultSceneId, 'elder-wally-castle-roof-stage4');
  assert.deepEqual(maps, [
    {id:'elder-wally-castle-roof-stage4', name:'Wally’s Castle Rooftop', enabled:true, modes:[]},
    {id:'elder-wally-castle-center-stage4', name:'Wally’s Castle Center', enabled:true, modes:[]}
  ]);
  assert.deepEqual(await request(api, 'asset-versions'), {schemaVersion:1, files});
  assert.equal((await api('/api/online/maps')).status, 404);
  assert.equal((await api('/api/online/queue', write('POST', {}))).status, 405);
});

test('each class starts with eight usable skills and supports the offline server traits', async () => {
  const api = open(null);
  for (const id of ['LK','RF','GM']) {
    const {preferences} = await request(api, 'skill-preferences?professionId=' + id);
    assert.equal(preferences.loadout.filter(Boolean).length, 8);
    const validate = value => normalize(value, getProfessionProfile(id), getProfessionPreset(id));
    assert.deepEqual(preferences, validate({loadout:createSparringLoadout(id)}));
    for (const [skillId, branches] of Object.entries(skills[id].branches))
      for (const trait of ['none', ...branches])
        validate({loadout:Array(8).fill(null), branchChoices:{[skillId]:trait}});
  }
});

test('lobby confirmation preserves empty slots and unequipped traits on reload by class', async () => {
  const storage = memory();
  const lobby = createLobbyConfiguration({
    username:'offline-player', fetch:open(storage),
    loadData:async () => ({skills:Object.values(metadata.professions.LK.capabilities).map(s => ({id:s.skillId}))})
  });
  const row = await lobby.loadProfession('LK');
  assert.deepEqual(row.loadout, createSparringLoadout('LK'));
  assert.equal(storage.data.size, 0);
  row.loadout[0] = null;
  await lobby.confirm('LK');
  const api = open(storage);
  const {preferences} = await request(api, 'skill-preferences?professionId=LK');
  assert.deepEqual(preferences.loadout, row.loadout);
  assert.deepEqual(preferences.branchChoices, row.branchChoices);
  assert.deepEqual((await request(api, 'skill-preferences')).preferences.loadout, createSparringLoadout('RF'));
});

test('class and controls persist, only default costumes are available', async () => {
  const storage = memory(), api = open(storage);
  await request(api, 'preferences/profession', write('POST', {professionId:'GM'}));
  storage.data.set('elsword-web-pvp:sparring:v1:elesis', '"nasod"');
  assert.equal((await api('/api/preferences/costume', write('POST', {professionId:'GM', costumeId:'nasod'}))).status, 405);
  assert.equal((await api('/api/nickname-preferences', write('PUT', {nickname:'Knight'}))).status, 405);
  const keys = structuredClone(DEFAULT_KEY_BINDINGS);
  keys.bindings.z = 'KeyB';
  await request(api, 'key-preferences', write('PUT', keys));
  const reload = open(storage), session = await request(reload, 'session');
  assert.equal(session.professionId, 'GM');
  assert.equal(session.nickname, 'Player');
  assert.equal(session.costumes.elesis, 'default');
  assert.equal(session.costumes.raven, 'default');
  assert.equal((await request(reload, 'skill-preferences')).professionId, 'GM');
  assert.deepEqual((await request(reload, 'key-preferences')).preferences, keys);
  for (const [key, value] of storage.data) if (value === '"GM"') storage.data.set(key, '{');
  const restored = await request(open(storage), 'session');
  assert.equal(restored.professionId, 'RF');
  assert.equal(restored.nickname, 'Player');
});

test('blocked or unavailable storage retains edits until the tab closes', async () => {
  const denied = () => { throw Error('Storage denied'); };
  for (const storage of [null, {getItem:denied, setItem:denied}]) {
    const api = open(storage);
    await request(api, 'preferences/profession', write('POST', {professionId:'LK'}));
    await request(api, 'skill-preferences', write('PUT', {loadout:Array(8).fill(null)}));
    assert.equal((await request(api, 'session')).professionId, 'LK');
    assert.deepEqual((await request(api, 'skill-preferences')).preferences.loadout, Array(8).fill(null));
  }
});

test('invalid and cross-class edits do not modify the current profile', async () => {
  const storage = memory(), api = open(storage);
  const initial = await request(api, 'session');
  const loadout = createSparringLoadout('RF');
  const reject = async (path, init) => assert.equal((await api('/api/' + path, init)).status, 400, path);
  await reject('preferences/profession', write('POST', {professionId:'VC'}));
  await reject('key-preferences', write('PUT', {bindings:{}}));
  await reject('skill-preferences', {method:'PUT', body:'{'});
  await reject('skill-preferences?professionId=VC');
  await reject('skill-preferences', write('PUT', {professionId:null, loadout}));
  await reject('skill-preferences?professionId=LK', write('PUT', {loadout}));
  await reject('skill-preferences?professionId=LK', write('PUT', {professionId:'RF', loadout}));
  await reject('skill-preferences', write('PUT', {loadout:Array(8).fill(loadout[0])}));
  await reject('skill-preferences', write('PUT', {loadout, branchChoices:{[loadout[0].skillId]:'none'}}));
  await reject('skill-preferences', write('PUT', {loadout, branchChoices:{constructor:'none'}}));
  assert.deepEqual(await request(api, 'session'), initial);
  assert.equal(storage.data.size, 0);
});
