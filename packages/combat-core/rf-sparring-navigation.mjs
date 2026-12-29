import {createSparringLaneNavigation, normalFloor} from './sparring-lane-navigation.mjs';
import {createSparringPortalNavigation} from './sparring-portal-navigation.mjs';
import {lineType} from './map-mechanics.mjs';

export const RF_FINISHER_HEALTH_RATIO = .055;

// Leave one falling sample above the normal floor for the Up edge.
const fleaClearance = 65;
const xCrash = 24010;

// When the target is well below us, travel on the takeoff deck only. Keep
// a full hop and its landing clear of ledges that could catch the descent.
function clearUpperRun(self, opponent, map, floor) {
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>25 || Math.abs(opponent.z-self.z)>45 ||
      floor.start[1]-opponent.y<350 || opponent.lineId==null) return false;
  const end=self.x+self.facing*420;
  return !map.lines.some(line=>line!==floor && normalFloor(line) &&
    Math.max(line.start[1],line.end[1])>floor.start[1]+8 &&
    Math.min(line.start[1],line.end[1])<floor.start[1]+200 &&
    Math.max(line.start[2],line.end[2])>=self.z-45 && Math.min(line.start[2],line.end[2])<=self.z+45 &&
    Math.max(line.start[0],line.end[0])>=Math.min(self.x,end) &&
    Math.min(line.start[0],line.end[0])<=Math.max(self.x,end));
}

function pointOnLine(line, x, edgeMargin = 16) {
  const {start:from, end:to} = line;
  const low = Math.min(from[0], to[0]), high = Math.max(from[0], to[0]);
  const inset = Math.min(edgeMargin, (high - low) / 2);
  const at = Math.max(low + inset, Math.min(x, high - inset));
  const fraction = (at - from[0]) / (to[0] - from[0]);
  return {x:at, y:from[1] + fraction * (to[1] - from[1]), z:from[2] + fraction * (to[2] - from[2])};
}

// When the opponent is more than one jump above, approach an intermediate
// foothold. Keep aiming at it in flight even when it lies away from the player.
export function createRfSparringNavigation(seed = 2016) {
  const lanes = createSparringLaneNavigation();
  const portals = createSparringPortalNavigation();
  let step = null;
  let random, lastFrame, nextMixup, nextDash, dashTap, hop, brake, travelHop;
  function reset() {
    lanes.reset();
    portals.reset();
    step = dashTap = hop = brake = travelHop = null;
    random = seed >>> 0;
    lastFrame = -2;
    nextMixup = nextDash = 0;
  }
  reset();

  function routeKeys(self, opponent, map) {
    if (!map?.lines || Math.abs(opponent.x - self.x) > 800) { step = null; return null; }
    // A previous step can point behind RF after a screen stop. A falling
    // opponent over this deck can be intercepted without the old climb.
    if (step && self.grounded && self.lineId!=null && !opponent.grounded && opponent.vy<0 &&
        opponent.lastTouchLineId===self.lineId && opponent.worldStop>0 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        (step.x-self.x)*(opponent.x-self.x)<0) step=null;
    if (step && (opponent.y < step.y - 90 || self.lineId === step.id ||
        (self.grounded && step.inFlight))) step = null;
    if (!step) {
      if (!self.grounded || opponent.y - self.y < 290) return null;
      const current = map.lines.find(line => line.lineId === self.lineId);
      if (!current || current.start[0] === current.end[0]) return null;
      let best = Infinity;
      for (const line of map.lines) {
        const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
        const type = line.type ?? line.nativeFields?.LINE_TYPE?.symbol;
        if (line.lineId === current.lineId || ![0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(type) ||
            [false, 0, 'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
            line.start[0] === line.end[0]) continue;
        const goal = pointOnLine(line, self.x);
        const takeoff = pointOnLine(current, goal.x);
        const rise = goal.y - takeoff.y;
        if (rise < 100 || rise > 300 || goal.y > opponent.y + 80 ||
            Math.abs(takeoff.z - goal.z) > 60 || Math.abs(takeoff.x - goal.x) > 210) continue;
        const cost = Math.abs(goal.x - self.x) + Math.abs(goal.x - opponent.x) / 2 + Math.abs(opponent.y - goal.y);
        if (cost < best) {
          best = cost;
          // Aim inside the ledge. Trying to land at the lip can alternate
          // left/right taps, triggering an air dash back off a narrow surface.
          const landing = pointOnLine(line, goal.x, 65);
          step = {...landing, takeoffX:goal.x, id:line.lineId, inFlight:false};
        }
      }
    }
    if (!step) return null;
    const dx = step.x - self.x;
    const move = Math.abs(dx) < 12 ? [] : [dx < 0 ? 'LEFT' : 'RIGHT'];
    if (!self.grounded) {
      step.inFlight = true;
      return move;
    }
    // Walk up slopes or to the lip before trying to reach a higher platform.
    if (Math.abs(step.takeoffX-self.x) < 170 && step.y - self.y <= 290) return [...move, 'UP'];
    return move;
  }
  // The policy consumes its own match-seeded stream only when choosing a
  // maneuver. Footwork must never advance the combat simulation's damage RNG.
  function roll(count) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return Math.floor(random / 0x100000000 * count);
  }

  function travelKeys(self, opponent, map, frame) {
    const airborne = self.state === 'RSI_DASH_JUMP' && !self.grounded;
    if (travelHop?.landingTap && self.grounded && self.state==='RSI_DASH_JUMP_POWER_LANDING') {
      travelHop = {resume:self.lineId};
      return [self.facing>0?'RIGHT':'LEFT'];
    }
    if (travelHop?.resume!=null && self.state==='RSI_WALK' && self.lineId===travelHop.resume &&
        (opponent.x-self.x)*self.facing>450 && self.y-opponent.y>=350) {
      // The landing cancel was the first tap. Release once so the next
      // approach direction restores the dash instead of a long walk.
      travelHop = null;
      return [];
    }
    if (!airborne) travelHop = null;
    if (!travelHop && !(self.grounded && self.state === 'RSI_DASH')) return null;
    const id = self.lineId ?? self.lastTouchLineId;
    const floor = map?.lines?.find(line => line.lineId === id);
    const toward = self.facing > 0 ? 'RIGHT' : 'LEFT';
    let runway = false, landingRoom = false, footHeight = 0, upper = false;
    if ([0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor))) {
      const dx = floor.end[0]-floor.start[0], dz = floor.end[2]-floor.start[2];
      const length = Math.hypot(dx,dz);
      if (length > 0) {
        const along = (x,z) => (x*dx + z*dz)/length;
        const ahead = self.facing*along(opponent.x-self.x,opponent.z-self.z);
        const position = along(self.x-floor.start[0],self.z-floor.start[2]);
        const slope = (floor.end[1]-floor.start[1])/length;
        footHeight = self.y-(floor.start[1]+position*slope);
        const room = self.facing > 0 ? length-position : position;
        const closing = (opponent.vx ?? 0)*self.facing < -100;
        landingRoom = Math.abs(slope) < .12 && room > 420;
        // Finish the last low rebound before the drop. Leave room for
        // the landing tap and dash re-entry even if the target turns.
        const reserve = travelHop?.upper ? 580 : closing ? 920 : 790;
        if (opponent.grounded && !opponent.invincible && !(opponent.forceInvincible > 0) &&
            landingRoom && ahead > (travelHop ? reserve : 1030)) {
          upper = opponent.lineId !== id && (!travelHop || travelHop.upper) && clearUpperRun(self,opponent,map,floor);
          runway = opponent.lineId === id || upper;
        }
      }
    }
    if (!travelHop) {
      if (!runway) return null;
      travelHop = {serial:null, downAt:0, dived:false, queued:false, upper};
      return [toward,'UP'];
    }
    if (travelHop.serial !== self.stateSerial) {
      travelHop.serial = self.stateSerial;
      travelHop.downAt = frame + (runway ? 1+roll(3) : 0);
      travelHop.dived = travelHop.queued = false;
    }
    // A queued jump can be airborne at floor height for one sample. Wait for
    // actual rising clearance before applying the native downward velocity.
    if ((runway || travelHop.upper) && !travelHop.dived && frame >= travelHop.downAt && self.vy > 0 && footHeight > fleaClearance) {
      travelHop.dived = true;
      return [toward,'DOWN'];
    }
    // Airborne UP after a fresh fast fall queues the native dash jump on
    // touchdown. Holding DOWN through touchdown would instead risk a drop.
    if (travelHop.upper && travelHop.dived && !travelHop.queued && !upper) {
      // Finish the last low hop before the drop. Release the horizontal
      // key so a fresh tap clears the first grounded recovery frame.
      travelHop.landingTap = true;
      return [];
    }
    if (landingRoom && travelHop.dived && !travelHop.queued && self.downForce && self.vy < 0) {
      travelHop.queued = true;
      return [toward,'UP'];
    }
    if (!runway) nextMixup = Math.max(nextMixup, frame+30);
    return [toward];
  }

  function pressureKeys(self, opponent, map, frame) {
    const dx = opponent.x - self.x, gap = Math.abs(dx);
    const sign = Math.sign(dx), toward = sign > 0 ? 'RIGHT' : 'LEFT';
    if (hop) {
      if (hop.landingTap && self.grounded && self.state === 'RSI_DASH_JUMP_POWER_LANDING') {
        hop = null;
        return [toward];
      }
      if (self.state === 'RSI_DASH_JUMP' && !self.grounded && toward === hop.toward) {
        if (hop.serial !== self.stateSerial) {
          if (hop.serial != null) hop.diveFrame = frame + 2;
          hop.serial = self.stateSerial;
          hop.dived = hop.queued = hop.preserveRise = false;
        }
        // DOWN is a fresh edge, only after takeoff in the dash-jump state.
        // Sending it on the landing frame could drop through a platform.
        const safe = hop.normalFloor && self.lastTouchLineId === hop.floor && (hop.edge-self.x)*sign >= 320;
        if (hop.preserveRise && self.vy > 0) return [];
        if (frame >= hop.diveFrame && !hop.dived && safe && self.vy > 0 && self.y > hop.height + fleaClearance) {
          // A simultaneous fast fall leaves GM in front of a funded X Crash.
          // Keep the height from the jump and ease the horizontal approach.
          const fundedCrash = self.professionId === 'GM' && opponent.professionId === 'RF' &&
            opponent.state === 'RSI_DASH_JUMP' && !opponent.grounded && opponent.lastTouchLineId === hop.floor &&
            opponent.facing === -sign && self.vx*sign >= 1100 && opponent.vx*sign <= -1100 &&
            self.vy >= 1800 && opponent.vy >= 1750 && Math.abs(self.y-opponent.y) < 35 &&
            Math.abs(self.z-opponent.z) < 40 && gap >= 735 && gap <= 900 &&
            opponent.mp >= 80 && (opponent.cooldowns?.[xCrash] ?? 0) <= 0 &&
            opponent.loadout?.some(slot=>slot?.skillId === xCrash);
          if (fundedCrash) {
            hop.preserveRise = true;
            return [];
          }
          hop.dived = true;
          return [toward,'DOWN'];
        }
        // The next UP edge queues a dash jump before the landing transition.
        // DOWN on the same tick would clear that queue in the native input.
        if (hop.dived && !hop.queued && self.downForce && self.vy < 0) {
          hop.queued = true;
          const opponentMotion = (opponent.vx ?? 0) * sign;
          const closing = opponentMotion < -100;
          const groundedOpponent = opponent.grounded && opponent.lineId === hop.floor;
          // Finish the existing fast fall with a rebound when a distant knight
          // in finishing range has just jumped away from this same lane.
          const retreatJump = self.professionId === 'RF' && opponent.professionId === 'LK' &&
            opponent.hp <= opponent.hpMax * RF_FINISHER_HEALTH_RATIO &&
            !opponent.grounded && opponent.state === 'RSI_DASH_JUMP' && opponent.skillId == null &&
            opponent.lastTouchLineId === hop.floor && opponent.facing === sign && opponentMotion >= 400 &&
            opponent.vy >= 1750 && Math.abs(opponent.y-hop.height) <= 45 &&
            Math.abs(opponent.z-self.z) <= 45 && gap >= 800 && (hop.edge-self.x)*sign >= 500;
          if (safe && (groundedOpponent || retreatJump) &&
              !opponent.invincible && !(opponent.forceInvincible > 0) && !opponent.superArmor &&
              !/DAMAGE_|STANDUP_/.test(opponent.state) && gap > (closing ? 680 : 515)) return [toward,'UP'];
          // End a short approach on the ground when another bounce would
          // carry the partner past attack range. Prime the landing direction.
          hop.landingTap = safe && gap > 135;
        }
        return hop.landingTap ? [] : [toward];
      }
      hop = null;
    }
    if (!self.grounded || !opponent.grounded || gap < 220 || Math.abs(opponent.y-self.y) > 85 ||
        Math.abs(opponent.z-self.z) > 85 || opponent.invincible || opponent.forceInvincible > 0 ||
        /DAMAGE_|STANDUP_/.test(opponent.state)) {
      dashTap = brake = null;
      return null;
    }
    const line = map?.lines?.find(item => item.lineId === self.lineId);
    if (!line) return null;
    const length = Math.abs(line.end[0]-line.start[0]);
    const edge = sign > 0 ? Math.max(line.start[0],line.end[0]) : Math.min(line.start[0],line.end[0]);
    if (length <= 0 || (edge-self.x)*sign < 210 || Math.abs(line.end[1]-line.start[1])/length > 0.30) {
      dashTap = brake = null;
      return null;
    }
    if (brake) {
      if (brake.toward === toward && frame < brake.until && gap > 245) return [];
      brake = null;
    }
    if (self.state === 'RSI_DASH' && self.facing === sign) {
      dashTap = null;
      if (frame < nextMixup || gap < 300 || gap > 950) return [toward];
      const attacking = opponent.facing === -sign &&
        (opponent.skillId != null || /COMBO|STANDUP_ATTACK/.test(opponent.state));
      nextMixup = frame + 22 + roll(19);
      // Briefly brake outside a visible swing, then double-tap back in.
      // Against a retreat, keep the entire approach moving forward.
      if (attacking && gap < 530 && roll(3) === 0) {
        brake = {toward,until:frame + 2 + roll(3)};
        nextDash = frame;
        return [];
      }
      // The swords already have a running opener at this distance.
      if ((self.professionId === 'LK' || self.professionId === 'GM') && gap < 575) return [toward];
      const height = pointOnLine(line,self.x,0).y;
      hop = {toward,floor:self.lineId,edge,height,normalFloor:[0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line)),
        serial:null,diveFrame:frame + 2 + roll(4),dived:false,queued:false};
      return [toward,'UP'];
    }
    // A landing or a short check can end the dash while the direction is
    // still held. Release, tap, release, tap again to re-enter legally.
    if (!dashTap || dashTap.toward !== toward) {
      if (frame < nextDash) return [toward];
      dashTap = {toward, start:frame};
    }
    const age = frame-dashTap.start;
    if (age < 3) return age === 1 ? [toward] : [];
    dashTap = null;
    nextDash = frame + 9;
    return [toward];
  }

  function keys(self, opponent, map, frame) {
    const route = routeKeys(self,opponent,map);
    if (!Number.isInteger(frame)) return route;
    // A confirm, defensive response or terrain route can interrupt a hop.
    // Do not resume a pending tap later against a different combat state.
    if (lastFrame !== frame-1 || route !== null) dashTap = hop = brake = travelHop = null;
    lastFrame = frame;
    return route ?? travelKeys(self,opponent,map,frame) ?? pressureKeys(self,opponent,map,frame);
  }
  return {keys, laneKeys:lanes.keys, portalKeys:portals.keys, recoveryKeys:lanes.recoveryKeys, reset};
}
