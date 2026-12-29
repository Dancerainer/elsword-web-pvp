import test from 'node:test';
import assert from 'node:assert/strict';
import {assets} from './combat-assets.mjs';
import * as sparringRuntime from '../../packages/combat-core/sparring.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createPvpPractice} from '../../apps/web/pvp-practice.mjs';

const roof = assets.forScene('elder-wally-castle-roof-stage4');

// Reproduce an idle offline player on the upper spawn. An immediate dash
// from the intermediate step can strand the AI below the player indefinitely.
for (const opponentProfession of ['LK', 'GM']) for (const playerTeam of [0, 1]) {
  test(`${opponentProfession} reaches the stationary roof spawn on team ${playerTeam}`, async () => {
    const {map, profiles, presets, commonBuffs, versions} = roof;
    const {native, samplers} = await roof.createRuntime();
    const match = createPvpPractice({
      mode: '1v1', localId: 'offline-player', professionId: 'RF', opponentProfession, playerTeam,
      sparringRuntime, loadout: Array(8).fill(null), map, seed: 2016,
      createSimulation: ({players, seed}) => createSimulation({
        actors: players, seed, map, profiles, presets, commonBuffs, versions, ...samplers,
        profile: profiles.RF, preset: {...presets.RF, onlineMatch: true},
        nativeGeometry: native.geometry, nativeCommands: native.commands, nativeSkills: native.skills,
        nativeSkillValues: native.skillValues, nativeManaBreak: native.manaBreak,
        nativeNasod: native.nasod, nativeCritical: native.critical,
      }),
    });
    const [player, bot] = match.players.map(p => match.simulation.actor(p.id));
    const startHp = player.hp, upper = player.lineId;
    let climbed = false, hit = false;
    // Allow ten seconds of combat in addition to the countdown.
    const limit = Math.ceil((match.state.introDuration + 10) * 60);
    for (let frame = 0; frame < limit && !hit; frame++) {
      const {events} = match.step(1/60, {});
      if (bot.grounded && bot.y < player.y && bot.y > 0) climbed = true;
      hit = events.some(e => e.type === 'hit' && e.actorId === bot.id && e.targetId === player.id && e.amount > 0);
      if (!hit) assert.equal(player.lineId, upper);
    }
    match.stop();
    assert.ok(climbed, 'use the intermediate step');
    assert.ok(hit && player.hp < startHp, 'connect before the player moves');
  });
}
