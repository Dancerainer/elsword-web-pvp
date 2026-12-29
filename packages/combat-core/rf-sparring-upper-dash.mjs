import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// An immediate jump Z releases GM on the high step before RF lands.
// Cross the lip with the remaining jump drift and strike near the apex.
function stepFor(self,foe,map,side) {
  const gap=(foe.x-self.x)*side;
  if (!self.grounded || self.lineId==null || !['RSI_WAIT','RSI_WALK'].includes(self.state) ||
      self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.sourceArcEnemy?.data?.length ||
      !map?.lines || gap<120 || gap>210 || foe.lastTouchLineId==null) return null;
  const base=map.lines.find(l=>l.lineId===self.lineId);
  const step=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (![base,step].every(l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<=5)) return null;
  const lip=step[side>0?'start':'end'][0], distance=(lip-self.x)*side;
  const rise=step.start[1]-base.start[1],above=foe.y-step.start[1],room=(foe.x-lip)*side;
  if (rise<225 || rise>255 || above<40 || above>90 || room<85 || room>150 ||
      distance<25 || distance>105 || Math.abs(lip-base[side>0?'end':'start'][0])>5 ||
      surfaceBelow(map,foe.x+side*130,foe.y+25,foe.z,25)!==step) return null;
  return {floor:step.lineId,lip,side,target:foe.id};
}

export function createUpperDashPickup() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,confirmed,armed) {
    if (foe.professionId!=='GM') return reset();
    if (!run && !foe.worldStop) return null;
    if (foe.hp<=0 || self.hp<=0 || !(self.awakening?.remaining>0) || self.skillId!=null ||
        self.worldStop || self.hitStop || self.inputLock || self.canNotAttackTime>0 ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.state.startsWith('RSI_DAMAGE_') ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || Math.abs(self.z-foe.z)>=25 ||
        run && (tick!==run.last+1 || tick>run.until || run.target!==foe.id)) return reset();
    if (run?.cut) {
      run.last=tick;
      if (self.grounded && self.lineId!==run.floor) return reset();
      if (armed || run.leaving) {
        // Endurance can arm on the hit itself. Leave across the
        // lower step as soon as the current attack can be cancelled.
        if (!run.leaving) run.until=tick+40;
        run.leaving=true;
        const back=run.side>0?'LEFT':'RIGHT';
        if (self.state==='RSI_WALK' && previous.includes(back)) return [];
        return [back];
      }
      if (self.facing!==run.side) return reset();
      // ZZX recoils off the back of a short perch. Wait one sample
      // for Endurance to arm, then use ZZZ to keep both fighters up.
      if (run.check) {
        reset();
        return self.state==='RSI_COMBO_ZZ' && !previous.includes('Z') ? ['Z'] : null;
      }
      if (confirmed && self.state==='RSI_COMBO_ZZ' && foe.grounded && foe.lineId===run.floor &&
          (self.x-run.lip)*run.side<75) {
        run.check=true;
        return [];
      }
      return null;
    }
    const side=-foe.facing,forward=side>0?'RIGHT':'LEFT',left=Math.round(foe.worldStop*60);
    if (foe.grounded || foe.state!=='RSI_DASH_JUMP' || foe.skillId!=null || armed ||
        foe.vy>=0 || foe.vx*side> -850 || foe.wayOfSword?.state===-2 ||
        left<8 || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
    if (!run) {
      if (left<31) return null;
      run=stepFor(self,foe,map,side);
      if (!run) return null;
      run.until=tick+77;
    }
    run.last=tick;
    if (self.grounded) return left>=28 ? [forward,'UP'] : reset();
    if (self.state!=='RSI_JUMP_UP' || self.facing!==side || side!==run.side) return reset();
    const distance=(run.lip-self.x)*side;
    if (self.vy>430 && left>10) return distance>40 ? [forward] : [];
    if (distance>0 || self.y<foe.y || self.y-foe.y>115 || previous.includes('Z')) return reset();
    run.cut=true;
    return ['Z'];
  }
  return {keys,reset};
}
