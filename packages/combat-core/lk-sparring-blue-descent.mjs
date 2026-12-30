import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const falling=new Set(['RSI_JUMP_DOWN','RSI_DASH_JUMP']);
const landing=new Set(['RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING','RSI_DASH_JUMP_POWER_LANDING','RSI_WAIT','ESSI_SWORD_WAIT']);
const toward=dir=>dir>0?'RIGHT':'LEFT';

// A jump Z fired straight over a stationary target can cross through
// them. Brake the drop until body separation resolves the facing, then
// open with X. Give up the turn immediately if the defender moves.
export function createLkBlueDescent() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (!plan && self.state!=='RSI_JUMP_DOWN') return null;
    if (self.wayOfSword?.state!==0 || self.hp<=0 || foe.hp<=0 || self.inputLock ||
        self.worldStop || foe.worldStop || self.hitStop || foe.hitStop ||
        self.skillId!=null || foe.skillId!=null || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.canNotAttackTime>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.now>0 ||
        !foe.grounded || !Number.isFinite(foe.mp) || Math.abs(foe.vx)>10 || foe.mp>=foe.manaBreak?.minimumCharge ||
        !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) || Math.abs(self.z-foe.z)>15) return reset();
    const gap=foe.x-self.x,dy=self.y-foe.y;
    if (!plan) {
      if (self.grounded || dy<240 || dy>280 || self.vy> -1100 || self.vy< -1600 ||
          Math.abs(gap)>45 || !map?.lines || held.some(k=>k!=='LEFT' && k!=='RIGHT')) return null;
      const floor=surfaceBelow(map,self.x,self.y,self.z,18);
      if (!floor || !normalFloor(floor) || floor.lineId!==foe.lineId ||
          Math.abs(floor.start[1]-floor.end[1])>8 || Math.abs(floor.start[2]-floor.end[2])>20 ||
          Math.min(Math.abs(floor.start[0]-foe.x),Math.abs(floor.end[0]-foe.x))<240) return null;
      plan={start:frame,dir:foe.facing,target:foe.id,floor:foe.lineId};
    }
    if (frame-plan.start>18 || foe.facing!==plan.dir || plan.target!==foe.id ||
        foe.lineId!==plan.floor || Math.abs(gap)>105) return reset();
    if (!self.grounded) {
      if (!falling.has(self.state) || self.vy>=0 || dy<0) return reset();
      return Math.abs(gap)<48 || gap*self.facing<0 ? ['DOWN',toward(-self.facing)] : ['DOWN'];
    }
    if (self.lineId!==plan.floor || !landing.has(self.state)) return reset();
    if (gap*self.facing<0) return [toward(-self.facing)];
    return previous.includes('X')?[]:['X'];
  }
  return {keys,reset};
}
