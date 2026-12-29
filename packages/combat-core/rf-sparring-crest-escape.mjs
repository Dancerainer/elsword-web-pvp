import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {ordinaryAwakeningKeys} from './skill-availability.mjs';

const key=direction=>direction>0?'RIGHT':'LEFT';

function descent(map,floor,side) {
  const ramp=joinedFloor(map,floor,side);
  if (!ramp) return null;
  const width=ramp.end[0]-ramp.start[0];
  const drop=(ramp.start[1]-ramp.end[1])*side;
  if (width<250 || drop<40 || drop>width*.4 || Math.abs(ramp.start[2]-ramp.end[2])>35) return null;
  return ramp;
}

// A Knight rolling over the far lip is still on the same walkable lane.
// Chasing that roll puts RF in front of Mortal Blow while facing away.
// Walk back only on a visible return, leaving time to turn before landing.
export function createRfCrestEscape() {
  let step;
  function reset() { step=null; return null; }
  function keys(self,foe,map,tick,previous,advantage) {
    if (!advantage?.paid || advantage.groundFire || foe.professionId!=='LK' ||
        !self.grounded || self.lineId==null || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        !self.awakening?.orbs || self.awakening.remaining>0 || foe.superArmor ||
        Math.abs(foe.z-self.z)>35) return reset();
    const dx=foe.x-self.x, toward=Math.sign(dx), gap=Math.abs(dx);
    if (step) {
      if (step.last+1!==tick || tick-step.start>20 || step.toward!==toward ||
          (self.lineId!==step.top && self.lineId!==step.ramp) ||
          (foe.grounded?foe.lineId:foe.lastTouchLineId)!==step.top ||
          (self.state!=='RSI_WAIT' && self.state!=='RSI_WALK')) return reset();
      step.last=tick;
      if (!foe.invincible && !(foe.forceInvincible>0)) {
        const landing=foe.state==='RSI_DASH_JUMP_POWER_LANDING' ||
          foe.state==='RSI_DASH_JUMP' && foe.vy< -1400;
        if (landing && step.turned && self.facing===toward && self.state==='RSI_WAIT' &&
            Math.abs(foe.y-self.y)<125 && gap<500 && foe.vx*toward< -400) {
          reset();
          return ordinaryAwakeningKeys(self,previous);
        }
        return null;
      }
      if (!advantage.protected || foe.vx*toward>=0) return reset();
      if (!step.turned) {
        if ((step.x-self.x)*toward<93 && tick-step.start<14) return [key(-toward)];
        step.turned=true;
        return [key(toward)];
      }
      return [];
    }
    if (!advantage.protected || !foe.invincible || self.state!=='RSI_WAIT' || self.facing!==toward ||
        gap<550 || gap>810 || Math.abs(foe.y-self.y)>80 || foe.facing!==-toward) return null;
    const top=map?.lines?.find(line=>line.lineId===self.lineId);
    if (!normalFloor(top) || Math.abs(top.end[1]-top.start[1])>8 || Math.abs(top.end[2]-top.start[2])>25) return null;
    const room=(self.x-(toward>0?top.start:top.end)[0])*toward;
    if (room<55 || room>130) return null;
    const rear=descent(map,top,-toward);
    if (!rear) return null;
    if (foe.grounded) return descent(map,top,toward)?.lineId===foe.lineId ? [] : null;
    if (foe.state!=='RSI_DASH_JUMP' || foe.lastTouchLineId!==top.lineId || foe.vx*toward>=-600 ||
        foe.vy<=0 || foe.forceInvincible<.18 || previous.includes(key(-toward))) return null;
    step={start:tick,last:tick,x:self.x,top:top.lineId,ramp:rear.lineId,toward,turned:false};
    return [key(-toward)];
  }
  return {keys,reset};
}
