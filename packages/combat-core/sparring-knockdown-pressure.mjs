import {
  breakCounterThreat, IMPACT_SMASH, IMPACT_SMASH_REACH, impactSmashReady, verticalEscapeKeys, WEAPON_CRASH,
} from './sparring-break-standup.mjs';
import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {lineMotionBasis, lineType} from './map-mechanics.mjs';
import {REACTION_REFERENCE} from './reaction-policy.mjs';
import {bungeeBeyondEdge, connectedSlopeWakeupPosition, highDropBeyondEdge, joinedFloor, normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling, STANDUP_ATTACK_STATES, STANDUP_INPUT_STATES} from './standup-policy.mjs';
import {createShelfDescent} from './sparring-shelf-descent.mjs';
import {createWakeupRetreat} from './sparring-wakeup-retreat.mjs';
import {createPaidFootwork} from './sparring-paid-footwork.mjs';

const groundedMovement = new Set(['RSI_WAIT', 'ESSI_SWORD_WAIT', 'RSI_WALK', 'RSI_DASH', 'RSI_DASH_END',
  'RSI_JUMP_LANDING', 'RSI_DASH_JUMP_LANDING']);
const directionKey = sign => sign > 0 ? 'RIGHT' : 'LEFT';
const criticalDive = 28036;

// Furthest damaging wakeup casts measured on a level Garpai deck, with a
// margin for the next position update. Cooldowns are measured in seconds.
const castRanges = new Map([
  [21011,[100,550]], [21034,[100,1150]],
  [24032,[80,650]], [24010,[80,1050]],
  [28011,[100,650]], [criticalDive,[70,850]],
]);
const closeCounterCasts = new Map([
  ['RF',{skillId:WEAPON_CRASH,cost:30,reach:470}],
  ['GM',{skillId:28219,cost:25,reach:705}],
]);

function closeCounterRange(opponent) {
  const cast = closeCounterCasts.get(opponent.professionId);
  if (!cast) return 0;
  if (opponent.skillId === cast.skillId) return cast.reach;
  if (!(opponent.loadout ?? []).some(slot => slot?.skillId === cast.skillId) ||
      opponent.cooldowns?.[cast.skillId] > .35) return 0;
  const reduction = opponent.professionId === 'GM' ?
    opponent.passivePolicy?.elesis?.rawValues?.[28403]?.SA_MP_CONSUME_REL ?? 0 : 0;
  const baseCost = Math.max(0,cast.cost - reduction);
  const cost = opponent.professionId === 'GM' && opponent.wayOfSword?.state === 2 ?
    Math.fround(Math.fround(baseCost) * Math.fround(.8)) : baseCost;
  return opponent.mp >= cost ? cast.reach : 0;
}

function counterRange(opponent) {
  let reach = breakCounterThreat(opponent) === 'awakening' ? 765 : 0;
  for (const slot of opponent.loadout ?? []) {
    const range = castRanges.get(slot?.skillId);
    if (!range) continue;
    const [cost, distance] = range;
    const discount = opponent.wayOfSword?.state === 2 ? (opponent.professionId === 'GM' ? .8 : .7) : 1;
    if (opponent.skillId === slot.skillId || (opponent.mp >= cost*discount && !(opponent.cooldowns?.[slot.skillId] > .35)))
      reach = Math.max(reach,distance);
  }
  return reach;
}

// Keep the grounded approach available to jump the actual rush. An
// early rebound can land in the next repeat after GM rolls toward us.
function needsRushResponse(opponent) {
  return opponent.professionId==='GM' && closeCounterRange(opponent)>0;
}

function wakeupReach(opponent) {
  return Math.max(counterRange(opponent),closeCounterRange(opponent),
    impactSmashReady(opponent) ? IMPACT_SMASH_REACH : 0);
}

function wakeup(actor) {
  return STANDUP_INPUT_STATES.has(actor.state) || STANDUP_ATTACK_STATES.has(actor.state) ||
    isStandupRolling(actor) || actor.state.startsWith('RSI_DAMAGE_STANDUP_') ||
    actor.state === 'RSI_DAMAGE_AIR_DOWN_INVINCIBLE';
}

function deckPosition(self, opponent, map, followRoll = false) {
  const id = self.lineId ?? self.lastTouchLineId;
  const other = opponent.lineId ?? opponent.lastTouchLineId;
  if (id == null || other == null || id !== other && !followRoll) return null;
  const floor = map?.lines?.find(line => line.lineId === id);
  if (!floor || ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor))) return null;
  const [dx,dy,dz] = lineMotionBasis(self,map).direction;
  if (Math.abs(dy) > .05) return null;
  const x = opponent.x - self.x, z = opponent.z - self.z;
  if (Math.abs(z*dx-x*dz) > 55) return null;
  const gap = x*dx+z*dz, toward = Math.sign(gap) || self.facing;
  // The roll can carry the opponent down the next ramp. Only use a flat
  // takeoff deck with a continuous, shallow route to the opponent's feet.
  if (id !== other) {
    let line = floor;
    while (line.lineId !== other) {
      const next = joinedFloor(map,line,toward);
      if (!next || next.end[0] <= next.start[0] ||
          Math.abs(next.end[1]-next.start[1]) > .35*(next.end[0]-next.start[0]) ||
          Math.max(Math.abs(next.start[2]-self.z),Math.abs(next.end[2]-self.z)) > 35) return null;
      line = next;
    }
  }
  const edge = toward > 0 ? floor.start : floor.end;
  const available = ((self.x-edge[0])*dx+(self.z-edge[2])*dz)*toward;
  return {gap:Math.abs(gap), toward, available, floor};
}

const dashJump = 'RSI_DASH_JUMP';
const settledFootwork = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK']);
const openHopBefore = REACTION_REFERENCE.downInputAfterAnimationSeconds - .24;
const repeatHopBefore = REACTION_REFERENCE.downInputAfterAnimationSeconds - .10;

// One short dash jump with a fast fall and an opposite double tap at
// touchdown. Sample the reverse as its own input edge before the release.
export function footworkHop(direction) {
  const ahead = directionKey(direction), turn = directionKey(-direction);
  return [[ahead,'UP'],[ahead],[ahead],[ahead,'DOWN'],[turn],[],[turn],[turn]];
}

// When the defender is pinned near the far end of a short upper shelf,
// waiting directly below it invites a descending slash. Check the full
// landing corridor, including any shelf between the two actors.
function lowerExit(self,foe,map,walking) {
  if (!self.grounded || self.lineId==null || foe.lineId==null || self.lineId===foe.lineId ||
      self.superArmor || foe.superArmor || self.downForce || foe.downForce ||
      Math.abs(self.z-foe.z)>30 || !settledFootwork.has(self.state) ||
      Math.abs(self.x-foe.x)>500 || breakCounterThreat(foe)==='command') return null;
  const sign=Math.sign(self.x-foe.x);
  if (foe.facing!==sign) return null;
  const lower=map?.lines?.find(l=>l.lineId===self.lineId);
  const upper=map?.lines?.find(l=>l.lineId===foe.lineId);
  const level=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=8 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=30;
  if (!level(lower) || !level(upper)) return null;
  const rise=upper.start[1]-lower.start[1];
  const end=sign>0?'end':'start', back=sign>0?'start':'end';
  const lip=(upper[end][0]-self.x)*sign;
  const room=(lower[end][0]-self.x)*sign;
  if (rise<220 || rise>260 || room<500 || (foe.x-upper[back][0])*sign>95 ||
      lip<(walking?28:100) || lip>255) return null;
  for (const line of map.lines) {
    if (line===lower || line===upper) continue;
    if (Math.min(line.start[1],line.end[1])<=self.y+380 &&
        Math.max(line.start[1],line.end[1])>self.y &&
        Math.min(line.start[2],line.end[2])<=self.z+35 && Math.max(line.start[2],line.end[2])>=self.z-35 &&
        (line[end][0]-self.x)*sign>0 && (line[back][0]-self.x)*sign<410) return null;
  }
  return sign;
}

function timeBeforeExit(opponent,combatProfile) {
  const pose = combatProfile?.(opponent)?.states?.[opponent.state];
  const duration = pose?.clip?.durationSeconds;
  if (!(duration > 0)) return null;
  return (duration - Math.max(duration/10,.03) - opponent.animationTime) /
    actionAnimationSpeed(opponent,pose);
}

function lkCanHopBeforeDive(self, opponent, position, previous, combatProfile) {
  const {gap,toward,available} = position;
  if (self.professionId !== 'LK' || opponent.professionId !== 'GM' || self.state !== 'RSI_DASH' ||
      !self.grounded || self.facing !== -toward || self.vx*toward >= -600 || previous.includes('UP') ||
      self.invincible || self.forceInvincible > 0 || self.lineId !== opponent.lineId ||
      Math.abs(self.y-opponent.y) > 30 || Math.abs(self.z-opponent.z) > 30 ||
      gap < 240 || gap > 560 || available < 800 || opponent.cooldowns?.[criticalDive] > 0) return false;
  const dive = opponent.loadout?.find(slot=>slot?.skillId === criticalDive);
  if (!dive || opponent.mp < (dive.branchId === 'memo-41' ? 70 : 100) *
      (opponent.wayOfSword?.state === 2 ? .8 : 1)) return false;
  const remaining = timeBeforeExit(opponent,combatProfile);
  // Reach the higher part of the outward arc before the first legal cast.
  return remaining >= .13 && remaining <= .25;
}

// A rolling Raven can freeze the approach from one floor below. Jump before
// the roll ends only where another deck can hold us above the pursuit.
function evadeLowerRoll(self,foe,map,previous) {
  if ((self.professionId!=='RF' && self.professionId!=='GM') ||
      foe.professionId!=='RF' || !(foe.awakening?.orbs>0) ||
      !foe.invincible || foe.superArmor || !foe.grounded || !isStandupRolling(foe) ||
      !(foe.animationTime>=.72 && foe.animationTime<=.97) ||
      !self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
      previous.length || Math.abs(self.vx)>4 || self.superArmor || self.skillId!=null || foe.skillId!=null ||
      self.hp<=0 || foe.hp<=0 || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
      self.canNotJumpTime>0 || self.buffControls?.inputBlock || self.manaBreak?.active ||
      self.manaBreak?.pendingDown || self.lineId===foe.lineId ||
      Math.abs(self.y-foe.y-240)>32 || Math.abs(self.z-foe.z)>25 || Math.abs(self.x-foe.x)>300) return null;
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  const lower=map?.lines?.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(upper) || !normalFloor(lower)) return null;
  const shelf=surfaceBelow(map,self.x,self.y+350,self.z,25);
  if (!normalFloor(shelf) || shelf===upper || Math.abs(shelf.start[1]-shelf.end[1])>8 ||
      shelf.start[1]-self.y<195 || shelf.start[1]-self.y>320 ||
      Math.min(self.x-shelf.start[0],shelf.end[0]-self.x)<20) return null;
  return ['UP'];
}

// A shelf above the near edge can keep a sword fighter pinned within
// wake-up range. Jump through the short overhang and land on the long
// side of the same floor. Leave RF free to parry and step through.
function createCornerCross() {
  let run;
  function reset() { run=null; return null; }

  function keys(self,foe,map,tick,previous) {
    if (!foe.grounded || !foe.invincible || foe.superArmor || foe.skillId!=null ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !map?.lines) return reset();
    if (run && (run.last+1!==tick || run.map!==map || run.floor!==foe.lineId)) reset();
    if (!run) {
      if (!self.grounded || self.lineId!==foe.lineId || previous.length ||
          (self.professionId!=='LK' && self.professionId!=='GM') ||
          (self.state!=='RSI_WAIT' && self.state!=='ESSI_SWORD_WAIT') || self.canNotJumpTime>0 ||
          Math.abs(self.vx)>5 || !STANDUP_INPUT_STATES.has(foe.state) || !(foe.animationTime<=.32) ||
          needsRushResponse(foe) || (foe.professionId==='RF' && foe.mp>=80)) return null;
      const pos=deckPosition(self,foe,map);
      if (!pos || pos.gap>515 || pos.available<0 || pos.available>=145 || Math.abs(self.z-foe.z)>25) return null;
      const {floor,toward}=pos;
      if (!normalFloor(floor) || joinedFloor(map,floor,-toward) ||
          Math.abs(floor.end[2]-floor.start[2])>25 || Math.abs(floor.end[1]-floor.start[1])>8 ||
          (toward>0 ? floor.end[0]-self.x : self.x-floor.start[0])<1600) return null;
      const below=d=>surfaceBelow(map,self.x+toward*d,self.y+365,self.z,30);
      const shelf=below(0);
      if (shelf===floor || !normalFloor(shelf) || shelf.start[1]-self.y<195 ||
          Math.abs(shelf.start[1]-shelf.end[1])>8 || below(535)!==floor ||
          below(685)!==floor || below(830)!==floor) return null;
      run={map,floor:foe.lineId,key:directionKey(toward),start:tick};
    }
    run.last=tick;
    const age=tick-run.start,key=run.key;
    if (age<=3) {
      if (!self.grounded || self.lineId!==run.floor || !groundedMovement.has(self.state)) return reset();
      if (age===1) return [];
      if (age===3) return self.state==='RSI_DASH' && !(self.canNotJumpTime>0) ? [key,'UP'] : reset();
      return [key];
    }
    // The projected floor briefly becomes the shelf during ascent.
    return age<=43 && !self.grounded && self.state===dashJump ? [key] : reset();
  }
  return {keys,reset};
}

export function createSparringWakeupFootwork(combatProfile) {
  const wall=createCornerCross();
  const footwork=createPaidFootwork(foe=>timeBeforeExit(foe,combatProfile));
  const descent=createShelfDescent(), retreat=createWakeupRetreat();
  let step = null, diveHop = null, crest = null, exitHop = null;
  function reset() {
    step = diveHop = crest = exitHop = null;
    wall.reset();
    descent.reset();
    retreat.reset();
  }

  // On the level crest above a rising Raven, the outward dash is already
  // established. Reuse its speed for a fast fall and reverse on landing.
  // Recheck support and reach before each half of the V, including the
  // transition from the stand-up animation to protected idle.
  function crestKeys(self,opponent,map,tick,previous) {
    const position=deckPosition(self,opponent,map,true);
    if (!position) return null;
    const {gap,toward,floor,available}=position;
    const height=floor.start[1]-opponent.y;
    if (!normalFloor(floor) || height<120 || height>205 || Math.abs(floor.end[1]-floor.start[1])>8 ||
        Math.abs(floor.end[2]-floor.start[2])>25 || gap<1150 || available<40) return null;
    if (!crest) {
      if (self.facing!==-toward || !self.superArmor || gap<1260 || gap>1390 ||
          self.vx*toward>=-650 || self.vx*toward< -1100) return null;
      crest={floor:floor.lineId,toward,direction:-toward,last:tick-1,sequence:[],index:0};
    }
    if (tick!==crest.last+1 || crest.floor!==floor.lineId || crest.toward!==toward) return null;
    crest.last=tick;
    if (crest.index===crest.sequence.length) {
      const direction=crest.direction;
      const runway=direction===-toward?available:floor.end[0]-floor.start[0]-available;
      if (!self.grounded || self.state!=='RSI_DASH' || self.facing!==direction || previous.includes('UP') ||
          runway<195 || (direction===toward && gap<1340) ||
          (opponent.state==='RSI_WAIT' && opponent.forceInvincible<.15)) return null;
      crest.direction=-direction;
      crest.sequence=footworkHop(direction);
      crest.index=0;
    }
    const input=crest.sequence[crest.index++];
    if (input.includes('DOWN') && (self.state!==dashJump || self.vy<=0 || self.grounded)) return null;
    if (self.grounded && !groundedMovement.has(self.state)) return null;
    if (!self.grounded && self.state!==dashJump && self.state!=='RSI_JUMP_DOWN') return null;
    return input;
  }

  function keys(self, opponent, map, tick, previous, paid=false) {
    const hop=paid ? footwork.follow(self,opponent,map,tick,previous) : null;
    if (hop!==null) return hop;
    if (paid && !step && !exitHop && !diveHop && !crest) {
      const cross=wall.keys(self,opponent,map,tick,previous);
      if (cross!==null) return cross;
    }
    const reach = wakeupReach(opponent);
    if (paid && !step && !exitHop && !diveHop && !crest && !needsRushResponse(opponent)) {
      const input=descent.keys(self,opponent,map,tick,previous) ??
        retreat.keys(self,opponent,map,tick,previous,reach);
      if (input!==null) return input;
    }
    const evade=paid && evadeLowerRoll(self,opponent,map,previous);
    if (evade) return evade;
    const lower=paid && self.professionId==='GM' && opponent.professionId==='LK';
    if (exitHop) {
      const hop=exitHop;
      exitHop=null;
      // A jump changes the projected floor twice. Steer through the
      // ascent only, then let the release carry GM beyond the upper lip.
      if (lower && hop.last+1===tick && !self.grounded && self.state==='RSI_JUMP_UP' &&
          self.vy>150 && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
          opponent.lineId===hop.upper && opponent.grounded && opponent.stateSerial===hop.serial &&
          opponent.invincible && opponent.skillId==null && self.skillId==null) {
        hop.last=tick;
        exitHop=hop;
        return [hop.key];
      }
    }
    if (diveHop) {
      if (!self.grounded && self.state === dashJump && self.lastTouchLineId === diveHop.floor &&
          opponent.grounded && tick-diveHop.tick <= 20 && !self.hitStop && !self.worldStop &&
          !self.inputLock && !self.buffControls?.inputBlock) return [diveHop.key];
      diveHop = null;
    }
    const rolling = isStandupRolling(opponent);
    const onCrest=paid && self.professionId==='LK' && opponent.professionId==='RF' &&
      (opponent.state.startsWith('RSI_DAMAGE_STANDUP_') || (crest && opponent.state==='RSI_WAIT'));
    if (!opponent.grounded ||
        (!STANDUP_INPUT_STATES.has(opponent.state) && !rolling && !onCrest) || !(opponent.invincible || opponent.forceInvincible > 0) ||
        opponent.skillId != null || self.skillId != null ||
        self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.canNotJumpTime > 0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock) {
      reset();
      return null;
    }
    if (onCrest) {
      const input=crestKeys(self,opponent,map,tick,previous);
      if (input===null) reset();
      return input;
    }
    crest=null;
    if (lower && (opponent.state==='RSI_DAMAGE_DOWN_FRONT' || rolling) &&
        (rolling || !previous.includes('UP') && self.state!=='RSI_WALK' && Math.abs(self.vx)<100)) {
      const sign=lowerExit(self,opponent,map,rolling);
      if (sign) {
        const key=directionKey(sign);
        // A pinned outward roll leaves too little time for a complete
        // jump. Walk to the edge of the overlap and keep the jab ready.
        if (rolling) return opponent.state.endsWith('_BACK') ? [key] : null;
        // The lateral ascent takes 23 frames after the initial jump.
        if (!(timeBeforeExit(opponent,combatProfile)>=24/60)) return null;
        exitHop={upper:opponent.lineId,serial:opponent.stateSerial,last:tick,key};
        return ['UP'];
      }
    }
    const position = deckPosition(self,opponent,map,rolling);
    if (!position || !normalFloor(position.floor)) {
      reset();
      return null;
    }
    const {gap,toward,available,floor} = position;
    const rollDirection = opponent.state.endsWith('_FRONT') ? opponent.facing : -opponent.facing;
    if (rolling && rollDirection !== toward) {
      reset();
      return null;
    }
    const flat = Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
      Math.abs(floor.end[2]-floor.start[2]) <= 25 && Math.abs(self.y-opponent.y) <= 205;
    if (!flat) {
      reset();
      return null;
    }
    if (rolling && lkCanHopBeforeDive(self,opponent,position,previous,combatProfile)) {
      step = null;
      diveHop = {tick,floor:floor.lineId,key:directionKey(-toward)};
      return [diveHop.key,'UP'];
    }
    if (reach === 0) {
      reset();
      return null;
    }
    const safeGap = reach + 120;
    if (step) {
      const stable = tick === step.last+1 && step.floor === floor.lineId && step.toward === toward &&
        step.downSerial === opponent.stateSerial && gap >= safeGap && available >= 65;
      if (!stable || (self.grounded && !groundedMovement.has(self.state)) ||
          (!self.grounded && ![dashJump,'RSI_JUMP_DOWN'].includes(self.state))) {
        reset();
        return null;
      }
      step.last = tick;
      if (step.index < step.sequence.length) {
        const input = step.sequence[step.index++];
        if (input.includes('UP') && (!self.grounded || self.state !== 'RSI_DASH')) {
          reset();
          return null;
        }
        if (input.includes('DOWN') && (self.grounded || self.state !== dashJump || self.vy <= 0)) {
          reset();
          return null;
        }
        return input;
      }
      const direction = -step.direction;
      // Stay outside the danger band through the entire return arc. A rising
      // opponent or a shorter remaining runway hands control back to spacing.
      if (self.grounded && self.state === 'RSI_DASH' && self.facing === direction &&
          (opponent.animationTime < repeatHopBefore || step.inwardStart && direction === -toward) &&
          (direction === toward ? gap >= safeGap+185 : available >= 240)) {
        step.direction = direction;
        step.sequence = footworkHop(direction);
        step.index = 1;
        return step.sequence[0];
      }
      reset();
      return null;
    }
    const away = directionKey(-toward);
    const openingGap = safeGap + 195;
    // At a lip the first outward hop would leave the deck. An opponent
    // rolling away opens a lane for the same V in the other direction.
    // Build the return runway before jumping, while still out of cast range.
    const inward = directionKey(toward);
    if (paid && rolling && self.professionId==='LK' && opponent.professionId==='RF' &&
        self.grounded && self.lineId===opponent.lineId && settledFootwork.has(self.state) &&
        available>=65 && available<235 && gap>=safeGap+300 &&
        opponent.animationTime<repeatHopBefore && Math.abs(self.vx)<=120 && !previous.includes(inward)) {
      step = {floor:floor.lineId,toward,downSerial:opponent.stateSerial,last:tick,
        inwardStart:true,direction:toward,index:1,sequence:[[inward],[],[inward],...Array(6).fill([inward]),...footworkHop(toward)]};
      return step.sequence[0];
    }
    if (rolling && gap < openingGap) return null;
    if (!self.grounded || available < Math.max(235,openingGap-gap+235) ||
        opponent.animationTime >= repeatHopBefore) return null;
    if (gap < openingGap) {
      // The fresh tap after one release converts the retreat into a dash.
      return self.state === 'RSI_WALK' && previous.includes(away) ? [] : [away];
    }
    if (gap <= openingGap+360 && self.facing === -toward &&
        ['RSI_DASH','RSI_DASH_END'].includes(self.state)) return [];
    if (opponent.animationTime > openHopBefore || gap > openingGap+360 || !settledFootwork.has(self.state) ||
        Math.abs(self.vx ?? 0) > 120 || previous.includes(away)) return null;
    step = {floor:floor.lineId,toward,downSerial:opponent.stateSerial,last:tick,
      direction:-toward,index:1,sequence:[[away],[],[away],...footworkHop(-toward)]};
    return step.sequence[0];
  }
  function watch(self,opponent,map,tick,previous) {
    if (needsRushResponse(opponent)) return null;
    return retreat.watch(self,opponent,map,tick,previous,wakeupReach(opponent));
  }
  function reposition(self,opponent,map,tick,previous,exchange,counter) {
    return footwork.keys(self,opponent,map,tick,previous,exchange,wakeupReach(opponent),counter);
  }
  return {keys,watch,reposition,reset() { reset(); retreat.resetWatch(); footwork.reset(); }};
}

// A real knockdown gives time to move. An ordinary airborne hit is still a
// combo opportunity. Mana Break positioning and its budget belong to the caller.
export function createSparringKnockdownPressure() {
  let observed = false, opened = null, last = -Infinity, hops = 0, hop = null, retreatFeint = false, transferFloor = null;
  let brakeFloor = null, brakeSide = 0, advancingRoll = false, climb = null;
  const groundFire = new Set();
  function reset() {
    observed = false; opened = null; last = -Infinity; hops = 0; hop = null; retreatFeint = false; transferFloor = null;
    brakeFloor = null; brakeSide = 0; advancingRoll = false; climb = null;
    groundFire.clear();
  }

  function observe(opponent, events) {
    for (const event of events) {
      if (observed && event.actorId === opponent.id && event.type === 'effectStarted' &&
          event.skillId === 21034 && event.name?.endsWith('Fire_Ground')) groundFire.add(event.effectId);
      if (event.type === 'effectEnded') groundFire.delete(event.effectId);
    }
  }

  function keys(self, opponent, map, tick, previous = [], canStepAway) {
    const casting = opponent.skillId != null || opponent.state === 'RSI_HYPER_MODE';
    if (tick - last > 1 && !casting && groundFire.size === 0) reset();
    last = tick;
    if (self.hp <= 0 || opponent.hp <= 0 || opponent.manaBreak?.active || opponent.manaBreak?.pendingDown) {
      reset();
      return null;
    }
    const down = wakeup(opponent);
    if (!down && groundFire.size === 0 && (!observed || opponent.state.startsWith('RSI_DAMAGE_'))) {
      reset();
      return null;
    }
    const committed = casting || groundFire.size > 0;
    const impactThreat = opponent.skillId === IMPACT_SMASH || impactSmashReady(opponent);
    const readyReach = groundFire.size ? 1150 : Math.max(counterRange(opponent),impactThreat ? IMPACT_SMASH_REACH : 0);
    // Keep most quick stops outside reach while the opponent is choosing.
    // Shadow Step can clear their opening. Impact Smash's late slam still reaches there.
    const awakeningThreat = breakCounterThreat(opponent) === 'awakening';
    const escapeStep = !committed && !impactThreat && !awakeningThreat && readyReach > 680 && canStepAway?.();
    const closeReach = closeCounterRange(opponent);
    const reach = Math.max(closeReach,escapeStep ? 680 : readyReach);
    const funded = reach > 0;
    const lying = STANDUP_INPUT_STATES.has(opponent.state) && opponent.grounded;
    if (lying) advancingRoll = false;
    const protectedRoll = advancingRoll && opponent.forceInvincible > 0 && !committed;
    if (down) { observed = true; opened = null; }
    else {
      // A roll can cast from WAIT before its remaining immunity expires.
      // Begin reading there and renew the window through Awakening's stop.
      if (opponent.state === 'RSI_HYPER_MODE') opened = tick;
      else opened ??= tick;
      if ((groundFire.size === 0 && tick-opened > 90) || (!committed && !protectedRoll && (!funded || tick-opened >= 8))) {
        reset();
        return null;
      }
    }
    if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock) return [];
    if (self.grounded && !groundedMovement.has(self.state)) return null;
    // Keep the dash jump moving until touchdown. On the higher deck
    // move between two safe distances from the lip while the threat remains below.
    if (climb && !self.grounded && self.state === 'RSI_DASH_JUMP') return [directionKey(climb.away)];
    if (climb && self.grounded && self.lineId === climb.upper.lineId && funded && !committed && opponent.lineId === climb.from) {
      const {upper,away} = climb;
      const edge = away > 0 ? upper.start[0] : upper.end[0];
      const room = (self.x-edge)*away;
      if (room < 185) climb.returning = true;
      if (room > 350) climb.returning = false;
      return [directionKey(climb.returning ? away : -away)];
    }
    climb = null;
    // Complete a deliberate escape to another deck. Generic navigation
    // otherwise steers the first airborne tick back over the waiting cast.
    if (transferFloor !== null && funded && (!self.grounded || self.lineId !== transferFloor)) return [];
    // A funded LK with Awakening can stop a retreat from the ramp. Continue
    // across the joined crest rather than waiting inside stand-up X range.
    const fundedKnight = opponent.professionId==='LK' && awakeningThreat && funded;
    const position = deckPosition(self,opponent,map) ??
      (self.professionId === 'GM' && (opponent.professionId === 'RF' || fundedKnight) ?
        connectedSlopeWakeupPosition(self,opponent,map,hop != null) : null);
    if (!position) return groundFire.size ? [] : null;
    const {gap,toward,available} = position;
    const rolling = isStandupRolling(opponent);
    // The roll moves through animation root motion with zero actor velocity.
    // Use its visible direction before that motion consumes the retreat space.
    const rollingToward = rolling && (opponent.state.endsWith('_FRONT') ? opponent.facing : -opponent.facing) === -toward;
    advancingRoll ||= rollingToward;
    const rollAdvance = rollingToward || protectedRoll ? 260 : 0;
    const minimum = (funded ? reach : opponent.professionId === 'GM' ? 365 : 320) + rollAdvance;
    const feintSpace = !committed && !escapeStep && lying && available >= 370 && opponent.animationTime < .95;
    retreatFeint ||= feintSpace && gap < minimum;
    // Leave room to turn around outside the reach boundary. Retreat into this
    // band on a clear deck so the feint can happen after a close knockdown.
    const lower = minimum + (funded ? 85 : 120);
    if (hop && !self.grounded) {
      if (available < 130) return [];
      if (committed || gap < minimum + 50) return [directionKey(-toward)];
      if (!lying) return [];
      if (gap >= hop.gap + 90 || self.vy <= 0) hop.returning = true;
      return [directionKey(hop.returning ? toward : -toward)];
    }
    if (hop && self.grounded && tick > hop.frame + 1) hop = null;
    if (self.grounded && feintSpace && hops < 2 &&
        gap >= lower && gap <= lower + (funded ? 230 : 400) &&
        ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) && !previous.includes('UP')) {
      // From idle a simultaneous turn and jump can be consumed as a walk.
      // Hold the sideways key first and add the jump on a fresh input edge.
      const away = directionKey(-position.toward);
      if (self.facing !== -position.toward || !previous.includes(away)) return [away];
      hops++;
      hop = {frame:tick,gap,returning:false};
      return [away,'UP'];
    }
    if (!self.grounded) return groundFire.size ? [] : null;
    const outwardSpeed = -(self.vx ?? 0)*toward;
    // An outward dash can take two input updates to turn. Leave room for
    // three samples of travel and for a new outward tap to become a dash.
    const edgeClearance = Math.max(125,85+outwardSpeed*3/60);
    const retreatFloor = position.retreatFloor ?? position.floor;
    const atBungeeEdge = available < edgeClearance && bungeeBeyondEdge(map,retreatFloor,-toward);
    if (atBungeeEdge) {
      const outwardDash = self.facing === -toward && ['RSI_DASH','RSI_DASH_END'].includes(self.state);
      if (outwardSpeed > 0 || outwardDash) return [directionKey(toward)];
    }
    const retreatTo = retreatFeint && feintSpace && hops < 2 ? lower : minimum;
    if (gap < retreatTo) {
      const edgeReserve = reach >= 1150 ? 50 : 125;
      if (funded && !committed && available < minimum-gap+edgeReserve &&
          (readyReach > 0 || self.professionId !== 'GM')) {
        const exit = verticalEscapeKeys(self,position.floor,map,opponent);
        if (exit) {
          if (previous.includes(exit[0])) return [];
          transferFloor = self.lineId;
          return exit;
        }
      }
      // Release alone does not brake a dash before a platform edge. Turn
      // inward early when the lower deck was not chosen for an escape.
      const outwardDash = self.facing === -toward && ['RSI_DASH','RSI_DASH_END'].includes(self.state);
      if (self.professionId === 'GM' && funded &&
          (brakeFloor === self.lineId && brakeSide === toward ||
           outwardDash && outwardSpeed > 0 && available < 165+outwardSpeed*4/60 &&
           highDropBeyondEdge(map,retreatFloor,-toward))) {
        // Carry an existing dash onto a broad, higher deck before braking
        // inside the range of a close wake-up cast.
        if (opponent.professionId === 'GM' && lying && !committed && readyReach === 0 &&
            self.state === 'RSI_DASH' && outwardSpeed > 700 && !(self.canNotJumpTime > 0) && !previous.includes('UP')) {
          const upper = surfaceBelow(map,self.x-toward*330,self.y+290,self.z,25);
          if (upper && normalFloor(upper) && upper.start[1] === upper.end[1] && upper.start[1] >= self.y+180 &&
              upper.start[1] <= self.y+260 && upper.end[0]-upper.start[0] >= 600 &&
              upper === surfaceBelow(map,self.x-toward*600,self.y+290,self.z,25)) {
            climb = {away:-toward,upper,from:self.lineId,returning:false};
            return [directionKey(climb.away),'UP'];
          }
        }
        brakeFloor = self.lineId;
        brakeSide = toward;
        return outwardSpeed > 0 || outwardDash ? [directionKey(toward)] : [];
      }
      if (atBungeeEdge || available < edgeReserve || (self.state === 'RSI_DASH' && self.facing === toward)) return [];
      const away = directionKey(-toward);
      if (gap < minimum - (rollAdvance > 0 ? 85 : 170) && available > 230 &&
          self.state === 'RSI_WALK' && previous.includes(away)) return [];
      return [away];
    }
    if (rollAdvance > 0) return [];
    if (!funded && (gap > minimum+85 || rolling)) return null;
    if (self.state === 'RSI_DASH') return [];
    const readyFacing = escapeStep ? -toward : toward;
    if (self.state === 'RSI_DASH_END' && self.facing === -toward) return [directionKey(toward)];
    return self.facing !== readyFacing ? [directionKey(readyFacing)] : [];
  }
  return {keys,observe,reset};
}
