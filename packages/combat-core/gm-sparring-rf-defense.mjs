import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {WEAPON_CRASH} from './sparring-break-standup.mjs';
import {isStandupRolling} from './standup-policy.mjs';

function flatFloor(self, opponent, map) {
  if (!self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      Math.abs(self.y-opponent.y) > 35 || Math.abs(self.z-opponent.z) > 35) return null;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  return normalFloor(floor) && floor.end[0] > floor.start[0] && Math.abs(floor.start[1]-floor.end[1]) <= 8 &&
      Math.abs(floor.start[2]-floor.end[2]) <= 25 ? floor : null;
}

const room = (self,floor,direction) => ((direction > 0 ? floor.end[0] : floor.start[0])-self.x)*direction;

export function gmCanCutLateWeaponCrash(self,rf,map) {
  if (self.grounded || self.state !== 'RSI_DASH_JUMP' || self.vy >= -1100 ||
      self.vx*self.facing <= 250 || self.canNotAttackTime > 0 || self.hitStop > 0 ||
      self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock ||
      rf.skillId !== WEAPON_CRASH || rf.state !== 'RSI_A_ROT_WEAPON_BREAK' ||
      !rf.grounded || rf.lineId == null || self.lastTouchLineId !== rf.lineId ||
      rf.invincible || rf.forceInvincible > 0 || rf.superArmor || rf.hitStop > 0 || rf.worldStop > 0 ||
      Math.abs(rf.z-self.z) > 35) return false;

  const step = 1/60, startup = .10;
  // The next motion sample precedes Z. The dash-jump slash then supplies
  // its own 740 horizontal and 450 upward speed before the first hit.
  const entryHeight = self.y-rf.y+self.vy*step;
  const height = entryHeight+450*startup-2000*startup*startup;
  const direction = self.facing;
  const entryGap = (rf.x-self.x+(rf.vx-self.vx)*step)*direction;
  const contactGap = entryGap+(rf.vx*direction-740)*startup+1000*startup*startup;
  const crashAtContact = rf.animationTime+rf.animationPlaybackSpeed*(step+startup);
  if (entryHeight < 24 || height > 115 || contactGap < 125 || contactGap > 200 ||
      rf.animationTime < .58 || !(crashAtContact <= .925)) return false;

  const floor = map?.lines?.find(line=>line.lineId===rf.lineId);
  return normalFloor(floor) && floor.end[0] > floor.start[0] &&
    Math.abs(floor.start[1]-floor.end[1]) <= 8 && Math.abs(floor.start[2]-floor.end[2]) <= 25 &&
    room(rf,floor,direction) >= 165;
}

export function createGmFundedDropHold() {
  let hold;
  function reset() { hold = null; }
  function keys(self, rf, map, frame) {
    if (rf.professionId !== 'RF' || !self.grounded || self.skillId != null ||
        self.state.startsWith('RSI_DAMAGE_') || self.hitStop > 0 || self.worldStop > 0 ||
        self.inputLock > 0 || self.buffControls?.inputBlock) {
      reset();
      return null;
    }
    if (hold) {
      const {floor,started} = hold;
      if (self.lineId === floor && (!rf.grounded || rf.lineId !== floor) &&
          Math.abs(self.x-rf.x) < 290 && rf.y-self.y < 95 && frame-started < 30) return [];
      reset();
    }
    if (self.state !== 'RSI_COMBO_Z' || self.animationTime < .50 ||
        rf.state !== 'RSI_DAMAGE_AIR_SMALL' || rf.vy > -1060 || self.y-rf.y < 140 ||
        rf.facing !== self.facing || Math.abs(self.z-rf.z) > 35 || rf.mp < 80 ||
        rf.cooldowns?.[24032] > .15 || !rf.loadout.some(skill=>skill?.skillId===24032)) return null;
    const upper = map?.lines?.find(line=>line.lineId===self.lineId);
    const lower = map?.lines?.find(line=>line.lineId===rf.lastTouchLineId);
    if (!normalFloor(upper) || !normalFloor(lower) || upper === lower ||
        Math.abs(upper.start[1]-upper.end[1]) > 8 || Math.abs(upper.start[2]-upper.end[2]) > 25) return null;
    const toward = self.facing;
    const lip = toward > 0 ? upper.end[0] : upper.start[0];
    const gap = (lip-self.x)*toward;
    const beyond = (rf.x-lip)*toward;
    const drop = self.y-lower.start[1];
    if (gap < 0 || gap > 18 || beyond < 45 || beyond > 125 || drop < 200 || drop > 300 ||
        rf.x < lower.start[0] || rf.x > lower.end[0] || room(self,upper,-toward) < 450) return null;
    // A lost pickup over the lip gives a funded Raven time to cast on landing.
    // Hold the upper deck so the next contest can start from stable footing.
    hold = {floor:self.lineId, started:frame};
    return [];
  }
  return {keys,reset};
}

// A walk-up jab can start as Raven leaves the roll and is still protected.
// The first moving dash sample leaves enough time for a free retreating jump.
export function gmCanHopAwayBeforeRavenRollEnds(self,rf,map,previous) {
  if (rf.professionId !== 'RF' || !isStandupRolling(rf) || !rf.invincible ||
      !rf.state.endsWith('_FRONT') || rf.animationTime < .79 || rf.animationTime > .86 ||
      rf.mp >= 30 || rf.awakening?.orbs || rf.awakening?.remaining || rf.superArmor ||
      self.state !== 'RSI_DASH' || self.animationTime > .028 || self.superArmor ||
      self.canNotJumpTime > 0 || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      self.buffControls?.inputBlock || previous.includes('UP')) return false;
  const away = self.facing;
  const gap = (self.x-rf.x)*away;
  if (rf.facing !== away || gap < 85 || gap > 150 || self.vx*away < 700 || self.vx*away > 900 ||
      !previous.includes(away > 0 ? 'RIGHT' : 'LEFT')) return false;
  const floor = flatFloor(self,rf,map);
  return Boolean(floor && room(self,floor,away) >= 690);
}

// Move along the lower deck before Raven's visible awakening stops the world.
export function gmCanDodgeUpperRavenAwakening(self, rf, map) {
  if (rf.professionId !== 'RF' || rf.state !== 'RSI_HYPER_MODE' || rf.animationTime > .035 ||
      !self.grounded || !rf.grounded || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      self.lineId == null || self.lineId === rf.lineId ||
      rf.y-self.y < 220 || rf.y-self.y > 280 || Math.abs(self.z-rf.z) > 35) return false;
  const away = Math.sign(self.x-rf.x);
  const gap = Math.abs(self.x-rf.x);
  if (gap < 55 || gap > 165 || self.facing !== away || rf.facing !== -away) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  const upper = map?.lines?.find(line => line.lineId === rf.lineId);
  return normalFloor(floor) && normalFloor(upper) && room(self,floor,away) >= 450 &&
    self.x >= upper.start[0] && self.x <= upper.end[0] &&
    Math.abs(floor.start[1]-floor.end[1]) <= 8 && Math.abs(floor.start[2]-floor.end[2]) <= 25;
}
export function gmJumpDuringShadowStep(self, rf, map, previous) {
  if (rf.professionId !== 'RF' || rf.state !== 'RSI_SI_A_RF_SHADOW_STEP' ||
      rf.animationTime < .64 || rf.animationTime >= .68 || (!rf.invincible && !(rf.forceInvincible > 0)) ||
      !(rf.awakening?.orbs > 0) || rf.awakening.remaining > 0 || rf.mp < 80 || rf.superArmor ||
      self.state !== 'RSI_DASH' || self.superArmor || self.canNotJumpTime > 0 || previous.includes('UP')) return null;
  const offset = rf.x-self.x;
  const toward = Math.sign(offset);
  const distance = Math.abs(offset);
  if (distance < 285 || distance > 465 || self.facing !== toward || self.vx*toward < 600 || rf.vx*toward < 700) return null;
  const floor = flatFloor(self,rf,map);
  if (!floor || room(self,floor,toward) < 600 || room(self,floor,-toward) < 600) return null;
  // There is time to gain height while the retreating RF is still committed to Shadow Step.
  return [toward > 0 ? 'RIGHT' : 'LEFT','UP'];
}

export function createGmDodgeAfterPaidRoll() {
  let start;
  function reset() { start = null; }
  reset();
  function observe(self, rf, map, advantage) {
    if (!advantage?.paid || rf.professionId !== 'RF') {
      reset();
      return false;
    }
    if (isStandupRolling(rf)) {
      start ??= {line:rf.lineId,x:rf.x};
      return false;
    }
    const roll = start;
    reset();
    if (!roll || !advantage.protected || rf.state !== 'RSI_WAIT' || rf.skillId != null || rf.forceInvincible < .25 ||
        rf.superArmor || rf.awakening?.orbs !== 0 || rf.mp >= 50 || self.state !== 'RSI_DASH' || self.superArmor ||
        !self.buffs.some(buff => buff.templateId === 326)) return false;
    const offset = self.x-rf.x;
    const away = Math.sign(offset);
    if (self.facing !== away || (rf.x-roll.x)*away < 100 || Math.abs(offset) > 265) return false;
    const floor = flatFloor(self,rf,map);
    // Neutral is actionable during the roll's remaining invulnerability, including a turning jab.
    return Boolean(floor && roll.line === self.lineId && room(self,floor,away) >= 450);
  }
  return {observe,reset};
}

// A late neutral jump still overlaps the first Drill pulse. Dodge is legal
// before that pulse and carries GM through its contact window on a clear deck.
// With no runway behind GM, turn the retreat into a dash jump onto a
// higher shelf. Brake there and hop back toward the end of the drill.
// Leave the air slash and landing confirm to the usual approach policy.
export function createGmDrillRetreat() {
  let plan;
  function reset() { plan=null; }
  function keys(self,rf,map,frame,previous,held) {
    if (rf.professionId!=='RF' || rf.skillId!==24203 || rf.state!=='RSI_A_RF_MEGADRILL_BREAK' ||
        !rf.superArmor || !rf.grounded || rf.hitStop || rf.worldStop || rf.hp<=0 ||
        self.hp<=0 || self.superArmor || self.hitStop || self.worldStop || self.inputLock ||
        self.canNotJumpTime>0 || self.skillId!=null || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_') ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || Math.abs(rf.z-self.z)>35 ||
        held.some(k=>!['RIGHT','LEFT','UP','DOWN'].includes(k))) return reset();
    const dir=rf.facing, gap=(self.x-rf.x)*dir;
    const away=dir>0?'RIGHT':'LEFT', toward=dir>0?'LEFT':'RIGHT';
    if (!plan) {
      if (self.facing!==dir || previous.includes(away) || previous.includes('UP') ||
          !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || gap<265 || gap>485 ||
          !(rf.animationTime>=.95 && rf.animationTime<=1.85)) return null;
      const floor=flatFloor(self,rf,map);
      if (!floor || room(self,floor,dir)<0 || room(self,floor,dir)>65) return null;
      const at=d=>surfaceBelow(map,self.x+dir*d,self.y+355,self.z,25);
      const deck=at(120);
      if (!normalFloor(deck) || deck.start[1]-self.y<200 || deck.start[1]-self.y>265 ||
          Math.abs(deck.end[1]-deck.start[1])>8 || Math.abs(deck.end[2]-deck.start[2])>25 ||
          [250,385,495].some(d=>at(d)!==deck)) return null;
      plan={start:frame,dir,foe:rf.id,floor:rf.lineId,top:deck.lineId};
    }
    const age=frame-plan.start;
    if (age>53 || (age && plan.last!==frame-1) || plan.dir!==dir || plan.foe!==rf.id ||
        plan.floor!==rf.lineId || gap<200) return reset();
    plan.last=frame;
    if (age<3) return age===1?[]:[away];
    if (age===3) return self.state==='RSI_DASH'?[away,'UP']:reset();
    if (!plan.landed) {
      if (!self.grounded) return null;
      if (self.lineId!==plan.top || gap<490 || !self.state.endsWith('_LANDING')) return reset();
      plan.landed=frame;
    }
    const n=frame-plan.landed;
    if (n<3) return [];
    if (n===3) return previous.includes('UP')?reset():['UP'];
    if (n>=19 || (n>5 && self.grounded) || gap<430 || self.vy<0) return reset();
    return [toward];
  }
  return {keys,reset};
}

export function gmCanDodgeMegaDrill(self, rf, map) {
  if (rf.professionId !== 'RF' || rf.skillId !== 24203 || rf.animationTime < .07 || rf.animationTime > .14 ||
      Math.abs(rf.vx) > 185 || rf.facing !== -self.facing || self.superArmor ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.animationTime > .04 ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock) return false;
  const gap = (rf.x-self.x)*self.facing;
  if (gap < 135 || gap > 205) return false;
  const floor = flatFloor(self,rf,map);
  return Boolean(floor && room(self,floor,self.facing) >= 450);
}

// Wait accepts a vertical hop before a direction change. Turning as it
// jumps can spend that sample on a walk and leave GM inside the first pulse.
export function gmCanHopBeforeMegaDrill(self,rf,map,previous) {
  if (rf.professionId !== 'RF' || rf.skillId !== 24203 || rf.animationTime < .09 || rf.animationTime > .13 ||
      Math.abs(rf.vx) > 185 || rf.facing !== -self.facing || !self.superArmor ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.animationTime > .025 ||
      self.canNotJumpTime > 0 || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      previous.includes('UP')) return false;
  const gap=(rf.x-self.x)*self.facing;
  if (gap < 145 || gap > 215) return false;
  const floor=flatFloor(self,rf,map);
  return Boolean(floor && room(self,floor,-self.facing) >= 410);
}

export function gmCanSteerAfterDrillHop(self,rf,previous) {
  // The first airborne sample can take the retreat direction without delaying
  // the jump. Keep that sample from turning into a crossing hop.
  return previous.length === 1 && previous[0] === 'UP' && self.state === 'RSI_JUMP_UP' &&
    self.animationTime <= .025 && self.superArmor && self.vy > 1450 &&
    self.lastTouchLineId != null && self.lastTouchLineId === rf.lineId &&
    rf.professionId === 'RF' && rf.skillId === 24203 && rf.animationTime >= .10 && rf.animationTime <= .17 &&
    rf.facing === -self.facing && Math.abs(rf.z-self.z) <= 35 &&
    (rf.x-self.x)*self.facing >= 135 && (rf.x-self.x)*self.facing <= 235;
}

// A newly started dash can take off over a walking Raven before committing
// to its slower ground strike. Keep the outward key available to turn in air.
export function gmCanJumpOverFundedDrill(self,rf,map,previous) {
  if (rf.professionId !== 'RF' || !rf.loadout?.some(slot=>slot?.skillId===24203) ||
      rf.cooldowns?.[24203] > 0 || rf.mp < 50 || rf.state !== 'RSI_WALK' ||
      rf.animationTime > .06 || rf.facing !== -self.facing || rf.vx*self.facing > -460 ||
      self.state !== 'RSI_DASH' || self.animationTime > .018 || Math.abs(self.vx) > 100 ||
      self.canNotJumpTime > 0 || self.hitStop > 0 || self.worldStop > 0 ||
      self.inputLock > 0 || previous.includes('UP')) return false;
  const gap=(rf.x-self.x)*self.facing;
  if (gap < 320 || gap > 395) return false;
  const floor=flatFloor(self,rf,map);
  return Boolean(floor && room(self,floor,self.facing) >= 530 && room(self,floor,-self.facing) >= 185);
}

// Raven can start Javelin while he is still rising below a platform.
// Dodge outward on the visible startup. Turning and then using Dodge
// and Slash can cost the last available input before the screen freezes.
export function gmCanDodgeRisingJavelin(self,rf,map) {
  if (rf.professionId!=='RF' || rf.skillId!==24029 || rf.grounded ||
      rf.state!=='RSI_SA_ROT_VALKYRIESJAVELIN' || !(rf.stateTime<=.02) ||
      !['RSI_WAIT','RSI_WALK','ESSI_SWORD_WAIT'].includes(self.state) ||
      !self.grounded || self.skillId!=null || self.invincible ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      Math.abs(self.z-rf.z)>30 || self.lineId==null) return false;
  const gap=(self.x-rf.x)*rf.facing, height=self.y-rf.y;
  if (gap<85 || gap>220 || height<55 || height>205) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  return normalFloor(floor) && room(self,floor,rf.facing)>=450 &&
    Math.abs(floor.start[1]-floor.end[1])<=8 && Math.abs(floor.start[2]-floor.end[2])<=25;
}
