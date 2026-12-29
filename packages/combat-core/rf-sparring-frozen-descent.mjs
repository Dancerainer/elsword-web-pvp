import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isJumpPlatform} from './map-mechanics.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

// A dash jump Z restarts the ascent. Over a lower corner this can spend
// the rest of Awakening's stop above the opponent. A single dash jump X
// carries through the defender and leaves the inside open for a turn and Z.
export function frozenCornerDive(self,foe,map,previous) {
  if (self.state!=='RSI_DASH_JUMP' || self.grounded || self.skillId!=null || !map?.lines ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || previous.includes('X') || !(self.awakening?.remaining>0) ||
      !(self.mp>=self.manaBreak?.minimumCharge+15) ||
      foe.professionId!=='LK' || !foe.grounded || foe.lineId==null ||
      foe.lineId!==self.lastTouchLineId || foe.skillId!=null || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
      foe.knockdown?.activated || !['RSI_WAIT','RSI_WALK','RSI_DASH_END','RSI_DASH'].includes(foe.state) ||
      !(foe.worldStop>=14/60) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return false;
  const dir=self.facing;
  const gap=(foe.x-self.x)*dir;
  const drop=self.y-foe.y;
  if (self.vy>-1100 || self.vx*dir<750 || drop<125 || drop>290 ||
      gap<60 || gap>185 || Math.abs(self.z-foe.z)>30) return false;

  const floor=surfaceBelow(map,self.x,self.y,self.z);
  if (!normalFloor(floor) || floor.lineId!==foe.lineId ||
      surfaceBelow(map,(self.x+foe.x)/2,self.y,self.z)!==floor ||
      surfaceBelow(map,foe.x,self.y,foe.z)!==floor ||
      Math.abs(floor.end[1]-floor.start[1])>8 || Math.abs(floor.end[2]-floor.start[2])>35) return false;
  const edge=dir>0 ? floor.end[0] : floor.start[0];
  const bound=dir>0 ? map.bounds?.max : map.bounds?.min;
  if (!(Math.abs(bound?.[0]-edge)<=1) || Math.abs(foe.x-edge)>35 ||
      floor.end[0]-floor.start[0]<550) return false;

  // Allow for horizontal braking during startup. The lower deck must
  // carry the entire drop, with room for a standing string back inside.
  const travel=drop/Math.min(2000,-self.vy+300);
  return Math.abs(gap-1000*travel)<=55 && travel+3/60<foe.worldStop;
}

// An ascending LK just above a higher deck can touch down on the
// first hit and reflect the next one. Keep moving until the opening
// four ticks of Awakening will carry the dash jump through its apex.
export function followLowDashRise(self,foe,map) {
  if (foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 ||
      foe.state!=='RSI_DASH_JUMP' || foe.grounded || !(foe.vy>0) ||
      !['RSI_WALK','RSI_DASH'].includes(self.state) || !self.grounded || self.lineId==null ||
      Math.abs(self.z-foe.z)>25 ||
      !map?.lines || self.canNotJumpTime>0 || self.buffControls?.jumpBlock ||
      self.buffControls?.dashBlock || self.hitStop>0 || self.worldStop>0) return null;
  const side=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (gap<20 || gap>655 || side*foe.vx> -1000 || foe.facing!==-side) return null;
  const gravity=8800, riseTicks=Math.ceil(foe.vy*60/gravity);
  const height=foe.y-self.y+riseTicks*(foe.vy/60-gravity*(riseTicks+1)/7200);
  if (height<78 || height>120 || riseTicks>15) return null;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  // The supporting line sampled under the jumper changes during ascent.
  // Use the projected crossing deck throughout the approach.
  if (!normalFloor(deck) ||
      Math.abs(deck.start[1]-deck.end[1])>6 ||
      ![foe.x,self.x,self.x-side*510].every(x=>surfaceBelow(map,x,self.y+218,self.z,25)===deck))
    return null;
  // Allow for walking away from the approach until both bodies meet.
  const atLaunch=gap+(foe.vx*side+Math.abs(self.vx))*Math.max(0,riseTicks-4)/60;
  // Body contact keeps a near-zero approach on the same side.
  if (atLaunch<0) return null;
  // If the projected gap is too wide, keep closing before committing
  // the orb. Re-evaluate even when the dash changes direction.
  if (atLaunch>225) return side>0?'RIGHT':'LEFT';
  return riseTicks>4 ? (side>0?'LEFT':'RIGHT') : 'AWAKEN';
}

// A close jump can be behind RF by the time control returns. Steering
// into takeoff carries him past the intended landing. Turn on the ground,
// release for one tick, then jump vertically over the same patch of floor.
function closeKnight(self,foe,map,previous,tick,stop) {
  if (stop<32 || !self.grounded || self.lineId==null || !map?.lines ||
      self.state!=='RSI_WAIT' || previous.length || !(self.awakening?.remaining>0) ||
      self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.buffControls?.jumpBlock ||
      self.buffControls?.dashBlock || self.hitStop>0 || Math.abs(self.vx)>60 ||
      foe.grounded ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return null;
  const side=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
  // On a bend, steering toward a high falling GM can put the jump
  // slash past her. Rise in place and spike along the lane.
  const chasing=foe.professionId==='GM' && self.facing===side && height>=235 && height<=270;
  if (Math.abs(self.z-foe.z)>(chasing?45:30)) return null;
  // LK may cross RF with the final dash slash or fall back toward
  // his shoulder during Awakening. Turn on the ground, spike vertically
  // and leave after the jab to avoid triggering Destruction with ZZ.
  const crossed=(foe.state==='ESSI_ESK_DASH_JUMP_ZZZ' || foe.state==='RSI_DASH_JUMP') &&
      foe.facing===side && foe.vx*side>950;
  const falling=foe.state==='RSI_JUMP_DOWN' && foe.facing===-side && foe.vx*side<0 &&
      gap<=80 && height>=260 && height<=325;
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
      (crossed || falling) && foe.lastTouchLineId===self.lineId && self.facing===-side && foe.vy<0 &&
      !self.buffControls?.attackBlock && gap>=30 && gap<=140 && height>=225 && height<=345) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<5 &&
        [self.x,foe.x,foe.x+side*155].every(x=>surfaceBelow(map,x,foe.y,self.z,25)===deck) &&
        retreatArc(map,self,-side)?.reach>=550)
      return {brake:true,red:true,highFall:true,rise:25,delay:6,side,target:foe.id,
        base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // Turn before jumping at a slash frozen behind RF. X is safe below
  // the shelf but knocks a higher target down onto it, out of jab reach.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
      ['RSI_DASH_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_ZZ'].includes(foe.state) &&
      foe.lastTouchLineId===self.lineId && self.facing===-side && foe.facing===-side &&
      Math.abs(foe.vx)<120 && foe.vy<0 && height>=210 && height<=360 &&
      !self.buffControls?.attackBlock && gap>=30 && gap<=80 && Math.abs(self.z-foe.z)<20) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    const upper=surfaceBelow(map,foe.x+side*280,self.y+270,self.z,20);
    if (!normalFloor(upper) || Math.abs(upper.start[1]-upper.end[1])>8 ||
        Math.abs(upper.start[1]-self.y-240)>10) return null;
    const slash=foe.y>upper.start[1]+40;
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
        surfaceBelow(map,foe.x,self.y+270,self.z,20)===deck &&
        surfaceBelow(map,foe.x+side*175,self.y+50,self.z,20)===deck &&
        surfaceBelow(map,foe.x+side*1050,self.y+270,self.z,20)===upper)
      return {brake:true,highFall:true,crossLip:true,retreatDeck:upper.lineId,red:true,slash,rise:slash?115:30,delay:9,side,target:foe.id,
        base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // A low knight moving away can be on the other side of RF when
  // Awakening ends. Let body separation settle during a vertical rise.
  // A late X keeps LK airborne through the jab, before Destruction can
  // interrupt. On a bend the jab can meet a higher section of the lane.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
      ['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state) &&
      foe.lastTouchLineId===self.lineId && foe.facing===side && foe.vx*side>0 &&
      foe.vy<0 && height>=100 && height<=165 && !self.buffControls?.attackBlock) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<6) {
      const slope=(deck.end[2]-deck.start[2])/(deck.end[0]-deck.start[0]);
      const scale=Math.hypot(1,slope), distance=gap*scale;
      const aligned=Math.abs(foe.z-self.z-slope*(foe.x-self.x))<6;
      if (aligned && distance>=15 && distance<=80 && (Math.abs(slope)<.1 || height>=140) &&
          [-65,0,distance,distance+55].every(d=>{
            const dx=side*d/scale;
            return surfaceBelow(map,self.x+dx,self.y+220,self.z+dx*slope,25)===deck;
          }))
        return {brake:true,red:true,lowFall:true,rise:45,delay:12,laneSlope:slope,side,target:foe.id,
          base:self.y,last:tick-1,until:tick+47,floor:deck.lineId};
    }
  }
  // A low incoming dash is close to touching down. Delay X until
  // RF can jab before LK lands, then leave without feeding Destruction.
  if (foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.wayOfSword?.state===-2 &&
      foe.lastTouchLineId===self.lineId && self.facing===side && foe.facing===-side &&
      foe.vx*side< -950 && foe.vy< -1650 && !self.buffControls?.attackBlock &&
      height>=110 && height<=140 && gap>=160 && gap<=195 && Math.abs(foe.z-self.z)<20) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<5 &&
        [self.x,foe.x,foe.x+side*155].every(x=>surfaceBelow(map,x,self.y+250,self.z,25)===deck))
      return {brake:true,wall:true,red:true,rise:45,delay:12,side,target:foe.id,
        base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // A rising dash on a diagonal can be in range even with a depth
  // offset. Follow the floor in depth when checking room for the jab.
  if (foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.vy>0 &&
      foe.vx*side>950 && foe.lastTouchLineId===self.lineId && foe.wayOfSword?.state!==-2 &&
      self.facing===side && foe.facing===side && height>=170 && height<=195 &&
      gap>=18 && gap<=35 && Math.abs(foe.z-self.z)>10 && !self.buffControls?.attackBlock) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<5) {
      const slope=(deck.end[2]-deck.start[2])/(deck.end[0]-deck.start[0]);
      if (Math.abs(slope)>.5 && Math.abs(slope)<1.3 && Math.abs(foe.z-self.z-slope*(foe.x-self.x))<6 &&
          [-65,gap,gap+155].every(d=>surfaceBelow(map,self.x+side*d,self.y+220,self.z+slope*side*d,25)===deck))
        return {brake:true,rise:45,delay:8,laneSlope:slope,side,target:foe.id,base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
    }
  }
  // In a bend, measure the gap and the room left on the deck along
  // the lane. A depth offset alone does not put GM out of blade range.
  if (foe.professionId==='GM' && foe.wayOfSword?.state!==-2 && foe.state==='RSI_JUMP_DOWN' &&
      foe.vy<0 && foe.vx*side>0 && foe.facing===side && foe.lastTouchLineId===self.lineId &&
      (chasing || self.facing===-side && height>=135 && height<=185) && !self.buffControls?.attackBlock &&
      !foe.buffs?.some(b=>b.templateId===238) && Math.abs(foe.z-self.z)>10) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5) {
      const slope=(floor.end[2]-floor.start[2])/(floor.end[0]-floor.start[0]);
      const length=Math.hypot(1,slope);
      if (Math.abs(slope)>.5 && Math.abs(foe.z-self.z-slope*(foe.x-self.x))<6 &&
          gap*length>=22 && gap*length<=(chasing?60:35) && [0,gap,gap+(chasing?55:20)/length].every(d=>
            surfaceBelow(map,self.x+d*side,self.y+230,self.z+d*side*slope,20)===floor))
        return {brake:true,rise:25,delay:chasing?12:9,laneSlope:slope,side,target:foe.id,
          base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
    }
  }
  if (Math.abs(foe.z-self.z)>25) return null;
  // Stop outside the falling knight's path. Walking all the way under
  // the dash can carry jump Z across the target. A short vertical rise
  // lets X bring LK down before he can land on the next ledge.
  const dashApproach=foe.state==='RSI_DASH_JUMP' && foe.vx*side< -950 && height>=260 && height<=280 && gap<=290;
  const highApproach=foe.state==='RSI_JUMP_DOWN' && foe.vx*side<0 && height>=345 && height<=390 && gap<=325;
  // A high jumper drifting toward us can be pinned before she clears
  // the upper shelf. Brake on the ground and let her rise match the blade.
  const highRise=foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.vx*side<0 &&
    height>=360 && height<=412 && gap<=280;
  if ((highRise || foe.professionId==='LK' && (dashApproach || highApproach)) && foe.wayOfSword?.state!==-2 &&
      foe.lastTouchLineId===self.lineId && self.facing===side && foe.facing===-side &&
      (highRise || foe.vy<0) && !self.buffControls?.attackBlock && gap>=210 &&
      stop>=21+Math.ceil((gap-205)/8)) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    // The higher fall carries LK farther before touchdown. Check the
    // whole spike lane so he cannot land on the next shelf before Z.
    const travel=highApproach || highRise?125:85, ceiling=highRise?425:highApproach?415:320;
    if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
        [self.x,foe.x,foe.x+side*travel].every(x=>surfaceBelow(map,x,self.y+ceiling,self.z,25)===floor) &&
        surfaceBelow(map,foe.x+side*180,self.y+180,self.z,25)===floor)
      return {brake:true,approach:foe.state,rise:highRise?100:70,side,target:foe.id,base:self.y,
        last:tick-1,until:tick+51,floor:self.lineId};
  }
  // The falling dash slash crosses RF beneath a low ceiling. Turn
  // first and brake early so the jab lands below the shelf.
  if (foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP_COMBO_Z' &&
      foe.lastTouchLineId===self.lineId && foe.wayOfSword?.state!==-2 &&
      side!==self.facing && foe.facing===self.facing && foe.vx*side<0 && foe.vy<0 &&
      height>=150 && height<=175 && gap>=25 && gap<=70 && !self.buffControls?.attackBlock) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    const shelf=surfaceBelow(map,self.x,self.y+260,self.z,25);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<5 &&
        shelf && normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<10 &&
        surfaceBelow(map,foe.x,self.y+260,foe.z,25)===shelf &&
        [-65,gap,gap+155].every(d=>surfaceBelow(map,self.x+side*d,self.y+220,self.z,25)===deck))
      return {brake:true,rise:45,delay:8,side,target:foe.id,base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // LK can cross RF on the first dash slash. A spike here pushes
  // through the target. Turn, brake and catch the blade with jump Z.
  if (foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP_COMBO_Z' &&
      foe.lastTouchLineId===self.lineId && foe.wayOfSword?.state!==-2 &&
      side!==self.facing && foe.facing===self.facing && foe.vx*side<0 && foe.vy>0 &&
      height>=120 && height<=185 && gap>=25 && gap<=70 && !self.buffControls?.attackBlock) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<5 &&
        [-65,gap,gap+155].every(d=>surfaceBelow(map,self.x+side*d,self.y+220,self.z,25)===deck))
      return {brake:true,slash:true,rise:45,side,target:foe.id,base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // Turn below a descending double slash. Holding forward into the
  // jump can cross the blade and leave RF on the shelf above LK.
  if (foe.professionId==='LK' && foe.lastTouchLineId===self.lineId &&
      foe.state==='RSI_DASH_JUMP_COMBO_ZZ' && foe.vy<0 && side!==self.facing &&
      foe.facing===self.facing && Math.abs(foe.vx)<1 && !self.buffControls?.attackBlock &&
      height>=160 && height<=205 && gap>=10 && gap<=50) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<5 &&
        [-65,gap,gap+155].every(d=>surfaceBelow(map,self.x+side*d,self.y+220,self.z,25)===deck))
      return {brake:true,rise:45,delay:8,wall:true,crossLip:true,red:foe.wayOfSword?.state===-2,
        side,target:foe.id,base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // A high jump pinned against the boundary is in blade range already.
  // Entering a dash here can spend the stop moving away from the target.
  if (foe.lastTouchLineId===self.lineId && self.facing===side && foe.facing===side &&
      gap>=95 && gap<=205 && height>=300 && height<=340 && !self.buffControls?.attackBlock) {
    const red=foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
      foe.state==='RSI_JUMP_DOWN' && Math.abs(foe.vx)<1 && foe.vy<0;
    const rising=foe.professionId==='GM' && foe.wayOfSword?.state!==-2 &&
      foe.state==='RSI_JUMP_UP' && foe.vx*side>0 && foe.vy>0;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if ((red || rising) && normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<5) {
      const edge=floor[side>0?'end':'start'][0],room=(edge-foe.x)*side;
      if (room>=0 && room<=125 && Math.abs(edge-map.bounds?.[side>0?'max':'min']?.[0])<1 &&
          [self.x,foe.x].every(x=>surfaceBelow(map,x,self.y+410,self.z,25)===floor) &&
          (!red || retreatArc(map,self,-side)?.reach>=500))
        return {brake:true,wall:true,red,highFall:true,rise:100,side,target:foe.id,
          base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
    }
  }
  // Turn under a falling knight at the edge of a short shelf. When
  // both fighters started on it, brake early to jab over the lip.
  // From below, keep rising just long enough to land on the shelf.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
      foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*side>0 &&
      side!==self.facing && gap>=11 && gap<=55) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const foot=d=>surfaceBelow(map,foe.x+side*d,foe.y+20,foe.z,25);
    if (normalFloor(deck) && deck.lineId===foe.lastTouchLineId &&
        Math.abs(deck.start[1]-deck.end[1])<5 && foot(-70)===deck) {
      const edge=side>0?'end':'start';
      const room=(deck[edge][0]-foe.x)*side;
      const lip=deck.lineId===self.lineId && height>=140 && height<=180 &&
        room>=20 && room<=65 && deck[side>0?'nextLine':'beforeLine']===-1 &&
        foot(-190)===deck && gap>=25;
      const climb=height>=320 && height<=360 && gap<=45 && foot(185)===deck &&
        Math.abs(deck.start[1]-self.y-240)<6 &&
        surfaceBelow(map,foe.x,self.y+35,foe.z,25)?.lineId===self.lineId;
      if (lip || climb)
        return {brake:true,red:true,retreating:lip,rise:lip?25:100,side,target:foe.id,
          base:self.y,last:tick-1,until:tick+47,floor:deck.lineId};
    }
  }
  // When a dash jumper is just beyond a shelf, a vertical spike
  // lands too close to the lip to finish Z. Leave space for the jab
  // by drifting back during the rise and turning into the falling X.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && foe.state==='RSI_DASH_JUMP' &&
      foe.vy< -1200 && foe.vx*side>950 && self.facing===side && foe.facing===side &&
      gap>=70 && gap<=115 && height>=115 && height<=165 && !self.buffControls?.attackBlock) {
    const deck=surfaceBelow(map,self.x,self.y+20,self.z,25);
    const below=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    if (normalFloor(deck) && deck.lineId===self.lineId && normalFloor(below) &&
        below.lineId===foe.lastTouchLineId && Math.abs(deck.start[1]-deck.end[1])<5 &&
        Math.abs(self.y-below.start[1]-240)<6 && deck[side>0?'nextLine':'beforeLine']===-1 &&
        surfaceBelow(map,self.x-side*330,self.y+20,self.z,25)===deck &&
        surfaceBelow(map,self.x-side*140,self.y+210,self.z,25)===deck &&
        surfaceBelow(map,foe.x+side*370,foe.y+20,foe.z,25)===below &&
        Math.abs(below.start[1]-below.end[1])<5) {
      const room=(deck[side>0?'end':'start'][0]-self.x)*side;
      if (room>=48 && room<=62)
        return {brake:true,red:true,drift:tick,side,target:foe.id,base:self.y,
          last:tick-1,until:tick+46,floor:deck.lineId,lower:below.lineId};
    }
  }
  // At the foot of a ramp or under a platform the falling fighter
  // can cross behind RF during startup. Turn before jumping, then
  // brake on takeoff to keep the blade below the shelf.
  if ((foe.professionId==='LK' || foe.professionId==='GM') && foe.wayOfSword?.state!==-2 &&
      foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*side>0 && foe.facing===side &&
      side!==self.facing && foe.lastTouchLineId===self.lineId && !self.buffControls?.attackBlock &&
      !foe.buffs?.some(b=>b.templateId===238) && gap>=15 && gap<=35 && height>=135 && height<=225) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const next=normalFloor(floor) && joinedFloor(map,floor,side);
    const ramp=next && (next.end[1]-next.start[1])*side>0;
    const wall=foe.lineId!=null && foe.lineId!==self.lineId &&
      surfaceBelow(map,foe.x,self.y+270,self.z,25)?.lineId===foe.lineId;
    // When the decks meet at a step, the far side of the lip is
    // higher than the target. Brake just above the lower lane and
    // let X fall late enough to keep GM airborne through the jab.
    if (foe.professionId==='GM' && height<=160 && foe.vy< -1100 &&
        foe.cooldowns?.[28218]>1 && normalFloor(floor) && !next &&
        Math.abs(floor.end[1]-floor.start[1])<5 && Math.abs(floor.end[2]-floor.start[2])<20 &&
        (floor[side>0?'end':'start'][0]-foe.x)*side<=25 &&
        [self.x,foe.x,foe.x-side*150].every(x=>surfaceBelow(map,x,self.y+230,self.z,25)===floor)) {
      const step=surfaceBelow(map,foe.x+side*60,self.y+275,self.z,25);
      if (normalFloor(step) && Math.abs(step.start[1]-step.end[1])<5 &&
          Math.abs(step.start[1]-self.y-240)<8 &&
          surfaceBelow(map,foe.x+side*175,self.y+275,self.z,25)===step)
        return {brake:true,rise:25,delay:9,side,target:foe.id,base:self.y,
          last:tick-1,until:tick+47,floor:self.lineId};
    }
    if ((ramp && height>=165 || wall && height<=195) &&
        normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
        (floor[side>0?'end':'start'][0]-foe.x)*side<=100 &&
        [self.x,foe.x,foe.x-side*70,foe.x+side*55].every(x=>surfaceBelow(map,x,self.y+230,self.z,25)===floor))
      return {brake:true,rise:25,delay:9,side,target:foe.id,base:self.y,
        last:tick-1,until:tick+47,floor:self.lineId};
  }
  // A low dash jump has already crossed behind Raven. Turn on the
  // floor and brake early enough to stay below a one-way shelf.
  // Let the descending blade reach LK just before the landing jab.
  if (foe.professionId==='LK' && foe.wayOfSword?.state!==-2 &&
      foe.state==='RSI_DASH_JUMP' && foe.vx*side>950 && foe.vy< -1200 &&
      side!==self.facing && foe.facing===side && foe.lastTouchLineId===self.lineId &&
      gap>=10 && gap<=55 && height>=105 && height<=150 && !self.buffControls?.attackBlock) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
        [self.x,foe.x,foe.x-side*70,foe.x+side*180].every(x=>surfaceBelow(map,x,self.y+230,self.z,25)===floor))
      return {brake:true,rise:45,delay:11,side,target:foe.id,base:self.y,
        last:tick-1,until:tick+47,floor:self.lineId};
  }
  // A passing jumper can still be inside the short vertical spike.
  // Restrain the rise before the blade comes out so RF can land with
  // the opponent still airborne. A grounded follow-up into red LK
  // would trigger Destruction, so withdraw after the first jab.
  const reverseDive=side!==self.facing && foe.vx*side>0 && foe.facing===side &&
    foe.vy<0 && !self.buffControls?.attackBlock;
  const crossing=foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
    foe.state==='RSI_DASH_JUMP' && (foe.vx*side<0 || side!==self.facing && foe.vy>0 || reverseDive) &&
    gap>=35 && gap<=75;
  // A falling knight has crossed behind RF at a step. Turn first,
  // then brake and delay X until Z will still reach before touchdown.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && reverseDive &&
      foe.state==='RSI_JUMP_DOWN' && foe.lastTouchLineId===self.lineId &&
      gap>=50 && gap<=95 && height>=110 && height<=145 && !self.buffControls?.inputBlock) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<5 &&
        [self.x,foe.x].every(x=>surfaceBelow(map,x,self.y+230,self.z,25)===deck)) {
      const step=dir=>surfaceBelow(map,(dir===side?foe:self).x+dir*85,self.y+275,self.z,25);
      const raised=line=>normalFloor(line) && Math.abs(line.start[1]-self.y-240)<8;
      const lower=surfaceBelow(map,foe.x+side*125,self.y-45,self.z,25);
      const ahead=raised(step(side)) && normalFloor(lower) && Math.abs(self.y-lower.start[1]-240)<8 &&
        surfaceBelow(map,foe.x+side*980,self.y-45,self.z,25)===lower;
      const behind=raised(step(-side)) && surfaceBelow(map,foe.x+side*690,self.y+45,self.z,25)===deck;
      if (ahead || behind)
        return {brake:true,wall:true,red:true,rise:25,delay:ahead?3:12,turnOut:behind,stepDown:ahead?lower:null,side,target:foe.id,
          base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
    }
  }
  // A dash jumper can cross behind RF and start falling during Awakening.
  // Turn on the ground and brake into X before the knight lands first.
  const passing=foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
    foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*side>0 && side!==self.facing &&
    gap>=55 && gap<=115 && height>=200 && height<=245;
  // A falling GM can be almost directly behind RF. Turn and brake
  // immediately to keep both hits below the next shelf.
  const closeFall=foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.facing===side &&
    gap>=16 && gap<=48 && height>=165;
  const retreating=foe.professionId==='GM' && foe.vx*side>0 && side!==self.facing &&
    (closeFall || foe.state==='RSI_JUMP_COMBO_Z' && foe.vy>0 && gap>=55 && gap<=115) &&
    foe.cooldowns?.[28218]>1 && foe.sourceElesisBreakCharge<2000;
  if ((passing || (crossing || retreating) && height>=150 && height<=205) &&
      foe.lastTouchLineId===self.lineId) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
        [self.x,foe.x].every(x=>surfaceBelow(map,x,self.y+230,self.z,25)===floor) &&
        surfaceBelow(map,foe.x+side*180,self.y+55,self.z,25)===floor)
      return {brake:true,wall:true,rise:closeFall?25:45,retreating:retreating || crossing && reverseDive,
        passing,red:crossing || passing,side,target:foe.id,
        base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // When LK jumps into RF or straight up against a wall, chasing a
  // platform can consume the whole stop. Brake over the same deck,
  // then withdraw after the jab before Destruction can retaliate.
  if (foe.professionId==='LK' && foe.wayOfSword?.state===-2 && foe.state==='RSI_JUMP_DOWN' &&
      foe.vy<0 && foe.lastTouchLineId===self.lineId && foe.facing===-side &&
      !self.buffControls?.attackBlock && !self.inputLock && !self.worldStop) {
    const turn=self.facing!==side;
    const incoming=turn && foe.vx*side<0 && gap>=50 && gap<=95 && height>=360 && height<=390;
    const vertical=!turn && Math.abs(foe.vx)<1 && gap>=90 && gap<=135 && height>=300 && height<=335;
    if (incoming || vertical) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const clear=x=>surfaceBelow(map,x,self.y+410,self.z,25)===deck;
      if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<5 &&
          clear(self.x) && clear(foe.x) &&
          (incoming ? clear(foe.x+side*260) && retreatArc(map,self,-side)?.reach>=380 :
            deck[side>0?'nextLine':'beforeLine']===-1 && Math.abs((side>0?deck.end:deck.start)[0]-foe.x)<50 &&
            !surfaceBelow(map,foe.x+side*65,self.y+410,self.z,25) &&
            retreatArc(map,self,-side)?.reach>=1750))
        return {brake:true,wall:true,red:true,highFall:true,rise:70,side,target:foe.id,
          base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
    }
  }
  const flyingKnight=foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' &&
    foe.vy<0 && foe.lastTouchLineId===self.lineId && height>=340 && height<=365;
  // Turn under a descending opponent. A high target still approaching
  // the open floor needs a diving Z to keep them off the ledge.
  if (flyingKnight) {
    const slash=side===self.facing,destruction=foe.wayOfSword?.state===-2;
    const crossing=!slash && gap>=15 && gap<=55 && foe.vx*side>0;
    const incoming=slash && destruction && gap>=85 && gap<=125 && foe.vx*side<0;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    // Leave room behind for the retreat against Destruction. Otherwise
    // keep driving forward through the jab onto a connected incline.
    if ((crossing || incoming) && normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
        [self.x,foe.x,foe.x+side*50].every(x=>surfaceBelow(map,x,self.y+385,self.z,25)===floor) &&
        (destruction ? surfaceBelow(map,self.x-side*450,self.y+30,self.z,25)===floor :
          !self.buffControls?.attackBlock && foe.facing===side && retreatArc(map,self,side,.35)?.reach>=500))
      return {brake:true,wall:!slash,red:destruction,slash,highSlash:slash,rise:slash?115:70,side,target:foe.id,
        base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // The target has fallen below the step ahead. Only the lower
  // floor can catch this short spike. Sampling from above the step
  // mistakes its top for the landing and wastes the stop.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
      self.facing===side && foe.facing===side && foe.vy< -800 && foe.vx*side>0 &&
      foe.lastTouchLineId===self.lineId && foe.lineId!=null && foe.lineId!==self.lineId &&
      foe.wayOfSword?.state!==-2 && !foe.superArmor && !foe.invincible &&
      !self.buffControls?.attackBlock && !self.inputLock && !self.worldStop &&
      height>=150 && height<=200 && gap>=75 && gap<=125) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const step=surfaceBelow(map,foe.x+side*130,self.y+300,self.z,25);
    if (normalFloor(floor) && normalFloor(step) && step!==floor &&
        Math.abs(floor.start[1]-floor.end[1])<5 && step.start[1]-foe.y>=40 &&
        [self.x,foe.x,foe.x+side*130].every(x=>surfaceBelow(map,x,foe.y+25,self.z,25)===floor))
      return {brake:true,wall:true,side,target:foe.id,base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  // When GM is suspended under a corner platform, jumping all the way
  // up leaves RF above the jab. Brake early and spike from underneath.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
      foe.lastTouchLineId===self.lineId && foe.sourceElesisBreakCharge<2000 &&
      side===self.facing && gap>=75 && gap<=125 && height>=280 && height<=325) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const upper=surfaceBelow(map,foe.x,self.y+530,self.z,25);
    const edge=side>0?'end':'start';
    if (normalFloor(floor) && normalFloor(upper) && upper[side>0?'nextLine':'beforeLine']===-2 &&
        Math.abs(floor[edge][0]-upper[edge][0])<5 && (floor[edge][0]-foe.x)*side<=95 &&
        Math.abs(floor.start[1]-floor.end[1])<5 &&
        surfaceBelow(map,self.x,self.y+340,self.z,25)===floor &&
        surfaceBelow(map,foe.x,self.y+340,self.z,25)===floor)
      return {brake:true,wall:true,side,target:foe.id,base:self.y,last:tick-1,until:tick+47,floor:self.lineId};
  }
  if (foe.professionId!=='LK' || gap<35 || gap>160 || height<155 || height>285) return null;
  const red=foe.wayOfSword?.state===-2;
  const reverse=side!==self.facing;
  const slash=reverse && red && foe.state==='RSI_JUMP_COMBO_Z' && gap<=85 &&
    height>=190 && height<=240 && foe.vy<0 && Math.abs(foe.vx)<150;
  const drop=!reverse && red && foe.state==='RSI_JUMP_DOWN' && gap>=70 && gap<=125 &&
    height<=205 && foe.vy<0 && foe.lineId!=null && self.lineId!==foe.lineId;
  const dash=reverse && foe.state==='RSI_DASH_JUMP' && gap>=95 && gap<=155 &&
    (red && foe.vy<0 || !red && foe.vy>0);
  if (!slash && !dash && !drop) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5) return null;
  const at=(x,y)=>surfaceBelow(map,x,self.y+y,self.z,25);
  const base=at(foe.x,35),deck=at(self.x,270);
  if (!normalFloor(base) || base!==floor && base!==joinedFloor(map,floor,side)) return null;
  const y=base.start[1]+(base.end[1]-base.start[1])*(foe.x-base.start[0])/(base.end[0]-base.start[0]);
  if (drop) {
    // This target is passing through a one-way floor. Spike from below
    // its lip and land above it to jab down before the knight can move.
    if (!normalFloor(deck) || deck.lineId!==foe.lineId ||
        Math.abs(deck.start[1]-self.y-240)>6 || at(foe.x,270)!==deck ||
        at(self.x-side*195,270)!==deck) return null;
  } else if (deck!==floor || Math.abs(y-self.y)>30 ||
      (red && at(self.x-side*435,50)!==floor) ||
      (!red && at(foe.x,270)===base)) return null;
  return {brake:true,last:tick-1,until:tick+49,target:foe.id,side,red,slash,drop,
    floor:deck.lineId,base:self.y,lower:floor.lineId};
}

// Catch an opponent suspended by RF's own screen stop. Keep the launch
// on one flat deck so a higher shelf cannot take the descending target.
export function createFrozenSpike() {
  let plan;
  function reset() {plan=null;return null;}
  function rebound(self,foe,tick) {
    if (!plan?.rebound) return null;
    // Both fighters will hit the spring. Steer away as soon as it
    // launches RF. The opposing launch ends the guaranteed string.
    // The spring itself locks input briefly on landing. Keep holding
    // the retreat direction through that lock, but drop it on damage.
    if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target ||
        self.hp<=0 || foe.hp<=0 || self.hitStop || self.worldStop ||
        self.skillId!=null || self.buffControls?.inputBlock || self.knockdown?.activated ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (self.state==='RSI_JUMP_LANDING' && self.lineId===plan.pad) plan.launched=true;
    else if (plan.launched) {
      if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    } else if (self.state!=='RSI_JUMP_COMBO_X') return reset();
    plan.last=tick;
    return [plan.side>0?'LEFT':'RIGHT','DOWN'];
  }
  function keys(self,foe,map,tick,previous,stepKey) {
    // A low, distant Destruction crossing will arm the counter at
    // touchdown. If there is a clear exit, save both the orb and Drill.
    if (!plan && self.grounded && self.lineId!=null && self.awakening?.orbs>0 &&
        self.awakening.remaining<=0 && self.state==='RSI_DASH' &&
        !self.worldStop && !self.hitStop && !self.inputLock && self.skillId==null &&
        !self.canNotJumpTime && !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock &&
        !self.buffControls?.inputBlock && foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
        !foe.worldStop && !foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
        foe.lastTouchLineId===self.lineId && Math.abs(foe.z-self.z)<25 && map?.lines) {
      const dir=self.facing,t=5/60,gap=(foe.x-self.x+foe.vx*t)*dir;
      const height=foe.y-self.y;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (gap>225 && gap<465 && foe.vx*dir< -750 && height>=0 && height<=125 &&
          normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          retreatArc(map,self,-dir)?.reach>=880)
        plan={leave:true,evade:true,y:self.y,last:tick-1,until:tick+125,side:dir,target:foe.id,floor:self.lineId};
    }
    // After the reverse landing cancel, use one full dash jump to
    // cross the grounded pursuit. A second short hop would run into
    // Destruction. Release control if LK commits a skill or turns away.
    if (plan?.reverseAt!=null) {
      const {side,floor,y}=plan;
      const gap=(foe.x-self.x)*side;
      // Once past the knight, finish the escape jump even if a skill
      // freezes RF. Turning back in midair can run into its hitbox.
      if ((plan.stepDown || plan.turnOut && foe.skillId==null) && self.state==='RSI_DASH_JUMP' && gap<0 &&
          tick===plan.last+1 && tick<=plan.until && foe.id===plan.target &&
          self.hp>0 && foe.hp>0 && !self.inputLock && !self.buffControls?.inputBlock &&
          !self.hitStop && !self.buffControls?.dashBlock && self.skillId==null &&
          normalFloor(surfaceBelow(map,self.x+side*145,y+390,self.z,25))) {
        plan.last=tick;
        if (self.worldStop && plan.stepDown && foe.skillId===21034) plan.until++;
        return self.worldStop ? [] : [side>0?'RIGHT':'LEFT'];
      }

      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || foe.hp<=0 || self.hp<=0 ||
          self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          foe.skillId!=null || foe.worldStop>0 || foe.wayOfSword?.state!==-2 || Math.abs(foe.z-self.z)>30 ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP',
            'RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_JUMP_READY'].includes(self.state) ||
          (self.grounded && self.lineId!==floor) || (gap>225 && foe.vx*side>200) ||
          surfaceBelow(map,self.x+side*255,y+65,self.z,25)?.lineId!==floor) return reset();
      plan.last=tick;
      // A pursuer jumping into the crossing can intercept from below.
      // Dash jump Z extends the flight while covering the rising blade.
      if (self.state==='RSI_DASH_JUMP' && self.canNotAttackTime<=0 && self.facing===side &&
          foe.state==='RSI_DASH_JUMP' && foe.vy>0 && gap>=40 && gap<=250 &&
          !foe.superArmor && !foe.invincible && !foe.forceInvincible && !previous.includes('Z')) {
        reset();
        return ['Z'];
      }
      const inward=side>0?'RIGHT':'LEFT';
      if (tick===plan.reverseAt+1) return [];
      // Clear the step before jumping to put the apex above the counter.
      if (plan.stepDown && self.state==='RSI_DASH' && gap> -205) return [inward];
      if (self.state==='RSI_DASH' && self.canNotJumpTime<=0 && self.facing===side) return [inward,'UP'];
      if (gap< -740 && self.grounded) return reset();
      return [inward];
    }
    if (plan?.under) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target ||
          self.hp<=0 || foe.hp<=0 || self.worldStop>0 || self.hitStop>0 ||
          self.inputLock>0 || self.skillId!=null || self.buffControls?.inputBlock ||
          self.state!=='RSI_JUMP_DOWN' || self.grounded ||
          surfaceBelow(map,self.x-plan.side*35,self.y+20,self.z,25)!==plan.under) return reset();
      plan.last=tick;
      return [plan.side>0?'LEFT':'RIGHT','DOWN'];
    }
    // The second dash cut lands GM on the shelf. If Annihilation is
    // half charged, the next swing can give it time to detonate.
    if (plan?.checkBurst) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target ||
          foe.wayOfSword?.state!==-2 || self.hp<=0 || foe.hp<=0 || self.worldStop ||
          self.inputLock || self.skillId!=null || foe.skillId!=null) return reset();
      plan.last=tick;
      if (plan.followFloor!=null && foe.state.startsWith('RSI_DAMAGE_')) {
        if (self.lineId===plan.followFloor) {
          if (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WALK') return null;
          plan.floor=plan.followFloor;
          plan.followFloor=null;
        } else if (self.lineId===plan.floor || !self.grounded) {
          // If GM starts charging before the upper jab ends
          // the next blade can fall straight into the burst.
          if (self.state==='RSI_COMBO_Z' && foe.sourceElesisBreakCharge>0) {
            plan.checkBurst=false;
            plan.leave=true;
            return [];
          }
          return null;
        }
      }
      // A late charge after ZZ can still arm the burst during XX.
      // Finish ZZX without buffering XX. A fresh Z can reach during
      // the remaining stagger if GM has not started charging.
      if (plan.level && self.lineId===plan.floor && foe.lineId===plan.floor &&
          (self.state==='RSI_COMBO_ZZX' ||
          self.state==='RSI_COMBO_ZZ' && foe.sourceElesisBreakCharge>0))
        return foe.state.startsWith('RSI_DAMAGE_') ? [] : reset();
      if (self.lineId!==plan.floor || foe.lineId!==plan.floor ||
          !(foe.state.startsWith('RSI_DAMAGE_SMALL_') || plan.level && foe.state.startsWith('RSI_DAMAGE_BIG_'))) return reset();
      if (self.state==='RSI_COMBO_Z' || self.state==='RSI_COMBO_ZZ')
        return foe.sourceElesisBreakCharge>=(plan.downhill && self.state==='RSI_COMBO_ZZ'?500:1000) ? [] : null;
      if (self.state!=='RSI_WAIT' || (plan.level ? !foe.sourceElesisBreakCharge : foe.sourceElesisBreakCharge<1500)) return reset();
      plan.checkBurst=false;
      plan.leave=true;
      plan.until=tick+50;
      plan.last=tick-1;
    }
    if (plan?.leave) {
      // After turning on a higher shelf, the jab can carry Raven
      // through the knight and back over the lip. A second jump Z
      // leaves both players at the same edge as Destruction recovers.
      if (plan.approach && (plan.escape || self.state==='RSI_JUMP_DOWN' &&
          foe.state==='RSI_DAMAGE_SMALL_BACK' && (foe.x-self.x)*plan.dir>0)) {
        if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || self.hp<=0 || foe.hp<=0 ||
            self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
            self.buffControls?.inputBlock || self.buffControls?.dashBlock || foe.skillId!=null ||
            foe.wayOfSword?.state!==-2 || (foe.x-self.x)*plan.dir>=750 ||
            !['RSI_JUMP_DOWN','RSI_DASH_JUMP','RSI_DASH'].includes(self.state)) return reset();
        if (!plan.escape) {
          const floor=surfaceBelow(map,self.x-plan.dir*450,plan.y-20,self.z,25);
          if (!normalFloor(floor) || plan.y-floor.start[1]>260 ||
              surfaceBelow(map,self.x-plan.dir*800,plan.y-20,self.z,25)!==floor) return reset();
          plan.escape=tick;
        }
        plan.last=tick;
        return tick===plan.escape+1?[]:[plan.dir>0?'LEFT':'RIGHT'];
      }
      // The returning projectile can trigger Destruction after the
      // first jab. Start moving during recovery before it reaches LK.
      if (plan.peel && tick-plan.peel<=33 && self.hp>0 && foe.id===plan.target &&
          !self.worldStop && !self.inputLock && !self.hitStop && !self.buffControls?.jumpBlock &&
          foe.wayOfSword?.state===-2 && ['RSI_COMBO_Z','RSI_WAIT','RSI_WALK','RSI_JUMP_UP'].includes(self.state)) {
        plan.last=tick;
        const away=plan.side>0?'LEFT':'RIGHT';
        return tick-plan.peel<18?[away]:[away,'UP'];
      }
      // Follow connected segments on a bend. Turning on the first
      // change of floor puts RF back inside the next dash and slash.
      if (plan.exitLane && self.grounded && self.state==='RSI_DASH' && self.facing===-plan.side) {
        if (foe.wayOfSword?.state!==-2 || self.buffControls?.jumpBlock ||
            !plan.exitLane.has(self.lineId) || !(retreatArc(map,self,-plan.side,.6)?.reach>=570))
          return reset();
        plan.floor=self.lineId;
        plan.clearance=1250;
      }
      // The landing jab crosses short, connected pieces of a bend.
      if (plan.landing?.has(self.lineId) && self.grounded && self.state==='RSI_COMBO_Z')
        plan.floor=self.lineId;
      // A jab across a short lip can leave RF falling next to a
      // grounded knight. Cross on the lower lane instead of pressing Z.
      if (plan.stepDown && !self.grounded && self.state==='RSI_JUMP_DOWN' &&
          foe.lineId===plan.stepDown.lineId && foe.grounded && foe.state.startsWith('RSI_DAMAGE_') &&
          surfaceBelow(map,self.x,self.y,self.z,25)===plan.stepDown) {
        plan.floor=plan.stepDown.lineId;
        plan.y=plan.stepDown.start[1];
        plan.reverseAt=tick;
        plan.until=tick+85;
        plan.last=tick;
        return [plan.side>0?'RIGHT':'LEFT','DOWN'];
      }
      // Aiming Shadow Step during the jab sends RF towards LK.
      // Wait for free facing, then cross onto the higher escape route.
      if (plan.highDash || plan.skim) {
        if (tick!==plan.last+1 || tick>plan.until || self.hp<=0 || foe.hp<=0 ||
            foe.id!==plan.target || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
            self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
            foe.wayOfSword?.state!==-2 || (foe.x-self.x)*plan.side<=0) return reset();
        if (plan.sailing && self.grounded) return reset();
        if (plan.stepping && self.skillId===24217) {
          plan.last=tick;
          return [];
        }
        if (self.grounded && self.state!=='RSI_COMBO_Z') {
          const reach=retreatArc(map,self,-plan.side)?.reach??0;
          if (plan.stepping && self.lineId!==plan.floor && self.y>foe.y+150 && reach>=70) {
            const next=surfaceBelow(map,self.x-plan.side*195,self.y+280,self.z,50);
            if (!normalFloor(next) || next.start[1]<self.y || next.end[1]<self.y) return reset();
            plan.floor=self.lineId;
          } else if (reach<175) return reset();
        }
      }
      // A freeze during the retreat should not reverse the jump.
      if (plan.highFall && self.worldStop>0 && self.state==='RSI_DASH_JUMP' &&
          foe.id===plan.target && foe.skillId===21034 && tick===plan.last+1 && tick<plan.until) {
        plan.last=tick;
        return [];
      }
      // Finish the first escape jump on a raised landing if the knight
      // is still below in Destruction. Avoid turning back into the counter
      // as soon as the upper deck changes the current floor.
      if (plan.highFall && self.grounded && self.lineId!==plan.floor &&
          foe.wayOfSword?.state===-2 && (self.y>foe.y+150 || self.lineId===plan.retreatDeck && !foe.grounded) &&
          (foe.x-self.x)*plan.side>260 && retreatArc(map,self,-plan.side)?.reach>=175) {
        plan.floor=self.lineId;
        plan.clearance=1000;
      }
      // Follow the drop to the longer lower deck before turning back
      // towards a knight with Destruction. Recheck the actual landing.
      if (plan.drop && self.state==='RSI_DASH_JUMP' && !self.grounded &&
          self.lastTouchLineId===plan.lower && self.vy<0 &&
          surfaceBelow(map,self.x-plan.side*650,plan.base+40,self.z,25)?.lineId===plan.lower) {
        plan.drop=false;
        plan.evade=true;
        plan.floor=plan.lower;
      }
      if (plan.evade && (foe.wayOfSword?.state!==-2 || foe.skillId!=null || foe.grounded &&
          foe.vx*plan.side>200 || self.grounded && !(retreatArc(map,self,-plan.side)?.reach>=410))) return reset();
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || foe.hp<=0 || self.hp<=0 ||
          self.worldStop>0 || self.inputLock>0 || self.skillId!=null || self.buffControls?.inputBlock ||
          !['RSI_COMBO_Z','RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_DASH_JUMP'].includes(self.state) ||
          (foe.x-self.x)*plan.side>(plan.clearance??(plan.evade?915:720)) || (self.grounded && self.lineId!==plan.floor)) return reset();
      plan.last=tick;
      const away=plan.side>0?'LEFT':'RIGHT';
      if (plan.highDash && !plan.stepping && self.state==='RSI_WAIT' &&
          foe.state.startsWith('RSI_DAMAGE_') && foe.grounded && foe.lineId===plan.floor &&
          !self.hitStop && surfaceBelow(map,self.x-plan.side*565,self.y+25,self.z,25)?.lineId===plan.floor) {
        const key=stepKey?.();
        if (key && !previous.includes(key)) {
          plan.stepping=true;
          return [away,key];
        }
      }
      // Jumping along the crest leaves RF in Mortal Blow range. Once
      // the jab has held LK on the upper deck, use a clear lower lane.
      // The landing jab may pin LK just under the end of an upper
      // walkway. Use the remaining stagger to cross over him when the
      // outward jump would leave RF trapped against the boundary.
      if (plan.crossLip && self.grounded && self.state==='RSI_WAIT' && foe.grounded &&
          foe.lineId===plan.floor && foe.wayOfSword?.state===-2 && !foe.skillId &&
          foe.state.startsWith('RSI_DAMAGE_') && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
          !self.buffControls?.dashBlock && retreatArc(map,self,-plan.side)?.reach<760) {
        const step=d=>surfaceBelow(map,self.x+plan.side*d,self.y+255,self.z,25);
        const top=step(400);
        if (normalFloor(top) && Math.abs(top.start[1]-self.y-240)<10 &&
            Math.abs(top.start[1]-top.end[1])<8 && step(plan.retreatDeck!=null?225:120)===top && step(1090)===top) {
          plan.crossLip=false;
          plan.wall=false;
          plan.highFall=true;
          plan.clearance=1100;
          plan.side=-plan.side;
          return [plan.side>0?'LEFT':'RIGHT'];
        }
      }
      if (plan.passing && self.state==='RSI_WAIT' && foe.grounded &&
          foe.lineId===plan.floor && foe.wayOfSword?.state===-2 &&
          foe.state.startsWith('RSI_DAMAGE_') && !self.canNotJumpTime &&
          !self.buffControls?.jumpBlock && !previous.includes('DOWN')) {
        const lower=surfaceBelow(map,self.x,self.y-30,self.z,25);
        if (normalFloor(lower) && Math.abs(lower.start[1]-lower.end[1])<8 &&
            self.y-lower.start[1]>=660 && self.y-lower.start[1]<=850 &&
            surfaceBelow(map,self.x-plan.side*575,lower.start[1]+25,self.z,25)===lower &&
            [150,330].every(d=>surfaceBelow(map,self.x-plan.side*d,self.y-30,self.z,25)===lower)) {
          plan.under=lower;
          return ['DOWN'];
        }
      }
      if (plan.wall && self.grounded && self.state==='RSI_WAIT' && foe.grounded &&
          foe.lineId===plan.floor && foe.wayOfSword?.state===-2 && !foe.skillId &&
          foe.state.startsWith('RSI_DAMAGE_') && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
          !self.buffControls?.dashBlock && retreatArc(map,self,-plan.side)?.reach<250 &&
          surfaceBelow(map,self.x+plan.side*(plan.turnOut?700:1250),plan.y+45,self.z,25)?.lineId===plan.floor) {
        // When the wall is behind RF, use the remaining hit stun
        // to cross the knight before he can start the counter.
        plan.reverseAt=tick;
        plan.until=tick+73;
        return [plan.side>0?'RIGHT':'LEFT'];
      }
      if (plan.evade && self.state==='RSI_DASH_JUMP') {
        // After LK jumps again, use the next grounded approach before
        // he can match another series of short hops. Against a straight
        // run, build more space first. Keep both landings on this deck.
        const gap=(foe.x-self.x)*plan.side;
        if (!foe.grounded && foe.vy>0) plan.pursued=true;
        if (!plan.clearance && self.downForce && self.vy<0 && previous.includes('DOWN') && self.canNotJumpTime<=4/60 &&
            foe.grounded && foe.lineId===plan.floor && foe.vx*plan.side< -450 && gap>=320 &&
            (gap>=(plan.pursued?350:835) ||
             surfaceBelow(map,self.x-plan.side*565,plan.y+45,self.z,25)?.lineId!==plan.floor) &&
            surfaceBelow(map,self.x+plan.side*1200,plan.y+45,self.z,25)?.lineId===plan.floor) {
          plan.reverseAt=tick;
          plan.until=tick+73;
          return [plan.side>0?'RIGHT':'LEFT','UP'];
        }
        if (surfaceBelow(map,self.x-plan.side*250,plan.y+45,self.z,25)?.lineId!==plan.floor) return reset();
        // Once outside blade range, clear the pursuit with a full jump.
        if (plan.skim && !self.downForce && (plan.sailing || gap>=625)) {
          plan.sailing=true;
          return [away];
        }
        if (self.vy>0 && self.y-plan.y>(plan.skim?50:65)) return [away,'DOWN'];
        if (self.downForce && self.vy<0 && previous.includes('DOWN')) return [away,'UP'];
      }
      if (self.state==='RSI_COMBO_Z') return [];
      if (self.state==='RSI_WALK' && previous.includes(away)) return [];
      if (self.state==='RSI_DASH' && self.canNotJumpTime<=0 && (!plan.evade || self.facing===-plan.side))
        return [away,'UP'];
      return [away];
    }
    const stoppedTicks=Math.round(foe.worldStop*60);
    // A running jump from the floor clears the next shelf. Walking
    // closer first converts the takeoff to a low air dash underneath it.
    if (!plan && stoppedTicks>=30 && foe.sourceStopQueues?.world?.at(-1)?.remaining>=.5 &&
        self.state==='RSI_WAIT' && self.grounded &&
        self.lineId!=null && map?.lines && self.awakening?.remaining>0 && !previous.length &&
        foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && !foe.grounded &&
        foe.vx*self.facing<0 && foe.vy>0 && Math.abs(self.z-foe.z)<20 &&
        foe.y-self.y>=285 && foe.y-self.y<=365) {
      const side=self.facing,gap=(foe.x-self.x)*side;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const shelf=surfaceBelow(map,foe.x,foe.y,foe.z,25);
      if (gap>=365 && gap<=480 && normalFloor(floor) && normalFloor(shelf) &&
          shelf.lineId===foe.lastTouchLineId && Math.abs(shelf.start[1]-self.y-240)<8 &&
          Math.abs(shelf.end[1]-shelf.start[1])<8 && Math.abs(floor.end[1]-floor.start[1])<8 &&
          surfaceBelow(map,self.x+side*80,self.y+25,self.z,25)===floor &&
          surfaceBelow(map,foe.x-side*80,foe.y,foe.z,25)===shelf &&
          surfaceBelow(map,foe.x+side*150,foe.y,foe.z,25)===shelf)
        plan={shelfDash:true,side,start:tick,last:tick-1,target:foe.id,floor:self.lineId,top:shelf.start[1]};
    }
    if (plan?.shelfDash) {
      const {side,start}=plan,toward=side>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*side;
      const stop=foe.sourceStopQueues?.world?.at(-1);
      if (tick!==plan.last+1 || tick-start>25 || foe.id!==plan.target || self.facing!==side ||
          stop?.sourceId!==self.id || !(Math.min(stop.remaining,foe.worldStop)>=6/60) ||
          self.hp<=0 || self.inputLock || self.worldStop || self.hitStop || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.dashBlock ||
          foe.hp<=0 || foe.grounded || foe.state!=='RSI_JUMP_UP' || foe.skillId!=null ||
          foe.superArmor || foe.invincible || foe.forceInvincible || foe.manaBreak?.pendingDown ||
          foe.manaBreak?.active || foe.knockdown?.activated || foe.wayOfSword?.state===-2 ||
          foe.buffs?.some(b=>b.templateId===238) || gap<10 || Math.abs(foe.z-self.z)>20) return reset();
      plan.last=tick;
      if (self.grounded) {
        if (self.lineId!==plan.floor || self.canNotJumpTime || self.buffControls?.jumpBlock ||
            tick-start>3 || !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
        if (self.state==='RSI_DASH') return [toward,'UP'];
        return tick===start+1?[]:[toward];
      }
      if (self.state!=='RSI_DASH_JUMP' || self.canNotAttackTime) return reset();
      // Let the sword lift RF over the edge. A low hit pushes
      // him back onto the starting floor before landing.
      if (gap>165 || self.y<plan.top+40 || foe.y-self.y>45) return [toward];
      reset();
      return ['Z'];
    }
    // A low jump over the next downhill segment is still in the jab's
    // vertical range. Approach along the connected lane, measuring the
    // distance in both axes before committing to a grounded blade.
    if (!plan && stoppedTicks>=12 && self.grounded && self.lineId!=null &&
        self.awakening?.remaining>0 && !self.worldStop && !self.hitStop && !self.inputLock &&
        !self.buffControls?.inputBlock && !self.buffControls?.attackBlock &&
        self.skillId==null && !self.canNotAttackTime && !previous.includes('Z') &&
        ['RSI_WAIT','RSI_WALK'].includes(self.state) && map?.lines &&
        foe.professionId==='LK' && foe.wayOfSword?.state!==-2 && !foe.grounded &&
        foe.state==='RSI_DASH_JUMP' && foe.vy>1800 && !foe.superArmor && !foe.invincible &&
        !foe.forceInvincible && foe.skillId==null && !foe.manaBreak?.pendingDown &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        self.y-foe.y>=35 && self.y-foe.y<=70 && Math.abs(foe.z-self.z)>145) {
      const side=Math.sign(foe.x-self.x),gap=Math.hypot(foe.x-self.x,foe.z-self.z);
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const ramp=normalFloor(deck) && joinedFloor(map,deck,side);
      if (ramp && ramp.lineId===foe.lastTouchLineId && gap>=245 && gap<=485 &&
          foe.vx*side< -600 && Math.abs(deck.start[1]-deck.end[1])<5 &&
          surfaceBelow(map,foe.x,foe.y+25,foe.z,20)===ramp) {
        if (gap>300 || self.facing!==side) return [side>0?'RIGHT':'LEFT'];
        return ['Z'];
      }
    }
    // For a falling target a level below, dashing off the shelf can
    // restart the ascent on Z. Turn once, then drop straight through.
    // The landing may be slightly above the target or a full deck down.
    if (!plan && stoppedTicks>=31 && self.grounded && self.state==='RSI_WAIT' &&
        self.awakening?.remaining>0 && !previous.length && self.lineId!=null && map?.lines &&
        !foe.grounded && foe.vy<0 && ['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state) &&
        self.y-foe.y>=265 && self.y-foe.y<=325 && Math.abs(foe.z-self.z)<25 &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id) {
      const side=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
      const upper=map.lines.find(l=>l.lineId===self.lineId);
      const lower=surfaceBelow(map,self.x,self.y-45,self.z,25);
      if (gap>=125 && gap<=320 && normalFloor(upper) && normalFloor(lower) &&
          ![false,0].includes(upper.nativeFields?.CAN_DOWN) &&
          Math.abs(upper.start[1]-upper.end[1])<8 && Math.abs(lower.start[1]-lower.end[1])<8 &&
          surfaceBelow(map,self.x+side*75,self.y-45,self.z,25)===lower &&
          lower.start[1]-foe.y<=55 && foe.y-lower.start[1]<=195) {
        // Over a jump pad, leave just enough room for the jab to carry
        // RF off the next edge. A second standing swing would miss.
        const pad=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
        const edge=(side>0?lower.end:lower.start)[0];
        const overhang=(foe.x-edge)*side;
        const spring=lower.start[1]>foe.y && isJumpPlatform(pad);
        // Farther past the lip, walking all the way off drops RF onto
        // the spring before he can jab. Brake above the middle deck.
        // With a short stop, spend the extra samples walking to the
        // drop point. Reserve the original 31 ticks for the pickup.
        const approach=244+Math.max(0,stoppedTicks-31)*9;
        const highBounce=gap>=140 && (gap<=approach || stoppedTicks>=37) &&
          spring && overhang>=38 && overhang<=60 &&
          foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
          lower.start[1]-foe.y>=38 && lower.start[1]-foe.y<=53 &&
          Math.abs(upper.start[1]-lower.start[1]-240)<=8 &&
          pad.nativeFields?.JUMP_SPEED_Y>=3700 && lower.start[1]-pad.start[1]>=580 &&
          Math.abs(pad.start[1]-pad.end[1])<8 && [pad.start,pad.end].every(p=>Math.abs(p[2]-foe.z)<25) &&
          [foe.x,edge+side*340].every(x=>pad.start[0]<=x && x<=pad.end[0] &&
            (surfaceBelow(map,x,foe.y,foe.z,25)?.start[1]??-Infinity)<pad.start[1]);
        if (highBounce || gap<=195 && surfaceBelow(map,self.x+side*120,self.y-45,self.z,25)===lower)
          plan={pierce:true,falling:foe.state,spring:highBounce || (spring && overhang>=0 && overhang<=30),
            dropGap:highBounce ? overhang+91 : null,pad:highBounce?pad.lineId:null,
            target:foe.id,last:tick-1,until:tick+40,side,floor:lower.lineId,upper:self.lineId};
      }
    }
    // Drop through the platform to meet a rising knight below its lip.
    // A jab from above can lift him onto our floor with time to Roll.
    if (!plan && stoppedTicks>=31 && self.grounded && self.state==='RSI_WAIT' &&
        self.awakening?.remaining>0 && !previous.length && self.lineId!=null && map?.lines &&
        foe.professionId==='LK' && foe.state==='RSI_JUMP_UP' && foe.vy>750 &&
        foe.lastTouchLineId!==self.lineId && !foe.grounded &&
        foe.y-self.y>=-55 && foe.y-self.y<=-15 && Math.abs(foe.z-self.z)<25 &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id) {
      const side=self.facing,gap=(foe.x-self.x)*side;
      const upper=map.lines.find(l=>l.lineId===self.lineId);
      const lower=surfaceBelow(map,foe.x,self.y-70,self.z,25);
      // On a long approach, walking leaves no time for X. Brake the
      // dash over the lower deck and drop instead of jabbing from above.
      const run=foe.wayOfSword?.state!==-2 && self.y-foe.y>=32 && gap>=360 && gap<=435 && stoppedTicks>=35 &&
        !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
        !self.buffControls?.jumpBlock && !self.canNotJumpTime && !self.canNotAttackTime &&
        surfaceBelow(map,foe.x-side*165,self.y-70,self.z,25)===lower;
      if ((run || foe.wayOfSword?.state===-2 && gap>=155 && gap<=255) &&
          foe.vx*side<0 && normalFloor(upper) && normalFloor(lower) &&
          Math.abs(upper.start[1]-upper.end[1])<8 && lower.lineId===foe.lastTouchLineId &&
          Math.abs(lower.start[1]-lower.end[1])<8 && self.y-lower.start[1]>=230 && self.y-lower.start[1]<=275 &&
          surfaceBelow(map,foe.x-side*145,self.y-70,self.z,25)===lower &&
          surfaceBelow(map,foe.x+side*280,self.y-70,self.z,25)===lower &&
          surfaceBelow(map,foe.x,self.y+35,self.z,25)===upper)
        plan={pierce:true,run,start:tick,target:foe.id,last:tick-1,until:tick+44,side,floor:lower.lineId,upper:self.lineId};
    }
    // A standing jab can clip the rising knight but leaves RF on the
    // upper deck. Drop immediately and press X only after leaving it.
    if (!plan && stoppedTicks>=31 && self.grounded && self.state==='RSI_WAIT' &&
        self.awakening?.remaining>0 && !previous.length && self.lineId!=null && map?.lines &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock && !self.canNotJumpTime &&
        !self.canNotAttackTime && Math.abs(self.vx)<60 && foe.professionId==='LK' &&
        foe.wayOfSword?.state!==-2 && !foe.grounded && ['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(foe.state) &&
        foe.vy>750 && foe.vx*self.facing>0 && foe.lastTouchLineId!==self.lineId &&
        self.y-foe.y>=105 && self.y-foe.y<=145 && Math.abs(foe.z-self.z)<25 &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id) {
      const side=self.facing,gap=(foe.x-self.x)*side;
      const upper=map.lines.find(l=>l.lineId===self.lineId);
      // A dash jump can start on an offset lower deck. Walk over its
      // landing first so the spike does not fall past the return jab.
      const approach=foe.state==='RSI_DASH_JUMP';
      const dropGap=approach?100:null;
      const lower=surfaceBelow(map,approach?foe.x:self.x,self.y-45,self.z,25);
      const brakeEdge=approach?foe.x-side*(dropGap+15):self.x-side*35;
      // Reserve time to stop walking, drop and reach the descending hitbox.
      const reachable=approach ?
        gap>=145 && gap<=250 && stoppedTicks>=15+Math.ceil((gap-dropGap)/8) &&
        surfaceBelow(map,foe.x-side*dropGap,self.y+35,self.z,25)===upper :
        gap>=35 && gap<=125;
      const down=upper?.nativeFields?.CAN_DOWN;
      if (reachable && normalFloor(upper) && normalFloor(lower) &&
          ![false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down) &&
          lower.lineId===foe.lastTouchLineId && Math.abs(upper.start[1]-upper.end[1])<8 &&
          Math.abs(lower.start[1]-lower.end[1])<8 && Math.abs(self.y-lower.start[1]-240)<8 &&
          foe.y-lower.start[1]>=95 && foe.y-lower.start[1]<=135 &&
          Math.abs(upper[side>0?'end':'start'][0]-foe.x)<=95 &&
          [brakeEdge,foe.x,foe.x+side*280].every(x=>surfaceBelow(map,x,self.y-45,self.z,25)===lower))
        plan={pierce:true,near:true,rising:foe.state,dropGap,side,target:foe.id,last:tick-1,until:tick+(approach?40:35),
          floor:lower.lineId,upper:self.lineId};
    }
    if (plan?.pierce) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target ||
          self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.inputLock>0 || self.worldStop>0 ||
          self.skillId!=null || self.buffControls?.inputBlock ||
          (!plan.falling || plan.cut) && self.facing!==plan.side ||
          foe.skillId!=null || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
          foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown) return reset();
      plan.last=tick;
      const gap=(foe.x-self.x)*plan.side;
      if (plan.follow) {
        if (!['RSI_DAMAGE_AIR_SMALL','RSI_DAMAGE_AIR_DOWN','RSI_DAMAGE_SMALL_FRONT',
            'RSI_DAMAGE_SMALL_BACK'].includes(foe.state)) return reset();
        if (self.grounded) return self.lineId===plan.floor && self.state==='RSI_COMBO_Z'?[]:reset();
        // Z carries RF over the edge. Spike again while LK is still
        // airborne, then take one free jab on the lower floor and leave
        // before a grounded follow-up can trigger Destruction.
        if (plan.drift!=null) {
          if (self.state!=='RSI_JUMP_DOWN' || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
              gap<=0 || gap>180 || self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
              surfaceBelow(map,self.x,self.y,self.z,25)?.lineId!==plan.lower) return reset();
          plan.follow=false;
          plan.cut=true;
          plan.floor=plan.lower;
          return ['DOWN','X'];
        }
        if (self.state!=='RSI_JUMP_DOWN' || gap<=0 || gap>180 || self.canNotAttackTime) return reset();
        if (plan.pad!=null && !self.buffControls?.attackBlock && foe.state==='RSI_DAMAGE_AIR_SMALL') {
          plan.rebound=true;
          plan.until=tick+74;
        } else reset();
        return ['DOWN','X'];
      }
      if (!plan.cut) {
        if (foe.state!==(plan.falling??plan.rising??'RSI_JUMP_UP') || stoppedTicks<10 ||
            foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
        if (self.grounded && self.lineId===plan.upper) {
          if (plan.run) {
            if (self.buffControls?.dashBlock || self.buffControls?.jumpBlock) return reset();
            if (tick===plan.start+1) return [];
            if (gap>200) return [plan.side>0?'RIGHT':'LEFT'];
            return self.state==='RSI_DASH'?[]:['DOWN'];
          }
          if (self.facing!==plan.side || gap>(plan.dropGap??(plan.spring?115:plan.falling?195:145)))
            return [plan.side>0?'RIGHT':'LEFT'];
          if (plan.rising==='RSI_DASH_JUMP' && (self.buffControls?.jumpBlock ||
              self.buffControls?.attackBlock || self.canNotJumpTime || self.canNotAttackTime ||
              surfaceBelow(map,self.x,self.y-45,self.z,25)?.lineId!==plan.floor)) return reset();
          return self.state==='RSI_WALK'?[]:['DOWN'];
        }
        if (self.state!=='RSI_JUMP_DOWN' || self.canNotAttackTime>0) return reset();
        if (plan.falling && self.y-foe.y>255) return ['DOWN'];
        plan.cut=true;
        return ['DOWN','X'];
      }
      if (!self.grounded) return self.state==='RSI_JUMP_COMBO_X'?['DOWN']:reset();
      if (foe.state!=='RSI_DAMAGE_AIR_DOWN' || self.lineId!==plan.floor || gap<=0 ||
          self.state!=='RSI_JUMP_LANDING' || self.canNotAttackTime>0) return reset();
      if (plan.falling || plan.run || plan.near) {
        if (plan.spring) {plan.follow=true;plan.until=tick+24;}
        else reset();
        return ['Z'];
      }
      plan.pierce=false;
      plan.leave=true;
      plan.until=tick+70;
      return ['Z'];
    }
    // Catch a red knight where a forward jump would go past the
    // target. At the edge of a bend, drift only until the flat landing
    // is within reach. Against a stationary slash keep the jump vertical.
    if (!plan && stoppedTicks>=32 && !previous.length && self.grounded && self.lineId!=null &&
        self.state==='RSI_WAIT' && !self.hitStop && !self.worldStop && !self.inputLock &&
        self.skillId==null && self.awakening?.remaining>0 && Math.abs(self.vx)<60 &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.attackBlock && map?.lines && foe.professionId==='LK' &&
        foe.wayOfSword?.state===-2 && !foe.grounded && foe.skillId==null && !foe.superArmor &&
        !foe.invincible && !foe.forceInvincible && !foe.knockdown?.activated &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id) {
      const side=self.facing,gap=(foe.x-self.x)*side,h=foe.y-self.y,dz=Math.abs(self.z-foe.z);
      const close=foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.facing===side &&
        Math.abs(foe.vx)<60 && foe.vy<0 && gap>=35 && gap<=80 && h>=140 && h<=178 &&
        dz<15 && foe.lastTouchLineId===self.lineId;
      const bend=foe.state==='RSI_DASH_JUMP' && foe.facing===-side && foe.vx*side< -950 &&
        foe.vy>1450 && h>=115 && h<=150 && gap>=290 && gap<=325 && dz>=35 && dz<=65;
      if (close || bend) {
        let deck=map.lines.find(l=>l.lineId===self.lineId);
        const landing=new Set();
        for(let n=0;n<=4 && normalFloor(deck);n++) {
          if (deck.lineId===foe.lastTouchLineId) {
            if (close ? surfaceBelow(map,foe.x+side*165,self.y+45,self.z,25)===deck :
                landing.size>=2 && Math.abs(deck[side>0?'start':'end'][1]-self.y)<8 &&
                surfaceBelow(map,foe.x,foe.y,foe.z,25)===deck) {
              landing.add(deck.lineId);
              plan={redCatch:true,bend,start:tick,target:foe.id,side,landing,y:self.y};
            }
            break;
          }
          if (Math.abs(deck.start[1]-self.y)>8 || Math.abs(deck.end[1]-self.y)>8) break;
          landing.add(deck.lineId);
          deck=joinedFloor(map,deck,side);
        }
      }
    }
    if (plan?.redCatch) {
      const age=tick-plan.start,swing=plan.bend?11:14;
      if (age>38 || foe.id!==plan.target || self.facing!==plan.side || self.worldStop ||
          self.inputLock || self.skillId!=null || self.buffControls?.attackBlock || self.canNotAttackTime ||
          foe.superArmor || foe.invincible || foe.forceInvincible || foe.skillId!=null ||
          foe.manaBreak?.pendingDown || foe.knockdown?.activated) return reset();
      if (!age) return ['UP'];
      if (self.grounded) {
        if (!plan.landing.has(self.lineId) || self.state!=='RSI_JUMP_LANDING' ||
            foe.state!=='RSI_DAMAGE_AIR_DOWN' || (foe.x-self.x)*plan.side<=0) return reset();
        plan={leave:true,highFall:true,landing:plan.landing,peel:plan.bend?null:tick,
          side:plan.side,target:foe.id,last:tick,until:tick+108,
          floor:self.lineId,y:self.y};
        return [self.facing>0?'RIGHT':'LEFT','Z'];
      }
      if (age<=swing && (self.state!=='RSI_JUMP_UP' || !stoppedTicks ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id)) return reset();
      if (age>swing && self.state!=='RSI_JUMP_COMBO_X') return reset();
      if (plan.bend && age<=6) return [plan.side>0?'RIGHT':'LEFT','DOWN'];
      if (!plan.bend && age===1) return [];
      return age===swing?['DOWN','X']:['DOWN'];
    }
    if (!plan) plan=closeKnight(self,foe,map,previous,tick,stoppedTicks);
    if (plan?.brake) {
      if (tick!==plan.last+1 || tick>plan.until || self.hp<=0 || foe.id!==plan.target ||
          self.worldStop>0 || self.inputLock>0 || self.skillId!=null || self.buffControls?.inputBlock ||
          foe.hp<=0 || foe.skillId!=null || foe.invincible || foe.forceInvincible>0 ||
          foe.superArmor || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || (plan.laneSlope ? Math.hypot(foe.x-self.x,foe.z-self.z)>170 : Math.abs(foe.z-self.z)>30) ||
          plan.laneSlope && Math.abs(foe.z-self.z-plan.laneSlope*(foe.x-self.x))>6) return reset();
      plan.last=tick;
      const blade=plan.slash?'Z':'X';
      const stopped=stoppedTicks>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
      if (!stopped && (!plan.strike || foe.state!==(plan.slash?'RSI_DAMAGE_AIR_SMALL':'RSI_DAMAGE_AIR_DOWN')))
        return reset();
      if (plan.strike) {
        if (!self.grounded) return self.state==='RSI_JUMP_COMBO_'+blade ? ['DOWN'] : reset();
        if (stopped || self.lineId!==plan.floor || self.state!=='RSI_JUMP_LANDING' ||
            (foe.x-self.x)*self.facing<=0 || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
        if (plan.drift!=null) {
          plan.brake=false;
          plan.pierce=true;
          plan.follow=true;
          plan.until=tick+28;
        } else if (plan.red) {
          plan.leave=true;
          plan.brake=false;
          plan.until=tick+135;
          plan.y=plan.base;
          // If there is room, keep moving until we are outside the
          // knight's skill reach. A descending jab leaves a shorter
          // window to clear Impact Smash, so take a full jump.
          if (plan.lowFall) {
            const lane=retreatArc(map,self,-plan.side,.6);
            if (lane?.reach>=570) plan.exitLane=new Set(Array.from(lane.lines,l=>l.lineId));
          }
          const room=retreatArc(map,self,-plan.side)?.reach??0;
          if (room>=1750 && (plan.wall || plan.highSlash))
            plan.clearance=plan.highSlash?1200:1050;
          plan.evade=!plan.highFall && (plan.clearance?plan.wall:plan.slash);
        } else reset();
        return ['Z'];
      }
      if (self.grounded) {
        if (plan.approach) {
          if (self.lineId!==plan.floor || foe.state!==plan.approach || stoppedTicks<18 ||
              foe.wayOfSword?.state===-2 || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
          if ((foe.x-self.x)*plan.side>205) return [plan.side>0?'RIGHT':'LEFT'];
        }
        if (self.facing!==plan.side) return [plan.side>0?'RIGHT':'LEFT'];
        if (self.state==='RSI_WALK') return [];
        return self.state==='RSI_WAIT' && !self.canNotJumpTime ? ['UP'] : reset();
      }
      if (plan.drift!=null) {
        const air=tick-plan.drift, right=plan.side>0;
        if (self.buffControls?.jumpBlock || self.buffControls?.attackBlock || stoppedTicks<12 ||
            !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
        if (air===1) return ['DOWN',right?'LEFT':'RIGHT'];
        if (air<17) return ['DOWN'];
        if (air!==17 || self.state!=='RSI_JUMP_DOWN' || self.canNotAttackTime>0) return reset();
        plan.strike=true;
        return ['DOWN',right?'RIGHT':'LEFT','X'];
      }
      if (self.buffControls?.jumpBlock || self.state!=='RSI_JUMP_UP' || stoppedTicks<11) return reset();
      // Use the quicker diving Z against a live air slash. For a dash
      // jumper leave three ticks for the fall to keep the landing jab in range.
      const rise=self.y-plan.base;
      const brakeHeight=plan.rise??(plan.wall || plan.slash?45:plan.drop?120:150);
      if (rise<brakeHeight) return [];
      if (plan.fall==null) plan.fall=tick;
      // A retreating target can touch down before the jab if the spike
      // lands too early in the arc. Keep braking through two more ticks.
      const delay=plan.delay??(plan.retreating?8:plan.wall?6:3);
      if (!plan.slash && !plan.drop && tick-plan.fall<delay) return ['DOWN'];
      if (self.canNotAttackTime>0 || previous.includes(blade)) return reset();
      plan.strike=true;
      return ['DOWN',blade];
    }
    // Arc Enemy can leave a single stationary jump with 21 frames of
    // freeze. Start immediately on a clear lane instead of walking first.
    const shortStop=!plan && stoppedTicks===21 && self.state==='RSI_WAIT' &&
      self.sourceArcEnemy?.data?.length>0 && !self.sourceArcEnemy.effects?.some(e=>e.alive && e.dirSpeed>0) &&
      self.lineId!=null && self.lineId===foe.lastTouchLineId && self.facing*(foe.x-self.x)>35 &&
      Math.abs(foe.x-self.x)<=410 &&
      Math.abs(foe.vx)<10 && foe.y-self.y>=100 && !foe.superArmor && !foe.invincible &&
      foe.wayOfSword?.state!==-2 && Math.abs(foe.z-self.z)<20 && !self.buffControls?.attackBlock;
    if (!plan && !shortStop && !(stoppedTicks>=22) &&
        !(stoppedTicks===21 && self.state==='RSI_WALK' && previous.includes(self.facing>0?'RIGHT':'LEFT'))) return null;
    const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      ['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state);
    // At point-blank range on a diagonal slope, steering into the jump
    // crosses the falling defender. Turn and brake on the ramp, then rise
    // vertically and keep Down held through the spike and landing.
    if (!plan && frozen && stoppedTicks>=35 && self.state==='RSI_WAIT' && self.grounded &&
        self.lineId!=null && foe.lastTouchLineId===self.lineId && map?.lines &&
        self.awakening?.remaining>0 && !previous.length && !self.hitStop && !self.canNotJumpTime &&
        foe.professionId==='GM' && foe.vy< -550 && Math.abs(foe.z-self.z)<=35) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const downhill=normalFloor(floor)?Math.sign(floor.start[1]-floor.end[1]):0;
      const side=foe.state==='RSI_DASH_JUMP'?-downhill:downhill;
      const gap=(foe.x-self.x)*side,height=foe.y-self.y;
      // A falling dash jump uphill needs the same vertical takeoff.
      // Even a single uphill stride carries the first slash past GM.
      const dash=foe.state==='RSI_DASH_JUMP' && height>=350 && height<=370 &&
        self.facing===side && foe.facing===side && foe.vx*side>0 && gap>=15 &&
        !self.canNotAttackTime && !self.buffControls?.attackBlock && !foe.manaBreak?.active &&
        !foe.buffs?.some(b=>b.templateId===238) && foe.wayOfSword?.state!==-2;
      if ((dash || foe.state==='RSI_JUMP_DOWN' && height>=245 && height<=340) &&
          side && gap>=-5 && gap<=35 &&
          (self.x-floor[side>0?'start':'end'][0])*side>60 &&
          Math.abs(floor.start[1]-floor.end[1])>50 && Math.abs(floor.end[2]-floor.start[2])>100 &&
          surfaceBelow(map,foe.x,foe.y,foe.z,25)===floor && joinedFloor(map,floor,side))
        plan={vertical:true,uphillDash:dash,last:tick-1,until:tick+49,target:foe.id,floor:self.lineId,side,
          backUntil:gap+(self.facing===side?7:-7)<11?tick+3:tick};
    }
    // On a diagonal ramp take the full jump before cutting. GM can
    // fall almost vertically behind RF on the uphill side. Leave
    // horizontal room for the jab and check the supported run-out.
    if (!plan && frozen && stoppedTicks>=35 && self.state==='RSI_WAIT' && self.grounded &&
        self.lineId!=null && foe.lastTouchLineId===self.lineId && map?.lines &&
        self.awakening?.remaining>0 && !previous.length && !self.hitStop && !self.canNotJumpTime &&
        !self.canNotAttackTime && foe.y-self.y>=350 && foe.y-self.y<=385) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const side=-self.facing, gap=(foe.x-self.x)*side;
      const uphill=foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
        foe.facing===side && gap>=10 && gap<=35 && Math.abs(foe.z-self.z)<=35 &&
        foe.cooldowns?.[28218]>1 && foe.sourceElesisBreakCharge<2000 &&
        !foe.buffs?.some(b=>b.templateId===238) && !self.buffControls?.attackBlock &&
        !foe.manaBreak?.active && normalFloor(floor) && joinedFloor(map,floor,side)!=null;
      const downhill=foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' &&
        foe.vy>=0 && foe.vy<400 && Math.abs(foe.z-self.z)<=20 && gap>=2 && gap<=18;
      if ((uphill || downhill) && normalFloor(floor) && foe.vx*side>0 &&
          (floor.start[1]-floor.end[1])*side*(uphill?-1:1)>50 && Math.abs(floor.end[2]-floor.start[2])>100 &&
          (self.x-floor[side>0?'start':'end'][0])*side>60 &&
          surfaceBelow(map,foe.x,foe.y,foe.z,25)===floor)
        plan={vertical:true,apex:tick,uphill,last:tick-1,until:tick+65,target:foe.id,floor:self.lineId,side};
    }
    if (plan?.vertical) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || self.hp<=0 || foe.hp<=0 ||
          self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.jumpBlock || foe.skillId!=null ||
          foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || !(frozen || plan.strike && foe.state==='RSI_DAMAGE_AIR_DOWN')) return reset();
      plan.last=tick;
      if (plan.strike) {
        // A fast fall cuts under a downhill target. Hold Down for
        // the uphill landing so the jab still leads into ZZ.
        if (!self.grounded) return self.state==='RSI_JUMP_COMBO_X'?(plan.apex!=null&&!plan.uphill?[]:['DOWN']):reset();
        if (frozen || self.lineId!==plan.floor || !['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state) ||
            self.canNotAttackTime>0 || previous.includes('Z') || (foe.x-self.x)*self.facing<=0) return reset();
        // The jab carries RF downhill. Pressing it too soon crosses under
        // the defender, leaving the next hit on the wrong side of the ramp.
        plan.landed??=tick;
        if (plan.apex==null && tick-plan.landed<3 && foe.y-self.y+foe.vy*5/60>155) return [];
        // LK is still airborne on Z, but a grounded ZZ can arm
        // Destruction. Leave uphill while the jab is holding him.
        if (plan.apex!=null && !plan.uphill && foe.wayOfSword?.state===-2) {
          plan.leave=true;
          plan.until=tick+67;
        } else reset();
        return ['Z'];
      }
      if (plan.apex!=null) {
        const age=tick-plan.apex;
        if (!age) return ['UP'];
        if (self.state!=='RSI_JUMP_UP' || stoppedTicks<11) return reset();
        // Drift away before turning. For the uphill jab, measure the
        // gap along the ramp so ZZ will still face the defender.
        if (age<2) return [];
        if (plan.turn==null) {
          if (plan.uphill ? age<11 && Math.hypot(foe.x-self.x,foe.z-self.z)<70 : age<6)
            return [plan.side>0?'LEFT':'RIGHT'];
          plan.turn=tick;
          return [plan.side>0?'RIGHT':'LEFT'];
        }
        if (self.vy>250) return [];
        if (self.canNotAttackTime>0 || previous.includes('X') || self.facing!==plan.side) return reset();
        plan.strike=true;
        return ['DOWN','X'];
      }
      if (self.grounded) {
        // Allow for the last stride into the turn. At overlap the blade
        // would start beyond the defender without a short uphill step.
        if (tick<plan.backUntil) return [plan.side>0?'LEFT':'RIGHT'];
        if (self.facing!==plan.side) return [plan.side>0?'RIGHT':'LEFT'];
        if (self.state==='RSI_WALK') return [];
        return self.state==='RSI_WAIT' && !self.canNotJumpTime ? ['UP'] : reset();
      }
      if (self.state!=='RSI_JUMP_UP' || stoppedTicks<11) return reset();
      if (plan.uphillDash) {
        // The slope rises into the knockback. Start X during the
        // ascent and land in time for the jab before GM can respond.
        if (self.y<foe.y-190) return [];
        if (self.vy>900) return ['DOWN'];
      } else {
        if (self.vy>600 && self.y<foe.y+35) return [];
        if (self.vy>250) return ['DOWN'];
      }
      if (self.canNotAttackTime>0 || previous.includes('X')) return reset();
      plan.strike=true;
      return ['DOWN','X'];
    }

    // If Awakening carries RF off a ledge, a spring can send a
    // regular slash above the frozen target. Launch towards the middle,
    // dash back, then let dash-jump X carry RF onto the side platform.
    if (!plan && frozen && stoppedTicks>=36 && self.awakening?.remaining>0 &&
        self.state==='RSI_JUMP_DOWN' && !self.grounded && self.vy< -1200 &&
        self.mp>=self.manaBreak?.minimumCharge+15 && !self.inputLock &&
        !self.buffControls?.dashBlock && !self.canNotAttackTime && !previous.length &&
        foe.professionId==='LK' && foe.wayOfSword?.state!==-2 && foe.vy<0 &&
        self.lastTouchLineId===foe.lastTouchLineId && Math.abs(self.x-foe.x)<45 &&
        Math.abs(self.z-foe.z)<20 && map?.lines) {
      const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      if (isJumpPlatform(floor) && floor.nativeFields?.JUMP_SPEED_Y>=3700 &&
          floor.nativeFields.JUMP_SPEED_Y<=3900 && Math.abs(floor.nativeFields.JUMP_SPEED_X-1500)<100 &&
          self.y-floor.start[1]>=285 && self.y-floor.start[1]<=330 &&
          foe.y-floor.start[1]>=812 && foe.y-floor.start[1]<=840) {
        const side=Math.sign(foe.x-(floor.start[0]+floor.end[0])/2);
        const edge=side>0?floor.end[0]:floor.start[0],inside=(edge-foe.x)*side;
        const deck=surfaceBelow(map,edge+side*70,foe.y+50,self.z,25);
        if (inside>=15 && inside<=55 && normalFloor(deck) && Math.abs(deck.start[1]-foe.y)<=35 &&
            Math.abs(deck.start[1]-deck.end[1])<6 &&
            surfaceBelow(map,edge+side*365,foe.y+50,self.z,25)===deck)
          plan={spring:true,side,target:foe.id,last:tick-1,until:tick+72,from:floor.lineId,floor:deck.lineId};
      }
    }
    if (plan?.spring) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || self.hp<=0 ||
          self.worldStop>0 || self.hitStop>0 || self.skillId!=null ||
          self.buffControls?.inputBlock || foe.hp<=0 || foe.invincible || foe.superArmor ||
          foe.forceInvincible>0 || foe.skillId!=null || foe.manaBreak?.pendingDown ||
          foe.manaBreak?.active || foe.knockdown?.activated ||
          !(frozen || plan.blade && foe.state==='RSI_DAMAGE_AIR_SMALL')) return reset();
      plan.last=tick;
      const back=plan.side>0?'LEFT':'RIGHT',ahead=plan.side>0?'RIGHT':'LEFT';
      if (plan.launch==null) {
        if (!self.grounded && self.state==='RSI_JUMP_DOWN') return [back];
        if (self.pendingPlatformJump?.lineId!==plan.from || stoppedTicks<25) return reset();
        plan.launch=tick;
      }
      const age=tick-plan.launch;
      // The second tap must start the dash as the spring releases control.
      if (age<7) return age===4 || age===6?[ahead]:[];
      if (self.inputLock>0) return reset();
      if (self.state==='RSI_DASH_JUMP' && frozen && !plan.blade) {
        if (foe.y-self.y>160) return [ahead];
        if (stoppedTicks<12 || self.canNotAttackTime>0) return reset();
        plan.blade=tick;
        return [ahead,'X'];
      }
      if (self.state==='RRF_DASH_JUMP_COMBO_X' && !self.grounded)
        return tick-plan.blade<4?[ahead,'DOWN']:['DOWN'];
      if (frozen || !self.grounded || self.lineId!==plan.floor) return reset();
      if (self.facing===plan.side) return [back];
      reset();
      return ['Z'];
    }
    // Lift a low falling knight before the feet touch down. Against
    // Destruction, disengage after the jab. Otherwise confirm standing ZZ.
    if (!plan && frozen && stoppedTicks>=31 && self.state==='RSI_WAIT' && self.grounded &&
        self.lineId!=null && self.awakening?.remaining>0 && !previous.length && !foe.grounded &&
        foe.professionId==='LK' && foe.vy<=0 &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && Math.abs(foe.z-self.z)<25 && map?.lines) {
      const side=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const red=foe.wayOfSword?.state===-2;
      // A target descending onto the platform above us can escape after
      // jump Z if we release forward. Walk into range, carry through
      // the slash and fast-fall onto that platform for the next jab.
      if (red && stoppedTicks>=35 && gap>350 && gap<=455 && side===self.facing &&
          height>=285 && height<=330 && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
          normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<6) {
        const top=surfaceBelow(map,foe.x,foe.y+15,foe.z,25);
        if (normalFloor(top) && top.lineId===foe.lastTouchLineId &&
            Math.abs(top.start[1]-self.y-240)<6 && Math.abs(top.end[1]-self.y-240)<6 &&
            surfaceBelow(map,foe.x-side*170,foe.y+15,foe.z,25)===top &&
            surfaceBelow(map,foe.x-side*300,self.y+45,self.z,25)===deck)
          plan={lift:true,red,climbTo:top.lineId,base:self.y,last:tick-1,until:tick+58,
            target:foe.id,floor:self.lineId,side};
      }
      // Brake before takeoff so the first slash lifts the falling
      // knight instead of carrying him to the ground in Destruction.
      const ordinary=foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && height>=(red?45:35) &&
        height<=125 && (red || foe.vy< -900 && foe.vx*side<0);
      // For a fast incoming knight, the jab leaves little space to
      // escape Destruction. Check the outward lane before going in.
      const incoming=red && gap>=390 && gap<=455 && foe.vx*side<0 && foe.vy< -900 &&
        !self.sourceArcEnemy?.data?.length && !self.buffControls?.attackBlock;
      const skim=incoming && foe.state==='RSI_JUMP_DOWN' && height>=35 && height<45 &&
        retreatArc(map,self,-side)?.reach>=1350;
      const highDash=incoming && foe.state==='RSI_DASH_JUMP' && height>125 && height<=165 &&
        foe.vy< -1300 && foe.vx*side< -1000 && retreatArc(map,self,-side)?.reach>=900 &&
        !!stepKey?.();
      if ((ordinary || skim || highDash) && gap>305 && gap<=472 && stoppedTicks>=36 &&
          self.facing===side &&
          foe.lastTouchLineId===self.lineId && foe.lineId==null && normalFloor(deck) &&
          Math.abs(deck.start[1]-deck.end[1])<6 && Math.abs(deck.start[2]-deck.end[2])<25 &&
          [self.x,foe.x-side*300,foe.x,foe.x+side*30].every(x=>
            surfaceBelow(map,x,self.y+215,self.z,25)===deck))
        plan={lift:true,red,skim,highDash,run:tick,last:tick-1,until:tick+54,target:foe.id,floor:self.lineId,side};
      // If the knight has just fallen past the next platform, walking
      // forward can carry RF into it. Cut vertically from the lower deck.
      const nearLip=height>=110 && height<=160 && gap>=145 && gap<=205 && self.facing===side &&
        foe.lineId!=null && foe.lineId!==self.lineId && foe.lastTouchLineId===self.lineId &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*side<0 &&
        surfaceBelow(map,foe.x+side*75,self.y+265,self.z,25)?.lineId===foe.lineId;
      if (red && (nearLip || height>=45 && height<=125 && gap>=55 && gap<=225) && normalFloor(deck) &&
          Math.abs(deck.start[1]-deck.end[1])<6 &&
          [self.x-side*500,self.x,foe.x,...(nearLip?[]:[foe.x+side*110])].every(x=>
            surfaceBelow(map,x,self.y+215,self.z,25)===deck))
        plan={lift:true,red,nearLip,last:tick-1,until:tick+40,target:foe.id,floor:self.lineId,side};
    }
    if (plan?.lift) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || self.hp<=0 ||
          self.worldStop>0 || self.inputLock>0 || self.hitStop>0 || self.skillId!=null ||
          self.buffControls?.inputBlock || foe.hp<=0 || foe.invincible || foe.superArmor ||
          foe.forceInvincible>0 || foe.skillId!=null || foe.manaBreak?.pendingDown ||
          foe.manaBreak?.active || foe.knockdown?.activated ||
          !(frozen || plan.blade && foe.state==='RSI_DAMAGE_AIR_SMALL')) return reset();
      plan.last=tick;
      if (plan.climbTo!=null) {
        const ahead=plan.side>0?'RIGHT':'LEFT';
        if ((foe.x-self.x)*plan.side<0 || self.facing!==plan.side) return reset();
        if (!plan.blade && self.grounded && self.lineId===plan.floor && frozen)
          return (foe.x-self.x)*plan.side>325?[ahead]:[ahead,'UP'];
        if (self.state==='RSI_JUMP_UP' && !plan.blade && frozen) {
          if (self.y-plan.base<150) return [ahead];
          if (stoppedTicks<8 || self.canNotAttackTime>0) return reset();
          plan.blade=true;
          return [ahead,'Z'];
        }
        if (self.state==='RSI_JUMP_COMBO_Z') return [ahead,'DOWN'];
        if (!plan.blade || !self.grounded || self.lineId!==plan.climbTo) return reset();
        plan.floor=plan.climbTo;
      }
      if (self.grounded) {
        if (self.lineId!==plan.floor) return reset();
        if (!plan.blade && frozen && plan.run!=null) {
          const ahead=plan.side>0?'RIGHT':'LEFT',age=tick-plan.run;
          if (age<3) return age===1?[]:[ahead];
          if (self.state==='RSI_DASH') return (foe.x-self.x)*plan.side>332?[ahead]:[];
          if (self.state==='RSI_DASH_END') return ['UP'];
          if (self.state==='RSI_JUMP_READY') return [ahead];
          return reset();
        }
        if (!plan.blade && frozen) {
          const gap=(foe.x-self.x)*plan.side;
          if (self.facing!==plan.side || !plan.nearLip && gap>135 && stoppedTicks>24)
            return [plan.side>0?'RIGHT':'LEFT'];
          if (self.state==='RSI_WALK') return [];
          return self.state==='RSI_WAIT'?['UP']:reset();
        }
        if (frozen || self.state!=='RSI_JUMP_LANDING' || previous.includes('Z')) return reset();
        if (plan.red) {
          plan.leave=true;
          plan.until=tick+(plan.highDash || plan.skim?105:67);
          if (plan.highDash || plan.skim) plan.clearance=1350;
          if (plan.skim) {
            plan.evade=true;
            plan.y=self.y;
          }
        } else reset();
        return ['Z'];
      }
      if (self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
      if (!frozen || plan.blade || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      if (self.vy>(plan.run!=null?350:0)) return ['DOWN'];
      if (stoppedTicks<7 || self.canNotAttackTime>0) return reset();
      plan.blade=true;
      return ['DOWN','Z'];
    }
    // A knight falling through the lip of a higher platform can be
    // spiked onto the deck below. Hold down before X to delay contact
    // until the landing jab can reach under our own platform.
    if (!plan && frozen && stoppedTicks>=32 && self.state==='RSI_WAIT' && self.grounded &&
        self.awakening?.remaining>0 && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.jumpBlock && !previous.length && !foe.grounded && map?.lines &&
        foe.professionId==='LK' && foe.wayOfSword?.state!==-2 && foe.state==='RSI_JUMP_DOWN' &&
        foe.lineId!=null && foe.downForce && foe.vy<0 && Math.abs(foe.z-self.z)<25) {
      const side=self.facing,gap=(foe.x-self.x)*side,height=foe.y-self.y;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const edge=side>0?floor?.end[0]:floor?.start[0];
      if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<6 &&
          height>=130 && height<=165 && gap>=120 && gap<=170 &&
          (foe.x-edge)*side>0 && (foe.x-edge)*side<=40 && (edge-self.x)*side<=140 &&
          surfaceBelow(map,foe.x,self.y+265,self.z,25)?.lineId===foe.lineId) {
        const below=clearDropDeck(map,floor,side,220,25);
        if (normalFloor(below) && below.lineId===foe.lastTouchLineId &&
            Math.abs(self.y-below.start[1]-240)<6 && Math.abs(below.start[1]-below.end[1])<6)
          plan={edge:true,through:true,last:tick-1,until:tick+76,side,target:foe.id,
            from:self.lineId,floor:below.lineId,base:self.y};
      }
    }
    // A close target over the edge can push RF past the takeoff if the
    // turn and jump share a press. Brake on the upper deck, then follow
    // the spike down to the next floor using the first jab's movement.
    if (!plan && frozen && stoppedTicks>=32 && self.state==='RSI_WAIT' && self.grounded &&
        self.awakening?.remaining>0 && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.jumpBlock && !previous.length && !foe.grounded && foe.professionId==='LK' &&
        foe.vy< -1000 && Math.abs(foe.z-self.z)<25 && map?.lines) {
      const side=-self.facing,gap=(foe.x-self.x)*side,height=foe.y-self.y;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const edge=side>0?floor?.end[0]:floor?.start[0];
      const inside=(edge-foe.x)*side;
      const red=foe.wayOfSword?.state===-2;
      const high=!red && foe.lastTouchLineId===self.lineId && height>=180 && height<=195 &&
        gap>=20 && gap<=45 && inside>=0 && inside<=15;
      const low=red && gap+inside>=55 && gap+inside<=74 && height>=35 && height<=60 && gap>=85 && gap<=110 && inside>=-40 && inside<=-20;
      if ((high || low) && normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<6) {
        const below=clearDropDeck(map,floor,side,165,25);
        if (normalFloor(below) && Math.abs(self.y-below.start[1]-240)<6 &&
            Math.abs(below.start[1]-below.end[1])<6 && (high || below.lineId===foe.lastTouchLineId))
          plan={edge:true,last:tick-1,until:tick+63,side,red,target:foe.id,from:self.lineId,floor:below.lineId};
      }
    }
    if (plan?.edge) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target ||
          self.worldStop>0 || self.inputLock>0 || self.hitStop>0 || self.hp<=0 ||
          self.skillId!=null || self.buffControls?.inputBlock || foe.hp<=0 || foe.invincible ||
          foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null || foe.knockdown?.activated ||
          foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
          !(frozen || /^RSI_DAMAGE_(AIR_DOWN|AIR_SMALL|SMALL_FRONT|SMALL_BACK)$/.test(foe.state))) return reset();
      plan.last=tick;
      if (self.grounded) {
        if (self.lineId===plan.from && !plan.jab) {
          if (self.facing!==plan.side) return [plan.side>0?'RIGHT':'LEFT'];
          if (self.state==='RSI_WALK') return [];
          if (self.state==='RSI_WAIT' && frozen) return ['UP'];
          if (self.state!=='RSI_JUMP_LANDING' || foe.state!=='RSI_DAMAGE_AIR_DOWN') return reset();
          plan.jab=true;
          return ['Z'];
        }
        if (self.lineId===plan.from && plan.through && self.state==='RSI_COMBO_Z')
          return previous.includes('Z')?[]:['Z'];
        if (self.lineId===plan.from && plan.through && self.state==='RSI_COMBO_ZZ') return [];
        if (self.state==='RSI_COMBO_Z' && self.lineId===plan.from) return [];
        if (self.lineId!==plan.floor || self.state!=='RSI_JUMP_LANDING' || previous.includes('Z')) return reset();
        // A lifted catch can still be above jab range at its first active frame.
        if (foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.y-self.y+foe.vy*5/60>185) return [];
        if (plan.red) {
          plan.leave=true;
          plan.until=tick+60;
        } else reset();
        return ['Z'];
      }
      if (plan.jab) {
        if (self.state==='RSI_JUMP_COMBO_Z') return [];
        if (self.state!=='RSI_JUMP_DOWN') return reset();
        // If the jab only carried us off the lip, catch the still-spiked
        // opponent with air Z. Otherwise fast-fall into the next jab.
        return foe.state==='RSI_DAMAGE_AIR_DOWN' && !previous.includes('Z')?['Z']:['DOWN'];
      }
      if (self.state==='RSI_JUMP_COMBO_X') return ['DOWN'];
      if (!frozen || self.state!=='RSI_JUMP_UP') return reset();
      if (plan.through) {
        if (self.y-plan.base<100 && plan.fall==null) return [];
        if (plan.fall==null) plan.fall=tick;
        if (tick-plan.fall<4) return ['DOWN'];
        return stoppedTicks>=9 && self.canNotAttackTime<=0?['DOWN','X']:reset();
      }
      return self.vy<=250 && stoppedTicks>=9?['DOWN','X']:['DOWN'];
    }
    // On a one-step rise the frozen fighter is directly above the entry
    // to the higher platform. Clear the lip before committing to a jab.
    if (!plan && frozen && stoppedTicks>=32 && map?.lines && self.state==='RSI_WAIT' &&
        self.grounded && self.lineId!=null && self.lineId!==foe.lastTouchLineId &&
        self.awakening?.remaining>0 && !previous.length && !foe.grounded && foe.vy<0 &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        foe.y-self.y>=205 && foe.y-self.y<=365) {
      const dir=Math.sign(foe.x-self.x),dx=foe.x-self.x,dz=foe.z-self.z;
      const shelf=surfaceBelow(map,foe.x,foe.y+25,foe.z,25);
      const red=foe.professionId==='LK' && foe.wayOfSword?.state===-2;
      // Above a spring, turning on foot can send RF off the lower
      // edge. Turn in the air so contact puts RF over the upper ledge.
      if (!red && !shelf && foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' &&
          dir===-self.facing && Math.abs(dx)>=40 && Math.abs(dx)<=60 && Math.abs(dz)<20 &&
          foe.y-self.y<=235 && isJumpPlatform(map.lines.find(l=>l.lineId===foe.lastTouchLineId))) {
        const lower=map.lines.find(l=>l.lineId===self.lineId);
        const upper=surfaceBelow(map,foe.x-dir*70,self.y+275,self.z,25);
        if (normalFloor(lower) && normalFloor(upper) &&
            Math.abs(upper.start[1]-self.y-240)<6 && Math.abs(upper.end[1]-self.y-240)<6) {
          const edge=dir>0?'end':'start',room=(lower[edge][0]-self.x)*dir;
          if (room>=10 && room<=25 && Math.abs(upper[edge][0]-lower[edge][0])<5)
            plan={climb:true,reverse:true,last:tick-1,until:tick+30,dir,target:foe.id,y:self.y,floor:upper.lineId};
        }
      }
      if (foe.y-self.y>=300 && normalFloor(shelf) && shelf.lineId===foe.lastTouchLineId &&
          Math.abs(shelf.start[1]-self.y-240)<6 && Math.abs(shelf.end[1]-shelf.start[1])<6 &&
          Math.hypot(dx,dz)<=95 && Math.hypot(dx,dz)>=50 &&
          // In the same lane, keep the faster jump X and its landing jab.
          (red || foe.professionId==='GM' && Math.abs(dz)>30 && foe.wayOfSword?.state!==-2)) {
        const [x,,z]=dir>0?shelf.start:shelf.end;
        if (Math.hypot(x-self.x,z-self.z)<26 && Math.hypot(x-foe.x,z-foe.z)>=35 &&
            Math.hypot(shelf.end[0]-shelf.start[0],shelf.end[2]-shelf.start[2])>250)
          plan={climb:true,last:tick-1,until:tick+55,dir,target:foe.id,red,y:self.y,floor:shelf.lineId,
            approach:red && foe.state==='RSI_DASH_JUMP' && Math.abs(dz)<15 &&
              foe.facing===dir && Math.abs(dx)>68 && self.facing===dir};
      }
    }
    if (plan?.climb) {
      if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target ||
          foe.hp<=0 || self.hp<=0 || self.hitStop>0 || self.skillId!=null ||
          self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
          foe.superArmor || foe.invincible || foe.skillId!=null || foe.knockdown?.activated ||
          foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.forceInvincible>0 ||
          !(frozen || plan.blade && foe.state==='RSI_DAMAGE_AIR_SMALL')) return reset();
      plan.last=tick;
      const towards=plan.dir>0?'RIGHT':'LEFT',back=plan.dir>0?'LEFT':'RIGHT';
      if (self.grounded) {
        if (plan.reverse && self.state==='RSI_WAIT') return ['UP'];
        if (['RSI_WAIT','RSI_WALK'].includes(self.state) && self.lineId!==plan.floor) {
          // A high forward dash jumper can push Raven off the near edge
          // as their bodies meet. Step into crossing range before takeoff.
          if (plan.approach && (self.state==='RSI_WAIT' || (foe.x-self.x)*plan.dir>73) &&
              stoppedTicks>=30) return [towards];
          return [towards,'UP'];
        }
        if (self.lineId!==plan.floor || Math.abs(foe.x-self.x)>135) return reset();
        if (!['RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(self.state)) return reset();
        if (self.facing*(foe.x-self.x)<0) return [self.facing>0?'LEFT':'RIGHT'];
        if (self.state==='RSI_JUMP_DOWN') return [];
        if (plan.blade && foe.vy>0) return [];
        if (plan.red) {
          plan.leave=true;
          plan.side=self.facing;
          plan.until=tick+60;
        } else reset();
        return ['Z'];
      }
      if (plan.reverse) {
        if (self.state==='RSI_JUMP_COMBO_Z') return self.y-plan.y>=100?['DOWN']:[];
        if (self.state!=='RSI_JUMP_UP') return reset();
        if (self.facing!==plan.dir) return [towards];
        plan.blade=true;
        return ['Z'];
      }
      if (self.state==='RSI_JUMP_COMBO_Z') return [];
      if (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN') return reset();
      if (self.y-plan.y<165 && self.vy>0) return [towards];
      if (plan.red && (self.x-foe.x)*plan.dir>45 && self.y-plan.y>245 && self.vy>0) {
        if (self.facing===-plan.dir && self.vy<340) {
          plan.blade=true;
          return ['Z'];
        }
        return [back];
      }
      return ['DOWN'];
    }
    // A spear can catch the spike just after landing and slow the fall.
    const cut=(plan?.dash || plan?.lip || plan?.shortZ) && /^RSI_DAMAGE_(AIR_SMALL|SMALL_FRONT|SMALL_BACK)$/.test(foe.state);
    const spiked=foe.state==='RSI_DAMAGE_AIR_DOWN' ||
      (plan?.contact && foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<0);
    const offset=(foe.x-self.x)*self.facing;
    // The opponent is falling past the edge behind RF. Turn under
    // the shelf and spike onto its very end before following them down.
    const lip=!plan && map?.lines && offset<=-15 && offset>=-45 && stoppedTicks>=30 && foe.vy< -1400 &&
      self.state==='RSI_WAIT' && self.awakening?.remaining>0 && foe.state==='RSI_DASH_JUMP' &&
      foe.professionId==='GM' && self.lineId===foe.lastTouchLineId &&
      foe.y-self.y>=270 && foe.y-self.y<=300;
    // A rising jumper over the next lip and a low jumper over a ramp
    // both allow a dash jump Z. Pick the landing first. Steering through
    // contact can carry RF past the edge and strand the standing blade.
    let catchFloor;
    // The first frame of dash jump Z has enough reach for a low target.
    // Running closer before jumping leaves time for a low slash and a
    // standing jab. On a lower deck spend the same momentum on Down X.
    if (!plan && frozen && self.grounded && self.state==='RSI_WAIT' && self.lineId!=null &&
        !previous.length && self.awakening?.remaining>0 && !self.hitStop && !self.sourceArcEnemy?.data?.length &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.attackBlock && map?.lines &&
        !foe.buffs?.some(b=>b.templateId===238) &&
        Math.abs(foe.z-self.z)<25 && offset>345 && offset<=472 &&
        stoppedTicks>=15+Math.ceil((offset-235)/12)) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const height=foe.y-self.y;
      const land=surfaceBelow(map,foe.x,foe.y+25,foe.z,25);
      const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<8 && Math.abs(l.end[2]-l.start[2])<25;
      const below=d=>surfaceBelow(map,foe.x+self.facing*d,foe.y+25,foe.z,25);
      if (flat(floor) && flat(land) && land.lineId===foe.lastTouchLineId) {
        // Against Annihilation distinguish a supported drop from a
        // long deck where RF can dash back after the standing blades.
        if (foe.wayOfSword?.state===-2) {
          const room=(floor[self.facing>0?'end':'start'][0]-foe.x)*self.facing;
          const lower=clearDropDeck(map,floor,self.facing,325,25);
          if (land===floor && foe.professionId==='GM' && foe.sourceElesisBreakCharge===0 &&
              foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && height>=60 && height<=145 &&
              room>=30 && room<=75 && flat(lower) && self.y-lower.start[1]>=220 &&
              self.y-lower.start[1]<=260 && stoppedTicks>=15+Math.ceil((offset-225)/12))
            catchFloor={line:floor.lineId,rise:0,takeoff:225,followFloor:lower.lineId};
          if (land===floor && foe.professionId==='GM' && foe.sourceElesisBreakCharge===0 &&
              foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && height>=45 && height<=90 &&
              below(480)===floor && below(-235)===floor && retreatArc(map,self,-self.facing)?.reach>=660)
            catchFloor={line:floor.lineId,rise:0,takeoff:235,level:true};
        } else if (land===floor && height>=45 && height<=265 && below(-235)===floor && below(55)===floor &&
            (foe.state==='RSI_DASH_JUMP' && foe.vy>0 || foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && height<=205 ||
             foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
             foe.vx*self.facing<0 && height<115 && below(205)===floor && below(-120)===floor))
          catchFloor={line:floor.lineId,rise:0,takeoff:235};
        const down=floor.nativeFields?.CAN_DOWN;
        if (foe.wayOfSword?.state!==-2 && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && height>=-165 && height<=-105 &&
            ![false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down) && foe.lineId===self.lineId &&
            self.y-land.start[1]>=235 && self.y-land.start[1]<=275 && below(-120)===land && below(180)===land &&
            stoppedTicks>=17+Math.ceil((offset-225)/12))
          catchFloor={line:land.lineId,dropCatch:true,takeoff:225};
      }
    }
    // On a downhill approach the takeoff point can be substantially
    // lower than RF's starting position. Reserve a running start, then
    // time the blade against the frozen feet rather than the starting Y.
    if (!plan && frozen && self.grounded && self.state==='RSI_WAIT' && self.lineId!=null &&
        !previous.length && self.awakening?.remaining>0 && !self.hitStop && !self.sourceArcEnemy?.data?.length &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.attackBlock && map?.lines &&
        foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.vx*self.facing<0 && Math.abs(foe.z-self.z)<25 &&
        foe.y-self.y>0 && foe.y-self.y<130 && !foe.buffs?.some(b=>b.templateId===238) &&
        offset>400 && stoppedTicks>=18+Math.ceil((offset-320)/12)) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const next=normalFloor(floor) && joinedFloor(map,floor,self.facing);
      const land=surfaceBelow(map,foe.x,foe.y+30,foe.z,25);
      if (normalFloor(floor) && normalFloor(next) && normalFloor(land) &&
          (land===floor || land===next) && land.lineId===foe.lastTouchLineId &&
          (floor.end[1]-floor.start[1])*self.facing< -60 &&
          [self.x,foe.x,foe.x+self.facing*145].every(x=>[floor,next].includes(surfaceBelow(map,x,foe.y+185,self.z,25))))
        catchFloor={line:land.lineId,downhill:true,ramp:next.lineId};
    }
    if (!plan && !catchFloor && frozen && stoppedTicks>=35 && self.grounded && self.state==='RSI_WAIT' &&
        !previous.length && self.awakening?.remaining>0 && !self.hitStop &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
        self.lineId!=null && map?.lines && foe.wayOfSword?.state!==-2 &&
        Math.abs(offset)>=335 && Math.abs(offset)<=455 && Math.abs(foe.z-self.z)<20) {
      const dir=Math.sign(foe.x-self.x),height=foe.y-self.y;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const land=surfaceBelow(map,foe.x,foe.y+25,foe.z,25);
      if (normalFloor(deck) && normalFloor(land) && land.lineId===foe.lastTouchLineId &&
          foe.vx*dir<0 && foe.facing===-dir && Math.abs(land.end[2]-land.start[2])<20) {
        const room=(foe.x-land[dir>0?'start':'end'][0])*dir;
        const ahead=d=>surfaceBelow(map,foe.x+dir*d,foe.y+25,foe.z,25)===land;
        if (foe.professionId==='LK' && foe.state==='RSI_JUMP_UP' && foe.vy>1000 &&
            Math.abs(offset)<=385 && height>=330 && height<=360 && room>=80 && room<=125 &&
            Math.abs(land.start[1]-land.end[1])<5 && Math.abs(land.start[1]-self.y-260)<10 &&
            ahead(215) && surfaceBelow(map,self.x,foe.y+25,self.z,25)===deck)
          catchFloor={line:land.lineId,rise:305};
        if (foe.professionId==='GM' && offset>0 && !foe.buffs?.some(b=>b.templateId===238) &&
            (foe.state==='RSI_DASH_JUMP' && Math.abs(foe.vy)<250 || foe.state==='RSI_JUMP_DOWN' && foe.vy<0) &&
            (land===deck && offset<=380 && height>=80 && height<=115 ||
             land===joinedFloor(map,deck,dir) && offset>=420 && height>=35 && height<=75) &&
            ahead(195)) {
          const grade=(land.end[1]-land.start[1])/(land.end[0]-land.start[0]);
          const above=foe.y-land.start[1]-grade*(foe.x-land.start[0]);
          if (grade*dir<-.25 && grade*dir>-.4 && above>=100 && above<=245)
            catchFloor={line:land.lineId,rise:125};
        }
      }
    }
    const turn=!plan && frozen && (lip || offset< -30 && (offset>=-195 || catchFloor!=null)) && stoppedTicks>=22;
    const side=turn?-self.facing:self.facing, gap=(foe.x-self.x)*side;
    if ((!frozen && !spiked && !cut) || (foe.grounded && !cut) || foe.hp<=0 || foe.invincible || foe.superArmor ||
        foe.forceInvincible>0 || foe.skillId!=null || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.knockdown?.activated || self.hp<=0 || self.skillId!=null ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        (!plan?.cross && gap<0) || Math.abs(gap)>(catchFloor?.downhill || plan?.downhill ? 580 : plan?.dash?490:472) || Math.abs(foe.z-self.z)>30) return reset();
    if (catchFloor) {
      plan={last:tick,start:tick,until:tick+56,target:foe.id,floor:self.lineId,side,dash:true,
        catchFloor:catchFloor.line,rise:catchFloor.rise,ramp:catchFloor.ramp,followFloor:catchFloor.followFloor,
        level:catchFloor.level,downhill:catchFloor.downhill,dropCatch:catchFloor.dropCatch,
        takeoff:catchFloor.takeoff??(catchFloor.downhill?320:490),y:self.y};
      return [side>0?'RIGHT':'LEFT'];
    }
    // Start running on the first free frame. A knight above an open lane
    // and a rising target outside a shelf need different landing pickups.
    if (!plan && frozen && stoppedTicks>=35 && self.grounded && self.state==='RSI_WAIT' &&
        !previous.length && self.awakening?.remaining>0 && !self.hitStop &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && !self.sourceArcEnemy?.data?.length &&
        self.lineId!=null && foe.lastTouchLineId===self.lineId && !turn &&
        gap>=415 && gap<=465 && map?.lines) {
      const h=foe.y-self.y;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 && Math.abs(l.start[2]-l.end[2])<25;
      const below=d=>surfaceBelow(map,foe.x+side*d,foe.y+115,foe.z,25);
      const upper=below(100);
      const rising=foe.vy>0 && foe.vy<550;
      const red=rising && foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.wayOfSword?.state===-2 &&
        h>=315 && h<=345 && below(310)===floor &&
        (self.x-(side>0?floor?.start[0]:floor?.end[0]))*side>830;
      const step=rising && foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && foe.wayOfSword?.state!==-2 &&
        h>380 && h<=415 && flat(upper) && upper.start[1]-self.y>=250 && upper.start[1]-self.y<=270 &&
        Math.abs((side>0?upper.start[0]:upper.end[0])-foe.x)<35 && below(310)===upper;
      // A falling GM can be lifted onto the next shelf. Cut low to
      // land early enough for a second dash jump onto that shelf.
      const shelf=below(180);
      const transfer=foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
        foe.vx*side<0 && h>=320 && h<=340 && !foe.buffs?.some(b=>b.templateId===238) &&
        flat(shelf) && Math.abs(shelf.start[1]-self.y-240)<8 &&
        below(75)===floor && below(108)===shelf && below(395)===shelf;
      if ((red || step || transfer) && flat(floor) && [0,-145,-285,-gap].every(d=>below(d)===floor)) {
        plan={last:tick,start:tick,until:tick+90,target:foe.id,floor:self.lineId,side,dash:true,
          high:true,red,rise:transfer?65:red?165:215,takeoff:transfer?300:red?260:290,y:self.y,
          transfer:transfer?shelf.lineId:null};
        return [side>0?'RIGHT':'LEFT'];
      }
    }
    if (!plan) {
      const height=foe.y-self.y;
      const lowDash=gap>305 && gap<=472 && foe.professionId==='LK' &&
        foe.wayOfSword?.state!==-2 && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
        foe.lastTouchLineId===self.lineId && foe.lineId==null && height>=45 && height<115 &&
        self.state==='RSI_WAIT' && self.awakening?.remaining>0 && !previous.length &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock;
      if (!frozen || (gap<15 && self.lineId===foe.lastTouchLineId) || height<35 || height>380 ||
          !self.grounded || self.lineId==null ||
          !['RSI_WAIT','RSI_WALK','RSI_JUMP_LANDING'].includes(self.state) ||
          self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.hitStop>0 ||
          previous.includes('UP')) return null;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const red=foe.professionId==='LK' && foe.wayOfSword?.state===-2;
      // A rising dash can still be above the landing blade after jump Z.
      // Spike first and jab before Destruction becomes active on touchdown.
      if (!turn && stoppedTicks>=34 && self.state==='RSI_WAIT' && !previous.length &&
          self.awakening?.remaining>0 && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
          foe.state==='RSI_DASH_JUMP' && foe.lineId==null && foe.vy>0 && normalFloor(floor)) {
        const below=x=>surfaceBelow(map,x,self.y+405,self.z,25);
        if (red && gap>=65 && gap<=120 && height>=300 && height<=345 && foe.vy<=850 &&
            foe.lastTouchLineId===self.lineId && Math.abs(floor.start[1]-floor.end[1])<8 &&
            [self.x,foe.x,foe.x+side*160].every(x=>below(x)===floor)) {
          // Cross the knight after the jab if the longer runway is ahead.
          const back=retreatArc(map,self,-side)?.reach??0;
          const corner=back<830 && retreatArc(map,self,side)?.reach>=1000;
          if (back>=830 || corner) {
            plan={last:tick,until:tick+46,target:foe.id,floor:self.lineId,side,red,corner,peak:self.y+270};
            return ['UP'];
          }
        }
        // On a long approach measure clearance over the slope, including
        // a connected crest. Carry forward rather than spiking in place.
        if ((red || foe.professionId==='GM' && foe.wayOfSword?.state!==-2) && gap>=305 && gap<=350 &&
            foe.vy>=1150 && foe.vx*side<0 && below(self.x)===floor && retreatArc(map,self,-side)?.reach>=530) {
          const ramp=below(foe.x);
          if (normalFloor(ramp) && ramp.lineId===foe.lastTouchLineId &&
              retreatArc(map,self,side)?.lines.has(ramp) && Math.abs(ramp.end[2]-ramp.start[2])<25) {
            const grade=(ramp.end[1]-ramp.start[1])/(ramp.end[0]-ramp.start[0]);
            const above=foe.y-ramp.start[1]-grade*(foe.x-ramp.start[0]);
            if (grade*side<-.12 && above>=150 && above<=220) {
              plan={last:tick,until:tick+46,target:foe.id,floor:self.lineId,ramp:ramp.lineId,side,red,peak:self.y+150};
              return ['UP'];
            }
          }
        }
      }
      if (height<115 && !lowDash) {
        // A dash jump coming up a ramp can be low relative to RF but
        // high above its own landing. Stay uphill and spike in place.
        if (!red || turn || foe.state!=='RSI_DASH_JUMP' || foe.lastTouchLineId!==self.lineId ||
            foe.vy<1200 || gap<125 || gap>210 || stoppedTicks<30 || !normalFloor(floor) ||
            Math.abs(floor.end[2]-floor.start[2])>25 || self.state!=='RSI_WAIT' ||
            self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
            !(retreatArc(map,self,-side)?.reach>=530)) return null;
        const grade=(floor.end[1]-floor.start[1])/(floor.end[0]-floor.start[0]);
        const above=height-grade*gap*side;
        if (grade*side>=-.12 || above<100 || above>175 ||
            ![self.x,foe.x,foe.x+side*130].every(x=>surfaceBelow(map,x,self.y+220,self.z,25)===floor))
          return null;
        plan={slope:true,last:tick,until:tick+43,target:foe.id,floor:self.lineId,side,red,peak:self.y+150};
        return ['UP'];
      }
      // Against a cornered rising dash, spike and jab before Destruction
      // becomes active on touchdown. The exit is over the knight.
      const corner=red && foe.state==='RSI_DASH_JUMP' && foe.lineId==null &&
        foe.lastTouchLineId===self.lineId && foe.vy>1150 && height>=165 && height<=220 &&
        gap>=(turn?95:80) && gap<=(turn?130:120) && stoppedTicks>=30 && normalFloor(floor) &&
        floor[side>0?'beforeLine':'nextLine']===-2 &&
        (self.x-(side>0?floor.start[0]:floor.end[0]))*side<80 &&
        ((side>0?floor.end[0]:floor.start[0])-foe.x)*side>510 &&
        self.awakening?.remaining>0 && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock;
      if (corner && self.state==='RSI_WALK') return [];
      if (red && !corner) {
        const shelf=map?.lines?.find(l=>l.lineId===foe.lineId);
        if (!normalFloor(floor) || !normalFloor(shelf) || foe.lastTouchLineId!==self.lineId ||
            foe.vy>=0 || gap>190 || stoppedTicks<30 ||
            (self.x-(side>0?floor.start[0]:floor.end[0]))*side<830) return null;
        // A rising slash can lift LK back onto a shelf and arm his counter.
        // Below a higher ramp the same spike has room for a longer ascent.
        const low=height>=145 && height<=190 && gap>=(foe.state==='RSI_JUMP_DOWN' ? (turn?60:45) : 130) &&
          Math.abs(shelf.start[1]-self.y-240)<=6 && Math.abs(shelf.end[1]-self.y-240)<=6;
        const high=foe.state==='RSI_DASH_JUMP' && height>=270 && height<=300 && foe.vy< -1400 &&
          gap>=100 && Math.min(shelf.start[1],shelf.end[1])-self.y>400;
        if (!low && !high) return null;
      } else if (!corner && foe.wayOfSword?.state===-2 &&
                 !(foe.professionId==='GM' && foe.sourceElesisBreakCharge<2000)) return null;
      if (lip) {
        const shelf=surfaceBelow(map,self.x,foe.y,self.z,25);
        if (!normalFloor(floor) || !normalFloor(shelf) || Math.abs(self.vx)>40 ||
            Math.abs(shelf.start[1]-shelf.end[1])>5 || Math.abs(shelf.start[1]-self.y-240)>5 ||
            clearDropDeck(map,shelf,side,140,25)!==floor) return null;
        const past=(foe.x-(side>0?shelf.end[0]:shelf.start[0]))*side;
        if (past<0 || past>20 || surfaceBelow(map,foe.x-side*70,foe.y,self.z,25)!==shelf) return null;
        plan={lip:true,last:tick,until:tick+45,target:foe.id,side,from:self.lineId,floor:shelf.lineId,y:self.y};
        return [side>0?'RIGHT':'LEFT'];
      }
      if (self.lineId!==foe.lastTouchLineId) {
        // Rise through the lip and meet a falling target just above it.
        // A rising Z leaves RF airborne long enough to be punished on landing.
        // Turn under a suspended dash jump and brake before going up.
        // Jumping while facing away leaves the target free to land.
        const reverse=foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' &&
          foe.wayOfSword?.state!==-2 && height>=310 && height<=365 && gap>=55 && gap<=145 &&
          stoppedTicks>=32 && self.awakening?.remaining>0 &&
          // Preserve the drop into Charged Bolt and Power Assault when
          // both skills are ready and GM cannot break the first hit.
          !(foe.hp<=foe.hpMax*.18 && foe.mp<foe.manaBreak?.minimumCharge && self.mp>=200 &&
            [24032,24027].every(id=>!(self.cooldowns?.[id]>0) && self.loadout?.some(s=>s?.skillId===id)));
        if ((!reverse && (turn || Math.abs(self.vx)>40)) || gap>175 || stoppedTicks<24 ||
            foe.vy>=0 || !normalFloor(floor)) return null;
        const ledge=surfaceBelow(map,self.x,foe.y+25,self.z,25);
        if (!normalFloor(ledge) || ledge.lineId!==foe.lastTouchLineId ||
            Math.abs(ledge.start[1]-ledge.end[1])>8 || Math.abs(ledge.start[2]-ledge.end[2])>25 ||
            Math.abs(ledge.start[1]-self.y-240)>6 || foe.y-ledge.start[1]<40 || foe.y-ledge.start[1]>140 ||
            [foe.x,foe.x+side*135].some(x=>surfaceBelow(map,x,foe.y+25,foe.z,25)!==ledge)) return null;
        if (turn) return [side>0?'RIGHT':'LEFT'];
        if (reverse && self.state==='RSI_WALK') return [];
        // A spike just above the floor knocks the defender down. Carry
        // the stop through the jump and make the jab the first hit.
        // At body overlap, jumping straight up lets contact push RF off the lip.
        // Cross under the target, land past it, and turn into the first jab.
        const cross=gap<17 || (gap<24 && height<350);
        const landOnly=cross || foe.y-ledge.start[1]<60;
        if (landOnly ? stoppedTicks<25 : gap>150) return null;
        plan={last:tick,start:tick,until:tick+28,target:foe.id,floor:ledge.lineId,from:self.lineId,side,close:gap<46,overlap:gap<24,cross,landOnly};
        return ['UP'];
      }
      // A spike can push a falling opponent back onto the next shelf
      // even just below its height. Use a short rising Z before contact
      // can carry them past the edge, then jab from the shared floor.
      if (!turn && !previous.length && self.state==='RSI_WAIT' && self.awakening?.remaining>0 &&
          foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy< -800 && stoppedTicks>=30 &&
          height>=210 && height<=240 && gap>=175 && gap<=212 && !self.buffControls?.jumpBlock &&
          normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5) {
        const shelf=surfaceBelow(map,foe.x+side*75,foe.y+60,foe.z,25);
        const lip=shelf?.[side>0?'start':'end']?.[0];
        if (normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<5 &&
            (lip-foe.x)*side>=20 && (lip-foe.x)*side<=60 &&
            [self.x,foe.x,foe.x+side*100].every(x=>surfaceBelow(map,x,self.y+50,self.z,25)===floor)) {
          plan={shortZ:true,start:tick,last:tick,until:tick+40,target:foe.id,side,floor:self.lineId};
          return ['UP'];
        }
      }
      // At the apex, a dash slash from just outside jab distance can
      // pass under the frozen feet. Finish the vertical spike instead.
      const dash=gap>(shortStop && height>335 ? 265 : 217);
      // A target dropping through a one-way platform can still be
      // lifted back onto it. Include the landing clearance ignored
      // by surfaceBelow and the initial rise from the blade.
      const fallingThrough=foe.state==='RSI_JUMP_DOWN' && foe.lineId!=null && foe.lineId!==self.lineId;
      // A rising Z can lift a descending fighter back onto the shelf.
      // A short 82X peaks below it. Check the lower landing and knockback
      // path there, without rejecting them because of the overhead deck.
      const overhead=fallingThrough && map?.lines?.find(l=>l.lineId===foe.lineId);
      const underpass=!red && stoppedTicks>=23 && height>=150 && height<=205 &&
        foe.vy<0 && normalFloor(overhead) && Math.abs(overhead.start[1]-overhead.end[1])<8 &&
        overhead.start[1]-self.y>=235 && overhead.start[1]-foe.y<=68 &&
        surfaceBelow(map,foe.x,foe.y+80,foe.z,25)===overhead;
      const shortRise=red && fallingThrough || underpass;
      const top=self.y+(shortRise ? 205 : Math.max(225,height)+(dash || fallingThrough?110:20));
      if (underpass && dash) {
        // Leave the final 23 ticks for takeoff, the fast fall and impact.
        const approach=Math.ceil((gap-210)/8.5);
        if (turn || approach+23>stoppedTicks || self.state==='RSI_JUMP_LANDING' ||
            !normalFloor(floor) || ![self.x,foe.x,foe.x+side*130].every(x=>
              surfaceBelow(map,x,top,self.z,25)===floor)) return null;
        return [side>0?'RIGHT':'LEFT'];
      }
      // Include the initial knockback, before the landing jab stops it.
      // A high spike near an edge can carry through one more step.
      // Reserve the shorter approach only with a supported landing below.
      const edge=side>0?floor?.end[0]:floor?.start[0];
      const room=(edge-foe.x)*side;
      const lower=!dash && !fallingThrough && height>=310 && stoppedTicks>=30 &&
        gap<=125 && room>95 && room<130 && clearDropDeck(map,floor,side,140,30);
      const step=normalFloor(lower) && self.y-lower.start[1]>=190 && self.y-lower.start[1]<=255 &&
        Math.abs(lower.start[1]-lower.end[1])<8;
      // Cut the fall below the lip and catch the knight before touchdown.
      // The retreat after one jab needs less runway than a full string.
      const pickup=foe.x+side*(dash?205:step?95:red && fallingThrough?100:130);
      if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
          Math.abs(floor.end[2]-floor.start[2])>25 ||
          surfaceBelow(map,foe.x,top,foe.z)!==floor ||
          surfaceBelow(map,pickup,top,foe.z)!==floor) return null;
      const takeoff=shortStop?350:lowDash?315:height<200?230:height<310?255:280;
      // A covered start can lead to an open takeoff. Check the floor at
      // the jump and along the remaining flight instead of clearing the roof at rest.
      const runOut=dash && gap>takeoff && [takeoff,takeoff/2].every(d=>
        surfaceBelow(map,foe.x-side*d,top,self.z)===floor);
      // During the turn, walk clear of a narrow overhang. The opponent
      // and knockback path must already have room on this same deck.
      if (!runOut && surfaceBelow(map,self.x,top,self.z)!==floor) {
        if (!step || gap<50 || surfaceBelow(map,self.x,self.y+40,self.z)!==floor ||
            surfaceBelow(map,self.x+side*22,top,self.z)!==floor) return null;
        return [side>0?'RIGHT':'LEFT'];
      }
      // Change facing before jumping. Holding Up through a grounded turn
      // would spend the jump edge and lose the timed fast fall.
      if (turn) return [side>0?'RIGHT':'LEFT'];
      // A walking takeoff carries momentum. Brake for one sample when the
      // frozen target is inside that carry distance, or RF jumps past it.
      if (!dash && gap<85 && self.state==='RSI_WALK' && stoppedTicks>=26) return [];
      if (dash) {
        // Reserve both direction taps, the run and the rise before the
        // active slash. Arc Enemy needs a longer takeoff than Awakening.
        const run=Math.max(0,Math.ceil((gap-takeoff)/13));
        const rise=shortStop ? (height<=145 ? 0 : gap>340 ? 155 : 120) :
          height<150?35:height<200?70:height<230?100:height<310?135:height<350?165:190;
        if (!shortStop && (stoppedTicks<34 || self.sourceArcEnemy?.data?.length) || gap>472 ||
            previous.includes(side>0?'RIGHT':'LEFT') ||
            stoppedTicks<4+run+Math.ceil(rise/36)+(shortStop?6:9)) return null;
        plan={last:tick,start:tick,until:tick+90,target:foe.id,floor:self.lineId,side,dash,rise,takeoff,shortStop,y:self.y};
        return [side>0?'RIGHT':'LEFT'];
      }
      // Spear summoning leaves about 22 samples of stop. Bank nine
      // for X startup, then allow more ascent on a longer Awakening stop.
      // Near the lip, start fast fall sooner. If body separation
      // puts RF over the shelf above, let the normal air Z take over.
      const ceiling=Math.min(step?275:295,215+22*(stoppedTicks-22));
      plan={last:tick,until:tick+45,target:foe.id,floor:self.lineId,side,step,red,corner,peak:self.y+Math.min(ceiling,height-50)};
      const forward=side>0?'RIGHT':'LEFT';
      return previous.includes(forward)?[forward,'UP']:['UP'];
    }
    if (plan.ramp!=null && self.lastTouchLineId===plan.ramp) plan.floor=plan.ramp;
    if (tick!==plan.last+1 || tick>plan.until || foe.id!==plan.target || (!plan.cross && side!==plan.side) ||
        (self.lastTouchLineId!==plan.floor && (plan.from==null || self.lastTouchLineId!==plan.from) &&
          (plan.catchFloor==null || self.lastTouchLineId!==plan.catchFloor)) || self.hitStop>0) return reset();
    plan.last=tick;
    if (plan.shortZ) {
      const age=tick-plan.start;
      if (self.grounded) {
        reset();
        return cut && gap<=170 && self.state==='RSI_JUMP_LANDING' && !previous.includes('Z')?['Z']:null;
      }
      const keys=age<=6?[side>0?'RIGHT':'LEFT','DOWN']:['DOWN'];
      if (self.state==='RSI_JUMP_COMBO_Z') return keys;
      if (!frozen || self.state!=='RSI_JUMP_UP' || age>2) return reset();
      if (age===2 && stoppedTicks>=6 && self.canNotAttackTime<=0 && !previous.includes('Z')) keys.push('Z');
      return keys;
    }
    if (plan.lip) {
      if (frozen) {
        if (self.state==='RSI_WALK') return [];
        if (self.state==='RSI_WAIT') return ['UP'];
        if (self.state==='RSI_JUMP_COMBO_X') return ['DOWN'];
        if (self.state!=='RSI_JUMP_UP' || stoppedTicks<9) return reset();
        // Brake immediately after takeoff. A longer rise catches the
        // upper shelf and loses the jab as the defender falls past it.
        if (self.y-plan.y<155 || !previous.includes('DOWN')) return ['DOWN'];
        return ['DOWN','X'];
      }
      if (self.state==='RSI_JUMP_DOWN' || self.state==='RSI_JUMP_COMBO_X') return ['DOWN'];
      // The upper jab carries RF through the edge. Keep the follow-up
      // until the lower landing, where an ordinary jump would lose it.
      if (self.state==='RSI_COMBO_Z') return null;
      if (self.state!=='RSI_JUMP_LANDING' || gap>(self.lineId===plan.from?185:135) || previous.includes('Z')) return reset();
      if (self.lineId===plan.from) reset();
      return ['Z'];
    }
    if (plan.landOnly) {
      if (!frozen || stoppedTicks<7) return reset();
      if (!self.grounded) {
        const age=tick-plan.start;
        const forward=plan.side>0?'RIGHT':'LEFT';
        const carry=plan.cross && age<5 ? [forward] : [];
        return age<4 ? carry : ['DOWN',...carry];
      }
      if (self.lineId!==plan.floor) return reset();
      if (plan.cross && offset<0) return [self.facing>0?'LEFT':'RIGHT'];
      if (self.state==='RSI_JUMP_DOWN') return [];
      reset();
      if (!['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state)) return null;
      return previous.includes('Z')?[]:['Z'];
    }
    if (plan.from!=null && !self.grounded) {
      if (self.state==='RSI_JUMP_COMBO_X') {
        // Body contact can push RF off the near end of the ledge.
        const rising=plan.close && tick-plan.start>=9 && tick-plan.start<(plan.overlap?16:12);
        return rising?['DOWN',side>0?'RIGHT':'LEFT']:['DOWN'];
      }
      if (!frozen || self.state!=='RSI_JUMP_UP' || self.canNotAttackTime>0) return reset();
      const age=tick-plan.start;
      if (age===6 && !previous.includes('X')) return ['DOWN','X'];
      if (age>6) return reset();
      return age<4?[]:['DOWN'];
    }
    if (plan.dash) {
      const forward=side>0?'RIGHT':'LEFT', age=tick-plan.start;
      if (age===1) return [];
      if (age===2) return [forward];
      if (plan.dropCatch) {
        if (self.state==='RSI_DASH' && frozen) return gap<=plan.takeoff?[]:[forward];
        if (self.state==='RSI_DASH_END' && frozen && stoppedTicks>=11 && self.vx*side>700) {
          // Down records the surface below takeoff before the blade
          // carries RF over the lip. Only jab on the checked landing.
          plan.ramp=surfaceBelow(map,self.x,self.y,self.z)?.lineId;
          return ['DOWN'];
        }
        if (self.state==='RSI_JUMP_DOWN' && frozen && !self.canNotAttackTime) return ['DOWN','X'];
        if (self.state==='RSI_JUMP_COMBO_X') return ['DOWN'];
        const jab=self.grounded && self.lineId===plan.catchFloor && spiked && !self.canNotAttackTime;
        reset();
        return jab ? [forward,'Z'] : null;
      }
      if (self.state==='RSI_DASH' && frozen) return gap<=plan.takeoff?[forward,'UP']:[forward];
      if (self.state==='RSI_DASH_JUMP' && frozen) {
        if (plan.downhill ? self.y+45<foe.y : self.y-plan.y<plan.rise) return [forward];
        if (stoppedTicks<(plan.shortStop?6:9)) return reset();
        return plan.catchFloor!=null || plan.transfer!=null ? ['Z'] : [forward,'Z'];
      }
      if (plan.catchFloor!=null) {
        if (self.state==='RSI_DASH_JUMP_COMBO_Z') return ['DOWN'];
        if (!cut || !self.grounded || self.lineId!==plan.catchFloor && !(plan.downhill && self.lineId===plan.floor) ||
            self.state!=='RSI_DASH_JUMP_LANDING' || gap>360 || self.canNotAttackTime>0 ||
            previous.includes('Z')) return reset();
        if (plan.downhill && foe.professionId==='LK' && foe.wayOfSword?.state===-2) {
          if (foe.grounded) return reset();
          plan.landing=new Set([plan.floor,plan.ramp]);
          plan.floor=self.lineId;
          plan.leave=true;
          plan.clearance=1150;
          plan.until=tick+80;
        } else if ((plan.transfer!=null || plan.downhill || plan.followFloor!=null || plan.level) && foe.wayOfSword?.state===-2) {
          plan.floor=self.lineId;
          plan.checkBurst=true;
          plan.until=tick+(plan.followFloor!=null || plan.level?90:65);
        } else reset();
        return [forward,'Z'];
      }
      // Release forward before landing so the next press starts a dash.
      if (plan.high && self.state==='RSI_DASH_JUMP_COMBO_Z' && self.vy<0) return [];
      if (plan.transfer!=null && self.state==='RSI_DASH_JUMP_COMBO_Z') return ['DOWN'];
      if (self.state==='RSI_DASH_JUMP_COMBO_Z') return gap>100?[forward,'DOWN']:['DOWN'];
      if (plan.high && cut) {
        if (foe.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL' || gap<70 || gap>350) return reset();
        if (plan.red) {
          // Brake for the standing blade while the knight is airborne.
          // An extra grounded attack would trigger Destruction Rage.
          if (self.state==='RSI_DASH_JUMP_LANDING') return [forward];
          if (self.state==='RSI_DASH') return gap>245?[forward]:[];
          if (!['RSI_DASH_END','RSI_WAIT'].includes(self.state)) return reset();
          const contact=foe.y-self.y+foe.vy*.1-20;
          if (contact>120) return [];
          if (contact<=15 || gap>225 || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
          plan.leave=true;
          plan.until=tick+67;
          return ['Z'];
        }
        // The upper platform catches GM before a jab could reach.
        // Release Up on landing so the next dash jump gets a fresh press.
        if (self.state==='RSI_DASH_JUMP_LANDING') return [forward];
        if (self.state==='RSI_DASH') return [forward,'UP'];
        if (self.state!=='RSI_DASH_JUMP') return reset();
        if (plan.transfer!=null) {
          if (self.y-plan.y<155) return [forward];
          plan.catchFloor=plan.transfer;
          return ['Z'];
        }
        if (self.y-plan.y<30) return [forward];
        reset();
        return [forward,'Z'];
      }
      if (!self.grounded || self.lineId!==plan.floor || !cut ||
          !['RSI_DASH_JUMP_LANDING','RSI_WALK','RSI_WAIT'].includes(self.state)) return reset();
      // The blade lifts higher targets. Walk under the fall until Z
      // can reach at the end of its startup.
      const projected=foe.y-self.y+foe.vy*6/60-23;
      if (plan.shortStop && !foe.grounded && foe.vy<0 && foe.y-self.y+foe.vy*5/60<=215 && gap<315) {
        reset();
        return ['Z'];
      }
      if (gap>=260 || !foe.grounded && (foe.vy>=0 || projected>205)) return gap>125?[forward]:[];
      reset();
      return ['Z'];
    }
    if (spiked) plan.contact=true;
    if (self.grounded) {
      if (!spiked || self.lineId!==plan.floor || previous.includes('Z') ||
          !['RSI_JUMP_LANDING','RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
      // Z becomes active five samples later. Let a high opponent fall
      // into the blade instead of spending those samples out of reach.
      // At a drop, one more sample lets the target touch down and roll
      // before ZZ. Start the jab a little higher to cover the crossing.
      if (foe.y-self.y+foe.vy*5/60>(plan.step?235:220)) return [];
      // After the airborne jab LK will be grounded before ZZ starts.
      if (plan.red) {
        plan.leave=true;
        if (plan.corner) plan.side=-side;
        plan.until=tick+67;
      } else reset();
      return ['Z'];
    }
    const move=!plan.slope && gap>120 ? [side>0?'RIGHT':'LEFT'] : [];
    if (self.state==='RSI_JUMP_UP' && frozen) {
      // At 60 Hz, DOWN doubles gravity. Delay it until the remaining
      // ascent under fast fall can reach the target's lower hurtbox.
      if (self.vy>250 && self.y+self.vy**2/16000-self.vy/120<plan.peak) return move;
      if (self.vy<=250 && stoppedTicks>=9 && !previous.includes('X') && self.canNotAttackTime<=0)
        return ['DOWN','X'];
    } else if (self.state!=='RSI_JUMP_COMBO_X') return reset();
    return [...move,'DOWN'];
  }
  return {keys,reset,rebound};
}
