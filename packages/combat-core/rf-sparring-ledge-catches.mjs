import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';

// Turn back in the air only if the Step actually happened and LK is
// still following along the return lane. A held direction alone can
// leave RF walking under the descending slash.
export function createShadowStepReturn() {
  let route;
  function reset() { route=null; return null; }
  function arm(foe,map,deck,dir,tick) {
    route={id:foe.id,map,deck,dir,start:tick,last:tick};
  }
  function keys(self,foe,map,tick,choice) {
    const p=route;
    if (!p || tick===p.start) return null;
    if (tick!==p.last+1 || p.id!==foe.id || p.map!==map || tick-p.start>55 ||
        self.hitStop || self.worldStop || self.inputLock || self.hp<=0 || foe.hp<=0 ||
        foe.worldStop || foe.invincible || foe.superArmor ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock) return reset();
    p.last=tick;
    if (self.state==='RSI_SI_A_RF_SHADOW_STEP') {
      p.seen=true;
      return null;
    }
    const gap=(foe.x-self.x)*p.dir;
    if (!p.seen || self.state!=='RSI_JUMP_DOWN' || self.grounded ||
        foe.forceInvincible>0 || foe.skillId!=null || !(foe.vx*p.dir<0) ||
        !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH','RSI_DASH_JUMP'].includes(foe.state) ||
        choice.some(k=>k!=='LEFT' && k!=='RIGHT') ||
        gap<250 || gap>590 || Math.abs(foe.y-self.y)>250 || Math.abs(self.z-foe.z)>30 ||
        [self.x,(self.x+foe.x)/2,foe.x].some(x=>surfaceBelow(map,x,self.y+5,self.z,25)!==p.deck))
      return reset();
    p.turn??=tick;
    const frame=tick-p.turn;
    if (frame===3) reset();
    return frame===2?[]:[p.dir>0?'RIGHT':'LEFT'];
  }
  return {arm,keys,reset};
}

function clear(self,foe) {
  return self.hp>0 && foe.hp>0 && self.skillId==null && foe.skillId==null &&
    !self.inputLock && !self.worldStop && !self.hitStop && !self.buffControls?.inputBlock &&
    !self.buffControls?.attackBlock && !self.canNotAttackTime && self.awakening?.remaining>0 &&
    foe.professionId==='GM' && !foe.grounded && !foe.invincible && !(foe.forceInvincible>0) &&
    !foe.superArmor && !hasEndurance(foe) && !(foe.sourceElesisBreakCharge>=2000) &&
    !foe.manaBreak?.active && !foe.manaBreak?.pendingDown && !foe.knockdown?.activated &&
    Math.abs(self.z-foe.z)<=25;
}

// The target's horizontal velocity is suspended during the freeze. At a
// drop a spike sends her to the lower floor. Turn and rise into jump Z.
export function createRearLedgeCatch() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick) {
    if (!plan && self.state!=='RSI_WAIT') return null;
    const stop=foe.sourceStopQueues?.world?.at(-1);
    if (!map?.lines || foe.state!=='RSI_JUMP_DOWN' || !clear(self,foe) ||
        stop?.sourceId!==self.id || !(Math.min(foe.worldStop,stop.remaining)>=8/60)) return reset();
    const h=foe.y-self.y;
    if (plan) {
      const dt=tick-plan.tick, gap=(foe.x-self.x)*plan.dir;
      if (foe.id!==plan.id || foe.stateSerial!==plan.serial || self.facing!==plan.dir ||
          dt>26 || gap<25 || gap>115 || self.lastTouchLineId!==plan.line) return reset();
      if (dt<=2) {
        if (!self.grounded || self.lineId!==plan.line || self.canNotJumpTime>0 ||
            !['RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
        return dt===1 ? [] : ['UP'];
      }
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || h< -20) return reset();
      if (h>20) return [];
      reset();
      return ['Z'];
    }
    const dir=-self.facing,gap=(foe.x-self.x)*dir;
    if (!self.grounded || self.canNotJumpTime>0 || self.lineId==null ||
        self.lineId!==foe.lastTouchLineId || Math.min(foe.worldStop,stop.remaining)<32/60 ||
        h<320 || h>370 || gap<45 || gap>95 || foe.vx*dir>=0 || foe.vy>=0) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
        surfaceBelow(map,foe.x,foe.y,foe.z,25)!==floor) return null;
    const edge=(dir>0?floor.end:floor.start)[0];
    const room=(edge-foe.x)*dir;
    if (room<40 || room>100) return null;
    const lower=surfaceBelow(map,edge+dir*80,self.y+30,self.z,25);
    if (!normalFloor(lower) || self.y-lower.start[1]<180 || self.y-lower.start[1]>300) return null;
    plan={tick,id:foe.id,serial:foe.stateSerial,dir,line:self.lineId};
    return [dir>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}

// After the freeze ends, the spike can leave the target above the flat
// runway for only a few more ticks. Jab on landing before the bounce.
export function createSpikeLandingJab() {
  let touch;
  function reset(){touch=null;return false;}
  function ready(self,foe,map,tick,events) {
    if (!touch && self.state!=='RSI_JUMP_COMBO_X') return false;
    if (!map?.lines || !clear(self,foe) || foe.state!=='RSI_DAMAGE_AIR_DOWN') return reset();
    if (!touch) {
      if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_X')) return false;
      touch={tick,id:foe.id,serial:foe.stateSerial,line:self.lastTouchLineId};
      return false;
    }
    if (tick-touch.tick>9 || touch.id!==foe.id || touch.serial!==foe.stateSerial ||
        foe.lastTouchLineId!==touch.line) return reset();
    if (!self.grounded) return false;
    const line=touch.line;
    reset();
    // An Archenemy spear in flight can replace the spike's reaction on
    // the next tick. Leave that approach to the existing spear pickup.
    // A fresh launch at age zero has not crossed the gap yet.
    if (self.sourceArcEnemy?.effects?.some(e=>e.alive && e.dirSpeed>0 && e.nowLifeTime>0 &&
        e.position && e.lockOnUnitUID>0 && e.lockOnUnitUID!==0xffffffff &&
        Math.hypot(e.position[0]-foe.x,e.position[1]-foe.y-100,e.position[2]-foe.z)<
          Math.min(520,e.dirSpeed*(e.maxLifeTime-e.nowLifeTime)))) return false;
    const gap=(foe.x-self.x)*self.facing,height=foe.y-self.y;
    if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==line || line==null ||
        height<155 || height>205 || gap<95 || gap>145 || foe.vy>=0 ||
        foe.vx*self.facing<350 || foe.vx*self.facing>740) return false;
    const floor=map.lines.find(l=>l.lineId===line);
    return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
      surfaceBelow(map,foe.x,foe.y,foe.z,25)===floor &&
      surfaceBelow(map,foe.x+self.facing*180,foe.y,foe.z,25)===floor;
  }
  return {ready,reset};
}

// A dash jump slash can freeze just above the near end of a higher
// platform, behind Raven. Brake after turning, then rise vertically.
// A forward tap above the lip sets up the falling dash Z. Hold down
// through landing so the next jump can follow the victim upstairs.
export function createFrozenRavenShelf() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,enabled) {
    if (!plan && (!enabled || foe.professionId!=='RF' || self.state!=='RSI_WAIT' ||
        !self.grounded || self.lineId==null || previous.length || !map?.lines ||
        !(self.awakening?.remaining>0) || self.canNotJumpTime>0 || self.canNotAttackTime>0)) return null;
    if (self.skillId!=null || foe.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.hp<=0 || foe.hp<=0 || self.buffControls?.jumpBlock || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.buffControls?.dashBlock || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        Math.abs(self.z-foe.z)>20) return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const held=foe.worldStop>0 && stop?.sourceId===self.id && stop.remaining>0;
    const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
    if (!plan) {
      if (!held || foe.worldStop<32/60 || foe.state!=='RSI_DASH_JUMP_COMBO_Z' || foe.grounded ||
          dir===self.facing || foe.facing!==dir || foe.vx*dir<=0 || foe.vy>=0 ||
          gap<18 || gap>38 || height<265 || height>295) return null;
      const upper=surfaceBelow(map,foe.x,foe.y+5,foe.z,20),floor=surfaceBelow(map,self.x,self.y+25,self.z,20);
      if (!normalFloor(floor) || !normalFloor(upper) || floor.lineId!==self.lineId ||
          upper.lineId!==foe.lastTouchLineId || Math.abs(upper.end[1]-upper.start[1])>6 ||
          Math.abs(upper.start[1]-self.y-240)>10 ||
          surfaceBelow(map,foe.x+dir*145,foe.y+5,foe.z,20)!==upper) return null;
      const lip=(dir>0?upper.start:upper.end)[0],inset=(foe.x-lip)*dir;
      if (inset<55 || inset>80 || surfaceBelow(map,lip-dir*45,self.y+25,self.z,20)!==floor) return null;
      plan={start:tick,dir,target:foe.id,serial:foe.stateSerial,base:floor.lineId};
      return [dir>0?'RIGHT':'LEFT'];
    }
    const p=plan,age=tick-p.start;
    if (age>42 || foe.id!==p.target || self.facing!==p.dir || dir!==p.dir) return reset();
    if (p.strike) {
      if (foe.stateSerial!==p.serial && foe.state!=='RSI_DAMAGE_SMALL_BACK') return reset();
      if (self.state==='RSI_DASH_JUMP_COMBO_Z') return ['DOWN'];
      if (self.state==='RSI_DASH_JUMP_LANDING' && self.lineId===p.base){
        reset();return ['UP'];
      }
      return reset();
    }
    if (!held || foe.stateSerial!==p.serial || foe.worldStop<9/60) return reset();
    if (age===1 && self.state==='RSI_WALK') return [];
    if (age===2 && self.state==='RSI_WAIT') return ['UP'];
    if (p.step && self.state==='RSI_DASH_JUMP' && height<0 && gap<=95 && !self.canNotAttackTime){
      p.strike=true;return ['DOWN','Z'];
    }
    if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || gap>95 || height< -60) return reset();
    if (self.vy<=700 && self.vy>=620 && height<=-20 && gap>=50) {
      p.step=true;return [dir>0?'RIGHT':'LEFT'];
    }
    return [];
  }
  return {keys,reset};
}
