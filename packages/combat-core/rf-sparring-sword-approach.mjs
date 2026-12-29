import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Sword of Victory can outlast Awakening and cancel into Drastic
// Charge. Make room for an escape, then walk in for a jab as the
// sword animation finishes. Read a cancel before committing to Z.
export function createSwordApproach(){
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous){
    // Keep the pending normal through startup. Weapon Crash would
    // cancel the active jab as the opponent regains control.
    if (plan?.swing!=null) {
      if (tick-plan.swing<=5 && foe.id===plan.enemy && self.state==='RSI_COMBO_Z' &&
          self.grounded && self.lineId===plan.floor && self.facing===-plan.dir &&
          !self.worldStop && !self.hitStop && !foe.superArmor && !foe.hitStop &&
          (foe.x-self.x)*self.facing>0) return [];
      return reset();
    }
    if (foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.attackBlock || !(self.awakening?.remaining>0) ||
        !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
        Math.abs(foe.z-self.z)>20 || Math.abs(self.y-foe.y)>12 ||
        !['RSI_WAIT','RSI_DASH','RSI_WALK','RSI_DASH_END'].includes(self.state)) return reset();
    if (!plan) {
      if (foe.skillId!==28008 || !foe.invincible || foe.worldStop<.5 ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
          foe.animationTime<1.45 || foe.animationTime>1.65 || self.state!=='RSI_WAIT' ||
          self.facing!==-foe.facing || foe.superArmor) return null;
      const dir=foe.facing,dist=(self.x-foe.x)*dir;
      if (dist<145 || dist>245) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>10 ||
          [0,180,360,540,720,900,1080,1260,1440].some(d=>
            surfaceBelow(map,foe.x+dir*d,foe.y+355,foe.z,25)!==floor)) return null;
      plan={dir,enemy:foe.id,pose:foe.stateSerial,floor:self.lineId,last:tick-1,start:tick};
    }
    if (plan.last!==tick-1 || foe.id!==plan.enemy || self.lineId!==plan.floor ||
        tick-plan.start>100 || foe.facing!==plan.dir) return reset();
    plan.last=tick;
    const dir=plan.dir,gap=(self.x-foe.x)*dir;
    const out=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    if (gap<55 || gap>580) return reset();
    if (foe.skillId===28206 && !foe.worldStop) {
      // Let the defense controller turn and dash. Leave the ground
      // before the rushing sword's final hit extends past the runner.
      if (self.state!=='RSI_DASH' || self.facing!==dir || self.canNotJumpTime ||
          previous.includes('UP')) return null;
      reset();
      return [out,'UP'];
    }
    if (foe.skillId!==28008 || foe.stateSerial!==plan.pose || !foe.invincible) return reset();
    if (gap>=484) plan.turn=true;
    if (!plan.turn) return self.state!=='RSI_DASH' && previous.includes(out) ? []:[out];
    // In the simulation, the uncancelled stance ends at about
    // 2.0 animation seconds. Account for the jab's five-tick startup.
    if (foe.animationTime>=1.93 && !foe.worldStop && self.facing===-dir &&
        self.state==='RSI_WALK' && gap<265 && !self.canNotAttackTime && !previous.includes('Z')){
      plan.swing=tick;
      return ['Z'];
    }
    return [back];
  }
  function confirmed(self,foe,tick,events) {
    return plan?.swing!=null && tick-plan.swing<=8 && foe.id===plan.enemy &&
      !foe.superArmor && !foe.invincible && foe.state.startsWith('RSI_DAMAGE_') &&
      self.state==='RSI_COMBO_Z' && events.some(e=>e.type==='hit' &&
        e.actorId===self.id && e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered);
  }
  return {keys,reset,confirmed};
}
