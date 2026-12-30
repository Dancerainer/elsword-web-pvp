import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

const charge='ESI_A_SGM_DRASTIC_CHARGE_';
const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<6 &&
  Math.abs(line.end[2]-line.start[2])<15;

// The first slash already made GM pay for Strong Iron Body. A second
// jab into the armed counter would eject RF on the landing. Keep the
// retreat on one connected ramp with enough room for a running jump.
function escapeLane(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.state!=='RSI_DASH_JUMP_LANDING' || foe.state!=='RSI_DAMAGE_SMALL_FRONT' ||
      self.facing===foe.facing || self.superArmor || foe.superArmor || foe.skillId!=null ||
      !self.awakening?.remaining || self.mp>=self.manaBreak.minimumCharge ||
      foe.mp>=60 || !(foe.cooldowns?.[28218]>0) || !map?.lines) return null;
  const gap=(foe.x-self.x)*self.facing,dir=-self.facing;
  if (gap<245 || gap>340 || Math.abs(self.y-foe.y)>15) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId),edge=dir>0?'end':'start';
  if (!flat(top) || (top[edge][0]-self.x)*dir>115) return null;
  const slope=joinedFloor(map,top,dir);
  if (!slope || Math.abs(slope.end[2]-slope.start[2])>15) return null;
  const length=slope.end[0]-slope.start[0],drop=self.y-slope[edge][1];
  if (drop<90 || drop>190 || drop>length*.4) return null;
  const bottom=joinedFloor(map,slope,dir);
  if (!flat(bottom) || bottom.end[0]-bottom.start[0]<450) return null;
  return {dir,top:top.lineId,slope:slope.lineId,bottom:bottom.lineId,target:foe.id};
}

export function createGuardBait() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick) {
    if (!plan && self.state!=='RSI_DASH_JUMP_LANDING') return null;
    if (foe.professionId!=='GM' || !foe.buffs?.some(b=>b.templateId===238) ||
        self.hp<=0 || foe.hp<=0 || self.worldStop || foe.worldStop || self.hitStop ||
        self.inputLock || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.pendingDown || self.skillId!=null || Math.abs(self.z-foe.z)>30) return reset();
    if (!plan) {
      plan=escapeLane(self,foe,map);
      if (!plan) return null;
      plan.start=tick;
      plan.last=tick-1;
    }
    const p=plan,gap=(self.x-foe.x)*p.dir;
    if (tick!==p.last+1 || tick-p.start>110 || p.target!==foe.id || !self.grounded ||
        ![p.top,p.slope,p.bottom].includes(self.lineId) || !foe.grounded ||
        !['RSI_DASH_JUMP_LANDING','RSI_WAIT','RSI_WALK'].includes(self.state) ||
        gap<210 || gap>680 || foe.skillId!=null && foe.skillId!==28206) return reset();
    p.last=tick;
    // Keep walking through the rush. Jumping from the crest gives
    // GM a rising cut. Resume footwork as the final slide slows down.
    if (foe.state.startsWith(charge)) {
      p.committed=true;
      if (foe.state===charge+'END' && foe.animationTime>=.47) return reset();
    } else if (p.committed || gap>540 || tick-p.start>32) return reset();
    return [p.dir>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}