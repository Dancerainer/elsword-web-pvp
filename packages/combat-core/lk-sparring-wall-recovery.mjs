import {normalFloor} from './sparring-lane-navigation.mjs';

const lift='RSI_DASH_COMBO_X',spike='RSI_JUMP_COMBO_X';
const key=dir=>dir>0?'RIGHT':'LEFT';

// An extra Z at the end of Vitality can push the opponent over the
// knockdown limit. At a wall the dash launcher can intercept the slide
// early. Give jump X room by steering away during the rise.
function trapped(self,foe,map) {
  if (self.state!=='RSI_COMBO_ZZ' || self.wayOfSword?.state!==-1 ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state) ||
      Math.abs(foe.z-self.z)>15 || Math.abs(foe.y-self.y)>5) return false;
  const kd=foe.knockdown,after=kd?.now+Math.max(0,kd?.pending??0);
  if (!(kd?.max>0 && after>=.92*kd.max && after<kd.max)) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  const wall=(dir>0?map?.bounds?.max:map?.bounds?.min)?.[0];
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || gap<50 || gap>115 ||
      Math.abs(floor.start[1]-floor.end[1])>6 || Math.abs(floor.start[2]-floor.end[2])>18) return false;
  const [begin,end]=dir>0?[floor.start,floor.end]:[floor.end,floor.start];
  return Math.abs(end[0]-wall)<2 && (wall-self.x)*dir>=135 &&
    (wall-self.x)*dir<=285 && (self.x-begin[0])*dir>=165 &&
    !map.lines.some(l=>normalFloor(l) && l!==floor && (wall-l.start[0])*dir>=-15 &&
      (wall-(dir>0?l.end:l.start)[0])*dir<265 && l.start[1]>self.y && l.start[1]<self.y+490 &&
      Math.abs(l.start[2]-self.z)<25);
}

export function createWallRecovery() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,frame,previous,events) {
    if (!route && self.state!=='RSI_COMBO_ZZ') return null;
    if (foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 || self.inputLock ||
        self.skillId!=null || foe.skillId!=null || self.worldStop || foe.worldStop ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        !foe.state.startsWith('RSI_DAMAGE_') || self.canNotAttackTime>0) return reset();
    const hit=state=>events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.amount>0 && !e.guarded && !e.countered && e.origin?.state===state);
    if (!route) {
      if (!trapped(self,foe,map) || !hit(self.state)) return null;
      route={dir:self.facing,target:foe.id,start:frame,last:frame-1,y:self.y,base:self.lineId,map};
    }
    const p=route,f=key(p.dir);
    if (p.target!==foe.id || p.map!==map || frame!==p.last+1 || frame-p.start>115 ||
        Math.abs(self.x-foe.x)>290 || self.grounded && self.lineId!==p.base) return reset();
    p.last=frame;
    if (hit(lift)) p.launch??=frame;
    if (hit(spike)) p.hit=true;
    if (self.state===lift) return p.launch && frame-p.launch>=7 && !previous.includes(f) ? [f] : [];
    if (!p.launch) {
      if (frame-p.start>25 || !self.grounded || self.facing!==p.dir) return reset();
      return self.state==='RSI_DASH' ? [f,'X'] : previous.includes(f)?[]:[f];
    }
    if (self.grounded) {
      if (!p.air) return previous.includes('UP')?[]:['UP'];
      if (!p.hit || self.canNotAttackTime) return reset();
      if (self.state==='RSI_COMBO_Z') return reset();
      return previous.includes('Z')?[]:[f,'Z'];
    }
    p.air=true;
    if (self.state===spike) return ['DOWN'];
    if (!['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return reset();
    return self.y-p.y<120 && self.vy>0 ? [key(-p.dir)] : ['DOWN','X'];
  }
  return {keys,reset};
}
