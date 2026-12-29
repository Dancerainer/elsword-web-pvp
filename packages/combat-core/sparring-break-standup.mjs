import {gmWakeupBend} from './gm-sparring-wakeup-bend.mjs';
import {lineMotionBasis, lineType} from './map-mechanics.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {joinedFloor} from './sparring-lane-navigation.mjs';

const key = sign => sign > 0 ? 'RIGHT' : 'LEFT';
function normal(line) {
  const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
  return [0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(lineType(line)) &&
    ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled);
}
// Positions are measured along the deck. A rear catch still threatens after a
// turn; Charged Bolt also reaches both sides without turning.
const ranges = {RF: [1170, 1090], LK: [1180, 1090], GM: [940, 845]};
const dangerousSkills = new Set([24010, 24032, 21034, 21011, 28036, 28011]);
export const IMPACT_SMASH = 21203;
export const IMPACT_SMASH_REACH = 1100;
export const WEAPON_CRASH = 24204;

export function visiblePaidWeaponCrash(self,opponent) {
  if (opponent.skillId !== WEAPON_CRASH || !self.grounded || !opponent.grounded ||
      self.lineId == null || self.lineId !== opponent.lineId || Math.abs(self.z-opponent.z) >= 55) return false;
  const ahead = (self.x-opponent.x)*opponent.facing;
  return ahead > 0 && ahead <= 560;
}

export function impactSmashReady(opponent) {
  const slot = opponent.loadout?.find(entry => entry?.skillId === IMPACT_SMASH);
  return Boolean(slot && opponent.mp >= (slot.branchId === 'memo-43' ? 35 : 50) &&
    !(opponent.cooldowns?.[IMPACT_SMASH] > .35));
}

export function breakCounterThreat(opponent) {
  const awake = opponent.awakening;
  const canRefresh = opponent.professionId === 'RF' && opponent.passivePolicy?.awakening?.canReawaken;
  if (opponent.state === 'RSI_HYPER_MODE' || awake?.orbs > 0 && (!awake.remaining || canRefresh)) return 'awakening';
  if (dangerousSkills.has(opponent.skillId)) return 'skill';
  const vitality = opponent.wayOfSword?.state === 2;
  const cost = opponent.professionId === 'LK' ? (vitality ? 70 : 100) :
    opponent.professionId === 'GM' ? (vitality ? 56 : 70) : 80;
  if (opponent.professionId === 'LK' && opponent.skillId === IMPACT_SMASH) return 'impact';
  if (opponent.mp >= cost) return 'skill';
  return opponent.professionId === 'LK' && impactSmashReady(opponent) ? 'impact' : 'command';
}

export function verticalEscapeKeys(self, floor, map, opponent) {
  for (const next of map.lines) {
    if (next === floor || !normal(next)) continue;
    const [x,y,z] = next.start, dx = next.end[0]-x;
    if (!dx) continue;
    const t = (self.x-x)/dx;
    if (t <= 0 || t >= 1 || Math.min(t,1-t)*Math.hypot(dx,next.end[2]-z) < 100 ||
        Math.abs(z+(next.end[2]-z)*t-self.z) > 35) continue;
    const rise = y+(next.end[1]-y)*t-self.y;
    if (opponent && Math.abs(self.y+rise-opponent.y) < Math.abs(self.y-opponent.y)+80) continue;
    if (rise >= 140 && rise <= 245) return ['UP'];
    const down = floor.nativeFields?.CAN_DOWN;
    if (rise <= -140 && rise >= -300 && ![false,0,'FALSE'].includes(down?.symbol ?? down?.$symbol ?? down)) return ['DOWN'];
  }
  return null;
}

function shallowWakeupFloor(line, grade) {
  if (!line) return false;
  const width = line.end[0]-line.start[0];
  return width > 0 && Math.abs(line.end[1]-line.start[1]) <= width*grade &&
    Math.abs(line.end[2]-line.start[2]) <= 35;
}

function *walkableWakeupLinks(map, floor, toward, depth, grade) {
  let link = joinedFloor(map,floor,toward);
  while (shallowWakeupFloor(link,grade) && [link.start,link.end].every(end=>Math.abs(end[2]-depth)<=35)) {
    yield link;
    link = joinedFloor(map,link,toward);
  }
}

function joinedWakeupSlope(self, opponent, map, floor, targetFloor, grade) {
  if (!floor || !normal(floor) || !opponent.grounded || Math.abs(self.z-opponent.z) > 35 ||
      !shallowWakeupFloor(floor,grade)) return null;
  const toward = Math.sign(opponent.x-self.x) || self.facing;
  const isSloped = line => Math.abs(line.end[1]-line.start[1]) > 8;
  let hasSlope = isSloped(floor);
  if (floor.lineId !== targetFloor) {
    let foundTarget = false;
    for (const line of walkableWakeupLinks(map, floor, toward, self.z,grade)) {
      hasSlope ||= isSloped(line);
      if (line.lineId === targetFloor) { foundTarget = true; break; }
    }
    if (!foundTarget) return null;
  }
  let rear;
  for (const line of walkableWakeupLinks(map, floor, -toward, self.z,grade)) {
    rear = line;
    hasSlope ||= isSloped(line);
  }
  if (!hasSlope || floor.lineId === targetFloor && !rear) return null;
  return {toward,rear};
}

// The controller owns the public Mana Break and its short counterattack window.
export function breakWakeupKeys(self, opponent, map, groundFire = false, canDashDrop = false) {
  const threat = groundFire ? 'skill' : breakCounterThreat(opponent), funded = threat !== 'command';
  // An airborne break can leave its owner above this same deck well before
  // landing. Begin positioning there immediately; keep an actual other deck.
  const targetFloor = opponent.grounded ? opponent.lineId : opponent.lastTouchLineId;
  const floor = self.grounded && self.lineId != null ? map?.lines?.find(line=>line.lineId===self.lineId) : null;
  // Iron Body can end during the rise and does not stop damage from a
  // funded screen stop. Use the continuous grade allowed by LK's downhill
  // run, but only for a Raven who can actually cast at the end of the roll.
  const ravenCast = self.professionId==='LK' && opponent.professionId==='RF' &&
    opponent.loadout?.some(slot=>{
      const id=slot?.skillId;
      if (id==null || opponent.cooldowns?.[id]>.35) return false;
      if (id===WEAPON_CRASH) return threat==='awakening' && opponent.mp>=30;
      return (id===24010 || id===24032) && opponent.mp>=80;
    });
  const lowMeterRaven = self.professionId==='LK' && opponent.professionId==='RF' &&
    (opponent.state==='RSI_DAMAGE_DOWN_BACK' || opponent.state==='RSI_DAMAGE_DOWN_FRONT' && opponent.mp>=30) &&
    opponent.mp<80 && !opponent.awakening?.orbs;
  // A paid mirror can span several short links at the foot of a ramp.
  // Count the full retreat lane only through reciprocal, continuous links.
  // A funded GM can roll between a ramp and its landing in either direction.
  // Keep space along the connected incline without widening the awakening route.
  const mirror=self.professionId===opponent.professionId &&
    (['RF','LK'].includes(self.professionId) || self.professionId==='GM' && threat==='skill');
  const bend=gmWakeupBend(self,opponent,map,floor);
  const slope = bend ?? (self.superArmor && !ravenCast && !lowMeterRaven ? null :
    joinedWakeupSlope(self,opponent,map,floor,targetFloor,ravenCast || mirror ||
      self.professionId==='RF' && opponent.professionId==='GM' && threat==='awakening' ? .4 : .35));
  if (!self.grounded || self.lineId == null || self.lineId !== targetFloor && !slope) {
    const belowReadyImpact = threat === 'impact' && opponent.skillId == null && opponent.grounded &&
      (self.grounded || self.vy <= 0 && opponent.y-self.y >= 90);
    if (belowReadyImpact) {
      const ownId = self.grounded ? self.lineId : self.lastTouchLineId;
      const ownFloor = map?.lines?.find(line=>line.lineId===ownId);
      const footHeight = self.grounded ? self.y : self.landPosition?.[1];
      // A fighter descending onto a separate lower deck can keep steering.
      // Leave the usual retreat in charge once the decks line up or LK casts.
      if (ownFloor && normal(ownFloor) && ownId !== targetFloor && opponent.y-footHeight >= 250) return null;
    }
    return funded && (!self.grounded || Math.abs(self.y-opponent.y) >= 100 || Math.abs(self.z-opponent.z) >= 90) ? [] : null;
  }
  if (!floor || !normal(floor)) return null;
  const {direction: [x,y,z]} = lineMotionBasis(self,map);
  const project = (px,py,pz) => px*x + py*y + pz*z;
  const offset = project(opponent.x-self.x,opponent.y-self.y,opponent.z-self.z);
  const toward = slope?.toward ?? (Math.sign(offset) || self.facing);
  const gap = bend?.gap ?? (slope ? Math.abs(opponent.x-self.x) : Math.abs(offset));
  const at = project(self.x-floor.start[0],self.y-floor.start[1],self.z-floor.start[2]);
  const length = Math.hypot(...floor.end.map((v,i) => v-floor.start[i]));
  const room = bend?.room ?? (sign => {
    if (slope?.rear && sign === -toward) {
      const edge = sign > 0 ? slope.rear.end : slope.rear.start;
      return (edge[0]-self.x)*sign;
    }
    return sign > 0 ? length-at : at;
  });
  // A protected roll can turn before casting. Continue outward when the
  // actual swing appears on this deck without widening the pre-cast chase.
  if (threat === 'command' && visiblePaidWeaponCrash(self,opponent) && room(-toward) >= 125)
    return [key(-toward)];
  const front = opponent.facing === -toward;
  const reach = ranges[opponent.professionId] ?? [1100,700];
  const commandRange = opponent.professionId === 'GM' ? 675 : 615;
  const closing = Math.min(155, Math.max(0,-(opponent.vx ?? 0)*toward)*.15);
  // A sword fighter's forward cast must turn before it covers an existing
  // rear position. Preserve that side during awakening. RF has Charged Bolt.
  const rearAwakening = !front && threat === 'awakening' && ['LK','GM'].includes(opponent.professionId);
  // An outward roll at the end of a deck makes little distance. GM can use
  // the joined slope to clear a fast turn into Impact Smash or dash Z.
  const pinnedKnight = rearAwakening && slope && self.professionId === 'GM' &&
    opponent.professionId === 'LK' && impactSmashReady(opponent) &&
    map.lines.some(line=>line.lineId===targetFloor &&
      ((toward>0 ? line.end[0] : line.start[0])-opponent.x)*toward <= 100 &&
      !joinedFloor(map,line,toward));
  const reserve = pinnedKnight || (bend?.pinned && rearAwakening) ? reach[0] : threat === 'impact' ? IMPACT_SMASH_REACH :
    rearAwakening ? 320 : Math.max(reach[front ? 0 : 1], threat === 'awakening' ? 765 : 0);
  const rolling = isStandupRolling(opponent);
  // The native roll is driven by its clip and can close distance with vx=0.
  // Open space early while a funded roll is coming through the same slope.
  const approachingRoll = rolling && (opponent.state.endsWith('_BACK') ? -opponent.facing : opponent.facing) === -toward;
  const rollSpace = slope && funded && approachingRoll ? 240 : 0;
  // On a blocked roll even a low-meter sword can turn back immediately.
  // Leave a short landing margin beyond its forward command range.
  const commandSpace = bend?.pinned ? 780 : front ? commandRange : 440;
  const near = rollSpace + closing + (funded ? reserve : commandSpace);
  let move = 0;
  // Finish an outward dash with room for the opponent's wake-up displacement.
  // An immediate corrective turn can itself be consumed as a dash toward them.
  const runningOut = self.state === 'RSI_DASH' && self.facing === -toward;
  if (gap < near + (runningOut ? 90 : 0)) move = -toward;
  else if (!funded && gap > near+95 && self.lineId === targetFloor) move = toward;
  if (funded && gap < near && room(-toward) < near-gap+120) {
    const transfer = verticalEscapeKeys(self,floor,map);
    if (transfer) {
      // Holding the retreat direction leaves the dash active for the Down edge.
      return canDashDrop && transfer[0] === 'DOWN' && runningOut && room(-toward) >= 110 ?
        [key(-toward),'DOWN'] : transfer;
    }
  }
  if (move && room(move) >= 110) {
    if (self.state === 'RSI_DASH' && self.facing !== move) return [];
    if (move === toward && rolling && gap > near+220) return null;
    if (gap < near-175 && room(move) > 215 && self.state === 'RSI_WALK' && self.facing === move) return [];
    return [key(move)];
  }
  if (self.state === 'RSI_DASH') return [];
  if (self.state === 'RSI_DASH_END') return [key(-self.facing)];
  if (funded && gap < near+65) return [];
  return self.facing !== toward && room(toward) >= 55 ? [key(toward)] : [];
}
