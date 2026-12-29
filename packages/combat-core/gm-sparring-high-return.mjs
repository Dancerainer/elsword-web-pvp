import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const level=line=>normalFloor(line) && line.end[0]>line.start[0] && Math.abs(line.start[1]-line.end[1])<=8;

// Measure both fighters along the upper floor. The shorter landing can
// be parallel to it in depth without being directly beneath GM.
function route(self,foe,map,previous,advantage) {
  if (!advantage?.paid || advantage.protected || advantage.cautious || !foe.superArmor ||
      !self.grounded || self.lineId==null || self.state!=='RSI_WAIT' || Math.abs(self.vx)>20 ||
      self.canNotJumpTime>0 || previous.length || foe.state!=='RSI_JUMP_UP' ||
      foe.vy<1000 || foe.vy>1700 || foe.mp>=80) return null;
  const remaining=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
  if (!(remaining>=10/60 && remaining<=17/60)) return null;
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  const down=upper?.nativeFields?.CAN_DOWN ?? upper?.CAN_DOWN;
  if (!level(upper) || [false,0,'FALSE'].includes(down?.symbol ?? down?.$symbol ?? down)) return null;
  const sign=Math.sign(foe.x-self.x);
  if (foe.facing!==-sign || foe.vx*sign> -450 || foe.vx*sign< -800) return null;
  const dx=upper.end[0]-upper.start[0],dz=upper.end[2]-upper.start[2];
  const length=Math.hypot(dx,dz),x=dx*sign/length,z=dz*sign/length;
  const distance=(foe.x-self.x)*x+(foe.z-self.z)*z;
  const edge=sign>0?upper.end:upper.start;
  // The turn, double tap and descent put GM about 260 units along
  // the lane when the knight reaches the top of his jump.
  if (Math.abs((foe.z-self.z)*x-(foe.x-self.x)*z)>24 || distance<320 || distance>435 ||
      (edge[0]-self.x)*x+(edge[2]-self.z)*z<350) return null;
  const at=d=>surfaceBelow(map,self.x+x*d,self.y,self.z+z*d,22);
  const floor=at(265);
  if (!level(floor) || at(175)!==floor || at(350)!==floor ||
      self.y-floor.start[1]<450 || self.y-floor.start[1]>510 ||
      foe.y>=floor.start[1] || floor.start[1]-foe.y>foe.vy*.2) return null;
  return {sign,upper,floor,x,z};
}

// Begin the drop during the last part of Iron Body. Cancel the air dash
// by turning back across the climbing knight, then use a falling Z only
// after the armor actually ends. A plain air Z leaves GM free to land.
export function createGmHighReturn() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,foe,map,frame,previous,advantage) {
    if (!plan && !foe.superArmor) return null;
    if (foe.professionId!=='LK' || foe.grounded || foe.skillId!=null || self.skillId!=null ||
        self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
        foe.invincible || foe.forceInvincible>0 || advantage?.groundFire) return reset();
    if (!plan) {
      const start=route(self,foe,map,previous,advantage);
      if (!start) return null;
      plan={...start,frame,startFrame:frame};
      return [key(plan.sign)];
    }
    const {upper,floor,sign,x,z}=plan;
    if (frame!==plan.frame+1 || frame-plan.startFrame>25 || !map?.lines?.includes(upper) || !map.lines.includes(floor) ||
        self.lineId!==upper.lineId || !['RSI_JUMP_UP','RSI_JUMP_COMBO_Z'].includes(foe.state) ||
        Math.abs((foe.z-self.z)*x-(foe.x-self.x)*z)>25) return reset();
    plan.frame=frame;
    if (self.grounded) {
      if (foe.state!=='RSI_JUMP_UP' || foe.vx*sign>0 || self.facing!==sign) return reset();
      if (self.state==='RSI_WALK') {
        if (Math.abs(self.vx)<30) return [key(sign)];
        plan.tap=true;
        return ['DOWN'];
      }
      if (self.state!=='RSI_WAIT' || !plan.tap) return reset();
      if (previous.includes('DOWN')) return [];
      plan.tap=false;
      return ['DOWN'];
    }
    const gap=(foe.x-self.x)*x+(foe.z-self.z)*z;
    const height=self.y-foe.y;
    if (height<120 || self.vy>0 || gap< -85 || !['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state))
      return reset();
    if (self.state==='RSI_DASH_JUMP' && height<=270) {
      if (Math.abs(gap)>75 || foe.superArmor || foe.lastTouchLineId!==floor.lineId) return reset();
      plan.turn=true;
    }
    if (!plan.turn) return [key(sign)];
    if (self.state==='RSI_DASH_JUMP' || self.vx*sign>=0) return [key(-sign)];
    if (height>205 || gap>15 || self.facing!==-sign || foe.superArmor || self.canNotAttackTime>0 ||
        previous.includes('Z') || surfaceBelow(map,self.x,self.y,self.z,25)!==floor) return reset();
    reset();
    return ['Z'];
  }
  return {keys,reset};
}
