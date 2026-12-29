import {knightArmorRemaining,retreatArc} from './sparring-armor-standoff.mjs';
import {lineType} from './map-mechanics.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {breakCounterThreat, verticalEscapeKeys} from './sparring-break-standup.mjs';
import {armorWallExit} from './sparring-armor-wall-exit.mjs';

// These are alternative grounded catches in each sparring loadout. If another
// affordable catch is ready, spending neutral on a cooldown wait gains nothing.
const catches = {
  RF: [24010, 24032], LK: [21034, 21011], GM: [28036, 28011],
};
const groundActions = new Set(['RSI_WAIT', 'ESSI_SWORD_WAIT', 'RSI_WALK', 'RSI_DASH', 'RSI_DASH_END',
  'RSI_JUMP_LANDING', 'RSI_DASH_JUMP_LANDING']);
const maxWait = 42, reengageFrames = 90;

function catchAlmostReady(self, availability) {
  const ids = catches[self.professionId];
  if (!ids || !availability || !ids.some(id => self.cooldowns?.[id] > 0 && self.cooldowns[id] <= .75)) return false;
  let returning = false;
  for (const [slot, entry] of (self.loadout ?? []).entries()) {
    if (!ids.includes(entry?.skillId)) continue;
    const skill = availability(slot);
    if (skill?.available) return false;
    if (skill?.reason === 'cooldown' && skill.cooldownRemaining > 0 && skill.cooldownRemaining <= .75) returning = true;
  }
  return returning;
}

function waitReason(self, opponent, availability) {
  const awake = self.awakening;
  // Gauge measures progress toward the next orb. At three stocked orbs it
  // resets to zero; the "full" flag describes the current transformation.
  if (awake?.remaining > 0 && awake.remaining <= 2 && (awake.orbs === 3 || awake.gauge >= 85)) return 'awakening';
  return catchAlmostReady(self, availability) ? 'cooldown' : null;
}

// Stay on the current authored surface. Its start-to-end direction is also
// the native RIGHT key's direction on a diagonal deck.
function floorSpace(self, opponent, map) {
  const floorId = self.lineId ?? self.lastTouchLineId;
  const line = map?.lines?.find(row => row.lineId === floorId);
  if (!line || ![0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(lineType(line))) return null;
  const on = line.nativeFields?.ENABLE ?? line.ENABLE;
  if ([0, false, 'FALSE'].includes(on?.symbol ?? on?.$symbol ?? on)) return null;
  const [x, y, z] = line.start;
  const dx = line.end[0] - x, dy = line.end[1] - y, dz = line.end[2] - z;
  const length = Math.hypot(dx, dy, dz);
  if (!length) return null;
  const along = actor => ((actor.x - x) * dx + (actor.y - y) * dy + (actor.z - z) * dz) / length;
  const position = along(self), offset = along(opponent) - position;
  if (position < 0 || position > length) return null;
  const targetAhead = offset > 0 || offset === 0 && opponent.facing === -1;
  return {line, gap:Math.abs(offset), away:targetAhead ? 'LEFT' : 'RIGHT',
    room:targetAhead ? position : length - position, length};
}

function supportsDropAt(line, x, z) {
  const width = line.end[0]-line.start[0];
  if (width <= 0 || x < line.start[0] || x > line.end[0]) return false;
  const fraction = (x-line.start[0])/width;
  const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
  return ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) &&
    Math.abs(z-line.start[2]-(line.end[2]-line.start[2])*fraction) < 35;
}

function lowerDeckDuringArmoredChase(self, opponent, map, space, direction) {
  const {line,gap,room} = space;
  if (self.professionId !== 'LK' || opponent.professionId !== 'GM' ||
      !self.grounded || self.state !== 'RSI_DASH' || opponent.state !== 'RSI_DASH_JUMP' ||
      opponent.grounded || opponent.lastTouchLineId !== self.lineId || opponent.skillId != null ||
      opponent.facing !== direction || self.vx*direction <= 0 || opponent.vy > -250 ||
      (opponent.vx-self.vx)*direction < 260 || gap < 435 || gap > 790 ||
      opponent.mp < 70 || room < 215 || room > 365 ||
      Math.abs(opponent.z-self.z) > 35 || opponent.y-self.y < 220 ||
      line.end[0] <= line.start[0] || Math.abs(line.end[1]-line.start[1]) > 8 ||
      Math.abs(line.end[2]-line.start[2]) > 35) return false;
  const canDown = line.nativeFields?.CAN_DOWN;
  if ([false,0,'FALSE'].includes(canDown?.symbol ?? canDown?.$symbol ?? canDown)) return false;
  const entryX = self.x+self.vx/60;
  // The input is processed after movement. A jump-up line can seed the drop
  // before the fighter drifts onto the shallow normal deck.
  const hasDropSupport = map.lines.some(lower => lower !== line &&
    (normalFloor(lower) || ['LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(lower))) &&
    Math.max(lower.start[1],lower.end[1]) < self.y-45 && supportsDropAt(lower,entryX,self.z));
  if (!hasDropSupport) return false;
  return map.lines.some(lower => {
    if (lower === line || !normalFloor(lower) || Math.abs(lower.end[1]-lower.start[1]) > 8 ||
        Math.abs(lower.end[2]-lower.start[2]) > 35) return false;
    const fall = self.y-(lower.start[1]+lower.end[1])/2;
    if (fall < 170 || fall > 275) return false;
    // Dash jump restores the outward air speed after the initial 45-unit drop.
    const landing = self.x+self.vx*1.6*Math.sqrt(2*(fall-45)/8800);
    return landing >= lower.start[0]+95 && landing <= lower.end[0]-95 &&
      supportsDropAt(lower,landing,self.z);
  });
}

function canTakeUpperShelter(self, opponent, map, {line,gap,room}, direction) {
  const height = opponent.y-self.y;
  if (self.professionId !== 'LK' || opponent.professionId !== 'LK' ||
      self.state !== 'RSI_DASH' || !self.grounded || self.animationTime > .04 ||
      self.canNotJumpTime > 0 || self.superArmor || self.invincible ||
      opponent.grounded || opponent.facing !== direction || opponent.vx*direction < 300 ||
      opponent.state !== 'RSI_JUMP_COMBO_Z' || opponent.animationTime > .05 ||
      opponent.lastTouchLineId !== line.lineId || opponent.lineId === line.lineId ||
      gap > 150 || room < 150 || room > 300 || Math.abs(self.z-opponent.z) > 35 ||
      height < 35 || height > 120 || opponent.vy > -850) return false;
  const upper = map.lines.find(candidate=>candidate.lineId === opponent.lineId);
  if (!normalFloor(upper) || Math.abs(upper.end[1]-upper.start[1]) > 8 ||
      !supportsDropAt(upper,self.x,self.z) || !supportsDropAt(upper,self.x+direction*115,self.z)) return false;
  const rise = upper.start[1]-self.y;
  return rise >= 140 && rise <= 245;
}

function canJumpOverArmoredDashZ(self, opponent, map, {line,gap,room}, direction) {
  if (self.professionId !== 'LK' || opponent.professionId !== 'GM' ||
      self.state !== 'RSI_WAIT' || !self.grounded || self.canNotJumpTime > 0 || self.invincible || self.superArmor ||
      !opponent.grounded || opponent.lineId !== line.lineId || opponent.facing !== direction ||
      opponent.state !== 'RSI_DASH_COMBO_Z' || opponent.animationTime > 1/120 || opponent.vx*direction < 680 ||
      Math.abs(self.y-opponent.y) > 35 || Math.abs(self.z-opponent.z) > 35 ||
      gap < 365 || gap > 475 || room >= 130) return false;
  return map.lines.some(upper => {
    if (upper === line || !normalFloor(upper) || Math.abs(upper.end[1]-upper.start[1]) > 8 ||
        !supportsDropAt(upper,self.x,self.z)) return false;
    const rise = upper.start[1]-self.y;
    return rise >= 240 && rise <= 280 && upper.start[0]+90 <= self.x && upper.end[0]-90 >= self.x;
  });
}

export function canThreatenMortalBlow(opponent) {
  return opponent.professionId==='LK' && opponent.mp>=(opponent.wayOfSword?.state===2?70:100) &&
    !(opponent.cooldowns?.[21034]>.35) && opponent.loadout?.some(slot=>slot?.skillId===21034);
}

// Jump out toward the overlapping side shelf before a protected
// knight has time to finish a dash Z across the lower deck.
function climbSideShelf(self,foe,map,space,previous) {
  if (foe.professionId!=='LK' || !foe.grounded || !self.grounded || !map?.lines ||
      self.lineId!==foe.lineId || self.superArmor || self.skillId!=null || foe.skillId!=null ||
      self.hp<=0 || foe.hp<=0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      self.invincible || self.forceInvincible>0 || !(self.animationTime>=.42) || self.canNotJumpTime>0 || previous.length ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) ||
      Math.abs(self.vx)>5 || Math.abs(foe.vx)>5 || Math.abs(self.y-foe.y)>15 ||
      space.gap<335 || space.gap>690 || space.room>80) return null;
  // Straight Up preserves the jump. Holding a direction from rest
  // requests Walk instead. Air steering can use the new shelf on ascent.
  const time=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
  if (!(time>.22)) return null;
  const dir=space.away==='LEFT'?-1:1;
  const floor=space.line;
  if (foe.facing!==dir || floor[dir>0?'nextLine':'beforeLine']!==-1) return null;
  const shelf=surfaceBelow(map,self.x,self.y+345,self.z,25);
  if (!normalFloor(shelf) || shelf.start[1]-self.y<180 || shelf.start[1]-self.y>260 ||
      Math.abs(shelf.start[1]-shelf.end[1])>8 ||
      (shelf[dir>0?'end':'start'][0]-self.x)*dir<310 ||
      surfaceBelow(map,self.x+dir*195,self.y+345,self.z,25)!==shelf) return null;
  return ['UP'];
}

// Keep the run through the bottom of a ramp when the linked lower lane
// leads to a reachable shelf. A long Iron Body chase can punish braking
// here. Recheck both the chase and the landing at the takeoff window.
function downhillShelf(self,foe,map,{line,gap,away,room},direction,previous) {
  if (self.professionId!=='RF' || foe.professionId!=='LK' || !self.grounded || !foe.grounded ||
      self.state!=='RSI_DASH' || foe.state!=='RSI_DASH' || self.vx*direction<=600 ||
      foe.vx*direction<=700 || previous.includes('UP') || self.superArmor ||
      self.invincible || self.forceInvincible>0 || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
      Math.abs(self.z-foe.z)>=35 || gap<400 || gap>=800 || !(foe.mp>=foe.manaBreak?.minimumCharge)) return null;
  const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
  if (!(iron>=1.5)) return null;
  const downhill=l=>l && (l.end[1]-l.start[1])*direction< -85;
  const launch=room>=285 && room<=320;
  if (launch) {
    const ramp=joinedFloor(map,line,-direction);
    if (!downhill(ramp) || ramp.lineId!==foe.lineId) return null;
  } else if (room>=130 || !downhill(line) ||
      (foe.lineId!==line.lineId && joinedFloor(map,line,-direction)?.lineId!==foe.lineId) ||
      !(retreatArc(map,self,direction)?.reach>=450)) return null;
  const lane=launch ? line : joinedFloor(map,line,direction);
  if (!lane || lane.end[0]-lane.start[0]<450 || Math.abs(lane.end[1]-lane.start[1])>=8 ||
      lane[direction>0?'nextLine':'beforeLine']!==-1) return null;
  const [x,y]=direction>0?lane.end:lane.start;
  const at=d=>surfaceBelow(map,x+direction*d,y+345,self.z,25);
  const shelf=at(0);
  if (!normalFloor(shelf) || shelf.start[1]-y<185 || shelf.start[1]-y>255 ||
      Math.abs(shelf.end[1]-shelf.start[1])>=8 || at(290)!==shelf) return null;
  return launch ? [away,'UP'] : [away];
}

// Keep a downhill run across short segments only when the outside end
// leads to a flat shelf. Verify the path back to the lower lane as well.
function outsideShelf(map, lower, direction) {
  if (!normalFloor(lower) || Math.abs(lower.start[1]-lower.end[1])>8 ||
      Math.abs(lower.start[2]-lower.end[2])>25 || joinedFloor(map,lower,direction)) return null;
  const [x,y,z]=direction>0 ? lower.end : lower.start;
  const shelf=surfaceBelow(map,x+direction*200,y+360,z,24);
  if (!normalFloor(shelf) || Math.abs(shelf.start[1]-shelf.end[1])>8 ||
      Math.abs(shelf.start[2]-shelf.end[2])>25 || shelf.start[1]-y<210 || shelf.start[1]-y>270 ||
      !supportsDropAt(shelf,x+direction*350,z) || joinedFloor(map,shelf,direction) ||
      clearDropDeck(map,shelf,-direction,250,25)!==lower) return null;
  return shelf;
}

function knightShelfChase(self,foe,map,space,previous,direction) {
  if (self.professionId!=='LK' || foe.professionId!=='GM' || self.superArmor || self.skillId!=null ||
      foe.skillId!=null || foe.facing!==direction || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      self.buffControls?.dashBlock || Math.abs(self.z-foe.z)>=35) return null;
  const {line,away,room,gap}=space, toward=direction>0?'LEFT':'RIGHT';
  const armor=foe.buffs?.find(b=>b.templateId===542)?.finalizers?.find(f=>f.kind==='time')?.remaining??0;
  if (armor<=.28 || gap<=300 || gap>=940) return null;
  const chasing=foe.vx*direction;
  if (self.grounded && self.state==='RSI_DASH' && self.facing===direction && self.vx*direction>600 &&
      previous.includes(away) && armor>.5 && gap>440 && chasing>=0 && room<=145 && Math.abs(self.y-foe.y)<410) {
    const runway=retreatArc(map,self,direction);
    if (!runway || !outsideShelf(map,[...runway.lines].at(-1),direction)) return null;
    if (room<130 && runway.reach>=460 && runway.lines.size>1) return [away];
    if (room>=95 && runway.reach<165 && !previous.includes('UP') && !self.buffControls?.jumpBlock &&
        !(self.canNotJumpTime>0) && foe.grounded && foe.state==='RSI_DASH' && chasing>550) return [away,'UP'];
    return null;
  }
  // Start the return only against a committed runner directly below
  // this shelf. A delayed chase can leave too little armor time to jump.
  if (self.buffControls?.jumpBlock || armor>=.65 || gap>=580 || chasing<=610 ||
      !(foe.grounded && foe.state==='RSI_DASH' || !self.grounded && foe.state==='RSI_DASH_JUMP')) return null;
  const lower=map.lines.find(l=>l.lineId===(foe.lineId??foe.lastTouchLineId));
  if (outsideShelf(map,lower,direction)!==line) return null;
  if (self.grounded) {
    if (room>=160 || gap<=460 || self.canNotJumpTime>0) return null;
    if (self.state==='RSI_WAIT' && armor>.42 && gap>530) return [toward];
    if (self.facing===direction) return null;
    if (self.state==='RSI_DASH_END' || self.state==='RSI_WALK') return [toward];
    if (self.state==='RSI_DASH') return gap>530 ? [] : [toward,'UP'];
  } else if (self.state==='RSI_DASH_JUMP' && self.facing!==direction && self.vy>0 &&
      self.y-line.start[1]<180 && previous.includes(toward)) return [toward];
  return null;
}

// Give the actual armor window priority over spending, confirms and navigation.
// A timed buff, a trait on a swing and Destruction can all protect the target.
export function armorRetreatKeys(self, opponent, map, previous, crossingSkill) {
  if (!opponent.superArmor) return null;
  if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock) return [];
  const space = floorSpace(self, opponent, map);
  if (!space) return [];
  const climb=climbSideShelf(self,opponent,map,space,previous);
  // A rising knight can follow the same arc while still invincible.
  // Keep the grounded crossing available in that case, instead of
  // committing Raven to a shared landing with no step in the air.
  if (climb && !(self.professionId==='RF' && (opponent.invincible || opponent.forceInvincible>0) &&
      crossingSkill?.())) return climb;
  const {line, gap, away, room} = space;
  const toward = away === 'LEFT' ? 'RIGHT' : 'LEFT';
  const direction = away === 'LEFT' ? -1 : 1;
  const facingOut = self.facing === direction;
  // Use the last bit of rise protection to get off the wall without
  // turning Shadow Step into it. Stop advancing as soon as the pursuer
  // is close enough to threaten the crossing.
  if (self.professionId==='RF' && opponent.professionId==='LK' && self.forceInvincible>.05 &&
      self.grounded && self.facing===-direction && self.lineId===opponent.lineId &&
      (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && opponent.skillId==null &&
      gap>1000 && room<100 && Math.abs(line.end[1]-line.start[1])<=8 &&
      Math.abs(line.end[2]-line.start[2])<=35 && crossingSkill?.()) return [toward];
  if (facingOut && !previous.includes('DOWN') && lowerDeckDuringArmoredChase(self,opponent,map,space,direction))
    return [away,'DOWN'];
  // The armored slash is falling into the lower lane. Jump to its vacated
  // shelf while there is still room to rise clear of a follow-up.
  if (facingOut && previous.includes(away) && !previous.includes('UP') &&
      canTakeUpperShelter(self,opponent,map,space,direction)) return [away,'UP'];
  // Leave the ground at the start of the dash slash. A later jump toward the
  // attacker crosses the moving hit box before reaching the shelf.
  if (facingOut && !previous.includes('UP') && canJumpOverArmoredDashZ(self,opponent,map,space,direction)) return ['UP'];
  const differentFloor = line.lineId !== (opponent.lineId ?? opponent.lastTouchLineId);
  // A projected landing above us is not cover when the pursuer is in
  // the air and can cross the lip before the next descending slash.
  const overhang=self.grounded && !opponent.grounded && opponent.y>self.y &&
    Math.abs(self.z-opponent.z)<35 && gap<360 && room>360 &&
    ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(opponent.state) && opponent.vx*direction>0;
  const sheltered = !overhang && differentFloor &&
    (Math.abs(self.y-opponent.y) >= 265 || Math.abs(self.z-opponent.z) >= 250);
  // An upper ramp leaves room to run underneath the armored chase.
  // Maintain the turn as the pursuer brakes and drops from the ramp.
  if (differentFloor && self.professionId==='RF' && opponent.professionId==='GM' &&
      self.grounded && !self.superArmor && !self.buffControls?.dashBlock && self.skillId==null &&
      ['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) && opponent.skillId==null &&
      Math.abs(self.z-opponent.z)<35 && opponent.y-self.y>=420 && gap<410 &&
      ['RSI_DASH','RSI_DASH_END','RSI_JUMP_DOWN'].includes(opponent.state) &&
      (room<310 && opponent.vx*direction>350 ||
        room<720 && !facingOut && self.state==='RSI_DASH' && previous.includes(toward)) &&
      retreatArc(map,self,-direction)?.reach>=1100) {
    return self.state==='RSI_WALK' && previous.includes(toward) ? [] : [toward];
  }
  // An armored pursuer can drop onto the lower lane with a dash jump.
  // Use the stand-up protection to leave the landing zone before the drop.
  if (sheltered && self.professionId==='RF' && opponent.professionId==='GM' &&
      self.grounded && !self.superArmor && opponent.y-self.y>=265 && Math.abs(self.z-opponent.z)<55 &&
      gap<770 && opponent.skillId==null && opponent.vx*direction>=0 &&
      (self.state==='RSI_WAIT' || self.state==='RSI_WALK' || self.state==='RSI_DASH' && facingOut) &&
      retreatArc(map,self,direction)?.reach>=310) {
    return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
  }
  // A pursuer can run straight around a bend that looks separated in
  // depth. Confirm support under both actors and a reciprocal ground
  // route before giving up the shelter of a genuinely different deck.
  if (sheltered && self.grounded && opponent.grounded && opponent.professionId==='LK' &&
      opponent.state==='RSI_DASH' && opponent.vx*direction>550 && opponent.facing===direction &&
      opponent.skillId==null && Math.abs(self.y-opponent.y)<180 && Math.abs(self.z-opponent.z)>=250 &&
      !self.superArmor && room>=190 && (self.state==='RSI_WAIT'||self.state==='ESSI_SWORD_WAIT'||
        self.state==='RSI_WALK'||self.state==='RSI_DASH'&&facingOut) &&
      Math.hypot(self.x-opponent.x,self.z-opponent.z)<1000 &&
      surfaceBelow(map,self.x,self.y+20,self.z,10)===line &&
      surfaceBelow(map,opponent.x,opponent.y+20,opponent.z,10)?.lineId===opponent.lineId &&
      retreatArc(map,opponent,direction)?.lines.has(line)) {
    return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
  }
  const threat = breakCounterThreat(opponent);
  const reserve = threat === 'command' ? 600 : 1060;
  // Leave the casting lane before the opponent commits. Once an attack starts,
  // use the retreat response for that attack and keep an outward dash.
  if (self.professionId === 'RF' && !differentFloor && threat !== 'command' && gap > 140 && gap < 480 &&
      opponent.skillId == null && opponent.state !== 'RSI_HYPER_MODE' &&
      self.grounded && self.state !== 'RSI_DASH' && groundActions.has(self.state)) {
    const transfer = verticalEscapeKeys(self, line, map, opponent);
    if (transfer) return previous.includes(transfer[0]) ? [] : transfer;
  }
  // With a long, level floor behind the charging knight, turn and
  // cross the slash before it traps Raven at the lip.
  if (self.professionId==='RF' && opponent.professionId==='LK' && !differentFloor && self.grounded &&
      self.state==='RSI_WAIT' && facingOut && opponent.state==='RSI_DASH_COMBO_Z' && opponent.facing===direction &&
      Math.abs(line.end[1]-line.start[1])<8 && room<140 && space.length-room>=670 && gap>190 && gap<365 && Math.abs(self.z-opponent.z)<35) {
    const key=crossingSkill?.();
    if(key&&!previous.includes(key))return [toward,key];
  }
  // A slope joined to a wide crest is not a ledge. Braking on the
  // approach gives a knight chasing with armor a free falling Z.
  if (room<130 && facingOut && self.professionId==='RF' && opponent.professionId==='LK' &&
      self.grounded && (self.state==='RSI_DASH' || self.state==='RSI_WAIT') &&
      !self.superArmor && !self.invincible && !(self.forceInvincible>0) && !previous.includes('UP') &&
      !(self.canNotJumpTime>0) && !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock &&
      !opponent.grounded && opponent.state==='RSI_JUMP_UP' && opponent.facing===direction &&
      opponent.vx*direction>350 && opponent.vy>500 && opponent.mp>=opponent.manaBreak?.minimumCharge &&
      Math.abs(self.z-opponent.z)<35 && gap>250 && gap<700) {
    const next=joinedFloor(map,line,direction);
    if (next && retreatArc(map,self,direction)?.reach>=900) {
      const rise=(line.end[1]-line.start[1])*direction;
      const grade=(next.end[1]-next.start[1])*direction;
      const armor=knightArmorRemaining(opponent);
      if (rise>8 && Math.abs(grade)<=8 && next.end[0]-next.start[0]>=450 &&
          self.vx*direction>600 && previous.includes(away) && self.state==='RSI_DASH' &&
          opponent.y>=self.y && opponent.y-self.y<220 && armor>=1)
        return [away,'UP'];
      // If the knight jumps again as Raven lands on the far edge, start
      // a new dash jump over the downhill run while the gap is still wide.
      if (Math.abs(rise)<=8 && grade< -8 && line.end[0]-line.start[0]>=450 &&
          opponent.y>self.y && gap>400 && armor>=.5)
        return self.state==='RSI_DASH' ? [away,'UP'] : [away];
    }
  }
  const downhill=facingOut && room<=320 && downhillShelf(self,opponent,map,space,direction,previous);
  if (downhill) return downhill;
  const canCross = !differentFloor && opponent.grounded && gap < 320 && space.length-room > gap+230 &&
    !opponent.invincible && !(opponent.forceInvincible > 0);
  if (!self.grounded && canCross && !previous.includes(away) && (previous.includes('UP') || previous.includes(toward)) &&
      self.state.startsWith('RSI_JUMP_'))
    return [toward];
  // A deck overhead stops the charge but will not stop the next jump.
  // Use the joined uphill lane while GM is still protected. Leave enough
  // time to brake and face her before the timed armor wears off.
  if (sheltered && self.professionId==='RF' && opponent.professionId==='GM' &&
      self.grounded && opponent.grounded && self.y-opponent.y>=265 && self.y-opponent.y<=440 &&
      !self.superArmor && !self.buffControls?.dashBlock && !self.skillId && !self.manaBreak?.active &&
      !self.manaBreak?.pendingDown && Math.abs(self.z-opponent.z)<30 && gap<780 &&
      (self.state==='RSI_WAIT' || self.state==='RSI_WALK' || self.state==='RSI_DASH' && facingOut) &&
      (opponent.skillId===28206 && opponent.state==='ESI_A_SGM_DRASTIC_CHARGE_END' ||
       opponent.skillId==null && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(opponent.state))) {
    const armor=opponent.buffs?.find(b=>b.templateId===542)?.finalizers?.find(f=>f.kind==='time');
    if (armor?.remaining>.125 && retreatArc(map,self,direction)?.reach>=920)
      return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
  }
  // A single dash jump clears the short intermediate treads. Require
  // a broad lower landing beyond them before giving up the high ground.
  if (self.professionId==='GM' && opponent.professionId==='LK' && self.grounded &&
      !self.superArmor && !self.skillId && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
      !self.manaBreak?.active && !self.manaBreak?.pendingDown && !(self.canNotJumpTime>0) && facingOut &&
      differentFloor && opponent.grounded && opponent.skillId==null && opponent.y-self.y>=200 &&
      opponent.y-self.y<=260 && Math.abs(self.z-opponent.z)<30 && gap>420 && gap<740 && room<125 &&
      opponent.facing===direction && opponent.vx*direction>=0 && space.length<400) {
    const ledge=d=>surfaceBelow(map,self.x+direction*d,self.y-40,self.z,24);
    const lower=ledge(180),far=ledge(890);
    if (normalFloor(lower) && self.y-lower.start[1]>=210 && self.y-lower.start[1]<=265 &&
        normalFloor(far) && far===ledge(740) && self.y-far.start[1]>=640 && self.y-far.start[1]<=750) {
      if (self.state==='RSI_DASH' && !previous.includes('UP')) return [away,'UP'];
      if (self.state==='ESSI_SWORD_WAIT' || self.state==='RSI_WALK')
        return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
    }
  }
  const shelfChase=knightShelfChase(self,opponent,map,space,previous,direction);
  if (shelfChase) return shelfChase;
  if (sheltered || gap >= reserve || room < 130) {
    if (!sheltered && gap < reserve && room < 130 && self.grounded) {
      const exit = verticalEscapeKeys(self, line, map, opponent);
      if (exit) return previous.includes(exit[0]) ? [] : exit;
      const jump = armorWallExit(self,opponent,space,previous);
      // At the wall an early jump can strand Raven above Mortal Blow.
      // Keep the grounded crossing available through the screen stop.
      if (jump && !(self.professionId==='RF' && !differentFloor && !facingOut &&
          canThreatenMortalBlow(opponent) && crossingSkill?.())) return jump;
      if (canCross && groundActions.has(self.state) && !previous.includes('UP')) {
        if (!facingOut && space.length-room >= 480) {
          const key = crossingSkill?.();
          if (key && !previous.includes(key)) return [key];
        }
        return self.state === 'RSI_WAIT' || self.state === 'ESSI_SWORD_WAIT' ? ['UP'] : [toward,'UP'];
      }
    }
    // Releasing a dash can slide off the lip; turn on the first recovery tick.
    return facingOut && self.state === 'RSI_DASH_END' ? [toward] : [];
  }
  if (self.state === 'RSI_DASH' && !facingOut) return [];
  // Grounded Mega Drill travels horizontally; jumping away also clears its pulses.
  if (opponent.skillId === 24203 && !differentFloor && gap < 320 && room > 175 &&
      self.grounded && groundActions.has(self.state)) {
    return opponent.animationTime >= .09 && !previous.includes('UP') ? [away,'UP'] : [away];
  }
  if (self.state === 'RSI_WALK' && previous.includes(away)) return [];
  return [away];
}

export function createSparringDisengage(skillAvailability) {
  let episode, nextAttempt;
  function reset() { episode = null; nextAttempt = 0; }
  function finish(frame) {
    if (episode) nextAttempt = frame + reengageFrames;
    episode = null;
    return null;
  }
  reset();
  return {reset, keys(self, opponent, map, frame) {
    if (frame < nextAttempt) return null;
    if (self.hp <= 0 || opponent.hp <= 0 || !groundActions.has(self.state) || self.hitStop > 0 ||
        self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock ||
        /^RSI_(DAMAGE_|STANDUP_)/.test(opponent.state)) return finish(frame);
    if (episode && frame - episode.start >= maxWait) return finish(frame);
    const reason = waitReason(self, opponent, skillAvailability);
    if (!reason || (episode && reason !== episode.reason)) return finish(frame);
    if (!self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId) return finish(frame);
    const space = floorSpace(self, opponent, map);
    if (!space || space.gap < 55 || (episode && space.away !== episode.away)) return finish(frame);
    if (!episode) {
      if (space.gap > (reason === 'cooldown' ? 355 : 455) || space.room < 135) return null;
      episode = {reason, away: space.away, start: frame, hold: false};
    }
    // Stop early enough to absorb native dash recovery before an unconnected
    // endpoint, fixed wall or drop. In melee at a boundary resume combat.
    const inward = space.away === 'LEFT' ? 'RIGHT' : 'LEFT';
    const movingOut = self.facing === (space.away === 'LEFT' ? -1 : 1);
    if (space.room < 115 && space.gap < 245 && !movingOut) return finish(frame);
    if (space.gap >= 455 || space.room < 115) episode.hold = true;
    else if (space.gap < 365) episode.hold = false;
    if (episode.hold) {
      // Releasing a native dash enters a sliding DashEnd. Turn it into a
      // walk facing the opponent before idling, or it can slide off the deck.
      if (movingOut && (self.state === 'RSI_DASH_END' || self.state === 'RSI_WALK')) return [inward];
      return [];
    }
    // Two distinct key presses start a real dash. A held key then continues it.
    return frame === episode.start + 1 ? [] : [space.away];
  }};
}


// Let a lower landing carry LK under a funded approach before trying to climb.
export function createLkThreatenedClimb() {
  let exit = null;
  const criticalDive = 28036;
  const diveReady = opponent => opponent.mp >= 70 && (opponent.cooldowns?.[criticalDive] ?? 0) <= 0 &&
    opponent.loadout?.some(slot => slot?.skillId === criticalDive);

  function keys(self, opponent, map) {
    if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
        self.buffControls?.inputBlock || self.skillId != null) {
      exit = null;
      return null;
    }
    if (exit) {
      const sliding = self.grounded && self.lineId === exit.origin && self.vx*exit.direction > 0;
      const dropping = !self.grounded && self.state === 'RSI_JUMP_DOWN' &&
        self.lastTouchLineId === exit.lower && self.y > exit.height - 50;
      if (sliding || dropping) return [];
      // If braking stops short of the lip, let the threat close before
      // trying to reach the upper deck. A stationary opponent can wait too.
      if (exit.waitAtLip && self.grounded && self.lineId === exit.origin &&
          self.state === 'RSI_WAIT' && self.animationTime < .72 && opponent.grounded &&
          opponent.lineId === exit.upper && opponent.facing === -exit.direction && diveReady(opponent) &&
          (opponent.x-self.x)*exit.direction > 165) return [];
      exit = null;
    }

    const dx = opponent.x-self.x, direction = Math.sign(dx), gap = Math.abs(dx);
    const speed = self.vx*direction, rise = opponent.y-self.y;
    if (self.state !== 'RSI_JUMP_LANDING' || !self.grounded || !opponent.grounded ||
        self.superArmor || opponent.professionId !== 'GM' || opponent.state !== 'RSI_DASH' ||
        opponent.facing !== -direction || self.facing !== direction || opponent.vx*direction > -650 ||
        !diveReady(opponent) ||
        self.lineId === opponent.lineId || gap < 760 || gap > 1010 || speed < 350 || speed > 640 ||
        rise < 165 || rise > 295 || Math.abs(opponent.z-self.z) > 35) return null;

    const origin = map?.lines?.find(line => line.lineId === self.lineId);
    const upper = map?.lines?.find(line => line.lineId === opponent.lineId);
    if (!normalFloor(origin) || !normalFloor(upper) ||
        Math.abs(origin.start[1]-origin.end[1]) > 8 || Math.abs(origin.start[2]-origin.end[2]) > 30 ||
        Math.abs(upper.start[1]-upper.end[1]) > 8 || Math.abs(upper.start[2]-upper.end[2]) > 30) return null;
    const edge = direction > 0 ? origin.end[0] : origin.start[0];
    const room = (edge-self.x)*direction;
    const stoppingDistance = speed*speed/4000+speed/120;
    if (room < 0 || room+4 > stoppingDistance+18 || !supportsDropAt(upper,edge,self.z)) return null;

    const lower = map.lines.find(line =>
      (normalFloor(line) || ['LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(line))) &&
      Math.max(line.start[1],line.end[1]) <= self.y-340 && Math.min(line.start[1],line.end[1]) >= self.y-1000 &&
      supportsDropAt(line,edge+direction*125,self.z));
    if (!lower) return null;
    exit = {origin:origin.lineId,upper:upper.lineId,lower:lower.lineId,height:self.y,direction,
      waitAtLip:room+4 > stoppingDistance};
    return [];
  }

  return {keys,reset(){exit = null;}};
}
