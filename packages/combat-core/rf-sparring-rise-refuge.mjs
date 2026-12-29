import {breakCounterThreat} from './sparring-break-standup.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const down=actor=>/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(actor.state);
const plane=(l,z)=>normalFloor(l) && l.end[0]>l.start[0] && Math.abs(l.start[1]-l.end[1])<6 &&
  Math.max(Math.abs(l.start[2]-z),Math.abs(l.end[2]-z))<20;

// A high shelf starts before the ramp. The near jump needs room for
// one return arc on top. A longer approach also needs space to brake.
function highShelf(self,foe,map,dir) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.vx!==0 || self.canNotJumpTime>0 ||
      self.lineId==null || self.lineId!==foe.lineId || !down(foe) || !foe.awakening?.orbs ||
      foe.awakening.remaining>0 || foe.animationTime>.45 || Math.abs(foe.z-self.z)>25 ||
      Math.abs(self.x-foe.x)<275 || Math.abs(self.x-foe.x)>600) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!plane(floor,self.z)) return null;
  const ramp=joinedFloor(map,floor,dir);
  if (!ramp) return null;
  const front=dir>0?'end':'start',back=dir>0?'start':'end';
  const edge=floor[front][0],rise=ramp[front][1]-self.y;
  if (rise<50 || rise>140 || Math.abs(ramp[front][2]-self.z)>25 ||
      Math.abs(ramp[front][0]-edge)<rise*2) return null;
  const shelf=surfaceBelow(map,edge,self.y+380,self.z,20);
  if (!plane(shelf,self.z) || shelf.start[1]-self.y<315 || shelf.start[1]-self.y>345) return null;
  const lip=shelf[back][0],length=(shelf[front][0]-lip)*dir;
  const reach=(lip-self.x)*dir;
  if (reach<75 || reach>525 || length<435 || (edge-lip)*dir<90 ||
      (ramp[front][0]-shelf[front][0])*dir< -1) return null;
  // Reject a second landing, spring or pit inside either jump.
  const far=lip+dir*410;
  for(const l of map.lines) {
    if (l===shelf || l===floor || l===ramp) continue;
    if (Math.min(l.start[0],l.end[0])<=Math.max(far,self.x) &&
        Math.max(l.start[0],l.end[0])>=Math.min(far,self.x) &&
        Math.min(l.start[1],l.end[1])<=shelf.start[1]+385 && Math.max(l.start[1],l.end[1])>=self.y &&
        Math.min(l.start[2],l.end[2])<=self.z+25 && Math.max(l.start[2],l.end[2])>=self.z-25) return null;
  }
  return {floor,shelf,dir,lip,length,fast:reach>=365};
}

function onShelf(r,self,foe,previous) {
  const pos=(self.x-r.lip)*r.dir,back=key(-r.dir);
  if (self.grounded) {
    if (self.lineId!==r.shelf.lineId || r.hop!=null || pos<25 || pos>r.length-25) return null;
    if (['RSI_DASH','RSI_DASH_END'].includes(self.state)) return [back];
    if (!['RSI_WAIT','RSI_WALK','RSI_JUMP_LANDING'].includes(self.state)) return null;
    if (pos<185) return [key(r.dir)];
    if (pos>215) return [back];
    if (!down(foe)) return null;
    // Leave the first landing free of a dash input. With the wake-up
    // about to begin, show a second jump and turn during the descent.
    if (self.state!=='RSI_WAIT' || foe.animationTime<1.15) return [];
    if (self.canNotJumpTime>0 || previous.includes('UP') || Math.abs(self.x-foe.x)<650) return null;
    r.hop=self.x;
    return ['UP'];
  }
  if (r.hop==null || self.lastTouchLineId!==r.shelf.lineId ||
      !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return null;
  const travel=(self.x-r.hop)*r.dir;
  if (self.vy>0) return travel<68 ? [key(r.dir)] : [];
  return self.vy< -220 && travel>60 ? [back] : [];
}

function advance(r,self,foe,previous) {
  const out=key(r.dir),toLip=(r.lip-self.x)*r.dir;
  if (self.grounded) {
    if (self.lineId!==r.floor.lineId || !down(foe) || self.canNotJumpTime>0 ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) || r.jump) return null;
    if (self.state==='RSI_DASH' && self.facing===r.dir && self.vx*r.dir>350) {
      if (toLip<235) return null;
      r.dives=Math.max(0,Math.round((toLip-185)/127));
      r.jump=true;
      return [out,'UP'];
    }
    if (self.state==='RSI_WALK' && self.facing===r.dir && previous.includes(out)) {
      if (r.fast) return [];
      if (toLip<=155) {
        r.jump=true;
        return [out,'UP'];
      }
    }
    return [out];
  }
  if (!r.jump || self.facing!==r.dir ||
      ![r.floor.lineId,r.shelf.lineId].includes(self.lastTouchLineId)) return null;
  if (self.state==='RSI_DASH_JUMP') {
    // Buffer Up on the first descending sample, before touching down.
    if (self.downForce && self.vy<0) return [out,'UP'];
    if (r.dives>0 && self.vy>0 && self.y-r.floor.start[1]>65 && toLip>200 && !previous.includes('DOWN')) {
      r.dives--;
      return [out,'DOWN'];
    }
  } else if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return null;
  return [out];
}

// A single wall shelf still leaves Raven in reach of a rising blade during
// the Awakening stop. Cross above the roll to the second overlapping deck.
function overRoll(self,foe,map) {
  const dx=foe.x-self.x, gap=Math.abs(dx), dir=Math.sign(dx);
  if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || self.downForce ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || self.y-foe.y<220 || self.y-foe.y>260 ||
      gap<315 || gap>570 || self.facing===dir) return null;
  const near=dir>0?'start':'end', far=dir>0?'end':'start';
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===foe.lineId);
  const top=surfaceBelow(map,self.x+dir*540,self.y+355,self.z,25);
  if (!plane(floor,self.z) || !plane(lower,self.z) || !plane(top,self.z) ||
      top[near][1]-self.y<220 || top[near][1]-self.y>260 ||
      (self.x-floor[near][0])*dir>95 || (top[far][0]-top[near][0])*dir<435 ||
      Math.abs(top[near][0]-lower[near][0])>65) return null;
  const reach=(top[near][0]-self.x)*dir;
  if (reach<335 || reach>425 || (floor[far][0]-top[near][0])*dir<0) return null;
  return {over:true,floor,lower,top,dir,lip:top[near][0]};
}

function crossRoll(run,self,foe,tick) {
  const age=tick-run.start, aim=key(run.dir);
  if (tick!==run.last+1 || age>64 || foe.lineId!==run.lower.lineId) return null;
  run.last=tick;
  if (age<4) {
    if (!self.grounded || self.lineId!==run.floor.lineId || self.canNotJumpTime>0) return null;
    if (age===3) return self.state==='RSI_DASH' ? [aim,'UP'] : null;
    return age===1 ? [] : [aim];
  }
  if (self.grounded) return self.lineId===run.top.lineId && self.state==='RSI_DASH_JUMP_LANDING' ? [] : null;
  if (self.state!=='RSI_DASH_JUMP') return null;
  // Release just inside the lip. Landing friction brings the runner to rest
  // near the middle of the deck before the defender can activate Awakening.
  return (self.x-run.lip)*run.dir<35 ? [aim] : [];
}

// A knight waking two levels above a short platform can drop straight
// into a jab. Cross under him during stand-up, while there is still
// room to accelerate along the lower floor. Hand the last part of the
// descent to the ordinary armor response so it can time the next hop.
function lowerRun(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.downForce || self.vx!==0 ||
      !foe.grounded || !foe.invincible || foe.superArmor ||
      !/^RSI_DAMAGE_STANDUP_(FRONT|BACK)$/.test(foe.state) || foe.animationTime>.20 ||
      !(foe.awakening?.orbs>0 || foe.mp>=foe.manaBreak?.minimumCharge) ||
      foe.y-self.y<440 || foe.y-self.y>510 || Math.abs(foe.z-self.z)>25) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  const above=map.lines.find(l=>l.lineId===foe.lineId);
  if (!dir || !plane(deck,self.z) || !plane(above,self.z) ||
      (dir>0?deck.nextLine:deck.beforeLine)!==-1) return null;
  const lip=(dir>0?deck.end:deck.start)[0],run=(lip-self.x)*dir;
  if (run<80 || run>225 || Math.abs(gap-run)>65 ||
      (self.x-(dir>0?deck.start:deck.end)[0])*dir>240) return null;
  const bottom=clearDropDeck(map,deck,dir,1200);
  if (!plane(bottom,self.z) || self.y-bottom.start[1]<210 || self.y-bottom.start[1]>265) return null;
  return {deck,bottom,dir};
}

function underpass(run,self,foe,tick) {
  const age=tick-run.start,aim=key(run.dir);
  if (tick!==run.last+1 || age>36 || foe.y-self.y<315 ||
      !(foe.invincible || foe.superArmor || foe.forceInvincible>0)) return null;
  run.last=tick;
  if (self.grounded) {
    if (self.lineId!==run.deck.lineId) return null;
    if (age<=2 && ['RSI_WAIT','RSI_WALK'].includes(self.state)) return age===1 ? [] : [aim];
    return self.state==='RSI_DASH' && self.facing===run.dir ? [aim] : null;
  }
  if (self.state!=='RSI_DASH_JUMP' || self.vx*run.dir<=0 || self.vy>0 ||
      self.y-run.bottom.start[1]<=105) return null;
  return [aim];
}

// The end of a flat below a ramp is still inside Mortal Blow's
// approach. Reach the outside step before turning back to the roof.
function outsideSteps(self,foe,map,paid) {
  if (!paid?.paid || paid.groundFire || !paid.protected ||
      self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
      self.canNotJumpTime>0 || self.downForce || Math.abs(self.vx)>5 ||
      !foe.grounded || !down(foe) || !foe.invincible || foe.mp<100 ||
      !foe.loadout?.some(s=>s?.skillId===21034) || foe.cooldowns?.[21034]>1 ||
      !(foe.awakening?.remaining>0) || Math.abs(foe.z-self.z)>20) return null;
  const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (!dir || gap<765 || gap>1030 || foe.y-self.y<85 || foe.y-self.y>175) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!plane(floor,self.z) || joinedFloor(map,floor,-dir)?.lineId!==foe.lineId) return null;
  const outer=dir>0?'end':'start',inner=dir>0?'start':'end';
  const room=(floor[outer][0]-self.x)*dir;
  if (room<50 || room>115) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,20);
  const step=at(260,380),roof=at(-100,620);
  if (!plane(step,self.z) || !plane(roof,self.z) ||
      Math.abs(step.start[1]-self.y-240)>8 || Math.abs(roof.start[1]-step.start[1]-240)>8 ||
      at(150,380)!==step || at(365,380)!==step || at(40,180)!==floor ||
      at(-245,620)!==roof || at(0,620)!==roof || at(-245,385)!==floor ||
      (step[inner][0]-roof[outer][0])*dir>0 ||
      Math.abs(roof[inner][0]-floor[inner][0])>25) return null;
  return {dir,step,roof,map};
}

function followSteps(r,self,previous) {
  const back=key(-r.dir);
  if (self.grounded) {
    if (self.lineId!==r.step.lineId || r.returning ||
        (self.x-r.step[r.dir>0?'start':'end'][0])*r.dir<55) return null;
    if (self.state==='RSI_WALK' && self.facing===-r.dir &&
        self.canNotJumpTime<=0 && !previous.includes('UP')) {
      r.returning=true;
      return [back,'UP'];
    }
    if (['RSI_WAIT','RSI_WALK','RSI_JUMP_LANDING'].includes(self.state)) return [back];
    return null;
  }
  if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return null;
  if (r.returning) {
    if ((r.roof[r.dir>0?'end':'start'][0]-self.x)*r.dir>65) return null;
    return [back];
  }
  if (self.vy<0 && self.y-r.step.start[1]<=90) r.turn=true;
  return [r.turn?back:key(r.dir)];
}

// After an aerial knockdown across a step, both fighters can land on
// different decks. The defender can cover the drop with a skill or Awakening.
// Use the clear lower runway during wakeup, then take a supported shelf.
function splitLanding(self,foe,map) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.downForce || self.vx!==0 ||
      !foe.grounded || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || !foe.invincible ||
      foe.y-self.y<200 || foe.y-self.y>285 || Math.abs(foe.z-self.z)>25 ||
      !['skill','awakening'].includes(breakCounterThreat(foe))) return null;
  const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (!dir || gap>220 || self.facing!==dir) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const above=map.lines.find(l=>l.lineId===foe.lineId);
  const near=dir>0?'start':'end',far=dir>0?'end':'start';
  if (!plane(floor,self.z) || !plane(above,self.z) ||
      Math.abs(floor[near][0]-above[far][0])>65 ||
      (floor[far][0]-self.x)*dir<700) return null;
  // Keep a normal landing below the near lip in case the climb falls short.
  const top=surfaceBelow(map,self.x+dir*790,self.y+365,self.z,25);
  if (!plane(top,self.z) || top.start[1]-self.y<300 || (top[far][0]-top[near][0])*dir<410 ||
      (top[near][0]-self.x)*dir<495 || surfaceBelow(map,top[near][0]+dir*75,self.y+100,self.z,25)!==floor ||
      (top[far][0]-foe.x)*dir<1050) return null;
  return {dir,floor,above,top,near,far};
}

function escapeBelow(r,self,foe,tick,previous) {
  const aim=key(r.dir),age=tick-r.start;
  if (self.state.startsWith('RSI_DAMAGE_') || tick!==r.last+1 || age>90 || foe.superArmor || foe.skillId!=null ||
      (self.x-foe.x)*r.dir<0) return null;
  r.last=tick;
  const inside=(self.x-r.top[r.near][0])*r.dir,back=key(-r.dir);
  if (r.hop) {
    // Feint toward the lip, then turn back onto the upper deck.
    if (!['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state) ||
        (r.top[r.far][0]-self.x)*r.dir<160) return null;
    if (inside<25) r.turn=true;
    return [r.turn?aim:back];
  }
  if (r.launched) {
    if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.vx*r.dir>0 ? [aim] : null;
    if (self.lineId!==r.top.lineId || !foe.grounded || foe.lineId!==r.above.lineId) return null;
    if (inside<115) return [aim];
    if (self.state==='RSI_DASH') return [];
    if (self.state==='RSI_DASH_END') return [back];
    if (self.state!=='RSI_WALK' || (self.x-foe.x)*r.dir<850) return null;
    if (self.facing===r.dir) return [back];
    if (self.canNotJumpTime>0 || previous.includes('UP')) return null;
    r.hop=true;
    return [back,'UP'];
  }
  if (!foe.grounded || foe.lineId!==r.above.lineId || !foe.invincible) return null;
  if (!self.grounded || self.lineId!==r.floor.lineId) return null;
  if (self.state!=='RSI_DASH') {
    if (age>2 || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return null;
    return previous.includes(aim)?[]:[aim];
  }
  // RF covers about 375 units before reaching this shelf height.
  const left=-inside;
  if (self.facing!==r.dir) return null;
  if (left>380) return [aim];
  if (left<330 || self.vx*r.dir<740 || self.vx*r.dir>840 || self.canNotJumpTime>0 ||
      previous.includes('UP')) return null;
  r.launched=true;
  return [aim,'UP'];
}

export function createRfRiseRefuge() {
  let route,escape,steps,split;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous,canFeint) {
    if (map?.lines && !canFeint && self.hp>0 && foe.hp>0 && !self.buffControls?.inputBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
        !(self.hitStop>0 || self.worldStop>0 || self.inputLock>0) && self.skillId==null &&
        !self.manaBreak?.active && !self.manaBreak?.pendingDown &&
        !foe.manaBreak?.active && !foe.manaBreak?.pendingDown) {
      if (!split && !previous.length) {
        const path=splitLanding(self,foe,map);
        if (path) split={...path,start:tick,last:tick-1};
      }
      if (split) {
        const command=escapeBelow(split,self,foe,tick,previous);
        if (command) return command;
      }
    }
    split=null;
    if (canFeint && map?.lines && foe.professionId==='RF' && foe.grounded && foe.invincible &&
        !foe.superArmor && !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
        !(self.worldStop>0 || self.inputLock>0 || self.hitStop>0) && self.skillId==null && foe.skillId==null &&
        foe.awakening?.orbs>0 && !(foe.awakening.remaining>0) && Math.abs(self.z-foe.z)<25) {
      if (!route && !previous.length) {
        const path=overRoll(self,foe,map);
        if (path) route={...path,start:tick,last:tick-1};
      }
      if (route?.over) return crossRoll(route,self,foe,tick) ?? reset();
    }
    if (!canFeint || foe.professionId!=='LK' || !foe.invincible || foe.superArmor || !foe.grounded ||
        !map?.lines || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.skillId!=null || foe.skillId!=null ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    const dir=Math.sign(self.x-foe.x);
    if (!route) {
      if (previous.length || self.downForce || !dir) return null;
      const path=highShelf(self,foe,map,dir);
      if (!path) return null;
      route={...path,start:tick,last:tick-1,map};
    }
    if (map!==route.map || route.dir!==dir || tick!==route.last+1 || tick-route.start>140 ||
        !down(foe) && !isStandupRolling(foe) && !['RSI_DASH','RSI_WAIT','RSI_WALK'].includes(foe.state))
      return reset();
    route.last=tick;
    if (self.grounded && self.lineId===route.shelf.lineId) route.arrived=true;
    return (route.arrived ? onShelf(route,self,foe,previous) : advance(route,self,foe,previous)) ?? reset();
  }
  function below(self,foe,map,tick,previous,motion) {
    if (!map?.lines || foe.professionId!=='LK' || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.skillId!=null || foe.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown) {
      escape=null;
      return null;
    }
    if (!escape && !motion.length && !previous.length) {
      const path=lowerRun(self,foe,map);
      if (path) escape={...path,start:tick,last:tick-1};
    }
    if (!escape) return null;
    const command=underpass(escape,self,foe,tick);
    if (!command) escape=null;
    return command;
  }
  function outside(self,foe,map,tick,previous,motion,paid) {
    if (!map?.lines || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 || self.hitStop>0 ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.skillId!=null || foe.skillId!=null ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        motion.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) {
      steps=null;
      return null;
    }
    if (steps && (steps.map!==map || tick!==steps.last+1 || tick-steps.start>85 ||
        (self.x-foe.x)*steps.dir<565)) steps=null;
    if (!steps) {
      if (motion.length || previous.length) return null;
      const path=outsideSteps(self,foe,map,paid);
      if (!path) return null;
      steps={...path,start:tick,last:tick};
      // Direction and Up together start a walk after dash recovery.
      return ['UP'];
    }
    steps.last=tick;
    const command=followSteps(steps,self,previous);
    if (!command) steps=null;
    return command;
  }
  return {keys,below,outside,reset(){split=steps=escape=null;reset();}};
}
