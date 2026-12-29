import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining,raisedExit} from './sparring-armor-standoff.mjs';

const horizontal=dir=>dir>0?'RIGHT':'LEFT';
const distance=(x,z,p)=>Math.hypot(p[0]-x,p[2]-z);
const grade=l=>Math.abs(l.end[1]-l.start[1])/distance(l.start[0],l.start[2],l.end);
const usable=l=>normalFloor(l)&&l.end[0]>l.start[0]&&grade(l)<.47;

// Check the tangent in depth, too. Two platforms in different lanes can
// look like a staircase in the side view.
function landing(self,map,floor,dir) {
  const tip=dir>0?'end':'start';
  const length=distance(floor.start[0],floor.start[2],floor.end);
  const dx=dir*(floor.end[0]-floor.start[0])/length,dz=dir*(floor.end[2]-floor.start[2])/length;
  const above=d=>surfaceBelow(map,self.x+d*dx,self.y+365,self.z+d*dz,22);
  const top=above(120);
  if (top!==floor && usable(top) && grade(top)<.03 && top.start[1]-self.y>=215 &&
      top.start[1]-self.y<=295 && above(55)===top && above(175)===top) return {top};

  // A short isolated deck is safe to leave only if a lower floor also
  // covers the projected exit and the landing skid.
  let room=distance(self.x,self.z,floor[tip]);
  if (room<300 && !joinedFloor(map,floor,dir)) {
    const lower=d=>surfaceBelow(map,self.x+d*dx,self.y,self.z+d*dz,22);
    const base=lower(room+55);
    if (!usable(base) || self.y-base.start[1]<165 || self.y-base.start[1]>280 ||
        grade(base)>.04 || lower(385)!==base || lower(560)!==base) return null;
    return {drop:base};
  }
  const seen=new Set([floor]);
  for (let next=joinedFloor(map,floor,dir); room<1250 && usable(next) && !seen.has(next);
      next=joinedFloor(map,next,dir)) {
    seen.add(next);
    room+=distance(next.start[0],next.start[2],next.end);
  }
  return room>=720?{room}:null;
}

// A neutral dash jump coasts uphill far less than a directional jump.
// At the first landing, check whether that short arc reaches a second
// step. Leave the center approach and the counterattack to the main AI.
function climb(r,self,foe,map,tick,held,previous) {
  const forward=horizontal(r.dir);
  const jump=self.state==='RSI_DASH_JUMP' && !self.grounded;
  const clock=knightArmorRemaining(foe);
  if (r.arrived) {
    if (tick-r.arrived>280 || clock<1.8 || self.y-foe.y<200 ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==r.next.lineId) return null;
    if (self.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
        self.canNotJumpTime<=0 && !previous.includes('UP') && !held.length &&
        Math.min(self.x-r.next.start[0],r.next.end[0]-self.x)>45) {
      // Allow the movement latch from braking to expire.
      if (!r.ready) {r.ready=true;return held;}
      r.keeping=true;
      return ['UP'];
    }
    if (r.keeping && !self.grounded && ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return [];
    return held;
  }
  if (tick-r.at>80) return null;
  if (jump) return [];
  if (r.next && self.grounded && self.lineId===r.next.lineId) {
    r.arrived=tick;
    return held;
  }
  if (!self.grounded || self.lineId!==r.top.lineId || clock<1 ||
      !['RSI_DASH_JUMP_LANDING','RSI_DASH'].includes(self.state) || self.y-foe.y<170) return null;
  const tip=r.top[r.dir>0?'end':'start'];
  const lip=distance(self.x,self.z,tip);
  const next=raisedExit(map,r.top,r.dir,300);
  if (lip<65 || lip>152 || !next || next.start[1]-self.y>245 ||
      surfaceBelow(map,self.x,self.y+370,self.z,22)!==r.top) return null;
  r.next=next;
  // The first tap only restarts the dash on a landing frame.
  // Up must be a fresh press once the grounded dash is visible.
  if (self.state==='RSI_DASH_JUMP_LANDING') return [forward];
  return previous.includes('UP')?null:[forward,'UP'];
}

// Two bodies can stop horizontal travel at the shared X/Z of two
// disconnected ledges. Only use the upper edge if it faces our own lip.
function facingStep(self,foe,map) {
  if (self.downForce || self.canNotAttackTime>0 || !foe.grounded || foe.lineId==null ||
      foe.state!=='RSI_WALK' || foe.facing===self.facing || foe.skillId!=null || foe.invincible ||
      foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      Math.abs(self.z-foe.z)>25) return null;
  const id=self.grounded?self.lineId:self.lastTouchLineId;
  const floor=map.lines.find(l=>l.lineId===id);
  const upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (!usable(floor) || !usable(upper) || grade(upper)>.04) return null;
  const [exit,entry,lip,rim]=self.facing>0?['nextLine','beforeLine','end','start']:['beforeLine','nextLine','start','end'];
  const a=floor[lip],b=upper[rim],rise=b[1]-a[1];
  if (floor[exit]!==-1 || upper[entry]!==-1 || rise<190 || rise>270 ||
      Math.abs(a[0]-b[0])>5 || Math.abs(a[2]-b[2])>10) return null;
  const front=(a[0]-self.x)*self.facing,other=(foe.x-a[0])*self.facing;
  if (front< -3 || front>85 || other<45 || other>195) return null;
  return {front,other};
}

function createStepCut() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    const dir=self.facing,forward=horizontal(dir);
    const jump=held.includes(forward) && held.includes('UP') && held.length===2;
    if (!self.grounded) {
      reset();
      if (self.state!=='RSI_DASH_JUMP' || self.vy<450 || self.vy>1700 || self.vx*dir<600 ||
          foe.vx*dir> -250 || foe.y-self.y>65 || self.y-foe.y>15 ||
          held.length!==1 || held[0]!==forward || !previous.includes(forward) || previous.includes('Z')) return null;
      const edge=facingStep(self,foe,map);
      if (!edge || edge.front>18) return null;
      // At body contact the jump can be pinned a step short of the lip.
      const gap=edge.front+edge.other;
      return gap>=52 && gap<=80 ? ['Z'] : null;
    }
    if (self.professionId!=='LK' || self.canNotJumpTime>0 || !jump && !run) return reset();
    const edge=facingStep(self,foe,map);
    if (!edge) return reset();
    if (run) {
      if (run.last+1!==tick || run.dir!==dir || run.line!==self.lineId ||
          tick-run.at>10 || foe.vx*dir>=-250) return reset();
      run.last=tick;
      if (tick===run.at+1) return [forward];
      if (self.state==='RSI_DASH' && jump && (edge.other>128 || edge.front>28)) return [forward];
      return reset();
    }
    // A standing jump Z can land too late for the next jab. Re-arm the
    // dash and wait until both walks are close enough to meet above the lip.
    if (self.state==='RSI_WALK' && previous.includes(forward)) {
      run={at:tick,last:tick,dir,line:self.lineId};
      return [];
    }
    return null;
  }
  return {keys,reset};
}

// A dash can have full velocity but no displacement while two bodies
// overlap. Watch actual ground travel, never the predicted walk speed.
export function createBlockedDashExit() {
  let stalled,route;
  const cut=createStepCut();
  function reset(){stalled=route=null;return cut.reset();}
  function keys(self,foe,map,tick,previous,held,evade) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.hitStop>0 ||
        self.inputLock>0 || self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!foe.superArmor) {
      stalled=route=null;
      return cut.keys(self,foe,map,tick,previous,held);
    }
    cut.reset();
    if (foe.professionId!=='LK') return reset();
    if (route) {
      const r=route,age=tick-r.at,forward=horizontal(r.dir);
      if (map!==r.map || tick!==r.last+1) return reset();
      r.last=tick;
      if (r.top) return climb(r,self,foe,map,tick,held,previous) ?? reset();
      if (age>65) return reset();
      if (!self.grounded && self.state==='RSI_DASH_JUMP' && self.facing===r.dir) {
        if (r.dive) {
          // Let both hurtboxes clear before diving. Buffer the rebound
          // on the first descent sample, even when the slope drops away.
          if (age===10 && self.vy>0) return [forward,'DOWN'];
          if (age>10) {
            if (self.downForce && self.vy<0) r.descending=true;
            if (!r.descending) return reset();
            if (self.vy>0) r.rebound??=tick;
            if (!r.rebound) return [forward,'UP'];
            return tick-r.rebound<8?[forward]:[];
          }
        }
        return age<12?[forward]:reset();
      }
      return reset();
    }
    const dir=self.facing,forward=horizontal(dir);
    if (!self.grounded || self.state!=='RSI_DASH' || self.lineId==null || self.vx*dir<300 ||
        self.downForce || self.canNotJumpTime>0 || held.length!==1 || held[0]!==forward ||
        !previous.includes(forward) || previous.includes('UP') || previous.includes('DOWN') ||
        knightArmorRemaining(foe)<.4 || Math.hypot(self.x-foe.x,self.z-foe.z)>45 ||
        Math.abs(self.y-foe.y)>190) return reset();
    if (!stalled || stalled.map!==map || stalled.last+1!==tick || stalled.line!==self.lineId ||
        stalled.dir!==dir || Math.hypot(self.x-stalled.x,self.y-stalled.y,self.z-stalled.z)>4) {
      stalled={map,line:self.lineId,dir,x:self.x,y:self.y,z:self.z,since:tick,last:tick};
      return null;
    }
    stalled.last=tick;
    const duel=self.superArmor && foe.grounded && foe.state==='RSI_DASH';
    if (tick-stalled.since<(duel?6:3)) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!usable(floor) || surfaceBelow(map,self.x,self.y+18,self.z,22)!==floor) return reset();
    const path=landing(self,map,floor,dir);
    if (!path) return reset();
    stalled=null;
    // Reserve a break. A descending attack already inside the runner
    // can hit before a jump clears it. Avoid spending on a plain chase.
    const incoming=path.room && foe.vy< -500 && foe.lastTouchLineId===self.lineId &&
      foe.state.startsWith('RSI_JUMP_COMBO_');
    const crossing=path.drop && foe.vy>0 && foe.facing===dir && foe.lastTouchLineId!==self.lineId;
    if (evade && !self.superArmor && !foe.grounded && (incoming || crossing)) {
      const skill=evade();
      if (skill && !previous.includes(skill)) return [skill];
    }
    route={...path,map,at:tick,last:tick,dir,dive:duel&&path.room>=1200};
    return path.top?['UP']:[forward,'UP'];
  }
  return {keys,reset};
}
