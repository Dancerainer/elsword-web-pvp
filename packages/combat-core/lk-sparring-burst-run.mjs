import {retreatLane} from './sparring-armor-run.mjs';

const strongIronBody=28218;
// Strong Iron Body can burst on the pickup even when GM never left
// hitstun. The returning jab has already committed. Roll through the
// shock if there is a continuous uphill route behind her.
function lkBurstRunway(self,foe,map,events) {
  const dir=self.facing;
  if (!self.grounded || self.lineId==null || self.state!=='RSI_COMBO_Z' ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.skillId!=null ||
      foe.grounded || foe.lastTouchLineId!==self.lineId || foe.facing!==-dir ||
      !foe.superArmor || !foe.invincible || foe.y-self.y>95 || foe.y<self.y ||
      (foe.x-self.x)*dir<65 || (foe.x-self.x)*dir>185 ||
      !events.some(e=>e.actorId===foe.id && e.type==='skillStarted' && e.skillId===strongIronBody))
    return null;
  const lane=retreatLane(map,self,dir);
  if (!lane?.linked || lane.reach<1000 || lane.rise<150 || lane.local<160 ||
      lane.local>445 || Math.abs(lane.origin.start[1]-lane.origin.end[1])>8) return null;
  return {dir,lines:lane.lines};
}

export function createLkBurstRun() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,events,frame,previous,cast) {
    if (!map?.lines || foe.professionId!=='GM' || !(self.hp>0 && foe.hp>0) ||
        self.buffControls?.inputBlock || self.manaBreak?.pendingDown || self.manaBreak?.active ||
        self.state.startsWith('RSI_DAMAGE_') || Math.abs(self.z-foe.z)>35) return reset();
    if (self.hitStop>0 || self.worldStop>0 || self.inputLock>0) return null;
    if (!run) {
      const path=lkBurstRunway(self,foe,map,events);
      if (!path) return null;
      const roll=cast(self,'roll',self.manaBreak.minimumCharge);
      if (roll) run={...path,start:frame,map};
      return roll;
    }
    const {dir,lines,start}=run;
    if (self.state==='ESSI_SI_A_ES_ROLLING') run.rolled=true;
    const onSlope=a=>lines.has(map.lines.find(l=>l.lineId===a.lineId));
    if (run.map!==map || frame-start>80 || (!run.rolled && frame-start>8) ||
        self.facing!==dir || !self.grounded || !onSlope(self)) return reset();

    if (!run.rolled || self.superArmor || self.canNotJumpTime>0 || previous.includes('UP') ||
        self.buffControls?.jumpBlock || !foe.grounded || foe.facing!==dir ||
        foe.vx*dir<=700 || foe.invincible || !onSlope(foe) || foe.mp>=self.manaBreak.minimumCharge) return null;
    const gap=(self.x-foe.x)*dir,rise=self.y-foe.y;
    if (gap<185 || gap>320 || rise<20 || rise>125) return null;
    // A fast pursuit can reach the end of the roll. From idle, a
    // direction with Up starts a walk and loses the first jump input.
    if (self.state==='RSI_WAIT' && foe.state==='RSI_DASH_COMBO_X' &&
        previous.includes(dir>0?'RIGHT':'LEFT') && gap<=290 && foe.animationTime>=.085) {
      reset();
      return ['UP'];
    }
    // With a longer lead keep running until the follow-up is committed.
    if (self.state==='RSI_DASH' && self.vx*dir>650 && foe.state==='RSI_COMBO_X') {
      reset();
      return [dir>0?'RIGHT':'LEFT','UP'];
    }
    return null;
  }
  return {keys,reset};
}
