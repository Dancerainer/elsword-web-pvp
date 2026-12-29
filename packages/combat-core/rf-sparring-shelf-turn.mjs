import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<8 &&
  Math.abs(line.start[2]-line.end[2])<20;

// The target is standing on the shelf behind RF. Rise through its edge,
// slash before the apex and land on that same shelf for the jab.
export function createShelfTurnSlash() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous,events,drill) {
    // Endurance can start during hitstun. Release the landing jab as
    // soon as the activation is observed. Tap away twice for a dash.
    if (route && (route.exit || events.some(e=>e.actorId===foe.id &&
        e.type==='skillStarted' && e.skillId===28218))) {
      const p=route,away=p.dir>0?'LEFT':'RIGHT';
      if (map!==p.map || p.target!==foe.id || tick!==p.last+1 || self.hp<=0 || foe.hp<=0 ||
          self.worldStop || self.inputLock || self.hitStop || self.skillId!=null ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
          self.state.startsWith('RSI_DAMAGE_')) return reset();
      p.exit=true;
      p.last=tick;
      if (p.confirm) {
        p.jab=false;
        p.rushed=true;
        p.landed=tick;
        p.confirm=null;
        return [];
      }
      // A late Endurance activation finds RF locked into the second
      // or third jab. If the next hit would detonate the counter at
      // point blank, let Drill's armor cover it on the first cancel.
      if (p.jab) {
        if (!self.grounded || self.lineId!==p.deck || foe.lineId!==p.deck ||
            !['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZX'].includes(self.state) ||
            self.facing!==p.dir || (foe.x-self.x)*p.dir<=0 || Math.abs(foe.x-self.x)>155 ||
            foe.invincible || foe.forceInvincible || !foe.buffs?.some(b=>b.templateId===238))
          return reset();
        const key=drill?.();
        if (!key || previous.includes(key)) return [];
        reset();
        return [key];
      }
      if (!p.landed) {
        if (!self.grounded) return self.state==='RSI_JUMP_COMBO_Z'?['DOWN',away]:reset();
        if (self.lineId!==p.deck) return reset();
        p.landed=tick;
        return ['DOWN'];
      }
      const active=foe.buffs?.some(b=>b.templateId===238 &&
        b.finalizers?.some(x=>x.kind==='time' && x.remaining>0));
      if (!active) return reset();
      const launch=self.grounded && self.state==='RSI_DASH' && !self.canNotJumpTime &&
        !self.buffControls?.jumpBlock && !previous.includes('UP');
      const forward=p.dir>0?'RIGHT':'LEFT';
      const run=key=>{
        if (self.grounded && self.state==='RSI_WALK' && previous.includes(key)) return [];
        return launch?[key,'UP']:[key];
      };
      if (p.crossing) {
        if (p.wallTurn) return run(away);
        // When GM beat us to the top, cross underneath. Otherwise keep
        // the height advantage and turn before running into the wall.
        if (p.descend) {
          if (!self.grounded || self.lineId!==p.floor)
            return self.grounded && previous.includes('DOWN')?[forward]:[forward,'DOWN'];
          p.descend=false;
        }
        if (p.rushed && self.grounded && self.lineId!==p.floor) {
          if (launch && self.y-foe.y>=220 &&
              !normalFloor(surfaceBelow(map,self.x+350*p.dir,self.y+290,self.z,450))) {
            p.wallTurn=true;
            return [away,'UP'];
          }
          return run(forward);
        }
        if (p.lower) return run(forward);
        if (self.grounded && self.lineId===p.floor && self.state==='RSI_WALK') {
          if (!p.settled) {
            p.settled=true;
            return [forward];
          }
          if (foe.y-self.y<480) return reset();
          p.lower=true;
          return [];
        }
        return [forward];
      }
      if (p.rushed && self.grounded && self.state==='RSI_WALK' && previous.includes(away)) return [];
      if (!launch) return [away];
      if (self.lineId===p.deck)
        return (p.rushed || (self.x-p.lip)*p.dir<60) ? [away,'UP'] : [away];

      // A running jump meets a higher deck on the way down. Probe the
      // landing, including a depth change around a bend. Only reverse
      // over a pursuer that is still at least one level below.
      const above=distance=>{
        const deck=surfaceBelow(map,self.x-distance*p.dir,self.y+290,self.z,200);
        return normalFloor(deck) && Math.abs(deck.start[1]-self.y-240)<10;
      };
      if ((foe.x-self.x)*p.dir<=0) return reset();
      if (above(510)) return [away,'UP'];
      if (p.rushed && self.lineId===p.floor && above(650)) return [away];
      if (p.rushed && foe.y-self.y>=220 && above(-370)) {
        p.crossing=true;
        p.lower=true;
        p.descend=true;
        return [forward,'DOWN'];
      }
      if (self.y-foe.y>=220 && above(-370)) {
        p.crossing=true;
        return [forward,'UP'];
      }
      return reset();
    }
    if (!map?.lines || foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.inputLock || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.state.startsWith('RSI_DAMAGE_') ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.buffs?.some(b=>b.templateId===238) ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
        foe.sourceElesisBreakCharge>=1500 || Math.abs(self.z-foe.z)>15) return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const left=stop?.sourceId===self.id?Math.min(foe.worldStop,stop.remaining)*60:0;
    const h=foe.y-self.y;
    if (!route) {
      const dir=-self.facing,gap=(foe.x-self.x)*dir;
      if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null || previous.length ||
          self.hitStop || self.canNotJumpTime || self.canNotAttackTime || self.buffControls?.jumpBlock ||
          !(self.awakening?.remaining>0) || !foe.grounded || foe.state!=='ESSI_SWORD_WAIT' ||
          foe.facing!==dir || foe.hp>foe.hpMax*.065 || foe.hitStop || !(left>=32) ||
          foe.sourceElesisBreakCharge!==0 || gap<285 || gap>345 || Math.abs(h-240)>8) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const deck=map.lines.find(l=>l.lineId===foe.lineId);
      const at=x=>surfaceBelow(map,x,foe.y+30,self.z,20);
      if (!flat(floor) || !flat(deck) || at(self.x)!==deck || at(foe.x+dir*65)!==deck ||
          surfaceBelow(map,foe.x,self.y+30,self.z,20)!==floor ||
          surfaceBelow(map,self.x+dir*120,foe.y+175,self.z,20)!==deck) return null;
      const edge=dir>0?'start':'end',lip=deck[edge][0],exitLimit=floor[edge][0];
      if ((self.x-exitLimit)*dir<1580 || (self.x-lip)*dir>120) return null;
      route={map,target:foe.id,floor:floor.lineId,deck:deck.lineId,dir,start:tick,last:tick-1,lip,exitLimit};
    }
    const p=route,forward=p.dir>0?'RIGHT':'LEFT',age=tick-p.start,gap=(foe.x-self.x)*p.dir;
    if (p.map!==map || foe.id!==p.target || tick!==p.last+1 || age>75 ||
        foe.lineId!==p.deck || !foe.grounded || gap<=0) return reset();
    p.last=tick;
    if (!p.slash) {
      if (left<13 || age>12 || foe.state!=='ESSI_SWORD_WAIT' || self.buffControls?.jumpBlock) return reset();
      if (self.grounded) return age<=1 && self.lineId===p.floor?[forward,'UP']:reset();
      if (self.state!=='RSI_JUMP_UP' || self.facing!==p.dir) return reset();
      if (h>75) return [forward];
      if (self.canNotAttackTime || previous.includes('Z')) return reset();
      p.slash=true;
      return ['Z'];
    }
    if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.state==='RSI_JUMP_COMBO_Z' && e.amount>0 && !e.countered && !e.guarded)) p.hit=true;
    if (!p.hit && left<=0 || p.hit && !foe.state.startsWith('RSI_DAMAGE_')) return reset();
    if (!p.jab) {
      if (!self.grounded) return self.state==='RSI_JUMP_COMBO_Z'?['DOWN']:reset();
      if (!p.hit || self.lineId!==p.deck || gap>225 || self.canNotAttackTime) return reset();
      p.jab=true;
      return [forward,'Z'];
    }
    if (self.lineId!==p.deck || !self.grounded || self.facing!==p.dir) return reset();
    // Without Drill, keep the next command uncommitted through both
    // input phases. A clean confirm still starts the same ZZX on time.
    if (p.confirm || self.mp<50 || self.cooldowns?.[24203]>0) {
      if (['RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(self.state) &&
          events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.countered && !e.guarded)) p.confirm={tick,state:self.state};
      if (p.confirm && self.state===p.confirm.state) {
        if (tick-p.confirm.tick<2) return [];
        p.confirm=null;
        return [self.state==='RSI_COMBO_Z'?'Z':'X'];
      }
    }
    // Let ZZX finish the string instead of cancelling its startup for 80 MP.
    if (self.state==='RSI_COMBO_ZZX' && foe.hp<=8000 && gap<=150 && !self.hitStop &&
        foe.state.startsWith('RSI_DAMAGE_SMALL_') && foe.sourceElesisBreakCharge<1150) return [];
    return null;
  }
  return {keys,reset};
}
