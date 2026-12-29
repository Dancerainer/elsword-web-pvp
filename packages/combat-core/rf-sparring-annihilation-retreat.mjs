import {retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const direction=side=>side>0?'RIGHT':'LEFT';
const confirmed=(events,self,foe,match)=>events.some(e=>e.type==='hit' &&
  e.actorId===self.id && e.targetId===foe.id && e.amount>0 && !e.guarded &&
  !e.countered && match(e.origin));

// Use the free dash cancel before the last X can trigger Annihilation.
// With a short rear lane, tap forward twice to jump over the target.
function bladeRoute(self,foe,map,previous,events,sinceBlade) {
  if (self.state!=='RSI_COMBO_ZZX' || !(sinceBlade<=75) || !self.grounded ||
      self.lineId!==foe.lineId || !(self.mp>=self.mpMax*.9) ||
      !/^RSI_DAMAGE_BIG_/.test(foe.state) || foe.hp<foe.hpMax*.2 ||
      Math.abs(self.y-foe.y)>20 || (foe.x-self.x)*self.facing<0 ||
      Math.abs(foe.x-self.x)>140 ||
      !confirmed(events,self,foe,o=>o?.state==='RSI_COMBO_ZZX')) return null;
  const front=retreatArc(map,self,self.facing)?.reach;
  const rear=retreatArc(map,self,-self.facing)?.reach;
  if (front<800 && rear>=1350) return {side:-self.facing,gap:950};
  if (rear<800 && front>=1500 && !previous.includes(direction(self.facing)))
    return {side:self.facing,gap:750,cross:true};
  return null;
}

// The last pulses of X Crash can fill the gauge during descent.
// Brake above the target, then dash across the same floor.
function crashRoute(self,foe,map) {
  const height=self.y-foe.y,front=(foe.x-self.x)*self.facing;
  if (self.grounded || foe.state!=='RSI_DAMAGE_BIG_BACK' ||
      !(self.mp>=self.manaBreak.minimumCharge+80) || height<235 || height>315 ||
      front<260 || front>365 ||
      surfaceBelow(map,self.x,self.y+20,self.z,25)?.lineId!==foe.lineId ||
      !(retreatArc(map,foe,self.facing)?.reach>=1600)) return null;
  return {side:self.facing,gap:850,fall:true};
}

// After a long multi-hit catch, a red GM can burst on the next
// contact. Use the floor she is recovering on to choose the exit.
// Do not chase down through a shelf into the wind or retrace a ramp
// into a delayed counter when the catch left no break in reserve.
function highExit(self,foe,map,sinceCrash,sinceBolt) {
  if (!self.grounded || self.lineId==null || !(self.awakening?.remaining>0) ||
      !(self.mp<self.manaBreak.minimumCharge) || foe.wayOfSword?.state!==-2 ||
      foe.superArmor || foe.invincible || foe.knockdown?.activated ||
      Math.abs(self.z-foe.z)>25 || self.canNotJumpTime>0) return null;
  const height=self.y-foe.y,front=(foe.x-self.x)*self.facing;
  if (self.state==='RSI_JUMP_LANDING' && foe.state==='RSI_DAMAGE_BIG_BACK' &&
      sinceCrash>=30 && sinceCrash<=55 && height>=395 && height<=510 && Math.abs(front)<120 &&
      self.lineId!==foe.lineId) {
    const side=self.facing;
    const lane=retreatArc(map,foe,side);
    const at=d=>surfaceBelow(map,self.x+side*d,self.y+25,self.z,25);
    if (lane?.reach>=1050 && at(0)?.lineId===self.lineId &&
        [650,800,930].every(d=>lane.lines.has(at(d)))) return {side,gap:700,deck:self.lineId};
  }
  if (self.state==='RSI_WALK' && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
      sinceBolt>=35 && sinceBolt<=75 && self.lineId===foe.lineId && Math.abs(height)<25 &&
      front>100 && front<=180 && retreatArc(map,self,-self.facing)?.reach>=950)
    return {side:-self.facing,gap:400,deck:self.lineId};
  return null;
}

export function createRavenBurstRetreat() {
  let run;
  function reset(){ run=null; return null; }
  function keys(self,foe,map,tick,previous,events,sinceBlade,sinceCrash,sinceBolt) {
    if (!map?.lines || foe.professionId!=='GM' || !foe.grounded || foe.lineId==null ||
        self.hp<=0 || foe.hp<=0 || self.state.startsWith('RSI_DAMAGE_') ||
        self.inputLock || self.hitStop || self.worldStop || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock)
      return reset();
    const impact=self.state==='RSI_JUMP_DOWN' && confirmed(events,self,foe,o=>o?.skillId===24010);
    if (!run) {
      const exit=highExit(self,foe,map,sinceCrash,sinceBolt);
      if (exit) run={...exit,cross:true,target:foe.id,start:tick,line:foe.lineId,serial:foe.stateSerial};
    }
    if (!run) {
      if (!(self.awakening?.remaining>0) || !(foe.awakening?.orbs>0) ||
          foe.wayOfSword?.state!==-2 || !(foe.manaBreak?.charge>=75) ||
          Math.abs(self.z-foe.z)>25) return null;
      const route=impact?crashRoute(self,foe,map):bladeRoute(self,foe,map,previous,events,sinceBlade);
      if (!route) return null;
      run={...route,target:foe.id,start:tick,line:foe.lineId,serial:foe.stateSerial};
    }
    // A second confirmed pulse can renew the same grounded reaction.
    if (run.fall && impact && foe.state==='RSI_DAMAGE_BIG_BACK') run.serial=foe.stateSerial;
    const {side,target,start,line,serial}=run;
    if (tick-start>70 || foe.id!==target || foe.lineId!==line || foe.stateSerial!==serial ||
        self.grounded && self.lineId!==(run.deck??line) || (self.x-foe.x)*side>=run.gap ||
        self.grounded && run.deck==null && !(retreatArc(map,self,side)?.reach>=640)) return reset();
    if (run.fall && self.state==='RSI_JUMP_DOWN' && self.y-foe.y>200) return [direction(-side)];
    const travel=direction(side);
    if (run.cross && tick===start+1 || self.state==='RSI_WALK' && previous.includes(travel)) return [];
    if (self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP'))
      return [travel,'UP'];
    return [travel];
  }
  return {keys,reset};
}

// A red GM can break out of a launch even with little MP. On a step
// above the launch, put the active X on the last rising sample. This
// leaves the landing input free for either a jab or a confirmed escape.
export function createRavenBurstLanding() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,events,wanted,step) {
    if (plan?.escape && plan.target===foe.id && self.worldStop && self.skillId===24217) return [];
    if (foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.hitStop || self.inputLock || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.state.startsWith('RSI_DAMAGE_') || plan && plan.target!==foe.id) return reset();

    if (plan?.escape) {
      if (self.grounded) plan.turn=null;
      if (plan.turn && self.state==='RSI_DASH_JUMP' && self.vy>0 &&
          self.y-plan.turn.height>=180 && (self.x-foe.x)*plan.side>850) {
        plan.side=-plan.side;
        plan.reversed=true;
        plan.turn=null;
      }
      const {side}=plan;
      const travel=direction(side);
      if (!foe.superArmor || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          tick-plan.escape>330) return reset();
      if (self.skillId===24217) {
        // The Z extension sheds Step's invulnerability. Let the
        // first Charge hit pass before committing to it.
        if (foe.state==='ESI_A_SGM_DRASTIC_CHARGE_START' &&
            (self.x-foe.x)*side<105) return [];
        if (self.state==='RSI_SI_A_RF_SHADOW_STEP' && self.stateTime>.2 && self.facing===side &&
            (self.x-foe.x)*side>60 && !previous.includes('Z') && !self.buffControls?.attackBlock)
          return ['Z'];
        return [];
      }
      if (self.skillId!=null || self.canNotJumpTime>0) return reset();
      if (self.state==='RSI_WALK' && previous.includes(travel)) return [];
      if (self.state==='RSI_DASH' && self.facing===side && !previous.includes('UP')) {
        const room=retreatArc(map,self,side)?.reach;
        if (!(room>=200)) return reset();
        if (!plan.reversed && room<440 && self.y-foe.y>=200 &&
            (self.x-foe.x)*side>950) {
          // Reverse in the air above a short cap, only with a lower
          // return lane that continues behind the pursuer.
          const top=map.lines.find(l=>l.lineId===self.lineId);
          const edge=top[side>0?'start':'end'],x=edge[0]-side*185,z=edge[2];
          const lower=surfaceBelow(map,x,self.y-20,z,25);
          if (normalFloor(lower) && Math.abs(top.end[2]-top.start[2])<15 &&
              self.y-lower.start[1]>170 && self.y-lower.start[1]<300 &&
              retreatArc(map,{lineId:lower.lineId,x,z},-side)?.reach>=1200)
            plan.turn={height:self.y};
        }
        return [travel,'UP'];
      }
      return [travel];
    }
    if (self.skillId!=null || self.buffControls?.attackBlock) return reset();
    // ZZX can leave a red GM on the very edge of a shelf. Committing
    // to the last X against a charging opponent locks Raven in the
    // burst. Step through as she falls onto the downhill lane.
    if (!plan && self.state==='RSI_COMBO_ZZX' && self.grounded && self.lineId!=null &&
        self.lineId===foe.lineId && self.awakening?.remaining>0 && wanted.includes('X') &&
        foe.state.startsWith('RSI_DAMAGE_BIG_') && foe.wayOfSword?.state===-2 &&
        foe.manaBreak?.charge>=78 && !foe.invincible && !foe.superArmor &&
        foe.hp>foe.hpMax*.075 && Math.abs(self.z-foe.z)<20 &&
        confirmed(events,self,foe,o=>o?.state==='RSI_COMBO_ZZX')) {
      const side=self.facing,deck=map.lines.find(l=>l.lineId===self.lineId);
      const gap=(foe.x-self.x)*side;
      const edge=deck?.[side>0?'end':'start']?.[0];
      const reach=(edge-foe.x)*side;
      if (normalFloor(deck) && gap>0 && gap<115 && reach>=0 && reach<40 &&
          Math.abs(deck.end[1]-deck.start[1])<5) {
        const lower=surfaceBelow(map,edge+side*210,self.y+20,self.z,20);
        const key=step();
        if (key && !previous.includes(key) && normalFloor(lower) &&
            self.y-lower.start[1]>70 && self.y-lower.start[1]<=265)
          return [direction(-side),key];
      }
    }
    if (self.state==='RSI_COMBO_ZZXX' && self.grounded && self.lineId!=null &&
        foe.wayOfSword?.state===-2 && confirmed(events,self,foe,o=>o?.state==='RSI_COMBO_ZZXX'))
      plan={target:foe.id,side:self.facing,start:tick,line:self.lineId,y:self.y};
    if (!plan) return null;
    const {side}=plan,forward=direction(side);
    if (tick-plan.start>38 || self.facing!==side) return reset();
    if (plan.cut) {
      if (events.some(e=>e.type==='elesisBurstStarted' && e.actorId===foe.id && e.chivalry))
        plan.burst=tick;
      if (self.state==='RSI_JUMP_COMBO_X' && !self.grounded && tick-plan.cut<=9)
        return [forward,'DOWN'];
      if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==plan.deck.lineId) return reset();
      if (plan.burst!=null && tick-plan.burst<=1 && foe.superArmor &&
          foe.state==='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE' &&
          retreatArc(map,self,side)?.reach>=1500 && !self.buffControls?.dashBlock) {
        const key=step();
        if (key && !previous.includes(key)) {
          plan.escape=tick;
          return [forward,key];
        }
      }
      if (plan.burst==null && foe.state==='RSI_DAMAGE_AIR_DOWN' && !foe.invincible && !foe.superArmor &&
          foe.y>=self.y && foe.y-self.y<220 && (foe.x-self.x)*side>0 &&
          Math.hypot(foe.x-self.x,foe.z-self.z)<165 && !previous.includes('Z')) {
        reset();
        return [forward,'Z'];
      }
      return reset();
    }
    if (foe.wayOfSword?.state!==-2 || foe.invincible || foe.superArmor ||
        foe.state!=='RSI_DAMAGE_AIR_UP') return reset();
    if (self.state!=='RSI_JUMP_UP' || !plan.deck && !wanted.includes('X')) return null;
    if (!plan.deck) {
      const deck=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
      const origin=map.lines.find(l=>l.lineId===plan.line);
      if (!normalFloor(origin) || !normalFloor(deck) || self.lastTouchLineId!==plan.line ||
          Math.abs(deck.end[1]-deck.start[1])>5 || Math.abs(deck.start[1]-plan.y-240)>8 ||
          self.vy<1250 || self.vy>1650 || !(self.mp>=self.manaBreak.minimumCharge) ||
          self.buffControls?.dashBlock || !step()) return reset();
      const lip=deck[side>0?'start':'end'],edge=origin[side>0?'end':'start'];
      if (Math.hypot(lip[0]-edge[0],lip[2]-edge[2])>15 ||
          Math.hypot(self.x-edge[0],self.z-edge[2])>115 ||
          !(retreatArc(map,{lineId:deck.lineId,x:foe.x,z:foe.z},side)?.reach>=1500)) return reset();
      plan.deck=deck;
    }
    if ((foe.x-self.x)*side<=0 || foe.y-self.y>220 || foe.y-self.y<105 ||
        Math.hypot(foe.x-self.x,foe.z-self.z)>145 || foe.lastTouchLineId!==plan.deck.lineId ||
        self.vx*side<350) return reset();
    // With Down held through X, the last few ascending samples
    // decide whether RF reaches the shelf or swings below it.
    if (self.vy>1200) return [forward];
    if (self.vy<1050 || plan.deck.start[1]-self.y>70 || plan.deck.start[1]-self.y<25 ||
        previous.includes('X')) return reset();
    plan.cut=tick;
    return [forward,'DOWN','X'];
  }
  return {keys,reset,escaping:()=>plan?.escape!=null};
}
