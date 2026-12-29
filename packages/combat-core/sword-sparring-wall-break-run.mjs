import {createLaunchRetreat} from './sparring-launch-retreat.mjs';
import {SKILL_SLOT_KEYS} from './skill-availability.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

// A roll can cover much of a dash jump. Take the open lane while the
// opponent is still recovering, then give control back to the catch AI.
function start(self,foe,map,previous,held,exchange) {
  if (!self.grounded || !foe.invincible || self.lineId==null || !map?.lines ||
      Math.abs(self.z-foe.z)>25 || previous.length || held.length) return null;
  const rise=foe.y-self.y;
  // Raven has paid for a break and can still afford X Crash. LK
  // can land directly on the runway or on a short step above it.
  if (self.professionId==='LK' && exchange?.paid && foe.professionId==='RF' &&
      foe.grounded && self.state==='RSI_JUMP_LANDING' && Math.abs(self.x-foe.x)<200 &&
      rise>190 && rise<270 && foe.mp>=80) {
    const top=surfaceBelow(map,self.x,self.y+290,self.z,25);
    if (!normalFloor(top) || top.lineId!==foe.lineId) return null;
    if (foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' && foe.animationTime>.3) {
      const side=self.facing;
      if ((side>0?top.beforeLine:top.nextLine)===-2 &&
          retreatArc(map,self,side)?.reach>=1800 && retreatArc(map,self,-side)?.reach<550)
        return {side,lip:(side>0?top.end:top.start)[0],distance:1350};
    }
    if (/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state)) {
      const side=Math.sign(self.x-foe.x),lane=retreatArc(map,self,side);
      const lower=surfaceBelow(map,self.x,self.y,self.z,25);
      if (!side || (side>0?top.beforeLine:top.nextLine)!==-2 || (side>0?top.nextLine:top.beforeLine)!==-1 ||
          !(lane?.reach>=280 && lane.reach<520) || !normalFloor(lower) ||
          self.y-lower.start[1]<=180 || self.y-lower.start[1]>=270 ||
          surfaceBelow(map,self.x+side*(lane.reach+60),self.y,self.z,25)!==lower ||
          !(retreatArc(map,{x:self.x,z:self.z,lineId:lower.lineId},side)?.reach>=1800)) return null;
      // Jump early against a funded chase. Otherwise pass under the
      // edge first so the rising jump clears the wake-up platform.
      const lip=foe.mp>=foe.manaBreak?.minimumCharge ? null : (side>0?top.end:top.start)[0]-side*35;
      return {side,base:lower.lineId,distance:1400,lip};
    }
  }
  // The aerial break has triggered, although the MP deduction is still
  // pending. Use the stagger to leave the wall without committing MP.
  if (self.professionId==='GM' && foe.professionId==='GM' && foe.manaBreak?.pendingDown &&
      foe.manaBreak.active && foe.hitStop>0 && !foe.grounded && foe.lastTouchLineId===self.lineId &&
      rise>=40 && rise<=130 && self.state==='RSI_WAIT' && Math.abs(self.x-foe.x)<155) {
    const side=Math.sign(self.x-foe.x);
    const lane=retreatArc(map,self,side);
    if (lane?.reach>=2400 && retreatArc(map,self,-side)?.reach<160)
      return {side,base:self.lineId,distance:1700};
  }
  return null;
}

// The third jab can fund Endurance on the same sample as an intended
// Power Break. Leave a few frames for the buff to become observable.
function guardExit(self,foe,map,held) {
  if (self.professionId!=='GM' || foe.professionId!=='GM' || self.state!=='ESI_COMBO_ZZZ' ||
      foe.state!=='RSI_DAMAGE_BIG_FRONT' || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>25 ||
      foe.cooldowns?.[28218]>0 || !foe.loadout?.some(s=>s?.skillId===28218 && foe.mp>=(s.branchId==='memo-27'?102:120)) ||
      !held.includes(SKILL_SLOT_KEYS[self.loadout?.findIndex(s=>s?.skillId===28203)])) return null;
  const side=Math.sign(self.x-foe.x);
  if (retreatArc(map,self,side)?.reach>=1600) return {side,base:self.lineId,distance:1400,guard:true};
  return null;
}

export function createWallBreakRun() {
  let run;
  const chase=createLaunchRetreat();
  function reset(){run=null;chase.reset();return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    // The defender can have paid for Endurance without leaving the
    // stagger. Save Awakening and jump over them into the long lane.
    if (!run && map?.lines && self.hp>0 && foe.hp>0 && self.skillId==null &&
        !self.manaBreak?.active && !self.manaBreak?.pendingDown && !self.buffControls?.dashBlock &&
        self.professionId==='GM' && foe.professionId==='GM' &&
        self.state==='RSI_WAIT' && !previous.includes('UP') && self.canNotJumpTime<=0 &&
        (held.includes('AWAKEN') || self.awakening?.orbs>0 && !self.awakening.remaining) &&
        foe.buffs?.some(b=>b.templateId===238) &&
        self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
        !self.hitStop && !self.inputLock && !self.worldStop && Math.abs(foe.z-self.z)<25 &&
        !self.buffControls?.jumpBlock && !self.buffControls?.inputBlock &&
        /^RSI_DAMAGE_BIG_/.test(foe.state) && Math.abs(self.x-foe.x)<240) {
      const side=Math.sign(foe.x-self.x);
      const low=surfaceBelow(map,self.x,self.y,self.z,25);
      if (side && normalFloor(low) && Math.abs(low.start[1]-low.end[1])<10 &&
          self.y-low.start[1]>150 && self.y-low.start[1]<300 &&
          retreatArc(map,self,-side)?.reach<55 &&
          retreatArc(map,{x:self.x,z:self.z,lineId:low.lineId},side)?.reach>=1500) {
        run={map,start:tick,last:tick,base:low.lineId,side,guard:true,cross:true,distance:1450};
        return ['UP'];
      }
    }
    // A break can carry the target just past the edge of the platform.
    // Cross the falling target while the landing is still protected,
    // leaving the short wall and the likely wake-up roll behind.
    if (!run && self.professionId==='LK' && foe.professionId==='RF' &&
        exchange?.paid && self.grounded && self.state==='RSI_WAIT' && self.lineId!=null &&
        foe.state==='RSI_DAMAGE_AIR_FALL' && !foe.grounded && foe.mp>=foe.manaBreak.minimumCharge &&
        Math.abs(self.z-foe.z)<25 && self.y>foe.y && self.y-foe.y<120 &&
        (foe.x-self.x)*self.facing>0 && Math.abs(self.x-foe.x)<230) {
      const side=self.facing;
      const base=surfaceBelow(map,foe.x,self.y,self.z,25);
      if (normalFloor(base) && base.lineId===foe.lastTouchLineId &&
          self.y-base.start[1]>170 && self.y-base.start[1]<290 &&
          retreatArc(map,self,-side)?.reach<500 &&
          retreatArc(map,{x:foe.x,z:foe.z,lineId:base.lineId},side)?.reach>=1800)
        run={map,start:tick,last:tick-1,base:base.lineId,side,distance:1500};
    }
    const handOff=run?.guard && run.map===map && tick===run.last+1 && (self.x-foe.x)*run.side>1100;
    const dodge=chase.keys(self,foe,map,tick,previous,handOff);
    if (dodge!==null) {run=null;return dodge;}
    if (!run) {
      const route=guardExit(self,foe,map,held) ?? start(self,foe,map,previous,held,exchange);
      if (!route) return null;
      run={...route,map,start:tick,last:tick-1};
    }
    const {side,lip,base}=run,dir=side>0?'RIGHT':'LEFT';
    const threat=run.guard ? tick-run.start<=6 || foe.buffs?.some(b=>b.templateId===238) :
      foe.manaBreak?.pendingDown || exchange?.paid;
    if (!threat || tick!==run.last+1 || tick-run.start>110 || map!==run.map || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || (foe.skillId!=null && !(run.guard && foe.skillId===28218)) ||
        self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE') ||
        (self.x-foe.x)*side>run.distance) return reset();
    run.last=tick;
    if (self.grounded) {
      if (base!=null && self.lineId!==base) {
        const below=surfaceBelow(map,self.x,self.y,self.z,25);
        if (below?.lineId!==base || self.y-below.start[1]>300) return reset();
      } else if (!(retreatArc(map,self,side)?.reach>=700)) return reset();
      // A reverse dash cancel can keep the old facing and hit the
      // same dash-end transition repeatedly. Jump to clear that turn.
      if (run.guard && !run.cross && tick-run.start===1) return [];
      if (run.guard && self.state==='RSI_DASH' && self.facing!==side &&
          self.canNotJumpTime<=0 && !previous.includes('UP')) return [dir,'UP'];
      if (self.state==='RSI_WALK' && previous.includes(dir)) return [];
      if (self.state==='RSI_DASH' && self.facing===side && (lip==null || (self.x-lip)*side>=0) &&
          self.canNotJumpTime<=0 && !previous.includes('UP')) return [dir,'UP'];
    }
    return [dir];
  }
  return {keys,reset};
}
