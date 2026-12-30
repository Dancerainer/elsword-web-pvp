// Match the collision to its producer. A current animation alone is
// insufficient because a projectile or passive can hit on the same frame.
// Only the verified RF jab effect is eligible for this additional credit.
export function createCommandContacts() {
  const jabs=new Map();
  return event=>{
    if (event.type==='effectStarted') {
      if (event.effectId==null) return null;
      jabs.delete(event.effectId);
      if (event.name==='DamageEffect_RF_COMBO_Z' && event.setName==='EffectSet_RF_COMBO_Z' &&
          event.actorId!=null && event.skillId==null) jabs.set(event.effectId,event.actorId);
    }
    if (event.type!=='hit' || !(event.amount>0) || event.guarded || event.countered) return null;
    const origin=event.origin;
    if (origin?.state) return origin.state;
    if (origin?.kind==='effect' && origin.skillId==null && event.actorId!=null &&
        jabs.get(origin.id)===event.actorId) return 'RSI_COMBO_Z';
    return null;
  };
}
