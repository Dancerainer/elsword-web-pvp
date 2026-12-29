// Confirm a repeated single Z by matching each effect to its hit.
// GM can reach the ordinary MP reserve during the hold itself. Starting
// only after reaching that reserve can miss a jab by a few samples.
export function createGmJabBreak() {
  let serial,effect,seen;
  const hits=[];
  function reset() { hits.length=0; serial=effect=seen=null; }
  function observe(self,foe,events,frame) {
    if (seen!==frame-1 || foe.professionId!=='RF') reset();
    if (foe.professionId!=='RF') return false;
    seen=frame;
    if (serial!==foe.stateSerial) {
      serial=foe.stateSerial;
      effect=null;
    }
    for (const e of events) {
      if (e.type==='effectStarted' && e.actorId===foe.id && e.ownerStateSerial===serial &&
          e.name==='DamageEffect_RF_COMBO_Z') effect=e.effectId;
      if (e.type==='manaBreakTriggered' || e.type==='hit' && e.actorId===self.id) hits.length=0;
      if (e.type!=='hit' || e.actorId!==foe.id || e.targetId!==self.id) continue;
      if (foe.state!=='RSI_COMBO_Z' || effect==null || e.origin?.kind!=='effect' ||
          e.origin.id!==effect || e.guarded || e.countered || !(e.amount>0)) {
        hits.length=0;
        continue;
      }
      hits.unshift({frame,mp:self.mp});
      if (hits.length>3) hits.pop();
      effect=null;
    }
    if (hits.length!==3 || foe.state!=='RSI_WAIT') return false;
    const [last,prior,first]=hits, pace=last.frame-prior.frame;
    // Target the third upcoming contact with three spare samples on
    // top of 30 for the hold and 47 for the gauge at 60 Hz.
    if (pace<34 || pace>37 || prior.frame-first.frame!==pace ||
        frame-last.frame!==3*pace-(30+47+3)) return false;
    const gain=Math.min(last.mp-prior.mp,prior.mp-first.mp);
    const m=self.manaBreak, gap=(self.x-foe.x)*foe.facing;
    return self.professionId==='GM' && self.hp>self.hpMax*.55 && self.wayOfSword?.state!==-2 &&
      self.mp>=m.minimumCharge+50 && self.mp<self.mpMax*.60 && self.mp+3*gain>=self.mpMax*.60 &&
      !m.active && !m.pendingDown && m.charge===0 && !m.noDetonation &&
      !(m.holdIntent?.z>0 || m.holdIntent?.x>0) && !self.buffControls?.manaBreakBlock &&
      !self.superArmor && !self.invincible && !(self.forceInvincible>0) && !self.knockdown?.activated &&
      self.knockdown?.now<self.knockdown?.max*.70 && /^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(self.state) &&
      !self.hitStop && !self.worldStop && !foe.hitStop && !foe.worldStop && foe.skillId==null &&
      self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
      Math.abs(self.y-foe.y)<=15 && Math.abs(self.z-foe.z)<=35 && gap>0 && gap<=125;
  }
  return {observe,reset};
}

// Rearm only while the charge meter is empty. Timings are held input
// samples at 60 Hz in the web simulation. The caller resumes Z next tick.
export function retapGmBreak(self,foe,map) {
  const gauge=self.manaBreak;
  if (self.professionId==='GM' && gauge && gmEarlyRetap(self,foe,gauge)) return true;
  if (self.professionId!=='GM' || !gauge || self.hp<self.hpMax*.65 ||
      self.mp<Math.max(gauge.minimumCharge+35,self.mpMax*.60) || self.wayOfSword?.state===-2 ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated ||
      self.hitStop>0 || self.worldStop>0 || self.buffControls?.manaBreakBlock ||
      gauge.charge!==0 || gauge.noDetonation || gauge.pendingDown || gauge.active || gauge.holdIntent?.x>0 ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !map?.lines?.some(line=>line.lineId===self.lineId) ||
      Math.abs(self.z-foe.z)>25 || Math.abs(self.y-foe.y)>15 || !(foe.awakening?.remaining>0)) return false;
  const held=Math.round((gauge.holdIntent?.z??0)*60);
  const gap=(self.x-foe.x)*foe.facing;
  if (gap<=0 || gap>190) return false;
  if (foe.professionId==='RF') {
    // When the core guards, the extra time before the next jab can
    // overcharge the break through the second X. Skip the late parry.
    if (foe.skillId===24204) return foe.core?.phase==='guard' &&
      foe.state==='RSI_PARRYING_SMALL' && foe.animationTime<.77 &&
      self.state==='RSI_DAMAGE_BIG_BACK' && held===16;
    // The grounded launcher has only just started. Keep the original
    // hold when the first X has already given the meter a head start.
    return foe.skillId==null && foe.state==='RSI_COMBO_ZZXX' && foe.animationTime<.17 &&
      self.state==='RSI_DAMAGE_BIG_FRONT' && self.mp<self.mpMax*.60+10 && held===14;
  }
  // The next Armor Break can delay the jab after an awakened knight's ZZ.
  return foe.professionId==='LK' && foe.skillId==null && foe.state==='RSI_COMBO_ZZ' &&
    self.state==='RSI_DAMAGE_SMALL_BACK' && self.wayOfSword?.state===2 &&
    foe.mp>=175 && self.mp<self.mpMax*.60+10 && held===21;
}

// Release during the initial half-second only. The visible cancel
// and the damage pose give a fresh hold enough time before the next
// payable contact. An active charge is never cleared here.
function gmEarlyRetap(self,foe,gauge) {
  if (self.hp<self.hpMax*.60 || self.mp<Math.max(gauge.minimumCharge+50,self.mpMax*.60) ||
      self.wayOfSword?.state===-2 || self.superArmor || self.invincible ||
      self.forceInvincible>0 || self.knockdown?.activated || self.worldStop>0 ||
      self.buffControls?.manaBreakBlock || gauge.charge!==0 || gauge.noDetonation ||
      gauge.pendingDown || gauge.active || gauge.holdIntent?.x>0 ||
      !(self.knockdown?.now<self.knockdown?.max*.70)) return false;
  const held=Math.round((gauge.holdIntent?.z??0)*60);
  const gap=(self.x-foe.x)*foe.facing;
  const phase=Math.round(foe.animationTime*60);
  if (foe.professionId==='RF') {
    // Wait for the final pulse before adjusting. A core hit causing
    // a heavy stagger already has its own later rearm.
    if (foe.skillId===24032)
      return held===18 && self.state==='RSI_DAMAGE_AIR_SMALL' && !self.grounded &&
        self.y>foe.y+100 && gap< -250 && gap> -450 && self.facing===foe.facing && phase>=78 && phase<=90;
    if (foe.skillId!=null || gap<=0 || gap>125) return false;
    // The airborne jab gives a longer landing delay than a ground hit.
    if (foe.state==='RSI_JUMP_COMBO_Z')
      return held===6 && !self.grounded && !foe.grounded && self.mp>=self.mpMax*.8 &&
        self.state==='RSI_DAMAGE_SMALL_FRONT' && Math.abs(self.y-foe.y)<32 && phase>=14 && phase<=22;
    if (!self.grounded || !foe.grounded || self.lineId!==foe.lineId) return false;
    if (foe.state==='RSI_COMBO_ZZX')
      return held===3 && phase>=29 && phase<=35 && self.state==='RSI_DAMAGE_BIG_FRONT';
    return held===4 && foe.state==='RSI_DASH_COMBO_Z' && phase>=19 && phase<=25 &&
      /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state);
  }
  if (foe.professionId!=='LK' || !foe.grounded) return false;
  // A launch below the knight or a moving Armor Break stretches
  // the time until the next grounded string.
  if (foe.skillId===21203)
    return held===20 && self.state==='RSI_DAMAGE_GROGGY' && !self.grounded && gap>=205 &&
      self.facing===-foe.facing && self.y>=foe.y-240 && phase>=70;
  if (foe.skillId===21204)
    return held===10 && self.state==='RSI_DAMAGE_BIG_FRONT' && !self.grounded &&
      gap>0 && gap<=185 && phase>=23 && phase<=32;
  return held===16 && foe.state==='RSI_COMBO_Z' && phase>=9 && phase<=17 &&
    self.knockdown.now>=self.knockdown.max*.30 &&
    self.state==='RSI_DAMAGE_SMALL_BACK' && self.grounded && self.lineId===foe.lineId &&
    gap>0 && gap<=155 && self.facing===foe.facing;
}
