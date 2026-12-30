import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {openScreenTarget} from './sparring-screen-pickup.mjs';

// Strong Iron Body is usable even in hit stun. Do not buffer a second
// hit until the landing confirms that GM has left the burst unarmed.
export function createRfGmFreeze() {
  let plan,closing;
  function reset() {plan=null;closing=null;return null;}

  // Early contact at the apex can knock GM onto a shelf above RF.
  // Keep running while she clears its edge. During the five startup
  // frames she needs to drop into the rising X over the same floor.
  function approach(self,foe,map,tick,request,canOpen) {
    if (!request && !closing) return null;
    if (foe.professionId!=='GM' || foe.state!=='RSI_DASH_JUMP' || foe.grounded ||
        self.state!=='RSI_DASH' || !self.grounded || self.lineId==null ||
        self.facing===foe.facing ||
        self.skillId!=null || self.worldStop || self.inputLock || self.hitStop ||
        self.buffControls?.dashBlock || self.buffControls?.jumpBlock || self.buffControls?.inputBlock ||
        !(self.awakening?.orbs>0) || self.awakening.remaining>0 || !openScreenTarget(foe) ||
        Math.abs(self.z-foe.z)>20 || foe.vx*self.facing>=-550 || !map?.lines) return reset();
    const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
    if (!closing) {
      if (gap<465 || gap>570 || rise<265 || rise>325 || foe.vy<=0 || foe.vy>1250) return null;
      const shelf=surfaceBelow(map,foe.x+dir*130,foe.y+60,foe.z,20);
      if (!normalFloor(shelf) || ![shelf.lineId,self.lineId].includes(foe.lastTouchLineId) ||
          Math.abs(shelf.start[1]-self.y-240)>10 ||
          Math.abs(shelf.end[1]-shelf.start[1])>8 ||
          surfaceBelow(map,foe.x-dir*180,self.y+320,self.z,20)?.lineId!==self.lineId)
        return null;
      closing={id:foe.id,serial:foe.stateSerial,dir,start:tick,previous:tick-1};
    }
    if (closing.id!==foe.id || closing.serial!==foe.stateSerial || dir!==closing.dir ||
        tick!==closing.previous+1 || tick-closing.start>16 || gap<80 || gap>575 ||
        rise<180 || rise>370) return reset();
    closing.previous=tick;
    const landing=foe.x+foe.vx*5/60;
    if (canOpen && foe.vy<=-750 && rise<=305 && (landing-self.x)*dir>=15 &&
        (landing-self.x)*dir<=135 &&
        surfaceBelow(map,landing,self.y+320,foe.z,20)?.lineId===self.lineId) {
      closing=null;
      return ['AWAKEN'];
    }
    if (gap<145 || foe.vy< -1250) return reset();
    return [dir>0?'RIGHT':'LEFT'];
  }

  function keys(self,foe,map,tick,previous,awaiting,held,events) {
    if (!plan && !awaiting) return null;
    if (foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
        Math.abs(self.z-foe.z)>20 || !map?.lines) return reset();
    const gap=(foe.x-self.x)*self.facing;
    if (!plan) {
      if (self.state!=='RSI_DASH_JUMP_COMBO_Z' || self.grounded || !self.awakening?.remaining ||
          foe.state!=='RSI_DASH_JUMP' || foe.grounded || !(foe.worldStop>0) ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
          foe.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId ||
          gap<135 || gap>265 || Math.abs(foe.y-self.y)>55 || foe.vx*self.facing>=0) return null;
      const deck=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
      if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>6) return null;
      plan={target:foe.id,dir:self.facing,deck:deck.lineId,last:tick,start:tick};
      return null;
    }
    const p=plan;
    if (p.target!==foe.id || tick!==p.last+1) return reset();
    p.last=tick;
    const armed=foe.buffs?.some(b=>b.templateId===238);
    if (p.exit) {
      if (!armed || !self.grounded || tick-p.exit>40 || (foe.x-self.x)*p.dir>650 ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      return [p.dir>0?'LEFT':'RIGHT'];
    }
    if (self.facing!==p.dir || tick-p.start>30 || gap<=0 || gap>410) return reset();
    if (!p.hit) {
      if (foe.worldStop>0) return null;
      if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) return reset();
      p.hit=true;
    }
    if (!foe.state.startsWith('RSI_DAMAGE_SMALL_')) return reset();
    if (!self.grounded && self.state==='RSI_DASH_JUMP_COMBO_Z') return null;
    if (self.state!=='RSI_DASH_JUMP_LANDING' || !self.grounded || !foe.grounded ||
        self.lineId!==p.deck || foe.lineId!==p.deck || self.hitStop || self.canNotAttackTime ||
        previous.includes('Z') || Math.abs(self.y-foe.y)>15 || gap>330) return reset();
    if (armed) {
      p.exit=tick;
      return [p.dir>0?'LEFT':'RIGHT'];
    }
    reset();
    return ['Z'];
  }
  return {keys,reset,approach};
}
