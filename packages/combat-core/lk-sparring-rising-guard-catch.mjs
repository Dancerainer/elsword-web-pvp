import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining} from './sparring-armor-standoff.mjs';

// At a short lip a screen stop can hold Raven's feet inside the core
// guard radius. Iron Body can absorb the rising slash. Brake and jab
// as he crosses the deck so the blade reaches him above the guard.
export function createLkRisingGuardCatch() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (!plan && !held.includes('AWAKEN')) return null;
    const dir=self.facing,h=foe.y-self.y,gap=(foe.x-self.x)*dir;
    if (!map?.lines || !self.grounded || self.lineId==null || !self.superArmor ||
        self.hp<=self.hpMax*.2 || self.skillId!=null || self.inputLock || self.hitStop ||
        self.worldStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.state!=='RSI_JUMP_COMBO_Z' || foe.grounded || foe.facing!==-dir ||
        foe.skillId!=null || foe.hp<=0 || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        foe.hitStop || foe.worldStop || foe.core?.phase!=='idle' || !(foe.core.level>0) ||
        !(foe.awakening?.remaining>0) || Math.abs(self.z-foe.z)>20 ||
        gap<35 || gap>115 || foe.vy<750 || h>45) return reset();
    if (!plan) {
      if (self.state!=='RSI_DASH' || self.vx*dir<600 || knightArmorRemaining(self)<.65 ||
          h>=0 || h< -125 || foe.vx*dir>=0 || h+foe.vy*.1-20<0) return null;
      const top=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>8) return null;
      const lip=(top[dir>0?'end':'start'][0]-foe.x)*dir;
      const lower=surfaceBelow(map,foe.x,foe.y+5,foe.z,25);
      if (lip<0 || lip>60 || !normalFloor(lower) || lower===top ||
          lower.lineId!==foe.lastTouchLineId) return null;
      plan={map,dir,deck:self.lineId,foe:foe.id,last:frame};
      return [];
    }
    if (plan.map!==map || plan.dir!==dir || plan.deck!==self.lineId || plan.foe!==foe.id ||
        frame!==plan.last+1 || !['RSI_DASH_END','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state))
      return reset();
    plan.last=frame;
    if (h<0) return [];
    reset();
    return self.canNotAttackTime>0 || previous.includes('Z') ? null : ['Z'];
  }
  return {keys,reset};
}

// A returning high jump passes through the floor under LK. Start Z
// before Raven reaches deck height and keep Iron Body for the next
// exchange while the jab still covers the climb.
export function lkCutClimb(self,foe,map,previous,held,armorKey) {
  if (foe.professionId!=='RF' || foe.grounded || !['RSI_JUMP_UP','RSI_JUMP_COMBO_Z'].includes(foe.state) ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null ||
      foe.awakening?.remaining>0 || foe.worldStop || foe.hitStop || foe.hp<=0 ||
      self.hp<=0 || !self.grounded || self.lineId==null || self.skillId!=null ||
      self.worldStop || self.hitStop || self.inputLock || self.buffControls?.attackBlock ||
      self.buffControls?.inputBlock || self.manaBreak?.pendingDown ||
      self.facing!==-foe.facing || Math.abs(self.z-foe.z)>20) return null;
  const gap=(foe.x-self.x)*self.facing,below=self.y-foe.y;
  if (gap<55 || gap>115 || foe.vy<=0 || foe.vx*foe.facing<300) return null;
  const covering=self.state==='RSI_COMBO_Z' && self.animationTime<.22 && below> -20 &&
    below<=115 && held.includes(armorKey);
  if (!covering && (foe.state!=='RSI_JUMP_UP' || self.state!=='RSI_WAIT' ||
      self.canNotAttackTime>0 || previous.includes('Z') || below<45 || below>110 ||
      held.some(k=>k!==armorKey && k!=='LEFT' && k!=='RIGHT') ||
      foe.vy<800 || foe.vy>1120 || foe.vx*foe.facing>750)) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>6 ||
      Math.abs(floor.start[2]-floor.end[2])>15 ||
      foe.x<floor.start[0]+20 || foe.x>floor.end[0]-20) return null;
  if (covering) return [];
  const lower=surfaceBelow(map,foe.x,foe.y+5,foe.z,25);
  if (!normalFloor(lower) || lower.lineId!==foe.lastTouchLineId || lower===floor) return null;
  return ['Z'];
}
