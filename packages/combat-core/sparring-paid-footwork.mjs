import {gmWakeupBend} from './gm-sparring-wakeup-bend.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {clearRunway,pairedHopKeys,retreatArc} from './sparring-armor-standoff.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const idle=actor=>actor.state==='RSI_WAIT'||actor.state==='ESSI_SWORD_WAIT';

// When a protected sword fighter gets up at the wall, a pair of fast
// low jumps can keep the landing and the return on the same diagonal floor.
function bendHop(self,foe,map,dir,reach) {
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>6 ||
      (isStandupRolling(foe) && (foe.state.endsWith('_FRONT')?foe.facing:-foe.facing)!==-dir)) return null;
  const path=gmWakeupBend(self,foe,map,floor);
  if (!path?.pinned || path.gap<820 || path.toward!==-dir) return null;
  const dx=floor.end[0]-floor.start[0],dz=floor.end[2]-floor.start[2];
  const step=dir/Math.hypot(dx,dz);
  const supported=sign=>[-120,0,95,185,235].every(d=>
    surfaceBelow(map,self.x+sign*d*dx*step,self.y+180,self.z+sign*d*dz*step,25)===floor);
  if (supported(1)) return dir;
  // At the other end of the flat, reverse the order only when both
  // the approach and the landing are outside the visible cast range.
  return path.gap>Math.max(1080,reach+240) && joinedFloor(map,floor,dir) && supported(-1) ? -dir : null;
}

function downhillCast(foe) {
  const raven=foe.professionId==='RF';
  if (!raven && foe.professionId!=='LK') return false;
  const id=raven?24010:21034;
  const cost=raven?80:foe.wayOfSword?.state===2?70:100;
  return foe.mp>=cost && !(foe.cooldowns?.[id]>0) && foe.loadout?.some(slot=>slot?.skillId===id);
}

// A defender running down a joined ramp can freeze the fighter at the
// end of the deck. Check that the path is continuous and that the paid
// exchange has not funded a response already.
function counterLane(self,foe,exchange,connected,back,toward,gap,height) {
  if (self.professionId==='GM' || !exchange.cautious || self.superArmor ||
      self.hp<=self.hpMax*.5 || back.reach>=135 || height>0 || height< -155 ||
      gap<700 || gap>1210 || Math.abs(self.z-foe.z)>30 ||
      exchange.budget<Math.min(100,exchange.paid/2) || !downhillCast(foe) ||
      !foe.grounded || foe.facing!==-toward || foe.vx*toward>=-400 ||
      !['RSI_DASH','RSI_WALK'].includes(foe.state) || foe.lineId===self.lineId) return false;
  return connected;
}

// At a bend the opponent can be well outside the current depth of a
// standing Z. Turn before their arc reaches the platform, then swing
// as the horizontal gap and the depth difference close together.
function curveIntercept(self,foe,map,height,gap) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const dx=floor.end[0]-floor.start[0],dz=floor.end[2]-floor.start[2];
  const depth=Math.abs((foe.x-self.x)*dz-(foe.z-self.z)*dx)/Math.hypot(dx,dz);
  if (depth>=28 || Math.abs(dz)<=.3*Math.abs(dx) || foe.grounded) return false;
  if (foe.professionId==='RF' && foe.state==='RSI_JUMP_DOWN' && foe.vy< -550)
    return height>=-255 && height<=-205 && gap>=108 && gap<=145;
  return foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' &&
    height>=-105 && height< -60 && gap<245 && gap>145 && self.buffs?.some(b=>b.templateId===326);
}

// A short shelf can put a stationary fighter directly in the path of
// a wake-up jump Z. Let established anti-air and wake-up routes play
// first. Use only the part of the current deck that we can see.
function createDeckRetreat() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous,exchange,reach) {
    if (!exchange.paid || exchange.groundFire || !self.grounded || !foe.grounded ||
        self.lineId===foe.lineId || !foe.invincible || foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        !idle(self) && !['RSI_WALK','RSI_DASH'].includes(self.state) ||
        Math.abs(self.z-foe.z)>25 || Math.abs(Math.abs(foe.y-self.y)-240)>35) return reset();
    const sign=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    if (!sign) return reset();
    if (run && (tick!==run.last+1 || run.sign!==sign || run.map!==map ||
        run.other!==foe.lineId || run.floor!==self.lineId)) reset();
    if (!run) {
      if (!idle(self) || previous.length || Math.abs(self.vx)>5 ||
          !/^RSI_DAMAGE_(DOWN_FRONT|DOWN_BACK|AIR_DOWN_LANDING)$/.test(foe.state)) return null;
      const upper=self.y>foe.y,raven=self.professionId==='RF' && foe.professionId==='RF';
      const knight=self.professionId==='LK' && ['LK','GM'].includes(foe.professionId);
      const grand=self.professionId==='GM' && foe.professionId==='LK';
      if (!raven && !(upper?knight:grand)) return null;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const other=map?.lines?.find(l=>l.lineId===foe.lineId);
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 && Math.abs(l.start[2]-l.end[2])<25;
      if (!flat(floor) || !flat(other)) return null;
      const [near,far]=sign>0?['start','end']:['end','start'];
      const back=floor[near][0],lip=other[near][0],room=(self.x-back)*sign;
      if (upper) {
        if (gap>=360 || room<350 || (self.x-lip)*sign<280) return null;
      } else if (gap>460 || room<750 || (foe.x-lip)*sign>600 || (lip-back)*sign<570 ||
          Math.abs(floor[far][0]-other[far][0])>45) return null;
      run={start:tick,map,sign,upper,raven,back,lip,other:foe.lineId,floor:self.lineId};
    }
    run.last=tick;
    const age=tick-run.start;
    if (age<5) return !idle(self) || previous.length ? reset() : null;
    if (age>94) return reset();
    const room=(self.x-run.back)*sign;
    if (run.upper) {
      // Reverse on foot. A dash here would slide off the shelf.
      if (room<=120 || gap>=575) run.turn=true;
      else if (gap<=430 || room>=270) run.turn=false;
      return [key(run.turn?sign:-sign)];
    }
    // Raven coasts after releasing dash. GM needs more space against
    // a protected knight sprinting off the ledge into Impact Smash.
    const clear=run.raven?225:450,stop=run.raven?Math.max(600,reach-360):Math.max(825,reach);
    if (room<390 || gap>=stop && (run.lip-self.x)*sign>=clear) return reset();
    return age===6 ? [] : [key(-sign)];
  }
  return {keys,reset};
}

// Wait for an actual pause in the wake-up read. The earlier retreat,
// roll and attack decisions still get the first opportunity every tick.
export function createPaidFootwork(timeRemaining) {
  const deck=createDeckRetreat();
  let plan,hop,rest;
  // Let the previous direction tap expire. On a paid knockdown the
  // first press should start a walk, not an extra dash off the deck.
  // Budget both legs and the landing before the visible pose ends.
  function takeoff(self,foe,map,tick,previous,exchange,reach) {
    const old=rest;
    rest=null;
    if (!exchange.paid || exchange.groundFire || !self.grounded || !foe.grounded ||
        !idle(self) || previous.length || Math.abs(self.vx)>=2 || self.canNotJumpTime>0 ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null || foe.superArmor ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        !foe.invincible || self.lineId==null || Math.abs(self.x-foe.x)<400) return null;
    const dir=Math.sign(self.x-foe.x),serial=foe.stateSerial;
    if (foe.vx*dir>2) return null;
    // After a roll below a narrow shelf, launch inward while the knight
    // still has enough protection for both landings. Keep the retreat on
    // the shelf and leave room for the next dash jump.
    const shelfReach=Math.max(1100,reach);
    if (self.professionId==='GM' && foe.professionId==='LK' && idle(foe) &&
        foe.forceInvincible>=17/60 && !self.buffControls?.jumpBlock && self.lineId!==foe.lineId &&
        self.y-foe.y>=220 && self.y-foe.y<=260 && Math.abs(self.z-foe.z)<25 &&
        Math.abs(self.x-foe.x)>shelfReach+200 && clearRunway(self,map,-dir,220) &&
        !clearRunway(self,map,dir,220)) {
      hop={map,dir:-dir,away:dir,shelfReach,floor:self.lineId,source:foe.lineId,x:self.x,start:tick,last:tick};
      return pairedHopKeys(hop,self,0,previous);
    }
    const protectedRise=isStandupRolling(foe) || foe.state?.startsWith('RSI_DAMAGE_STANDUP_');
    const leg=protectedRise && self.lineId!==foe.lineId && self.animationTime>=.025 &&
      Math.hypot(self.x-foe.x,self.z-foe.z)>reach+90 && timeRemaining?.(foe)>=20/60 &&
      bendHop(self,foe,map,dir,reach);
    if (leg) {
      hop={map,dir:leg,away:dir,serial,state:foe.state,floor:self.lineId,source:foe.lineId,x:self.x,start:tick,last:tick};
      return pairedHopKeys(hop,self,0,previous);
    }
    if (!/^RSI_DAMAGE_(DOWN_FRONT|DOWN_BACK|AIR_DOWN_LANDING)$/.test(foe.state) ||
        self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>8 || Math.abs(self.z-foe.z)>25) return null;
    const ticks=old && tick===old.tick+1 && old.map===map && old.dir===dir &&
      old.serial===serial && old.floor===self.lineId ? old.ticks+1 : 1;
    if (ticks<16) {
      rest={map,tick,dir,serial,ticks,floor:self.lineId};
      return null;
    }
    if (!(timeRemaining?.(foe)>=20/60) || !clearRunway(self,map,dir,225)) return null;
    hop={map,dir,serial,state:foe.state,floor:self.lineId,x:self.x,start:tick,last:tick};
    return pairedHopKeys(hop,self,0,previous);
  }
  function reset() { plan=hop=rest=null;return null; }
  function follow(self,foe,map,tick,previous) {
    if (!hop) return null;
    const age=tick-hop.start;
    if (self.hp<=0 || foe.hp<=0 || tick!==hop.last+1 || age>(hop.shelfReach?20:16) || map!==hop.map || self.skillId!=null ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==hop.floor ||
        Math.abs(self.x-hop.x)>215) return reset();
    hop.last=tick;
    const interrupted=hop.shelfReach ? self.buffControls?.jumpBlock || !foe.invincible || foe.lineId!==hop.source ||
      !idle(foe) && !['RSI_WALK','RSI_DASH'].includes(foe.state) || (self.x-foe.x)*hop.away<hop.shelfReach :
      hop.state ? !foe.invincible || foe.stateSerial!==hop.serial ||
      foe.state!==hop.state || foe.lineId!==(hop.source??hop.floor) || (self.x-foe.x)*(hop.away??hop.dir)<400 :
      !idle(foe) || Math.abs(foe.vx)>5;
    if (interrupted || !foe.grounded || foe.skillId!=null || foe.superArmor) {
      const finish=age%8===6 && self.state==='RSI_DASH_JUMP'?pairedHopKeys(hop,self,age,previous):null;
      reset();
      return finish;
    }
    // Finish the turn on foot. A fresh tap here could dash off the lip.
    if (hop.shelfReach && age>16 && self.state==='RSI_WALK' && previous.includes(key(hop.dir)))
      return [key(hop.dir)];
    return pairedHopKeys(hop,self,age,previous) ?? reset();
  }
  function keys(self,foe,map,tick,previous,exchange,reach,counter) {
    if (exchange?.protected) {
      plan=hop=null;
      return takeoff(self,foe,map,tick,previous,exchange,reach) ?? deck.keys(self,foe,map,tick,previous,exchange,reach);
    }
    deck.reset();
    rest=null;
    if (!exchange?.paid || !exchange.cautious || exchange.groundFire ||
        self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.skillId!=null || foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        foe.state.includes('HYPER_MODE') || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !self.grounded ||
        !idle(self) && self.state!=='RSI_WALK') return reset();
    const toward=Math.sign(foe.x-self.x);
    if (!toward) return reset();
    if (!plan || plan.last+1!==tick || plan.toward!==toward) {
      if (previous.length || !idle(self) || Math.abs(self.vx)>5) return reset();
      plan={start:tick,toward};
    }
    plan.last=tick;
    const age=tick-plan.start;
    if (age<4 || age>22 && !plan.turn) return null;
    const front=retreatArc(map,self,toward),back=retreatArc(map,self,-toward);
    if (!front || !back) return reset();
    const gap=Math.hypot(foe.x-self.x,foe.z-self.z),height=self.y-foe.y;
    const closing=-foe.vx*toward;
    const connected=foe.grounded && [...front.lines].some(line=>line.lineId===foe.lineId);
    if (plan.jab) {
      const state=plan.jab;
      reset();
      return self.facing===toward && !self.canNotAttackTime && foe.state===state &&
        foe.vx*toward<0 && previous.includes(key(toward)) &&
        (state==='RSI_DASH_JUMP'?height>=-115 && gap<=250:height>=-260 && gap<=145) ? ['Z'] : null;
    }
    if (self.professionId==='GM' && idle(self) && !previous.length && self.facing!==toward &&
        !self.canNotAttackTime && closing>280 && back.reach<=130 &&
        curveIntercept(self,foe,map,height,gap)) {
      plan.jab=foe.state;
      return [key(toward)];
    }
    if (!connected && Math.abs(self.z-foe.z)>70) return null;
    const reserve=Math.max(615,reach)+Math.max(0,closing)*.18;
    if (age===4 && gap>=Math.max(1000,reach-75) && !self.canNotJumpTime &&
        foe.grounded && idle(foe) && !previous.length && Math.abs(foe.vx)<5 && idle(self)) {
      const dir=-toward;
      if (clearRunway(self,map,dir,265)) {
        hop={floor:self.lineId,x:self.x,map,dir,start:tick,last:tick};
        plan=null;
        return pairedHopKeys(hop,self,0,previous);
      }
    }
    if (counter && counterLane(self,foe,exchange,connected,back,toward,gap,height)) {
      if (self.facing!==toward) return [key(toward)];
      const stop=counter();
      const range=self.professionId==='RF' && foe.state==='RSI_WALK' ? 890 : 928;
      if (stop) return gap<=range && height>=-85 ? stop : [];
    }
    // A runner directly above the wall can reach body contact before
    // a late takeoff. Turn before the last jump input, then
    // jump from the walk without a second direction press.
    if (self.professionId==='RF' && foe.professionId==='LK' && closing>500 && foe.grounded &&
        foe.state==='RSI_DASH' && !self.canNotJumpTime && height>=-270 && height<=-210 &&
        back.reach<95 && front.reach>500 && gap>=125 && gap<=215 && (gap-70)/closing<=11/60) {
      const shelf=surfaceBelow(map,self.x+toward*70,self.y+350,self.z,30);
      if (normalFloor(shelf) && shelf.lineId===foe.lineId) {
        if (age===22 && self.facing!==toward && !previous.length) {
          plan.turn=true;
          return [key(toward)];
        }
        if (plan.turn && self.facing===toward && previous.includes(key(toward))) {
          reset();
          return [key(toward),'UP'];
        }
      }
    }
    if (age<6) return null;
    if (!plan.direction) {
      if (!idle(self) || previous.length || self.professionId==='GM' && closing>280 && gap<900) return null;
      // Hold the landing point of a runner on a separate upper deck.
      // Backing up here changes a step-down X into a late jump chase.
      if (!connected && height<=-195 && closing>250) return null;
      // Taking a step back can put the end of Shadow Step past the
      // available deck when the other Raven lands into X Crash.
      if (self.professionId==='RF' && foe.professionId==='RF' &&
          foe.state==='RSI_JUMP_DOWN' && foe.facing===-toward && foe.vy<0 &&
          closing>0 && gap<600 && Math.abs(height)<200 && downhillCast(foe)) return null;
      const advance=gap>reserve+220 && front.reach>250;
      if (!advance && back.reach<135) return null;
      // Keep the existing pickup when the other fighter is already
      // under the ledge. A late step can turn away from their jump.
      if (height>=195 && closing>250 || Math.abs(height)>135 && gap<450 ||
          closing>300 && gap<335 || self.professionId==='GM' && !foe.grounded) return null;
      plan.circle=closing<120 && !advance && back.reach>160 && front.reach>85 && age<10;
      plan.direction=advance?toward:-toward;
      plan.x=self.x;
      plan.z=self.z;
    }
    const move=plan.direction,room=move===toward?front.reach:back.reach;
    const distance=Math.hypot(self.x-plan.x,self.z-plan.z);
    if (plan.circle && (plan.returning || distance>44)) {
      plan.returning=true;
      if (front.reach<115 || closing>240 || (plan.x-self.x)*toward<8) return [];
      return [key(toward)];
    }
    if (room<95 || distance>90 || move===toward && gap<reserve+145) return [];
    return [key(move)];
  }
  return {keys,follow,reset() { deck.reset(); reset(); }};
}
