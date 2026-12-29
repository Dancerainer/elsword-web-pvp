import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const idle=state=>state==='RSI_WAIT' || state==='ESSI_SWORD_WAIT';
const down=state=>state==='RSI_DAMAGE_DOWN_FRONT' || state==='RSI_DAMAGE_DOWN_BACK';
const room=(line,x,sign)=>((sign>0 ? line.end : line.start)[0]-x)*sign;
const level=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8;

// The first choice belongs to the ordinary break response. If that leaves
// us planted for a third of a second, take one jump before the roll starts.
// Distances are measured along the current lane in the simulator.
function route(self,foe,map) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const away=Math.sign(self.x-foe.x), gap=Math.abs(self.x-foe.x);
  if (!away || gap>800 || !normalFloor(floor) || floor.end[0]<=floor.start[0] ||
      Math.abs(floor.start[2]-floor.end[2])>35) return null;
  const at=d=>surfaceBelow(map,self.x+away*d,self.y+370,self.z,35);
  const shelf=d=>{
    const step=at(d);
    return level(step) && step.start[1]-self.y>=210 && step.start[1]-self.y<=270 &&
      step===at(d-55) && step===at(d+55);
  };
  const space=room(floor,self.x,away);
  if (space<0) return null;
  if (self.professionId==='LK' && foe.professionId==='LK') {
    const next=joinedFloor(map,floor,away);
    if (self.superArmor && next && gap<=450 && (!level(floor) || !level(next)) &&
        Math.abs(self.y-foe.y)<155 && room(next,self.x,away)>=495 &&
        normalFloor(at(540)) && normalFloor(at(680))) return {sign:away,dash:true};
    if (self.lineId!==foe.lineId || !level(floor)) return null;
    // A dash would overshoot a short shelf. When we are already
    // underneath its inner lip, a vertical jump can reach it too.
    if (shelf(260)) return {sign:away};
    if (space<625 && shelf(200) && foe.mp<100 && at(0)===at(200)) return {sign:0};
    if (gap>=420 && space<625 && at(0)===floor) return {sign:0};
  }
  if (self.professionId!=='RF' || !level(floor)) return null;
  if (foe.professionId==='RF' && space<120 && gap>=425 && Math.abs(self.y-foe.y)<150)
    return shelf(260) ? {sign:away} : at(0)===floor ? {sign:0} : null;
  if (foe.professionId==='LK' && foe.y-self.y>=215 && foe.y-self.y<=260 &&
      gap<400 && space>=600 && space<800 && at(545)===floor) return {sign:away,dash:true};
  // If both fighters are pinned to the same edge, keep the ground
  // response to the roll instead of trying to dash over GM's head.
  if (foe.professionId==='GM' && space<90 && gap>=100 && gap<300 && self.lineId===foe.lineId &&
      shelf(260) && at(385)===at(260)) return {sign:away,dash:true};
  return null;
}

export function createStandupJump() {
  let waiting,plan;
  function reset() { waiting=plan=null; return null; }
  function keys(self,foe,map,tick,previous,advantage) {
    if (!advantage?.paid || !advantage.protected || advantage.groundFire || !map?.lines ||
        self.skillId!=null || foe.skillId!=null || self.worldStop>0 || self.hitStop>0 ||
        self.inputLock>0 || self.canNotJumpTime>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || foe.superArmor || !foe.invincible || !foe.grounded ||
        Math.abs(self.z-foe.z)>35 || self.downForce) return reset();
    if (!plan) {
      if (!self.grounded || !idle(self.state) || Math.abs(self.vx)>1 || previous.length ||
          self.canNotAttackTime>0 || !down(foe.state) || foe.animationTime>.7) return reset();
      if (!waiting || waiting.last!==tick-1 || waiting.floor!==self.lineId || waiting.target!==foe.lineId)
        waiting={start:tick,last:tick,floor:self.lineId,target:foe.lineId};
      waiting.last=tick;
      if (tick-waiting.start<20) return null;
      const jump=route(self,foe,map);
      if (!jump) return null;
      waiting=null;
      const key=jump.sign>0?'RIGHT':'LEFT';
      plan={...jump,key,start:tick,last:tick,floor:self.lineId};
      return jump.sign ? [key] : ['UP'];
    }
    const {key,sign,dash,floor}=plan,age=tick-plan.start;
    if (plan.last!==tick-1 || age>45) return reset();
    plan.last=tick;
    if (sign && age<=(dash?3:1)) {
      if (!self.grounded || self.lineId!==floor || self.facing!==sign || !down(foe.state)) return reset();
      if (dash && age===1 && ['RSI_WALK','RSI_DASH'].includes(self.state)) return [];
      if (dash && age===2 && (idle(self.state) || self.state==='RSI_DASH_END')) return [key];
      if (self.state!==(dash?'RSI_DASH':'RSI_WALK') || previous.includes('UP')) return reset();
      return [key,'UP'];
    }
    if (self.grounded || !['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    if (!sign) return [];
    // Brake a long fall before the landing. Short jumps have already
    // handed control back to the ground decision by this point.
    return age<40 ? [key] : [sign>0?'LEFT':'RIGHT'];
  }
  return {keys,reset};
}
