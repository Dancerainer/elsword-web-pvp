import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {bungeeBeyondEdge,clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const horizontal = direction => direction > 0 ? 'RIGHT' : 'LEFT';
const airborne = new Set(['RSI_JUMP_UP','RSI_JUMP_DOWN']);

// A vertical jump under the end of a stacked lane puts Raven into
// the descending slash. The upper deck ends at a wall. The lower deck
// can end at an open edge directly below it, so leave a full walk step.
function walkToWall(self,foe,map,away) {
  if (!self.grounded || self.lineId==null || foe.lineId==null || self.lineId===foe.lineId ||
      self.facing!==away || foe.facing!==-away || self.superArmor || foe.superArmor ||
      self.state!=='RSI_WAIT' && self.state!=='RSI_WALK' || foe.state!=='RSI_DAMAGE_DOWN_BACK' ||
      self.downForce || self.inputLock>0 || self.worldStop>0 || self.hitStop>0 ||
      foe.mp<100 || Math.abs(self.x-foe.x)>365) return false;
  const wall=(away>0?map?.bounds?.max:map?.bounds?.min)?.[0];
  const room=(wall-self.x)*away;
  if (!Number.isFinite(room) || room<9 || room>300 || !Number.isFinite(self.vx)) return false;
  const lower=map.lines?.find(l=>l.lineId===self.lineId);
  const upper=map.lines?.find(l=>l.lineId===foe.lineId);
  const atWall=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
    Math.max(Math.abs(line.start[2]-self.z),Math.abs(line.end[2]-self.z))<=30 &&
    Math.abs((away>0?line.end:line.start)[0]-wall)<=1;
  if (!atWall(lower) || !atWall(upper)) return false;
  const outward=away>0?'nextLine':'beforeLine';
  if (upper[outward]!==-2 || ![-1,-2].includes(lower[outward]) ||
      ((away>0?lower.end:lower.start)[0]-self.x)*away<Math.max(9,Math.abs(self.vx)/60+0.1)) return false;
  const height=upper.start[1]-lower.start[1];
  return height>=220 && height<=260;
}

// Keep the intercept on the crest when running down the entire incline
// would concede the uphill return to a Knight with Awakening. At a pit,
// a higher runway can take the landing instead of the exposed lower lip.
function landingPlan(self,map,away) {
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return null;
  const edge=line=>away>0?line.end:line.start;
  const room=(edge(floor)[0]-self.x)*away;
  if (room<20 || room>900) return null;
  const slope=joinedFloor(map,floor,away);
  // A connected upslope is safe to cross twice if the return path
  // stays clear of intervening shelves. Brake on the original flat.
  if (room<100 && slope && edge(slope)[1]-edge(floor)[1]>40 &&
      (edge(slope)[0]-self.x)*away>350 && Math.abs(edge(slope)[2]-self.z)<35 &&
      Math.abs(slope.end[1]-slope.start[1])<=(slope.end[0]-slope.start[0])*.4) {
    const blocked=map.lines.some(line=>line!==floor && line!==slope && normalFloor(line) &&
      Math.max(line.start[1],line.end[1])>self.y && Math.min(line.start[1],line.end[1])<=self.y+390 &&
      Math.min(line.start[2],line.end[2])<=self.z+35 && Math.max(line.start[2],line.end[2])>=self.z-35 &&
      (edge(line)[0]-self.x)*away>=-55 && ((away>0?line.start:line.end)[0]-self.x)*away<=235);
    if (!blocked) return {landing:floor.lineId,ramp:slope.lineId,climb:false};
  }
  if (room<55) return null;
  const crest=room<110 && slope && edge(floor)[1]-edge(slope)[1]>40 &&
    (edge(slope)[0]-self.x)*away>300 && Math.abs(edge(slope)[2]-self.z)<35 &&
    Math.abs(slope.end[1]-slope.start[1])<=(slope.end[0]-slope.start[0])*.4;
  if (!crest && !bungeeBeyondEdge(map,floor,away)) return null;
  let landing=floor, climb=false;
  for (const next of map.lines) {
    if (next===floor || !normalFloor(next) ||
        Math.min(next.start[2],next.end[2])>self.z+35 || Math.max(next.start[2],next.end[2])<self.z-35 ||
        Math.max(next.start[1],next.end[1])<=self.y || Math.min(next.start[1],next.end[1])>self.y+390) continue;
    const end=(edge(next)[0]-self.x)*away;
    const start=((away>0?next.start:next.end)[0]-self.x)*away;
    if (end< -55 || start>390) continue;
    if (crest || landing!==floor || Math.abs(next.end[1]-next.start[1])>8 ||
        Math.abs(next.start[2]-self.z)>35 || Math.abs(next.end[2]-self.z)>35 ||
        next.start[1]-self.y<240 || next.start[1]-self.y>280 || end<470 || start>240) return null;
    // Turn inside a shelf already overhead. Otherwise clear the lip first.
    climb=start> -45;
    landing=next;
  }
  if (!crest && landing===floor && room<300) return null;
  return {landing:landing.lineId,ramp:crest?slope.lineId:null,climb};
}

// Open space over either side of a single step. Make room for a return
// jump on the high side, where the Knight can climb into a dash attack.
function stepJump(self,foe,map,away) {
  const rise=foe.y-self.y;
  if (!self.grounded || self.state!=='RSI_WAIT' || self.lineId==null || foe.superArmor ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.facing!==(rise>0?away:-away) || self.canNotJumpTime>0 || self.downForce || Math.abs(self.vx)>10 ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || foe.animationTime>.70 ||
      foe.mp<100 || Math.abs(rise)<195 || Math.abs(rise)>275 ||
      Math.abs(foe.x-self.x)<310 || Math.abs(foe.x-self.x)>445) return false;
  const home=map?.lines?.find(l=>l.lineId===self.lineId);
  const other=map?.lines?.find(l=>l.lineId===foe.lineId);
  const level=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
    Math.max(Math.abs(line.start[2]-self.z),Math.abs(line.end[2]-self.z))<=30;
  if (!level(home) || !level(other) || home===other) return false;
  const exit=away>0?home.end:home.start;
  const lip=away>0?other.end:other.start;
  const space=(exit[0]-self.x)*away;
  if (space<395 || space>850 || (self.x-lip[0])*away<60) return false;
  if (rise<0 && (Math.abs(lip[0]-(away>0?home.start:home.end)[0])>25 ||
      (lip[0]-foe.x)*away>130 || foe.facing!==away)) return false;
  // Reject an intervening shelf or a drop before the braking distance.
  const far=self.x+away*305;
  return !map.lines.some(line=>line!==home && normalFloor(line) &&
    Math.min(line.start[1],line.end[1])<self.y+390 && Math.max(line.start[1],line.end[1])>self.y &&
    Math.min(line.start[2],line.end[2])<=self.z+35 && Math.max(line.start[2],line.end[2])>=self.z-35 &&
    Math.max(line.start[0],line.end[0])>=Math.min(far,self.x) &&
    Math.min(line.start[0],line.end[0])<=Math.max(far,self.x));
}

// Under a wall-backed deck, move up to the inner lip so there is a
// second landing above the Knight's dash, away from the wake-up.
function stackedLip(self,foe,map,away) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.vx!==0 || self.facing!==away ||
      self.downForce || self.canNotJumpTime>0 || self.superArmor || foe.superArmor ||
      foe.state!=='RSI_DAMAGE_DOWN_BACK' || foe.animationTime<.6 || foe.animationTime>.74 ||
      foe.facing!==-away || foe.mp<100 || foe.y-self.y<220 || foe.y-self.y>260 ||
      Math.abs(foe.x-self.x)<215 || Math.abs(foe.x-self.x)>350) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  const top=map?.lines?.find(l=>l.lineId===foe.lineId);
  const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
    Math.max(Math.abs(line.start[2]-self.z),Math.abs(line.end[2]-self.z))<=30;
  const edge=(line,d)=>d>0?line.end:line.start;
  if (!flat(floor) || !flat(top) || (away>0?top.beforeLine:top.nextLine)!==-2 ||
      Math.abs(edge(floor,-away)[0]-edge(top,-away)[0])>1) return null;
  const lip=edge(top,away)[0], room=(lip-self.x)*away;
  if (room<235 || room>300 || (edge(floor,away)[0]-self.x)*away<room-20) return null;
  return map.lines.some(l=>flat(l) && l.start[1]-top.start[1]>=215 && l.start[1]-top.start[1]<=260 &&
    (lip-edge(l,-away)[0])*away>=160 && (edge(l,away)[0]-lip)*away>100) ? lip : null;
}

// A break directly beneath the outer lip can leave the rising blade
// inside standing range. Use the upper runway for low rebounds, coast
// down to the connected ramp and turn under the returning jump.
function rampBeyondShelf(self,foe,map,tick,previous,exchange) {
  if (!exchange?.paid || !exchange.protected || exchange.groundFire || !map?.lines ||
      self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 || self.downForce ||
      self.mp<self.manaBreak?.minimumCharge+80 || !foe.grounded || !foe.invincible ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || foe.animationTime>.22 || foe.mp>=50 ||
      !foe.awakening?.orbs || foe.awakening.remaining>0 || self.y-foe.y<225 || self.y-foe.y>255)
    return null;
  const away=Math.sign(self.x-foe.x);
  if (!away || self.facing!==-away || foe.facing!==away || previous.includes(horizontal(away)) ||
      Math.abs(self.x-foe.x)>125) return null;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<=8 &&
    Math.max(Math.abs(self.z-l.start[2]),Math.abs(self.z-l.end[2]))<25;
  if (!flat(deck)) return null;
  const tip=away>0?'end':'start',lip=deck[tip][0],space=(lip-self.x)*away;
  if (space<425 || space>505) return null;
  const lower=clearDropDeck(map,deck,-away,285,25);
  if (lower?.lineId!==foe.lineId || !flat(lower)) return null;
  const under=surfaceBelow(map,lip-away*50,self.y,self.z,25);
  if (!flat(under) || Math.abs(under[tip][0]-lip)>10 || self.y-under.start[1]<455 ||
      self.y-under.start[1]>505 || under.end[0]-under.start[0]<425) return null;
  const ramp=joinedFloor(map,under,away);
  if (!ramp || (ramp[tip][0]-lip)*away<435 || Math.abs(ramp[tip][2]-self.z)>25 ||
      ramp[tip][1]-under.start[1]<120 || ramp[tip][1]-under.start[1]>180 ||
      surfaceBelow(map,lip+away*330,self.y,self.z,25)!==ramp) return null;
  return {away,lip,deck,under,ramp,paid:exchange.paid,start:tick,last:tick-1,target:foe.id};
}

export function createRfRampRebound() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,exchange,bolt) {
    if (foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 || foe.skillId!=null || self.skillId!=null ||
        self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.state.includes('DAMAGE') || self.knockdown?.activated ||
        foe.superArmor || Math.abs(self.z-foe.z)>25) return reset();
    run??=rampBeyondShelf(self,foe,map,tick,previous,exchange);
    const r=run;
    if (!r) return null;
    const age=tick-r.start,out=horizontal(r.away),back=horizontal(-r.away);
    if (tick!==r.last+1 || foe.id!==r.target || age>155 || foe.mp>=50 || exchange?.groundFire)
      return reset();
    r.last=tick;
    if (age<3) return age===1?[]:[out];
    if (age===3)
      return self.state==='RSI_DASH' && self.canNotJumpTime<=0?[out,'UP']:reset();
    const space=(r.lip-self.x)*r.away;
    if (!r.coast) {
      if (self.state!=='RSI_DASH_JUMP' || self.grounded || self.lastTouchLineId!==r.deck.lineId ||
          !foe.invincible || age>28) return reset();
      if (self.downForce && previous.includes('DOWN')) {
        // Queue Up before landing. Reverse the final rebound so drift
        // carries us to the slope instead of jumping past the crest.
        if (space>175) return [out,'UP'];
        r.coast=true;
        return [back,'UP'];
      }
      if (self.vy>0 && self.y-r.deck.start[1]>=65 && !previous.includes('DOWN')) return [out,'DOWN'];
      return [out];
    }
    if (!r.landed) {
      if (age>85) return reset();
      if (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_JUMP_DOWN') return [];
      if (self.state!=='RSI_WAIT' || self.lineId!==r.ramp.lineId) return reset();
      r.landed=true;
    }
    if (!self.grounded || ![r.under.lineId,r.ramp.lineId].includes(self.lineId) ||
        self.state!=='RSI_WAIT' && self.state!=='RSI_WALK') return reset();
    const gap=(self.x-foe.x)*r.away,height=foe.y-self.y;
    if (!r.turn) {
      if (gap<0 || space>265 || height<80) return reset();
      if (gap>170 || height<450) return [back];
      r.turn=true;
    }
    // Cover an exposed landing overhead before the knight can change
    // direction on the way down. A long horizontal cast can miss if
    // he brakes during the drop.
    if (foe.grounded && foe.lineId===r.deck.lineId && !foe.invincible && !(foe.forceInvincible>0) &&
        foe.state==='RSI_WALK' && foe.vx*r.away>300 && gap>95 && gap<290 &&
        height>=415 && height<=490 && foe.hp<=foe.hpMax*.075) {
      const button=bolt(r.paid);
      reset();
      if (button && !previous.includes(button)) return [button];
      return null;
    }
    if (height<440 || space<=10 || gap>330 || gap<0) return reset();
    return [out];
  }
  return {keys,reset};
}

export function createRfWakeupFeint(combatProfile) {
  let jump, climb;
  function reset() { jump=climb=null; return null; }
  function keys(self,foe,map,tick,direction) {
    if (foe.professionId!=='LK' || !foe.grounded || !foe.invincible || !foe.awakening?.orbs ||
        foe.awakening.remaining>0 || foe.skillId!=null || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        Math.abs(foe.z-self.z)>35) return reset();
    // A second hop follows a plain stand-up. Keep the return on our
    // deck and let the regular catch policy decide on the landing.
    if (climb && direction===climb.direction && tick-climb.start<=120 &&
        foe.lineId===climb.other && !foe.superArmor && !self.downForce) {
      if (!climb.launched && foe.state==='RSI_DAMAGE_STANDUP_FRONT' &&
          self.grounded && self.lineId===climb.home && self.state==='RSI_WAIT' &&
          !(self.canNotJumpTime>0) && Math.abs(foe.x-self.x)>=560) {
        climb.launched=tick;
        return [horizontal(direction)];
      }
      if (climb.launched!=null && tick===climb.launched+1 && self.grounded && self.lineId===climb.home &&
          self.state==='RSI_WALK' && !(self.canNotJumpTime>0) && foe.state==='RSI_DAMAGE_STANDUP_FRONT')
        return [horizontal(direction),'UP'];
      if (climb.launched && airborne.has(self.state) && self.lastTouchLineId===climb.home &&
          (foe.state==='RSI_DAMAGE_STANDUP_FRONT' || foe.state==='RSI_WAIT' || foe.state==='RSI_WALK')) {
        if (Math.abs(foe.x-self.x)<=450) climb.brake=true;
        return climb.brake?[]:[horizontal(direction)];
      }
    }
    const away=-direction;
    if (jump?.lip!=null) {
      if (tick!==jump.last+1 || tick-jump.start>40 || self.grounded || !airborne.has(self.state) ||
          jump.away!==away || foe.lineId!==jump.top || foe.stateSerial!==jump.serial ||
          self.downForce || foe.superArmor) return reset();
      jump.last=tick;
      if ((jump.lip-self.x)*away<=165) return reset();
      return self.y-foe.y<70?[]:[horizontal(away)];
    }
    const lip=jump?null:stackedLip(self,foe,map,away);
    if (lip!=null) {
      jump={lip,away,top:foe.lineId,serial:foe.stateSerial,start:tick,last:tick};
      return ['UP'];
    }
    if (jump?.home!=null) {
      if (tick!==jump.last+1 || tick-jump.start>24 || self.hitStop>0 || self.worldStop>0 ||
          self.inputLock>0 || foe.superArmor || foe.stateSerial!==jump.serial || away!==jump.away ||
          self.facing!==away || foe.lineId!==jump.other || self.downForce) return reset();
      jump.last=tick;
      if (self.grounded) {
        if (tick-jump.start!==1 || self.state!=='RSI_WALK' || self.lineId!==jump.home ||
            self.canNotJumpTime>0) return reset();
        return [horizontal(away),'UP'];
      }
      if (self.state!=='RSI_JUMP_UP' || self.lastTouchLineId!==jump.home) return reset();
      // Let air friction carry the last part of the retreat.
      if (Math.abs(self.x-foe.x)>=(jump.high?540:495)) {
        if (jump.high) climb={home:jump.home,other:jump.other,start:jump.start,direction};
        jump=null;
        return null;
      }
      return [horizontal(away)];
    }
    if (!jump && stepJump(self,foe,map,away)) {
      jump={home:self.lineId,other:foe.lineId,high:foe.y<self.y,
        away,serial:foe.stateSerial,last:tick,start:tick};
      return [horizontal(away)];
    }
    if (!/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state)) {
      jump=null;
      return null;
    }
    if (!jump && walkToWall(self,foe,map,away)) return [horizontal(away)];
    if (jump) {
      if (tick!==jump.last+1 || tick-jump.start>56 || foe.stateSerial!==jump.serial ||
          jump.away!==away || foe.lineId!==jump.floor) return reset();
      jump.last=tick;
      if (self.grounded) {
        // Brake the landing drift and face the rising opponent.
        if (self.lineId!==jump.landing) return reset();
        if (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WALK' && self.vx*away>0)
          return [horizontal(direction)];
        return reset();
      }
      // The projected floor follows the airborne fighter across each lip.
      if (!airborne.has(self.state) || (self.lastTouchLineId!==jump.floor &&
          self.lastTouchLineId!==jump.landing && self.lastTouchLineId!==jump.ramp)) return reset();
      // On a normal jump, reverse just before the apex. Brake on the
      // inward pass to avoid drifting toward the Knight during landing.
      const distance=(self.x-jump.x)*away;
      if (!jump.climb && (tick-jump.start>21 || distance>190)) jump.turn=true;
      if (jump.turn && distance<=-30) jump.brake=true;
      return [horizontal(jump.turn && !jump.brake?direction:away)];
    }
    if (self.state!=='RSI_WAIT' || !self.grounded || self.vx!==0 || self.canNotJumpTime>0 ||
        self.lineId==null || self.lineId!==foe.lineId || foe.animationTime<.28 ||
        Math.abs(self.x-foe.x)<215 || Math.abs(self.x-foe.x)>750) return null;
    const pose=combatProfile?.(foe)?.states?.[foe.state];
    const duration=pose?.clip?.durationSeconds;
    if (!(duration>0)) return null;
    // The return and brake take up to 54 simulation frames. Allow for
    // the early clip exit that can start a queued stand-up attack.
    const remaining=(duration-Math.max(.03,duration/10)-foe.animationTime)/actionAnimationSpeed(foe,pose);
    if (!(remaining>=54/60)) return null;
    const plan=landingPlan(self,map,away);
    if (!plan) return null;
    jump={...plan,away,x:self.x,start:tick,last:tick,serial:foe.stateSerial,floor:foe.lineId};
    return ['UP'];
  }
  return {keys,reset};
}
