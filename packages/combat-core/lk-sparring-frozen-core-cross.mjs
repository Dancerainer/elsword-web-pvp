import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';

// A frozen dash still faces the incoming blade. Cross the Core's
// owner while high enough to clear his body, then jab into his back.
// A frontal Roll can trigger the guard and release the screen stop.
export function createLkFrozenCoreCross() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous) {
    if (foe.professionId!=='RF' || foe.state!=='RSI_DASH' || !foe.grounded ||
        !(foe.worldStop>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
        foe.core?.phase!=='idle' || !(foe.core.level>0) || !(foe.awakening?.remaining>foe.worldStop) ||
        foe.hp<=0 || foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null ||
        foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        self.hp<=0 || self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>20) return reset();
    const dir=-foe.facing,gap=(foe.x-self.x)*dir,rise=self.y-foe.y;
    if (!plan) {
      if ((self.state!=='ESSI_SWORD_WAIT' && self.state!=='RSI_WAIT') || !self.grounded || self.facing!==dir ||
          previous.includes(key(dir)) || !(self.awakening?.remaining>0) ||
          self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
          foe.worldStop*60<30 || gap<155 || gap>215 || rise< -32 || rise>5 || !map?.lines) return null;
      const from=map.lines.find(l=>l.lineId===self.lineId);
      const deck=map.lines.find(l=>l.lineId===foe.lineId);
      if (!from || !deck || !normalFloor(from) || !normalFloor(deck) ||
          (from!==deck && joinedFloor(map,from,dir)!==deck) ||
          (deck[dir>0?'end':'start'][0]-foe.x)*dir<170 ||
          Math.abs(deck.end[1]-deck.start[1])>.35*Math.abs(deck.end[0]-deck.start[0]) ||
          Math.abs(deck.end[2]-deck.start[2])>20) return null;
      plan={start:frame,dir,target:foe.id,floor:foe.lineId};
    }
    const age=frame-plan.start;
    if (plan.dir!==dir || plan.target!==foe.id || plan.floor!==foe.lineId || age>28) return reset();
    const toward=key(dir),back=key(-dir);
    if (age<3) return age===1?[]:[toward];
    if (age===3) return self.state==='RSI_DASH'?[toward,'UP']:reset();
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
