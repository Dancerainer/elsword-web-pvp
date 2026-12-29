import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

const resting=a=>a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT';
const shielding=a=>a.buffs?.some(b=>b.templateId===238);

// A guard armed in hitstun can outlive the stagger. Remember it
// across the first jump so we do not land a Z on a waiting counter.
export function createGmBreakSpacing() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (foe.professionId!=='GM' || !map?.lines || self.superArmor || self.skillId!=null ||
        self.hp<=0 || foe.hp<=0 || self.worldStop || self.inputLock || self.hitStop ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.downForce ||
        self.state.startsWith('RSI_DAMAGE')) return reset();
    const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
    const away=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    const rush=foe.state==='ESI_SI_A_EL_RUSHING_SWORD_2nd' && foe.superArmor && foe.facing===-dir;
    if (!run) {
      if (!dir || !self.grounded) return null;
      if (rush && gap>1050 && !held.length && !previous.length && resting(self) && self.canNotJumpTime<=0 &&
          retreatArc(map,self,dir)?.reach>500) {
        run={dir,map,start:frame,rush:true};
      } else {
        if (gap>220 || !foe.state.startsWith('RSI_DAMAGE_') || !shielding(foe) ||
            !foe.knockdown?.max || foe.knockdown.now<foe.knockdown.max ||
            !(self.state==='RSI_DASH_END' || self.state==='RSI_DASH' || self.state==='RSI_WALK') ||
            !(retreatArc(map,self,dir)?.reach>1050)) return null;
        run={dir,map,start:frame};
      }
    }
    if (run.map!==map || frame-run.start>480 ||
        (run.rush ? !rush : !shielding(foe))) return reset();
    if (run.summit) {
      // Cross over the pursuit on a separate deck. Turning around
      // when X order flips would send us down onto the armed guard.
      const across=run.dir>0?'LEFT':'RIGHT',side=run.dir>0?'RIGHT':'LEFT';
      if (!self.grounded) return [run.returning ? side : across];
      const upper=retreatArc(map,self,-run.dir);
      if (!upper) return reset();
      // On the far side, jump back above the pursuer instead of
      // dropping into an upward slash while the guard is armed.
      if (self.y<Math.min(run.summit.start[1],run.summit.end[1])-30 || run.returning) {
        run.returning=true;
        if (foe.y+240>=self.y || !(retreatArc(map,self,run.dir)?.reach>150)) return reset();
        if (self.state==='RSI_WALK' && previous.includes(side)) return [];
        if (self.state==='RSI_DASH' && self.facing===run.dir && !previous.includes('UP') &&
            self.canNotJumpTime<=0) return [side,'UP'];
        return [side];
      }
      if (upper.reach<=180) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const drop=floor && clearDropDeck(map,floor,-run.dir,360);
        if (!drop || self.y-drop.start[1]>380) return reset();
        return [across];
      }
      if (self.state==='RSI_WALK' && previous.includes(across)) return [];
      if (self.state==='RSI_DASH' && self.facing===-run.dir && self.canNotJumpTime<=0 &&
          !previous.includes('UP') && upper.reach>820) return [across,'UP'];
      return [across];
    }
    if (dir!==run.dir) return reset();
    if (!self.grounded) {
      if (run.above && self.vy>0 && self.y<=run.above.start[1]+50) return [away];
      if (run.above) {
        const inset=(self.x-(dir>0?run.above.start[0]:run.above.end[0]))*dir;
        return inset>=160 ? [back] : [];
      }
      if (gap>=1430) run.inward=true;
      if (gap<1140) run.inward=false;
      return run.inward ? [back] : [away];
    }
    const lane=retreatArc(map,self,dir);
    if (!lane) return reset();
    if (run.above && self.lineId===run.above.lineId) {
      if (self.state==='RSI_JUMP_LANDING') return [back];
      const top=surfaceBelow(map,self.x-340*dir,self.y+335,self.z,25);
      if (normalFloor(top) && top.start[1]-self.y>160 &&
          surfaceBelow(map,self.x-540*dir,self.y+335,self.z,25)===top &&
          self.canNotJumpTime<=0 && !previous.includes('UP')) {
        run.summit=top;
        run.above=null;
        return [back,'UP'];
      }
    }
    run.above=null;
    // Look for another step before running off the lip. Require
    // two points on one platform, or a clear lower landing.
    if (lane.reach<130) {
      const high=d=>surfaceBelow(map,self.x+dir*d,self.y+340,self.z,25);
      const next=high(100);
      if (normalFloor(next) && next===high(370) && next.start[1]-self.y>=150 &&
          self.state==='RSI_DASH' && self.facing===dir && self.canNotJumpTime<=0 && !previous.includes('UP')) {
        run.above=next;
        return [away,'UP'];
      }
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const lower=floor && clearDropDeck(map,floor,dir,360);
      if (!lower || self.y-lower.start[1]>450) return reset();
      run.inward=false;
      return [away];
    }
    run.inward=gap>1410;
    if (run.inward && self.canNotJumpTime<=0 && !previous.includes('UP')) return [back,'UP'];
    if (self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP') &&
        self.canNotJumpTime<=0 && lane.reach>600) return [away,'UP'];
    return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
  }
  return {keys,reset};
}


// A guard armed against a wall can last through several platform
// changes. Climb to the wide deck, stay mobile above a stationary
// defender and cross overhead when the defender follows.
function climbPastGuard(run,self,foe,guard,map,previous,sign,gap,forward,away) {
  const shelf=self.grounded && map.lines.find(l=>l.lineId===self.lineId);
  const time=guard.finalizers?.find(t=>t.kind==='time')?.remaining;
  const jump=self.canNotJumpTime<=0 && !self.buffControls?.jumpBlock && !previous.includes('UP');
  const dash=key=>self.state==='RSI_WALK' && previous.includes(key) ? [] : [key];
  if (run.corner && self.grounded && time>1) {
    const back=surfaceBelow(map,self.x+sign*525,self.y+330,self.z,25);
    if (normalFloor(back) && back.start[1]-self.y>155) {
      if (self.state!=='RSI_DASH' || self.facing!==sign || !jump) return dash(forward);
      run.cross=true;
      run.corner=false;
      return [forward,'UP'];
    }
  }
  if (!run.chased && self.grounded && self.y-foe.y>370 && gap>=1100 &&
      normalFloor(shelf) && shelf.end[0]-shelf.start[0]>940) run.wait=shelf;
  if (run.wait) {
    if (gap>830 && self.y-foe.y>170) {
      const center=(run.wait.start[0]+run.wait.end[0])/2;
      if (Math.abs(self.x-center)>195 || !run.swing) run.swing=self.x>center?'LEFT':'RIGHT';
      return self.grounded && jump ? [run.swing,'UP'] : [run.swing];
    }
    run.wait=null;
    run.chased=true;
    run.corner=true;
  }
  if (run.cross) {
    if (!self.grounded) return [forward];
    if (self.state==='RSI_DASH' && self.facing===sign && jump && gap<890) return [forward,'UP'];
    return dash(forward);
  }
  if (!self.grounded) return [away];
  if (self.state==='RSI_DASH' && self.facing===-sign && jump) {
    const next=surfaceBelow(map,self.x-sign*505,self.y+330,self.z,30);
    if (retreatLane(map,self,-sign)?.reach>385 || normalFloor(next) && next.start[1]>self.y)
      return [away,'UP'];
  }
  return dash(away);
}

// Strong Iron Body can arm during hitstun. Leave the next Z unbuffered
// while the just-funded defender decides whether to spend the meter.
export function createGmShelfGuard() {
  let run,exposure=0,escape;
  function reset(){run=null;escape=null;exposure=0;return null;}
  function keys(self,foe,map,frame,previous,held) {
    // Estimate Annihilation risk from uninterrupted reactions. Stop
    // counting during hit stop and screen freezes.
    if (foe.professionId==='GM' && foe.wayOfSword?.state===-2 && foe.state.startsWith('RSI_DAMAGE_')) {
      if (!foe.worldStop && !foe.hitStop) exposure++;
    } else exposure=0;
    if (foe.professionId!=='GM' || self.superArmor || self.skillId!=null || self.inputLock>0 ||
        self.worldStop>0 || self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE') ||
        self.hp<=0 || foe.hp<=0 || !map?.lines) return reset();
    const sign=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    const away=sign>0?'LEFT':'RIGHT',forward=sign>0?'RIGHT':'LEFT';
    const guard=foe.buffs?.find(b=>b.templateId===238);
    // Preserve a resource lead if the next jab would meet a charged
    // counter. Only commit when the return jump has an elevated landing.
    if (!run && !escape && !guard && exposure>=52 && self.mp>foe.mp &&
        foe.mp<foe.manaBreak?.minimumCharge && self.grounded && self.lineId===foe.lineId &&
        self.state==='ESI_DASH_COMBO_SSK_ZZ' && foe.state.startsWith('RSI_DAMAGE_BIG_') &&
        self.facing===sign && gap<150 && !self.buffControls?.jumpBlock) {
      const above=surfaceBelow(map,self.x-sign*545,self.y+350,self.z,30);
      if (normalFloor(above) && above.start[1]>self.y && above.start[1]-self.y<=320)
        escape={start:frame,away};
    }
    if (escape) {
      if (frame-escape.start>77 || escape.jumped && self.grounded || self.buffControls?.jumpBlock) escape=null;
      else if (escape.jumped) return [escape.away];
      else if (self.state==='RSI_WALK' && previous.includes(escape.away)) return [];
      else if (self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP')) {
        escape.jumped=true;
        return [escape.away,'UP'];
      } else return [escape.away];
    }
    // Cut knockdown early at the closed end before a long dash string
    // can carry the defender into Annihilation.
    if (!run && !guard && foe.wayOfSword?.state===-1 && self.state==='ESI_COMBO_ZZZ' &&
        foe.state.startsWith('RSI_DAMAGE_BIG_') && self.grounded && self.lineId===foe.lineId &&
        foe.knockdown?.now>=40 && !foe.knockdown.activated && !foe.manaBreak?.pendingDown &&
        gap<=90 && self.facing===sign && foe.vx*sign>550) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && (sign>0?deck.nextLine:deck.beforeLine)===-2 &&
          (deck[sign>0?'end':'start'][0]-foe.x)*sign<35)
        return previous.includes('X')?[]:['X'];
    }
    if (!run) {
      if (!self.grounded || self.facing!==sign || gap>205 || Math.abs(self.z-foe.z)>=25 ||
          Math.abs(self.y-foe.y)>150 || !foe.state.startsWith('RSI_DAMAGE_') ||
          !(self.state==='RSI_DASH' || /COMBO_Z{1,3}$/.test(self.state))) return null;
      const path=retreatLane(map,self,-sign);
      const shelf=map.lines.find(l=>l.lineId===self.lineId);
      const above=path?.reach>=350 && path.reach<=550 && foe.lineId===self.lineId &&
        normalFloor(shelf) && Math.abs(shelf.start[1]-shelf.end[1])<10 &&
        (shelf[sign>0?'end':'start'][0]-foe.x)*sign<=65 &&
        surfaceBelow(map,self.x-sign*625,self.y+330,self.z,30);
      const climb=!!above && normalFloor(above) && above.start[1]-self.y>=210 && above.start[1]-self.y<=280;
      let deck=shelf;
      if (!climb) {
        if (!path?.linked || path.reach<650 || path.reach>=920 ||
            (path.origin.end[1]-path.origin.start[1])*sign<60) return null;
        // Follow the slope only when the landing beyond its lip is supported.
        const below=d=>surfaceBelow(map,self.x-d*sign,self.y-100,self.z,25);
        deck=below(940);
        if (!normalFloor(deck) || below(1320)!==deck || self.y-deck.start[1]>520) return null;
      }
      if (!guard) {
        if (foe.cooldowns?.[28218]>0) return null;
        const slot=foe.loadout?.find(s=>s?.skillId===28218);
        if (!slot) return null;
        const cost=slot.branchId==='memo-27'?102:120;
        // MP recovery during the second jab can fund Strong Iron Body
        // on the third hit. Leave the third jab unbuffered for that window.
        if (climb && self.state==='ESI_COMBO_ZZ' && foe.state.startsWith('RSI_DAMAGE_SMALL_') &&
            foe.mp>=cost-.35 && foe.mp<=cost+.035) return [];
        if (self.state!=='RSI_DASH' || !held.includes('Z') || self.animationTime>=.04 ||
            !foe.state.startsWith('RSI_DAMAGE_BIG_')) return null;
        return foe.mp>=cost ? [forward] : null;
      }
      run={sign,map,start:frame,drop:deck,climb};
    }
    if (run.map!==map) return reset();
    // Once the guard expires, meet a closing upper runner with a dash
    // jump Z. Leave the usual approach in charge until the gap closes.
    if (run.climb && !guard && frame-run.start<=490 && run.sign===sign &&
        foe.mp<self.mp && !foe.invincible && !foe.superArmor && !(foe.forceInvincible>0)) {
      run.expired??=frame;
      if (frame-run.expired<50) {
        if (run.jump && !self.grounded && self.state==='RSI_DASH_JUMP' && !previous.includes('Z'))
          return gap<330 && !self.canNotAttackTime ? [forward,'Z'] : [forward];
        if (self.grounded && self.state==='RSI_DASH' && self.facing===sign &&
            gap<440 && gap>280 && foe.y-self.y>175 && foe.y-self.y<295 && foe.vx*sign< -500 &&
            self.canNotJumpTime<=0 && !self.buffControls?.jumpBlock && !previous.includes('UP')) {
          run.jump=true;
          return [forward,'UP'];
        }
        if (self.grounded && !run.jump && gap>280) return null;
      }
    }
    if (!guard || frame-run.start>440) return reset();
    if (run.sign!==sign && run.cross) {
      if (!self.grounded) return [away];
      run.sign=sign;
      run.cross=false;
      run.corner=true;
    }
    if (run.sign!==sign) return reset();
    if (run.climb) return climbPastGuard(run,self,foe,guard,map,previous,sign,gap,forward,away);
    if (self.grounded) run.feint=false;
    if (run.feint) return gap<900 || self.vy<0 ? [away] : [forward];
    if (self.state==='RSI_DASH' && self.facing===-sign && !previous.includes('UP') && self.canNotJumpTime<=0) {
      const lane=retreatLane(map,self,-sign);
      if (!lane) return reset();
      const at=d=>surfaceBelow(map,self.x-sign*d,self.y+355,self.z,20);
      const high=at(360),over=normalFloor(high) && high===at(640) &&
        high.start[1]-self.y>=250 && high.start[1]-self.y<=315;
      if (!run.launched || lane.reach>965 || over) {
        run.launched=true;
        return [away,'UP'];
      }
      // Feint back across a wide lead before running into the far wall.
      const time=guard.finalizers?.find(t=>t.kind==='time')?.remaining;
      if (lane.reach<600 && lane.reach>105 && gap>620 && time>.55) {
        run.feint=true;
        return [forward,'UP'];
      }
      if (lane.reach<=120 && surfaceBelow(map,self.x-sign*180,self.y-50,self.z,25)!==run.drop)
        return reset();
    }
    return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
  }
  return {keys,reset};
}
