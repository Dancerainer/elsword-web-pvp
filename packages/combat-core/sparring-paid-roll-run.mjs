import {retreatArc} from './sparring-armor-standoff.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const mobile=new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH']);

// A held direction from a walk cannot start a dash. A backward roll
// can close almost the entire gap before the attacker gets a second tap.
// Release for one sample and retap while there is still room to run.
export function createPaidRollRun() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held,window) {
    if ((self.professionId!=='GM' && self.professionId!=='RF') || !map?.lines ||
        !window?.paid || !window.protected || window.groundFire ||
        !self.grounded || !foe.grounded || !foe.invincible || foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.knockdown?.activated || !mobile.has(self.state)) return reset();
    const dir=Math.sign(self.x-foe.x), key=dir>0?'RIGHT':'LEFT';
    if (!dir || self.facing!==dir || held.some(k=>k!==key)) return reset();
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    // LK keeps the slower approach that sets up his counter or jab.
    if (!run) {
      if (self.state!=='RSI_WALK' || !held.includes(key) || !previous.includes(key) ||
          foe.facing!==-dir || !isStandupRolling(foe) || self.lineId!==foe.lineId ||
          gap>460 || gap<200) return null;
    } else if (tick!==run.last+1 || run.map!==map || run.dir!==dir ||
               tick-run.start>36 || gap>=630) return reset();
    const lane=retreatArc(map,self,dir),chase=retreatArc(map,foe,dir);
    if (!lane || lane.reach<(run?190:480) || !chase || !chase.lines.has([...lane.lines][0])) return reset();
    run??={map,start:tick,dir};
    run.last=tick;
    if (self.state==='RSI_WALK' && previous.includes(key)) return [];
    return [key];
  }
  return {keys,reset};
}
