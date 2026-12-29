import {knightArmorRemaining} from './sparring-armor-standoff.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// When both knights withdraw under Iron Body, a low ramp gives LK
// room for a vertical feint. Only drift uphill once the opponent has
// committed to moving farther away and the landing stays on the ramp.
export function createLkRampFootwork() {
  let watch;
  function reset() { watch=null; return null; }
  function keys(self,foe,map,frame,previous,held) {
    if (self.professionId!=='LK' || foe.professionId!=='LK' || !self.superArmor || !foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || !map?.lines || held.length || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.invincible || self.forceInvincible>0 || Math.abs(self.z-foe.z)>35 ||
        knightArmorRemaining(self)<1.8 || knightArmorRemaining(foe)<1.8) return reset();
    const dx=foe.x-self.x,sign=Math.sign(dx),gap=Math.abs(dx);
    const departing=!foe.grounded && foe.state==='RSI_DASH_JUMP' &&
      foe.facing===sign && foe.vx*sign>900 && gap>=1050;
    if (watch && (watch.last!==frame-1 || watch.map!==map || watch.sign!==sign)) reset();
    if (watch?.jump) {
      if (!departing || self.grounded || self.state!=='RSI_JUMP_UP' || self.vy<=0 ||
          self.lastTouchLineId!==watch.line.lineId || Math.abs(self.x-watch.x)>15 ||
          frame-watch.jump>22 || !map.lines.includes(watch.line)) return reset();
      watch.last=frame;
      if (self.y-watch.y<160 || gap<1200) return null;
      reset();
      return [sign>0?'RIGHT':'LEFT'];
    }
    if (!self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.lineId==null ||
        self.canNotJumpTime>0 || Math.abs(self.vx)>5 || previous.length || self.facing!==-sign)
      return reset();
    const line=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(line) || sign*(line.end[1]-line.start[1])<60 ||
        Math.abs(line.start[2]-line.end[2])>25 || (line[sign>0?'end':'start'][0]-self.x)*sign<215)
      return reset();
    if (watch?.line!==line) watch={map,line,sign,start:frame};
    watch.last=frame;
    if (frame-watch.start<10 || !departing) return null;
    const path=retreatLane(map,self,sign);
    const from=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
    if (!path?.lines.has(from) || ![0,70,140].every(dx=>
        surfaceBelow(map,self.x+sign*dx,self.y+400,self.z,25)===line)) return reset();
    Object.assign(watch,{jump:frame,x:self.x,y:self.y});
    return ['UP'];
  }
  return {keys,reset};
}
