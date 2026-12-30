import {DEFAULT_PROFESSION_ID, SPARRING_PROFESSIONS} from '../../packages/professions/catalog.mjs';
import {DEFAULT_KEY_BINDINGS, normalizeKeyBindings} from '../../packages/input/key-bindings.mjs';
import {MAP_NAMES} from '../../packages/online/map-pool.mjs';

const flags = Object.fromEntries(SPARRING_PROFESSIONS.map(id => [id, true]));
export const PAGES_SCENES = Object.freeze(['elder-wally-castle-roof-stage4', 'elder-wally-castle-center-stage4']);
const maps = PAGES_SCENES.map(id => ({id, name:MAP_NAMES[id], enabled:true, modes:[]}));
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function profession(id) {
  if (!SPARRING_PROFESSIONS.includes(id)) throw RangeError('Unknown sparring class');
  return id;
}

// The build supplies the catalog and AI loadouts so neither enters the startup bundle.
export function pagesSkills(metadata, createSparringLoadout) {
  return Object.fromEntries(SPARRING_PROFESSIONS.map(id => {
    const branches = Object.fromEntries(Object.values(metadata.professions[id].capabilities)
      .filter(row => row.supported && row.selectable !== false && !row.passive && !row.pvpDisabled)
      .map(row => [row.skillId, (row.branches ?? []).filter(b => b.selectable !== false).map(b => b.id ?? b.branchId)]));
    const defaults = normalizeSkills({loadout:createSparringLoadout(id)}, branches).loadout;
    return [id, {branches, defaults}];
  }));
}

function normalizeSkills({schemaVersion = 1, loadout, branchChoices = {}}, branches) {
  if (schemaVersion !== 1 || !Array.isArray(loadout) || loadout.length !== 8 || !record(branchChoices))
    throw TypeError('Invalid skill setup');
  const choices = {}, equipped = new Set();
  function choose(id, branch) {
    if (!Object.hasOwn(branches, id) || (branch !== 'none' && !branches[id].includes(branch))
      || (Object.hasOwn(choices, id) && choices[id] !== branch)) throw RangeError('Invalid skill trait');
    choices[id] = branch;
  }
  for (const [id, branch] of Object.entries(branchChoices)) choose(id, branch);
  const slots = loadout.map(slot => {
    if (slot === null) return null;
    const id = slot.skillId;
    if (!record(slot) || !(Number.isSafeInteger(id) || typeof id === 'string') || equipped.has(Number(id)))
      throw RangeError('Invalid skill slot');
    const {branchId = choices[id] ?? 'none'} = slot;
    choose(id, branchId);
    equipped.add(Number(id));
    return {skillId:Number(id), branchId};
  });
  return {loadout:slots, branchChoices:choices};
}

/** Serve the single-player subset of the offline API entirely inside this tab. */
export function createPagesApi({buildVersion, files, storage, skills}) {
  // Independent keys keep a corrupt or outdated skill bar from resetting other settings.
  const prefix = 'elsword-web-pvp:sparring:v1:';
  const state = {};
  function load(key, normalize, fallback) {
    try {
      const raw = storage?.getItem(prefix + key);
      if (raw != null) return normalize(JSON.parse(raw));
    } catch { /* Storage may be blocked or contain an outdated value. */ }
    return normalize(fallback);
  }
  function save(key, value) {
    state[key] = value;
    try { storage?.setItem(prefix + key, JSON.stringify(value)); }
    catch { /* Retain changes in memory when storage is full or unavailable. */ }
  }
  state.professionId = load('professionId', profession, DEFAULT_PROFESSION_ID);
  state.keys = load('keys', normalizeKeyBindings, DEFAULT_KEY_BINDINGS);
  for (const id of SPARRING_PROFESSIONS) {
    const {defaults, branches} = skills[id];
    state[id] = load(id, value => normalizeSkills(value, branches), {loadout:defaults});
  }
  const session = () => Response.json({
    username:'offline-player', role:'player', professionId:state.professionId, nickname:'Player',
    costumes:{elsword:'default', raven:'default', elesis:'default'},
    offlinePractice:true, sparringOnly:true, localResourceClient:true, buildVersion,
    professions:flags, professionFlags:flags, traceExport:'download', online:{queued:false}
  });
  return async (path, init = {}) => {
    try {
      const {pathname, searchParams} = new URL(path, 'https://sparring.invalid/');
      const method = (init.method ?? 'GET').toUpperCase();
      function body() {
        if (typeof init.body !== 'string' || init.body.length > 32768) throw TypeError('Invalid request body');
        const data = JSON.parse(init.body);
        if (!record(data)) throw TypeError('Invalid request body');
        return data;
      }
      if (method === 'GET') {
        if (pathname === '/api/session') return session();
        if (pathname === '/api/asset-versions') return Response.json({schemaVersion:1, files});
        if (pathname === '/api/practice/maps') return Response.json({maps, defaultSceneId:PAGES_SCENES[0]});
      }
      if (pathname === '/api/key-preferences' && ['GET','PUT'].includes(method)) {
        if (method === 'PUT') save('keys', normalizeKeyBindings(body()));
        return Response.json({preferences:state.keys});
      }
      if (pathname === '/api/skill-preferences' && ['GET','PUT'].includes(method)) {
        const data = method === 'PUT' ? body() : null;
        const queryId = searchParams.get('professionId');
        const id = profession(data?.professionId === undefined ? queryId ?? state.professionId : data.professionId);
        if (queryId !== null && queryId !== id) throw RangeError('Conflicting sparring class');
        if (data) save(id, normalizeSkills(data, skills[id].branches));
        return Response.json({professionId:id, preferences:state[id]});
      }
      if (method === 'POST' && pathname === '/api/preferences/profession') {
        save('professionId', profession(body().professionId));
        return session();
      }
      return Response.json({error:'sparring-only'}, {status:method === 'GET' ? 404 : 405});
    } catch {
      return Response.json({error:'invalid-offline-request'}, {status:400});
    }
  };
}
