import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {skillInputBlockReason,SKILL_SLOT_KEYS} from './skill-availability.mjs';

// In a head-on crossing over a descent, reversing twice inside the tap
// window starts an air dash. Keep facing forward and jab instead if LK
// has crossed by less than half a tick and is falling into the blade.
function crossingDeck(self,foe,map,previous,held) {
  const dir=self.facing,toward=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
  if (self.state!=='RSI_JUMP_UP' || self.grounded || self.canNotAttackTime>0 || self.hitStop>0 ||
      held.length!==1 || held[0]!==back || !previous.includes(toward) || previous.includes('Z') ||
      foe.state!=='RSI_JUMP_DOWN' || foe.grounded || foe.facing!==-dir ||
      self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId ||
      self.vx*dir<450 || foe.vx*dir> -450 || self.vy<440 || self.vy>650 || foe.vy>=0 ||
      foe.vy< -400 || foe.y-self.y<150 || foe.y-self.y>180) return null;
  const crossed=(self.x-foe.x)*dir;
  if (crossed<0 || crossed>(self.vx-foe.vx)*dir/120) return null;
  const ramp=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!normalFloor(ramp)) return null;
  const [start,end]=dir>0?['start','end']:['end','start'];
  const room=(ramp[end][0]-self.x)*dir;
  if (room<0 || room>110 || ramp[start][1]-ramp[end][1]<100) return null;
  const deck=joinedFloor(map,ramp,dir);
  if (!deck || Math.abs(deck.start[1]-deck.end[1])>6 || Math.abs(deck.start[2]-deck.end[2])>25 ||
      (dir>0?deck.nextLine:deck.beforeLine)!==-1) return null;
  const lip=deck[end];
  const shelf=surfaceBelow(map,lip[0]+dir*35,lip[1]+285,lip[2],25);
  return normalFloor(shelf) && Math.abs(shelf.start[1]-lip[1]-240)<=20 ? deck : null;
}

// A drop Z knocks a rising target onto the shelf GM just left. Meet the
// jump with dash Z on the upper deck so dash ZZ can keep them in hitstun.
export function createGmHoldHighJab() {
  let jab,cross;
  function reset() { jab=cross=null; return null; }

  function keys(self,foe,map,frame,previous,held) {
    if (foe.professionId==='LK') {
      if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
          self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
          self.manaBreak?.active || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
          foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
          Math.abs(self.z-foe.z)>25) return reset();
      if (!cross) {
        const deck=crossingDeck(self,foe,map,previous,held);
        if (!deck) return null;
        cross={deck,dir:self.facing,start:frame,last:frame};
        return ['Z'];
      }
      if (frame!==cross.last+1 || self.facing!==cross.dir || !map.lines.includes(cross.deck)) return reset();
      cross.last=frame;
      if (!cross.hit) {
        if (frame-cross.start>7 || self.state!=='RSI_JUMP_COMBO_Z') return reset();
        cross.hit=foe.state==='RSI_DAMAGE_AIR_SMALL';
        return null;
      }
      if (!/^RSI_DAMAGE_(AIR_SMALL|SMALL_BACK|BIG_BACK)/.test(foe.state)) return reset();
      // On the next flat, a dash cancel after the back hit drives the
      // knight to the wall with almost no knockdown allowance left.
      const gap=(foe.x-self.x)*cross.dir;
      if (self.state==='ESI_COMBO_ZZZ' && foe.state==='RSI_DAMAGE_BIG_BACK' &&
          self.grounded && foe.grounded && self.lineId===cross.deck.lineId && self.lineId===foe.lineId &&
          foe.facing===cross.dir && gap>=55 && gap<=95)
        return previous.includes('X')?[]:['X'];
      return null;
    }
    if (jab) {
      // Keep the normal follow-up. Save Iron Body only while this swing
      // is racing the same rising jump Z. Release on a changed approach.
      const age=frame-jab.start;
      // RF's first three takeoff inputs can start a slash that hits before
      // dash Z. Allow the normal defensive skill response in that case.
      if ((age<4 && foe.state==='RSI_JUMP_COMBO_Z') || frame!==jab.last+1 || age>8 ||
          !self.grounded || self.lineId!==jab.shelf || self.facing!==jab.sign ||
          foe.grounded || foe.skillId!=null || foe.superArmor || foe.invincible ||
          foe.forceInvincible>0 || foe.vy<=0 || foe.vx*jab.sign>0 ||
          (foe.x-self.x)*jab.sign<0 || Math.abs(foe.x-self.x)>175 ||
          !['RSI_JUMP_UP','RSI_JUMP_COMBO_Z'].includes(foe.state)) return reset();
      jab.last=frame;
      // Standing Z reaches three frames sooner. At a shared wall, let
      // RF rise high enough for the first hit to land on the upper deck.
      if (jab.walk && age<=3) {
        if (self.state!=='RSI_WAIT' || self.skillId!=null || self.canNotAttackTime>0 ||
            skillInputBlockReason(self) || foe.hitStop>0 || foe.worldStop>0) return reset();
        if (age<3) return [];
        if (self.y-foe.y>140 || Math.abs(foe.x-self.x)>135) return reset();
        return ['Z'];
      }
      if (self.state!==(jab.walk?'RSI_COMBO_Z':'RSI_DASH_COMBO_Z')) return reset();
      const slot=self.loadout.findIndex(entry=>entry?.skillId===28218);
      return held.length===1 && slot>=0 && held[0]===SKILL_SLOT_KEYS[slot] ? [] : null;
    }

    const walk=self.state==='RSI_WALK';
    const toward=self.facing>0?'RIGHT':'LEFT';
    if (held.length!==1 || (held[0]!=='DOWN' && held[0]!==toward) || previous.includes('Z') || !map?.lines ||
        self.professionId!=='GM' || (!walk && self.state!=='RSI_DASH') || !self.grounded ||
        self.lineId==null || self.skillId!=null || self.canNotAttackTime>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || skillInputBlockReason(self) ||
        foe.professionId!=='RF' || foe.grounded || foe.state!=='RSI_JUMP_UP' || foe.hp<=0 ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.skillId!=null ||
        foe.hitStop>0 || foe.worldStop>0 || foe.lastTouchLineId==null ||
        self.lineId===foe.lastTouchLineId || Math.abs(foe.z-self.z)>30) return null;

    const sign=self.facing,gap=(foe.x-self.x)*sign,height=self.y-foe.y;
    if (gap<100 || gap>170 || height<200 || height>220 || self.vx*sign<(walk?450:700) ||
        foe.facing!==-sign || foe.vx*sign>-450 || foe.vy<1600 || foe.vy>1750) return null;

    // Both contacts need room on the same flat shelf, including knockback.
    const shelf=map.lines.find(line=>line.lineId===self.lineId);
    const lower=map.lines.find(line=>line.lineId===foe.lastTouchLineId);
    if (!shelf || !lower || !normalFloor(shelf) || !normalFloor(lower) ||
        Math.abs(shelf.end[1]-shelf.start[1])>8 ||
        surfaceBelow(map,foe.x,foe.y,foe.z,35)!==lower) return null;
    if (walk) {
      const edge=line=>sign>0?Math.max(line.start[0],line.end[0]):Math.min(line.start[0],line.end[0]);
      if (held[0]!=='DOWN' || gap<130 || gap>160 || Math.abs(edge(shelf)-edge(lower))>5 ||
          Math.abs(edge(shelf)-foe.x)>35 || surfaceBelow(map,foe.x,self.y+20,self.z,35)!==shelf) return null;
    } else if (surfaceBelow(map,foe.x+145*sign,self.y+20,self.z,35)!==shelf) return null;
    jab={start:frame,last:frame,shelf:self.lineId,sign,walk};
    return walk?[]:['Z'];
  }
  return {keys,reset};
}
