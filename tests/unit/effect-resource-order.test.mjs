import assert from 'node:assert/strict';
import test from 'node:test';
import {collectEffectTemplates} from '../../apps/web/effect-prewarm.mjs';

// Deliberate registry collisions and sparse arrays. Walk the same order as
// the original DFS stack, never importing a motion name or inherited key.
test('prewarm resource discovery preserves nested typed names and declaration order',()=>{
  const ref=(kind,sourceName)=>({kind,sourceName});
  const templates={
    shared:ref('particle','shared'),'mesh::shared':ref('mesh','shared'),
    wrong:ref('mesh','wrong'),motion:ref('particle','motion'),
    hidden:ref('particle','hidden'),missing:ref('particle','missing'),
    first:ref('particle','first'),other:ref('particle','other'),
    tail:ref('particle','tail'),extra:ref('particle','extra'),
  };
  templates.other.events=[{property:'animation',animation:'motion'}];
  templates.other.repeated={TraceParticleList:['tail']};
  const raw=Object.create({inherited:'missing'});
  Object.defineProperty(raw,'nonEnumerable',{value:'hidden'});
  const children=['first',,{NAME:'shared',EFFECT_TYPE:4}];
  children.other={PARTICLE_NAME:'wrong',ANIM_NAME:'motion',ANI_NAME:'motion'};
  raw.children=children;
  raw.repeats=[{NAME_HYPER:'shared',EFFECT_TYPE:7},{MAIN_EFFECT_NAME:'shared'}];
  raw.tail='viaDamage';
  const profile={states:{base:{raw}},skillCatalog:[],effectSets:{},
    damageEffects:{viaDamage:{raw:{MAIN_EFFECT_NAME:'shared',PARTICLE_NAME:'other'}}},
    resourceOnlyTemplates:['extra']};
  const actual=[...collectEffectTemplates(profile,{templates},[])];
  assert.deepEqual(actual,['extra','other','tail','mesh::shared','shared','first']);
});
