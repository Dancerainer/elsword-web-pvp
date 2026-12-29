import {lineType} from './map-mechanics.mjs';

const dashBlade = 'RSI_DASH_COMBO_Z';
const rush = 'RSI_OVER_TAKER_DASH_COMBO_ZX';
const rushEffect = 'Damage_Effect_Raven_ROT_Dash_ZX';
const pickupBlade = 'RSI_COMBO_Z';
const pickupEffect = 'DamageEffect_RF_COMBO_Z';
const flying = /^RSI_DAMAGE_AIR_FLY_(FRONT|BACK)$/;
const recovering = /^(RSI_DAMAGE_(DOWN_|STANDUP_|AIR_DOWN_(LANDING|INVINCIBLE))|RSI_STANDUP_ATTACK)/;

function protectedTarget(actor) {
  return actor.hp <= 0 || actor.invincible || actor.forceInvincible > 0 || actor.superArmor ||
    actor.knockdown?.activated || actor.manaBreak?.pendingDown || recovering.test(actor.state);
}

function floorWall(self, opponent, map, gap) {
  const wall = (self.facing > 0 ? map?.bounds?.max : map?.bounds?.min)?.[0];
  // A stationary target can be carried farther when the blade starts
  // at reach. Keep the short wall check for a moving or escaping target.
  const carry = gap >= 350 && gap <= 445 && opponent.state === 'RSI_WAIT' &&
    Math.abs(opponent.vx) < 1 && opponent.mp < 14 && opponent.wayOfSword?.state !== -2 &&
    Math.abs(opponent.y - self.y) < 8 && Math.abs(opponent.z - self.z) < 20;
  if (!Number.isFinite(wall) || Math.abs(wall - opponent.x) > (carry ? 300 : 185)) return null;
  const floor = map.lines?.find(line => line.lineId === self.lineId);
  const enabled = floor?.nativeFields?.ENABLE ?? floor?.ENABLE;
  if (![0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) ||
      [false, 0, 'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled)) return null;
  const edge = (floor.end[0] - floor.start[0]) * self.facing > 0 ? floor.end : floor.start;
  return Math.abs(wall - edge[0]) <= 24 && Math.abs(edge[1] - self.y) <= 48 &&
    Math.abs(edge[2] - self.z) <= 55 ? wall : null;
}

// Drive Raven's native dash branch with ordinary key edges. A wall pickup is
// available only after the rush's own effect produces an actual launch.
export function createRfArmoredDash() {
  let route = null;

  function reset() {
    route = null;
    return null;
  }

  function keys(self, opponent, events, map, previous) {
    if (self.hp <= 0 || self.buffControls?.inputBlock || self.state.startsWith('RSI_DAMAGE_') ||
        protectedTarget(opponent)) return reset();
    const paused = self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0;
    const dx = (opponent.x - self.x) * self.facing;
    const dy = opponent.y - self.y;
    const dz = Math.abs(opponent.z - self.z);
    const forward = self.facing > 0 ? 'RIGHT' : 'LEFT';

    if (!route) {
      if (paused || self.state !== 'RSI_DASH' || !self.grounded || !opponent.grounded ||
          self.lineId == null || self.lineId !== opponent.lineId || Math.abs(dy) > 48 || dz > 45 ||
          dx < 125 || dx > 465 || opponent.skillId != null || previous.includes('Z')) return null;
      const wall = floorWall(self, opponent, map, dx);
      if (wall === null) return null;
      route = {phase: 'blade', wall, line: self.lineId, facing: self.facing, effect: null, launched: false};
      return [forward, 'Z'];
    }

    const ownHit = event => event.type === 'hit' && event.actorId === self.id && event.targetId === opponent.id &&
      event.amount > 0 && !event.guarded && !event.countered;
    function effectHit(name) {
      const effect = events.find(event => event.type === 'effectStarted' && event.actorId === self.id &&
        event.name === name && event.ownerStateSerial === self.stateSerial);
      if (effect) route.effect = effect.effectId;
      return route.effect != null && events.some(event => ownHit(event) && event.origin?.kind === 'effect' &&
        event.origin.id === route.effect);
    }
    if (route.phase === 'pickup') {
      if (self.state !== pickupBlade || effectHit(pickupEffect)) return reset();
      return [];
    }

    if (self.state === dashBlade) {
      if (route.phase === 'buffered') return [];
      if (self.animationTime > .50 || dx < -35 || dx > 490 || Math.abs(dy) > 105 || dz > 80) return reset();
      if (paused || self.animationTime < .05 || previous.includes('X')) return [forward];
      route.phase = 'buffered';
      return [forward, 'X'];
    }

    if (self.state === rush) {
      route.phase = 'rush';
      if (effectHit(rushEffect) && flying.test(opponent.state)) route.launched = true;
      return [];
    }

    if (route.phase !== 'rush' || !route.launched || self.state !== 'RSI_WAIT' || !self.grounded ||
        self.facing !== route.facing || self.lineId !== route.line || opponent.lastTouchLineId !== route.line ||
        opponent.grounded || !flying.test(opponent.state) || Math.abs(opponent.x - route.wall) > 40 ||
        dx < -22 || dx > 235 || dy < 75 || dz > 55) return reset();
    const mana = opponent.manaBreak;
    if (mana?.charge >= mana?.minimumCharge && opponent.mp >= mana.minimumCharge &&
        !mana.noDetonation && !opponent.buffControls?.manaBreakBlock) return reset();
    if (paused || opponent.vy >= 0 || dy >= 230 || previous.includes('Z')) return [];
    route.phase = 'pickup';
    route.effect = null;
    return [forward, 'Z'];
  }

  return {keys, reset};
}
