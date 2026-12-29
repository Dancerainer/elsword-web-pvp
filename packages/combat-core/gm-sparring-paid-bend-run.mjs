import {pairedHopKeys,retreatArc} from './sparring-armor-standoff.mjs';
import {createGmBendLift} from './gm-sparring-bend-lift.mjs';
import {gmWakeupBend} from './gm-sparring-wakeup-bend.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const idle=a=>a.state==='RSI_WAIT' || a.state==='ESSI_SWORD_WAIT';
const down=a=>/^RSI_DAMAGE_(?:DOWN_FRONT|DOWN_BACK|AIR_DOWN_LANDING)$/.test(a.state);

// A knight can roll away, activate Iron Body and close the entire
// bend before a retreat on the lower slope clears Armor Break.
// Follow the connected lane to a rise with a reachable shelf above it.
function paidCrossing(self,foe,map,dir) {
  if (foe.professionId!=='LK' || !(foe.animationTime>=.9) || !(self.mp-foe.mp>=60) ||
      self.lineId===foe.lineId || foe.y-self.y<35 || foe.y-self.y>140 ||
      foe.mp<50 || foe.cooldowns?.[21218]>0 || !foe.loadout?.some(s=>s?.skillId===21218) ||
      self.canNotJumpTime>0 || Math.abs(self.z-foe.z)<300) return null;
  const [slope,flat,rise,exit]=retreatArc(map,self,dir,.5)?.lines??[];
  if (!exit || !retreatArc(map,foe,dir,.5)?.lines.has(slope)) return null;
  const [start,end]=dir>0?['start','end']:['end','start'];
  const span=l=>Math.hypot(l.end[0]-l.start[0],l.end[2]-l.start[2]);
  if (slope[start][1]-slope[end][1]<70 || Math.abs(flat.end[1]-flat.start[1])>8 ||
      span(flat)<550 || span(flat)>830 || rise[end][1]-rise[start][1]<70 || span(rise)<300 ||
      span(exit)<270 || Math.abs(exit.end[1]-exit.start[1])>8) return null;
  const x=(rise.start[0]+rise.end[0])/2,z=(rise.start[2]+rise.end[2])/2;
  const shelf=surfaceBelow(map,x,rise[end][1]+330,z,25);
  if (!shelf || Math.abs(shelf.start[1]-shelf.end[1])>8 ||
      shelf.start[1]-rise[end][1]<210 || shelf.start[1]-rise[end][1]>310) return null;
  return {dir,origin:[self.x,self.z],slope,flat,rise,x};
}

// A paid Raven roll can cross a bend and still cast X Crash before
// GM has cleared the blade. Lift before the screen stop and reserve
// a path back over the joined lane in case the cast starts.
function ravenExit(self,foe,map,previous,held) {
  if (self.professionId!=='GM' || !idle(self) || !self.grounded || !foe.grounded || held.length || !foe.invincible ||
      !map?.lines || Math.abs(self.vx)>5 || self.canNotJumpTime>0 || previous.includes('UP') ||
      foe.skillId!=null) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const bend=gmWakeupBend(self,foe,map,floor);
  if (!bend || self.facing!==-bend.toward || Math.abs(floor.start[1]-floor.end[1])>6 ||
      bend.room(self.facing)<50 || bend.room(self.facing)>110 || bend.room(bend.toward)<1150) return null;
  const dir=bend.toward,[edge,back]=dir>0?['start','end']:['end','start'];
  // After a deep mana break a roll can reach the lip before a long
  // retreat is safe. Feint vertically while the wake-up is still early,
  // leaving room for a fresh jump when the roll actually reaches us.
  if (foe.mp<45 && foe.awakening?.remaining>2 && foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
      foe.animationTime>.35 && foe.animationTime<.6 && self.stateTime>=.09 &&
      foe.y-self.y>30 && foe.y-self.y<85 && bend.gap>=375 && bend.gap<=490 &&
      joinedFloor(map,floor,dir)?.lineId===foe.lineId) return {dir,floor,feint:true};
  if (foe.mp<80 || foe.cooldowns?.[24010]>0 || !foe.loadout?.some(s=>s?.skillId===24010)) return null;
  const cross=isStandupRolling(foe) && foe.state.endsWith('_BACK') && foe.facing===dir &&
    self.y-foe.y>=75 && self.y-foe.y<=130 && bend.gap>=670 && bend.gap<=775;
  if (cross) {
    const slope=joinedFloor(map,floor,dir);
    if (!slope || slope[edge][1]-slope[back][1]<70 ||
        joinedFloor(map,slope,dir)?.lineId!==foe.lineId) return null;
    return {dir,floor,slope};
  }
  if (foe.state!=='RSI_WAIT' || foe.facing!==-dir || !(foe.forceInvincible>0) ||
      bend.gap<750 || bend.gap>970 || foe.y-self.y<0 || foe.y-self.y>70) return null;
  const lip=floor[edge],deck=map.lines.find(l=>normalFloor(l) &&
    Math.abs(l.start[1]-l.end[1])<6 && l.start[1]-self.y>=220 && l.start[1]-self.y<=255 &&
    Math.hypot(l[back][0]-lip[0],l[back][2]-lip[2])<=10 && l.end[0]-l.start[0]>=300);
  return deck ? {dir,floor,deck,lip} : null;
}

function createRavenExit() {
  let exit;
  function reset() {exit=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!exchange?.paid || exchange.groundFire || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop>0 || self.inputLock>0 || self.superArmor ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || foe.superArmor ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated) return reset();
    if (!exit) {
      if (!exchange.protected || self.worldStop>0) return null;
      const plan=ravenExit(self,foe,map,previous,held);
      if (!plan) return null;
      exit={...plan,map,start:tick,last:tick};
      return ['UP'];
    }
    if (exit.map!==map || tick!==exit.last+1 || tick-exit.start>140 || !map.lines.includes(exit.floor) ||
        foe.skillId!=null && foe.skillId!==24010) return reset();
    exit.last=tick;
    const {dir,deck,slope,lip}=exit,inside=dir>0?'RIGHT':'LEFT';
    if (exit.feint) {
      if (!exchange.protected || !foe.invincible || !foe.grounded || foe.skillId!=null ||
          !down(foe) && !isStandupRolling(foe) || held.length || self.worldStop>0) return reset();
      if (!self.grounded) return null;
      const face=self.state==='RSI_JUMP_LANDING' && self.lineId===exit.floor.lineId &&
        (foe.x-self.x)*dir>0 && !previous.includes(inside);
      reset();
      return face?[inside]:null;
    }
    if (foe.skillId===24010) {
      // Cross behind the rush. Air Z arrests the steep descent when
      // stepping down the slope, clearing the first blade during the stop.
      if (slope && self.state==='RSI_DASH_JUMP' && self.worldStop<=0 &&
          self.vy<0 && !(self.canNotAttackTime>0) && !previous.includes('Z')) return [inside,'Z'];
      if (self.grounded) {
        const clear=(self.x-foe.x)*dir>0 && Math.hypot(self.x-foe.x,self.z-foe.z)>=980;
        if (clear || !(retreatArc(map,self,dir)?.reach>=270)) return reset();
      }
      if (deck && self.state==='RSI_JUMP_UP' && previous.includes(inside) && self.worldStop<=0) return [];
      return [inside];
    }
    if (self.worldStop>0 || held.some(k=>!['UP','LEFT','RIGHT','DOWN'].includes(k))) return reset();
    if (deck) {
      if (exit.intercept) {
        if (self.state!=='RSI_JUMP_UP' || self.grounded || self.vy<800 ||
            foe.state!=='RSI_DASH_JUMP' || foe.vy<900 || foe.vx*dir> -500 ||
            foe.invincible || foe.forceInvincible>0 || foe.facing!==-dir) return reset();
        const gap=(foe.x-self.x)*dir;
        if (gap>130 || gap< -20 || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
        if (gap> -foe.vx*dir/120) return [];
        reset();
        return ['Z'];
      }
      if (self.grounded && self.lineId!==deck.lineId) return reset();
      if (!exit.arrived && (!self.grounded || (lip[0]-self.x)*dir<60))
        return !self.grounded && self.vy>75 ? [] : [dir>0?'LEFT':'RIGHT'];
      exit.arrived=true;
      // A pursuer can land just below the lip and immediately dash
      // jump again. Wait for the crossing before the rising slash.
      if (!self.grounded || (self.x-lip[0])*dir>0 || foe.facing!==-dir ||
          foe.vx*dir> -700 || (foe.x-self.x)*dir>220 || (foe.x-self.x)*dir<=0) return reset();
      if (foe.state==='RSI_DASH_JUMP' && foe.vy<0) return null;
      if (foe.state!=='RSI_DASH' || foe.lineId!==exit.floor.lineId || !idle(self) ||
          self.facing!==dir || self.canNotJumpTime>0 || previous.includes('UP') ||
          self.canNotAttackTime>0 || foe.invincible || foe.forceInvincible>0) return reset();
      exit.intercept=true;
      return ['UP'];
    }
    if (self.state==='RSI_DASH_JUMP_COMBO_Z' && foe.grounded && self.vy>0) return [];
    if (self.grounded || !['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return reset();
    if (self.state==='RSI_JUMP_UP' && self.vy>1600) return [];
    const overSlope=self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===slope.lineId &&
      !(self.canNotAttackTime>0) && !previous.includes('Z');
    if (overSlope && foe.grounded && self.vy< -700 && (foe.x-self.x)*dir>0) return [inside,'Z'];
    // Delay the landing on the ramp when Raven is already rising
    // past us. Resume ordinary jump Z pressure on the return.
    if (overSlope && self.vy< -1300 && foe.state==='RSI_JUMP_UP' && foe.vy>600 && foe.y-self.y>=45 && foe.y-self.y<=150 &&
        (foe.x-self.x)*dir>=65 && (foe.x-self.x)*dir<=150) {
      reset();
      return [inside,'Z'];
    }
    return [inside];
  }
  return {keys,reset};
}

// A knight rolling away below an incline can still run back and cover
// the crest with Mortal Blow. Brake before the far side of the bend so
// the dash coasts down the opposing slope. Turn only after a real chase.
function knightCrest(self,foe,map) {
  const dir=Math.sign(self.x-foe.x);
  if (!dir || !idle(self) || self.facing!==dir || foe.facing!==dir || Math.abs(self.vx)>5 ||
      !isStandupRolling(foe) || !foe.state.endsWith('_BACK') || !foe.invincible || foe.animationTime>.25 ||
      self.y-foe.y<70 || self.y-foe.y>135 || foe.mp<100 || foe.cooldowns?.[21034]>0 ||
      !foe.loadout?.some(s=>s?.skillId===21034)) return null;
  const own=retreatArc(map,self,dir,.5),other=retreatArc(map,foe,dir,.5);
  if (!own || !other || other.reach-own.reach<420 || other.reach-own.reach>640) return null;
  const [front,rear]=dir>0?['end','start']:['start','end'];
  const slope=[...own.lines].find(l=>Math.abs(l.end[1]-l.start[1])>8);
  if (!slope || !other.lines.has(slope) || slope[rear][1]-slope[front][1]<75 ||
      Math.abs(slope[front][2]-slope[rear][2])<105 || Math.abs(slope[rear][1]-self.y)>8) return null;
  const crest=slope[rear],room=Math.hypot(self.x-crest[0],self.z-crest[2]);
  if (room<210 || room>330 || own.reach-room<430 ||
      Math.hypot(slope.end[0]-slope.start[0],slope.end[2]-slope.start[2])<200) return null;
  return {dir,crest,slope,lines:own.lines};
}

function createKnightCrestRun(cast) {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (self.professionId!=='GM' || foe.professionId!=='LK' || !exchange?.paid || exchange.groundFire ||
        !map?.lines || !self.grounded || !foe.grounded || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || (foe.skillId!=null && foe.skillId!==21034) ||
        self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
        self.knockdown?.activated || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.superArmor || (held.length && !run?.coast) ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!run) {
      if (!exchange.protected || foe.skillId!=null) return null;
      const plan=knightCrest(self,foe,map);
      if (!plan) return null;
      run={...plan,map,start:tick,last:tick-1};
    }
    const {dir,crest,slope}=run,away=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    if (run.map!==map || run.last+1!==tick || tick-run.start>90 ||
        (self.x-foe.x)*dir<=0 || !run.lines.has(surfaceBelow(map,self.x,self.y+20,self.z,10))) return reset();
    run.last=tick;
    const edge=Math.hypot(self.x-crest[0],self.z-crest[2]);
    if (!run.coast) {
      if (!isStandupRolling(foe) || !foe.invincible || self.facing!==dir || tick-run.start>25) return reset();
      if (self.state==='RSI_DASH' && edge<105) {
        run.coast=true;
        return [back];
      }
      if (self.state==='RSI_WALK' && previous.includes(away)) return [];
      return [away];
    }
    if (self.state==='RSI_DASH_END') return null;
    // A manual Mortal Blow can start before the knight reaches the
    // crest. The far end can still catch a grounded turn during the
    // screen stop. Wait for the cast before dodging. During an inward
    // dash the dodge keeps its momentum and may still touch ground fire.
    if (foe.skillId===21034) {
      reset();
      if (self.lineId!==slope.lineId || foe.facing!==dir ||
          (!idle(self) && self.state!=='RSI_DASH' && self.state!=='RSI_WALK') ||
          foe.animationTime>.08 || Math.hypot(self.x-foe.x,self.z-foe.z)>940) return null;
      const dodge=cast?.(self,'dodge',self.manaBreak?.minimumCharge,20);
      return dodge?[away,...dodge]:null;
    }
    if (held.length) return null;
    if (self.lineId!==slope.lineId || foe.state!=='RSI_DASH' || foe.vx*dir<500 ||
        !idle(self) && self.state!=='RSI_WALK') return reset();
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    // Wait for the pursuit to close before walking back up the slope.
    // Keep enough room to catch the crossing with dash jump Z.
    if (gap>1015 || gap<850 || edge<=92 || foe.invincible || foe.forceInvincible>0) return null;
    return [back];
  }
  return {keys,reset};
}

// A depth gap can be a continuous curved lane. A downed sword fighter
// can roll straight back into X on that lane. Leave the wake-up hitbox
// along linked ground when the existing movement plan has gone quiet.
// A backward wake-up roll against a step can stop almost where it
// started. A short dash jump toward the open lower deck leaves room to
// turn above the returning dash Z without running at the rising opponent.
function createGmLipExit() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!map?.lines || foe.professionId!=='LK' || !exchange?.paid || exchange.groundFire ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null || self.hitStop>0 ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.buffControls?.jumpBlock || !foe.invincible || Math.abs(self.z-foe.z)>25) return reset();
    if (!run) {
      const dir=self.facing,gap=(self.x-foe.x)*dir;
      if (!self.grounded || !foe.grounded || !idle(self) || held.length || previous.length ||
          self.lineId==null || self.lineId!==foe.lineId || !isStandupRolling(foe) ||
          !foe.state.endsWith('_BACK') || foe.facing!==dir || gap<175 || gap>365 ||
          !foe.awakening?.orbs || foe.mp>=100 || self.canNotJumpTime>0) return null;
      const line=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(line) || Math.abs(line.start[1]-line.end[1])>10) return null;
      const lip=dir>0?line.end:line.start,back=dir>0?line.start:line.end;
      const room=(lip[0]-self.x)*dir;
      if (room<65 || room>155 || Math.abs(foe.x-back[0])>32 || Math.abs(lip[2]-self.z)>20) return null;
      const at=d=>surfaceBelow(map,lip[0]+dir*d,self.y+20,self.z,25);
      const lower=at(210);
      if (!normalFloor(lower) || lower!==at(50) || lower!==at(575) ||
          Math.abs(lower.start[1]-lower.end[1])>10 || Math.abs(self.y-lower.start[1]-240)>25) return null;
      run={dir,lip,map,start:tick};
    }
    const {dir,lip,start}=run,drive=dir>0?'RIGHT':'LEFT';
    const age=tick-start;
    if (run.map!==map || age>18 || self.facing!==dir ||
        held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
    if (age===1) return [];
    if (self.state==='RSI_DASH_JUMP') {
      if ((self.x-lip[0])*dir>=112) return reset();
      return [drive];
    }
    if (self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP')) return [drive,'UP'];
    return age<=2?[drive]:reset();
  }
  return {keys,reset};
}

export function createGmPaidBendRun(cast) {
  const lipExit=createGmLipExit();
  const raven=createRavenExit(),lift=createGmBendLift(),crestRun=createKnightCrestRun(cast);
  let rest,run,after,hop,crossing;
  function stopRun() {rest=run=null;return null;}
  function reset() {raven.reset();lift.reset();crestRun.reset();lipExit.reset();crossing=after=hop=null;return stopRun();}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (foe.professionId==='RF') return lift.keys(self,foe,map,tick,previous,held) ??
      raven.keys(self,foe,map,tick,previous,held,exchange);
    const lip=lipExit.keys(self,foe,map,tick,previous,held,exchange);
    if (lip) return lip;
    const retreat=crestRun.keys(self,foe,map,tick,previous,held,exchange);
    if (retreat) return retreat;
    if (crossing) {
      const {dir,origin,slope,flat,rise,x}=crossing;
      if (!exchange?.paid || exchange.groundFire || crossing.last+1!==tick || tick-crossing.start>85 ||
          !map?.lines?.includes(rise) ||
          self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
          self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
          self.knockdown?.activated || self.manaBreak?.active || self.manaBreak?.pendingDown ||
          (self.x-foe.x)*dir<=0 || (self.x-x)*dir>=0 ||
          held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)) ||
          (self.grounded && ![slope,flat,rise].some(l=>l.lineId===self.lineId))) return reset();
      crossing.last=tick;
      const key=dir>0?'RIGHT':'LEFT';
      if (self.state==='RSI_WALK' && previous.includes(key)) return [];
      if (!crossing.jump && self.state==='RSI_DASH' && self.grounded &&
          self.canNotJumpTime<=0 && Math.hypot(self.x-origin[0],self.z-origin[1])>=110) {
        crossing.jump=true;
        return [key,'UP'];
      }
      return [key];
    }
    const result=move(self,foe,map,tick,previous,held,exchange);
    if (crossing) return result;
    if (run) {
      after={side:run.side,map,start:tick,last:tick};
      hop=null;
      return result;
    }
    if (!after) return null;
    // A long retreat can leave GM waiting while the protected roll
    // travels in the other direction. Start each feint away from the
    // roll. Leave a full approach lane between GM and a possible stop.
    if (after.map!==map || tick!==after.last+1 || tick-after.start>110 ||
        !exchange?.paid || exchange.groundFire || held.length || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.hitStop>0 || self.inputLock>0 ||
        self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.knockdown?.activated || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        !foe.invincible || foe.superArmor || !foe.grounded || (self.x-foe.x)*after.side<=0) return reset();
    after.last=tick;
    if (Math.hypot(self.x-foe.x,self.z-foe.z)<=800) {hop=null;return null;}
    if (!hop) {
      if (!idle(self) || !self.grounded || self.canNotJumpTime>0) return null;
      // A low hop can take the next incline when a sustained dash no
      // longer has room. Require the same connected path at takeoff.
      const back=retreatArc(map,self,after.side,.5);
      const line=map.lines.find(l=>l.lineId===self.lineId);
      if (!back || back.reach<290 || !retreatArc(map,foe,after.side,.5)?.lines.has(line)) return null;
      hop={dir:after.side,start:tick};
    }
    const action=pairedHopKeys(hop,self,tick-hop.start,previous);
    if (!action) hop=null;
    return action;
  }

  function move(self,foe,map,tick,previous,held,exchange) {
    if (self.professionId!=='GM' || !['LK','GM'].includes(foe.professionId) ||
        !exchange?.paid || exchange.groundFire || !map?.lines ||
        !foe.invincible || !foe.grounded || !self.grounded || foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.knockdown?.activated ||
        (!idle(self) && self.state!=='RSI_WALK' && self.state!=='RSI_DASH') ||
        (!down(foe) && !isStandupRolling(foe) && !foe.state.startsWith('RSI_DAMAGE_STANDUP_'))) return stopRun();
    const away=Math.sign(self.x-foe.x);
    if (!away || Math.abs(self.z-foe.z)<35) return stopRun();
    if (!run) {
      if (!idle(self) || held.length || !down(foe)) return stopRun();
      const ticks=rest && rest.last+1===tick && rest.side===away && rest.floor===self.lineId &&
        rest.map===map && rest.serial===foe.stateSerial ? rest.n+1:1;
      rest={map,last:tick,side:away,floor:self.lineId,n:ticks,serial:foe.stateSerial};
      if (ticks<6) return null;
      const route=paidCrossing(self,foe,map,away);
      if (route) {
        reset();
        crossing={...route,start:tick,last:tick};
        return [away>0?'RIGHT':'LEFT'];
      }
    } else if (tick!==run.last+1 || tick-run.start>44 || run.side!==away || run.map!==map ||
        held.some(k=>!['LEFT','RIGHT'].includes(k))) return stopRun();

    // Confirm support under both feet. The difference in remaining arc
    // lengths is their gap only if both paths share the same exit.
    const own=retreatArc(map,self,away),other=retreatArc(map,foe,away);
    if (!own || !other || own.reach<(run?185:390)) return stopRun();
    const line=surfaceBelow(map,self.x,self.y+20,self.z,10);
    if (!line || line.lineId!==self.lineId || !other.lines.has(line) ||
        Math.abs(line.start[2]-line.end[2])<.18*Math.abs(line.start[0]-line.end[0]) ||
        surfaceBelow(map,foe.x,foe.y+20,foe.z,10)?.lineId!==foe.lineId) return stopRun();
    const gap=other.reach-own.reach;
    if (gap<=0 || gap>(run?710:385)) return stopRun();
    run??={map,side:away,start:tick};
    run.last=tick;
    const dir=away>0?'RIGHT':'LEFT';
    return self.state==='RSI_WALK' && previous.includes(dir) ? [] : [dir];
  }
  return {reset,keys};
}
