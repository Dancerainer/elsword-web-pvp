import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const level=(line,z)=>normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<=30;
const room=(line,x,sign)=>((sign>0?line.end:line.start)[0]-x)*sign;

// A roll can reach under RF's first perch. When there is no room to
// retreat, cross over the downed opponent on two successive steps.
function climb(self,foe,map) {
  const sign=Math.sign(foe.x-self.x), gap=Math.abs(foe.x-self.x);
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const base=map.lines.find(l=>l.lineId===foe.lineId);
  if (gap<400 || gap>750 || self.y-foe.y<215 || self.y-foe.y>265 ||
      !level(floor,self.z) || !level(base,self.z) || Math.abs(floor.start[1]-self.y)>10 ||
      Math.abs(base.start[1]-foe.y)>10 || room(floor,self.x,-sign)>90 ||
      room(floor,self.x,sign)<90 || floor.end[0]-floor.start[0]>420) return null;

  // RF's dash jump covers about 520 units on a 240-unit step. Check the
  // landing width as well as the deck beyond it before leaving the lip.
  const step=(x,y)=>{
    const at=d=>surfaceBelow(map,x+d*sign,y+355,self.z,35);
    const next=at(520);
    if (!level(next,self.z) || next.start[1]-y<225 || next.start[1]-y>255 ||
        at(475)!==next || at(565)!==next) return null;
    return next;
  };
  const middle=step(self.x,self.y);
  if (!middle) return null;
  const deck=step(self.x+520*sign,middle.start[1]);
  if (!deck || room(deck,self.x,sign)<1550 || room(deck,self.x,-sign)<-900) return null;
  return {floor,middle,deck,sign,key:sign>0?'RIGHT':'LEFT',center:(deck.start[0]+deck.end[0])/2};
}

export function createRfRunwayFeint() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,foe,map,tick,previous) {
    if (!map?.lines || self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
        self.manaBreak?.pendingDown || self.canNotJumpTime>0 || Math.abs(self.z-foe.z)>30 ||
        !foe.invincible || !foe.grounded || foe.superArmor || foe.skillId!=null) return reset();
    const down=foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING';
    if (!plan) {
      if (!down || foe.professionId!=='RF' || !self.grounded || self.state!=='RSI_WAIT' ||
          !(self.animationTime>=.2) || previous.length) return null;
      plan=climb(self,foe,map);
      if (!plan) return null;
      plan.start=plan.last=tick;
      return [plan.key];
    }
    const {floor,middle,deck,sign,key,center}=plan, age=tick-plan.start;
    if (tick!==plan.last+1 || age>80 || self.facing!==sign || !map.lines.includes(middle) ||
        !map.lines.includes(deck) || !down && !foe.state.startsWith('RSI_STANDUP_ROLLING_')) return reset();
    plan.last=tick;
    if (age<=3) {
      if (!down || !self.grounded || self.lineId!==floor.lineId || !map.lines.includes(floor)) return reset();
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===2 && self.state==='RSI_WAIT') return [key];
      if (age===3 && self.state==='RSI_DASH' && !previous.includes('UP')) return [key,'UP'];
      return reset();
    }
    if (!previous.includes(key)) return reset();
    if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.vx*sign>0 ? [key] : reset();
    if (self.state!=='RSI_DASH') return reset();
    if (!plan.rebound && self.lineId===middle.lineId && down && !previous.includes('UP') &&
        room(middle,self.x,sign)>=25 && room(deck,self.x+520*sign,-sign)>100 &&
        room(deck,self.x+520*sign,sign)>340) {
      plan.rebound=true;
      return [key,'UP'];
    }
    // Brake before mid-deck so RF can turn back without leaving the platform.
    if (!plan.rebound || self.lineId!==deck.lineId || (center-self.x)*sign<=150 ||
        room(deck,self.x,sign)<280) return reset();
    return [key];
  }
  return {keys,reset};
}
