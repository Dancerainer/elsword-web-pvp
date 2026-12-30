import {surfaceBelow} from './sparring-lane-navigation.mjs';
import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {retreatLane} from './sparring-armor-run.mjs';

const idle=new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK']);
const moving=actor=>idle.has(actor.state) || actor.state==='RSI_DASH';
const vulnerable=foe=>foe.skillId==null && !foe.superArmor && !foe.invincible &&
  !(foe.forceInvincible>0) && !foe.manaBreak?.active && !foe.manaBreak?.pendingDown;

function runway(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      Math.abs(foe.z-self.z)>25 || Math.abs(foe.y-self.y)>65) return false;
  const lane=retreatLane(map,self,self.facing);
  const gap=(foe.x-self.x)*self.facing;
  return gap>0 && lane?.reach>=gap+70 && [...lane.lines].some(line=>line.lineId===foe.lineId);
}

// An idle Raven facing the knight can turn and step through the start of
// Mortal Blow. Use an available orb to catch the turn. While the opponent
// is stopped, a short dash and Z can preserve an entire Mana Break.
export function createRavenTurnCatch() {
  let approach;
  function reset(){approach=null;return null;}
  function start(self,foe,map,previous,frame) {
    if (foe.professionId!=='RF' || !idle.has(foe.state) || !vulnerable(foe) ||
        self.superArmor || self.skillId!=null || !(self.awakening?.orbs>0) || self.awakening.remaining ||
        self.mp>=self.manaBreak.minimumCharge+100 || foe.facing!==-self.facing ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock || foe.worldStop>0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0) return null;
    const gap=(foe.x-self.x)*self.facing;
    if (gap<320 || gap>510 || !runway(self,foe,map)) return null;
    // At the outer edge of the dash, an extra turn, slope or lateral
    // motion can consume the last frame needed to land the jab.
    if (Math.hypot(gap,foe.z-self.z)>490 &&
        (self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>5 ||
         foe.state!=='RSI_WAIT' || Math.abs(foe.vx)>40)) return null;
    const keys=ordinaryAwakeningKeys(self,previous);
    if (keys) approach={frame,sign:self.facing,map};
    return keys;
  }
  function follow(self,foe,map,previous,frame) {
    if (!approach) return null;
    if (map!==approach.map || frame-approach.frame>90 || self.facing!==approach.sign ||
        self.skillId!=null || !vulnerable(foe) || !moving(foe) ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
        !runway(self,foe,map)) return reset();
    if (self.state==='RSI_HYPER_MODE') return null;
    if (!moving(self) || !(self.awakening.remaining>0) || self.canNotAttackTime>0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0) return reset();
    const forward=self.facing>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*self.facing;
    const running=self.state==='RSI_DASH';
    // The fixed LK build runs about 12.9 units per sample. Allow up to
    // three samples for a fresh dash, then nine to reach the first hit.
    const run=Math.ceil(Math.max(0,gap-295)/12.8);
    if (!(Math.round(foe.worldStop*60)>=run+(running?0:3)+10)) return reset();
    if (running && gap<=295) {
      reset();
      return previous.includes('Z') ? null : [forward,'Z'];
    }
    if (!running && gap<155) {
      reset();
      return previous.includes('Z') ? null : ['Z'];
    }
    return running || !previous.includes(forward) ? [forward] : [];
  }
  return {reset,start,follow,started:frame=>approach?.frame===frame};
}

// Trading one light air slash can be worthwhile if Roll's armor carries
// LK through Raven and leaves a grounded pickup. Resist jumping directly
// into the slash. A blade above or behind LK needs a different answer.
export function rollThroughRavenSlash(self,foe,map,cast) {
  if (foe.professionId!=='RF' || !self.grounded || self.state!=='RSI_DASH' ||
      self.lineId==null || self.skillId!=null || self.vx*self.facing<600 ||
      self.superArmor || self.invincible || self.forceInvincible>0 ||
      self.hp<=self.hpMax*.18 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      foe.grounded || foe.lastTouchLineId!==self.lineId || foe.facing!==-self.facing ||
      !vulnerable(foe) || foe.hitStop>0 || foe.worldStop>0 || Math.abs(foe.z-self.z)>30) return null;
  const gap=(foe.x-self.x)*self.facing,height=foe.y-self.y;
  const rising=foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.animationTime<=.06 &&
    gap>=235 && gap<=350 && height>=70 && height<=180 && foe.vy>0 && foe.vx*foe.facing>=600;
  const falling=foe.state==='RSI_JUMP_COMBO_Z' && foe.animationTime<=.09 &&
    gap>=70 && gap<=160 && height>=100 && height<=200 && foe.vy< -750 && foe.vx*foe.facing>250;
  if ((!rising && !falling) || !(retreatLane(map,self,self.facing)?.reach>=470)) return null;
  const reserve=self.hp<self.hpMax*.5 ? self.manaBreak.minimumCharge : 0;
  return cast(self,'roll',reserve,15);
}

// Iron Body can carry LK over an incoming slash from the floor below.
// Freezing the ascent lets Raven land facing LK and guard the follow-up.
// Keep the orb and let the air pursuit turn onto his back.
function canCrossRisingSlash(self,foe,map,previous) {
  const dir=self.facing;
  if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null || !self.superArmor ||
      self.vx*dir<650 || self.hp<=self.hpMax*.2 || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotJumpTime>0 ||
      self.buffControls?.inputBlock || self.buffControls?.jumpBlock || previous.includes('UP') ||
      foe.professionId!=='RF' || foe.state!=='RSI_JUMP_COMBO_Z' || foe.grounded ||
      foe.facing!==-dir || foe.vx*dir>=0 || foe.vy<=0 || Math.abs(foe.z-self.z)>25 ||
      foe.worldStop>0 || foe.hitStop>0 || !vulnerable(foe) || !(foe.awakening?.remaining>0) ||
      foe.core?.phase!=='idle' || !(foe.core.level>0)) return false;
  const armor=self.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
  const gap=(foe.x-self.x)*dir,h=foe.y-self.y;
  if (!(armor>.8) || gap<160 || gap>265 || h>=0 || h< -140 ||
      h+foe.vy*.1-20<0) return false;
  const lane=retreatLane(map,self,dir);
  if (!lane || lane.local<gap+220 || Math.abs(lane.origin.start[1]-lane.origin.end[1])>8) return false;
  const below=surfaceBelow(map,foe.x,foe.y+5,foe.z,25);
  return below!=null && below.lineId===foe.lastTouchLineId && below!==lane.origin &&
    surfaceBelow(map,foe.x+dir*120,self.y+365,self.z,25)===lane.origin;
}

// A frontal jab after Awakening feeds a grounded Raven's core guard.
// With armor, jump across his front and let the descending Z reach his
// back. Return control as soon as either fighter changes the approach.
export function createRavenGuardCross() {
  let crossing;
  function reset(){crossing=null;return null;}
  function keys(self,foe,map,previous,held,frame) {
    if (!crossing && !held.includes('AWAKEN')) return null;
    if (!crossing && canCrossRisingSlash(self,foe,map,previous)) return ['UP'];
    if (foe.professionId!=='RF' || !foe.grounded || foe.state!=='RSI_WAIT' ||
        foe.facing!==-self.facing || !vulnerable(foe) || !(foe.awakening?.remaining>0) ||
        foe.core?.phase!=='idle' || !(foe.core.level>0) || foe.worldStop>0 || foe.hitStop>0 ||
        !self.superArmor || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || Math.abs(self.z-foe.z)>25) return reset();
    const gap=(foe.x-self.x)*self.facing,forward=self.facing>0?'RIGHT':'LEFT';
    if (!crossing) {
      // Iron Body boosts movement enough to overshoot a short crossing.
      // Use the unboosted movement of Destruction's armor window.
      if (!(self.destructionRageRemaining>0) || self.stats?.moveSpeedMultiplier>1.2 ||
          !self.grounded || !idle.has(self.state) || self.canNotJumpTime>0 ||
          self.buffControls?.jumpBlock || self.canNotAttackTime>0 || previous.includes('UP') ||
          gap<65 || gap>110 || Math.abs(self.y-foe.y)>12 || !runway(self,foe,map)) return null;
      crossing={frame,map,sign:self.facing,line:foe.lineId};
      // A fresh direction and Up together enter Walk before Jump.
      return previous.includes(forward)?[forward,'UP']:['UP'];
    }
    if (crossing.map!==map || crossing.sign!==self.facing || crossing.line!==foe.lineId ||
        frame-crossing.frame>16 || self.grounded || self.vy<=0 || gap<0 || gap>115 ||
        (self.state!=='RSI_WALK' && self.state!=='RSI_JUMP_UP')) return reset();
    // The rising slash still carries LK forward about 60 units. Wait
    // for clearance before braking so the hit comes from behind.
    if (gap>47 || self.y-foe.y<220) return [forward];
    reset();
    return previous.includes('Z') || self.canNotAttackTime>0 ? null : ['DOWN','Z'];
  }
  return {keys,reset};
}

export function createArmoredDashCross() {
  let crossing;
  function reset() {crossing=null;return null;}
  // A full Core can interrupt the stop with its aura. With Iron Body
  // already running, keep the orb and cross the committed dash slash.
  function keys(self,foe,map,frame,previous,held) {
    if (!crossing && (!held.includes('AWAKEN') || foe.state!=='RSI_DASH_COMBO_Z')) return null;
    const dir=crossing?.sign??self.facing;
    if (foe.professionId!=='RF' || !self.superArmor || self.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.hp<=self.hpMax*.25 ||
        !foe.grounded || foe.facing!==-dir || !vulnerable(foe) || foe.worldStop ||
        foe.hp<=0 || !foe.awakening?.full || foe.awakening.remaining<1 ||
        foe.core?.phase!=='idle' || !foe.core.level || Math.abs(self.z-foe.z)>25) return reset();
    const gap=(foe.x-self.x)*dir,rise=self.y-foe.y;
    const forward=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    if (!crossing) {
      if (self.state!=='RSI_WALK' || self.lineId!==foe.lineId || !self.grounded ||
          foe.state!=='RSI_DASH_COMBO_Z' || foe.animationTime<.17 || foe.animationTime>.38 ||
          self.vx*dir<610 || self.canNotJumpTime>0 || self.buffControls?.jumpBlock ||
          !previous.includes(forward) || previous.includes('UP') || gap<50 || gap>92 ||
          rise<5 || rise>38 || !runway(self,foe,map) ||
          !self.buffs?.some(b=>b.templateId===18 && b.finalizers?.some(f=>f.kind==='time' && f.remaining>.85)) ||
          surfaceBelow(map,foe.x+dir*100,foe.y+350,foe.z,25)?.lineId!==foe.lineId) return null;
      crossing={frame,sign:dir,target:foe.id,line:foe.lineId};
      return [forward,'UP'];
    }
    if (crossing.target!==foe.id || crossing.line!==foe.lineId || frame-crossing.frame>25 ||
        !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) || gap>110 || gap< -115 ||
        !['RSI_DASH_COMBO_Z','RSI_WALK','RSI_WAIT'].includes(foe.state)) return reset();
    if (rise>180) crossing.drop=true;
    if (!crossing.drop) return self.vy>0?[forward]:reset();
    if (gap< -68) crossing.turn=true;
    if (!crossing.turn) return [forward,'DOWN'];
    if (self.facing===dir) return [back,'DOWN'];
    reset();
    return gap< -32 && self.vy<0 && rise<290 && !self.canNotAttackTime &&
      !previous.includes('Z')?[back,'DOWN','Z']:null;
  }
  return {keys,reset};
}
