import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const side=d=>d>0?'RIGHT':'LEFT';

// Project the target onto the same descending path in X/Z. A cross-up
// on a depth-changing slope can put a dash jump straight back on the
// ground. Let the step settle, then turn and jab during the stop.
function downhillTurn(a,b,map) {
  if (a.state!=='RSI_WAIT' || !a.grounded || a.lineId==null ||
      b.lastTouchLineId!==a.lineId || b.state!=='RSI_JUMP_DOWN' || b.grounded ||
      b.vy> -750 || b.facing!==-a.facing || b.vx*a.facing>=0) return;
  const dx=a.x-b.x,gap=dx*a.facing,rise=b.y-a.y;
  if (gap<18 || gap>36 || rise<90 || rise>145) return;
  const floor=map.lines.find(l=>l.lineId===a.lineId);
  if (!normalFloor(floor)) return;
  const width=floor.end[0]-floor.start[0],depth=floor.end[2]-floor.start[2];
  if (width<=0 || (floor.start[1]-floor.end[1])*a.facing<width*.4 ||
      Math.abs(depth)<width*.5 || Math.abs(a.z-b.z-depth*dx/width)>6 ||
      ((a.facing>0?floor.end:floor.start)[0]-a.x)*a.facing<50 ||
      ((b.facing>0?floor.end:floor.start)[0]-b.x)*b.facing<20) return;
  return {dir:a.facing,line:a.lineId,enemy:b.id,pose:b.stateSerial};
}

// A climbing jump Z can hit just as RF clears the upper lip. Check
// the actual elevated floor under both players and the defender's
// remaining travel before accelerating the descent.
function upperCatch(a,b,map,events) {
  if (a.state!=='RSI_JUMP_COMBO_Z' || a.grounded || a.vy<480 || a.vy>1000 ||
      b.state!=='RSI_DAMAGE_AIR_SMALL' || b.grounded || b.vy<=0 ||
      a.lastTouchLineId==null || Math.abs(a.z-b.z)>25 ||
      !events.some(e=>e.type==='hit' && e.actorId===a.id && e.targetId===b.id &&
        e.amount>0 && !e.guarded && !e.countered && e.origin?.state===a.state)) return;
  const range=(b.x-a.x)*a.facing;
  if (range<70 || range>165 || b.y-a.y<45 || b.y-a.y>135) return;
  // lastTouchLineId changes as soon as RF crosses the new deck.
  // Look beneath the lip to identify an actual elevation change.
  const from=surfaceBelow(map,a.x,a.y-85,a.z,25);
  const top=surfaceBelow(map,a.x,a.y+10,a.z,25);
  if (!normalFloor(top) || top.lineId!==a.lastTouchLineId || !normalFloor(from) || Math.abs(top.end[1]-top.start[1])>8 ||
      top.start[1]-Math.max(from.start[1],from.end[1])<160 ||
      a.y-top.start[1]>85 || a.y-top.start[1]<10 ||
      [b.x,b.x+a.facing*65,a.x-a.facing*35].some(x=>surfaceBelow(map,x,b.y+10,a.z,25)!==top)) return;
  return {swing:a.stateSerial,enemy:b.id,stun:b.stateSerial};
}

export function createRfSlopeTurn() {
  let step,fall;
  function reset(){step=fall=null;return null;}
  function keys(self,foe,map,tick,previous,events=[]){
    if (foe.professionId!=='LK' || !map?.lines || self.skillId!=null || self.inputLock ||
        self.worldStop || self.hitStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.hp<=0 || self.hp<=0) return reset();
    if (self.state==='RSI_JUMP_COMBO_Z') {
      step=null;
      const pickup=fall?.last===tick-1?fall:upperCatch(self,foe,map,events);
      if (!pickup || pickup.enemy!==foe.id || pickup.stun!==foe.stateSerial ||
          pickup.swing!==self.stateSerial || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
          self.grounded || self.vy<=0) return reset();
      fall={...pickup,last:tick};
      return ['DOWN'];
    }
    fall=null;
    if (!(self.awakening?.remaining>0) || foe.worldStop<20/60 ||
        foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id || foe.skillId!=null) return reset();
    if (!step) {
      const route=downhillTurn(self,foe,map);
      if (!route) return null;
      step={...route,start:tick};
    }
    const {line,dir,enemy,pose,start}=step;
    if (foe.id!==enemy || foe.stateSerial!==pose || self.lastTouchLineId!==line ||
        tick-start>4 || self.facing!==dir || previous.includes('Z')) return reset();
    if ((self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WALK' && tick-start>=2) && self.grounded && self.lineId===line &&
        self.canNotAttackTime<=0 && self.vx*dir>0) {
      reset();
      return [side(-dir),'Z'];
    }
    if (!['RSI_WAIT','RSI_JUMP_DOWN','RSI_WALK'].includes(self.state)) return reset();
    return [side(dir)];
  }
  return {keys,reset};
}
