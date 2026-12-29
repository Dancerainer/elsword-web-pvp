import {bungeeBeyondEdge,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining,retreatArc} from './sparring-armor-standoff.mjs';
import {createGmSpringCarry} from './gm-sparring-spring-carry.mjs';
import {springRoute} from './gm-sparring-spring-escape.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const idle=s=>s==='ESSI_SWORD_WAIT'||s==='RSI_WAIT';

const level=(l,z)=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<10 &&
  Math.abs(l.start[2]-z)<20 && Math.abs(l.end[2]-z)<20;

// After a paid roll, Raven can walk across the upper deck with Weapon
// Crash ready. When climbing back from the wall, begin dash jump Z while
// the fighters are still about six samples from crossing. Waiting until
// both are level leaves time for the protected approach to turn into a cast.
function meetRavenAboveWall(self,foe,map,previous,held) {
  if (self.grounded || self.state!=='RSI_DASH_JUMP' || self.downForce || self.canNotAttackTime>0 ||
      self.vy<1500 || foe.professionId!=='RF' || !foe.grounded || foe.state!=='RSI_WALK' ||
      foe.downForce || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.hitStop>0 || foe.worldStop>0 || foe.mp<30 || foe.cooldowns?.[24204]>0 ||
      !foe.loadout?.some(slot=>slot?.skillId===24204)) return false;
  const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
  if (foe.facing!==-dir || self.vx*dir<1050 || foe.vx*dir> -380 ||
      held.length!==1 || held[0]!==forward || !previous.includes(forward) ||
      previous.includes('Z') || previous.includes('DOWN')) return false;
  const gap=(foe.x-self.x)*dir,closing=(self.vx-foe.vx)*dir;
  const height=foe.y-self.y-self.vy/60;
  if (gap<closing*6/60 || gap>closing*7.5/60 || height<100 || height>145) return false;
  const lower=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  const upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (!level(lower,self.z) || !level(upper,foe.z)) return false;
  const edge=dir>0?'start':'end',rise=upper.start[1]-lower.start[1];
  const run=(self.x-lower[edge][0])*dir;
  return rise>=210 && rise<=265 && run>=45 && run<=self.vx*dir*8/60 &&
    Math.abs(lower[edge][0]-upper[edge][0])<=25;
}

// When the returning dash jump climbs over our step, a turn and a
// grounded jab can meet it on the way up. Drop to a connected lower
// lane against a slower, armored ascent. A dash jump can follow the
// drop too quickly, so leave that approach to the normal retreat.
function meetClimb(self,foe,map,sign,gap,previous) {
  if (foe.professionId!=='LK' || foe.grounded || foe.downForce || foe.facing!==-sign ||
      foe.invincible || foe.forceInvincible>0 || self.lineId==null || self.state==='RSI_DASH' ||
      self.canNotAttackTime>0 || gap>385 || self.downForce || foe.hitStop>0 || foe.worldStop>0) return null;
  const upper=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(upper,self.z) || self.x-upper.start[0]<65 || upper.end[0]-self.x<65) return null;
  const height=foe.y-self.y;
  if (foe.superArmor) {
    if (foe.state!=='RSI_JUMP_UP' || self.lineId!==foe.lastTouchLineId || gap<290 ||
        height<0 || height>70 || foe.vy<500 || foe.vx*sign>-450 || previous.includes('DOWN') ||
        knightArmorRemaining(foe)<.65) return null;
    const below=surfaceBelow(map,self.x,self.y-30,self.z,15);
    if (!level(below,self.z) || self.y-below.start[1]>500 || self.y-below.start[1]<200 ||
        self.x-below.start[0]<65 || below.end[0]-self.x<65) return null;
    const lane=retreatArc(map,{x:self.x,z:self.z,lineId:below.lineId},-sign);
    return lane?.reach>=850 ? ['DOWN'] : null;
  }
  if (foe.state!=='RSI_DASH_JUMP' || foe.vx*sign>-1150 || gap>260) return null;
  const lower=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!level(lower,self.z) || self.y-lower.start[1]<215 || self.y-lower.start[1]>265 ||
      height< -135 || height> -15 || foe.vy<1450 || previous.includes('Z')) return null;
  const turn=self.facing!==sign;
  // Estimate six frames of travel to the jab, plus a frame for the turn.
  const reach=gap+foe.vx*(turn?7:6)*sign/60;
  if (reach<25 || reach>125) return null;
  return turn?[sign>0?'RIGHT':'LEFT']:['Z'];
}

// Brake the return dash before it leaves a short shelf over a
// protected roll. A walk back into the shelf keeps the rising jab
// available. Never reverse if there is no supported braking room.
function reverseAboveRoll(self,foe,map,held,exchange,tick) {
  if (!exchange.protected || foe.professionId!=='LK' || !foe.grounded || !foe.invincible ||
      !isStandupRolling(foe) || foe.superArmor || self.state!=='RSI_DASH' ||
      self.y-foe.y<215 || self.y-foe.y>265 || self.lineId==null || foe.lineId==null ||
      held.length!==1 || self.vx*self.facing<620 || Math.abs(self.x-foe.x)>690) return null;
  const dir=self.facing;
  if ((foe.x-self.x)*dir<0 || held[0] !== (dir>0?'RIGHT':'LEFT')) return null;
  const upper=map.lines.find(l=>l.lineId===self.lineId),lower=map.lines.find(l=>l.lineId===foe.lineId);
  if (!level(upper,self.z) || !level(lower,self.z) || (dir>0?upper.nextLine:upper.beforeLine)!==-1) return null;
  const edge=(dir>0?upper.end:upper.start)[0],back=(dir>0?upper.start:upper.end)[0];
  const room=(edge-self.x)*dir;
  if (room<65 || room>180 || (edge-back)*dir<400 ||
      Math.abs(edge-(dir>0?lower.start:lower.end)[0])>65) return null;
  return {map,upper,lower,dir,edge,start:tick,last:tick-1};
}

// A protected roll can leave GM pinned against a pit. Raven can freeze
// a ground retreat with awakening, while a knight below can reach
// the lip with a dash jump. Use an overlapping, level upper deck.
function retreatOverPit(self,foe,map,tick,held) {
  if (!self.grounded || !foe.grounded || !foe.invincible || foe.superArmor ||
      !isStandupRolling(foe) || self.lineId==null || foe.lineId==null) return null;
  const side=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  const floor=map.lines.find(l=>l.lineId===foe.lineId);
  if (!side || !level(floor,foe.z) || !bungeeBeyondEdge(map,floor,side)) return null;
  const lip=(side>0?floor.end:floor.start)[0];
  const room=(lip-self.x)*side,climb=self.lineId===foe.lineId;
  if (climb) {
    // Jump from the dash while there is still floor under both feet.
    if (foe.professionId!=='RF' || foe.mp<80 || !foe.awakening?.orbs || foe.awakening.remaining>0 ||
        self.state!=='RSI_DASH' || self.facing!==side || self.canNotJumpTime>0 ||
        held.some(k=>k!==(side>0?'RIGHT':'LEFT')) ||
        gap<720 || gap>1050 || room<35 || room>175) return null;
  } else if (foe.professionId!=='LK' || !idle(self.state) || held.length ||
      gap<=450 || gap>670 || Math.abs(room)>125) return null;
  // Reserve the full jump arc above the pit. The ground dash on an
  // existing deck only needs space for the initial run and braking.
  const deck=map.lines.find(l=>level(l,self.z) && l.start[1]-floor.start[1]>=220 &&
    l.start[1]-floor.start[1]<=265 && (self.x-(side>0?l.start:l.end)[0])*side>=100 &&
    ((side>0?l.end:l.start)[0]-self.x)*side>=(climb?1550:680));
  if (!deck || (!climb && self.lineId!==deck.lineId) ||
      surfaceBelow(map,self.x,deck.start[1]+15,self.z,20)!==deck) return null;
  return {map,floor,deck,side,climb,start:tick,last:tick-1,x:self.x};
}

// When LK can awaken but cannot afford Iron Body, preserve enough
// MP for both a returning Critical Dive and an emergency break.
function wakeFreezeThreat(self,foe) {
  return foe.professionId==='LK' && foe.mp<50 && foe.awakening?.orbs>0 && !foe.awakening.remaining &&
    self.hp<=self.hpMax*.22 && self.mp>=self.manaBreak?.minimumCharge+70 &&
    self.loadout?.some(s=>s?.skillId===28036) && (self.cooldowns?.[28036]??0)<=1;
}

// When a paid knockdown leaves the knight above us, draw him out
// along the supported lower lane, then turn back for his descent.
function lowerFeint(self,foe,map,tick) {
  if (!wakeFreezeThreat(self,foe) || !idle(self.state) || self.animationTime<.08 ||
      !self.grounded || !foe.grounded || !foe.invincible || foe.superArmor ||
      !(foe.state.startsWith('RSI_DAMAGE_DOWN_') || isStandupRolling(foe)) ||
      foe.y-self.y<210 || foe.y-self.y>265 || Math.abs(self.x-foe.x)<460) return null;
  const side=Math.sign(self.x-foe.x),deck=map.lines.find(l=>l.lineId===foe.lineId);
  if (!level(deck,foe.z) || deck.end[0]-deck.start[0]>420) return null;
  const path=retreatArc(map,self,side);
  if (!path || path.reach<360) return null;
  // Give the closer roll more room. At long range, return sooner
  // so a dash jump off the shelf stays inside the dive window.
  const reach=Math.abs(self.x-foe.x)<700?285:215;
  return {side,deck,map,path,x:self.x,start:tick,last:tick-1,reach};
}

// The roll can pin GM on a shelf narrower than Critical Dive's reach.
// Leave during the knockdown while the defender is still protected.
// Require a clear lower landing and room to brake after the hop.
function escapeShortShelf(self,foe,map,tick) {
  const freeze=wakeFreezeThreat(self,foe);
  if (!freeze && foe.professionId!=='GM') return null;
  if (!self.grounded || !idle(self.state) || !foe.grounded ||
      !foe.invincible || foe.superArmor || !foe.state.startsWith('RSI_DAMAGE_DOWN_') ||
      self.lineId==null || self.lineId!==foe.lineId || self.canNotJumpTime>0 ||
      !freeze && (foe.mp<70 || !foe.loadout?.some(slot=>slot?.skillId===28036) ||
        (foe.cooldowns?.[28036]??0)>1)) return null;
  const side=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  const deck=map.lines.find(line=>line.lineId===self.lineId);
  if (!level(deck,self.z) || deck.end[0]-deck.start[0]>420 ||
      (freeze ? self.facing!==side || gap<155 || gap>360 : gap<55 || gap>155)) return null;
  const lip=(side>0?deck.end:deck.start)[0];
  const room=(lip-self.x)*side;
  if (room<35 || room>(freeze?140:90)) return null;
  const floor=surfaceBelow(map,lip+side*30,self.y,self.z,20);
  if (!level(floor,self.z) || self.y-floor.start[1]<215 || self.y-floor.start[1]>265 ||
      surfaceBelow(map,self.x+side*750,self.y+365,self.z,20)!==floor ||
      (side>0?floor.end[0]-self.x:self.x-floor.start[0])<900) return null;
  const path=retreatArc(map,{x:lip+side*30,z:self.z,lineId:floor.lineId},side);
  if (!path || path.reach<1030) return null;
  return {side,deck,floor,map,freeze,start:tick,last:tick-1};
}

// A short landing can leave GM braking inside an awakening freeze.
// Keep the outgoing dash jump when the lower shelf continues beyond
// the end of the runway, clear the edge and descend out of reach.
function outerDrop(self,foe,map,held) {
  if (held.length || self.professionId!=='GM' || foe.professionId!=='RF' ||
      self.state!=='RSI_DASH_JUMP' || self.vy<350 || self.vy>1250 ||
      foe.state!=='RSI_DASH_JUMP' || foe.invincible || !foe.awakening?.orbs || foe.awakening.remaining ||
      foe.superArmor || foe.forceInvincible>0) return null;
  const side=Math.sign(self.x-foe.x);
  const gap=Math.abs(foe.x-self.x);
  if (!side || self.vx*side<250 || foe.vx*side<1000 || gap<670 || gap>1050 ||
      Math.abs(foe.z-self.z)>25) return null;
  const at=d=>surfaceBelow(map,self.x+side*d,self.y+60,self.z,25);
  const deck=at(0),base=map.lines.find(l=>l.lineId===foe.lastTouchLineId),lower=at(440);
  if (!level(deck,self.z)||!level(base,self.z)||!level(lower,self.z)||
      deck===base || deck.end[0]-deck.start[0]>410 ||
      Math.abs(deck.start[1]-base.start[1]-240)>25 || Math.abs(base.start[1]-lower.start[1]-240)>25 ||
      ![330,520,720].every(d=>at(d)===lower))return null;
  return {map,side};
}

// LK can cross the step on Iron Body before GM can turn a paid
// knockdown into pressure. Keep the retreat on a supported lane.
function escapeArmoredKnight(self,foe,map,tick,held,previous) {
  if (foe.professionId!=='LK' || !foe.superArmor || foe.mp>=100 || foe.grounded ||
      !self.grounded || self.invincible || previous.includes('UP')) return null;
  const dir=self.facing,key=dir>0?'RIGHT':'LEFT',gap=(self.x-foe.x)*dir;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(floor,self.z)) return null;
  const near=dir>0?'start':'end',far=dir>0?'end':'start';
  const room=(floor[far][0]-self.x)*dir;
  // Take the long side while the descending fighter is still two decks up.
  if (idle(self.state) && !held.length && !previous.length && !(self.canNotJumpTime>0) &&
      foe.state==='RSI_JUMP_DOWN' && foe.y-self.y>610 && Math.abs(gap)<110 &&
      (self.x-floor[near][0])*dir<380 && room>=1450) return {tick,key};
  if (self.state!=='RSI_DASH' || held.length!==1) return null;
  // Carry dash speed off a lip instead of braking into the slash.
  if (held[0]==='DOWN' && previous.includes(key) && foe.state==='RSI_DASH_JUMP_COMBO_Z' &&
      gap>=65 && gap<=220 && foe.y>=self.y && foe.y-self.y<=210 &&
      room>=30 && room<=165 && !bungeeBeyondEdge(map,floor,dir)) {
    const below=d=>surfaceBelow(map,self.x+dir*d,self.y-25,self.z,20);
    const landing=below(200);
    if (level(landing,self.z) && self.y-landing.start[1]>=210 && self.y-landing.start[1]<=265 &&
        below(420)===landing && below(850)===landing) return {tick,key,landing};
  }
  // A climbing dash jump can overtake GM on the higher floor.
  // Check the projected gap a quarter second ahead and the next lip.
  if (held[0]!==key || self.canNotJumpTime>0 || room<1450 || foe.state!=='RSI_DASH_JUMP' ||
      foe.facing!==dir || foe.vy<1900 || foe.vx*dir<1300 || self.y-foe.y<95 ||
      self.y-foe.y>260 || gap<235 || gap-(foe.vx-self.vx)*dir*.25>155) return null;
  const shelf=map.lines.find(l=>{
    if (!level(l,self.z) || l.start[1]-self.y<220 || l.start[1]-self.y>260) return false;
    const lip=(l[near][0]-self.x)*dir;
    return lip>=250 && lip<=420;
  });
  return shelf ? {tick,key,shelf} : null;
}

// A falling Raven can swing while GM is still rising into the blade.
// On the first drop sample the grounded jab reaches the same crossing
// sooner. Allow a turn on landing only at close range. For a longer
// catch, wait for an outward roll to clear the edge facing back in.
function jabBelowDrop(self,foe,map,held,previous) {
  if (foe.professionId!=='RF' || !self.grounded || self.lineId==null ||
      (!idle(self.state) && self.state!=='RSI_JUMP_LANDING') || self.canNotAttackTime>0 ||
      !held.includes('UP') || previous.includes('Z') ||
      foe.grounded || foe.lastTouchLineId!==self.lineId || foe.state!=='RSI_JUMP_DOWN' ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.animationTime>.015 ||
      foe.vy>0 || foe.vy< -85 || Math.abs(foe.vx)>1) return null;
  const toward=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
  if (foe.facing!==-toward || height<165 || height>215 || gap<65 || gap>235 ||
      held.some(k=>k!=='UP' && k!==(toward>0?'RIGHT':'LEFT'))) return null;
  const lower=map.lines.find(l=>l.lineId===self.lineId);
  const step=surfaceBelow(map,self.x,self.y+300,self.z,20);
  if (!level(lower,self.z) || !level(step,self.z) || step.start[1]-self.y<210 ||
      step.start[1]-self.y>260 || surfaceBelow(map,foe.x,foe.y,foe.z,20)!==lower) return null;
  if (foe.lineId===step.lineId && gap<=145 && self.state==='RSI_JUMP_LANDING')
    return self.facing===toward ? ['Z'] : [toward>0?'RIGHT':'LEFT','Z'];
  const lip=(toward>0?step.end:step.start)[0],past=(foe.x-lip)*toward;
  return idle(self.state) && held.length===1 && self.facing===toward && foe.lineId==null &&
    past>=0 && past<=40 ? ['Z'] : null;
}

// Braking early on a short shelf lets a pursuing dash jump drop
// directly on top of GM. Run to the last two strides when the ramp
// below provides room to turn and meet the crossing with a rising Z.
function runToRamp(self,foe,map,previous) {
  if (foe.professionId!=='GM' || foe.superArmor || foe.mp>=50 || self.mp<self.manaBreak.minimumCharge ||
      !self.grounded || self.state!=='RSI_DASH' || self.downForce || foe.downForce ||
      self.facing!==foe.facing || self.vx*self.facing<700 || foe.vx*self.facing<700 ||
      !(foe.grounded ? foe.state==='RSI_DASH' : foe.state==='RSI_DASH_JUMP' && foe.vy>0)) return null;
  const dir=self.facing,key=dir>0?'RIGHT':'LEFT',gap=(self.x-foe.x)*dir;
  if (gap<390 || gap>560 || !previous.includes(key)) return null;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===(foe.grounded?foe.lineId:foe.lastTouchLineId));
  if (!level(deck,self.z) || !level(lower,self.z) || (dir>0?deck.nextLine:deck.beforeLine)!==-1) return null;
  const edge=dir>0?'end':'start',entry=dir>0?'start':'end';
  const step=deck.start[1]-lower.start[1],lip=deck[edge][0],distance=(lip-self.x)*dir;
  if (step<200 || step>270 || Math.abs(deck[entry][0]-lower[edge][0])>80 ||
      distance<=self.vx*dir*2/60 || distance>self.vx*dir*14/60) return null;
  const ramp=surfaceBelow(map,lip+dir*130,self.y,self.z,20);
  if (!normalFloor(ramp) || Math.abs(ramp[entry][0]-lip)>40 || (ramp[edge][0]-lip)*dir<350 ||
      ramp[edge][1]-ramp[entry][1]<90 || self.y-ramp[entry][1]>510 ||
      self.y-ramp[entry][1]<370 || Math.abs(ramp[edge][2]-self.z)>20) return null;
  return [key];
}

// Holding the opposite arrow through a dash can re-enter the dash
// on the first recovery tick without ever turning. Release both
// directions until braking takes effect, then let the approach resume.
function brakeBeforeTurn(self,foe,map,held,previous) {
  if (foe.professionId!=='LK' || foe.superArmor || foe.invincible || foe.mp>=50 ||
      foe.state!=='RSI_DASH_JUMP' || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
      self.facing!==foe.facing || !self.grounded || self.mp<self.manaBreak.minimumCharge ||
      held.length!==1 || held[0]!==(self.facing>0?'LEFT':'RIGHT') ||
      !(self.state==='RSI_DASH' && previous.includes(held[0]) ||
        self.state==='RSI_DASH_END' && !previous.length && self.animationTime<.035)) return false;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (self.vx*dir<550 || foe.vx*dir<950 || gap<760 || gap>1120) return false;
  const line=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(line,self.z) || (dir>0?line.nextLine:line.beforeLine)>=0) return false;
  const room=((dir>0?line.end:line.start)[0]-self.x)*dir;
  return room>=0 && room<=90 && !bungeeBeyondEdge(map,line,dir);
}

// A sprint toward a pit stops inside LK's next dash Z. Only take this
// route if two successive dash jumps have support and a rising return
// lane lets GM reverse above, rather than through, the armored knight.
function pitClimb(self,foe,map,tick) {
  if (foe.professionId!=='LK' || !foe.superArmor || knightArmorRemaining(foe)<3 ||
      !self.grounded || !idle(self.state) || Math.abs(self.vx)>30 || self.canNotJumpTime>0 ||
      !foe.grounded || foe.lineId!==self.lineId || foe.mp>=35 ||
      Math.abs(self.x-foe.x)<1100 || Math.abs(self.y-foe.y)>10) return null;
  const sign=Math.sign(self.x-foe.x),floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(floor,self.z) || !bungeeBeyondEdge(map,floor,sign) || foe.facing!==sign) return null;
  const room=((sign>0?floor.end:floor.start)[0]-self.x)*sign;
  if (room<500 || room>780) return null;

  // A held dash jump reaches about 530 units after a double tap.
  // Release the direction on the second takeoff for a 160-unit carry.
  const x=self.x+530*sign,upperX=x+160*sign;
  const middle=surfaceBelow(map,x,self.y+340,self.z,25);
  const covers=(line,x)=>level(line,self.z) && x-line.start[0]>=105 && line.end[0]-x>=105;
  if (!covers(middle,x) || middle.start[1]-self.y<245 || middle.start[1]-self.y>275) return null;
  const top=surfaceBelow(map,upperX,middle.start[1]+340,self.z,25);
  if (!covers(top,upperX) || top.start[1]-middle.start[1]<280 || top.start[1]-middle.start[1]>320) return null;
  const lane=retreatArc(map,{x:upperX,z:self.z,lineId:top.lineId},-sign);
  if (!lane || lane.reach<1350) return null;
  const exit=[...lane.lines].find(l=>level(l,self.z) && l.start[1]-top.start[1]>=165 && l.end[0]-l.start[0]>=660);
  return exit ? {floor,middle,top,exit,map,sign,lane,start:tick,last:tick-1} : null;
}


// Once a missed Impact Smash stops over the lower shelf, walking under
// the armored knight creates room for a dash instead of a point-blank
// race between his drop and our jump. Keep the inner spring as a fallback.
function walkUnderImpact(self,foe,map,held) {
  if (foe.professionId!=='LK' || !foe.superArmor || foe.invincible || !foe.grounded ||
      foe.state!=='ESSI_A_ELK_IMPACT_SMASH' || Math.abs(foe.vx)>30 || foe.mp>=35 ||
      foe.animationTime<.65 || foe.animationTime>1.5 || foe.hitStop>0 || foe.worldStop>0 ||
      !self.grounded || self.facing!==-foe.facing || self.state!=='RSI_WALK' || self.mp<100 ||
      self.downForce || self.invincible || self.canNotJumpTime>0 || held.some(k=>k!==(self.facing>0?'RIGHT':'LEFT'))) return null;
  const dir=self.facing, gap=(self.x-foe.x)*dir, rise=foe.y-self.y;
  if (rise<210 || rise>265 || gap< -95 || gap>=rise) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId),upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (!level(floor,self.z) || !level(upper,foe.z)) return null;
  const edge=dir>0?'end':'start', lip=floor[edge][0];
  if (Math.abs(lip-upper[edge][0])>10 || (lip-self.x)*dir<400) return null;
  const deck=map.lines.find(l=>level(l,self.z) && l.start[1]-foe.y>=210 && l.start[1]-foe.y<=265 &&
    (lip-(dir>0?l.start:l.end)[0])*dir>=150 && (l[edge][0]-lip)*dir>=1750);
  const route=deck && springRoute(map,upper,floor,deck,lip,dir,self);
  return route ? {map,floor,upper,deck,lip,spring:route.spring,sign:-dir} : null;
}

// A rising jump from the adjacent step can cut off a late dash-jump
// slash. Launch from the last few strides on the upper deck instead.
function meetRavenAtLip(self,foe,map,held,previous) {
  if (self.state!=='RSI_DASH' || !self.grounded || self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
      foe.professionId!=='RF' || foe.state!=='RSI_JUMP_UP' || foe.grounded || foe.invincible ||
      foe.forceInvincible>0 || foe.superArmor || foe.hitStop>0 || foe.worldStop>0 || foe.downForce ||
      held.length!==1 || held[0] !== (self.facing>0?'RIGHT':'LEFT') || !previous.includes(held[0])) return false;
  const sign=self.facing,gap=(foe.x-self.x)*sign,drop=self.y-foe.y;
  if (self.vx*sign<720 || gap<260 || gap>290 || drop<105 || drop>140 || foe.vy<250 || foe.vy>540) return false;
  const top=map.lines.find(l=>l.lineId===self.lineId),step=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!level(top,self.z) || !level(step,foe.z) || Math.abs(top.start[1]-step.start[1]-240)>15) return false;
  const lip=sign>0?top.end[0]:top.start[0],edge=sign>0?step.start[0]:step.end[0],room=(lip-self.x)*sign;
  return Math.abs(lip-edge)<10 && room>=15 && room<=65 &&
    foe.x>=step.start[0] && foe.x<=step.end[0];
}

// When Raven can wake with Awakening on a wall shelf, running along the
// matching deck below him ends under his roll. Cross the inner lip early
// enough to reach a spring with a clear landing above both fighters.
function wakeSpring(self,foe,map,tick,previous) {
  const air=foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING';
  if (foe.professionId!=='RF' || !foe.grounded || !self.grounded || self.lineId===foe.lineId ||
      !foe.invincible || foe.superArmor || !(foe.awakening?.orbs>0) || foe.awakening.remaining>0 ||
      (!air && foe.state!=='RSI_DAMAGE_DOWN_FRONT') || foe.animationTime>.9 ||
      !idle(self.state) || self.animationTime<1/60 || previous.length || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || Math.abs(self.vx)>10 || Math.abs(foe.vx)>30) return null;
  const sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (foe.facing!==sign || gap<105 || gap>310) return null;
  return springLane(self,foe,map,tick,sign,air);
}

// Let the existing double Down finish when it will feed the lower
// spring route. A dash drop over one step coasts for about twelve
// strides before the landing ends. Recheck the lane on actual contact.
export function gmDropToWakeSpring(self,foe,map,exchange) {
  const sign=self.facing;
  if (!exchange?.paid || !exchange.protected || exchange.groundFire ||
      foe.state!=='RSI_DAMAGE_DOWN_FRONT' || foe.facing!==sign ||
      foe.animationTime>.16 || foe.vx*sign>0 || self.vx*sign>875 ||
      self.superArmor || self.buffControls?.jumpBlock) return false;
  const x=self.x+self.vx*.2, gap=(x-foe.x)*sign;
  if (gap<105 || gap>310) return false;
  const floor=surfaceBelow(map,self.x,self.y-30,self.z,15);
  if (!level(floor,self.z) || surfaceBelow(map,x,self.y-30,self.z,15)!==floor) return false;
  const landing={x,y:floor.start[1],z:self.z,lineId:floor.lineId};
  return !!springLane(landing,foe,map,0,sign,false);
}

function springLane(self,foe,map,tick,sign,air) {
  const upper=map.lines.find(l=>l.lineId===foe.lineId),floor=map.lines.find(l=>l.lineId===self.lineId);
  const [front,back,wall]=sign>0?['end','start','beforeLine']:['start','end','nextLine'];
  if (!level(upper,self.z) || !level(floor,self.z) || upper[wall]!==-2 ||
      Math.abs(upper[back][0]-floor[back][0])>15 ||
      Math.abs(foe.x-upper[back][0])>40 || Math.abs(foe.y-self.y-240)>15) return null;
  const lip=floor[front][0],room=(lip-self.x)*sign;
  // Account for the longer recovery after an air knockdown. The dash
  // should reach takeoff just before the roll starts.
  if (air && (foe.animationTime+(room-350)/810<1.22 || foe.animationTime+(room-350)/810>1.25)) return null;
  if (room<480 || room>710 || Math.abs(upper[front][0]-lip)>12) return null;
  const deck=map.lines.find(l=>level(l,self.z) && Math.abs(l.start[1]-foe.y-240)<=15 &&
    (lip-l[back][0])*sign>=150 && (l[front][0]-lip)*sign>=1750);
  if (!deck || !springRoute(map,upper,floor,deck,lip,sign,self)) return null;
  return {map,upper,floor,lip,sign,start:tick,last:tick-1};
}

// A protected roll on the next deck can cross the lip into an
// immediate jump slash. Make space before that height gap disappears.
export function createGmPaidPressure() {
  const carry=createGmSpringCarry();
  let spring,feint,climb,dash,run,rest,drop,reverse,retreat,hop,fall;
  function reset() {spring=feint=climb=dash=fall=hop=retreat=reverse=drop=rest=run=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    const follow=carry.keys(self,foe,map,tick,previous,held,exchange);
    if (follow) return follow;
    if (!exchange?.paid || exchange.groundFire || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop>0 || self.inputLock>0 ||
        self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.knockdown?.activated || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.superArmor || Math.abs(self.z-foe.z)>25 ||
        held.some(k=>!['UP','LEFT','RIGHT','DOWN'].includes(k))) return reset();
    if (foe.skillId!=null) {
      reset();
      const path=foe.skillId===21203 && walkUnderImpact(self,foe,map,held);
      if (!path) return null;
      carry.remember(path,tick);
      return [self.facing>0?'RIGHT':'LEFT'];
    }
    if (!exchange.protected && meetRavenAtLip(self,foe,map,held,previous)) {reset();return ['X'];}
    if (!spring && exchange.protected) spring=wakeSpring(self,foe,map,tick,previous);
    if (spring) {
      const {sign,floor,upper,lip}=spring,age=tick-spring.start,room=(lip-self.x)*sign;
      const dir=sign>0?'RIGHT':'LEFT';
      if (spring.map!==map || spring.last+1!==tick || age>55 || !exchange.protected || !foe.invincible || foe.superArmor ||
          foe.lineId!==upper.lineId || !foe.grounded || self.buffControls?.jumpBlock || room<=0 ||
          self.grounded && self.lineId!==floor.lineId) return reset();
      spring.last=tick;
      if (age<3) return age===1?[]:[dir];
      // Cross the lip near the jump apex, then coast onto the spring.
      if (self.state==='RSI_DASH' && self.grounded && self.facing===sign)
        return room<=350 && self.canNotJumpTime<=0 ? [dir,'UP'] : [dir];
      if (self.state==='RSI_DASH_JUMP' && !self.grounded && self.facing===sign) return [dir];
      return reset();
    }
    // A mirror with Critical Dive can cover the short reset hop.
    // Carry the dash up the broad deck as the defender rolls.
    if (!run && foe.professionId==='GM' && foe.invincible && idle(self.state) && !held.length && !previous.length &&
        self.grounded && foe.grounded && self.lineId===foe.lineId && self.lineId!=null &&
        !self.buffControls?.jumpBlock && self.canNotJumpTime<=0 &&
        isStandupRolling(foe) && foe.mp>=70 &&
        !(foe.cooldowns?.[28036]>0) && foe.loadout?.some(slot=>slot?.skillId===28036) &&
        Math.abs(self.x-foe.x)>355 && Math.abs(self.x-foe.x)<440) {
      const sign=Math.sign(self.x-foe.x);
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const edge=l=>sign>0?l.end[0]:-l.start[0],begin=l=>sign>0?l.start[0]:-l.end[0];
      if (level(floor,self.z) && Math.abs(foe.x*sign-begin(floor))<30 &&
          edge(floor)-self.x*sign>345 && edge(floor)-self.x*sign<470) {
        const upper=map.lines.find(l=>level(l,self.z) && Math.abs(l.start[1]-self.y-240)<8 &&
          begin(l)-self.x*sign>135 && begin(l)-self.x*sign<265 && edge(l)-self.x*sign>1300);
        if (upper) run={map,evade:true,sign,start:tick,upper:upper.lineId};
      }
    }
    if (run?.evade) {
      const age=tick-run.start,key=run.sign>0?'RIGHT':'LEFT';
      if (map!==run.map || age>47 || !foe.invincible || self.buffControls?.jumpBlock) return reset();
      if (age===1) return [];
      if (self.grounded && self.lineId!==run.upper && self.state==='RSI_DASH' && self.canNotJumpTime<=0) return [key,'UP'];
      return [key];
    }
    if (!climb && exchange.protected && !held.length && !previous.length)
      climb=pitClimb(self,foe,map,tick);
    if (climb) {
      const {floor,middle,top,exit,lane,sign,start}=climb,age=tick-start;
      if (map!==climb.map || tick!==climb.last+1 || age>170 || !foe.superArmor ||
          !self.grounded && self.state!=='RSI_DASH_JUMP') return reset();
      climb.last=tick;
      const away=sign>0?'RIGHT':'LEFT',back=sign>0?'LEFT':'RIGHT';
      if (age<4) return age===1?[]:[away];
      if (age===4) return self.state==='RSI_DASH' && self.lineId===floor.lineId &&
        self.canNotJumpTime<=0 ? [away,'UP'] : reset();
      if (!self.grounded) return climb.brake?[]:[away];
      if (self.lineId===middle.lineId && !climb.brake && self.state==='RSI_DASH' && self.canNotJumpTime<=0) {
        const landing=self.x+160*sign;
        if (landing<top.start[0]+75 || landing>top.end[0]-75) return reset();
        climb.brake=true;
        return [away,'UP'];
      }
      const here=map.lines.find(l=>l.lineId===self.lineId);
      if (!lane.lines.has(here) || self.y-foe.y<200) return reset();
      if (here===exit && (sign>0?exit.end[0]-self.x:self.x-exit.start[0])>=310) return reset();
      if (!climb.turn) {
        if (here!==top) return reset();
        if (self.state==='RSI_DASH_JUMP_LANDING' && self.animationTime<.09) return [];
        climb.turn=tick;
      }
      return tick===climb.turn+1?[]:[back];
    }
    if (exchange.protected) {
      const stride=runToRamp(self,foe,map,previous);
      if (stride) {reset();return stride;}
    }
    if (!exchange.protected) {
      if (!exchange.cautious && brakeBeforeTurn(self,foe,map,held,previous)) { reset();return []; }
      const jab=jabBelowDrop(self,foe,map,held,previous);
      if (jab) {reset();return jab;}
    }
    if (!dash) dash=escapeArmoredKnight(self,foe,map,tick,held,previous);
    if (dash) {
      const {key,landing,shelf}=dash,age=tick-dash.tick;
      if (!foe.superArmor || age>54 || !self.grounded && self.state!=='RSI_DASH_JUMP') return reset();
      if (landing) return self.lineId===landing.lineId || age>40 ? reset() : [key];
      if (!shelf && age<3) return age===1 ? [] : [key];
      if (age===(shelf?0:3)) return self.state==='RSI_DASH' ? [key,'UP'] : reset();
      if (self.grounded) return reset();
      // Release Down with an immediate Up to relaunch below the lip.
      if (shelf && !dash.down && self.vy>0 && shelf.start[1]-self.y<=75) {
        dash.down=true;
        return [key,'DOWN'];
      }
      if (dash.down && self.downForce && previous.includes('DOWN')) return [key,'UP'];
      return [key];
    }
    if (!exchange.protected && meetRavenAboveWall(self,foe,map,previous,held)) {
      reset();
      return ['Z'];
    }
    if (!fall && !hop && !retreat && !drop && !run && !rest && !reverse) {
      const start=outerDrop(self,foe,map,held);
      if(start) fall={...start,tick:tick-1,start:tick};
    }
    if (fall) {
      if (fall.tick+1!==tick || tick-fall.start>40 || fall.map!==map ||
          self.grounded || (self.x-foe.x)*fall.side<=0) {return reset();}
      fall.tick=tick;
      const key=fall.side>0?'RIGHT':'LEFT';
      return self.vy<=0?[key,'DOWN']:[key];
    }
    if (!feint && exchange.protected && !held.length && !previous.length)
      feint=lowerFeint(self,foe,map,tick);
    if (feint) {
      const {side,deck,path,x,start}=feint,dist=(self.x-x)*side;
      if (map!==feint.map || tick!==feint.last+1 || tick-start>70 || foe.lineId!==deck.lineId ||
          !foe.grounded || foe.superArmor || !self.grounded || (self.x-foe.x)*side<220 ||
          ![...path.lines].some(l=>l.lineId===self.lineId) ||
          (!idle(self.state) && self.state!=='RSI_WALK')) return reset();
      feint.last=tick;
      if (!feint.turn && dist>=feint.reach) {feint.turn=true;return [];}
      if (feint.turn && dist<6) return reset();
      return [(feint.turn?-side:side)>0?'RIGHT':'LEFT'];
    }
    if (!hop && exchange.protected && !held.length && !previous.length)
      hop=escapeShortShelf(self,foe,map,tick);
    if (hop) {
      const {side,deck,floor,start}=hop;
      const age=tick-start,key=side>0?'RIGHT':'LEFT';
      if (hop.map!==map || hop.last+1!==tick || age>=45 || foe.lineId!==deck.lineId ||
          !foe.grounded || foe.superArmor || !foe.invincible || !exchange.protected ||
          (self.x-foe.x)*side<=0 || self.grounded && self.lineId!==floor.lineId &&
          self.lineId!==deck.lineId) return reset();
      hop.last=tick;
      if (age===1) return [];
      if (hop.freeze) {
        // Save the full jump arc for a distant landing. Cut propulsion
        // while descending to leave room to turn before the next step.
        if (age===3) return self.state==='RSI_DASH' && self.canNotJumpTime<=0 ? [key,'UP'] : reset();
        const room=((side>0?floor.end:floor.start)[0]-self.x)*side;
        if (age>3 && (self.state!=='RSI_DASH_JUMP' ||
            self.vy<0 && (self.y-floor.start[1]<=140 || room<=self.vx*side*.11))) return reset();
        return [key];
      }
      if (age===4 && self.state==='RSI_DASH' && self.canNotJumpTime<=0) return [key,'UP'];
      if (self.state==='RSI_DASH_JUMP' && self.vy<=500) hop.fall=true;
      return hop.fall ? [key,'DOWN'] : [key];
    }
    if (!retreat && exchange.protected && !previous.includes('UP'))
      retreat=retreatOverPit(self,foe,map,tick,held);
    if (retreat) {
      const {side,floor,deck,start,climb,x}=retreat;
      const age=tick-start,key=side>0?'RIGHT':'LEFT';
      if (retreat.map!==map || retreat.last+1!==tick || age>44 || foe.lineId!==floor.lineId ||
          !foe.grounded || foe.superArmor || !map.lines.includes(deck) || !map.lines.includes(floor) ||
          (self.x-foe.x)*side<=0) return reset();
      retreat.last=tick;
      if (climb) {
        if (age===0) return [key,'UP'];
        if (self.grounded || !['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
        return [key];
      }
      if (!self.grounded || self.lineId!==deck.lineId || (self.x-x)*side>=380 ||
          !exchange.protected || !foe.invincible) return reset();
      // Tap away twice, then resume the run through dash recovery.
      return age===1 || age===3 ? [] : [key];
    }
    if (drop) {
      if (drop.map!==map || tick!==drop.last+1 || tick-drop.start>26 || self.grounded ||
          self.lineId!==drop.line || !['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state) ||
          !foe.superArmor || (self.x-foe.x)*drop.side<=0) return reset();
      drop.last=tick;
      return [drop.side>0?'RIGHT':'LEFT','DOWN'];
    }
    if (!self.grounded || (!idle(self.state) && !['RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state))) return reset();
    reverse??=reverseAboveRoll(self,foe,map,held,exchange,tick);
    if (reverse) {
      const {dir,edge,upper,lower}=reverse;
      if (map!==reverse.map || reverse.last+1!==tick || tick-reverse.start>55 ||
          self.lineId!==upper.lineId || foe.lineId!==lower.lineId || !foe.grounded || !exchange.protected ||
          !foe.invincible || foe.superArmor) return reset();
      reverse.last=tick;
      const room=(edge-self.x)*dir;
      if (foe.state==='RSI_DASH' && foe.facing===-dir) {
        // Countersteer through dash recovery, then face the jump from jab range.
        const braking=self.facing===-dir && ['RSI_DASH','RSI_DASH_END'].includes(self.state);
        if (room>165 || (braking && room>=145)) return [dir>0?'RIGHT':'LEFT'];
        if (room>=145) return [];
        return [dir>0?'LEFT':'RIGHT'];
      }
      if (room>=300) reverse.returning=true;
      if (room<=125) reverse.returning=false;
      return [(reverse.returning?dir:-dir)>0?'RIGHT':'LEFT'];
    }
    if (self.state==='RSI_DASH_END') return reset();
    if (!held.length) {
      const intercept=meetClimb(self,foe,map,Math.sign(foe.x-self.x),Math.abs(foe.x-self.x),previous);
      if (intercept) {
        reset();
        if (intercept[0]==='DOWN') drop={map,line:self.lineId,side:Math.sign(self.x-foe.x),start:tick,last:tick};
        return intercept;
      }
    }
    if (foe.superArmor) return reset();
    if (!run) {
      const height=foe.y-self.y;
      if (!foe.grounded || !idle(self.state) || held.length || !foe.invincible ||
          Math.abs(height)<200 || Math.abs(height)>315 || Math.abs(self.x-foe.x)>305 ||
          self.canNotAttackTime>0 ||
          (!isStandupRolling(foe) && !foe.state.startsWith('RSI_DAMAGE_STANDUP_') && foe.state!=='RSI_WALK')) return reset();
      const deck=map.lines.find(l=>l.lineId===self.lineId),other=map.lines.find(l=>l.lineId===foe.lineId);
      if (![deck,other].every(l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<10 &&
          Math.abs(l.start[2]-l.end[2])<20) ||
          surfaceBelow(map,self.x,self.y+20,self.z,15)!==deck ||
          surfaceBelow(map,foe.x,foe.y+20,foe.z,15)!==other) return reset();
      const n=rest && rest.deck===deck && rest.other===other && rest.last+1===tick ? rest.n+1 : 1;
      rest={deck,other,last:tick,n};
      if (n<4) return null;
      // Do not follow the protected roll off the end of a short shelf.
      // A rolling defender below can reverse before GM reaches the floor.
      if (height<0 && isStandupRolling(foe)) return reset();
      const side=Math.sign(self.x-foe.x)||foe.facing;
      const edge=side>0?deck.end[0]:deck.start[0];
      const overheadEdge=side>0?other.end[0]:other.start[0];
      // Falling off the upper lip ends Raven's wake-up protection.
      // Keep room for the two walking samples before the turning jab.
      // The jab itself still waits for a fall and a visible turn back.
      if (foe.professionId==='RF' && height>=235 && height<=250 && self.facing===side &&
          isStandupRolling(foe) && (foe.state.endsWith('_FRONT')?foe.facing:-foe.facing)===-side) {
        const lip=side>0?'start':'end',room=(self.x-deck[lip][0])*side;
        if (room>=245 && room<=300 && Math.abs(deck[lip][0]-other[lip][0])<=8 &&
            foe.animationTime<=.6) return reset();
      }
      // A narrow shelf can carry the roller directly into the dash.
      // Stay out of that crossing unless already at the exit.
      if (height>0 && (overheadEdge-self.x)*side>110 && (overheadEdge-self.x)*side<350) return reset();
      if ((edge-self.x)*side<350) return reset();
      run={side,map,tick,last:tick-1,edge,origin:self.lineId};
    }
    if (run.last+1!==tick || map!==run.map || tick-run.tick>43 || self.lineId!==run.origin ||
        (run.edge-self.x)*run.side<160 || (self.x-foe.x)*run.side>695) return reset();
    run.last=tick;
    const dir=run.side>0?'RIGHT':'LEFT';
    return self.state==='RSI_WALK' && previous.includes(dir) ? [] : [dir];
  }
  return {keys,reset(){carry.reset();reset();}};
}
