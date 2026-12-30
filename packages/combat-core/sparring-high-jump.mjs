import {normalFloor} from './sparring-lane-navigation.mjs';

const horizontal = dir => dir>0 ? 'RIGHT' : 'LEFT';
const freeGround = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH','RSI_JUMP_LANDING']);
const freeAir = new Set(['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN']);
const motion = key => key==='LEFT'||key==='RIGHT'||key==='UP'||key==='DOWN';
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));

function deck(line,z) {
  if (!line || !normalFloor(line) || Math.abs(line.end[1]-line.start[1])>6 ||
      Math.abs(line.start[2]-z)>20 || Math.abs(line.end[2]-z)>20) return null;
  const lo=Math.min(line.start[0],line.end[0]), hi=Math.max(line.start[0],line.end[0]);
  if (hi-lo<180) return null;
  return {lo,hi,y:line.start[1],id:line.lineId};
}

function canMove(a) {
  return a.hp>0 && !(a.hitStop>0 || a.inputLock>0 || a.worldStop>0 || a.manaBreak?.active ||
    a.buffControls?.inputBlock || a.buffControls?.jumpBlock || a.buffControls?.dashBlock);
}

function choose(self,foe,map) {
  const gap=foe.x-self.x, rise=foe.y-self.y;
  const escape=foe.superArmor && !self.superArmor && Math.abs(rise)<75 && Math.abs(gap)>=225 && Math.abs(gap)<675;
  if (!escape && (rise<375 || rise>770 || Math.abs(gap)>680 || foe.superArmor ||
      foe.invincible || foe.forceInvincible>0 || !freeGround.has(foe.state))) return null;
  const base=deck(map.lines.find(line=>line.lineId===self.lineId),self.z);
  if (!base) return null;
  let best=null;
  for(const line of map.lines){
    // A single dash jump with a reversal can skip one intermediate level.
    const height=line.start[1]-self.y;
    if(height<375 || height>490)continue;
    const top=deck(line,self.z);
    if(!top)continue;
    const direct=!escape && top.id===foe.lineId;
    if(!direct && !escape && (foe.y-top.y<100 || foe.y-top.y>295))continue;
    const side=Math.sign(gap)||self.facing;
    const away=-side;
    const desired=escape?self.x+away*350:direct?foe.x-side*112:foe.x;
    const aim=clamp(desired,top.lo+70,top.hi-70),delta=aim-self.x;
    if(Math.abs(delta)>380 || escape && delta*away<150 ||
        !escape && !direct && Math.abs(foe.x-aim)>455)continue;
    const dir=escape?away:Math.abs(delta)<90?(self.x<(base.hi+base.lo)/2?1:-1):Math.sign(delta);
    const runway=dir>0?base.hi-self.x:self.x-base.lo;
    if(runway<55 || self.state==='RSI_DASH' && self.facing!==dir)continue;
    const score=Math.abs(aim-desired);
    if (!best || score<best.score)best={score,top,aim,dir,escape,direct};
  }
  return best;
}

// A player underneath the lip can spend a screen stop as we drop.
// Sidestep on the deck for a short read, then give the catch logic
// another chance. Never hold a skill, combo or jump for this footwork.
function guardStep(self,foe,map,held) {
  const height=self.y-foe.y, dx=self.x-foe.x;
  if(height<205 || height>550 || Math.abs(dx)>555 || self.superArmor ||
      !freeGround.has(foe.state) || foe.worldStop>0 || foe.invincible ||
      held.includes('UP') || (!foe.superArmor && foe.mp<100 && !(foe.awakening?.orbs>0)))return null;
  const upper=deck(map.lines.find(line=>line.lineId===self.lineId),self.z);
  if(!upper || upper.hi-upper.lo<380)return null;
  const direction=held.includes('RIGHT')?1:held.includes('LEFT')?-1:0;
  const room=direction>0?upper.hi-self.x:self.x-upper.lo;
  if(!held.includes('DOWN') && direction && room>=125)return null;
  const away=Math.sign(dx) || (self.x<(upper.lo+upper.hi)/2?1:-1);
  const aim=clamp(foe.x+away*410,upper.lo+100,upper.hi-100);
  if(Math.abs(aim-self.x)>35)return [horizontal(Math.sign(aim-self.x))];
  // At a short edge, feint inwards while keeping the height advantage.
  return [horizontal(self.x>(upper.hi+upper.lo)/2?-1:1)];
}

// In the simulator an air turn caps upward speed at normal jump speed,
// but switches to the slower free-jump fall. Delay the turn until the
// dash jump is close to that speed. An immediate reversal loses height.
export function readyForAirTurn(self,combatProfile,elapsed) {
  const profile=combatProfile?.(self);
  const limit=profile?.physics?.JUMP_SPEED*self.stats?.jumpSpeedMultiplier;
  const fall=profile?.physics?.G_ACCEL*(1+profile?.referenceSemantics?.dashJumpAdditionalGravityMultiplier)/60;
  // Physics advances one frame before the direction change. Turn on
  // the frame whose next vertical speed is nearest the normal limit.
  return Number.isFinite(limit+fall)?self.vy<=limit+1.5*fall:
    elapsed>=(self.professionId==='RF'?5:6);
}

export function createHighJump({combatProfile}={}) {
  let plan, retry, nextGuard,guardUntil;
  function reset(){plan=null;retry=-1;nextGuard=0;guardUntil=-1;}
  reset();
  function stop(frame,delay=25){plan=null;retry=frame+delay;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if(!map?.lines || !foe || !canMove(self) || foe.hp<=0 || Math.abs(self.z-foe.z)>35)
      return plan?stop(frame):null;
    if(plan && (frame!==plan.last+1 || foe.id!==plan.target || frame-plan.start>63))return stop(frame);
    if(!plan){
      if(!self.grounded || !foe.grounded || !freeGround.has(self.state) ||
          self.canNotJumpTime>0 || !held.every(motion) || previous.includes('UP'))return null;
      if(frame>=nextGuard || frame<=guardUntil){
        const step=guardStep(self,foe,map,held);
        if(step){
          if(frame>=nextGuard){guardUntil=frame+14;nextGuard=frame+55;}
          return step;
        }
      }
      if(frame<retry)return null;
      plan=choose(self,foe,map);
      if(!plan)return null;
      plan.target=foe.id;
      plan.start=frame;
      plan.base=self.lineId;
    }
    plan.last=frame;
    const {dir,top,escape,direct}=plan;
    const toward=horizontal(dir);
    if(self.grounded) {
      if(plan.takeoff!=null || self.lineId!==plan.base || frame-plan.start>6 ||
          !freeGround.has(self.state) || !foe.grounded || !held.every(motion) ||
          !escape && (foe.superArmor || foe.invincible || direct && foe.lineId!==top.id))return stop(frame);
      if(self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP')){
        plan.takeoff=frame;
        return [toward,'UP'];
      }
      return previous.includes(toward)?[]:[toward];
    }
    if(plan.takeoff==null || !freeAir.has(self.state) || self.downForce)return stop(frame);
    if(!plan.turned) {
      if(self.state!=='RSI_DASH_JUMP' || self.vy<=0)return stop(frame);
      if(readyForAirTurn(self,combatProfile,frame-plan.takeoff)){
        plan.turned=true;
        return [horizontal(-dir)];
      }
      return [toward];
    }
    if(self.state==='RSI_DASH_JUMP')return stop(frame);
    if(direct && (foe.lineId!==top.id || !foe.grounded || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.skillId!=null))return stop(frame);
    const gap=foe.x-self.x;
    // Slash on the rise. Starting at the crest can make the blade land
    // before its first active frame, particularly for RF.
    if(direct && self.vy>270 && self.y>=top.y-20 && self.y-top.y<55 && Math.abs(gap)<165 &&
        !previous.includes('Z') && !self.buffControls?.attackBlock && !(self.canNotAttackTime>0)){
      if(self.facing*gap<0)return [horizontal(Math.sign(gap))];
      stop(frame);
      return ['Z'];
    }
    const dx=plan.aim-self.x;
    if(!plan.brake && Math.abs(dx)<=62 && self.vx*dx>=0)plan.brake=true;
    return plan.brake?[]:[horizontal(Math.sign(dx))];
  }
  return {reset,keys};
}
