import {retreatArc} from './sparring-armor-standoff.mjs';
import {surfaceBelow} from './sparring-lane-navigation.mjs';

// A descending dash jump can take standing hitstun just above the deck.
// The next air slash lifts LK above the contact. Let the first cut land
// instead, provided the defender will touch down first on a connected run.
export function landAfterFallingCut(self,foe,events,map) {
  if (self.state!=='RSI_DASH_JUMP_COMBO_Z' || self.grounded || foe.grounded ||
      !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state) || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      foe.knockdown?.activated || !map?.lines || self.lastTouchLineId==null ||
      foe.lastTouchLineId!==self.lastTouchLineId) return false;
  const dir=self.facing, gap=(foe.x-self.x)*dir;
  // A rising mirror slash can also leave the lower knight in standing
  // hitstun. The second slash floats above him after he touches down.
  const rising=foe.professionId==='LK' && self.vy<=400 && foe.vy<=0 && foe.vy>=-250 &&
    self.y-foe.y>=140 && self.y-foe.y<=190 && gap>=60 && foe.vx*dir>=500;
  if (!(self.vy>0 && (foe.vy<=-1000 || rising) && self.y-foe.y>=20 &&
        self.vx*dir>0 && foe.vx*dir>=0 && gap>=0 && gap<=100 && Math.abs(foe.z-self.z)<=35)) return false;
  if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.origin?.kind==='character' && e.origin.state===self.state && e.amount>0 && !e.guarded && !e.countered)) return false;

  const floor=surfaceBelow(map,self.x,self.y,self.z,35);
  if (floor?.lineId!==self.lastTouchLineId || surfaceBelow(map,foe.x,foe.y,foe.z,35)!==floor ||
      self.y-Math.min(floor.start[1],floor.end[1])>(rising?280:200)) return false;
  // The projected slide may cross a slope seam. Require continuous
  // support through the slide and the startup of the grounded jab.
  const run=retreatArc(map,{x:foe.x,z:foe.z,lineId:floor.lineId},dir,.45);
  return run?.reach>=220;
}
