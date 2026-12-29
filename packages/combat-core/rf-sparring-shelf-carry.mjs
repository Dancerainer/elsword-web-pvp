import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const airborne='RSI_DAMAGE_AIR_UP';
const cut='RSI_JUMP_COMBO_Z';
const confirmed=(events,self,foe,state)=>events.some(e=>e.type==='hit' && e.actorId===self.id &&
  e.targetId===foe.id && e.amount>0 && e.origin?.state===state && !e.guarded && !e.countered);

// Follow the joined floor through a bend. A spike would carry the target
// onto the raised shelf over the downhill side, leaving RF on the low path.
function shelfAhead(map,self,foe,dir) {
  const lines=map?.lines;
  if (!lines || foe.lastTouchLineId==null || self.lineId==null) return false;
  let floor=lines.find(l=>l.lineId===self.lineId);
  const end=dir>0?'end':'start';
  let shared=false;
  for(let i=0;i<16 && normalFloor(floor);i++) {
    if (floor.lineId===foe.lastTouchLineId)shared=true;
    const [x,y,z]=floor[end],distance=(x-foe.x)*dir;
    if (Math.abs(y-self.y)>10 || distance>340)break;
    const next=joinedFloor(map,floor,dir);
    if (shared && distance>=245 && next && next[end][1]<y-35) {
      const shelf=surfaceBelow(map,x+dir*24,y+300,z,30);
      return normalFloor(shelf) && Math.abs(shelf[dir>0?'start':'end'][0]-x)<20 &&
        Math.abs(shelf.start[1]-y-240)<20 && Math.abs(shelf.end[1]-shelf.start[1])<10;
    }
    floor=next;
  }
  return false;
}

// A high flat deck can catch a rising opponent before the usual
// spike reaches them. Allow room for a jab on the landing side.
function highDeck(map,self,foe,dir) {
  if (self.lineId==null || foe.lastTouchLineId!==self.lineId || Math.abs(foe.z-self.z)>20 ||
      foe.knockdown?.now>=foe.knockdown?.max*.65) return null;
  const base=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(base) || Math.abs(base.start[1]-base.end[1])>8) return null;
  const surface=step=>surfaceBelow(map,foe.x+dir*step,self.y+355,self.z,25);
  const top=surface(210);
  if (!normalFloor(top) || top.start[1]-self.y<295 || top.start[1]-self.y>320 ||
      Math.abs(top.start[1]-top.end[1])>6 || Math.abs(top.start[2]-top.end[2])>15 ||
      ![125,175,250].every(step=>surface(step)===top))return null;
  return top;
}

function climbDeck(p,self,foe,events,tick,previous,forward,gap,rise) {
  const age=tick-p.start,deck=p.deck;
  if (self.buffControls?.jumpBlock || gap< -8 || gap>190 ||
      Math.abs(self.z-foe.z)>25 || age>85 || tick!==p.last+1 || self.facing!==p.dir) return null;
  p.last=tick;
  if (p.jab) {
    if (!self.grounded || self.lineId!==deck.lineId || age-p.jab>36 ||
        !foe.state.startsWith('RSI_DAMAGE_') || !['RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(self.state)) return null;
    if (!p.third && confirmed(events,self,foe,'RSI_COMBO_ZZ') &&
        foe.grounded && foe.lineId===deck.lineId && self.state==='RSI_COMBO_ZZ' &&
        /^RSI_DAMAGE_(?:SMALL|BIG)/.test(foe.state)) {
      const side=p.dir>0?'start':'end';
      if (joinedFloor(p.map,deck,-p.dir))return null;
      // ZZX slides back off the landing lip before the swing connects.
      const room=(self.x-deck[side][0])*p.dir;
      if (room>=0 && room<65) p.third=true;
      else return null;
    }
    if (p.third) return self.state!=='RSI_COMBO_ZZ'?null:previous.includes('Z')?[]:['Z'];
    // Let the usual jab controller issue ZZ while we watch for its hit.
    return undefined;
  }
  if (p.strike!=null && !p.hit && confirmed(events,self,foe,cut)) {
    if (foe.state!=='RSI_DAMAGE_AIR_SMALL')return null;
    p.hit=true;
    p.serial=foe.stateSerial;
  }
  const nearApex=!p.hit && p.strike!=null && foe.state==='RSI_DAMAGE_AIR_FALL';
  if (foe.grounded || !nearApex &&
      (foe.stateSerial!==p.serial || foe.state!==(p.hit?'RSI_DAMAGE_AIR_SMALL':airborne)))return null;
  if (self.grounded) {
    if (age<=14 && self.state==='RSI_COMBO_ZZXX' && self.lineId===p.base)return [forward];
    if (age<=14 && self.state==='RSI_WAIT' && self.lineId===p.base && !previous.includes('UP') && !self.canNotJumpTime)
      return [forward,'UP'];
    if (!p.hit || self.lineId!==deck.lineId || self.state!=='RSI_JUMP_LANDING' ||
        self.canNotAttackTime || previous.includes('Z') || rise<30 || rise>185 || gap>155) return null;
    p.jab=age;
    return ['Z'];
  }
  if (p.strike==null) {
    if (self.state==='RSI_WALK' && self.vy>1400 && age<=15)return [forward];
    if (self.state!=='RSI_JUMP_UP' || self.vy<700 || age>28)return null;
    const lip=deck[p.dir>0?'start':'end'][0];
    if (rise>145 || self.y<deck.start[1]-80 || (lip-self.x)*p.dir>45)return [forward];
    if (rise<50 || gap>165 || previous.includes('Z') || self.canNotAttackTime) return null;
    p.strike=tick;
    return ['Z'];
  }
  if (self.state!==cut || !p.hit && tick-p.strike>10) return null;
  return ['DOWN'];
}

export function createRavenShelfCarry() {
  let route;
  const reset=()=>{route=null;return null;};
  function keys(self,foe,map,tick,events,previous) {
    if (!route && self.state!=='RSI_COMBO_ZZXX')return null;
    if (foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 || self.hitStop || self.worldStop ||
        self.inputLock || self.skillId!=null || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.skillId!=null || foe.superArmor ||
        foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.worldStop || foe.hitStop)
      return reset();
    const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
    if (!route) {
      if (!self.grounded || foe.grounded || foe.state!==airborne || self.buffControls?.jumpBlock ||
          gap<80 || gap>175 || Math.abs(rise)>10 || Math.abs(foe.z-self.z)>100 ||
          foe.vx*dir<850 || foe.vx*dir>1050 || foe.vy<1650 || foe.vy>1950 ||
          previous.includes('UP') || !confirmed(events,self,foe,'RSI_COMBO_ZZXX'))return null;
      const deck=highDeck(map,self,foe,dir);
      if (deck) {
        route={target:foe.id,serial:foe.stateSerial,dir,start:tick,last:tick,deck,map,base:self.lineId};
        return [dir>0?'RIGHT':'LEFT'];
      }
      if (gap>135 || !shelfAhead(map,self,foe,dir))return null;
      route={target:foe.id,dir,serial:foe.stateSerial,start:tick,last:tick};
      return ['UP'];
    }
    const p=route,age=tick-p.start,forward=dir>0?'RIGHT':'LEFT';
    if (p.deck) {
      if (foe.id!==p.target || map!==p.map)return reset();
      const held=climbDeck(p,self,foe,events,tick,previous,forward,gap,rise);
      if (held===null)return reset();
      return held??null;
    }
    if (tick!==p.last+1 || age>70 || dir!==p.dir || p.target!==foe.id ||
        foe.grounded || gap< -10 || gap>180 || Math.abs(foe.z-self.z)>105)return reset();
    p.last=tick;
    if (p.strike!=null && !p.hit && confirmed(events,self,foe,cut)) {
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL')return reset();
      p.hit=true;
      p.serial=foe.stateSerial;
    }
    if (foe.stateSerial!==p.serial || foe.state!==(p.hit?'RSI_DAMAGE_AIR_SMALL':airborne))
      return reset();
    if (self.grounded) {
      if (age<14 && self.state==='RSI_COMBO_ZZXX' && !self.buffControls?.jumpBlock)
        return age===1?['DOWN']:[];
      const jab=p.hit && self.state==='RSI_JUMP_LANDING' && !self.canNotAttackTime &&
        gap>=0 && gap<140 && rise>80 && rise<235 && foe.vy< -850 && !previous.includes('Z');
      reset();
      return jab?['Z']:null;
    }
    if (p.strike==null) {
      if (self.state!=='RSI_JUMP_UP' || self.vy<650 || age>26)return reset();
      if (rise>130)return [forward];
      if (rise<75 || gap>130 || self.canNotAttackTime || previous.includes('Z'))return reset();
      p.strike=tick;
      return [forward,'Z'];
    }
    if (self.state!==cut || (!p.hit && tick-p.strike>9))return reset();
    const result=gap>35?[forward]:[];
    // A single down tap after contact advances the landing jab by a
    // frame. Holding it longer leaves the target above the jab.
    if (p.hit && !p.dipped && self.vy>0 && self.vy<450) {
      p.dipped=true;
      result.push('DOWN');
    }
    return result;
  }
  return {keys,reset};
}
