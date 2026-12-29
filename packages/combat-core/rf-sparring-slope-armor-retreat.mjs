import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining,retreatArc} from './sparring-armor-standoff.mjs';

const walkStates = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING']);
const START_SPACING = 410, SAFE_SPACING = 780, BRAKE_RESERVE = 145;
const length = floor=>Math.hypot(floor.end[0]-floor.start[0],floor.end[2]-floor.start[2]);
const grade = floor=>(floor.end[1]-floor.start[1])/length(floor);

function continuation(map,floor,sign) {
  const next = joinedFloor(map,floor,sign);
  if (!next || next.end[0]<=next.start[0] || Math.abs(grade(next))>.36) return null;
  const ax = floor.end[0]-floor.start[0], az = floor.end[2]-floor.start[2];
  const bx = next.end[0]-next.start[0], bz = next.end[2]-next.start[2];
  return (ax*bx+az*bz)/(length(floor)*length(next)) >= .95 ? next : null;
}

function roomOn(map,floor,actor,sign) {
  const edge = sign < 0 ? floor.start : floor.end;
  const own = Math.hypot(actor.x-edge[0],actor.z-edge[2]);
  let total = own;
  let next = continuation(map,floor,sign);
  const seen = new Set([floor.lineId]);
  while (next && !seen.has(next.lineId) && total < SAFE_SPACING+BRAKE_RESERVE) {
    seen.add(next.lineId);
    total += length(next);
    next = continuation(map,next,sign);
  }
  return {own,total};
}

// A short downhill link can exceed the ordinary wake-up grade. Only run
// it if the entire path from the Knight to a flat braking area is joined,
// descends in one direction and stays in the same depth lane.
export function paidKnightDescent(self,foe,map,previous) {
  if (!self.grounded || !foe.grounded || self.superArmor || !walkStates.has(self.state) ||
      Math.abs(self.z-foe.z)>35 || (!foe.invincible && !(foe.forceInvincible>0))) return null;
  const away=Math.sign(self.x-foe.x);
  if (!away || Math.abs(self.x-foe.x)>=1180) return null;
  const top=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (!normalFloor(top) || Math.abs(grade(top))>.05) return null;
  const edge=line=>away>0?line.end:line.start;
  if (Math.abs(edge(top)[2]-self.z)>35 || top.end[0]<=top.start[0]) return null;
  // An immediate rise must threaten the crest. Further back, Raven can
  // still meet a rolling Knight on the high deck without giving it up.
  if ((edge(top)[0]-foe.x)*away>320) return null;
  if (top.lineId===self.lineId && (edge(top)[0]-self.x)*away>=110) return null;
  let onPath=top.lineId===self.lineId;
  let next=joinedFloor(map,top,away);
  if (!next || grade(next)*away>=-.35) return null;
  while (next && next.end[0]>next.start[0] && Math.abs(edge(next)[2]-self.z)<=35 &&
         edge(top)[1]-edge(next)[1]<=300 && grade(next)*away>=-.4 && grade(next)*away<=0) {
    onPath ||= next.lineId===self.lineId;
    if (Math.abs(grade(next))<.05) {
      if (!onPath || length(next)<BRAKE_RESERVE || (edge(next)[0]-self.x)*away<BRAKE_RESERVE) return null;
      const key=away>0?'RIGHT':'LEFT';
      return self.state==='RSI_WALK' && previous.includes(key) ? [] : [key];
    }
    next=joinedFloor(map,next,away);
  }
  return null;
}

// Waiting until an armored dash Z fits on the short flat leaves too little
// time to jump. A connected incline can support the end of Shadow Step and
// the withdrawal even when the current deck alone cannot.
export function canStepThroughKnightDash(self,foe,map,toward,gap) {
  if (foe.professionId!=='LK' || !foe.superArmor || !foe.grounded || !self.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || self.state!=='RSI_WAIT' ||
      foe.state!=='RSI_DASH_COMBO_Z' || foe.animationTime>1/120 || foe.facing!==-toward ||
      foe.vx*toward>-850 || self.skillId!=null || foe.skillId!=null || self.invincible ||
      self.forceInvincible>0 || self.superArmor || self.hitStop>0 || self.worldStop>0 ||
      self.inputLock>0 || self.buffControls?.inputBlock || gap<320 || gap>430 ||
      Math.abs(self.y-foe.y)>15 || Math.abs(self.z-foe.z)>35) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(grade(floor))>.05 ||
      roomOn(map,floor,self,-toward).total>=130) return false;
  const slope=continuation(map,floor,toward);
  return Boolean(slope && grade(slope)*toward>=.12 && roomOn(map,floor,self,toward).total>=900);
}

// Wait for the pursuer to turn in the air and start descending. Jumping
// sooner puts the rising dash jump inside LK's forward air slash.
export function canJumpPastKnightTurn(self,foe,map) {
  const sign=self.facing;
  if (self.state!=='RSI_DASH' || !self.grounded || self.vx*sign<700 || self.canNotJumpTime>0 ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.invincible || self.forceInvincible>0 || self.superArmor || self.skillId!=null ||
      foe.professionId!=='LK' || !foe.superArmor || foe.grounded || foe.skillId!=null ||
      foe.state!=='RSI_JUMP_DOWN' || foe.facing!==sign || foe.vx*sign<550 || foe.vy>=-650 ||
      Math.abs(self.z-foe.z)>35) return false;
  const gap=(self.x-foe.x)*sign, height=foe.y-self.y;
  if (gap<20 || gap>85 || height<150 || height>190) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || grade(floor)*sign>-.12 || Math.abs(grade(floor))>.36) return false;
  const landing=continuation(map,floor,sign);
  // The first part of the flight clears the slope. Leave room on the deck
  // for both touchdown and the slide before the next turn.
  return Boolean(landing && Math.abs(grade(landing))<.05 &&
    roomOn(map,floor,self,sign).total>=820);
}

// The last short stretch of a lane may have a long, connected slope
// behind it. Use the wake-up window to get off the lip. If the knight
// blocks the only exit, pass through under Shadow Step first.
export function createRfLinkedExit() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous,stepKey) {
    if (foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        self.manaBreak?.pendingDown || self.manaBreak?.active || self.hitStop>0 ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || !map?.lines) return reset();
    if (run && (run.map!==map || run.last+1!==tick || tick-run.start>120)) reset();
    // Out of hit stun on a descending bend, jumping straight up clears
    // dash Z. Crossing on takeoff would walk into it. Drift uphill only
    // after leaving the floor, then turn as the chase descends.
    if (!run && self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
        self.lineId===foe.lineId && self.facing===-foe.facing && !self.canNotJumpTime &&
        !self.buffControls?.jumpBlock && !previous.includes('UP') && self.skillId==null &&
        foe.wayOfSword?.state===-2 && foe.grounded && !foe.worldStop && foe.state==='RSI_DASH_COMBO_Z' &&
        foe.vx*foe.facing>600 && foe.animationTime<.04 && self.hp<=self.hpMax*.5 &&
        foe.mp>=foe.manaBreak?.minimumCharge && !foe.superArmor) {
      const dir=self.facing,gap=(foe.x-self.x)*dir,dz=Math.abs(self.z-foe.z);
      if (gap>=55 && gap<=100 && dz>=50 && dz<=105 && foe.y-self.y>=30 && foe.y-self.y<=65) {
        const lane=retreatArc(map,self,dir,.46);
        if (lane?.reach>=900 && grade([...lane.lines][0])*dir>.35) {
          run={map,last:tick,start:tick,over:true,dir,held:dir>0?'RIGHT':'LEFT',lane};
          return ['UP'];
        }
      }
    }
    if (run?.over) {
      if (tick-run.start>80 || self.skillId!=null || foe.skillId!=null || foe.superArmor ||
          self.grounded && !walkStates.has(self.state) ||
          !self.grounded && !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      if (self.grounded) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (!run.lane.lines.has(floor) || Math.hypot(self.x-foe.x,self.z-foe.z)>=540 ||
            foe.vy< -250 && foe.y-self.y<=232) return reset();
      }
      run.last=tick;
      return [run.held];
    }
    if (!foe.superArmor) return reset();
    // At a closed end, cross behind the rising knight onto a raised
    // platform. Do not commit while he is still jumping towards RF.
    if (!run && self.state==='RSI_WAIT' && self.grounded && !previous.length &&
        self.skillId==null && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        foe.state==='RSI_JUMP_UP' && foe.skillId==null && foe.vy>0 && !foe.worldStop &&
        foe.vx*foe.facing>0 && foe.facing===-self.facing && Math.abs(foe.z-self.z)<25) {
      const dir=foe.facing,gap=(foe.x-self.x)*dir;
      const back=retreatArc(map,self,-dir),front=retreatArc(map,self,dir);
      if (gap>=290 && gap<=400 && foe.y>self.y && foe.y-self.y<160 &&
          back?.reach<145 && front?.reach>=330 && front.reach<=470) {
        const landing=surfaceBelow(map,self.x+dir*560,self.y+335,self.z,25);
        if (normalFloor(landing) && Math.abs(landing.start[1]-landing.end[1])<8 &&
            landing.start[1]-self.y>=200 && landing.start[1]-self.y<=250 &&
            surfaceBelow(map,self.x+dir*1150,self.y+335,self.z,25)===landing)
          run={map,last:tick,start:tick,climb:landing.lineId,height:landing.start[1],held:dir>0?'RIGHT':'LEFT'};
      }
    }
    if (run?.climb!=null) {
      const age=tick-run.start;
      if (age>40 || self.skillId!=null || self.buffControls?.jumpBlock ||
          self.grounded && (!walkStates.has(self.state) || age>5 && self.lineId!==run.climb) ||
          !self.grounded && self.state!=='RSI_DASH_JUMP') return reset();
      run.last=tick;
      // At the apex the knight may already occupy the lip. Cross
      // with Step only if the jump is blocked above that landing.
      if (!self.grounded && self.vy<=0 && self.y>=run.height && foe.y>=run.height-40 &&
          (foe.x-self.x)*self.facing>0 && (foe.x-self.x)*self.facing<=95 &&
          Math.abs(self.z-foe.z)<25 &&
          surfaceBelow(map,self.x+360*self.facing,self.y+25,self.z,25)?.lineId===run.climb) {
        const step=stepKey();
        if (step && !previous.includes(step)) {
          reset();
          return [step];
        }
      }
      if (age===1) return [];
      if (self.state==='RSI_DASH' && age>=3 && !self.canNotJumpTime) return [run.held,'UP'];
      return [run.held];
    }

    if (run && self.state==='RSI_SI_A_RF_SHADOW_STEP') {
      run.last=tick;
      return [];
    }
    if (run?.air && !self.grounded && self.state==='RSI_DASH_JUMP') {
      run.last=tick;
      if (run.serial!==self.stateSerial) {
        run.serial=self.stateSerial;
        run.count++;
        run.dive=false;
        run.up=false;
        run.y=self.y;
      }
      // Complete a queued Down/Up pair even near the end of Iron Body.
      if (run.dive && self.downForce && !run.up && self.vy<0) {
        run.up=true;
        return [run.held,'UP'];
      }
      if (run.count>2 || knightArmorRemaining(foe)<.4) return reset();
      if (!run.dive && self.vy>0 && self.y-run.y>65) {
        run.dive=true;
        return [run.held,'DOWN'];
      }
      return [run.held];
    }
    if (knightArmorRemaining(foe)<.4 || !self.grounded || self.lineId==null || self.skillId!=null || !walkStates.has(self.state)) return reset();
    if (!run && (!(self.forceInvincible>0) || self.state!=='RSI_WAIT' || !foe.grounded ||
        foe.lineId!==self.lineId)) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    if (!normalFloor(floor) || floor.end[0]<=floor.start[0]) return reset();
    if (!run) {
      if (gap>340 || Math.abs(self.y-foe.y)>20 ||
          Math.abs(grade(floor))>.05 || length(floor)>480) return null;
      const away=Math.sign(self.x-foe.x);
      if (!away || Math.abs((foe.x-self.x)*(floor.end[2]-floor.start[2])-
          (foe.z-self.z)*(floor.end[0]-floor.start[0]))>35*length(floor)) return null;
      const out=roomOn(map,floor,self,away);
      const cross=out.total<130;
      const dir=cross?-away:away;
      const exit=cross ? roomOn(map,floor,self,dir) : out;
      if (exit.total<SAFE_SPACING+BRAKE_RESERVE || (!cross && out.own>130)) return null;
      const key=cross?stepKey():null;
      if (cross && (!key || previous.includes(key))) return null;
      run={map,start:tick,last:tick,dir,held:dir>0?'RIGHT':'LEFT'};
      if (cross) return [run.held,key];
    }
    run.last=tick;
    if ((self.x-foe.x)*run.dir<=0 || gap>SAFE_SPACING || roomOn(map,floor,self,run.dir).total<BRAKE_RESERVE ||
        self.state==='RSI_DASH' && self.facing!==run.dir) return reset();
    // Two rebounds and the following arc need about a second. Keep the
    // grounded turn available when the knight is about to lose armor.
    if (!run.air && knightArmorRemaining(foe)>1 && self.state==='RSI_DASH' &&
        !previous.includes('UP') && !(self.canNotJumpTime>0) &&
        roomOn(map,floor,self,run.dir).total>=900 && grade(floor)*run.dir<=.05) {
      run.air=true;
      run.count=0;
      return [run.held,'UP'];
    }
    return self.state==='RSI_WALK' && previous.includes(run.held) ? [] : [run.held];
  }
  return {keys,reset};
}

export function createSlopeArmorRetreat() {
  let episode = null;
  let nextAttempt = 0;
  function reset() { episode=null; nextAttempt=0; }
  function finish(frame) {
    if (episode) nextAttempt=frame+45;
    episode=null;
    return null;
  }
  function keys(self,opponent,map,frame,advantage) {
    if (advantage || frame < nextAttempt || opponent.professionId!=='LK' || opponent.hp<=0 ||
        !opponent.superArmor || !self.grounded || !walkStates.has(self.state) || self.hitStop>0 ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock) return finish(frame);
    const floor = map?.lines?.find(line=>line.lineId===self.lineId);
    if (!normalFloor(floor) || floor.end[0]<=floor.start[0]) return finish(frame);
    const gap = Math.hypot(opponent.x-self.x,opponent.z-self.z);
    if (!episode) {
      const retreat = -Math.sign(opponent.x-self.x);
      // Start the tap sequence once the neutral stance is established.
      if (opponent.state!=='ESSI_SI_A_ES_ROLLING_END' || !opponent.grounded || self.state!=='RSI_WAIT' || self.animationTime < 1/120 ||
          retreat!==self.facing || gap<160 || gap>START_SPACING || opponent.y-self.y<40 ||
          opponent.y-self.y>135 || grade(floor)*retreat > -.12 || Math.abs(grade(floor))>.36 ||
          Math.abs((opponent.x-self.x)*(floor.end[2]-floor.start[2])-
            (opponent.z-self.z)*(floor.end[0]-floor.start[0]))/length(floor) > 35 ||
          continuation(map,floor,-retreat)?.lineId!==opponent.lineId) return null;
      const room = roomOn(map,floor,self,retreat);
      if (room.own>=130 || room.total<SAFE_SPACING+BRAKE_RESERVE) return null;
      episode={start:frame,retreat,away:retreat<0?'LEFT':'RIGHT'};
    }
    const elapsed = frame-episode.start;
    if (elapsed >= 120 || (gap>=SAFE_SPACING && Math.abs(grade(floor))<.08) ||
        (opponent.x-self.x)*episode.retreat>=0 || roomOn(map,floor,self,episode.retreat).total<BRAKE_RESERVE)
      return finish(frame);
    if (elapsed===1 || elapsed===3) return [];
    return [episode.away];
  }
  return {keys,reset};
}
