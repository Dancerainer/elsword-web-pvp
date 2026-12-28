// Only loaded profession samplers provide the engine's deterministic
// effectBoneSampler. Custom event consumers can supply stateful callbacks.
const registered=new WeakMap();
export function rememberProfessionSampler(samplers){
  registered.set(samplers,samplers.effectBoneSampler);
}

// Consecutive passive emitters often query the exact same carrier bone.
// Cache one *unmodified* point only during the synchronous particle sweep.
// Individual emitters still apply their own rotated offsets to a fresh array.
export function createParticleBoneOrigin(samplers){
  const sample=registered.get(samplers);
  if(!sample||samplers.effectBoneSampler!==sample)return null;
  let state=null,effect=null,owner=null,bone=null,point=null;
  function end(){state=effect=owner=bone=point=null;}
  return {
    begin(snapshot){end();state=snapshot;},
    end,
    read(snapshot,carrier,actor,name){
      if(!state||state!==snapshot||sample!==samplers.effectBoneSampler){
        end();
        return samplers.effectBoneSampler(carrier,actor,name,{nativeMissingFramePosition:true});
      }
      if(effect===carrier&&owner===actor&&bone===name)return point;
      const result=sample(carrier,actor,name,{nativeMissingFramePosition:true});
      effect=carrier;owner=actor;bone=name;
      point=result;
      return point;
    },
  };
}
