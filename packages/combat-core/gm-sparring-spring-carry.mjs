// After passing under Impact Smash, the dash can carry GM onto a
// spring as the knight drops. Flatten the rise, then cross on a confirmed
// Z so the reverse dash X sends him back onto the lower shelf.
export function createGmSpringCarry() {
  let path;
  function reset() { path=null; return null; }
  function remember(route,tick) {
    path={...route,last:tick,start:tick,phase:'approach'};
  }
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!path) return null;
    const {deck,upper,floor,spring,sign,lip}=path;
    const approach=path.phase==='approach';
    const impact=approach && foe.skillId===21203;
    if (path.map!==map || path.last+1!==tick || tick-path.start>145 ||
        ![deck,upper,floor,spring].every(l=>map.lines.includes(l)) ||
        foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 || self.skillId!=null || (!impact && foe.skillId!=null) ||
        self.superArmor || (!impact && foe.superArmor) || self.invincible || foe.invincible ||
        self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        (!approach && self.inputLock>1e-6) || exchange?.groundFire ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN','Z','X'].includes(k)) ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || self.knockdown?.activated || Math.abs(foe.z-self.z)>20) return reset();
    path.last=tick;
    const toward=sign>0?'RIGHT':'LEFT',back=sign>0?'LEFT':'RIGHT';
    if (approach) {
      if (!exchange?.paid || self.state.startsWith('RSI_DAMAGE_')) return reset();
      // A spring initially locks input. Repeated 1/60 deductions can leave a rounding residue.
      if (impact || self.inputLock>1e-6 || self.state!=='RSI_JUMP_UP' || self.lastTouchLineId!==spring.lineId ||
          self.facing!==sign || self.vy<3000 || self.vy>3500 ||
          foe.state!=='RSI_JUMP_DOWN' || foe.lastTouchLineId!==floor.lineId ||
          Math.abs(self.x-lip)>35 || (foe.x-self.x)*sign<50 || (foe.x-self.x)*sign>145) return null;
      path.phase='rise';
    }
    if (path.phase==='rise') {
      if (self.state==='RSI_JUMP_UP' && self.vy>2400 && !foe.grounded &&
          foe.lastTouchLineId===floor.lineId && !held.includes('X'))
        return held.includes('DOWN')?held:[...held,'DOWN'];
      if (self.state!=='RSI_JUMP_COMBO_Z') return reset();
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL') return null;
      path.phase='cross';
    }
    if (path.phase==='cross') {
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded || Math.abs(foe.x-self.x)>130) return reset();
      if (self.state==='RSI_JUMP_COMBO_Z') {
        // Drift over his back near the apex. Release Down before landing.
        if (self.vy>1100) return null;
        return self.vy<120 ? [] : [toward,'DOWN'];
      }
      if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==deck.lineId ||
          self.y-foe.y<235 || self.y-foe.y>330 ||
          previous.includes('DOWN') || (self.x-foe.x)*sign<0 || (self.x-foe.x)*sign>55) return reset();
      path.phase='dive';
      return ['DOWN'];
    }
    if (path.phase==='dive') {
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || self.lineId!==deck.lineId || foe.grounded ||
          Math.abs(foe.x-self.x)>65 || self.y-foe.y>330 || self.y-foe.y<200) return reset();
      if (self.state==='RSI_JUMP_DOWN') return previous.includes(back)?[]:[back];
      if (self.state!=='RSI_DASH_JUMP' || self.facing!==-sign) return reset();
      path.phase='follow';
      return ['X','DOWN'];
    }
    if (self.state==='RSI_DASH_JUMP_COMBO_X') return null;
    reset();
    return self.state==='RSI_DASH_JUMP_LANDING' && self.lineId===upper.lineId &&
      foe.state==='RSI_DAMAGE_BIG_FRONT' && (foe.x-self.x)*sign>0 && Math.abs(foe.x-self.x)<160 &&
      self.y-foe.y>130 && !previous.includes('DOWN') ? ['DOWN'] : null;
  }
  return {keys,remember,reset};
}
