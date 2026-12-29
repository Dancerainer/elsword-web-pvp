import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining} from './sparring-armor-standoff.mjs';

const wait=a=>a.grounded&&['RSI_WAIT','ESSI_SWORD_WAIT'].includes(a.state)&&Math.abs(a.vx)<10;
const level=l=>normalFloor(l)&&l.end[0]>l.start[0]&&Math.abs(l.end[1]-l.start[1])<=6;
const horizontal=d=>d>0?'RIGHT':'LEFT';
const tip=(line,d)=>line[d>0?'end':'start'];
const axis=line=>(line.end[2]-line.start[2])/(line.end[0]-line.start[0]);

// The staggered shelves and the sloping floor beneath them can share
// their X/Z projection. Require a broad landing along the takeoff tangent.
function nextStep(map,self,line,dir) {
  const slope=axis(line);
  const at=x=>surfaceBelow(map,x,self.y+380,self.z+slope*(x-self.x),25);
  const mid=self.x+dir*245;
  const top=at(mid);
  if(!level(top)||top.start[1]-self.y<205||top.start[1]-self.y>260||
     Math.abs(axis(top)-slope)>.08||at(mid-45)!==top||at(mid+45)!==top)return null;
  return {top,dir,mid,line};
}

export function createLkDiagonalEscape(){
  let route,quiet=0,last;
  function reset(){route=null;quiet=0;return null;}
  function keys(self,foe,map,tick,previous){
    if(last+1!==tick)reset();
    last=tick;
    if(!map?.lines||foe.professionId!=='LK'||!foe.superArmor||self.skillId!=null||foe.skillId!=null||
       self.hp<=0||foe.hp<=0||self.manaBreak?.pendingDown||
       self.inputLock>0||self.hitStop>0||self.worldStop>0||self.downForce||self.buffControls?.inputBlock||
       self.buffControls?.dashBlock||self.manaBreak?.active)return reset();
    const remaining=knightArmorRemaining(foe);
    if(remaining<.25)return reset();
    if(!self.grounded){
      if(!route||tick-route.start>62||!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state))return reset();
      const {step}=route;
      if(!step)return self.lastTouchLineId===route.line.lineId?[]:reset();
      if(self.lastTouchLineId!==step.top.lineId&&self.lastTouchLineId!==step.line.lineId)return reset();
      return (step.mid-self.x)*step.dir>40?[horizontal(step.dir)]:[];
    }
    const line=map.lines.find(l=>l.lineId===self.lineId);
    if(!level(line)||Math.abs(axis(line))<.65||Math.abs(axis(line))>1.2)return reset();
    if(route){
      if(line!==(route.step?.top??route.line))return reset();
      if(self.state==='RSI_JUMP_LANDING'||wait(self)){
        // A pursuer who made the same height can cut the next rise.
        // Drop through the lip only onto a verified, walkable floor.
        if(!route.step&&foe.y>self.y-50){
          const below=surfaceBelow(map,self.x,self.y-25,self.z,25);
          if(!level(below)||self.y-below.start[1]>760||self.y-below.start[1]<200||
             previous.includes('DOWN'))return reset();
          reset();
          return ['DOWN'];
        }
        if(self.state==='RSI_JUMP_LANDING')return [];
      }
      if(!wait(self)||previous.includes('UP')||self.canNotJumpTime>0||remaining<1)return reset();
      if(route.step){
        const step=nextStep(map,self,line,route.step.dir)??nextStep(map,self,line,-route.step.dir);
        if(!step&&self.y-foe.y<300)return reset();
        route=step?{step,start:tick}:{line,start:tick};
      }else route.start=tick;
      return ['UP'];
    }
    const dir=Math.sign(foe.x-self.x);
    if(!dir||!wait(self)||self.canNotJumpTime>0||previous.length||remaining<2||
       (self.x-tip(line,-dir)[0])*dir>90||surfaceBelow(map,self.x,self.y+380,self.z,25)!==line)return reset();
    quiet++;
    // From an isolated high end, keep the lateral separation. Changing
    // altitude makes an approach from the lower shelf easier to spot.
    if(!self.superArmor&&self.y-foe.y>=250&&line.beforeLine===-1&&line.nextLine===-1&&
       line.end[0]-line.start[0]>=400&&Math.hypot(self.x-foe.x,self.z-foe.z)>=440){
      if(quiet<2)return null;
      route={line,start:tick};
      return ['UP'];
    }
    // A resource-rich rival can outlast our armor. Prefer the outside
    // stair when it is clear, even if the timers are not synchronized.
    if(self.superArmor && knightArmorRemaining(self)>1.2 && foe.mp>=100 &&
       wait(foe) && foe.lineId===line.lineId && Math.abs(self.y-foe.y)<20 &&
       !self.buffControls?.jumpBlock && !foe.invincible && !(foe.forceInvincible>0)){
      const step=nextStep(map,self,line,-dir);
      if(step){
        if(quiet<12)return null;
        route={step,start:tick};
        return ['UP'];
      }
    }
    // Equal Iron Body timers: vault over the waiting knight while the
    // crossing is protected, then climb until no higher step is reachable.
    if(!self.superArmor||Math.abs(knightArmorRemaining(self)-remaining)>.15||
       !foe.grounded||!(wait(foe)||foe.state==='RSI_WALK')||Math.abs(foe.y-self.y)>40||Math.abs(foe.x-self.x)>270)return reset();
    // Release the turn long enough to clear an earlier dash tap.
    if(quiet<24)return null;
    const step=nextStep(map,self,line,dir);
    if(!step)return reset();
    route={step,start:tick};
    return ['UP'];
  }
  return {keys,reset};
}
