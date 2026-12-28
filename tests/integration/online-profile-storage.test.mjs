import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../../contracts/common-buff-catalog.json' with {type:'json'};
import {createWebOnlineSimulation} from '../../apps/web/online-profile-storage.mjs';
import {PROFESSION_PROFILES as profiles} from '../../packages/professions/profiles.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {tryReflectProjectile} from '../../packages/combat-core/projectile-reflection.mjs';
import {encodeOwnedState,validateOwnedState,validateOwnedReferences} from '../../packages/online/owned-state.mjs';
import {encodeNetworkBinary} from '../../packages/online/network-binary.mjs';

const map = {sceneId:'profile-storage', lines:[
  {lineId:0, start:[-10000,0,0], end:[10000,0,0], type:'LINE_TYPE.LT_NORMAL'},
]};
const options = () => ({profile:profiles.RS, profiles, map, commonBuffs:catalog, networkOwnerId:'guard',
  preset:{onlineMatch:true, passives:[], guildPassives:[]}, actors:[
    {id:'shot', professionId:'DE', team:0, position:[0,0,0], lineId:0},
    {id:'guard', professionId:'RS', team:1, position:[100,0,0], lineId:0, facing:-1},
  ]});
const firstRow = profile => profile.states[Object.keys(profile.states)[0]];

function reflection(sim) {
  sim.networkEpochFor = () => 3;
  const shooter = sim.actor('shot'), guard = sim.actor('guard');
  guard.passivePolicy = {runeSlayer:{magicReflectChance:1}};
  const shot = sim.createEffect(shooter, {NAME:'DamageEffect_AN_Combo_XX_Projectile'}, {
    birthAnchor:{position:[100,50,0], rotation:[0,0,0], facing:1, customPosition:true},
  });
  encodeOwnedState(sim, shooter.id, {epoch:3, frameSeq:1});
  assert.ok(tryReflectProjectile(sim, shooter, guard, shot.damage.DAMAGE_DATA, {kind:'effect',id:shot.id}, true));
  const reflected = sim.state.effects.find(e => e.sourceReflection && !e.dead);
  assert.ok(reflected);
  const report = encodeOwnedState(sim, guard.id, {epoch:5,frameSeq:1});
  validateOwnedState(report);
  validateOwnedReferences(report, guard, sim.profileFor(guard), map, {actors:sim.state.actors,profiles:sim.profiles});
  const bytes = encodeNetworkBinary(report);
  // The public protocol accepts the reflected projectile. A secondary
  // damage child is local here and carries no independent reflection
  // receipt. Both factories must preserve the public validation boundary.
  const before = sim.state.effects.length;
  sim.createSecondaryDamage(reflected, guard, 'HIT_DAMAGE_EFFECT');
  assert.ok(sim.state.effects.length > before);
  assert.throws(() => encodeOwnedState(sim, guard.id, {epoch:5,frameSeq:2}), /invalid-owner-reflection/);
  return bytes;
}

test('Web online creation retains the registry, installed declarations and reflected projectile wire bytes', () => {
  const stockJson = JSON.stringify(profiles);
  const normal = createSimulation(options()), web = createWebOnlineSimulation(options());
  assert.deepEqual(web.profiles, normal.profiles);
  assert.deepEqual(web.snapshot(), normal.snapshot());
  assert.deepEqual(Object.keys(web.state.profileIds), Object.keys(profiles));
  for (const [id, stock] of Object.entries(profiles)) {
    const copy = web.profiles[id];
    assert.notEqual(firstRow(normal.profiles[id]), firstRow(stock));
    assert.notEqual(copy.states, stock.states);
    if (id === 'DE' || id === 'RS') assert.notEqual(firstRow(copy), firstRow(stock));
    else assert.equal(firstRow(copy), firstRow(stock));
  }
  for (const [id, stock] of Object.entries(profiles)) {
    for (const key of ['effectSets','damageEffects','buffFactors','buffTemplates','effectTemplates']) {
      assert.notEqual(web.profiles[id][key], stock[key], id + ' ' + key);
    }
    for (const [name, template] of Object.entries(stock.effectTemplates)) {
      const local = web.profiles[id].effectTemplates[name];
      assert.notEqual(local, template);
      for (const key of ['initialVelocity','initialSize']) {
        if (Array.isArray(template[key])) assert.notEqual(local[key], template[key], id + ' ' + name);
      }
    }
  }
  assert.deepEqual(reflection(web), reflection(normal));
  assert.equal(JSON.stringify(profiles) === stockJson, true);
  assert.deepEqual(web.snapshot(), normal.snapshot());
  const invalid = normal.snapshot();
  delete invalid.profileIds.LP;
  assert.throws(() => web.restore(invalid), /Snapshot actor profession/);
  assert.throws(() => createWebOnlineSimulation(options(), invalid), /Snapshot actor profession/);
});

test('a foreign source remains usable and initial effect arrays stay private before and after restore', () => {
  const sim = createWebOnlineSimulation(options());
  const name = 'DamageEffect_SI_SA_AN_Neutron_Bomb_Start';
  const effect = sim.createEffect(sim.actor('guard'), {NAME:name}, {sourceProfessionId:'LP'});
  assert.equal(sim.effectProfileFor(effect), sim.profiles.LP);
  const stock = profiles.LP.effectTemplates[effect.mainEffectName];
  const template = sim.profiles.LP.effectTemplates[effect.mainEffectName];
  assert.notEqual(template, stock);
  assert.notEqual(template.events, stock.events);
  assert.deepEqual(template.events, stock.events);
  assert.notEqual(effect.damage, profiles.LP.damageEffects[name].raw);
  assert.notEqual(effect.templateFields, stock.fields);
  for (const field of ['initialSize','initialVelocity']) {
    assert.equal(effect[field], template[field]);
    assert.notEqual(effect[field], stock[field]);
    const old = stock[field][0];
    effect[field][0]++;
    assert.equal(stock[field][0], old);
    effect[field][0] = old;
  }
  const snapshot = sim.snapshot();
  const restored = createWebOnlineSimulation(options(), snapshot);
  assert.deepEqual(restored.snapshot(), snapshot);
  assert.notEqual(firstRow(restored.profiles.LP), firstRow(profiles.LP));
  assert.equal(firstRow(restored.profiles.MM), firstRow(profiles.MM));
});

test('injected profile tables keep the ordinary simulation isolation', () => {
  const custom = {DE:profiles.DE, RS:profiles.RS, LP:profiles.LP};
  const sim = createWebOnlineSimulation({...options(), profiles:custom});
  assert.notEqual(firstRow(sim.profiles.LP), firstRow(custom.LP));
  assert.notEqual(sim.profiles.LP.effectTemplates.ADD_Neutron_Bomb_DummyBox.events,
    profiles.LP.effectTemplates.ADD_Neutron_Bomb_DummyBox.events);
});

test('a different default, room identity and active professions stay isolated through restore', () => {
  const config = {...options(), profile:profiles.MM};
  const normal = createSimulation(config);
  const state = normal.snapshot();
  state.profileId = profiles.BM.profileId;
  normal.restore(state);
  const web = createWebOnlineSimulation(config, state);
  assert.deepEqual(web.snapshot(), normal.snapshot());
  assert.deepEqual(web.profiles, normal.profiles);
  for (const id of ['MM','DE','RS','BM']) assert.notEqual(firstRow(web.profiles[id]), firstRow(profiles[id]));
  assert.equal(firstRow(web.profiles.LP), firstRow(profiles.LP));
});

test('practice and an edited default cannot activate the built-in room optimization', () => {
  const base = options();
  for (const override of [{preset:{...base.preset,onlineMatch:false}}, {profile:structuredClone(base.profile)}]) {
    const sim = createWebOnlineSimulation({...base,...override});
    assert.notEqual(firstRow(sim.profiles.LP), firstRow(profiles.LP));
  }
  assert.throws(() => createWebOnlineSimulation({...base,commonBuffs:{...catalog,schemaVersion:0}}),
    /Invalid common target buff-only catalog/);
});
