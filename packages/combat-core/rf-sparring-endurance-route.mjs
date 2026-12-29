import {retreatArc} from './sparring-armor-standoff.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

export function hasEndurance(foe) {
  return foe.professionId==='GM' && foe.buffs?.some(b=>b.templateId===238);
}

export function createEnduranceShelfRun() {
  let shelfRun;
  function reset(){shelfRun=null;}
  function keys(self,opponent,map,tick,previous,wanted) {
    const armed=hasEndurance(opponent);
    const gap=Math.abs(opponent.x-self.x), away=Math.sign(self.x-opponent.x);
    // An armed pursuer can reach the turnaround while still on the slope.
    // Finish the outward jump and let her commit to the chase below.
    if (shelfRun) {
      const {dir,line,start}=shelfRun;
      if (!armed || away!==dir || tick-start>42 || self.skillId!=null || self.inputLock ||
          self.hitStop || self.worldStop || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
          self.grounded && (self.lineId!==line || self.state!=='RSI_DASH') ||
          !self.grounded && self.state!=='RSI_DASH_JUMP' ||
          self.grounded && (!opponent.grounded && gap<580 || gap<340)) shelfRun=null;
      else return [dir>0?'RIGHT':'LEFT'];
    }
    if (armed && !wanted.length && self.state==='RSI_DASH' && self.grounded &&
        opponent.grounded && opponent.lineId!==self.lineId && self.facing===away &&
        self.vx*away>650 && opponent.vx*away>400 && opponent.facing===away &&
        gap>=320 && gap<=550 && Math.abs(self.z-opponent.z)<20 &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.jumpBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.inputBlock &&
        !(self.canNotJumpTime>0) && !previous.includes('UP')) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const at=d=>surfaceBelow(map,self.x+away*d,self.y+320,self.z,20);
      const shelf=at(520);
      if (normalFloor(floor) && normalFloor(shelf) && at(600)===shelf &&
          (floor[away>0?'end':'start'][0]-self.x)*away<310 &&
          floor[away>0?'beforeLine':'nextLine']===opponent.lineId &&
          shelf.start[1]-self.y>180 && shelf.start[1]-self.y<290 &&
          Math.abs(shelf.start[1]-shelf.end[1])<5) {
        shelfRun={dir:away,line:shelf.lineId,start:tick};
        return [away>0?'RIGHT':'LEFT','UP'];
      }
    }
    return null;
  }
  return {reset,keys};
}

export function facingEnduranceEscape(self,opponent,map,away) {
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>15) return null;
  const edge=floor[away>0?'end':'start'][0], room=(edge-self.x)*away;
  if (room>=800 && opponent.vy<-1000) return 'run';

  // A short deck can lead up to a second shelf. Only commit if
  // an early drop also lands safely on a continuous floor below.
  if (room<150 || room>310 || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
      Math.abs(opponent.z-self.z)>=20 || floor[away>0?'nextLine':'beforeLine']!==-1 ||
      !clearDropDeck(map,floor,away,660,20)) return null;
  const at=d=>surfaceBelow(map,edge+away*d,self.y+320,self.z,20);
  const step=at(155);
  if (!normalFloor(step) || step.start[1]-self.y<150 || step.start[1]-self.y>300 ||
      Math.abs(step.start[1]-step.end[1])>8 || step!==at(240)) return null;
  return 'climb';
}

// At a closed wall a lower deck can take RF underneath the chase.
// Check both ends of the lane before asking for a drop.
export function wallPass(self,foe,map,dir) {
  if (self.lineId==null || foe.lastTouchLineId!==self.lineId || Math.abs(self.z-foe.z)>=35) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || floor[dir>0?'beforeLine':'nextLine']!==-2 ||
      (self.x-floor[dir>0?'start':'end'][0])*dir>=150) return false;
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y-50,self.z,20);
  const lower=at(0);
  return normalFloor(lower) && self.y-lower.start[1]>=150 && self.y-lower.start[1]<300 &&
    at(560)===lower;
}

// When GM has already run under the platform, follow the intended drop
// but keep crossing behind her. Steering back mid-fall invites a counter.
export function crossingDrop(self,foe,map) {
  if (!self.grounded || !foe.grounded || Math.abs(self.x-foe.x)>=230 ||
      self.y-foe.y<=520 || Math.abs(self.z-foe.z)>=35 || foe.state!=='RSI_DASH' ||
      Math.abs(foe.vx)<=600 || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
      self.inputLock || self.hitStop || self.worldStop ||
      !['RSI_JUMP_LANDING','RSI_DASH','RSI_DASH_END'].includes(self.state)) return null;
  const dir=-Math.sign(foe.vx),line=map?.lines?.find(l=>l.lineId===self.lineId);
  if ((self.x-foe.x)*dir<=0 || !normalFloor(line) || (line[dir>0?'end':'start'][0]-self.x)*dir<=820 ||
      Math.abs(line.start[1]-line.end[1])>=10) return null;
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y-30,self.z,20);
  const lower=at(0);
  return normalFloor(lower) && lower.lineId===foe.lineId && at(800)===lower ? dir : null;
}

// A plain Down releases dash before the platform command can run.
// Preserve its direction and leave a release between repeated attempts.
export function dropInput(self,previous) {
  const keys=self.state==='RSI_DASH'?[self.facing>0?'RIGHT':'LEFT']:[];
  if (!previous.includes('DOWN')) keys.push('DOWN');
  return keys;
}

// A falling attack can cover both a jump and a plain drop. Check
// the lower runway before using Shadow Step across a short shelf.
export function shelfPassUnder(self,foe,map,dir) {
  if (self.state!=='RSI_JUMP_LANDING' || foe.state!=='RSI_DASH_JUMP' || foe.vy>=0 ||
      foe.vx*dir>=-700 || foe.y-self.y<100 || Math.abs(foe.x-self.x)>170 ||
      Math.abs(foe.z-self.z)>=25) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || floor.end[0]-floor.start[0]>480 ||
      floor[dir>0?'nextLine':'beforeLine']!==-1) return false;
  const lower=clearDropDeck(map,floor,dir,820,20);
  return !!lower && self.y-lower.start[1]>=150 && self.y-lower.start[1]<350 &&
    surfaceBelow(map,self.x,self.y-40,self.z,20)===lower;
}

// A platform can continue one step above a cliff even on a lane
// that bends into depth. Sample the tangent of the current floor.
function raisedLanding(self,map,side) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor)) return null;
  const dx=floor.end[0]-floor.start[0],dz=floor.end[2]-floor.start[2];
  const unit=side/Math.hypot(dx,dz);
  const at=d=>surfaceBelow(map,self.x+d*dx*unit,self.y+335,self.z+d*dz*unit,25);
  const top=at(610);
  if (!normalFloor(top) || Math.min(top.start[1],top.end[1])-self.y<150 ||
      top!==at(530) || top!==at(755)) return null;
  return top;
}

// GM can arm Endurance while her animation still shows the previous
// aerial hit. Do not feed the counter with a landing jab or another X.
export function createEndurancePickupExit() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,sinceHit,step) {
    if (!hasEndurance(foe) || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        (run && run.target!==foe.id) ||
        self.state.startsWith('RSI_DAMAGE_') || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (run?.step && self.skillId===24217) {
      // Keep moving out of the freeze. A second Step would slide
      // back through the active guard.
      if (self.worldStop || self.hitStop || self.inputLock || self.buffControls?.attackBlock) return [];
      return self.state==='RSI_SI_A_RF_SHADOW_STEP' && self.stateTime>.2 &&
        self.facing===run.side && (self.x-foe.x)*run.side>90 && !previous.includes('Z') ? ['Z'] : [];
    }
    if (self.skillId!=null || self.buffControls?.dashBlock || self.hitStop ||
        self.worldStop || self.inputLock || self.invincible || self.superArmor) return reset();
    const side=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
    if (!run) {
      if (!side || !self.grounded || self.lineId==null || self.facing!==-side ||
          sinceHit>40 || gap>285 || Math.abs(self.y-foe.y)>385 ||
          Math.abs(self.z-foe.z)>125) return null;
      const landing=self.state==='RSI_JUMP_LANDING' || self.state==='RSI_DASH_JUMP_LANDING';
      const joint=landing && foe.state==='RSI_JUMP_LANDING' && self.lineId===foe.lineId;
      if (!joint && (!foe.state.startsWith('RSI_DAMAGE_AIR_') ||
          !(landing || self.state==='RSI_COMBO_ZZXX' || self.state==='RSI_WALK' ||
            self.state==='RSI_WAIT'))) return null;
      const room=retreatArc(map,self,side)?.reach;
      if (!(room>=275)) return null;
      const high=room<880 && raisedLanding(self,map,side);
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const lower=!high && room<680 && clearDropDeck(map,floor,side,710);
      const low=lower && self.y-Math.min(lower.start[1],lower.end[1])<=400;
      // Leave an existing retreat in control. A launch above an
      // open lower lane needs an early turn to avoid buffering 82X.
      if (!landing && foe.state==='RSI_DAMAGE_AIR_UP' && !low) return null;
      run={start:tick,side,target:foe.id,base:self.lineId,high,low};
      if (joint && gap<=160 && room>=1450 && foe.awakening?.orbs>0 && !foe.awakening.remaining) {
        const key=step();
        if (key && !previous.includes(key)) {
          run.step=true;
          return [side>0?'RIGHT':'LEFT',key];
        }
      }
    }
    if (run.step || run.side!==side || tick-run.start>(run.low?110:65) || gap>=(run.low?1540:run.high?970:720)) return reset();
    const key=side>0?'RIGHT':'LEFT';
    if (!self.grounded) return [key];
    const room=retreatArc(map,self,side)?.reach;
    const atStart=self.lineId===run.base;
    if (!(room>=120) && !(atStart && run.low)) return reset();
    if (self.state==='RSI_WALK' && previous.includes(key)) return [];
    if (self.state==='RSI_DASH' && self.facing===side && !previous.includes('UP') &&
        !(self.canNotJumpTime>0) && !self.buffControls?.jumpBlock && (room>=755 || atStart && run.high || !atStart && raisedLanding(self,map,side))) return [key,'UP'];
    return [key];
  }
  return {keys,reset};
}

// After a guarded pass, leave along the uphill lane while W is armed.
// At the outer edge of a raised step reverse before touching down, so
// the return dash jump crosses a pursuer still on the lower approach.
export function createGuardedPassExit() {
  let run,guard;
  function reset(){run=guard=null;return null;}
  function keys(self,foe,map,previous,stepKey) {
    if (!hasEndurance(foe) || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.state.startsWith('RSI_DAMAGE_')) return reset();
    if (self.state==='RSI_PARRYING' && self.core?.parrying) {
      guard=foe.id;
      return null;
    }
    if (!run) {
      const parried=guard===foe.id;
      guard=null;
      const side=self.facing;
      if (!parried || self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
          foe.state!=='ESI_SI_A_EL_RUSHING_SWORD' || foe.facing!==-side || !foe.grounded ||
          (self.x-foe.x)*side<300 || self.y<foe.y || self.y-foe.y>260 ||
          !retreatArc(map,self,-side,.45)?.lines.has(map.lines.find(l=>l.lineId===foe.lineId))) return null;
      const out=retreatArc(map,self,side,.45);
      if (!(out?.reach>=1500)) return null;
      const edge=[...out.lines].at(-1)[side>0?'end':'start'];
      const step=surfaceBelow(map,edge[0]+side*150,edge[1]+350,edge[2],25);
      if (!normalFloor(step) || step.start[1]-edge[1]<170 || step.start[1]-edge[1]>300 ||
          Math.abs(step.end[1]-step.start[1])>8 || step.end[0]-step.start[0]<275 ||
          Math.abs(step.start[2]-step.end[2])>20) return null;
      run={side,step,target:foe.id};
    }
    if (run.target!==foe.id || self.hitStop || self.inputLock || self.worldStop ||
        self.canNotJumpTime>0 || foe.worldStop || foe.hitStop) return reset();
    const {side,step}=run;
    const gap=(self.x-foe.x)*side;
    const lip=step[side>0?'end':'start'];
    if (!run.turned && !run.upper && !self.grounded && self.vy<0 && self.y>=lip[1] &&
        self.y-lip[1]<=80 && Math.abs(self.z-lip[2])<25 && Math.abs(lip[0]-self.x)<=5) {
      if (gap>1000 && foe.y<lip[1]) run.turned=true;
      else {
        // A higher pursuer can intercept this crossing. Take one
        // more step if it has room for a dash jump in either direction.
        const upper=surfaceBelow(map,lip[0]+side*140,lip[1]+330,lip[2],25);
        if (!normalFloor(upper) || upper.start[1]-lip[1]<170 || upper.start[1]-lip[1]>290 ||
            Math.abs(upper.end[1]-upper.start[1])>8 ||
            (upper[side>0?'end':'start'][0]-lip[0])*side<450) return reset();
        run.upper=upper;
      }
    }
    if (!run.turned && run.upper) {
      const height=self.y-run.upper.start[1];
      if (height>=0 && (gap<1500 && self.y-foe.y>=280 || self.vy<0 && height<40 ||
          self.lineId===run.upper.lineId)) run.turned=true;
    }
    const dir=run.turned?-side:side;
    if (self.grounded && self.lineId===run.lastTakeoff && Math.abs(self.x-run.lastX)<50)
      return reset();
    const key=dir>0?'RIGHT':'LEFT';
    if (run.turned && foe.skillId===28206 && !self.grounded && self.vy<0 &&
        self.facing===dir && (foe.x-self.x)*dir>0 && (foe.x-self.x)*dir<220 &&
        self.y-foe.y>0 && self.y-foe.y<350 && Math.abs(foe.z-self.z)<25 && self.mp<self.manaBreak.minimumCharge) {
      const dodge=stepKey();
      if (dodge && !previous.includes(dodge)) return [key,dodge];
    }
    if (self.state==='RSI_WALK' && previous.includes(key)) return [];
    if (self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP')) {
      run.lastTakeoff=self.lineId;
      run.lastX=self.x;
      return [key,'UP'];
    }
    return [key];
  }
  return {keys,reset};
}
