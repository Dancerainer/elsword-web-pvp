// Two visits to the same matchup in one tab use the same seed and opposite spawns.
export function prepareSparringStart({map, player, opponent, build}, storage, randomSeed) {
  const key = ['sparring-start-v1', build, map, player, opponent].join('/');
  let previous;
  try { previous = JSON.parse(storage?.getItem(key) ?? 'null'); } catch {}
  const second = Number.isInteger(previous?.seed) && previous.seed >= 0 && previous.seed <= 0xffffffff;
  const seed = second ? previous.seed : randomSeed();
  return {
    seed, playerTeam:second ? 1 : 0,
    admit() {
      try {
        if (second) storage?.removeItem(key);
        else storage?.setItem(key, JSON.stringify({seed}));
      } catch {}
    },
  };
}
