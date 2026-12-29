import test from 'node:test';
import assert from 'node:assert/strict';
import {PROFESSION_IDS, SPARRING_PROFESSIONS} from '../../packages/professions/catalog.mjs';
import {createSparringAI, createSparringLoadout} from '../../packages/combat-core/sparring.mjs';

// Skill slots from the 5.495 offline preview. Order matters to the controllers.
const slots = {
  LK: [21217,21206,21218,21011,21204,21203,21034,21008],
  RF: [24010,24204,24203,24032,24027,24008,24217,24029],
  GM: [28217,28206,28219,28203,28036,28218,28011,28008],
};

test('only trained classes have a controller and an independent eight-slot loadout', () => {
  assert.deepEqual([...SPARRING_PROFESSIONS].sort(), Object.keys(slots).sort());
  for (const id of PROFESSION_IDS) {
    if (!slots[id]) {
      assert.throws(() => createSparringAI(id, {seed:2016}), RangeError);
      assert.throws(() => createSparringLoadout(id), RangeError);
      continue;
    }
    assert.equal(typeof createSparringAI(id, {seed:2016}).input, 'function');
    const first = createSparringLoadout(id);
    assert.deepEqual(first.map(slot => slot.skillId), slots[id]);
    first[0] = null;
    assert.deepEqual(createSparringLoadout(id).map(slot => slot.skillId), slots[id]);
  }
});
