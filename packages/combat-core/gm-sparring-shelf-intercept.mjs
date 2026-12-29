import {normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';
import {skillInputBlockReason} from './skill-availability.mjs';

const key=side=>side>0?'RIGHT':'LEFT';

// A protected jump from the floor below can reach the upper deck
// before a drop or a ground attack can answer it. Keep the vertical
// lead, then face the pursuer for Z once the protection actually ends.
export function createGmShelfIntercept() {
  let rise;
  function reset() { rise=null; return null; }
  function keys(self,foe,map,tick,previous,advantage) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.professionId!=='GM' ||
        self.skillId!=null || foe.skillId!=null || self.superArmor || foe.superArmor ||
        self.manaBreak?.pendingDown || self.manaBreak?.active || self.knockdown?.activated ||
        skillInputBlockReason(self) || foe.worldStop>0 || foe.hitStop>0 ||
        foe.grounded || foe.state!=='RSI_JUMP_UP' || Math.abs(foe.z-self.z)>35) return reset();
    const sign=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    const height=self.y-foe.y;
    if (rise) {
      if (rise.last+1!==tick || tick-rise.start>21 || self.state!=='RSI_JUMP_UP' ||
          self.grounded || self.lastTouchLineId!==rise.line || (foe.lastTouchLineId!==rise.lower && foe.lastTouchLineId!==rise.line) ||
          sign!==rise.sign || gap>280 || height<145 || height>265) return reset();
      rise.last=tick;
      // Drift away just before the lower player can cut the jump
      // short with Z. Turn in again only if the climb continues.
      if (rise.drift && foe.forceInvincible>1e-6) {
        const remaining=Math.round(foe.forceInvincible*60);
        if (remaining===9 || remaining===10) return [key(-sign)];
        if (remaining<=4 && gap>95 && foe.vx*sign<0) return [key(sign)];
        return [];
      }
      // The last protection tick expires before jump Z can make contact.
      if (foe.forceInvincible>1e-6) return null;
      reset();
      if (gap>150 || self.canNotAttackTime>0 || previous.includes('Z') ||
          foe.vx*sign>0 || self.vy<0) return null;
      return [key(sign),'Z'];
    }
    if (!advantage?.paid || !self.grounded || self.lineId==null || self.lineId===foe.lastTouchLineId ||
        self.invincible || self.forceInvincible>0 || self.canNotJumpTime>0 || previous.includes('UP') ||
        !(foe.forceInvincible>=.2 && foe.forceInvincible<=.3) || foe.vy<1450 ||
        foe.facing!==-sign || foe.vx*sign>=-400 || gap<140 || gap>280 || height<180 || height>240) return null;
    const upper=map.lines.find(l=>l.lineId===self.lineId);
    const lower=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
    if (!normalFloor(upper) || !normalFloor(lower) ||
        Math.abs(upper.end[1]-upper.start[1])>8 ||
        surfaceBelow(map,self.x,self.y+20,self.z,35)!==upper ||
        surfaceBelow(map,foe.x,foe.y,foe.z,35)!==lower) return null;
    if (self.state==='RSI_DASH' && self.vx*sign>700 && gap>=180 &&
        !self.buffControls?.dashBlock && surfaceBelow(map,self.x-sign*145,self.y+20,self.z,35)===upper)
      return [key(-sign),'UP'];
    if (self.state!=='RSI_WAIT' || Math.abs(self.vx)>10) return null;
    const drift=foe.professionId==='GM' && gap>=225 &&
      surfaceBelow(map,self.x-sign*110,self.y+20,self.z,35)===upper;
    rise={drift,start:tick,last:tick,line:self.lineId,lower:foe.lastTouchLineId,sign};
    return ['UP'];
  }
  return {keys,reset};
}
