import {normalFloor,surfaceBelow,joinedFloor} from './sparring-lane-navigation.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';

const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=4 &&
  Math.abs(line.end[2]-line.start[2])<15;
const hit=(events,self,foe,state)=>events.some(e=>e.type==='hit' && e.actorId===self.id &&
  e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered && (!state || e.origin?.state===state));
const direction=side=>side>0?'RIGHT':'LEFT';

// A dash jump from the flat can pass over a knight frozen just up the
// next ramp. Run into dash X reach while the stop still covers startup.
// A disconnected step or a depth fork still needs the air route.
export function uphillStopRush(self,foe,map,previous) {
  if (!['RSI_DASH','RSI_WALK','RSI_WAIT'].includes(self.state) || !self.grounded || !foe.grounded ||
      self.skillId!=null || self.worldStop>0 || self.hitStop>0 || self.inputLock>0 ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.dashBlock ||
      self.canNotAttackTime>0 || !(self.awakening?.remaining>0) || previous.includes('X') ||
      foe.professionId!=='LK' || foe.state!=='RSI_DASH' || foe.skillId!=null ||
      foe.facing===self.facing || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.wayOfSword?.state===-2 || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      self.lineId==null || foe.lineId==null || self.lineId===foe.lineId ||
      Math.abs(foe.z-self.z)>20) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  // Allow four extra samples for two direction edges from rest.
  const startup=self.state==='RSI_DASH' ? 11 : 15;
  const travel=Math.max(0,gap-450)/12;
  if (rise<25 || rise>90 || gap<325 || gap>590 || !(foe.worldStop*60>=startup+travel)) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!flat(floor)) return null;
  const ramp=joinedFloor(map,floor,dir);
  if (!ramp || ramp.lineId!==foe.lineId || Math.abs(ramp.start[2]-ramp.end[2])>20 ||
      Math.abs(ramp.end[1]-ramp.start[1])>.4*Math.abs(ramp.end[0]-ramp.start[0])) return null;
  const forward=direction(dir);
  if (self.state!=='RSI_DASH') return previous.includes(forward) ? [] : [forward];
  return gap>450 ? [forward] : ['X'];
}

// Climb until X can reach the opponent, then touch the upper
// platform before the staggered knight can land. The follow-up is
// conditional on the actual blade contact and a supported landing.
function upperShelf(self,foe,map,gap,height,wanted,catching) {
  if (!catching || foe.professionId!=='LK' || self.state!=='RSI_JUMP_UP' || self.grounded ||
      wanted.length!==1 || wanted[0]!=='Z' || foe.worldStop<.48 || height<248 || height>270 ||
      gap<55 || gap>88 || self.vy<1550 || self.vy>1675 || Math.abs(self.vx)>100) return null;
  const deck=surfaceBelow(map,foe.x,foe.y,foe.z,20);
  const base=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!flat(base) || !flat(deck) || deck.lineId!==foe.lastTouchLineId ||
      Math.abs(deck.start[1]-base.start[1]-240)>5 || Math.abs(foe.y-deck.start[1]-75)>5 ||
      surfaceBelow(map,self.x,foe.y,self.z,20)!==deck ||
      surfaceBelow(map,foe.x+self.facing*160,foe.y,foe.z,20)!==deck) return null;
  return {deck,origin:base.lineId,jump:self.stateSerial};
}

// With both fighters returning to the same floor, a short tap of
// Down leaves only three ticks between touchdowns. Keep braking past
// the apex to leave room for the standing Z startup.
function highSlash(self,foe,map,gap,height,slash,events,tick) {
  if (slash?.tick!==tick-1 || slash.serial!==self.stateSerial || slash.target!==foe.id ||
      self.state!=='RSI_JUMP_COMBO_Z' || foe.state!=='RSI_DAMAGE_AIR_SMALL' || self.grounded || foe.grounded ||
      foe.lastTouchLineId!==self.lastTouchLineId || !hit(events,self,foe,'RSI_JUMP_COMBO_Z') ||
      gap<55 || gap>105 || height< -145 || height> -95 || self.vy<250 || self.vy>320 ||
      Math.abs(self.vx)>80 || foe.vy<575 || foe.vy>675) return null;
  const deck=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!flat(deck) || Math.abs(self.y-deck.start[1]-365)>15 ||
      ![self,foe].every(a=>surfaceBelow(map,a.x,a.y,a.z,20)===deck) ||
      surfaceBelow(map,foe.x+self.facing*80,foe.y,foe.z,20)!==deck) return null;
  return {deck,slash:true};
}

// A grounded second Z can trigger Destruction. On a short shelf
// turn uphill during recovery and jump from the first walk sample.
function pathOut(self,foe,map,deck) {
  if (foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 || foe.destructionRageRemaining>0 ||
      foe.hp<foe.hpMax*.1 || self.canNotJumpTime>.2 || self.buffControls?.jumpBlock) return null;
  const side=-self.facing;
  const at=d=>surfaceBelow(map,self.x+d*side,self.y+290,self.z,20);
  const top=at(355);
  if (!flat(top) || top===deck || Math.abs(top.start[1]-self.y-240)>5 ||
      at(200)!==deck || at(520)!==top || at(900)!==top ||
      surfaceBelow(map,self.x+side*360,self.y+25,self.z,20)!==deck) return null;
  return {side,top};
}

// At an adjacent lip body collision can keep Raven over the lower
// step even at the top of the jump. Time the first Z to hit on the
// last frozen tick. Let the normal jump pickup push the target back
// on the second pass, then use the newly opened landing for a jab.
function blockedLip(self,foe,map,gap,height,previous,wanted) {
  if (foe.professionId!=='GM' || foe.state!=='ESSI_SWORD_WAIT' || !foe.grounded ||
      self.state!=='RSI_JUMP_DOWN' || self.grounded || self.downForce || self.vy>=0 ||
      !(self.awakening?.remaining>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      Math.round(60*foe.worldStop)!==6 || gap<65 || gap>80 || height< -140 || height> -95 ||
      self.vx*self.facing<=0 || previous.includes('Z') || self.canNotAttackTime>0 ||
      self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
      wanted.some(k=>k!==direction(self.facing))) return null;
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  const base=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!flat(deck) || !flat(base) || Math.abs(deck.start[1]-base.start[1]-240)>6) return null;
  const lip=deck[self.facing>0?'start':'end'][0];
  const edge=base[self.facing>0?'end':'start'][0];
  const room=(foe.x-lip)*self.facing;
  if (room<30 || room>60 || Math.abs(edge-lip)>8 ||
      surfaceBelow(map,foe.x+self.facing*180,foe.y+20,foe.z,20)!==deck) return null;
  return deck;
}

// A dash slash shoves a rising target away. Close the extra distance
// during the freeze so the grounded jab can still reach after the push.
function dashIntoStop(self,foe,map,gap,height,previous,wanted) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.lineId==null ||
      foe.lastTouchLineId!==self.lineId || foe.state!=='RSI_DASH_JUMP' ||
      !Number.isFinite(foe.vy) || foe.vy<0 || foe.vy>410 || foe.vx*self.facing> -650 ||
      gap<370 || gap>455 || height<305 || height>365 || foe.worldStop<.55 ||
      wanted.length!==1 || wanted[0]!==direction(-self.facing) ||
      previous.includes(direction(self.facing)) || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || self.buffControls?.dashBlock) return null;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(deck) || ![-180,0,200,360].every(d=>
      surfaceBelow(map,foe.x+d*self.facing,self.y+45,self.z,20)===deck)) return null;
  return {deck,approach:true};
}

// A downward spike here would send GM off the edge. Brake on the
// first rising Z and keep braking until Raven can land first.
function descendingAtLip(self,foe,map,gap,height) {
  if (self.state!=='RSI_JUMP_UP' || self.grounded || self.downForce ||
      foe.state!=='RSI_JUMP_DOWN' || self.lastTouchLineId==null ||
      foe.lastTouchLineId!==self.lastTouchLineId || foe.worldStop<.5 ||
      self.vy<1550 || self.vy>1800 || foe.vy< -880 || foe.vy> -400 ||
      self.vx*self.facing<300 || foe.vx*self.facing>=0 ||
      gap<55 || gap>100 || height<85 || height>130) return null;
  const deck=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!flat(deck) || Math.abs(foe.y-deck.start[1]-135)>25 ||
      surfaceBelow(map,self.x,self.y+30,self.z,20)!==deck) return null;
  const forward=(deck[self.facing>0?'end':'start'][0]-foe.x)*self.facing;
  if (forward<10 || forward>50) return null;
  return {deck,brake:true};
}

// When GM arms Endurance during the first stagger, the second press
// would trigger a counter. Check the run-up and the landing beyond
// the next drop before turning away from the upper shelf.
function exitBelow(self,foe,map,plan,gap,height,tick) {
  if (plan.presses!==1 || !hasEndurance(foe) || !foe.grounded ||
      foe.lineId!==plan.deck.lineId || !foe.state.startsWith('RSI_DAMAGE_SMALL') ||
      self.state!=='RSI_JUMP_LANDING' || !self.grounded || self.lineId==null ||
      self.facing!==plan.side || gap<=0 || gap>=105 || Math.abs(height-240)>8 ||
      self.buffControls?.dashBlock || self.buffControls?.jumpBlock || foe.skillId!=null) return null;
  const line=map.lines.find(l=>l.lineId===self.lineId),away=-plan.side;
  if (!flat(line)) return null;
  const edge=line[away>0?'end':'start'][0],room=(edge-self.x)*away;
  if (room<240 || room>390) return null;
  const at=d=>surfaceBelow(map,edge+d*away,self.y+20,self.z,20);
  const lower=at(300);
  if (!flat(lower) || Math.abs(self.y-lower.start[1]-480)>8 ||
      at(210)!==lower || at(600)!==lower) return null;
  return {line,lower,away,start:tick};
}

// Return control to ordinary spacing as soon as there is clearance.
// Watch for a committed dive onto the lower floor before crossing back.
function runBelow(self,foe,route,gap,height,tick,previous,reset) {
  const {line,lower,away,start}=route,go=direction(away);
  if (!hasEndurance(foe) || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
      foe.skillId!=null || tick-start>(route.clear?106:52)) return reset();
  if (!route.clear) {
    if ((self.x-foe.x)*away<0 || self.grounded && self.lineId!==line.lineId) return reset();
    if (self.state==='RSI_WALK' && previous.includes(go)) return [];
    if (self.state==='RSI_WAIT' && !previous.includes(go)) return [go];
    if (self.state==='RSI_DASH' && self.facing===away && self.grounded) {
      const room=(line[away>0?'end':'start'][0]-self.x)*away;
      if (room<40 || self.canNotJumpTime>0) return reset();
      return room<90?[go,'UP']:[go];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vx*away<620) return reset();
    if (self.vy>=-1580 && (self.x-foe.x)*away<=640) return [go];
    route.clear=true;
    return null;
  }
  const back=direction(-away);
  if (self.grounded && self.lineId!==lower.lineId) return reset();
  if (route.cross==null) {
    if (self.state!=='RSI_WALK' || !self.grounded || self.facing!==-away ||
        foe.state!=='RSI_DASH_JUMP' || foe.vx*away<=900 || foe.vy>=-1450 ||
        height<=275 || height>=315 || gap<=60 || gap>=105) return null;
    route.cross=tick;
    return [back];
  }
  const age=tick-route.cross;
  if (age===1 && self.state==='RSI_WALK') return [];
  if (age===2 && self.state==='RSI_WAIT') return [back];
  if (age===3 && self.state==='RSI_WALK' && !(self.canNotJumpTime>0)) return [back,'UP'];
  if (age>3 && self.state==='RSI_JUMP_UP' && self.facing===-away) {
    if (age===6) return [back,'DOWN'];
    if (age===7) return [back,'UP'];
    if (self.vy>750) return [back];
  }
  return reset();
}

export function createRavenStopLanding() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,events,wanted,catching,slash) {
    if (!['LK','GM'].includes(foe.professionId) || foe.superArmor || foe.invincible || foe.forceInvincible ||
        !map?.lines || self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.hp<=0 || foe.hp<=0 || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>15 || plan && (tick-plan.last!==1 || plan.target!==foe.id)) return reset();
    const gap=(foe.x-self.x)*self.facing,height=foe.y-self.y;
    const frozen=foe.state==='RSI_JUMP_UP' && !foe.grounded && foe.worldStop>.25 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if (!plan) {
      if (catching && foe.professionId==='GM' && !foe.grounded && foe.skillId==null &&
          foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && self.awakening?.remaining>0 &&
          !previous.includes('Z') && !self.buffControls?.attackBlock && !(self.canNotAttackTime>0) &&
          !hasEndurance(foe)) {
        const route=dashIntoStop(self,foe,map,gap,height,previous,wanted) ||
          descendingAtLip(self,foe,map,gap,height);
        if (route) {
          plan={...route,target:foe.id,map,start:tick,last:tick,side:self.facing};
          return route.brake?['DOWN','Z']:[direction(self.facing)];
        }
      }
      const deck=blockedLip(self,foe,map,gap,height,previous,wanted);
      if (deck) {
        plan={deck,map,side:self.facing,target:foe.id,start:tick,last:tick,presses:0};
        return ['Z'];
      }
      const route=frozen ? upperShelf(self,foe,map,gap,height,wanted,catching) :
        highSlash(self,foe,map,gap,height,slash,events,tick);
      if (!route) return null;
      plan={...route,target:foe.id,side:self.facing,start:tick};
    }
    plan.last=tick;
    if (plan.brake || plan.approach) {
      const dir=direction(plan.side),age=tick-plan.start;
      if (map!==plan.map || age>34 || self.facing!==plan.side || self.buffControls?.attackBlock ||
          self.lastTouchLineId!==plan.deck.lineId || foe.skillId!=null ||
          hasEndurance(foe) || gap<=0) return reset();
      const stopped=foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && foe.worldStop>0;
      if (plan.brake) {
        if (self.state!=='RSI_JUMP_COMBO_Z' || self.grounded || gap>120) return reset();
        if (hit(events,self,foe,'RSI_JUMP_COMBO_Z')) plan.hit=true;
        if (!(plan.hit?foe.state==='RSI_DAMAGE_AIR_SMALL':stopped && age<=6)) return reset();
        if (self.vy<=-1200) return reset();
        return ['DOWN'];
      }
      if (!stopped || foe.worldStop<.15 || foe.state!=='RSI_DASH_JUMP' ||
          self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.canNotAttackTime>0) return reset();
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===2 && self.state==='RSI_WAIT') return [dir];
      if (age===3 && self.state==='RSI_DASH' && !(self.canNotJumpTime>0)) return [dir,'UP'];
      if (self.state!=='RSI_DASH_JUMP' || self.vy<250) return reset();
      if (gap>195 || height>65) return [dir];
      reset();
      return gap>=100 && height>=-45 && !previous.includes('Z')?['Z']:null;
    }
    if (plan.presses!=null) {
      if (map!==plan.map) return reset();
      if (plan.departure) return runBelow(self,foe,plan.departure,gap,height,tick,previous,reset);
      if (tick-(plan.standing??plan.start)>72 || gap<=0 || gap>120 || self.facing!==plan.side ||
          foe.lineId!==plan.deck.lineId || !foe.grounded || foe.manaBreak?.active ||
          self.buffControls?.attackBlock) return reset();
      if (hit(events,self,foe,'RSI_JUMP_COMBO_Z')) plan.presses++;
      if (!plan.presses) return foe.worldStop>0 ? null : reset();
      if (!foe.state.startsWith('RSI_DAMAGE_SMALL')) return reset();
      if (plan.presses<2 || !self.grounded) {
        plan.departure=exitBelow(self,foe,map,plan,gap,height,tick);
        return plan.departure?[direction(plan.departure.away)]:null;
      }
      if (self.lineId!==foe.lineId) return reset();
      if (!plan.standing) {
        if (self.state!=='RSI_JUMP_LANDING' || previous.includes('Z') || self.canNotAttackTime>0) return reset();
        plan.standing=tick;
        return ['Z'];
      }
      // A full ZZ recoils off the outside edge. A renewed jab has
      // just enough startup to stay inside the prior hit reaction.
      // Do not cancel it into Weapon Break before the blade arrives.
      if (self.state==='RSI_WAIT') return null;
      if (self.state!=='RSI_COMBO_Z') return reset();
      if (hit(events,self,foe)) plan.standing=tick;
      if (wanted.includes('S') && self.stateTime<.1) return [];
      return null;
    }
    if (plan.corner) {
      const {side,deck}=plan,back=direction(-side);
      if (tick-plan.jab>100 || foe.lineId!==deck.lineId || foe.wayOfSword?.state!==-2 ||
          !foe.state.startsWith('RSI_DAMAGE_') || self.buffControls?.dashBlock ||
          self.buffControls?.jumpBlock || (self.lineId??self.lastTouchLineId)!==deck.lineId) return reset();
      if (!plan.depart) {
        if (self.state!=='RSI_COMBO_ZZX') return reset();
        if (self.animationTime<.49) return [];
        plan.depart=tick;
        return [back];
      }
      if (self.state==='RSI_WAIT' && tick-plan.depart<=2) return previous.includes(back)?[]:[back];
      if (self.state==='RSI_DASH' && !(self.canNotJumpTime>0) && self.facing===-side && !previous.includes('UP')) return [back,'UP'];
      if (self.state==='RSI_DASH_JUMP' && (foe.x-self.x)*side<700) return [back];
      return reset();
    }
    if (plan.watchLauncher) {
      if (tick-plan.jab>50 || foe.wayOfSword?.state!==-2 || self.lineId!==plan.deck.lineId ||
          !foe.state.startsWith('RSI_DAMAGE_') || !self.grounded || self.facing!==plan.side) return reset();
      if (self.state!=='RSI_COMBO_ZZX' || !hit(events,self,foe,'RSI_COMBO_ZZX')) return null;
      // When ZZX pushes a red GM against a lip, the last X can
      // trigger Annihilation. Keep enough floor behind the jump.
      const {side,deck}=plan;
      const front=(deck[side>0?'end':'start'][0]-foe.x)*side;
      const rear=(self.x-deck[side>0?'start':'end'][0])*side;
      if (foe.lineId!==deck.lineId || !foe.state.startsWith('RSI_DAMAGE_BIG_') ||
          front<0 || front>100 || rear<730 || gap<0 || gap>120 || foe.hp<foe.hpMax*.12 ||
          self.buffControls?.dashBlock || self.buffControls?.jumpBlock) return reset();
      plan.corner=true;
      return [];
    }
    if (plan.exit) {
      const {side,top}=plan.exit,back=direction(side);
      if (tick-plan.jab>78 || self.buffControls?.jumpBlock || foe.wayOfSword?.state!==-2 ||
          self.lineId===top.lineId) return reset();
      if (!self.grounded) {
        if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
        return [back];
      }
      if (self.lineId!==plan.deck.lineId || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
      if (self.state==='RSI_WALK' && !(self.canNotJumpTime>0) && self.facing===side && !previous.includes('UP')) return [back,'UP'];
      if (self.state==='RSI_COMBO_Z' || self.state==='RSI_WAIT') return [back];
      return reset();
    }
    if (self.facing!==plan.side || self.buffControls?.attackBlock || self.canNotAttackTime>0 ||
        tick-plan.start>38 || gap<=0 || gap>120) return reset();
    if (plan.jab) {
      if (tick-plan.jab>8 || self.state!=='RSI_COMBO_Z' || self.lineId!==plan.deck.lineId) return reset();
      if (!hit(events,self,foe)) return null;
      if (!foe.state.startsWith('RSI_DAMAGE_SMALL')) return reset();
      if (foe.professionId==='GM' && foe.wayOfSword?.state===-2) {
        plan.watchLauncher=true;
        return null;
      }
      plan.exit=pathOut(self,foe,map,plan.deck);
      if (!plan.exit) return reset();
      return [direction(plan.exit.side)];
    }
    if (plan.slash) {
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded) return reset();
      if (self.state==='RSI_JUMP_COMBO_Z' && !self.grounded) {
        // GM can start a skill on the tick she touches down. In this
        // lower catch a simultaneous jab can lose, so brake for longer.
        const release=foe.professionId==='GM' ? -575 : -320;
        return self.vy>release?['DOWN']:null;
      }
    } else if (plan.cut) {
      if (hit(events,self,foe,'RSI_JUMP_COMBO_X')) plan.hit=true;
      if (self.state==='RSI_JUMP_COMBO_X' && tick-plan.cut<=10) return ['DOWN'];
      if (!plan.hit || foe.state!=='RSI_DAMAGE_AIR_DOWN' || foe.grounded) return reset();
    } else {
      if (!catching || !frozen || self.state!=='RSI_JUMP_UP' || self.stateSerial!==plan.jump ||
          self.lastTouchLineId!==plan.origin || foe.lastTouchLineId!==plan.deck.lineId ||
          self.vy<1200 || previous.includes('X')) return reset();
      if (self.vy>1330) return [];
      if (height<125 || height>150) return reset();
      plan.cut=tick;
      return ['DOWN','X'];
    }
    if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==plan.deck.lineId ||
        height<55 || height>(plan.slash?205:95) || previous.includes('Z')) return reset();
    plan.jab=tick;
    return ['Z'];
  }
  return {keys,reset};
}
