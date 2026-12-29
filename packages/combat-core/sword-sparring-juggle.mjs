import {nearLift} from './sword-sparring-near-lift.mjs';
import {lineType} from './map-mechanics.mjs';
import {joinedFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Estimated knockdown from a GM dash ZZ followed by three jabs.
const gmDashAndJabs = 40.375;
// GM's dash ZZ and standing ZZZ have 47.5 base knockdown in total.
// Scale by the observed third Z (7.75 base) to include active modifiers.
const gmNextString = gauge => Math.max(0,gauge.pending??0)*47.5/7.75;
// At the end of a short shelf the first dash Z of the next string
// can knock down before GM reaches another launch.
const gmDashOpening = 7.8625;
const stagger = /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/;
const thirdJab = new Set(['RSI_COMBO_ZZZ','ESI_COMBO_ZZZ']);
const freeGround = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH_END','RSI_JUMP_LANDING']);

function enabledFloor(line) {
  if (!line || ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line))) return false;
  const enabled=line.nativeFields?.ENABLE ?? line.ENABLE;
  return ![false,0,'FALSE'].includes(enabled?.symbol??enabled?.$symbol??enabled);
}

// The third jab can push a target off the end of a diagonal before
// the standing pickup. Measure room along the floor, including depth.
function diagonalLift(self,foe,map,sign,frame,opening=false) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.facing!==sign || foe.knockdown?.activated || Math.abs(self.z-foe.z)<=35 ||
      (!opening && (!/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state) || foe.vx*sign<650 || foe.vx*sign>790))) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!enabledFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8) return null;
  const dx=floor.end[0]-floor.start[0],dz=floor.end[2]-floor.start[2];
  const length=Math.hypot(dx,dz),gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  if (dx<=0 || Math.abs(dz)<.85*dx || Math.abs(dz)>1.15*dx || gap<65 || gap>120) return null;
  const end=sign>0?floor.end:floor.start;
  const room=sign*((end[0]-foe.x)*dx+(end[2]-foe.z)*dz)/length;
  if (room<480) return null;
  // A raised edge can catch the spike before the jab reaches it.
  // Keep another 45 units when the upper floor starts at the lip.
  // At an open end, leave room for the grounded target to slide after Z.
  const tight=opening && room-Math.max(0,88-gap)<525;
  let shortLift=tight && !joinedFloor(map,floor,sign);
  for (const other of map.lines) {
    if (!enabledFloor(other) || Math.max(other.start[1],other.end[1])<=self.y+50 ||
        Math.min(other.start[1],other.end[1])>self.y+500 ||
        Math.min(other.start[2],other.end[2])>Math.max(foe.z,end[2])+35 ||
        Math.max(other.start[2],other.end[2])<Math.min(foe.z,end[2])-35 ||
        Math.max(other.start[0]*sign,other.end[0]*sign)<=foe.x*sign) continue;
    const near=(Math.min(other.start[0]*sign,other.end[0]*sign)-foe.x*sign)*length/dx;
    // On a tight approach even the first two jabs can carry Raven
    // forward. Allow for the spacing after those hits along the lane.
    if (tight && Math.abs(near-room)<=1) {
      shortLift=true;
      continue;
    }
    if (near<525) return null;
  }
  if (opening) return shortLift ? {floor:self.lineId,stage:'tap',sign,start:frame,diagonal:true} : null;
  return {floor:self.lineId,stage:'dash',sign,start:frame,nearLift:true,diagonal:true};
}

function shouldBrakeLkAirX(self,opponent,route,age,map) {
  if (age<1 || age>5 || self.state!=='RSI_JUMP_UP' ||
      !['RSI_DAMAGE_AIR_UP','RSI_DAMAGE_AIR_FALL'].includes(opponent.state)) return false;
  // After the third jab, Raven can drift over a seam before LK. On a
  // linked ramp, brake once both positions are on the checked run. X can
  // otherwise push Raven back while LK lands too far downhill to jab.
  const floor=self.lastTouchLineId;
  const crossing=floor!==route.floor || floor!==opponent.lastTouchLineId;
  // A short launch from ZZ can clear a seam before the spike. Once
  // both fighters share the slope, brake if LK would pass through.
  const shortRamp=crossing && opponent.professionId==='RF' && route.nearLift && route.overhead &&
    floor===opponent.lastTouchLineId;
  const linkedRamp=crossing && opponent.professionId==='RF' && (!route.nearLift || shortRamp) && !route.downhillExit &&
    !route.quickStrike && !route.lateStrike && !route.corner && !route.fourth &&
    route.strikeDelay==null && route.floors?.has(floor) && route.floors.has(opponent.lastTouchLineId);
  if (linkedRamp && (age<2 || opponent.manaBreak?.charge>=opponent.manaBreak?.minimumCharge)) return false;
  if (floor==null || (!linkedRamp && floor!==opponent.lastTouchLineId)) return false;
  const crossed=!linkedRamp && floor!==route.floor;
  if (crossed && ((!route.downhillExit && opponent.professionId!=='GM') || !route.floors?.has(floor) ||
      route.lateStrike || route.quickStrike || route.strikeDelay!=null || route.corner || route.fourth)) return false;
  if (crossed) {
    // A downhill takeoff adds enough airtime to cross again after X.
    const deck=map?.lines?.find(line=>line.lineId===floor);
    if (!deck || Math.abs(deck.end[1]-deck.start[1])>10) return false;
  }
  const gap=(opponent.x-self.x)*route.sign;
  const speed=self.vx*route.sign;
  if (gap<75 || gap>105 || speed<450) return false;

  // X is pressed on tick six. Estimate the gap when its native .10-second hit window opens.
  const animationSpeed=self.stats?.animationSpeedMultiplier??1;
  const ticks=8+Math.floor(.10*60/animationSpeed)-age;
  const targetSpeed=opponent.vx*route.sign;
  const drag=2000/60;
  const movingTicks=Math.min(ticks,Math.max(0,Math.ceil(Math.abs(targetSpeed)/drag)-1));
  const drift=Math.sign(targetSpeed)*movingTicks*(Math.abs(targetSpeed)-drag*(movingTicks+1)/2);
  // GM can still be in front at impact but behind LK by the landing
  // jab. Leave room for the rest of the dive before committing to X.
  const clearance=opponent.professionId==='GM' ? 45 : 12;
  const projected=gap+(drift-speed*ticks)/60;
  // Allow half a movement sample for body separation on the rising slope.
  const brake=shortRamp ? projected< -speed/120 : crossed ? projected<0 : projected<=clearance;
  // Keep the brake after contact on diagonals as well as ramps.
  if (brake && (linkedRamp || route.nearLift && route.diagonal)) route.coast=true;
  return brake;
}

// LK lands on the flat part after dash X. The victim travels farther and
// can cross a few short, connected ramp segments during the standing jab.
function highLanding(map,platforms,opponent,sign,clearance,early) {
  let deck=platforms.find(line=>{
    const near=Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign;
    return near>=(early?35:0) && near<=(early?325:160) && Math.abs(line.start[1]-line.end[1])<=5;
  });
  if (!deck) return null;
  const height=deck.start[1],rise=height-opponent.y;
  // From the third jab the first 400 units are enough for LK.
  // The standing pickup still needs the full connected runway below.
  const firstRun=Math.max(deck.start[0]*sign,deck.end[0]*sign)-opponent.x*sign;
  if (rise<300 || rise>315 || firstRun<(early?400:420)) return null;
  const shelf=deck.lineId;
  const remaining=new Set(platforms);
  while (remaining.delete(deck)) {
    const end=sign>0?deck.end:deck.start;
    if (Math.abs(end[1]-height)>25 || Math.abs(end[2]-opponent.z)>35) return null;
    if ((end[0]-opponent.x)*sign>=clearance)
      return remaining.size===0 ? {floor:opponent.lineId,shelf,height,high:true} : null;
    deck=joinedFloor(map,deck,sign);
  }
  return null;
}

function launchLane(self,opponent,map,sign,clearTrailingShelf,clearance,tryHigh,{shortStep,avoidDash,earlyFourth,earlyHigh,clearLowLip,passedLip,checkStack}={}) {
  if (!self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      Math.abs(self.y-opponent.y)>35 || Math.abs(self.z-opponent.z)>35) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!enabledFloor(floor) ||
      Math.abs(floor.start[1]-floor.end[1])>10 || Math.abs(floor.start[2]-floor.end[2])>35) return null;
  const end=sign>0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  const far=opponent.x+sign*clearance, left=Math.min(self.x,far),right=Math.max(self.x,far);
  const overhead=line=>{
    if (!enabledFloor(line)) return false;
    if (line===passedLip) return false;
    // GM's native dash X moves beyond a trailing shelf before either fighter rises into it.
    if (clearTrailingShelf && Math.max(line.start[0]*sign,line.end[0]*sign)<=opponent.x*sign-35) return false;
    // A short shelf behind the defender can end above the dash X
    // strike. The rising blade clears it before reaching platform height.
    if (clearLowLip && Math.abs(line.start[1]-self.y-240)<15 &&
        Math.abs(line.end[1]-line.start[1])<10 &&
        Math.min(line.start[0]*sign,line.end[0]*sign)<self.x*sign &&
        Math.max(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign<=150) return false;
    return Math.max(line.start[1],line.end[1])>self.y+50 && Math.min(line.start[1],line.end[1])<=self.y+500 &&
        Math.min(line.start[2],line.end[2])<=self.z+45 && Math.max(line.start[2],line.end[2])>=self.z-45;
  };
  const platforms=map.lines.filter(line=>overhead(line) &&
    Math.max(line.start[0],line.end[0])>=left && Math.min(line.start[0],line.end[0])<=right);
  if (tryHigh) return (end-self.x)*sign>=310 ? highLanding(map,platforms,opponent,sign,clearance,earlyHigh) : null;
  // LK's dash X can lift Raven onto a high shelf from underneath.
  // If the shelf covers the apex, cancel the third jab and stay on
  // the floor while there is room for another ZZZ in the gauge.
  const kd=opponent.knockdown;
  if (self.professionId==='LK' && self.state==='RSI_COMBO_ZZZ' && opponent.professionId==='RF' &&
      kd?.max>0 && !kd.activated && kd.now+Math.max(0,kd.pending??0)+25.5<kd.max &&
      (end-opponent.x)*sign>=300 &&
      platforms.some(line=>Math.abs(line.start[1]-self.y-480)<8 &&
        Math.abs(line.end[1]-line.start[1])<8 &&
        Math.min(line.start[0]*sign,line.end[0]*sign)<opponent.x*sign+345 &&
        Math.max(line.start[0]*sign,line.end[0]*sign)>opponent.x*sign+435)) {
    // A low lift needs 530 units of room. Another ZZZ moves Raven
    // roughly 220 units and can put the pickup on a second step.
    // Check past the ordinary dash lane, even on a later jab string.
    const nextStep=Math.min((end-opponent.x)*sign-30,...map.lines
      .filter(line=>overhead(line) && Math.min(line.start[1],line.end[1])<self.y+425 &&
        Math.max(line.start[0]*sign,line.end[0]*sign)>opponent.x*sign)
      .map(line=>Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign));
    return {floor:self.lineId,keepLow:true,liftRoom:nextStep>=530,liftEarly:nextStep<760};
  }
  // After clearing a low lip Raven can still land on a second deck.
  // The apex is within the landing radius even at a full 480 of rise.
  if (passedLip && self.professionId==='LK' && opponent.professionId==='RF' &&
      platforms.some(line=>Math.abs(line.start[1]-self.y-480)<8 &&
        Math.min(line.start[0]*sign,line.end[0]*sign)<opponent.x*sign+435 &&
        Math.max(line.start[0]*sign,line.end[0]*sign)>opponent.x*sign+345)) return null;
  if (!platforms.some(line=>Math.min(line.start[1],line.end[1])<self.y+480))
    return (end-opponent.x)*sign>=clearance+30 ? {floor:self.lineId} : null;
  // The launch needs room to leave the lower floor. Both fighters must be
  // able to land inside the same upper platform before the grounded pickup.
  const room=(end-self.x)*sign;
  if (room<265) return null;
  // A second step beyond the landing is harmless if even its near edge
  // is past the grounded follow-up. Never carry into overlapping decks.
  // Distance from the third jab to the second contact on the deck.
  const runway=self.professionId==='GM'?430:460;
  // Stacked decks can differ by a unit across the two walls. A top
  // beyond the pickup is harmless on either side of the same climb.
  const stacked=self.professionId==='GM' && gmKeepsStepPressure(self,opponent,map);
  // A second jab can still place the apex before the higher step.
  // Finishing ZZZ advances the defender under both platforms, where
  // the upper one catches the falling target before jump X connects.
  if (checkStack && (opponent.professionId==='LK' || opponent.professionId==='RF') && platforms.length===2 && room>=600 && !self.canNotJumpTime && !self.buffControls?.dashBlock) {
    const flatAt=rise=>platforms.find(line=>Math.abs(line.start[1]-self.y-rise)<=5 &&
      Math.abs(line.start[1]-line.end[1])<=5 && [line.start,line.end].every(p=>Math.abs(p[2]-self.z)<=25));
    const lower=flatAt(240),upper=flatAt(480);
    if (lower && upper) {
      const distance=line=>Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign;
      const near=distance(lower),high=distance(upper);
      const farEdge=Math.max(lower.start[0]*sign,lower.end[0]*sign)-opponent.x*sign;
      if (near>=240 && near<=290 && high>=(opponent.professionId==='RF'?430:440) && high<=500 && farEdge>=650)
        return {floor:self.lineId,shelf:lower.lineId,height:lower.start[1],
          lip:opponent.x*sign+near,near,farEdge,runway,beforeStack:true};
    }
  }
  const reachable=platforms.filter(line=>Math.min(line.start[1],line.end[1])<self.y+(stacked?475:480) ||
    Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign<runway);
  if (reachable.length!==1) return null;
  const shelf=reachable[0],rise=shelf.start[1]-self.y;
  if (rise<220 || rise>265 || Math.abs(shelf.end[1]-shelf.start[1])>10 ||
      [shelf.start[2],shelf.end[2]].some(z=>Math.abs(z-self.z)>45 || Math.abs(z-opponent.z)>45)) return null;
  const near=Math.min(shelf.start[0]*sign,shelf.end[0]*sign)-opponent.x*sign;
  const farEdge=Math.max(shelf.start[0]*sign,shelf.end[0]*sign)-opponent.x*sign;
  if (near<0 || farEdge<runway) return null;
  // GM can start dash X closer to the edge if the next step begins
  // directly above it. Keep the ordinary margin on gaps and slopes.
  if (room<310 && !(self.professionId==='GM' && opponent.professionId==='LK' &&
      self.state==='ESI_COMBO_ZZZ' && opponent.state.startsWith('RSI_DAMAGE_BIG_') &&
      self.vx*sign>=600 && opponent.vx*sign>=650 && near>=195 &&
      Math.abs(near-(end-opponent.x)*sign)<5 && Math.abs(rise-240)<5 && farEdge-near>=340)) return null;
  // With a short deck ahead, letting LK's third jab land moves the
  // next pickup too far forward. Cancel it into a flat reset first.
  if (self.professionId==='LK' && self.state==='RSI_COMBO_ZZ' && platforms.length===1 &&
      near>=690 && near<=750 && farEdge-near>=320 && farEdge-near<=390 &&
      (end-opponent.x)*sign>=710) return {floor:self.lineId,resetEarly:true};
  // GM advances about 260 units with the next standing ZZZ, versus
  // 385 with dash ZZ into ZZZ. Only wait when the longer route would
  // pass under the lip, spend the remaining knockdown allowance, or
  // leave too little room for the landing jab.
  // Reserve a steering margin for the second step at the far end.
  // The fourth Z reset and the following lift need about 970 units
  // through the second landing jab. If the deck ends earlier, use
  // the remaining standing-jab range to reach its near lip. A full
  // standing string moves the target just under 260 units.
  const roomForFourth=farEdge>=974;
  if (earlyFourth && near>615 && roomForFourth && platforms.length===1 &&
      (end-opponent.x)*sign>=645) return {floor:self.lineId};
  const reach=avoidDash && !roomForFourth ? 364 : 355;
  const approach=near>355 && shortStep && near-260<=reach && farEdge>=runway+260 &&
    (avoidDash || near<400 || farEdge<runway+400);
  if (near>(self.professionId==='GM'?365:355) && !approach) return null;
  // A stacked shelf over the middle of the landing can catch the defender
  // during the pickup. A step at the far end allows the short landing.
  if (platforms.some(line=>{
    if (line===shelf) return false;
    const lip=Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign;
    return lip<farEdge-10 && lip<runway+40+(approach?260:0);
  })) return null;
  return {floor:self.lineId,shelf:shelf.lineId,height:shelf.start[1],lip:opponent.x*sign+near,near,farEdge,runway,approach};
}

// A slope can share its endpoints with a flat run. Follow the authored
// links through the pickup rather than treating every seam as a drop.
function rampLane(self,foe,map,sign,beforeThird=false,resetEarly=false) {
  if (!self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      Math.abs(self.z-foe.z)>20 || Math.abs(self.y-foe.y)>40) return null;
  const start=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!start || !enabledFloor(start)) return null;
  const floors=new Set();
  let line=start,bent=false;
  const lord=self.professionId==='LK';
  // A third jab moves the defender toward the lip. Allow an earlier
  // dash cancel on ZZ if its normal follow-up would pass under a shelf.
  const reach=lord ? (beforeThird?645:560) : 455;
  const end=foe.x+sign*reach;
  // At half gauge another two ZZZ strings can force a knockdown.
  // LK can pick up the target a little higher on a connected ascent.
  // GM can continue uphill from the shelf after a rising Z. Take
  // fourth Z before another dash string fills the remaining gauge.
  const loaded=(lord || self.professionId==='GM' && foe.professionId==='GM' &&
    self.grounded && foe.grounded && foe.mp<foe.manaBreak?.minimumCharge && self.mp<2*self.manaBreak?.minimumCharge) &&
    foe.knockdown?.max>0 && foe.knockdown.now>=.5*foe.knockdown.max;
  // After ZZZ, LK can launch RF downhill at half knockdown or more.
  // Keep the ordinary jab finish against low HP and check every
  // subsequent floor with its usual slope and overhead limits.
  const downhillLift=loaded && lord && !beforeThird && self.lineId===foe.lineId &&
    foe.professionId==='RF' && foe.hp>foe.hpMax*.05;
  let launchY;
  while (line && !floors.has(line.lineId)) {
    const width=line.end[0]-line.start[0],rise=Math.abs(line.end[1]-line.start[1]);
    const uphill=sign*(line.end[1]-line.start[1])>0;
    const maxGrade=loaded && uphill || downhillLift && line===start ? .375 : .35;
    if (!enabledFloor(line) || width<=0 || rise>maxGrade*width ||
        [line.start,line.end].some(p=>Math.abs(p[2]-self.z)>20)) return null;
    floors.add(line.lineId);
    const x=foe.x+sign*115;
    if(x>=line.start[0] && x<=line.end[0])
      launchY=line.start[1]+(x-line.start[0])/width*(line.end[1]-line.start[1]);
    if (rise>10) bent=true;
    if ((line[sign>0?'end':'start'][0]-end)*sign>=0) break;
    line=joinedFloor(map,line,sign);
  }
  if (!line || !bent || !floors.has(foe.lineId) ||
      (line[sign>0?'end':'start'][0]-end)*sign<0) return null;
  // On a descending ramp the lift starts lower than the jab. A high
  // platform can still catch LK's target on the way down. GM's fourth
  // Z has a shorter horizontal carry and a lower arc at the pickup.
  const descending=!lord && self.y-launchY>10;
  let overhead=false,lateStrike=false,downhillExit=false;
  for (const other of map.lines) {
    if (!enabledFloor(other) || floors.has(other.lineId) ||
        Math.min(other.start[0],other.end[0])>Math.max(self.x,end) ||
        Math.max(other.start[0],other.end[0])<Math.min(self.x,end) ||
        Math.min(other.start[2],other.end[2])>self.z+45 ||
        Math.max(other.start[2],other.end[2])<self.z-45) continue;
    const y=Math.min(other.start[1],other.end[1]);
    const near=Math.min(other.start[0]*sign,other.end[0]*sign)-foe.x*sign;
    if (y<=self.y+35 || y>self.y+500) continue;
    // On the way down to a flat landing, GM can finish both pickup
    // jabs before reaching a low platform near the end of the runway.
    if (descending && near>=410 && y-launchY>=220 && Math.abs(line.start[1]-line.end[1])<=10) continue;
    // A dash string can pass through the opponent. On the return
    // trip the launch carries them out from beneath a trailing deck.
    const far=Math.max(other.start[0]*sign,other.end[0]*sign)-foe.x*sign;
    if (lord && ((beforeThird && foe.state.endsWith('_BACK')) || resetEarly) && near<=0 && far>=0 && far<=355 &&
        y-launchY>=420 && line[sign>0?'end':'start'][1]>self.y+30) {
      overhead=true;
      continue;
    }
    // When another dash string would fill the gauge, GM can launch
    // downhill out from under a trailing shelf. Fourth Z carries the
    // target past its edge before the spike, onto the same flat run.
    const gauge=foe.knockdown;
    if (descending && near<=0 && far>=0 && far<=270 && y-launchY>=320 &&
        gauge?.max>0 && gauge.now+Math.max(0,gauge.pending??0)+gmDashAndJabs>=gauge.max &&
        Math.abs(other.start[1]-other.end[1])<=10 && Math.abs(line.start[1]-line.end[1])<=10 &&
        Math.abs(launchY-line.start[1])<=10 && (line[sign>0?'end':'start'][0]-foe.x)*sign>=600) {
      overhead=true;
      continue;
    }
    // The downhill dash carries the defender clear of a trailing shelf
    // before the spike reaches its edge.
    if (lord && loaded && !beforeThird && self.y-launchY>=20 && near<=0 && far>=0 && far<=335 &&
        y-launchY>=300 && Math.abs(launchY-line.start[1])<=45 &&
        Math.abs(other.start[1]-other.end[1])<=10 && Math.abs(line.start[1]-line.end[1])<=10 &&
        (line[sign>0?'end':'start'][0]-foe.x)*sign>=600) {
      overhead=downhillExit=true;
      continue;
    }
    if (y-self.y<290) return null;
    if (lord && near<510) {
      // With a short approach to the overhead edge, LK has time for ZZ only. A later dive
      // meets the target below the platform before the knockdown reaction.
      // The target may have moved on the contact tick. Keep enough
      // runway for the attacker's own dash in either update order.
      const approach=near+(foe.x-self.x)*sign;
      if (!beforeThird || near<380 || approach<460 || !(self.y-launchY>=25) || !(y-launchY>=350)) return null;
      lateStrike=true;
    }
    if (!lord && near<365 && !(y-launchY>=420)) {
      // Hit the falling target later so the horizontal push from X
      // carries them under the leading edge of the upper platform.
      if (!descending || near<300 || !(y-launchY>=385)) return null;
      lateStrike=true;
    }
    overhead=true;
  }
  return {floor:self.lineId,floors,overhead,lateStrike,downhillExit};
}

// At the foot of a descent the overhead ledge can catch dash X
// before the aerial strike opens. Approach from the other side when
// there is room for the dash string to cross onto a flat landing.
function downhillCatch(self,foe,map,sign,frame) {
  const gap=(foe.x-self.x)*sign;
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.facing!==sign || gap<70 || gap>115 || Math.abs(self.z-foe.z)>15 || foe.knockdown?.activated) return null;
  const slope=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!enabledFloor(slope)) return null;
  const grade=sign*(slope.start[1]-slope.end[1])/(slope.end[0]-slope.start[0]);
  if (!(grade>=.25 && grade<=.35)) return null;
  const flat=joinedFloor(map,slope,sign);
  if (!enabledFloor(flat) || Math.abs(flat.start[1]-flat.end[1])>10 ||
      [flat.start,flat.end].some(p=>Math.abs(p[2]-self.z)>20)) return null;
  const lip=slope[sign>0?'end':'start'],room=(lip[0]-foe.x)*sign;
  if (room<85 || room>=380 || (lip[0]-self.x)*sign>=460 ||
      flat.end[0]-flat.start[0]+room<560) return null;
  const deck=map.lines.some(l=>enabledFloor(l) && Math.abs(l.start[1]-l.end[1])<=10 &&
      l.start[1]-lip[1]>=455 && l.start[1]-lip[1]<=500 &&
      Math.abs(l[sign>0?'start':'end'][0]-lip[0])<20 && Math.abs(l.start[2]-self.z)<20);
  if (!deck) return null;
  // The crossing sequence can add just over 65 knockdown before
  // dash X. Keep the shorter routes available when the gauge is high.
  const gauge=foe.knockdown;
  if (room<285 && !(gauge?.now+Math.max(0,gauge?.pending??0)+66<gauge?.max)) return null;
  return {stage:'tap',floor:self.lineId,floors:new Set([self.lineId,flat.lineId]),
    pass:room<285,lateStrike:true,start:frame,sign};
}

// Critical Dive into XX2X leaves room for Roll on this two-step wall.
// Use the grounded pickup after each fourth Z and jump X to reduce
// knockdown while the knight still has enough MP to escape.
export function gmKeepsStepPressure(self,foe,map) {
  if (self.professionId!=='GM' || foe.professionId!=='LK' || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>10 ||
      !(self.mpMax-self.mp<=20 && foe.mp>=foe.manaBreak?.minimumCharge) ||
      !(foe.hp<foe.hpMax*.35 && self.hp>self.hpMax*.5) ||
      !stagger.test(foe.state) || !map?.lines) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId), sign=self.facing;
  const wall=line=>sign>0?line.end[0]:line.start[0];
  const link=line=>sign>0?line.nextLine:line.beforeLine;
  const flat=l=>enabledFloor(l) && Math.abs(l.end[1]-l.start[1])<=5 &&
    Math.abs(l.start[2]-self.z)<10 && Math.abs(l.end[2]-self.z)<10;
  if (!flat(floor)) return false;
  const room=(wall(floor)-foe.x)*sign;
  // A stationary light stagger after Charge can be one jab farther
  // from the wall. A moving stagger still needs the tighter limit.
  const still=foe.state.startsWith('RSI_DAMAGE_SMALL_') && Math.abs(foe.vx)<1;
  if (room<0 || room>(still?1490:1450)) return false;
  const stack=map.lines.filter(l=>flat(l) && Math.abs(wall(l)-wall(floor))<25 &&
    Math.abs(l.start[1]-self.y)<495).sort((a,b)=>a.start[1]-b.start[1]);
  if (stack.length!==3) return false;
  const [base,step,top]=stack;
  const touches=(a,b)=>link(b)===-2 && Math.abs(b.start[1]-a.start[1]-240)<10;
  return link(base)===-1 && touches(base,step) && touches(step,top) &&
    step.end[0]-step.start[0]>=430 && top.end[0]-top.start[0]>=250;
}

// Fourth Z rises below a second deck two steps up. When the defender
// is at the first lip, take jump X late enough to land on that shelf.
// A flat spike here would leave the attacker underneath the target.
function gmStackedLift(self,foe,map,sign,closing=false) {
  if (!['LK','RF'].includes(foe.professionId) || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>10 ||
      !foe.state.startsWith('RSI_DAMAGE_BIG_') || foe.vx*sign<650 || foe.vx*sign>800) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!enabledFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5 ||
      Math.abs(floor.start[2]-floor.end[2])>10) return null;
  const far=(sign>0 ? floor.end[0] : floor.start[0])*sign;
  if (far-foe.x*sign<430) return null;
  const decks=map.lines.filter(l=>enabledFloor(l) &&
    Math.min(l.start[0]*sign,l.end[0]*sign)<=foe.x*sign+(closing?500:430) &&
    Math.max(l.start[0]*sign,l.end[0]*sign)>=self.x*sign &&
    Math.min(l.start[2],l.end[2])<=foe.z+30 && Math.max(l.start[2],l.end[2])>=foe.z-30 &&
    Math.min(l.start[1],l.end[1])<foe.y+500 && Math.max(l.start[1],l.end[1])>foe.y+30);
  if (decks.length!==2) return null;
  const shelf=decks.find(l=>Math.abs(l.start[1]-foe.y-240)<=10 &&
    Math.abs(l.start[1]-l.end[1])<5 && [l.start,l.end].every(p=>Math.abs(p[2]-foe.z)<15));
  if (!shelf || decks.some(l=>l!==shelf && Math.min(l.start[1],l.end[1])<foe.y+460)) return null;
  const lip=Math.min(shelf.start[0]*sign,shelf.end[0]*sign);
  const remaining=lip-foe.x*sign;
  const room=Math.max(shelf.start[0]*sign,shelf.end[0]*sign)-foe.x*sign;
  if (foe.professionId==='RF') {
    // The high deck must end behind the lower lip. Fourth Z can
    // pass beneath it and still carry RF onto the short step.
    const high=decks.find(l=>l!==shelf);
    if (remaining<0 || remaining>200 || room<450 || Math.max(high.start[0]*sign,high.end[0]*sign)>lip+5) return null;
  } else if (closing) {
    // Fourth Z and rising X advance about 320 units. The second
    // shelf must begin beyond the first pickup.
    const high=decks.find(l=>l!==shelf);
    if (remaining<205 || remaining>285 || room<640 ||
        Math.min(high.start[0]*sign,high.end[0]*sign)-foe.x*sign<405) return null;
  } else if (Math.abs(remaining)>35 || room<430) return null;
  return {floor:self.lineId,shelf:shelf.lineId,height:shelf.start[1],lip,fourthLift:true};
}

// At a closed end, the defender can no longer slide through the full
// approach assumed by launchLane. Distinguish a bare wall from an upper
// landing that projects beyond the lower floor. Reject ordinary drop-offs.
function pinnedLift(self,foe,map,sign,{opening=false,lastJab=false,afterContact=0}={}) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.z-foe.z)>8 || Math.abs(self.y-foe.y)>2 || self.buffControls?.dashBlock ||
      foe.buffs?.some(b=>b.templateId===238)) return null;
  // In a mirror, a full bar can buy screen stop before Iron Body
  // returns. Let the normal spend decision run if fourth Z would
  // arrive after the defender can already activate the counter.
  if (self.professionId==='GM' && foe.professionId==='GM' && self.mpMax-self.mp<=20 &&
      (foe.cooldowns?.[28218]??0)<=20/60 &&
      foe.loadout?.some(s=>s?.skillId===28218 && foe.mp>=(s.branchId==='memo-27'?102:120))) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!enabledFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>1 ||
      Math.abs(floor.start[2]-floor.end[2])>1) return null;
  const elevated=foe.y>map.bounds?.min?.[1]+1;
  if (!elevated && !(Math.abs(map.bounds?.min?.[1]-foe.y)<=1)) return null;
  const edge=sign>0?floor.end:floor.start;
  const link=sign>0?floor.nextLine:floor.beforeLine;
  const limit=(sign>0?map.bounds?.max:map.bounds?.min)?.[0];
  if (limit==null || ![-1,-2].includes(link) || Math.abs(foe.z-edge[2])>5) return null;
  const remaining=(edge[0]-foe.x)*sign;
  const obstructed=height=>map.lines.some(l=>enabledFloor(l) &&
    Math.max(l.start[1],l.end[1])>foe.y+20 && Math.min(l.start[1],l.end[1])<foe.y+height &&
    Math.min(l.start[0]*sign,l.end[0]*sign)<=edge[0]*sign+50 &&
    Math.max(l.start[0]*sign,l.end[0]*sign)>=self.x*sign-30 &&
    Math.min(l.start[2],l.end[2])<=foe.z+45 && Math.max(l.start[2],l.end[2])>=foe.z-45);
  // A sliding third jab will reach the hard stop even on a floor
  // without a wall link. Never treat an open ledge that way.
  if (!opening && !lastJab && self.professionId==='GM' && foe.professionId==='GM' &&
      link===-1 && Math.abs(limit-edge[0])<=1 && remaining>=75 && remaining<=155 &&
      foe.state.startsWith('RSI_DAMAGE_BIG_') && foe.vx*sign>=650 && foe.vx*sign<=800 &&
      foe.knockdown?.max>0 && afterContact+gmDashAndJabs>=foe.knockdown.max &&
      afterContact<=.9*foe.knockdown.max && !obstructed(430) &&
      !(foe.loadout?.some(s=>s?.skillId===28218 && foe.mp+15>=(s.branchId==='memo-27'?102:120)) &&
        !(foe.cooldowns?.[28218]>65/60)))
    return {floor:self.lineId,corner:true};
  // At the end of a short elevated deck, two dash strings can pin
  // the defender until knockdown. Fourth Z reaches the next step
  // while the defender is still near the first lip. Dash X can
  // overshoot the pickup when the higher deck is set back.
  if (elevated && !opening && !lastJab && self.professionId==='GM' && foe.professionId==='LK' &&
      link===-1 && remaining>=0 && remaining<=150 && foe.state.startsWith('RSI_DAMAGE_BIG_') &&
      foe.vx*sign>=650 && foe.vx*sign<=800 && foe.knockdown?.max>0 &&
      afterContact+2*gmDashAndJabs>=foe.knockdown.max && afterContact<=43) {
    const at=(d,h)=>surfaceBelow(map,edge[0]+d*sign,foe.y+h,foe.z,20);
    const step=at(100,300),cap=at(-80,510);
    // Two steps in succession. The first one is too short for dash
    // X, but fourth Z leaves room for the jab and a second lift.
    if (enabledFloor(step) && at(-80,510)===floor &&
        Math.abs(step.start[1]-foe.y-240)<5 && Math.abs(step.end[1]-step.start[1])<5 &&
        at(20,510)===step && at(320,510)===step) {
      const upper=at(400,510);
      if (enabledFloor(upper) && Math.abs(upper.start[1]-foe.y-480)<5 &&
          Math.abs(upper.end[1]-upper.start[1])<5 && at(970,510)===upper)
        return {floor:self.lineId,corner:true,shelf:step.lineId,height:step.start[1],lip:edge[0]*sign};
    }

    if (enabledFloor(step) && enabledFloor(cap) && at(-80,300)===floor &&
        Math.abs(step.start[1]-foe.y-240)<5 && Math.abs(step.end[1]-step.start[1])<5 &&
        Math.abs(cap.start[1]-foe.y-480)<5 && Math.abs(cap.end[1]-cap.start[1])<5 &&
        at(60,510)===step && at(360,510)===step && at(630,510)===step)
      return {floor:self.lineId,corner:true,shelf:step.lineId,height:step.start[1],lip:edge[0]*sign};
  }
  // The next dash Z would fill the gauge before the launch. Use dash
  // X while there is still room for the approach and let aerial
  // X send the defender back across GM for the landing jab.
  if (lastJab) {
    if (link!==-2 || remaining<75 || remaining>155 || floor.end[0]-floor.start[0]<525 ||
        !foe.state.startsWith('RSI_DAMAGE_BIG_') || foe.vx*sign<650 ||
        obstructed(450)) return null;
    return {floor:self.lineId};
  }
  // A long deck at the map limit can stop the fourth blade's slide
  // without a wall link. Start farther back before dash ZZ and the
  // next three jabs force a natural knockdown.
  const slideToLimit=link===-1 && foe.professionId==='LK' && remaining<=145 &&
    Math.abs(floor.end[0]-floor.start[0])>=525 && afterContact+gmDashAndJabs>=foe.knockdown?.max &&
    afterContact<.8*foe.knockdown.max;
  if (elevated && !opening && self.professionId==='GM' &&
      (foe.professionId==='LK' || foe.professionId==='RF') &&
      (link===-2 || Math.abs(limit-edge[0])<=1) && remaining>=0 && (remaining<=75 || slideToLimit) &&
      foe.state.startsWith('RSI_DAMAGE_BIG_') && foe.vx*sign>=650 && foe.vx*sign<=800 &&
      Math.abs(floor.end[0]-floor.start[0])>=250 && foe.knockdown?.max>0) {
    // The third jab is pushing the defender into the wall. Two more
    // dash strings would fill the gauge. Fourth Z peaks around 390
    // units above the deck, so keep a margin below any overhead line.
    const gauge=foe.knockdown;
    const projected=gauge.now+Math.max(0,gauge.pending??0);
    // A short second step against the same solid wall can take the
    // spike and jab even though it blocks an ordinary flat launch.
    if (foe.professionId==='RF' && link===-2 && remaining<=10 &&
        projected+gmDashAndJabs+gmDashOpening>=gauge.max) {
      const cap=map.lines.find(l=>enabledFloor(l) &&
        (sign>0?l.nextLine:l.beforeLine)===-2 &&
        Math.abs((sign>0?l.end:l.start)[0]-edge[0])<=10 &&
        Math.abs(l.start[1]-foe.y-240)<5 && Math.abs(l.start[1]-l.end[1])<5 &&
        [l.start,l.end].every(p=>Math.abs(p[2]-foe.z)<=10) &&
        l.end[0]-l.start[0]>=250);
      // A back hit lets GM cross Raven as the pushboxes meet on the upper
      // wall. Jump vertically so X still faces the defender at contact.
      if (cap) return {floor:self.lineId,corner:true,verticalSpike:foe.facing===sign,
        shelf:cap.lineId,height:cap.start[1],
        lip:Math.min(cap.start[0]*sign,cap.end[0]*sign)};
    }
    if (projected+2*gmDashAndJabs>=gauge.max && !obstructed(430))
      return {floor:self.lineId,corner:true,verticalSpike:true,airBrake:true};
  }
  // Dash X carries LK about 370 units past the third jab. Where
  // the overhang ends before that point, stay below it and jab as
  // LK descends. A jumping follow-up can cross the edge too soon.
  if (elevated && !opening && self.professionId==='GM' && foe.professionId==='LK' &&
      link===-1 && remaining>=390 && remaining<=420 && foe.vx*sign>=700 && foe.vx*sign<=780 &&
      foe.state.startsWith('RSI_DAMAGE_BIG_') && foe.knockdown?.max>0 &&
      afterContact>=.55*foe.knockdown.max && afterContact<.85*foe.knockdown.max) {
    const at=(d,h)=>surfaceBelow(map,foe.x+sign*d,foe.y+h,foe.z,20);
    const overhang=at(0,280),lower=at(460,30);
    if (enabledFloor(overhang) && enabledFloor(lower) && at(150,280)===overhang &&
        at(240,280)===floor && at(370,280)===floor && at(620,30)===lower &&
        Math.abs(overhang.start[1]-foe.y-240)<5 && Math.abs(lower.start[1]-foe.y+240)<5 &&
        [overhang,lower].every(l=>Math.abs(l.start[1]-l.end[1])<5))
      return {floor:self.lineId,walkTo:edge[0]};
  }
  // A full dash string here will cap knockdown. Carry the fourth
  // blade toward the wall and follow its launch with a rising X.
  if (elevated && !opening && self.professionId==='GM' && foe.professionId==='LK' &&
      link===-2 && Math.abs(limit-edge[0])<=1 && remaining>=225 && remaining<=385 &&
      foe.state.startsWith('RSI_DAMAGE_BIG_') && foe.vx*sign>=650 && foe.vx*sign<=800 &&
      foe.knockdown?.max>0 && afterContact+gmDashAndJabs>=foe.knockdown.max &&
      afterContact<foe.knockdown.max-10 && !obstructed(430))
    return {floor:self.lineId,corner:true};
  // The end of a low floor can arrest the jab slide just shy of the
  // lip. Keep the shelf lift when the next dash will close that gap.
  // Raven slides up to 140 units before dash X connects. If another
  // ZZZ would fill the gauge, use that slide to reach the step now.
  const nearLip=!opening && !elevated && self.professionId==='LK' && remaining>1 &&
    (limit-edge[0])*sign>=390 && foe.state.startsWith('RSI_DAMAGE_SMALL_') &&
    (foe.professionId==='GM' && foe.vx*sign>=650 && remaining<=2 ||
     foe.professionId==='RF' && foe.vx*sign>=700 && foe.vx*sign<=780 && remaining<=140 &&
     afterContact+25.5>=foe.knockdown?.max);
  // The map limit can arrest the slide even on an open-ended line.
  // The closing jab leaves room for a launch but not another Z.
  const flushWall=elevated && !opening && self.professionId==='LK' && foe.professionId==='RF' &&
    link===-1 && Math.abs(limit-edge[0])<=1 && remaining>=0 && remaining<=30 &&
    foe.vx*sign>=650 && foe.vx*sign<=780 && afterContact+9.25>=foe.knockdown?.max;
  // Allow the push from a running jab to close the last gap to a
  // double shelf. A further ZZZ could leave too little room for XXZ.
  const sliding=opening && self.professionId==='LK' && foe.professionId==='RF' &&
    remaining>40 && remaining<=220 && foe.vx*sign>=580 && foe.vx*sign<=700 &&
    foe.state.startsWith('RSI_DAMAGE_SMALL_') && foe.knockdown?.now>=49;
  if (Math.abs(remaining)>(opening?40:1) && !nearLip && !flushWall && !sliding) return null;
  const shelves=map.lines.filter(l=>enabledFloor(l) &&
    Math.max(l.start[1],l.end[1])>foe.y+20 && Math.min(l.start[1],l.end[1])<=foe.y+500 &&
    Math.min(l.start[0]*sign,l.end[0]*sign)<=edge[0]*sign+420 && Math.max(l.start[0]*sign,l.end[0]*sign)>=edge[0]*sign-125 &&
    Math.min(l.start[2],l.end[2])<=foe.z+45 && Math.max(l.start[2],l.end[2])>=foe.z-45);
  // A short cap inset a few units from the wall catches both actors.
  // Take the lift before another standing ZZZ fills the gauge.
  if (elevated && !opening && self.professionId==='LK' && foe.professionId==='RF' &&
      (link===-2 || flushWall) && shelves.length===1 && foe.state.startsWith('RSI_DAMAGE_SMALL_') &&
      afterContact+25.5>=foe.knockdown?.max && afterContact<foe.knockdown.max) {
    const cap=shelves[0],wall=sign>0?cap.end:cap.start;
    const inset=(edge[0]-wall[0])*sign;
    if ((sign>0?cap.nextLine:cap.beforeLine)===-2 && (sign>0?cap.beforeLine:cap.nextLine)===-1 &&
        (flushWall ? Math.abs(inset)<=1 : inset>0 && inset<=10) &&
        Math.abs(cap.start[1]-foe.y-240)<=5 && Math.abs(cap.start[1]-cap.end[1])<=5 &&
        Math.abs(cap.end[0]-cap.start[0])>=250 && [cap.start,cap.end].every(p=>Math.abs(p[2]-foe.z)<=10))
      return {floor:self.lineId,corner:true,shelf:cap.lineId,height:cap.start[1],high:flushWall,
        lip:Math.min(cap.start[0]*sign,cap.end[0]*sign)};
  }
  if (elevated && !opening && self.professionId==='GM' && foe.professionId==='LK' &&
      foe.state.startsWith('RSI_DAMAGE_BIG_') && shelves.length===1 &&
      foe.knockdown?.now+Math.max(0,foe.knockdown?.pending??0)>=35 &&
      (link===-2 || link===-1 && foe.state==='RSI_DAMAGE_BIG_BACK' &&
        Math.abs(limit-edge[0])<=1 && afterContact+gmDashAndJabs>=foe.knockdown.max)) {
    // At a map limit without a linked wall, dash X keeps LK on
    // the outside during the climb. A fourth Z can swap sides
    // and send the next string back over the spring.
    const cap=shelves[0],wall=sign>0?cap.end:cap.start;
    if ((sign>0?cap.nextLine:cap.beforeLine)===-2 && Math.abs(wall[0]-edge[0])<=15 &&
        Math.abs(cap.start[1]-foe.y-240)<=5 && Math.abs(cap.start[1]-cap.end[1])<=5 &&
        Math.abs(cap.end[0]-cap.start[0])>=230 && [cap.start,cap.end].every(p=>Math.abs(p[2]-foe.z)<10))
      return {floor:self.lineId,corner:true,rampDash:link===-1,shelf:cap.lineId,height:cap.start[1],
        lip:Math.min(cap.start[0]*sign,cap.end[0]*sign)};
  }
  // With the defender pinned at the map boundary and no upper shelf
  // above the wall, fourth Z can spike straight back to this deck.
  // Spend the lift before the dash string would cap knockdown.
  if (elevated && !opening && self.professionId==='GM' && foe.professionId==='LK' &&
      foe.state.startsWith('RSI_DAMAGE_BIG_') && !shelves.length && Math.abs(limit-edge[0])<=1 &&
      Math.abs(floor.end[0]-floor.start[0])>=400 &&
      foe.knockdown?.max>0) {
    const gauge=foe.knockdown;
    const projected=gauge.now+Math.max(0,gauge.pending??0);
    // Keep the original Awakening or short finish at a near-full
    // gauge. A funded defender can break on the longer airborne link.
    if (projected+gmDashAndJabs>=gauge.max &&
        (foe.mp<foe.manaBreak?.minimumCharge || projected<gauge.max-10))
      return {floor:self.lineId,corner:true};
  }
  // At a hard wall, dash X lowers knockdown before the next jab.
  // A standing ZZZ normally adds 25.5. Launch even above 95 when
  // the whole spike and pickup can stay on this raised deck.
  // An unlinked edge at the map limit also stops the knockback.
  const boundary=link===-1 && foe.professionId==='RF' && Math.abs(remaining)<=1 &&
    !self.buffControls?.jumpBlock && foe.vx*sign>=650 && foe.vx*sign<=790 &&
    self.canNotJumpTime<=0 && foe.state==='RSI_DAMAGE_SMALL_BACK' && !obstructed(500);
  if (!opening && elevated && self.professionId==='LK' && (link===-2 || boundary) && !shelves.length &&
      Math.abs(limit-edge[0])<=1 && floor.end[0]-floor.start[0]>=430 &&
      foe.state.startsWith('RSI_DAMAGE_SMALL_') && afterContact+25.5>=foe.knockdown?.max) {
    // GM can activate Strong Iron Body during hitstun. Budget two
    // seconds and 40 MP for both X hits, the jab string and assists.
    const counter=foe.professionId==='GM' && (foe.cooldowns?.[28218]??0)<=2 &&
      foe.loadout?.some(s=>s?.skillId===28218 && foe.mp+40>=(s.branchId==='memo-27'?102:120));
    if (boundary) {
      // Keep Raven in the corner when he can break and still afford Mega Drill.
      const hold=foe.mp>=foe.manaBreak?.minimumCharge+50;
      return {floor:self.lineId,corner:true,boundary:true,verticalSpike:hold,airBrake:hold,coast:hold};
    }
    if (!counter) return {floor:self.lineId,corner:true};
  }
  if (afterContact>95) return null;
  if (elevated) {
    // The defender can be blocked by a raised side platform high above
    // the bottom lane. Use the ordinary shelf spike while the defender
    // is still pinned. Require support for the following jab string.
    const gauge=foe.knockdown;
    if (opening || self.professionId!=='LK' || !(gauge?.max>0) ||
        gauge.now+Math.max(0,gauge.pending??0)<.8*gauge.max) return null;
    const shelf=shelves.find(l=>Math.abs(l.start[1]-foe.y-240)<=1 &&
      Math.abs(l.end[1]-l.start[1])<=1 && [l.start,l.end].every(p=>Math.abs(p[2]-foe.z)<=8) &&
      Math.abs(Math.min(l.start[0]*sign,l.end[0]*sign)-edge[0]*sign)<=1);
    if (!shelf || shelves.some(l=>l!==shelf &&
        (Math.min(l.start[1],l.end[1])-foe.y<475 ||
         Math.max(l.start[0]*sign,l.end[0]*sign)-edge[0]*sign>40))) return null;
    const farEdge=Math.max(shelf.start[0]*sign,shelf.end[0]*sign)-foe.x*sign;
    if (farEdge<560) return null;
    return {floor:self.lineId,corner:true,shelf:shelf.lineId,height:shelf.start[1],lip:edge[0]*sign,farEdge};
  }
  if (opening && shelves.length!==2) return null;
  if (shelves.every(l=>Math.min(l.start[1],l.end[1])-foe.y>=475) && Math.abs(limit-edge[0])<=1) {
    // The upper line's closed start catches the descent sooner than
    // its end. On that side LK needs the first jump-cancel window.
    const quickStrike=self.professionId==='LK' && shelves.some(l=>l.beforeLine===-2 && Math.abs(l.start[0]-edge[0])<=1);
    // Against the sword fighters, start the dive one sample later.
    // An immediate 82X swings below them before the upper line catches
    // the descent. Keep the earlier spike against RF.
    const strikeDelay=quickStrike && (foe.professionId==='GM' || foe.professionId==='LK') ? 1 : undefined;
    return {floor:self.lineId,corner:true,quickStrike,strikeDelay};
  }
  const [top,...higher]=shelves.sort((a,b)=>a.start[1]-b.start[1]);
  if (!top || Math.abs(top.end[1]-top.start[1])>1 || Math.abs(top.start[1]-foe.y-240)>1 ||
      [top.start,top.end].some(p=>Math.abs(p[2]-foe.z)>8) ||
      Math.min(top.start[0]*sign,top.end[0]*sign)>edge[0]*sign) return null;
  const room=Math.max(top.start[0]*sign,top.end[0]*sign)-edge[0]*sign;
  if (opening) {
    // Dash X sends the target onto the second deck before LK can
    // follow. XXZ launches low enough to spike onto the first one.
    const ceiling=higher[0],gap=(foe.x-self.x)*sign;
    const gauge=foe.knockdown;
    if (self.professionId!=='LK' || self.facing!==sign || gap<69 || gap>115 ||
        gauge?.activated || !(gauge?.now+Math.max(0,gauge?.pending??0)+30<gauge?.max) ||
        Math.abs(room)>20 || top.end[0]-top.start[0]<180 ||
        Math.abs(ceiling.start[1]-foe.y-480)>2 || Math.abs(ceiling.end[1]-ceiling.start[1])>1 ||
        Math.abs(Math.max(ceiling.start[0]*sign,ceiling.end[0]*sign)-edge[0]*sign)>20 ||
        [ceiling.start,ceiling.end].some(p=>Math.abs(p[2]-self.z)>8)) return null;
    // At a double ledge, dash X launches GM onto the ceiling. XXZ
    // stays low enough for a fast spike and a turn on the middle deck.
    if (foe.professionId==='GM') {
      const projected=gauge.now+Math.max(0,gauge.pending??0);
      if (!self.superArmor || self.state!=='RSI_WALK' || foe.state!=='RSI_DAMAGE_SMALL_BACK' ||
          foe.mp>=foe.manaBreak?.minimumCharge || projected<.3*gauge.max || projected+32>=gauge.max ||
          Math.abs(remaining)>1 || Math.abs(room)>8 || (sign>0?top.nextLine:top.beforeLine)!==-2 ||
          Math.abs(top.end[0]-top.start[0])<430 || (sign>0?ceiling.nextLine:ceiling.beforeLine)!==-2)
        return null;
      return {floor:self.lineId,floors:new Set([self.lineId,top.lineId]),stage:'shortLift',strikeDelay:4};
    }
    return {floor:self.lineId,shelf:top.lineId,height:top.start[1],high:true,stage:'shortLift'};
  }
  const overhang=room>=390 && Math.abs(edge[0]+sign*room-limit)<=1 &&
    higher.every(l=>Math.min(l.start[1],l.end[1])>=foe.y+475 && Math.max(l.start[0]*sign,l.end[0]*sign)<=edge[0]*sign);
  if (overhang && self.professionId==='LK')
    return {floor:self.lineId,corner:true,high:true,height:top.start[1],shelf:top.lineId};
  // Fourth Z needs more height to let GM follow the target up.
  if (self.professionId==='GM' && (overhang || Math.abs(room)<=20)) {
    // At a flush closed upper wall, holding forward on the rise swaps
    // sides before X. Keep the fourth-Z timing, but rise and land in
    // place so the same facing covers the spike and the standing jab.
    const pinned=!overhang && (sign>0?top.nextLine:top.beforeLine)===-2 &&
      top.end[0]-top.start[0]>=200 && foe.facing===sign;
    return {floor:self.lineId,corner:true,floors:new Set([self.lineId,top.lineId]),strikeDelay:12,
      verticalSpike:pinned,airBrake:pinned,coast:pinned};
  }
  return null;
}

// A standing fourth Z peaks too early to reach a high shelf. Dash X
// gives GM enough time to clear its lip. On the return trip the same
// floor is reached down a connected slope, so start the dive sooner.
function gmRampTurn(self,foe,map,sign,gauge) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !foe.state.startsWith('RSI_DAMAGE_BIG_') || foe.vx*sign<650 || self.buffControls?.dashBlock ||
      Math.abs(self.z-foe.z)>10) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!enabledFloor(floor)) return null;
  const floors=new Set([floor.lineId]);
  const ahead=line=>(sign>0?line.end:line.start);
  const dist=p=>(p[0]-foe.x)*sign;
  if (Math.abs(self.y-foe.y)<4 && Math.abs(floor.end[1]-floor.start[1])<5 &&
      gauge>=35 && gauge+gmDashAndJabs<foe.knockdown.max && dist(ahead(floor))>=640) {
    const shelf=map.lines.find(l=>{
      if (!enabledFloor(l) || Math.abs(l.end[1]-l.start[1])>4 ||
          Math.abs(l.start[1]-self.y-310)>8 || Math.abs(l.start[2]-self.z)>15 ||
          Math.abs(l.end[2]-self.z)>15) return false;
      const near=dist(sign>0?l.start:l.end);
      return near>=190 && near<=250 && dist(ahead(l))>=550;
    });
    if (!shelf || !joinedFloor(map,shelf,sign)) return null;
    floors.add(shelf.lineId);
    return {floor:self.lineId,floors,rampDash:true,riseTo:shelf.start[1],strikeDelay:19};
  }
  if (gauge+gmDashAndJabs<foe.knockdown.max || self.y-foe.y<17 || self.y-foe.y>32 ||
      dist(ahead(floor))<20 || dist(ahead(floor))>100) return null;
  let deck=floor;
  while (dist(ahead(deck))<480) {
    const next=joinedFloor(map,deck,sign);
    if (!next || floors.has(next.lineId) || Math.abs(ahead(next)[2]-foe.z)>12 ||
        ahead(next)[1]>ahead(deck)[1]+1 || ahead(next)[1]<foe.y-60) return null;
    floors.add(next.lineId);
    deck=next;
  }
  if (Math.abs(deck.start[1]-deck.end[1])>4 || Math.abs(deck.start[1]-foe.y+42)>12) return null;
  return {floor:self.lineId,floors,rampDash:true,strikeDelay:7};
}

// Under a short shelf a launch can strand the victim above GM.
// Use the low fourth cut before dash ZZ and three more jabs would
// fill knockdown. Leave the landing and the next lift to normal play.
function gmLowShelfCut(self,foe,map,sign,repeat) {
  if (self.buffControls?.dashBlock ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>5 || Math.abs(self.z-foe.z)>15 ||
      self.vx*sign<600 || foe.vx*sign<650 || foe.vx*sign>800) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  const flat=l=>enabledFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
    [l.start,l.end].every(p=>Math.abs(p[2]-self.z)<=15);
  if (!flat(floor)) return null;
  // A dash ZZ and two more jabs can already fill the gauge here.
  // The grounded fourth cut reduces it before the standing pickup.
  // At a closed wall the slide stops early. Elsewhere leave room for it.
  const gauge=foe.knockdown, used=gauge.now+Math.max(0,gauge.pending??0);
  const room=((sign>0?floor.end:floor.start)[0]-foe.x)*sign;
  if (used+Math.max(gmDashAndJabs-gmDashOpening,repeat ? gmNextString(gauge) : 0)>=gauge.max &&
      (room>=240 || (sign>0?floor.nextLine:floor.beforeLine)===-2))
    return {floor:self.lineId,lowCut:true};
  if (foe.professionId!=='LK' || foe.mp>=foe.manaBreak?.minimumCharge) return null;
  const at=d=>surfaceBelow(map,foe.x+sign*d,self.y+445,self.z,20);
  const shelf=at(180);
  if (!flat(shelf) || Math.abs(shelf.start[1]-self.y-240)>10 ||
      at(0)!==floor || at(80)!==shelf || at(350)!==shelf ||
      at(430)!==floor || at(650)!==floor ||
      (sign>0?shelf.nextLine:shelf.beforeLine)!==-1) return null;
  return {floor:self.lineId,lowCut:true};
}

// If the second jab already puts LK a single slide from the inner
// edge, ZZZ would send both fighters into the spring. Lift onto the
// overhanging deck. Meet LK below the next shelf with a rising Z.
function liftToOverhang(self,foe,map,sign) {
  if (foe.professionId!=='LK' || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || self.facing!==sign || self.buffControls?.dashBlock ||
      foe.knockdown?.activated || !foe.state.startsWith('RSI_DAMAGE_SMALL_') ||
      Math.abs(foe.y-self.y)>5 || Math.abs(foe.z-self.z)>10 ||
      (foe.x-self.x)*sign<60 || (foe.x-self.x)*sign>90 || foe.vx*sign<650 || foe.vx*sign>800) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  const flat=l=>enabledFloor(l) && Math.abs(l.start[1]-l.end[1])<5 &&
    [l.start,l.end].every(p=>Math.abs(p[2]-self.z)<15);
  if (!flat(floor) || (sign>0?floor.nextLine:floor.beforeLine)!==-1) return null;
  const lip=(sign>0?floor.end:floor.start)[0];
  const room=(lip-foe.x)*sign;
  const speed=foe.vx*sign,stop=room-speed*speed/4000+speed/120;
  if (stop<10 || stop>30 || room<135 || room>165) return null;
  const at=(d,h)=>surfaceBelow(map,foe.x+sign*d,self.y+h,self.z,20);
  const deck=at(0,280),upper=at(320,525);
  if (!flat(deck) || !flat(upper) || Math.abs(deck.start[1]-self.y-240)>5 ||
      Math.abs(upper.start[1]-deck.start[1]-240)>5 ||
      at(200,280)!==deck || at(460,280)!==deck || at(400,525)!==upper ||
      at(230,525)!==upper || at(460,525)===upper) return null;
  return {floor:self.lineId,shelf:deck.lineId,airJab:true,jabHeight:deck.start[1]-40};
}

// After a two-step descent, another air Z can strand the target
// outside the next lip. Let the rising X meet the falling knight
// above the edge so the landing jab reaches the lower shelf.
function fallingEdgeX(self,foe,map,sign,previous) {
  if (foe.professionId!=='LK' || self.state!=='RSI_JUMP_UP' || self.grounded || foe.grounded ||
      foe.state!=='RSI_DAMAGE_AIR_SMALL' || self.facing!==sign || self.canNotAttackTime>0 ||
      self.vy<1350 || foe.vy< -850 || foe.vy> -450 || Math.abs(foe.vx)>40 ||
      (foe.x-self.x)*sign<55 || (foe.x-self.x)*sign>105 || Math.abs(foe.z-self.z)>15 ||
      foe.y-self.y<90 || foe.y-self.y>225 || previous.includes('X') ||
      !(foe.knockdown?.now>=.65*foe.knockdown?.max) || foe.knockdown.activated ||
      !canContinueLaunch(foe)) return null;
  const deck=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
  const lower=map?.lines?.find(l=>l.lineId===foe.lastTouchLineId);
  if (!enabledFloor(deck) || !enabledFloor(lower) ||
      Math.abs(deck.start[1]-deck.end[1])>5 || Math.abs(lower.start[1]-lower.end[1])>5 ||
      Math.abs(deck.start[1]-lower.start[1]-240)>5 ||
      Math.abs((sign>0?deck.end:deck.start)[0]-foe.x)>10 ||
      surfaceBelow(map,foe.x+sign*180,deck.start[1]+30,self.z,20)!==lower) return null;
  const height=self.y-deck.start[1];
  return height<25 || height>105 ? null : height<45 ? [] : ['X'];
}

function canContinueLaunch(opponent) {
  const mana=opponent.manaBreak;
  if (mana?.active || mana?.pendingDown) return false;
  const annihilationReady=opponent.wayOfSword?.state===-2 && opponent.sourceElesisBreakCharge>=2000;
  const breakReady=mana?.charge>=mana?.minimumCharge && opponent.mp>=mana.minimumCharge &&
    !mana.noDetonation && !opponent.buffControls?.manaBreakBlock;
  return !breakReady && !annihilationReady;
}

// LK's ordinary jump X spikes the victim. GM's sends them flying and
// requires a later pickup after either fourth Z or dash X.
// The dash launch carries Raven about 270 units. If a second shelf
// catches him at the apex, jump X cannot reach him. Impact Smash moves
// the lift beyond that shelf while keeping him staggered on the floor.
function underDoubleShelf(self,foe,map,sign,recovering) {
  if (foe.professionId!=='RF' || self.superArmor || self.buffControls?.dashBlock ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.facing!==sign || Math.abs(self.y-foe.y)>5 || Math.abs(self.z-foe.z)>20 ||
      !foe.state.endsWith('_BACK') || !canContinueLaunch(foe)) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  const flat=(line,h)=>enabledFloor(line) && Math.abs(line.start[1]-self.y-h)<10 &&
    Math.abs(line.end[1]-line.start[1])<5 && Math.abs(line.start[2]-self.z)<20 &&
    Math.abs(line.end[2]-self.z)<20;
  if (!flat(floor,0)) return false;
  const at=(d,h=510)=>surfaceBelow(map,foe.x+sign*d,self.y+h,self.z,20);
  const front=line=>((sign>0?line.end:line.start)[0]-foe.x)*sign;
  const gap=Math.abs(self.x-foe.x),step=at(-gap,260),high=at(recovering?0:265);
  if (!flat(step,240) || !flat(high,480) || front(floor)<(recovering?850:1170) ||
      Math.abs(front(step)-((sign>0?high.start:high.end)[0]-foe.x)*sign)>6) return false;
  if (recovering) {
    if (gap<240 || gap>305 || front(high)<70 || front(high)>175 || foe.vx*sign>100) return false;
  } else if (gap<55 || gap>95 || at(0)!==step || front(step)<110 || front(step)>190 ||
      front(high)<415 || front(high)>515) return false;
  const end=recovering?820:1150;
  for (let d=front(high)+30;d<end;d+=55) if (at(d)!==floor) return false;
  return true;
}

// After dash X at a high lip the defender can still be above the old
// deck. Follow the fall on the landing shelf instead of climbing back.
function followShelfLaunch(self,foe,map,previous,sign,gap) {
  const height=foe.y-self.y;
  if (!self.grounded || self.lineId==null || !freeGround.has(self.state) ||
      foe.grounded || foe.lastTouchLineId!==self.lineId || foe.skillId!=null ||
      (foe.state!=='RSI_DAMAGE_AIR_UP' && foe.state!=='RSI_DAMAGE_AIR_FALL') ||
      foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.knockdown?.activated ||
      height<30 || height>640 || gap<45 || gap>250 || Math.abs(self.z-foe.z)>25) return null;
  const shelf=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!enabledFloor(shelf) || Math.abs(shelf.start[1]-shelf.end[1])>=8 ||
      (shelf[sign>0?'end':'start'][0]-foe.x)*sign<65) return null;
  const forward=sign>0?'RIGHT':'LEFT',back=sign>0?'LEFT':'RIGHT';
  // Give the falling body room at the apex, then close for the jab.
  const behind=(self.x-shelf[sign>0?'start':'end'][0])*sign;
  if (foe.vy< -120 && foe.vy>= -770 && gap<195 && behind>95) return [back];
  if (self.facing!==sign) return [forward];
  if (foe.vy< -1150 && height<=305 && gap<=185 && !previous.includes('Z') && !self.canNotAttackTime)
    return ['Z'];
  return gap>100 ? [forward] : [];
}

// A dash string near two consecutive drops leaves LK free to wake on
// the bottom deck. Lift from the upper lip and carry the spike beyond
// the short middle shelf. Leave a full landing lane for the jab.
function gmDoubleDrop(self,foe,map,sign,frame) {
  if (foe.professionId!=='LK' || !foe.grounded || !self.grounded || !map?.lines ||
      self.lineId==null || foe.lineId!==self.lineId || self.facing!==sign || foe.facing!==-sign ||
      foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.wayOfSword?.state===-2 ||
      self.hitStop || self.inputLock || self.worldStop || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || self.buffControls?.attackBlock ||
      Math.abs(foe.z-self.z)>15 || Math.abs(foe.x-self.x-70*sign)>8 ||
      foe.knockdown?.activated || foe.knockdown?.now<35 || foe.knockdown?.now>=90) return null;
  const flat=l=>enabledFloor(l) && Math.abs(l.start[1]-l.end[1])<6 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<15;
  const edge=sign>0?'end':'start',next=sign>0?'nextLine':'beforeLine';
  const top=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(top) || top[next]!==-1) return null;
  const lip=top[edge][0],room=(lip-foe.x)*sign;
  if (room<95 || room>125) return null;
  const at=d=>surfaceBelow(map,lip+d*sign,self.y+445,self.z,20);
  const step=at(10);
  if (!flat(step) || step[next]!==-1 || Math.abs(self.y-step.start[1]-240)>10) return null;
  const run=(step[edge][0]-lip)*sign;
  if (run<120 || run>165) return null;
  const base=at(run+10);
  if (!flat(base) || Math.abs(self.y-base.start[1]-480)>10 ||
      ![180,260,360,500].every(d=>at(d)===base)) return null;
  return {doubleDrop:true,top:top.lineId,base:base.lineId,sign,start:frame,last:frame-1,target:foe.id};
}

// A third jab near the lip can send the opponent over it before dash Z.
// Walk through the last part of the slide and drop with X. Only take
// this route when both the lip and the landing run are unobstructed.
function startWalkDrop(self,foe,map,sign,frame,lord,missed) {
  const slipping=lord && !foe.grounded && (missed || foe.professionId==='LK' && self.y-foe.y>38 && self.y-foe.y<55);
  if (!self.grounded || self.lineId==null || (!slipping && (!foe.grounded || self.lineId!==foe.lineId)) ||
      self.facing!==sign || foe.facing!==-sign || !canContinueLaunch(foe) ||
      foe.knockdown?.activated || self.buffControls?.jumpBlock || self.buffControls?.attackBlock ||
      self.inputLock>0 || self.worldStop>0 || foe.worldStop>0 || !map?.lines ||
      (!slipping && Math.abs(self.y-foe.y)>6) || Math.abs(self.z-foe.z)>20 ||
      Math.abs(foe.x-self.x)>100) return null;
  if (missed) {
    if (foe.professionId!=='RF' || foe.vy<350 || foe.vy>600 || self.y-foe.y>45 ||
        self.y-foe.y<12 || foe.vx*sign>300) return null;
  } else {
    if (foe.vx*sign<690 || foe.vx*sign>790) return null;
    if (lord ? foe.state!=='RSI_DAMAGE_SMALL_FRONT' || !['RF','LK'].includes(foe.professionId) :
        foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.professionId!=='LK') return null;
  }
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const level=l=>enabledFloor(l) && Math.abs(l.start[1]-l.end[1])<5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<20;
  if (!level(floor) || (sign>0?floor.nextLine:floor.beforeLine)!==-1) return null;
  const lip=(sign>0?floor.end:floor.start)[0],room=(lip-foe.x)*sign;
  if (slipping ? Math.abs(room)>20 : room<15 || room>(lord?110:260)) return null;
  const at=d=>surfaceBelow(map,lip+d*sign,self.y+280,self.z,20);
  const below=at(15);
  if (!level(below) || Math.abs(self.y-below.start[1]-240)>6 ||
      at(-80)!==floor || at(145)!==below || at(360)!==below) return null;
  return {walkDrop:true,missed,sign,lip,start:frame,last:frame-1,target:foe.id,floor:self.lineId};
}

export function createSwordSparringJuggle(profession) {
  const lord=profession==='LK';
  let count,lastHit,lastSerial,route,afterReset,heldThird,impactAt,lowCutAt;
  let shelfLaunch;
  function reset() { shelfLaunch=false; count=0; lowCutAt=-Infinity; lastHit=-Infinity; lastSerial=null; route=null; afterReset=false; heldThird=null; impactAt=null; }
  reset();
  function keys(self,opponent,events,map,frame,previous,breakExchange,impact) {
    if (lord && self.skillId===21203) {
      reset();
      if (!breakExchange && opponent.state==='RSI_DAMAGE_BIG_BACK') impactAt=frame;
      return null;
    }
    if (breakExchange || self.hp<=0 || opponent.hp<=0 || self.skillId!=null || opponent.superArmor ||
        opponent.invincible || opponent.forceInvincible>0 || self.buffControls?.inputBlock ||
        self.state.startsWith('RSI_DAMAGE_') || /STANDUP_|DAMAGE_DOWN_|AIR_DOWN_(LANDING|INVINCIBLE)/.test(opponent.state)) {
      reset(); return null;
    }
    let hit=null;
    for (const e of events) {
      if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==opponent.id || e.amount<=0 || e.guarded || e.countered ||
          e.origin?.kind!=='character' || e.origin.skillId!=null || e.origin.state!==self.state) continue;
      hit=e.origin.state;
      if (!lord && hit==='ESI_COMBO_SGM_ZZZX') lowCutAt=frame;
      shelfLaunch=!lord && hit==='RSI_DASH_COMBO_X' && opponent.professionId==='GM' &&
        self.lineId!=null && !opponent.grounded && opponent.lastTouchLineId!=null &&
        self.lineId!==opponent.lastTouchLineId;
      if (self.stateSerial!==lastSerial) {
        count=frame-lastHit<=65 ? count+1 : 1;
        lastSerial=self.stateSerial;
      }
      lastHit=frame;
    }
    const dx=opponent.x-self.x,sign=Math.sign(dx)||self.facing,forward=sign>0?'RIGHT':'LEFT';
    // Raven can slip over the edge between the effect and the blade.
    // A rising light reaction here still belongs to the preceding jab.
    const missed=lord && !hit && self.state==='RSI_COMBO_ZZZ' && self.animationTime>=.22 &&
      self.animationTime<.25 && opponent.state==='RSI_DAMAGE_AIR_SMALL' && previous.includes(forward);
    if (!route && (thirdJab.has(hit) || missed)) route=startWalkDrop(self,opponent,map,sign,frame,lord,missed);
    if (route?.walkDrop) {
      if (frame!==route.last+1 || frame-route.start>45 || sign!==route.sign || route.target!==opponent.id ||
          !canContinueLaunch(opponent) || !opponent.state.startsWith('RSI_DAMAGE_') ||
          self.buffControls?.attackBlock || self.buffControls?.jumpBlock || self.inputLock>0 ||
          self.worldStop>0 || opponent.worldStop>0 || Math.abs(dx)>255) {
        reset(); return null;
      }
      route.last=frame;
      if (route.missed) {
        const age=frame-route.start;
        if (age===0) return [];
        if (age===1) return [forward];
        reset(); return ['Z'];
      }
      if (self.grounded && self.lineId===route.floor) {
        // LK cancels the third jab with a turn. GM needs its full slide.
        if (lord && self.state==='RSI_COMBO_ZZZ')
          return self.hitStop>0 ? [] : [sign>0?'LEFT':'RIGHT'];
        // If the opponent stopped before the lip, hand the next jab back.
        if (!lord && self.state==='RSI_WALK' && opponent.grounded) {
          if (Math.abs(dx)>115 || opponent.vx*sign>150) return [forward];
          reset(); return previous.includes('Z') ? [] : ['Z'];
        }
        if (thirdJab.has(self.state) || freeGround.has(self.state) || self.state==='RSI_DASH')
          return (route.lip-self.x)*sign<=85?[forward,'DOWN']:[forward];
      } else if (!self.grounded) {
        if (self.state==='RSI_JUMP_DOWN' && !previous.includes('X')) return [forward,'DOWN','X'];
        if (self.state==='RSI_JUMP_COMBO_X') return [forward,'DOWN'];
        if (self.state==='RSI_DASH_JUMP') return [forward];
      }
      reset(); return null;
    }
    // A heavy stagger at the lip can leave just enough knockdown
    // for one jab. Lift across the edge and spike onto the deck below
    // while Armor Break still covers the pickup.
    if (lord && !route && self.state==='RSI_WAIT' && self.grounded &&
        opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_BIG_FRONT' &&
        opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        self.facing===sign && opponent.facing===-sign && Math.abs(dx)>=195 && Math.abs(dx)<=230 &&
        Math.abs(self.y-opponent.y)<5 && Math.abs(self.z-opponent.z)<15 &&
        opponent.animationTime<=.21 && opponent.vx*sign>=275 && opponent.vx*sign<=385 &&
        opponent.buffs?.some(b=>b.templateId===78) && opponent.hp>opponent.hpMax*.05 &&
        opponent.knockdown?.max>0 && opponent.knockdown.now+9.25>=opponent.knockdown.max &&
        opponent.knockdown.now<opponent.knockdown.max && !opponent.knockdown.activated &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        !self.inputLock && !self.worldStop && !self.hitStop && !opponent.worldStop && !opponent.hitStop &&
        self.canNotJumpTime<=0 && canContinueLaunch(opponent) && map?.lines) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const room=((sign>0?floor?.end:floor?.start)?.[0]-opponent.x)*sign;
      if (enabledFloor(floor) && room>=120 && room<=200 && (sign>0?floor.nextLine:floor.beforeLine)===-1) {
        const at=d=>surfaceBelow(map,opponent.x+sign*d,self.y+495,self.z,20);
        const lower=at(265);
        if (enabledFloor(lower) && Math.abs(lower.start[1]-self.y+240)<5 &&
            [floor,lower].every(l=>Math.abs(l.start[1]-l.end[1])<5 &&
              Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<15) &&
            at(75)===floor && at(room+15)===lower && at(420)===lower && at(625)===lower)
          route={floor:self.lineId,floors:new Set([self.lineId,lower.lineId]),stage:'dash',
            sign,start:frame,dropLift:true,strikeDelay:6};
      }
    }
    if (!lord && !route && hit==='ESI_COMBO_ZZZ' && !previous.includes('Z'))
      route=gmDoubleDrop(self,opponent,map,sign,frame);
    if (route?.doubleDrop) {
      const h=opponent.y-self.y,gap=dx*sign;
      if (sign!==route.sign || self.facing!==sign || frame!==route.last+1 ||
          opponent.id!==route.target || frame-route.start>116 || gap>255 ||
          self.buffControls?.jumpBlock || self.buffControls?.attackBlock || self.worldStop ||
          Math.abs(self.z-opponent.z)>20 || opponent.knockdown?.activated ||
          !opponent.state.startsWith('RSI_DAMAGE_')) { reset(); return null; }
      route.last=frame;
      if (frame===route.start) return ['Z'];
      if (self.state==='ESI_COMBO_ZZZ') return [];
      if (hit==='ESI_COMBO_ZZZZ') route.launched=true;
      if (self.state==='ESI_COMBO_ZZZZ') return route.launched && self.animationTime>=.42?[forward]:[];
      if (hit==='RSI_JUMP_COMBO_X') route.spiked=true;
      if (self.grounded && self.lineId===route.top && route.launched && freeGround.has(self.state))
        return self.state==='RSI_WALK' && !self.canNotJumpTime?[forward,'UP']:[forward];
      if (self.state==='RSI_JUMP_UP' && route.launched)
        return h<=130 && gap<=165 && !self.canNotAttackTime?['DOWN','X']:[forward];
      if (self.state==='RSI_JUMP_COMBO_X')
        return route.spiked && self.animationTime>=.27?['DOWN']:[forward,'DOWN'];
      if (route.spiked && self.grounded && self.lineId===route.base && freeGround.has(self.state) &&
          opponent.state.startsWith('RSI_DAMAGE_AIR_FLY_') && opponent.vy<0 && gap<165) {
        if (h+opponent.vy*.1>180) return [];
        reset();
        return ['Z'];
      }
      reset(); return null;
    }
    if (shelfLaunch && !route && count===1 && frame-lastHit<=68) {
      const pickup=followShelfLaunch(self,opponent,map,previous,sign,Math.abs(dx));
      if (pickup!==null) return pickup;
      if ((opponent.state==='RSI_DAMAGE_AIR_UP' || opponent.state==='RSI_DAMAGE_AIR_FALL') &&
          (!self.grounded || self.state==='RSI_DASH_COMBO_X')) return null;
    }
    // After a screen stop, one more jab at the wall can give GM a
    // free knockdown. Dash X lifts before the freeze expires. Delay
    // the spike until it connects below the overhead platform.
    if (!lord && !route && self.state==='RSI_WAIT' && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && opponent.professionId==='GM' &&
        opponent.state==='RSI_DAMAGE_BIG_BACK' && opponent.worldStop>=.45 && self.facing===sign &&
        Math.abs(dx)<115 && opponent.knockdown?.max>0 && opponent.knockdown.now>=opponent.knockdown.max-7 &&
        opponent.knockdown.now<opponent.knockdown.max && !opponent.knockdown.activated &&
        !opponent.buffs?.some(b=>b.templateId===238) && opponent.cooldowns?.[28218]>2 && canContinueLaunch(opponent)) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const limit=(sign>0?map?.bounds?.max:map?.bounds?.min)?.[0];
      const cap=map?.lines && surfaceBelow(map,opponent.x,opponent.y+515,opponent.z,20);
      if (enabledFloor(floor) && Math.abs(limit-opponent.x)<=1 &&
          Math.abs(floor.start[1]-floor.end[1])<5 && Math.abs(self.z-opponent.z)<15 &&
          !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock) {
        const overhead=enabledFloor(cap) && Math.abs(cap.start[1]-opponent.y-480)<10 &&
          Math.abs(cap.start[1]-cap.end[1])<5;
        const lower=cap===floor && surfaceBelow(map,opponent.x,opponent.y-200,opponent.z,20);
        // With no ceiling, the same timing also works at the upper
        // end of parallel decks. An earlier dive can miss the spike.
        const clear=lower && enabledFloor(lower) && Math.abs(lower.start[1]-opponent.y+240)<10 &&
          Math.abs(lower.start[1]-lower.end[1])<5 && Math.abs((sign>0?lower.end:lower.start)[0]-limit)<10;
        if (overhead || clear)
          route={floor:self.lineId,stage:'dash',corner:true,strikeDelay:7,sign,start:frame};
      }
    }
    // After a crossing dash ZZZ, another standing string can move the
    // launch under the high ledge. Lift on the turn and let Raven start
    // falling before spiking so he passes below the lip.
    if (lord && !route && count===3 && frame-lastHit>=27 && frame-lastHit<=31 &&
        self.state==='RSI_WALK' && self.facing===sign && previous.includes(forward) &&
        opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_BIG_BACK' &&
        self.grounded && self.lineId!=null && opponent.grounded && self.lineId===opponent.lineId &&
        Math.abs(dx)>=85 && Math.abs(dx)<=115 && Math.abs(self.z-opponent.z)<=15 &&
        self.y-opponent.y>=25 && self.y-opponent.y<=40 && Math.abs(opponent.vx)<20 &&
        opponent.animationTime<=.47 && opponent.knockdown?.now>=30 && opponent.knockdown.now<=50 &&
        !opponent.knockdown.activated && !self.buffControls?.dashBlock && canContinueLaunch(opponent)) {
      const slope=map?.lines?.find(line=>line.lineId===self.lineId);
      const end=sign>0?slope?.end:slope?.start;
      const edge=end && (end[0]-opponent.x)*sign;
      if (end && edge>=340 && edge<=370 && Math.abs(end[2]-self.z)<15 &&
          map.lines.some(l=>enabledFloor(l) && Math.abs((sign>0?l.start:l.end)[0]-end[0])<5 &&
            Math.abs(l.start[1]-end[1]-480)<10 && Math.abs(l.start[1]-l.end[1])<5 &&
            Math.abs(l.start[2]-self.z)<15))
        route={floor:self.lineId,stage:'dash',sign,start:frame,nearLift:true,strikeDelay:11};
    }
    if (!lord && !route && self.state==='RSI_JUMP_UP') {
      const edgeX=fallingEdgeX(self,opponent,map,sign,previous);
      if (edgeX)return edgeX;
    }
    if (impactAt===frame-1 && self.state==='RSI_WAIT' && opponent.state==='RSI_DAMAGE_BIG_BACK' &&
        opponent.knockdown?.max>0 && !opponent.knockdown.activated &&
        opponent.knockdown.now+9.25>=opponent.knockdown.max && opponent.knockdown.now<opponent.knockdown.max &&
        underDoubleShelf(self,opponent,map,sign,true))
      route={floor:self.lineId,stage:'dash',sign,start:frame,airAt:null};
    // If MP is near maximum before the third hit, let the jab land.
    // A new confirmation must match the attack we chose to finish.
    if (lord && !route && count>=2 && opponent.professionId==='RF' &&
        self.state==='RSI_COMBO_ZZZ' && self.facing===sign && opponent.facing===-sign &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        self.mpMax-self.mp<=20 && opponent.mp>=130 && opponent.hp>opponent.hpMax*.45 &&
        !opponent.skillId && !self.buffControls?.dashBlock && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
        Math.abs(dx)>=65 && Math.abs(dx)<=85 && Math.abs(self.y-opponent.y)<4 && Math.abs(self.z-opponent.z)<5 &&
        opponent.knockdown?.max>0 && !opponent.knockdown.activated &&
        opponent.knockdown.now>=.8*opponent.knockdown.max &&
        opponent.knockdown.now+Math.max(0,opponent.knockdown.pending??0)<.96*opponent.knockdown.max) {
      const line=map?.lines?.find(l=>l.lineId===self.lineId);
      const edge=sign>0?line?.end:line?.start;
      if (enabledFloor(line) && (sign>0?line.nextLine:line.beforeLine)===-1 &&
          Math.abs(edge[0]-opponent.x)<=1 && Math.abs(edge[2]-opponent.z)<=5 &&
          Math.abs(line.start[1]-line.end[1])<=1 && Math.abs(line.start[2]-line.end[2])<=1 &&
          opponent.y-map.bounds?.min?.[1]>200 &&
          !map.lines.some(s=>enabledFloor(s) && s!==line && Math.max(s.start[1],s.end[1])>opponent.y+20 &&
            Math.min(s.start[1],s.end[1])<opponent.y+470 && Math.min(s.start[0],s.end[0])<opponent.x+320 &&
            Math.max(s.start[0],s.end[0])>opponent.x-320)) {
        if (!hit && self.animationTime<.22) {
          heldThird=self.stateSerial;
          return [];
        }
        if (heldThird===self.stateSerial && hit==='RSI_COMBO_ZZZ') {
          route={floor:self.lineId,corner:true,sign,start:frame,stage:'dash',strikeDelay:4};
          heldThird=null;
        }
      }
    }
    // An awakening leaves time for XXZ under a pair of low shelves.
    // Aim the descending X at the first landing, not the upper deck.
    if (lord && !route && self.state==='RSI_WALK' && self.facing===sign && opponent.professionId==='RF' &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        self.awakening?.remaining>0 && opponent.worldStop>.4 && opponent.worldStop<.5 &&
        Math.abs(dx)>115 && Math.abs(dx)<=140 && Math.abs(self.z-opponent.z)<20 &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        stagger.test(opponent.state) && opponent.knockdown?.now>=55 &&
        opponent.knockdown.now+30<opponent.knockdown.max && canContinueLaunch(opponent)) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const wall=(sign>0?floor?.end:floor?.start)?.[0];
      const room=(wall-opponent.x)*sign;
      const at=(x,height)=>surfaceBelow(map,x,self.y+height,self.z,25);
      const landing=at(opponent.x,280),upper=at(wall-sign*65,520);
      if (enabledFloor(floor) && room>150 && room<235 && !joinedFloor(map,floor,sign) &&
          enabledFloor(landing) && Math.abs(landing.start[1]-self.y-240)<10 &&
          Math.abs(landing.end[1]-landing.start[1])<10 && at(wall-sign*20,280)===landing &&
          enabledFloor(upper) && Math.abs(upper.start[1]-self.y-480)<10)
        route={floor:self.lineId,shelf:landing.lineId,height:landing.start[1],high:true,stage:'shortLift',sign,start:frame};
    }
    // Replace only a neutral jab against an idle Raven. Leave active
    // attacks, recovery, armor and existing combo decisions alone.
    if (lord && !route && !hit && !previous.length && opponent.professionId==='RF' && !self.superArmor &&
        !opponent.hitStop && !opponent.worldStop && !opponent.inputLock && self.state==='RSI_WAIT' && opponent.state==='RSI_WAIT' &&
        !self.hitStop && !self.worldStop && !self.inputLock && !opponent.skillId && !self.canNotAttackTime &&
        !self.canNotJumpTime && !self.buffControls?.dashBlock && !self.invincible && !self.forceInvincible &&
        Math.abs(opponent.vx)<1 && Math.abs(self.vx)<1 && canContinueLaunch(opponent)) {
      route=diagonalLift(self,opponent,map,sign,frame,true) ?? downhillCatch(self,opponent,map,sign,frame);
      if (!route) {
        const corner=pinnedLift(self,opponent,map,sign,{opening:true});
        if (corner?.stage==='shortLift') route={...corner,sign,start:frame};
      }
    }
    // A cancelled jab string can pin the defender against the same
    // double ledge. Change the next opener only while stagger persists.
    if (lord && !route && count>=3 && frame-lastHit<=8 && self.state==='RSI_WALK' &&
        !previous.includes('X') && stagger.test(opponent.state) && !opponent.skillId &&
        !self.canNotJumpTime && !self.canNotAttackTime && canContinueLaunch(opponent)) {
      // Two more ZZZ strings add 51 knockdown. Against a defender
      // who can pay to escape, bank the extra jab MP while they fit.
      const kd=opponent.knockdown;
      if (opponent.mp<opponent.manaBreak?.minimumCharge ||
          kd?.now+Math.max(0,kd?.pending??0)+51>=kd?.max) {
        const corner=pinnedLift(self,opponent,map,sign,{opening:true});
        if (corner?.stage==='shortLift') route={...corner,sign,start:frame};
      }
    }
    // After a dash string, the second jab can push GM onto a ramp.
    // A third jab sends the lift over the platform above the landing.
    // Launch before the lip, stop driving in the air, and spike as GM
    // falls below the shelf, leaving enough time to turn into standing Z.
    if (!route && lord && hit==='RSI_COMBO_ZZ' && opponent.professionId==='GM' &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId!==opponent.lineId &&
        self.facing===sign && stagger.test(opponent.state) &&
        !opponent.knockdown?.activated && opponent.knockdown?.max>0 &&
        opponent.knockdown.now>=.5*opponent.knockdown.max && canContinueLaunch(opponent) &&
        !self.buffControls?.dashBlock && Math.abs(dx)>=65 && Math.abs(dx)<=85 &&
        opponent.vx*sign>=700 && opponent.vx*sign<=780) {
      const flat=map?.lines?.find(l=>l.lineId===self.lineId);
      const slope=flat && joinedFloor(map,flat,sign);
      const rim=sign>0?'end':'start';
      const room=(slope?.[rim][0]-opponent.x)*sign;
      if (enabledFloor(flat) && enabledFloor(slope) && slope.lineId===opponent.lineId &&
          Math.abs(flat.start[1]-flat.end[1])<5 && room>=415 && room<=510 &&
          self.y-slope[rim][1]>=150 && self.y-slope[rim][1]<=170) {
        const grade=rampLane(self,opponent,map,sign,true);
        if (grade?.lateStrike)
          route={...grade,nearLift:true,stage:'dash',sign,start:frame,strikeDelay:12,airBrake:true};
      }
    }
    if (!route && lord && count>=4 && hit==='RSI_COMBO_ZZ' && self.facing===sign &&
        opponent.state==='RSI_DAMAGE_SMALL_FRONT' && canContinueLaunch(opponent) &&
        !opponent.knockdown?.activated && opponent.knockdown?.now<opponent.knockdown?.max*.8 &&
        Math.abs(dx)>=65 && Math.abs(dx)<=85 && opponent.vx*sign>=650 && opponent.vx*sign<=790) {
      const lane=launchLane(self,opponent,map,sign,false,560,false,{checkStack:true});
      if (lane?.beforeStack) route={...lane,nearLift:true,stage:'dash',sign,start:frame};
    }
    // Two more jabs could fill a gauge retained from the last exchange.
    // Cancel the first jab while the lift still fits on clear ground.
    if (!route && !lord && hit==='RSI_COMBO_Z' && opponent.professionId==='LK' &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !(self.canNotJumpTime>0) &&
        self.facing===sign && self.grounded && opponent.grounded && self.lineId!=null &&
        self.lineId===opponent.lineId && Math.abs(dx)>=55 && Math.abs(dx)<=90 &&
        opponent.mp<opponent.manaBreak?.minimumCharge && opponent.state.startsWith('RSI_DAMAGE_SMALL_') &&
        canContinueLaunch(opponent)) {
      const gauge=opponent.knockdown;
      const used=gauge?.now+Math.max(0,gauge?.pending??0);
      if (gauge?.max>0 && !gauge.activated && gauge.now<gauge.max && used>=.88*gauge.max && used<gauge.max) {
        const lane=launchLane(self,opponent,map,sign,false,680,false);
        if (lane && lane.shelf==null) route={...lane,stage:'dash',sign,start:frame,nearLift:true};
      }
    }
    // A spring pickup or a long air string can leave the defender less
    // than one jab from knockdown. Buffer ZZZ but cancel into dash X
    // before its hit, while both fighters still have a clear landing.
    if (lord && !route && hit==='RSI_COMBO_ZZ' && count>=3 && self.facing===sign &&
        opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_SMALL_BACK' &&
        self.awakening?.remaining>1 && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
        self.grounded && opponent.grounded && self.lineId!=null && opponent.lineId===self.lineId &&
        Math.abs(dx)>=65 && Math.abs(dx)<=85 && opponent.vx*sign>=700 && opponent.vx*sign<=770 &&
        !opponent.knockdown?.activated && canContinueLaunch(opponent)) {
      const gauge=opponent.knockdown;
      const total=gauge?.now+Math.max(0,gauge?.pending??0);
      if (total<gauge?.max && total+8>=gauge.max) {
        const lane=launchLane(self,opponent,map,sign,false,720,false);
        if (lane && lane.shelf==null)
          route={...lane,stage:'dash',sign,start:frame,nearLift:true,strikeDelay:3};
      }
    }
    if (!route && hit && count<=2 && stagger.test(opponent.state) && canContinueLaunch(opponent)) {
      // Keep the ordinary short lift unless a retained gauge would
      // force an early reset before the approach to a distant shelf.
      const gauge=opponent.knockdown;
      const loaded=lord && !afterReset && gauge?.max>0 && !gauge.activated &&
        gauge.now+Math.max(0,gauge.pending??0)>=.4*gauge.max &&
        gauge.now+Math.max(0,gauge.pending??0)<gauge.max;
      let resetLane;
      route=nearLift(self,opponent,hit,count,sign,frame,()=>{
        const lane=launchLane(self,opponent,map,sign,false,530,false);
        if (loaded && lane?.shelf==null) resetLane=launchLane(self,opponent,map,sign,false,800,false);
        return lane;
      },afterReset);
      if (!route && !lord && count===2 && hit==='ESI_COMBO_ZZ') {
        const overhang=liftToOverhang(self,opponent,map,sign);
        if (overhang) route={...overhang,nearLift:true,stage:'dash',sign,start:frame};
      }
      if (resetLane?.resetEarly) route={...resetLane,nearLift:true,stage:'dash',sign,start:frame};
      if (!route && lord && count===2 && hit==='RSI_COMBO_ZZ' && self.facing===sign &&
          Math.abs(dx)>=65 && Math.abs(dx)<=105 && opponent.vx*sign>=650 && opponent.vx*sign<=790) {
        const grade=rampLane(self,opponent,map,sign,true);
        if (grade?.overhead) route={...grade,nearLift:true,stage:'dash',sign,start:frame};
      }
      afterReset=false;
      if (lord && count===2 && hit==='RSI_COMBO_ZZ' && !route) route=diagonalLift(self,opponent,map,sign,frame);
    }
    // The third jab can pin a target against the end of a floor, with
    // another deck just above the gap. A forward jump off this edge
    // turns into a dash jump. Rise vertically, then cross after the spike.
    // A pickup or earlier jabs can precede this ZZZ. Use the same
    // climb before one more standing string would exhaust the gauge.
    const pinnedGauge=opponent.knockdown;
    const pinnedTotal=pinnedGauge?.now+Math.max(0,pinnedGauge?.pending??0);
    // Cancel the start of the third jab if its hit would fill the bar.
    if (lord && !route && hit==='RSI_COMBO_ZZ' && opponent.professionId==='RF' &&
        self.facing===sign && Math.abs(dx)>=65 && Math.abs(dx)<=85 && !pinnedGauge?.activated &&
        pinnedTotal<pinnedGauge?.max && pinnedTotal+7.75>=pinnedGauge.max && canContinueLaunch(opponent)) {
      const wall=pinnedLift(self,opponent,map,sign,{afterContact:pinnedTotal});
      if (wall?.boundary) route={...wall,nearLift:true,stage:'dash',sign,start:frame};
    }
    if (lord && !route && hit==='RSI_COMBO_ZZZ' && self.facing===sign &&
        (count===3 || count>3 && pinnedTotal<pinnedGauge?.max && pinnedTotal+25.5>=pinnedGauge.max) &&
        self.awakening?.remaining>0 && self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && map?.lines &&
        opponent.state==='RSI_DAMAGE_SMALL_BACK' && Math.abs(dx)>=65 && Math.abs(dx)<=90 &&
        Math.abs(self.z-opponent.z)<20 && canContinueLaunch(opponent) &&
        !opponent.buffs?.some(b=>b.templateId===238) && !opponent.knockdown?.activated &&
        opponent.knockdown?.now>=opponent.knockdown?.max*.65) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const edge=floor?.[sign>0?'end':'start'];
      if (enabledFloor(floor) && floor[sign>0?'nextLine':'beforeLine']===-1 &&
          Math.abs(edge[0]-opponent.x)<5 && Math.abs(floor.start[1]-floor.end[1])<8) {
        const above=d=>surfaceBelow(map,opponent.x+sign*d,self.y+490,self.z,25);
        const deck=above(160);
        if (enabledFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
            Math.abs(deck.start[1]-self.y-250)<=15 && above(15)===deck && above(310)===deck)
          route={floor:self.lineId,shelf:deck.lineId,height:deck.start[1],lip:opponent.x*sign,
            verticalSpike:true,airBrake:true,stage:'dash',sign,start:frame};
      }
    }
    if (!route) {
      if (!stagger.test(opponent.state)) { reset(); return null; }
      const gap=Math.abs(dx);
      if (count<3 || !thirdJab.has(hit) || self.facing!==sign || gap>205) return null;
      const gauge=opponent.knockdown;
      const gaugeAfterContact=gauge?.now+Math.max(0,gauge?.pending??0);
      const liveGauge=gauge?.max>0 && !gauge.activated && gaugeAfterContact<gauge.max;
      // Fourth Z and jump X remove about 43 knockdown. Keep building
      // meter after the first reserve while there is room for another.
      const ready=liveGauge && canContinueLaunch(opponent);
      const reserve=self.manaBreak?.minimumCharge;
      const funded=opponent.mp>=opponent.manaBreak?.minimumCharge &&
        opponent.loadout?.some(slot=>slot?.skillId && !(opponent.cooldowns?.[slot.skillId]>0));
      // At the foot of a drop the next dash ZZ and three jabs can fit
      // by less than a jab. A side platform beyond the current pickup
      // can then block the next launch. Take fourth Z while there is
      // still a clear 750-unit approach, even with a reserve in hand.
      const lastFlatReset=!lord && ready && count===3 && hit==='ESI_COMBO_ZZZ' &&
        gap>=55 && gap<=105 && gaugeAfterContact+gmDashAndJabs<gauge.max &&
        gaugeAfterContact+gmDashAndJabs+8>=gauge.max && self.mp<2*reserve &&
        opponent.state.startsWith('RSI_DAMAGE_BIG_') && map?.lines?.some(line=>{
          if (!enabledFloor(line) || Math.abs(line.start[1]-self.y-240)>=25 ||
              Math.abs(line.end[1]-line.start[1])>8 || Math.abs(line.start[2]-self.z)>=25 ||
              Math.abs(line.end[2]-self.z)>=25) return false;
          const near=Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign;
          return near>750 && near<965;
        });
      const finishingSteps=!lord && ready && funded && gap>=55 && gap<=85 &&
        gmKeepsStepPressure(self,opponent,map);
      const fourth=lastFlatReset || !lord && (count===3 || funded) && hit==='ESI_COMBO_ZZZ' && gap<=105 && ready &&
        (self.mp<(funded ? 2 : 1)*reserve || finishingSteps) && gaugeAfterContact<=43;
      // A dash ZZ and three jabs can add another 40.375 on GM. Launch
      // before that string can knock the target down. LK can keep a
      // funded defender in the short ZZZ loop from the first confirm.
      // The flat lift into ZZZ carries a sliding GM roughly 640 units.
      // Commit early only if the next lift can also land on the upper deck.
      const beforeLip=lord && ready && opponent.professionId==='GM' && hit==='RSI_COMBO_ZZZ' &&
        !self.buffControls?.dashBlock && gap>=55 && gap<=105 && opponent.vx*sign>=700 && opponent.vx*sign<=780 &&
        gaugeAfterContact>=.45*gauge.max && gaugeAfterContact<.8*gauge.max &&
        launchLane({...self,x:self.x+sign*640},{...opponent,x:opponent.x+sign*640},map,sign,false,480,true,{earlyHigh:true});
      // Estimate whether Endurance can return before the follow-up
      // after another low cut (~61 frames versus ~25 for dash ZZ).
      const guard=!lord && opponent.professionId==='GM' && opponent.loadout?.find(s=>s?.skillId===28218);
      const repeatCut=!lord && frame-lowCutAt<=105 && !(guard && (
        opponent.buffs?.some(b=>b.templateId===238) ||
        opponent.mp+2>=(guard.branchId==='memo-27'?102:120) && !(opponent.cooldowns?.[28218]>65/60)));
      const early=ready && gap<=105 && (lord ? funded || beforeLip :
        opponent.state.startsWith('RSI_DAMAGE_BIG_') &&
        gaugeAfterContact+Math.max(gmDashAndJabs,repeatCut ? gmNextString(gauge) : 0)>=gauge.max);
      // A further jab string would push the launch under the high deck.
      const tryHigh=lord && count===5 && gap>=55 && gap<=105 && liveGauge &&
        gaugeAfterContact>=.4*gauge.max && gaugeAfterContact<.8*gauge.max && canContinueLaunch(opponent);
      // The defender can retain knockdown from an earlier string or before a skill cancel.
      // The jump pickup can leave enough knockdown for another ZZZ to cap
      // the gauge even when Raven cannot afford a break yet.
      const mustLift=lord && ready && count===3 && hit==='RSI_COMBO_ZZZ' &&
        opponent.professionId==='RF' && gap>=55 && gap<=85 && opponent.vx*sign>=700 &&
        gaugeAfterContact+25.5>=gauge.max;
      const regular=count>=6 || mustLift || (ready && gaugeAfterContact>=.8*gauge.max);
      if (!regular && !tryHigh && !(ready && gap<=105)) return null;
      const clearTrailingShelf=!lord && count>=6 && gauge?.max>0 && !gauge.activated &&
        gaugeAfterContact>=gauge.max-10 && gaugeAfterContact<gauge.max && gap>=55 && gap<=105 && opponent.vx*sign>=650;
      // An early flat launch moves the next third jab beyond a nearby
      // lip. Look ahead one string so the later lift can use that shelf.
      const canExtend=lord && regular && gaugeAfterContact<=.6*gauge.max;
      // After the debuff, another dash string could fill the gauge.
      // Accept a shorter approach if the entire dash lift still fits.
      const highGauge=!lord && ready && opponent.professionId==='LK' && early && !regular &&
        gaugeAfterContact+gmDashOpening*3>=gauge.max && opponent.mp>=opponent.manaBreak?.minimumCharge &&
        self.lineId===opponent.lineId && gap>=55 && gap<=85;
      const runway=fourth ? 750 : highGauge ? 680 : !regular && !tryHigh ? 800 : canExtend ? 580 : 530;
      const shortStep=!lord && count===3 && hit==='ESI_COMBO_ZZZ' && gap>=55 && gap<=105 &&
        ready && gaugeAfterContact+22<gauge.max && opponent.state.startsWith('RSI_DAMAGE_BIG_');
      // On the first confirm, include knockdown carried from a prior
      // exchange. Once full, even a reducing dash X can cause a fall.
      const firstString=count===3 && funded && ready && gap>=55 && gap<=105;
      const avoidDash=firstString && !lord && gaugeAfterContact+gmDashAndJabs>=gauge.max;
      let lane=launchLane(self,opponent,map,sign,clearTrailingShelf,runway,tryHigh,{shortStep,avoidDash});
      // A flat 480-unit ceiling can catch the defender at the apex.
      // Keep the gauge below the limit without lifting into that deck.
      if (!lord && early && lane?.floor===self.lineId && lane.shelf==null && !lane.keepLow &&
          opponent.professionId==='GM' && hit==='ESI_COMBO_ZZZ' && gap>=60 && gap<=85 &&
          gaugeAfterContact>=.60*gauge.max && gaugeAfterContact<gauge.max) {
        const deck=surfaceBelow(map,opponent.x+sign*390,self.y+515,self.z,20);
        if (enabledFloor(deck) && Math.abs(deck.start[1]-self.y-480)<8 &&
            Math.abs(deck.end[1]-deck.start[1])<5 &&
            Math.max(Math.abs(deck.start[2]-self.z),Math.abs(deck.end[2]-self.z))<20)
          lane=gmLowShelfCut(self,opponent,map,sign,repeatCut)??lane;
      }
      if (!lane && beforeLip) {
        const flat=launchLane(self,opponent,map,sign,false,640,false);
        if (flat && flat.shelf==null && !flat.keepLow) lane=flat;
      }
      if (!lane && !lord && opponent.professionId==='LK' && early && self.mp>=2*reserve &&
          gap>=55 && gap<=100 && opponent.vx*sign>=650 && gaugeAfterContact<90) {
        const dash=launchLane(self,opponent,map,sign,false,runway,false,{clearLowLip:true});
        if (dash && dash.shelf==null) lane=dash;
      }
      // A mirror after Power Break can carry enough knockdown for
      // dash ZZ and the next jab to fill the gauge before the ramp.
      if (!lane && !lord && opponent.professionId==='GM' && early && count===3 && gap>=55 && gap<=85 &&
          gaugeAfterContact+gmDashAndJabs>=gauge.max && opponent.cooldowns?.[28218]>1.5) {
        const clear=launchLane(self,opponent,map,sign,false,650,false);
        if (clear && clear.shelf==null) lane={...clear,flatFourth:true};
      }
      // At the foot of a ramp the high shelf may still cover GM.
      // The fourth blade carries both fighters beyond its edge before
      // launch. Count at most two ticks of defender travel and keep
      // 700 units for the pickup and the run to the next dash X.
      if (!lane && !lord && early && opponent.professionId==='LK' && gap>=55 && gap<=85 &&
          self.vx*sign>=600 && opponent.vx*sign>=650 && gaugeAfterContact<.8*gauge.max) {
        const lip=map?.lines?.find(line=>enabledFloor(line) &&
          Math.abs(line.start[1]-self.y-340)<20 && Math.abs(line.end[1]-line.start[1])<10 &&
          [line.start,line.end].every(p=>Math.abs(p[2]-self.z)<=25) &&
          Math.min(line.start[0]*sign,line.end[0]*sign)<self.x*sign &&
          Math.max(line.start[0]*sign,line.end[0]*sign)>self.x*sign &&
          Math.max(line.start[0]*sign,line.end[0]*sign)<=(opponent.x+2*opponent.vx/60)*sign);
        if (lip) {
          const clear=launchLane(self,opponent,map,sign,false,700,false,{passedLip:lip});
          if (clear && clear.shelf==null) lane={...clear,flatFourth:true};
        }
      }
      // Two more LK jab strings add 51. If there is a flat stretch
      // before the shelf, reset there and lift again after the pickup.
      // GM's fourth Z needs a longer clear approach for its flying hit.
      const resetEarly=!lane && firstString && lord && gaugeAfterContact+51>=gauge.max;
      const buildFourth=!lane && firstString && !lord && hit==='ESI_COMBO_ZZZ' &&
        gaugeAfterContact>43 && gaugeAfterContact<65 && self.mp<2*reserve;
      if (resetEarly || buildFourth) {
        lane=launchLane(self,opponent,map,sign,clearTrailingShelf,resetEarly ? 580 : 650,false,
          {earlyFourth:buildFourth && avoidDash});
        if (lane?.shelf!=null) return null;
      }
      if (!lane && ready && gap>=55 && gap<=105 && hit===(lord?'RSI_COMBO_ZZZ':'ESI_COMBO_ZZZ') &&
          gaugeAfterContact<=95) {
        // LK can take a high landing directly from the third jab. A
        // second jab string would leave the target underneath the lip.
        // A later string with low knockdown can still build meter.
        if (lord) {
          if (count===3 || gaugeAfterContact>=.4*gauge.max)
            lane=launchLane(self,opponent,map,sign,false,480,true,{earlyHigh:true});
          // Another ZZZ advances about 225 units. With a full break reserve,
          // keep the low-gauge RF string on the ground when the next lift
          // still has 55 units of approach before the lip.
          if (lane?.high && opponent.professionId==='RF' && self.mp>=reserve && gaugeAfterContact<.4*gauge.max) {
            const deck=map.lines.find(line=>line.lineId===lane.shelf);
            const near=Math.min(deck.start[0]*sign,deck.end[0]*sign)-opponent.x*sign;
            if (near>=280) lane=null;
          }
        }
        // GM cannot carry to that height. Use fourth Z on the lower
        // floor while the whole pickup still fits before the high lip.
        // Two more dash ZZ into ZZZ strings would add about 81.
        else if (gaugeAfterContact+81>=gauge.max && gaugeAfterContact<=68 && self.mp<2*reserve) {
          const incoming=map?.lines?.some(line=>{
            if (!enabledFloor(line)) return false;
            const near=Math.min(line.start[0]*sign,line.end[0]*sign)-opponent.x*sign;
            const rise=line.start[1]-self.y;
            return near>=460 && near<=800 && rise>=300 && rise<=315 &&
              Math.abs(line.start[1]-line.end[1])<=5 &&
              Math.abs(line.start[2]-self.z)<20 && Math.abs(line.end[2]-self.z)<20;
          });
          if (incoming) {
            const clear=launchLane(self,opponent,map,sign,false,455,false);
            if (clear && clear.shelf==null) lane={...clear,flatFourth:true};
          }
        }
        if (!lane) lane=rampLane(self,opponent,map,sign,false,resetEarly);
      }
      // A third jab after a drop can leave less than one jab of knockdown.
      // Dash X is still safe on a clear ascent before the gauge fills.
      if (!lane && lord && ready && opponent.professionId==='RF' && gaugeAfterContact>95 &&
          hit==='RSI_COMBO_ZZZ' && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
          gap>=65 && gap<=85 && opponent.vx*sign>=650 && opponent.vx*sign<=790 &&
          self.lineId===opponent.lineId && opponent.y-self.y>=15 && opponent.y-self.y<=30 &&
          !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock) {
        const grade=rampLane(self,opponent,map,sign);
        if (grade && !grade.overhead) lane=grade;
      }
      // Dash X takes knockdown off on its first hit. At the foot of
      // a high step another jab can fill the gauge instead. Require the
      // whole upper pickup route, including the jab landing, to be clear.
      if (!lane && lord && ready && opponent.professionId==='GM' && hit==='RSI_COMBO_ZZZ' &&
          gap>=55 && gap<=105 && gaugeAfterContact>95 && gaugeAfterContact<gauge.max)
        lane=launchLane(self,opponent,map,sign,false,480,true,{earlyHigh:true});
      // The first dash X reaches after the defender slides out from
      // under a low shelf. Another ZZZ adds 25.5 and could fill the
      // gauge before even a reducing launch can connect.
      if (!lane && lord && ready && (firstString || hit==='RSI_COMBO_ZZZ' && gap>=55) && opponent.professionId==='RF' &&
          gaugeAfterContact+25.5>=gauge.max && gap<=85 && opponent.vx*sign>=700) {
        const lip=map?.lines?.find(line=>{
          if (!enabledFloor(line) || Math.abs(line.start[1]-self.y-240)>=15 ||
              Math.abs(line.start[1]-line.end[1])>=10 || [line.start,line.end].some(p=>Math.abs(p[2]-self.z)>25) ||
              Math.min(line.start[0]*sign,line.end[0]*sign)>=self.x*sign) return false;
          // On a later string the defender must already be clear. Only
          // the attacker can still be underneath the trailing edge.
          const end=Math.max(line.start[0]*sign,line.end[0]*sign);
          return end<opponent.x*sign ? end>=self.x*sign :
            firstString && end-opponent.x*sign<=85 || mustLift && end-opponent.x*sign<=35;
        });
        if (lip) {
          const clear=launchLane(self,opponent,map,sign,false,800,false,{passedLip:lip});
          if (clear && clear.shelf==null) lane=clear;
        }
      }
      if (!lane && finishingSteps && fourth) lane=gmStackedLift(self,opponent,map,sign,true);
      if (!lane && ready && !lord && hit==='ESI_COMBO_ZZZ' && gap>=55 && gap<=85 &&
          gaugeAfterContact+gmDashAndJabs+(opponent.professionId==='RF' ? gmDashOpening : 0)>=gauge.max && gaugeAfterContact<=95)
        lane=gmStackedLift(self,opponent,map,sign);
      if (!lane && ready && gap>=55 && gap<=85) {
        if (gaugeAfterContact<=95 || lord) lane=pinnedLift(self,opponent,map,sign,{afterContact:gaugeAfterContact});
        if (!lane && !lord && opponent.professionId==='LK' && gaugeAfterContact+gmDashOpening>=gauge.max)
          lane=pinnedLift(self,opponent,map,sign,{lastJab:true});
      }
      if (!lane && !lord && ready && opponent.professionId==='RF' && gap>=55 && gap<=85)
        lane=gmRampTurn(self,opponent,map,sign,gaugeAfterContact);
      if (!lane && lord && ready && gaugeAfterContact+9.25>=gauge.max &&
          underDoubleShelf(self,opponent,map,sign,false)) {
        const keys=impact?.();
        if (keys) return keys;
      }
      // The fourth Z would strand the target on the high deck. A dash
      // lift and a rising Z carry both fighters up before the gauge fills.
      if (!lane && ready && !lord && hit==='ESI_COMBO_ZZZ' && gap>=55 && gap<=90 &&
          self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId && Math.abs(self.y-opponent.y)<=5 &&
          Math.abs(self.z-opponent.z)<=10 && opponent.state.startsWith('RSI_DAMAGE_BIG_') &&
          gaugeAfterContact+gmDashAndJabs+gmDashOpening>=gauge.max && gaugeAfterContact<.8*gauge.max && self.mp<reserve) {
        const at=d=>surfaceBelow(map,opponent.x+sign*d,self.y+355,self.z,20);
        const deck=at(220),rise=deck?.start[1]-self.y;
        if (enabledFloor(deck) && rise>=300 && rise<=315 &&
            Math.abs(deck.start[1]-deck.end[1])<=5 && at(310)===deck &&
            at(380)?.start[1]>=self.y+300 && at(380)?.start[1]<=self.y+330) {
          lane={floor:self.lineId,shelf:deck.lineId,rampDash:true,airJab:true};
        }
      }
      if (!lane && !lord && early && gauge.now<gauge.max && gaugeAfterContact<gauge.max && gap>=60 && gap<=85)
        lane=gmLowShelfCut(self,opponent,map,sign,repeatCut);
      // A third jab below a short shelf can fill knockdown before the
      // next launch. Carry dash X past its far lip, then dive onto the
      // broad step immediately below the end of the current floor.
      if (!lane && lord && ready && opponent.professionId==='LK' && hit==='RSI_COMBO_ZZZ' &&
          gaugeAfterContact+25.5>=gauge.max && self.grounded && opponent.grounded &&
          self.lineId!=null && self.lineId===opponent.lineId && gap>=65 && gap<=85 &&
          opponent.vx*sign>=700 && opponent.vx*sign<=780 && !self.buffControls?.dashBlock &&
          Math.abs(self.z-opponent.z)<10 && Math.abs(self.y-opponent.y)<2) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        const room=((sign>0?floor?.end:floor?.start)?.[0]-opponent.x)*sign;
        const at=(dx,h)=>surfaceBelow(map,opponent.x+dx*sign,self.y+h,self.z,20);
        if (enabledFloor(floor) && room>=330 && room<=415 && (sign>0?floor.nextLine:floor.beforeLine)===-1) {
          const overhead=at(0,290),lower=at(430,50);
          if (enabledFloor(overhead) && Math.abs(overhead.start[1]-self.y-240)<5 &&
              at(285,290)===floor && enabledFloor(lower) && Math.abs(lower.start[1]-self.y+240)<5 &&
              [floor,overhead,lower].every(l=>Math.abs(l.start[1]-l.end[1])<5) &&
              at(730,50)===lower) lane={floor:self.lineId,floors:new Set([self.lineId,lower.lineId]),strikeDelay:6,dropLift:true};
        }
      }
      if (!lane) return null;
      // The next string advances farther than the lip. Lift now, while
      // both fighters can still reach the same upper landing.
      const carry=lane.shelf!=null;
      const takeFourth=lane.rampDash ? false : lane.fourthLift || lane.flatFourth || lane.corner || lane.floors ? !lord : (fourth || buildFourth) && !carry;
      const advance=lord ? 225 : 385;
      if (!lane.corner && !lane.floors && !regular && !tryHigh && !takeFourth && !lane.approach &&
          (carry ? lane.near>=advance && lane.farEdge>=lane.runway+advance : !early)) return null;
      route={...lane,stage:lane.approach?'approach':takeFourth?'fourth':'dash',fourth:takeFourth,resetEarly,sign,start:frame,airAt:null};
    }
    const outsideRoute=actor=>actor.grounded && actor.lineId!==route.floor && !route.floors?.has(actor.lineId) &&
        (route.shelf==null || actor.lineId!==route.shelf);
    if (frame-route.start>150 || outsideRoute(self) || outsideRoute(opponent) || Math.abs(opponent.z-self.z)>(route.diagonal ? 190 : 65)) {
      reset(); return null;
    }
    const drive=route.sign>0?'RIGHT':'LEFT';
    if (route.keepLow) {
      if (frame-route.start>12 || sign!==route.sign || !self.grounded || !opponent.grounded ||
          !stagger.test(opponent.state)) { reset(); return null; }
      if (self.state==='RSI_COMBO_ZZZ') return self.animationTime<.27 ? [] : [sign>0?'LEFT':'RIGHT'];
      if (!freeGround.has(self.state) || self.canNotAttackTime>0 || Math.abs(dx)>160) { reset(); return null; }
      // Use the lower XXZ before the next strings fill the gauge or
      // carry the pickup into a shelf. Both X contacts must still fit.
      const gauge=opponent.knockdown;
      const used=gauge.now+Math.max(0,gauge.pending??0);
      if (route.liftRoom && (used+51>=gauge.max || route.liftEarly) && used+27<gauge.max && canContinueLaunch(opponent)) {
        route.keepLow=false;
        route.stage='shortLift';
        route.start=frame;
        route.coast=true;
        route.airBrake=true;
        route.strikeDelay=0;
        return [drive];
      }
      route=null;
      return previous.includes('Z') ? [] : [drive,'Z'];
    }
    if (route.lowCut) {
      if (self.state!=='ESI_COMBO_ZZZ' || !stagger.test(opponent.state) ||
          !canContinueLaunch(opponent) || self.facing!==sign || sign!==route.sign ||
          frame-route.start>15) { reset();return null; }
      return previous.includes('X')?[]:['X'];
    }
    if (route.stage==='shortLift' && hit==='ESSI_COMBO_X3a' && opponent.state==='RSI_DAMAGE_AIR_UP')
      route.stage='launch';
    if (hit===(route.fourth?'ESI_COMBO_ZZZZ':'RSI_DASH_COMBO_X') && opponent.state==='RSI_DAMAGE_AIR_UP') route.stage='launch';
    if (hit==='RSI_JUMP_COMBO_X' && /^RSI_DAMAGE_AIR_(DOWN|FLY)/.test(opponent.state)) route.stage='pickup';
    if (route.stage==='pickup' && hit==='RSI_COMBO_Z') {
      // The pickup is also the first contact of the next standing string.
      // A fall to exactly 90 can undershoot by a few ulps after
      // integration. Keep the jab count for the next shelf.
      if (!lord && route.shelf!=null && !opponent.grounded && self.lineId===route.shelf &&
          self.facing===sign && Math.fround(opponent.y-self.y)>=90 && opponent.vy<0 && stagger.test(opponent.state)) {
        // The second jab can push a falling target off a short ledge.
        // Leave enough room to land or restart Z after the first jab.
        const deck=map.lines.find(line=>line.lineId===route.shelf);
        const room=Math.max(deck.start[0]*sign,deck.end[0]*sign)-opponent.x*sign;
        // At a solid wall the defender lands in place even with no runway.
        const wall=opponent.lastTouchLineId===deck.lineId && (sign>0?deck.nextLine:deck.beforeLine)===-2;
        if (wall || room>=30) route.stage='restand';
        else reset();
      } else if (route.shelf==null) { afterReset=route.resetEarly; route=null; count=1; }
      else reset();
      if (!route) return null;
    }
    if (route.stage==='restand') {
      if (!stagger.test(opponent.state) || !self.grounded || self.lineId!==route.shelf ||
          self.facing!==sign || Math.abs(dx)>135 || !canContinueLaunch(opponent) ||
          (self.state!=='RSI_COMBO_Z' && self.state!=='ESI_COMBO_ZZ')) { reset();return null; }
      if (hit==='ESI_COMBO_ZZ') { route=null; count=2; return null; }
      return previous.includes('Z')?[]:['Z'];
    }
    if (self.hitStop>0 || self.worldStop>0 || self.inputLock>0) return [];
    if (route.stage==='shortLift') {
      if (frame-route.start>75 || !self.grounded || self.facing!==route.sign || sign!==route.sign ||
          !opponent.grounded || opponent.skillId!=null || !canContinueLaunch(opponent) ||
          !(opponent.state==='RSI_WAIT' || stagger.test(opponent.state))) {
        reset(); return null;
      }
      if (self.state==='ESSI_COMBO_X3a') return [];
      if (self.state==='RSI_COMBO_XX' && stagger.test(opponent.state)) return previous.includes('Z')?[]:['Z'];
      if (self.state==='RSI_WAIT' || self.state==='RSI_WALK' || self.state==='RSI_COMBO_X') return previous.includes('X')?[]:['X'];
      reset(); return null;
    }
    if (route.stage==='tap') {
      const age=frame-route.start;
      if (!age) return ['UP'];
      if (hit==='RSI_JUMP_COMBO_Z' && stagger.test(opponent.state)) route.stage='dip';
      else if (age>16 || self.grounded || self.facing!==sign) {reset();return null;}
      // Fast-fall at once. The late contact leaves enough stagger for 66X.
      return age===3 ? ['DOWN','Z'] : ['DOWN'];
    }
    if (route.stage==='dip') {
      if (!stagger.test(opponent.state) || frame-route.start>40) {reset();return null;}
      if (!self.grounded) return ['DOWN'];
      route.stage=route.pass?'pass':'dash';
    }
    if (route.stage==='pass') {
      if (hit==='ESSI_KNIGHT_DASH_COMBO_Z3' || !stagger.test(opponent.state) || !canContinueLaunch(opponent)) { reset(); return null; }
      if (self.state==='ESSI_KNIGHT_DASH_COMBO_Z3') return [];
      if (self.state==='RSI_DASH' || self.state==='RSI_DASH_COMBO_Z' || self.state==='RSI_DASH_COMBO_ZZ')
        return previous.includes('Z') ? [] : ['Z'];
      return previous.includes(drive) ? [] : [drive];
    }
    if (route.stage==='approach') {
      // Pressing Z before recovery produces fourth Z and launches too soon.
      if (frame-route.start>36 || self.facing!==route.sign || sign!==route.sign ||
          !self.grounded || !opponent.grounded || !opponent.state.startsWith('RSI_DAMAGE_BIG_') ||
          !canContinueLaunch(opponent) || Math.abs(dx)>150) { reset(); return null; }
      if (self.state==='ESI_COMBO_ZZZ') return [];
      if (self.state!=='RSI_WAIT' && self.state!=='ESSI_SWORD_WAIT') { reset(); return null; }
      route=null;
      return ['Z'];
    }
    if (route.stage==='fourth') {
      if (!stagger.test(opponent.state) || !canContinueLaunch(opponent)) { reset(); return null; }
      if (self.state==='ESI_COMBO_ZZZZ') return [];
      if (self.state!=='ESI_COMBO_ZZZ') { reset(); return null; }
      return previous.includes('Z')?[]:['Z'];
    }
    if (route.stage==='dash') {
      if (!stagger.test(opponent.state)) { reset(); return null; }
      if (self.state==='RSI_DASH_COMBO_X') return [];
      if (self.state==='RSI_DASH') return [drive,'X'];
      // Set the third jab buffer before its dash-cancel window opens.
      if (route.nearLift && self.state==='RSI_COMBO_ZZ' && !(self.sourceCommandFlags&1))
        return previous.includes('Z')?[]:['Z'];
      if (!route.nearLift && thirdJab.has(self.state) && self.animationTime<(lord?.27:.266)) return [];
      return previous.includes(drive)?[]:[drive];
    }
    if (!opponent.state.startsWith('RSI_DAMAGE_AIR_')) { reset(); return null; }
    if (route.stage==='launch') {
      if (self.state==='ESSI_COMBO_X3a') return self.animationTime>.52?[drive]:[];
      if (self.state==='ESI_COMBO_ZZZZ') return self.animationTime>=.6?[drive]:[];
      if (self.state==='RSI_DASH_COMBO_X') return self.animationTime>=(route.quickStrike ? .62 : lord ? .69 : .466)?[drive]:[];
      if (route.walkTo!=null && freeGround.has(self.state)) {
        if (!self.grounded || self.facing!==route.sign || sign!==route.sign ||
            !canContinueLaunch(opponent)) { reset(); return null; }
        if ((route.walkTo-self.x)*route.sign>90)return [drive];
        if (opponent.state==='RSI_DAMAGE_AIR_FALL')route.stage='latePickup';
        return [];
      }
      // Stop advancing after the cancel. Overlapping the defender
      // can reverse the push from jump X and send them off the deck.
      if (route.verticalSpike && freeGround.has(self.state)) return self.grounded?['UP']:[];
      if (self.grounded && freeGround.has(self.state)) return !route.fourth && previous.includes('UP')?[drive]:[drive,'UP'];
      if (!self.grounded && freeGround.has(self.state)) return [drive];
      if (self.state==='RSI_JUMP_UP') { route.stage='air'; route.airAt=frame; }
      else { reset(); return null; }
    }
    const liftToShelf=!lord && route.shelf!=null;
    // Fast-falling before the blade rises to the deck strands LK below it.
    if (route.high && !self.grounded) {
      if (self.state==='RSI_JUMP_UP' && frame-route.airAt>=5 && !previous.includes('X')) return [drive,'X'];
      return self.vy>0 && self.y<route.height-30 ? [drive] : [drive,'DOWN'];
    }
    if (route.stage === 'air' && !lord && route.shelf == null && self.grounded &&
        self.lineId === route.floor && opponent.lastTouchLineId === route.floor &&
        opponent.state === 'RSI_DAMAGE_AIR_FALL') route.stage = 'latePickup';
    if (route.stage === 'latePickup') {
      const gap = dx * route.sign;
      const height = opponent.y - self.y;
      const mana = opponent.manaBreak;
      const fundedBreak = mana?.charge >= mana?.minimumCharge && opponent.mp >= mana.minimumCharge &&
        !mana.noDetonation && !opponent.buffControls?.manaBreakBlock;
      if (!self.grounded || !freeGround.has(self.state) || self.facing !== route.sign ||
          self.lineId !== route.floor || opponent.grounded || opponent.lastTouchLineId !== route.floor ||
          opponent.state !== 'RSI_DAMAGE_AIR_FALL' || opponent.vy >= 0 ||
          opponent.skillId != null || opponent.knockdown?.activated ||
          mana?.active || mana?.pendingDown || fundedBreak ||
          gap < 45 || gap > 170 || Math.abs(opponent.z-self.z) > 35 || height < 25 || height > 480) {
        reset();
        return null;
      }
      // Standing Z opens at .10 animation seconds. Meet the fall before it
      // becomes a landing reaction if the aerial follow-up missed.
      const lead = .1 / (self.stats?.animationSpeedMultiplier ?? 1);
      const fallSpeed = Math.max(-2000,opponent.vy - 4000*lead);
      const contactHeight = height + (opponent.vy+fallSpeed)*lead/2;
      if (contactHeight < 25) {
        reset();
        return null;
      }
      if (contactHeight > 120 || previous.includes('Z') || self.canNotAttackTime > 0) return [];
      reset();
      return ['Z'];
    }
    if (route.stage==='air') {
      if (self.grounded) { reset(); return null; }
      const age=frame-route.airAt;
      // A high defender can still be above the blade when GM drops.
      // Wait one or two ticks for a long, flat dash launch. Keep the
      // earlier dive when Raven is facing the incoming blade.
      if (!lord && age===3 && route.strikeDelay==null && !route.fourth && route.shelf==null &&
          !route.quickStrike && !route.lateStrike && self.lastTouchLineId===route.floor &&
          opponent.lastTouchLineId===route.floor && opponent.state==='RSI_DAMAGE_AIR_UP' &&
          (opponent.professionId!=='RF' || opponent.facing===route.sign) &&
          dx*route.sign<=185 && self.vy>1380 && opponent.vy>=800 && opponent.vx*route.sign>500) {
        const gap=dx*route.sign, height=opponent.y-self.y;
        if (gap>=165 && height>=255) route.strikeDelay=opponent.professionId==='RF'?4:5;
        // Earlier launches leave LK lower but still rising quickly.
        // Allow more ascent before braking so X meets him near his apex.
        else if (opponent.professionId==='LK' && gap>=160 && height>=230 &&
            height<255 && opponent.vy>=900) route.strikeDelay=8;
      }
      const delay=route.strikeDelay ?? (route.quickStrike ? 0 : route.lateStrike ? (lord?11:9) : (lord?5:3));
      if (lord && route.shelf==null && !route.airBrake && shouldBrakeLkAirX(self,opponent,route,age,map)) route.airBrake=true;
      const airDrive=route.airBrake?[]:[drive];
      if (route.airJab) {
        if (self.state==='RSI_JUMP_COMBO_Z') return [drive];
        const rising=route.jabHeight!=null ? self.y<route.jabHeight : age<12;
        return rising || previous.includes('Z') ? [drive] : [drive,'Z'];
      }
      if (route.riseTo!=null) {
        if (self.state==='RSI_JUMP_COMBO_X') return self.y<route.riseTo+6?[drive]:[drive,'DOWN'];
        if (age<=delay || previous.includes('X')) return [drive];
        return [drive,'X'];
      }
      const shelfDrive=route.verticalSpike ? [] : [drive];
      if (self.state==='RSI_JUMP_COMBO_X') return liftToShelf ? shelfDrive : [...airDrive,'DOWN'];
      if (route.shelf!=null) {
        // LK needs room to cross the lip before his spike brings him down.
        // GM's rising X carries farther and needs a later contact to land Z.
        if (!route.diving) {
          const remaining=route.lip-self.x*route.sign;
          // At the far edge of jump range one more rising sample keeps
          // the attacker's feet over the upper support on the way down.
          const lift=lord ? Math.max(0,Math.min(55,(remaining-55)*.9)) : 0;
          const strikeHeight=lord ? route.height-107+lift : route.height+(remaining>140?22:7);
          if (self.vy>0 && (self.y<strikeHeight || opponent.y-self.y>(lord?325:230))) return shelfDrive;
          route.diving=true;
          // On a short lift, hold the dive so the spike hits just before
          // landing. That leaves less time for the target to slide off.
          if (lord && route.nearLift && route.farEdge<490)
            route.spikeAt=frame+(opponent.professionId==='GM'?3:2);
          return [...shelfDrive,'DOWN'];
        }
        if (route.spikeAt!=null && frame<route.spikeAt) return [...shelfDrive,'DOWN'];
        return previous.includes('X') ? [...shelfDrive,'DOWN'] : [...shelfDrive,'DOWN','X'];
      }
      // On fourth Z, strike on the rise and fast-fall only after X starts.
      if (route.fourth) return age<=delay || previous.includes('X') ? airDrive : [...airDrive,'X'];
      if (age<delay) return airDrive;
      if (age===delay) return [...airDrive,'DOWN'];
      return previous.includes('X') ? [...airDrive,'DOWN'] : [...airDrive,'DOWN','X'];
    }
    // Keep braking after contact until the landing. Resuming forward
    // motion here can put LK on the far side of the falling target.
    if (route.dropLift && !self.grounded && dx*route.sign<=65) route.coast=true;
    if (!self.grounded && route.coast) return ['DOWN'];
    if (!self.grounded) return liftToShelf ? [drive] : [drive,'DOWN'];
    if (route.shelf!=null && self.lineId!==route.shelf) { reset(); return null; }
    if (self.state==='RSI_COMBO_Z') return [];
    // Step out as GM falls. If Strong Iron Body arms before the jab,
    // run instead of setting it off. With our own armor covering a
    // late burst, turn back for a lower pickup while GM is still falling.
    if (route.quickStrike && opponent.professionId==='GM' && opponent.state==='RSI_DAMAGE_AIR_DOWN' &&
        opponent.vy<0 && Math.abs(dx)<260 && !self.buffControls?.dashBlock) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const rear=route.sign>0?floor?.start:floor?.end;
      const runway=rear && (self.x-rear[0])*route.sign;
      const away=route.sign>0?'LEFT':'RIGHT';
      if (runway>=260 && opponent.buffs?.some(b=>b.templateId===238))
        return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
      if (runway>=490 && Math.abs(dx)<75 && self.superArmor && opponent.y-self.y>260 && (opponent.cooldowns?.[28218]??0)<=10/60 &&
          opponent.loadout?.some(s=>s?.skillId===28218 && opponent.mp>=(s.branchId==='memo-27'?102:120))) return [away];
    }
    if (self.facing!==sign || Math.abs(dx)>195) return [forward];
    // On a descent Z can connect too high and leave a gap before ZZ.
    if (lord && route.floors && opponent.y-self.y>(route.coast?300:280)) return [];
    if (!lord && (opponent.vy>=0 || opponent.y-self.y>260)) return [];
    return previous.includes('Z') ? [] : [forward,'Z'];
  }
  return {keys,reset};
}
