import {createSimulation} from '../../packages/combat-core/index.mjs';
import {PROFESSION_PROFILES} from '../../packages/professions/profiles.mjs';

const dictionaries = ['states', 'effectSets', 'damageEffects', 'buffTemplates', 'buffFactors'];

// Private Web factories only. Run the ordinary installers, room identity
// checks and optional restore first. Keep each dictionary, installed additions
// and the complete profile registry for remote validation and reflection.
// Leave entire effect templates private, including arrays held by effects.
export function createWebOnlineSimulation(options, snapshot) {
  const sim = createSimulation(options);
  if (snapshot !== undefined) sim.restore(snapshot);
  if (options.preset?.onlineMatch !== true || options.roomRules != null || options.profiles !== PROFESSION_PROFILES ||
      options.profile !== PROFESSION_PROFILES[sim.defaultProfession]) return sim;
  const active = new Set([sim.defaultProfession]);
  for (const actor of sim.state.actors) active.add(actor.professionId);
  for (const effect of sim.state.effects) active.add(effect?.sourceProfessionId);
  for (const [id, stock] of Object.entries(PROFESSION_PROFILES)) {
    if (active.has(id) || sim.state.profileId === stock.profileId) continue;
    const copy = sim.profiles[id];
    if (copy?.profileId !== stock.profileId) continue;
    for (const group of dictionaries) {
      const local = copy[group];
      if (!local) continue;
      // The installers only append absent names. The stock rows remain read-only.
      const rows = stock[group];
      for (const name of Object.keys(rows ?? {})) local[name] = rows[name];
    }
  }
  return sim;
}
