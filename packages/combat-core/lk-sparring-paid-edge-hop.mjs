import {normalFloor} from './sparring-lane-navigation.mjs';
import {isStandupRolling, STANDUP_INPUT_STATES} from './standup-policy.mjs';

const waiting = new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const flight = new Set(['RSI_DASH_JUMP','RSI_DASH_JUMP_POWER_LANDING','RSI_DASH_JUMP_LANDING','RSI_DASH']);

// At the foot of a ramp there is no room to run away from Awakening.
// An outward roll gives LK enough time to reach the next raised shelf.
// Stop steering as soon as the jump clears its near edge.
function outwardShelf(self,foe,map,previous) {
  const sign=Math.sign(self.x-foe.x);
  const gap=Math.abs(self.x-foe.x);
  if (!waiting.has(self.state) || !self.grounded || !self.superArmor || self.facing!==sign ||
      previous.length || Math.abs(self.vx)>1 || self.canNotJumpTime>0 || gap<620 || gap>1050 ||
      foe.animationTime>.03 || foe.y-self.y<60 || foe.y-self.y>190 ||
      !(foe.awakening?.orbs>0) || (foe.state.endsWith('_FRONT')?foe.facing:-foe.facing)!==-sign) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return null;
  const runway=((sign>0?floor.end:floor.start)[0]-self.x)*sign;
  if (runway<65 || runway>135) return null;
  const target=map.lines.find(line=>{
    if (!normalFloor(line) || line.start[1]-self.y<180 || line.start[1]-self.y>250 ||
        Math.abs(line.start[1]-line.end[1])>8 ||
        Math.max(Math.abs(line.start[2]-self.z),Math.abs(line.end[2]-self.z))>25) return false;
    const near=((sign>0?line.start:line.end)[0]-self.x)*sign;
    const far=((sign>0?line.end:line.start)[0]-self.x)*sign;
    return near>=0 && near<=runway && far>=450;
  });
  return target && {dir:sign>0?'RIGHT':'LEFT',sign,floor:self.lineId,target};
}

// Reserve a landing and braking lane before jumping through the prone
// opponent. Slopes change the landing and the timing of the return dash.
function hasRunway(self,map,sign) {
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!floor || !normalFloor(floor)) return false;
  const rear = sign>0 ? floor.start : floor.end;
  const distance = (self.x-rear[0])*sign;
  if (distance<0 || distance>=110) return false;
  const forward = sign>0 ? floor.end : floor.start;
  if ((forward[0]-self.x)*sign<710 || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>25) return false;
  // An overhead shelf through the descent can turn a cross into a landing
  // above the opponent. Leave those routes to the normal positioning logic.
  return !map.lines.some(line=>{
    if (line===floor || !normalFloor(line)) return false;
    const [a,b]=[line.start,line.end];
    return Math.max(a[2],b[2])>=self.z-30 && Math.min(a[2],b[2])<=self.z+30 &&
      Math.max(a[1],b[1])>self.y+8 && Math.min(a[1],b[1])<=self.y+305 &&
      ((sign>0?b:a)[0]-self.x)*sign>=335 && ((sign>0?a:b)[0]-self.x)*sign<=640;
  });
}

export function createLkPaidEdgeHop() {
  let hop;
  function reset() { hop=null; }
  function keys(self,foe,map,frame,previous) {
    const down=STANDUP_INPUT_STATES.has(foe.state);
    if (!foe.grounded || !(foe.invincible || foe.forceInvincible>0) ||
        !down && !isStandupRolling(foe) || self.skillId!=null || foe.skillId!=null ||
        !(foe.mp<75) || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || Math.abs(foe.z-self.z)>35) {
      reset();
      return null;
    }
    if (!hop && !down) {
      const shelf=outwardShelf(self,foe,map,previous);
      if (shelf) hop={...shelf,start:frame};
    }
    if (hop?.target) {
      const {sign,dir,start,floor,target}=hop;
      const elapsed=frame-start;
      if (self.facing===sign && self.superArmor && (self.lineId??self.lastTouchLineId)===floor &&
          (self.x-foe.x)*sign>600 && isStandupRolling(foe)) {
        if (elapsed<=2 && self.grounded) return elapsed===1?[]:[dir];
        if (elapsed===3 && self.grounded && self.state==='RSI_DASH' && self.canNotJumpTime<=0) return [dir,'UP'];
        const overhang=(self.x-(sign>0?target.start:target.end)[0])*sign;
        if (elapsed<=9 && self.state==='RSI_DASH_JUMP' && self.vy>0 && overhang<110) return [dir];
      }
      reset();
      return null;
    }
    if (foe.awakening?.orbs>0) { reset(); return null; }
    if (!hop) {
      const sign=Math.sign(foe.x-self.x);
      if (!down || !self.grounded || !waiting.has(self.state) || self.lineId==null || self.lineId!==foe.lineId ||
          self.facing!==sign || self.superArmor || Math.abs(self.vx)>1 || self.canNotJumpTime>0 ||
          Math.abs(foe.x-self.x)>430 || Math.abs(foe.x-self.x)<60 || previous.length ||
          !(foe.animationTime>=.84 && foe.animationTime<=1) || !hasRunway(self,map,sign)) return null;
      hop={start:frame,dir:sign>0?'RIGHT':'LEFT'};
    }
    const {dir,start}=hop, elapsed=frame-start;
    // Double tap, jump on the dash, then fast-fall before the roll starts.
    // Keep steering through the landing and release before the turn.
    if (elapsed===1) return [];
    if (elapsed===3) {
      if (self.state==='RSI_DASH' && self.grounded && self.canNotJumpTime<=0) return [dir,'UP'];
    } else if (elapsed===15) {
      if (self.state==='RSI_DASH_JUMP' && !self.grounded && self.vy>0) return [dir,'DOWN'];
    } else if (elapsed<3 || elapsed<=32 && flight.has(self.state)) return [dir];
    reset();
    return null;
  }
  return {keys,reset};
}
