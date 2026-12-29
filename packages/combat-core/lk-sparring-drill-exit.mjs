import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A late Drill tick can hit Roll's armor. The horizontal recovery cancel
// still works. Reassess the landing instead of turning back into RF's cast.
export function createLkDrillExit() {
  let route;
  function reset() {route=null;return null;}
  function arm(self,foe,frame) {
    reset();
    if (self.professionId!=='LK' || !self.state.startsWith('ESSI_SI_P_ESK_AUTO_GUARD') ||
        foe.professionId!=='RF' || foe.skillId!==24203 || !(foe.animationTime>=1.05)) return;
    route={sign:self.facing,out:self.facing>0?'RIGHT':'LEFT',frame,last:frame};
  }
  function follow(self,foe,map,frame,previous) {
    const r=route;
    if (!r) return null;
    if (frame!==r.last+1 || frame-r.frame>105 || self.hp<=0 || foe.hp<=0 ||
        self.facing!==r.sign || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.manaBreak?.charge>0) return reset();
    r.last=frame;
    if (self.state==='ESSI_SI_A_ES_ROLLING' && self.skillId===21217) {
      r.rolling=true;
      return null;
    }
    if (!r.rolling || self.hitStop>0) return reset();
    if (self.state==='ESSI_SI_A_ES_ROLLING_END' && self.skillId===21217 && self.grounded) {
      r.recovery=true;
      return [r.out];
    }
    if (!r.recovery || self.skillId!=null || Math.abs(self.z-foe.z)>45) return reset();
    const gap=(self.x-foe.x)*r.sign;
    if (!r.run) {
      if (self.state!=='RSI_WAIT' || !self.grounded) return reset();
      // RF has already jumped back over LK. Freeze the exposed descent
      // and let the normal jab confirm take over after awakening.
      if (!foe.grounded && foe.vy<0 && foe.y>=self.y && foe.y-self.y<=210 &&
          Math.abs(gap)<140 && !foe.invincible && !(foe.forceInvincible>0) && !foe.superArmor &&
          self.awakening?.orbs>0 && !self.awakening.remaining) {
        reset();
        return ordinaryAwakeningKeys(self,previous);
      }
      if (foe.skillId!==24203 || !foe.grounded || gap<=0) return reset();
      const lane=retreatLane(map,self,r.sign);
      if (!lane || lane.reach<620 || ![...lane.lines].some(l=>l.lineId===foe.lineId)) return reset();
      r.run=true;
      r.edge=self.x+r.sign*lane.reach;
    }
    if (gap<=0 || gap>=780 || self.buffControls?.dashBlock || self.canNotJumpTime>0) return reset();
    if (self.state==='RSI_WAIT' && self.grounded) return [r.out];
    if (self.state==='RSI_WALK' && self.grounded) return previous.includes(r.out)?[]:[r.out];
    if (self.state==='RSI_DASH' && self.grounded) {
      if (r.jump) {
        // A second jump from a lip needs a real shelf above the corner.
        if (r.shelf || Math.abs(r.edge-self.x)>35) return reset();
        const above=dx=>surfaceBelow(map,self.x+dx*r.sign,self.y+350,self.z,30);
        const floor=above(180);
        if (!normalFloor(floor) || above(90)!==floor || above(275)!==floor ||
            floor.start[1]-self.y<200 || floor.start[1]-self.y>270) return reset();
        r.shelf=true;
      }
      r.jump=true;
      return [r.out,'UP'];
    }
    if (!r.jump || self.state!=='RSI_DASH_JUMP' || self.grounded) return reset();
    if (r.shelf && (self.x-r.edge)*r.sign>=180) return reset();
    return [r.out];
  }
  return {arm,follow,reset};
}
