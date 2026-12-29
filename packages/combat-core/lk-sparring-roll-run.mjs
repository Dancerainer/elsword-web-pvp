import {retreatArc} from './sparring-armor-standoff.mjs';

const rollEnd='ESSI_SI_A_ES_ROLLING_END';
const plain=new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH']);
const key=dir=>dir>0?'RIGHT':'LEFT';

// An armored pursuer may take the Roll hit without entering stagger.
// Check the line they left to avoid mistaking another depth lane for a chase.
function pursuit(self,foe,map) {
  const dir=self.facing;
  const gap=(self.x-foe.x)*dir;
  if (gap<55 || gap>620 || foe.facing!==dir || Math.abs(foe.y-self.y)>240 ||
      foe.skillId!=null || foe.invincible || foe.forceInvincible>0) return false;
  if (foe.grounded) {
    if (foe.state!=='RSI_DASH' || foe.vx*dir<600 || (!foe.superArmor && foe.mp<30)) return false;
  } else if (!foe.superArmor || foe.state!=='RSI_JUMP_DOWN' || foe.vy>=0 || foe.vx*dir<=0) return false;
  const from=foe.grounded?foe.lineId:foe.lastTouchLineId;
  const rear=retreatArc(map,self,-dir);
  return rear && [...rear.lines].some(line=>line.lineId===from);
}

export function createLkRollRun() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous,held,age) {
    if (!(age>0 && age<=100) || !map?.lines || !self.grounded || self.hp<=0 || foe.hp<=0 ||
        self.hitStop>0 || self.worldStop>0 || self.canNotJumpTime>0 || self.inputLock>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.knockdown?.activated || foe.professionId!=='GM' ||
        foe.state.startsWith('RSI_DAMAGE_') || held.some(k=>k!=='LEFT' && k!=='RIGHT')) return reset();
    if (run && (run.last+1!==tick || run.map!==map || run.dir!==self.facing)) return reset();
    const dir=self.facing, out=key(dir);
    if (!run) {
      if (self.state!==rollEnd || self.skillId!==21217 || held.length || !pursuit(self,foe,map)) return null;
      if (!(retreatArc(map,self,dir)?.reach>=525)) return null;
      run={map,dir,start:tick};
    }
    run.last=tick;
    if ((self.x-foe.x)*dir<=0 || tick-run.start>35) return reset();
    // Hold through the source walk cancel. Only tap again after the
    // engine releases Roll, even if the pursuer starts Rushing Sword.
    if (self.state===rollEnd && self.skillId===21217) return [out];
    if (self.skillId!=null || !plain.has(self.state) || !(retreatArc(map,self,dir)?.reach>=390)) return reset();
    if (self.state==='RSI_DASH') {
      reset();
      return previous.includes('UP') ? null : [out,'UP'];
    }
    run.release??=tick;
    return tick===run.release+1 ? [] : [out];
  }
  return {keys,reset};
}
