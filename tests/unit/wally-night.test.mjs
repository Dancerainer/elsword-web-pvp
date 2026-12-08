import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorldColorView} from '../../apps/web/world-color.mjs';

test('roof uses scene origin color on load and reset, then restores authored materials when leaving',()=>{
  function rgb(r,g,b){return {r,g,b,clone(){return rgb(this.r,this.g,this.b);},
    set(r,g,b){Object.assign(this,{r,g,b});},copyFrom(c){this.set(c.r,c.g,c.b);}};}
  const color=rgb(.8,1,.5);
  const env={meshes:[{material:{albedoColor:color}}]};
  const map={sceneId:'elder-wally-castle-roof-stage4',
    renderWorldSettings:[{callee:'SetOriginColor_LUA',arguments:[.258,.3058,.7294]}]};
  const view=createWorldColorView({});
  view.setEnvironment(env,map);
  const baseline=[color.r,color.g,color.b];
  assert.ok(baseline[0]<.06 && baseline[1]<.10 && baseline[2]>.2);
  view.event({type:'projectileReflectionFeedback'});view.step({actors:[]},.01);
  assert.ok(color.b<baseline[2]);
  view.clear();assert.deepEqual([color.r,color.g,color.b],baseline);
  view.setEnvironment(env,{...map,sceneId:'another-map'});assert.deepEqual([color.r,color.g,color.b],[.8,1,.5]);
});
