import {breakCounterThreat,verticalEscapeKeys} from './sparring-break-standup.mjs';
import {createLkPaidEdgeHop} from './lk-sparring-paid-edge-hop.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling,STANDUP_INPUT_STATES} from './standup-policy.mjs';

const dash = 'RSI_DASH';
const dashJump = 'RSI_DASH_JUMP';
const xCrash = 24010;
const chargedBolt = 24032;
const directionKey = sign => sign > 0 ? 'RIGHT' : 'LEFT';
const flat = line => normalFloor(line) && line.end[0] > line.start[0] &&
  Math.abs(line.end[1]-line.start[1]) <= 8 && Math.abs(line.end[2]-line.start[2]) <= 25;
const room = (self, floor, sign) => ((sign > 0 ? floor.end[0] : floor.start[0])-self.x)*sign;

// A pinned Raven can roll back through a braking LK and start X Crash on
// the first free frame. The lower shelf only has to support the drop and
// slide if both ends of the upper shelf have matching lower support.
function shortDrop(self,opponent,map,sign) {
  if (self.state!=='RSI_DASH_END' || self.animationTime>.035 || self.facing!==sign ||
      self.lineId==null || self.lineId!==opponent.lineId || !self.grounded || !opponent.grounded ||
      !STANDUP_INPUT_STATES.has(opponent.state) || opponent.facing!==-sign ||
      !(opponent.awakening?.remaining>0) || !(opponent.mp>=80) || opponent.cooldowns?.[xCrash]>0 ||
      !opponent.loadout?.some(slot=>slot?.skillId===xCrash)) return null;
  const upper=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!flat(upper) || room(opponent,upper,-sign)>100 || room(self,upper,sign)<500 ||
      upper.end[0]-upper.start[0]>1050 || verticalEscapeKeys(self,upper,map)?.[0]!=='DOWN') return null;
  return map.lines.find(line=>flat(line) && line.start[0]<=upper.start[0] && line.end[0]>=upper.end[0] &&
    self.y-line.start[1]>=220 && self.y-line.start[1]<=250 &&
    Math.abs(self.z-line.start[2])<=25 && Math.abs(self.z-line.end[2])<=25);
}

function lowerRunway(self,opponent,map,sign) {
  if (!self.grounded || !opponent.grounded || !STANDUP_INPUT_STATES.has(opponent.state) ||
      breakCounterThreat(opponent)!=='awakening') return null;
  const upper=map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!flat(upper)) return null;
  const landing=self.state==='RSI_JUMP_LANDING';
  if (!landing && (self.lineId!==upper.lineId || self.facing!==sign || self.animationTime>.035 ||
      verticalEscapeKeys(self,upper,map)?.[0]!=='DOWN')) return null;
  return map.lines.find(line=>flat(line) && (!landing || line.lineId===self.lineId) &&
    opponent.y-line.start[1]>=180 && opponent.y-line.start[1]<=280 &&
    Math.abs(self.z-line.start[2])<=25 && Math.abs(self.z-line.end[2])<=25 &&
    room(self,line,-sign)>=100 && room(self,line,sign)>=1250);
}

function canJumpToUpperDeck(self, floor, map, sign) {
  const approach = self.x+sign*150;
  const landing = self.x+sign*385;
  return map.lines.some(line => line !== floor && flat(line) &&
    line.start[1]-self.y >= 160 && line.start[1]-self.y <= 250 &&
    Math.abs(line.start[2]-self.z) <= 35 &&
    approach >= line.start[0] && approach <= line.end[0] &&
    landing >= line.start[0]+75 && landing <= line.end[0]-75);
}

function retreatShelf(self, opponent, map, sign) {
  if (!self.grounded || !opponent.grounded || self.lineId !== opponent.lineId ||
      self.state !== dash || self.facing !== sign || self.vx*sign < 700 || self.vx*sign > 825 ||
      self.canNotJumpTime > 0 || Math.abs(self.z-opponent.z) > 35 ||
      !STANDUP_INPUT_STATES.has(opponent.state) || breakCounterThreat(opponent) === 'command') return null;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!flat(floor) || joinedFloor(map,floor,sign)) return null;
  // Two short stacked shelves leave both fighters in Awakening range
  // even after a successful drop. Take a running jump to a longer third
  // deck if it overlaps the lip and supports the entire landing slide.
  const runway=room(self,floor,sign);
  if (runway>=540 && runway<=750 && room(opponent,floor,-sign)<=110 &&
      opponent.mp<80 && breakCounterThreat(opponent)==='awakening' &&
      verticalEscapeKeys(self,floor,map)?.[0]==='DOWN') {
    return map.lines.find(line=>flat(line) && line.start[1]-self.y>=220 && line.start[1]-self.y<=245 &&
      Math.abs(line.start[2]-self.z)<=25 && Math.abs(line.end[2]-self.z)<=25 &&
      room(self,line,-sign)>=-510 && room(self,line,sign)>=1800);
  }
  if (runway>180 || runway<90) return null;
  // Raven can wake up with both Awakening and Charged Bolt after a
  // paid break. Take the long upper deck before braking on the
  // short platform brings both fighters back into skill range.
  if ((sign>0?floor.beforeLine:floor.nextLine)===-2 && (sign>0?floor.nextLine:floor.beforeLine)===-1 &&
      room(opponent,floor,-sign)<=100 && Math.abs(self.x-opponent.x)<=600 &&
      (breakCounterThreat(opponent)==='awakening' || opponent.awakening?.remaining>0) && opponent.mp>=80 &&
      !(opponent.cooldowns?.[chargedBolt]>0) && opponent.loadout?.some(slot=>slot?.skillId===chargedBolt)) {
    const deck=map.lines.find(line=>flat(line) && line.start[1]-self.y>=220 && line.start[1]-self.y<=245 &&
      Math.abs(line.start[2]-self.z)<=25 && Math.abs(line.end[2]-self.z)<=25 &&
      Math.abs(room(self,line,-sign)+runway)<=25 && room(self,line,sign)>=1800);
    if (deck) return deck;
  }

  // LK's dash jump coasts after releasing the direction. Reserve the full
  // landing slide on the projecting shelf before crossing an open edge.
  return map.lines.find(line => flat(line) && line.start[1]-self.y > 245 && line.start[1]-self.y <= 275 &&
    Math.abs(line.start[2]-self.z) <= 35 && Math.abs(line.end[2]-self.z) <= 35 &&
    room(self,line,-sign) >= 0 && room(self,line,sign) >= 640);
}

function downhillExit(self,opponent,map,sign) {
  if (self.state!==dash || self.facing!==sign || self.vx*sign<700 || self.vx*sign>825 ||
      !self.grounded || !opponent.grounded || self.lineId!==opponent.lineId || Math.abs(self.z-opponent.z)>35 ||
      !STANDUP_INPUT_STATES.has(opponent.state) || breakCounterThreat(opponent)==='command') return null;
  // The running fighter and the defender can separate onto different parts
  // of a ramp. Trace the full run before losing sight of the shared slope.
  let floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || (floor.start[1]-floor.end[1])*sign<80) return null;
  const upper=new Set();
  while (floor) {
    const width=floor.end[0]-floor.start[0];
    if (width<=0 || Math.abs(floor.start[1]-floor.end[1])>.4*width ||
        [floor.start,floor.end].some(p=>Math.abs(p[2]-self.z)>35) ||
        upper.has(floor.lineId) || room(self,floor,sign)>850) return null;
    upper.add(floor.lineId);
    const next=joinedFloor(map,floor,sign);
    if (!next) break;
    floor=next;
  }
  const edge = sign>0 ? floor.nextLine : floor.beforeLine;
  if (edge!=null && edge!==-1 || !flat(floor) || self.y-floor.start[1]<75) return null;
  const [x,y,z]=sign>0?floor.end:floor.start;
  const lower=clearDropDeck(map,floor,sign,320);
  // Trace the lip and the dash landing. Keep room for the run and braking slide.
  if (!flat(lower) || y-lower.start[1]<245 || y-lower.start[1]>320 ||
      room({x},lower,sign)<1200 ||
      [lower.start,lower.end].some(p=>Math.abs(p[2]-z)>35)) return null;
  return {upper,lower,sign};
}

// The roll has ended and Raven can awaken as soon as the dash jump lands.
// Start Iron Body while he is still above the deck, before the screen stop.
// A frontal approach instead has the direct Impact Smash intercept below.
export function lkCanArmorRavenPursuit(self,opponent,map,sign,gap) {
  if (opponent.professionId!=='RF' || !self.grounded || self.lineId==null ||
      self.state!==dash || self.facing!==-sign || self.vx*sign>-650 ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.skillId!=null ||
      opponent.grounded || opponent.state!==dashJump || opponent.lastTouchLineId!==self.lineId ||
      opponent.facing!==-sign || opponent.vx*sign>-1000 || opponent.vy>=0 || opponent.vy< -850 ||
      opponent.skillId!=null || opponent.invincible || opponent.forceInvincible>0 || opponent.superArmor ||
      gap<520 || gap>810 || opponent.y-self.y<95 || opponent.y-self.y>220 ||
      Math.abs(opponent.z-self.z)>35 || breakCounterThreat(opponent)!=='awakening') return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  return flat(floor) && room(self,floor,-sign)>=350 && room(self,floor,sign)>=gap;
}

// Down through a shelf keeps the upper line ID. Wait for real downward
// velocity before jabbing so the blade meets the body, not the empty lip.
export function lkCatchReturningDrop(self,foe,map,sign,gap,previous) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_JUMP_DOWN' || foe.grounded ||
      foe.lineId==null || foe.lineId===self.lineId || foe.lastTouchLineId!==self.lineId ||
      foe.facing!==-sign ||
      foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.vy>0 || foe.vy< -350 || Math.abs(foe.vx)>100 || Math.abs(foe.z-self.z)>25 ||
      !self.grounded || self.lineId==null || self.skillId!=null || self.canNotAttackTime>0 ||
      !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_JUMP_LANDING'].includes(self.state) ||
      self.state==='RSI_JUMP_LANDING' && self.animationTime<.25 ||
      gap<105 || gap>170 || foe.y-self.y<170 || foe.y-self.y>200 ||
      previous.includes('Z')) return null;
  const lower=map?.lines?.find(line=>line.lineId===self.lineId);
  const upper=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (!flat(lower) || !flat(upper) || room(foe,lower,sign)<30 ||
      upper.start[1]-lower.start[1]<225 || upper.start[1]-lower.start[1]>245 ||
      Math.abs(upper.start[2]-lower.start[2])>25) return null;
  const toward=directionKey(sign);
  if (foe.vy> -120) return self.facing===sign ? [] : [toward];
  return self.facing===sign ? ['Z'] : [toward,'Z'];
}

export function canInterceptPaidRavenDrop(self,opponent,map,sign,gap) {
  if (opponent.professionId!=='RF' || self.state!==dash || !self.grounded || self.facing!==sign ||
      self.vx*sign<650 || opponent.grounded || opponent.state!==dashJump || opponent.facing!==-sign ||
      opponent.lastTouchLineId!==self.lineId || opponent.vx*sign>-1000 || opponent.vy>-850 ||
      opponent.y-self.y<105 || opponent.y-self.y>215 || Math.abs(self.z-opponent.z)>35 ||
      opponent.skillId!=null || opponent.superArmor || opponent.invincible || opponent.forceInvincible>0 ||
      self.superArmor || gap<430 || gap>675) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  return flat(floor) && room(self,floor,sign)>=850;
}

// On stacked shelves the cautious window can consume the entire approach.
// Face a funded Raven without stepping down into the cast lane. On the
// lower deck, Iron Body can cover a rising jab against an empty MP bar.
export function createLkShelfReentry() {
  let climb, attempted;
  function reset() { climb=null; attempted=false; }
  function keys(self,foe,map,frame,previous,advantage) {
    if (!advantage?.paid || advantage.protected) { reset(); return null; }
    const active=climb;
    climb=null;
    if (!advantage.cautious || advantage.groundFire || foe.professionId!=='RF' ||
        !foe.grounded || foe.state!=='RSI_WAIT' || foe.skillId!=null || foe.invincible ||
        foe.forceInvincible>0 || foe.superArmor || self.skillId!=null || self.hitStop>0 ||
        self.inputLock>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
        Math.abs(self.z-foe.z)>25) return null;
    const sign=Math.sign(foe.x-self.x);
    const forward=directionKey(sign);
    const gap=Math.abs(foe.x-self.x), rise=foe.y-self.y;
    const armor=self.buffs?.find(buff=>buff.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    const covered=self.superArmor && armor>.1 && foe.mp<50 && !self.buffControls?.dashBlock;
    if (active) {
      if (!covered || active.last+1!==frame || active.sign!==sign || active.target!==foe.lineId ||
          (self.lineId??self.lastTouchLineId)!==active.floor || self.facing!==sign ||
          frame-active.start>16 || gap<60 || gap>410) return null;
      if (self.state===dashJump && !self.grounded && self.vy>0) {
        if (rise< -30 || rise>265) return null;
        if (rise<=55 && gap<=175) return previous.includes('Z') ? null : ['Z'];
        if (rise<=5 || gap<95) return null;
      } else if (!self.grounded || self.canNotJumpTime>0 ||
          !['RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT',dash].includes(self.state)) return null;
      climb={...active,last:frame};
      if (self.state==='RSI_WALK' && previous.includes(forward)) return [];
      if (self.state===dash && self.vx*sign>550 && !previous.includes('UP')) return [forward,'UP'];
      return [forward];
    }
    if (attempted || !self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
        !self.superArmor || previous.length || Math.abs(self.vx)>100 || gap<175 || gap>410 ||
        Math.abs(rise)<180 || Math.abs(rise)>255) return null;
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    const target=map?.lines?.find(l=>l.lineId===foe.lineId);
    if (!flat(floor) || !flat(target) || room(self,floor,sign)<gap ||
        room(self,target,-sign)<75 || room(foe,target,sign)<0) return null;
    if (rise<0) {
      // A distant drop needs a fresh dash. Priming the second tap here
      // carries LK past a retreating target and all the way into the wall.
      if (gap>270 || self.facing===sign || foe.facing!==-sign ||
          surfaceBelow(map,self.x,self.y,self.z,25)!==target) return null;
    } else {
      if (!covered || armor<.38 || self.canNotJumpTime>0 || gap<280 || self.facing!==sign ||
          room(foe,target,sign)<60 || surfaceBelow(map,foe.x,foe.y,foe.z,25)!==floor) return null;
      climb={last:frame,start:frame,sign,target:foe.lineId,floor:self.lineId};
    }
    attempted=true;
    return [forward];
  }
  return {keys,reset};
}

// An outward roll on the long deck leaves time to climb from a projecting
// shelf. Keep the dash through the landing. Cover a returning fast fall
// with Impact Smash only when the final protection will expire in startup.
function createLkRollReturn() {
  let chase;
  function reset() { chase=null; }
  function keys(self,foe,map,frame,previous,advantage,impact) {
    const last=chase;
    reset();
    if (!advantage?.paid || !advantage.protected || advantage.groundFire ||
        foe.professionId!=='RF' || !impact || foe.skillId!=null || self.skillId!=null ||
        foe.superArmor || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || Math.abs(foe.z-self.z)>25) return null;
    const sign=Math.sign(foe.x-self.x), gap=Math.abs(foe.x-self.x);
    const toward=directionKey(sign);
    if (!last) {
      if (!self.grounded || !foe.grounded || !self.superArmor || !isStandupRolling(foe) ||
          foe.animationTime>.025 || (foe.state.endsWith('_FRONT')?foe.facing:-foe.facing)!==sign ||
          self.facing!==-sign || self.state!=='RSI_WAIT' || previous.length || self.canNotJumpTime>0 ||
          gap<985 || gap>1110 || foe.mp<80 || foe.cooldowns?.[xCrash]>0 ||
          !foe.loadout?.some(slot=>slot?.skillId===xCrash) || !impact()) return null;
      const low=map?.lines?.find(l=>l.lineId===self.lineId);
      const high=map?.lines?.find(l=>l.lineId===foe.lineId);
      if (!flat(low) || !flat(high) || foe.y-self.y<225 || foe.y-self.y>250 ||
          room(self,low,sign)<75 || room(self,low,sign)>160 || room(self,high,-sign)<50 ||
          room(foe,high,sign)<1050 || surfaceBelow(map,self.x,foe.y,self.z,25)!==low) return null;
      chase={start:frame,sign,low,high};
      return [toward];
    }
    const {start,low,high}=last;
    const elapsed=frame-start;
    if (last.sign!==sign || elapsed>68 || self.facing!==sign ||
        (foe.lineId??foe.lastTouchLineId)!==high.lineId ||
        !isStandupRolling(foe) && !['RSI_WAIT','RSI_WALK',dash,dashJump].includes(foe.state)) return null;
    if (elapsed<=3) {
      if (!self.grounded || self.lineId!==low.lineId || self.canNotJumpTime>0 ||
          elapsed===3 && (self.state!==dash || previous.includes('UP'))) return null;
      chase=last;
      return elapsed===1 ? [] : elapsed===2 ? [toward] : [toward,'UP'];
    }
    if (self.state===dashJump && !self.grounded && elapsed<=32 && gap>820) {
      chase=last;
      return [toward];
    }
    if (self.lineId!==high.lineId || !self.grounded || self.state!==dash || self.vx*sign<650) return null;
    // On a fresh rebound the next step can carry Raven above the catch
    // window. Allow for one step of closing speed while still near the
    // floor. A falling Raven can wait for the normal intercept distance.
    const rising=foe.vy>=1800 && Math.abs(foe.y-self.y)<=45;
    const closing=(self.vx-foe.vx)*sign/60;
    const returning=foe.state===dashJump && foe.facing===-sign && foe.vx*sign<=-1100;
    if (gap<=630 || returning && rising && gap-closing<=630) {
      const falling=foe.vy<=-1500 && Math.abs(foe.y-self.y)<=90;
      if (gap<550 || !returning || !rising && !falling || foe.forceInvincible>.12) return null;
      return impact();
    }
    chase=last;
    return [toward];
  }
  return {keys,reset};
}

function lkRampHop(self,foe,map,previous) {
  if (foe.state!=='RSI_DAMAGE_DOWN_FRONT' || foe.lineId==null ||
      (self.lineId??self.lastTouchLineId)!==foe.lineId) return null;
  const ramp=map.lines.find(line=>line.lineId===foe.lineId);
  if (!normalFloor(ramp) || Math.abs(ramp.start[2]-ramp.end[2])>25) return null;
  const sign=Math.sign(self.x-foe.x);
  const rise=(ramp.end[1]-ramp.start[1])*sign;
  const runway=room(self,ramp,sign);
  if (runway<0 || runway>=115) return null;
  const next=joinedFloor(map,ramp,sign);
  // At the foot, a full downhill dash can expose LK to Mortal Blow.
  // Feint above the same spot while the other Knight is still down.
  if (rise < -175 && next && runway<110 && self.grounded && self.state==='RSI_WAIT' &&
      self.y<foe.y-40 && foe.mp>=100 && foe.animationTime<.9 && !previous.includes('UP')) return ['UP'];
  // Take the flat crest and release as soon as the projected floor
  // changes. The jump still carries LK forward after the release.
  if (rise<175 || self.y-foe.y<80 || self.facing!==sign ||
      !flat(next) || next.end[0]-next.start[0]<700) return null;
  if (self.state===dash && self.grounded && self.vx*sign>=600 &&
      !previous.includes('UP')) return [directionKey(sign),'UP'];
  if (!self.grounded && self.state===dashJump && self.vy>0) return [directionKey(sign)];
  return null;
}

// On two matching shelves, keep the lower one between LK and an
// invincible Raven. Track the roll from below and time the first swing
// to reach the upper floor as protection expires.
function lkUnderRoll(self,foe,map,previous) {
  if (foe.professionId!=='RF' || foe.superArmor) return null;
  const low=map.lines.find(l=>l.lineId===(self.lineId??self.lastTouchLineId));
  const high=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(low) || !flat(high) || Math.abs(high.start[1]-low.start[1]-240)>=25 ||
      Math.abs(high.start[0]-low.start[0])>=10 || Math.abs(high.end[0]-low.end[0])>=10 ||
      Math.abs(high.start[2]-low.start[2])>25 || high.end[0]-high.start[0]>=1000) return null;
  const out=Math.sign(self.x-foe.x), gap=Math.abs(self.x-foe.x);
  if (!out) return null;
  // When Iron Body ends before the roll, take the overlapping upper
  // floor instead of trying to intercept the roll from below.
  if (!self.superArmor) {
    if (!self.grounded || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' ||
        gap>520 || room(self,low,out)<=0 || room(self,low,out)>175 ||
        !['ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state) || previous.includes('UP')) return null;
    return ['UP'];
  }
  const toward=directionKey(-out);
  if (self.grounded) {
    if (foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' && room(self,low,out)>130)
      return [directionKey(out)];
    if (!isStandupRolling(foe) && !(foe.forceInvincible>0)) return null;
    if (self.facing===-out && foe.forceInvincible>.08 && foe.forceInvincible<=.2 && gap<345 && !previous.includes('UP') &&
        ['ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state)) return ['UP'];
    return gap>250 ? [toward] : [];
  }
  if (self.state!=='RSI_JUMP_UP' || self.vy<=0) return null;
  if (self.facing===-out && Math.abs(foe.y-self.y)<75 && gap<300 &&
      foe.forceInvincible<.1 && !previous.includes('Z')) return ['Z'];
  return gap>160 ? [toward] : [];
}

function lkProtectedRetreat(self,foe,map,previous,advantage) {
  if (!advantage?.paid || !advantage.protected || advantage.groundFire || !map?.lines ||
      !foe.grounded || !foe.invincible || foe.skillId!=null || self.skillId!=null ||
      self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.buffControls?.dashBlock ||
      self.buffControls?.inputBlock || self.canNotJumpTime>0 || Math.abs(self.z-foe.z)>25) return null;
  if (foe.professionId==='LK') return lkRampHop(self,foe,map,previous);
  const roll=lkUnderRoll(self,foe,map,previous);
  if (roll!==null) return roll;
  // A long roll can pin LK at the edge despite his armor. Take the
  // shelf above him while Raven is still down.
  if (foe.professionId!=='RF' || !self.grounded || !self.superArmor || self.state!=='RSI_WAIT' ||
      self.lineId==null || self.lineId!==foe.lineId || previous.length ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || Math.abs(self.x-foe.x)<1100) return null;
  const floor=map.lines.find(line=>line.lineId===self.lineId), away=Math.sign(self.x-foe.x);
  const edge=away>0?'nextLine':'beforeLine';
  if (!flat(floor) || room(self,floor,away)>130 || floor[edge]!==-1) return null;
  const supported=map.lines.some(line=>flat(line) && line.start[1]-self.y>=215 &&
    line.start[1]-self.y<=255 && Math.abs(self.z-line.start[2])<=25 && line[edge]===-2 &&
    room(self,line,away)>=75 && room(self,line,-away)>=140);
  return supported ? ['UP'] : null;
}


export function createLkPaidPursuitRetreat() {
  const edgeHop=createLkPaidEdgeHop();
  const rollReturn=createLkRollReturn();
  const reentry=createLkShelfReentry();
  let latestDive, earlierDive, used, route, shortShelf, wallExit;
  function reset() {
    edgeHop.reset();
    rollReturn.reset();
    reentry.reset();
    latestDive = earlierDive = -Infinity;
    used = false;
    wallExit = null;
    route = null;
    shortShelf = null;
  }
  reset();

  function keys(self, opponent, events, map, frame, previous, advantage, impact) {
    const escape=lkProtectedRetreat(self,opponent,map,previous,advantage);
    if (escape) return escape;
    if (opponent.professionId !== 'RF' || !advantage) {
      reset();
      return null;
    }
    if (events.some(event => event.actorId === opponent.id && event.type === 'manaBreakTriggered')) reset();
    const intercept=rollReturn.keys(self,opponent,map,frame,previous,advantage,impact);
    if (intercept!==null) return intercept;
    const approach=reentry.keys(self,opponent,map,frame,previous,advantage);
    if (approach!==null) return approach;
    if (events.some(event => event.actorId === opponent.id && event.type === 'dashJumpForcedDown')) {
      earlierDive = latestDive;
      latestDive = frame;
    }
    const blocked = self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      self.skillId != null || self.state.startsWith('RSI_DAMAGE_');
    const counterStarted = opponent.skillId != null || opponent.state === 'RSI_HYPER_MODE';
    const offset = self.x-opponent.x;
    const gap = Math.abs(offset);
    const sign = Math.sign(offset);
    // An awakened Raven can vault past the near edge while turning
    // for jump Z. Intercept over the wall step before his return swing.
    if (wallExit && wallExit.sign===sign && !blocked && !counterStarted && advantage.paid &&
        !advantage.protected && !advantage.cautious && self.grounded && self.state===dash &&
        self.lineId===wallExit.shelf.lineId && self.facing===-sign && self.vx*sign< -600 &&
        opponent.awakening?.remaining>0 && !opponent.grounded && opponent.state===dashJump &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
        opponent.vx*sign< -750 && opponent.vy>0 && opponent.vy<1300 && gap<440 &&
        self.y-opponent.y<210 && self.y-opponent.y>140 && Math.abs(self.z-opponent.z)<25 &&
        !previous.includes('Z') && !(self.canNotAttackTime>0)) {
      const edge=room(self,wallExit.shelf,-sign);
      if (edge>=250 && edge<=350 && edge<gap) return ['Z'];
    }
    // On a return through the same deck, keep Raven between LK and
    // the wall. If LK clears Raven's 150-unit body on his next descent
    // step, carrying the dash through sends ZZZ back up over the lip.
    if (wallExit && wallExit.sign===sign && !blocked && !counterStarted && advantage.paid &&
        !advantage.protected && !advantage.cautious && !self.grounded && self.state===dashJump &&
        self.lineId===wallExit.shelf.lineId && self.facing===-sign && self.vx*sign<0 &&
        self.vy< -900 && !opponent.grounded && opponent.state==='RSI_JUMP_UP' &&
        opponent.vy>900 && gap<25 && Math.abs(self.z-opponent.z)<25 &&
        self.y-opponent.y+self.vy/60>150 && self.y-opponent.y<210 &&
        previous.includes(directionKey(-sign))) {
      const edge=room(self,wallExit.shelf,-sign);
      const low=map?.lines?.find(line=>line.lineId===opponent.lastTouchLineId);
      if (edge>=70 && edge<=190 && flat(low) && room(self,low,1)>=80 && room(self,low,-1)>=80 &&
          wallExit.shelf.start[1]-low.start[1]>=440 && wallExit.shelf.start[1]-low.start[1]<=500 &&
          Math.abs(low.start[2]-self.z)<=25 && Math.abs(low.end[2]-self.z)<=25) {
        wallExit=null;
        return [];
      }
    }

    if (!route && !used && !blocked && !counterStarted && advantage.paid &&
        advantage.protected && !advantage.groundFire) {
      const jump=edgeHop.keys(self,opponent,map,frame,previous);
      if (jump) return jump;
    } else edgeHop.reset();

    // Down during the dash only starts its braking clip. Release it once,
    // then let the normal drop command send a fresh edge. Continue running
    // below the roll until Raven leaves the shelf or the runway runs out.
    if (!route && !used && !blocked && !counterStarted && advantage.paid && advantage.protected && gap<700 &&
        (self.state==='RSI_DASH_END' && previous.includes('DOWN') || self.state==='RSI_JUMP_LANDING')) {
      shortShelf=gap<360 && shortDrop(self,opponent,map,sign);
      if (shortShelf) {
        used=true;
        return [];
      }
      const lower=lowerRunway(self,opponent,map,sign);
      if (lower && (gap<360 || room(self,lower,sign)>=1800)) {
        route={drop:lower,upper:opponent.lineId,sign,until:frame+110};
        used=true;
        if (self.state==='RSI_DASH_END') return [];
      }
    }
    // The rush can pass overhead, but its late explosions reach below.
    // Walk away from Raven once the stop ends and he has crossed over.
    if (shortShelf && !blocked && opponent.skillId===xCrash && self.grounded &&
        self.lineId===shortShelf.lineId && opponent.y-self.y>=200 &&
        sign===-opponent.facing && room(self,shortShelf,sign)>155 &&
        (self.state==='RSI_WAIT'||self.state==='RSI_WALK')) return [directionKey(sign)];
    if (route?.drop) {
      const {drop,upper,until}=route;
      if (blocked || counterStarted || !advantage.protected || frame>until || sign!==route.sign ||
          !opponent.grounded || opponent.lineId!==upper || gap>=(opponent.mp>=80 ? 1580 : 1150) || room(self,drop,sign)<350 ||
          !STANDUP_INPUT_STATES.has(opponent.state) && !isStandupRolling(opponent)) {
        route=null;
        return null;
      }
      if (!self.grounded || self.lineId===upper) return null;
      if (self.lineId!==drop.lineId) {
        route=null;
        return null;
      }
      const away=directionKey(sign);
      return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
    }
    if (route?.exit) {
      const {upper,lower}=route.exit;
      const support=self.lineId??self.lastTouchLineId;
      if (blocked || counterStarted || sign!==route.exit.sign || frame>route.until || !advantage.protected ||
          !upper.has(support) && support!==lower.lineId || room(self,lower,sign)<390 ||
          !STANDUP_INPUT_STATES.has(opponent.state) && !isStandupRolling(opponent)) {
        route=null;
        return null;
      }
      return [directionKey(sign)];
    }

    if (route?.shelf) {
      const {shelf} = route;
      const rolling = isStandupRolling(opponent);
      if (blocked || counterStarted || sign !== route.sign || !advantage.protected ||
          !opponent.grounded || opponent.lineId !== route.lower ||
          !rolling && !STANDUP_INPUT_STATES.has(opponent.state) ||
          self.grounded && self.lineId !== shelf.lineId) {
        route = null;
        return null;
      }
      // A roll can erase the lead before the next step down. Use one
      // more running jump while the upper deck still supports the slide.
      if (route.jumpOnRoll && self.grounded &&
          self.state===dash && rolling && gap<1170 && room(self,shelf,sign)>1200 &&
          self.canNotJumpTime<=0 && !previous.includes('UP')) {
        route.jumpOnRoll=false;
        return [directionKey(sign),'UP'];
      }

      // X Crash can travel up from below. Without enough MP for that cast,
      // brake once the late roll leaves room outside Awakening range.
      if (self.grounded && rolling && opponent.animationTime>=.7 && opponent.mp<80 && gap>=950 &&
          breakCounterThreat(opponent)==='awakening') {
        route=null;
        return [];
      }
      // On a short shelf reserve the landing slide before reaching the lip.
      if ((self.state === dashJump || self.state === dash) && room(self,shelf,sign) > 400)
        return [directionKey(sign)];
      // If the roll closes underneath the short shelf, climb again from rest.
      if (self.grounded && !self.vx && self.canNotJumpTime <= 0 && !previous.includes('UP') &&
          gap < 650 && rolling && map.lines.some(line => flat(line) &&
            line.start[1]-self.y >= 200 && line.start[1]-self.y <= 315 &&
            Math.abs(line.start[2]-self.z) <= 35 && room(self,line,1) > 120 && room(self,line,-1) > 120)) {
        route = null;
        return ['UP'];
      }
      return null;
    }
    if (route) {
      const {floor, climbing, until} = route;
      if (blocked || counterStarted || frame >= until || sign !== route.sign || room(self,floor,sign) < 350 ||
          (self.lineId ?? self.lastTouchLineId) !== floor.lineId || Math.abs(self.z-opponent.z) > 90 ||
          gap > 1250 && self.grounded) {
        route = null;
        return null;
      }
      const outward = directionKey(sign);
      if (climbing) return [outward];
      if (!route.dove && self.state === dashJump && self.vy > 0 && self.y-floor.start[1] > 65 &&
          !previous.includes('DOWN')) {
        route.dove = true;
        return [outward,'DOWN'];
      }
      // A full jump can clear the pursuing command lane when the upper deck can support the landing.
      if (route.dove && self.grounded && self.state === dash && !previous.includes('UP') &&
          canJumpToUpperDeck(self,floor,map,sign)) {
        route.climbing = true;
        return [outward,'UP'];
      }
      return [outward];
    }

    if (!used && !blocked && !counterStarted && advantage.paid && advantage.protected &&
        gap < 1170 && !previous.includes('UP')) {
      const exit=downhillExit(self,opponent,map,sign);
      if (exit) {
        route={exit,until:frame+135};
        used=true;
        return [directionKey(sign)];
      }
      const shelf = retreatShelf(self,opponent,map,sign);
      if (shelf) {
        const jumpOnRoll=opponent.mp>=80 && room(self,shelf,-sign)<0;
        route = {shelf,sign,lower:self.lineId,jumpOnRoll};
        if (jumpOnRoll) wallExit={shelf,sign};
        used = true;
        return [directionKey(sign),'UP'];
      }
    }

    // Grounded LK still has time to change lanes if the gap will stay outside the awakening catch.
    const closing = (opponent.vx-self.vx)*sign;
    const pressuredGap = 765+Math.max(0,closing)*.32;
    if (used || blocked || counterStarted || !advantage.paid || advantage.protected || !advantage.cautious ||
        frame-earlierDive > 9 || !self.grounded || self.state !== dash || opponent.grounded ||
        opponent.state !== dashJump || opponent.lastTouchLineId !== self.lineId || opponent.invincible ||
        opponent.forceInvincible > 0 || !(opponent.awakening?.orbs > 0) || opponent.awakening?.remaining > 0 ||
        self.facing !== sign || opponent.facing !== sign || opponent.vx*sign < 950 ||
        gap < 690 || gap > pressuredGap || opponent.y-self.y <= 0 || opponent.y-self.y > 135 ||
        Math.abs(self.z-opponent.z) > 35 || previous.includes('UP')) return null;
    const floor = map?.lines?.find(line => line.lineId === self.lineId);
    if (!flat(floor) || room(self,floor,sign) < 800) return null;

    // Match the first part of a fast aerial pursuit without spending the MP the opponent just lost.
    route = {floor, sign, until:frame+90, dove:false, climbing:false};
    used = true;
    return [directionKey(sign),'UP'];
  }
  return {keys, reset};
}
