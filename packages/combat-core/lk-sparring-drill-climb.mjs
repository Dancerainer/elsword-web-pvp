import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const megaDrill=24203;
const key=sign=>sign===1?'RIGHT':'LEFT';
const level=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<8;
const wall=(line,sign)=>level(line) && (sign>0?line.nextLine:line.beforeLine)===-2;

// Keep the rising part of the flea step when it can reach a pair of
// shelves above a paid roll. Diving under the lip leaves LK within
// Mega Drill range and a level too low to intercept the next jump.
export function createLkDrillClimb() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,held,advantage) {
    if (foe.professionId!=='RF' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.state.startsWith('RSI_DAMAGE_') ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock) return reset();
    if (run && (run.map!==map || tick-run.tick>180 || !advantage?.paid)) reset();
    if (run) {
      const toward=key(-run.sign);
      if (!run.drill && self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===run.base &&
          tick-run.tick<=12 && self.vy>0 && self.facing===run.sign && held.length===2 &&
          held.includes(key(run.sign)) && held.includes('DOWN')) return [key(run.sign)];
      if (foe.skillId===megaDrill) run.drill=true;
      // Re-arm the ground dash on the first turn after the drill.
      // Walking all the way to the lip makes takeoff too late.
      if (run.drill && self.grounded && self.lineId===run.top && self.state==='RSI_WALK' &&
          self.facing===-run.sign && Math.abs(self.vx)<10 && self.canNotJumpTime<=0 &&
          held.length===1 && held[0]===toward && previous.includes(toward) &&
          foe.grounded && foe.lineId===run.base && foe.state==='RSI_WALK' && foe.facing===run.sign &&
          !foe.invincible && !foe.superArmor && foe.skillId==null && foe.mp<50 &&
          (self.x-foe.x)*run.sign>400 && (self.x-foe.x)*run.sign<700 && Math.abs(self.z-foe.z)<25) {
        reset();
        return [];
      }
      return null;
    }
    const sign=self.facing,away=key(sign),gap=(self.x-foe.x)*sign;
    if (!advantage?.paid || !advantage.protected || !isStandupRolling(foe) || !foe.grounded || foe.lineId==null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.dashBlock ||
        foe.mp<50 || !foe.loadout?.some(s=>s?.skillId===megaDrill) || foe.cooldowns?.[megaDrill]>0 ||
        self.state!=='RSI_DASH_JUMP' || self.grounded || self.lastTouchLineId!==foe.lineId ||
        self.vy<=1000 || self.vx*sign<=850 || self.downForce || gap<220 || gap>600 ||
        Math.abs(self.z-foe.z)>25 || held.length!==2 || !held.includes('DOWN') || !held.includes(away)) return null;
    const at=(dx,y)=>surfaceBelow(map,self.x+sign*dx,foe.y+y,self.z,25);
    const first=at(120,310),top=at(460,550);
    if (!wall(first,sign) || !wall(top,sign) || first.start[1]-foe.y<210 || first.start[1]-foe.y>260 ||
        top.start[1]-first.start[1]<210 || top.start[1]-first.start[1]>260 ||
        at(370,310)!==first || at(380,550)!==top) return null;
    run={map,sign,base:foe.lineId,top:top.lineId,tick};
    return [away];
  }
  return {keys,reset};
}

// When Drill falls from the upper shelf, its remaining armor outlasts
// an immediate dash back. A vertical feint near the far lip keeps LK
// on the same floor for the recovery instead of dropping a second time.
export function lkHopFallingDrill(self,foe,map,previous,held) {
  if (held.length || previous.length || self.state!=='RSI_WAIT' || !self.grounded ||
      self.lineId==null || self.skillId!=null || self.inputLock || self.worldStop || self.hitStop ||
      self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.buffControls?.inputBlock ||
      self.superArmor || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      self.hp<=0 || foe.hp<=0 || foe.professionId!=='RF' || foe.skillId!==megaDrill ||
      foe.state!=='RSI_A_RF_MEGADRILL_BREAK' || !foe.superArmor || foe.grounded ||
      foe.lastTouchLineId!==self.lineId || foe.worldStop || foe.hitStop ||
      foe.facing!==self.facing || foe.vy> -120 || Math.abs(foe.vx)>210 ||
      foe.animationTime<1.25 || foe.animationTime>1.4 || Math.abs(foe.z-self.z)>25) return false;
  const dir=self.facing,gap=(self.x-foe.x)*dir,rise=foe.y-self.y;
  if (gap<405 || gap>500 || rise<175 || rise>225) return false;
  const floor=surfaceBelow(map,foe.x,foe.y,foe.z,25);
  if (!level(floor) || floor.lineId!==self.lineId || Math.abs(floor.start[2]-floor.end[2])>15)
    return false;
  const room=(floor[dir>0?'end':'start'][0]-self.x)*dir;
  return room>=50 && room<=140 && surfaceBelow(map,self.x,self.y+400,self.z,25)===floor;
}
