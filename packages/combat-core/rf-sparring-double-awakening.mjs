import {retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const ground=new Set(['RSI_WAIT','RSI_WALK','RSI_DASH']);
const flat=(l,z)=>l && normalFloor(l) && Math.abs(l.end[1]-l.start[1])<5 &&
  Math.abs(l.start[2]-z)<25 && Math.abs(l.end[2]-z)<25;

// A knight can activate Iron Body on the same sample as the awakening.
// Take the outside step while he is stopped, reverse in the air and cross
// above the chase. The two jump heights and landing room must both fit.
function armorClimb(self,foe,map) {
  if (foe.professionId!=='LK' || !foe.superArmor || !(foe.cooldowns?.[21218]>0) ||
      foe.worldStop<.28 || foe.worldStop>.54 || !self.grounded || !foe.grounded ||
      self.state!=='RSI_DASH' || self.canNotJumpTime || Math.abs(self.z-foe.z)>25 ||
      Math.abs(self.y-foe.y)>35 || !(self.facing*self.vx>0)) return;
  const dir=-self.facing, gap=(foe.x-self.x)*dir;
  if (gap<200 || gap>425) return;
  const support=(dx,dy)=>surfaceBelow(map,self.x+dir*dx,self.y+dy,self.z,25);
  // Nominal horizontal travel in web units: about 500 per rising
  // jump and 850 when descending from the top to the middle deck.
  // Sample both sides of the expected landing on each transfer.
  const step=support(-450,330), top=support(100,570), middle=support(1060,400);
  const landing=support(1840,240);
  if (![step,top,middle].every(s=>flat(s,self.z)) ||
      Math.abs(step.start[1]-self.y-240)>15 || Math.abs(top.start[1]-step.start[1]-240)>15 ||
      support(-380,330)!==step || support(-500,330)!==step || support(0,570)!==top ||
      support(190,570)!==top || support(960,400)!==middle || support(1130,400)!==middle ||
      middle.start[1]<self.y || middle.start[1]>self.y+230 ||
      !flat(landing,self.z) || support(1800,240)!==landing || support(1980,240)!==landing) return;
  const run=((dir>0?top.end:top.start)[0]-self.x)*dir;
  // Keep running until about one shelf flight remains. If the
  // projected bottom landing will miss the flat at that point,
  // take off as soon as the top has enough runway instead.
  const delay=Math.max(0,foe.worldStop-25/60);
  // With a long head start, allow for a running step on the
  // near side of the landing before the next direction change.
  const travel=-dir*self.vx*delay;
  const margin=gap+travel>325 ? Math.abs(self.vx)/60:0;
  if (delay>1/120 && (run<235 || support(1800-travel-margin,240)===landing)) return;
  return {dir,step,top,middle,phase:'out'};
}

function crossRoof(plan,self,foe,tick,previous) {
  if (!foe.superArmor || foe.id!==plan.enemy || Math.abs(self.z-foe.z)>30 ||
      tick-plan.startTick>190) return;
  const {dir,step,top,middle}=plan;
  const ahead=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
  // A full-speed landing can leave the pursuer a jump behind. Feint
  // back across the deck while the knight is high, then give the next
  // takeoff back to the usual avoidance policy before he comes down.
  if (plan.phase==='bait') {
    if (self.state==='RSI_DASH_JUMP' || self.state==='RSI_DASH_JUMP_LANDING') return null;
    if ((self.x-foe.x)*dir<475 || foe.y-self.y<245 || foe.grounded) return;
    if (!plan.feint) {
      if (self.state!=='RSI_WAIT' || !self.grounded) return;
      plan.feint=tick;
    }
    if (!self.grounded || !ground.has(self.state) || tick-plan.feint>=10) return;
    return [tick-plan.feint<5 ? ahead:back];
  }
  if (!/^(RSI_DASH|RSI_DASH_JUMP|RSI_JUMP_DOWN)$/.test(self.state)) return;
  const room=line=>((dir>0?line.end:line.start)[0]-self.x)*dir;
  if (plan.phase==='out') {
    if (self.grounded) return;
    if (self.vy> -250) return [back];
    plan.phase='turn';
    plan.turn=tick;
    return [ahead];
  }
  if (plan.phase==='turn') {
    if (tick-plan.turn<=2) return [];
    if (!self.grounded) return [ahead];
    if (self.lineId!==step.lineId || self.facing!==dir || foe.y>=self.y-90) return;
    if (room(top)>610 || previous.includes('UP')) return [ahead];
    plan.phase='over';
    return [ahead,'UP'];
  }
  if (plan.phase==='over') {
    if (!self.grounded) return [ahead];
    if (self.lineId!==top.lineId || self.facing!==dir || room(top)<15) return;
    if (room(top)>50 || previous.includes('UP')) return [ahead];
    plan.phase='cross';
    return [ahead,'UP'];
  }
  if (plan.phase==='cross') {
    if (!self.grounded) return [ahead];
    if (self.lineId!==middle.lineId || self.facing!==dir || previous.includes('UP') ||
        (self.x-foe.x)*dir<350) return;
    plan.phase='land';
    return [ahead,'UP'];
  }
  if (!self.grounded && (self.vy>0 || self.y>middle.start[1]+15)) return [ahead];
  plan.phase='bait';
  return null;
}

function takeoffBeforeDescent(plan,self,foe,previous) {
  const {middle,dir}=plan,away=dir>0?'LEFT':'RIGHT';
  if (self.lineId!==middle.lineId || !self.grounded || self.state!=='RSI_DASH' ||
      self.facing!==-dir || self.vx*dir> -650 || previous.includes('UP') ||
      self.canNotJumpTime || !plan.extend && (foe.grounded || foe.vy>=0)) return;
  const room=(self.x-middle[dir>0?'start':'end'][0])*dir;
  const behind=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (room<10 || room>105 || behind<150 || behind>320 || rise<0 || rise>120) return;
  // When the pursuer will touch the deck within five frames, jumping
  // here puts us at the same height as his next dash jump. Move the
  // takeoff to the downhill lip while he is committed to the landing.
  if (rise+foe.vy*5/60-2000*(5/60)**2>0 && !plan.extend) return;
  plan.extend=true;
  return room>36 ? [away]:[away,'UP'];
}

// The second awakening will stop RF in place. Use the first freeze to
// leave the opponent's approach lane, never to attack an immune target.
export function createRfDoubleAwakeningExit() {
  let flight,climb,returning;
  function reset() {flight=climb=returning=null;}
  function keys(self,foe,map,tick,previous,own) {
    const last=flight;
    flight=null;
    if (returning) {
      if (!foe.superArmor || foe.id!==returning.enemy || tick-returning.startTick>430 ||
          self.skillId!=null || self.inputLock || self.worldStop || self.hitStop ||
          self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
          self.state.startsWith('RSI_DAMAGE_') || Math.abs(self.z-foe.z)>30) returning=null;
      else {
        const launch=takeoffBeforeDescent(returning,self,foe,previous);
        if (launch) {
          if (launch.includes('UP')) returning=null;
          return launch;
        }
      }
    }
    if (climb) {
      const keys=climb.last===tick-1 && !self.inputLock && !self.worldStop && !self.hitStop &&
        !self.buffControls?.inputBlock && self.skillId==null && crossRoof(climb,self,foe,tick,previous);
      if (keys===null || keys) {climb.last=tick;return keys;}
      if (climb.phase==='bait') returning=climb;
      climb=null;
    }
    if (!(self.awakening?.remaining>0) ||
        !(foe.worldStop>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
        self.inputLock || self.hitStop || self.worldStop || self.buffControls?.inputBlock ||
        self.skillId!=null || self.sourceStopQueues?.world?.at(-1)?.remaining>0 || !map?.lines) return null;
    if (own && !previous.includes('UP')) {
      const plan=armorClimb(self,foe,map);
      if (plan) {
        climb={...plan,startTick:tick,last:tick,enemy:foe.id};
        return [self.facing>0?'RIGHT':'LEFT','UP'];
      }
    }
    if (foe.state!=='RSI_HYPER_MODE' || !foe.invincible) return null;
    const dir=Math.sign(self.x-foe.x),key=dir>0?'RIGHT':'LEFT';
    // On a bend the two fighters can share a continuous runway even
    // when their depth coordinates differ. Leave along the linked floor
    // before the other awakening can freeze RF at the takeoff point.
    if (dir && Math.abs(foe.z-self.z)>25 && self.grounded && foe.grounded &&
        ground.has(self.state) && !self.buffControls?.dashBlock &&
        (own || last?.dir===dir && last.tick===tick-1 && last.curve)) {
      const runway=retreatArc(map,self,dir),toward=retreatArc(map,self,-dir,.5);
      if (runway?.reach>=250 && toward && Array.from(toward.lines).some(l=>l.lineId===foe.lineId)) {
        flight={dir,tick,curve:true};
        if (self.state==='RSI_DASH' && self.facing===dir) return [key];
        return previous.includes(key)?[]:[key];
      }
    }
    if (!dir || Math.abs(foe.z-self.z)>25) return null;
    if (last?.tick===tick-1 && last.dir===dir && self.state==='RSI_DASH_JUMP' && self.facing===dir) {
      flight={tick,dir};
      return [key];
    }
    if (!own || !self.grounded || !ground.has(self.state) || self.canNotJumpTime) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!flat(floor,self.z)) return null;
    // A full RF dash jump reaches a 240-unit shelf at about 520
    // units, or returns to the original elevation at about 720.
    const support=d=>surfaceBelow(map,self.x+dir*d,self.y+350,self.z,25);
    const deck=support(520);
    if (!flat(deck,self.z) || support(480)!==deck || support(560)!==deck) return null;
    const rise=deck.start[1]-self.y;
    if (deck===floor) {
      if ([640,720,800].some(d=>support(d)!==floor)) return null;
    } else if (rise<225 || rise>255) return null;
    const dashing=self.state==='RSI_DASH' && self.facing===dir;
    const step=Math.abs(self.vx)/60;
    // Stay on the ground until the jump will land near the far lip
    // or the remaining stop just covers the ascent and descent.
    const shelfFlight=.40;
    if (foe.worldStop<shelfFlight-1/120) return null;
    if (!dashing) return previous.includes(key)?[]:[key];
    const launch=deck===floor ? support(step)===floor :
      foe.worldStop<=shelfFlight+1/120 || support(560+step)!==deck;
    if (!launch || previous.includes('UP')) return [key];
    flight={tick,dir};
    return [key,'UP'];
  }
  return {keys,reset};
}
