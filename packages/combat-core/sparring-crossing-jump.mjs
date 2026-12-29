import {retreatArc} from './sparring-armor-standoff.mjs';
import {lineType} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {canPayForShadowStep} from './sparring-screen-pickup.mjs';

const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<8 &&
  Math.abs(line.end[2]-line.start[2])<20;

// A dash jump can pass over an armored climb when there is no room
// behind RF, or close on a retreating RF without committing GM's dive.
function jumpLane(self,foe,map,dive) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
      !foe.grounded || foe.lineId==null || foe.skillId!=null ||
      foe.invincible || foe.forceInvincible>0 || self.canNotJumpTime || !map?.lines) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  const at=(x,y)=>surfaceBelow(map,x,y+15,self.z,25);
  if (self.professionId==='RF' && foe.professionId==='GM' && foe.superArmor &&
      foe.facing===-dir && foe.state==='RSI_WALK' && self.lineId!==foe.lineId &&
      gap>45 && gap<180 && Math.abs(self.y-foe.y-240)<12) {
    const deck=at(self.x,self.y),lane=at(foe.x,foe.y);
    if (flat(deck) && flat(lane) && deck.lineId===self.lineId && lane.lineId===foe.lineId &&
        at(self.x-dir*75,self.y)!==deck && at(self.x+dir*260,self.y)===deck &&
        [520,760,1100].every(d=>at(self.x+dir*d,self.y+360)===lane))
      return 'escape';
  }
  if (dive && self.professionId==='GM' && foe.professionId==='RF' &&
      foe.state==='RSI_DASH' && foe.facing===dir && foe.vx*dir>650 && !foe.superArmor &&
      self.lineId===foe.lineId && gap>=455 && gap<=570 && Math.abs(self.y-foe.y)<15 &&
      canPayForShadowStep(foe) && !foe.buffControls?.skillBlock) {
    const deck=at(self.x,self.y);
    if (flat(deck) && deck.lineId===self.lineId &&
        at(foe.x+dir*650,self.y)===deck && at(self.x+dir*260,self.y+360)===deck)
      return 'chase';
  }
  return null;
}

export function createCrossingJump() {
  let plan;
  function reset() { plan=null;return null; }
  function keys(self,foe,map,tick,previous,dive=false,armor=false) {
    // At a bend the horizontal gap alone understates the distance.
    // Follow the rising knight along the connected lane, then cut once
    // depth closes. A reversal or loss of the jump returns control.
    if (plan?.mode==='intercept' || !plan && armor && self.professionId==='GM' && foe.professionId==='LK') {
      const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y,depth=Math.abs(self.z-foe.z);
      if (self.hp<=0 || foe.hp<=0 || self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.attackBlock ||
          self.buffControls?.dashBlock || self.canNotAttackTime || foe.worldStop || foe.hitStop ||
          foe.state!=='RSI_JUMP_UP' || foe.facing!==-dir || foe.skillId!=null || foe.superArmor ||
          foe.invincible || foe.forceInvincible>0 || foe.vy<900 || foe.vx*dir> -300 ||
          foe.wayOfSword?.state===-2 || gap<70 || gap>230 || height<0 || height>115) return reset();
      const forward=dir>0?'RIGHT':'LEFT';
      if (!plan) {
        if (!self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime || previous.includes('UP') ||
            self.vx*dir<650 || foe.vy<1300 || foe.vy>1850 || gap<150 || depth<75 || depth>145 ||
            !map?.lines) return null;
        const lane=retreatArc(map,self,dir);
        if (!lane?.lines.has(map.lines.find(line=>line.lineId===foe.lastTouchLineId)) || lane.reach<350) return null;
        plan={mode:'intercept',dir,start:tick,last:tick,target:foe.id,depth};
        return [forward,'UP'];
      }
      if (plan.last+1!==tick || plan.target!==foe.id || plan.dir!==dir || tick-plan.start>3 ||
          self.grounded || self.state!=='RSI_DASH_JUMP' || self.vy<900 || depth>=plan.depth) return reset();
      if (depth<100 && gap<165 && !previous.includes('Z')) {
        reset();
        return ['Z'];
      }
      plan.last=tick;
      plan.depth=depth;
      return [forward];
    }
    // When both fighters reach the spring, an early turn sends GM back
    // into the rising knight. Carry the first launch past the outer lip
    // of the shared deck. Re-evaluate the attack once the lane is clear.
    if (!plan && self.professionId==='GM' && foe.professionId==='LK' &&
        self.state==='RSI_JUMP_UP' && !self.grounded && !self.inputLock &&
        self.vy>=3150 && self.vy<=3500 && self.vx*self.facing>2100 &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded && foe.vy< -1700 &&
        self.lastTouchLineId!=null && self.lastTouchLineId===foe.lastTouchLineId && map?.lines) {
      const dir=self.facing, end=dir>0?'end':'start';
      const pad=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      const gap=(self.x-foe.x)*dir;
      if (pad && [4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(pad)) &&
          Math.abs(self.x-pad[end][0])<=30 && gap>=260 && gap<=430 &&
          foe.y-pad.start[1]>0 && foe.y-pad.start[1]<130) {
        const deck=surfaceBelow(map,self.x,self.y+700,self.z,20);
        if (flat(deck) && deck.start[1]-self.y>=580 && deck.start[1]-self.y<=680 &&
            (deck[end][0]-self.x)*dir>=160 && (deck[end][0]-self.x)*dir<=230)
          plan={mode:'spring',start:tick,last:tick-1,dir,target:foe.id,deck,edge:deck[end][0]};
      }
    }
    if (!plan && !dive && (self.professionId!=='RF' || !foe.superArmor)) return null;
    if (!self.hp || !foe.hp || self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        foe.worldStop || foe.hitStop || Math.abs(self.z-foe.z)>25) return reset();
    if (plan?.mode==='spring') {
      const dir=plan.dir,gap=(self.x-foe.x)*dir;
      if (plan.last+1!==tick || plan.target!==foe.id || tick-plan.start>32 ||
          self.state!=='RSI_JUMP_UP' || self.grounded || self.facing!==dir || self.vy<1300 ||
          foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
          !map?.lines?.includes(plan.deck) ||
          gap<160 || gap>500 || self.y-foe.y<170 || (self.x-plan.edge)*dir>=20) return reset();
      plan.last=tick;
      return [dir>0?'RIGHT':'LEFT'];
    }
    if (!plan) {
      const mode=jumpLane(self,foe,map,dive);
      if (!mode) return null;
      plan={mode,start:tick,last:tick-1,dir:self.facing,line:self.lineId,target:foe.id};
    }
    const age=tick-plan.start,forward=plan.dir>0?'RIGHT':'LEFT';
    if (plan.last+1!==tick || plan.target!==foe.id || self.facing!==plan.dir ||
        foe.skillId!=null || age>=18 || (plan.mode==='escape' && !foe.superArmor)) return reset();
    plan.last=tick;
    if (age<4) {
      if (!self.grounded || self.lineId!==plan.line || self.canNotJumpTime ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      if (age===1) return [];
      if (age===3)
        return self.state==='RSI_DASH' && !previous.includes('UP') ? [forward,'UP'] : reset();
      return [forward];
    }
    if (self.grounded || self.state!=='RSI_DASH_JUMP' || self.vy<0) return reset();
    return [forward];
  }
  return {keys,reset};
}
