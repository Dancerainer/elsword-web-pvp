import {retreatArc} from './sparring-armor-standoff.mjs';

// A protected Raven can start Drill before a standing jab can stagger him.
// Cross its forward rush on the visible cast, not just the end of a roll.
export function lkPaidDrillRoll(self,foe,map,events,advantage,cast) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || (advantage && !advantage.paid) ||
      advantage?.groundFire || foe.skillId!==24203 ||
      !foe.grounded || self.skillId!=null || self.superArmor ||
      self.invincible || self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 ||
      self.inputLock>0 || self.buffControls?.inputBlock) return null;

  const dx=foe.x-self.x, sign=Math.sign(dx), gap=Math.hypot(dx,foe.z-self.z);
  // A first outward tap may already have switched to dash jump. If
  // still rising normally, release once to arm the next outward tap.
  if (!self.grounded) {
    if (advantage?.paid && self.state==='RSI_JUMP_UP' && self.vy>1450 &&
        self.facing===-sign && self.vx*self.facing>=500 && !self.buffControls?.dashBlock &&
        foe.forceInvincible>0 && foe.facing===self.facing && foe.animationTime<=.06 &&
        gap>=230 && gap<=300 && Math.abs(self.z-foe.z)>140 &&
        retreatArc(map,{...self,lineId:self.lastTouchLineId},-sign)?.reach>=650) return [];
    return null;
  }
  if (!['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state)) return null;
  // While Drill finishes, keep moving away on a connected bend. Raven
  // can follow a turn at the end of the charge with a screen stop.
  if (advantage?.paid && !(foe.forceInvincible>0) && self.facing===-sign &&
      foe.animationTime>=1.4 && foe.mp>=80 && gap>=300 && gap<=1100 &&
      Math.abs(foe.z-self.z)>=120 && Math.abs(foe.y-self.y)<=150 &&
      foe.loadout?.some(s=>[24010,24032].includes(s?.skillId) && !(foe.cooldowns?.[s.skillId]>.3)) &&
      retreatArc(map,self,sign,.45)?.lines.has(map.lines.find(l=>l.lineId===foe.lineId)) &&
      retreatArc(map,self,-sign)?.reach>=230) return [sign>0?'LEFT':'RIGHT'];
  if (!(foe.forceInvincible>0) ||
      !events.some(e=>e.type==='skillStarted' && e.actorId===foe.id && e.skillId===24203)) return null;
  if (!sign || foe.facing!==-sign || gap>260 || Math.abs(self.y-foe.y)>85)
    return null;
  // A protected rear Drill from level or higher ground can follow a
  // retreating knight through the entire rush. At close range a vertical
  // jump also lands inside the burst. Cross before it reaches our back.
  const rear=self.facing===-sign && self.state!=='RSI_WALK' &&
    foe.forceInvincible>=.2 && foe.y>=self.y && self.mp<self.manaBreak.minimumCharge+15;
  const jump=rear && gap>=230 && foe.y-self.y>=45;
  const emergency=rear && gap<=195 && self.hp>self.hpMax*.32;
  // A late counter-hit can close the payment window before wakeup.
  // A protected charge into our back on a ramp still needs an escape.
  if (!advantage && !(emergency && foe.y>self.y && foe.lineId!==self.lineId)) return null;
  const path=retreatArc(map,self,sign,jump || emergency ? .45 : .4);
  if (!path || path.reach<465 || !path.lines.has(map.lines.find(l=>l.lineId===foe.lineId))) return null;
  if (jump) return self.canNotJumpTime>0 ? null : ['UP'];
  // Account for the remaining pursuit budget when a break is active.
  const reserve=emergency ? 0 : self.manaBreak.minimumCharge;
  const roll=cast(self,'roll',Math.max(reserve,self.mp-(advantage?.budget ?? 15)),15);
  if (!roll || self.facing===sign) return roll;
  return [sign>0?'RIGHT':'LEFT',...roll];
}
