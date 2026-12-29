import {isBungee,lineType} from './map-mechanics.mjs';
import {bungeeBeyondEdge,clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {gmLipPrep,gmLipChase} from './gm-sparring-lip-prep.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const standHit = /^RSI_DAMAGE_(?:SMALL|BIG)_(?:FRONT|BACK)$/;
const freeGround = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH_END','RSI_JUMP_LANDING']);

function shelf(line) {
  const enabled = line?.nativeFields?.ENABLE ?? line?.ENABLE;
  return line && ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) &&
      [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line)) &&
      Math.abs(line.start[1] - line.end[1]) < 10 && Math.abs(line.start[2] - line.end[2]) < 35;
}

function linkedJabLane(lower,foe,map,sign) {
  const exit = sign > 0 ? lower.end : lower.start;
  const room = (exit[0]-foe.x)*sign;
  if (room < 7 || room > 46) return false;
  const adjacentId = sign > 0 ? lower.nextLine : lower.beforeLine;
  const adjacent = map.lines.find(line=>line.lineId===adjacentId);
  const enabled = adjacent?.nativeFields?.ENABLE ?? adjacent?.ENABLE;
  if (!adjacent || ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(adjacent)) ||
      [false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled)) return false;
  const [entry,end] = sign > 0 ? [adjacent.start,adjacent.end] : [adjacent.end,adjacent.start];
  if (entry.some((value,index)=>Math.abs(value-exit[index])>1) ||
      Math.abs(end[1]-entry[1]) > 8) return false;
  const advance = (end[0]-entry[0])*sign;
  // The falling jab needs footing after the connector. A short bend can
  // widen the lane without authorizing the longer knockback route.
  return advance >= 145 && Math.abs(end[2]-entry[2]) <= .32*advance;
}

function landingBelow(self, foe, map, upperId, fallingJab = false, reach = 180) {
  const upper = map?.lines?.find(l => l.lineId === upperId);
  if (!shelf(upper) || Math.abs(self.z - foe.z) > 40) return null;
  const sign = self.facing;
  const lip = Math.max(upper.start[0] * sign, upper.end[0] * sign);
  const edgeGap = lip - self.x * sign;
  const beyond = foe.x * sign - lip;
  if (edgeGap < -15 || edgeGap > reach || beyond < 0 || beyond > 95) return null;
  const candidates = map.lines.filter(l => shelf(l) && l.start[1] < upper.start[1] - 20 &&
      Math.abs(l.start[2] - foe.z) < 40 &&
      Math.min(l.start[0] * sign,l.end[0] * sign) <= foe.x * sign &&
      Math.max(l.start[0] * sign,l.end[0] * sign) >= lip);
  const lower = candidates.sort((a,b) => b.start[1] - a.start[1])[0];
  if (!lower || Math.min(lower.start[0] * sign,lower.end[0] * sign) > lip) return null;
  const room = Math.max(lower.start[0] * sign,lower.end[0] * sign) - foe.x * sign;
  if (room < 280 && !(fallingJab && linkedJabLane(lower,foe,map,sign))) return null;
  const drop = upper.start[1] - lower.start[1];
  return drop >= 220 && drop <= 265 ? {upper:upperId, lower:lower.lineId, y:lower.start[1], lip, sign} : null;
}

// A late third jab can lift Raven a second time beyond a two-level
// drop. Follow the reverse cancel with a walking drop and spike while
// he is still rising. A standing jab here would swing over empty air.
function lkDeepDrop(self,foe,map) {
  const sign=self.facing, gap=(foe.x-self.x)*sign;
  if (foe.professionId!=='RF' || self.state!=='RSI_WALK' || !self.grounded ||
      foe.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.knockdown?.activated ||
      self.vx*sign<495 || foe.vx*sign<700 || foe.vy<350 || foe.vy>650 ||
      gap<75 || gap>110 || Math.abs(foe.z-self.z)>25 || Math.abs(foe.y-self.y)>50) return null;
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!shelf(upper) || (sign>0?upper.nextLine:upper.beforeLine)!==-1) return null;
  const down=upper.nativeFields?.CAN_DOWN ?? upper.CAN_DOWN;
  if (down!=null && ![true,1,'TRUE'].includes(down.symbol??down.$symbol??down)) return null;
  const lip=(sign>0?upper.end:upper.start)[0]*sign;
  if (lip-self.x*sign<5 || lip-self.x*sign>40) return null;
  const lower=clearDropDeck(map,upper,sign,430);
  if (!shelf(lower) || surfaceBelow(map,self.x,self.y,self.z,35)!==lower ||
      self.y-lower.start[1]<460 || self.y-lower.start[1]>500) return null;
  return {upper:self.lineId,lower:lower.lineId,y:lower.start[1],lip,sign,deep:true};
}

// A standing Z opens after six ticks. Include the next movement sample
// because a crossing on that tick can take the target out of reach.
function lkWalkToDrop(self,foe,map,upperId) {
  if (self.state!=='RSI_WALK' || !self.grounded || !foe.grounded || foe.lineId!==upperId ||
      !standHit.test(foe.state) || foe.knockdown?.activated || foe.hitStop>0 || foe.worldStop>0 ||
      self.vx*self.facing<=0) return false;
  const sign=self.facing, speed=foe.vx*sign, gap=(foe.x-self.x)*sign;
  if (speed<=0 || gap<55 || gap>125) return false;
  const upper=map?.lines?.find(line=>line.lineId===upperId);
  if (!shelf(upper) || (sign>0?upper.nextLine:upper.beforeLine)>=0) return false;
  const down=upper.nativeFields?.CAN_DOWN ?? upper.CAN_DOWN;
  if (down!=null && ![true,1,'TRUE'].includes(down.symbol??down.$symbol??down)) return false;
  const room=((sign>0?upper.end:upper.start)[0]-foe.x)*sign;
  if (room<0) return false;
  let travel=0;
  for (let i=1;i<=7;i++) {
    travel+=Math.max(0,speed-i*2000/60)/60;
    if (travel<=room) continue;
    const lane=landingBelow(self,{...foe,x:foe.x+sign*travel},map,upperId);
    if (!lane) return false;
    const lower=clearDropDeck(map,upper,sign,280+travel-room);
    return lower?.lineId===lane.lower && surfaceBelow(map,self.x,self.y,self.z,35)===lower;
  }
  return false;
}

// If the second jab stops just beyond the edge, the third jab swings
// over the fall. Delay walking until the previous tap cannot start a dash.
function gmSlipAfterSecond(self,foe,map) {
  if (foe.professionId!=='RF' || !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state) ||
      foe.knockdown?.activated || self.state!=='ESI_COMBO_ZZ') return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId),sign=self.facing;
  const speed=foe.vx*sign;
  if (!shelf(floor) || speed<660 || speed>820) return false;
  const room=((sign>0?floor.end:floor.start)[0]-foe.x)*sign;
  const stop=room-speed*speed/4000+speed/120;
  return stop>=-6 && stop<=-.2 && !!clearDropDeck(map,floor,sign,360);
}

function gmHopBeforeLedgeDrop(self,foe,map,upperId) {
  const upper = map?.lines?.find(line=>line.lineId===upperId);
  if (!shelf(upper) || !self.grounded || self.state !== 'RSI_DASH' ||
      !foe.grounded || foe.lineId !== upperId || self.lineId !== upperId ||
      !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(foe.state) ||
      self.canNotJumpTime > 0 || Math.abs(self.y-foe.y) > 12) return null;
  const sign = self.facing;
  const gap = (foe.x-self.x)*sign, speed = foe.vx*sign;
  const lip = Math.max(upper.start[0]*sign,upper.end[0]*sign);
  const edge = lip-self.x*sign, foeRoom = edge-gap;
  // The last heavy hit will carry the victim off the edge during dash recovery.
  const shortTravel = speed*.10-10;
  if (gap < 55 || gap > 95 || speed < 660 || speed > 820 || edge < 100 || foeRoom < 35) return null;
  const farther=edge>135 || foeRoom>65 || shortTravel<=foeRoom+3;
  if (farther && (foe.professionId!=='RF' || !((sign>0?upper.nextLine:upper.beforeLine)<0) ||
      !clearDropDeck(map,upper,sign,360))) return null;
  // Walking into the last few units of a slide can take longer than the
  // dash landing. Predict the crossing with ground drag applied each tick.
  let travel=shortTravel, crossing=0;
  if (farther) {
    travel=0;
    while (travel<=foeRoom && crossing<18) {
      crossing++;
      travel+=Math.max(0,speed-crossing*2000/60)/60;
    }
    if (travel<=foeRoom) return null;
  }
  const lane=landingBelow(self,{...foe,x:foe.x+sign*travel},map,upperId,false,200);
  return lane && {...lane,lateDrop:edge>170,crossing};
}

// A standing finisher can send the target off the *next* edge into a pit.
// Recover to its return deck instead of awakening and following them down.
function returnDeck(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.lineId !== foe.lineId || !freeGround.has(self.state) ||
      self.canNotJumpTime > 0 || Math.abs(self.vx) > 50 || !standHit.test(foe.state)) return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!shelf(floor)) return null;
  const sign = Math.sign(foe.x-self.x), speed = foe.vx*sign;
  const edge = sign > 0 ? floor.end : floor.start;
  const room = (edge[0]-foe.x)*sign;
  if (speed < 500 || room < 0 || room > speed*.066-5 || !bungeeBeyondEdge(map,floor,sign)) return null;
  const pit = map.lines.find(line=>isBungee(line) && line.start[1] < self.y &&
    Math.abs((sign>0 ? line.start : line.end)[0]-edge[0]) < 2 && Math.abs(line.start[2]-self.z) < 35);
  const deck = map.lines.find(line=>line.lineId===pit?.nativeFields?.TELEPORT_LINE);
  if (!shelf(deck) || deck.start[1]-self.y < 90 || deck.start[1]-self.y > 275 ||
      Math.abs(deck.start[2]-self.z) > 35 || self.x < deck.start[0]+80 || self.x > deck.end[0]-80) return null;
  const center = (deck.start[0]+deck.end[0])/2;
  if ((center-self.x)*sign < 750) return null;
  return {floor:floor.lineId,pit:pit.lineId,deck:deck.lineId,sign,center,outer:self.x};
}

function avoidPit(self,foe,map,route,age) {
  const {floor,pit,deck,sign,center,outer} = route;
  const foeFloor = foe.lineId ?? foe.lastTouchLineId;
  if (age > 380 || (foeFloor!==pit && foeFloor!==deck && (age>5 || foeFloor!==floor || !standHit.test(foe.state))))
    return null;
  if (route.perch) {
    if (self.grounded && self.lineId===route.perch.line) {
      // Keep the high ground through the roll and its protected exit.
      return isStandupRolling(foe) || foe.forceInvincible>0 ? [] : null;
    }
    if (self.grounded) return self.lineId===deck && isStandupRolling(foe) ? ['UP'] : null;
    return (route.perch.x-self.x)*sign > 0 ? [sign>0?'RIGHT':'LEFT'] : [];
  }
  if (!self.grounded) return age<55 ? [] : null;
  if (self.lineId===floor && age<=3) return ['UP'];
  if (self.lineId!==deck) return null;
  if (foeFloor===pit && !foe.grounded) return [];
  if (foeFloor===deck) {
    // On a roll use the next shelf for vertical clearance, leaving room to
    // stop before its edge. Hand attacks and other recoveries back immediately.
    if (isStandupRolling(foe) && self.canNotJumpTime<=0) {
      const ledge = map.lines.find(line=>shelf(line) && line.start[1]-self.y>=260 &&
        line.start[1]-self.y<=325 && Math.abs(line.start[2]-self.z)<35 &&
        line.end[0]-line.start[0]>=300 && self.x>=line.start[0]-35 && self.x<=line.end[0]+35);
      if (!ledge) return null;
      route.perch = {line:ledge.lineId,x:(sign>0 ? ledge.start[0] : ledge.end[0])+sign*145};
      return ['UP'];
    }
    if (!/^RSI_DAMAGE_AIR_DOWN(?:_LANDING)?$/.test(foe.state)) return null;
  }
  // Feint along the outside of the deck, clear of the return point.
  if ((center-self.x)*sign <= 625) route.back = true;
  if ((self.x-outer)*sign <= 0) route.back = false;
  return [(route.back ? -sign : sign)>0?'RIGHT':'LEFT'];
}

// LK can either reach the falling target with 2X or run under it.
export function createLkFallingPickup() {
  let lowerRun,upperExit,carry;
  function reset() { lowerRun=upperExit=carry=null; }
  function keys(self,opponent,map,frame,previous,sign,forward,away,gap,dy) {
    // When ZZZ pushes GM off a short ledge, the first rising frames of
    // air stagger pass over 2X. Let the fourth slash carry LK off the
    // edge, fast-fall without steering and jab from the lower floor.
    if (!lowerRun && !upperExit && !carry && map?.lines && self.state==='RSI_COMBO_ZZZ' && self.grounded &&
        self.facing===sign && opponent.professionId==='GM' && opponent.facing===-sign &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.grounded && opponent.vy>500 &&
        opponent.vx*sign>0 && gap>=75 && gap<=110 && dy>=-60 && dy<=-30 &&
        !previous.includes('Z') && opponent.lastTouchLineId!=null) {
      const upper=map.lines.find(l=>l.lineId===self.lineId);
      const lower=surfaceBelow(map,opponent.x,self.y,opponent.z,25);
      const room=upper && (upper[sign>0?'end':'start'][0]-self.x)*sign;
      if (normalFloor(upper) && normalFloor(lower) && room>=20 && room<=90 && gap>=room &&
          Math.abs(upper.end[1]-upper.start[1])<8 && Math.abs(lower.end[1]-lower.start[1])<8 &&
          self.y-lower.start[1]>=230 && self.y-lower.start[1]<=270 &&
          lower.lineId===opponent.lastTouchLineId &&
          surfaceBelow(map,opponent.x+sign*250,self.y,opponent.z,25)===lower)
        carry={target:opponent.id,sign,upper:self.lineId,lower:lower.lineId,start:frame,last:frame-1};
    }
    if (carry) {
      const route=carry;
      carry=null;
      if (frame!==route.last+1 || frame-route.start>29 || opponent.id!==route.target ||
          sign!==route.sign || self.facing!==sign || gap>180 || Math.abs(self.z-opponent.z)>25 ||
          self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
          self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
          opponent.state!=='RSI_DAMAGE_AIR_SMALL' || opponent.grounded || opponent.skillId!=null ||
          opponent.invincible || opponent.forceInvincible>0 || opponent.superArmor ||
          opponent.manaBreak?.pendingDown || opponent.manaBreak?.active ||
          opponent.buffs?.some(b=>b.templateId===238)) return null;
      let held;
      if (!self.grounded && ['RSI_COMBO_ZZZZ','RSI_JUMP_DOWN'].includes(self.state))
        held=['DOWN'];
      else if (self.grounded && self.lineId===route.upper && self.state==='RSI_COMBO_ZZZ')
        held=previous.includes('Z')?[]:['Z'];
      else if (self.grounded && self.lineId===route.upper && self.state==='RSI_COMBO_ZZZZ')
        held=[];
      else if (self.grounded && self.lineId===route.lower && freeGround.has(self.state) && opponent.vy<0) {
        if (dy<=185 && !self.canNotAttackTime && !previous.includes('Z')) return ['Z'];
        held=[forward];
      } else return null;
      route.last=frame;
      carry=route;
      return held;
    }
    // When dropping through a runner near an open lip, brake in the
    // air. Let the two bodies cross before turning to push inland.
    if (!lowerRun && !upperExit && self.superArmor && self.state==='RSI_JUMP_DOWN' &&
        !self.grounded && opponent.grounded && self.lastTouchLineId===opponent.lineId &&
        opponent.professionId==='RF' && ['RSI_DASH','RSI_DASH_END','RSI_WALK','RSI_WAIT'].includes(opponent.state) &&
        self.facing===opponent.facing && self.vx*self.facing>720 && self.vy<=0 &&
        !self.inputLock && !self.hitStop && !self.worldStop && !self.buffControls?.inputBlock &&
        !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
        gap<45 && Math.abs(self.z-opponent.z)<25 &&
        self.y-opponent.y>150 && self.y-opponent.y<220 &&
        (!previous.length || previous.includes('DOWN'))) {
      const d=self.facing,deck=map.lines.find(l=>l.lineId===opponent.lineId);
      const lip=d>0?deck?.end:deck?.start,inner=d>0?deck?.start:deck?.end;
      if (normalFloor(deck) && (d>0?deck.nextLine:deck.beforeLine)===-1 &&
          (lip[0]-self.x)*d>100 && (lip[0]-self.x)*d<300 && (self.x-inner[0])*d>470 &&
          Math.abs(deck.end[1]-deck.start[1])<10)
        return (self.x-opponent.x)*d>10 ? [forward] : [];
    }
    // After a dash crosses the defender on the way down, the first
    // falling frame can turn and slash together. Turning alone gives
    // the defender a free input on landing.
    if (!lowerRun && !upperExit && !self.inputLock && !self.worldStop && !self.hitStop &&
        self.skillId==null && !self.buffControls?.inputBlock && !self.canNotAttackTime &&
        !self.manaBreak?.active && Math.abs(self.z-opponent.z)<25 && self.state==='RSI_JUMP_DOWN' && !self.grounded && self.lineId==null &&
        self.facing===-sign && self.vx*sign< -950 && self.vy<0 && previous.includes(forward) &&
        gap>10 && gap<55 && self.y-opponent.y>=135 && self.y-opponent.y<175 &&
        opponent.professionId==='RF' && opponent.grounded && opponent.lineId!=null &&
        self.lastTouchLineId===opponent.lineId && Math.abs(opponent.vx)<10 &&
        opponent.state==='RSI_DAMAGE_SMALL_BACK' && !opponent.superArmor && !opponent.invincible &&
        !(opponent.forceInvincible>0) && !opponent.manaBreak?.pendingDown && !previous.includes('Z')) return [forward,'Z'];
    // A distant rising body will land before an air slash reaches it.
    // Restart the dash early, cross the lip and meet it from below.
    if (!lowerRun && self.grounded && self.state==='RSI_WALK' && self.facing===sign &&
        !self.buffControls?.dashBlock && !self.buffControls?.inputBlock && previous.includes(forward) &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.grounded && !opponent.superArmor &&
        !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.manaBreak?.pendingDown &&
        dy<0 && dy>=-140 && gap>=480 && gap<=590 && Math.abs(self.z-opponent.z)<25 &&
        opponent.vy>350 && Math.abs(opponent.vx)<30) {
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      const floor=surfaceBelow(map,opponent.x,opponent.y,opponent.z);
      if (normalFloor(deck) && normalFloor(floor) && floor.lineId===opponent.lastTouchLineId &&
          self.y-floor.start[1]>=240 && self.y-floor.start[1]<=285 &&
          (opponent.x-(sign>0?deck.end:deck.start)[0])*sign>=0 &&
          (opponent.x-(sign>0?floor.start:floor.end)[0])*sign>=300) {
        lowerRun={map,frame,sign,upper:self.lineId,lower:floor.lineId};
        return [];
      }
    }
    // A defensive burst can erase the second dash hit. Jump back onto
    // the upper deck as soon as the dash is fast enough to reach it.
    if (upperExit && (frame-upperExit.frame>100 || upperExit.map!==map)) upperExit=null;
    if (upperExit &&
        opponent.state==='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE' && opponent.professionId==='GM' &&
        self.state==='RSI_DASH' && self.grounded && self.lineId===upperExit.lower && self.facing===-sign &&
        self.canNotJumpTime<=0 && !self.buffControls?.jumpBlock && !previous.includes('UP') &&
        self.vx*sign< -600 && opponent.mp>=200 && gap<260 && !self.buffControls?.inputBlock &&
        upperExit.sign===sign && !self.hitStop && !self.worldStop && !self.inputLock) {
      upperExit=null;
      return [away,'UP'];
    }
    if (lowerRun) {
      const run=lowerRun,age=frame-run.frame;
      if (age<=26 && run.map===map && sign===run.sign && !opponent.grounded && self.skillId==null &&
          /^(?:ESSI_SWORD_WAIT|RSI_(?:WAIT|WALK|DASH|DASH_JUMP|JUMP_DOWN))$/.test(self.state) &&
          !self.buffControls?.dashBlock && !self.buffControls?.inputBlock && !self.hitStop &&
          !self.worldStop && !self.inputLock && !opponent.invincible && !(opponent.forceInvincible>0) &&
          !opponent.superArmor && !opponent.manaBreak?.pendingDown &&
          opponent.lastTouchLineId===run.lower && opponent.state==='RSI_DAMAGE_AIR_SMALL') {
        if (self.state==='RSI_DASH' && self.grounded && self.lineId===run.upper && gap<510) {
          const landing=surfaceBelow(map,self.x+sign*260,self.y,self.z);
          if (landing?.lineId!==run.lower) { lowerRun=null; return null; }
          return [forward,'DOWN'];
        }
        // With a speed buff LK can reach the lower floor while the
        // target is still too high for dash Z. Rise under it instead
        // of running past. Check the jump actually began before Z.
        if (run.lift && self.state==='RSI_DASH_JUMP' && self.vy>0 && !previous.includes('Z')) {
          lowerRun=null;
          return ['Z'];
        }
        if (!run.lift && self.state==='RSI_DASH' && self.grounded && self.lineId===run.lower &&
            gap>=85 && gap<165 && dy>210 && dy<280 && opponent.vy<=0 && opponent.vy> -400 &&
            self.vx*sign>900 && self.canNotJumpTime<=0 && !self.buffControls?.jumpBlock &&
            !previous.includes('UP')) {
          run.lift=true;
          return ['UP'];
        }
        if (self.state==='RSI_DASH' && self.grounded && self.lineId===run.lower &&
            gap<=230 && gap>=170 && dy>=125 && dy<=200 && opponent.vy< -300) {
          upperExit={map,sign,frame,lower:run.lower};
          lowerRun=null;
          return [forward,'Z'];
        }
        return [forward];
      }
      lowerRun=null;
    }
    // If the last smash launches across an open lip, the runway has
    // to be crossed before the victim lands on the next floor.
    if (self.grounded && !self.buffControls?.dashBlock && !self.buffControls?.inputBlock &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.grounded &&
        !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.superArmor &&
        !opponent.manaBreak?.pendingDown && Math.abs(self.z-opponent.z)<25 &&
        opponent.vy<0 && Math.abs(opponent.vx)<30 && dy<0 && dy> -255 && gap>=95 && gap<=320 &&
        self.facing===sign && opponent.lastTouchLineId!=null && self.lineId!==opponent.lastTouchLineId &&
        (self.state==='RSI_WAIT' || self.state==='RSI_DASH' || self.state==='RSI_WALK')) {
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      const floor=surfaceBelow(map,opponent.x,opponent.y,opponent.z);
      if (normalFloor(deck) && normalFloor(floor) && floor.lineId===opponent.lastTouchLineId &&
          self.y-floor.start[1]>=250 && self.y-floor.start[1]<=340 &&
          (opponent.x-(sign>0?deck.end:deck.start)[0])*sign>=0) {
        if (self.state==='RSI_WALK') return [];
        return self.state==='RSI_DASH' ? [forward,'DOWN'] : [forward];
      }
    }
    // The normal five-frame slash projection attacks too early here.
    // Start the dive when the falling body is within an X of the blade.
    if (!self.grounded && self.state==='RSI_DASH_JUMP' && !self.downForce &&
        self.vy<0 && self.vx*sign>1000 && self.facing===sign && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
        !opponent.grounded && !opponent.invincible && !opponent.superArmor && !(opponent.forceInvincible>0) &&
        !opponent.manaBreak?.pendingDown && opponent.vy< -400 && Math.abs(opponent.vx)<30 &&
        self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lastTouchLineId && gap>175 && gap<260 &&
        Math.abs(dy)<30 && Math.abs(self.z-opponent.z)<25 && !previous.includes('X')) {
      const floor=surfaceBelow(map,opponent.x,opponent.y,opponent.z);
      if (normalFloor(floor) && floor.lineId===self.lastTouchLineId &&
          self.y-floor.start[1]>200 && self.y-floor.start[1]<295)
        return gap<=210 ? ['DOWN','X'] : [forward];
    }
    // LK can reach the lower floor before the target. Start the
    // standing blade during the fall so its active frames meet the
    // body before the landing can be cancelled into a skill.
    if (self.grounded && self.lineId!=null && !opponent.grounded &&
        self.lineId===opponent.lastTouchLineId && self.facing===sign &&
        (self.state==='RSI_WALK' || self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WAIT') &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && gap>=60 && gap<=130 && Math.abs(self.z-opponent.z)<25 &&
        dy>140 && dy<185 && opponent.vy>=-850 && opponent.vy<=-650 &&
        !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.superArmor &&
        !opponent.manaBreak?.pendingDown && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.buffControls?.inputBlock && !previous.includes('Z')) return ['Z'];
    // The last dash jump slash can leave RF directly overhead. At the
    // end of recovery, a rising cut goes over the falling body.
    if (opponent.professionId==='RF' && self.grounded && !opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lastTouchLineId && gap<30 &&
        Math.abs(self.z-opponent.z)<30 && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
        dy>80 && dy<245 && opponent.vy< -1100 && !opponent.superArmor && !opponent.invincible &&
        !(opponent.forceInvincible>0) && !opponent.manaBreak?.pendingDown && !self.hitStop && !self.worldStop &&
        !self.inputLock &&
        (self.state==='RSI_WAIT' || self.state==='ESSI_ESK_DASH_JUMP_ZZZ_LANDING'))
      return previous.includes('Z') ? [] : ['Z'];
    return null;
  }
  return {keys,reset};
}

// After the fourth Z has carried Raven beyond the lip, jumping toward
// a higher stair gives him a free landing. Keep the chase on the launch
// line until jump X can both clear the lip and reach the lower deck.
function gmLaunchDrop(self,foe,map,frame) {
  const sign=self.facing, gap=(foe.x-self.x)*sign, dy=foe.y-self.y;
  if (!self.grounded || self.state!=='RSI_WAIT' || self.lineId==null ||
      foe.grounded || foe.state!=='RSI_DAMAGE_AIR_UP' || foe.knockdown?.activated ||
      self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.buffControls?.jumpBlock ||
      self.buffControls?.attackBlock || Math.abs(self.z-foe.z)>25 || gap<190 || gap>215 ||
      dy<275 || dy>305 || foe.vy<830 || foe.vy>1040 || foe.vx*sign<400 || foe.vx*sign>540) return null;
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(upper) || Math.abs(upper.start[1]-upper.end[1])>6 ||
      Math.abs(upper.start[2]-upper.end[2])>25) return null;
  const lip=(sign>0?upper.end:upper.start)[0], room=(lip-self.x)*sign;
  if (room<105 || room>138 || (foe.x-lip)*sign<60) return null;
  const lower=clearDropDeck(map,upper,sign,360);
  if (!lower || lower.lineId!==foe.lastTouchLineId || Math.abs(lower.start[1]-lower.end[1])>6 ||
      Math.abs(lower.start[2]-lower.end[2])>25 || Math.abs(self.y-lower.start[1]-240)>10) return null;
  return {sign,start:frame,upper:upper.lineId,lower:lower.lineId,launchDrop:true,deep:true};
}

// Follow a confirmed standing string over an upper lip. The lower floor has to
// extend beyond the target; a jump X onto a standing opponent can knock it down.
export function createSwordSparringDrop(profession) {
  let lift, upperId, lastHit, lastHitState, route, crossing, recovery, gmLaunch, gmSlip, lateThird;
  function reset() { lift=null; lateThird = -Infinity; upperId = null; lastHit = -Infinity; lastHitState = null; route = crossing = recovery = gmLaunch = gmSlip = null; }
  reset();
  function keys(self, foe, events, map, frame, previous, exchange) {
    if (exchange || self.hp <= 0 || foe.hp <= 0 || self.skillId != null || self.buffControls?.inputBlock ||
        self.state.startsWith('RSI_DAMAGE_') || foe.superArmor ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown) { reset(); return null; }
    if (recovery) {
      const next = avoidPit(self,foe,map,recovery,frame-recovery.start);
      if (next!==null) return next;
      reset();
    }
    if (foe.invincible || foe.forceInvincible > 0) { reset(); return null; }
    for (const e of events) {
      if (e.type !== 'hit' || e.actorId !== self.id || e.targetId !== foe.id || e.amount <= 0 ||
          e.guarded || e.countered || e.origin?.kind !== 'character' || e.origin.skillId != null) continue;
      if (profession==='LK' && !route && e.origin.state==='RSI_COMBO_ZZZ' && upperId===self.lineId &&
          self.grounded && !foe.grounded && standHit.test(foe.state)) lateThird=frame;
      // Dash ZZ can be the first grounded hit of an aerial pickup.
      // The defender has already slipped off the deck on this tick,
      // so waiting for a standing reaction misses the downward X.
      if (profession==='LK' && foe.professionId==='LK' && !route && e.origin.state==='RSI_DASH_COMBO_ZZ' &&
          self.grounded && self.lineId!=null && !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
          !foe.knockdown?.activated && foe.vy>0 && foe.vx*self.facing>0 && Math.abs(self.y-foe.y)<=65) {
        const lane=landingBelow(self,foe,map,self.lineId);
        if (lane && foe.lastTouchLineId===lane.lower && foe.x*lane.sign-lane.lip<=12)
          route={...lane,start:frame,pickup:false,swung:false,dashEdge:true};
      }
      // Dash Z can catch an airborne target before LK leaves the deck.
      // Keep the neutral jab input through the fall to avoid dash jump Z.
      if (profession==='LK' && route && e.origin.state==='RSI_DASH_COMBO_Z' &&
          !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' && self.grounded &&
          self.lineId===route.upper) route.dashJabAt=frame;
      // A third dash Z can carry LK past the victim while both fall.
      // Remember the lip until the push boxes have separated again.
      crossing = null;
      lift=profession==='GM' && foe.professionId==='RF' && e.origin.state==='ESI_COMBO_ZZZZ' &&
        foe.state==='RSI_DAMAGE_AIR_UP' ? {frame,target:foe.id} : null;
      if (gmLaunch && e.origin.state!=='ESI_COMBO_ZZZZ') gmLaunch=null;
      if (profession === 'LK' && route && !route.swung && e.origin.state === 'ESSI_KNIGHT_DASH_COMBO_Z3' &&
          self.grounded && self.lineId === route.upper && !foe.grounded &&
          foe.lastTouchLineId === route.lower && standHit.test(foe.state)) {
        crossing = {...route,until:frame+10};
        route = null;
      }
      // The defender can keep a standing hit reaction briefly after leaving the lip.
      if (profession === 'LK' && route && !route.swung && e.origin.state === 'RSI_COMBO_ZZZ' &&
          !foe.grounded && standHit.test(foe.state)) {
        const speed = Math.max(0,self.vx*route.sign);
        // The jab loses 2000 units/s of ground speed each second. Preserve the
        // drop when the remaining motion carries LK beyond the lip.
        const travel = speed*speed/4000+speed/120;
        if (self.grounded ? travel >= route.lip-self.x*route.sign+8 : self.lastTouchLineId === route.lower)
          route.lipHit = {serial:foe.stateSerial,until:frame+3};
        // A short slide leaves LK just inside the lip. The pending third
        // jab, dash Z, air Z and landing Z can add 40.125 before ZZ.
        // Cancel into one dash step when that string would knock down.
        else if (self.grounded && self.lineId===route.upper && self.facing===route.sign &&
            foe.lastTouchLineId===route.lower && foe.knockdown?.now+40.125>=foe.knockdown?.max &&
            !foe.knockdown.activated && speed>0 && route.lip-self.x*route.sign<=65 &&
            Math.abs(self.y-foe.y)<=20 && !previous.includes('X')) {
          route.lipHit = {serial:foe.stateSerial,until:frame+3};
          route.stepAt = frame;
        }
      }
      if (route && e.origin.state === 'RSI_JUMP_COMBO_X' && /^RSI_DAMAGE_AIR_(?:DOWN$|FLY_)/.test(foe.state))
        route.pickup = true;
      if (route && e.origin.state === 'RSI_COMBO_Z' && self.lineId === route.lower) { reset(); return null; }
      // A standing jab can connect immediately after the target walks off
      // the lip. Its reaction stays a standing hit while it falls.
      if (profession === 'GM' && !route && e.origin.state === 'RSI_COMBO_Z' &&
          self.grounded && !foe.grounded && standHit.test(foe.state) &&
          self.y-foe.y > 25 && self.y-foe.y < 80) {
        const lane = landingBelow(self,foe,map,self.lineId,true);
        if (lane && foe.lastTouchLineId === lane.lower && foe.x*lane.sign-lane.lip <= 7)
          route = {...lane,start:frame,fallingJab:true};
      }
      if (route?.fallingJab && e.origin.state === 'RSI_JUMP_COMBO_Z') {
        reset();
        return null;
      }
      if (self.grounded && foe.grounded && self.lineId === foe.lineId && standHit.test(foe.state)) {
        upperId = self.lineId;
        lastHit = frame;
        lastHitState = e.origin.state;
        gmSlip = profession==='GM' && lastHitState==='ESI_COMBO_ZZ' && gmSlipAfterSecond(self,foe,map);
      }
    }
    if (!route && !standHit.test(foe.state) && foe.state !== 'RSI_DAMAGE_AIR_SMALL') {
      upperId = null;
      lastHit = -Infinity;
    }
    if (!route && gmSlip && frame-lastHit<=38 && self.grounded && upperId===self.lineId) {
      if (frame-lastHit<3) return [];
      if (foe.grounded || (foe.x-self.x)*self.facing>71 ||
          (self.state!=='RSI_WALK' && self.state!=='RSI_WAIT')) return [self.facing>0?'RIGHT':'LEFT'];
      gmSlip=false;
    }
    if (!route && profession === 'LK' && frame-lastHit<=11 && lastHitState==='RSI_COMBO_ZZZ' &&
        upperId===self.lineId && !previous.includes('UP') && self.inputLock<=0 && self.worldStop<=0 && self.hitStop<=0) {
      if (lkWalkToDrop(self,foe,map,upperId)) return [self.facing>0?'RIGHT':'LEFT'];
      const lane = frame-lastHit<=6 && returnDeck(self,foe,map);
      if (lane) {
        recovery = {...lane,start:frame};
        return ['UP'];
      }
    }
    if (!route && profession==='GM' && frame-lastHit<=10 && lastHitState==='ESI_COMBO_ZZZ' &&
        upperId===self.lineId && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0) {
      const prep=gmLipPrep(self,foe,map,previous);
      if (prep) {
        if (prep.includes('UP')) route={start:frame,sign:self.facing,brake:true};
        if (prep.includes('Z')) gmLaunch={line:upperId,until:frame+60};
        return prep;
      }
    }
    if (lift && !route && frame-lift.frame<=30 && lift.target===foe.id && !self.hitStop &&
        !self.worldStop && !self.inputLock && !previous.includes('UP'))
      route=gmLaunchDrop(self,foe,map,frame);
    if (gmLaunch && frame<=gmLaunch.until && !route) {
      const chase=gmLipChase(self,foe,previous,gmLaunch.line,map);
      if (chase) return chase;
    }
    if (!route && profession === 'GM' && frame - lastHit <= 5 &&
        /^(?:ESI|RSI)_COMBO_ZZZ$/.test(lastHitState) && !previous.includes('UP') &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0) {
      const lane = gmHopBeforeLedgeDrop(self,foe,map,upperId);
      if (lane) {
        route = {...lane,start:frame,pickup:false,swung:false,hop:true};
        return ['UP',lane.sign > 0 ? 'RIGHT' : 'LEFT'];
      }
    }
    if (!route && frame - lastHit <= 38 && self.grounded && self.lineId === upperId &&
        !foe.grounded && foe.state === 'RSI_DAMAGE_AIR_SMALL') {
      const lane = landingBelow(self,foe,map,upperId) ?? (frame-lateThird<=8 && lkDeepDrop(self,foe,map));
      if (lane) route = {...lane, start:frame, pickup:false, swung:false};
    }
    if (crossing && frame > crossing.until) crossing = null;
    if (crossing && !self.grounded && !foe.grounded && !foe.knockdown?.activated &&
        self.lastTouchLineId === crossing.lower && foe.lastTouchLineId === crossing.lower &&
        self.state === 'RSI_JUMP_DOWN' && foe.state === 'RSI_DAMAGE_AIR_SMALL' &&
        self.facing === -crossing.sign && self.x*crossing.sign > crossing.lip && foe.x*crossing.sign < crossing.lip &&
        self.vy < 0 && foe.vy > 0 && !previous.includes('X') &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0) {
      const gap = (foe.x-self.x)*self.facing, dy = foe.y-self.y;
      const lower = map.lines.find(line=>line.lineId===crossing.lower);
      const room = shelf(lower) ? ((self.facing>0 ? lower.end[0] : lower.start[0])-foe.x)*self.facing : 0;
      if (gap >= 55 && gap <= 85 && dy >= -12 && dy <= 25 && room >= 225 &&
          self.y-crossing.y >= 175 && self.y-crossing.y <= 215 && Math.abs(self.z-foe.z) <= 35) {
        // Another air Z would put the victim back on the upper deck.
        route = {...crossing,sign:self.facing,start:frame,swung:true,crossed:true};
        crossing = null;
        return ['DOWN','X'];
      }
    }
    if (!route) return null;
    const forward = route.sign > 0 ? 'RIGHT' : 'LEFT';
    if (route.launchDrop && !route.pickup) {
      if (frame-route.start>22 || self.facing!==route.sign || foe.grounded || foe.knockdown?.activated ||
          !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(foe.state) || Math.abs(self.z-foe.z)>25 ||
          self.buffControls?.attackBlock || self.buffControls?.jumpBlock) { reset();return null; }
      if (self.grounded && self.lineId===route.upper && freeGround.has(self.state))
        return [forward,'UP'];
      if (self.state==='RSI_JUMP_UP' && self.vy>0) {
        if (foe.y-self.y>225) return [forward];
        const gap=(foe.x-self.x)*route.sign;
        if (gap>=165 && gap<=205 && !previous.includes('X')) return [forward,'DOWN','X'];
      }
      if (self.state==='RSI_JUMP_COMBO_X') return [forward,'DOWN'];
      reset();return null;
    }
    if (route.brake) {
      if (!self.grounded && frame-route.start<=3 && standHit.test(foe.state)) return [forward,'DOWN'];
      reset();
      return null;
    }
    if (route.fallingJab) {
      // This first ledge hit can become a brief airborne stagger. Use a
      // neutral Down and neutral Z so the retap cannot start a dash jump.
      if (frame-route.start <= 7 && foe.state === 'RSI_DAMAGE_AIR_SMALL') route.airDrop = true;
      const airStagger = route.airDrop && foe.state === 'RSI_DAMAGE_AIR_SMALL';
      if (frame-route.start > 48 || (!standHit.test(foe.state) && !airStagger) || foe.knockdown?.activated ||
          (foe.lineId ?? foe.lastTouchLineId) !== route.lower ||
          Math.abs(self.z-foe.z) > 45 || self.grounded && self.lineId !== route.upper) {
        reset();
        return null;
      }
      if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return [];

      if (airStagger) {
        if (self.grounded) {
          if (!freeGround.has(self.state)) return [forward];
          return previous.includes('DOWN') ? [] : ['DOWN'];
        }
        const height = self.y-foe.y;
        const ahead = (foe.x-self.x)*self.facing;
        if (self.state === 'RSI_JUMP_DOWN' && height >= 15 && height <= 100 &&
            ahead >= 20 && ahead <= 140 && !previous.includes('Z')) return ['Z'];
        return ['DOWN'];
      }
      if (self.grounded) return freeGround.has(self.state) ? ['DOWN',forward] : [forward];
      const height = self.y-foe.y;
      const gap = Math.abs(foe.x-self.x);
      const toward = gap < 1 ? forward : foe.x > self.x ? 'RIGHT' : 'LEFT';
      if (foe.grounded && self.state === 'RSI_JUMP_DOWN' && height >= 125 && height <= 175 &&
          gap <= 120 && !previous.includes('Z')) return [toward,'Z'];
      if (self.state === 'RSI_JUMP_COMBO_Z') return ['DOWN'];
      return gap > 100 ? [toward,'DOWN'] : ['DOWN'];
    }
    // Quick-fall the dash jump onto the current deck to avoid the dash jab's
    // recovery. Keep the ordinary inputs once the landing is grounded until
    // the victim actually crosses the edge.
    if (route.hop && foe.grounded && foe.lineId === route.upper &&
        frame-route.start <= (route.lateDrop ? Math.max(14,route.crossing) : 10) && standHit.test(foe.state)) {
      if (!self.grounded) return [forward,'DOWN'];
      // A late crossing can eat the buffered Z. Walk as the power landing ends.
      if (route.lateDrop) return frame-route.start>=8 ? [forward] : [];
      return null;
    }
    const fromLip = route.lipHit && frame <= route.lipHit.until &&
      route.lipHit.serial === foe.stateSerial && !foe.grounded && standHit.test(foe.state);
    if (frame - route.start > 75 || Math.abs(self.z - foe.z) > 45 || foe.grounded ||
        self.grounded && self.lineId !== route.upper && self.lineId !== route.lower ||
        (!fromLip && !(route.pickup ? /^RSI_DAMAGE_AIR_(?:DOWN$|FLY_)/ : /^RSI_DAMAGE_AIR_SMALL$/).test(foe.state))) {
      reset(); return null;
    }
    if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return [];
    const gap = (foe.x - self.x) * route.sign;
    const lord = profession === 'LK';
    // A confirmed third jab after the target crossed the lip adds a
    // second rising arc. Keep forward through that last grounded frame.
    const lateJab = lord && route.lipHit!=null;
    if (route.dashJabAt!=null && frame-route.dashJabAt<=16 && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        ['RSI_DASH_COMBO_Z','RSI_DASH_COMBO_ZZ','RSI_JUMP_DOWN'].includes(self.state))
      return previous.includes('Z') ? [] : ['Z'];
    if (self.grounded && self.lineId === route.upper) {
      // A crossing during the third jab's cancel window can swallow
      // the reverse tap, leaving LK in the fourth swing above the target.
      if (lord && lastHitState==='RSI_COMBO_ZZZ' && self.state==='RSI_COMBO_ZZZ' &&
          frame===route.start && foe.vy>=600 && self.animationTime>=.24 && self.animationTime<=.29)
        return [route.sign>0?'LEFT':'RIGHT'];
      if (route.stepAt!=null && frame-route.stepAt<=8) {
        const age=frame-route.stepAt;
        if (age===0) return ['X'];
        if (age===2) return [route.sign>0?'LEFT':'RIGHT'];
        if (age<4) return [];
        // Release forward before crossing so the fall accepts Down X
        // instead of becoming a dash jump.
        return age===4 ? [forward] : ['DOWN'];
      }
      // If ZZ slides the defender off as ZZZ's blade passes, cancel the miss
      // into dash Z before the falling target leaves the standing hitbox.
      if (lord && lastHitState==='RSI_COMBO_ZZ' && self.state==='RSI_COMBO_ZZZ' &&
          self.animationTime>=.225 && self.animationTime<.325 && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
          foe.lastTouchLineId===route.lower && foe.vy>=350 && gap>=55 && gap<=85 &&
          route.lip-self.x*route.sign<=80 && self.facing===route.sign) {
        if (frame-route.start===1) return [];
        if (frame-route.start===3) return ['Z'];
      }
      if (route.lateDrop && route.lip-self.x*route.sign>70) return [forward];
      if (route.hop) return [forward,'DOWN'];
      if (freeGround.has(self.state)) return ['DOWN',forward];
      // A short release during the opening swing can register the next
      // forward sample as a new dash. Carry the direction over the lip
      // while the target is already falling into the downward blade.
      // An armed double tap has already consumed that timer. Release it
      // before crossing, or the falling X becomes a dash jump attack.
      if (lord && !lateJab && self.state==='RSI_COMBO_ZZZ' && self.animationTime<=.1 &&
          foe.vy<0 && gap<=165 && previous.includes(forward) &&
          !self.doubleHeldDirections?.includes(forward)) return [forward];
      // Release forward before the jab carries LK off the lip. Holding it
      // across this crossing can turn the intended downward X into a dash jump X.
      if (lord && gap > (lateJab ? 155 : 150) && route.lip - self.x*route.sign < 28) return [];
      return [forward];
    }
    if (!self.grounded) {
      const drive = route.deep || route.hop || gap > 80 ? [forward] : [];
      if (!route.swung && !fromLip && self.state === 'RSI_JUMP_DOWN' && self.facing === route.sign) {
        const y = self.y - route.y, dy = foe.y - self.y;
        if (route.deep && frame-route.start===2 && gap>=70 && gap<=115 && dy>=-5 && dy<=50 && !previous.includes('X')) {
          route.swung=true;
          return ['DOWN','X',forward];
        }
        // If the target has stopped sliding and is already descending
        // beside GM as she leaves the lip, X will pass above the fall.
        if (!lord && route.hop && self.vy>-100 && foe.vy<=-350 &&
            Math.abs(foe.vx)<=1 && Math.abs(dy)<=16 && gap>=55 && gap<=90 &&
            !previous.includes('Z')) {
          reset();
          return ['Z'];
        }
        if ((!route.hop || self.vy <= -100) && y >= (lord ? 155 : 135) && y <= 220 && dy >= -12 && dy <= (lateJab ? 48 : lord ? 45 : 70) &&
            gap >= 45 && gap <= (lord ? 165 : 140) && !previous.includes('X')) {
          route.swung = true;
          return ['DOWN','X',...drive];
        }
      }
      return ['DOWN',...drive];
    }
    if (!route.pickup) { reset(); return null; }
    // Carry forward through contact, then release on the landing to
    // stop the walk before it crosses the falling target.
    if (route.deep && self.state==='RSI_JUMP_COMBO_X') return [forward,'DOWN'];
    if (route.hop && self.lineId === route.lower && self.state === 'RSI_JUMP_LANDING') return [forward,'DOWN'];
    if (self.facing !== route.sign || gap > 160) return [forward];
    // The third jab can pop LK higher on the way off the lip. If the
    // landing Z hits too high, LK can act before ZZ. Keep the early Z
    // on a lower fall, where it already connects into standing stagger.
    if (!lord && !route.hop && (foe.professionId==='RF' ||
        foe.professionId==='LK' && foe.y-self.y>220) && foe.y-self.y+foe.vy*.10>165) return [];
    // LK's standing blade reaches the victim about six ticks after input.
    // The turned pickup connects higher and needs the first landing sample.
    // Other routes can leave time for a jump escape if they jab that early.
    if (lord && foe.y - self.y + foe.vy*.10 > (route.crossed ? 195 : 135)) return gap > 92 && !route.dashEdge ? [forward] : [];
    if (foe.vy >= 0 || self.state === 'RSI_COMBO_Z' && !route.hop) return [];
    return previous.includes('Z') ? [] : ['Z'];
  }
  return {reset,keys,recovering:()=>!!recovery};
}
