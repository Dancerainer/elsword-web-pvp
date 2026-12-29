import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// At the very start of a jump the target is still inside standing Z.
// Reserve enough flat ground for the second hit after the stop.
export function lowMirrorJab(self,foe,map,previous) {
  if (self.professionId!==foe.professionId || foe.state!=='RSI_JUMP_UP' || !(foe.vy>0) ||
      !self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
      foe.grounded || foe.skillId!=null || previous.length || !(self.awakening?.remaining>0) ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.canNotAttackTime>0 ||
      self.buffControls?.attackBlock || foe.hitStop || foe.core?.parrying ||
      foe.manaBreak?.active || foe.knockdown?.activated || foe.wayOfSword?.state===-2 ||
      Math.abs(foe.z-self.z)>15) return false;
  const stop=foe.sourceStopQueues?.world?.at(-1);
  if (stop?.sourceId!==self.id || !(Math.min(foe.worldStop,stop.remaining)>=28/60)) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
  if (h<10 || h>45 || gap<105 || gap>(self.professionId==='RF'?245:165)) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<8 &&
    Math.abs(floor.end[2]-floor.start[2])<20 &&
    [self.x,foe.x,foe.x+dir*95].every(x=>surfaceBelow(map,x,foe.y+20,self.z,20)===floor);
}
