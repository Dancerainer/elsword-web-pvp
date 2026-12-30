import {retreatArc} from './sparring-armor-standoff.mjs';

// When Raven skips the slash he can still punish a rush into the end
// of his slide. Use the remaining invulnerability to widen the gap.
// Only replace a normal approach on a clear connected floor.
export function createSlideExit() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,held) {
    if (foe.professionId!=='RF' || foe.skillId!==24217 ||
        foe.state!=='RSI_SHADOW_BACK_SLIDE_END_UPGRADE' || !foe.invincible ||
        self.wayOfSword?.state!==2 || self.hp<=0 || foe.hp<=0 || self.worldStop ||
        self.hitStop || self.inputLock || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !self.grounded || !foe.grounded ||
        self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>20 ||
        Math.abs(self.y-foe.y)>10 || held.some(k=>k!=='LEFT'&&k!=='RIGHT')) return reset();
    if (self.state==='ESSI_REVENGE_WAIT') {
      run={dir:foe.facing,target:foe.id,last:tick};
      return null;
    }
    if (!run || run.target!==foe.id || run.last+1!==tick || self.skillId!=null ||
        !['RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state)) return reset();
    const {dir}=run;
    const gap=(self.x-foe.x)*dir;
    if (run.start==null) {
      if (gap<230 || gap>370 || !(retreatArc(map,self,dir)?.reach>=410)) return reset();
      run.start=tick;
    }
    const age=tick-run.start;
    if (gap<160 || gap>550 || age>16) return reset();
    run.last=tick;
    return age===0 || age===2 ? [] : [dir>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}

// Raven can reverse Shadow Step and slash across the defender. At the
// crossing there is room to arm Counter Attack before the returning Z.
// Keep the break reserve even if Raven chooses not to attack.
export function coverBackslide(self,foe,held,cast) {
  if (foe.professionId!=='RF' || foe.skillId!==24217 || foe.state!=='RSI_SHADOW_BACK_SLIDE_UPGRADE' ||
      !foe.invincible || foe.worldStop || foe.hitStop || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || self.state!=='RSI_WALK' ||
      self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.skillId!=null ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || self.wayOfSword?.state!==2 ||
      self.facing!==-foe.facing || Math.abs(self.z-foe.z)>20 || Math.abs(self.y-foe.y)>10 ||
      held.length!==1 || held[0]!== (self.facing>0?'RIGHT':'LEFT')) return null;
  const separation=(self.x-foe.x)*self.facing;
  if (separation<15 || separation>70 || foe.animationTime<.4 || foe.animationTime>.55) return null;
  return cast(self,'counter',self.manaBreak.minimumCharge,15);
}

// Arm a new hold only before charge starts. A returning airborne core
// stops the knight while Raven dashes back across the same floor. The
// running slash cannot yet trigger a break. Leave the next jab covered.
export function retapRavenReturn(self,foe) {
  const g=self.manaBreak;
  if (self.professionId!=='LK' || foe.professionId!=='RF' || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || self.facing!==-foe.facing ||
      Math.abs(self.z-foe.z)>20 || Math.abs(self.y-foe.y)>10 || self.hp<self.hpMax*.5 ||
      self.mp<g.minimumCharge+30 || self.worldStop || foe.worldStop || foe.hitStop || foe.skillId!=null ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.buffControls?.manaBreakBlock ||
      self.knockdown?.activated || g.active || g.pendingDown || g.noDetonation || g.holdIntent?.x ||
      g.charge!==0 || !(foe.awakening?.remaining>0)) return false;
  const gap=(self.x-foe.x)*foe.facing;
  const held=Math.round(g.holdIntent?.z*60);
  if (self.state==='RSI_DAMAGE_BIG_BACK' && self.wayOfSword?.state===2 &&
      foe.state==='RSI_DASH' && foe.core?.phase==='attack' && foe.animationTime<=1/60 &&
      held===25 && gap>=570 && gap<=640 && self.hitStop<=20/60) return true;

  // A hold on the second Z comes up short on the spike after ZZXX.
  // Wait for the heavy swing before shifting the window to the jab.
  return self.state==='RSI_DAMAGE_SMALL_FRONT' && self.wayOfSword?.state!==-2 &&
    self.knockdown?.now<self.knockdown?.max*.25 && !self.hitStop &&
    foe.state==='RSI_COMBO_ZZX' && foe.animationTime>=2/60 && foe.animationTime<=5/60 &&
    held===12 && gap>=80 && gap<=135;
}
