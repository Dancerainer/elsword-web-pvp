import {createLaunchRetreat} from './sparring-launch-retreat.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';
import {lineMotionBasis} from './map-mechanics.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

// Under a low, confirmed dash slash, another Z before touchdown queues
// the aerial finisher. A wall can keep the stagger inside standing Z range.
export function createGmDashLanding() {
  let hit;
  const retreat=createLaunchRetreat();
  function reset() { hit=null; retreat.reset(); return null; }
  function keys(self,foe,map,events,frame,previous) {
    const escape=retreat.keys(self,foe,map,frame,previous);
    if (escape!==null) return escape;
    if (!hit && self.state!=='RSI_DASH_JUMP_COMBO_Z') return null;
    if (foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.inputLock || self.worldStop ||
        self.buffControls?.inputBlock || foe.invincible || foe.forceInvincible>0 ||
        !foe.grounded || foe.lineId==null || foe.manaBreak?.pendingDown || Math.abs(foe.z-self.z)>25)
      return reset();
    const gap=(foe.x-self.x)*self.facing, height=self.y-foe.y;
    if (!hit) {
      if (foe.state!=='RSI_DAMAGE_SMALL_FRONT' || self.grounded || self.vy>=0 || self.lastTouchLineId!==foe.lineId ||
          gap<=0 || gap>110 || height<0 || height>100 || !events.some(e=>e.type==='hit' && e.actorId===self.id &&
          e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered && e.origin?.state===self.state &&
          e.origin.id==='state-'+self.stateSerial)) return null;
      const floor=map.lines.find(l=>l.lineId===foe.lineId);
      if (!floor || Math.abs(floor.start[1]-floor.end[1])>8 || Math.abs(floor.start[2]-floor.end[2])>25) return null;
      const right=self.facing>0;
      if ((right ? floor.nextLine : floor.beforeLine)!==-2 ||
          Math.abs(foe.x-(right ? floor.end : floor.start)[0])>95) return null;
      hit={start:frame,floor:foe.lineId,face:self.facing,foe:foe.id};
    }
    if (frame-hit.start>25 || hit.foe!==foe.id || hit.face!==self.facing ||
        hit.floor!==foe.lineId || gap<=0 || gap>175 || foe.state!=='RSI_DAMAGE_SMALL_FRONT') return reset();
    if (self.state==='RSI_DASH_JUMP_COMBO_Z') return [];
    const landing=self.grounded && self.state==='RSI_DASH_JUMP_LANDING' && self.lineId===hit.floor;
    reset();
    if (!landing) return null;
    // Endurance can arm in stagger even when the opponent still looks hurt.
    if (hasEndurance(foe))
      return retreat.keys(self,foe,map,frame,previous,true) ?? [self.facing>0?'LEFT':'RIGHT'];
    if (foe.superArmor) return null;
    return !previous.includes('Z') && self.canNotAttackTime<=0 ? ['Z'] : null;
  }
  return {keys,reset};
}

// Catch the flyer low enough for ZZ to reach after hitstop. Striking
// at the apex can leave the target free to cast at the next landing.
// Preserve lower catches. Only delay a planned jab above a short step
// when the five-frame projection still puts the flyer above the blade.
export function gmSettleFlyer(self,foe,map,held) {
  if (!held.includes('Z') || !self.grounded || self.lineId==null || foe.grounded || foe.lastTouchLineId!==self.lineId ||
      !['RSI_JUMP_LANDING','ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state) ||
      !foe.state.startsWith('RSI_DAMAGE_AIR_FLY_') || foe.invincible || foe.superArmor ||
      self.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown || self.downForce ||
      self.worldStop || self.inputLock || self.hitStop || foe.hitStop || foe.worldStop ||
      self.buffControls?.inputBlock || foe.vy>0 || foe.hp<=0 || self.hp<=0) return null;
  const height=foe.y-self.y,gap=(foe.x-self.x)*self.facing;
  if (gap<40 || gap>120 || Math.abs(foe.z-self.z)>25 || height<240 || height>305 ||
      foe.vx*self.facing<0 || foe.vx*self.facing>500 ||
      !(retreatArc(map,self,self.facing)?.reach>=gap+115)) return null;
  return height+foe.vy*5/60>195 ? [] : null;
}

// A drop retains the departed shelf while lastTouchLineId points below.
// Let the rising opponent close the vertical gap before committing to the
// air dash. Steering immediately can carry GM past the jump slash.
export function gmCutRisingJump(self,foe,map,previous,advantage) {
  if (!advantage?.paid || advantage.groundFire || self.professionId!=='GM' || !map?.lines ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || !previous.includes('DOWN') ||
      self.grounded || self.lineId==null || self.lastTouchLineId==null || self.lastTouchLineId===self.lineId ||
      !['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state) || self.vy>0 ||
      self.hp<=0 || self.skillId!=null || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
      self.canNotAttackTime>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      foe.hp<=0 || foe.grounded || foe.skillId!=null || foe.state!=='RSI_JUMP_UP' ||
      foe.vy<900 || foe.vx*self.facing>=0 || foe.superArmor || foe.invincible || foe.forceInvincible>0) return null;

  const dx=foe.x-self.x,dz=foe.z-self.z,height=self.y-foe.y;
  const {direction,depth}=lineMotionBasis(self,map);
  const gap=(dx*direction[0]+dz*direction[2])*self.facing;
  if (gap<90 || gap>220 || height<210 || height>455 ||
      Math.abs(dx*depth[0]+dz*depth[2])>30 || !(retreatArc(map,self,self.facing)?.reach>=gap+100)) return null;

  // Dash jump X strikes below the sword. Enter its approach one sample
  // before the target is in range and verify the dash actually started.
  const toward=self.facing>0?'RIGHT':'LEFT';
  if (self.state==='RSI_JUMP_DOWN') {
    if (Math.abs(self.vx)>35 || height<265) return null;
    return height-(foe.vy-self.vy)/60>270 ? ['DOWN'] : [toward,'DOWN'];
  }
  if (height>280 || !previous.includes(toward) || previous.includes('X')) return null;
  return [toward,'DOWN','X'];
}
