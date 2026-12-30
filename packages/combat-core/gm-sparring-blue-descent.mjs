import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A dash jump Z can carry GM past a defender directly below the drop.
// Cut down before crossing, then let the ordinary landing planner turn
// back. After a confirmed standing X, another spin would spend the
// remaining knockdown budget before the first sweep.
export function createGmBlueDescent() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,frame,previous,held,events=[]) {
    if (!route && self.state!=='RSI_DASH_JUMP') return null;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.worldStop || foe.worldStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.manaBreak?.pendingDown || self.manaBreak?.active || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.knockdown?.activated || foe.invincible || foe.forceInvincible>0 ||
        foe.superArmor || Math.abs(self.z-foe.z)>20 || !foe.grounded) return reset();
    const dir=self.facing,gap=(foe.x-self.x)*dir;
    if (!route) {
      if (self.grounded || self.wayOfSword?.state!==0 || self.hitStop || self.inputLock ||
          self.canNotAttackTime>0 || previous.includes('X') || foe.hitStop || foe.knockdown?.now>0 ||
          held.some(k=>k!=='LEFT' && k!=='RIGHT') || !['RSI_WAIT','RSI_WALK','ESSI_SWORD_WAIT'].includes(foe.state) ||
          foe.facing!==dir || foe.vx*dir< -10 || foe.vx*dir>560 || self.vx*dir<400 || self.vx*dir>650 ||
          self.vy< -1150 || self.vy> -550 || self.y-foe.y<280 || self.y-foe.y>400 ||
          gap< -10 || gap>32) return null;
      const floor=surfaceBelow(map,self.x,self.y,self.z,20);
      if (!floor || !normalFloor(floor) || floor.lineId!==foe.lineId ||
          Math.abs(floor.end[1]-floor.start[1])>8 || Math.abs(floor.end[2]-floor.start[2])>20) return null;
      const edge=floor[dir>0?'start':'end'][0],room=(foe.x-edge)*dir;
      const wall=map.bounds?.[dir>0?'min':'max']?.[0];
      if (!Number.isFinite(wall) || room<270 || room>420 || Math.abs(edge-wall)>2) return null;
      route={target:foe.id,floor:floor.lineId,start:frame};
      return ['DOWN','X'];
    }
    if (frame-route.start>70 || foe.id!==route.target || foe.lineId!==route.floor ||
        self.state.startsWith('RSI_DAMAGE_')) return reset();
    for (const e of events) {
      if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==foe.id || e.amount<=0) continue;
      if (e.guarded || e.countered) return reset();
      if (e.origin?.state==='RSI_DASH_JUMP_COMBO_X') route.cut=true;
      else if (route.cut && e.origin?.state==='RSI_COMBO_X') route.jab=true;
      else return reset();
    }
    if (route.jab) {
      if (self.state!=='RSI_COMBO_X' || self.lineId!==route.floor || gap<0 || gap>200 ||
          !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(foe.state)) return reset();
      return previous.includes('Z')?[]:['Z'];
    }
    return null;
  }
  return {keys,reset};
}
