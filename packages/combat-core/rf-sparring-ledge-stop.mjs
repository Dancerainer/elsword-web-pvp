import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<8 &&
  Math.abs(line.end[2]-line.start[2])<15;

function crossing(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.state!=='RSI_WAIT' ||
      !['RSI_WAIT','RSI_WALK'].includes(foe.state) || self.lineId===foe.lineId ||
      self.canNotJumpTime || self.buffControls?.jumpBlock || !map?.lines) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (gap<480 || gap>610 || Math.abs(self.y-foe.y-240)>8) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor) || !flat(lower) || floor[dir>0?'nextLine':'beforeLine']!==-1) return null;
  const room=(floor[dir>0?'end':'start'][0]-self.x)*dir;
  // Budget the dash taps, ground travel and first slash before thaw.
  // Both the edge and the pickup must lead to the same lower floor.
  const startup=gap-room>310 ? 17 : 11;
  if (room<70 || gap-room<250 || gap-room>435 || foe.worldStop*60<startup+Math.ceil(room/13) ||
      surfaceBelow(map,self.x+(room+25)*dir,self.y+10,self.z,20)!==lower ||
      surfaceBelow(map,foe.x+dir*100,self.y+10,self.z,20)!==lower) return null;
  return {dir,base:self.lineId,lower:foe.lineId,target:foe.id};
}

export function createLedgeStop() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,awaiting) {
    if (!plan && !awaiting) return null;
    const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if (foe.professionId!=='LK' || !self.awakening?.remaining || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.attackBlock ||
        foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown || foe.superArmor ||
        foe.knockdown?.activated || Math.abs(self.z-foe.z)>20) return reset();
    if (!plan) {
      if (!frozen || self.hitStop || self.canNotAttackTime) return null;
      plan=crossing(self,foe,map);
      if (!plan) return null;
      plan.start=tick;
      plan.tick=tick-1;
    }
    const p=plan,gap=(foe.x-self.x)*p.dir,f=p.dir>0?'RIGHT':'LEFT';
    if (tick!==p.tick+1 || tick-p.start>42 || p.target!==foe.id || self.facing!==p.dir ||
        gap<=0 || gap>625 || !frozen && !foe.state.startsWith('RSI_DAMAGE_')) return reset();
    p.tick=tick;
    if (p.drop) {
      if (!self.grounded && tick-p.drop<=10) return ['DOWN'];
      const jab=self.grounded && self.lineId===p.lower && !self.canNotAttackTime &&
        !previous.includes('Z') && gap<=320;
      reset();
      return jab ? ['Z'] : null;
    }
    if (!frozen || !foe.grounded || foe.lineId!==p.lower) return reset();
    if (self.grounded && self.lineId===p.base) {
      if (self.state==='RSI_DASH') return [f];
      if (['RSI_WAIT','RSI_WALK'].includes(self.state) && tick-p.start<6)
        return previous.includes(f) ? [] : [f];
    }
    // Down and Z on the first airborne input keep the slash low.
    if (!self.grounded && self.state==='RSI_DASH_JUMP' && self.vy<0 &&
        gap<=440 && foe.worldStop*60>=6 && !self.canNotAttackTime) {
      p.drop=tick;
      return ['DOWN','Z'];
    }
    return reset();
  }
  return {keys,reset};
}