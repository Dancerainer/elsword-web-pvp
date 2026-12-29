import {lineMotionBasis, lineType} from './map-mechanics.mjs';
import {createRfSparringDescent} from './rf-sparring-descent.mjs';
import {joinedFloor, normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';
import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {afterCancel} from './skill-command-cancels.mjs';
import {breakCounterThreat} from './sparring-break-standup.mjs';

// If Annihilation is four or fewer charge ticks from full, the
// queued ZZX can draw the counter before Power Assault even hits.
// Annihilation uses its own charge and does not require 100 MP.
export function keepZzxAgainstAnnihilation(self,foe) {
  return self.state==='RSI_COMBO_ZZX' && self.grounded && self.lineId!=null &&
    foe.professionId==='GM' && foe.wayOfSword?.state===-2 &&
    foe.sourceElesisBreakCharge>=1800 && !foe.manaBreak?.noDetonation &&
    foe.grounded && self.lineId===foe.lineId && (foe.x-self.x)*self.facing>0 &&
    Math.hypot(foe.x-self.x,foe.z-self.z)<160 && Math.abs(foe.y-self.y)<90 && Math.abs(foe.z-self.z)<25;
}

// Keep a committed jab across a change of floor. A drive can pass
// under the airborne target before the next punch. On a bend the
// blades can still meet even when the two world Z positions differ.
export function keepCrossFloorJab(self,foe,map) {
  if (self.state!=='RSI_COMBO_Z' || !self.grounded || self.lineId==null ||
      foe.grounded || foe.lastTouchLineId==null || foe.lastTouchLineId===self.lineId ||
      !['RSI_DAMAGE_AIR_SMALL','RSI_DAMAGE_AIR_DOWN'].includes(foe.state) ||
      !map?.lines || !(foe.y>self.y) || foe.y-self.y>115) return false;
  const gap=(foe.x-self.x)*self.facing;
  if (!(gap>0 && gap<=120) || Math.abs(foe.z-self.z)>70) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const landing=surfaceBelow(map,foe.x,foe.y+10,foe.z,25);
  if (!normalFloor(floor) || !normalFloor(landing) || landing.lineId!==foe.lastTouchLineId) return false;
  const edge=floor[self.facing>0?'end':'start'][0];
  return (foe.x-edge)*self.facing>=0 && (edge-self.x)*self.facing>=0;
}

// A low health percentage does not guarantee a kill on the first hit
// of a multi-hit skill. Keep a command that is about to trigger a paid
// break. Leave a near-death target or an uncertain aerial pickup alone.
export function canCollectBreak(self,foe,map) {
  const bar=foe.manaBreak;
  // An Archenemy pulse can leave a buffered launcher a few ticks from
  // release. Keep it against a charging, fortified GM if the first two
  // Power Assault hits are unlikely to kill. The third hit can still crit.
  const buffered=self.state==='RSI_COMBO_ZZX' && (self.sourceCommandFlags&1) &&
    self.stats?.criticalRate<100 && foe.professionId==='GM' && foe.grounded &&
    foe.hp>=foe.hpMax*.045 && bar?.canCharge && foe.buffs?.some(buff=>
      buff.templateId===230 && buff.finalizers?.some(t=>t.kind==='time' && t.remaining>=.55));
  // A landing jab can fund the defender's break. Follow it with ZZ
  // instead of paying for a multi-hit drive that can be interrupted
  // after one hit. Keep the same read when the knight touches down.
  const landing=['RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(self.state) &&
    foe.professionId==='LK' && foe.state==='RSI_DAMAGE_SMALL_BACK' &&
    (foe.grounded || foe.vy< -900 && foe.y>self.y) &&
    foe.hp>foe.hpMax*.015 && bar?.minimumCharge>0 && bar.charge>=bar.minimumCharge*.95;
  // At touchdown a dash jab can collect a funded break a little
  // farther uphill than a standing Z. Keep the ordinary jab limit
  // on flat ground or if the target has stopped charging.
  const uphill=self.state==='RSI_JUMP_LANDING' && foe.grounded &&
    foe.state==='RSI_DAMAGE_SMALL_FRONT' && foe.y>self.y && bar?.canCharge &&
    bar.minimumCharge>0 && bar.charge>=.95*bar.minimumCharge;
  // At the end of Drill the uphill knockback can settle just outside
  // the usual range. Keep the walk into Z if the knight can already
  // break the first punch and has enough HP to survive it.
  const drill=self.state==='RSI_A_RF_MEGADRILL_BREAK' && foe.professionId==='LK' &&
    foe.grounded && foe.state==='RSI_DAMAGE_BIG_BACK' && foe.y>self.y &&
    foe.hp>foe.hpMax*.04 && bar?.canCharge && bar.charge>=bar.minimumCharge;
  // A jab on a descending seam can give GM the last few MP for
  // a break. Keep the free string across a connected floor only.
  if (map?.lines && bar?.minimumCharge>0 && !bar.noDetonation &&
      !foe.buffControls?.manaBreakBlock && foe.professionId==='GM' &&
      self.grounded && foe.grounded && self.lineId!=null && foe.lineId!=null &&
      self.lineId!==foe.lineId && self.y>foe.y && self.y-foe.y<60 &&
      Math.abs(foe.z-self.z)<25 && (foe.x-self.x)*self.facing>0 &&
      Math.abs(foe.x-self.x)<=150 && /^RSI_DAMAGE_SMALL_/.test(foe.state) &&
      foe.hp>6500 && foe.mp>=bar.minimumCharge-6 && bar.charge>=bar.minimumCharge*.9) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && joinedFloor(map,floor,self.facing)?.lineId===foe.lineId) return true;
  }
  return (landing || foe.hp>foe.hpMax*.02) && self.grounded && self.lineId!=null &&
    (foe.x-self.x)*self.facing>0 && Math.abs(foe.x-self.x)<=(drill ? 195 : uphill ? 165 : 150) &&
    Math.abs(foe.y-self.y)<110 && Math.abs(foe.z-self.z)<25 &&
    (foe.grounded ? foe.lineId===self.lineId :
      foe.lastTouchLineId===self.lineId && foe.vy<0) &&
    bar?.minimumCharge>0 && foe.mp>=bar.minimumCharge && bar.charge>=bar.minimumCharge*(buffered ? .75 : .9) &&
    !bar.noDetonation && !foe.buffControls?.manaBreakBlock;
}

const opener = 'RSI_COMBO_Z';
const finisher = 'RSI_COMBO_ZZXX';
const airStrike = 'RSI_JUMP_COMBO_X';
const groundFollowups = new Map([
  [opener, 'Z'],
  ['RSI_COMBO_ZZ', 'X'],
  ['RSI_COMBO_ZZX', 'X'],
]);

// At a split in a diagonal lane the launcher can deposit the defender
// on the high deck after the attacker has already fallen to the low one.
// Keep the next jab on the original floor while its cancel still fits.
function splitJab(self,foe,map,near=false) {
  if (foe.professionId!=='GM' || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || !/^RSI_DAMAGE_SMALL_/.test(foe.state) || !map?.lines ||
      foe.knockdown?.activated || foe.manaBreak?.pendingDown || Math.abs(foe.vx)>35) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId),dir=self.facing;
  if (!normalFloor(floor) || joinedFloor(map,floor,dir) || Math.abs(floor.start[1]-floor.end[1])>5) return false;
  const [ax,,az]=lineMotionBasis(self,map).direction;
  const [x,y,z]=dir>0?floor.end:floor.start;
  const gap=dir*((foe.x-self.x)*ax+(foe.z-self.z)*az);
  const room=dir*((x-foe.x)*ax+(z-foe.z)*az);
  // Leave the short push into dash jump Z alone. This detour covers
  // the wider diagonal approach where the final X crosses the lip.
  if (Math.abs(az)<=.15 || gap<45 || gap>130 || (near ? room<35 || room>=90 : room<90 || room>155) ||
      Math.abs((foe.x-self.x)*az-(foe.z-self.z)*ax)>15) return false;
  const sample=(d,h)=>surfaceBelow(map,x+ax*dir*d,y+h,z+az*dir*d,25);
  const higher=sample(100,350),lower=sample(100,0);
  return normalFloor(higher) && higher===sample(245,350) && higher.start[1]-y>=180 &&
    higher.start[1]-y<=290 && normalFloor(lower) && lower===sample(200,0) && y-lower.start[1]>=180;
}

function wideRestartGap(self, opponent) {
  return self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
    Math.abs(self.y-opponent.y) < 35 && Math.abs(self.z-opponent.z) < 40 &&
    /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(opponent.state) ?
    (opponent.x-self.x)*self.facing : 0;
}

// At the foot of an ascending step, ZZX pushes the opponent off the
// current floor. ZZXX then lifts them onto the upper deck while Raven
// falls below it. With a nearly full bar, pin them with ZZ until they
// break or the regular spender can use the excess MP.
function aboveLip(self,opponent,map,gap) {
  if (gap<=40 || gap>=120 || !(self.mp>=self.mpMax*.90) || !map?.lines) return false;
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      joinedFloor(map,floor,self.facing)) return false;
  const lip=(self.facing>0 ? floor.end : floor.start)[0];
  const room=(lip-opponent.x)*self.facing;
  if (room<0 || room>90) return false;
  return map.lines.some(line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
    Math.abs(line.start[2]-self.z)<=35 && Math.abs(line.end[2]-self.z)<=35 &&
    line.start[1]-self.y>=220 && line.start[1]-self.y<=260 &&
    Math.abs((self.facing>0 ? line.start : line.end)[0]-lip)<=12 &&
    line.end[0]-line.start[0]>=350);
}

function jabRestartCancel(self, opponent, combatProfile, margin = .15) {
  const attack = combatProfile?.(self)?.states?.[self.state];
  const reaction = combatProfile?.(opponent)?.states?.[opponent.state];
  const cancel = attack?.raw?.BWALK_CANCEL_AFTER;
  const duration = reaction?.clip?.durationSeconds;
  if (!(cancel >= 0 && cancel < attack.clip.durationSeconds && duration > 0)) return null;
  const wait = Math.max(0,cancel-self.animationTime)/actionAnimationSpeed(self,attack);
  const stun = (duration - Math.max(duration/10,.03) - opponent.animationTime) /
    actionAnimationSpeed(opponent,reaction);
  return stun-wait >= margin ? cancel : null;
}

// A launcher at a split ledge can put the victim on the deck above
// while Raven drops two floors. Step through the lip with 2X after ZZ
// instead. Check both the takeoff support and the projected pickup lane.
export function splitLedgeDrop(self, foe, map) {
  if (!self.grounded || !foe.grounded || self.lineId == null || self.lineId !== foe.lineId ||
      foe.professionId !== 'LK' || !/^RSI_DAMAGE_SMALL_/.test(foe.state) ||
      foe.manaBreak?.pendingDown || foe.knockdown?.activated || self.canNotJumpTime > 0 ||
      Math.abs(foe.vx) > 35 || !map?.lines) return null;
  const floor = map.lines.find(line=>line.lineId===self.lineId);
  const sign = self.facing;
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 1 ||
      joinedFloor(map,floor,sign)) return null;
  const down = floor.nativeFields?.CAN_DOWN ?? floor.CAN_DOWN;
  if ([false,0,'FALSE'].includes(down?.symbol ?? down?.$symbol ?? down)) return null;
  const [x,y,z] = sign>0 ? floor.end : floor.start;
  const [ax,,az] = lineMotionBasis(self,map).direction;
  const gap = ((foe.x-self.x)*ax + (foe.z-self.z)*az)*sign;
  const room = ((x-foe.x)*ax + (z-foe.z)*az)*sign;
  if (!(gap>=60 && gap<=110 && room>=0 && room<=36) ||
      Math.abs((foe.x-self.x)*az-(foe.z-self.z)*ax)>12) return null;
  const below = (distance,height=y)=>surfaceBelow(map,x+ax*sign*distance,height,z+az*sign*distance,25);
  const lower = below(20), upper = below(200,y+380);
  if (!normalFloor(lower) || !normalFloor(upper) || upper.start[1]-y<185 || upper.start[1]-y>275 ||
      Math.abs(lower.end[1]-lower.start[1])>5 || y-lower.start[1]<320 || y-lower.start[1]>350 ||
      below(75)!==lower || below(125)!==lower || below(185)!==lower) return null;
  const underfoot = surfaceBelow(map,self.x,y,self.z,25);
  if (!normalFloor(underfoot) || underfoot!==lower && joinedFloor(map,lower,-sign)!==underfoot) return null;
  return {sign,source:self.lineId,lower:lower.lineId,delay:room>20 ? 2 : 0};
}

// Estimate where the spike will land from the preceding grounded ZZX contact.
// Only flat floors in both fighters' lane support this estimate.
export function spikeWouldLosePickup(self, opponent, map) {
  if (!map?.lines || !self.grounded || !opponent.grounded || ![1,-1].includes(self.facing) ||
      ![self.x,self.y,self.z,opponent.x,opponent.z].every(Number.isFinite) || Math.abs(self.z-opponent.z)>45) return false;
  const landingX = opponent.x + self.facing * 420;
  let distantShelf = false;
  for (const line of map.lines) {
    const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
    if ([false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
        ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line)) || line.lineId===self.lineId) continue;
    const {start,end} = line;
    const rise = start[1]-self.y;
    if (rise<180 || rise>380 || Math.abs(end[1]-start[1])>10) continue;
    if (Math.min(start[2],end[2])<Math.max(self.z,opponent.z)-45 ||
        Math.max(start[2],end[2])>Math.min(self.z,opponent.z)+45) continue;
    const left = Math.min(start[0],end[0]), right = Math.max(start[0],end[0]);
    if (landingX<left+45 || landingX>right-45) continue;
    const approach = ((self.facing>0?left:right)-self.x)*self.facing;
    if (approach<=0) continue;
    // Measured with the fixed RF kit: up to this entry distance the ordinary
    // launch and the higher aerial X can still reach the same shelf.
    if ((rise<=255 && approach<=380) || (rise>255 && rise<=270 && approach<=330)) return false;
    distantShelf = true;
  }
  return distantShelf;
}

// On a bend, extrapolating the current tangent can put the far end of the
// shelf outside the launch lane. Follow the joined floor to its actual lip.
// Only take the higher X when both fighters can reach the same flat deck.
function shelfBeyondBend(self,foe,map) {
  if (!self.grounded || foe.grounded || foe.state!=='RSI_DAMAGE_AIR_UP' ||
      !map?.lines || self.lineId===foe.lastTouchLineId || foe.vy<=0) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (gap<95 || gap>145 || foe.vx*dir<820 || Math.abs(self.z-foe.z)>45) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const edge=dir>0?'end':'start',entry=dir>0?'start':'end';
  if (!normalFloor(floor) || Math.abs(floor.start[2]-floor.end[2])<10) return null;
  let crossed=false;
  for (let line=floor;line;line=joinedFloor(map,line,dir)) {
    const [x,y,z]=line[edge],distance=(x-self.x)*dir;
    if (distance>265 || Math.abs(y-self.y)>5 || Math.abs(line[entry][1]-self.y)>5 ||
        Math.abs(z-foe.z)>45 || line.end[0]<=line.start[0]) break;
    if (line.lineId===foe.lastTouchLineId) crossed=true;
    if (!crossed || distance<210 || Math.abs(line.start[2]-line.end[2])>6) continue;
    const top=surfaceBelow(map,x+dir*85,y+300,z,25);
    if (!normalFloor(top) || Math.abs(top[entry][0]-x)>8 ||
        Math.abs(top.start[1]-top.end[1])>5 || top.start[1]-y<225 || top.start[1]-y>245 ||
        Math.abs(top.start[2]-z)>15 || Math.abs(top.end[2]-z)>15) continue;
    const landing=foe.x+foe.vx*.30;
    if ((landing-x)*dir<75 || (top[edge][0]-landing)*dir<80) continue;
    return {height:top.start[1],lineId:top.lineId,facing:dir,axisX:1,axisZ:0,lip:x*dir};
  }
  return null;
}

// The low dive can leave RF on the floor below a launched opponent. Commit
// to a higher arc only if both fighters can reach the same platform interior.
function reachablePickupShelf(self, opponent, map) {
  if (!map?.lines || !self.grounded || opponent.state !== 'RSI_DAMAGE_AIR_UP') return null;
  if (![self.x, self.y, self.z, opponent.x, opponent.z, opponent.vx].every(Number.isFinite)) return null;
  // Airborne vx is speed along the launch lane. A flat Besma deck can run
  // diagonally through X and Z while both fighters stay on its centerline.
  const {direction} = lineMotionBasis(self, map);
  const [axisX, , axisZ] = direction[1] === 0 && direction[0] > 0 ? direction : [1, 0, 0];
  const along = (x, z) => (x - self.x) * axisX + (z - self.z) * axisZ;
  const across = (x, z) => (z - self.z) * axisX - (x - self.x) * axisZ;
  const targetDepth = across(opponent.x, opponent.z);
  if (Math.abs(targetDepth) > 45) return null;
  const sharesLane = depth => Math.abs(depth) <= 45 && Math.abs(depth - targetDepth) <= 45;
  const projected = along(opponent.x, opponent.z) + opponent.vx * 0.3;
  for (const line of map.lines) {
    const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
    if ([false, 0, 'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
        ![0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(lineType(line)) || line.lineId === self.lineId) continue;
    const {start, end} = line;
    const rise = start[1] - self.y;
    if (rise < 180 || rise > 270 || Math.abs(end[1] - start[1]) > 10) continue;
    if (!sharesLane(across(start[0], start[2])) || !sharesLane(across(end[0], end[2]))) continue;
    const first = along(start[0], start[2]), last = along(end[0], end[2]);
    const left = Math.min(first, last), right = Math.max(first, last);
    const approach = self.facing > 0 ? left : -right;
    const distance = along(opponent.x, opponent.z) * self.facing;
    const overhead = rise >= 230 && left <= -45 && right >= 45 &&
      distance >= 55 && distance <= 150 && opponent.vx * self.facing >= 500;
    // Use the full-height slash for a tall lip or a shelf already overhead.
    // The low dive can put the victim above RF even on a shorter shelf.
    const blade = rise > 255 || overhead;
    const reachable = blade ? overhead || approach >= -30 && approach <= 305 : approach > 0 && approach < 340;
    // A launch into a closed wall cannot travel past the end of the shelf.
    // Keep the victim in air stun and climb for a standing jab before landing.
    if (overhead && rise>=230 && rise<=245 && Math.abs(axisZ)<.05 &&
        projected*self.facing>(self.facing>0?right:-left)) {
      const base=map.lines.find(item=>item.lineId===self.lineId);
      const end=self.facing>0?'end':'start';
      const room=(line[end][0]-opponent.x)*self.facing;
      // Some walls stop the launch a few units beyond the upper lip.
      // A low spike drops them on that lip while RF is still underneath.
      // Climb without the spike and restart Z before they touch down.
      // The shorter wall pickup needs a face-to-face Raven launch.
      // A rear launch can swap sides on ascent. Against the knight
      // the low swing can miss cleanly and leave the lower jab open.
      if (opponent.professionId==='RF' && opponent.facing===-self.facing &&
          normalFloor(base) && base[self.facing>0?'nextLine':'beforeLine']===-2 &&
          Math.abs(axisZ)<.05 && Math.abs(base[end][0]-opponent.x)<=8 &&
          Math.abs(base[end][0]-line[end][0])<=10 && distance>=60 && distance<=85 &&
          Math.abs(line[end][2]-base[end][2])<12)
        return {height:start[1],lineId:line.lineId,blade:true,nearWall:true,wall:true,facing:self.facing,axisX,axisZ};
      // A short overhanging wall can catch both fighters. Stay off the
      // horizontal input so the ascent does not swap sides at the wall.
      const link=self.facing>0?'nextLine':'beforeLine';
      if (opponent.professionId==='GM' && normalFloor(base) && base[link]===-2 && line[link]===-2 &&
          Math.abs(base[end][0]-line[end][0])<=10 && distance>=95 && room>=55 && room<=105)
        return {height:start[1],lineId:line.lineId,pinned:true};
      if (distance>=95 && normalFloor(base) && Math.abs(base[end][0]-line[end][0])<5 && room>=110 && room<=170 &&
          Math.abs(line[end][0]-(self.facing>0?map.bounds?.max:map.bounds?.min)?.[0])<5)
        return {height:start[1],lineId:line.lineId,blade:true,wall:true,facing:self.facing,axisX,axisZ};
    }
    if (reachable && projected >= left + 45 && projected <= right - 45)
      return {height:start[1], lineId:line.lineId, blade, overhead, axisX, axisZ, facing:self.facing,
        lip:self.facing * (self.x*axisX + self.z*axisZ) + approach};
  }
  return null;
}

function distanceToLip(self, shelf) {
  return shelf.lip - shelf.facing * (self.x*shelf.axisX + self.z*shelf.axisZ);
}

// At 60 Hz the first displacement already uses the reduced speed.
function brakingTravel(speed,drag,limit=Infinity) {
  const ticks=Math.min(limit,Math.floor(speed*60/drag));
  return ticks*(speed-drag*(ticks+1)/120)/60;
}

function lowShelfBeyond(self,map,floor,stop) {
  if (surfaceBelow(map,stop,self.y+395,self.z)!==floor) return null;
  const lip=surfaceBelow(map,stop+self.facing*100,self.y+395,self.z);
  if (!normalFloor(lip) || lip.start[1]-self.y<200 || lip.start[1]-self.y>255 ||
      Math.abs(lip.start[1]-lip.end[1])>8) return null;
  return lip;
}

// A low step can lie inside the dive's range but beyond the unmodified
// launch. Count the free standing pickup only when the two knockbacks
// stop short of that lip. The final choice still uses observed launch data.
export function canJabBeforeLowShelf(self,foe,map,combatProfile) {
  if (foe.professionId!=='LK' || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || foe.state!=='RSI_DAMAGE_BIG_FRONT' ||
      foe.facing!==-self.facing || !(foe.vx*self.facing>=650) ||
      !(foe.knockdown?.now<foe.knockdown?.max*.55) || foe.knockdown.activated ||
      foe.manaBreak?.charge>0 || foe.manaBreak?.pendingDown || foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
      Math.abs(foe.z-self.z)>25) return false;
  const gap=(foe.x-self.x)*self.facing;
  const drag=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  const launch=combatProfile?.(self)?.states?.[finisher]?.raw?.DAMAGE_DATA?.BACK_SPEED_X;
  if (!(gap>0 && gap<=108 && drag>0 && Number.isFinite(drag) && launch>700 && Number.isFinite(launch))) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>10) return false;
  const jab=foe.x+self.facing*brakingTravel(foe.vx*self.facing,drag);
  const stop=jab+self.facing*brakingTravel(launch,drag);
  if (surfaceBelow(map,jab,self.y+395,self.z)!==floor) return false;
  // Keep one full launch tick in reserve until the second hit confirms.
  const lip=lowShelfBeyond(self,map,floor,stop);
  return !!lip && ((self.facing>0?lip.start:lip.end)[0]-stop)*self.facing>=launch/60;
}

// A fast 82X hits on the twentieth motion sample after the lift.
// Predict where the victim crosses the platform on the way down. They
// can still travel one sample before the floor is assigned. The last
// few units matter when RF lands on the original deck below them.
function extraSpikeShelf(self,foe,map,floor,combatProfile,drag) {
  const gravity=combatProfile?.(foe)?.physics?.G_ACCEL;
  const spike=combatProfile?.(self)?.states?.[airStrike]?.raw?.DAMAGE_DATA?.BACK_SPEED_X;
  if (!(gravity>0 && spike>0 && drag>0) || ![gravity,spike,drag].every(Number.isFinite)) return null;
  const ticks=20;
  const crest=foe.y+ticks*(foe.vy-gravity*(ticks+1)/120)/60;
  const touch=foe.x+self.facing*brakingTravel(Math.abs(foe.vx),drag,ticks);
  const limit=touch+self.facing*brakingTravel(spike,drag);
  const lip=surfaceBelow(map,limit,self.y+395,self.z);
  if (!normalFloor(lip) || lip===floor || lip.start[1]-self.y<200 ||
      lip.start[1]-self.y>255 || Math.abs(lip.start[1]-lip.end[1])>8) return null;
  const drop=crest-lip.start[1];
  if (!(drop>0)) return null;
  const fall=Math.ceil((Math.sqrt(1+8*drop*3600/gravity)-1)/2);
  const x=touch+self.facing*brakingTravel(spike,drag,fall+1);
  return surfaceBelow(map,x,self.y+395,self.z)===lip ? lip : null;
}

// If the unmodified launch stops just short of a low shelf, an early
// dive can add enough horizontal knockback to land only the victim on
// it. Let the victim fall into a standing jab on the original floor.
function stopsBeforeLowShelf(self,foe,map,combatProfile) {
  if (!self.grounded || foe.grounded || (foe.professionId!=='LK' && foe.professionId!=='GM') ||
      foe.lastTouchLineId!==self.lineId || foe.state!=='RSI_DAMAGE_AIR_UP' ||
      foe.vx*self.facing<700 || foe.vy<=0 || Math.abs(foe.z-self.z)>25) return false;
  // Airborne motion loses speed before translation on each physics tick.
  // A continuous stopping distance overshoots the lip by half a tick.
  const speed=Math.abs(foe.vx);
  const drag=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  const travel=drag>0 ? brakingTravel(speed,drag) : speed*speed/4000;
  const stop=foe.x+self.facing*travel;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>20) return false;
  const lip=lowShelfBeyond(self,map,floor,stop) ??
    (surfaceBelow(map,stop,self.y+395,self.z)===floor &&
     extraSpikeShelf(self,foe,map,floor,combatProfile,drag));
  if (!lip) return false;
  let overhang=null;
  if (foe.professionId==='GM') {
    // An isolated step can sit above the same floor. Leave a landing
    // beyond it for a spike that carries GM past the far edge.
    const right=self.facing>0;
    const base=floor[right?'end':'start'], upper=lip[right?'start':'end'];
    const far=lip[right?'end':'start'];
    const rise=upper[1]-self.y;
    if (rise>=230 && rise<=245 && (base[0]-far[0])*self.facing>=100 &&
        (far[0]-upper[0])*self.facing>=260 && Math.abs(far[2]-base[2])<=15 &&
        lip[right?'nextLine':'beforeLine']===-1) overhang=lip;
    const kd=foe.knockdown;
    if (floor[right?'nextLine':'beforeLine']!==-1 || !(drag>0) ||
        (!overhang && Math.abs(base[0]-upper[0])>8) || Math.abs(base[2]-upper[2])>15 ||
        !(kd?.now<=kd?.max*.55) || kd.activated || foe.manaBreak?.pendingDown ||
        foe.invincible || foe.superArmor || foe.forceInvincible>0) return false;
  }
  const distance=((self.facing>0?lip.start:lip.end)[0]-stop)*self.facing;
  // With known drag the largest possible final movement is one
  // tick of deceleration. Otherwise keep a full launch tick in reserve.
  const margin=drag>0 ? drag/3600 : speed/60;
  return distance>=margin ? {overhang} : null;
}

// The jab moves the next launch underneath the step. Estimate the forward
// travel up to contact and then through the dive to the first landing
// check. If GM clears the far edge, keep the normal fast fall below.
function delayedDiveHeight(step,self,foe,map,combatProfile) {
  if (!step || !self.grounded || foe.lastTouchLineId!==self.lineId ||
      foe.state!=='RSI_DAMAGE_AIR_UP' || foe.vx*self.facing<700 || Math.abs(foe.z-self.z)>25) return null;
  const drag=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  if (!(drag>0)) return null;
  const travel=brakingTravel(Math.abs(foe.vx),drag,20)+brakingTravel(725,drag,13);
  const target=foe.x+self.facing*travel;
  return surfaceBelow(map,target,self.y+395,self.z)===step ? step.start[1]-130 : null;
}

function launchReachesHigherFloor(self, opponent, map) {
  if (!self.grounded || opponent.grounded || opponent.lastTouchLineId !== self.lineId ||
      opponent.state !== 'RSI_DAMAGE_AIR_UP' || opponent.vy <= 0 ||
      Math.abs(opponent.z-self.z) > 30 || opponent.vx*self.facing < 650) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 10) return false;
  // Estimate the end of the launch before the downward punch adds forward
  // knockback. Check both the shelf beneath that point and its near edge.
  const stopX = opponent.x + opponent.vx*Math.abs(opponent.vx)/4000;
  const peak = opponent.y + opponent.vy**2/8000;
  return map.lines.some(line=>{
    if (line === floor || !normalFloor(line)) return false;
    const [x,y,z] = line.start;
    const [endX,endY,endZ] = line.end;
    const upperX = Math.max(Math.min(x,endX),Math.min(stopX,Math.max(x,endX)));
    const approach = (upperX-stopX)*self.facing;
    if (approach < 0 || approach > 115) return false;
    const along = (upperX-x)/(endX-x);
    const height = y+(endY-y)*along;
    return height-self.y >= 290 && height <= peak-10 &&
      Math.abs(z+(endZ-z)*along-opponent.z) <= 20;
  });
}

// A high deck can run into several short slope segments. Follow the joined
// surfaces from the end of Raven's lunge to the projected landing.
function highLaunchLane(self,opponent,map) {
  const facing=self.facing;
  const gap=(opponent.x-self.x)*facing;
  // A close launch near the edge leaves only enough ground for the
  // end of ZZXX. Starting the dash here would take RF under the deck.
  const close=opponent.professionId==='GM' && gap>=55 && gap<=95;
  if (close) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return null;
    const room=(floor[facing>0?'end':'start'][0]-self.x)*facing;
    if (room<120 || room>190) return null;
  }
  if ((!close && (opponent.professionId!=='LK' || gap<110 || gap>195)) || self.canNotJumpTime>0 ||
      opponent.manaBreak?.charge>0 || opponent.manaBreak?.pendingDown) return null;
  const stop=opponent.x+opponent.vx*Math.abs(opponent.vx)/4000;
  const takeoff=self.x+facing*120;
  const supports=(line,x)=>x>=line.start[0] && x<=line.end[0];
  const inLane=line=>normalFloor(line) && line.end[0]>line.start[0] &&
    [line.start,line.end].every(p=>Math.abs(p[2]-self.z)<30);
  let line=map.lines.find(l=>inLane(l) && supports(l,takeoff) &&
    Math.abs(l.end[1]-l.start[1])<=8 && l.start[1]-self.y>=290 && l.start[1]-self.y<=330);
  if (!line) return null;
  const height=line.start[1], path=new Set();
  while (inLane(line) && !path.has(line.lineId)) {
    const grade=(line.end[1]-line.start[1])/(line.end[0]-line.start[0]);
    if (Math.abs(grade)>.4) return null;
    path.add(line.lineId);
    if (supports(line,stop)) {
      const landing=line.start[1]+(stop-line.start[0])*grade;
      if (landing-self.y<285 || landing-self.y>345) return null;
      return {blade:true,overhead:true,close,path,height,facing,axisX:1,axisZ:0};
    }
    line=joinedFloor(map,line,facing);
  }
  return null;
}

// A high flat lip can catch the launch before RF can reach it with the
// descending punch. Keep the victim on the current floor while the ZZX
// recoil still leaves room for a standing jab and knockdown is not imminent.
function keepGroundedBelowShelf(self,opponent,map,combatProfile) {
  if (opponent.professionId!=='LK' || !self.grounded || !opponent.grounded ||
      self.lineId==null || opponent.lineId!==self.lineId || opponent.vx*self.facing<650 ||
      opponent.manaBreak?.charge>0 || opponent.manaBreak?.pendingDown ||
      Math.abs(opponent.z-self.z)>25 || Math.abs(self.x-opponent.x)>108 ||
      opponent.knockdown?.now>=opponent.knockdown?.max*.82) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>10) return false;
  // If ZZX and the launch barely clear the lip, a dive leaves Raven
  // one step below, or his next ZZX backs off the edge. Let ZZX recover
  // and restart the grounded jab to move the next launch farther inside.
  const drag=combatProfile?.(opponent)?.physics?.RELOAD_ACCEL;
  const launch=combatProfile?.(self)?.states?.[finisher]?.raw?.DAMAGE_DATA?.BACK_SPEED_X;
  if (drag>0 && launch>0 && opponent.knockdown?.now<opponent.knockdown?.max*.55) {
    const jab=opponent.x+self.facing*brakingTravel(opponent.vx*self.facing,drag);
    const landing=jab+self.facing*brakingTravel(launch,drag);
    const upper=surfaceBelow(map,landing,self.y+395,self.z);
    if (normalFloor(upper) && upper.start[1]-self.y>=200 && upper.start[1]-self.y<=255 &&
        Math.abs(upper.end[1]-upper.start[1])<=8 && surfaceBelow(map,jab,self.y+395,self.z)===floor) {
      const lip=(self.facing>0?upper.start:upper.end)[0];
      const depth=(landing-lip)*self.facing;
      if (depth>0 && depth<=brakingTravel(launch,drag,2)) return true;
    }
  }
  const stop=opponent.x+345*self.facing;
  if (stop<floor.start[0]+90 || stop>floor.end[0]-90) return false;
  return map.lines.some(line=>line!==floor && normalFloor(line) &&
    Math.abs(line.start[2]-opponent.z)<25 && Math.abs(line.end[2]-opponent.z)<25 &&
    Math.abs(line.end[1]-line.start[1])<=8 && line.start[1]-self.y>=290 &&
    line.start[1]-self.y<=355 && stop>=line.start[0]-35 && stop<=line.end[0]+35);
}

function willLaunchOntoHighSlope(self, opponent, map) {
  // A funded LK can cover a climb from above. Keep a confirmed grounded
  // sequence when the next launcher would put him well inside that slope.
  if (!self.grounded || !opponent.grounded || opponent.lineId !== self.lineId ||
      opponent.professionId !== 'LK' || opponent.mp < 100 || opponent.vx*self.facing < 650 ||
      Math.abs(opponent.z-self.z) > 30 ||
      (opponent.knockdown?.max > 0 && opponent.knockdown.now >= opponent.knockdown.max*.55)) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 10) return false;
  const projectedX = opponent.x + self.facing*345;
  return map.lines.some(line=>{
    if (!normalFloor(line) || line === floor) return false;
    const [x,y,z] = line.start;
    const [endX,endY,endZ] = line.end;
    if (Math.abs(endY-y) < .08*Math.abs(endX-x) ||
        projectedX < Math.min(x,endX)+35 || projectedX > Math.max(x,endX)-35) return false;
    const along = (projectedX-x)/(endX-x);
    const rise = y+(endY-y)*along-self.y;
    return rise >= 290 && rise <= 375 && Math.abs(z+(endZ-z)*along-opponent.z) <= 20;
  });
}

function inLowerPickupLane(self, opponent, [ax,ay,az]) {
  const dx = opponent.x - self.x, dz = opponent.z - self.z;
  const gap = (dx*ax + dz*az)*self.facing;
  return Math.abs(ay) <= .03 && gap >= 0 && gap <= 245 && Math.abs(dz*ax-dx*az) <= 45;
}

function jabCarriedPastTarget(self, opponent, map) {
  if (!map?.lines || !self.grounded || self.lineId == null ||
      self.lineId !== (opponent.lineId ?? opponent.lastTouchLineId)) return false;
  const [axisX,,axisZ] = lineMotionBasis(self, map).direction;
  const dx = opponent.x-self.x, dz = opponent.z-self.z;
  return (dx*axisX+dz*axisZ)*self.facing < -25 && Math.abs(dz*axisX-dx*axisZ) < 45 &&
    (opponent.vx-self.vx)*self.facing <= 0;
}

// When the finisher carries RF off a ledge, the buffered jump can turn
// into a fall. Follow the launch only if the victim will pass over RF's
// new floor without another platform between them.
function sharesLowerLanding(self, opponent, map, launchY) {
  if (launchY === null || launchY - self.y < 120 || launchY - self.y > 310 ||
      !self.grounded || self.lineId == null || !map?.lines ||
      !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(opponent.state)) return false;
  const {direction} = lineMotionBasis(self, map);
  if (!inLowerPickupLane(self,opponent,direction)) return false;
  const [ax,,az] = direction;
  const x = opponent.x + ax*opponent.vx*.16, z = opponent.z + az*opponent.vx*.16;
  let aboveOwnFloor = false;
  for (const line of map.lines) {
    const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
    if ([false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
        ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line))) continue;
    const [lx,ly,lz] = line.start, sx = line.end[0]-lx, sz = line.end[2]-lz;
    const length = Math.hypot(sx,sz);
    if (!length || Math.abs((z-lz)*sx - (x-lx)*sz) > 45*length) continue;
    const t = ((x-lx)*sx + (z-lz)*sz)/(length*length);
    if (t < 0 || t > 1) continue;
    const y = ly + t*(line.end[1]-ly);
    if (line.lineId === self.lineId) aboveOwnFloor = true;
    else if (y > self.y + 45 && y <= Math.max(opponent.y,launchY + 400)) return false;
  }
  return aboveOwnFloor;
}

// An open line end can also be the bottom outer limit of the arena. Exclude
// shelf lips, bends and connected lines where the next step can still drop.
export function atArenaFloorEnd(actor,map,lineId,facing) {
  const floor = map?.lines?.find(line => line.lineId === lineId);
  if (!normalFloor(floor)) return false;
  const end = facing > 0 ? floor.end : floor.start;
  const link = facing > 0 ? floor.nextLine : floor.beforeLine;
  if (link !== -1 && link !== -2) return false;
  const bound = facing > 0 ? map.bounds?.max : map.bounds?.min;
  return Math.abs(end[0]-bound?.[0]) <= 1 && Math.abs(end[1]-map.bounds?.min?.[1]) <= 1 &&
    Math.abs(floor.start[1]-floor.end[1]) <= 1 && Math.abs(floor.start[2]-floor.end[2]) <= 1 &&
    Math.abs(actor.x-end[0]) <= 35 && Math.abs(actor.z-end[2]) <= 35;
}

// At the arena boundary a point-blank dive passes under the launch.
// Back off during the rise, then turn into the descending punch.
function needsWallBackstep(self, opponent, map, launchFloor) {
  if (!self.grounded || self.lineId !== launchFloor || opponent.grounded ||
      opponent.manaBreak?.pendingDown || opponent.knockdown?.now >= opponent.knockdown?.max) return false;
  const floor = map?.lines?.find(line => line.lineId === launchFloor);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 1) return false;
  const side = self.facing;
  const edge = side > 0 ? floor.end : floor.start;
  const bound = side > 0 ? map.bounds?.max : map.bounds?.min;
  const link = side > 0 ? floor.nextLine : floor.beforeLine;
  // The knight can reach the wall after the cancel but before X.
  // Keep the rise when the launch will carry him there within ten ticks.
  const travel=(edge[0]-opponent.x)*side;
  // A diagonal deck can end at both arena limits. Use distance along
  // that deck when the launch has nearly reached the corner.
  if (opponent.professionId==='LK' && link===-1 && Math.abs(edge[0]-bound?.[0])<=1 &&
      Math.min(Math.abs(edge[2]-map.bounds?.min?.[2]),Math.abs(edge[2]-map.bounds?.max?.[2]))<=1 &&
      Math.abs(floor.start[2]-floor.end[2])>200 && self.stats?.jumpSpeedMultiplier>=1.125 &&
      Math.hypot(edge[0]-opponent.x,edge[2]-opponent.z)<=12 &&
      opponent.vx*side>600 && edge[1]-map.bounds?.min?.[1]>200) {
    const [x,,z]=lineMotionBasis(self,map).direction;
    const along=((opponent.x-self.x)*x+(opponent.z-self.z)*z)*side;
    if (Math.abs(z)>.5 && along>=0 && along<=120 &&
        surfaceBelow(map,edge[0]-side*x*90,edge[1]+400,edge[2]-side*z*90,30)===floor) return 'diagonal';
  }
  if (opponent.professionId==='LK' && edge[1]-map.bounds?.min?.[1]>200 &&
      Math.abs(edge[0]-bound?.[0])<=1 && Math.abs(floor.start[2]-floor.end[2])<12 &&
      floor.end[0]-floor.start[0]<=500 && opponent.vx*side>650 &&
      travel>=0 && travel<=Math.abs(opponent.vx)*10/60 &&
      (opponent.x-self.x)*side>=95 && (opponent.x-self.x)*side<=140 &&
      surfaceBelow(map,edge[0]-side*70,edge[1]+400,edge[2],35)===floor) return true;
  if ((link !== -1 && link !== -2) || Math.hypot(edge[0]-opponent.x, edge[2]-opponent.z) > 2) return false;
  const boundary=Math.abs(edge[0]-bound?.[0])<=1;
  // Raven can already be picked up with the buffered X on an
  // interior stop. Delaying it gives up a hit over two mirror loops.
  if (!boundary && (link!==-2 || opponent.professionId==='RF')) return false;
  const [ax,,az] = lineMotionBasis(self,map).direction;
  const dx = opponent.x-self.x, dz = opponent.z-self.z;
  const gap = (dx*ax + dz*az)*side;
  // A lower deck is safe beneath a straight wall. A shelf in the
  // launch arc can separate the fighters and needs a different pickup.
  // At lower jump speed the delayed dive passes below the victim.
  // Keep the buffered X there, even on a raised wall.
  if (self.stats?.jumpSpeedMultiplier>=1.125 && Math.abs(az)<.01 &&
      gap>=60 && gap<=95 && Math.abs(dz)<=12 && floor.end[0]-floor.start[0]>=160) {
    const deck=surfaceBelow(map,edge[0]-side*70,edge[1]+400,edge[2],35);
    // Interior hard stops also keep both fighters on the launch floor
    // when there is no platform within the arc of the second lift.
    if (deck===floor) return true;
    if (boundary) return false;
    // A second solid stop just above the same wall supports the delayed
    // dive and both jabs. An open lip would let the victim drift away.
    if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>1 ||
        Math.abs(deck.start[2]-deck.end[2])>1 || deck.end[0]-deck.start[0]<165) return false;
    const top=side>0?deck.end:deck.start;
    const rise=top[1]-edge[1];
    return (side>0?deck.nextLine:deck.beforeLine)===-2 && rise>=235 && rise<=240 &&
      Math.abs(top[0]-edge[0])<=12 && Math.abs(top[2]-edge[2])<=12;
  }
  return link===-1 && Math.abs(az) >= .5 && Math.abs(dz*ax-dx*az) <= 12 && gap >= 0 && gap <= 95 &&
    !surfaceBelow(map,...edge,35) &&
    !surfaceBelow(map,edge[0]-side*ax*30,edge[1],edge[2]-side*az*30,35);
}

// A missed dive can leave the victim falling against the launch floor's solid
// end. The standing Z passes through at point blank and falls short farther out.
function canCatchAtLaunchWall(self, opponent, map, launchFloor) {
  if (launchFloor == null || !self.grounded || self.lineId !== launchFloor ||
      opponent.grounded || opponent.lastTouchLineId !== launchFloor ||
      !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(opponent.state) || Math.abs(opponent.vx) > 65) return false;
  const charge = opponent.manaBreak;
  if (charge?.charge > 0 || charge?.active || charge?.pendingDown ||
      (opponent.knockdown?.max > 0 && opponent.knockdown.now >= opponent.knockdown.max)) return false;
  const height = opponent.y - self.y;
  if (height < 95 || height > 450) return false;
  const floor = map?.lines?.find(line => line.lineId === launchFloor);
  if (!floor || ![0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'].includes(lineType(floor))) return false;
  const forward = self.facing > 0;
  const boundary = forward ? floor.nextLine ?? floor.nativeFields?.NEXT_LINE :
    floor.beforeLine ?? floor.nativeFields?.BEFORE_LINE;
  if (boundary !== -2 && !(boundary === -1 && atArenaFloorEnd(opponent,map,launchFloor,self.facing))) return false;
  const [ax, ay, az] = lineMotionBasis(self, map).direction;
  const dx = opponent.x - self.x, dz = opponent.z - self.z;
  const gap = (dx*ax + dz*az)*self.facing;
  if (Math.abs(ay) > .03 || Math.abs(dz*ax - dx*az) > 45 || gap < 16 || gap > 87) return false;
  const edge = forward ? floor.end : floor.start;
  const room = ((edge[0]-opponent.x)*ax + (edge[2]-opponent.z)*az)*self.facing;
  return room >= -4 && room <= 42;
}

// A descending punch may carry both fighters past the edge of an
// intermediate deck. Brake once the remaining drift clears that lip
// and still leaves room for the forward step of the landing jab.
function canCoastToLowerDeck(self,foe,map,launchY) {
  if (foe.state!=='RSI_DAMAGE_AIR_DOWN' || !(foe.vy<0 && self.vy<0) ||
      !(self.vx*self.facing>0) || foe.vx*self.facing<0 || !map?.lines ||
      launchY==null || Math.abs(foe.z-self.z)>25) return false;
  const stop=a=>a.x + a.vx*Math.max(0,Math.abs(a.vx)/4000-1/120);
  const x=stop(self), target=stop(foe), gap=(target-x)*self.facing;
  if (gap<60 || gap>145) return false;
  const bottom=surfaceBelow(map,x,launchY,self.z);
  if (!normalFloor(bottom) || launchY-bottom.start[1]<350 ||
      Math.abs(bottom.end[1]-bottom.start[1])>8 ||
      surfaceBelow(map,target,launchY,foe.z)!==bottom) return false;
  const lip=surfaceBelow(map,self.x,launchY,self.z);
  if (!normalFloor(lip) || lip===bottom || lip.start[1]-bottom.start[1]<150) return false;
  const edge=self.facing>0?lip.end:lip.start;
  return (x-edge[0])*self.facing>=15;
}

// A wide rear launch can clear the buffered fist before it becomes
// active. A front launch at the floor boundary has a different problem:
// a charging knight cannot be picked up by the usual falling jab.
function highFistLane(self,foe,map,gap,pinned) {
  const sign=self.facing;
  if (foe.professionId!=='LK' || foe.grounded || !self.grounded || foe.manaBreak?.pendingDown ||
      foe.vy<1550 || foe.y-self.y>65 || Math.abs(foe.z-self.z)>25) return false;
  if (pinned) {
    // Preserve the ordinary wall cycle. During Awakening, take
    // the higher spike before a charged break can end the exchange.
    if (foe.facing===sign || gap<45 ||
        !(self.awakening?.remaining>0 || foe.awakening?.remaining>0)) return false;
  } else if (foe.facing!==sign || gap<178 || gap>215 || foe.vx*sign<750) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>20) return false;
  const edge=sign>0?floor.end:floor.start;
  const travel=(edge[0]-foe.x)*sign;
  if (!pinned && travel<350) return false;
  const clear=x=>surfaceBelow(map,x,self.y+410,self.z,35)===floor;
  return clear(foe.x) && clear(foe.x+sign*Math.min(travel,200));
}

// Returns ordinary held keys. The caller samples the differences between ticks,
// exactly as it does for the opponent's other decisions. Null returns control
// to neutral; an empty array releases the keys while waiting for an animation.
export function createRfSparringCombo(combatProfile) {
  const descent = createRfSparringDescent();
  let active = false;
  let tappedSerial = null;
  let contactSerial = null;
  let airPhase = null;
  let airHit = false;
  let closeLaunch = false;
  let shelf = null;
  let launchY = null;
  let launchFloor = null;
  let nextStep = null, diveHeight = null;
  let wallFacing = null;
  let cycles = 0;
  let wideLandingJab = false;
  let split = null, carry = null;
  let restartReach = 265;

  function reset() {
    descent.reset();
    active = false;
    tappedSerial = null;
    contactSerial = null;
    airPhase = null;
    airHit = false;
    closeLaunch = false;
    shelf = null;
    launchY = null;
    launchFloor = null;
    nextStep = diveHeight = null;
    wallFacing = null;
    cycles = 0;
    wideLandingJab = false;
    split = carry = null;
    restartReach = 265;
    return null;
  }

  function keys(self, opponent, confirmedHit, map) {
    if (self.hp <= 0 || opponent.hp <= 0 || opponent.invincible || opponent.forceInvincible > 0 ||
        opponent.superArmor || opponent.knockdown?.activated || self.buffControls?.inputBlock ||
        /^(RSI_DAMAGE_DOWN|RSI_STAND_UP|RSI_DAMAGE_AIR_DOWN_INVINCIBLE)/.test(opponent.state)) return reset();

    // Cancel confirmed ZZX into a short dash. A jab carries the defender
    // toward the edge, then the two hits of dash X cover the actual drop.
    if (carry) {
      if (self.facing!==carry.sign || self.lineId!==carry.line || !self.grounded ||
          self.skillId!=null || opponent.manaBreak?.pendingDown || opponent.manaBreak?.active ||
          !/^RSI_DAMAGE_/.test(opponent.state) || self.buffControls?.dashBlock) return reset();
      if (carry.age==null) {
        if (self.state==='RSI_COMBO_ZZX' && confirmedHit) carry.age=0;
        else if (!['RSI_COMBO_ZZ','RSI_COMBO_ZZX'].includes(self.state)) return reset();
      }
      if (carry.age!=null) {
        const move=carry.sign>0?'RIGHT':'LEFT';
        const age=carry.age++;
        const swing=carry.near ? 6 : 4;
        if (age===1) return [];
        if (age<swing) return [move];
        if (age===swing) {
          if (self.state!=='RSI_DASH') return reset();
          return [move,'DOWN',carry.near?'X':'Z'];
        }
        if (age<15 && self.state===(carry.near?'RSI_DASH_COMBO_X':'RSI_DASH_COMBO_Z'))
          return [move,'DOWN'];
        return reset();
      }
    }
    if (split) {
      if (self.facing!==split.sign || self.skillId!=null || opponent.manaBreak?.pendingDown ||
          !opponent.state.startsWith('RSI_DAMAGE_')) return reset();
      const move = split.sign>0 ? 'RIGHT' : 'LEFT';
      if (self.grounded && self.lineId===split.source && !split.dropping) {
        if (self.state==='RSI_WAIT' || self.state==='RSI_WALK' && self.stateTime===0) return [move];
        if (self.state!=='RSI_WALK' || self.canNotJumpTime>0) return reset();
        split.dropping = true;
        return [move,'DOWN'];
      }
      if (split.dropping && !self.grounded && self.state==='RSI_JUMP_DOWN' && !split.swung) {
        // At a deeper inset, keep moving for two more samples. An early
        // punch can knock LK down before the push carries him over the lip.
        if (self.stateTime < split.delay/60) return [move];
        split.swung = true;
        return [move,'X'];
      }
      if (!self.grounded && self.state===airStrike) {
        if (confirmedHit) split.hit = true;
        return [move];
      }
      if (!split.hit || !self.grounded || self.lineId!==split.lower || self.state!=='RSI_JUMP_LANDING' ||
          opponent.grounded || opponent.lastTouchLineId!==split.lower || opponent.vy>=0) return reset();
      split = null;
      airPhase = 'pickup';
      return ['Z'];
    }
    const descentKeys = descent.keys(self, opponent, confirmedHit, map);
    if (descentKeys !== null) {
      active = false;
      airPhase = null;
      return descentKeys;
    }
    if (!active) {
      if (self.state !== opener) wideLandingJab = false;
      if (self.state !== opener || !confirmedHit) return null;
      active = true;
    }
    if (confirmedHit) contactSerial = self.stateSerial;

    if (airPhase === 'wide-landing-backwalk') {
      if (self.state !== 'RSI_WAIT' || self.canNotAttackTime > 0 || wideRestartGap(self,opponent) <= 0 &&
          !splitJab(self,opponent,map)) return reset();
      airPhase = 'recovery-pickup';
      return ['Z'];
    }
    if (self.state === 'RSI_COMBO_ZZ' && contactSerial === self.stateSerial) {
      const drop = splitLedgeDrop(self,opponent,map);
      // Allow twelve samples from back-walk to fist contact plus the
      // optional delayed punch and a margin before the target can act.
      const window = drop && jabRestartCancel(self,opponent,combatProfile,(14+drop.delay)/60);
      if (window!=null) {
        if (!afterCancel(self.animationTime,window)) return [];
        split = drop;
        wideLandingJab = false;
        return [self.facing>0 ? 'LEFT' : 'RIGHT'];
      }
      // Preserve the grounded restart against a funded escape. With
      // time for a full string, move both fighters onto the lower deck.
      const wide=splitJab(self,opponent,map);
      if (self.animationTime>=.1 && tappedSerial!==self.stateSerial && !self.buffControls?.dashBlock &&
          opponent.mp<opponent.manaBreak?.minimumCharge*(wide ? .55 : .95) &&
          (wide || splitJab(self,opponent,map,true))) {
        carry={sign:self.facing,line:self.lineId,near:!wide};
        tappedSerial=self.stateSerial;
        return ['X'];
      }
      const gap = wideRestartGap(self,opponent);
      const restart = (wideLandingJab && gap>220 && gap<=285) || aboveLip(self,opponent,map,gap) ||
        wide;
      const cancel = restart ? jabRestartCancel(self,opponent,combatProfile) : null;
      if (cancel !== null) {
        // Back-walk cancels ZZ into standing Z before the defender can
        // act. A wide landing jab can also leave ZZX out of reach.
        if (!afterCancel(self.animationTime,cancel)) return [];
        wideLandingJab = false;
        airPhase = 'wide-landing-backwalk';
        return [self.facing > 0 ? 'LEFT' : 'RIGHT'];
      }
      wideLandingJab = false;
    }
    if (airPhase === 'wait-for-grounded-jab') {
      if (!self.grounded || !opponent.grounded || self.lineId !== launchFloor || opponent.lineId !== launchFloor ||
          !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(opponent.state) || opponent.manaBreak?.charge > 0 ||
          opponent.manaBreak?.pendingDown) return reset();
      if (self.state === 'RSI_COMBO_ZZX') return [];
      const gap = (opponent.x-self.x)*self.facing;
      if (self.state === 'RSI_WAIT' && gap >= 75 && gap <= restartReach &&
          opponent.animationTime <= .31 && self.canNotAttackTime <= 0) {
        airPhase = 'recovery-pickup';
        return ['Z'];
      }
      return reset();
    }
    if (groundFollowups.has(self.state)) {
      if (airPhase === 'pickup' || airPhase === 'recovery-pickup') {
        if (self.state !== opener) return reset();
        if (contactSerial === self.stateSerial) {
          if (airPhase === 'pickup') cycles++;
          airPhase = null;
        }
      }
      // The native command windows use animation time. Wall-clock waits drift
      // at different action speeds and across hit-stop.
      if (self.animationTime >= 0.1 && tappedSerial !== self.stateSerial &&
          contactSerial === self.stateSerial) {
        // Recovery gives RF time to turn and jab again when the first hit carried him past the target.
        if (self.state === opener && jabCarriedPastTarget(self,opponent,map)) {
          reset();
          return [];
        }
        tappedSerial = self.stateSerial;
        if (self.state === 'RSI_COMBO_ZZX') {
          const overhead = keepGroundedBelowShelf(self,opponent,map,combatProfile);
          if (overhead || willLaunchOntoHighSlope(self,opponent,map)) {
            restartReach = overhead ? 272 : 265;
            launchFloor = self.lineId;
            airPhase = 'wait-for-grounded-jab';
            return [];
          }
        }
        return [groundFollowups.get(self.state)];
      }
      return [];
    }

    const forward = self.facing > 0 ? 'RIGHT' : 'LEFT';
    if (self.state === finisher && confirmedHit && airPhase === null) {
      wallFacing = null;
      shelf = reachablePickupShelf(self, opponent, map) ?? shelfBeyondBend(self,opponent,map);
      launchY = self.grounded ? self.y : null;
      launchFloor = self.grounded ? self.lineId : null;
      diveHeight=shelf ? null : delayedDiveHeight(nextStep,self,opponent,map,combatProfile);
      nextStep=null;
      const highLaunch=shelf===null && launchReachesHigherFloor(self,opponent,map);
      if (highLaunch) shelf=highLaunchLane(self,opponent,map);
      if (shelf?.blade) {
        airPhase = 'shelf-approach';
        airHit = false;
      } else if (highLaunch) {
        airPhase = 'wait-below-shelf';
      } else {
        const low=stopsBeforeLowShelf(self,opponent,map,combatProfile);
        if (low) {
          shelf=null;
          nextStep=low.overhang;
          airPhase='under-lip';
        }
      }
    }
    if (airPhase==='under-lip') {
      if (!self.grounded || self.lineId!==launchFloor || opponent.grounded ||
          !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(opponent.state) || opponent.manaBreak?.pendingDown) return reset();
      const gap=(opponent.x-self.x)*self.facing;
      if (self.state==='RSI_WAIT' && gap>=80 && gap<=180 && opponent.vy<0 && opponent.y-self.y<=315) {
        airPhase='recovery-pickup';
        return ['Z'];
      }
      const remaining=gap+opponent.vx*Math.abs(opponent.vx)*self.facing/4000;
      return remaining>150 ? [forward] : [];
    }
    if (airPhase === 'wait-below-shelf') {
      if (!self.grounded || self.lineId !== launchFloor || opponent.grounded ||
          !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(opponent.state) ||
          opponent.manaBreak?.charge > 0 || opponent.manaBreak?.pendingDown) return reset();
      if (opponent.lastTouchLineId !== launchFloor) return [];
      const gap = (opponent.x-self.x)*self.facing;
      const height = opponent.y-self.y;
      if (self.state === 'RSI_WAIT' && gap >= 75 && gap <= 135 && Math.abs(opponent.vx) <= 85 &&
          height >= 215 && opponent.vy < 0 && height + opponent.vy*(5/60) - 14 <= 185) {
        airPhase = 'recovery-pickup';
        return ['Z'];
      }
      return gap > 100 ? [forward] : [];
    }
    if (shelf?.blade && airPhase !== 'pickup') {
      if (!/^RSI_DAMAGE_AIR_(UP|FALL|SMALL)$/.test(opponent.state)) return reset();
      const gap = ((opponent.x-self.x)*shelf.axisX+(opponent.z-self.z)*shelf.axisZ)*shelf.facing;
      if (shelf.wall) {
        if (airPhase==='shelf-approach') {
          if (self.state===finisher || self.state==='RSI_WAIT') return [forward];
          if (self.state!=='RSI_WALK') return reset();
          airPhase='shelf-jump';
          return [forward,'UP'];
        }
        if (!self.grounded) {
          if (self.y<shelf.height-120 && self.vy>0) return [forward];
          return gap>85 ? [forward,'DOWN'] : ['DOWN'];
        }
        if (self.lineId!==shelf.lineId || gap<0 || gap>170) return reset();
        if (self.state==='RSI_JUMP_DOWN') return [];
        // The next ZZXX starts on this deck. Its windup still has a
        // grounded target, which would abort the old air-only route.
        if (shelf.nearWall) shelf=null;
        // No spike connected on this carry. Keep the ordinary jab recovery
        // instead of treating the interrupted air loop as a damage cycle.
        airPhase='recovery-pickup';
        return ['Z'];
      }
      if (airPhase === 'shelf-approach') {
        if (!self.grounded) return reset();
        // Queue Up on its own before the jump cancel and release it.
        // A simultaneous direction can turn the next tap into a dash.
        if (shelf.close && self.state===finisher) {
          if (self.animationTime<0.54) return [];
          airPhase='shelf-jump';
          return ['UP'];
        }
        if (self.state === finisher || !shelf.overhead && opponent.y < shelf.height + 90 && opponent.vy > 0) return [forward];
        airPhase = 'shelf-jump';
        return [forward,'UP'];
      }
      if (airPhase === 'shelf-jump') {
        if (shelf.close && self.grounded) {
          if (self.state===finisher) return [];
          if (self.state==='RSI_WAIT' || self.state==='RSI_JUMP_READY') return [forward,'UP'];
        }
        if (self.grounded) return self.state === 'RSI_JUMP_READY' ? [forward] : reset();
        const height = opponent.y-self.y + (opponent.vy-self.vy)*.09;
        // Start the slash a little earlier on a high lip so its active
        // frames meet the victim before the upper surface catches them.
        const lead = shelf.close ? 5/60 : shelf.path ? 3/60 : 1/60;
        const risingAboveShelf = !shelf.overhead || self.y + self.vy*lead >= shelf.height;
        if (risingAboveShelf && gap >= -24 && gap <= 240 && height >= -145 && height <= 100) {
          airPhase = 'shelf-slash';
          return [forward,'Z'];
        }
        return [forward];
      }
      if (airPhase === 'shelf-slash') {
        if (self.state === 'RSI_JUMP_COMBO_Z' && confirmedHit) airHit = true;
        if (!self.grounded) {
          if (shelf.path) return self.y>=shelf.height ? [forward,'DOWN'] : [forward];
          const drive = gap > 125 ? [forward] : [];
          return airHit && self.y >= shelf.height && gap < 200 ? [...drive,'DOWN'] : drive;
        }
        const landed=shelf.path ? shelf.path.has(self.lineId) : self.lineId===shelf.lineId;
        if (!airHit || !landed || gap < -20 || gap >= 280) return reset();
        if (shelf.path && opponent.vy>0) return [];
        if (opponent.y-self.y + opponent.vy*.09 > 245) return [];
        airPhase = 'pickup';
        return ['Z'];
      }
    }
    if (airPhase === 'wall') {
      if (!['RSI_WAIT', 'RSI_JUMP_LANDING'].includes(self.state) ||
          !canCatchAtLaunchWall(self, opponent, map, launchFloor)) return reset();
      // Buffer the jab during landing so it reaches the victim before knockdown.
      if (opponent.vy < 0 && opponent.y - self.y <= 210) {
        airPhase = 'recovery-pickup';
        return ['Z'];
      }
      return [];
    }
    if (airPhase === 'lower') {
      if (!self.grounded || !/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(opponent.state) ||
          !['RSI_WAIT','RSI_JUMP_LANDING'].includes(self.state)) return reset();
      if (!inLowerPickupLane(self,opponent,lineMotionBasis(self,map).direction)) return reset();
      if (self.state === 'RSI_WAIT' && opponent.vy < 0 && opponent.y-self.y <= 315) {
        airPhase = 'recovery-pickup';
        return ['Z'];
      }
      return [];
    }
    if (shelf !== null && airPhase === 'down') {
      if (self.state === finisher) return [];
      if (self.grounded || self.state !== 'RSI_JUMP_UP') return reset();
      // Clear the shelf on the way up before accelerating the descent.
      // The early ground-level spike leaves RF one deck below the victim.
      if (shelf.pinned) {
        if (self.vy>0 && self.y<shelf.height-115) return [];
        airPhase='strike';
        return ['X'];
      }
      // A later fist keeps a distant victim in airborne hitstun until RF
      // can cross the lip and start the standing Z on the same platform.
      const remaining = distanceToLip(self, shelf);
      const lift = Math.max(0, Math.min(80, (remaining - 55) * .8, opponent.y - self.y));
      if (self.vy > 0 && self.y < shelf.height - 170 + lift) return [forward];
      airPhase = 'strike';
      return [forward, 'X'];
    }

    // At the wall the falling jab already works unless a Mana Break
    // charge would prevent canCatchAtLaunchWall from taking the pickup.
    if (airPhase==='high-pin' && self.state==='RSI_JUMP_UP' && !(opponent.manaBreak?.charge>0))
      airPhase='wall-rise';
    if (airPhase==='high-rise' || airPhase==='high-pin') {
      if (self.state===finisher || self.state==='RSI_JUMP_READY') return [];
      if (self.state!=='RSI_JUMP_UP' || self.grounded || opponent.manaBreak?.pendingDown ||
          opponent.state!=='RSI_DAMAGE_AIR_UP' || opponent.lastTouchLineId!==launchFloor) return reset();
      // Hold the rise until the fist can reach. A wall spike needs the
      // lower landing jab already used after a backstep.
      if (airPhase==='high-pin') wallFacing=self.facing;
      if (self.vy>0 && self.y-launchY<150 && opponent.y-self.y>135)
        return airPhase==='high-pin' ? [] : [forward];
      airPhase='strike';
      return [forward,'DOWN','X'];
    }
    if (airPhase === 'wall-rise' || airPhase==='corner-rise') {
      if (self.state === finisher || self.state === 'RSI_JUMP_READY') return [];
      if (self.state !== 'RSI_JUMP_UP' || self.grounded) return reset();
      if (wallFacing !== null) {
        // Make room for the second grounded Z. The back input turns RF,
        // so use the original facing for the turn and the descending X.
        if (airPhase==='corner-rise') {
          if (self.vy>0 && self.y<launchY+160) return [wallFacing>0?'LEFT':'RIGHT'];
          if (self.facing!==wallFacing) return [wallFacing>0?'RIGHT':'LEFT'];
          wallFacing=null;
          airPhase='strike';
          return [forward,'DOWN','X'];
        }
        if (self.vy > 0 && self.y < launchY + 140) return [wallFacing > 0 ? 'LEFT' : 'RIGHT'];
        airPhase = 'strike';
        return [wallFacing > 0 ? 'RIGHT' : 'LEFT', 'DOWN', 'X'];
      }
      // At point blank the early dive swings under a rising opponent.
      // Release Down while rising, then use 2X and dive back to the floor
      // soon enough for the landing Z to beat the knockdown.
      if (self.vy > 0 && self.y < launchY + 155 && opponent.y - self.y > 165) return [];
      airPhase = 'strike';
      return ['DOWN','X'];
    }
    if (self.state === finisher) {
      // Buffer 8, 2, X as three physical taps during the confirmed finisher.
      // The executor releases them in order when its jump cancel opens.
      if (airPhase === null && contactSerial === self.stateSerial) {
        // Give the victim time to rise toward the shelf within the existing
        // jump-cancel window. Keep the usual early buffer on level ground.
        if (shelf !== null && opponent.y < shelf.height - 45 && self.animationTime < 0.6) return [];
        airPhase = 'up';
        airHit = false;
        closeLaunch = false;
        return ['UP'];
      }
      if (airPhase === 'up') {
        const gap = (opponent.x-self.x)*self.facing;
        const sameLaunch = shelf === null && launchFloor != null &&
          opponent.state === 'RSI_DAMAGE_AIR_UP' && opponent.lastTouchLineId === launchFloor;
        const pinned = sameLaunch && gap >= 0 && gap <= 95 && Math.abs(self.z - opponent.z) <= 35 &&
          atArenaFloorEnd(opponent,map,launchFloor,self.facing);
        const back=sameLaunch && !pinned && needsWallBackstep(self,opponent,map,launchFloor);
        if (back) wallFacing=self.facing;
        airPhase = back==='diagonal' ? 'corner-rise' : pinned || back ? 'wall-rise' : 'down';
        if (sameLaunch && wallFacing===null && highFistLane(self,opponent,map,gap,pinned))
          airPhase=pinned?'high-pin':'high-rise';
        return ['DOWN'];
      }
      if (airPhase === 'down') {
        airPhase = 'strike';
        return ['DOWN', 'X'];
      }
      return [];
    }
    if (airPhase === 'brake-below-lip') {
      if (self.state===airStrike && !self.grounded) return ['DOWN'];
      airPhase='strike';
    }
    if (airPhase === 'strike') {
      if (self.state === airStrike && confirmedHit) airHit = true;
      if (['RSI_JUMP_UP', 'RSI_JUMP_DOWN', airStrike].includes(self.state) && !self.grounded) {
        if (shelf !== null) {
          if (shelf.pinned) return self.y<shelf.height-55 ? [] : ['DOWN'];
          const remaining = distanceToLip(self, shelf);
          const lift = Math.max(0, Math.min(25, (remaining - 65) * .5));
          return self.y < shelf.height - 100 + lift ? [forward] : [forward, 'DOWN'];
        }
        // The X is already buffered. Delay only the fast fall until RF
        // can touch down on the step and jab before GM lands.
        if (diveHeight!=null && self.vy>0 && self.y<diveHeight) return [forward];
        const gap = (opponent.x - self.x) * self.facing;
        // At close takeoff spacing, chasing can carry the fist past a rising target.
        // Resume the ordinary pursuit as soon as the aerial X connects.
        if (self.state === 'RSI_JUMP_UP') closeLaunch = gap >= 0 && gap <= 110;
        if (airHit && gap>80 && canCoastToLowerDeck(self,opponent,map,launchY)) {
          airPhase='brake-below-lip';
          return ['DOWN'];
        }
        const chaseDistance = closeLaunch && !airHit ? 110 : 80;
        return gap > chaseDistance ? ['DOWN', forward] : ['DOWN'];
      }
      if (self.grounded && (self.state === airStrike || self.state === 'RSI_JUMP_LANDING' || self.state === 'RSI_WAIT')) {
        if (!airHit) {
          if (sharesLowerLanding(self,opponent,map,launchY)) airPhase = 'lower';
          else if (canCatchAtLaunchWall(self,opponent,map,launchFloor)) airPhase = 'wall';
          else return reset();
          return [];
        }
        // A jab buffered at touchdown can hit too high for ZZ to follow.
        if (wallFacing !== null && opponent.state === 'RSI_DAMAGE_AIR_DOWN' &&
            opponent.vy < 0 && opponent.y-self.y > 225) return [];
        // The landed Z is both the pickup and the first strike of the next
        // cycle. Require its own contact before queuing the second Z.
        airPhase = 'pickup';
        return shelf === null ? ['Z'] : [forward, 'Z'];
      }
    }
    return reset();
  }

  function higherWakeupKeys(self, opponent, map) {
    if (airPhase !== 'wait-below-shelf' || !opponent.grounded || opponent.lineId === launchFloor) return null;
    if (!self.grounded || self.lineId !== launchFloor || !['RSI_WAIT','RSI_WALK'].includes(self.state) ||
        self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock ||
        opponent.y-self.y < 290 || Math.abs(opponent.z-self.z) > 30) return reset();
    const extended = breakCounterThreat(opponent) !== 'command';
    if (extended && opponent.professionId === 'GM') return reset();
    const down = opponent.state === 'RSI_DAMAGE_AIR_DOWN_LANDING';
    if (!down && !(extended && opponent.state.startsWith('RSI_DAMAGE_STANDUP_') && opponent.animationTime < .72)) return reset();
    const dx = opponent.x-self.x;
    const away = dx > 0 ? -1 : 1;
    const floor = map?.lines?.find(line=>line.lineId===launchFloor);
    if (!normalFloor(floor)) return reset();
    const edge = floor[away>0?'end':'start'][0];
    const gap = Math.abs(dx);
    if (gap < 100 || (edge-self.x)*away < 120) return reset();
    if (gap >= (extended ? 470 : 378)) return extended ? [] : reset();
    if (down && opponent.animationTime < .075) return [];
    return [away>0?'RIGHT':'LEFT'];
  }

  return {keys, higherWakeupKeys, reset, expectWideLandingJab() { wideLandingJab = true; },
    get carryingDrop() { return descent.carryingDrop; },
    get trackingDrop() { return descent.trackingLaunch; },
    get wallPickup() { return wallFacing !== null && airPhase === 'pickup'; },
    get cycles() { return cycles; }};
}
