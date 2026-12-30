import {readyForAirTurn} from './sparring-high-jump.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const horizontal=dir=>dir>0?'RIGHT':'LEFT';
const flat=line=>line && normalFloor(line) && Math.abs(line.start[1]-line.end[1])<6 &&
  Math.abs(line.start[2]-line.end[2])<20;

// At mid range a vertical jump passes over a low falling target. Carry
// forward speed into the slash, then accelerate the fall after contact.
function lowApproach(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 ||
      self.lineId==null || self.lineId!==foe.lastTouchLineId || self.facing===foe.facing ||
      foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.vy>=0 || foe.vy< -380 ||
      foe.worldStop*60<21 || foe.vx*self.facing>=0) return false;
  const gap=(foe.x-self.x)*self.facing,rise=foe.y-self.y;
  if (gap<270 || gap>355 || rise<85 || rise>135) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  return flat(floor) && (floor[self.facing>0?'end':'start'][0]-foe.x)*self.facing>=305 &&
    surfaceBelow(map,foe.x,self.y+18,self.z,18)===floor;
}

// A low vertical takeoff close to the back wall leaves room for a
// shallow dash Z. Brake immediately so the jab stays on the same floor.
function cornerTakeoff(self,foe,map) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 ||
      self.lineId==null || self.lineId!==foe.lastTouchLineId || foe.grounded ||
      foe.state!=='RSI_JUMP_UP' || foe.facing===self.facing || Math.abs(foe.vx)>60 ||
      foe.vy<=0 || foe.wayOfSword?.state===-2) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (gap<285 || gap>380 || rise<80 || rise>125 ||
      foe.worldStop*60<15+Math.ceil((gap-285)/13)) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || floor[dir>0?'nextLine':'beforeLine']!==-1) return false;
  const wall=(floor[dir>0?'end':'start'][0]-foe.x)*dir;
  return wall>=65 && wall<=145 &&
    [foe.x,foe.x-dir*180].every(x=>surfaceBelow(map,x,self.y+165,self.z,18)===floor);
}

// Catch a runner one shelf higher. Leave room for the landing jab
// beyond the near lip and reject overhangs on a different depth lane.
function risingApproach(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 ||
      !foe.grounded || foe.state!=='RSI_DASH' || self.facing===foe.facing ||
      foe.vx*self.facing>=0 || foe.worldStop*60<30) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (gap<490 || gap>565 || rise<235 || rise>245) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const shelf=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor) || !flat(shelf) || (floor[dir>0?'end':'start'][0]-self.x)*dir<180) return false;
  const run=(foe.x-shelf[dir>0?'start':'end'][0])*dir;
  return run>=190 && run<=285 && (shelf[dir>0?'end':'start'][0]-foe.x)*dir>=340 &&
    surfaceBelow(map,foe.x-dir*170,foe.y+30,self.z,16)===shelf;
}

// A turn in the runway can hide substantial depth behind the screen
// gap. Walk only reciprocal, level joins and budget the distance along
// the lane before chasing a runner through the bend.
function bendApproach(self,foe,map) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 ||
      !foe.grounded || foe.state!=='RSI_DASH' || foe.facing===self.facing ||
      foe.vx*self.facing>=0 || self.lineId===foe.lineId || Math.abs(self.y-foe.y)>8) return null;
  const dir=self.facing,edge=dir>0?'end':'start',gap=(foe.x-self.x)*dir;
  if (gap<430 || gap>555 || Math.abs(self.z-foe.z)>190) return null;
  const lines=new Set();
  let line=map.lines.find(l=>l.lineId===self.lineId),x=self.x,z=self.z,length=0;
  while (normalFloor(line) && !lines.has(line.lineId)) {
    if ([line.start,line.end].some(pt=>Math.abs(pt[1]-self.y)>8)) break;
    lines.add(line.lineId);
    const last=line.lineId===foe.lineId;
    const toX=last?foe.x:line[edge][0],toZ=last?foe.z:line[edge][2];
    const step=Math.hypot(toX-x,toZ-z);
    if ((toX-x)*dir<step*.5 || length+step>595) break;
    length+=step;
    if (last) {
      if (foe.worldStop*60<Math.ceil((length-305)/13)+13 ||
          surfaceBelow(map,foe.x,foe.y+140,foe.z,20)!==line) break;
      return lines;
    }
    x=toX;
    z=toZ;
    line=joinedFloor(map,line,dir);
  }
  return null;
}

// On a long deck a ground dash can arrive after the stop expires.
// Leave a short dash jump for the final approach. Check both the
// takeoff and the landing lane before committing to the chase.
function levelApproach(self,foe,map) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 ||
      !foe.grounded || foe.state!=='RSI_WALK' || self.lineId==null ||
      self.lineId!==foe.lineId || foe.facing===self.facing ||
      foe.vx*self.facing>=0 || Math.abs(foe.y-self.y)>8) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (gap<415 || gap>605 || foe.worldStop*60<Math.ceil((gap-335)/13)+15) return false;
  const line=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(line)) return false;
  const room=(line[dir>0?'end':'start'][0]-foe.x)*dir;
  // At shorter ranges reserve this low slash for the wall. On open
  // ground the existing dash and screen-stop routes have room to pass.
  const corner=room>125 && room<=255 && line[dir>0?'nextLine':'beforeLine']===-1;
  return (corner || gap>=475 && room>255) &&
    [310,170,20].every(d=>surfaceBelow(map,foe.x-dir*d,self.y+135,self.z,18)===line);
}

export function createRfLowChase() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,awaiting) {
    if (!plan && !awaiting) return null;
    if (!map?.lines || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.skillId!=null || foe.skillId!=null || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        self.manaBreak?.pendingDown) return reset();
    const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if (!plan) {
      if (!frozen || self.hitStop || !self.awakening?.remaining) return null;
      const bend=bendApproach(self,foe,map);
      const rise=risingApproach(self,foe,map),level=!!bend || levelApproach(self,foe,map);
      const wall=cornerTakeoff(self,foe,map);
      if (!rise && !level && !wall && !lowApproach(self,foe,map)) return null;
      plan={rise,level,wall,bend,baseY:self.y,base:self.lineId,deck:rise || bend?foe.lineId:self.lineId,
        dir:self.facing,id:foe.id,start:tick,last:tick-1};
    }
    const p=plan,forward=horizontal(p.dir),dx=(foe.x-self.x)*p.dir;
    const gap=p.bend?Math.hypot(dx,foe.z-self.z):dx;
    const onLane=p.bend?p.bend.has(self.lineId):self.lineId===(p.slash==null?p.base:p.deck);
    if (tick!==p.last+1 || tick-p.start>(p.level?54:41) || foe.id!==p.id || dx<0 ||
        gap>(p.level?615:p.rise?590:p.wall?400:380) || Math.abs(self.z-foe.z)>(p.bend?260:18) ||
        self.facing!==p.dir || (self.grounded && !onLane)) return reset();
    p.last=tick;
    if (p.slash!=null) {
      if (!frozen && !foe.state.startsWith('RSI_DAMAGE_SMALL_')) return reset();
      if (self.state==='RSI_DASH_JUMP_COMBO_Z' && !self.grounded)
        return !p.level && !p.wall && frozen && tick-p.slash<=3 ? [forward] : ['DOWN'];
      const jab=!frozen && gap<(p.level?285:260) && self.grounded && self.state==='RSI_DASH_JUMP_LANDING' &&
        !self.canNotAttackTime && !previous.includes('Z');
      reset();
      return jab ? ['Z'] : null;
    }
    if (!frozen || foe.worldStop*60<7) return reset();
    if ((p.rise || p.level) ? foe.lineId!==p.deck || !foe.grounded :
        foe.grounded || foe.state!==(p.wall?'RSI_JUMP_UP':'RSI_JUMP_DOWN')) return reset();
    if (self.grounded) {
      if (tick-p.start>(p.level?26:12)) return reset();
      if (self.state==='RSI_DASH') return gap<=(p.level?305:p.rise?480:285) ? [forward,'UP'] : [forward];
      if (self.state==='RSI_WAIT' || self.state==='RSI_WALK')
        return previous.includes(forward)?[]:[forward];
      return reset();
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vy<=0) return reset();
    if (p.wall ? self.y-p.baseY<30 : foe.y-self.y>(p.level?-25:p.rise?30:75)) return [forward];
    if (self.canNotAttackTime || previous.includes('Z')) return reset();
    p.slash=tick;
    return [forward,'Z'];
  }
  return {keys,reset};
}

// An armored pursuit from two shelves above can trap RF against the wall.
// Climb to an empty intermediate shelf during a normal stand-up. Hold the
// reverse until vertical speed is near normal jump speed, then brake
// above the middle of the shelf. Check for a second jump on landing.
function intermediate(self,foe,map,window,escape=false) {
  const armored=foe.mp>=50 && !(foe.cooldowns?.[21218]>.85) && foe.loadout?.some(s=>s?.skillId===21218);
  if (!window?.paid || !window.protected || window.groundFire ||
      foe.professionId!=='LK' || !foe.grounded || !foe.invincible ||
      Boolean(armored)!==escape ||
      !/^RSI_DAMAGE_STANDUP_(FRONT|BACK)$/.test(foe.state) ||
      foe.animationTime<.31 || foe.animationTime>.365 ||
      self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 ||
      Math.abs(self.vx)>2 || Math.abs(self.z-foe.z)>20 ||
      foe.awakening?.orbs>0 && !(foe.awakening?.remaining>0)) return null;
  const gap=Math.abs(foe.x-self.x),dir=Math.sign(foe.x-self.x),rise=foe.y-self.y;
  if (gap<795 || gap>950 || rise<690 || rise>745 || foe.facing!==-dir) return null;
  const base=map.lines.find(l=>l.lineId===self.lineId);
  const high=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(base) || !flat(high)) return null;
  const edge=dir>0?'start':'end',other=dir>0?'end':'start';
  if (Math.abs(base[edge][0]-self.x)>50) return null;
  for (const step of map.lines) {
    if (!flat(step) || Math.abs(step.start[2]-self.z)>20 || step.start[1]-self.y<460 ||
        step.start[1]-self.y>490 || Math.abs(step[edge][0]-base[edge][0])>5 ||
        Math.abs(step[other][0]-high[edge][0])>15) continue;
    const aim=(step.start[0]+step.end[0])/2;
    if ((aim-self.x)*dir<205 || (aim-self.x)*dir>285 ||
        surfaceBelow(map,aim,step.start[1]+40,self.z,20)!==step) continue;
    if (escape) {
      if ((base[other][0]-self.x)*dir<2950) return null;
      return {dir,y:self.y,base:base.lineId};
    }
    return {dir,aim,base:base.lineId,top:step.lineId};
  }
  return null;
}


// At the far end of the runway, turn a short hop into a high jump.
// The inside edge of the landing must meet the lip of a second,
// higher platform. This lets RF reverse course over the pursuer.
function returnPath(self,foe,map) {
  if (foe.professionId!=='LK' || !foe.superArmor || !foe.grounded ||
      self.state!=='RSI_DASH_JUMP' || self.downForce || self.vy<2300 ||
      self.facing!==foe.facing || foe.vx*self.facing<500 ||
      (self.x-foe.x)*self.facing<940 || Math.abs(self.y-foe.y)>24 ||
      Math.abs(self.z-foe.z)>20 || self.lastTouchLineId!==foe.lineId) return null;
  const dir=self.facing,near=dir>0?'start':'end',far=dir>0?'end':'start';
  const base=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(base)) return null;
  const runway=(base[far][0]-self.x)*dir;
  if (runway<600 || runway>720) return null;
  const step=map.lines.find(l=>flat(l) && Math.abs(l[far][0]-base[far][0])<=5 &&
    Math.abs(l.start[2]-self.z)<20 && Math.abs(l.start[1]-foe.y-480)<12);
  if (!step) return null;
  const edge=step[near][0],gap=(edge-self.x)*dir;
  if (gap<140 || gap>225 || (step[far][0]-edge)*dir<425) return null;
  const top=map.lines.find(l=>flat(l) && Math.abs(l[far][0]-edge)<10 &&
    Math.abs(l.start[2]-self.z)<20 && Math.abs(l.start[1]-step.start[1]-240)<12 &&
    (edge-l[near][0])*dir>920);
  if (!top || surfaceBelow(map,edge+dir*160,step.start[1]+35,self.z,20)!==step ||
      surfaceBelow(map,edge-dir*225,top.start[1]+40,self.z,20)!==top) return null;
  return {dir,step:step.lineId,top:top.lineId,edge};
}

function returnKeys(p,self,foe,tick,previous,combatProfile) {
  if (!foe.superArmor || tick-p.start>100 ||
      !/^RSI_(DASH|JUMP|WALK|WAIT)/.test(self.state) || self.state.includes('COMBO')) return null;
  const back=horizontal(-p.dir);
  if (!p.cross) {
    if (!self.grounded) {
      if (!p.turn && readyForAirTurn(self,combatProfile,tick-p.start)) {
        p.turn=true;
        return [back];
      }
      return (self.x-p.edge)*p.dir<190?[horizontal(p.dir)]:[];
    }
    if (self.lineId!==p.step || Math.abs(self.x-foe.x)<600) return null;
    p.cross=tick;
  }
  if (self.grounded) {
    // The first press can turn the landing into a walk. Release Up
    // for a frame and retry while still on the same shelf.
    if (self.lineId===p.step && tick-p.cross<4) return previous.includes('UP')?[back]:[back,'UP'];
    if (self.lineId!==p.top || (p.edge-self.x)*p.dir>330) return null;
    if (self.state!=='RSI_DASH' && previous.includes(back)) return [];
  }
  return [back];
}

// If Iron Body is available, climbing into the knight trades away the
// height advantage. Cross on the clear floor before he descends. Keep a
// short hop under the first ledge, then use a full jump past his reach.
export function createRfFloorEscape(combatProfile) {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,window,held) {
    if (!run && !window?.protected && !foe.superArmor) return null;
    if (!map?.lines || !window?.paid || window.groundFire || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || foe.worldStop || self.hitStop || self.inputLock || self.canNotJumpTime>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.skillId!=null ||
        foe.skillId!=null || foe.state.includes('HYPER_MODE') ||
        held.some(k=>!['UP','DOWN','RIGHT','LEFT'].includes(k))) return reset();
    if (!run && foe.superArmor) {
      const path=returnPath(self,foe,map);
      if (!path) return null;
      run={...path,map,target:foe.id,start:tick,last:tick-1};
    }
    if (run?.step!=null) {
      if (run.last+1!==tick || run.map!==map || run.target!==foe.id) return reset();
      run.last=tick;
      return returnKeys(run,self,foe,tick,previous,combatProfile)??reset();
    }
    if (!run) {
      if (held.length || previous.includes('UP')) return null;
      const route=intermediate(self,foe,map,window,true);
      if (!route) return null;
      run={...route,map,target:foe.id,start:tick,last:tick-1};
    }
    const r=run,forward=horizontal(r.dir),age=tick-r.start,lead=(self.x-foe.x)*r.dir;
    if (age>112 || tick!==r.last+1 || r.map!==map || r.target!==foe.id ||
        lead>=750 || (age>=16 && !foe.superArmor) ||
        (self.grounded && self.lineId!==r.base) || Math.abs(foe.z-self.z)>25 ||
        (lead<0 && foe.y-self.y<270)) return reset();
    r.last=tick;
    if (self.state==='RSI_DASH') return previous.includes('UP')?[forward]:[forward,'UP'];
    if (self.grounded && ['RSI_WAIT','RSI_WALK','RSI_DASH_JUMP_LANDING'].includes(self.state))
      return previous.includes(forward)?[]:[forward];
    if (self.state!=='RSI_DASH_JUMP') return reset();
    if (self.downForce && previous.includes('DOWN')) return [forward,'UP'];
    if (!self.downForce && self.vy>0 && self.y-r.y>=100 && lead<245) return [forward,'DOWN'];
    return [forward];
  }
  return {keys,reset};
}

export function createRfShelfClimb(combatProfile) {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,window,held,events=[]) {
    // A controller attached on the hit frame has no approach history.
    // Only resume a confirmed jump Z over the same landing shelf.
    if (!plan && tick===1 && map?.lines && self.state==='RSI_JUMP_COMBO_Z' &&
        foe.professionId==='LK' && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        !self.grounded && !foe.grounded && self.lastTouchLineId!=null &&
        self.lastTouchLineId===foe.lastTouchLineId && Math.abs(self.z-foe.z)<20 &&
        (foe.x-self.x)*self.facing>0 && (foe.x-self.x)*self.facing<185 &&
        foe.y>=self.y && foe.y-self.y<185 &&
        flat(map.lines.find(l=>l.lineId===self.lastTouchLineId)) &&
        events.some(e=>e.type==='hit' && e.amount>0 && !e.guarded && !e.countered &&
          e.actorId===self.id && e.targetId===foe.id))
      plan={map,top:self.lastTouchLineId,dir:self.facing,target:foe.id,start:tick,last:tick-1,follow:tick,slash:true};
    if (!plan && !window?.protected) return null;
    if (!map?.lines || (!window?.paid && !plan?.slash) || window?.groundFire ||
        self.hp<=0 || foe.hp<=0 ||
        self.worldStop || foe.worldStop || self.hitStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.skillId!=null || foe.skillId!=null || foe.superArmor ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.state.startsWith('RSI_DAMAGE') || foe.state.includes('HYPER_MODE')) return reset();
    if (!plan) {
      if (held.length || previous.includes('UP')) return null;
      const step=intermediate(self,foe,map,window);
      if (!step) return null;
      plan={...step,map,target:foe.id,start:tick,last:tick-1};
    }
    const p=plan,toward=horizontal(p.dir);
    if (p.map!==map || p.target!==foe.id || p.last+1!==tick || tick-p.start>76) return reset();
    p.last=tick;
    if (p.follow) {
      const gap=(foe.x-self.x)*p.dir,dy=foe.y-self.y;
      if (gap<30 || gap>390 || foe.invincible || foe.forceInvincible>0) return reset();
      if (p.slash) {
        if (!self.grounded && self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
        reset();
        return self.grounded && self.lineId===p.top && self.state==='RSI_JUMP_LANDING' &&
          !self.canNotAttackTime && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
          gap<185 && !previous.includes('Z') ? ['Z'] : null;
      }
      if (tick-p.follow>6 || self.state!=='RSI_JUMP_UP' || self.facing!==p.dir ||
          !['RSI_DASH','RSI_DASH_END','RSI_DASH_JUMP'].includes(foe.state)) return reset();
      if (dy>160 || gap>300) return [];
      if (dy<80 || self.canNotAttackTime || self.buffControls?.attackBlock ||
          previous.includes('Z')) return reset();
      p.slash=true;
      return ['Z'];
    }
    if (self.grounded) {
      if (p.air) {
        const gap=(foe.x-self.x)*p.dir;
        if (self.lineId!==p.top || !foe.grounded || foe.facing!==-p.dir ||
            gap<270 || gap>400 || foe.y-self.y<210 || foe.y-self.y>265 ||
            foe.invincible || foe.forceInvincible>0 ||
            !['RSI_DASH','RSI_DASH_END'].includes(foe.state)) return reset();
        if (self.state==='RSI_JUMP_LANDING' && !p.landed) {
          p.landed=true;
          return [toward];
        }
        if (self.state==='RSI_WALK' && !self.canNotJumpTime && !previous.includes('UP')) {
          p.follow=tick;
          return [toward,'UP'];
        }
        return reset();
      }
      if (self.lineId!==p.base || tick-p.start>6 ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      if (self.state==='RSI_DASH' && self.facing===p.dir) {
        p.air=tick;
        return [toward,'UP'];
      }
      return previous.includes(toward)?[]:[toward];
    }
    if (!p.air || self.downForce || !['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state))
      return reset();
    if (!p.turn) {
      if (self.state!=='RSI_DASH_JUMP' || self.vy<=0) return reset();
      if (!readyForAirTurn(self,combatProfile,tick-p.air)) return [toward];
      p.turn=true;
      return [horizontal(-p.dir)];
    }
    return (p.aim-self.x)*p.dir>70 ? [toward] : [];
  }
  return {keys,reset};
}

// On a raised target, turn before takeoff. If the target shelf already
// overlaps RF, a walking jump clears its edge. Otherwise the dash jump
// must carry RF far enough across the lip to land after the slash.
function raisedTurn(self,foe,map) {
  if (!self.grounded || self.state!=='RSI_WAIT' || self.lineId==null ||
      foe.lineId==null || !foe.grounded || self.lineId===foe.lineId ||
      self.canNotJumpTime>0 || foe.worldStop*60<29 ||
      Math.abs(self.vx)>3 || Math.abs(foe.y-self.y-240)>12) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (self.facing!==-dir || gap<95 || gap>415) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor) || !flat(deck)) return null;
  const inside=dir>0?'start':'end',outside=dir>0?'end':'start';
  const runway=(floor[outside][0]-self.x)*dir,edge=deck[inside][0];
  const approach=(edge-self.x)*dir,depth=(foe.x-edge)*dir;
  const space=(deck[outside][0]-foe.x)*dir;
  if (surfaceBelow(map,foe.x,foe.y+20,self.z,18)!==deck) return null;
  if (foe.state==='RSI_WALK' && foe.facing===dir && foe.vx*dir>0 &&
      gap<=185 && approach<=-12 && runway>=16 && space>190)
    return {dir,dash:false};
  if (foe.state==='RSI_DASH' && foe.facing===-dir && foe.vx*dir< -400 &&
      !self.buffControls?.dashBlock && gap>=320 && runway>230 &&
      approach>=175 && approach<=260 && depth>=78 && depth<=175 && space>=330)
    return {dir,dash:true};
  return null;
}

export function createRfRaisedTurn() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,awaiting) {
    if (!plan && !awaiting) return null;
    if (!map?.lines || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        !self.awakening?.remaining || self.inputLock || self.worldStop || self.hitStop ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
        self.skillId!=null || foe.skillId!=null || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>18 || !foe.grounded) return reset();
    const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if (!plan) {
      if (!frozen || previous.includes('UP')) return null;
      const route=raisedTurn(self,foe,map);
      if (!route || previous.includes(horizontal(route.dir))) return null;
      plan={...route,start:tick,last:tick-1,target:foe.id,map,base:self.lineId,deck:foe.lineId};
    }
    const p=plan,forward=horizontal(p.dir),gap=(foe.x-self.x)*p.dir;
    if (tick!==p.last+1 || tick-p.start>40 || p.map!==map || p.target!==foe.id ||
        foe.lineId!==p.deck || gap<20 || gap>425 ||
        (tick>p.start && self.facing!==p.dir)) return reset();
    p.last=tick;
    if (p.slash) {
      if (!frozen && !foe.state.startsWith('RSI_DAMAGE_SMALL_')) return reset();
      if (!self.grounded && self.state===(p.dash?'RSI_DASH_JUMP_COMBO_Z':'RSI_JUMP_COMBO_Z'))
        return p.dash && frozen?[forward,'DOWN']:['DOWN'];
      const jab=!frozen && self.grounded && self.lineId===p.deck && gap<225 &&
        self.state===(p.dash?'RSI_DASH_JUMP_LANDING':'RSI_JUMP_LANDING') &&
        !self.canNotAttackTime && !previous.includes('Z');
      reset();
      return jab?['Z']:null;
    }
    if (!frozen || foe.worldStop*60<8 || foe.state!==(p.dash?'RSI_DASH':'RSI_WALK')) return reset();
    if (self.grounded) {
      if (self.lineId!==p.base || tick-p.start>6 || self.canNotJumpTime>0) return reset();
      if (self.state===(p.dash?'RSI_DASH':'RSI_WALK')) return [forward,'UP'];
      if (self.state==='RSI_WAIT' || self.state==='RSI_WALK') return previous.includes(forward)?[]:[forward];
      return reset();
    }
    if (self.state!==(p.dash?'RSI_DASH_JUMP':'RSI_JUMP_UP') || self.vy<=0) return reset();
    if (foe.y-self.y>(p.dash?5:145)) return [forward];
    if (self.canNotAttackTime || previous.includes('Z')) return reset();
    p.slash=true;
    return p.dash?[forward,'Z']:['Z'];
  }
  return {keys,reset};
}
