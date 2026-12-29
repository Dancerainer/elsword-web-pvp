import {lowMirrorJab} from './sparring-frozen-low-jab.mjs';
import {spearClimb} from './rf-sparring-spear-climb.mjs';
import {portalRetreatKeys} from './sparring-portal-navigation.mjs';
import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {openScreenTarget} from './sparring-screen-pickup.mjs';
import {IMPACT_SMASH} from './sparring-break-standup.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// With a high inbound jump, an early stop can leave the victim above
// a second floor and too far for the landing jab. Walk under the arc.
// Recheck the approach on every frame, including the last four ticks
// of motion before the stop. Never chase a reversal or an active slash.
export function createHighIntercept() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,wantsStop,allowed) {
    if (!plan && (!wantsStop || !allowed)) return null;
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*dir,rise=foe.y-self.y,inward=-foe.vx*dir;
    const fast=foe.state==='RSI_DASH_JUMP' && inward>1000;
    const falling=foe.state==='RSI_JUMP_DOWN' && inward>350 && inward<650 && foe.vy<0;
    if (!self.grounded || self.lineId==null || self.state!=='RSI_WALK' || self.vx*dir<=0 ||
        !(self.awakening?.orbs>0) || self.awakening.remaining>0 || self.skillId!=null ||
        self.canNotAttackTime>0 || self.buffControls?.attackBlock || !previous.includes(forward) ||
        !ordinaryAwakeningKeys(self,previous) ||
        !map?.lines || Math.abs(self.z-foe.z)>20 || foe.grounded || foe.facing!==-dir ||
        foe.skillId!=null || !openScreenTarget(foe) || (!fast && !falling) ||
        !['RF','LK'].includes(foe.professionId) || foe.wayOfSword?.state===-2 ||
        gap<120 || gap>550 || rise<170 || rise>405) return reset();
    if (!plan) {
      if (gap<440 || rise<245 ||
          (fast ? foe.vy<=0 : foe.lastTouchLineId!==self.lineId)) return null;
      plan={id:foe.id,deck:self.lineId,dir,fast,start:tick,last:tick-1};
    }
    if (tick!==plan.last+1 || tick-plan.start>16 || plan.id!==foe.id ||
        dir!==plan.dir || plan.fast!==fast || self.lineId!==plan.deck) return reset();
    plan.last=tick;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
        surfaceBelow(map,self.x+dir*125,self.y+15,self.z,25)!==floor) return reset();
    // A slow fall needs a walk-in. A dash jumper can travel another
    // body width during startup, so wait for a short vertical pickup.
    if (gap>(fast?190:330) || foe.vy>=0) return [forward];
    reset();
    const x=foe.x+foe.vx*4/60;
    if (!allowed || (x-self.x)*dir<35 ||
        ![x,x+dir*85].every(px=>surfaceBelow(map,px,foe.y+15,foe.z,25)===floor)) return null;
    return ordinaryAwakeningKeys(self,previous);
  }
  return {keys,reset};
}

// With a fast crossing at the apex, an immediate stop leaves the
// opponent high enough for X to knock her onto the shelf. Let her
// cross or descend before spending the orb.
export function holdForCrossing(self,foe,map) {
  if (!self.grounded || self.lineId==null || self.professionId!=='RF' ||
      !['RSI_DASH','RSI_DASH_END'].includes(self.state) ||
      foe.professionId!=='GM' || foe.grounded || foe.state!=='RSI_DASH_JUMP' ||
      Math.abs(self.z-foe.z)>=20 || !map?.lines) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (!(self.vx*dir>500 && foe.vx*dir< -1120 && foe.vy<0 && gap>=0 && gap<=310 &&
        rise>300 && rise<425)) return false;
  const deck=d=>surfaceBelow(map,foe.x+dir*d,self.y+275,self.z,25);
  return [160,220,280,340,400].some(d=>{
    const shelf=deck(d);
    return normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<8 &&
      Math.abs(shelf.end[1]-shelf.start[1])<6 && deck(d+30)===shelf;
  });
}

const jumps = new Set(['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP']);

// A long dash on the upper floor leaves too little stop time for
// two drops. Track an incoming jump instead and start the first drop
// as the knight rises past the middle shelf. Leave the actual slash
// to live air targeting so a reversal can still escape the chase.
export function createTierIntercept() {
  let pursuit;
  function reset() {pursuit=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (!pursuit && !held.includes('AWAKEN')) return null;
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*dir,below=self.y-foe.y;
    if (!self.grounded || self.lineId==null || self.state!=='RSI_DASH' ||
        !previous.includes(forward) || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.attackBlock || self.canNotAttackTime>0 || self.canNotJumpTime>0 ||
        foe.professionId!=='LK' || foe.wayOfSword?.state===-2 || foe.superArmor ||
        foe.invincible || foe.forceInvincible>0 || foe.skillId!=null || foe.worldStop>0 ||
        Math.abs(self.z-foe.z)>20 || gap<245 || gap>545) return reset();
    const floor=(x,y)=>surfaceBelow(map,x,y+16,self.z,25);
    const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8;
    if (!pursuit) {
      if (!foe.grounded || foe.state!=='RSI_DASH' || foe.vx*dir>=-950 ||
          gap<435 || below<460 || below>505) return null;
      const upper=floor(self.x,self.y),middle=floor(foe.x,self.y),base=floor(foe.x,foe.y);
      if (!flat(upper) || !flat(middle) || !flat(base) || upper.lineId!==self.lineId ||
          base.lineId!==foe.lineId || Math.abs(middle.start[1]-foe.y-240)>15 ||
          floor(self.x+dir*260,self.y)!==upper ||
          floor(foe.x+dir*180,self.y)!==middle || floor(foe.x-dir*50,self.y)!==middle)
        return null;
      pursuit={tick,dir,id:foe.id,upper,middle,base};
      return [forward];
    }
    // The tracked contact line changes while the knight rises through the shelf.
    const age=tick-pursuit.tick;
    if (age<=0 || age>18 || pursuit.id!==foe.id || dir!==pursuit.dir ||
        self.lineId!==pursuit.upper.lineId || foe.grounded ||
        (foe.lastTouchLineId!==pursuit.base.lineId && foe.lastTouchLineId!==pursuit.middle.lineId) ||
        foe.vy<=0 ||
        !jumps.has(foe.state) || floor(foe.x,self.y)!==pursuit.middle ||
        floor(self.x+dir*50,self.y)!==pursuit.upper) return reset();
    if (below>210) return [forward];
    const drop=below>=175 && gap>=265 && gap<=345 && !previous.includes('DOWN');
    reset();
    return drop?[forward,'DOWN']:null;
  }
  return {keys,reset};
}

// Drop behind the lip as soon as landing Z will reach. Stopping at
// the edge wastes the freeze when the other fighter is a deck below.
function stepThrough(self,foe,map,dir,gap,height) {
  const knight=foe.professionId==='LK' && foe.wayOfSword?.state!==-2;
  const sword=foe.professionId==='GM' && foe.facing===dir;
  // The jumper is below RF yet above the next deck. Spike through
  // the current shelf and jab before Destruction can reverse a string.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && foe.state==='RSI_JUMP_UP' &&
      !foe.grounded && foe.vy>0 && foe.vx*dir<0 && foe.facing===-dir && self.facing===dir &&
      height>=-90 && height<=-40 && gap>=285 && gap<=335 && map?.lines &&
      !self.buffControls?.attackBlock) {
    const deck=surfaceBelow(map,foe.x,foe.y+25,foe.z,25);
    const upper=surfaceBelow(map,self.x,self.y+25,self.z,25);
    if (normalFloor(deck) && normalFloor(upper) && upper.lineId===self.lineId &&
        deck.lineId===foe.lastTouchLineId && Math.abs(self.y-deck.start[1]-240)<10 &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(upper.start[1]-upper.end[1])<8 &&
        surfaceBelow(map,self.x+dir*120,self.y+25,self.z,25)===upper &&
        surfaceBelow(map,foe.x+dir*60,self.y,foe.z,25)===deck &&
        surfaceBelow(map,self.x+dir*80,self.y,self.z,25)===deck)
      return {deck,stepThrough:true,spike:true,redDrop:upper};
  }
  // Walk speed cannot close this gap before the stop ends. Drop from
  // a dash while the shelf still covers the takeoff, then let the
  // falling slash track height and range on the way down.
  if (knight && !foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
      foe.vx*dir<0 && foe.facing===-dir && self.facing===dir && !self.buffControls?.attackBlock &&
      map?.lines && gap>=405 && gap<=465 && height>=-175 && height<=-135 &&
      Math.round(foe.worldStop*60)>=35) {
    const top=surfaceBelow(map,self.x,self.y+20,self.z,25);
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    if (normalFloor(top) && normalFloor(deck) && deck.lineId===foe.lastTouchLineId &&
        top.lineId===self.lineId && Math.abs(self.y-deck.start[1]-240)<8 &&
        Math.abs(top.start[1]-top.end[1])<8 && Math.abs(deck.start[1]-deck.end[1])<8 &&
        surfaceBelow(map,foe.x-dir*275,self.y+20,self.z,25)===top &&
        [-300,-150,0,300].every(d=>surfaceBelow(map,foe.x+dir*d,self.y,self.z,25)===deck))
      return {deck,falling:true,reach:300};
  }
  // A rising opponent can hang between two shelves. Start
  // the drop while still dashing on the top deck, then let the slash
  // catch up vertically before committing to the landing jab.
  if (sword && !foe.grounded && foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.vx*dir>0 &&
      self.facing===dir && map?.lines && !self.buffControls?.attackBlock &&
      !foe.buffs?.some(b=>b.templateId===238) && foe.worldStop*60>=35 &&
      !(foe.wayOfSword?.state===-2 && foe.sourceElesisBreakCharge>=2000) &&
      gap>=410 && gap<=455 && height>=-360 && height<=-310) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const top=surfaceBelow(map,self.x,self.y+20,self.z,25);
    if (normalFloor(deck) && deck.lineId===foe.lastTouchLineId &&
        normalFloor(top) && top.lineId===self.lineId && Math.abs(top.start[1]-top.end[1])<8 &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(self.y-deck.start[1]-440)<12 &&
        surfaceBelow(map,foe.x-dir*140,self.y+20,self.z,25)===top &&
        surfaceBelow(map,foe.x-dir*85,self.y+20,self.z,25)===deck &&
        surfaceBelow(map,foe.x,self.y+20,self.z,25)===deck &&
        surfaceBelow(map,foe.x+dir*260,foe.y+20,self.z,25)===deck)
      return {deck,falling:true,reach:340};
  }
  // LK can be just outside the lip while rising from the lane below.
  // A jab from above leaves a gap at touchdown. Drop first and spike
  // through the launch so both fighters can land on the same floor.
  if (knight && !foe.grounded && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
      foe.facing===-dir && self.facing===dir && foe.vx*dir<0 && !self.buffControls?.attackBlock &&
      map?.lines && gap>=280 && gap<=320 && height>=25 && height<=70) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const top=surfaceBelow(map,self.x,self.y+20,self.z,25);
    if (normalFloor(deck) && deck.lineId===foe.lastTouchLineId &&
        normalFloor(top) && top.lineId===self.lineId && Math.abs(top.start[1]-top.end[1])<8 &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(self.y-deck.start[1]-250)<=15 &&
        surfaceBelow(map,foe.x-dir*80,self.y+20,self.z,25)===top &&
        surfaceBelow(map,foe.x-dir*270,self.y,self.z,25)===deck &&
        surfaceBelow(map,foe.x+dir*550,foe.y+20,foe.z,25)===deck)
      return {deck,stepThrough:true,spike:true};
  }
  if (!map?.lines || !(knight || sword) || self.buffControls?.attackBlock ||
      height< -270 || height> -230 || gap<155 || gap>340 ||
      !(foe.grounded ? foe.state==='RSI_WAIT' :
        knight && foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.vx*dir<0)) return null;
  const upper=surfaceBelow(map,self.x,self.y+20,self.z,25);
  const lower=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
  if (!normalFloor(upper) || !normalFloor(lower) || upper.lineId!==self.lineId ||
      lower.lineId!==(foe.grounded?foe.lineId:foe.lastTouchLineId) ||
      Math.abs(upper.start[1]-upper.end[1])>8 || Math.abs(lower.start[1]-lower.end[1])>8 ||
      Math.abs(foe.y-lower.start[1])>8) return null;
  const exit=foe.x-dir*170;
  if (surfaceBelow(map,exit,self.y+20,self.z,25)!==upper ||
      [exit,foe.x-dir*85,foe.x+dir*160].some(x=>surfaceBelow(map,x,self.y,self.z,25)!==lower))
    return null;
  return {deck:lower,stepThrough:true};
}

// Dash X follows the floor across a ramp, including the short flat
// sections on either side of it. A connected path matters more than
// the grade under the first step. Reserve dash Z for a low runner,
// a short rise or a target at the near lip of a higher shelf.
function dashAtGrade(self,foe,map,dir,gap,height) {
  if (!foe.grounded || foe.lineId==null || self.lineId==null || !map?.lines ||
      self.facing!==dir || gap<490 || gap>655 || self.buffControls?.attackBlock ||
      foe.professionId==='LK' && foe.wayOfSword?.state===-2) return null;
  const lane=map.lines.find(l=>l.lineId===self.lineId);
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(lane) || !normalFloor(deck)) return null;
  if (height>220 && height<260 && foe.state==='RSI_WAIT' && gap>=520 && gap<=570 &&
      foe.professionId==='LK' && Math.abs(lane.start[1]-lane.end[1])<8 &&
      Math.abs(deck.start[1]-deck.end[1])<8 &&
      Math.abs((dir>0?deck.start:deck.end)[0]-foe.x)<=40 &&
      surfaceBelow(map,foe.x+dir*210,foe.y+25,foe.z,25)===deck &&
      surfaceBelow(map,foe.x-dir*180,self.y+30,self.z,25)===lane)
    return {deck,dashKey:'Z',reach:465};
  const grade=dir*(lane.end[1]-lane.start[1])/(lane.end[0]-lane.start[0]);
  let cursor=lane;
  const rise=Math.sign(height);
  for (let i=0;i<=5;i++) {
    const slope=dir*(cursor.end[1]-cursor.start[1])/(cursor.end[0]-cursor.start[0]);
    if (Math.abs(slope)>.45 || slope*rise<-.02 ||
        Math.abs(cursor.end[2]-cursor.start[2])>20) return null;
    if (cursor===deck) break;
    cursor=joinedFloor(map,cursor,dir);
    if (!cursor) return null;
  }
  if (cursor!==deck) return null;
  if (grade>0 && height>=65 && height<=120 && gap<=550 &&
      foe.state==='RSI_DASH_END' && foe.vx*dir<0)
    return {deck,dashKey:'Z',reach:440};
  if (grade<0 && height>=-160 && height<=-100 && gap>=585 &&
      foe.state==='RSI_DASH' && foe.vx*dir>0 && foe.hp<=foe.hpMax*.1)
    return {deck,dashKey:'Z',reach:570};
  if (gap>=525 && ['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(foe.state) &&
      (Math.abs(height)>=80 && Math.abs(height)<=215 ||
       lane===deck && Math.abs(height)<8 && gap>=610 && foe.vx*dir>0))
    return {deck,dashKey:'X',reach:490};
  return null;
}

// A knight rising through the lip can dodge a late grounded jab. Meet
// him with dash jump Z before thaw. Reserve Drill for a confirmed hit
// with a charged core and enough health to weather Destruction Rage.
function lipFinish(self,foe,map,dir,gap,height) {
  if (foe.professionId!=='LK' || foe.state!=='RSI_JUMP_UP' || foe.grounded ||
      foe.facing!==-dir || foe.vx*dir>=0 || foe.vy<=0 || self.facing!==dir ||
      foe.wayOfSword?.state!==-2 || foe.destructionRageRemaining>0 ||
      !(foe.hp<=foe.hpMax*.15 && self.hp>self.hpMax*.32) ||
      !(self.core?.level>=2) || self.core.phase!=='idle' || !map?.lines ||
      gap<385 || gap>455 || height< -55 || height> -15) return null;
  const deck=surfaceBelow(map,self.x,self.y+20,self.z,25);
  const lower=surfaceBelow(map,foe.x,foe.y+10,foe.z,25);
  if (!normalFloor(deck) || !normalFloor(lower) || deck.lineId!==self.lineId ||
      lower.lineId!==foe.lastTouchLineId || Math.abs(deck.start[1]-deck.end[1])>8 ||
      Math.abs(lower.start[1]-lower.end[1])>8) return null;
  const edge=dir>0?deck.end:deck.start;
  const runway=(edge[0]-foe.x)*dir;
  if (runway<60 || runway>175 || self.y-lower.start[1]<230 || self.y-lower.start[1]>280 ||
      surfaceBelow(map,foe.x,self.y+20,foe.z,25)!==deck ||
      surfaceBelow(map,foe.x+dir*320,self.y+20,foe.z,25)!==lower) return null;
  const shallow=height>=-42 && height<=-32 && gap>=407 && gap<=434;
  const cut=shallow?6:10;
  return {deck,down:cut,slash:cut,reach:395,finish:true};
}

// Against a low dive the landing matters more than the current foot
// height. Against a high rising jump leave time to fall with the target.
function knightIntercept(self,foe,map,dir,gap,height) {
  // A normal jump can freeze only a few frames above the floor.
  // Lift LK with the same short arc and leave before the grounded hit.
  const lowFall=foe.state==='RSI_JUMP_DOWN' && foe.wayOfSword?.state===-2 &&
    height>=20 && height<=55 && gap<=460 && foe.vy< -1100;
  if (foe.professionId!=='LK' || foe.grounded || foe.facing!==-dir || foe.vx*dir>=0 ||
      (!lowFall && foe.state!=='RSI_DASH_JUMP') ||
      !map?.lines || gap<280 || gap>515 || self.facing!==dir) return null;
  const deck=surfaceBelow(map,self.x,self.y+20,self.z,25);
  if (!normalFloor(deck) || deck.lineId!==self.lineId ||
      Math.abs(deck.start[1]-deck.end[1])>8) return null;
  const foot=d=>surfaceBelow(map,foe.x+dir*d,self.y+25,foe.z,25);
  if (foot(0)!==deck || foot(-175)!==deck) return null;
  if (foe.lastTouchLineId!==deck.lineId) return null;
  // A high jump can miss a descending knight. Use the short Z arc,
  // brake before landing and leave after the jab to avoid Destruction.
  if (foe.wayOfSword?.state===-2 && foe.vy<0 && height>=160 && height<=195 &&
      gap<=330 && !self.buffControls?.attackBlock && foot(125)===deck && foot(-675)===deck &&
      surfaceBelow(map,self.x+dir*155,self.y+240,self.z,25)===deck)
    return {deck,walkJump:true,brakeOnSlash:true,longExit:foot(-1450)===deck ? deck : null};
  if (gap<370) return null;
  // On a short deck the falling knight can land before a dash slash.
  // Walk into a low jump Z and reserve space behind the jab to leave.
  if (foe.wayOfSword?.state===-2 && foe.vy< -950 && height>=100 && height<=135 &&
      gap>=435 && gap<=470 && !self.buffControls?.attackBlock &&
      foot(125)===deck && foot(-675)===deck &&
      surfaceBelow(map,self.x+dir*155,self.y+240,self.z,25)===deck)
    return {deck,walkJump:true};
  if (foot(205)!==deck) return null;
  // A low dash slash leaves Destruction ready on landing. Carry a
  // normal jump Z forward to lift the falling knight for one safe jab.
  if (foe.wayOfSword?.state===-2) {
    if ((lowFall || foe.vy< -950 && height>=45 && height<=90) && gap>=435 && gap<=475 &&
        !self.buffControls?.attackBlock && foot(-440)===deck && foot(-1000)===deck &&
        surfaceBelow(map,self.x+dir*155,self.y+240,self.z,25)===deck)
      return {deck,walkJump:true,longExit:lowFall && foot(-1800)===deck ? deck : null};
    return null;
  }
  // A low dive just inside the usual run-up still allows a dash Z.
  // Keep its arc clear and land on this deck before using the jab.
  const shortDive=gap<435 && height<=70 && !self.buffControls?.attackBlock &&
    surfaceBelow(map,self.x+dir*205,self.y+225,self.z,25)===deck;
  if (foe.vy< -950 && height>=25 && height<=80 && (gap>=435 || shortDive))
    return {deck,down:8,slash:8,reach:530};
  if (gap>=420 && foe.vy>0 && height>=265 && height<=320 &&
      surfaceBelow(map,foe.x,foe.y+25,foe.z,25)===deck &&
      surfaceBelow(map,self.x+dir*260,self.y+330,self.z,25)===deck)
    return {deck,shelf:true,slash:10,reach:420};
  return null;
}

// Reserve a landing for both the slash and the standing follow-up.
// A shelf catch must carry RF onto the upper surface without diving.
function route(self,foe,map,dir,gap) {
  const height=foe.y-self.y;
  // A low falling knight can be caught under the overhang before
  // a full jump would carry RF to the floor above. Reserve room
  // behind the start for the opening slide, and ahead for the jab.
  if (foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' && !foe.grounded &&
      foe.wayOfSword?.state!==-2 && foe.vy<0 && Math.abs(foe.vx)<100 &&
      self.facing===dir && self.lineId===foe.lastTouchLineId &&
      self.core?.phase==='idle' && self.core.level>=2 && !self.buffControls?.attackBlock &&
      gap>=165 && gap<=235 && height>=45 && height<=135 && map?.lines) {
    const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
    const lower=at(0,20),upper=at(0,360);
    if (normalFloor(lower) && lower.lineId===self.lineId && normalFloor(upper) &&
        upper.start[1]-self.y>=290 && upper.start[1]-self.y<=330 &&
        Math.abs(lower.end[1]-lower.start[1])<8 && Math.abs(upper.end[1]-upper.start[1])<8 &&
        at(-15,20)===lower && at(gap,180)===lower && at(gap+325,35)===lower &&
        at(gap,360)===upper && at(gap+150,360)===upper)
      return {deck:lower,shelf:true,slash:1,reach:235};
  }
  const climb=spearClimb(self,foe,map,dir,gap,height);
  if (climb) return climb;
  // The falling GM will land on the upper lip after a normal dash
  // slash, leaving Raven below. Brake above the rise and use the two
  // hits of dash jump X to cross her before turning back for Z.
  if (foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_JUMP_DOWN' &&
      foe.lastTouchLineId===self.lineId && self.facing===dir && foe.facing===-dir &&
      foe.vx*dir<0 && foe.vy<0 && !hasEndurance(foe) && foe.wayOfSword?.state!==-2 &&
      !self.buffControls?.attackBlock && gap>=425 && gap<=470 && height>=278 && height<=288 &&
      map?.lines && foe.sourceStopQueues?.world?.at(-1)?.remaining*60>=29+Math.ceil((gap-400)/13)) {
    const floor=d=>surfaceBelow(map,foe.x+dir*d,foe.y+25,foe.z,25);
    const deck=floor(0),step=floor(40);
    if (normalFloor(deck) && deck.lineId===self.lineId && normalFloor(step) &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(deck.start[2]-deck.end[2])<20 &&
        Math.abs(step.start[1]-self.y-240)<10 && Math.abs(step.start[1]-step.end[1])<8 &&
        floor(-gap)===deck && floor(-220)===deck && floor(18)===deck && floor(320)===step)
      return {deck,crossX:true,down:8,slash:10,reach:416};
  }
  // A dash slash carries the knight onto the next shelf. Cancel the
  // dash jump with a turn so ordinary Z keeps the landing lane open.
  if (foe.professionId==='LK' && !foe.grounded && foe.state==='RSI_JUMP_UP' &&
      self.facing===dir && foe.facing===-dir && foe.vx*dir<0 && foe.vy>0 &&
      !self.buffControls?.attackBlock && self.lineId!=null && foe.lastTouchLineId===self.lineId &&
      gap>=450 && gap<=465 && height>=381 && height<=395 && map?.lines &&
      foe.sourceStopQueues?.world?.at(-1)?.remaining>=.5 && foe.wayOfSword?.state!==-2 &&
      !self.sourceArcEnemy?.data?.length) {
    const floor=d=>surfaceBelow(map,foe.x+dir*d,foe.y+25,foe.z,25);
    const deck=floor(0),step=floor(60);
    if (normalFloor(deck) && deck.lineId===self.lineId && normalFloor(step) &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(deck.start[2]-deck.end[2])<20 &&
        Math.abs(step.start[1]-self.y-240)<10 && Math.abs(step.start[1]-step.end[1])<8 &&
        floor(-gap)===deck && floor(-220)===deck && floor(30)===deck && floor(240)===step)
      return {deck,climb:true,lipTurn:true,upper:deck};
  }
  if (foe.professionId==='LK' && !foe.grounded && foe.state==='RSI_JUMP_DOWN' &&
      !self.buffControls?.attackBlock && foe.vy< -900 && map?.lines && gap<=115) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck)) {
      const edge=deck[dir>0?'end':'start'][0],lip=(edge-self.x)*dir;
      // Meet a fast fall just past the ledge. A standing jab lets LK
      // drop out of hitstun before a second attack can reach him.
      if (foe.wayOfSword?.state!==-2 && self.facing===dir && foe.facing===dir &&
          foe.vx*dir>900 && foe.vy< -1450 && height>=110 && height<=140 &&
          lip>=45 && lip<=75 && gap-lip>=20 && gap-lip<=45 &&
          Math.abs(deck.start[1]-deck.end[1])<8 && deck[dir>0?'nextLine':'beforeLine']===-1) {
        const lower=clearDropDeck(map,deck,dir,gap-lip+145,25);
        if (lower && lower.lineId===foe.lastTouchLineId && Math.abs(self.y-lower.start[1]-240)<8 &&
            Math.abs(lower.start[1]-lower.end[1])<8 && surfaceBelow(map,self.x,self.y+250,self.z,25)===deck)
          return {deck:lower,ledge:deck};
      }
      // Turn into a single heavy strike before Destruction can fire.
      // Cross the stunned knight into the connected downhill lane.
      if (foe.wayOfSword?.state===-2 && self.facing===-dir && foe.facing===-dir &&
          foe.vx*dir<0 && gap>=4 && gap<=18 && height>=85 && height<=110 &&
          foe.lastTouchLineId===self.lineId && self.core?.phase==='idle' && self.core.level>=2 &&
          Math.abs(foe.z-self.z)<=20 && lip>=45 && lip<70 &&
          (deck.end[1]-deck.start[1])*dir<0 &&
          surfaceBelow(map,foe.x,foe.y+20,foe.z,25)===deck) {
        const lane=joinedFloor(map,deck,dir);
        if (lane && Math.hypot(lane.end[0]-lane.start[0],lane.end[2]-lane.start[2])>=630 &&
            Math.abs(lane.start[1]-lane.end[1])<8) return {deck,crossRage:lane};
      }
    }
  }
  // Recovery can slide RF briefly over the crest of a downhill ramp.
  // Walk back onto the takeoff surface before picking the spike timing.
  // Braking straight from the lip can drop him through the platform.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && !foe.grounded &&
      foe.state==='RSI_DASH_JUMP' && foe.facing===-dir && self.facing===dir &&
      foe.vx*dir< -900 && foe.vy>1500 && gap>=188 && gap<=206 &&
      height>=25 && height<=65 && foe.lastTouchLineId===self.lineId && map?.lines) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[2]-deck.start[2])<20) {
      const slope=(deck.end[1]-deck.start[1])/(deck.end[0]-deck.start[0])*dir;
      const crest=dir>0?Math.min(deck.start[0],deck.end[0]):Math.max(deck.start[0],deck.end[0]);
      if (slope<-.28 && slope>-.45 && Math.abs(crest-self.x)<=16 &&
          surfaceBelow(map,foe.x,foe.y+20,foe.z,25)===deck &&
          surfaceBelow(map,foe.x+dir*200,foe.y+20,foe.z,25)===deck)
        return {settle:true};
    }
  }
  // A runner can freeze just beyond a crest. Measure the drop under
  // the target, then keep the dash jump high enough for the landing jab.
  if (foe.state==='RSI_DASH_JUMP' && !foe.grounded && self.facing===dir &&
      foe.vx*dir<0 && foe.facing===-dir && foe.vy>0 && height>=105 && height<=155 &&
      gap>=340 && gap<=465 && !self.buffControls?.attackBlock && map?.lines &&
      !hasEndurance(foe) && (foe.professionId==='GM' ||
        foe.professionId==='LK' && foe.wayOfSword?.state!==-2)) {
    const start=surfaceBelow(map,self.x,self.y+30,self.z,25);
    const deck=normalFloor(start) && joinedFloor(map,start,dir);
    if (deck && self.lineId===start.lineId && foe.lastTouchLineId===deck.lineId &&
        Math.abs(start.end[1]-start.start[1])<8 && Math.abs(deck.end[2]-deck.start[2])<8) {
      const grade=(deck.end[1]-deck.start[1])/(deck.end[0]-deck.start[0]);
      const drop=self.y-(deck.start[1]+grade*(foe.x-deck.start[0]));
      if (grade*dir>=-.38 && grade*dir<=-.28 && drop>0 && drop<=150 &&
          surfaceBelow(map,foe.x,foe.y+100,foe.z,25)===deck &&
          [start,deck].includes(surfaceBelow(map,self.x+dir*150,self.y+315,self.z,25))) {
        if (drop<=22 && height+drop<=150 && gap<=395)
          return {deck,crest:start,shelf:true,slash:5,reach:365};
        if (drop>=105 && gap>=415 && height+drop<=285)
          return {deck,crest:start,shelf:true,slash:7,reach:415};
      }
    }
  }
  const dash=dashAtGrade(self,foe,map,dir,gap,height);
  if (dash) return dash;
  // Catch the first stride of a jump off the upper shelf. Stay high
  // enough to reach the same landing for the jab.
  if (foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && !foe.grounded &&
      self.facing===dir && foe.facing===-dir && foe.vx*dir< -600 && foe.vy>2000 &&
      height>=230 && height<=270 && gap>=440 && gap<=570 && map?.lines &&
      !self.buffControls?.attackBlock && !hasEndurance(foe) && foe.sourceElesisBreakCharge<2000 &&
      (foe.cooldowns?.[28218]>1 || foe.mp+20<102)) {
    const base=surfaceBelow(map,self.x,self.y+20,self.z,25);
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    if (normalFloor(base) && base.lineId===self.lineId && normalFloor(deck) &&
        deck.lineId===foe.lastTouchLineId && Math.abs(deck.end[1]-deck.start[1])<8 &&
        Math.abs(deck.start[1]-foe.y)<10 && Math.abs(base.start[1]-base.end[1])<8 &&
        surfaceBelow(map,self.x+dir*180,self.y+20,self.z,25)===base &&
        [-80,0,240].every(d=>surfaceBelow(map,foe.x+dir*d,foe.y+40,foe.z,25)===deck))
      return {deck,shelf:true,reach:445,slash:12};
  }
  // A rising knight just in front of the lip is pushed onto the next
  // deck. Follow the confirmed slash with X to land on that deck.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && foe.state==='RSI_JUMP_UP' && !foe.grounded &&
      self.facing===dir && foe.facing===-dir && foe.vx*dir<0 && foe.vy>0 &&
      height>=364 && height<=388 && gap>=410 && gap<=500 && map?.lines &&
      !self.buffControls?.attackBlock && self.lineId===foe.lastTouchLineId) {
    const base=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const upper=d=>surfaceBelow(map,foe.x+dir*d,foe.y+20,foe.z,25);
    const deck=upper(90);
    if (normalFloor(base) && base.lineId===self.lineId && normalFloor(deck) &&
        Math.abs(base.start[1]-base.end[1])<8 && Math.abs(deck.start[1]-self.y-240)<10 &&
        Math.abs(deck.end[1]-deck.start[1])<8 && upper(-960)===base && upper(-520)===base && upper(-250)===base &&
        upper(50)===base && upper(320)===deck)
      return {deck,base,shelf:true,reach:425,slash:14,carry:true};
  }
  const intercept=knightIntercept(self,foe,map,dir,gap,height);
  if (intercept) return intercept;
  // A dash slash just under the shelf is already below a rising blade.
  // Drop through instead, then jab before Destruction can fire on landing.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && !foe.grounded &&
      foe.vx*dir<0 && foe.state==='RSI_DASH_JUMP_COMBO_ZZ' && self.facing===dir && foe.facing===-dir &&
      gap>=200 && gap<=230 && height>=-110 && height<=-85 && map?.lines) {
    const top=surfaceBelow(map,self.x,self.y+20,self.z,25);
    const deck=surfaceBelow(map,self.x,self.y-20,self.z,25);
    if (normalFloor(top) && top.lineId===self.lineId && normalFloor(deck) &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(self.y-deck.start[1]-480)<10 &&
        surfaceBelow(map,foe.x,self.y+20,foe.z,25)===top &&
        surfaceBelow(map,foe.x,self.y-20,foe.z,25)===deck &&
        surfaceBelow(map,foe.x+dir*500,deck.start[1]+20,foe.z,25)===deck)
      return {deck,drop:true};
  }
  // A target standing on the upper deck can be reached without fast
  // fall. Reserve enough floor behind the near lip for RF to land and
  // jab. Cutting the jump short would strand RF on the lower floor.
  if (foe.grounded && foe.lineId!=null && self.lineId!==foe.lineId &&
      height>=230 && height<=265 && gap>=400 && gap<=615 && map?.lines &&
      (foe.professionId==='GM' || foe.professionId==='LK' && foe.wayOfSword?.state!==-2) &&
      ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_JUMP_LANDING','RSI_DASH_END','RSI_WALK'].includes(foe.state)) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    if (normalFloor(deck) && deck.lineId===foe.lineId &&
        Math.abs(deck.start[1]-deck.end[1])<8 &&
        [-190,95].every(d=>surfaceBelow(map,foe.x+dir*d,foe.y+20,foe.z,25)===deck) &&
        surfaceBelow(map,self.x+dir*40,self.y+20,self.z,25)?.lineId===self.lineId)
      return {deck,shelf:true,standing:true,reach:630};
  }
  // Under a low shelf, meet a rising jump from behind. Start the
  // fast fall with Z to land below the lip before the first jab.
  // A recharging Strong Iron Body can still break the string on hit.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && !foe.grounded &&
      foe.facing===dir && self.facing===dir && Math.abs(foe.vx)<1 && foe.vy>0 &&
      gap>=490 && gap<=525 && height>=45 && height<=65 && map?.lines &&
      foe.lastTouchLineId===self.lineId && foe.sourceElesisBreakCharge<2000 &&
      (foe.cooldowns?.[28218]>0 || foe.mp+20<102)) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const shelf=surfaceBelow(map,foe.x,self.y+275,foe.z,25);
    if (normalFloor(deck) && deck.lineId===self.lineId && normalFloor(shelf) &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(shelf.start[1]-self.y-240)<10 &&
        surfaceBelow(map,foe.x+dir*225,self.y+30,self.z,25)===deck &&
        surfaceBelow(map,self.x+dir*240,self.y+275,self.z,25)===deck)
      return {deck,down:7,slash:7,reach:550,under:true};
  }
  // Catch a knight still above the next shelf before Destruction
  // becomes available. Approach farther on foot and strike lower so
  // the landing jab connects seven or eight ticks after the slash.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && !foe.grounded &&
      self.facing===dir && foe.facing===-dir && foe.vx*dir<0 &&
      (foe.state==='RSI_JUMP_DOWN' || foe.state==='RSI_DASH_JUMP') &&
      height>=325 && height<=365 && gap>=360 && gap<=475 &&
      Math.abs(foe.vy)<=400 && !self.buffControls?.attackBlock && map?.lines) {
    const floor=d=>surfaceBelow(map,foe.x+dir*d,foe.y+20,foe.z,25);
    const deck=floor(0),base=surfaceBelow(map,self.x,self.y+20,self.z,25);
    // Leave a full hit of air time above the shelf, including the
    // landing snap. Check where the knockback would carry the target.
    if (normalFloor(base) && base.lineId===self.lineId && normalFloor(deck) &&
        deck.lineId===foe.lastTouchLineId && Math.abs(deck.start[1]-self.y-240)<10 &&
        Math.abs(deck.end[1]-deck.start[1])<8 && floor(-90)===deck &&
        foe.y+foe.vy*7/60-2000*7*8/3600>deck.start[1]+40 &&
        (floor(165)===deck || floor(165)===base && floor(40)===deck))
      return {deck,shelf:true,reach:380,slash:6,retreat:base,offEdge:floor(165)===base};
  }
  // Meet the apex of an incoming jump one level up. Reserve the
  // landing and the lower escape lane even without a third shelf.
  // A later slash can carry the target above the landing jab.
  if ((foe.professionId==='LK' && foe.wayOfSword?.state===-2 ||
       foe.professionId==='GM' && foe.sourceElesisBreakCharge<2000 && !hasEndurance(foe)) &&
      foe.state==='RSI_JUMP_UP' && !foe.grounded && foe.facing===-dir && foe.vx*dir<0 &&
      foe.vy>0 && !self.buffControls?.attackBlock &&
      height>=360 && height<=405 && gap>=430 && gap<=475 && map?.lines) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const base=surfaceBelow(map,self.x,self.y+20,self.z,25);
    // The lip can be too close for a dash slash to land. Cancel the
    // dash jump with a turn and carry a regular Z to the next step up.
    if (foe.professionId==='GM' && foe.wayOfSword?.state!==-2 && self.facing===dir &&
        normalFloor(base) && base.lineId===self.lineId && normalFloor(deck) &&
        deck.lineId===foe.lastTouchLineId && Math.abs(deck.start[1]-self.y-240)<10 &&
        Math.abs(deck.end[1]-deck.start[1])<8 &&
        surfaceBelow(map,foe.x+dir*260,foe.y+20,foe.z,25)===deck) {
      const step=d=>surfaceBelow(map,foe.x-dir*d,self.y+510,self.z,25);
      const upper=step(75);
      if (normalFloor(upper) && Math.abs(upper.start[1]-self.y-480)<10 &&
          Math.abs(upper.end[1]-upper.start[1])<8 && step(25)===upper && step(255)===upper)
        return {deck,upper,climb:true};
    }
    if (normalFloor(base) && base.lineId===self.lineId &&
        normalFloor(deck) && deck.lineId===foe.lastTouchLineId &&
        Math.abs(deck.start[1]-self.y-240)<10 && Math.abs(deck.end[1]-deck.start[1])<8 &&
        surfaceBelow(map,foe.x-dir*90,foe.y+20,foe.z,25)===deck &&
        surfaceBelow(map,foe.x+dir*165,foe.y+20,foe.z,25)===deck)
      return {deck,shelf:true,reach:425,slash:8,retreat:base};
  }
  // Catch a rising knight below the low shelf. A late normal jump
  // gives him the upper landing and time to cast before our next jab.
  if (foe.professionId==='LK' && !foe.grounded && foe.wayOfSword?.state!==-2 &&
      self.facing===dir && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
      !self.buffControls?.attackBlock && gap>=380 && gap<=455 && height>=0 && height<=75 &&
      foe.vy>1000 && (foe.state==='RSI_JUMP_UP' || foe.state==='RSI_DASH_JUMP') && map?.lines) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const shelf=surfaceBelow(map,foe.x,self.y+270,self.z,25);
    if (normalFloor(floor) && normalFloor(shelf) && Math.abs(floor.start[1]-floor.end[1])<8 &&
        Math.abs(shelf.start[1]-self.y-240)<10 && Math.abs(shelf.start[1]-shelf.end[1])<8 &&
        [-165,0,215].every(d=>surfaceBelow(map,foe.x+dir*d,self.y+25,self.z,25)===floor))
      return {deck:floor,reach:315,slash:1,down:2};
  }
  // Meet the bottom of an inward jump before it rises above the
  // starting floor. Require space for both the strike and the push.
  const lowRise=foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
    self.facing===dir && gap>=405 && gap<=480 && height>=50 && height<100 &&
    self.lineId===foe.lastTouchLineId && !self.buffControls?.attackBlock;
  // Jump near the foot of a ramp. A higher slash can send GM onto
  // the next shelf before the jab. Allow a short landing only here.
  if (foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vy>0 &&
      self.facing===dir && gap>=475 && gap<=545 && height>=45 && height<125 &&
      self.lineId!==foe.lastTouchLineId && !self.buffControls?.attackBlock && map?.lines &&
      foe.facing===-dir && foe.vx*dir<0) {
    const ramp=map.lines.find(l=>l.lineId===self.lineId);
    const lower=normalFloor(ramp) && joinedFloor(map,ramp,dir);
    if (normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
        Math.abs(lower.start[1]-lower.end[1])<8 &&
        [-155,120].every(d=>surfaceBelow(map,foe.x+dir*d,foe.y+30,self.z,25)===lower)) {
      const drop=self.y-lower.start[1];
      if (height>=65 && drop>20 && drop<70) return {deck:lower,shelf:true,slash:2,reach:350};
      // From higher on the slope, dive after the first airborne Z.
      // Reserve space for the landing jab and the spear's push.
      if (drop>=70 && drop<=95 && height+drop>=125 && height+drop<=160 &&
          foe.worldStop*60>=19+Math.ceil((gap-330)/12) && self.sourceArcEnemy?.data?.length &&
          [-220,200].every(d=>surfaceBelow(map,foe.x+dir*d,foe.y+30,self.z,25)===lower))
        return {deck:lower,slash:1,down:2,reach:330};
    }
  }
  if (gap<360 || gap>550 || (!lowRise && height<100) || height>345 || foe.vx*dir>=0 ||
      foe.facing!==-dir || !map?.lines || !jumps.has(foe.state) || foe.grounded ||
      !['LK','GM'].includes(foe.professionId)) return null;
  const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
  // A high slash carries a falling jumper onto the platform behind
  // them. Dive before pressing Z and land both fighters on the lower
  // deck. Leave room for the jab without running into the lip.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
      self.facing===dir && !self.buffControls?.attackBlock && height>=195 && height<219 &&
      gap>=405 && gap<=470 && foe.vy< -800 && normalFloor(deck) && deck.lineId===self.lineId &&
      deck.lineId===foe.lastTouchLineId && Math.abs(deck.start[1]-deck.end[1])<8) {
    const lip=dir>0?Math.max(deck.start[0],deck.end[0]):Math.min(deck.start[0],deck.end[0]);
    const room=(lip-foe.x)*dir;
    const shelf=surfaceBelow(map,lip+dir*60,self.y+275,foe.z,25);
    if (room>=75 && room<=125 && normalFloor(shelf) &&
        Math.abs(shelf.start[1]-self.y-240)<10 && Math.abs(shelf.end[1]-shelf.start[1])<8 &&
        surfaceBelow(map,foe.x-dir*110,self.y+365,self.z,25)===deck)
      return {deck,down:11,slash:18,reach:445,lowLip:true};
  }
  if (!normalFloor(deck) || deck.lineId!==foe.lastTouchLineId ||
      Math.abs(deck.start[1]-deck.end[1])>8 ||
      surfaceBelow(map,foe.x+dir*195,foe.y+20,foe.z,25)!==deck) return null;
  const start=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(start)) return null;
  if (lowRise) {
    if (start!==deck || surfaceBelow(map,foe.x-dir*160,self.y+20,self.z,25)!==deck ||
        surfaceBelow(map,self.x+dir*175,self.y+265,self.z,25)!==deck) return null;
    return {deck,down:8,slash:8,reach:395};
  }
  const rise=deck.start[1]-self.y;
  if (rise>=210 && rise<=255 && height>=300 && gap<=405 && foe.state==='RSI_JUMP_UP' &&
      foe.vy>0 && surfaceBelow(map,foe.x-dir*60,foe.y+20,foe.z,25)===deck)
    return {deck,shelf:true};
  if (height>230 || (start!==deck && (rise< -70 || rise>0 || joinedFloor(map,start,dir)!==deck)) ||
      surfaceBelow(map,foe.x-dir*150,foe.y+20,foe.z,25)!==deck) return null;
  // Against a falling target, brake before Z to keep them in the
  // air for the jab. Striking a grounded Destruction LK can reverse it.
  if (start!==deck) return {deck,down:7,slash:7,slope:true};
  const lift=foe.professionId==='LK' && foe.wayOfSword?.state===-2 && foe.vy< -950;
  if (height>200 && foe.vy<0) return {deck,down:4,slash:7,reach:365};
  if (height>200 || lift) return {deck,down:lift?7:8,slash:9};
  return {deck,down:8,slash:8};
}

// Impact Smash has a vulnerable startup. If Awakening froze it before
// armor appeared, dash Z reaches the caster while the stop still holds.
// Recheck protection and the remaining runway on every approach frame.
function frozenImpact(self,foe,map) {
  if (foe.professionId!=='LK' || foe.skillId!==IMPACT_SMASH ||
      foe.state!=='ESSI_A_ELK_IMPACT_SMASH' || !foe.grounded || !self.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || !map?.lines ||
      foe.wayOfSword?.state===-2 || self.buffControls?.attackBlock ||
      self.canNotAttackTime>0 || foe.worldStop*60<22 ||
      Math.abs(foe.y-self.y)>8 || Math.abs(foe.z-self.z)>20) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (foe.facing!==-dir || gap<210 || gap>350) return null;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8 ||
      surfaceBelow(map,foe.x+dir*225,foe.y+20,foe.z,25)!==deck) return null;
  return {deck,impact:true,dashKey:'Z',reach:310};
}

export function createFrozenAirRun() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous,events,escape,drill) {
    // A low, distant rising GM is already above the dash slash by
    // thaw. Close on the same deck and jump when the aerial Z can
    // reach. Endurance can appear before the armor flag.
    if (!run && self.state==='RSI_WAIT' && !previous.length && self.grounded && self.lineId!=null &&
        self.awakening?.remaining>0 && foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' &&
        !foe.grounded && foe.lastTouchLineId===self.lineId && foe.facing===self.facing &&
        Math.abs(foe.vx)<60 && foe.vy>1250 && foe.vy<1650 && !hasEndurance(foe) &&
        !foe.manaBreak?.active && !(foe.sourceElesisBreakCharge>=2000) &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && map?.lines) {
      const d=self.facing,x=(foe.x-self.x)*d,h=foe.y-self.y;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const left=Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)*60;
      if (x>=470 && x<=540 && h>=65 && h<=95 && left>=15+Math.ceil((x-275)/13) &&
          normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<=6 &&
          [self.x-d*480,foe.x,foe.x+d*180].every(px=>surfaceBelow(map,px,self.y+110,self.z,25)===deck))
        run={farRise:true,deck,dir:d,id:foe.id,start:tick,last:tick-1};
    }
    if (run?.farRise) {
      const age=tick-run.start,d=run.dir,key=d>0?'RIGHT':'LEFT',back=d>0?'LEFT':'RIGHT';
      if (run.last+1!==tick || age>136+Math.min(run.wait??0,18) || foe.id!==run.id || self.hp<=0 || foe.hp<=0 ||
          self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          self.buffControls?.attackBlock || Math.abs(self.z-foe.z)>20) return reset();
      run.last=tick;
      const struck=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.guarded && !e.countered);
      if (run.leave || hasEndurance(foe) || foe.wayOfSword?.state===-2 && (
          self.state==='RSI_COMBO_ZZX' && struck && foe.sourceElesisBreakCharge>=900 ||
          self.state==='RSI_COMBO_ZZ' && run.watch && run.confirm===self.stateSerial &&
          foe.sourceElesisBreakCharge>=1350)) {
        run.leave=true;
        if (self.state==='RSI_DASH_JUMP_COMBO_Z') return ['DOWN'];
        if (self.state.startsWith('RSI_COMBO_')) return [];
        if (self.state==='RSI_DASH') return self.facing===-d?[back,'UP']:[back];
        if (self.state==='RSI_DASH_JUMP' && self.facing===-d) return [back];
        if (self.grounded && self.lineId===run.deck.lineId)
          return previous.includes(back)?[]:[back];
        return reset();
      }
      if (foe.skillId!=null || foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
          foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated || self.facing!==d) return reset();
      if (self.state==='RSI_DASH_JUMP_COMBO_Z') return self.vy>=0?['DOWN']:[];
      if (self.state==='RSI_DASH_JUMP_LANDING') {
        if (foe.state!=='RSI_DAMAGE_SMALL_BACK' || !foe.grounded || foe.lineId!==run.deck.lineId ||
            Math.abs(self.x-foe.x)>(run.watch?250:235) || self.canNotAttackTime>0) return reset();
        // Leave the last part of the stagger for jab startup. Until
        // then GM can still activate Endurance while taking damage.
        run.watch=foe.loadout?.some(s=>s?.skillId===28218 && !(foe.cooldowns?.[28218]>0) &&
          foe.mp>=(s.branchId==='memo-27'?102:120));
        if (run.watch && foe.animationTime<.42) {
          run.wait=(run.wait??0)+1;
          return [];
        }
        return ['Z'];
      }
      // Confirm the current blade, then keep the next input unqueued
      // until the end of this command's cancel window.
      const jab=self.state==='RSI_COMBO_Z',double=self.state==='RSI_COMBO_ZZ';
      if (jab || double || self.state==='RSI_COMBO_ZZX') {
        if (struck) run.confirm=self.stateSerial;
        if (run.confirm!==self.stateSerial || run.watch &&
            self.animationTime<(jab ? .25 : double ? .35 : .536)) return [];
        if (!jab && !double) reset();
        else run.confirm=null;
        return [jab?'Z':'X'];
      }

      if (foe.state!=='RSI_JUMP_UP' || foe.worldStop<8/60 ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
      if (self.state==='RSI_DASH_JUMP' && !self.canNotAttackTime) return [key,'Z'];
      if (!self.grounded || self.lineId!==run.deck.lineId || self.canNotJumpTime>0) return reset();
      if (age<3) return age===1?[]:[key];
      if (self.state!=='RSI_DASH') return reset();
      return (foe.x-self.x)*d<=280?[key,'UP']:[key];
    }
    // LK can be frozen just outside a ledge while falling toward
    // the deck below. A jab misses the second hit and an early spike
    // downs him. Shorten the jump with Down and slash at foot level.
    if (!run && self.state==='RSI_WAIT' && !previous.length && self.grounded && self.lineId!=null &&
        self.awakening?.remaining>0 && foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
        !foe.grounded && foe.state==='RSI_JUMP_DOWN' && foe.facing===self.facing &&
        foe.vx*self.facing>850 && foe.vy< -1300 && Math.abs(self.z-foe.z)<15 &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=23/60 && map?.lines) {
      const dir=self.facing,gap=(foe.x-self.x)*dir,high=foe.y-self.y;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const lower=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
      const beyond=normalFloor(deck)?(foe.x-(dir>0?deck.end:deck.start)[0])*dir:0;
      const shelf=surfaceBelow(map,self.x+dir*300,self.y+320,self.z,25);
      if (gap>=72 && gap<=90 && high>=120 && high<=140 && beyond>=5 && beyond<=25 &&
          Math.abs(deck.start[1]-deck.end[1])<6 && normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
          self.y-lower.start[1]>=225 && self.y-lower.start[1]<=250 && normalFloor(shelf) &&
          shelf.start[1]-self.y>=175 && shelf.start[1]-self.y<=215 &&
          [450,620].every(d=>surfaceBelow(map,self.x+dir*d,self.y+320,self.z,25)===shelf) &&
          surfaceBelow(map,self.x,self.y+255,self.z,25)===deck) {
        run={lipSlash:true,id:foe.id,dir,deck,shelf,start:tick,last:tick-1};
      }
    }
    if (run?.lipSlash) {
      if (tick!==run.last+1 || foe.id!==run.id || tick-run.start>(run.leave?176:142) || self.hp<=0 ||
          foe.hp<=0 || self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_'))
        return reset();
      run.last=tick;
      const forward=run.dir>0?'RIGHT':'LEFT';
      if (run.leave) {
        if (self.grounded && self.lineId!=null && self.lineId!==run.deck.lineId &&
            self.lineId!==run.shelf.lineId)
          return portalRetreatKeys(self,foe,map,run.dir) ?? reset();
        if (self.state==='RSI_COMBO_ZZ') return [];
        if (self.state==='RSI_DASH') {
          if (self.lineId!==run.deck.lineId && (self.lineId!==run.shelf.lineId ||
              surfaceBelow(map,self.x+run.dir*630,self.y+20,self.z,25)!==run.shelf)) return reset();
          return [forward,'UP'];
        }
        if (self.state==='RSI_DASH_JUMP') return [forward];
        if (self.state==='RSI_WALK' || self.state==='RSI_WAIT')
          return previous.includes(forward)?[]:[forward];
        return reset();
      }
      if (foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || foe.skillId!=null || self.buffControls?.attackBlock) return reset();
      if (self.state==='RSI_COMBO_ZZ' && events.some(e=>e.type==='hit' && e.actorId===self.id &&
          e.targetId===foe.id && e.origin?.state===self.state && e.amount>0 && !e.guarded && !e.countered)) {
        // A grounded hit would arm Destruction Rage. Cross above LK
        // toward the shelf while he is still in hitstun.
        run.leave=true;
        return [];
      }
      if (self.state==='RSI_COMBO_ZZ') return [];
      if (self.state==='RSI_COMBO_Z' && foe.state.startsWith('RSI_DAMAGE_'))
        return events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered)?['Z']:[];
      if (self.state==='RSI_JUMP_LANDING' && self.lineId===run.deck.lineId &&
          foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<0 && !self.canNotAttackTime)
        return ['Z'];
      if (self.state==='RSI_JUMP_COMBO_Z') return self.vy> -350?['DOWN']:[];
      if (foe.worldStop<=0 || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
          self.facing!==run.dir || tick-run.start>10) return reset();
      if (tick===run.start) return ['UP'];
      if (self.state!=='RSI_JUMP_UP') return reset();
      return self.y-foe.y>=12?['DOWN','Z']:['DOWN'];
    }
    // A falling dash jump crossing RF's back can leave the fighters
    // almost coincident. Jump vertically, cut while rising and release
    // Down so the core can settle LK before a turning landing jab.
    if (run?.crossCut || !run && self.state==='RSI_WAIT' && !previous.length &&
        foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.worldStop>0 &&
        (foe.x-self.x)*self.facing<=-8 && Math.abs(foe.x-self.x)<=16) {
      const dx=foe.x-self.x,h=foe.y-self.y;
      const lock=foe.sourceStopQueues?.world?.at(-1);
      const stop=lock?.sourceId===self.id?Math.min(lock.remaining,foe.worldStop):0;
      const clear=self.hp>0 && foe.hp>0 && !self.worldStop && !self.hitStop && !self.inputLock &&
        self.skillId==null && !self.buffControls?.inputBlock && !self.buffControls?.attackBlock &&
        !foe.invincible && !foe.superArmor && !(foe.forceInvincible>0) && !foe.knockdown?.activated &&
        !foe.manaBreak?.active && !foe.manaBreak?.pendingDown && foe.skillId==null &&
        foe.wayOfSword?.state!==-2 && Math.abs(self.z-foe.z)<=25;
      if (run?.crossCut) {
        if (!clear || tick!==run.last+1 || foe.id!==run.id || tick-run.start>54 ||
            Math.abs(dx)>45 || foe.worldStop>0 && !(stop>0)) return reset();
        run.last=tick;
        if (self.state==='RSI_JUMP_UP' && stop>0 && !run.cut && tick-run.start<=7) {
          if (h>60) return ['DOWN'];
          run.cut=true;
          return ['DOWN','X'];
        }
        if (!run.cut || !(stop>0) && !foe.state.startsWith('RSI_DAMAGE_')) return reset();
        if (self.state==='RSI_JUMP_COMBO_X') return [];
        const jab=self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId===run.floor &&
          !stop && h>=0 && h<=155 && self.canNotAttackTime<=0 && !previous.includes('Z');
        reset();
        return jab?[dx>0?'RIGHT':'LEFT','Z']:null;
      }
      if (clear && stop>=24/60 && self.grounded && self.lineId!=null && map?.lines &&
          self.awakening?.remaining>0 && self.core?.level>=2 && !self.canNotJumpTime &&
          !self.buffControls?.jumpBlock && !self.canNotAttackTime &&
          !foe.grounded && foe.lastTouchLineId===self.lineId && foe.facing===-self.facing &&
          foe.vx*self.facing<0 && foe.vy<0 && h>=155 && h<=171) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=8 &&
            surfaceBelow(map,foe.x,self.y+285,foe.z,25)===floor) {
          run={crossCut:true,id:foe.id,start:tick,last:tick,floor:self.lineId};
          return ['UP'];
        }
      }
    }
    // Once the jab sends LK downstairs, his first legal skill can
    // reverse the chase direction. Finish the jump to the original
    // shelf independently of his new facing, armor or horizontal path.
    if (run?.redDrop && run.climb) {
      if (foe.id!==run.id || tick!==run.last+1 || tick-run.climb>46 || self.grounded ||
          !self.hp || !foe.hp || self.hitStop || self.worldStop || self.inputLock ||
          self.buffControls?.inputBlock || self.skillId!=null ||
          (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN') ||
          foe.y>self.y-100 && self.vy<0) return reset();
      run.last=tick;
      return (run.climbX-self.x)*run.dir< -60?[run.dir>0?'LEFT':'RIGHT']:[];
    }
    if (run?.crossRage) {
      if (foe.id!==run.id || tick!==run.last+1 || tick-run.start>130 || !self.hp || !foe.hp ||
          self.worldStop || self.inputLock || self.skillId!=null || self.buffControls?.jumpBlock ||
          self.buffControls?.dashBlock || self.buffControls?.inputBlock) return reset();
      run.last=tick;
      const forward=run.dir>0?'RIGHT':'LEFT';
      if (self.state==='RSI_DASH' && self.lineId===run.crossRage.lineId &&
          !self.canNotJumpTime && !previous.includes('UP')) {
        // A second hop keeps the pursuing knight from catching the turn.
        // Only carry it across a continuously joined landing.
        const next=joinedFloor(map,run.crossRage,run.dir);
        const end=next && joinedFloor(map,next,run.dir);
        if (end && (end[run.dir>0?'end':'start'][0]-self.x)*run.dir>520)
          return [forward,'UP'];
      }
      if (self.state==='RSI_DASH_JUMP' || self.grounded && self.lineId===run.crossRage.lineId)
        return [forward];
      if (!self.grounded || self.lineId!==run.deck.lineId) return reset();
      if (self.state==='RSI_COMBO_X' && foe.worldStop>0) return [];
      if (foe.state!=='RSI_DAMAGE_BIG_BACK') return reset();
      if (self.state==='RSI_DASH') return [forward,'UP'];
      return [forward];
    }
    if (run?.returning) {
      if (foe.id!==run.id || tick!==run.last+1 || tick-run.returning>55 || !self.hp || !foe.hp ||
          self.worldStop || self.inputLock || self.buffControls?.inputBlock) return reset();
      run.last=tick;
      if (self.state==='RSI_SHADOW_STEP_X_UPGRADE') return [];
      // Leave the damage field to finish. Jump to the next shelf
      // instead of jabbing a grounded knight inside counter range.
      const upper=surfaceBelow(map,self.x,self.y+270,self.z,25);
      const climb=self.state==='RSI_WAIT' && self.grounded && self.lineId===run.deck.lineId &&
        foe.wayOfSword?.state===-2 && foe.lineId===self.lineId &&
        foe.state.startsWith('RSI_DAMAGE_') && !self.canNotJumpTime &&
        !self.buffControls?.jumpBlock && !previous.includes('UP') &&
        normalFloor(upper) && Math.abs(upper.start[1]-self.y-240)<10;
      reset();
      return climb ? ['UP'] : null;
    }
    // Suppress the optional Shadow Step slash while passing through
    // Destruction. It would spend the escape on a counterable hit.
    if (run?.step) {
      if (foe.id!==run.id || tick!==run.last+1 || tick-run.exit>78 ||
          self.state!=='RSI_SI_A_RF_SHADOW_STEP') return reset();
      run.last=tick;
      // When the jab knocked LK clear of the shelf, the return stroke
      // can still catch the falling body. Only turn on the lower lane
      // while both fighters are visibly past the edge.
      const behind=(self.x-foe.x)*run.dir;
      if (run.offEdge && self.skillId===24217 && self.facing===run.dir &&
          !self.grounded && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.attackBlock && !self.buffControls?.inputBlock &&
          !foe.grounded && !foe.superArmor && !foe.invincible && !foe.forceInvincible &&
          !foe.manaBreak?.pendingDown && !foe.manaBreak?.active && !foe.knockdown?.activated &&
          foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<0 && !previous.includes('X') &&
          self.animationTime>=.26 && self.animationTime<=.29 && behind>20 && behind<105 &&
          Math.abs(foe.y-self.y)<55 && Math.abs(self.z-foe.z)<25 &&
          surfaceBelow(map,foe.x,foe.y+35,foe.z,25)===run.retreat &&
          surfaceBelow(map,self.x,self.y+35,self.z,25)===run.retreat) {
        run.returning=tick;
        return ['X'];
      }
      return [];
    }
    // The extra launch stalls the target in the air. Let dash recovery
    // take us into jab range rather than crossing under the falling body.
    if (run?.brake || (!run && self.state==='RSI_DASH' && foe.hitStop>0 &&
        self.awakening?.remaining>0 && foe.professionId==='LK' && foe.vy>0)) {
      const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded || foe.worldStop>0 ||
          foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
          foe.manaBreak?.pendingDown || foe.hp<=0 || !self.grounded || self.hp<=0 ||
          self.lineId==null || self.lineId!==foe.lastTouchLineId || Math.abs(self.z-foe.z)>20 ||
          self.inputLock>0 || self.worldStop>0 || self.hitStop>0 || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.attackBlock) return reset();
      if (!run) {
        if (gap<255 || gap>285 || h<300 || h>335 || self.vx*dir<740 || self.vx*dir>830 ||
            foe.vy<650 || foe.vy>750 || foe.vx*dir<120 || foe.vx*dir>235 ||
            foe.hitStop*60<11 || foe.hitStop*60>15 || !map?.lines) return null;
        const deck=surfaceBelow(map,foe.x,self.y+30,foe.z,25);
        if (!normalFloor(deck) || deck.lineId!==self.lineId ||
            Math.abs(deck.start[1]-deck.end[1])>8 ||
            surfaceBelow(map,foe.x+dir*180,self.y+30,foe.z,25)!==deck) return null;
        run={brake:true,id:foe.id,dir,start:tick,last:tick};
        return [];
      }
      if (foe.id!==run.id || tick!==run.last+1 || tick-run.start>40 || dir!==run.dir ||
          gap<55 || gap>285 || h>410 || h<180 ||
          (self.state!=='RSI_DASH_END' && self.state!=='RSI_WAIT')) return reset();
      run.last=tick;
      if (self.state==='RSI_DASH_END' || foe.vy>=0 || h>285) return [];
      reset();
      return gap<=150 && !(self.canNotAttackTime>0) && !previous.includes('Z') ? ['Z'] : null;
    }
    if (!run && (self.state!=='RSI_WAIT' || !self.grounded || previous.length ||
        !self.awakening?.remaining || self.canNotJumpTime>0 || self.canNotAttackTime>0 ||
        !(foe.worldStop*60>=33))) return null;
    const impact=foe.skillId!=null && (!run || run.impact) ? frozenImpact(self,foe,map) : null;
    if (self.hp<=0 || foe.hp<=0 || self.worldStop>0 || self.hitStop>0 || self.inputLock>0 ||
        self.skillId!=null || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.inputBlock || self.knockdown?.activated || self.manaBreak?.active ||
        ((foe.skillId!=null || run?.impact) && !impact) || foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
        foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        Math.abs(self.z-foe.z)>25) return reset();
    const stopped=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    if (!run) {
      if (!stopped) return null;
      const finish=lipFinish(self,foe,map,dir,gap,foe.y-self.y);
      const plan=finish && drill?.() ? finish :
        impact ?? stepThrough(self,foe,map,dir,gap,foe.y-self.y) ?? route(self,foe,map,dir,gap);
      if (!plan) return null;
      if (plan.settle) return [dir>0?'RIGHT':'LEFT'];
      run={...plan,dir,id:foe.id,start:tick,last:tick-1};
    }
    const age=tick-run.start;
    if (run.id!==foe.id || tick!==run.last+1 || dir!==run.dir) return reset();
    if (run.exit!=null) {
      const away=dir>0?'LEFT':'RIGHT';
      if (run.leave) {
        if (foe.professionId==='GM' ? !hasEndurance(foe) : foe.wayOfSword?.state!==-2) return reset();
        // A short jump leaves RF inside the knight's screen stop.
        // Use the lower runway until a second landing opens a turn.
        if (run.longExit) {
          if (tick-run.leave>100 || gap>=1400 || self.grounded &&
              self.lineId!==run.deck.lineId && self.lineId!==run.longExit.lineId) return reset();
          if (self.lineId===run.longExit.lineId &&
              (self.x-(dir>0 ? run.longExit.start : run.longExit.end)[0])*dir<735) return reset();
        } else if (run.walkJump) {
          if (tick-run.leave>75 || gap>1120 || self.grounded && self.lineId!==run.deck.lineId)
            return reset();
          // Only take the next jump if it reaches a side shelf.
          if (self.state==='RSI_DASH' && tick-run.leave>16) {
            const landing=d=>surfaceBelow(map,self.x-dir*d,self.y+300,self.z,25);
            const shelf=landing(500);
            if (!normalFloor(shelf) || landing(540)!==shelf || Math.abs(shelf.start[1]-self.y-240)>10)
              return reset();
          }
        } else if (run.carry) {
          if (tick-run.leave>36 || gap>825) return reset();
        } else if (tick-run.leave>16 || gap>475) return reset();
        run.last=tick;
        if (self.state==='RSI_WAIT' && tick-run.leave<=3) return [away];
        if (self.state==='RSI_WALK') return previous.includes(away)?[]:[away];
        if (self.state==='RSI_DASH' && !self.canNotJumpTime) return [away,'UP'];
        if (self.state==='RSI_DASH_JUMP') return [away];
        return reset();
      }
      if (tick-run.exit>(run.double?60:38) || !self.grounded || self.lineId!==run.deck.lineId ||
          foe.wayOfSword?.state!==-2 || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
      run.last=tick;
      if (run.redDrop && run.double) {
        // Keep the second jab above the retreating body. LK is falling
        // beyond the shelf now. Leave before he can answer on the floor.
        if (self.state==='RSI_COMBO_Z') return previous.includes('Z')?[]:['Z'];
        if (self.state==='RSI_COMBO_ZZ') {
          if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
              e.amount>0 && !e.guarded && !e.countered)) run.lift=tick;
          return [];
        }
        if (run.lift && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
            (self.state==='RSI_WAIT' || self.state==='RSI_WALK')) {
          if (self.facing===dir) return [away];
          const lip=(dir>0?run.redDrop.end:run.redDrop.start)[0];
          run.climb=tick;
          run.climbX=lip-dir*145;
          return [away,'UP'];
        }
        return reset();
      }
      if (self.state==='RSI_COMBO_Z') {
        if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.guarded && !e.countered)) {
          if (run.redDrop && !foe.grounded && foe.vy<0 && gap<=270 && foe.y>self.y+65) {
            run.double=true;
            return ['Z'];
          }
          const step=!run.carry && surfaceBelow(map,self.x-dir*440,self.y+30,self.z,25)!==run.deck && escape();
          if (step) {
            run.step=true;
            return [step];
          }
        }
        return [];
      }
      const behind=surfaceBelow(map,self.x-dir*440,self.y+30,self.z,25);
      if (self.state==='RSI_WAIT' && !self.canNotJumpTime &&
          (behind===run.deck || (run.retreat && behind===run.retreat))) {
        if (behind!==run.deck && self.mp<self.manaBreak?.minimumCharge &&
            foe.mp>=foe.manaBreak?.minimumCharge+50 &&
            Math.abs(behind.start[1]-behind.end[1])<10 &&
            clearDropDeck(map,run.deck,-dir,1700,25)===behind) run.longExit=behind;
        run.leave=tick;
        return [away];
      }
      return reset();
    }
    if (age>(run.carry?104:56)) return reset();
    run.last=tick;
    // The landing hit pauses the knight as Raven finishes the dive.
    // Cancel with a single direction, then meet the fall with one jab
    // before Destruction becomes available on the upper floor.
    if (run.carry && run.hit && self.state!=='RSI_DASH_JUMP_COMBO_Z') {
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded || self.buffControls?.attackBlock ||
          self.facing!==dir) return reset();
      if (!self.grounded) return self.state==='RSI_OVER_TAKER_DASH_JUMP_COMBO_ZX'?[]:reset();
      if (self.lineId!==run.deck.lineId || gap>250) return reset();
      const forward=dir>0?'RIGHT':'LEFT';
      if (self.state==='RSI_OVER_TAKER_DASH_JUMP_COMBO_ZX_LANDING') {
        run.landed??=tick;
        if (tick-run.landed<2 || foe.hitStop>2/60) return [];
        run.walkFrom=self.x;
        return [forward];
      }
      if (run.walkFrom==null || !['RSI_WALK','RSI_WAIT'].includes(self.state)) return reset();
      if (self.state==='RSI_WALK' && (self.x-run.walkFrom)*dir<90 && foe.vy>0)
        return [forward];
      if (foe.vy> -390) return [];
      if (self.canNotAttackTime>0 || previous.includes('Z') || gap>185 || foe.y-self.y<120) return reset();
      run.retreat=run.base;
      run.exit=tick;
      return ['Z'];
    }
    if (run.climb) {
      if (self.buffControls?.attackBlock) return reset();
      const forward=dir>0?'RIGHT':'LEFT';
      if (self.state==='RSI_JUMP_COMBO_Z') {
        // Land early enough to jab before LK can roll on landing.
        if (run.lipTurn) return self.vy<0 && age>=40 ? ['DOWN'] : [forward];
        return [forward];
      }
      if (self.grounded && self.state==='RSI_JUMP_LANDING') {
        const jab=self.lineId===run.upper.lineId && gap<=225 && !self.canNotAttackTime &&
          self.facing===dir && foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded;
        reset();
        return jab?['Z']:null;
      }
      if (!stopped || foe.state!=='RSI_JUMP_UP' || foe.worldStop*60<10) return reset();
      if (age<3) return age===1?[]:[forward];
      if (run.jump==null && self.state==='RSI_DASH') {
        if (!run.lipTurn && gap>435) return [forward];
        run.jump=tick;
        return [forward,'UP'];
      }
      const air=tick-run.jump;
      const turn=run.lipTurn?(air===10 && gap<=258?10:11):5,slash=run.lipTurn?13:8;
      if (self.state==='RSI_DASH_JUMP' && air<=turn)
        return air===turn?[dir>0?'LEFT':'RIGHT']:[forward];
      if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) || air>slash) return reset();
      return air===slash && !self.canNotAttackTime ? [forward,'Z'] : [forward];
    }
    if (run.ledge) {
      const forward=dir>0?'RIGHT':'LEFT';
      if (self.buffControls?.attackBlock) return reset();
      if (!age) return ['UP'];
      if (self.state==='RSI_JUMP_UP' && stopped && age<=10) {
        if (age<2) return [];
        return age===10 && !self.canNotAttackTime?['DOWN','X']:['DOWN'];
      }
      // Carry X only until the lower landing is secure.
      if (self.state==='RSI_JUMP_COMBO_X' && !self.grounded &&
          (stopped || foe.state==='RSI_DAMAGE_AIR_DOWN'))
        return self.lastTouchLineId===run.ledge.lineId?[forward,'DOWN']:['DOWN'];
      const jab=self.state==='RSI_JUMP_LANDING' && self.lineId===run.deck.lineId &&
        gap<=155 && foe.state==='RSI_DAMAGE_AIR_DOWN' && !self.canNotAttackTime;
      reset();
      return jab?[forward,'Z']:null;
    }
    if (run.crossRage) return [dir>0?'RIGHT':'LEFT','X'];
    if (run.stepThrough) {
      const forward=dir>0?'RIGHT':'LEFT';
      if (run.dropped==null) {
        if (!stopped || !self.grounded || foe.worldStop*60<14 || self.buffControls?.attackBlock)
          return reset();
        if (run.redDrop?age<4 || gap>305:gap>(run.spike?255:175) || !age) return [forward];
        if (self.state!=='RSI_WALK' || self.facing!==dir ||
            surfaceBelow(map,self.x,self.y,self.z,25)!==run.deck) return reset();
        run.dropped=tick;
        return ['DOWN',forward];
      }
      if (tick===run.dropped+1) {
        if (!stopped || self.state!=='RSI_JUMP_DOWN' || self.canNotAttackTime) return reset();
        return run.redDrop?[forward,'DOWN','X']:run.spike?[forward,'X']:['DOWN',forward,'Z'];
      }
      if (self.state===(run.spike?'RSI_JUMP_COMBO_X':'RSI_JUMP_COMBO_Z') && !self.grounded &&
          (stopped || foe.state.startsWith('RSI_DAMAGE_'))) return run.spike && !run.redDrop?[forward]:['DOWN'];
      // A jab on the landing frame keeps the confirm free even with
      // enough MP to cancel into Drill. A whiff must not commit RF.
      const confirm=self.grounded && self.lineId===run.deck.lineId &&
        self.facing===dir && (run.spike ? gap<=(run.redDrop?280:240) && foe.state==='RSI_DAMAGE_AIR_DOWN' && foe.y-self.y<=285 :
          gap<=160 && Math.abs(foe.y-self.y)<95) &&
        !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        foe.state.startsWith('RSI_DAMAGE_') && !previous.includes('Z');
      if (run.redDrop && confirm) {
        // Jab as soon as the knockback will carry LK off the lip.
        // One or two ticks of falling can keep ZZ above Destruction.
        run.landed??=tick;
        const lip=(dir>0?run.deck.end:run.deck.start)[0];
        if (tick-run.landed<2 && foe.vy<0 && gap<=270 && (lip-foe.x)*dir>48) return [];
        run.exit=tick;
      }
      else reset();
      return confirm?['Z']:null;
    }
    if (run.dashX) {
      // Both hits leave time for a jab on the same support. Do not
      // spend a skill to cancel the tail of dash X during this stagger.
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_DASH_COMBO_X')) run.strikes++;
      if (run.strikes ? !foe.state.startsWith('RSI_DAMAGE_') : !stopped) return reset();
      if (self.state==='RSI_DASH_COMBO_X') return [];
      const jab=run.strikes>=2 && self.state==='RSI_WAIT' && self.grounded && foe.grounded &&
        self.lineId!=null && self.lineId===foe.lineId && self.facing===dir && gap<=185 &&
        Math.abs(foe.y-self.y)<70 && !self.buffControls?.attackBlock && !self.canNotAttackTime;
      reset();
      return jab?['Z']:null;
    }
    if (run.dashKey) {
      if (!stopped || !foe.grounded || foe.lineId!==run.deck.lineId || !self.grounded ||
          self.buffControls?.attackBlock || self.canNotAttackTime>0 || foe.worldStop*60<14)
        return reset();
      const forward=dir>0?'RIGHT':'LEFT';
      if (age<3) return age===1?[]:[forward];
      if (self.state!=='RSI_DASH' || self.facing!==dir) return reset();
      if (gap>run.reach || run.impact && age===3) return [forward];
      const key=run.dashKey;
      if (key==='X') { run.dashX=true; run.strikes=0; }
      else reset();
      return [key];
    }
    if (run.walkJump) {
      const forward=dir>0?'RIGHT':'LEFT';
      if (age>36 || self.facing!==dir || self.buffControls?.attackBlock) return reset();
      if (age<4) {
        if (!stopped || !['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(foe.state) || foe.worldStop*60<25) return reset();
        if (age<2) return [forward];
        if (age===2) return self.state==='RSI_WALK' && !self.canNotJumpTime ? [forward,'UP'] : reset();
        return self.state==='RSI_JUMP_UP' && !self.canNotAttackTime ? [forward,'DOWN','Z'] : reset();
      }
      // Aura damage alone does not hold the target.
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' && !stopped) return reset();
      if (!self.grounded) return self.state==='RSI_JUMP_COMBO_Z' ? (run.brakeOnSlash?['DOWN']:[forward,'DOWN']) : reset();
      if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==run.deck.lineId ||
          foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded || gap>290 || self.canNotAttackTime>0)
        return reset();
      run.exit=tick;
      return ['Z'];
    }
    if (run.drop) {
      if (!age) return ['DOWN'];
      if (age===1) return stopped && self.state==='RSI_JUMP_DOWN' ? ['DOWN','Z'] : reset();
      if (age>43 || (age>8 || !stopped) && foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
      if (!self.grounded) return [];
      if (self.lineId!==run.deck.lineId || gap>250 || foe.grounded ||
          foe.vy>=0 || self.canNotAttackTime>0) return reset();
      if (foe.y-self.y>330) return [dir>0?'RIGHT':'LEFT'];
      run.exit=tick;
      return ['Z'];
    }
    if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) run.hit=true;
    const waiting=run.standing ? foe.grounded && foe.lineId===run.deck.lineId : jumps.has(foe.state);
    if (run.hit ? !foe.state.startsWith('RSI_DAMAGE_') : !stopped || !waiting) return reset();
    const forward=dir>0?'RIGHT':'LEFT';
    if (age<3) return age===1?[]:[forward];
    if (self.facing!==dir) return reset();
    if (self.state==='RSI_DASH' && run.jump==null && self.canNotJumpTime<=0) {
      if (foe.worldStop*60<16) return reset();
      if (gap>(run.reach??400) || (run.retreat &&
          surfaceBelow(map,self.x+dir*300,self.y+275,self.z,25)!==run.deck)) return [forward];
      run.jump=tick;
      if (run.falling) return [forward,'DOWN'];
      return [forward,'UP'];
    }
    if (self.state==='RSI_DASH_JUMP' && run.jump!=null && !run.hit) {
      if (run.falling) {
        if (self.y-foe.y>92 || gap>105) return [forward,'DOWN'];
        if (self.canNotAttackTime>0 || previous.includes('Z') || foe.worldStop*60<6) return reset();
        return [forward,'Z'];
      }
      const air=tick-run.jump;
      const hold=run.shelf || air<run.down?[forward]:run.lowLip && gap<=80?['DOWN']:[forward,'DOWN'];
      if (run.standing ? self.y-foe.y<30 || gap>375 :
          run.shelf && !run.slash ? foe.y-self.y>48 || gap>160 : air<run.slash) return hold;
      if (self.canNotAttackTime>0 || previous.includes('Z') || foe.worldStop*60<5) return reset();
      if (run.crossX) {
        if (foe.worldStop*60<12 || self.buffControls?.attackBlock || previous.includes('X') ||
            hasEndurance(foe) || gap>225 || gap<185 || !self.downForce) return reset();
        reset();
        return ['DOWN','X'];
      }
      return [...hold,'Z'];
    }
    if (self.state==='RSI_DASH_JUMP_COMBO_Z') {
      if (run.carry && run.hit && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
          !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL') return [forward,'X'];
      if (run.shelf) return [];
      return run.under && !run.hit?[forward,'DOWN']:['DOWN'];
    }
    // A high bounce over the foot of a slope can take the target
    // above ZZ. Let the first jab meet the apex instead of relaunching
    // them on the way up. Keep the wait inside the confirmed stagger.
    // A crest landing can leave the fighters on adjacent lines. Keep
    // the jab only for a close stagger or an airborne target falling into it.
    const onCrest=run.crest && self.lineId===run.crest.lineId &&
      (foe.lineId===run.deck.lineId && Math.abs(self.y-foe.y)<85 ||
        !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<0 && foe.y-self.y<=225);
    const falling=run.crest && !foe.grounded && foe.vy<0;
    const landing=run.hit && self.grounded && (self.lineId===run.deck.lineId || onCrest) &&
      gap<=(falling?365:run.standing?335:290) && !previous.includes('Z');
    if (landing && run.slope && foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy>100) {
      run.landed??=tick;
      if (tick-run.landed<10) return [];
    }
    // Strong Iron Body can arm on the air slash. Keep moving
    // out of jab range while it can still counter the next hit.
    if (landing && run.retreat && hasEndurance(foe)) {
      run.exit=run.leave=tick;
      if (clearDropDeck(map,run.deck,-dir,1700,25)===run.retreat) run.longExit=run.retreat;
      return [dir>0?'LEFT':'RIGHT'];
    }
    const jab=landing && self.canNotAttackTime<=0 && (self.state==='RSI_DASH_JUMP_LANDING' ||
      run.landed!=null && self.state==='RSI_WAIT');
    if (jab && run.finish && !foe.grounded && foe.vy>0 && gap<=180 &&
        Math.abs(foe.y-self.y)<=92 && foe.wayOfSword?.state===-2 &&
        self.core?.level>=2 && self.core.phase==='idle') {
      const key=drill?.();
      if (key && !previous.includes(key)) {
        reset();
        return [key];
      }
    }
    // Take one airborne jab. A second one would hit grounded red LK.
    if (jab && foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
        !foe.grounded && !(foe.destructionRageRemaining>0) && foe.vy<0)
      run.exit=tick;
    else reset();
    return jab?['Z']:null;
  }
  return {keys,reset};
}

// A standing jab can turn on its first input. Roll retains its
// skill ID into recovery, so require the exposed end state and
// actual loss of protection before committing to a grounded hit.
export function frozenJabKeys(self,foe,map,previous) {
  const forward=self.facing>0?'RIGHT':'LEFT';
  const walking=self.state==='RSI_WALK' && previous.length===1 && previous[0]===forward;
  if (!self.grounded || self.lineId==null || !walking && (self.state!=='RSI_WAIT' || previous.length) ||
      !(self.awakening?.remaining>0) || self.skillId!=null || self.canNotAttackTime>0 ||
      self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.buffControls?.attackBlock || self.hp<=0 || foe.hp<=0 || foe.superArmor ||
      foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.active ||
      foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
      !(foe.worldStop>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      !map?.lines) return null;
  const gap=(foe.x-self.x)*self.facing,h=foe.y-self.y;
  if (lowMirrorJab(self,foe,map,previous)) return ['Z'];
  // The falling rival has just cleared the shelf above RF. A jump
  // strands RF upstairs. Standing X still reaches the lower body and
  // keeps both fighters on the same floor for the grounded link.
  if (!walking && foe.professionId==='RF' && foe.state==='RSI_JUMP_DOWN' &&
      !foe.grounded && foe.skillId==null && !foe.hitStop && foe.lastTouchLineId===self.lineId &&
      foe.facing===self.facing && foe.vx*self.facing>0 && foe.vy<0 &&
      gap>=12 && gap<=60 && h>=120 && h<=150 && Math.abs(foe.z-self.z)<15 &&
      Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=15/60) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    const shelf=surfaceBelow(map,self.x,self.y+380,self.z,20);
    if (normalFloor(deck) && normalFloor(shelf) && shelf!==deck &&
        Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(shelf.start[1]-shelf.end[1])<8 &&
        shelf.start[1]-self.y>=200 && (foe.x-(self.facing>0?shelf.end:shelf.start)[0])*self.facing>=0 &&
        [self.x,foe.x,foe.x+150*self.facing].every(x=>surfaceBelow(map,x,foe.y+20,self.z,20)===deck))
      return ['X'];
  }
  // At the trailing lip, jump X can drop the knight to the lower deck.
  // The standing X faces back and holds him on this deck for Z.
  if (!walking && foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' &&
      !foe.grounded && foe.skillId==null && !foe.hitStop && foe.lastTouchLineId===self.lineId &&
      foe.facing===-self.facing && foe.vx*foe.facing>0 && foe.vy< -1050 &&
      foe.wayOfSword?.state!==-2 && gap>=-95 && gap<=-40 && h>=90 && h<=150 &&
      Math.abs(foe.z-self.z)<15 && Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=28/60) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    const dir=foe.facing;
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8 &&
        Math.abs(deck.end[2]-deck.start[2])<20 &&
        (dir>0?deck.nextLine:deck.beforeLine)<0 &&
        [self.x,foe.x].every(x=>surfaceBelow(map,x,foe.y+20,self.z,20)===deck)) {
      const room=((dir>0?deck.end:deck.start)[0]-foe.x)*dir;
      if (room>=0 && room<=45) return [dir>0?'RIGHT':'LEFT','X'];
    }
  }
  // On a diagonal platform, the depth difference can be large even
  // at point blank. Check both feet against the same surface. Only
  // turn into the lip for a low-health GM without armor resources.
  if (!walking && foe.professionId==='GM' && !foe.grounded && foe.skillId==null &&
      foe.lastTouchLineId===self.lineId && !hasEndurance(foe) && foe.mp<50 &&
      foe.hp<=foe.hpMax*.12 && foe.wayOfSword?.state!==-2 &&
      Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=27/60 &&
      h>=70 && h<=120 && foe.facing===-self.facing && foe.vx*self.facing<0) {
    const deck=map.lines.find(line=>line.lineId===self.lineId);
    const distance=Math.hypot(foe.x-self.x,foe.z-self.z);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
        [self,foe].every(a=>surfaceBelow(map,a.x,foe.y+20,a.z,18)===deck)) {
      const rear=foe.state==='RSI_JUMP_UP' && foe.vy>0 && gap<0 && distance>=45 && distance<=95;
      const drop=foe.state==='RSI_JUMP_DOWN' && foe.vy< -900 && gap>=150 && distance<=215;
      const edge=deck[foe.facing>0?'end':'start'];
      if (rear && Math.abs(edge[0]-foe.x)>=25) return [foe.facing>0?'RIGHT':'LEFT','Z'];
      if (drop && Math.abs(self.z-foe.z)<15 &&
          surfaceBelow(map,foe.x+self.facing*150,foe.y+20,foe.z,25)===deck) return ['Z'];
    }
  }
  if (Math.abs(foe.z-self.z)>15) return null;
  // When the falling fighter has almost reached the deck and is
  // drifting away slowly, a moving jab reaches before Weapon Crash.
  // Keep enough runway beyond her feet for ZZ to stay on this floor.
  if (walking && foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_JUMP_DOWN' &&
      foe.skillId==null && foe.lastTouchLineId===self.lineId && foe.facing===self.facing &&
      Math.abs(foe.vx)<65 && foe.vy< -1050 && h>=45 && h<=100 && gap>=220 && gap<=265 &&
      !hasEndurance(foe) && !(foe.sourceElesisBreakCharge>=1350) &&
      Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=9/60) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
        Math.abs(deck.start[2]-deck.end[2])<18 &&
        [self.x,foe.x,foe.x+self.facing*105].every(x=>surfaceBelow(map,x,foe.y+20,self.z,25)===deck))
      return ['Z'];
  }
  // Preserve Weapon Crash when it can connect before the thaw. Otherwise
  // a rising GM still below the one-way floor will drop out of ZZ
  // if the blade connects early. Time the five-tick startup so her
  // feet reach the shelf while the first hit is still active.
  if (foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_JUMP_UP' &&
      foe.skillId==null && foe.lastTouchLineId!==self.lineId && foe.facing===-self.facing &&
      Math.abs(foe.vx)<60 && foe.vy>=950 && foe.vy<=1150 && h>=-40 && h<=-26 &&
      gap>=120 && gap<=450 && foe.wayOfSword?.state!==-2 && !foe.buffs?.some(b=>b.templateId===238)) {
    const left=Math.round(Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)*60);
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    const base=surfaceBelow(map,foe.x,self.y-60,foe.z,25);
    if (self.cooldowns?.[24204]>left/60 && left>=3 && gap<=205+8*left && gap>=80+7*left &&
        normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
        normalFloor(base) && base.lineId===foe.lastTouchLineId &&
        [self.x,foe.x,foe.x+self.facing*35].every(x=>surfaceBelow(map,x,self.y+20,self.z,25)===deck))
      return left<=4?['Z']:[forward];
  }
  // Rising, incoming targets below the first slash can be caught on
  // the ground. Turn and jab together to avoid jumping past a rear catch.
  const rearRise=foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' && !foe.core?.parrying &&
    gap>=-145 && gap<=-90 && h>=85 && h<=135;
  const lowDash=foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' &&
    foe.wayOfSword?.state!==-2 && gap>=210 && gap<=265 && h>=25 && h<=95 &&
    foe.vx*self.facing< -900;
  // A knight jumping away behind Raven can still be ankle-high at
  // release. Turn with Z before jumping over the frozen target.
  const retreat=foe.professionId==='LK' && foe.state==='RSI_JUMP_UP' &&
    foe.wayOfSword?.state!==-2 && foe.facing===-self.facing && foe.vx*foe.facing>0 &&
    gap>=-190 && gap<=-100 && h>=15 && h<=90;
  const incoming=(rearRise || lowDash) && foe.vx*(foe.x-self.x)<0 &&
    foe.facing===-Math.sign(foe.x-self.x);
  if (!walking && !foe.grounded && foe.skillId==null && foe.lastTouchLineId===self.lineId &&
      (incoming || retreat) && foe.vy>0 &&
      Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=27/60) {
    const deck=map.lines.find(line=>line.lineId===self.lineId);
    const dir=Math.sign(foe.x-self.x);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
        [self.x,(self.x+foe.x)/2,foe.x,foe.x+dir*100].every(x=>
          surfaceBelow(map,x,foe.y+20,self.z,25)===deck))
      return dir===self.facing?['Z']:[dir>0?'RIGHT':'LEFT','Z'];
  }
  // A low jumper frozen over the lip is within walking distance of Z.
  // Leave room for a second strike before Shadow Step can escape on
  // thaw. Swinging from full reach can let the launcher leave the deck.
  if (foe.professionId==='RF' && !foe.grounded && foe.state==='RSI_JUMP_UP' &&
      foe.skillId==null && !foe.core?.parrying && foe.lastTouchLineId===self.lineId && foe.facing===-self.facing &&
      foe.vx*self.facing<0 && foe.vy>0 && h>=70 && h<=115 && gap>=200 &&
      gap<=(walking?380:360) && Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)*60>=
        (walking?22:24)+Math.ceil(Math.max(0,gap-240)/8)) {
    const deck=map.lines.find(line=>line.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<=8 &&
        Math.abs(deck.start[2]-deck.end[2])<=20 &&
        [self.x,(self.x+foe.x)/2,foe.x].every(x=>surfaceBelow(map,x,foe.y+20,self.z,25)===deck)) {
      const room=((self.facing>0?deck.end:deck.start)[0]-foe.x)*self.facing;
      if (room>=10 && room<=95) return gap<=240?['Z']:[forward];
    }
  }
  // A repeated jump slash would normally call for Shadow Step.
  // With enough of RF's own stop left, jab before the slash resumes.
  if (!walking && !foe.grounded && foe.professionId==='LK' && foe.state==='RSI_JUMP_COMBO_Z' &&
      foe.skillId==null && foe.lastTouchLineId===self.lineId && foe.facing===-self.facing &&
      foe.vx*self.facing<0 && foe.vy>0 && foe.wayOfSword?.state!==-2 &&
      h>=25 && h<=80 && gap>=45 && gap<=125 &&
      Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=12/60) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
        [self.x,foe.x,foe.x+self.facing*20].every(x=>surfaceBelow(map,x,foe.y+20,self.z,25)===floor))
      return ['Z'];
  }
  // A drop through a shelf retains its old line until landing. Once
  // the lower floor is under both fighters, jumping can carry RF onto
  // the empty shelf. At close range avoid sliding under a high body
  // before the second hit. The tip can take a higher drop.
  if (!foe.grounded && foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
      foe.skillId==null && foe.lineId!=null && foe.lineId!==self.lineId &&
      foe.lastTouchLineId===self.lineId && gap>0 && gap<=190 && h>0 &&
      h<=(gap<125?145:185) && foe.worldStop>=10/60 &&
      !foe.buffs?.some(b=>b.templateId===238) &&
      !(foe.wayOfSword?.state===-2 && foe.sourceElesisBreakCharge>=2000)) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const shelf=map.lines.find(l=>l.lineId===foe.lineId);
    if (normalFloor(shelf) && Math.min(shelf.start[1],shelf.end[1])>foe.y && normalFloor(floor) &&
        Math.abs(floor.start[1]-floor.end[1])<=5 &&
        [self.x,foe.x,foe.x+self.facing*70].every(x=>surfaceBelow(map,x,foe.y+20,self.z,25)===floor))
      return ['Z'];
  }
  // A low incoming dash can be walked into jab range. A late dash
  // slash drifting down in front is already in range. Jumping at
  // either can carry RF over LK before the stop ends.
  const lateSlash=foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP_COMBO_Z' &&
    Math.abs(foe.vx)<100 && foe.facing===self.facing && foe.wayOfSword?.state!==-2 &&
    gap>=115 && gap<=215;
  if (!foe.grounded && foe.skillId==null && foe.lastTouchLineId===self.lineId &&
      h>=100 && h<=155 && foe.vy<0 &&
      Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)*60>=10+Math.ceil(Math.max(0,gap-225)/8) &&
      (lateSlash || gap>=195 && gap<=(walking?410:390) &&
        (foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.vx*self.facing< -900 &&
          foe.facing===-self.facing ||
         foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vx*self.facing>0 &&
          foe.facing===self.facing && !foe.buffs?.some(b=>b.templateId===238)))) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
        [self.x,foe.x,foe.x+self.facing*70].every(x=>surfaceBelow(map,x,foe.y+25,self.z,25)===floor))
      return gap<=225?['Z']:[forward];
  }
  // Both fighters are on a short approach to a ledge. A low incoming
  // dash jump is already inside the standing blade, even if the other
  // side of the ledge is too short for the usual chase after a spike.
  if (!walking && foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_DASH_JUMP' &&
      foe.skillId==null && foe.lastTouchLineId===self.lineId && foe.facing===-self.facing &&
      foe.vx*self.facing< -900 && foe.vy>0 && gap>=210 && gap<=265 && h>=15 && h<=100 &&
      foe.worldStop>=27/60 && !foe.buffs?.some(b=>b.templateId===238) &&
      !(foe.wayOfSword?.state===-2 && foe.sourceElesisBreakCharge>=2000)) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<=5 &&
        [self.x,(self.x+foe.x)/2,foe.x,foe.x+self.facing*25].every(x=>
          surfaceBelow(map,x,foe.y+20,self.z,25)===deck)) return ['Z'];
  }
  // A jump toward an incoming dash can land above GM. Stay below
  // the shelf, including across one connected floor, and walk until
  // the standing slash can reach before the stop ends.
  if (foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_DASH_JUMP' &&
      foe.skillId==null && foe.facing===-self.facing && foe.vx*self.facing<0 && foe.vy<0 &&
      foe.wayOfSword?.state!==-2 && !foe.buffs?.some(b=>b.templateId===238) &&
      h>=20 && h<=75 && gap>=165 && gap<=(walking?430:410) &&
      foe.worldStop*60>=(walking?11:14)+Math.ceil(Math.max(0,gap-230)/8)) {
    const start=map.lines.find(l=>l.lineId===self.lineId);
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const shelf=surfaceBelow(map,foe.x,self.y+280,foe.z,25);
    if (normalFloor(start) && normalFloor(deck) && deck.lineId===foe.lastTouchLineId &&
        (deck===start || joinedFloor(map,start,self.facing)===deck) &&
        Math.abs(deck.start[1]-self.y)<8 && Math.abs(deck.end[1]-self.y)<8 &&
        normalFloor(shelf) && shelf!==deck &&
        surfaceBelow(map,foe.x+self.facing*180,foe.y+20,foe.z,25)===deck)
      return gap<=230?['Z']:[forward];
  }
  if (walking || foe.worldStop*60<27) return null;
  const roll=foe.professionId==='LK' && foe.grounded && foe.lineId===self.lineId &&
    foe.skillId===21217 && foe.state==='ESSI_SI_A_ES_ROLLING_END' && foe.wayOfSword?.state!==-2 &&
    Math.abs(h)<8 && Math.abs(gap)>=80 && Math.abs(gap)<=165;
  // A shallow fall away from RF leaves GM within the jab's reach.
  const fall=foe.professionId==='GM' && !foe.grounded && foe.state==='RSI_JUMP_DOWN' &&
    foe.lastTouchLineId===self.lineId && foe.facing===self.facing && foe.vx*self.facing>0 &&
    foe.vy<0 && foe.skillId==null && gap>=190 && gap<=260 && h>=25 && h<=80;
  if (!roll && !fall) return null;
  const side=Math.sign(foe.x-self.x);
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>=8 ||
      ![0,180].every(d=>surfaceBelow(map,foe.x+d*side,foe.y+20,foe.z,25)===floor)) return null;
  return side===self.facing?['Z']:[side>0?'RIGHT':'LEFT','Z'];
}
