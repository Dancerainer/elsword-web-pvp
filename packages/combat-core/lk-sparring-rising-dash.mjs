import {normalFloor} from './sparring-lane-navigation.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';

// A buffered jump on landing can start a dash without leaving the floor.
// Check both lips and their tangents in the horizontal plane. Two paths
// can meet at a point but head into different depth lanes.
function canClimb(self,foe,map,dir) {
  const rise=foe.y-self.y;
  if (rise<180 || rise>280 || self.lineId==null || foe.lineId==null ||
      self.lineId===foe.lineId || (foe.x-self.x)*dir<=0) return false;
  const lower=map.lines.find(l=>l.lineId===self.lineId);
  const upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (![lower,upper].every(l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<=8)) return false;
  const edge=dir<0?lower.start:lower.end;
  const lip=dir<0?upper.end:upper.start;
  if ((dir<0?lower.beforeLine:lower.nextLine)!==-1 ||
      Math.hypot(edge[0]-lip[0],edge[2]-lip[2])>20) return false;
  const room=Math.hypot(edge[0]-self.x,edge[2]-self.z);
  const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  const [dx,dz]=[edge[0]-self.x,edge[2]-self.z];
  const [ux,uz]=[upper.end[0]-upper.start[0],upper.end[2]-upper.start[2]];
  return room>=85 && room<=155 && gap>=270 && gap<=450 &&
    (dx*ux+dz*uz)*dir>=.98*room*Math.hypot(ux,uz);
}

export function createLkRisingDash() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    const dir=self.facing,forward=key(dir);
    if (self.professionId!=='LK' || !map?.lines || foe.professionId!=='GM' || !foe.grounded || foe.state!=='RSI_WALK' ||
        foe.vx*dir>=0 || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        foe.awakening?.orbs || foe.mp>=90 || self.hp<=0 || foe.hp<=0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.skillId!=null || foe.skillId!=null)
      return reset();
    const jump=held.length===2 && held.includes('UP') && held.includes(forward);
    if (run && (frame!==run.last+1 || dir!==run.dir || run.map!==map ||
        foe.lineId!==run.target || frame-run.start>15)) return reset();
    if (!run || frame===run.start+1) {
      if (!jump || self.state!=='RSI_DASH' || !self.grounded || self.vx*dir<400 ||
          self.canNotJumpTime>0 || self.buffControls?.jumpBlock) return reset();
      if (!run) {
        if (!previous.includes('UP') || !canClimb(self,foe,map,dir)) return null;
        run={map,dir,floor:self.lineId,target:foe.lineId,start:frame,last:frame};
        return [forward];
      }
      if (self.lineId!==run.floor || previous.includes('UP')) return reset();
      run.last=frame;
      return [forward,'UP'];
    }
    // Clear the lip before cutting. A late or failed takeoff must never
    // arm a slash on a different jump or replace an evasive input.
    if (self.grounded || self.state!=='RSI_DASH_JUMP' || self.vy<=0 ||
        held.some(k=>k!==forward && k!=='UP') || (foe.x-self.x)*dir<=0) return reset();
    run.last=frame;
    if (self.lastTouchLineId!==run.target || self.y<foe.y+20 ||
        Math.hypot(self.x-foe.x,self.z-foe.z)>=150) return null;
    reset();
    return !(self.canNotAttackTime>0) && !previous.includes('Z') &&
      held.length===1 && held[0]===forward ? ['Z'] : null;
  }
  return {keys,reset};
}
