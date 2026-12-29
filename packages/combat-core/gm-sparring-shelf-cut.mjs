import {normalFloor} from './sparring-lane-navigation.mjs';

// A dash from below a projecting shelf has to start rising sooner than a
// standing jump. Brake the dash and turn back while there is still room
// to hit the incoming knight and land both fighters on the lower floor.
function openLanding(map,self,dir) {
  const lower=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(lower) || Math.abs(lower.start[1]-lower.end[1])>8 ||
      Math.abs(lower.start[2]-lower.end[2])>25 ||
      (dir>0?lower.end[0]-self.x:self.x-lower.start[0])<600) return false;
  const ceiling=map.lines.filter(l=>normalFloor(l) && l.lineId!==lower.lineId &&
    Math.abs(l.start[2]-self.z)<=35 && Math.abs(l.end[2]-self.z)<=35 &&
    Math.max(l.start[1],l.end[1])>self.y+40 && Math.min(l.start[1],l.end[1])<self.y+450 &&
    l.start[0]<=Math.max(self.x,self.x+dir*500) && l.end[0]>=Math.min(self.x,self.x+dir*500));
  if (ceiling.length!==1) return false;
  const shelf=ceiling[0], rise=shelf.start[1]-self.y;
  const lip=(dir>0?shelf.end[0]-self.x:self.x-shelf.start[0]);
  return Math.abs(shelf.start[1]-shelf.end[1])<=8 && rise>=245 && rise<=270 && lip>=55 && lip<=105;
}

export function createGmShelfCut() {
  let jump;
  function reset() { jump=null; return null; }
  function keys(self,foe,map,frame,previous,held,exchange) {
    if (!exchange?.paid || exchange.protected || exchange.groundFire || exchange.cautious ||
        self.professionId!=='GM' || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop>0 || self.inputLock>0 || self.worldStop>0 ||
        self.canNotAttackTime>0 || self.buffControls?.inputBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || foe.grounded || foe.state!=='RSI_DASH_JUMP' ||
        foe.downForce || foe.skillId!=null || foe.invincible || foe.forceInvincible>0 ||
        foe.superArmor || foe.hitStop>0 || foe.worldStop>0 || Math.abs(foe.z-self.z)>25 ||
        held.some(k=>!['LEFT','RIGHT','UP','Z'].includes(k))) return reset();
    const dir=jump?.dir??self.facing, gap=(foe.x-self.x)*dir;
    if (foe.facing!==-dir || foe.vx*dir>-1150 || foe.vx*dir<-1350) return reset();
    const away=dir>0?'LEFT':'RIGHT', forward=dir>0?'RIGHT':'LEFT';
    if (!jump) {
      const height=foe.y-self.y;
      if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null || !map?.lines ||
          foe.lastTouchLineId!==self.lineId || self.canNotJumpTime>0 || previous.includes('UP') ||
          held.length!==1 || held[0]!==forward || self.vx*dir<760 || self.vx*dir>875 ||
          gap<465 || gap>510 || height<180 || height>255 || foe.vy<1200 || foe.vy>1800 ||
          !openLanding(map,self,dir)) return null;
      jump={start:frame,last:frame,map,dir,floor:self.lineId};
      return [away,'UP'];
    }
    const age=frame-jump.start;
    if (frame!==jump.last+1 || jump.map!==map || age>7 || self.grounded ||
        self.lastTouchLineId!==jump.floor || foe.lastTouchLineId!==jump.floor ||
        self.state!==(age===1?'RSI_DASH_JUMP':'RSI_JUMP_UP') || self.vy<=0 ||
        gap<120 || gap>510) return reset();
    jump.last=frame;
    if (age<3) return [away];
    if (age<7) return [forward];
    reset();
    if (self.facing!==dir || previous.includes('Z') || gap>330 || foe.y-self.y>205) return null;
    return ['Z'];
  }
  return {keys,reset};
}
