import {retreatLane} from './sparring-armor-run.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const run=(dir,self,previous)=>self.state==='RSI_WALK' && previous.includes(key(dir)) ? [] : [key(dir)];

// The counter can arm during the third jab. Start only if the retreat
// along the connected slope ends above a sufficiently long lower deck.
export function ridgeRetreat(map,self,sign,frame) {
  const ramp=retreatLane(map,self,-sign);
  if (!ramp?.linked || ramp.reach<420 || ramp.reach>750 || ramp.rise>=20) return null;
  const lip=[...ramp.lines].at(-1);
  if (lip[sign>0?'beforeLine':'nextLine']!==-1) return null;
  const lower=clearDropDeck(map,lip,-sign,1000,25);
  if (!lower || self.y-lower.start[1]<=200 || self.y-lower.start[1]>=400) return null;
  ramp.lines.add(lower);
  return {ridge:true,sign,started:frame,lines:ramp.lines};
}

function climb(plan,map,self,dir) {
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y+370,self.z,25);
  const top=at(390);
  if (!normalFloor(top) || top.start[1]-self.y<220 || top.start[1]-self.y>325 || top!==at(660)) return false;
  const ridge=retreatLane(map,{x:self.x+dir*390,y:top.start[1],z:self.z,lineId:top.lineId},dir);
  plan.lines.add(top);
  if (ridge) for (const line of ridge.lines) plan.lines.add(line);
  plan.climbed=true;
  return true;
}

function crossUnder(plan,map,self,frame) {
  const at=d=>surfaceBelow(map,self.x+plan.sign*d,self.y-60,self.z,25);
  const lower=at(0);
  if (!normalFloor(lower) || lower!==at(450) || lower!==at(-160) ||
      self.y-lower.start[1]<=220 || self.y-lower.start[1]>=390) return false;
  plan.under=frame;
  plan.floorId=self.lineId;
  plan.lines.add(lower);
  const exit=clearDropDeck(map,lower,plan.sign,850,25);
  if (exit) plan.lines.add(exit);
  return true;
}

// Use the original heading across the pass. Reversing at horizontal
// overlap would run straight back into the descending pursuer.
export function ridgeKeys(plan,map,self,opponent,sign,gap,frame,previous) {
  const floor=map.lines.find(l=>l.lineId===(self.grounded?self.lineId:self.lastTouchLineId));
  if (!plan.lines.has(floor) || !normalFloor(floor) || gap>=1750 || self.inputLock || self.worldStop ||
      self.skillId!=null || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      !opponent.buffs.some(b=>b.templateId===238)) return null;
  const dash=self.state==='RSI_DASH';
  const jump=dash && self.grounded && !(self.canNotJumpTime>0) && !previous.includes('UP');
  if (plan.under!=null) {
    if (frame-plan.under>=135) return null;
    if (self.grounded && self.lineId===plan.floorId)
      return frame-plan.under>4 ? null : previous.includes('DOWN') ? [] : ['DOWN'];
    const exit=plan.sign;
    if (!self.grounded) return [key(exit)];
    const path=retreatLane(map,self,exit);
    if (jump && self.facing===exit && sign===-exit && gap<420 && !opponent.grounded && path?.reach>=850)
      return [key(exit),'UP'];
    return path?.reach>255 || clearDropDeck(map,floor,exit,850,25) ? run(exit,self,previous) : null;
  }

  if (plan.sign!==sign) return null;
  const dir=-sign;
  if (plan.leap==null) {
    if (!self.grounded || frame-plan.started>45 || gap>=600 ||
        !/^(?:RSI_(?:COMBO_ZZZ|WAIT|WALK|DASH)|ESSI_SWORD_WAIT)$/.test(self.state)) return null;
    if (jump && self.facing===dir) {
      plan.leap=frame;
      return [key(dir),'UP'];
    }
    return run(dir,self,previous);
  }
  if (self.facing!==dir) return null;
  if (!self.grounded)
    return self.state==='RSI_DASH_JUMP' && frame-plan.leap<=45 ? [key(dir)] : null;
  if (frame-plan.leap>=(plan.climbed?360:95) ||
      !/^(RSI_DASH|RSI_DASH_END|RSI_WALK|RSI_WAIT|RSI_DASH_JUMP_LANDING|ESSI_SWORD_WAIT)$/.test(self.state)) return null;
  const path=retreatLane(map,self,dir);
  if (!path) return null;
  if (!plan.climbed) {
    if (jump && climb(plan,map,self,dir)) {
      plan.leap=frame;
      return [key(dir),'UP'];
    }
    return path.reach>=780 ? run(dir,self,previous) : null;
  }
  if (path.reach<300) return null;
  if (dash && gap>600 && path.reach<520 && crossUnder(plan,map,self,frame)) return ['DOWN'];
  if (jump && gap<980 && path.reach>=980) {
    plan.leap=frame;
    return [key(dir),'UP'];
  }
  return run(dir,self,previous);
}
