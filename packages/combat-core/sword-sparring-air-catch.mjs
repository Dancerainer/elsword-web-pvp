import {createGmFrozenPickup} from './gm-sparring-frozen-pickup.mjs';
import {lineMotionBasis,lineType} from './map-mechanics.mjs';
import {isClimbingToOpponent} from './sparring-air-approach.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const jumpStates = new Set(['RSI_JUMP_UP', 'RSI_JUMP_DOWN', 'RSI_DASH_JUMP']);
const groundStates = new Set(['RSI_WAIT', 'ESSI_SWORD_WAIT', 'RSI_WALK', 'RSI_JUMP_LANDING']);
const airSlash = 'RSI_JUMP_COMBO_Z';
const airHeavy = 'RSI_JUMP_COMBO_X';
const groundJab = 'RSI_COMBO_Z';
const standingHit = /^RSI_DAMAGE_(?:SMALL|BIG)_(?:FRONT|BACK)$/;

function diagonalAirSeparation(self, foe, map, dx, dz) {
  if (self.grounded || foe.grounded || self.lastTouchLineId == null ||
      self.lastTouchLineId !== foe.lastTouchLineId) return null;
  const support = map?.lines?.find(line => line.lineId === self.lastTouchLineId);
  const enabled = support?.nativeFields?.ENABLE ?? support?.ENABLE;
  if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(support)) ||
      [false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled)) return null;
  const [axisX,,axisZ] = lineMotionBasis(self,map).direction;
  if (Math.abs(axisZ) <= .15) return null;
  // The airborne velocity keeps the horizontal components of the floor tangent.
  const horizontalLength = Math.hypot(axisX,axisZ);
  return {
    along: (dx*axisX + dz*axisZ) / horizontalLength,
    depth: Math.abs(dz*axisX - dx*axisZ) / horizontalLength,
    horizontalLength,
  };
}

const levelFloor = line => normalFloor(line) && Math.abs(line.start[1]-line.end[1]) <= 8;
const rfSupportRadius = 30;

function gmUpperSlashLanding(self, foe, map, dx, dy, depth) {
  const gap = dx*self.facing;
  if (foe.grounded || foe.state !== 'RSI_JUMP_DOWN' || foe.vy >= 0 || foe.vy < -650 ||
      self.facing !== -foe.facing || self.vy < 1400 || self.vy > 1600 ||
      gap < 45 || gap > 110 || dy < 75 || dy > 125 || depth > 30) return null;
  const lower = map?.lines?.find(line=>line.lineId === self.lastTouchLineId);
  const upper = map?.lines?.find(line=>line.lineId === foe.lineId);
  if (!levelFloor(lower) || !levelFloor(upper)) return null;
  const rise = upper.start[1]-lower.start[1];
  const remaining = upper.start[1]-self.y;
  if (rise < 220 || rise > 265 || remaining < 145 || remaining > 175 ||
      Math.abs(upper.start[2]-self.z) > 30 || Math.abs(upper.end[2]-self.z) > 30) return null;
  const start = Math.min(upper.start[0],upper.end[0])+8;
  const end = Math.max(upper.start[0],upper.end[0])-8;
  if (self.x < start || self.x > end || foe.x < start || foe.x > end) return null;
  return { upper, lowerId:lower.lineId };
}

function staysSupported(map, upper, x, y, z) {
  return map.lines.some(line => {
    if (line === upper || !normalFloor(line)) return false;
    const [ax,ay,az] = line.start;
    const [dx,dy,dz] = line.end.map((end,index)=>end-line.start[index]);
    const t = ((x-ax)*dx + (y-ay)*dy + (z-az)*dz)/(dx*dx + dy*dy + dz*dz);
    return t >= 0 && t < 1 && Math.hypot(x-ax-dx*t,y-ay-dy*t,z-az-dz*t) < rfSupportRadius;
  });
}

function gmCatchesDiagonalLedge(self, foe, map, dx, dy, dz) {
  if (foe.professionId !== 'RF' || self.grounded || self.state !== 'RSI_DASH_JUMP' || self.canNotAttackTime > 0 ||
      !foe.grounded || foe.state !== 'RSI_WALK' || foe.skillId != null || foe.worldStop > 0 || foe.hitStop > 0 ||
      self.facing !== -foe.facing ||
      self.vx*self.facing < 350 || foe.vx*foe.facing < 300 || self.vy < 650 || self.vy > 1100 ||
      dy < 130 || dy > 205 || self.lastTouchLineId == null || foe.lineId == null) return false;
  const lower = map?.lines?.find(line => line.lineId === self.lastTouchLineId);
  const upper = map?.lines?.find(line => line.lineId === foe.lineId);
  if (!levelFloor(lower) || !levelFloor(upper)) return false;
  const right = foe.facing > 0;
  const boundary = right ? upper.nextLine : upper.beforeLine;
  if (boundary !== -1) return false;
  const [exitX,exitY,exitZ] = right ? upper.end : upper.start;
  const [entryX,entryY,entryZ] = right ? lower.start : lower.end;
  const drop = exitY-entryY;
  if (exitX !== entryX || exitZ !== entryZ || drop < 190 || drop > 260) return false;
  const [axisX,,axisZ] = lineMotionBasis(self,map).direction;
  const [foeAxisX,,foeAxisZ] = lineMotionBasis(foe,map).direction;
  if (Math.abs(axisZ) < .35 || axisX*foeAxisX+axisZ*foeAxisZ < .99 || Math.abs(dz*axisX-dx*axisZ) > 25)
    return false;
  const gap = (dx*axisX+dz*axisZ)*self.facing;
  const edgeGap = ((exitX-foe.x)*foeAxisX+(exitZ-foe.z)*foeAxisZ)*foe.facing;
  const travel = Math.abs(foe.vx)/60;
  if (gap < 120 || gap > 220 || edgeGap <= 0 || edgeGap > 2*travel) return false;
  // Even an unlinked upper floor can carry the next physics sample. Check
  // support where a continuing walk would first cross the authored open lip.
  const beyond = (edgeGap < travel ? travel-edgeGap : 2*travel-edgeGap)*foe.facing;
  return !staysSupported(map,upper,exitX+foeAxisX*beyond,exitY,exitZ+foeAxisZ*beyond);
}

// A dash jump uphill can enter the jab while the feet are still above
// the ramp. Jumping again would carry LK above a frozen, rising target.
// Let an in-flight Z land before spending MP on a defensive cancel.
export function frozenRampJab(self, foe, map, previous) {
  if (!(foe.worldStop > 0) || self.hp <= 0 || foe.hp <= 0 ||
      foe.state !== 'RSI_DASH_JUMP' || foe.professionId !== 'RF' ||
      self.lineId == null || !self.grounded ||
      !(self.awakening?.remaining > 0) || self.skillId != null || self.worldStop || self.hitStop ||
      self.inputLock || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
      foe.grounded || foe.skillId != null || foe.invincible || foe.forceInvincible ||
      foe.superArmor || foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      foe.facing !== -self.facing || foe.vx * self.facing >= 0 || foe.vy <= 0 ||
      Math.abs(foe.z - self.z) > 20) return null;
  const stop = foe.sourceStopQueues?.world?.at(-1);
  if (stop?.sourceId !== self.id || Math.min(foe.worldStop, stop.remaining) < .25) return null;
  const gap = (foe.x - self.x) * self.facing, height = foe.y - self.y;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[2] - floor.end[2]) > 20) return null;
  // RF can still be above the next slope when LK stands on the crest.
  // Stay grounded if the slope supports both Z and the follow-up.
  if (self.lineId !== foe.lastTouchLineId) {
    if (self.professionId !== 'LK' || !['ESSI_SWORD_WAIT', 'RSI_WAIT'].includes(self.state) ||
        previous.length || self.canNotAttackTime || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.knockdown?.activated || foe.hitStop || foe.core?.parrying || foe.core?.canParry ||
        Math.min(foe.worldStop, stop.remaining) < 29/60 || gap < 100 || gap > 185 || height < 80 || height > 150 ||
        Math.abs(foe.z - self.z) > 15 || Math.abs(floor.start[1] - floor.end[1]) > 5) return null;
    const dir = self.facing, lip = (dir > 0 ? floor.end : floor.start)[0];
    const over = (foe.x - lip) * dir, ramp = joinedFloor(map, floor, dir);
    if (over < 0 || over > 40 || gap - over < 65 || !ramp || ramp.lineId !== foe.lastTouchLineId ||
        Math.abs(ramp.end[2] - ramp.start[2]) > 15) return null;
    const grade = (ramp.start[1] - ramp.end[1]) * dir / (ramp.end[0] - ramp.start[0]);
    if (grade > 0 && grade <= .4 && surfaceBelow(map, foe.x, foe.y, foe.z, 20) === ramp &&
        surfaceBelow(map, foe.x + dir * 190, self.y + 35, self.z, 20) === ramp) return ['Z'];
    return null;
  }
  const swinging = self.state === groundJab;
  if (gap < (swinging ? 95 : 124) || gap > 177 || height < 99 || height > (swinging ? 132 : 121)) return null;
  const slope = (floor.end[1] - floor.start[1]) / (floor.end[0] - floor.start[0]);
  const room = ((self.facing > 0 ? floor.end : floor.start)[0] - foe.x) * self.facing;
  if (slope * self.facing >= 0 || Math.abs(slope) > .35 || room < 100) return null;
  if (swinging) return [];
  if (!['ESSI_SWORD_WAIT', 'RSI_WAIT'].includes(self.state) ||
      self.canNotAttackTime > 0 || previous.includes('Z')) return null;
  return ['Z'];
}

// A paid wake-up exchange can still be open when LK freezes a jump.
// Keep the launch vertical. Fast-fall early to catch a low rise and
// retain the full climb under a high dash jump.
function verticalPickup(self, foe, map, exchange) {
  if (foe.professionId !== 'RF' && foe.professionId !== 'GM' ||
      !self.grounded || self.state !== 'RSI_WAIT' ||
      !(self.awakening?.remaining > 0) || foe.knockdown?.activated || self.canNotAttackTime > 0 ||
      self.lineId == null || self.lineId !== foe.lastTouchLineId || self.canNotJumpTime > 0 ||
      foe.grounded || foe.skillId != null || Math.abs(foe.z-self.z) > 25 ||
      exchange && (!exchange.paid || exchange.protected || exchange.cautious)) return null;
  const stop = foe.sourceStopQueues?.world?.at(-1);
  if (stop?.sourceId !== self.id || Math.min(stop.remaining,foe.worldStop) < .45) return null;
  const floor = map?.lines?.find(line=>line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[2]-floor.start[2]) > 25) return null;
  const side = self.facing;
  const gap = (foe.x-self.x)*side, height = foe.y-self.y;
  const room = ((side > 0 ? floor.end : floor.start)[0]-foe.x)*side;
  if (foe.professionId === 'GM') {
    // Pushboxes separate LK from the frozen dash jump on the way up.
    // Stay above the ramp so the landing jab catches the downhill slide.
    const slope = (floor.end[1]-floor.start[1])*side/(floor.end[0]-floor.start[0]);
    return foe.state === 'RSI_DASH_JUMP' && foe.facing === -side && foe.vx*side < -600 &&
      foe.vy > 0 && slope < 0 && slope >= -.35 && room >= 310 &&
      gap >= 20 && gap <= 65 && height >= 170 && height <= 215 ? 2 : null;
  }
  if (!levelFloor(floor)) return null;
  if (foe.state === 'RSI_JUMP_UP' && foe.facing === side && foe.vy > 0 &&
      gap >= 45 && gap <= 90 && height >= 120 && height <= 150 && room >= 0 && room <= 30) return 2;
  if (foe.state === 'RSI_DASH_JUMP' && foe.facing === -side && foe.vy < 0 &&
      gap >= 115 && gap <= 130 && height >= 310 && height <= 335 && room >= 160) return 12;
  return null;
}

function frozenLane(self, foe, map) {
  if (!self.grounded || !groundStates.has(self.state) || self.canNotJumpTime > 0 || foe.grounded ||
      foe.lastTouchLineId !== self.lineId || foe.y - self.y < 245 || foe.y - self.y > 360) return false;
  const gap = (foe.x - self.x) * self.facing;
  if (gap < 65 || gap > 145 || Math.abs(foe.z - self.z) > 35) return false;
  const floor = map?.lines?.find(row => row.lineId === self.lineId);
  if (!floor || ![0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) ||
      Math.abs(floor.start[1] - floor.end[1]) > 10 || Math.abs(floor.start[2] - floor.end[2]) > 35) return false;
  const edge = self.facing > 0 ? Math.max(floor.start[0], floor.end[0]) : Math.min(floor.start[0], floor.end[0]);
  return (edge - foe.x) * self.facing > 365;
}

// The neutral jump slash can lift an airborne opponent. Follow their actual
// hit reaction through landing, since the same slash also staggers near a floor.
export function createSwordSparringAirCatch(profession, criticalDiveAvailability) {
  const pickup=profession==='GM'?createGmFrozenPickup():null;
  let cuts, lastHit, lastCutSerial, frozen, dashContact, upperPickup;
  function reset() { pickup?.reset(); cuts = 0; lastHit = -Infinity; lastCutSerial = null; frozen = dashContact = upperPickup = null; }
  reset();

  function keys(self, foe, events, map, frame, previous, exchange) {
    const pickupKeys=pickup?.keys(self,foe,events,map,frame,previous,exchange);
    if (pickupKeys!=null) return pickupKeys;
    const brakeAt = profession === 'LK' && !frozen ? verticalPickup(self,foe,map,exchange) : null;
    if (exchange && !brakeAt && !frozen?.brakeAt || self.hp <= 0 || foe.hp <= 0 || self.skillId != null || foe.invincible ||
        foe.superArmor || foe.forceInvincible > 0 || self.buffControls?.inputBlock ||
        self.state.startsWith('RSI_DAMAGE_') || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        /STANDUP|DAMAGE_DOWN_|AIR_DOWN_(LANDING|INVINCIBLE)/.test(foe.state) ||
        !frozen && /DAMAGE_AIR_(DOWN|FLY)/.test(foe.state)) {
      reset();
      return null;
    }
    if (upperPickup?.awaitingInput) {
      if (previous.includes('DOWN')) upperPickup = null;
      else upperPickup.awaitingInput = false;
    }
    if (upperPickup && !self.grounded && self.stateSerial !== upperPickup.serial) upperPickup = null;
    for (const e of events) {
      if (e.type !== 'hit' || e.actorId !== self.id || e.targetId !== foe.id || e.amount <= 0 ||
          e.guarded || e.countered || e.origin?.kind !== 'character' || e.origin.skillId != null) continue;
      if (e.origin.state === airSlash && self.state === airSlash && self.stateSerial !== lastCutSerial) {
        cuts++;
        lastHit = frame;
        lastCutSerial = self.stateSerial;
        if (upperPickup?.serial === self.stateSerial) upperPickup.confirmed = true;
      } else if (frozen && e.origin.state === airHeavy && /^RSI_DAMAGE_AIR_(DOWN|FLY)/.test(foe.state)) {
        frozen.stage = 'pickup';
      } else if (e.origin.state === groundJab) reset();
    }
    const staggered = standingHit.test(foe.state);
    if (cuts && (frame - lastHit > 85 || !staggered && foe.state !== 'RSI_DAMAGE_AIR_SMALL')) reset();
    const worldX = foe.x - self.x, worldZ = foe.z - self.z, dy = foe.y - self.y;
    if (profession === 'GM' && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        gmCatchesDiagonalLedge(self,foe,map,worldX,dy,worldZ)) return previous.includes('Z') ? [] : ['Z'];
    const diagonal = profession === 'LK' ? diagonalAirSeparation(self,foe,map,worldX,worldZ) : null;
    const dx = diagonal?.along ?? worldX;
    const depth = diagonal?.depth ?? Math.abs(worldZ);
    const sign = Math.sign(dx) || self.facing;
    const toward = sign > 0 ? 'RIGHT' : 'LEFT';
    const facing = self.facing === sign;
    const headOnDashJumps = self.state === 'RSI_DASH_JUMP' &&
        foe.state === 'RSI_DASH_JUMP' && facing && foe.facing === -sign &&
        self.vx*sign > 400 && foe.vx*sign < -400;
    const opposingDashJumps = profession === 'GM' && headOnDashJumps;
    const range = opposingDashJumps ? 455 : frozen ? 420 : 235;
    if (Math.abs(dx) > range || depth > 65) { reset(); return null; }
    if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return null;

    // Pushboxes can hold both fighters in place while their dash velocities
    // still point through each other. Use the observed positions once a full
    // input sample confirms body contact on the same lane.
    const touching = headOnDashJumps && !self.grounded && !foe.grounded &&
        self.lastTouchLineId != null && self.lastTouchLineId === foe.lastTouchLineId &&
        Math.abs(dx) <= 95 && Math.abs(dy) <= 95 && depth <= 30 &&
        foe.hitStop <= 0 && foe.worldStop <= 0;
    const stoppedAtContact = touching && dashContact?.frame === frame - 1 &&
        Math.abs(self.x - dashContact.selfX) < 1 && Math.abs(foe.x - dashContact.foeX) < 1;
    dashContact = touching ? {frame,selfX:self.x,foeX:foe.x} : null;

    // The last record is the native stop that actually controls this target.
    // An ordinary hit, including one inside a screen stop, can replace it.
    const stop = foe.sourceStopQueues?.world?.at(-1);
    const ownedStop = stop?.sourceId === self.id ? Math.min(foe.worldStop, stop.remaining) : 0;
    // A spring launch keeps its velocity during a screen stop. When the
    // frozen slash straddles the lip, meet it from above and land the jab
    // on the upper deck. Projecting the launch speed would skip this cut.
    if (profession==='GM' && ownedStop>=10/60 && !self.grounded && self.state==='RSI_JUMP_UP' &&
        self.vy>=250 && self.vy<=620 && !self.buffControls?.attackBlock && !self.canNotAttackTime &&
        !previous.includes('Z') && foe.professionId==='RF' && foe.state===airSlash &&
        !foe.grounded && foe.skillId==null && foe.vy>2400 && foe.vx*sign< -900 &&
        facing && foe.facing===-sign && depth<=25 && dx*sign>=55 && dx*sign<=85 &&
        dy<=-105 && dy>=-145) {
      const shelf=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
      const pad=map?.lines?.find(l=>l.lineId===foe.lastTouchLineId);
      if (normalFloor(shelf) && pad && [4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(pad)) &&
          Math.abs(shelf.start[1]-shelf.end[1])<=6 && Math.abs(shelf.start[2]-shelf.end[2])<=25 &&
          shelf.start[1]-foe.y>=25 && shelf.start[1]-foe.y<=41) {
        const lip=sign>0?shelf.end[0]:shelf.start[0];
        if ((lip-self.x)*sign>=48 && Math.abs(foe.x-lip)<=24) return ['Z'];
      }
    }
    if (brakeAt) {
      frozen = {stage:'jump', start:frame, floor:self.lineId, brakeAt};
      return ['UP'];
    }
    if (!frozen && ownedStop >= .36 && frozenLane(self, foe, map)) {
      // Brake early on a low rising slash. Keep X at the usual height
      // in the swing so the landing jab beats Raven to the floor.
      const brake = profession === 'LK' && foe.professionId === 'RF' && foe.state === airSlash &&
        foe.vy > 0 && dy <= 270 && Math.abs(dx) <= 105 && foe.facing === -self.facing;
      // An incoming knight can touch down on the first active jab frame.
      // Keep the early fast fall but let X meet him later in the stop.
      const delaySpike = profession === 'LK' && foe.professionId === 'LK' &&
        foe.state === 'RSI_JUMP_DOWN' && foe.vy < 0 && foe.vx * sign < 0 &&
        foe.facing === -sign && ownedStop >= 26/60 && self.awakening?.remaining > 0;
      frozen = {stage: 'jump', start: frame, floor: self.lineId, brake, delaySpike};
      return ['UP'];
    }
    if (frozen) {
      const recovery = /^RSI_DAMAGE_AIR_(?:DOWN$|FLY_)/.test(foe.state);
      if (frame - frozen.start > 75 || self.grounded && self.lineId !== frozen.floor ||
          foe.grounded || frozen.stage === 'pickup' && !recovery) frozen = null;
      else if (frozen.stage === 'pickup' || self.state === airHeavy) {
        if (!self.grounded) return !frozen.brakeAt && Math.abs(dx) > 100 ? ['DOWN', toward] : ['DOWN'];
        if (!facing || !frozen.brakeAt && Math.abs(dx) > 170) return [toward];
        if (foe.vy >= 0 || dy > 245 || self.state === groundJab) return [];
        return previous.includes('Z') ? [] : ['Z'];
      } else if (ownedStop < .17 || !facing || Math.abs(dx) > 160) frozen = null;
      else if (self.grounded) return ['UP'];
      else if (frozen.brakeAt) {
        const age = frame - frozen.start;
        if (age >= 12) return ['DOWN','X'];
        if (age < frozen.brakeAt && Math.abs(dx) > 120) return [toward];
        return age >= frozen.brakeAt ? ['DOWN'] : [];
      } else if (self.state === 'RSI_JUMP_UP' && frame - frozen.start >= (frozen.brake ? 1 : 4)) {
        if (frozen.brake && frame - frozen.start < 4) return ['DOWN'];
        if (frozen.stage === 'jump') { frozen.stage = 'cut'; return ['DOWN']; }
        if (frozen.delaySpike && frame - frozen.start < 7 && ownedStop >= .2) return ['DOWN'];
        return ['DOWN', 'X'];
      } else return [];
    }

    if (!self.grounded && self.state === airSlash) {
      // Start the descent during the swing. Waiting for the damage event can
      // put the first landing behind the defender's escape input.
      const drive = Math.abs(dx) > 95 && facing ? [toward] : [];
      // When intercepting a fall from a higher shelf, retain the first sample
      // of ascent. Resume fast fall for the rest of this slash.
      if (profession === 'GM' && self.animationTime === 0 && previous.includes('Z')) {
        const lane = gmUpperSlashLanding(self,foe,map,dx,dy,depth);
        if (lane) {
          upperPickup = { ...lane, serial:self.stateSerial, confirmed:false, awaitingInput:true };
          return drive;
        }
      }
      // A frozen Raven cannot keep rising. Finish the fast fall through
      // contact so the jab reaches his front before the core can guard.
      const beatGuard = ownedStop > 0 && previous.includes('DOWN') && dy < 80 &&
          facing && foe.facing === -sign && foe.core?.level > 0 && foe.awakening?.remaining > 0;
      if (profession === 'LK' && lastCutSerial !== self.stateSerial && dy > 5 &&
          foe.vy >= self.vy && self.animationTime < .15 && !beatGuard) return drive;
      return ['DOWN', ...drive];
    }

    if (upperPickup && (self.grounded || self.state !== airSlash)) {
      const { confirmed, lowerId, upper } = upperPickup;
      upperPickup = null;
      const minX = Math.min(upper.start[0],upper.end[0]);
      const maxX = Math.max(upper.start[0],upper.end[0]);
      // The screen stop can hold the rising victim before its first actionable
      // landing sample. Spend from a nearly full bar on a low-health target.
      if (confirmed && self.state === 'RSI_JUMP_LANDING' && self.grounded && self.lineId === upper.lineId &&
          !foe.grounded && foe.state === 'RSI_DAMAGE_AIR_SMALL' && foe.lastTouchLineId === lowerId &&
          foe.skillId == null && foe.x >= minX && foe.x <= maxX && foe.vy >= 250 && foe.vy <= 550 &&
          !foe.buffs?.some(buff=>buff.templateId === 238 || buff.templateId === 247) &&
          facing && Math.abs(dx) >= 60 && Math.abs(dx) <= 95 && dy >= -50 && dy <= -25 && depth <= 25 &&
          self.mp >= self.mpMax*.9 && foe.hp <= foe.hpMax*.2) {
        const dive = criticalDiveAvailability?.(self);
        if (dive?.available && dive.mode === 'cast' && dive.skillId === 28036 && dive.mpCost === 70 &&
            !previous.includes(dive.key) && self.mp-dive.mpCost >= self.mpMax*.6) return [dive.key];
      }
    }

    if (profession === 'LK' && cuts && self.grounded && staggered && foe.grounded &&
        foe.lineId !== self.lineId && dy > 145) {
      const target = map?.lines?.find(line=>line.lineId===foe.lineId);
      if (dy <= 275 && Math.abs(dx) <= 145 && Math.abs(foe.z-self.z) <= 45 &&
          [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(target)) &&
          Math.min(Math.abs(foe.x-target.start[0]),Math.abs(foe.x-target.end[0])) >= 25) {
        if (self.canNotJumpTime > 0 || !groundStates.has(self.state) || self.state === 'RSI_JUMP_LANDING' || previous.includes('UP')) return [];
        const low = Math.min(target.start[0],target.end[0]);
        const high = Math.max(target.start[0],target.end[0]);
        if (!facing || self.x < low+12 || self.x > high-12) return [toward];
        return ['UP'];
      }
      reset();
      return null;
    }

    if (cuts && self.grounded) {
      if (self.state === groundJab) return null;
      if (!facing || Math.abs(dx) > 145) return [toward];
      // The first fast fall briefly locks only jumping. A high victim leaves
      // time for a second jump slash. A low one needs the standing jab now.
      const jabTime = (profession === 'LK' ? 7 : 6) / 60;
      const atJab = dy + foe.vy * jabTime - 2000 * jabTime * jabTime;
      // If the victim will fall into jab range on the next sample,
      // don't lift them onto a higher shelf with a second jump cut.
      if (profession==='LK' && foe.professionId==='RF' && self.state==='RSI_JUMP_LANDING' &&
          !foe.grounded && !staggered && cuts===1 && self.lineId!=null &&
          foe.lastTouchLineId===self.lineId && Math.abs(dx)<50 && depth<25 &&
          Math.abs(foe.vx)<20 && foe.vy< -890 && atJab>125 &&
          dy+foe.vy*(jabTime+1/60)-2000*(jabTime+1/60)**2<=125) return [];
      if (!foe.grounded && !staggered && cuts === 1 && atJab > 125) return ['UP'];
      // A falling Grand Master can pass over LK's standing jab near
      // the top of the hit reaction. On a diagonal the blade also
      // has less reach in depth. Let the target descend into the swing.
      if (profession==='LK' && foe.professionId==='GM' && !foe.grounded && !staggered &&
          (foe.vy> -350 || depth>35) && atJab>60) return [];
      if (staggered || atJab < 135) return previous.includes('Z') ? [] : ['Z'];
      return [];
    }

    if (!self.grounded && jumpStates.has(self.state) && !isClimbingToOpponent(self,foe)) {
      // Two oncoming dash jumps close several hundred units during GM's slash.
      const t = (opposingDashJumps ? 6 : profession === 'LK' ? 5 : 4) / 60;
      const y = dy + ((foe.grounded ? 0 : foe.vy) - self.vy) * t;
      const relativeSpeed = (foe.vx - self.vx) * (diagonal?.horizontalLength ?? 1);
      const x = stoppedAtContact ? Math.abs(dx) : (dx + relativeSpeed * t) * self.facing;
      if (!facing) return Math.abs(dy) <= 170 ? [toward] : null;
      // A rising jump slash can meet a descending dash jump before the
      // five-frame projection. Near body contact, the projected crossover
      // is false. Take the first dash slash while the target is in front.
      if (profession==='LK' && self.state==='RSI_DASH_JUMP' && foe.state==='RSI_JUMP_COMBO_Z' &&
          !foe.grounded && foe.facing===-sign && foe.animationTime<=1/60 &&
          self.lastTouchLineId!=null && self.lastTouchLineId===foe.lastTouchLineId && depth<=30 &&
          self.vy< -500 && foe.vy>800 && self.vx*sign>0 && foe.vx*sign<0 &&
          x< -36 && dx*sign>=10 && dx*sign<=70 && dy<0 && dy+(foe.vy-self.vy)/60>=-125 &&
          Math.abs(dy+(foe.vy-self.vy)*3/60)<=85 && !previous.includes('Z')) return ['Z'];
      if (x >= -36 && x <= 156 && y >= -100 && y <= 95) {
        return previous.includes('Z') ? [] : ['Z'];
      }
      // A falling jumper can retain full speed throughout a screen stop.
      // Keep the working slash timing above. If the apparent drift would
      // take the target out of range, check how much of startup is mobile.
      if (profession==='LK' && self.state==='RSI_JUMP_UP' && self.vy>0 &&
          ownedStop>0 && !foe.grounded && foe.vy<0 && foe.vx*sign>0 && !previous.includes('Z')) {
        const travel=Math.max(0,t-ownedStop);
        const offset=dx+(foe.vx*travel-self.vx*t)*(diagonal?.horizontalLength ?? 1);
        const rise=dy+foe.vy*travel-self.vy*t;
        if (offset*sign>=-36 && offset*sign<=156 && rise>=-100 && rise<=95) {
          // Brake before the cut when time permits. The landing jab must
          // beat the first actionable frame on a short shelf.
          if (ownedStop>=t+1/60 && !previous.includes('DOWN')) return ['DOWN'];
          return ['DOWN','Z'];
        }
      }
      if (cuts && foe.state === 'RSI_DAMAGE_AIR_SMALL') return Math.abs(dx) > 95 ? [toward] : [];
    }
    return null;
  }
  return {keys, reset};
}
