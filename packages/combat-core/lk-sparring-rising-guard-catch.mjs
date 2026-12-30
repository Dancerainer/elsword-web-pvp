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
