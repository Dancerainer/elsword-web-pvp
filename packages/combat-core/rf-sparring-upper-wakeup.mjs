import {pairedHopKeys,retreatArc} from './sparring-armor-standoff.mjs';
import {lineType} from './map-mechanics.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {WEAPON_CRASH} from './sparring-break-standup.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const movement = new Set(['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING']);
const directionKey = sign => sign>0?'RIGHT':'LEFT';

function flatNormal(line) {
  const enabled = line?.nativeFields?.ENABLE ?? line?.ENABLE;
  return [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line)) &&
    ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) &&
    Math.abs(line.start[1]-line.end[1]) < 16 && Math.abs(line.start[2]-line.end[2]) < 35;
}

function bounds(line) {
  return [Math.min(line.start[0],line.end[0]),Math.max(line.start[0],line.end[0])];
}

function crashReady(foe) {
  return foe.mp >= 30 && !(foe.cooldowns?.[WEAPON_CRASH] > .35) &&
    foe.loadout?.some(slot=>slot?.skillId===WEAPON_CRASH);
}

// A launch onto a connected incline can leave the knight above Raven
// with enough MP to cover a jump toward the wakeup. Drop to the clear
// runway below, then turn back once outside the immediate wakeup range.
function knightDrop(self,foe,map,toward,gap) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId===foe.lineId ||
      gap<230 || gap>440 || foe.y-self.y<25 || foe.y-self.y>165 ||
      foe.mp<100 || self.facing!==toward) return null;
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  const down=floor?.nativeFields?.CAN_DOWN;
  if (!normalFloor(floor) || [false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down)) return null;
  let link=floor;
  const path=new Set();
  while (link && link.lineId!==foe.lineId && !path.has(link)) {
    path.add(link);
    link=joinedFloor(map,link,toward);
  }
  if (link?.lineId!==foe.lineId) return null;
  const end=self.x-toward*(820-gap);
  const lower=map.lines.find(line=>flatNormal(line) &&
    self.y-line.start[1]>=275 && self.y-line.start[1]<=350 &&
    Math.abs(self.z-line.start[2])<25 && Math.abs(self.z-line.end[2])<25 &&
    Math.min(self.x,end)>=line.start[0]+65 && Math.max(self.x,end)<=line.end[0]-65);
  if (!lower) return null;
  // A second, deeper deck can support a turn under the slope if the
  // near deck ends before the opponent's wakeup position.
  const lip=toward>0?lower.end[0]:lower.start[0];
  const beyond=foe.x+toward*500;
  const cross=(lip-self.x)*toward<=180 && (foe.x-lip)*toward>120 &&
    map.lines.some(line=>flatNormal(line) &&
      self.y-line.start[1]>=500 && self.y-line.start[1]<=620 &&
      Math.abs(self.z-line.start[2])<25 && Math.abs(self.z-line.end[2])<25 &&
      Math.min(self.x,beyond)>=line.start[0]+100 && Math.max(self.x,beyond)<=line.end[0]-100);
  return {drop:lower.lineId,cross,from:self.x,toward};
}

// Below the 80 MP Charged Bolt cost and without Awakening, a Raven
// above a short lip has no freeze to cover the end of a mirror roll.
// Climb a supported slope away from the roll, then turn on a low jump.
// A long flat shelf is unsafe here: the other Raven can catch it with 8Z.
function mirrorClimb(self,foe,map,tick) {
  if (self.state!=='RSI_WAIT' || self.stateTime<.28 || !self.grounded || self.canNotJumpTime>0 ||
      self.downForce || !foe.grounded || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || !foe.invincible ||
      self.mp>=80 || self.awakening?.remaining || self.awakening?.orbs ||
      foe.mp>=150 || foe.awakening?.orbs || foe.awakening?.remaining ||
      Math.abs(self.z-foe.z)>25 || self.y-foe.y<290 || self.y-foe.y>330 ||
      Math.abs(self.x-foe.x)<175 || Math.abs(self.x-foe.x)>260) return null;
  const dir=Math.sign(self.x-foe.x), floor=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===foe.lineId);
  const near=dir>0?'start':'end', far=dir>0?'end':'start';
  if (!flatNormal(floor) || !flatNormal(lower) || self.facing===dir ||
      (floor[far][0]-self.x)*dir<230 || (self.x-floor[near][0])*dir>155 ||
      (floor[near][0]-foe.x)*dir<55 || (lower[far][0]-self.x)*dir<280) return null;
  const arc=retreatArc(map,self,dir);
  if (!(arc?.reach>=1900)) return null;
  for (const line of arc.lines) {
    if ((line[near][0]-self.x)*dir>1150 || Math.abs(line[far][2]-self.z)>25 ||
        line[far][1]<self.y-10 || line[far][1]>self.y+305) break;
    if (flatNormal(line) && line[near][1]>=self.y+205 &&
        (line[far][0]-self.x)*dir>=1800)
      return {climb:arc.lines,lower,dir,start:tick,last:tick-1,from:self.x};
  }
  return null;
}

// Stay on the lower footing during a funded roll. The weapons can miss on
// separate floors, yet descending with the fighter makes a new legal opening.
export function createRfUpperWakeup() {
  let episode = null;
  function reset() { episode = null; return null; }

  function keys(self,foe,map,tick,previous,stepKey) {
    if (foe.professionId==='RF' && map?.lines && !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
        !(self.hitStop>0 || self.inputLock>0 || self.worldStop>0) && !foe.superArmor &&
        self.skillId==null && foe.skillId==null && !self.manaBreak?.active && !self.manaBreak?.pendingDown) {
      if (!episode && !previous.length) episode=mirrorClimb(self,foe,map,tick);
      if (episode?.climb) {
        const r=episode, age=tick-r.start;
        const support=self.grounded ? self.lineId : self.lastTouchLineId;
        if (tick!==r.last+1 || age>80 || !foe.grounded || !foe.invincible || foe.lineId!==r.lower.lineId ||
            !r.climb.has(map.lines.find(l=>l.lineId===support))) return reset();
        r.last=tick;
        if (age<6) return pairedHopKeys(r,self,age,previous)??reset();
        const away=directionKey(r.dir);
        if (self.downForce && previous.includes('DOWN')) {
          if ((self.x-r.from)*r.dir>=1300) r.turn=tick;
          return [r.turn ? directionKey(-r.dir) : away,'UP'];
        }
        if (r.turn) return tick-r.turn===1 ? [] : reset();
        if (self.state!=='RSI_DASH_JUMP') return reset();
        // Wait for launch velocity to dip before each new fast fall.
        return self.vy>0 && self.vy<2300 && !self.downForce ? [away,'DOWN'] : [away];
      }
    } else if (episode?.climb) return reset();
    if (foe.professionId==='LK' && map?.lines && foe.grounded && Math.abs(self.z-foe.z)<35 &&
        /^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) && !self.buffControls?.inputBlock &&
        !(self.hitStop>0 || self.inputLock>0 || self.worldStop>0)) {
      const toward=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
      if (episode?.drop!=null) {
        if (episode.cross) {
          const aim=directionKey(episode.toward),away=directionKey(-episode.toward);
          if (tick>episode.until) return reset();
          if (!episode.descending) {
            if (!self.grounded || !movement.has(self.state)) return reset();
            if ((episode.from-self.x)*episode.toward<30) return [away];
            episode.descending=true;
            return [away,'DOWN'];
          }
          if (self.grounded) return reset();
          if (self.state==='RSI_JUMP_DOWN') {
            if (previous.includes('DOWN')) return [away];
            return previous.includes(away)||previous.includes(aim)?[]:[aim];
          }
          if (self.state!=='RSI_DASH_JUMP') return reset();
          if (!episode.lifted) {
            episode.lifted=true;
            return [aim,'UP'];
          }
          if ((self.x-foe.x)*episode.toward>=320) return reset();
          return [aim];
        }
        if (gap>=700 || tick>episode.until || toward!==episode.toward ||
            (self.grounded ? self.lineId!==episode.drop || !movement.has(self.state) : self.state!=='RSI_JUMP_DOWN'))
          return reset();
        return [directionKey(-toward)];
      }
      const drop=knightDrop(self,foe,map,toward,gap);
      if (drop!=null && !previous.includes('DOWN')) {
        episode={...drop,until:tick+66};
        return episode.cross?[directionKey(-toward),'UP']:['DOWN'];
      }
    }
    if (foe.professionId!=='RF' || !map?.lines || !self.grounded || self.lineId==null || !movement.has(self.state) ||
        foe.superArmor || Math.abs(foe.z-self.z)>=45) return reset();
    const dx = foe.x-self.x, gap = Math.abs(dx), toward = Math.sign(dx) || self.facing;
    const away = directionKey(-toward);
    const sameRoll = episode?.lower===self.lineId && episode.upper===foe.lineId;
    if (isStandupRolling(foe) && foe.grounded && foe.lineId!==self.lineId && (gap<=460 || sameRoll) && crashReady(foe)) {
      const lower = map.lines.find(line=>line.lineId===self.lineId);
      const upper = map.lines.find(line=>line.lineId===foe.lineId);
      const height = foe.y-self.y;
      if (flatNormal(lower) && flatNormal(upper) && height>=160 && height<=285) {
        const [min,max] = bounds(lower);
        const [upperMin,upperMax] = bounds(upper);
        const rollDirection = foe.state.endsWith('_BACK') ? -foe.facing : foe.facing;
        const rollRoom = rollDirection>0 ? upperMax-foe.x : foe.x-upperMin;
        // A roll already at the lip can turn into an ordinary fall before a
        // grounded counter exists. Start the wait only on supported runway.
        if (foe.x>=min-35 && foe.x<=max+35 && (sameRoll || rollRoom>=180))
          episode = {lower:self.lineId,upper:foe.lineId,min,max,until:tick+66};
      }
    }
    if (!episode || episode.lower!==self.lineId || tick>=episode.until) return reset();
    if (self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock) return [];
    const above = foe.grounded && foe.lineId===episode.upper;
    const dropping = !foe.grounded && foe.lastTouchLineId===episode.lower && foe.y-self.y>40 &&
      foe.vy<=0 && /^RSI_(?:JUMP_DOWN|JUMP_COMBO_Z)$/.test(foe.state);
    const vulnerableDrop = dropping && !foe.invincible && !(foe.forceInvincible>0);
    if (vulnerableDrop && foe.y-self.y<=235 && gap>=65 && gap<=245) {
      if (self.facing!==toward) return self.state==='RSI_DASH' ? [] : [directionKey(toward)];
      const step = stepKey();
      if (step && !previous.includes(step)) {
        reset();
        return [step];
      }
      return reset();
    }
    if (!above && !(dropping && !vulnerableDrop)) return reset();
    const room = toward>0 ? self.x-episode.min : episode.max-self.x;
    const movingIn = self.facing===toward && ['RSI_DASH','RSI_DASH_END'].includes(self.state);
    if (movingIn && (self.state==='RSI_DASH' || Math.abs(self.vx)>450)) return [];
    // Preserve the ledge margin through dash recovery and prevent accidental
    // double taps when an ordinary walk has already gained enough separation.
    if (gap>=380 || room<185 || self.state==='RSI_WALK' && self.facing===-toward &&
        gap>=165 && previous.includes(away)) return [];
    return [away];
  }

  return {keys,reset};
}

// A funded mirror can roll underneath an upper shelf and catch the
// subsequent drop with Charged Bolt. Cross back over the roll once.
// Keep Shadow Step for the actual cast, not the approach.
function createMirrorRollExit() {
  let payment,run;
  function reset() {payment=run=null;return null;}
  function keys(self,foe,map,tick,previous,intended,events,step) {
    if (events.some(e=>e.actorId===foe.id && e.type==='manaBreakConsumed'))
      payment={tick,id:foe.id};
    if (!payment || payment.id!==foe.id || tick-payment.tick>240 || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.state.startsWith('RSI_DAMAGE_') ||
        events.some(e=>e.type==='hit' && e.amount>0)) return reset();
    if (self.hitStop || self.worldStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock) return null;
    const dx=foe.x-self.x,gap=Math.hypot(dx,foe.z-self.z),height=self.y-foe.y;
    if (foe.skillId===24032 && foe.grounded && !self.grounded &&
        self.state==='RSI_DASH_JUMP' && self.vy<0 && dx*self.facing>0 &&
        self.facing===foe.facing && height>=80 && height<=250 &&
        gap>=200 && gap<=425 && Math.abs(foe.z-self.z)<35 &&
        events.some(e=>e.actorId===foe.id && e.type==='skillStarted' && e.skillId===24032)) {
      const deck=map.lines.find(l=>l.lineId===foe.lineId);
      // A forward step travels just under 600 units. Don't send
      // the defender over a pit, or spend the only break on it.
      if (flatNormal(deck) && self.lastTouchLineId===foe.lineId &&
          ((self.facing>0?deck.end:deck.start)[0]-self.x)*self.facing>=590) {
        const key=step?.();
        if (key && !previous.includes(key)) {reset();return [key];}
      }
    }
    if (!run && !payment.tried && !intended.length && !previous.length &&
        self.state==='RSI_WAIT' && self.grounded && !self.canNotJumpTime &&
        foe.grounded && foe.invincible && isStandupRolling(foe) && foe.mp>=160 &&
        !(foe.cooldowns?.[24032]>0) && !self.buffControls?.jumpBlock &&
        gap>=140 && gap<=320 && Math.abs(foe.z-self.z)<35 && height>=215 && height<=265) {
      const side=Math.sign(dx),deck=map.lines.find(l=>l.lineId===self.lineId);
      const roll=foe.state.endsWith('_BACK')?-foe.facing:foe.facing;
      if (roll!==-side || !flatNormal(deck) ||
          (self.x-(side>0?deck.start:deck.end)[0])*side<340) return null;
      payment.tried=true;
      run={side,floor:self.lineId,start:tick,last:tick-1,x:self.x};
    }
    if (!run) return null;
    if (run.last+1!==tick || tick-run.start>36 || self.buffControls?.jumpBlock ||
        foe.skillId!=null || !foe.invincible || self.grounded && self.lineId!==run.floor) {
      run=null;return null;
    }
    run.last=tick;
    const key=directionKey(run.side);
    if (run.turn==null) {
      if ((run.x-self.x)*run.side<160 && tick-run.start<17) return [directionKey(-run.side)];
      run.turn=tick;
    }
    const age=tick-run.turn;
    if (age===1) return [];
    if (age===3 && self.grounded && !self.canNotJumpTime) return [key,'UP'];
    if (age===7 && !self.grounded) return [key,'DOWN'];
    if (age===9 && !self.grounded) return [key,'UP'];
    return [key];
  }
  return {keys,reset};
}

// After an actual break, a knight recovering one step below can jump
// straight into Raven at the lip. Start on the first empty wait, then
// coast once there is enough space to read the wake-up and pursuit.
export function createRavenLowerWakeEscape() {
  const mirror=createMirrorRollExit();
  let payment,run;
  function clear() {run=null;return null;}
  function reset() {mirror.reset();payment=null;return clear();}
  function keys(self,foe,map,tick,previous,intended,events,step) {
    if (foe.professionId==='RF') return mirror.keys(self,foe,map,tick,previous,intended,events,step);
    if (foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0) return reset();
    if (events.some(e=>e.actorId===foe.id && e.type==='manaBreakConsumed'))
      payment={tick,id:foe.id};
    if (!payment || payment.id!==foe.id || tick-payment.tick>105) return reset();
    if (!foe.grounded || !foe.invincible || foe.worldStop || self.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.state.startsWith('RSI_DAMAGE_') || Math.abs(foe.z-self.z)>=35) return clear();
    if (!run) {
      const gap=(foe.x-self.x)*self.facing,height=self.y-foe.y;
      if (intended?.length!==0 || previous.length || self.state!=='RSI_WAIT' ||
          !self.grounded || self.lineId==null || self.canNotJumpTime ||
          foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || height<210 || height>265 ||
          gap<160 || gap>320 || !flatNormal(map.lines.find(l=>l.lineId===foe.lineId))) return null;
      const side=-self.facing,lane=retreatArc(map,self,side);
      if (!(lane?.reach>=1050) || ![620,800].every(d=>lane.lines.has(
          surfaceBelow(map,self.x+side*d,self.y+335,self.z,25)))) return null;
      run={start:tick,side,line:self.lineId};
    }
    const age=tick-run.start,{side,line}=run,key=directionKey(side);
    if (age>26 || self.grounded && self.lineId!==line || (self.x-foe.x)*side>=600) return reset();
    if (age===1) return [];
    if (age===3) return self.state==='RSI_DASH' && !self.canNotJumpTime ? [key,'UP'] : reset();
    return [key];
  }
  return {keys,reset};
}
