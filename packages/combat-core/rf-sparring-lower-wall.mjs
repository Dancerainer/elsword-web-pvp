import {normalFloor,joinedFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A low crossover frozen at the lip is already in jab range. Turn
// before spending a skill, provided the launch has a lower landing.
export function turnAtFrozenLip(self,foe,map,previous) {
  if (foe.professionId!=='LK' || foe.state!=='RSI_JUMP_UP' || foe.grounded ||
      foe.skillId!=null || foe.hp<=foe.hpMax*.2 || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
      foe.wayOfSword?.state===-2 || foe.worldStop<.35 ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      !self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
      self.state!=='RSI_WAIT' && self.state!=='RSI_WALK' || !(self.awakening?.remaining>0) ||
      self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.canNotAttackTime>0 ||
      Math.abs(self.z-foe.z)>20 || previous.includes('Z') || !map?.lines) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
  if (gap<75 || gap>145 || height<0 || height>55 || foe.vy<900 || foe.vx*dir>=0) return null;
  const top=map.lines.find(line=>line.lineId===self.lineId);
  if (!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>5 || joinedFloor(map,top,dir)) return null;
  const edge=top[dir>0?'end':'start'][0],room=(edge-foe.x)*dir;
  if (room<0 || room>45) return null;
  const below=d=>surfaceBelow(map,edge+d*dir,self.y,self.z,20);
  const base=below(160);
  if (!normalFloor(base) || Math.abs(base.start[1]-base.end[1])>5 ||
      Math.abs(self.y-base.start[1]-240)>15 || below(330)!==base ||
      joinedFloor(map,base,dir)) return null;
  return self.facing===dir ? ['Z'] : [dir>0?'RIGHT':'LEFT'];
}

// After a launch across a ledge RF can land first, with the opponent
// still rising into a wall. Another forward tap can resume the dash
// and carry X past the target. Let the previous jump's speed coast off.
function lowerWall(self,foe,map,previous) {
  if (!self.grounded || self.state!=='RSI_JUMP_LANDING' || self.lineId==null ||
      self.canNotJumpTime>0 || self.buffControls?.jumpBlock || previous.includes('UP') ||
      foe.state!=='RSI_DAMAGE_AIR_UP' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
      !map?.lines) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
  if (gap<145 || gap>235 || height<455 || height>570 ||
      foe.vy<300 || foe.vy>900 || self.vx*dir<360 || self.vx*dir>650 ||
      foe.vx*dir<0 || foe.vx*dir>550) return null;
  const base=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(base) || joinedFloor(map,base,dir) ||
      Math.abs(base.start[1]-base.end[1])>5 || Math.abs(base.start[2]-base.end[2])>15)
    return null;
  const room=(base[dir>0?'end':'start'][0]-foe.x)*dir;
  if (room<0 || room>100 ||
      [self.x,foe.x].some(x=>surfaceBelow(map,x,foe.y+130,self.z,20)!==base)) return null;
  return {base:base.lineId,y:base.start[1],dir};
}

export function createLowerWallCatch() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,events) {
    if (foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        foe.skillId!=null || self.hitStop || self.worldStop || self.inputLock || foe.worldStop ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
        Math.abs(self.z-foe.z)>25) return reset();
    if (!plan) {
      const wall=lowerWall(self,foe,map,previous);
      if (!wall) return null;
      plan={...wall,target:foe.id,last:tick,start:tick};
      return ['UP'];
    }
    const p=plan,gap=(foe.x-self.x)*p.dir;
    if (p.target!==foe.id || tick!==p.last+1 || tick-p.start>50 || self.facing!==p.dir ||
        gap<0 || gap>240 || !foe.state.startsWith('RSI_DAMAGE_AIR_')) return reset();
    p.last=tick;
    if (self.grounded) {
      const jab=p.hit && self.lineId===p.base && self.state==='RSI_JUMP_LANDING' &&
        !self.canNotAttackTime && gap<=210 && !previous.includes('Z');
      reset();
      return jab ? ['Z'] : null;
    }
    if (self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN') {
      if (self.lastTouchLineId!==p.base || foe.grounded || self.y-p.y<0 ||
          foe.y-self.y<70 || self.canNotAttackTime>0 || p.swing) return reset();
      if (foe.vy>0 || self.y-p.y<270 || foe.y-self.y>265) return [];
      if (!previous.includes('DOWN')) return ['DOWN'];
      if (previous.includes('X') || gap>200) return reset();
      p.swing=true;
      return ['DOWN','X'];
    }
    if (self.state!=='RSI_JUMP_COMBO_X' || !p.swing) return reset();
    if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.state==='RSI_JUMP_COMBO_X' && !e.guarded && !e.countered && e.amount>0)) p.hit=true;
    return ['DOWN'];
  }
  return {keys,reset};
}
