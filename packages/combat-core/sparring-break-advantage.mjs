import {breakCounterThreat, visiblePaidWeaponCrash} from './sparring-break-standup.mjs';

// Use the visible break and the subsequent payment. A normal knockdown or
// an opponent holding the charge button does not establish a resource lead.
export function createSparringBreakAdvantage() {
  let exchange;
  function reset() { exchange = null; }
  function observe(self, opponent, events, frame) {
    if (exchange && frame >= exchange.until) reset();
    for (const e of events) {
      if (e.actorId === opponent.id && e.type === 'manaBreakTriggered' && e.cost > 0) {
        exchange = {cost:e.cost, paid:0, spent:0, openedAt:null, flames:new Set(), until:frame + 600};
      }
      if (!exchange) continue;
      if (e.actorId === opponent.id && e.type === 'manaBreakConsumed') exchange.paid = exchange.cost;
      if (e.actorId === opponent.id && e.type === 'effectStarted' && e.skillId === 21034 &&
          e.name?.includes('Mortal_Blow') && e.name.endsWith('Fire_Ground')) exchange.flames.add(e.effectId);
      if (e.actorId === opponent.id && e.type === 'effectEnded') exchange.flames.delete(e.effectId);
      if (e.actorId === self.id && e.type === 'skillStarted') exchange.spent += e.mpCost ?? 0;
      if (e.type !== 'hit' || !(e.amount > 0) || e.guarded || e.countered) continue;
      if (e.actorId === opponent.id && e.targetId === self.id) reset();
      else if (exchange.openedAt !== null && e.actorId === self.id && e.targetId === opponent.id && !opponent.superArmor &&
          /^RSI_DAMAGE_(SMALL|BIG|GROGGY|AIR)/.test(opponent.state)) reset();
    }
    if (!exchange) return null;
    const committed = opponent.skillId != null || opponent.state.includes('HYPER_MODE');
    const standingUp = /DAMAGE_(DOWN_|STANDUP_|AIR_DOWN)|STANDUP_(ROLLING|ATTACK)/.test(opponent.state);
    const protectedTarget = !exchange.paid || standingUp ||
      (!committed && (opponent.invincible || opponent.forceInvincible > 0));
    if (!protectedTarget && exchange.openedAt === null) exchange.openedAt = frame;
    // Give a funded wakeup a brief chance to reveal a cast. A visible skill
    // or awakening can threaten after the opponent has already paid its cost.
    const groundFire = exchange.flames.size > 0;
    const cautious = !protectedTarget && (groundFire || ((committed || frame - exchange.openedAt < 24) &&
      !opponent.state.startsWith('RSI_DAMAGE_') &&
      (breakCounterThreat(opponent) !== 'command' || visiblePaidWeaponCrash(self,opponent))));
    return {protected:Boolean(protectedTarget), cautious, groundFire, paid:exchange.paid,
      budget:Math.max(0, Math.min(100, exchange.paid / 2) - exchange.spent)};
  }
  return {observe, reset};
}
