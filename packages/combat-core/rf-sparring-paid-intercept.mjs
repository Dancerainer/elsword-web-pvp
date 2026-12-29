import {isStandupRolling} from './standup-policy.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const clear=a=>a.hp>0 && a.skillId==null && !a.superArmor && !a.invincible && !(a.forceInvincible>0) &&
  !(a.hitStop>0 || a.worldStop>0 || a.inputLock>0 || a.manaBreak?.active ||
    a.manaBreak?.pendingDown || a.knockdown?.activated);
const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<10 &&
  Math.abs(line.end[2]-line.start[2])<25;

// When a knight doubles back under a rising Raven, chasing every
// change of side can turn Raven away just as the knight jumps again.
// Keep facing along the landing and cover the return with aerial Z.
function rfCoverTurn(self,foe,planned,previous,exchange,map) {
  if (!exchange?.paid || exchange.protected || exchange.groundFire || !map?.lines ||
      self.state!=='RSI_JUMP_UP' || self.grounded || !clear(self) || self.buffControls?.inputBlock ||
      self.canNotAttackTime>0 || previous.length || planned.length!==1 || planned[0]!==key(-self.facing) ||
      foe.professionId!=='LK' || foe.state!=='RSI_JUMP_DOWN' || foe.grounded || !clear(foe) ||
      foe.facing!==self.facing || self.lastTouchLineId!==foe.lastTouchLineId ||
      foe.mp>=foe.manaBreak?.minimumCharge || Math.abs(foe.z-self.z)>15) return false;
  const dir=self.facing,dy=self.y-foe.y,gap=(self.x-foe.x)*dir;
  if (self.vy<=300 || self.vy>600 || foe.vy>= -350 || foe.vx*dir<=350 ||
      dy<260 || dy>315 || gap<0 || gap>24) return false;
  const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!flat(floor)) return false;
  const lip=(floor[dir>0?'end':'start'][0]-self.x)*dir;
  return lip>=60 && lip<=160 && foe.y>floor.start[1] && foe.y-floor.start[1]<100;
}


// After a confirmed jump catch on a short shelf, a full ZZXX can
// carry Raven too far for jump X to meet the falling knight. Cancel
// the ZZX push into 66X. Both dash hits must connect before dropping.
export function createRfTurnPickup() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,tick,events,planned,previous,exchange) {
    if (rfCoverTurn(self,foe,planned,previous,exchange,map)) {
      route={target:foe.id,top:self.lastTouchLineId,dir:self.facing,start:tick,dashHits:0};
      return ['Z'];
    }
    const r=route;
    if (!r) return null;
    if (!map?.lines || foe.id!==r.target || r.dir!==self.facing || tick-r.start>180 ||
        self.hp<=0 || self.skillId!=null || self.worldStop>0 || self.buffControls?.inputBlock ||
        self.state.includes('DAMAGE') || self.knockdown?.activated || foe.hp<=0 || foe.skillId!=null ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.manaBreak?.active ||
        foe.manaBreak?.pendingDown || foe.knockdown?.activated || Math.abs(self.z-foe.z)>25) return reset();
    const contact=state=>events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.amount>0 && !e.guarded && !e.countered && e.origin?.state===state);
    const forward=key(r.dir),gap=(foe.x-self.x)*r.dir,dy=foe.y-self.y;
    if (!r.lower) {
      if (contact('RSI_JUMP_COMBO_Z')) r.caught=true;
      if (tick-r.start>118 || (!r.caught && tick-r.start>27)) return reset();
      if (!r.caught || !contact('RSI_COMBO_ZZX')) return null;
      if (!self.grounded || !foe.grounded || self.lineId!==r.top || foe.lineId!==r.top ||
          foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.vx*r.dir<650 || gap<50 || gap>95) return reset();
      const floor=map.lines.find(l=>l.lineId===r.top);
      if (!flat(floor)) return reset();
      const lip=(floor[r.dir>0?'end':'start'][0]-self.x)*r.dir;
      const lower=clearDropDeck(map,floor,r.dir,320,25);
      if (lip<105 || lip>140 || !flat(lower) || self.y-lower.start[1]<225 ||
          self.y-lower.start[1]>255) return reset();
      r.lower=lower;
      r.cancel=tick;
    }
    if (gap<0 || gap>200 || !foe.state.includes('DAMAGE')) return reset();
    if (self.state==='RSI_COMBO_ZZX' && tick-r.cancel<6)
      return tick-r.cancel===1?[]:[forward];
    if (self.state==='RSI_DASH' && tick-r.cancel<12)
      return self.animationTime*60>=3.5?[forward,'X']:[forward];
    if (self.state==='RSI_DASH_COMBO_X') {
      if (contact('RSI_DASH_COMBO_X')) r.dashHits++;
      return r.dashHits<2?['DOWN',forward]:[];
    }
    if (r.dashHits<2) return reset();
    if (self.lineId===r.top && self.state==='RSI_WAIT' && !foe.grounded && dy<0 && dy> -65)
      return ['DOWN'];
    // Let the descent start before pressing X. An early spike can
    // clear knockdown but leave too little time for the free pickup.
    if (self.state==='RSI_JUMP_DOWN' && !self.grounded)
      return self.vy< -220?[forward,'DOWN','X']:[forward,'DOWN'];
    if (contact('RSI_JUMP_COMBO_X') && foe.knockdown?.now===0) r.spike=true;
    if (self.state==='RSI_JUMP_COMBO_X') return [forward,'DOWN'];
    // Keep the free jab through its contact. The normal air rescue
    // would otherwise cancel the pickup into Power Assault.
    if (r.jab) {
      if (self.state!=='RSI_COMBO_Z' || foe.state!=='RSI_DAMAGE_AIR_DOWN') return reset();
      return [];
    }
    if (!r.spike || self.lineId!==r.lower.lineId || foe.state!=='RSI_DAMAGE_AIR_DOWN') return reset();
    if (self.state==='RSI_JUMP_LANDING' || (self.state==='RSI_WALK' && dy>175 && gap<165))
      return [forward,'DOWN'];
    if (self.state==='RSI_WAIT' && dy<=145 && dy>0 && gap<=175) {
      r.jab=true;
      return ['Z'];
    }
    return [];
  }
  return {keys,reset};
}
// Against a funded knight descending onto a low ceiling, keep walking
// underneath. Jump into the drop only once he leaves that platform.
export function rfUnderpass(self,foe,planned,exchange,map) {
  if (!exchange?.paid || exchange.protected || exchange.groundFire || !map?.lines ||
      !self.grounded || self.state!=='RSI_WALK' || self.vx*self.facing<350 || !clear(self) ||
      self.buffControls?.inputBlock || self.canNotAttackTime>0 || self.canNotJumpTime>0 ||
      self.mp>=self.manaBreak?.minimumCharge || foe.professionId!=='LK' || !clear(foe) ||
      foe.mp<foe.manaBreak?.minimumCharge || foe.facing!==-self.facing || Math.abs(foe.z-self.z)>25 ||
      !planned.includes('UP') || planned.some(k=>!['LEFT','RIGHT','UP'].includes(k))) return null;
  const dir=self.facing,dx=(foe.x-self.x)*dir,dy=foe.y-self.y;
  if (dx<15 || dx>520 || dy<170 || dy>360 || foe.vx*dir> -450) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || (floor[dir>0?'end':'start'][0]-self.x)*dir<500) return null;
  const roof=map.lines.find(l=>flat(l) && Math.abs(l.start[1]-self.y-240)<20 &&
    Math.abs(l.start[2]-self.z)<25 && self.x>=l.start[0] && self.x<=l.end[0]);
  if (!roof) return null;
  const forward=key(dir);
  if (foe.state==='RSI_DASH_JUMP' && !foe.grounded && foe.vx*dir< -1000 && dy>250 &&
      foe.vy<1050 && dx<=(roof[dir>0?'end':'start'][0]-self.x)*dir+260) return [forward];
  if (foe.lineId!==roof.lineId) return null;
  if (foe.grounded && ['RSI_DASH','RSI_DASH_END'].includes(foe.state)) return [forward];
  if (!foe.grounded && foe.state==='RSI_JUMP_DOWN' && dy<=205 && dx<105 && foe.vy<=0)
    return [forward,'UP'];
  return null;
}

// A paid break can put the knight directly below the lip. Match the
// response to his ascent and the landing beyond the edge. A slow walk
// off an unsupported shelf gives him the next air jab.
export function rfPaidShelfReply(self,foe,planned,exchange,map) {
  if (!exchange?.paid || exchange.groundFire || foe.professionId!=='LK' ||
      !self.grounded || !clear(self) || self.buffControls?.skillBlock || self.buffControls?.inputBlock ||
      self.downForce || self.canNotAttackTime>0 || !map?.lines || planned.some(k=>k!=='LEFT' && k!=='RIGHT') ||
      foe.grounded || foe.skillId!=null || foe.superArmor || foe.hp<=0 ||
      foe.hitStop>0 || foe.worldStop>0 || Math.abs(foe.z-self.z)>20) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=self.y-foe.y;
  if (foe.facing!==-dir || gap<160 || gap>290 || height<115 || height>230) return null;
  // Drill meets the powered dash jump as the knight clears the lip.
  // Preserve the insurance for a break even if the catch misses.
  const drill=!exchange.protected && self.state==='RSI_WALK' && self.vx*dir>350 &&
    foe.state==='RSI_DASH_JUMP' && clear(foe) && foe.vx*dir< -1050 && foe.vy>1500 &&
    foe.mp<foe.manaBreak?.minimumCharge && gap<=245 && height<=190;
  // A standing jump from below is slower. Against the last part of
  // wake-up protection the step crosses first. The follow-up Z still
  // needs its own vulnerability and distance check after the crossing.
  const step=exchange.protected && self.state==='RSI_WAIT' && Math.abs(self.vx)<2 &&
    self.mp<self.manaBreak?.minimumCharge && foe.state==='RSI_JUMP_UP' &&
    foe.invincible && foe.forceInvincible>=.23 && foe.forceInvincible<=.29 &&
    foe.vx*dir< -350 && foe.vy>1450 && gap>=220 && height>=185 && !planned.length;
  if (!drill && !step) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(top)) return null;
  const room=(top[dir>0?'end':'start'][0]-self.x)*dir;
  if (drill ? room<70 || room>135 : room<220 || room>285) return null;
  const lower=clearDropDeck(map,top,dir,390,25);
  if (!flat(lower) || lower.lineId!==foe.lastTouchLineId ||
      self.y-lower.start[1]<225 || self.y-lower.start[1]>255) return null;
  return drill?'drill':'step';
}

// X alone understates the gap on a diagonal lane. Follow continuous
// support across a short bend, never across a wall or a depth fork.
export function rfMirrorApproach(self,foe,map,previous) {
  if (foe.professionId!=='RF' || !clear(foe) || !foe.grounded || !self.grounded ||
      self.lineId==null || foe.lineId==null || !map?.lines || self.buffControls?.inputBlock ||
      self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.skillId!=null) return null;
  const side=Math.sign(foe.x-self.x), range=Math.hypot(foe.x-self.x,foe.z-self.z);
  if (!side || range<470 || Math.abs(foe.y-self.y)>145) return null;
  let floor=map.lines.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor)) return null;
  for (let i=0;i<2 && floor && floor.lineId!==foe.lineId;i++) floor=joinedFloor(map,floor,side);
  if (floor?.lineId!==foe.lineId) return null;
  // Turn before casting when the retreat has already left Bolt's reach.
  if (self.state==='RSI_WAIT' && self.facing!==side && range>590 &&
      foe.state==='RSI_DASH' && foe.vx*side>600) return [key(side)];
  // A neutral Raven can dodge a long X Crash with Shadow Step. Keep
  // the break reserve and meet the walk in the air or jab a stationary target.
  if (self.state!=='RSI_DASH' || self.facing!==side || self.vx*side<700 ||
      foe.mp<80 || foe.cooldowns?.[24217]>0 || !foe.loadout?.some(slot=>slot?.skillId===24217)) return null;
  if (foe.state==='RSI_WALK' && foe.vx*side<-400 && range<=620 &&
      self.canNotJumpTime<=0 && !previous.includes('UP')) return [key(side),'UP'];
  if (foe.state==='RSI_WAIT' && range<=520 && self.canNotAttackTime<=0 &&
      !previous.includes('Z')) return [key(side),'Z'];
  return null;
}

// After retreating from a paid wake-up, Raven can be facing away from
// the next approach. Preserve a committed action or an ongoing retreat.
export function rfPaidRearApproach(self,foe,planned,exchange,map) {
  if (!exchange?.paid || exchange.groundFire || !clear(self) ||
      !self.grounded || self.lineId==null || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || foe.hp<=0 || foe.hitStop>0 || foe.worldStop>0 ||
      Math.abs(foe.z-self.z)>=35 || foe.facing!==self.facing) return null;
  const gap=(self.x-foe.x)*self.facing, height=foe.y-self.y;
  if (gap<55 || gap>355) return null;
  // When we cannot afford both a break and a full catch, cross under
  // the protected jump. Check for a landing beyond the other fighter.
  if (exchange.protected) {
    if (self.state!=='RSI_WAIT' || planned.length || foe.professionId!=='RF' ||
        foe.grounded || foe.superArmor || foe.state!=='RSI_JUMP_UP' ||
        !(foe.forceInvincible>0.15 && foe.vy>1250 && foe.vx*self.facing>350 &&
          foe.mp>=foe.manaBreak?.minimumCharge && self.mp<2*self.manaBreak?.minimumCharge &&
          gap<=260 && height>-240 && height<-115)) return null;
    const side=-self.facing, floor=map?.lines?.find(line=>line.lineId===self.lineId);
    if (!flat(floor)) return null;
    const edge=line=>side>0?line.end:line.start;
    const room=line=>(edge(line)[0]-self.x)*side;
    if (room(floor)>=590) return 'cross';
    const lower=clearDropDeck(map,floor,side,400,30);
    if (!flat(lower) || lower.lineId!==foe.lastTouchLineId || self.y-lower.start[1]>260) return null;
    if (room(lower)>=590) return 'cross';
    const next=joinedFloor(map,lower,side);
    return next && room(next)>=590 && Math.abs(edge(next)[2]-self.z)<30 &&
      edge(next)[1]>=edge(lower)[1] && edge(next)[1]<=self.y ? 'cross' : null;
  }
  // A running charge keeps closing even against a full dash. Step away
  // while there is room to pass, without turning into the armored hit.
  if (foe.state==='ESI_A_SGM_DRASTIC_CHARGE_LOOP' && foe.skillId===28206 &&
      foe.grounded && foe.lineId===self.lineId && Math.abs(height)<35 &&
      foe.mp<foe.manaBreak?.minimumCharge && foe.vx*self.facing>500 &&
      planned.every(k=>k===key(self.facing))) {
    // From a standstill there is time to clear the blade for free.
    // A late jump leaves Raven inside the charge during takeoff.
    if (self.state==='RSI_WAIT' && !planned.length && self.canNotJumpTime<=0 &&
        foe.superArmor && gap<=325 && gap-foe.vx*self.facing*8/60>=155) return 'jump';
    if (gap>=150 && gap<=290 && (self.state==='RSI_WALK' || self.state==='RSI_DASH')) return 'step';
  }
  if (self.state!=='RSI_WAIT' || planned.length || foe.grounded || !clear(foe)) return null;
  // A rolling mirror can drop behind us and awaken on the slope.
  // Step up onto the connected deck before the slash reaches the ramp.
  if (foe.professionId==='RF' && foe.state==='RSI_JUMP_DOWN' &&
      foe.lastTouchLineId===self.lineId && foe.awakening?.orbs>0 &&
      foe.mp>=foe.manaBreak?.minimumCharge && gap>=190 && gap<=350 &&
      height>=150 && height<=270 && foe.vy<-500 && foe.vx*self.facing>350 &&
      map?.lines) {
    const floor=map.lines.find(line=>line.lineId===self.lineId);
    const edge=line=>self.facing>0?line.end:line.start;
    const top=normalFloor(floor) && joinedFloor(map,floor,self.facing);
    if (top && flat(top) && edge(floor)[1]>self.y && edge(floor)[1]-self.y<=100 &&
        Math.abs(edge(top)[2]-self.z)<30 && (edge(top)[0]-self.x)*self.facing>=590)
      return 'uphill';
  }
  // Turn into a spent air slash as its owner falls onto our deck. A low
  // dash jump from below can also enter the drill before its first swing.
  const falling=foe.state==='RSI_JUMP_COMBO_Z' && foe.lastTouchLineId===self.lineId &&
    gap>=155 && height>=0 && height<=140 && foe.vy<0 && Math.abs(foe.vx)<=150;
  const rising=foe.state==='RSI_DASH_JUMP' && foe.mp<foe.manaBreak?.minimumCharge &&
    gap<=210 && height>=-55 && height<=95 && foe.vy>500 && foe.vx*self.facing>=1000;
  return falling || rising ? 'drill' : null;
}

// A mirror can turn out of a long Drill before it connects. Match a
// rising dash jump, or jab into the ground approach or fast landing.
export function rfPaidMirrorEntry(self,foe,map,previous,exchange) {
  if (!exchange?.paid || exchange.protected || exchange.groundFire ||
      foe.professionId!=='RF' || !(foe.mp<foe.manaBreak?.minimumCharge) ||
      !clear(self) || !clear(foe) || !self.grounded || self.lineId==null ||
      self.buffControls?.inputBlock || self.canNotAttackTime>0 ||
      self.lineId!==foe.lastTouchLineId || Math.abs(foe.z-self.z)>30 ||
      Math.abs(foe.y-self.y)>=110 || self.facing===foe.facing || foe.vx*self.facing>=-700) return null;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<=350 || gap>=440 || !flat(map?.lines?.find(line=>line.lineId===self.lineId))) return null;
  if (foe.grounded && foe.state==='RSI_DASH' && self.state==='RSI_WALK' && !previous.includes('Z')) return 'Z';
  // Preserve the armored option if the landing fighter can still
  // afford a Drill of their own.
  if (foe.grounded || foe.state!=='RSI_DASH_JUMP' || self.state!=='RSI_DASH' || foe.mp>=50) return null;
  if (foe.vy>1100 && self.canNotJumpTime<=0 && !previous.includes('UP')) return 'UP';
  if (foe.vy<-1400 && !previous.includes('Z')) return 'Z';
  return null;
}

// At a short overlapping lip a dash jump from the upper deck can cross
// Raven before a late takeoff. Go straight up over the lower deck so the
// normal falling Z can track the landing without committing to a side.
function jumpBelowLip(self,foe,map) {
  const side=self.facing,gap=(foe.x-self.x)*side,rise=foe.y-self.y;
  if (foe.professionId!=='LK' || !foe.grounded || foe.state!=='RSI_DASH' ||
      foe.facing===side || foe.vx*side>=-700 || foe.mp>=50 || gap<320 || gap>440 ||
      rise<180 || rise>265 || self.canNotJumpTime>0) return false;
  const base=map.lines.find(line=>line.lineId===self.lineId);
  const top=map.lines.find(line=>line.lineId===foe.lineId);
  if (!flat(base) || !flat(top)) return false;
  const lip=(side>0?top.start:top.end)[0], edge=(side>0?base.end:base.start)[0];
  const overlap=(edge-lip)*side;
  return overlap>=0 && overlap<=100 && (lip-self.x)*side>0 && (foe.x-edge)*side>0;
}

// Dropping into GM's rising Z loses the opening. From a short upper
// platform a standing jab reaches the jump before the blade is active.
function holdLip(self,foe,map,planned) {
  const gap=(foe.x-self.x)*self.facing,below=self.y-foe.y;
  if (foe.professionId!=='GM' || foe.state!=='RSI_JUMP_UP' || foe.vy<1400 ||
      foe.facing===self.facing || foe.vx*self.facing>0 || gap<0 || gap>140 ||
      below<180 || below>230 || self.state!=='RSI_WALK' ||
      planned.length!==1 || planned[0]!=='DOWN') return false;
  const lower=surfaceBelow(map,foe.x,foe.y,foe.z,30);
  return flat(lower) && lower.lineId===foe.lastTouchLineId && lower.lineId!==self.lineId &&
    surfaceBelow(map,foe.x,self.y+20,foe.z,30)?.lineId===self.lineId;
}

// A paid launch can land on the high deck directly above a corner.
// Cross underneath while Raven is still down, then brake on the ramp.
function uphillExit(self,foe,map,planned) {
  const side=-self.facing, gap=(foe.x-self.x)*side, rise=foe.y-self.y;
  if (self.state!=='RSI_WAIT' || planned.length || self.mp>=self.manaBreak?.minimumCharge ||
      foe.facing!==self.facing || gap<=0 || gap>=350 || rise<=420 || rise>=530) return null;
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  const edge=line=>side>0?line.end:line.start;
  if (!flat(floor) || (self.x-(side>0?floor.start:floor.end)[0])*side>200 ||
      (edge(floor)[0]-foe.x)*side<0 || joinedFloor(map,floor,-side)) return null;
  const ramp=joinedFloor(map,floor,side);
  if (!ramp || (edge(ramp)[0]-foe.x)*side<400 || edge(ramp)[1]<=self.y ||
      Math.abs(edge(ramp)[2]-self.z)>30) return null;
  return {side,base:floor.lineId,ramp:ramp.lineId};
}

// A backward roll can stay against the wall below a short overlap.
// Open the distance on the upper floor and track the rising dash
// from the edge while the knight's wake-up protection wears off.
function rollAbove(self,foe,map) {
  const side=self.facing;
  if (self.state!=='RSI_WAIT' || !isStandupRolling(foe) ||
      !foe.grounded || foe.facing!==-side || Math.abs(foe.vx)>10 ||
      (self.x-foe.x)*side<410 || (self.x-foe.x)*side>530 ||
      Math.abs(self.y-foe.y-240)>10) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(top) || !flat(lower)) return null;
  const [a,b]=side>0?['start','end']:['end','start'];
  const lip=top[a][0],overlap=(lower[b][0]-lip)*side;
  const margin=(self.x-lip)*side;
  if (overlap<0 || overlap>85 || margin<45 || margin>110 ||
      (top[b][0]-self.x)*side<355 || Math.abs(foe.x-lower[a][0])>35 ||
      surfaceBelow(map,self.x,self.y+20,self.z,20)!==top ||
      surfaceBelow(map,foe.x,foe.y+20,foe.z,20)!==lower) return null;
  return {map,side,top,lower,x:self.x,lip};
}

// When the upper ledge overlaps the short lower deck, move out from
// under it during wake-up. Only commit with a continuous uphill exit.
function knightWakeExit(self,foe,map) {
  const dir=-self.facing, gap=(self.x-foe.x)*dir, rise=foe.y-self.y;
  if (self.state!=='RSI_WAIT' || !foe.grounded || gap<220 || gap>450 || rise<220 || rise>260 ||
      !/^RSI_DAMAGE_STANDUP_(FRONT|BACK)$/.test(foe.state)) return null;
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  const shelf=map.lines.find(line=>line.lineId===foe.lineId);
  if (!flat(floor) || !flat(shelf)) return null;
  const edge=line=>dir>0?line.end:line.start;
  const overlap=(edge(shelf)[0]-(dir>0?floor.start:floor.end)[0])*dir;
  const room=(edge(floor)[0]-self.x)*dir, ramp=joinedFloor(map,floor,dir);
  if (!ramp || overlap<0 || overlap>100 || room<190 || room>370 ||
      edge(ramp)[1]<self.y+100 || Math.abs(edge(ramp)[2]-self.z)>20 ||
      (edge(ramp)[0]-self.x)*dir<650) return null;
  return {dir,floor,ramp};
}

// Dash under a pursuing jump while it is high. As it drops into the
// back of the dash, Charged Bolt covers both sides without turning.
function fallingKnight(self,foe,dir,previous,counter) {
  const gap=(self.x-foe.x)*dir, height=foe.y-self.y;
  if (!clear(foe) || foe.grounded || foe.state!=='RSI_DASH_JUMP' ||
      foe.lastTouchLineId!==self.lineId || self.state!=='RSI_DASH' || self.facing!==dir ||
      foe.facing!==dir || foe.vy>=0 || foe.vx*dir<=1000 || (foe.vx-self.vx)*dir<=300 ||
      gap>200 || height<185 || height>400) return null;
  const bolt=counter?.();
  if (!bolt || previous.includes(bolt)) return null;
  if (height>245) return [key(dir)];
  return foe.vy< -1050 && gap<=150 ? [bolt] : null;
}

// A knight closing with a dash jump can cross Raven before the usual
// short-range cut. Cover a high return or dive onto his next takeoff.
function paidDashCut(self,foe,map,previous,planned,exchange) {
  if (!exchange?.paid || exchange.protected || exchange.groundFire || exchange.cautious ||
      !map?.lines || !clear(self) || !clear(foe) || foe.professionId!=='LK' ||
      self.state!=='RSI_JUMP_UP' || self.grounded || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock || previous.includes('Z') ||
      foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.downForce ||
      self.mp<self.manaBreak.minimumCharge || foe.mp>=foe.manaBreak.minimumCharge ||
      planned.some(k=>k!=='LEFT' && k!=='RIGHT') || Math.abs(foe.z-self.z)>25) return null;
  const dir=-foe.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (gap<220 || gap>360 || foe.vx*dir> -1080 || self.vx*self.facing<400) return null;
  const floor=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!flat(floor)) return null;
  if (self.facing===-dir && self.vy>=1050 && foe.vy>=-400 && foe.vy<=400 &&
      self.lastTouchLineId===foe.lastTouchLineId) {
    const reach=gap+(foe.vx*dir-Math.abs(self.vx))*.1;
    const height=rise+(foe.vy-self.vy)*.1-20;
    if (reach>=65 && reach<=190 && height>=-45 && height<=110) {
      // Turning the cut carries RF forward. Without an upper landing
      // under the slide and jab, the knight recovers before RF can act.
      const support=lead=>surfaceBelow(map,self.x+dir*Math.abs(self.vx)*lead,
        floor.start[1]+300,self.z,25);
      const deck=support(.14);
      if (flat(deck) && deck.start[1]-floor.start[1]>=220 && deck.start[1]-floor.start[1]<=265 &&
          support(.09)===deck && support(.25)===deck) return 'turn';
    }
  }
  if (self.facing===dir && self.vy>=305 && self.vy<=540 && foe.vy<=-1600 &&
      gap>=225 && gap<=325 && rise>=-325 && rise<=-195 &&
      foe.y-floor.start[1]>=40 && foe.y-floor.start[1]<=145 &&
      surfaceBelow(map,self.x+dir*75,self.y,self.z,25)===floor) return 'drop';
  return null;
}

// Low dash jumps can cover several hundred units after wake-up protection
// ends. Turn and start the run while there is room for a low dash slash.
export function createRfPaidIntercept() {
  let run,slash,exit,ledge,climb,airCut;
  function reset() {run=exit=ledge=null;return null;}
  function clearRoute() {slash=climb=airCut=null;reset();}
  function keys(self,foe,map,tick,previous,planned,exchange,counter) {
    if (airCut) {
      const r=airCut;
      if (foe.id!==r.target || tick-r.start>36 || !clear(self) || !clear(foe) ||
          self.buffControls?.inputBlock || self.facing!==r.dir || Math.abs(self.z-foe.z)>25)
        airCut=null;
      else if (self.state==='RSI_JUMP_COMBO_Z' && !self.grounded) {
        // The knight may take a standing stagger for a sample before
        // falling. Lower the blade on the same contact in either case.
        if (!foe.grounded && /^RSI_DAMAGE_(?:SMALL|AIR_SMALL)/.test(foe.state)) r.hit=true;
        if (r.turn && r.hit && self.vy>435) return ['DOWN'];
        if (!r.turn && !r.hit && self.vy> -1150) return ['DOWN'];
      } else {
        airCut=null;
        const gap=(foe.x-self.x)*r.dir;
        if (r.turn && r.hit && self.state==='RSI_JUMP_LANDING' && self.grounded &&
            !self.canNotAttackTime && !previous.includes('Z') && !self.buffControls?.attackBlock &&
            foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded && foe.vy<0 &&
            Math.abs(foe.y-self.y)<=50 && gap>70 && gap<185) return ['Z'];
      }
    }
    const cut=paidDashCut(self,foe,map,previous,planned,exchange);
    if (cut) {
      airCut={target:foe.id,start:tick,dir:-foe.facing,turn:cut==='turn'};
      return airCut.turn ? [key(airCut.dir),'Z'] : ['Z'];
    }
    if (exchange?.paid && !exchange.groundFire && map?.lines && self.grounded && clear(self) &&
        foe.professionId==='LK' && !foe.superArmor && foe.skillId==null &&
        foe.mp<(foe.wayOfSword?.state===2?70:100) && Math.abs(self.z-foe.z)<25 &&
        !self.buffControls?.inputBlock && !self.buffControls?.dashBlock && self.canNotJumpTime<=0 &&
        planned.every(k=>k==='LEFT'||k==='RIGHT')) {
      if (!ledge && exchange.protected && !planned.length && !previous.length) {
        const path=rollAbove(self,foe,map);
        if (path) ledge={...path,start:tick,last:tick-1};
      }
      if (ledge) {
        const {side,top,lower,x,lip}=ledge;
        const age=tick-ledge.start,walk=key(-side);
        const gap=(self.x-foe.x)*side,margin=(self.x-lip)*side;
        if (age>55 || tick!==ledge.last+1 || ledge.map!==map || self.lineId!==top.lineId ||
            (foe.lineId??foe.lastTouchLineId)!==lower.lineId ||
            !['RSI_WAIT','RSI_WALK'].includes(self.state) || gap<=0 || margin<20) return reset();
        ledge.last=tick;
        if (!ledge.turn && (self.x-x)*side<155 && age<21) return [key(side)];
        if (!ledge.turn) {ledge.turn=true;return [];}
        if (foe.facing!==side || !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP'].includes(foe.state))
          return reset();
        // Match the last four ticks of the rise with a normal jump.
        // Release the plan to the airborne Z pickup after takeoff.
        if (!exchange.protected && clear(foe) && foe.state==='RSI_DASH_JUMP' &&
            foe.vy>1150 && foe.vx*side>950 && self.y-foe.y<=foe.vy*4/60 && self.y-foe.y>10 &&
            gap<290 && self.facing===-side && previous.includes(walk)) {
          reset();
          return [walk,'UP'];
        }
        if (margin<35 || (x-self.x)*side>25) return reset();
        return [walk];
      }
    } else ledge=null;
    if (exchange?.paid && !exchange.groundFire && map?.lines && self.grounded && clear(self) &&
        !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
        foe.professionId==='LK' && foe.hp>0 && !foe.superArmor && foe.skillId==null &&
        foe.mp<foe.manaBreak?.minimumCharge && self.mp>=2*self.manaBreak?.minimumCharge &&
        Math.abs(self.z-foe.z)<30 && planned.every(k=>['LEFT','RIGHT','UP','DOWN'].includes(k))) {
      if (!climb && exchange.protected && !planned.length && !previous.length) {
        const route=knightWakeExit(self,foe,map);
        if (route) climb={...route,map,start:tick};
      }
      if (climb) {
        const {dir,floor,ramp,start}=climb, forward=key(dir);
        if (map!==climb.map || tick-start>80 || (self.x-foe.x)*dir<=0 ||
            joinedFloor(map,floor,dir)!==ramp) climb=null;
        else if (self.lineId===floor.lineId && tick-start<=36 &&
            ['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state)) {
          return self.state==='RSI_WALK' && previous.includes(forward) ? [] : [forward];
        } else if (self.lineId!==ramp.lineId) climb=null;
        else if (!exchange.protected) {
          const action=fallingKnight(self,foe,dir,previous,counter);
          if (action) {
            if (action[0]!==forward) climb=null;
            return action;
          }
        }
      }
    } else climb=null;
    if (slash && (tick-slash.at>36 || slash.map!==map)) slash=null;
    if (exchange?.paid && exchange.protected && !exchange.groundFire && map?.lines &&
        self.grounded && clear(self) && !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
        foe.professionId==='RF' && foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
        foe.grounded && foe.mp>150 && Math.abs(foe.z-self.z)<30) {
      if (!exit) {
        const route=uphillExit(self,foe,map,planned);
        if (!route) return reset();
        exit={...route,map,until:tick+60};
      }
      const {side,base,ramp}=exit;
      if (exit.map!==map || tick>=exit.until || (self.x-foe.x)*side>=250 ||
          (self.lineId!==base && self.lineId!==ramp) ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state)) return reset();
      const forward=key(side);
      return self.state==='RSI_WALK' && previous.includes(forward) ? [] : [forward];
    }
    exit=null;
    if (!exchange?.paid || exchange.protected || exchange.groundFire || !map?.lines ||
        !clear(self) || !clear(foe) || Math.abs(self.z-foe.z)>30 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
    const gap=Math.abs(foe.x-self.x);
    if (!run) {
      if (!self.grounded || self.lineId==null) return null;
      if (self.state==='RSI_WAIT' && !planned.length && !previous.includes('UP') &&
          jumpBelowLip(self,foe,map)) return ['UP'];
      if (holdLip(self,foe,map,planned)) return ['Z'];
      if (self.state!=='RSI_WAIT' || planned.length || previous.length || self.canNotJumpTime>0 ||
          foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.facing!==self.facing ||
          foe.lastTouchLineId!==self.lineId || foe.vx*self.facing<1050 ||
          (self.x-foe.x)*self.facing<485 || gap>655 || foe.y-self.y>130 || self.y-foe.y>15) return null;
      // Turning, restarting the dash and bringing the blade out takes
      // about twelve frames. Leave a full jab's reach at the current
      // closing speed. At shorter gaps keep the existing escape ready.
      if (gap-Math.abs(foe.vx)*12/60<330) return null;
      const floor=map.lines.find(line=>line.lineId===self.lineId);
      if (!flat(floor) || surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor ||
          surfaceBelow(map,foe.x,self.y+20,self.z,25)!==floor) return null;
      const sign=-self.facing,end=sign>0?floor.end:floor.start;
      if ((end[0]-foe.x)*sign<180) return null;
      run={sign,start:tick,last:tick,map,floor:self.lineId,delay:gap>600};
      return [key(sign)];
    }
    const {sign,start,floor,delay}=run;
    const age=tick-start,forward=key(sign);
    if (tick!==run.last+1 || age>13 || run.map!==map || self.facing!==sign ||
        (foe.x-self.x)*sign<=0 || foe.lastTouchLineId!==floor || self.lastTouchLineId!==floor ||
        planned.some(k=>!['LEFT','RIGHT','UP','Z'].includes(k))) return reset();
    run.last=tick;
    if (age===1 && ['RSI_WALK','RSI_DASH'].includes(self.state)) return [];
    if (age===2 && ['RSI_WAIT','RSI_DASH_END'].includes(self.state)) return [forward];
    if (self.state==='RSI_DASH' && age>=3 && age<=(delay?4:3) && self.canNotJumpTime<=0) {
      if (delay && age===3) return [forward];
      return [forward,'UP'];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.grounded || foe.y-self.y>200 || self.y-foe.y>185) return reset();
    if (gap>(delay?390:350)) return [forward];
    slash={floor,sign,map,at:tick};
    reset();
    return [forward,'Z'];
  }
  // A low slash leaves a little more time for the standing jab. The
  // caller also requires a confirmed hit and the same stagger serial.
  function jabRange(self,foe,map,tick) {
    if (!slash || slash.map!==map || tick-slash.at>36 || self.facing!==slash.sign ||
        self.lineId!==slash.floor || !foe.grounded || foe.lineId!==slash.floor ||
        !foe.state.startsWith('RSI_DAMAGE_SMALL_')) return 270;
    return 320;
  }
  return {keys,jabRange,reset:clearRoute};
}
