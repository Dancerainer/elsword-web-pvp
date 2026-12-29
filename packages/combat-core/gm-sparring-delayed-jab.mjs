import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

const tick = 1/60;
const jab = 'RSI_COMBO_Z';
const followUp = 'ESI_COMBO_ZZ';
const frontStun = 'RSI_DAMAGE_SMALL_FRONT';
const idle = new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const comboStagger = /^RSI_DAMAGE_(?:(?:SMALL|BIG)_(?:FRONT|BACK)|AIR_(?:SMALL|UP|FALL|FLY_(?:FRONT|BACK)))$/;
const groundedStagger = /^RSI_DAMAGE_(?:SMALL|BIG)_(?:FRONT|BACK)$/;

function clipEnd(definition) {
  const duration = definition?.clip?.durationSeconds;
  return duration-Math.max(duration/10,.03);
}

function futureFrames(seconds,speed) {
  return Math.max(0,Math.floor(seconds/(speed*tick)+1e-7));
}

// A dash ZZ can pin LK under a raised deck. Require the push to have
// stopped at this same edge before waiting out the next standing Z.
function pinnedKnight(self,foe,map,floor) {
  if (self.hp <= self.hpMax*.25 || foe.hp <= foe.hpMax*.55 ||
      foe.mp < foe.mpMax*.6 || foe.mp <= self.mp || foe.knockdown?.activated ||
      foe.downForce || self.downForce || foe.vx !== 0 || foe.vy !== 0) return false;
  const forward = self.facing;
  const edge = forward>0 ? floor.end[0] : floor.start[0];
  const room = (edge-foe.x)*forward;
  if (room<0 || room>2 || (forward>0 ? floor.nextLine : floor.beforeLine)!==-1) return false;
  return map.lines.some(line=>normalFloor(line) && line.start[1]>foe.y && line.start[1]-foe.y<300 &&
    Math.abs(line.start[1]-line.end[1])<=8 && Math.abs(line.start[2]-foe.z)<25 &&
    Math.abs(line.end[2]-foe.z)<25 && line.start[0]<edge && edge<line.end[0]);
}

function cleanLane(self,foe,map) {
  if (foe.state !== frontStun || !self.grounded || !foe.grounded ||
      self.lineId == null || self.lineId !== foe.lineId || self.skillId != null || foe.skillId != null ||
      foe.superArmor || foe.invincible || foe.forceInvincible > 0 ||
      self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock ||
      foe.worldStop > 0 || foe.inputLock > 0 || foe.animationStopped ||
      self.hp <= 0 || foe.hp <= 0 || Math.abs(self.y-foe.y) > 15 || Math.abs(self.z-foe.z) > 22) return false;
  const gap = (foe.x-self.x)*self.facing;
  if (gap < 60 || gap > 100 || Math.abs(foe.vx) > 160 || foe.facing !== -self.facing) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return false;
  if (foe.professionId==='LK') return pinnedKnight(self,foe,map,floor);
  return foe.professionId==='RF' &&
    Math.min(self.x,foe.x) >= Math.min(floor.start[0],floor.end[0])+110 &&
    Math.max(self.x,foe.x) <= Math.max(floor.start[0],floor.end[0])-110;
}

// Power Break in a closed corner can spare one tick. After a confirmed
// dash ZZ on open ground, vary the jab only while the defender could
// already break. Stop waiting as soon as the defender releases the bar.
function staggeredPickup(self,foe,map,combatProfile,pin) {
  if (!pin || pin.foe!==foe.id || pin.target!==foe.stateSerial || pin.source+1!==self.stateSerial ||
      !idle.has(self.state) || !(self.stateTime<(pin.dash?8:1)*tick-1e-8) || foe.state!=='RSI_DAMAGE_BIG_FRONT' ||
      !self.grounded || !foe.grounded || self.lineId!==pin.line || foe.lineId!==pin.line ||
      self.facing!==-foe.facing || self.vx!==0 || foe.vx!==0 || self.vy!==0 || foe.vy!==0 ||
      self.skillId!=null || foe.skillId!=null || self.canNotAttackTime>0 || self.buffControls?.inputBlock ||
      self.hitStop>0 || foe.hitStop>0 || self.worldStop>0 || foe.worldStop>0 || self.inputLock>0 ||
      foe.inputLock>0 || foe.animationStopped || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.downForce || foe.knockdown?.activated || foe.hp<=foe.hpMax*.55 || foe.mp<foe.mpMax*.6 ||
      (foe.x-self.x)*self.facing<=0 || Math.hypot(foe.x-self.x,foe.z-self.z)>95) return false;
  const floor=map?.lines?.find(l=>l.lineId===pin.line);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return false;
  const edge=self.facing>0?floor.end:floor.start;
  if (pin.dash) {
    const meter=foe.manaBreak;
    if (!meter || meter.pendingDown || meter.active || !(meter.charge>=meter.minimumCharge) ||
        foe.mp<meter.charge+32 || self.buffControls?.attackBlock ||
        Math.abs(floor.start[2]-floor.end[2])>25 || (edge[0]-foe.x)*self.facing<240) return false;
  } else if ((self.facing>0?floor.nextLine:floor.beforeLine)!==-1 ||
             Math.hypot(edge[0]-foe.x,edge[2]-foe.z)>90) return false;
  const hurt=combatProfile(foe)?.states?.[foe.state],strike=combatProfile(self)?.states?.[jab];
  if (!hurt || !strike || strike.raw.TRANSITION!==0) return false;
  const left=futureFrames(clipEnd(hurt)-foe.animationTime,actionAnimationSpeed(foe,hurt));
  const startup=futureFrames(strike.raw.ATTACK_TIME0?.['1']-(strike.raw.ANIM_START_TIME??0),
    actionAnimationSpeed(self,strike,jab))+1;
  return left>=startup+1+(pin.dash?14:7);
}

export function createGmDelayedJab(combatProfile) {
  let pin = null, back = null, plan = null, pressure = null, paidBreakSeen = false;
  return {
    reset() { pin = back = plan = pressure = null; paidBreakSeen = false; },
    observe(self,foe,events,frame) {
      if (!paidBreakSeen) paidBreakSeen = events.some(event=>event.type==='manaBreakConsumed' && event.actorId===foe.id);
      if ((foe.professionId!=='RF' && foe.professionId!=='LK') || !comboStagger.test(foe.state) || foe.superArmor || foe.invincible ||
          foe.forceInvincible > 0) {
        pin = plan = pressure = null;
        return;
      }
      if (pressure && (pressure.foe !== foe.id || frame-pressure.last > 45)) {
        plan = pressure = null;
      }
      const grounded = foe.grounded && groundedStagger.test(foe.state);
      if (pressure && !grounded) {
        pressure.grounded = 0;
        pressure.push = null;
      }
      const confirmed = events.find(event=>event.type==='hit' && event.actorId===self.id && event.targetId===foe.id &&
        event.amount>0 && !event.guarded && !event.countered);
      if (!confirmed) return;
      const dash=confirmed.origin?.state==='ESI_DASH_COMBO_SSK_ZZ' && foe.hp>confirmed.amount*3;
      const power=!paidBreakSeen && foe.professionId==='LK' && confirmed.origin?.skillId===28203 && self.skillId===28203;
      pin = (dash || power) && grounded && pressure?.grounded>=3 && foe.lineId!=null
        ? {foe:foe.id,line:foe.lineId,source:self.stateSerial,target:foe.stateSerial,dash} : null;
      pressure ??= {foe:foe.id,first:frame,last:frame,count:0,grounded:0,used:false};
      if (foe.professionId==='LK') {
        pressure.pinned = pressure.push && pressure.push.line===foe.lineId && Math.abs(foe.x-pressure.push.x)<1;
        pressure.push = grounded && confirmed.origin?.state==='ESI_DASH_COMBO_SSK_ZZ'
          ? {line:foe.lineId,x:foe.x} : null;
      }
      if (confirmed.origin?.state==='RSI_JUMP_COMBO_X') pressure.spike=frame;
      pressure.last = frame;
      pressure.count++;
      if (grounded) pressure.grounded++;
    },
    backJab(self,foe,map,events,previous,advantage,frame) {
      const stop=()=>{ back=null; return null; };
      if (foe.professionId!=='RF' || advantage || !self.grounded || !foe.grounded ||
          self.lineId==null || self.lineId!==foe.lineId || self.facing!==foe.facing ||
          self.skillId!=null || foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          self.inputLock>0 || self.worldStop>0 || foe.worldStop>0 || self.buffControls?.inputBlock ||
          foe.hp<=0 || self.hp<=0 || Math.abs(self.z-foe.z)>20 || Math.abs(self.y-foe.y)>48) return stop();
      const gap=(foe.x-self.x)*self.facing;
      const big=foe.state==='RSI_DAMAGE_BIG_BACK';
      if ((!big && foe.state!=='RSI_DAMAGE_SMALL_BACK') || gap<55 || gap>135) return stop();
      const hit=state=>events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.countered && !e.guarded && e.origin?.state===state &&
        e.origin.id===`state-${self.stateSerial}`);
      // Use only a confirmed downhill string after a jump X pickup.
      // The defender needs room to finish sliding on the same slope.
      if (!back) {
        if (!big || !pressure || pressure.used || pressure.grounded<2 || pressure.count<4 ||
            !(frame-pressure.spike<=75) || foe.hp<foe.hpMax*.3 || foe.mp<200 ||
            self.state!=='ESI_COMBO_ZZZ' || !hit(self.state) || gap>80 ||
            foe.vx*self.facing<650 || foe.vx*self.facing>780) return null;
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        if (!normalFloor(floor) || (floor.end[1]-floor.start[1])*self.facing>=0 ||
            Math.abs(floor.end[2]-floor.start[2])>20 ||
            ((self.facing>0?floor.end:floor.start)[0]-foe.x)*self.facing<140) return null;
        pressure.used=true;
        back={target:foe.stateSerial,source:self.stateSerial,from:frame,floor:foe.lineId};
      }
      if (frame-back.from>100 || back.floor!==foe.lineId) return stop();
      // The follow-up is a fresh jab only after another confirmed hit.
      if (back.sent) {
        if (self.state!==jab) return stop();
        if (foe.stateSerial===back.target) return [];
        if (back.repeat || big || !hit(jab)) return stop();
        back={...back,target:foe.stateSerial,source:self.stateSerial,sent:false,repeat:true};
      }
      if (foe.stateSerial!==back.target || self.stateSerial!==back.source && !idle.has(self.state)) return stop();
      if (!idle.has(self.state)) return [];
      const reaction=combatProfile(foe)?.states?.[foe.state],strike=combatProfile(self)?.states?.[jab];
      if (!reaction || !strike || self.canNotAttackTime>0 || previous.includes('Z')) return stop();
      const left=futureFrames(clipEnd(reaction)-foe.animationTime,actionAnimationSpeed(foe,reaction));
      const startup=futureFrames(strike.raw.ATTACK_TIME0?.['1']-(strike.raw.ANIM_START_TIME??0),
        actionAnimationSpeed(self,strike,jab))+1;
      if (!(left>=startup+5)) return stop();
      if (!back.repeat && left>startup+6) return [];
      back.sent=true;
      return ['Z'];
    },
    keys(self,foe,map,events,previous,breakExchange) {
      const knight = foe.professionId==='LK';
      if (!breakExchange && staggeredPickup(self,foe,map,combatProfile,pin)) return [];
      // Iron Body can start on the recovery sample. Leave an extra
      // release and press before that sample for the corner jab.
      const margin = knight ? 7 : 4;
      if (breakExchange || (knight && !pressure?.pinned) || !cleanLane(self,foe,map)) {
        plan = null;
        return null;
      }
      const attackProfile = combatProfile(self);
      const targetProfile = combatProfile(foe);
      const first = attackProfile?.states?.[jab];
      const second = attackProfile?.states?.[followUp];
      const reaction = targetProfile?.states?.[frontStun];
      const followWindow = first?.raw?.EVENT_PROCESS_TIME0;
      const jabStart = first?.raw?.ATTACK_TIME0?.['1'];
      const followStart = second?.raw?.ATTACK_TIME0?.['1'];
      if (![clipEnd(first),clipEnd(reaction),jabStart,followStart,followWindow?.['3']].every(Number.isFinite) ||
          first.raw.TRANSITION !== 0 || second.raw.TRANSITION !== 0) {
        plan = null;
        return null;
      }
      const speed = actionAnimationSpeed(self,first,jab);
      const hurtSpeed = actionAnimationSpeed(foe,reaction);
      if (![speed,hurtSpeed].every(value=>Number.isFinite(value) && value>0)) {
        plan = null;
        return null;
      }
      // Use the authored full hurt speed, without counting the remaining hitstop
      // or blend as extra safety margin.
      const remaining = futureFrames(clipEnd(reaction)-foe.animationTime,hurtSpeed);
      const startup = futureFrames(jabStart-(first.raw.ANIM_START_TIME??0),speed)+1;
      if (!plan) {
        // Vary a real sustained string once. The timing choice uses only
        // landed contacts and the defender's current pose and recovery.
        if (self.state !== jab || (self.sourceCommandFlags&1) || (!knight && !paidBreakSeen) || !pressure || pressure.used ||
            pressure.count < 5 || pressure.grounded < 3 || pressure.last-pressure.first < 72) return null;
        const hit = events.find(event=>event.type==='hit' && event.actorId===self.id && event.targetId===foe.id &&
          event.amount>0 && !event.guarded && !event.countered && event.origin?.kind==='character' &&
          event.origin.state===jab && event.origin.id===`state-${self.stateSerial}`);
        if (!hit || foe.hp <= hit.amount*2) return null;
        const chain = futureFrames(followWindow['3']-self.animationTime,speed)+1;
        const follow = futureFrames(followStart-(second.raw.ANIM_START_TIME??0),
          actionAnimationSpeed(self,second,followUp))+1;
        const freeAfter = futureFrames(clipEnd(first)-self.animationTime,speed)+1;
        if (!(remaining-margin-chain-follow >= 9 && freeAfter+startup+margin <= remaining)) return null;
        pressure.used = true;
        plan = {target:foe.stateSerial,opener:self.stateSerial};
      }
      if (plan.target !== foe.stateSerial || remaining < startup+margin ||
          self.state !== jab && !idle.has(self.state) ||
          self.state === jab && self.stateSerial !== plan.opener) {
        plan = null;
        return null;
      }
      if (self.state===jab) return [];
      if (self.hitStop > 0 || self.canNotAttackTime > 0 || previous.includes('Z')) {
        plan = null;
        return null;
      }
      if (remaining > startup+margin) return [];
      plan = null;
      return ['Z'];
    },
  };
}
