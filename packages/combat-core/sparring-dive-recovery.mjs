import {clearRunway} from './sparring-armor-standoff.mjs';

// An airborne pursuer can change the threat estimate just as LK
// presses Down. Complete the rebound while the retreat is still held.
// Lower the next arc and turn on its Up tap to avoid overshooting.
export function createRetreatDive() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!exchange?.paid || exchange.groundFire || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.state!=='RSI_DASH_JUMP' || self.grounded || self.lastTouchLineId==null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
        self.canNotJumpTime>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || held.length!==1) return reset();
    if (run) {
      const {dir,key}=run;
      if (tick!==run.last+1 || map!==run.map || self.lastTouchLineId!==run.line ||
          held[0]!==key) return reset();
      run.last=tick;
      if (run.lower) {
        reset();
        return self.downForce && previous.includes('DOWN') ? [dir>0?'LEFT':'RIGHT','UP'] : null;
      }
      if (tick-run.start>8 || foe.skillId!=null || self.vx*dir<1000 ||
          (self.x-foe.x)*dir<580) return reset();
      if (!self.downForce && self.vy>0 && self.y-run.y>=65 && !previous.includes('DOWN')) {
        run.lower=true;
        return [key,'DOWN'];
      }
      return null;
    }
    if (!self.downForce || self.vy>=0 || self.jumpOnLanding || previous.length!==2 ||
        !previous.includes('DOWN') || foe.skillId!=null || foe.state!=='RSI_DASH_JUMP' ||
        foe.grounded || self.lastTouchLineId!==foe.lastTouchLineId) return null;
    const dir=Math.sign(self.x-foe.x),key=dir>0?'RIGHT':'LEFT';
    if (held[0]!==key || !previous.includes(key) || self.facing!==dir || foe.facing!==dir ||
        self.vx*dir<1000 || foe.vx*dir<1000 || Math.abs(self.z-foe.z)>30 ||
        Math.abs(self.y-foe.y)>180) return null;
    const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
    if (!floor || self.y-floor.start[1]<30 || self.y-floor.start[1]>145) return null;
    const launch={x:self.x,y:floor.start[1],z:self.z,lineId:floor.lineId};
    if (!clearRunway(launch,map,dir,520)) return null;
    run={dir,key,map,line:floor.lineId,y:launch.y,start:tick,last:tick};
    return [key,'UP'];
  }
  return {keys,reset};
}
