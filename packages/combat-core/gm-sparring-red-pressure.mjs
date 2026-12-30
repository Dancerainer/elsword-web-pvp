import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const level=line=>line && normalFloor(line) && Math.abs(line.start[1]-line.end[1])<6 &&
  Math.abs(line.start[2]-line.end[2])<20;

// After Gale, follow a long knockback to the lip with a short walk.
// ZZ sends the target onto the overlapping floor in time for the usual
// falling X and landing jab. A stationary XX spin fills knockdown here.
export function gmRedPressure(self,foe,map,frame,previous,held,events,seekRed) {
  if (!seekRed || self.wayOfSword?.state!==-1 || self.wayOfSword.point>=0 ||
      !map?.lines || self.hp<=0 || foe.hp<=0 || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || self.inputLock ||
      self.hitStop || self.worldStop || foe.hitStop || foe.worldStop ||
      self.skillId!=null || foe.skillId!=null || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
      foe.invincible || foe.superArmor || foe.forceInvincible>0 || foe.knockdown?.activated ||
      foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.stateTime>.125 || foe.facing!==-self.facing ||
      Math.abs(self.z-foe.z)>18 || Math.abs(self.y-foe.y)>6) return null;
  const dir=self.facing,key=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
  const start=self.state==='RSI_WAIT' && held.length===1 && held[0]==='X';
  const follow=self.state==='RSI_WALK' && previous.includes(key) && self.stateTime<.04 &&
    held.every(k=>k===key || k==='X' || k==='Z');
  if ((!start && !follow) || gap<155 || gap>200 || foe.vx*dir<420) return null;
  const kd=foe.knockdown;
  if (!kd || !(kd.max>0) || kd.now<kd.max*.25 || kd.now+(kd.pending??0)>kd.max*.60)
    return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(top)) return null;
  const lip=top[dir>0?'end':'start'][0],room=(lip-foe.x)*dir;
  if (room<35 || room>115) return null;
  const below=surfaceBelow(map,lip+dir*90,self.y,self.z,20);
  if (!level(below) || self.y-below.start[1]<225 || self.y-below.start[1]>255 ||
      (lip-below[dir>0?'start':'end'][0])*dir<60 ||
      (below[dir>0?'end':'start'][0]-lip)*dir<330) return null;
  // Complete one walking step before pressing Z. Do not turn a second
  // forward tap into a dash or buffer another heavy attack.
  if (start && previous.includes(key)) return null;
  return start || self.vx*dir<1 ? [key] : ['Z'];
}
