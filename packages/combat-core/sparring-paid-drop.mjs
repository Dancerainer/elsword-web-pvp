import {retreatArc} from './sparring-armor-standoff.mjs';
import {surfaceBelow} from './sparring-lane-navigation.mjs';

// The arena boundary can stop the pass on a short deck. Still require
// enough room beyond the fighter and never treat an open lip as a wall.
function canPass(self,map,ahead,gap,protectedDrop) {
  const arc=retreatArc(map,self,self.facing);
  if (!arc) return false;
  if (arc.reach>=625) return true;
  // Against an exposed drop, keep the usual awakening or jab instead of stepping into a corner.
  if (!protectedDrop || !ahead || arc.reach<gap+140 || arc.lines.size!==1) return false;
  const [floor]=arc.lines;
  const right=self.facing>0;
  const end=right?floor.end:floor.start;
  const bound=right?map.bounds?.max:map.bounds?.min;
  return Math.abs(end[0]-bound?.[0])<=1 && Math.abs(end[1]-self.y)<=1 &&
    Math.abs(end[2]-self.z)<=1;
}

// A drop through the deck can keep the old line id. Check the next
// landing surface, not just the horizontal distance to the old ledge.
export function paidDropReply(self,foe,map,exchange) {
  if (!exchange?.paid || exchange.groundFire || !self.grounded || self.lineId==null ||
      !['RSI_WAIT','RSI_JUMP_LANDING'].includes(self.state) || self.skillId!=null ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.hitStop>0 ||
      self.inputLock>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
      self.manaBreak?.pendingDown || self.manaBreak?.active || self.knockdown?.activated ||
      foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.vy>0 || foe.worldStop>0 ||
      foe.hitStop>0 || foe.skillId!=null || foe.superArmor || foe.lastTouchLineId!==self.lineId ||
      Math.abs(foe.z-self.z)>40 || !map?.lines) return null;
  const dx=foe.x-self.x, height=foe.y-self.y, gap=Math.abs(dx);
  if (height<150 || height>235 || gap<55 || gap>180 ||
      surfaceBelow(map,foe.x,foe.y,foe.z,40)?.lineId!==self.lineId) return null;

  const ahead=dx*self.facing>0, closing=dx*foe.vx<0;
  const protectedDrop=foe.invincible || foe.forceInvincible>0;
  if (self.professionId==='RF') {
    // Drill catches a close vertical fall. An incoming cross-up or a
    // protected blade needs the invulnerable pass instead.
    if (ahead && !protectedDrop && !foe.vx && gap<=100) return 'drill';
    if ((protectedDrop || closing && ahead) && canPass(self,map,ahead,gap,protectedDrop))
      return 'step';
  }
  if (self.professionId==='LK' && foe.facing===-Math.sign(dx) && (closing || protectedDrop)) {
    if (ahead && closing && !protectedDrop && retreatArc(map,self,self.facing)?.reach>=465)
      return 'roll';
    if (!self.buffs.some(buff=>buff.templateId===18)) return 'ironBody';
  }
  return null;
}
