import {jumpPlatformRequest} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const dashZ='RSI_DASH_COMBO_Z';
const aerialX='RSI_DASH_JUMP_COMBO_X';

// Dash Z must make contact after leaving the edge. That changes the
// launch enough for the second aerial X to pin Raven on the higher deck.
// The attacker falls farther and takes the spring back to standing Z.
function springBelow(self,foe,map,sign) {
  if (!self.grounded || self.lineId==null || foe.lineId!==self.lineId || !foe.grounded ||
      foe.state!=='RSI_DAMAGE_SMALL_BACK' || self.state!=='RSI_COMBO_ZZZ' ||
      Math.abs(foe.y-self.y)>5 || Math.abs(foe.z-self.z)>15 ||
      !map?.lines || self.hitStop || self.inputLock || self.worldStop ||
      self.buffControls?.dashBlock || self.canNotJumpTime>0 ||
      !(self.awakening?.remaining>3) || foe.core?.parrying || foe.core?.phase==='attack') return false;
  const gap=(foe.x-self.x)*sign;
  const gauge=foe.knockdown;
  // Leave room for the carry, the spring pickup and the next two jabs.
  if (!(gauge?.max>0) || gauge.now+Math.max(0,gauge.pending??0)+69>=gauge.max ||
      gap<68 || gap>73 || self.vx*sign<395 || self.vx*sign>440 ||
      foe.vx*sign<720 || foe.vx*sign>760) return false;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(deck) || (sign>0?deck.nextLine:deck.beforeLine)!==-1) return false;
  const lip=(sign>0?deck.end:deck.start)[0];
  const room=(lip-foe.x)*sign;
  if (room<17 || room>46) return false;
  const flat=l=>Math.abs(l.start[1]-l.end[1])<=5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<20;
  const at=(d,h)=>surfaceBelow(map,lip+sign*d,self.y+h,self.z,20);
  const shelf=at(480,275);
  if (!flat(deck) || !normalFloor(shelf) || !flat(shelf) || Math.abs(shelf.start[1]-self.y-240)>5 ||
      at(850,275)!==shelf || at(180,20) || at(430,20)) return false;
  const pad=map.lines.find(line=>{
    const flag=line.nativeFields?.ENABLE ?? line.ENABLE;
    if ([0,false,'FALSE'].includes(flag?.symbol ?? flag?.$symbol ?? flag) ||
        Math.abs(self.y-line.start[1]-840)>10 || !flat(line) ||
        Math.abs((sign>0?line.start:line.end)[0]-lip)>5 ||
        ((sign>0?line.end:line.start)[0]-lip)*sign<550) return false;
    const standing={grounded:true,hp:self.hp,state:'RSI_WAIT',facing:sign};
    const kick=jumpPlatformRequest(standing,line);
    return kick && !kick.absolute && standing.facing===sign &&
      Math.abs(kick.x-1500)<30 && Math.abs(kick.y-3800)<30;
  });
  return pad && {pad:pad.lineId,shelf:shelf.lineId};
}

export function createLkSpringCarry() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,events,map,frame,previous) {
    if (!run && self.state!=='RSI_COMBO_ZZZ') return null;
    if (foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
        self.state.startsWith('RSI_DAMAGE_') || foe.invincible || foe.forceInvincible>0 ||
        foe.superArmor || foe.knockdown?.activated || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
        !foe.state.startsWith('RSI_DAMAGE_')) return reset();
    const hit=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.amount>0 && !e.guarded && !e.countered && e.origin?.kind==='character' && e.origin.skillId==null);
    const sign=self.facing,forward=sign>0?'RIGHT':'LEFT';
    if (!run) {
      if (hit?.origin.state!==self.state || previous.includes(forward)) return null;
      const lane=springBelow(self,foe,map,sign);
      if (!lane) return null;
      run={...lane,start:frame,sign,target:foe.id};
    }
    const age=frame-run.start;
    if (run.target!==foe.id || Math.abs(foe.z-self.z)>25 || self.worldStop>0 || foe.worldStop>0)
      return reset();
    // As LK rises back through the upper deck, brake a little before
    // crossing the target. Otherwise the jab pushes toward the short edge.
    if (run.landing) {
      if (age>104 || foe.state!=='RSI_DAMAGE_BIG_BACK') return reset();
      if (!foe.grounded && frame-run.landing<=2) return null;
      if (foe.lineId!==run.shelf) return reset();
      if (!run.bounced) {
        if (self.lastTouchLineId===run.pad && self.vy>3100 && self.state==='RSI_JUMP_UP')
          run.bounced=true;
        return null;
      }
      if (self.vy<=1300) return reset();
      if (self.vy>=3100 || !['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return null;
      const room=(foe.x-self.x)*run.sign;
      if (room>=92 || room< -30) return null;
      return [(room<12?-run.sign:run.sign)>0?'RIGHT':'LEFT'];
    }
    if (sign!==run.sign || (foe.x-self.x)*sign<0 || age>58) return reset();
    if (hit?.origin.state===dashZ) {
      if (self.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.vy<=0) return reset();
      run.jab=frame;
    }
    if (hit?.origin.state===aerialX) run.cut=true;
    if (age===1) return [];
    if (run.jab==null) {
      if (age>14) return reset();
      return age>=3 && self.state!==dashZ && !previous.includes('Z')?[forward,'Z']:[forward];
    }
    if (self.state==='ESSI_KNIGHT_DASH_JUMP_COMBO_X2') {
      if (hit?.origin.state===self.state && run.cut) run.landing=frame;
      return null;
    }
    if (foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
        self.grounded || age>32 && !run.cut) return reset();
    if (self.hitStop>0 || self.inputLock>0) return [forward];
    if (frame-run.jab<3 || self.state===aerialX && !run.cut || previous.includes('X')) return [forward];
    return [forward,'X'];
  }
  return {keys,reset};
}
