import {retreatArc} from './sparring-armor-standoff.mjs';
import {bungeeBeyondEdge,highDropBeyondEdge,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling,STANDUP_INPUT_STATES} from './standup-policy.mjs';

// Measure a connected runway along its bend. Adjacent floors may be far
// apart in world depth even though there is no ledge between the fighters.
export function gmWakeupBend(self,foe,map,floor) {
  const pinned=['GM','LK'].includes(foe.professionId) && foe.invincible && foe.skillId==null &&
    (STANDUP_INPUT_STATES.has(foe.state) || isStandupRolling(foe) || foe.state?.startsWith('RSI_DAMAGE_STANDUP_'));
  if (!pinned && !(foe.professionId==='RF' && ['GM','LK'].includes(self.professionId))) return null;
  if (!floor || !self.grounded || !foe.grounded ||
      foe.lineId==null || self.skillId!=null || foe.superArmor || self.buffControls?.dashBlock ||
      self.buffControls?.inputBlock || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      Math.abs(floor.end[2]-floor.start[2])<45 || Math.abs(self.y-foe.y)>170) return null;
  // An arc can include nearby parallel ground within its travel margin.
  // Require both feet on the indicated surfaces before counting a bend.
  const other=surfaceBelow(map,foe.x,foe.y+20,foe.z,10);
  if (surfaceBelow(map,self.x,self.y+20,self.z,10)!==floor || other?.lineId!==foe.lineId) return null;
  const toward=Math.sign(foe.x-self.x);
  if (!toward) return null;
  // Near the end of a curved deck the defender's outward roll can stop
  // almost in place. Use the connected slope behind us to clear the
  // return attack. Do not assume that a drop or a broken link is a wall.
  if (pinned) {
    // A roll already in progress can finish before a fresh dash has
    // cleared the bend. Keep a close interception instead of starting late.
    if (isStandupRolling(foe) && (floor===other || Math.abs(floor.start[1]-floor.end[1])>6) &&
        !(self.state==='RSI_DASH' && self.facing===-toward)) return null;
    const tip=toward>0?other.end:other.start;
    if (other[toward>0?'nextLine':'beforeLine']!==-1 ||
        Math.hypot(tip[0]-foe.x,tip[2]-foe.z)>100 ||
        bungeeBeyondEdge(map,other,toward) || highDropBeyondEdge(map,other,toward)) return null;
  }
  const retreat=retreatArc(map,self,-toward);
  const fromFoe=retreatArc(map,foe,-toward);
  if (!retreat || !fromFoe?.lines.has(floor)) return null;
  const chase=retreatArc(map,self,toward);
  if (!chase) return null;
  const gap=fromFoe.reach-retreat.reach;
  if (!(gap>0) || pinned && (fromFoe.reach<900 || fromFoe.lines.size<2)) return null;
  return {toward,gap,pinned,room:sign=>sign===toward?chase.reach:retreat.reach};
}
