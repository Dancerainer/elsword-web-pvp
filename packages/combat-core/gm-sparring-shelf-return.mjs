import {springRoute} from './gm-sparring-spring-escape.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining} from './sparring-armor-standoff.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const edge=(line,dir)=>line[dir>0?'end':'start'][0];
const flat=l=>l && normalFloor(l) && Math.abs(l.start[1]-l.end[1])<6 &&
  Math.abs(l.start[2]-l.end[2])<12;
const free=p=>p.hp>0 && !p.worldStop && !p.manaBreak?.pendingDown && !p.knockdown?.activated &&
  p.skillId==null;
const neutral=p=>p.state==='RSI_WALK' || p.state==='RSI_WAIT' || p.state==='ESSI_SWORD_WAIT';
const confirmed=(a,b,events)=>events.some(e=>e.type==='hit' && e.actorId===a.id &&
  e.targetId===b.id && e.amount>0 && !e.guarded && !e.countered &&
  e.origin?.kind==='character' && e.origin.state===a.state);

// Get clear of an armored pursuer before he drops through the ceiling.
// A lower floor with a spring can carry GM back above the pursuit.
function escape(self,foe,map,dir) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.superArmor ||
      foe.state!=='RSI_DASH' || !foe.grounded || !foe.superArmor ||
      foe.facing!==dir || foe.vx*dir<750 || knightArmorRemaining(foe)<.8 ||
      self.lineId==null || foe.lineId==null || self.hitStop || foe.hitStop) return;
  const lead=(self.x-foe.x)*dir,height=foe.y-self.y;
  if (lead<210 || lead>355 || height<205 || height>275) return;
  const lower=map.lines.find(l=>l.lineId===self.lineId);
  const upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(lower) || !flat(upper)) return;
  const room=(edge(lower,dir)-self.x)*dir;
  if (room<30 || room>155 || Math.abs(edge(upper,dir)-edge(lower,dir))>55) return;
  const lip=edge(lower,dir),deck=surfaceBelow(map,lip,self.y+560,self.z,20);
  if (!flat(deck) || deck.start[1]-self.y<420 || (edge(deck,dir)-lip)*dir<1750) return;
  const route=springRoute(map,upper,lower,deck,lip,dir,self);
  if (route) return {kind:'escape',lower:lower.lineId,landing:route.spring.lineId};
}

// A jab below an adjacent step can hit a runner approaching the lip.
// Make sure the upper deck has room for the landing and follow-up.
function ledge(self,foe,map,dir) {
  if (!self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      foe.y-self.y<225 || foe.y-self.y>250 || self.canNotJumpTime>0 ||
      self.canNotAttackTime>0 || self.buffControls?.attackBlock) return;
  const lower=map.lines.find(l=>l.lineId===self.lineId);
  const upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(lower) || !flat(upper)) return;
  const lip=edge(upper,-dir),depth=(foe.x-lip)*dir;
  if (Math.abs(lip-edge(lower,dir))>12 || depth<0 || depth>125 ||
      (edge(upper,dir)-foe.x)*dir<175 ||
      surfaceBelow(map,foe.x,foe.y+24,self.z,18)!==upper) return;
  return {lower:lower.lineId,upper:upper.lineId,lip};
}

function pickup(self,foe,map,dir,events) {
  if (foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.manaBreak?.active) return;
  const gap=(foe.x-self.x)*dir;
  if (self.state==='RSI_COMBO_Z' && gap>=90 && gap<=215 &&
      foe.state.startsWith('RSI_DAMAGE_SMALL') && confirmed(self,foe,events)) {
    const step=ledge(self,foe,map,dir);
    if (step && (step.lip-self.x)*dir>=105 && (step.lip-self.x)*dir<=195)
      return {...step,kind:'rise'};
  }
  if (self.state!=='RSI_WALK' || self.vx*dir<350 || !neutral(foe) ||
      foe.vx*dir>=-250 || foe.facing!==-dir || gap<260 || gap>360) return;
  const step=ledge(self,foe,map,dir);
  if (step && (step.lip-self.x)*dir>=185 && (step.lip-self.x)*dir<=245)
    return {...step,kind:'jab'};
}

export function createGmShelfReturn() {
  let plan,carry;
  function reset() {plan=carry=null;return null;}
  function keys(self,foe,map,frame,previous,held,events) {
    if (!plan && !carry && !['RSI_WAIT','RSI_WALK','RSI_COMBO_Z','ESI_COMBO_ZZZ'].includes(self.state)) return null;
    if (self.professionId!=='GM' || foe.professionId!=='LK' || !map?.lines || !free(self) ||
        !free(foe) || self.inputLock || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.buffControls?.jumpBlock || Math.abs(self.z-foe.z)>18) return reset();
    const dir=self.facing,forward=key(dir);
    // Carry a confirmed third hit off a short step. Dashing here sends
    // LK across the next shelf before GM can get back under him.
    if (!plan && self.state==='ESI_COMBO_ZZZ' && self.grounded && self.lineId!=null &&
        !self.buffControls?.attackBlock && !foe.superArmor && !foe.invincible &&
        !foe.forceInvincible && !foe.manaBreak?.active && foe.state.startsWith('RSI_DAMAGE_BIG_')) {
      if (!carry && foe.lineId===self.lineId && confirmed(self,foe,events)) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const width=flat(floor)?floor.end[0]-floor.start[0]:0;
        const lip=width?edge(floor,dir):0,room=(lip-foe.x)*dir;
        const below=surfaceBelow(map,lip,self.y,self.z,18);
        const step=surfaceBelow(map,lip+dir*100,self.y+300,self.z,18);
        const runway=(lip-self.x)*dir,gap=(foe.x-self.x)*dir;
        const deep=width>=265 && width<400 && room>=15 && room<=70 &&
          runway>=85 && runway<=145 && flat(step) && Math.abs(step.start[1]-self.y-240)<10 &&
          flat(below) && Math.abs(self.y-below.start[1]-480)<15;
        // On a broader ledge the fourth hit still reaches. It gives
        // GM time to follow onto the next floor with jump Z instead.
        const shallow=self.wayOfSword?.state===-2 && width>=650 && room>=128 && room<=165 &&
          runway>=185 && runway<=240 && flat(below) && Math.abs(self.y-below.start[1]-240)<10 &&
          (edge(below,dir)-lip)*dir>380 && surfaceBelow(map,lip+dir*275,self.y,self.z,18)===below;
        if ((deep || shallow) && gap>=43 && gap<=90 && foe.vx*dir>400)
          carry={serial:self.stateSerial,target:foe.id,dir,last:frame-1,drop:deep?below.lineId:null};
      }
      if (carry && carry.serial===self.stateSerial && carry.last===frame-1 &&
          carry.target===foe.id && carry.dir===dir) {
        carry.last=frame;
        return previous.includes('Z')?[]:['Z'];
      }
    }
    if (carry && carry.target===foe.id && carry.dir===dir && carry.last===frame-1 &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.lastTouchLineId===carry.drop &&
        !foe.invincible && !foe.superArmor && !foe.manaBreak?.active) {
      if (self.state==='ESI_COMBO_ZZZZ') {
        carry.last=frame;
        return [];
      }
      if (self.state==='RSI_JUMP_DOWN' && self.lastTouchLineId===carry.drop &&
          self.vy<0 && Math.abs(foe.y-self.y)<80 && Math.abs(foe.x-self.x)<145 &&
          !previous.includes('Z') && !self.canNotAttackTime) {
        carry=null;
        return ['Z','DOWN'];
      }
    }
    carry=null;
    if (!plan) {
      const start=escape(self,foe,map,dir)??pickup(self,foe,map,dir,events);
      if (!start || (start.kind!=='rise' && held.some(k=>!['LEFT','RIGHT','UP'].includes(k)))) return null;
      plan={...start,dir,map,target:foe.id,last:frame-1,start:frame};
    }
    const p=plan;
    if (p.dir!==dir || p.target!==foe.id || p.map!==map || frame!==p.last+1 || frame-p.start>65)
      return reset();
    p.last=frame;
    if (p.kind==='escape') {
      if (self.grounded && self.lineId===p.lower && (neutral(self) || self.state==='RSI_DASH'))
        return self.state!=='RSI_DASH' && previous.includes(forward)?[]:[forward];
      if (!self.grounded && self.state==='RSI_DASH_JUMP' &&
          self.lastTouchLineId===p.landing && self.vy<0) return [forward];
      return reset();
    }
    if (!foe.grounded || foe.lineId!==p.upper || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.manaBreak?.active || self.buffControls?.attackBlock) return reset();
    const gap=(foe.x-self.x)*dir;
    if (gap<0 || gap>375) return reset();
    if (p.kind==='jab') {
      if (self.state==='RSI_COMBO_Z' && confirmed(self,foe,events)) {
        p.kind='rise';
        p.start=frame;
      } else if (!neutral(foe) || self.lineId!==p.lower || frame-p.start>14) return reset();
      else if (self.state==='RSI_COMBO_Z') return [];
      else if (self.state==='RSI_WALK') return gap<=310?[forward,'Z']:[forward];
      else return reset();
    }
    if (!foe.state.startsWith('RSI_DAMAGE_SMALL')) return reset();
    if (p.kind==='rise') {
      // Buffer a double tap near the end of the jab, then leave the
      // lower deck early enough to cross the lip on the rising arc.
      if (self.state==='RSI_COMBO_Z' && self.lineId===p.lower) {
        if (!p.buffer && self.animationTime*60>=26) p.buffer=frame;
        return !p.buffer || frame===p.buffer+1?[]:[forward];
      }
      if (self.grounded && self.lineId===p.lower) {
        if (self.state==='RSI_DASH') return [forward,'UP'];
        if (neutral(self)) return [forward];
      }
      if (self.state==='RSI_DASH_JUMP' && !self.grounded && self.vy>0 && gap<=180) {
        if (self.y<foe.y+15) return [forward];
        if (self.canNotAttackTime>0 || previous.includes('Z')) return reset();
        p.kind='slash';
        return [forward,'Z'];
      }
      return reset();
    }
    if (p.kind==='slash') {
      if (self.state!=='RSI_DASH_JUMP_COMBO_Z') return reset();
      if (!confirmed(self,foe,events)) return [];
      p.kind='land';
    }
    if (!self.grounded) return self.state==='RSI_DASH_JUMP_COMBO_Z'?['DOWN']:reset();
    if (self.lineId!==p.upper || gap>205) return reset();
    if (self.state==='RSI_COMBO_Z' && confirmed(self,foe,events)) return reset();
    if (!['RSI_DASH_JUMP_LANDING','RSI_COMBO_Z','RSI_WAIT'].includes(self.state)) return reset();
    return previous.includes('Z')?[]:['Z'];
  }
  return {keys,reset};
}
