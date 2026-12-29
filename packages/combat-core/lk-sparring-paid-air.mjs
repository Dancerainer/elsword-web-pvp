import {retreatLane} from './sparring-armor-run.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const air = new Set(['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP']);
const key = direction => direction>0 ? 'RIGHT' : 'LEFT';

function free(self,foe,exchange,finishingFall=false) {
  return exchange?.paid && !exchange.groundFire && self.hp>0 && foe.hp>0 &&
    self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 &&
    !self.buffControls?.inputBlock && self.skillId==null && (foe.skillId==null || finishingFall) &&
    foe.hitStop<=0 && foe.worldStop<=0 && !self.manaBreak?.active && !self.manaBreak?.pendingDown;
}

// A drop through a platform can keep its old line until the landing.
// A jump toward that platform would expose LK to a descending protected Z.
export function lkPaidDropDefense(self,foe,map,exchange) {
  if (!free(self,foe,exchange) || !exchange.protected || self.professionId!=='LK' ||
      !self.grounded || self.lineId==null || self.superArmor || self.invincible ||
      self.forceInvincible>0 || self.knockdown?.activated ||
      (self.state!=='RSI_WAIT' && self.state!=='ESSI_SWORD_WAIT') ||
      foe.grounded || foe.lineId==null || foe.lineId===self.lineId ||
      foe.lastTouchLineId!==self.lineId || foe.state!=='RSI_JUMP_DOWN' || foe.vy>0 ||
      !(foe.forceInvincible>0) || foe.superArmor || Math.abs(foe.z-self.z)>=35) return null;
  const dx=foe.x-self.x, gap=Math.abs(dx), height=foe.y-self.y;
  if (gap<55 || gap>180 || height<150 || height>225 ||
      surfaceBelow(map,foe.x,foe.y,foe.z,35)?.lineId!==self.lineId) return null;
  // A long wakeup shield can outlast Roll's active frames. Counter the
  // incoming strike instead. Keep a roll on solid ground or at a wall.
  const sign=Math.sign(dx);
  if (foe.forceInvincible>13/60) return self.facing===sign ? 'counter' : null;
  const lane=retreatLane(map,self,sign);
  if (!lane || lane.reach<gap) return null;
  const wall=sign>0 ? map.bounds?.max : map.bounds?.min;
  if (lane.reach<360 && (!wall || Math.abs(self.x+sign*lane.reach-wall[0])>1)) return null;
  return 'roll';
}

// A dash jump closes faster than a walking approach. Project the separation
// at the first active frames of jump Z. Keep rising through the intercept.
export function paidJumpSlash(self,foe,exchange,previous) {
  if (!free(self,foe,exchange) || exchange.protected || exchange.cautious ||
      self.grounded || foe.grounded || !air.has(self.state) || !air.has(foe.state) ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.manaBreak?.active ||
      foe.manaBreak?.pendingDown || self.canNotAttackTime>0 || self.facing===foe.facing ||
      Math.abs(self.z-foe.z)>50) return null;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<=0 || gap>350) return null;
  const closing=(self.vx-foe.vx)*self.facing;
  const dy=foe.y-self.y;
  const dt=4/60;
  // Dash jump Z changes vertical speed at startup. In body contact
  // the actors can no longer close at their nominal horizontal speed.
  const dash=self.state==='RSI_DASH_JUMP';
  const relative=foe.vy-(dash ? 500 : self.vy);
  const meet=gap-closing*dt;
  const height=dy+relative*dt;
  const touching=gap<=95 && Math.abs(dy)<=145;
  const normal=gap<=235 && gap-closing*5/60>=-36 && gap-closing*5/60<=156 &&
    Math.abs(dy+(foe.vy-self.vy)*5/60)<=95;
  if (!normal && !(closing>0 && (touching || meet>=-25 && meet<=190) &&
      height>=-115 && height<=110)) return null;
  return previous.includes('Z') ? [] : ['Z'];
}

// After a paid break a dash jump can reach the attacker before a planned
// takeoff. Keep the next break reserve and respect a committed attack.
export function lkPaidAirApproach(self,foe,map,held,exchange,previous,cast,rollAfterArmor=false) {
  if (self.professionId!=='LK' || !free(self,foe,exchange) || exchange.protected ||
      self.invincible || self.forceInvincible>0 || self.canNotAttackTime>0 ||
      self.knockdown?.activated || foe.grounded || foe.superArmor ||
      foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      Math.abs(foe.z-self.z)>50) return null;
  const dx=foe.x-self.x, side=Math.sign(dx), gap=Math.abs(dx);
  // A target crossing overhead can reach LK's back during jump startup.
  // Turn into a walking crossover. A dash jump can change direction
  // before he gets there, so cover the takeoff instead.
  if (self.grounded && !self.superArmor && self.lineId!=null &&
      ['RSI_DASH','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT','RSI_JUMP_LANDING'].includes(self.state) &&
      held.includes('UP') && held.every(k=>k==='UP' || k==='LEFT' || k==='RIGHT') &&
      foe.mp<foe.manaBreak?.minimumCharge && gap<=170 && Math.abs(self.z-foe.z)<35) {
    const dy=foe.y-self.y, toward=foe.vx*side;
    const strike=foe.state==='RSI_JUMP_COMBO_Z' || foe.state==='RSI_DASH_JUMP_COMBO_Z';
    const overhead=gap<=75 && dy>=250 && dy<=465 && foe.vy>=-950 && foe.vy<=1050 &&
      (foe.vy<=0 || toward<=0);
    const closing=toward<0 && gap+toward*.12<100 && self.vx*side>=0 &&
      dy>=250 && dy<=405 && foe.vy>=-680 && foe.vy<=930 &&
      (foe.state!=='RSI_DASH_JUMP' || foe.vy<=0);
    // Keep the regular skill defense when the other fighter can still
    // afford an 80 MP screen stop instead of committing to jump Z.
    const intercept=foe.mp<80 && air.has(foe.state) && (overhead || closing);
    if (intercept && foe.state!=='RSI_DASH_JUMP' && (self.facing!==side || gap+toward*.1<0)) {
      return [key(Math.sign(dx+foe.vx*.1) || side || self.facing),'UP'];
    }
    if (intercept || strike && gap<=140 && dy>=60 && dy<=230 && foe.vy<0 && toward<=0) {
      const cover=cast(self,'ironBody',self.manaBreak.minimumCharge,exchange.budget);
      if (cover) return [key(side || self.facing),...cover];
    }
  }
  // RF can still afford X Crash after paying for a break. If he is
  // overtaking LK and about to land on the same runway, turn under
  // Iron Body before the screen freeze. A previous fast fall can leave
  // downForce set even after LK has resumed walking on solid ground.
  if (foe.professionId==='RF' && foe.mp>=80 && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
      self.grounded && !self.superArmor && (self.state==='RSI_DASH' || self.state==='RSI_WALK') &&
      held.length===1 && held[0]===key(-side) && self.facing===-side && foe.facing===-side &&
      self.lineId!=null && foe.lastTouchLineId===self.lineId && Math.abs(foe.z-self.z)<35 &&
      gap>=360 && gap<=700 && foe.y>=self.y && foe.y-self.y<=195 &&
      foe.vx*side< -900 && self.vx*side< -300 && (self.vx-foe.vx)*side>300 &&
      exchange.budget>0 && retreatLane(map,self,side)?.local>=gap) {
    const armor=cast(self,'ironBody',self.manaBreak.minimumCharge,exchange.budget);
    return armor ? [key(side),...armor] : null;
  }
  if (self.downForce || !(foe.mp<foe.manaBreak?.minimumCharge) || !side || gap>390) return null;
  // Iron Body can take effect one frame before a planned roll. Use the
  // protected jab when the jumper is already inside its forward reach.
  if (self.superArmor) {
    if (!rollAfterArmor || !self.grounded || self.facing!==side || !air.has(foe.state) ||
        !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
        gap>=170 || Math.abs(self.z-foe.z)>=40 || Math.abs(foe.y-self.y)>=100) return null;
    return ['Z'];
  }
  if (foe.facing!==-side || held.some(k=>k!==key(side) && k!=='UP')) return null;
  if (!self.grounded) {
    // A falling sword can meet a rising opponent even when the navigation
    // plan has already chosen horizontal movement for this frame.
    if (self.vy>0 || foe.vy<=0 || held.includes('UP') || previous.includes('Z') ||
        self.state!=='RSI_JUMP_DOWN' || self.facing!==side || !air.has(foe.state) ||
        exchange.cautious || (self.vx-foe.vx)*side<350) return null;
    const startup=5/60;
    const reach=gap-(self.vx-foe.vx)*side*startup;
    const height=foe.y-self.y+(foe.vy-self.vy)*startup;
    return reach>=-36 && reach<=156 && Math.abs(height)<=110 ? ['Z'] : null;
  }
  if (!['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
      self.lineId==null || foe.lastTouchLineId!==self.lineId ||
      !air.has(foe.state) || foe.vx*side>0 || gap+foe.vx*side*.12>235) return null;
  const height=foe.y-self.y, predicted=height+foe.vy*.10;
  // Let the current jump catch a descending crossover. A target about
  // to land in front of the dash no longer needs an armored air reply.
  if (gap<55 && foe.vy<=0 && held.includes('UP')) return null;
  if (height<50 || height>345 || predicted<0 || predicted>365 ||
      (foe.vy>0 && gap>145 && !held.includes('UP'))) return null;
  const lane=retreatLane(map,self,side);
  if (!lane || lane.reach<gap || surfaceBelow(map,self.x,self.y+25,self.z)!==lane.origin) return null;
  const reserve=self.manaBreak.minimumCharge;
  const armor=cast(self,'ironBody',reserve,exchange.budget);
  // A short roll is only useful if it can clear the approach on solid ground.
  const action=armor ?? (lane.reach>=360 && gap<=235 ? cast(self,'roll',reserve,exchange.budget) : null);
  return action ? [key(side),...action] : null;
}

function leavingShelf(foe,self,map,direction) {
  if (!isStandupRolling(foe) || foe.lineId==null || foe.lineId===self.lineId ||
      (foe.state.endsWith('_FRONT') ? foe.facing : -foe.facing)!==direction ||
      foe.y-self.y<210 || foe.y-self.y>265 || foe.animationTime<.35) return false;
  const shelf=map.lines.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(shelf) || Math.abs(shelf.start[1]-shelf.end[1])>10 ||
      (direction>0 ? shelf.nextLine : shelf.beforeLine)!==-1) return false;
  const edge=(direction>0 ? shelf.end : shelf.start)[0];
  const remaining=(edge-foe.x)*direction;
  return remaining>=0 && remaining<=310 && Math.abs(edge-self.x)<110;
}

// Start one low rebound before a pursuer can catch a turning ground
// dash. Keep the outgoing direction through the fast-fall cancel.
export function createPaidRebound() {
  let run;
  function reset() { run=null;return null; }
  function keys(self,foe,map,exchange,previous,frame) {
    if (!free(self,foe,exchange,run?.sentDown) || self.superArmor || self.buffControls?.dashBlock ||
        Math.abs(self.z-foe.z)>35) return reset();
    const direction=Math.sign(self.x-foe.x);
    if (!direction || self.facing!==direction) return reset();
    const away=key(direction);
    if (run) {
      if (frame-run.start>15 || frame!==run.last+1 || run.direction!==direction ||
          self.grounded || self.state!=='RSI_DASH_JUMP' || self.lastTouchLineId!==run.floor) return reset();
      run.last=frame;
      // A new enemy cast can interrupt the ascent. Once our Down took
      // effect, queue Up on the next sample to avoid a forced landing.
      if (run.sentDown) {
        reset();
        return self.downForce && self.vy<=0 && previous.includes('DOWN') &&
          previous.includes(away) && !previous.includes('UP') ? [away,'UP'] : null;
      }
      if (self.downForce || previous.includes('DOWN')) return reset();
      if (self.vy>0 && self.y-run.y>=65) {
        run.sentDown=true;
        return [away,'DOWN'];
      }
      return [away];
    }
    if (self.state!=='RSI_DASH' || !self.grounded || self.vx*direction<600 ||
        self.canNotJumpTime>0 || previous.includes('UP') || previous.includes('DOWN')) return null;
    const gap=Math.abs(self.x-foe.x);
    // A ledge drop can turn into a dash jump while still falling.
    // Leave that approach to the existing ground defense against Drill.
    const chased=!exchange.protected && (foe.vy>0 || foe.downForce) && foe.state==='RSI_DASH_JUMP' && !foe.grounded &&
      foe.facing===direction && (foe.vx-self.vx)*direction>300 &&
      gap>=340 && gap<=725 && Math.abs(foe.y-self.y)<200;
    if (!chased && !leavingShelf(foe,self,map,direction)) return null;
    const lane=retreatLane(map,self,direction);
    if (!lane || lane.local<700 || Math.abs(lane.origin.start[1]-lane.origin.end[1])>10) return null;
    run={start:frame,last:frame,direction,floor:self.lineId,y:self.y};
    return [away,'UP'];
  }
  return {keys,reset};
}

// A rising target can take a standing stagger in mid-air. The second
// slash adds lift, so LK can sail over them while they fall to the deck.
// Prefer the ground jab when both have a short fall onto the same floor.
function canLandOnStagger(self,foe,map) {
  // After a back hit just past a step, the grounded knight can lie
  // below the path of the second slash. Check the floor at his feet.
  const behind=foe.professionId==='LK' && foe.grounded && foe.state==='RSI_DAMAGE_SMALL_BACK' &&
    self.vy<=400 && foe.lineId===self.lastTouchLineId && self.y-foe.y>=80 && self.y-foe.y<=150;
  if (!map?.lines || (foe.grounded && !behind) || !foe.state.startsWith('RSI_DAMAGE_SMALL_') ||
      self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId ||
      Math.abs(foe.vy)>1 || self.vy<=0 || self.y-foe.y<20 || Math.abs(foe.z-self.z)>35) return false;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<0 || gap>140 || self.vx*self.facing<=0 || foe.vx*self.facing<0) return false;
  const floor=surfaceBelow(map,foe.x,foe.y+(behind?20:0),foe.z,35);
  return !!floor && normalFloor(floor) && floor.lineId===foe.lastTouchLineId &&
    (!behind || gap>=45 && gap<=105 && surfaceBelow(map,foe.x+self.facing*220,self.y,self.z,35)===floor) &&
    self.y-Math.min(floor.start[1],floor.end[1])<=220 &&
    surfaceBelow(map,self.x,self.y,self.z,35)===floor;
}

// A paid pursuit also covers high slashes against targets already on the
// floor. Only suppress Z after a clean contact by this exact swing.
export function waitForDashLanding(self,foe,events,age,wasHigh,map) {
  if (self.grounded || self.state!=='RSI_DASH_JUMP_COMBO_Z' ||
      !/^RSI_DAMAGE_(?:SMALL|BIG)_(?:FRONT|BACK)$/.test(foe.state) ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown) return false;
  if (wasHigh) return age>0 && age<=45;
  const paid=age>0 && age<=10 && self.y-foe.y>=65;
  return events.some(e=>e.type==='hit' &&
    e.actorId===self.id && e.targetId===foe.id && e.origin?.kind==='character' &&
    e.origin.state===self.state && e.amount>0 && !e.guarded && !e.countered) &&
    (paid || canLandOnStagger(self,foe,map));
}

// Keep the upper deck when a knight dashes in from the lane below.
// Turn into his jump only once it will cross the jab during startup.
export function lkPaidClimbJab(self,foe,map,held,previous,exchange) {
  if (!exchange?.paid || exchange.groundFire || exchange.protected || !map?.lines ||
      self.professionId!=='LK' || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
      self.mp<foe.mp+40 || self.mp<self.manaBreak.minimumCharge ||
      (self.state!=='RSI_WAIT' && self.state!=='ESSI_SWORD_WAIT') || !self.grounded ||
      self.lineId==null || self.buffControls?.attackBlock || self.buffControls?.inputBlock ||
      self.hitStop || self.worldStop || self.inputLock || self.skillId!=null || self.canNotAttackTime ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || previous.includes('Z') ||
      held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)) ||
      foe.skillId!=null || foe.hitStop || foe.worldStop || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.downForce || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      Math.abs(self.z-foe.z)>25) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),toward=dir>0?'RIGHT':'LEFT';
  if (foe.facing!==-dir || gap<175 || gap>345) return null;
  const step=foe.grounded?foe.lineId:foe.lastTouchLineId;
  const upper=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===step);
  if (!normalFloor(upper) || !normalFloor(lower) ||
      Math.abs(upper.start[1]-upper.end[1])>8 || Math.abs(lower.start[1]-lower.end[1])>8 ||
      Math.abs(self.y-lower.start[1]-240)>15 ||
      (upper[dir>0?'end':'start'][0]-self.x)*dir<85) return null;
  // Avoid hopping over the approach. Let the normal spacing policy take
  // over if the dash slows, turns around, or becomes a protected attack.
  if (held.includes('UP') && held.includes(toward) && gap>=245 && foe.vx*dir< -650 &&
      ((foe.grounded && foe.state==='RSI_DASH' && !exchange.cautious) ||
       (!foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vy>2350))) return [];
  if (foe.grounded || foe.state!=='RSI_DASH_JUMP' || foe.vy<1650 || foe.vy>2350 || foe.vx*dir> -1050) return null;
  // Six samples to contact, allowing for the dash jump's deceleration.
  const reach=gap+foe.vx*dir*.1,rise=foe.y+foe.vy*.1-50-self.y;
  return reach>=68 && reach<=125 && rise>=-20 && rise<=60 ? [toward,'Z'] : null;
}
