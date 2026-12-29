import {normalFloor} from './sparring-lane-navigation.mjs';

const airSlash = 'RSI_DASH_JUMP_COMBO_Z';
const airFinish = 'ESSI_ESK_DASH_JUMP_ZZZ';
const jumpSlash = 'RSI_JUMP_COMBO_Z';
const weaponCrash = 24204;
const megaDrill = 24203;
const rollId = 21217;
const readyStances = new Set(['RSI_WAIT','RSI_WALK']);

function hasRollRoom(self,map,direction) {
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
      Math.abs(floor.end[2]-floor.start[2]) <= 25 &&
      (Math.max(floor.start[0]*direction,floor.end[0]*direction)-self.x*direction) >= 260;
}

export function createLkRavenLandingRoll() {
  let opener, airConfirm, window, jumpConfirm, drillRead;

  function reset() {
    opener = airConfirm = jumpConfirm = -Infinity;
    window = drillRead = null;
  }
  reset();

  function drillKeys(self,opponent,events,map,frame,advantage,roll) {
    if (opponent.professionId !== 'RF') return null;
    if (events.some(hit=>hit.type === 'hit' && hit.actorId === self.id && hit.targetId === opponent.id &&
        !hit.guarded && !hit.countered && hit.amount > 0 && hit.origin?.kind === 'character' &&
        hit.origin.state === jumpSlash)) jumpConfirm = frame;

    const dx = opponent.x-self.x, dy = opponent.y-self.y, direction = Math.sign(dx);
    const sameLane = self.grounded && self.lineId != null &&
        self.lineId === (opponent.lineId ?? opponent.lastTouchLineId) &&
        Math.abs(self.z-opponent.z) <= 30;
    if (!sameLane || advantage || self.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
        self.facing !== direction || opponent.facing !== -direction || Math.abs(dx) < 45 || Math.abs(dx) > 110 ||
        self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock) {
      drillRead = null;
      return null;
    }

    const falling = !opponent.grounded && opponent.state === 'RSI_DAMAGE_AIR_SMALL' &&
        opponent.vy <= -480 && Math.abs(opponent.vx) <= 150 && dy > 0 && dy <= 94;
    if (!drillRead && self.state === jumpSlash && frame-jumpConfirm <= 28 && falling &&
        opponent.mp >= 50 && opponent.loadout?.some(entry=>entry?.skillId === megaDrill) &&
        !(opponent.cooldowns?.[megaDrill] > 0) &&
        self.mp >= (self.hp <= self.hpMax*.32 ? self.manaBreak.minimumCharge : 0)+15 &&
        self.loadout?.some(entry=>entry?.skillId === rollId) && !(self.cooldowns?.[rollId] > 0) &&
        hasRollRoom(self,map,direction)) drillRead = {frame,direction,floor:self.lineId};
    if (!drillRead) return null;
    if (frame-drillRead.frame <= 8 && drillRead.floor === self.lineId && drillRead.direction === direction &&
        (self.state === jumpSlash || self.state === 'RSI_JUMP_LANDING' || readyStances.has(self.state))) {
      // The defender can cast on the first landing sample before a buffered
      // jab connects. Let the Drill start, then Roll through its attack.
      if (opponent.grounded && opponent.skillId === megaDrill && opponent.animationTime <= .05) {
        if (opponent.animationTime < 1/60) return [];
        const dodge = roll();
        if (dodge) {
          drillRead = null;
          return dodge;
        }
      }
      if (falling || opponent.grounded && opponent.state === 'RSI_JUMP_LANDING' &&
          opponent.animationTime <= 1/30) return [];
    }
    drillRead = null;
    return null;
  }

  function keys(self,opponent,events,map,frame,advantage,roll) {
    if (opponent.professionId !== 'RF') return null;
    for (const hit of events) {
      if (hit.type !== 'hit' || hit.actorId !== self.id || hit.targetId !== opponent.id ||
          hit.guarded || hit.countered || !(hit.amount > 0) || hit.origin?.kind !== 'character') continue;
      if (hit.origin.state === airSlash) opener = frame;
      if (hit.origin.state === airFinish && frame-opener <= 55) airConfirm = frame;
    }

    const dx = opponent.x-self.x, dy = opponent.y-self.y, direction = Math.sign(dx);
    const close = Math.abs(dx) >= 45 && Math.abs(dx) <= 110 && Math.abs(self.z-opponent.z) <= 30;
    const sameLane = self.grounded && self.lineId != null &&
        self.lineId === (opponent.lineId ?? opponent.lastTouchLineId) && close;
    if (!sameLane || advantage || self.superArmor || opponent.superArmor ||
        opponent.invincible || opponent.forceInvincible > 0 ||
        self.inputLock > 0 || self.buffControls?.inputBlock) {
      window = null;
      return null;
    }

    const falling = !opponent.grounded && opponent.state === 'RSI_DAMAGE_AIR_SMALL' &&
        opponent.vy < -950 && Math.abs(opponent.vx) <= 250;
    if (self.state === airFinish+'_LANDING' && falling && frame-airConfirm <= 44) {
      window = {frame, floor:self.lineId, direction, waiting:0};
      return null;
    }
    if (!window) return null;
    if (!readyStances.has(self.state) || self.hitStop > 0 || self.worldStop > 0 ||
        self.lineId !== window.floor || direction !== window.direction || frame-window.frame > 6) {
      window = null;
      return null;
    }
    if (self.facing !== direction && !window.waiting) return null;
    if (self.facing !== direction) {
      window = null;
      return null;
    }

    const dodge = hasRollRoom(self,map,direction) ? roll() : null;
    if (dodge === null) {
      window = null;
      return null;
    }
    // The landing turn gives LK time to roll before a close jab or Weapon Crash.
    const earlyCrash = opponent.skillId === weaponCrash && opponent.animationTime <= 1/30;
    if (opponent.grounded && Math.abs(dy) <= 18 && opponent.facing === -direction &&
        (readyStances.has(opponent.state) || earlyCrash)) {
      window = null;
      return dodge;
    }
    const imminentLanding = falling && dy >= 0 && dy <= -opponent.vy*3/60 + 9;
    if (window.waiting < 3 && (imminentLanding || opponent.grounded && opponent.state === 'RSI_JUMP_LANDING')) {
      window.waiting++;
      return [];
    }
    window = null;
    return null;
  }

  return {reset,keys,drillKeys};
}
