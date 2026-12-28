import {characterAssets,skipModelTest} from '../helpers/character-assets.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createNativeSamplers,mergeEffectIndexes} from '../../packages/combat-assets/index.mjs';
import {rememberProfessionSampler,createParticleBoneOrigin} from '../../apps/web/particle-bone-origin.mjs';

const root=resolve(import.meta.dirname,'../..');
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const cases=[
  ['de','DamageEffect_ATT_Stardust_Shower_Ball',29021],
  ['mm','DAMAGE_EFFECT_Ultimate_Fury_Generate',29017],
];
for(const [id,name,skillId] of cases){
  const folder=resolve(characterAssets,id);
  const file=resolve(folder,'fx/index.json');
  test(id+' particle origins match direct sampling across distinct display poses and repeated update objects',
    {skip:skipModelTest(id)},()=>{
      const profile=json(resolve(root,'packages/combat-core/'+id+'-profile.json'));
      const damage=profile.damageEffects[name].raw,mainEffectName=damage.MAIN_EFFECT_NAME;
      const t=json(file).templates[mainEffectName],pose=json(resolve(folder,t.poseData));
      // Actual damage entries and mesh tracks. The test supplies independent
      // synthetic world anchors, so no character skeleton is sampled here.
      const args={characterPose:pose,profile:{target:profile.target},effectPoses:{[t.poseData]:pose},
        effectIndex:mergeEffectIndexes({templates:{}},{templates:{[mainEffectName]:t}})};
      const ref=createNativeSamplers(args),samplers=createNativeSamplers(args);
      rememberProfessionSampler(samplers);
      const origin=createParticleBoneOrigin(samplers);
      const names=Object.entries(damage).filter(([k,v])=>/^(TIME|PASSIVE)_PARTICLE\d+$/.test(k)&&
        (v.POSITION_TYPE??0)===0&&(k.startsWith('PASSIVE')||v.TRACE!==0)).map(([,v])=>v.BONE_NAME);
      assert.ok(names.length>4&&names.length>new Set(names).size);
      const actor={id:'p',x:0,y:15,z:0,facing:1};
      const anchor={position:[1,10,16],rotation:[0,10,90],facing:1};
      const carrier={id:1,ownerId:'p',name,mainEffectName,skillId,definition:{},currentAnchor:anchor,birthAnchor:anchor};
      const frame={actors:[actor],effects:[carrier]};
      let previous;
      for(let n=0;n<60;n++){
        carrier.elapsed=carrier.animationTime=carrier.meshLifetimeElapsed=n/120;
        anchor.position[0]+=0.5;
        for(const state of [frame,{actors:[{...actor,x:3}],effects:[{...carrier,currentAnchor:{...anchor,position:[-7,19,n]}}]}]){
          const [e]=state.effects,[a]=state.actors;
          origin.begin(state);
          try{
            const direct=names.map(b=>ref.effectBoneSampler(e,a,b,{nativeMissingFramePosition:true}));
            const actual=names.map(b=>origin.read(state,e,a,b));
            assert.deepEqual(actual,direct);
            assert.ok(actual.every(value=>value?.every(Number.isFinite)));
            if(state===frame){
              if(previous)assert.notDeepEqual(actual,previous);
              previous=actual;
            }
          }finally{origin.end();}
        }
      }
      const calls=s=>s.effectSamplingStats().evaluations+s.effectSamplingStats().reused;
      assert.ok(calls(samplers)<calls(ref));
    });
}
