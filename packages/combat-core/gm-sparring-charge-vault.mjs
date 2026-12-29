import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const movement=new Set(['LEFT','RIGHT','UP','DOWN']);
const loop='ESI_A_SGM_DRASTIC_CHARGE_LOOP';
const end='ESI_A_SGM_DRASTIC_CHARGE_END';

// An armored charge can reach the far side of a short plateau before
// GM turns back for a catch. Jump before the swing, then steer across
// the upper deck to keep the landing away from the downhill seam.
export function createGmChargeVault() {
  let run,last,direction;
  const taps={};
  function cancel(){run=null;return null;}
  function reset(){last=direction=taps.LEFT=taps.RIGHT=undefined;return cancel();}
  function keys(self,foe,map,tick,previous,held,exchange){
    if (tick!==last+1) reset();
    last=tick;
    // Read the previous packet after all other steering decisions.
    // A brief opposite press to stop a dash can outlive the approach.
    const prior=previous.includes('LEFT')?'LEFT':previous.includes('RIGHT')?'RIGHT':null;
    if (prior && prior!==direction) taps[prior]=tick-1;
    direction=prior;
    if (self.professionId!=='GM' || foe.professionId!=='GM' || !map?.lines || !exchange?.paid ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.superArmor || self.invincible ||
        self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.pendingDown ||
        self.manaBreak?.active || self.knockdown?.activated || !foe.grounded || !foe.superArmor ||
        foe.state!==loop && !(run && foe.state===end) || Math.abs(self.z-foe.z)>25 ||
        held.some(k=>!movement.has(k))) return cancel();
    const dir=foe.facing;
    const gap=(self.x-foe.x)*dir;
    if (run) {
      if (tick!==run.tick+1 || tick-run.start>40 || self.grounded || self.lastTouchLineId!==run.floor.lineId ||
          !map.lines.includes(run.floor) || run.dir!==dir || gap< -265 ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)) return cancel();
      run.tick=tick;
      // Stay vertical until the rising arc is clear of the charge.
      const turn=dir>0?'LEFT':'RIGHT';
      // The GM preset accepts a second tap through 0.4 s at 60 Hz.
      // A dash here would carry the landing past the downhill seam.
      const buffered=self.tapTimes?.[turn]!=null && self.tapReleased?.[turn] &&
        tick-taps[turn]<=24;
      if (self.vy>780 || buffered) return [];
      return [turn];
    }
    if (!self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || held.length || previous.length ||
        self.canNotJumpTime>0 || self.facing!==dir || Math.abs(self.vx)>2 || gap<315 || gap>365 || foe.vx*dir<750 ||
        self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>15) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
        ![0,160,315].every(x=>surfaceBelow(map,self.x-x*dir,self.y+380,self.z,25)===floor)) return null;
    run={tick,start:tick,floor,dir};
    return ['UP'];
  }
  return {keys,reset};
}
