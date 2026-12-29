import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';
import {skillInputBlockReason,shadowStepReturnAvailable} from './skill-availability.mjs';

const forward=sign=>sign>0?'RIGHT':'LEFT';
const sliding=state=>state.startsWith('RSI_SHADOW_BACK_SLIDE');

// The return can end at the lip of the current deck. Only use that
// route if a full jump can clear an overlapping raised platform.
function hasUpperExit(map,path,side) {
  const floor=[...path.lines].at(-1);
  const [x,y,z]=side>0?floor.end:floor.start;
  const upper=surfaceBelow(map,x,y+335,z,25);
  return upper && normalFloor(upper) && upper.start[1]-y>=190 &&
    Math.abs(upper.end[1]-upper.start[1])<10 &&
    surfaceBelow(map,x+side*350,y+335,z,25)===upper;
}

function slideOut(self,foe,map,previous) {
  const step=self.sourceShadowStep,sign=self.facing;
  if (foe.professionId!=='GM' || !foe.superArmor || foe.state!=='RSI_DASH' ||
      !self.grounded || !foe.grounded || foe.facing!==sign || foe.vx*sign<650 ||
      Math.abs(self.y-foe.y)>60 || Math.abs(self.z-foe.z)>35 ||
      !step?.enhanced || step.stageElapsed<=.5 || !shadowStepReturnAvailable(self,step.key) ||
      previous.includes(step.key) || skillInputBlockReason(self)) return null;
  const gap=(self.x-foe.x)*sign;
  if (gap<280 || gap>440) return null;
  const path=retreatArc(map,self,-sign);
  if (!path || path.reach<gap+80 || path.reach>step.range+40 ||
      ![...path.lines].some(l=>l.lineId===foe.lineId) || !hasUpperExit(map,path,-sign)) return null;
  return [step.key];
}

// A step can finish on the far side of a bend or just inside a ledge.
// Measure the lane in both directions before committing to the jump.
function route(self,foe,map,returned) {
  const sign=Math.sign(self.x-foe.x);
  if (!sign || self.lineId==null || !map?.lines || foe.skillId!=null) return null;
  const behind=retreatArc(map,self,-sign);
  const runway=retreatArc(map,self,sign);
  const height=foe.y-self.y,gap=Math.abs(self.x-foe.x);
  if (!runway || !behind) return null;
  if (foe.professionId!=='RF' && ![...behind.lines].some(l=>l.lineId===foe.lastTouchLineId)) return null;

  if (returned && foe.professionId==='GM' && foe.grounded && gap<=330 &&
      sign===-self.facing && runway.reach<60 && hasUpperExit(map,runway,sign)) return {sign};
  if (returned) {
    // At the outer end of the return, dropping straight through the
    // deck leaves Raven at the height of Armor Break during startup.
    if (foe.professionId!=='LK' || !foe.superArmor || !foe.grounded ||
        foe.lineId!==self.lineId || foe.mp<40 || foe.cooldowns?.[21204]>0 ||
        !foe.loadout?.some(s=>s?.skillId===21204) || gap>225 || Math.abs(height)>35 ||
        sign!==-self.facing || runway.reach>300) return null;
    const [floor]=runway.lines;
    const deck=clearDropDeck(map,floor,sign,400);
    if (!deck || self.y-Math.min(deck.start[1],deck.end[1])>320) return null;
    return {sign};
  }

  if (sign!==self.facing || foe.facing!==sign || foe.vx*sign<620) return null;
  if (foe.professionId==='RF') {
    // A high, fast dash jump beats an immediate turn into 8Z. Drop only
    // over an actual lower deck, never a void or a bungee line.
    if (foe.state!=='RSI_DASH_JUMP' || gap>260 || height<230 ||
        Math.abs(self.z-foe.z)>30 || foe.vy>=-350 || surfaceBelow(map,foe.x,self.y+25,self.z,30)?.lineId!==self.lineId) return null;
    const lower=surfaceBelow(map,self.x,self.y,self.z,30);
    if (!lower || !normalFloor(lower) || self.y-lower.start[1]>1100 ||
        surfaceBelow(map,self.x+sign*260,self.y,self.z,30)!==lower) return null;
    return {drop:true,sign,lower:lower.lineId};
  }
  if (foe.state!=='RSI_DASH' || !foe.grounded || (foe.professionId!=='GM' && foe.professionId!=='LK') ||
      gap<280 || gap>450 || Math.abs(height)>80 || runway.reach<575) return null;
  return {sign,canCross:behind.reach>=570,bend:Math.abs(foe.z-self.z)>100};
}

// Follow a confirmed Core Guard cancel through its first free input.
// A directional jump on that input can become a walk. Jump vertically
// first and steer only once airborne.
export function createCoreExit() {
  let armed,step,flight;
  function reset() {armed=step=flight=null;return null;}
  function arm(tick) {reset();armed=tick;}
  function keys(self,foe,map,tick,previous,events,planned) {
    if (armed==null) return null;
    if (self.hp<=0 || foe.hp<=0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.buffControls?.inputBlock || self.state.startsWith('RSI_DAMAGE_')) return reset();
    if (!step) {
      if (tick-armed>8) return reset();
      if (!events.some(e=>e.type==='skillStarted' && e.actorId===self.id && e.skillId===24217)) return null;
      step={map,last:tick-1,returned:false};
    }
    if (step.map!==map || step.last+1!==tick) return reset();
    step.last=tick;
    if (self.skillId===24217 && !flight) {
      if (sliding(self.state)) step.returned=true;
      if (step.requested) return [];
      const slide=slideOut(self,foe,map,previous);
      if (slide) step.requested=true;
      return slide;
    }
    if (self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0) return reset();
    if (!flight) {
      if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 ||
          skillInputBlockReason(self) || previous.includes('UP') ||
          (!step.requested && planned.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k)))) return reset();
      const plan=route(self,foe,map,step.returned);
      if (!plan) return reset();
      if (plan.drop) {
        if (previous.includes('DOWN')) return reset();
        flight=plan;
        return ['DOWN'];
      }
      flight=plan;
      return ['UP'];
    }
    if (flight.drop) {
      if (self.grounded || self.state!=='RSI_JUMP_DOWN' || self.vy>0 ||
          surfaceBelow(map,self.x+flight.sign*100,self.y,self.z)?.lineId!==flight.lower) return reset();
      return [forward(flight.sign)];
    }
    if (self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    // A visible Drastic Charge travels farther than a normal slash.
    // Cross above it early if the other side also supports a landing.
    if (flight.canCross && self.vy>850 && foe.skillId===28206 && foe.facing===flight.sign) {
      flight.sign=-flight.sign;
      flight.canCross=false;
    }
    if (foe.professionId==='GM' && ((flight.bend && self.vy<700 && !foe.superArmor) ||
        (!foe.grounded && self.vy<800))) return reset();
    return [forward(flight.sign)];
  }
  return {keys,arm,reset};
}
