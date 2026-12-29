import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// In Destruction, a grounded LK can retaliate on the next hit. A low
// airborne catch with X buys time to cross before he can press a skill.
const flat=(line,z)=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<5 &&
  Math.abs(line.start[2]-z)<20 && Math.abs(line.end[2]-z)<20;
function landing(self,foe,map,previous) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
      !(self.awakening?.remaining>0) || self.mp>=30 || self.hp>self.hpMax*.15 ||
      self.canNotAttackTime || self.canNotJumpTime || self.buffControls?.attackBlock ||
      previous.includes('X') || foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 ||
      foe.destructionRageRemaining>0 || foe.state!=='RSI_DASH_JUMP' || foe.grounded ||
      foe.lastTouchLineId!==self.lineId || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.skillId!=null || foe.knockdown?.activated ||
      foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.hitStop ||
      !(foe.worldStop>15/60) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return;
  const dir=self.facing,gap=(foe.x-self.x)*dir,lift=foe.y-self.y;
  if (foe.facing!==-dir || foe.vx*dir>=0 || foe.vy<=0 || gap<110 || gap>170 ||
      lift<10 || lift>45) return;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z) || surfaceBelow(map,foe.x,foe.y+20,foe.z,20)!==floor) return;
  const edge=dir>0?floor.end:floor.start,back=dir>0?floor.start:floor.end;
  const room=(edge[0]-foe.x)*dir;
  if (room<30 || room>150 || (self.x-back[0])*dir>450) return;
  // Reserve the descent and enough runway to avoid reversing directly
  // into a descending jump Z. A deck in the jump arc changes the landing.
  const lower=clearDropDeck(map,floor,dir,1250,20);
  if (!flat(lower,self.z) || Math.abs(self.y-lower.start[1]-240)>20 ||
      [40,180,320,460,600,740].some(d=>surfaceBelow(map,edge[0]+d*dir,self.y+360,self.z,20)!==lower)) return;
  return {floor:floor.lineId,lower:lower.lineId,dir,edge:edge[0]};
}

export function createDestructionCross() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,events=[]) {
    // A reply such as Mortal Blow can stop the crossing jump in midair.
    // Keep the direction through the stop without starting a new action.
    if (plan?.launched && plan.last+1===tick && tick-plan.start<=175 &&
        self.worldStop>0 && self.state==='RSI_DASH_JUMP' && !self.grounded &&
        self.facing===plan.dir && self.hp>0 && foe.hp>0 && foe.id===plan.target &&
        self.sourceStopQueues?.world?.at(-1)?.sourceId===foe.id) {
      plan.last=tick;
      return [plan.dir>0?'RIGHT':'LEFT'];
    }
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.worldStop ||
        (self.hitStop && !(plan?.hit!=null && self.state==='RSI_COMBO_X')) ||
        self.inputLock || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.buffControls?.jumpBlock || self.skillId!=null || Math.abs(self.z-foe.z)>20) return reset();
    if (!plan) {
      const route=landing(self,foe,map,previous);
      if (!route) return null;
      plan={...route,target:foe.id,last:tick,start:tick};
      return ['X'];
    }
    if (plan.target!==foe.id || tick!==plan.last+1 || tick-plan.start>175) return reset();
    plan.last=tick;
    const {dir,floor,lower}=plan;
    const forward=dir>0?'RIGHT':'LEFT';
    if (plan.launched) {
      if (self.facing!==dir) return reset();
      if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [forward]:reset();
      if (self.state!=='RSI_DASH' || self.lineId!==lower ||
          (self.x-plan.edge)*dir>1110 || (self.x-foe.x)*dir>=805) return reset();
      return [forward];
    }
    if (!self.grounded || self.lineId!==floor || self.facing!==dir ||
        foe.wayOfSword?.state!==-2 || foe.superArmor || foe.invincible ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown) return reset();
    if (plan.hit==null) {
      const hit=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.guarded && !e.countered);
      if (self.state!=='RSI_COMBO_X' || tick-plan.start>20) return reset();
      if (!hit) return foe.worldStop>0 ? []:reset();
      if (foe.state!=='RSI_DAMAGE_BIG_BACK') return reset();
      plan.hit=foe.stateSerial;
    }
    if (foe.stateSerial!==plan.hit || foe.state!=='RSI_DAMAGE_BIG_BACK') return reset();
    if (self.state==='RSI_COMBO_X') return [];
    if (!foe.grounded || foe.lineId!==floor || self.canNotJumpTime) return reset();
    if (self.state==='RSI_WAIT' || self.state==='RSI_WALK') return previous.includes(forward)?[]:[forward];
    if (self.state!=='RSI_DASH') return reset();
    // Align the apex with the end of the heavy stagger. A jump started
    // immediately on contact leaves RF low enough for Mortal Blow.
    plan.dash??=tick;
    if (tick-plan.dash<8) return [forward];
    const gap=(foe.x-self.x)*dir;
    if (gap<40 || gap>100 || previous.includes('UP')) return reset();
    plan.launched=true;
    return [forward,'UP'];
  }
  return {keys,reset};
}
