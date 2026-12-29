import {createRfSparringAI, createRfSparringLoadout} from './rf-sparring-ai.mjs';
import {createSwordSparringAI, createSwordSparringLoadout} from './sword-sparring-ai.mjs';
import {SPARRING_PROFESSIONS} from '../professions/catalog.mjs';

export {createSparringInputRecorder} from './sparring-input-replay.mjs';
export const SPARRING_POLICY_VERSION = 'class-sparring-v5.495.1';

function requireSparringProfession(id) {
  if (!SPARRING_PROFESSIONS.includes(id)) throw new RangeError('AI sparring supports LK, RF and GM');
}

export function createSparringAI(id, options) {
  requireSparringProfession(id);
  return id === 'RF' ? createRfSparringAI(options) : createSwordSparringAI(id, options);
}

export function createSparringLoadout(id) {
  requireSparringProfession(id);
  return id === 'RF' ? createRfSparringLoadout() : createSwordSparringLoadout(id);
}
