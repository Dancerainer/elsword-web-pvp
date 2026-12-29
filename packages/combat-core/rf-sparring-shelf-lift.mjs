import {normalFloor} from './sparring-lane-navigation.mjs';

// At a split lip X Crash sends the rising opponent to the shelf and
// leaves RF below it. Dash jump X carries both there and frees a walk
// back into Z while the last pulses are still hitting.
function canLiftToShelf(self, foe, map) {
  const dir=self.facing, gap=(foe.x-self.x)*dir, height=self.y-foe.y;
  if (gap<60 || gap>100 || height<70 || height>115 ||
      foe.vy<900 || foe.vy>1150 || foe.vx*dir>=-400 ||
      foe.facing!==-dir || self.vx*dir<1000 || !map?.lines) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!normalFloor(floor) || !normalFloor(lower)) return false;
  const near=dir>0?'start':'end', far=dir>0?'end':'start';
  const [x,y,z]=floor[far], run=(x-self.x)*dir;
  const meets=([u,,v])=>Math.abs(x-u)<4 && Math.abs(z-v)<4;
  if (run<20 || run>60 || !meets(lower[near]) || y-lower[near][1]<250 ||
      Math.abs(self.z-foe.z)>110) return false;
  return map.lines.some(l=>normalFloor(l) && meets(l[near]) &&
    l[near][1]-y>=200 && l[near][1]-y<=250 &&
    Math.abs(l[far][1]-l[near][1])<=8 && (l[far][0]-x)*dir>=240);
}

export function createRfShelfLift() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,choice,affordable,xCrash) {
    if (!plan && (self.state!=='RSI_DASH' || !self.grounded || foe.professionId!=='RF' ||
        self.mp<self.manaBreak.minimumCharge || self.mp>=self.manaBreak.minimumCharge+80 ||
        self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        previous.includes('UP') || !choice.includes(affordable(self,[xCrash],0)))) return null;
    if (foe.state!=='RSI_JUMP_UP' || foe.grounded || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.worldStop || foe.hitStop || foe.skillId!=null ||
        self.inputLock || self.worldStop || self.hitStop || self.canNotAttackTime>0 ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.skillId!=null ||
        self.hp<=0 || foe.hp<=0 || foe.core?.parrying) return reset();
    if (!plan) {
      if (!canLiftToShelf(self,foe,map)) return null;
      plan={due:tick+3,dir:self.facing,target:foe.id};
      return [self.facing>0?'RIGHT':'LEFT','UP'];
    }
    const {due,dir,target}=plan;
    const gap=(foe.x-self.x)*dir;
    if (self.state!=='RSI_DASH_JUMP' || self.facing!==dir || foe.id!==target ||
        gap<=0 || gap>100 || tick>due) return reset();
    if (tick<due) return null;
    reset();
    return self.vy>0 && foe.vy>0 && gap<75 && self.y-foe.y<160 &&
      Math.abs(self.z-foe.z)<85 && !previous.includes('X') ? ['X'] : null;
  }
  return {keys,reset};
}
