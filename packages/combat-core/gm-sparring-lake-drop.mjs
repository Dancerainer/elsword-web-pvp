import {normalFloor,joinedFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Two lanes may overlap on screen while running at different depths.
// Find a real edge where they meet rather than dropping through empty space.
function exitDirection(self,foe,map) {
  const top=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===(foe.lineId??foe.lastTouchLineId));
  if (!normalFloor(top) || !normalFloor(lower)) return null;
  let best=Infinity,dir=null;
  for (const side of [-1,1]) {
    let line=top;
    const edge=side>0?'end':'start';
    for (let i=0;i<map.lines.length;i++) {
      const [x,y,z]=line[edge];
      const distance=Math.hypot(x-self.x,z-self.z);
      if (distance>1250 || distance>=best) break;
      const next=joinedFloor(map,line,side);
      if (next) {line=next;continue;}
      // Sample inside the lip. Another platform can begin at the same
      // endpoint on the outside, above the actual return lane.
      const landing=surfaceBelow(map,x-side*12,y-20,z,35);
      if (!normalFloor(landing)) break;
      let target=lower;
      for (let j=0;target && j<map.lines.length;j++) {
        if (target===landing) {best=distance;dir=side;break;}
        target=joinedFloor(map,target,side);
      }
      break;
    }
  }
  return dir;
}

export function createSwordLakeDrop() {
  let failed,run;
  function reset() {failed=run=null;}
  function keys(self,foe,map,frame,held) {
    if (self.skillId!=null || self.inputLock || self.hitStop || self.worldStop ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_') ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || (run && (run.map!==map || frame-run.start>130))) {
      reset();
      return null;
    }
    const height=self.y-foe.y,depth=Math.abs(self.z-foe.z);
    if (!self.grounded) {
      failed=null;
      if (!run) return null;
      run.airborne=true;
      // Turn back toward the lower lane. Cut into the opposing jump
      // before the two arcs cross, then resume the normal hit confirm.
      const gap=(self.x-foe.x)*run.dir;
      const reach=self.professionId==='LK'?220:200;
      if (self.state==='RSI_JUMP_DOWN' && self.facing===-run.dir &&
          gap>0 && gap<=reach && depth<=reach && height> -35 && height<160 &&
          !self.buffControls?.attackBlock && !foe.grounded && !foe.invincible && !foe.superArmor &&
          foe.state.startsWith('RSI_JUMP_') && !foe.skillId) {
        const toward=run.dir>0?'LEFT':'RIGHT';
        reset();
        return [toward,'Z'];
      }
      return null;
    }
    if (height<130 || run?.airborne || (depth<65 && height<200)) {reset();return null;}
    if (!run) {
      if (self.state!=='RSI_WAIT' || Math.abs(self.x-foe.x)>110 || depth<145) {
        failed=null;
        return null;
      }
      if (!held.includes('DOWN')) return null;
      if (failed && (self.lineId!==failed.line || frame-failed.tick>5 || Math.abs(self.x-failed.x)>5))
        failed=null;
      failed??={line:self.lineId,x:self.x,count:0};
      failed.tick=frame;
      if (++failed.count<4) return null;
      const dir=exitDirection(self,foe,map);
      failed=null;
      if (!dir) return null;
      run={start:frame,dir,map};
    }
    return frame===run.start+1?[]:[run.dir>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}
