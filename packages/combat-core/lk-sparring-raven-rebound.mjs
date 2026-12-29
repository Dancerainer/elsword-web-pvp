import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

const down = state=>/^RSI_DAMAGE_DOWN_/.test(state);
const flat = line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
  Math.abs(line.end[2]-line.start[2])<=20;

// The first jump needs to return to the same floor. The second must clear
// the lip and have room for both the landing and the forward slide.
function insideShelf(self,map,sign) {
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!flat(floor) || joinedFloor(map,floor,-sign)) return false;
  const origin=self.x*sign;
  const bounds=line=>[line.start[0]*sign-origin,line.end[0]*sign-origin].sort((a,b)=>a-b);
  const [rear,front]=bounds(floor);
  if (rear>0 || rear < -135 || front<1150) return false;
  let target=null;
  for (const line of map.lines) {
    if (line===floor || !normalFloor(line)) continue;
    const [near,far]=bounds(line);
    if (far < -20 || near>680 || Math.min(line.start[1],line.end[1])>self.y+365 ||
        Math.max(line.start[1],line.end[1])<=self.y) continue;
    if (!flat(line) || Math.abs(line.start[2]-self.z)>25 ||
        near<100 || near>420 || far<670 || line.start[1]-self.y<225 || line.start[1]-self.y>255) return false;
    target=line;
  }
  return target;
}

export function createLkRavenRebound() {
  let route;
  function reset() { route=null; }
  function cancel() { reset(); return null; }

  function keys(self,raven,map,frame,previous,advantage) {
    if (self.professionId!=='LK' || raven.professionId!=='RF' || !advantage?.paid ||
        !advantage.protected || advantage.groundFire || !self.superArmor ||
        !raven.grounded || raven.skillId!=null || Math.abs(self.z-raven.z)>25 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock) return cancel();
    const sign=Math.sign(raven.x-self.x);
    const toward=sign>0?'RIGHT':'LEFT';
    if (!route) {
      const gap=Math.abs(raven.x-self.x);
      const standing=self.state==='RSI_WAIT';
      if (!self.grounded || (!standing && self.state!=='ESSI_SWORD_WAIT') || self.facing!==-sign ||
          self.lineId==null || self.lineId!==raven.lineId || self.canNotJumpTime>0 ||
          previous.length || !down(raven.state) || raven.vx*sign<=0 ||
          raven.animationTime>.35 || gap<325 || gap>600) return null;
      const backward=raven.facing===-sign;
      if (backward && raven.state!=='RSI_DAMAGE_DOWN_FRONT') return null;
      if (standing && (!backward || raven.animationTime<.3)) return null;
      const shelf=insideShelf(self,map,sign);
      if (!shelf) return null;
      // From a normal stand, feint vertically. A second jump can close
      // the roll gap before RF's recovery protection has expired.
      if (standing) return ['UP'];
      route={sign,shelf,backward,x:self.x,y:self.y,floor:self.lineId,last:frame};
      return ['UP'];
    }
    if (frame!==route.last+1 || sign!==route.sign || raven.lineId!==route.floor ||
        !normalFloor(route.shelf) || raven.facing!==(route.backward?-sign:sign) || raven.vx*sign<0 ||
        (!self.grounded && self.lastTouchLineId!==route.floor && self.lastTouchLineId!==route.shelf.lineId) ||
        (!down(raven.state) && !(route.backward ? /^RSI_STANDUP_ROLLING_(FRONT|BACK)_BACK$/ :
          /^RSI_STANDUP_ROLLING_(FRONT|BACK)_FRONT$/).test(raven.state))) return cancel();
    route.last=frame;
    // Prime the first dash press on descent, release for one sample, and
    // confirm a real landing before committing the second tap and jump.
    if (self.state==='RSI_JUMP_UP') return [];
    if (self.state==='RSI_JUMP_DOWN') {
      if (self.y-route.y>70 || self.vy>=0 || previous.includes(toward)) return [];
      return [toward];
    }
    if (self.state==='RSI_JUMP_LANDING' && self.lineId===route.floor &&
        self.grounded && self.facing===sign) return [toward];
    if (self.state==='RSI_DASH' && self.lineId===route.floor &&
        self.facing===sign && !(self.canNotJumpTime>0)) return [toward,'UP'];
    if (self.state==='RSI_DASH_JUMP') {
      // Allow for the extra drift of a speed-boosted jump through landing.
      // The first sample still has ground speed. Recheck until release,
      // then end the route so deceleration cannot restart the dash input.
      const extra=Math.max(0,Math.abs(self.vx)-1250);
      if ((self.x-route.x)*sign<Math.max(150,425-extra*.48)) return [toward];
    }
    return cancel();
  }
  return {keys,reset};
}

// At a closed end, the shelf against the wall may be two jumps high.
// Cross to the inside shelf while RF is down. Turn back only after an
// actual landing and a roll toward the wall on the original floor.
export function createLkRavenWallClimb() {
  let route;
  function reset() { route=null; return null; }

  function start(self,foe,map,frame,previous) {
    const sign=Math.sign(foe.x-self.x);
    const gap=Math.abs(foe.x-self.x);
    if (!self.superArmor || self.state!=='ESSI_SWORD_WAIT' || !self.grounded ||
        self.lineId==null || foe.lineId!==self.lineId || previous.length || self.facing!==-sign ||
        foe.facing!==-sign || foe.state!=='RSI_DAMAGE_DOWN_FRONT' || Math.abs(foe.vx)>50 ||
        foe.animationTime>.55 || gap<600 || gap>800 || self.canNotJumpTime>0) return null;
    const base=map.lines.find(l=>l.lineId===self.lineId);
    if (!flat(base) || joinedFloor(map,base,-sign)) return null;
    const near=l=>(sign>0?l.start[0]:-l.end[0])-self.x*sign;
    const far=l=>(sign>0?l.end[0]:-l.start[0])-self.x*sign;
    if (near(base)<-110 || near(base)>0 || far(base)<1000) return null;
    const above=(l,h)=>flat(l) && Math.abs(l.start[1]-self.y-h)<=10 &&
      Math.abs(l.start[2]-self.z)<=20 && Math.abs(l.end[2]-self.z)<=20;
    const step=map.lines.find(l=>above(l,240) && near(l)>=370 && near(l)<=460 &&
      far(l)>=735 && far(l)>=gap+40 && far(l)-near(l)>=330);
    const top=map.lines.find(l=>above(l,480) && Math.abs(near(l)-near(base))<=5 &&
      far(l)>=385 && step && Math.abs(far(l)-near(step))<=40);
    if (!step || !top || map.lines.some(l=>l!==base && l!==step && l!==top &&
        normalFloor(l) && near(l)<730 && far(l)>0 && Math.min(l.start[1],l.end[1])<self.y+600 &&
        Math.max(l.start[1],l.end[1])>self.y && Math.abs(l.start[2]-self.z)<40)) return null;
    return {base,step,top,sign,lip:self.x*sign+near(step),last:frame-1,start:frame,launch:frame};
  }

  function keys(self,foe,map,frame,previous,advantage) {
    if (self.professionId!=='LK' || foe.professionId!=='RF' || !advantage?.paid ||
        !advantage.protected || advantage.groundFire || !map?.lines || !foe.grounded ||
        self.skillId!=null || foe.skillId!=null || Math.abs(self.z-foe.z)>25 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock) return reset();
    route??=start(self,foe,map,frame,previous);
    if (!route) return null;
    const {base,step,top,sign}=route;
    const rolling=foe.state==='RSI_STANDUP_ROLLING_FRONT_FRONT';
    if (frame!==route.last+1 || frame-route.start>96 || foe.lineId!==base.lineId ||
        ![base,step,top].every(l=>map.lines.includes(l)&&flat(l)) ||
        (!rolling && (route.returning || foe.state!=='RSI_DAMAGE_DOWN_FRONT'))) return reset();
    route.last=frame;
    if (!route.returning && self.grounded && self.lineId===step.lineId) {
      if (self.state==='RSI_DASH_JUMP_LANDING') return [];
      const runway=self.x*sign-route.lip;
      if (!rolling || (foe.x-self.x)*sign>=0 || runway<85 || runway>270 ||
          !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.canNotJumpTime>0) return reset();
      route.returning=true;
      route.launch=frame;
    }
    const from=route.returning?step:base, target=route.returning?top:step;
    // The floor under an airborne actor changes before the actual landing.
    if (self.grounded ? self.lineId!==from.lineId :
        self.lastTouchLineId!==from.lineId && self.lastTouchLineId!==target.lineId) return reset();
    const direction=route.returning?-sign:sign;
    const key=direction>0?'RIGHT':'LEFT';
    const age=frame-route.launch;
    if (age===1) return [];
    if (age<3) return [key];
    if (age<=5 && self.state==='RSI_DASH' && self.facing===direction && !(self.canNotJumpTime>0))
      return [key,'UP'];
    if (self.state!=='RSI_DASH_JUMP' || self.grounded) return reset();
    // The landing slide carries the first jump into the shelf. On the
    // return, continue through the landing on the closed wall side.
    if (!route.returning && (route.brake || route.lip-self.x*sign<=75)) {
      route.brake=true;
      return [];
    }
    return [key];
  }
  return {keys,reset};
}
