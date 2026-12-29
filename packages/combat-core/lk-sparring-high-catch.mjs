import {normalFloor} from './sparring-lane-navigation.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const level=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8;

// A late turn below a high shelf can put 8Z in range while leaving LK
// too low to land the next jab. Cancel the dash before passing the foe.
function approach(self,foe,map) {
  if (self.state!=='RSI_DASH_JUMP' || self.canNotAttackTime>0 || self.hitStop || self.worldStop || self.inputLock ||
      foe.state!=='RSI_JUMP_DOWN' || foe.grounded || foe.hitStop || foe.worldStop ||
      foe.vy>0 || foe.vy< -400 || Math.abs(foe.vx)>50 || Math.abs(foe.z-self.z)>15) return null;
  const sign=self.facing, gap=(foe.x-self.x)*sign;
  const travel=self.vx*sign/60;
  if (travel<20 || gap<travel || gap>1.75*travel || self.vy<1700 || self.vy>1930) return null;
  const base=map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
  const deck=map?.lines?.find(line=>line.lineId===foe.lastTouchLineId);
  if (!level(base) || !level(deck) || base===deck) return null;
  const height=deck.start[1], edge=sign>0?deck.end:deck.start;
  const room=(edge[0]-foe.x)*sign;
  if (room<0 || room>25 || height-base.start[1]<440 || height-base.start[1]>500 ||
      height-self.y<270 || height-self.y>330 || foe.y-height<70 || foe.y-height>120 ||
      Math.abs(edge[2]-self.z)>20 || (sign>0?deck.nextLine:deck.beforeLine)!==-1 ||
      deck.end[0]-deck.start[0]<300 || Math.abs(deck.end[2]-deck.start[2])>20) return null;
  return {sign,deck,height};
}

export function createHighEdgeCatch() {
  let route,follow;
  function reset() { route=follow=null; }
  function keys(self,foe,map,frame,previous,held,advantage) {
    // After ZZ the opponent may already be outside the lip. If the next
    // jab steps off too, catch the falling target before reaching the step.
    if (follow && (frame>follow.until || !map?.lines?.includes(follow.deck) || self.downForce ||
        foe.grounded && foe.lineId!==follow.deck.lineId || self.hp<=0 || foe.hp<=0 ||
        foe.invincible || foe.superArmor || self.skillId!=null || foe.skillId!=null ||
        self.grounded && self.lineId!==follow.deck.lineId)) follow=null;
    // An earlier fall during ZZ still has time to close the remaining
    // space. Interrupt only a third jab that already left the floor.
    if (follow && !self.grounded && self.state==='RSI_COMBO_ZZZ' && !foe.grounded &&
        foe.state==='RSI_DAMAGE_AIR_SMALL') follow.stepOff=frame;
    if (follow?.stepOff===frame-1 && self.state==='RSI_JUMP_DOWN' && !self.grounded &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<0 && self.facing===follow.sign &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !advantage?.protected && !advantage?.groundFire && !(foe.forceInvincible>0) &&
        !previous.includes('Z') && held.every(k=>k===key(follow.sign))) {
      const {sign,height}=follow;
      const gap=(foe.x-self.x)*sign;
      const step=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      follow=null;
      if (gap>0 && gap<=165 && self.y>=foe.y && self.y-foe.y<=95 && Math.abs(self.z-foe.z)<=20 &&
          level(step) && height-step.start[1]>=215 && height-step.start[1]<=265 &&
          foe.x>=step.start[0] && foe.x<=step.end[0]) return [key(sign),'Z'];
    }
    if (self.grounded || self.downForce || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || self.buffControls?.inputBlock ||
        advantage?.protected || advantage?.groundFire || held.some(k=>!['LEFT','RIGHT','DOWN','UP','Z'].includes(k))) {
      route=null;
      return null;
    }
    if (!route) {
      const lane=approach(self,foe,map);
      if (!lane || !held.includes(key(lane.sign))) return null;
      route={...lane,start:frame};
      return [key(-lane.sign)];
    }
    const {sign,deck,height,start}=route;
    const clearance=(foe.x-self.x)*sign;
    if (frame-start>25 || self.vy<=0 || self.y>height+20 || Math.abs(self.z-foe.z)>20 ||
        foe.lastTouchLineId!==deck.lineId || clearance<0 || clearance>115 ||
        !['RSI_JUMP_COMBO_Z','RSI_JUMP_UP'].includes(self.state)) {
      route=null;
      return null;
    }
    // Leave space for both bodies on the deck. Turn back for one slash,
    // and withhold Down until LK can actually touch the upper surface.
    if (self.state==='RSI_JUMP_COMBO_Z') return [];
    const rim=(sign>0?deck.end:deck.start)[0];
    const landing=foe.grounded || foe.y+foe.vy/60<=height+20;
    const crowded=landing && (rim-self.x)*sign<72+Math.abs(self.vx)/60;
    if (!route.turned && (clearance<60 || height-self.y>175 || crowded)) return [key(-sign)];
    if (self.facing!==sign) {
      route.turned=true;
      return [key(sign)];
    }
    if (previous.includes('Z')) return [];
    follow={sign,deck,height,until:frame+55};
    return ['Z'];
  }
  return {keys,reset};
}
