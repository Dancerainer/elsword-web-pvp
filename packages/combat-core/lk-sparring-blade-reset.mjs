import {normalFloor} from './sparring-lane-navigation.mjs';

const blade='ESSI_SI3_ES_ARMAGEDDON_BLADE';
const waiting=state=>state==='RSI_WAIT' || state==='ESSI_SWORD_WAIT';

// A late Vitality hit can carry the gauge well across neutral. The wall
// catches the slide from the second jab, then holds Raven over the spike.
function canExtend(self,foe,map) {
  const kd=foe.knockdown,dir=self.facing,gap=(foe.x-self.x)*dir;
  if (self.professionId!=='LK' || foe.professionId!=='RF' ||
      self.state!=='RSI_COMBO_ZZZ' || self.wayOfSword?.state!==2 ||
      !(self.wayOfSword.point>0 && self.wayOfSword.point<=950) ||
      self.mp<self.manaBreak.minimumCharge+175 || self.skillId!=null ||
      self.buffs?.some(b=>b.templateId===322) || self.hitStop || self.worldStop ||
      self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>8 || gap<55 || gap>95 || foe.hp<foe.hpMax*.18 ||
      !/^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(foe.state) || foe.worldStop ||
      foe.facing!==dir && foe.core?.level>0 && foe.awakening?.remaining>0) return false;
  const used=kd?.now+Math.max(0,kd?.pending??0);
  // Keep room for Z and ZZ. A third jab would fill the gauge before 66X.
  if (!(used>=kd?.max*.6 && used<=kd.max-20)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5 ||
      Math.abs(floor.start[2]-floor.end[2])>12) return false;
  const edge=floor[dir>0?'end':'start'][0],room=(edge-foe.x)*dir;
  return floor[dir>0?'nextLine':'beforeLine']===-2 && room>=140 && room<=265 &&
    Math.abs(edge-map.bounds?.[dir>0?'max':'min']?.[0])<2;
}

export function createLkBladeReset() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous,held,events,cast) {
    if (!plan && self.state!=='RSI_COMBO_ZZZ') return null;
    if (self.hp<=0 || foe.hp<=0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
        self.state.startsWith('RSI_DAMAGE') || self.buffControls?.inputBlock ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null ||
        Math.abs(foe.z-self.z)>18) return reset();
    const hit=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.origin?.kind==='character' && e.origin.state===self.state && e.amount>0 && !e.guarded && !e.countered);
    if (!plan) {
      if (!hit || !canExtend(self,foe,map)) return null;
      const start=cast(self,'blade',self.manaBreak.minimumCharge,175);
      if (!start) return null;
      plan={target:foe.id,dir:self.facing,deck:self.lineId,start:frame,last:frame};
      return start;
    }
    const p=plan,dir=p.dir,toward=dir>0?'RIGHT':'LEFT';
    if (p.target!==foe.id || frame!==p.last+1 || frame-p.start>270 || self.facing!==dir ||
        (self.grounded && self.lineId!==p.deck) || (foe.grounded && foe.lineId!==p.deck) ||
        !foe.state.startsWith('RSI_DAMAGE') || (foe.x-self.x)*dir< -10) return reset();
    p.last=frame;
    const tap=k=>previous.includes(k)?[]:[k];
    // The cast event can precede the change out of the jab animation.
    if (!p.cut && self.state==='RSI_COMBO_ZZZ' && frame-p.start<=4) return [];
    if (self.state===blade) {
      if (hit) p.cut=true;
      return [];
    }
    if (!p.cut) return reset();
    if (p.run==null) {
      if (waiting(self.state) && !p.jab && Math.abs(foe.x-self.x)<265) return tap('Z');
      if (self.state==='RSI_COMBO_Z') {
        if (hit) p.jab=true;
        return p.jab?tap('Z'):[];
      }
      if (self.state!=='RSI_COMBO_ZZ' || !p.jab) return reset();
      if (!hit) return [];
      p.run=frame;
    }
    // Release X after the launcher. A second X queues the charged slash.
    if (!p.lift) {
      if (self.state==='RSI_DASH') return [toward,'X'];
      if (self.state==='RSI_DASH_COMBO_X') {
        if (!hit) return [];
        p.lift=true;
      } else if (frame-p.run<21 && ['RSI_COMBO_ZZ','RSI_COMBO_ZZZ','RSI_WALK','RSI_WAIT'].includes(self.state))
        return (frame-p.run)%3===1?[]:[toward];
      else return reset();
    }
    if (self.state==='RSI_DASH_COMBO_X' || waiting(self.state)) return tap('UP');
    if (self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN') return ['DOWN','X'];
    if (self.state==='RSI_JUMP_COMBO_X') {
      if (hit) p.spike=true;
      return ['DOWN'];
    }
    if (p.spike && self.state==='RSI_JUMP_LANDING') return tap('Z');
    reset();
    return null;
  }
  return {keys,reset};
}
