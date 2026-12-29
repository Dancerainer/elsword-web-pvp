import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {destructionReady} from './sparring-screen-pickup.mjs';

const level=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<=8 && Math.abs(l.end[2]-l.start[2])<=20;
const atWall=(floor,dir)=>floor[dir>0?'nextLine':'beforeLine']===-2;
const room=(floor,foe,dir)=>(floor[dir>0?'end':'start'][0]-foe.x)*dir;
const impact=(e,a,b)=>e.type==='hit' && e.actorId===a.id && e.targetId===b.id && e.amount>0 &&
  !e.guarded && !e.countered && e.origin?.state===a.state && e.origin.skillId==null;

// A dash slash lifts an overlapping target onto the shelf. At a wall,
// an early spike can knock a low rising target straight down instead.
// Both pickups use a neutral jump, a rising Z and a single landing jab.
export function createStoppedSlash() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,events) {
    if (!map?.lines || foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        foe.skillId!=null || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.knockdown?.activated || self.manaBreak?.pendingDown ||
        foe.superArmor || foe.invincible || foe.forceInvincible || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || destructionReady(foe) ||
        Math.abs(self.z-foe.z)>20) return reset();
    const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
    const forward=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    const knight=self.professionId==='LK';
    const owner=foe.sourceStopQueues?.world?.at(-1);
    const left=owner?.sourceId===self.id?Math.round(Math.min(foe.worldStop,owner.remaining)*60):0;
    if (!plan) {
      if (!self.grounded || self.lineId==null || self.hitStop || self.canNotAttackTime ||
          self.buffControls?.jumpBlock || self.canNotJumpTime || !(self.awakening?.remaining>0)) return null;
      if (left>=23 && !previous.length && self.state==='RSI_WAIT' && !foe.grounded &&
          foe.lastTouchLineId===self.lineId) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (!level(floor)) return null;
        if (knight) {
          if (foe.state!=='RSI_JUMP_UP' || foe.facing!==dir || Math.abs(foe.vx)>25 ||
              foe.vy<=0 || gap<235 || gap>295 || h<80 || h>135 || !atWall(floor,dir) ||
              room(floor,foe,dir)<35 || room(floor,foe,dir)>105 ||
              surfaceBelow(map,foe.x,self.y+390,self.z,24)!==floor) return null;
        } else {
          if (self.professionId!=='RF' || foe.state!=='RSI_JUMP_DOWN' || foe.facing!==-dir ||
              foe.vy>=0 || foe.vx*dir>=0 || gap< -8 || gap>19 || h<160 || h>220) return null;
          const upper=surfaceBelow(map,foe.x+dir*70,self.y+320,self.z,24);
          if (!level(upper) || Math.abs(upper.start[1]-self.y-240)>10 ||
              surfaceBelow(map,foe.x,self.y+320,self.z,24)!==floor ||
              surfaceBelow(map,foe.x-dir*125,self.y+320,self.z,24)!==floor) return null;
        }
        plan={mode:'jump',serial:foe.stateSerial};
      } else if (knight && self.state==='RSI_COMBO_ZZZ' && foe.grounded && self.lineId===foe.lineId &&
          foe.state==='RSI_DAMAGE_SMALL_BACK' && foe.vx*dir>0 && gap>=50 && gap<=95 &&
          foe.knockdown?.max>0 && foe.knockdown.now>=.53*foe.knockdown.max &&
          foe.knockdown.now<.88*foe.knockdown.max && !self.buffControls?.dashBlock) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (!level(floor) || !atWall(floor,dir) || room(floor,foe,dir)>30 ||
            surfaceBelow(map,foe.x,self.y+510,self.z,24)!==floor) return null;
        plan={mode:'launch'};
      } else if (!knight && self.state==='RSI_COMBO_ZZX' && foe.grounded &&
          self.lineId===foe.lineId && foe.state.startsWith('RSI_DAMAGE_BIG_') &&
          gap>=40 && gap<=100 && foe.knockdown?.now<.62*foe.knockdown?.max) {
        // Cancel ZZX away from the lip. The last X would carry Raven
        // off the front while the target falls onto the upper deck.
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (!level(floor) || room(floor,foe,dir)<35 || room(floor,foe,dir)>105) return null;
        const upper=surfaceBelow(map,foe.x+dir*155,self.y+300,self.z,24);
        if (level(upper) && Math.abs(upper.start[1]-self.y-240)<10 &&
            surfaceBelow(map,self.x-dir*100,self.y+40,self.z,24)===floor) return [back];
        return null;
      } else return null;
      Object.assign(plan,{dir,floor:self.lineId,map,target:foe.id,start:tick,last:tick-1});
    }
    if (plan.map!==map || tick!==plan.last+1 || plan.dir!==dir || plan.target!==foe.id ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==plan.floor ||
        tick-plan.start>88 || self.state.startsWith('RSI_DAMAGE_')) return reset();
    plan.last=tick;
    if (plan.mode==='jump') {
      if (left<8 || foe.stateSerial!==plan.serial || self.buffControls?.jumpBlock) return reset();
      if (tick===plan.start) return ['UP'];
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || self.canNotAttackTime) return reset();
      if (knight && (h> -20 || gap>225)) return [forward];
      if (!knight && h>115) return [];
      plan.mode='slash';
      return ['Z'];
    }
    if (plan.mode==='launch') {
      if (!foe.state.startsWith('RSI_DAMAGE_') || self.buffControls?.dashBlock || tick-plan.start>14) return reset();
      if (self.state==='RSI_COMBO_ZZZ') return previous.includes(forward)?[]:[forward];
      if (self.state!=='RSI_DASH') return reset();
      plan.mode='wait';
      return [forward,'X'];
    }
    if (plan.mode==='wait') {
      // The buffered X can pass through dash recovery for one tick.
      if (self.state==='RSI_DASH_END' && previous.includes('X')) return [];
      if (self.state==='RSI_DASH_COMBO_X') {
        if (events.some(e=>impact(e,self,foe))) plan.hit=true;
        return [];
      }
      if (!plan.hit || self.state!=='RSI_WAIT' || self.buffControls?.jumpBlock ||
          foe.state!=='RSI_DAMAGE_AIR_FALL' || h<380 || h>490 || gap<0 || gap>135) return reset();
      plan.mode='spike';
      plan.hit=false;
      return ['UP'];
    }
    if (plan.mode==='spike' && self.state==='RSI_JUMP_UP' && foe.state==='RSI_DAMAGE_AIR_FALL')
      return previous.includes('DOWN')?['DOWN','X']:['DOWN'];
    const move=plan.mode==='spike'?'RSI_JUMP_COMBO_X':'RSI_JUMP_COMBO_Z';
    if (self.state===move) {
      if (events.some(e=>impact(e,self,foe))) plan.hit=true;
      return ['DOWN'];
    }
    const jab=plan.hit && self.state==='RSI_JUMP_LANDING' && !self.canNotAttackTime &&
      /^RSI_DAMAGE_(?:SMALL|BIG|AIR_(?:SMALL|DOWN$))/.test(foe.state) && gap>0 && gap<=240 && h<=265;
    reset();
    return jab?['Z']:null;
  }
  return {keys,reset};
}
