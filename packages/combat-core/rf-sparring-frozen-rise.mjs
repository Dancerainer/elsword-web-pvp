import {normalFloor} from './sparring-lane-navigation.mjs';

// Approach for one walking step before jumping. A raw diagonal input
// from rest can leave Raven underneath the shelf instead of rising onto it.
function canRise(self,foe,map) {
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime ||
      self.buffControls?.jumpBlock || self.lineId==null || self.lineId===foe.lineId ||
      foe.facing!==dir || !['ESSI_SWORD_WAIT','RSI_WAIT'].includes(foe.state) ||
      gap<225 || gap>260 || rise<230 || rise>250 || foe.worldStop*60<17 ||
      !(foe.cooldowns?.[28218]>1)) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  const shelf=map?.lines?.find(line=>line.lineId===foe.lineId);
  const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<5 &&
    Math.abs(line.start[2]-line.end[2])<=20;
  if (!flat(floor) || !flat(shelf)) return false;
  const near=dir>0?shelf.start:shelf.end,far=dir>0?shelf.end:shelf.start;
  return (foe.x-near[0])*dir>=205 && (far[0]-foe.x)*dir>=60;
}

export function createRfFrozenRise() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,awaiting) {
    if (foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 || self.hitStop || self.worldStop ||
        self.inputLock || self.skillId!=null || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.skillId!=null || !foe.grounded ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || foe.buffs?.some(b=>b.templateId===238) ||
        Math.abs(foe.z-self.z)>20) return reset();
    if (plan && (tick!==plan.tick+1 || plan.target!==foe.id || plan.shelf!==foe.lineId ||
        plan.dir!==self.facing || tick-plan.start>38)) return reset();
    if (plan) plan.tick=tick;
    if (plan?.slash && !foe.worldStop) {
      if (foe.state!=='RSI_DAMAGE_SMALL_BACK') return reset();
      if (self.state==='RSI_JUMP_COMBO_Z' && !self.grounded) return null;
      const gap=(foe.x-self.x)*plan.dir;
      reset();
      return self.grounded && self.lineId===foe.lineId && self.state==='RSI_JUMP_LANDING' &&
        gap>0 && gap<165 && !self.canNotAttackTime && !previous.includes('Z') ? ['Z'] : null;
    }
    if (!awaiting || !(self.awakening?.remaining>0) || !(foe.worldStop>0) ||
        foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
    const f=self.facing>0?'RIGHT':'LEFT';
    if (!plan) {
      if (!canRise(self,foe,map) || previous.includes(f)) return null;
      plan={start:tick,tick,target:foe.id,shelf:foe.lineId,dir:self.facing};
      return [f];
    }
    if (plan.slash) return self.state==='RSI_JUMP_COMBO_Z' ? ['DOWN'] : reset();
    if (tick===plan.start+1)
      return self.state==='RSI_WALK' && !self.canNotJumpTime ? [f,'UP'] : reset();
    if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || foe.worldStop*60<7 || tick-plan.start>9) return reset();
    if (foe.y-self.y>95) return [f];
    plan.slash=true;
    return [f,'Z'];
  }
  return {keys,reset};
}
