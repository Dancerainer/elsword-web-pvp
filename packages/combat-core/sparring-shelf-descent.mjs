import {clearDropDeck,joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {STANDUP_INPUT_STATES} from './standup-policy.mjs';

const flat = (line,z) => normalFloor(line) && line.start[0]<line.end[0] &&
  Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<=30;

// A shelf can begin just beyond the fighter's feet. Down cannot reach
// it from here. Allow for the extra drift of an established outward dash
// and only commit when the landing lane is clear all the way across.
export function createShelfDescent() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,opponent,map,tick,previous) {
    if (!opponent.grounded || !opponent.invincible || !STANDUP_INPUT_STATES.has(opponent.state) ||
        opponent.skillId!=null || self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || Math.abs(self.z-opponent.z)>35) return reset();
    if (plan) {
      const {last,start,upper,lower,key,serial,away,edge,running}=plan;
      if (tick!==last+1 || tick-start>(running?40:32) || serial!==opponent.stateSerial || opponent.lineId!==upper ||
          !previous.includes(key) || self.facing!==away) return reset();
      if (self.grounded) {
        if (self.lineId!==upper || self.state!==(running?'RSI_DASH':'RSI_WALK')) return reset();
      } else {
        if (self.state!==(running?'RSI_DASH_JUMP':'RSI_JUMP_DOWN') ||
            self.lastTouchLineId!==lower || self.vy>0) return reset();
        // Release before the center of the shelf. Momentum carries the
        // fighter another few steps through the landing animation.
        if ((self.x-edge)*away>=(running?65:120)) { reset(); return []; }
      }
      plan.last=tick;
      return [key];
    }
    if (!self.grounded || self.lineId==null || self.lineId!==opponent.lineId ||
        self.canNotJumpTime>0 ||
        opponent.animationTime>.30 || Math.abs(self.y-opponent.y)>15 || !map?.lines) return null;
    const gap=self.x-opponent.x, away=Math.sign(gap);
    if (!away) return null;
    const key=away>0?'RIGHT':'LEFT';
    // A sliding Knight on a short deck can recover in range of the
    // lip. Keep moving while the two fighters are still separating.
    const running=self.state==='RSI_DASH' && self.professionId==='RF' && opponent.professionId==='LK';
    if (running) {
      if (self.facing!==away || !previous.includes(key) || self.vx*away<700 || self.vx*away>820 ||
          opponent.vx*away>-350 || Math.abs(gap)>470 || opponent.animationTime>.15) return null;
    } else if (self.state!=='RSI_WAIT' || Math.abs(self.vx)>1 || previous.length || Math.abs(gap)>300) return null;
    const floor=map.lines.find(line=>line.lineId===self.lineId);
    if (!flat(floor,self.z) || joinedFloor(map,floor,away)) return null;
    const edge=(away>0 ? floor.end : floor.start)[0];
    const room=(edge-self.x)*away;
    if (running ? room<180 || room>405 : room<0 || room>=110) return null;
    const shelf=clearDropDeck(map,floor,away,running?335:300);
    if (!flat(shelf,self.z) || self.y-shelf.start[1]<220 || self.y-shelf.start[1]>260) return null;
    plan={last:tick,start:tick,upper:floor.lineId,lower:shelf.lineId,key,serial:opponent.stateSerial,away,edge,running};
    return [key];
  }
  return {keys,reset};
}
