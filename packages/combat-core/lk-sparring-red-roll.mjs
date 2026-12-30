import {normalFloor} from './sparring-lane-navigation.mjs';

// On a low catch over a flat landing, Roll can cross Raven before he
// recovers and finish Destruction. The existing turn and dash Z then
// pressure his back. Leave enough room for the return on the same deck.
export function lkRedRoll(self,foe,map,held,events,cast) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' ||
      self.state!=='RSI_COMBO_Z' || self.wayOfSword?.state!==-1 ||
      self.hp<=0 || self.hp>self.hpMax*.25 || foe.hp<=0 || foe.hp>foe.hpMax*.12 ||
      !(self.awakening?.remaining>2) || !self.grounded || self.lineId==null ||
      self.superArmor || self.hitStop || self.worldStop || self.inputLock ||
      self.skillId!=null || self.canNotAttackTime>0 || self.buffControls?.inputBlock ||
      self.buffControls?.attackBlock || self.buffControls?.dashBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || held.some(k=>k!=='Z') ||
      foe.state!=='RSI_DAMAGE_SMALL_FRONT' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
      foe.facing!==-self.facing || foe.vy> -300 || foe.vy< -1200 || Math.abs(foe.vx)>100 ||
      foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.hitStop || foe.worldStop || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      foe.knockdown?.activated || Math.abs(foe.z-self.z)>18) return null;
  const needed=self.wayOfSword.point-self.wayOfSwordLimits?.destruction;
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y,kd=foe.knockdown;
  if (!(needed>0 && needed<=630) || gap<45 || gap>100 || rise<35 || rise>150 ||
      !kd || kd.now+Math.max(0,kd.pending??0)>kd.max*.5 ||
      !events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.kind==='character' && e.origin.state===self.state &&
        e.amount>0 && !e.guarded && !e.countered)) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!floor || !normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5 ||
      Math.abs(floor.start[2]-floor.end[2])>12) return null;
  const room=(floor[dir>0?'end':'start'][0]-foe.x)*dir;
  if (room<300 || (self.x-floor[dir>0?'start':'end'][0])*dir<210) return null;
  // Preserve a funded or nearly funded break. A short string at low
  // health cannot rebuild one from an almost empty bar.
  const reserve=self.manaBreak.minimumCharge;
  return cast(self,'roll',self.mp>=reserve-30 ? reserve : 0,15);
}
