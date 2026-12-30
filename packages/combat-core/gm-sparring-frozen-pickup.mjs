import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const ready = new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const slash = 'RSI_DASH_JUMP_COMBO_Z';
const spike = 'RSI_JUMP_COMBO_X';
const floorAt = (map,id) => map?.lines?.find(l=>l.lineId===id);
const contains = (line,x) => line.start[0]<=x && x<=line.end[0];

// A low aerial swing below a platform needs a drop through the floor.
// A jump above it would waste the stop. Check the actual lower support.
function dropLane(self,foe,upper,map,dx,dy) {
  if (foe.grounded || foe.state!=='RSI_DASH_JUMP_COMBO_ZZ' || foe.vy>450 ||
      foe.lastTouchLineId==null || foe.lastTouchLineId===upper.lineId ||
      self.facing*dx<=0 || Math.abs(dx)>100 || dy< -130 || dy> -60 ||
      Math.abs(upper.start[1]-upper.end[1])>8 || upper.nextLine!==-1 || upper.beforeLine!==-1) return false;
  const lower=floorAt(map,foe.lastTouchLineId);
  if (!normalFloor(lower)) return false;
  for (const actor of [self,foe]) {
    if (!contains(lower,actor.x) || !contains(upper,actor.x)) return false;
    const t=(actor.x-lower.start[0])/(lower.end[0]-lower.start[0]);
    const z=lower.start[2]+t*(lower.end[2]-lower.start[2]);
    const y=lower.start[1]+t*(lower.end[1]-lower.start[1]);
    if (Math.abs(z-actor.z)>25 || self.y-y<200 || self.y-y>300) return false;
  }
  return true;
}

// A descending X would carry the target onto the lip before GM
// could land. A low jump Z leaves both fighters over the lower lane.
function shelfAhead(self,foe,floor,map,dx,dy) {
  const dir=self.facing,gap=dx*dir;
  // Higher falls need a close, retreating target. The short Z meets
  // the knight without carrying him across the lip during hitstun.
  if (dy>320 && (foe.professionId!=='LK' || foe.facing!==dir || foe.vx*dir<=0 ||
      gap<110 || gap>155)) return false;
  if ((foe.professionId!=='LK' && !(foe.professionId==='RF' && foe.facing===dir && foe.vx*dir>0)) ||
      foe.state!=='RSI_JUMP_DOWN' || foe.grounded ||
      foe.vy>=0 || foe.lastTouchLineId!==self.lineId || foe.wayOfSword?.state===-2 ||
      foe.knockdown?.activated || self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
      gap<85 || gap>255 || dy<265 || dy>355 || Math.abs(foe.z-self.z)>15 ||
      Math.abs(floor.start[1]-floor.end[1])>5 || Math.abs(floor.start[2]-floor.end[2])>15 ||
      !contains(floor,foe.x+dir*230)) return false;
  return map.lines.some(line=>{
    if (!normalFloor(line) || Math.abs(line.start[1]-line.end[1])>5) return false;
    const [x,y,z]=dir>0?line.start:line.end;
    const distance=(x-foe.x)*dir;
    return distance>=42 && distance<=85 && Math.abs(z-self.z)<=15 &&
      y-self.y>=225 && y-self.y<=260 && foe.y-y>=25;
  });
}

// A straight jump slash pushes the mirror onto the narrow upper shelf.
// Cross on the ground and cut back toward the longer lower runway.
function reverseRise(self,foe,floor,map,dx,dy) {
  const dir=-self.facing,gap=dx*dir;
  if (foe.professionId!=='GM' || foe.state!=='RSI_JUMP_UP' || foe.grounded ||
      foe.facing!==dir || foe.vx*dir<=0 || foe.vy<=0 || foe.lastTouchLineId!==self.lineId ||
      self.buffControls?.attackBlock || self.buffControls?.jumpBlock || !self.awakening?.remaining ||
      foe.knockdown?.activated || foe.hitStop || foe.wayOfSword?.state===-2 ||
      gap<102 || gap>150 || dy<260 || dy>315 || Math.abs(foe.z-self.z)>20 ||
      Math.abs(floor.start[1]-floor.end[1])>8) return false;
  const support=(d,h)=>surfaceBelow(map,foe.x+dir*d,self.y+h,foe.z,20);
  const upper=support(180,320),ramp=joinedFloor(map,floor,-dir);
  const crest=normalFloor(ramp) && joinedFloor(map,ramp,-dir);
  return normalFloor(crest) && support(-500,320)===ramp && support(-875,320)===crest &&
    (ramp.start[1]-ramp.end[1])*dir>0 && Math.abs(crest.start[1]-crest.end[1])<8 &&
    normalFloor(upper) && Math.abs(upper.start[1]-self.y-240)<10 &&
    Math.abs(upper.start[1]-upper.end[1])<8 && support(320,320)===upper &&
    [-gap,-230,0,90].every(d=>support(d,380)===floor);
}

// Cross a descending target near the foot of a slope. The first impact
// sends them back over the flat floor while GM lands on the rising lane.
function turnLane(self,foe,floor,map,dx,dy) {
  const side=-self.facing,gap=dx*side;
  if (foe.professionId!=='LK' || foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.hitStop ||
      foe.lastTouchLineId!==self.lineId || foe.facing!==side || foe.vx*side<=0 || foe.vy>=0 ||
      foe.wayOfSword?.state===-2 || foe.knockdown?.activated || self.buffControls?.attackBlock ||
      self.buffControls?.jumpBlock || gap<20 || gap>45 || dy<280 || dy>330 || gap>40 && dy<300 ||
      Math.abs(foe.z-self.z)>15 || Math.abs(floor.start[1]-floor.end[1])>5 ||
      Math.abs(floor.start[2]-floor.end[2])>12 || !contains(floor,foe.x)) return null;
  const rise=joinedFloor(map,floor,side);
  const edge=(side>0?floor.end:floor.start)[0];
  if (!rise || (edge-foe.x)*side>55 || (rise.end[1]-rise.start[1])*side<=0 ||
      Math.abs(rise.end[1]-rise.start[1])>.35*(rise.end[0]-rise.start[0]) ||
      Math.abs(rise.end[2]-rise.start[2])>12 || !contains(rise,foe.x+side*140)) return null;
  const below=x=>surfaceBelow(map,x,self.y+385,self.z,20);
  return [self.x,foe.x,foe.x-side*240].every(x=>below(x)===floor) &&
    below(foe.x+side*85)===rise ? rise : null;
}

// A falling Raven can be stopped just behind GM. Turn on the ground
// before jumping: an air turn carries her past him before X connects.
// Reserve a clear landing for both the spike and the first standing Z.
function overheadLane(self,foe,floor,map,dx,dy) {
  const side=-self.facing,gap=dx*side;
  if (foe.professionId!=='RF' || foe.grounded || foe.state!=='RSI_JUMP_DOWN' ||
      foe.facing!==side || foe.vy>=0 || foe.hitStop || foe.knockdown?.activated ||
      foe.lastTouchLineId!==self.lineId || !(self.awakening?.remaining>0) ||
      self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
      gap<20 || gap>85 || dy<285 || dy>360 || Math.abs(foe.z-self.z)>15) return false;
  const next=joinedFloor(map,floor,side);
  return [self.x-side*35,self.x,foe.x,foe.x+side*90,foe.x+side*190].every(x=>{
    const under=surfaceBelow(map,x,self.y+395,self.z,20);
    return (under===floor || next && under===next) &&
      Math.max(Math.abs(under.start[1]-self.y),Math.abs(under.end[1]-self.y))<=10;
  });
}

function crossPickup(plan,self,foe,frame,previous,dx,dy) {
  const age=frame-plan.start,side=plan.toward==='RIGHT'?1:-1,past=-dx*side;
  if (self.buffControls?.attackBlock || age>48 || plan.last!=null && frame!==plan.last+1) return null;
  plan.last=frame;
  if (!age) return ['UP'];
  if (!self.grounded) {
    if (self.state===spike) return ['DOWN'];
    if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || plan.connected || age>12) return null;
    if (self.facing!==side) return [plan.toward];
    if (past<0 || dy>145) return [];
    return dy>=55 && past<=90 && !self.canNotAttackTime && !previous.includes('X') ? ['DOWN','X'] : null;
  }
  if (!plan.connected || self.lineId!==plan.turn.lineId && self.lineId!==plan.source ||
      past<25 || past>180 || dy<100 || foe.grounded) return null;
  // Turn only once the falling target will be low enough for both Z hits.
  if (foe.vy>=0 || dy>235 || self.canNotAttackTime) return [];
  return [side>0?'LEFT':'RIGHT','Z'];
}

function dashLane(self,foe,floor,map,dx,dy) {
  const gap=Math.abs(dx);
  if (gap<115 || gap>245 || Math.abs(foe.z-self.z)>25 || Math.abs(floor.start[2]-floor.end[2])>25) return false;
  if (foe.grounded) return foe.state==='RSI_DASH' && self.facing*dx<0 && foe.vx*dx>0 &&
    self.lineId===foe.lineId && gap>=180 && Math.abs(dy)<=8;
  // An ascending mirror just above the same floor is low enough for
  // dash jump Z. Leave room for the two standing hits after landing.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_UP') {
    const sign=Math.sign(dx);
    return self.facing===sign && foe.vx*sign<0 && foe.vy>0 &&
      foe.lastTouchLineId===self.lineId && dy>=0 && dy<=65 && gap>=145 && gap<=190 &&
      Math.abs(floor.start[1]-floor.end[1])<=8 && contains(floor,foe.x) && contains(floor,foe.x+sign*250);
  }
  if (foe.professionId!=='RF' || foe.vy<=0) return false;
  if (foe.state==='RSI_JUMP_UP') return foe.lastTouchLineId===self.lineId && dy>=0 && dy<=100 &&
    gap>=165 && contains(floor,foe.x);
  // Meet a dash jump just beyond the lip and land directly underneath.
  if (foe.state!=='RSI_DASH_JUMP' || foe.vx*dx<=0 || dy< -38 || dy> -5 || gap>180) return false;
  const lower=floorAt(map,foe.lastTouchLineId);
  const end=dx>0?floor.end[0]:floor.start[0];
  return normalFloor(lower) && Math.abs(end-self.x)<=60 && (foe.x-end)*Math.sign(dx)>0 &&
    contains(lower,foe.x) && contains(lower,end) && Math.abs(lower.end[1]-lower.start[1])<=8 &&
    Math.abs(lower.start[2]-self.z)<25 && Math.abs(lower.end[2]-self.z)<25 &&
    self.y-lower.start[1]>=200 && self.y-lower.start[1]<=260;
}

// A guard armed during hitstun can still repel the next strike. Hop back
// until the defender commits. From a lower corner, a short dash jump can
// draw the defender over us before the second jump reaches a higher deck.
function leaveGuard(plan,self,foe,map,age,previous) {
  const floor=floorAt(map,plan.source);
  if (!normalFloor(floor) || self.buffControls?.jumpBlock || self.buffControls?.dashBlock) return null;
  const dx=foe.x-self.x,sign=Math.sign(dx);
  const key=dir=>dir>0?'RIGHT':'LEFT';
  const readyToJump=self.canNotJumpTime<=0 && !previous.includes('UP');
  if (self.lastTouchLineId!==plan.source) {
    if (!plan.cross || self.y<=floor.start[1]+180) return null;
    // Carry through the first shelf. Turn toward the next stair when
    // there is no longer a supported landing in the current direction.
    const supported=dir=>map.lines.some(l=>normalFloor(l) && contains(l,self.x+dir*170) &&
      Math.abs(self.y-l.start[1])<520 && Math.abs(l.start[2]-self.z)<25);
    if (!supported(plan.cross)) {
      if (!supported(-plan.cross)) return null;
      plan.cross=-plan.cross;
    }
    const k=key(plan.cross);
    if (self.grounded && readyToJump && (self.state==='RSI_DASH' ||
        (self.state==='RSI_WALK' && previous.includes(k)))) return [k,'UP'];
    return [k];
  }
  if (plan.cross) {
    const k=key(plan.cross);
    if (self.state==='RSI_DASH_JUMP') {
      plan.air=true;
      return !plan.rebound && (self.y-floor.start[1]>160 || self.vy<0) ? [k,'DOWN'] : [k];
    }
    if (!self.grounded || age-plan.launch>38) return null;
    if (plan.air) plan.rebound=true;
    if (self.state==='RSI_DASH' && readyToJump) return [k,'UP'];
    return previous.includes(k)?[]:[k];
  }
  if (!sign) return null;
  if (!contains(floor,self.x-sign*45)) {
    const target=self.x+sign*720;
    if (self.grounded && Math.abs(dx)>430 && foe.y-self.y>180 && foe.vx*sign<0 &&
        Math.abs(foe.z-self.z)<25 && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
        map.lines.some(l=>normalFloor(l) && contains(l,target) && contains(l,self.x+sign*980) &&
          l.start[1]-self.y>200 && l.start[1]-self.y<=250 && Math.abs(l.start[2]-self.z)<20)) {
      plan.cross=sign;
      plan.launch=age;
      return [key(sign)];
    }
    return self.grounded && readyToJump?['UP']:['DOWN'];
  }
  const away=key(-sign);
  if (self.state==='RSI_WALK' && self.facing===-sign && readyToJump) return [away,'UP'];
  return [away];
}

// Use a low dash slash only during a stop that GM still owns. The first
// impact replaces the stop, so resume pressure from the observed reaction.
// A low dash slash under the second floor knocks Raven up onto it
// while GM lands below. Clear that floor before swinging so the tip
// pushes him down and the ordinary drop pickup can follow the hit.
export function createGmHighPass() {
  let pass;
  function reset(){pass=null;return null;}
  function keys(self,foe,map,tick,previous,wanted) {
    const side=self.facing,go=side>0?'RIGHT':'LEFT';
    if (!['RF','GM'].includes(foe.professionId) || !map?.lines || foe.grounded ||
        foe.state!=='RSI_DASH_JUMP' || foe.skillId!=null || foe.invincible ||
        foe.superArmor || foe.forceInvincible || foe.hitStop || !(foe.worldStop>0) ||
        foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
        !(self.awakening?.remaining>0) || self.skillId!=null || self.inputLock || self.hitStop ||
        self.worldStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.hp<=0 || foe.hp<=0 || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        self.canNotAttackTime>0 || Math.abs(foe.z-self.z)>15) return reset();
    const gap=(foe.x-self.x)*side,dy=foe.y-self.y;
    // A moving jump crosses under the retreating mirror. Release
    // forward before jumping and slash as the target comes into reach.
    if (foe.professionId==='GM') {
      if (foe.facing!==side || foe.vx*side<950 || foe.vy>=0 || foe.knockdown?.activated ||
          foe.manaBreak?.active || gap<30 || gap>95 ||
          Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)<.2) return reset();
      if (!pass) {
        if (!self.grounded || self.state!=='RSI_WALK' || self.canNotJumpTime ||
            self.lineId==null || foe.lastTouchLineId!==self.lineId || dy<330 || dy>380 ||
            !previous.includes(go) || !wanted.includes(go) || !wanted.includes('UP')) return null;
        const floor=floorAt(map,self.lineId);
        if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
            ![self.x,foe.x,foe.x+side*250].every(x=>surfaceBelow(map,x,self.y+435,self.z,20)===floor))
          return null;
        pass={turn:true,side,target:foe.id,source:self.lineId,start:tick,tick};
        return [];
      }
      if (!pass.turn || tick!==pass.tick+1 || tick-pass.start>12 || side!==pass.side ||
          foe.id!==pass.target || self.lastTouchLineId!==pass.source) return reset();
      pass.tick=tick;
      if (tick===pass.start+1 && self.grounded && ready.has(self.state) && !self.canNotJumpTime) return ['UP'];
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0) return reset();
      if (dy>220) return [];
      reset();
      return dy>=155 && !previous.includes('Z') ? ['DOWN','Z'] : null;
    }
    if (!pass) {
      if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null ||
          foe.lastTouchLineId!==self.lineId || self.canNotJumpTime>0 || previous.includes('UP') ||
          !previous.includes(go) || wanted.length!==1 || wanted[0]!==go ||
          gap<260 || gap>286 || dy<155 || dy>185 || self.vx*side<760 || foe.vx*side> -1100 ||
          foe.vy> -1750 || foe.worldStop<.32) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const above=surfaceBelow(map,foe.x,self.y+280,self.z,20);
      if (!normalFloor(floor) || !normalFloor(above) || Math.abs(above.start[1]-self.y-240)>6 ||
          [above,floor].some(l=>Math.abs(l.end[1]-l.start[1])>5 || Math.abs(l.end[2]-l.start[2])>12) ||
          ![-120,0,165].every(d=>surfaceBelow(map,foe.x+d*side,self.y+275,self.z,20)===above &&
            surfaceBelow(map,foe.x+d*side,self.y+35,self.z,20)===floor)) return null;
      pass={side,map,floor,above,target:foe.id,tick,start:tick};
      return [go,'UP'];
    }
    if (tick!==pass.tick+1 || tick-pass.start>22 || side!==pass.side || map!==pass.map || foe.id!==pass.target ||
        foe.lastTouchLineId!==pass.floor.lineId || gap<45 || gap>300 || self.grounded) return reset();
    pass.tick=tick;
    if (pass.slash) {
      if (self.state!=='RSI_DASH_JUMP_COMBO_Z' || self.lastTouchLineId!==pass.above.lineId ||
          self.vy<=0) return reset();
      return ['DOWN',go];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vy<950 || foe.worldStop<.15 ||
        ![pass.above.lineId,pass.floor.lineId].includes(self.lastTouchLineId)) return reset();
    if (self.y<pass.above.start[1]+15) return [go];
    if (gap>95 || dy< -120 || dy> -80 || previous.includes('Z')) return reset();
    pass.slash=true;
    return [go,'Z'];
  }
  return {keys,reset};
}

export function createGmFrozenPickup() {
  let plan;
  const reset=()=>{plan=null;return null;};
  function keys(self,foe,events,map,frame,previous,exchange) {
    if (exchange && (!exchange.paid || exchange.protected || exchange.cautious || exchange.groundFire) ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown) return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const left=stop?.sourceId===self.id ? Math.min(stop.remaining,foe.worldStop) : 0;
    const dx=foe.x-self.x,dy=foe.y-self.y;
    if (!plan) {
      if (!(left>=.45) || !self.grounded || !ready.has(self.state) || self.hitStop>0 ||
          self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.buffControls?.dashBlock ||
          previous.length || self.lineId==null) return null;
      const floor=floorAt(map,self.lineId);
      if (!normalFloor(floor)) return null;
      // A low jump away at the edge is still in standing Z range.
      // Let ZZ carry the pickup onto the lower deck instead of
      // charging through the target and giving up the first landing.
      const dir=self.facing,gap=dx*dir;
      if (foe.professionId==='LK' && !foe.grounded && foe.state==='RSI_JUMP_UP' &&
          foe.facing===dir && foe.vx*dir>0 && foe.vy>0 && !foe.hitStop && foe.wayOfSword?.state!==-2 &&
          !foe.knockdown?.activated && !self.buffControls?.attackBlock && self.awakening?.remaining>0 &&
          dy>=10 && dy<=60 && gap>=110 && gap<=165 && Math.abs(foe.z-self.z)<=15 &&
          Math.abs(floor.start[1]-floor.end[1])<=5 && floor[dir>0?'nextLine':'beforeLine']===-1) {
        const lip=(dir>0?floor.end:floor.start)[0],room=(lip-foe.x)*dir;
        if (room>=-15 && room<=45) {
          const below=d=>surfaceBelow(map,lip+dir*d,self.y,self.z,25);
          const lower=below(0);
          if (normalFloor(lower) && Math.abs(lower.start[1]-lower.end[1])<=5 &&
              self.y-lower.start[1]>=225 && self.y-lower.start[1]<=265 &&
              (foe.lastTouchLineId===floor.lineId || foe.lastTouchLineId===lower.lineId) &&
              below(120)===lower && below(280)===lower) return ['Z'];
        }
      }
      // Crossing above a live Nasod Core lets the return slash reach
      // Raven's back. Validate both the runway and the low ceiling.
      const flank=foe.professionId==='RF' && foe.state==='RSI_JUMP_LANDING' && foe.grounded &&
        foe.lineId===self.lineId && foe.facing===-dir && foe.awakening?.remaining>1 &&
        foe.core?.level>0 && foe.core.phase==='idle' && !foe.core.parrying &&
        self.awakening?.remaining>0 && left>=.5 && !self.buffControls?.jumpBlock &&
        !self.buffControls?.attackBlock && !foe.knockdown?.activated &&
        gap>=115 && gap<=195 && Math.abs(dy)<8 && Math.abs(foe.z-self.z)<20 &&
        Math.abs(floor.start[1]-floor.end[1])<8 && Math.abs(floor.start[2]-floor.end[2])<20 &&
        [self.x,foe.x,foe.x+dir*120].every(x=>contains(floor,x) &&
          surfaceBelow(map,x,self.y+380,self.z,20)===floor);
      const shelf=shelfAhead(self,foe,floor,map,dx,dy);
      const drop=dropLane(self,foe,floor,map,dx,dy);
      const turn=left>=.5 && turnLane(self,foe,floor,map,dx,dy);
      const rise=left>=.5 && reverseRise(self,foe,floor,map,dx,dy);
      const overhead=overheadLane(self,foe,floor,map,dx,dy);
      if (!rise && !flank && !shelf && !drop && !turn && !overhead && !dashLane(self,foe,floor,map,dx,dy)) return null;
      plan={mirror:foe.professionId==='GM' && foe.state==='RSI_JUMP_UP',foe:foe.id,start:frame,source:self.lineId,target:foe.stateSerial,drop,shelf,
        rise,flank,turn,overhead,toward:dx>0?'RIGHT':'LEFT',attack:flank || shelf?'RSI_JUMP_COMBO_Z':drop || turn || overhead?spike:slash};
    }
    const age=frame-plan.start;
    if (frame<plan.start || age>(plan.retreat?650:76) || plan.foe!==foe.id || self.state.startsWith('RSI_DAMAGE_')) return reset();
    const hit=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.origin?.kind==='character' && e.origin.state===plan.attack && e.origin.id===`state-${self.stateSerial}`);
    if (hit) {
      if (!hit.amount || hit.guarded || hit.countered) return reset();
      plan.connected=true;
    }
    if (!plan.connected && (!(left>.12) || foe.stateSerial!==plan.target)) return reset();
    if (plan.mirror && plan.connected && !self.superArmor && foe.buffs?.some(b=>b.templateId===238)) {
      plan.retreat=true;
      return leaveGuard(plan,self,foe,map,age,previous) ?? reset();
    }
    if (plan.retreat) return reset();
    if (plan.connected && !/^RSI_DAMAGE_(?:AIR_(?:SMALL|FLY)|SMALL|BIG)/.test(foe.state)) return reset();
    if (plan.overhead && !plan.landed) {
      if (self.buffControls?.attackBlock || self.lastTouchLineId!==plan.source ||
          age>42 || plan.last!=null && frame!==plan.last+1) return reset();
      plan.last=frame;
      if (!age) return [plan.toward];
      if (dx*self.facing<=0 || Math.abs(dx)>180) return reset();
      if (self.state===spike && !self.grounded) return ['DOWN'];
      if (plan.connected) {
        if (!self.grounded || self.lineId!==plan.source ||
            self.state!=='RSI_JUMP_LANDING' && !ready.has(self.state) ||
            foe.grounded || dy<=0 || dy>375) return reset();
        // Landing can precede Raven's descent by several frames.
        // Aim for his height when Z becomes active, then confirm ZZ.
        const startup=7/60;
        if (self.canNotAttackTime || foe.vy>=0 || dy+foe.vy*startup-2000*startup*startup>180) return [];
        plan.landed=true;
        return ['Z'];
      }
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===2 && self.grounded && ready.has(self.state) && !self.canNotJumpTime &&
          !self.buffControls?.jumpBlock) return ['UP'];
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || left<.2 || self.canNotAttackTime) return reset();
      if (dy>155) return [];
      return dy>=115 && !previous.includes('X')?['DOWN','X']:reset();
    }
    if (plan.rise) {
      if (self.buffControls?.attackBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
          self.canNotAttackTime>0 || age>26 || foe.lastTouchLineId!==plan.source ||
          self.lastTouchLineId!==plan.source || plan.last!=null && plan.last!==frame-1) return reset();
      plan.last=frame;
      const toward=plan.toward,dir=toward==='RIGHT'?1:-1,back=dir>0?'LEFT':'RIGHT';
      if (self.grounded) {
        if (self.lineId!==plan.source || self.canNotJumpTime) return reset();
        if (ready.has(self.state) && age<3) return [toward];
        if (self.state==='RSI_WALK' && age===1) return [];
        if (self.state!=='RSI_DASH' || self.facing!==dir || left<.2) return reset();
        return -dir*dx>=24?[back,'UP']:[toward];
      }
      if (self.state==='RSI_DASH_JUMP') return [back];
      if (self.state!=='RSI_JUMP_UP' || dx*dir>=0) return reset();
      if (dy>165) return [back];
      reset();
      return self.facing===-dir && Math.abs(dx)<=105?['DOWN','Z']:null;
    }
    if (plan.turn) {
      const input=crossPickup(plan,self,foe,frame,previous,dx,dy);
      if (!input || input.includes('Z')) reset();
      return input;
    }
    if (plan.flank) {
      const dir=plan.toward==='RIGHT'?1:-1,back=dir>0?'LEFT':'RIGHT',past=-dx*dir;
      if (!foe.grounded || foe.lineId!==plan.source || self.buffControls?.attackBlock ||
          age>40 || plan.last!=null && plan.last!==frame-1) return reset();
      plan.last=frame;
      if (self.grounded && !plan.connected) {
        if (self.lineId!==plan.source || self.facing!==dir || self.canNotJumpTime ||
            self.buffControls?.jumpBlock || age>4) return reset();
        if (ready.has(self.state)) return [plan.toward];
        if (self.state==='RSI_WALK') return [];
        if (self.state==='RSI_DASH') return [plan.toward,'UP'];
        return reset();
      }
      if (self.state===plan.attack) return ['DOWN'];
      if (plan.connected) {
        const jab=self.state==='RSI_JUMP_LANDING' && self.lineId===plan.source &&
          self.facing===-dir && past>0 && past<165 && !self.canNotAttackTime;
        reset();
        return jab ? ['Z'] : null;
      }
      if (self.state==='RSI_DASH_JUMP' && self.facing===dir && self.vy>0)
        return past<35?[plan.toward]:[back,'DOWN'];
      if (self.state==='RSI_JUMP_UP' && self.facing===dir && past>0) return [back,'DOWN'];
      if (self.state==='RSI_JUMP_DOWN' && self.facing===-dir && past>=35 && past<=115 &&
          self.vy<0 && dy>=-295 && !self.canNotAttackTime) return [back,'Z'];
      return reset();
    }
    if (plan.shelf) {
      if (self.buffControls?.attackBlock || !plan.connected && self.buffControls?.jumpBlock ||
          (self.facing>0?'RIGHT':'LEFT')!==plan.toward) return reset();
      if (self.grounded && !plan.connected) {
        if (self.lineId!==plan.source || dx*self.facing<=0 || age>15) return reset();
        if (dx*self.facing>165) return [plan.toward];
        if (self.state==='RSI_WALK') return [];
        if (ready.has(self.state)) return ['UP'];
        return reset();
      }
      if (!plan.connected && self.state==='RSI_JUMP_UP' && previous.includes('UP')) return ['DOWN','Z'];
      if (self.state===plan.attack && !self.grounded) return dx*self.facing>120?['DOWN',plan.toward]:['DOWN'];
      if (!plan.connected || !self.grounded || self.lineId!==plan.source || foe.grounded ||
          foe.state!=='RSI_DAMAGE_AIR_SMALL' || dx*self.facing<0 || dx*self.facing>170) return reset();
      // Time the jab for the descent. Pressing it on landing can whiff
      // under the target and jumping again can lift him onto the shelf.
      const startup=6/60;
      if (dy+foe.vy*startup-2000*startup*startup>90) return [];
      reset();
      return ['Z'];
    }
    if (plan.watch) {
      // Hold off buffering ZZZ for the first samples of the guard.
      const contact=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.state===self.state && e.amount>0 && !e.guarded && !e.countered);
      if (contact && self.state==='RSI_COMBO_Z') return ['Z'];
      if (contact && self.state==='ESI_COMBO_ZZ') plan.wait=frame+2;
      return frame<=plan.wait?[]:null;
    }
    // On a descent the target may still be above the new floor when
    // standing Z connects. Confirm that hit before pressing for ZZ.
    if (plan.landed) {
      if (foe.grounded || !self.grounded || self.state!=='RSI_COMBO_Z' || self.facing*dx<=0) return reset();
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.origin?.state===self.state && e.origin.id===`state-${self.stateSerial}` &&
          e.amount>0 && !e.guarded && !e.countered)) plan.jab=true;
      return plan.jab && !previous.includes('Z')?['Z']:[];
    }
    if (plan.drop) {
      if (age===0) return ['DOWN'];
      if (age===1 && self.state==='RSI_JUMP_DOWN' && !self.grounded) return ['DOWN','X'];
      if (self.state===spike) return [];
    } else {
      if (age===0 || age===2 && ready.has(self.state)) return [plan.toward];
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===3 && self.state==='RSI_DASH') return [plan.toward,'UP'];
      if (age===4 && self.state==='RSI_DASH_JUMP' && !self.grounded) return ['DOWN','Z'];
      if (self.state===slash) return !self.grounded?['DOWN']:age>=7?[plan.toward]:[];
    }
    const landing=plan.drop?'RSI_JUMP_LANDING':'RSI_DASH_JUMP_LANDING';
    if (plan.connected && self.grounded && self.state===landing && !previous.includes('Z') &&
        self.facing*dx>0 && Math.abs(dx)<=175 && Math.abs(dy)<=310 && self.canNotAttackTime<=0) {
      if (!plan.drop && !foe.grounded) plan.landed=true;
      else if (plan.mirror) plan.watch=true;
      else reset();
      return ['Z'];
    }
    return reset();
  }
  return {keys,reset};
}
