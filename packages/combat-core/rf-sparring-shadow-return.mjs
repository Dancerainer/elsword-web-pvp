import {canThreatenMortalBlow} from './sparring-disengage.mjs';
import {canClimbPastChase} from './rf-sparring-rear-escape.mjs';
import {shadowStepReturnAvailable,skillInputBlockReason} from './skill-availability.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining,retreatArc} from './sparring-armor-standoff.mjs';

// X Crash freezes movement almost immediately. Commit only on the
// visible cast, with a supported path through the attacker.
export function canStepThroughCrash(self,foe,map,events,exchange) {
  if (!exchange?.paid || exchange.groundFire || self.professionId!=='RF' ||
      foe.professionId!=='RF' || foe.skillId!==24010 || !self.grounded || !foe.grounded ||
      !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) || self.skillId!=null ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.manaBreak?.pendingDown ||
      self.manaBreak?.active || skillInputBlockReason(self) || foe.hp<=0 || !map?.lines ||
      !events.some(e=>e.type==='skillStarted' && e.actorId===foe.id && e.skillId===24010)) return false;
  const sign=Math.sign(foe.x-self.x);
  const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  // The fixed enhanced Step has a nominal range of six metres.
  const range=600;
  if (!sign || foe.facing!==-sign || gap>=range || Math.abs(foe.y-self.y)>125) return false;
  const lane=retreatArc(map,self,sign,.45);
  if (!lane || !lane.lines.has(map.lines.find(l=>l.lineId===foe.lineId))) return false;
  if (lane.reach>=range) return true;
  // Leave room to finish behind the caster even at a solid wall.
  const last=[...lane.lines].at(-1);
  if (lane.reach<gap+150) return false;
  if (last[sign>0?'nextLine':'beforeLine']===-2) return true;
  // A close cast on the lower deck also permits a shorter exit
  // under an overhanging shelf. Check the escape route above the
  // lip as well as the floor where the slide actually finishes.
  if (gap>range/2 || lane.reach<500 || Math.abs(last.start[1]-last.end[1])>8) return false;
  const [x,y,z]=sign>0?last.end:last.start;
  const top=surfaceBelow(map,x-sign*20,y+320,z,25);
  return normalFloor(top) && top.start[1]-y>=185 && top.start[1]-y<=265 &&
    surfaceBelow(map,x+sign*170,y+320,z,25)===top;
}

// The last pulses of Mortal Blow can outlive a single Shadow Step. After
// LK spends a break, the pressure tracker follows the actual ground fire.
// A second press uses the return of the paid step, even during cooldown.
export function paidShadowReturn(self,foe,map,previous,advantage) {
  const step=self.sourceShadowStep;
  if (!step?.enhanced || !advantage?.paid || foe.professionId!=='LK' || foe.hp<=0 ||
      self.skillId!==step.skillId || !self.grounded || self.lineId==null ||
      skillInputBlockReason(self) || self.manaBreak?.pendingDown || self.manaBreak?.active ||
      !map?.lines || Math.abs(self.z-foe.z)>35) return null;
  const facing=self.facing, gap=(foe.x-self.x)*facing;
  if (shadowStepReturnAvailable(self,step.key)) {
    if (!advantage.groundFire || previous.includes(step.key) || !(step.stageElapsed>.5) ||
        gap>45 || gap< -535 || !foe.grounded || Math.abs(self.y-foe.y)>75) return null;
    const route=retreatLane(map,self,-facing);
    const floor=map.lines.find(l=>l.lineId===foe.lineId);
    if (!route || !route.lines.has(floor) || !(route.reach>=step.range*.85)) return null;
    return [step.key];
  }
  if (self.state!=='RSI_SHADOW_BACK_SLIDE_UPGRADE' || !step.returnUsed ||
      !foe.grounded || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.skillId!=null || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
      !['RSI_DASH','RSI_DASH_END','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) ||
      Math.abs(self.y-foe.y)>60) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || foe.lineId!==self.lineId &&
      joinedFloor(map,floor,Math.sign(foe.x-self.x))?.lineId!==foe.lineId) return null;
  // The thrust reaches slightly behind RF. Give the slide time to
  // close the gap instead of bursting early and losing the pickup.
  const thrustAt=.54;
  const closing=(foe.vx-self.vx)*facing;
  const projected=gap+closing*Math.max(0,thrustAt-step.stageElapsed);
  if (!advantage.groundFire && step.stageElapsed>=.44 && gap<0 && gap>=-100 &&
      projected< -40 && !previous.includes('X')) return ['X'];
  if (step.stageElapsed>=thrustAt && gap>=-40 && gap<=365 && !previous.includes('Z')) return ['Z'];
  return null;
}

// A dash can catch the end of Shadow Step. Reuse the paid return to
// cross the pursuer a second time and run out on the opposite side.
export function createRfArmoredReturn() {
  let run,fire,last,guard,hop;
  function reset(){run=null;fire=guard=hop=false;return null;}
  function guardPass(tick){
    reset();
    last=tick;
    guard=true;
  }
  function keys(self,foe,map,tick,previous) {
    if (tick!==last+1) reset();
    last=tick;
    // Do not turn straight back into a falling sword after a guard
    // cancel. Carry the step into a dash until the blade comes down
    // within reach of the usual landing intercept.
    if (guard && !self.manaBreak?.active && !self.manaBreak?.pendingDown &&
        foe.professionId==='RF' && map?.lines && self.grounded &&
        self.hp>0 && foe.hp>0 && !self.buffControls?.dashBlock && !skillInputBlockReason(self)) {
      if (self.state==='RSI_SI_A_RF_SHADOW_STEP') return null;
      const gap=(self.x-foe.x)*self.facing, height=foe.y-self.y;
      if (self.lineId!=null && foe.lastTouchLineId===self.lineId &&
          ['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) && self.skillId==null &&
          foe.state==='RSI_JUMP_DOWN' && foe.facing===self.facing &&
          foe.vx*self.facing>350 && foe.vy<0 && gap>=235 && gap<=400 &&
          height>120 && height<=400 && Math.abs(self.z-foe.z)<35 &&
          retreatLane(map,self,self.facing)?.reach>=450) {
        if (height<=180 && self.state==='RSI_DASH') {
          reset();
          return [self.facing>0?'LEFT':'RIGHT'];
        }
        const key=self.facing>0?'RIGHT':'LEFT';
        return self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
      }
    }
    const pursued=guard && foe.professionId==='LK' && !foe.superArmor;
    const armored=foe.professionId==='LK' && foe.superArmor;
    const grand=foe.professionId==='GM';
    if (!map?.lines || !(armored || grand || pursued) || self.hp<=0 || foe.hp<=0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (hop) {
      hop=false;
      if (self.state==='RSI_WAIT' && self.grounded && self.canNotJumpTime<=0 &&
          !previous.includes('UP') && grand && foe.grounded && foe.facing===self.facing &&
          foe.state==='RSI_DASH' && foe.vx*self.facing>=620 && self.lineId===foe.lineId &&
          !skillInputBlockReason(self)) {
        reset();
        return ['UP'];
      }
    }
    const step=self.sourceShadowStep;
    if (!run) {
      if (!step?.enhanced || !shadowStepReturnAvailable(self,step.key) || !self.grounded)
        return reset();
      const gap=(foe.x-self.x)*self.facing;
      if (foe.skillId===21034 && gap<0) fire=true;
      // After a core parry a fast pursuit can meet the first unprotected
      // sample. Do not wait for the screen freeze to request the free return.
      if (guard && step.stageElapsed>.5 && !previous.includes(step.key) &&
          !skillInputBlockReason(self) && foe.grounded && foe.skillId==null &&
          self.lineId!=null && Math.abs(self.z-foe.z)<=35 && Math.abs(self.y-foe.y)<=80 &&
          foe.facing===self.facing && foe.vx*self.facing>=620 && gap<=-240 && gap>=-490) {
        // A knight without armor can still chase the last part of a
        // guard escape into Mortal Blow. Cross back while RF is protected
        // if the same deck supports both the slide and its recovery.
        if (pursued && foe.state==='RSI_DASH' && self.lineId===foe.lineId && gap< -330 &&
            !foe.invincible && !(foe.forceInvincible>0) && Math.abs(self.y-foe.y)<45 &&
            canThreatenMortalBlow(foe) && !(foe.cooldowns?.[21034]>0)) {
          const sign=-self.facing, path=retreatArc(map,self,sign);
          if (path && path.reach>=step.range*1.75) {
            run={map,sign,start:tick,lines:path.lines,chase:true};
            return [step.key];
          }
        }
        if (armored && knightArmorRemaining(foe)>1.25 &&
            (foe.state==='RSI_DASH' || foe.state==='RSI_WALK') &&
            canThreatenMortalBlow(foe) && !(foe.cooldowns?.[21034]>0)) {
          const sign=-self.facing, path=retreatArc(map,self,sign);
          if (path && path.reach>=step.range && (self.lineId!==foe.lineId || path.reach<step.range*1.75) &&
              [...path.lines].some(l=>l.lineId===foe.lineId)) {
            run={map,sign,start:tick,lines:path.lines};
            return [step.key];
          }
        }
        // A dash slash at the end of a short shelf beats a late drop.
        // Release direction and go up on the first free sample.
        if (grand && self.lineId===foe.lineId && foe.state==='RSI_DASH' &&
            (foe.superArmor && retreatArc(map,self,self.facing)?.reach<step.range ||
             gap< -420 && foe.mp>=20 && !(foe.cooldowns?.[28206]>0) && foe.loadout?.some(s=>s?.skillId===28206))) {
          hop=true;
          return [];
        }
      }
      if (pursued) return null;
      if (!(step.stageElapsed>.5 && step.stageElapsed<.56) || previous.includes(step.key) ||
          skillInputBlockReason(self) || !foe.grounded || foe.skillId!=null ||
          self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>45) return null;
      const armor=knightArmorRemaining(foe);
      const overlap=foe.state==='RSI_WALK' && gap>=0 && gap<=100 && foe.vx*self.facing>0;
      if (armored && !(armor>1.25)) return null;
      if (!(armored && (overlap || fire && gap>=-510 && gap<0))) {
        if (foe.state!=='RSI_DASH' || foe.facing!==self.facing || !(foe.vx*self.facing>=620) ||
            gap> -240 || gap< -420 || Math.abs(self.z-foe.z)>35) return null;
        // Prefer climbing if a running slash is the main threat. A knight
        // with MP for Mortal Blow and a break can stop that jump on startup.
        const fireReady=armored && foe.mp>=200 && !(foe.cooldowns?.[21034]>0) &&
          foe.loadout?.some(slot=>slot?.skillId===21034);
        if (!fireReady && canClimbPastChase(self,map,step.remaining)) return null;
      }
      const sign=-self.facing, path=retreatArc(map,self,sign);
      if (!path || path.reach<step.range*1.75) return null;
      run={map,sign,start:tick,lines:path.lines};
      return [step.key];
    }
    if (run.map!==map || tick-run.start>175 || self.worldStop>0 || self.hitStop>0) return reset();
    const {sign}=run,key=sign>0?'RIGHT':'LEFT';
    if (self.skillId!=null) {
      if (!self.grounded || !self.state.includes('SHADOW_BACK_SLIDE') || run.free!=null) return reset();
      // Wait until the pursuer is back in front. An early thrust can
      // pass through their rear and leave the entire recovery exposed.
      const gap=(foe.x-self.x)*self.facing;
      if (run.chase && pursued && self.state==='RSI_SHADOW_BACK_SLIDE_UPGRADE' &&
          step?.returnUsed && step.stageElapsed>=.52 && gap>=0 && gap<255 &&
          foe.grounded && foe.lineId===self.lineId && !foe.invincible && !(foe.forceInvincible>0) &&
          foe.skillId==null && !foe.manaBreak?.pendingDown && !foe.knockdown?.activated &&
          Math.abs(self.y-foe.y)<45 && Math.abs(self.z-foe.z)<35 &&
          ['RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT','RSI_DASH_END'].includes(foe.state) &&
          !previous.includes('Z') && !skillInputBlockReason(self)) return ['Z'];
      // Release before the first free sample, or a held direction turns
      // the new dash into a walk and the knight catches up again.
      return [];
    }
    run.free??=tick;
    if (self.grounded) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (run.air || !run.lines.has(floor) || tick-run.free>6 || self.canNotJumpTime>0 ||
          (self.x-foe.x)*sign<=0 || !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      const path=retreatArc(map,self,sign);
      // A slide down a ramp can stop on a short deck too close for
      // a double tap. Jump before turning to clear Armor Break.
      if (guard && armored && path && path.reach>=375 && path.reach<460 &&
          self.state==='RSI_WAIT' && tick===run.free && !previous.includes('UP') &&
          foe.grounded && foe.lineId!==self.lineId && foe.skillId==null &&
          foe.mp>=40 && !(foe.cooldowns?.[21204]>0) && foe.loadout?.some(s=>s?.skillId===21204) &&
          Math.abs(self.x-foe.x)<240 && Math.abs(self.z-foe.z)<30 && Math.abs(self.y-foe.y)<65 &&
          [180,350].every(dx=>surfaceBelow(map,self.x+sign*dx,self.y+210,self.z,25)===floor)) {
        reset();
        return ['UP'];
      }
      if (!path || path.reach<460) return reset();
      if (self.state==='RSI_DASH' && self.vx*sign>=700 && !previous.includes('UP')) {
        run.air=true;
        run.height=self.y;
        run.room=path.reach;
        return [key,'UP'];
      }
      return previous.includes(key) && self.state==='RSI_WALK'?[]:[key];
    }
    if (!run.air || self.state!=='RSI_DASH_JUMP' || self.vx*sign<=0) return reset();
    // Keep full height over a dash slash. Low rebounds are useful against
    // a grounded pursuer once the line has room for another landing.
    if (run.dive && !run.up && self.downForce && self.vy<0) {
      run.up=true;
      return [key,'UP'];
    }
    if (run.serial!==self.stateSerial) {
      run.serial=self.stateSerial;
      run.hops=(run.hops??0)+1;
      run.up=run.dive=false;
    }
    if (foe.state==='RSI_DASH_COMBO_Z' || !foe.grounded || Math.abs(foe.z-self.z)>35 ||
        Math.abs(self.x-foe.x)<210 && foe.skillId!==21204)
      run.high=true;
    if (!run.high && !run.dive && self.vy>0 && self.y>run.height+65 &&
        run.hops<=6 && run.room>820+run.hops*135) {
      run.dive=true;
      return [key,'DOWN'];
    }
    return [key];
  }
  return {keys,reset,guardPass};
}
