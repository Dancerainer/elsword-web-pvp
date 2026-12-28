import {PROFESSION_PROFILES} from '../../packages/professions/profiles.mjs';
import {installCommonBuffs} from '../../packages/combat-core/buffs.mjs';
import {installAddMoonlightSource} from '../../packages/combat-core/add-moonlight-source-v45.mjs';

// The game gives each view a read-only built-in profession profile. The
// installers check existing declarations and add entries to these five maps.
// Keep the maps private to this boot, including on retries and class changes.
// An injected or edited copy keeps the original deep-copy isolation.
export function createBootEffectProfile(id, profile, commonBuffs) {
  const local = Object.hasOwn(PROFESSION_PROFILES, id) && profile === PROFESSION_PROFILES[id]
    ? {...profile, buffTemplates:{...profile.buffTemplates}, buffFactors:{...profile.buffFactors},
      effectSets:{...profile.effectSets}, damageEffects:{...profile.damageEffects},
      effectTemplates:{...profile.effectTemplates}}
    : structuredClone(profile);
  return installAddMoonlightSource(installCommonBuffs(local, commonBuffs));
}
