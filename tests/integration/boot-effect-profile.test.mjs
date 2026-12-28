import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROFESSION_PROFILES} from '../../packages/professions/profiles.mjs';
import {installCommonBuffs} from '../../packages/combat-core/buffs.mjs';
import {installAddMoonlightSource} from '../../packages/combat-core/add-moonlight-source-v45.mjs';
import {installElesisFeedbackSource} from '../../packages/combat-core/elesis-feedback-source-v45.mjs';
import {installAddDeCommandSource} from '../../packages/combat-core/add-de-command-v45.mjs';
import {installAddCrestDisplayProfile} from '../../packages/combat-assets/add-crest-display-v61.mjs';
import {createBootEffectProfile} from '../../apps/web/boot-effect-profile.mjs';
import {collectEffectMeshBudget} from '../../apps/web/effect-prewarm.mjs';

const json = file => JSON.parse(readFileSync(new URL('../../contracts/' + file, import.meta.url)));
const catalog = json('common-buff-catalog.json');
const maps = ['buffTemplates','buffFactors','effectSets','damageEffects','effectTemplates'];
const before = (profile, buffs) => installAddMoonlightSource(installCommonBuffs(structuredClone(profile), buffs));

// Repeat the downstream view installers to catch writes through a shared row.
function forView(profile) {
  const copy = {...profile};
  for (const key of maps) copy[key] = {...profile[key]};
  installAddMoonlightSource(installCommonBuffs(copy));
  if ([121,125].includes(copy.target.unitClass)) installElesisFeedbackSource(copy);
  if (copy.target.unitClass === 126) installAddDeCommandSource(copy);
  return installAddCrestDisplayProfile(copy);
}

test('all stock effect profiles keep the previous declarations and private installer dictionaries', () => {
  for (const [id, stock] of Object.entries(PROFESSION_PROFILES)) {
    const original = structuredClone(stock);
    const expected = before(stock, catalog), actual = createBootEffectProfile(id, stock, catalog);
    assert.deepEqual(actual, expected, id);
    assert.notEqual(actual, stock);
    assert.equal(actual.states, stock.states);
    assert.equal(actual.skillCatalog, stock.skillCatalog);
    for (const key of maps) {
      assert.notEqual(actual[key], stock[key]);
      for (const [name, row] of Object.entries(stock[key])) assert.equal(actual[key][name], row);
    }
    assert.deepEqual(forView(actual), forView(expected), id + ' downstream');
    assert.deepEqual(stock, original, id + ' source');
  }
});

test('ADD preparation and discarding one set of dictionaries leave other views and a second boot intact', () => {
  const index = json('common-buff-display-fx-index.json');
  for (const id of ['LP','MM','DE']) {
    const stock = PROFESSION_PROFILES[id], original = structuredClone(stock);
    const a = createBootEffectProfile(id, stock, catalog), b = createBootEffectProfile(id, stock, catalog);
    const expected = before(stock, catalog);
    const budget = profile => collectEffectMeshBudget(forView(profile), index, [], {targetCount:2});
    assert.deepEqual(budget(a), budget(expected));
    const extra = Object.keys(catalog.buffTemplates).find(k => !stock.buffTemplates[k]);
    assert.ok(extra);
    assert.notEqual(a.buffTemplates[extra], b.buffTemplates[extra]);
    assert.notEqual(a.buffTemplates[extra], catalog.buffTemplates[extra]);
    a.buffTemplates[extra].raw = null;
    for (const key of maps) delete a[key][Object.keys(stock[key])[0]];
    assert.deepEqual(b, expected);
    assert.deepEqual(createBootEffectProfile(id, stock, catalog), expected);
    assert.deepEqual(stock, original);
  }
});

test('injected or mismatched input keeps deep-copy isolation, and a catalog error leaves the stock reusable', () => {
  const stock = PROFESSION_PROFILES.DE, injected = structuredClone(stock);
  for (const [id, source] of [['DE', injected], ['LP', stock]]) {
    const local = createBootEffectProfile(id, source);
    assert.deepEqual(local, before(source));
    assert.notEqual(local.states, source.states);
    const key = Object.keys(source.effectTemplates)[0];
    assert.notEqual(local.effectTemplates[key].events, source.effectTemplates[key].events);
  }
  const original = structuredClone(stock);
  const invalid = {...catalog, targetVersion:'invalid'};
  assert.throws(() => createBootEffectProfile('DE', stock, invalid), /Invalid common target buff-only catalog/);
  assert.deepEqual(stock, original);
  assert.deepEqual(createBootEffectProfile('DE', stock, catalog), before(original, catalog));
});
