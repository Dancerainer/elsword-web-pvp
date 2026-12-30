// Front-load opening calls, movement and basic impact cues. Voices and
// skill-specific sounds still play through the existing on-demand pool.
export function openingSound(file) {
  return /^audio\/(pvp\/|pose-v25\/|Hit|PunchAttack|Swing|HighJump|Down|Break).*\.(ogg|wav)$/i.test(file)
    || file === 'rf/critical-fx/Critical_Hit.wav';
}