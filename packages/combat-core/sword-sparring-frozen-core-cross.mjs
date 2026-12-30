import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';

// The Core can parry a frontal hit even during a stopped Weapon Crash.
// Cross Raven while his facing is frozen. At short range brake with a
// turning jump slash. On a longer run, drop early and jab on landing.
export function createFrozenCoreCross() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous) {
    if (foe.professionId!=='RF' || !foe.grounded ||
        !(foe.worldStop>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
        foe.core?.phase!=='idle' || !(foe.core.level>0) || !(foe.awakening?.remaining>foe.worldStop) ||
        foe.hp<=0 || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
        foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        self.hp<=0 || self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>20) return reset();
    const dir=-foe.facing,gap=(foe.x-self.x)*dir,rise=self.y-foe.y;
    if (!plan) {
      const weapon=foe.state==='RSI_A_ROT_WEAPON_BREAK';
      if (!weapon && (!['RSI_DASH','RSI_WALK','RSI_COMBO_Z'].includes(foe.state) || foe.skillId!=null)) return null;
      const slash=gap<155;
      if ((self.state!=='ESSI_SWORD_WAIT' && self.state!=='RSI_WAIT') || !self.grounded ||
          previous.includes(key(dir)) || !(self.awakening?.remaining>0) ||
          self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
          foe.worldStop*60<30 || gap<15 || gap>252 || rise< -32 || rise>5 || !map?.lines) return null;
      const from=map.lines.find(l=>l.lineId===self.lineId);
      const deck=map.lines.find(l=>l.lineId===foe.lineId);
      if (!from || !deck || !normalFloor(from) || !normalFloor(deck) ||
          (from!==deck && joinedFloor(map,from,dir)!==deck) ||
          (deck[dir>0?'end':'start'][0]-foe.x)*dir<(slash?36:120) ||
          (slash && (from!==deck || Math.abs(rise)>6)) ||
          [0,35].some(x=>surfaceBelow(map,foe.x+dir*x,foe.y+330,foe.z,25)!==deck) ||
          Math.abs(deck.end[1]-deck.start[1])>.35*Math.abs(deck.end[0]-deck.start[0]) ||
          Math.abs(deck.end[2]-deck.start[2])>20) return null;
      plan={start:frame,slash,state:foe.state,dir,target:foe.id,floor:foe.lineId};
    }
    const age=frame-plan.start;
    if (plan.state!==foe.state || (age && plan.last!==frame-1) || plan.dir!==dir ||
        plan.target!==foe.id || plan.floor!==foe.lineId || age>28) return reset();
    plan.last=frame;
    const toward=key(dir),back=key(-dir);
    if (age<3) return age===1?[]:[toward];
    if (age===3) return self.state==='RSI_DASH'?[toward,'UP']:reset();
    if (plan.slash) {
      if (self.state==='RSI_DASH_JUMP' && !plan.turn) {
        if (gap> -65) return self.vy>0?[toward]:reset();
        plan.turn=true;
      }
      if (!plan.turn || self.grounded || !['RSI_DASH_JUMP','RSI_JUMP_DOWN','RSI_JUMP_UP'].includes(self.state))
        return reset();
      if (self.facing!==-dir) return [back,'DOWN'];
      reset();
      if (gap> -25 || gap< -140 || rise<120 || rise>310 || foe.worldStop*60<7 ||
          self.canNotAttackTime>0 || previous.includes('Z')) return null;
      return [back,'DOWN','Z'];
    }
    if (self.state==='RSI_DASH_JUMP' || self.state==='RSI_JUMP_DOWN') {
      if (rise>=210) plan.drop=true;
      if (!plan.drop) return self.vy>0?[toward]:reset();
      if (gap< -15) plan.turn=true;
      return [plan.turn?back:toward,'DOWN'];
    }
    reset();
    if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==foe.lineId ||
        self.facing!==-dir || gap> -35 || gap< -130 || Math.abs(rise)>50 ||
        self.canNotAttackTime>0 || previous.includes('Z') || foe.worldStop*60<8) return null;
    return ['Z'];
  }
  return {keys,reset};
}
