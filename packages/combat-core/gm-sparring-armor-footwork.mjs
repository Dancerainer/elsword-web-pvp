import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
// When the two dash speeds match, a straight run ends at the lip.
// Take a shelf ahead, then reverse over the chase only when the lower
// deck continues underneath and a second step protects the turn.
export function createGmChaseEscape() {
  let turn;
  function reset() {turn=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    // A pursuer can jump straight up under a short upper perch.
    // Cross above the slash while the dash still has a takeoff.
    if (foe.professionId==='GM' && !foe.superArmor && !foe.grounded && foe.state==='RSI_JUMP_UP' &&
        self.state==='RSI_DASH' && self.grounded && self.lineId!=null && self.canNotJumpTime<=0 &&
        self.facing===Math.sign(foe.x-self.x) && Math.abs(self.z-foe.z)<25 &&
        self.y-foe.y>240 && self.y-foe.y<430 && foe.vy>800 && Math.abs(foe.vx)<90 &&
        Math.abs(self.x-foe.x)>150 && Math.abs(self.x-foe.x)<290 && !self.buffControls?.jumpBlock &&
        held.includes(key(self.facing)) && !previous.includes('UP') && map?.lines) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const landing=surfaceBelow(map,self.x+850*self.facing,self.y+30,self.z,20);
      if (normalFloor(floor) && floor.end[0]-floor.start[0]<335 &&
          normalFloor(landing) && Math.abs(self.y-landing.start[1]-480)<10 &&
          Math.abs(landing.start[1]-landing.end[1])<8) {
        reset();
        return [key(self.facing),'UP'];
      }
    }
    if (foe.professionId!=='GM' || !foe.superArmor || !map?.lines || self.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.downForce ||
        self.manaBreak?.active || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.buffControls?.jumpBlock || Math.abs(self.z-foe.z)>25) return reset();
    if (!turn) {
      if (!self.grounded || self.lineId==null || !foe.grounded || self.state!=='RSI_DASH' ||
          self.facing!==foe.facing || self.facing!==Math.sign(self.x-foe.x) ||
          self.canNotJumpTime>0 || previous.includes('UP') || !held.includes(key(self.facing))) return null;
      const gap=Math.abs(self.x-foe.x);
      const stepAt=dx=>{
        const step=surfaceBelow(map,self.x+dx*self.facing,self.y+305,self.z,20);
        return normalFloor(step) && Math.abs(step.start[1]-self.y-240)<8 &&
          Math.abs(step.end[1]-step.start[1])<5 ? step : null;
      };
      if (self.lineId===foe.lineId && gap>270 && gap<480 &&
          (foe.state==='ESI_A_SGM_DRASTIC_CHARGE_LOOP' || foe.state==='RSI_DASH')) {
        const shelf=stepAt(550);
        if (shelf && shelf.end[0]-shelf.start[0]>310) {
          // If the pursuer is only running, prefer the ground while
          // there is still another full dash beyond the shelf.
          const floor=map.lines.find(l=>l.lineId===self.lineId);
          const edge=self.facing>0?'end':'start';
          if (foe.state!=='RSI_DASH' || gap>420 && normalFloor(floor) &&
              (floor[edge][0]-shelf[edge][0])*self.facing<310) return [key(self.facing),'UP'];
        }
      }
      if (foe.state!=='RSI_DASH' || gap<=525 || gap>=745 || Math.abs(self.y-foe.y-240)>=8) return null;
      // Keep running on an open lane. A premature reversal jumps
      // straight into the opponent climbing from below.
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || floor.end[0]-floor.start[0]>480 || foe.mp>=70) return null;
      const step=stepAt(-150);
      if (!step || step.end[0]-step.start[0]<280 ||
          surfaceBelow(map,self.x-800*self.facing,foe.y+60,self.z,20)?.lineId!==foe.lineId) return null;
      turn={map,dir:-self.facing,start:frame,line:step.lineId,last:frame-1};
    }
    const age=frame-turn.start,back=key(turn.dir);
    if (turn.map!==map || frame!==turn.last+1 || age>38 || self.lineId===turn.line ||
        !['RSI_DASH','RSI_DASH_END','RSI_WAIT','RSI_WALK','RSI_DASH_JUMP'].includes(self.state)) return reset();
    turn.last=frame;
    // Release the old dash before tapping the reverse direction twice.
    if (age===0 || age===2) return [];
    if (age>=4 && self.state==='RSI_DASH' && self.facing===turn.dir && self.canNotJumpTime<=0) return [back,'UP'];
    return [back];
  }
  return {keys,reset};
}

// Take the air over a low-MP RF jab. Against a mirror, charge only
// with a full break in reserve and a closing trajectory.
export function gmDashIntercept(self,foe,held,cast) {
  if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null ||
      foe.invincible || foe.superArmor || Math.abs(self.z-foe.z)>=25 ||
      self.facing!==-foe.facing || self.facing!==Math.sign(foe.x-self.x)) return null;
  const gap=Math.abs(foe.x-self.x),closing=-foe.vx*self.facing;
  if (foe.grounded && foe.lineId===self.lineId && foe.state==='RSI_DASH' &&
      self.vx*self.facing>740 && closing>740 && foe.mp<20 && held.includes('Z')) {
    if (foe.professionId==='RF' && self.mp<20 && gap>370 && gap<530 &&
        !self.buffControls?.jumpBlock && self.canNotJumpTime<=0)
      return gap>460?[key(self.facing)]:[key(self.facing),'UP'];
    if (foe.professionId==='GM' && !self.superArmor && self.mp>=145 && gap>520 && gap<620)
      return cast(self,'charge',100);
  }
  if (foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && self.lineId===foe.lastTouchLineId &&
      gap>260 && gap<405 && Math.abs(self.z-foe.z)<20 && closing>1100 && foe.vy>0 &&
      foe.y-self.y>0 && foe.y-self.y<120 && !self.superArmor && foe.mp<100 && self.mp>=170 &&
      held.every(k=>k==='LEFT' || k==='RIGHT' || k==='Z')) return cast(self,'charge',100);
  return null;
}

const supportedStates=new Set(['RSI_WAIT','RSI_WALK','RSI_JUMP_LANDING','RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_DOWN']);

// Use a single jump and short changes of direction on a high refuge.
// Save the edge of the platform and the last second for the return.
export function createGmArmorFootwork() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,foe,map,frame,previous,advantage) {
    if (!advantage?.paid || advantage.groundFire || foe.professionId!=='LK' || !foe.superArmor ||
        self.skillId!=null || foe.skillId!=null || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
        !supportedStates.has(self.state) || Math.abs(self.z-foe.z)>35 || self.hp<=0 || foe.hp<=0) return reset();
    const armor=foe.buffs?.find(b=>b.templateId===18);
    const remaining=armor?.finalizers?.find(t=>t.kind==='time')?.remaining;
    if (!(remaining>0)) return reset();
    if (!plan) {
      if (remaining<2 || self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
          previous.includes('UP') || self.canNotJumpTime>0 || Math.abs(self.vx)>20 ||
          foe.vy>=0 || self.y-foe.y<320 || Math.abs(foe.x-self.x)>350) return null;
      const line=map?.lines?.find(l=>l.lineId===self.lineId);
      // On an oblique ledge, use the depth component of the runway.
      // Feint as LK passes underneath in the same direction. Leave
      // the backward pass free for a turn and a potential drop.
      if (normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
          Math.abs(line.start[2]-line.end[2])>45 && self.y-foe.y>450 && foe.vx*self.facing>600 &&
          [line.start,line.end].every(tip=>Math.hypot(self.x-tip[0],self.z-tip[2])>=300) &&
          !map.lines.some(l=>l!==line && l.start[0]<self.x+150 && l.end[0]>self.x-150 &&
             Math.max(l.start[1],l.end[1])>self.y && Math.min(l.start[1],l.end[1])<self.y+410)) return ['UP'];
      if (!normalFloor(line) || Math.abs(line.start[1]-line.end[1])>8 ||
          Math.abs(line.start[2]-line.end[2])>25 ||
          self.x-line.start[0]<300 || line.end[0]-self.x<300 ||
          map.lines.some(l=>l!==line && l.start[0]<self.x+250 && l.end[0]>self.x-250 &&
              Math.max(l.start[1],l.end[1])>self.y && Math.min(l.start[1],l.end[1])<self.y+410)) return null;
      const outward=Math.sign(self.x-(line.start[0]+line.end[0])/2) || self.facing;
      plan={frame,line,x:self.x,y:self.y,outward,dir:-1};
      return ['UP'];
    }
    if (frame!==plan.frame+1 || !map?.lines?.includes(plan.line) || plan.y-foe.y<285 ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==plan.line.lineId ||
        Math.abs(self.x-plan.x)>220 || self.y<plan.y-10) return reset();
    plan.frame=frame;
    const dx=(self.x-plan.x)*plan.outward;
    if (remaining<1.05) {
      if (Math.abs(dx)<=6 || self.state==='RSI_WAIT' && Math.abs(dx)<15) return reset();
      return [key(-Math.sign(dx)*plan.outward)];
    }
    if (dx< -80) plan.dir=1;
    if (dx>40) plan.dir=-1;
    return [key(plan.dir*plan.outward)];
  }
  return {keys,reset};
}
