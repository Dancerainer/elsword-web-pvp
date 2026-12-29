import {createPaidEscape} from './sparring-paid-escape.mjs';
import {createWakeSpacing} from './sparring-wake-spacing.mjs';
import {isPortal} from './map-mechanics.mjs';
import {breakCounterThreat} from './sparring-break-standup.mjs';
import {clearRunway,knightArmorRemaining,pairedHopKeys,retreatArc} from './sparring-armor-standoff.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const idle=s=>s==='RSI_WAIT' || s==='ESSI_SWORD_WAIT';
const waiting=a=>a.grounded && idle(a.state) && Math.abs(a.vx)<2;
const down=foe=>/^RSI_DAMAGE_(DOWN_(FRONT|BACK)|AIR_DOWN_(LANDING|INVINCIBLE))$/.test(foe.state);
const protectedRise=foe=>foe.invincible && (down(foe) || isStandupRolling(foe) ||
  foe.state.startsWith('RSI_DAMAGE_STANDUP_'));
const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<10 && Math.abs(l.end[2]-l.start[2])<25;

// Check the landing as well as the lip. A side step can overlap the
// lower deck, and a different depth lane can look like the same step.
function upperExit(self,foe,map,line,sign) {
  if (!flat(line) || foe.y>self.y+100 || Math.abs(self.z-line.start[2])>30) return null;
  const at=d=>surfaceBelow(map,self.x+sign*d,self.y+340,self.z,25);
  for (const dx of [260,180,100,0]) {
    const shelf=at(dx);
    if (shelf!==line && flat(shelf) && shelf.start[1]-self.y>=175 && shelf.start[1]-self.y<=280 &&
        at(dx-85)===shelf && at(dx+85)===shelf) return {aim:self.x+sign*dx};
  }
  return null;
}

// A retreat around a bend must increase horizontal clearance in world
// space as well. Stop ahead of the first segment that would close it.
function safePath(map,self,foe,dir,maxGrade) {
  const path=retreatArc(map,self,dir,maxGrade);
  if (!path) return null;
  let reach=0,x=self.x,z=self.z;
  for (const line of path.lines) {
    const [u,,v]=dir>0?line.end:line.start;
    if ((u-x)*(x-foe.x)+(v-z)*(z-foe.z)<0) break;
    reach+=Math.hypot(u-x,v-z);
    x=u;z=v;
  }
  return {...path,reach:Math.min(reach,path.reach)};
}

function select(self,foe,map) {
  const dir=Math.sign(self.x-foe.x);
  if (!dir || !foe.grounded || self.lineId==null || foe.lineId==null || !protectedRise(foe)) return null;
  const path=safePath(map,self,foe,dir);
  if (!path) return null;
  const [line]=path.lines;
  const [x,,z]=dir>0?line.end:line.start;
  const local=Math.hypot(x-self.x,z-self.z);
  const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  // A protected roll travels via the animation, even when vx is zero.
  const crossing=isStandupRolling(foe) && (foe.state.endsWith('_BACK')?-foe.facing:foe.facing)===dir;
  const funded=breakCounterThreat(foe)!=='command';
  const height=Math.abs(self.y-foe.y);
  if (height>350) return null;
  const goal=(funded ? 1170 : 650)+(crossing?190:0);
  if (gap>goal+300) return null;
  const base={map,line,dir,goal};
  const lift=path.reach<330 && down(foe) && upperExit(self,foe,map,line,dir);
  if (lift) return {...base,action:'climb',...lift};
  // Keep the high ground. Do not race a roll on a different level.
  if (height>=175 || (!crossing && isStandupRolling(foe) && gap>400)) return null;
  if (path.reach>=180 && gap<goal-100) {
    const space=Math.min(goal-gap,path.reach-145);
    if (space>=300 && local>=455 && clearRunway(self,map,dir,410)) return {...base,action:'sprint'};
    // On a short strip, use the join instead of jumping across a blind lip.
    if (local<180 || gap<410 || crossing) return {...base,action:'run',lines:path.lines};
    return null;
  }
  if (gap>=goal && down(foe) && clearRunway(self,map,dir,245)) return {...base,action:'feint'};
  // Keep the inward dash available for a reverse V when Raven can
  // roll away. A full vertical hop consumes the first half of that roll.
  if (self.professionId==='LK' && foe.professionId==='RF' && self.lineId===foe.lineId &&
      funded && local<=130 && gap>=885) return null;
  if (down(foe) && local<=130 && gap<goal && height<125 && flat(line) &&
      surfaceBelow(map,self.x,self.y+410,self.z,25)===line) return {...base,action:'hop'};
  return null;
}

// Reserve the braking distance as well as the jump. A protected fighter
// on another level can roll over our position without leaving their deck.
function offsetStep(self,foe,map) {
  const side=Math.sign(self.x-foe.x);
  if (!side || !foe.grounded || foe.lineId==null || self.lineId==null) return null;
  const path=safePath(map,self,foe,side);
  if (!path) return null;
  const [line]=path.lines;
  const height=Math.abs(self.y-foe.y);
  // The flat-deck controller may still be making room for a reverse V,
  // or waiting at a lip whose projected upper landing is too short.
  if (height<155 && self.lineId===foe.lineId && flat(line)) return null;
  const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  const crossing=isStandupRolling(foe) && (foe.state.endsWith('_BACK')?-foe.facing:foe.facing)===side;
  const threat=breakCounterThreat(foe);
  const goal=(threat==='command'?650:1170)+(crossing?190:0);
  const base={map,line,dir:side,goal};
  if (height>365 || gap<35) return null;
  const room=((side>0?line.end:line.start)[0]-self.x)*side;
  if (gap<goal-330 && room>=Math.max(525,goal-gap+135) && height>=175 && down(foe) &&
      clearRunway(self,map,side,430)) return {...base,action:'sprint'};

  // A paired low jump is safest with the return already supported.
  if (gap>=goal-60 && path.reach>=270 && clearRunway(self,map,side,255))
    return {...base,action:'switch'};
  if (gap>=goal+260 && !crossing && clearRunway(self,map,-side,255))
    return {...base,dir:-side,action:'switch'};

  // With no room to slide, walk the supported part of the lip. Do not
  // move closer to an opponent on the same level to create space.
  if (!down(foe) && (crossing || threat!=='command' || gap>goal)) return null;
  // Under a close wakeup, keep enough runway for LK to dash into
  // the landing. A half-finished feint can force another drop here.
  if (self.professionId==='LK' && foe.y-self.y>=175 && gap<155 && room<455) return null;
  if (path.reach>=155) return {...base,action:'pace',lines:path.lines};
  if (gap<goal+170 && (height<175 || threat!=='command')) return null;
  const back=retreatArc(map,self,-side);
  if (back?.reach>=155 && gap>260) return {...base,dir:-side,action:'pace',lines:back.lines};
  return null;
}

// After a long roll away the defender still has Awakening. Take two
// overlapping steps behind us and turn back above the chase. Reserve
// the first landing, second takeoff and room to brake on the way up.
function rollClimb(self,foe,map,start) {
  if (self.professionId!=='RF' || foe.professionId!=='GM' || self.buffControls?.jumpBlock ||
      !foe.grounded || self.lineId==null || self.lineId!==foe.lineId || !isStandupRolling(foe) ||
      breakCounterThreat(foe)!=='awakening' || Math.abs(self.z-foe.z)>25 ||
      Math.abs(self.x-foe.x)<1300) return null;
  const dir=Math.sign(self.x-foe.x);
  if ((foe.state.endsWith('_BACK')?-foe.facing:foe.facing)!==-dir) return null;
  const near=dir>0?'start':'end',far=dir>0?'end':'start';
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || isPortal(floor) || !clearRunway(self,map,dir,245)) return null;
  const at=(x,y)=>surfaceBelow(map,x,y+355,self.z,25);
  const lip=floor[far][0],step=at(lip,self.y);
  if (!flat(step) || isPortal(step) || step.start[1]-self.y<210 || step.start[1]-self.y>270) return null;
  const edge=step[near][0],distance=(edge-self.x)*dir;
  if (distance<570 || distance>1120 || (lip-edge)*dir<300 ||
      at(edge-50*dir,self.y)!==floor || at(edge+250*dir,self.y)!==step) return null;
  const upper=at(edge+435*dir,step.start[1]);
  if (!flat(upper) || isPortal(upper) || upper.start[1]-step.start[1]<220 ||
      upper.start[1]-step.start[1]>315) return null;
  const turn=upper[near][0]+20*dir;
  if ((turn-edge)*dir<240 || (turn-edge)*dir>400 ||
      (step[far][0]-turn)*dir<360 || (upper[far][0]-turn)*dir<380 ||
      at(turn+90*dir,step.start[1])!==upper || at(turn+360*dir,step.start[1])!==upper) return null;
  return {action:'rollClimb',start,map,dir,edge,turn,floor,step,upper};
}

function climbAfterRoll(plan,self,foe,map,tick,previous,exchange) {
  const {dir,start,step,edge,turn,floor,upper}=plan,age=tick-start,away=key(dir);
  if (map!==plan.map || age>110 || self.buffControls?.jumpBlock || !exchange?.paid ||
      exchange.groundFire || foe.skillId!=null || foe.state.includes('HYPER_MODE') ||
      (self.x-foe.x)*dir<635 || Math.abs(self.z-foe.z)>50) return null;
  if (self.grounded) {
    if (self.lineId===step.lineId && self.state==='RSI_DASH' && self.facing===dir) {
      if ((self.x-turn)*dir<0) return [away];
      plan.second=true;
      return [away,'UP'];
    }
    if (self.lineId!==floor.lineId || age>3) return null;
    if (age===1) return [];
    if (age===2) return [away];
    return self.state==='RSI_DASH' && self.facing===dir ? [away,'UP'] : null;
  }
  if (self.state!=='RSI_DASH_JUMP' || self.vx*dir<=0) return null;
  if (plan.second)
    return self.vy>0 && (upper[dir>0?'end':'start'][0]-self.x)*dir>220 ? [away] : null;
  // The engine updates the surface below us before touchdown.
  if (self.lastTouchLineId!==floor.lineId && self.lastTouchLineId!==step.lineId) return null;
  if (self.downForce && previous.includes('DOWN')) return [away,'UP'];
  const dive=(edge-self.x)*dir>310 && self.vy>0 && self.y-floor.start[1]>=65;
  return dive ? [away,'DOWN'] : [away];
}

// Reach the next protected stance through short rebounds. Release on
// the final tap so the old dash cannot steer the next approach.
function sprint(self,run,previous,age,gap,active) {
  const away=key(run.dir);
  if (self.grounded) {
    if (!active || self.lineId!==run.line.lineId || age>3) return null;
    if (age===1) return [];
    if (age===2) return [away];
    return self.state==='RSI_DASH' && self.facing===run.dir ? [away,'UP'] : null;
  }
  if (self.state!=='RSI_DASH_JUMP' || self.lastTouchLineId!==run.line.lineId) return null;
  const edge=run.dir>0?run.line.end:run.line.start;
  const clear=(edge[0]-self.x)*run.dir>385 && gap+125<run.goal;
  if (self.downForce && previous.includes('DOWN')) {
    if (active && !run.finish && clear && age<32) return [away,'UP'];
    run.finish=true;
    return [key(-run.dir),'UP'];
  }
  if (run.finish) return [];
  if (self.vy>0 && self.y-run.line.start[1]>=65 && !previous.includes('DOWN')) return [away,'DOWN'];
  return [away];
}

// When the defender drops at the wall without paying, backing up is
// impossible. Check both the small step overhead and a long second
// landing before crossing a loaded Raven. A lone step still leaves GM
// within reach of Awakening followed by a rising Z.
function wallClimb(self,foe,map,tick) {
  if (self.professionId!=='GM' || foe.professionId!=='RF' || !foe.invincible || !foe.grounded ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || foe.animationTime>=.5 || foe.superArmor ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.x-foe.x)>135 ||
      Math.abs(self.z-foe.z)>20 || !(foe.awakening?.orbs>0 || foe.mp>=100)) return null;
  const dir=Math.sign(foe.x-self.x);
  const line=map.lines.find(l=>l.lineId===self.lineId);
  const wall=dir>0?'start':'end', far=dir>0?'end':'start';
  if (!dir || !flat(line) || (dir>0?line.beforeLine:line.nextLine)!==-2 ||
      Math.abs(line[wall][0]-self.x)>=55) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,20);
  const step=at(125,310);
  if (!flat(step) || Math.abs(step.start[1]-self.y-240)>25 ||
      Math.abs(step[wall][0]-self.x)>20 || at(205,310)!==step) return null;
  const deck=at(590,505);
  if (!flat(deck) || Math.abs(deck.start[1]-step.start[1]-200)>25 ||
      (deck[wall][0]-step[far][0])*dir>245 ||
      ![530,950,1500,2150].every(d=>at(d,505)===deck)) return null;
  return {action:'vault',map,dir,line,step,deck,start:tick};
}

function climbKeys(self,foe,map,tick,r) {
  if (r.map!==map || tick-r.start>150 || self.state.startsWith('RSI_DAMAGE_') ||
      self.downForce || foe.superArmor || foe.skillId!=null || Math.abs(self.z-foe.z)>30) return null;
  const {dir,line,step,deck}=r;
  const h=key(dir);
  if (!foe.invincible && (self.y-foe.y<340 || (self.x-foe.x)*dir>1110)) return null;
  if (r.takeoff==null) {
    // lastTouchLineId can switch to the step during the rise.
    if (!self.grounded && (self.lastTouchLineId===line.lineId || self.lastTouchLineId===step.lineId)) return [];
    if (!self.grounded || self.lineId!==step.lineId) return null;
    r.takeoff=tick;
  }
  if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.y>=step.start[1]-5 ? [h] : null;
  if (self.lineId===step.lineId) {
    if (tick-r.takeoff>8) return null;
    if (self.state==='RSI_DASH') return self.facing===dir ? [h,'UP'] : null;
    return (tick-r.takeoff)%2 ? [h] : [];
  }
  // Carry the dash over the final rise. Brake on the long deck when
  // coming down from the top instead of taking a blind extra jump.
  if (self.state!=='RSI_DASH' || self.facing!==dir || r.crossed) return null;
  const far=dir>0?'end':'start';
  const room=(deck[far][0]-self.x)*dir;
  if (self.lineId===deck.lineId && room>=1500 && !r.rebound) r.rebound=true;
  else if (room>=1070 && r.rebound) {
    // A dash jump can touch a raised portal before dropping back to the
    // deck. Continue immediately only after actual contact with it.
    const top=map.lines.find(l=>l.lineId===self.lineId);
    if (!top || !(flat(top) || isPortal(top)) || Math.abs(top.start[1]-deck.start[1]-240)>25 ||
        Math.abs(top.end[1]-top.start[1])>8 || Math.abs(top.end[2]-top.start[2])>25 ||
        (deck[far][0]-top[far][0])*dir<500) return null;
    r.crossed=true;
  } else return null;
  return [h,'UP'];
}

// An opponent rolling underneath a short shelf can jump straight into
// LK's feet. Cross onto a higher deck while the roll is still protected.
// Verify support on both sides of the seam and room to run after landing.
function upperCrossing(self,foe,map,tick) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || !foe.grounded ||
      !protectedRise(foe) || foe.skillId!=null || !down(foe) || self.invincible ||
      Math.abs(self.z-foe.z)>25 || self.y-foe.y<215 || self.y-foe.y>265 ||
      Math.abs(self.x-foe.x)>520 || breakCounterThreat(foe)==='command') return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || isPortal(floor) || floor.end[0]-floor.start[0]>930) return null;
  const dir=Math.sign(foe.x-self.x);
  if (!dir) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
  const top=at(530,360),edge=dir>0?'end':'start';
  if (!flat(top) || isPortal(top) || top.start[1]-self.y<215 || top.start[1]-self.y>265 ||
      at(0,0)?.lineId!==foe.lineId || at(100,35)!==floor || at(460,360)!==top ||
      at(1250,360)!==top || at(1900,360)!==top ||
      (floor[edge][0]-top[dir>0?'start':'end'][0])*dir<130) return null;
  return {dir,action:'cross',line:floor,top,map,start:tick};
}

function crossKeys(self,foe,map,tick,r,previous) {
  const age=tick-r.start,k=key(r.dir);
  if (r.map!==map || age>153 || self.state.startsWith('RSI_DAMAGE_') ||
      foe.skillId!=null || Math.abs(self.z-foe.z)>30) return null;
  if (age<=2) return self.grounded && self.lineId===r.line.lineId ? (age===1?[]:[k]) : null;
  if (age===3) return self.grounded && self.lineId===r.line.lineId &&
    self.state==='RSI_DASH' && self.facing===r.dir ? [k,'UP'] : null;
  if (!self.grounded && !r.landed) return self.state==='RSI_DASH_JUMP' && !self.downForce ? [k] : null;
  const lead=(self.x-foe.x)*r.dir,room=(r.top[r.dir>0?'end':'start'][0]-self.x)*r.dir;
  if ((self.grounded?self.lineId:self.lastTouchLineId)!==r.top.lineId) return null;
  if (!r.landed && !isStandupRolling(foe) && foe.mp<foe.manaBreak?.minimumCharge) r.walk=true;
  if (r.walk) return self.grounded && self.state==='RSI_DASH' && room>=550 && lead<1000 && age<=90 ? [k] : null;
  r.landed=true;
  // Continue through the rebound even if the simulation never emits
  // a standing sample. Stop ahead of the lip, or after a full lane
  // of separation unless the pursuer is still falling below it.
  if (self.downForce && previous.includes('DOWN')) {
    if (room>620 && age<125 && (lead<1800 || !foe.grounded && foe.y<self.y-370)) return [k,'UP'];
    r.brake=true;
    return ['UP'];
  }
  if (r.brake) return self.grounded ? null : [];
  if (self.grounded) {
    if (lead>=1800 || room<550 || self.state!=='RSI_DASH' || self.facing!==r.dir) return null;
    return [k,'UP'];
  }
  if (self.state!=='RSI_DASH_JUMP') return null;
  return !self.downForce && self.vy>0 && self.y-r.top.start[1]>=65 ? [k,'DOWN'] : [k];
}

// An ordinary knockdown on a joined ramp can leave RF within reach
// while the defender is still frozen by his Awakening. Follow connected
// ground past the short seams of a bend before contesting the stand-up.
function curveExit(self,foe,map,tick) {
  if (self.professionId!=='RF' || foe.professionId!=='LK' || !down(foe) ||
      !foe.grounded || !foe.invincible || self.lineId===foe.lineId ||
      self.y-foe.y<8 || self.y-foe.y>80 || Math.abs(self.z-foe.z)>25 ||
      !(self.awakening?.remaining>0) || !(foe.worldStop>=.3)) return null;
  const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (gap<120 || gap>230 || self.facing!==dir) return null;
  const line=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(line) || joinedFloor(map,line,-dir)?.lineId!==foe.lineId) return null;
  const path=safePath(map,self,foe,dir,.45);
  if (!path || path.reach<2100) return null;
  return {map,dir,start:tick,lines:path.lines,action:'curve'};
}

function runCurve(self,foe,map,tick,r,previous) {
  const age=tick-r.start,k=key(r.dir);
  if (r.map!==map || age>100 || (self.x-foe.x)*r.dir<=0 || foe.skillId!=null ||
      !foe.invincible || ![...r.lines].some(l=>l.lineId===(self.lineId??self.lastTouchLineId))) return null;
  if (self.downForce && previous.includes('DOWN')) return [k,'UP'];
  if (age===1) return [];
  if (self.grounded && self.state==='RSI_DASH' && !previous.includes('UP')) return [k,'UP'];
  if (!self.grounded) {
    if (self.state!=='RSI_DASH_JUMP') return null;
    if (self.vy>0 && self.vy<2300 && !self.downForce) return [k,'DOWN'];
  }
  return [k];
}


// Waiting at the wall lets a forward roll finish within the range
// of Awakening into Z. Cross the low step, then turn back onto the
// deck above the wall. Require room for both landings before moving.
function climbPaidCorner(self,foe,map,tick) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || !down(foe) ||
      !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !foe.awakening?.orbs || foe.awakening.remaining>0 || self.superArmor || self.invincible ||
      Math.abs(self.z-foe.z)>25 || Math.abs(self.y-foe.y)>20) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (!dir || gap<520 || gap>970 || self.facing!==-dir || foe.animationTime>.8) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const wall=dir>0?'start':'end',inside=dir>0?'end':'start';
  if (!flat(floor) || Math.abs(self.x-floor[wall][0])>130) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
  const step=at(560,300),deck=at(280,510);
  if (!flat(step) || !flat(deck) || isPortal(step) || isPortal(deck) ||
      Math.abs(step.start[1]-self.y-240)>15 || Math.abs(deck.start[1]-step.start[1]-240)>15 ||
      at(480,300)!==step || at(655,300)!==step || at(185,510)!==deck || at(380,510)!==deck ||
      Math.abs(deck[inside][0]-step[wall][0])>45) return null;
  return {action:'corner',dir,wall,inside,map,floor,step,deck,start:tick};
}

function cornerKeys(self,foe,map,tick,r,previous) {
  const {dir,step,deck}=r;
  if (map!==r.map || tick-r.start>78 || !protectedRise(foe) || foe.skillId!=null ||
      foe.superArmor || self.state.startsWith('RSI_DAMAGE_')) return null;
  const inward=key(dir),outward=key(-dir);
  if (r.turn==null) {
    if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [inward] : null;
    if (self.lineId===r.floor.lineId) {
      if (tick-r.start>14) return null;
      if (self.state==='RSI_WALK' && previous.includes(inward)) return [];
      if (self.state==='RSI_DASH' && self.vx*dir>650 &&
          (step[r.wall][0]-self.x)*dir<=360 && !previous.includes('UP')) return [inward,'UP'];
      return [inward];
    }
    if (self.lineId!==step.lineId) return null;
    r.turn=tick;
  }
  if (self.grounded) {
    if (self.lineId!==step.lineId || tick-r.turn>10) return null;
    if (self.state==='RSI_WALK' && self.facing===-dir && tick-r.turn>=4 && !previous.includes('UP'))
      return [outward,'UP'];
    return [outward];
  }
  if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return null;
  return (deck[r.inside][0]-self.x)*dir>=40 ? null : [outward];
}

// Both decks cover the same narrow span. A normal retreat here can
// clear the edge. Leave room to roll through a pursuer dropping down.
function underStep(self,foe,map,tick) {
  if (self.professionId!=='LK' || foe.professionId!=='LK' || !foe.grounded ||
      !(down(foe) || isStandupRolling(foe)) || Math.abs(foe.y-self.y-240)>=15 ||
      Math.abs(self.z-foe.z)>=25) return null;
  const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const shelf=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor) || !flat(shelf) || gap<(foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING'?65:190) || gap>=640 ||
      Math.abs(floor.start[0]-shelf.start[0])>10 || Math.abs(floor.end[0]-shelf.end[0])>10 ||
      Math.abs(floor.start[2]-shelf.start[2])>25 || Math.abs(floor.end[2]-shelf.end[2])>25 ||
      ((dir>0?floor.end:floor.start)[0]-self.x)*dir<=210 ||
      ((dir>0?floor.start:floor.end)[0]-self.x)*-dir<180) return null;
  if (isStandupRolling(foe) && (foe.state.endsWith('_BACK')?-foe.facing:foe.facing)===dir) return null;
  const base={x:self.x,action:'under',map,dir,floor,shelf,start:tick};
  const lane=(self.x-(dir>0?floor.start:floor.end)[0])*dir;
  if (lane<465 || gap<190) {
    if (self.superArmor && gap>=190) {
      const end=dir>0?shelf.start:shelf.end;
      const bound=dir>0?map.bounds?.min:map.bounds?.max;
      if (foe.state==='RSI_DAMAGE_DOWN_BACK' && Math.abs(foe.x-end[0])<20 &&
          Math.abs(bound?.[0]-end[0])<=1) return {...base,action:'patrol',lane,wall:true};
      return null;
    }
    return {...base,action:'patrol',lane,close:gap<190};
  }
  return base;
}

function underWalk(plan,self,foe,map,tick,held,exchange) {
  const {dir,floor,shelf,x,start}=plan;
  if (plan.wall && plan.takeoff!=null && tick-plan.takeoff<=35 && map===plan.map &&
      !self.grounded && !held.length && foe.grounded && foe.lineId===shelf.lineId && !foe.superArmor &&
      foe.skillId==null && exchange?.paid && !exchange.groundFire && self.superArmor &&
      self.state==='RSI_JUMP_UP' && (self.x-foe.x)*dir>0 && Math.abs(self.z-foe.z)<25) {
    const gap=(self.x-foe.x)*dir;
    if (!foe.invincible && gap<=210 && Math.abs(foe.y-self.y)<120) return [key(-dir),'Z'];
    return [key(-dir)];
  }
  if (map!==plan.map || held.length || !foe.grounded || foe.lineId!==shelf.lineId ||
      !self.grounded || self.lineId!==floor.lineId || foe.superArmor || foe.skillId!=null ||
      (self.x-foe.x)*dir<55 || !exchange?.paid || exchange.groundFire ||
      Math.abs(self.z-foe.z)>30 || !idle(self.state) && self.state!=='RSI_WALK') return null;
  const age=tick-start;
  const edge=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
  const step=(self.x-x)*dir;
  if (age>=(plan.close && self.superArmor?90:85)) return null;
  if (plan.wall && self.superArmor && idle(foe.state) && foe.forceInvincible>0 && knightArmorRemaining(self)>.50 &&
      foe.forceInvincible<((self.x-foe.x)*dir<280 ? .07 : .23) &&
      (self.x-foe.x)*dir<410) {
    plan.takeoff=tick;
    return [key(-dir),'UP'];
  }
  const phase=age%30;
  const target=plan.close || plan.wall ? 0 : Math.max(0,475-plan.lane);
  if (phase<15 && edge>95 && step<target+138 && (plan.close && self.superArmor || down(foe) || (self.x-foe.x)*dir>240)) return [key(dir)];
  if (phase<15) return [];
  if (self.facing===dir || step>target+6) return [key(-dir)];
  return [];
}

function underKeys(plan,self,foe,map,tick,previous,held,exchange) {
  const {dir,floor,shelf,x,start}=plan;
  if (map!==plan.map || held.length || !foe.grounded || foe.lineId!==shelf.lineId ||
      (self.grounded?self.lineId:self.lastTouchLineId)!==floor.lineId || foe.superArmor ||
      foe.skillId!=null || (self.x-foe.x)*dir<145 || !exchange?.paid || exchange.groundFire ||
      Math.abs(self.z-foe.z)>30) return null;
  const age=tick-start;
  if (age<=16) return pairedHopKeys(plan,self,age,previous);
  if (!self.grounded || age>51 || !/^(RSI_(WALK|WAIT|DASH|DASH_END)|ESSI_SWORD_WAIT)$/.test(self.state)) return null;
  // The first landing can consume the second direction tap. When that
  // happens, a quick reversal would dash toward the wall. Walk out
  // briefly and let the double-tap window expire before turning.
  const outward=key(dir),toward=key(-dir);
  if (plan.earlyDash) {
    if (age<=20) return [outward];
    if (age<36) return [];
  } else {
    if (age<=21) return [toward];
    if (age<30) return [];
    if (age<=41 && (self.x-x)*dir<115 && (self.x-foe.x)*dir>=270) return [outward];
  }
  if ((self.x-x)*dir<3 && self.facing===-dir) return null;
  return [toward];
}

function createWakeupRoutes() {
  let plan,rest,last;
  function reset() {plan=rest=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (last+1!==tick) reset();
    last=tick;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.canNotJumpTime>0 || held.some(k=>!['UP','DOWN','RIGHT','LEFT'].includes(k))) return reset();
    if (!plan && !exchange?.groundFire && !previous.length && !held.length && waiting(self) && !self.downForce) {
      plan=upperCrossing(self,foe,map,tick);
      if (plan) {rest=null;return [key(plan.dir)];}
    }
    if (plan?.action==='cross') return crossKeys(self,foe,map,tick,plan,previous) ?? reset();
    if (!plan && !exchange?.paid && !previous.length && !held.length && waiting(self) && !self.downForce) {
      plan=curveExit(self,foe,map,tick);
      if (plan) {rest=null;return [key(plan.dir)];}
      plan=wallClimb(self,foe,map,tick);
      if (plan) {rest=null;return ['UP'];}
    }
    if (plan?.action==='curve') return runCurve(self,foe,map,tick,plan,previous) ?? reset();
    if (plan?.action==='vault') return climbKeys(self,foe,map,tick,plan) ?? reset();
    const active=exchange?.paid && exchange.protected && !exchange.groundFire && !foe.superArmor &&
      foe.skillId==null && protectedRise(foe);

    // A paid roll can leave the knight one step above GM at the wall.
    // Iron Body plus Awakening can cover the middle ledge. Use a
    // lower runway only when it supports the entire recovery platform.
    if (!plan && active && waiting(self) && !held.length && !previous.length &&
        self.professionId==='GM' && foe.professionId==='LK' && !self.downForce &&
        !self.buffControls?.jumpBlock && down(foe) && foe.grounded &&
        foe.mp>=50 && !(foe.cooldowns?.[21218]>0) && foe.loadout?.some(s=>s?.skillId===21218) &&
        breakCounterThreat(foe)==='awakening' && Math.abs(self.z-foe.z)<25 &&
        foe.y-self.y>=170 && foe.y-self.y<=280) {
      const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
      const step=map.lines.find(l=>l.lineId===self.lineId);
      const top=map.lines.find(l=>l.lineId===foe.lineId);
      const floor=surfaceBelow(map,self.x,self.y-20,self.z,25);
      const flag=step?.nativeFields?.CAN_DOWN ?? step?.CAN_DOWN;
      const supported=x=>surfaceBelow(map,x,self.y-20,self.z,25)===floor;
      if (dir && ![false,0,'FALSE'].includes(flag?.symbol ?? flag?.$symbol ?? flag) && gap>=220 && gap<470 && flat(step) && flat(top) && flat(floor) &&
          !isPortal(step) && !isPortal(top) && !isPortal(floor) && (dir>0?top.beforeLine:top.nextLine)===-2 &&
          Math.abs((dir>0?top.start:top.end)[0]-foe.x)<35 &&
          ((dir>0?step.end:step.start)[0]-self.x)*dir<190 &&
          self.y-floor.start[1]>=175 && self.y-floor.start[1]<=280 &&
          supported(top.start[0]) && supported(top.end[0]) && supported(foe.x) &&
          supported(self.x+dir*300) && supported(self.x+dir*1450)) {
        plan={action:'underRoll',map,dir,start:tick,line:floor,goal:1170,target:foe.id};
        rest=null;
        return ['DOWN'];
      }
    }
    if (plan?.action==='underRoll') {
      const {dir,line}=plan;
      if (map!==plan.map || plan.target!==foe.id || self.state.startsWith('RSI_DAMAGE_') ||
          !exchange?.paid || exchange.groundFire || foe.skillId!=null ||
          foe.superArmor || tick-plan.start>175 || Math.abs(self.z-foe.z)>30) return reset();
      if (plan.landed==null) {
        if (!self.grounded) return active && self.state==='RSI_JUMP_DOWN' ? [key(dir)] : reset();
        if (self.lineId!==line.lineId || !active || !clearRunway(self,map,dir,1050)) return reset();
        plan.landed=tick;
        return [key(dir)];
      }
      const gap=(self.x-foe.x)*dir;
      if (!plan.clear) {
        const move=sprint(self,plan,previous,tick-plan.landed,gap,active);
        if (move) return move;
        plan.clear=true;
      }
      // The pursuer may jump to a high crossing and drop through it.
      // Intercept only the committed fall into this lane.
      const height=foe.y-self.y;
      if ((self.grounded && self.lineId!==line.lineId) || (!active && height<180) ||
          self.buffControls?.jumpBlock) return reset();
      if (plan.lift) {
        reset();
        return self.state==='RSI_JUMP_UP' && self.facing===-dir && !foe.invincible &&
          !foe.forceInvincible && foe.state==='RSI_JUMP_DOWN' ? ['Z'] : null;
      }
      if (self.grounded && self.lineId===line.lineId && self.state==='RSI_WALK' &&
          self.facing===-dir && self.vx*dir< -200 && !foe.grounded && foe.state==='RSI_JUMP_DOWN' &&
          foe.vy< -650 && !foe.invincible && !foe.forceInvincible &&
          height>=475 && height<=540 && Math.abs(gap)<85 &&
          Math.abs(self.vx-foe.vx)<200 && surfaceBelow(map,foe.x,foe.y-5,foe.z,25)===line) {
        plan.lift=true;
        return [key(-dir),'UP'];
      }
      return null;
    }

    // A high turn back toward a falling knight crosses the range of
    // Awakening before GM can slash. Land on the lip behind the turn
    // and leave the ground response free for the knight's next jump.
    if (!plan && exchange?.paid && !exchange.groundFire && self.professionId==='GM' &&
        foe.professionId==='LK' && self.state==='RSI_DASH_JUMP' && !self.grounded &&
        !self.downForce && self.vy>0 && !previous.includes('DOWN') &&
        foe.state==='RSI_DASH_JUMP' && !foe.grounded && !foe.downForce &&
        foe.vy< -1000 && !foe.superArmor && !foe.invincible && !foe.forceInvincible &&
        breakCounterThreat(foe)==='awakening' && Math.abs(self.z-foe.z)<25 &&
        self.lastTouchLineId!=null && foe.lastTouchLineId!=null &&
        self.lastTouchLineId!==foe.lastTouchLineId && self.y-foe.y>=140) {
      const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
      const shelf=surfaceBelow(map,self.x,self.y,self.z,25);
      const floor=surfaceBelow(map,foe.x,foe.y,foe.z,25);
      if (dir && self.facing===dir && self.vx*dir>400 && foe.vx*dir< -950 &&
          gap>=280 && gap<=535 && flat(shelf) && flat(floor) && !isPortal(shelf) && !isPortal(floor) &&
          shelf.lineId===self.lastTouchLineId && floor.lineId===foe.lastTouchLineId &&
          shelf.start[1]-floor.start[1]>=175 && shelf.start[1]-floor.start[1]<=275 &&
          self.y-shelf.start[1]>=100 && self.y-shelf.start[1]<=230 &&
          ((dir>0?shelf.end:shelf.start)[0]-self.x)*dir<=160 &&
          surfaceBelow(map,self.x+dir*35,self.y,self.z,25)===shelf &&
          surfaceBelow(map,self.x-dir*160,self.y,self.z,25)===shelf &&
          surfaceBelow(map,self.x,shelf.start[1]-10,self.z,25)===floor) {
        plan={action:'brakeAbove',map,dir,start:tick,target:foe.id,shelf};
        rest=null;
        return [key(-dir),'DOWN'];
      }
    }
    if (plan?.action==='brakeAbove') {
      const {dir,shelf}=plan;
      if (map!==plan.map || foe.id!==plan.target || !exchange?.paid || exchange.groundFire ||
          tick-plan.start>20 || foe.skillId!=null || foe.superArmor) return reset();
      if (self.grounded) {
        const gap=(foe.x-self.x)*dir;
        if (self.lineId!==shelf.lineId || gap<150 || gap>500 ||
            !['RSI_JUMP_LANDING','RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) ||
            ((dir>0?shelf.end:shelf.start)[0]-self.x)*dir<60) return reset();
        return [key(dir)];
      }
      if (!self.downForce ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state) ||
          surfaceBelow(map,self.x,self.y+15,self.z,25)!==shelf) return reset();
      return [key(-dir)];
    }

    // A grounded wait can still carry downForce from the last flea.
    // Only an airborne dive needs a fresh Up to cancel its landing.
    if (!plan && active && !previous.length && !held.length && waiting(self)) {
      plan=rollClimb(self,foe,map,tick);
      if (plan) {rest=null;return [key(plan.dir)];}
    }
    if (plan?.action==='rollClimb')
      return climbAfterRoll(plan,self,foe,map,tick,previous,exchange) ?? reset();
    // A paid break over the lip leaves no runway behind the first tap.
    // Check the path ahead on the upper deck and turn only once clear.
    if (!plan && active && self.professionId==='RF' && foe.professionId==='LK' &&
        waiting(self) && !previous.length && !held.length && !self.downForce &&
        down(foe) && Math.abs(foe.z-self.z)<25 && Math.abs(foe.x-self.x)<=110) {
      const dir=Math.sign(self.x-foe.x),line=map.lines.find(l=>l.lineId===self.lineId);
      const lower=map.lines.find(l=>l.lineId===(foe.grounded?foe.lineId:foe.lastTouchLineId));
      const goal=950;
      if (dir && flat(line) && flat(lower) && !isPortal(line) && !isPortal(lower) &&
          self.y-lower.start[1]>=175 && self.y-lower.start[1]<=350 &&
          (foe.x-(dir>0?line.start:line.end)[0])*dir<=0 &&
          ((dir>0?line.end:line.start)[0]-self.x)*dir>goal+300 &&
          surfaceBelow(map,foe.x,self.y-30,foe.z,25)===lower) {
        plan={action:'upper',map,line,lower,dir,goal,start:tick};
        rest=null;
      }
    }
    if (plan?.action==='upper') {
      const {dir,line,lower,start,goal}=plan,age=tick-start;
      if (self.buffControls?.jumpBlock || plan.map!==map || age>=128 || held.some(k=>k!=='LEFT' && k!=='RIGHT') ||
          (self.grounded?self.lineId:self.lastTouchLineId)!==line.lineId ||
          (foe.grounded?foe.lineId:foe.lastTouchLineId)!==lower.lineId ||
          !active && !(self.downForce && previous.includes('DOWN'))) return reset();
      // Meet a rising fighter on foot. Retain room to brake before the
      // drop and leave the next jump available for the actual approach.
      if (!down(foe) && self.grounded && (plan.walk || age%8===0)) {
        plan.walk=true;
        const gap=(self.x-foe.x)*dir;
        if (gap<goal-120) plan.back=true;
        if (gap>goal-10) plan.back=false;
        return [key(plan.back?dir:-dir)];
      }
      if (age%8===0) {
        const gap=(self.x-foe.x)*dir;
        if (gap>=goal) plan.reverse=true;
        if (gap<=goal-150) plan.reverse=false;
        const step=plan.reverse?-dir:dir;
        if (!self.grounded || ![0,95,190,310].every(d=>
            surfaceBelow(map,self.x+d*step,self.y+180,self.z,25)===line)) return reset();
      }
      return pairedHopKeys(plan,self,(plan.reverse?8:0)+age%8,previous) ?? reset();
    }
    if (!plan && active && waiting(self) && !previous.length && !held.length) {
      plan=underStep(self,foe,map,tick);
      if (plan) rest=null;
    }
    if (plan?.action==='patrol') return underWalk(plan,self,foe,map,tick,held,exchange) ?? reset();
    if (plan?.action==='under') return underKeys(plan,self,foe,map,tick,previous,held,exchange) ?? reset();
    // The other Raven can cast straight down from the short shelf.
    // Take it while he is still rising and carry the dash across the
    // longer inner deck, leaving room for the next landing.
    if (!plan && active && self.professionId==='RF' && foe.professionId==='RF' &&
        waiting(self) && !previous.length && !held.length && !self.downForce &&
        foe.grounded && down(foe) && foe.mp>=self.mp+50 && foe.mp>=160 &&
        Math.abs(foe.y-self.y-240)<15 && Math.abs(self.z-foe.z)<25) {
      const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const step=map.lines.find(l=>l.lineId===foe.lineId);
      const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
      const top=at(920,530);
      if (gap>=65 && gap<=200 && flat(floor) && flat(step) && flat(top) &&
          Math.abs(top.start[1]-self.y-480)<15 &&
          (self.x-(dir>0?floor.start:floor.end)[0])*dir<215 && at(0,300)===step &&
          at(400,300)===step && at(650,530)===top && at(1650,530)===top &&
          !isPortal(step) && !isPortal(top)) {
        plan={action:'mirrorClimb',map,dir,start:tick,step,top};
        rest=null;
        return ['UP'];
      }
    }
    if (plan?.action==='mirrorClimb') {
      const age=tick-plan.start;
      if (plan.map!==map || age>=132 || foe.skillId!=null || self.state.startsWith('RSI_DAMAGE_') ||
          self.downForce ||
          foe.superArmor || exchange?.groundFire || Math.abs(self.z-foe.z)>25) return reset();
      const k=key(plan.dir);
      if (!self.grounded) {
        if (self.state==='RSI_DASH_JUMP') return [k];
        return self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN' ? [k] : reset();
      }
      if (self.lineId===plan.top.lineId && self.facing===plan.dir && !plan.crossed &&
          (self.x-foe.x)*plan.dir<1020 && self.state==='RSI_DASH' &&
          ((plan.dir>0?plan.top.end:plan.top.start)[0]-self.x)*plan.dir>=1000) {
        plan.crossed=true;
        return [k,'UP'];
      }
      if (self.lineId!==plan.step.lineId) return reset();
      plan.landed??=tick;
      if (tick-plan.landed>=15) return reset();
      return self.state==='RSI_DASH' ? [k,'UP'] : (tick-plan.landed)%2 ? [k] : [];
    }
    // The knight broke into a much higher platform. Cross underneath
    // before he can drop through the lip. Recheck that both landing
    // points and the projected braking distance stay on clear ground.
    if (!plan && active && self.professionId==='RF' && foe.professionId==='LK' &&
        waiting(self) && !held.length && !previous.length && !self.downForce &&
        foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' && foe.grounded && foe.mp>=100 &&
        foe.y-self.y>=640 && foe.y-self.y<=800 && Math.abs(self.z-foe.z)<25) {
      const dir=Math.sign(foe.x-self.x),gap=Math.abs(self.x-foe.x);
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const top=map.lines.find(l=>l.lineId===foe.lineId);
      if (gap>=180 && gap<=420 && flat(floor) && flat(top) &&
          (self.x-(dir>0?floor.start:floor.end)[0])*dir<725 &&
          surfaceBelow(map,foe.x,self.y+100,self.z,25)===floor &&
          surfaceBelow(map,foe.x+dir*1470,self.y+300,self.z,25)===floor &&
          clearRunway(self,map,dir,gap+1450)) {
        plan={action:'highCrossing',map,dir,start:tick,floor,top,reach:foe.awakening?.orbs?560:275};
        rest=null;
        return [key(dir)];
      }
    }
    if (plan?.action==='highCrossing') {
      const age=tick-plan.start;
      const chasing=foe.awakening?.orbs && ['RSI_DASH','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state);
      // A runner following the lower lane from the deck above can drop
      // onto a reversal. Extend only while there is a real pursuit.
      const pursuit=chasing && foe.facing===plan.dir && foe.vx*plan.dir>350;
      const dropping=!foe.grounded && foe.lineId===plan.top.lineId && foe.vy<=0 &&
        ['RSI_JUMP_DOWN','RSI_DASH_JUMP','RSI_JUMP_COMBO_Z'].includes(foe.state) &&
        surfaceBelow(map,foe.x,foe.y-5,foe.z,25)===plan.floor;
      if (map!==plan.map || foe.skillId!=null || foe.superArmor || exchange?.groundFire ||
          foe.y-self.y<(dropping?160:550) || Math.abs(self.z-foe.z)>35 ||
          (age%8===0 && !dropping && (age>=128 ? !pursuit : !active && !chasing)) ||
          (self.lineId??self.lastTouchLineId)!==plan.floor.lineId ||
          !dropping && (!foe.grounded || foe.lineId!==plan.top.lineId)) return reset();
      // Turn on a fresh landing. Always send UP after DOWN so the
      // last falling input does not turn into a long landing recovery.
      if (age%8===0) {
        const lead=(self.x-foe.x)*plan.dir;
        if (lead>=plan.reach) plan.reverse=true;
        if (lead<plan.reach-260) plan.reverse=false;
        // Keep the feint after a break, then leave before the knight
        // can reach the landing with an awakening or a descending slash.
        const rising=foe.state.startsWith('RSI_DAMAGE_STANDUP_') && foe.awakening?.orbs;
        if (lead>0 && (dropping || chasing || (rising && lead<380))) plan.reverse=false;
        else if (!active && Math.abs(lead)<400) plan.reverse=true;
        if (!clearRunway(self,map,plan.reverse?-plan.dir:plan.dir,285)) return reset();
      }
      return pairedHopKeys(plan,self,(plan.reverse?8:0)+age%8,previous) ?? reset();
    }
    // A break can leave both fighters on a ramp just above the flat.
    // Measure the slope along the actual deck, including depth. Follow
    // the connected ground only until the next descent starts.
    if (!plan && active && self.professionId==='RF' && foe.professionId==='LK' &&
        waiting(self) && !held.length && !previous.length && !self.downForce &&
        down(foe) && foe.grounded && self.lineId===foe.lineId && foe.mp>=100 &&
        Math.hypot(self.x-foe.x,self.z-foe.z)<185 && self.y<foe.y) {
      const dir=Math.sign(self.x-foe.x);
      const path=safePath(map,self,foe,dir,.45);
      if (path && path.reach>=1250) {
        const [ramp,level,descent]=path.lines;
        if (level && descent && Math.abs(level.start[1]-level.end[1])<8 &&
            (ramp.start[1]-ramp.end[1])*dir>65 && (descent.start[1]-descent.end[1])*dir>65 &&
            Math.hypot(level.end[0]-level.start[0],level.end[2]-level.start[2])>=300) {
          plan={action:'slope',map,dir,start:tick,ramp,level};
          rest=null;
          return [key(dir)];
        }
      }
    }
    if (plan?.action==='slope') {
      const age=tick-plan.start;
      if (!active || map!==plan.map || age>42 || !self.grounded ||
          (self.lineId!==plan.level.lineId && self.lineId!==plan.ramp.lineId)) return reset();
      return age===1?[]:[key(plan.dir)];
    }

    // Stay on the lower route while an awakened reversal can cover
    // the lip above us. Keep collecting distance on connected ramps.
    if (!plan && active && down(foe) && foe.grounded && waiting(self) &&
        !self.superArmor && !self.invincible && !self.forceInvincible &&
        !held.length && !previous.length && !self.downForce &&
        foe.professionId==='LK' && breakCounterThreat(foe)==='awakening' &&
        Math.abs(foe.y-self.y-240)<15 && Math.abs(self.z-foe.z)<25) {
      const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
      const shelf=map.lines.find(l=>l.lineId===foe.lineId);
      const path=dir && gap<820 && flat(shelf) && safePath(map,self,foe,dir);
      const floor=path && [...path.lines][0];
      const lip=path && (shelf[dir>0?'end':'start'][0]-self.x)*dir;
      if (path && flat(floor) && path.reach>=760 && Math.abs(floor.start[2]-shelf.start[2])<25 &&
          lip<=320 && (lip>=0 || gap>=615)) {
        rest=null;
        plan={action:'lower',start:tick,dir,map,target:foe.id,shelf:foe.lineId,
          lines:path.lines,goal:1160};
        return [key(dir)];
      }
    }
    if (plan?.action==='lower') {
      const {dir,start,shelf,lines,goal}=plan,gap=(self.x-foe.x)*dir;
      const path=safePath(map,self,foe,dir);
      if (foe.id!==plan.target || map!==plan.map || !active || !self.grounded || !foe.grounded ||
          foe.lineId!==shelf || ![...lines].some(l=>l.lineId===self.lineId) ||
          !path || path.reach<=165 || tick-start>=62 || gap>goal || gap<=0 ||
          !['RSI_DASH','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state)) return reset();
      return tick===start+1?[]:[key(dir)];
    }

    if (!plan && active && waiting(self) && !held.length && !previous.length) {
      plan=climbPaidCorner(self,foe,map,tick);
      if (plan) rest=null;
    }
    if (plan?.action==='corner') return cornerKeys(self,foe,map,tick,plan,previous) ?? reset();
    // Both centers can stay pinned to a wall after a break. A dash
    // only pushes against the fallen body. Drop to a supported lower
    // deck, then run out from under the wake-up attack.
    if (!plan && active && !held.length && !previous.length && waiting(self) &&
        down(foe) && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
        Math.abs(self.x-foe.x)<2 && Math.abs(self.z-foe.z)<5) {
      const line=map.lines.find(l=>l.lineId===self.lineId);
      const dir=line?.nextLine===-2 ? -1 : line?.beforeLine===-2 ? 1 : 0;
      const below=dir && surfaceBelow(map,self.x,self.y-20,self.z,25);
      const flag=line?.nativeFields?.CAN_DOWN;
      if (dir && ![0,false,'FALSE'].includes(flag?.symbol ?? flag?.$symbol ?? flag) &&
          flat(line) && !isPortal(line) && flat(below) && !isPortal(below) &&
          Math.abs((dir<0?line.end:line.start)[0]-self.x)<4 &&
          self.y-below.start[1]>=180 && self.y-below.start[1]<=285 &&
          surfaceBelow(map,self.x+dir*385,self.y-20,self.z,25)===below) {
        plan={action:'wallExit',start:tick,map,dir,line,below,target:foe.id};
        rest=null;
        return ['DOWN'];
      }
    }
    if (plan?.action==='wallExit') {
      const {dir,line,start,below}=plan;
      if (!active || map!==plan.map || plan.target!==foe.id || !foe.grounded ||
          foe.lineId!==line.lineId || tick-start>=65 || self.state.startsWith('RSI_DAMAGE_'))
        return reset();
      if (!self.grounded) return [key(dir)];
      if (self.lineId!==below.lineId) return reset();
      const edge=(dir>0?below.end:below.start)[0];
      const base=surfaceBelow(map,edge+dir*255,self.y-20,self.z,25);
      // A dash can slide past the lip. Reserve its full stopping
      // distance unless another platform supports the runout.
      const drop=flat(base) && !isPortal(base) && self.y-base.start[1]>=160 && self.y-base.start[1]<=280 &&
        base===surfaceBelow(map,edge+dir*20,self.y-20,self.z,25);
      if ((edge-self.x)*dir<(drop?130:325)) {
        reset();return [];
      }
      return [key(dir)];
    }
    // A previous fast fall may still be marked after landing. Use
    // the current deck to measure room for a new outward dash.
    if (!plan && active && waiting(self) && !previous.length && !held.length &&
        foe.grounded && foe.lineId!=null && self.lineId!==foe.lineId &&
        !self.superArmor && !self.invincible && !self.buffControls?.jumpBlock &&
        Math.abs(self.z-foe.z)<35 && self.downForce && self.y-foe.y>=165 &&
        self.y-foe.y<=510 && breakCounterThreat(foe)!=='command') {
      const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
      const path=dir && gap<1360 && safePath(map,self,foe,dir);
      const line=path && [...path.lines][0];
      if (path && flat(line) && !isPortal(line) && (gap<710 || gap>1110) && path.reach>=525 &&
          clearRunway(self,map,dir,450)) {
        if (rest?.map!==map || rest.floor!==self.lineId) rest={map,floor:self.lineId,start:tick};
        if (tick-rest.start>=10) {
          // Retreat at close range and reverse a pair of low hops once clear.
          plan={action:gap<710?'sprint':'switch',start:tick,map,dir,side:dir,line,goal:1170};
          rest=null;
          return [key(dir)];
        }
        return null;
      }
    }
    if (!plan) {
      // After a flea lands, downForce can outlive the Down key. On the
      // same floor a fresh retreat needs no drop through the platform.
      if (!active || !waiting(self) || held.length || previous.length ||
          self.downForce && self.lineId!==foe.lineId) return reset();
      if (rest?.map!==map || rest.floor!==self.lineId) rest={map,floor:self.lineId,start:tick};
      if (tick-rest.start<15) return null;
      const run=select(self,foe,map) ?? (tick-rest.start>=21 ? offsetStep(self,foe,map) : null);
      if (!run) return null;
      plan={...run,x:self.x,z:self.z,side:Math.sign(self.x-foe.x),start:tick};
      rest=null;
      return run.action==='climb'||run.action==='hop' ? ['UP'] : [key(run.dir)];
    }
    const r=plan,age=tick-r.start;
    if (r.map!==map || age>55 || self.state.startsWith('RSI_DAMAGE_')) return reset();
    const sameSide=(self.x-foe.x)*(r.side??r.dir)>0;
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    const away=key(r.dir);
    const cancel=self.downForce && previous.includes('DOWN');
    // The roll can end between the second dive and touchdown. Releasing
    // here lets the return slide carry us into the next screen stop.
    // Preserve the turn for one grounded tap, without delaying an attack.
    if (!active && sameSide && !exchange?.groundFire && !held.length &&
        (r.action==='switch' || r.action==='feint') && r.dir===r.side &&
        self.vx*r.dir<0 && (foe.superArmor || breakCounterThreat(foe)!=='command')) {
      if (age===15 && self.state==='RSI_JUMP_DOWN' && self.lastTouchLineId===r.line.lineId &&
          previous.includes(away) && previous.includes('UP')) return [];
      if (age===16 && self.grounded && self.state==='RSI_JUMP_LANDING' &&
          self.lineId===r.line.lineId && clearRunway(self,map,r.dir,245)) {
        reset();
        return [away];
      }
    }
    if ((!active || !sameSide) && !cancel) return reset();
    if (r.action==='sprint') return sprint(self,r,previous,age,gap,active && sameSide) ?? reset();
    if (r.action==='pace') {
      if (!self.grounded || !['RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
          ![...r.lines].some(l=>l.lineId===self.lineId) || age>18) return reset();
      const returning=age>=8;
      const drive=returning?-r.dir:r.dir;
      if (returning && Math.hypot(self.x-r.x,self.z-r.z)<6) { reset();return []; }
      if (!(retreatArc(map,self,drive)?.reach>=55)) return reset();
      if (drive!==r.side && Math.abs(self.y-foe.y)<155 && gap<r.goal-100) return reset();
      return [key(drive)];
    }
    if (r.action==='switch') {
      if ((self.grounded?self.lineId:self.lastTouchLineId)!==r.line.lineId) return reset();
      if (!cancel && (gap<r.goal-175 || (r.dir!==r.side && gap<r.goal))) return reset();
      return pairedHopKeys(r,self,age,previous) ?? reset();
    }
    if (r.action==='feint') {
      if ((gap<r.goal-175 || !down(foe)) && !cancel) return reset();
      if ((self.grounded?self.lineId:self.lastTouchLineId)!==r.line.lineId) return reset();
      return pairedHopKeys(r,self,age,previous) ?? reset();
    }
    if (r.action==='run') {
      if (!self.grounded || !['RSI_DASH','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
          ![...r.lines].some(l=>l.lineId===self.lineId) || age>35) return reset();
      const path=safePath(map,self,foe,r.dir);
      if (!path || path.reach<125 || gap>=r.goal-45) {reset();return [];}
      if (age===1 && path.reach>300 && gap+190<r.goal) return [];
      return [away];
    }
    if (self.grounded || self.lastTouchLineId!==r.line.lineId ||
        !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    if (r.action==='hop') return [];
    return (r.aim-self.x)*r.dir>35 ? [away]:[];
  }
  return {keys,reset};
}

export function createWakeupMobility() {
  const routes=createWakeupRoutes(),spacing=createWakeSpacing(),escape=createPaidEscape();
  function reset() { routes.reset();spacing.reset();escape.reset(); }
  function keys(self,foe,map,tick,previous,held,exchange) {
    const exit=escape.keys(self,foe,map,tick,previous,held,exchange);
    if (exit!=null) {routes.reset();spacing.reset();return exit;}
    const path=routes.keys(self,foe,map,tick,previous,held,exchange);
    if (path!=null) {
      spacing.reset();
      return path;
    }
    return spacing.keys(self,foe,map,tick,previous,held,exchange);
  }
  return {keys,reset};
}
