import {isPortal} from './map-mechanics.mjs';
import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

// If the roll starts after we have already landed, a vertical jump leaves
// Raven room to follow with a second jump or Charged Bolt. Use the upper
// runway only when both the fast landing and the runout have support.
function runway(map,floor,dir,self) {
  const chain=new Set();
  let edge;
  for (let l=floor;l && !chain.has(l.lineId);l=joinedFloor(map,l,dir)) {
    if (!normalFloor(l) || l.end[0]<=l.start[0]) return null;
    edge=dir>0?l.end:l.start;
    if (Math.abs(edge[1]-self.y)>25 || Math.abs(edge[2]-self.z)>100) return null;
    chain.add(l.lineId);
    if (dir*(edge[0]-self.x)>=600) return chain;
  }
  return null;
}

// When the roll and a screen stop can both reach the ledge, leave the
// corner before the roll starts. Check the overlap and the far landing
// separately. Dropping below this kind of lip can strand LK over a pit.
function highExit(self,foe,map,previous,held,exchange) {
  const dir=Math.sign(self.x-foe.x);
  if (!dir || !exchange?.paid || exchange.groundFire || !foe.invincible ||
      !/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) || !(foe.awakening?.orbs>0) ||
      foe.awakening.remaining || foe.mp<70 || self.state!=='RSI_WAIT' ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.canNotJumpTime>0 || previous.length || !held.includes('DOWN') ||
      self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
      Math.abs(self.z-foe.z)>25 || Math.abs(self.x-foe.x)>350) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || (dir>0?floor.beforeLine:floor.nextLine)!==-2 ||
      (dir>0?floor.nextLine:floor.beforeLine)!==-1) return null;
  const lip=dir>0?floor.end:floor.start;
  if ((lip[0]-self.x)*dir<300 || (lip[0]-self.x)*dir>620) return null;
  for (const upper of map.lines) {
    if (!normalFloor(upper)) continue;
    const [near,far]=dir>0?[upper.start,upper.end]:[upper.end,upper.start];
    if ((near[0]-self.x)*dir<80 || (near[0]-lip[0])*dir>0 ||
        near[1]-self.y<180 || near[1]-self.y>275 || Math.abs(near[2]-self.z)>25 ||
        Math.abs(far[1]-near[1])>25 || Math.abs(far[2]-self.z)>80 ||
        (far[0]-self.x)*dir<1600) continue;
    const edge=l=>dir>0?l.end[0]:-l.start[0];
    const front=l=>dir>0?l.start[0]:-l.end[0];
    const next=(l,base)=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<10 &&
        Math.abs(l.start[2]-self.z)<25 && Math.abs(l.end[2]-self.z)<25 &&
        l.start[1]-base.start[1]>=225 && l.start[1]-base.start[1]<=250 && edge(l)-front(l)>=270;
    // A short overhang adds support before the lip. Keep the limit
    // on open gaps, and leave room on the step for the next dive.
    const step=map.lines.find(l=>next(l,upper) && front(l)-lip[0]*dir<30 &&
      front(l)-lip[0]*dir>=-75 && edge(l)-lip[0]*dir>=240);
    if (!step) continue;
    const top=map.lines.find(l=>next(l,step) && Math.abs(front(l)-edge(step))<30);
    if (!top) continue;
    const roof=map.lines.find(l=>next(l,top) && Math.abs(front(l)-edge(top))<30 && edge(l)-front(l)>=1450);
    if (!roof) continue;
    const rises=new Map([upper,step,top].map(l=>[l.lineId,l.start[1]]));
    return {dir,from:self.lineId,rises,roof,edge:front(roof),handoff:top.start[1]-60};
  }
  return null;
}

// An airborne break at the cap leaves a clear jump to the bridge.
// From below, the first jump must land on the cap before the gap.
// Start moving on the visible break. Do not assume an MP payment.
function bridgeExit(self,foe,map) {
  const dir=Math.sign(self.x-foe.x);
  if (!dir || Math.abs(self.z-foe.z)>20 || self.buffControls?.dashBlock || self.buffControls?.jumpBlock) return null;
  const aligned=l=>Math.abs(l.end[1]-l.start[1])<5 &&
    Math.max(Math.abs(l.end[2]-self.z),Math.abs(l.start[2]-self.z))<15;
  const flat=l=>normalFloor(l) && aligned(l);
  const near=l=>dir>0?l.start[0]:-l.end[0], far=l=>dir>0?l.end[0]:-l.start[0];
  const closed=l=>(dir>0?l.beforeLine:l.nextLine)===-2;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || !closed(floor)) return null;
  const cap=foe.grounded?map.lines.find(l=>flat(l) && closed(l) &&
    Math.abs(near(l)-near(floor))<15 && Math.abs(l.start[1]-self.y-240)<5):floor;
  // If there is no higher cap, check the bridge from this floor.
  const direct=!foe.grounded || !cap;
  const takeoff=cap??floor;
  if (far(takeoff)-self.x*dir<(foe.grounded?165:245) || far(takeoff)-self.x*dir>305) return null;
  const bridge=map.lines.find(l=>flat(l) && near(l)-far(takeoff)>=135 && near(l)-far(takeoff)<=210 &&
    Math.abs(l.start[1]-takeoff.start[1]-200)<5 && far(l)-near(l)>=1650);
  if (!bridge || (!direct && Math.abs(near(bridge)-far(floor))>15)) return null;
  // The crest may be a portal. Keep moving through touchdown and
  // retain the bridge underneath as the fallback landing.
  const crest=map.lines.find(l=>(flat(l) || (isPortal(l) && aligned(l))) && Math.abs(l.start[1]-bridge.start[1]-240)<5 &&
    near(l)-near(bridge)>=560 && near(l)-near(bridge)<=710 && far(l)-near(l)>=460);
  if (crest) return {dir,air:direct,height:takeoff.start[1],
    floors:[floor,takeoff,bridge,crest].map(l=>l.lineId)};
  return null;
}

// A roll under a short platform can still reach LK with Awakening.
// Find both steps before leaving the first platform. The turnaround
// on the intermediate step needs room to dash back toward the middle.
function cornerClimb(self,foe,map,frame,previous,held,exchange) {
  if (!exchange || exchange.groundFire || !foe.invincible || !self.grounded ||
      !(foe.awakening?.orbs>0) || self.state!=='RSI_WAIT' || previous.length || held.length ||
      self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
      Math.abs(self.z-foe.z)>=20) return null;
  const gap=Math.abs(self.x-foe.x);
  const rise=exchange.paid && foe.grounded && !foe.awakening.remaining &&
    /^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) && Math.abs(self.y-foe.y-240)<6 &&
    gap>325 && gap<600;
  const reverse=!exchange.paid && !foe.grounded && foe.state.startsWith('RSI_DAMAGE_AIR_') &&
    gap<100 && foe.y-self.y>110 && foe.y-self.y<225;
  if (!rise && !reverse) return null;
  const dir=Math.sign(self.x-foe.x);
  const near=l=>dir>0?l.start[0]:-l.end[0],far=l=>dir>0?l.end[0]:-l.start[0];
  const flat=(l,h)=>normalFloor(l) && Math.abs(l.start[1]-h)<5 && Math.abs(l.end[1]-h)<5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<20;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!dir || !flat(floor,self.y)) return null;
  const room=far(floor)-self.x*dir;
  if (rise) {
    if (room>=245) return null;
    const step=map.lines.find(l=>flat(l,self.y+240) && near(l)-self.x*dir>=50 &&
      near(l)-self.x*dir<=140 && far(l)-near(l)>=110 && far(l)-near(l)<=185);
    if (step && map.lines.some(l=>flat(l,self.y+480) && Math.abs(far(l)-far(step))<=25 && far(l)-near(l)>750))
      return {map,dir,start:frame,rise:true,step:step.lineId,aim:near(step)+40,base:self.lineId};
    return null;
  }
  // When the catch goes down a step, the wall is behind us. Reach
  // the cap first and cross back over the roll on the second jump.
  if ((dir>0?floor.nextLine:floor.beforeLine)!==-2 || room<300 || room>400) return null;
  const cap=map.lines.find(l=>flat(l,self.y+240) && Math.abs(far(l)-far(floor))<15 &&
    near(l)-self.x*dir>30 && near(l)-self.x*dir<135);
  if (cap && map.lines.some(l=>flat(l,cap.start[1]+200) &&
      Math.abs(far(l)-near(floor))<15 && far(l)-near(l)>1050))
    return {map,dir,start:frame,reverse:true,step:cap.lineId};
  return null;
}

// A rising pursuit can pass underneath a returning dash jump.
// Use air Z as a brake before falling into Charged Bolt. Against a
// rising Raven, stop on the higher step. If he has turned back down,
// carry far enough to land just inside the lower shelf.
function brakeAbovePursuit(self,foe,map,previous) {
  if (self.state!=='RSI_DASH_JUMP' || self.grounded || self.vy>-1250 || self.downForce ||
      self.vx*self.facing<1000 || self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
      previous.includes('Z') || foe.grounded || foe.invincible || foe.superArmor || foe.mp<80 ||
      foe.cooldowns?.[24032]>0 || !foe.loadout?.some(s=>s?.skillId===24032) ||
      Math.abs(self.z-foe.z)>20) return false;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (gap<135 || gap>310 || self.y-foe.y<420 || self.y-foe.y>620) return false;
  const upper=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  const lower=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  const flat=l=>normalFloor(l) && !isPortal(l) && Math.abs(l.end[1]-l.start[1])<5 &&
    Math.abs(l.end[2]-l.start[2])<15;
  if (!flat(upper) || !flat(lower) || Math.abs(upper.start[1]-lower.start[1]-240)>8) return false;
  const edge=(dir>0?upper.end:upper.start)[0];
  if (Math.abs(edge-(dir>0?lower.start:lower.end)[0])>15 ||
      ((dir>0?lower.end:lower.start)[0]-edge)*dir<275) return false;
  const room=(edge-self.x)*dir;
  if (foe.state==='RSI_JUMP_UP' && foe.vy>200 && foe.vx*dir>350)
    return room>=210 && room<245;
  return foe.state==='RSI_JUMP_DOWN' && foe.vx*dir< -350 && self.vy<=-1980 &&
    room>=90 && room<125;
}

export function createLkUpperRun() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,frame,previous,held,exchange) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || foe.professionId!=='RF' ||
        self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.skillId!=null ||
        self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.knockdown?.activated || self.invincible || self.superArmor || foe.skillId!=null ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!run && exchange?.paid && !exchange.groundFire && brakeAbovePursuit(self,foe,map,previous)) return ['Z'];
    // Jump before Raven's Awakening freezes the dash recovery. He can
    // regenerate the last few MP for Charged Bolt during the stop.
    if (foe.state==='RSI_HYPER_MODE' && self.state==='RSI_DASH' && self.grounded &&
        self.y-foe.y>410 && self.y-foe.y<470 && Math.abs(self.z-foe.z)<30 &&
        Math.abs(self.x-foe.x)<530 && self.facing===Math.sign(foe.x-self.x) &&
        foe.mp>=77 && !held.length && self.canNotJumpTime<=0 &&
        !self.buffControls?.jumpBlock && !previous.includes('UP')) {
      reset();
      return [self.facing===1?'LEFT':'RIGHT','UP'];
    }
    // A break can push the attacker into the corner before the
    // opponent gets up. Jump inwards while the overlapping shelf
    // can still catch us above the wake-up attack.
    if (!run && exchange?.paid && !exchange.groundFire && self.grounded &&
        foe.grounded && foe.lineId===self.lineId && self.lineId!=null &&
        foe.invincible && foe.awakening?.remaining>0 && foe.mp>=50 &&
        /^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) && !held.length &&
        (self.state==='RSI_WAIT' || self.state==='ESSI_SWORD_WAIT') &&
        Math.abs(self.x-foe.x)<240 && Math.abs(self.z-foe.z)<20 &&
        self.canNotJumpTime<=0 && !previous.includes('UP') && !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock) {
      const lane=map.lines.find(l=>l.lineId===self.lineId),dir=Math.sign(foe.x-self.x);
      if (dir && normalFloor(lane) && self.facing===-dir &&
          Math.abs((dir>0?lane.start:lane.end)[0]-self.x)<110 &&
          ((dir>0?lane.end:lane.start)[0]-self.x)*dir>1000) {
        const shelf=map.lines.find(l=>normalFloor(l) && Math.abs(l.start[1]-self.y-240)<5 &&
          Math.abs(l.end[1]-l.start[1])<5 && Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<20 &&
          l.start[0]<=self.x && l.end[0]>=self.x && ((dir>0?l.end:l.start)[0]-self.x)*dir>300);
        if (shelf) run={map,dir,cross:true,start:frame,shelf:shelf.lineId};
      }
    }
    if (run?.cross) {
      if (frame-run.start>84 || map!==run.map || !foe.invincible ||
          self.buffControls?.jumpBlock || self.buffControls?.dashBlock) return reset();
      const key=run.dir>0?'RIGHT':'LEFT';
      // A simultaneous turn can consume the jump and produce a walk.
      if (frame===run.start) return ['UP'];
      if (self.grounded && self.lineId===run.shelf) {
        if (self.state==='RSI_DASH') return [key,'UP'];
        if (previous.includes(key)) return [];
      }
      return [key];
    }
    if (!run) run=cornerClimb(self,foe,map,frame,previous,held,exchange);
    if (run?.rise || run?.reverse) {
      const age=frame-run.start,key=run.dir>0?'RIGHT':'LEFT',back=run.dir>0?'LEFT':'RIGHT';
      if (age>(run.rise?98:95) || map!==run.map || !foe.invincible ||
          self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
          (run.rise && self.grounded && self.lineId!==run.base && self.lineId!==run.step)) return reset();
      if (self.grounded && self.lineId===run.step) run.turned=true;
      if (run.turned) {
        if (self.grounded && self.state==='RSI_WALK' && previous.includes(back)) return [];
        if (self.grounded && self.state==='RSI_DASH' && self.facing===-run.dir) return [back,'UP'];
        return [back];
      }
      if (run.rise) {
        if (!age) return ['UP'];
        return self.x*run.dir<run.aim?[key]:[];
      }
      if (age===1) return [];
      if (self.state==='RSI_DASH') return [key,'UP'];
      return [key];
    }
    if (!run && exchange && !exchange.paid && !exchange.groundFire && foe.invincible &&
        foe.awakening?.orbs && self.grounded && self.lineId!=null &&
        (self.state==='RSI_WAIT' || self.state==='ESSI_SWORD_WAIT') &&
        ((foe.grounded && self.lineId===foe.lineId) ||
         (!foe.grounded && foe.lastTouchLineId===self.lineId && foe.state==='RSI_DAMAGE_AIR_DOWN')) &&
        !previous.length && !held.length && Math.abs(self.x-foe.x)<130 && self.canNotJumpTime<=0) {
      const route=bridgeExit(self,foe,map);
      if (route) run={...route,map,ascent:true,start:frame,last:frame-1};
    }
    if (run?.ascent) {
      const age=frame-run.start, key=run.dir>0?'RIGHT':'LEFT';
      if (age>78 || !foe.invincible || map!==run.map || frame!==run.last+1 ||
          self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
          (self.grounded && !run.floors.includes(self.lineId))) return reset();
      run.last=frame;
      if (age===1) return [];
      if (self.grounded && self.state==='RSI_DASH' && self.canNotJumpTime<=0)
        return run.air?[key,'UP']:['UP'];
      if (!run.air && !run.queued) {
        if (self.state==='RSI_DASH_JUMP' && self.downForce && previous.includes('DOWN')) {
          run.queued=true;
          return [key,'UP'];
        }
        if (self.state==='RSI_DASH_JUMP' && self.vy>0 &&
            self.y>run.height+50 && self.y<run.height+78) return [key,'DOWN'];
        // Coast up the short cap. Full dash velocity overshoots the lip.
        if (age>3 && age<15) return [];
      }
      return [key];
    }
    if (!run) {
      const route=highExit(self,foe,map,previous,held,exchange);
      if (route) run={...route,map,frame:frame-1,start:frame,climb:true};
    }
    if (run?.climb) {
      const age=frame-run.start, key=run.dir>0?'RIGHT':'LEFT';
      if (map!==run.map || frame!==run.frame+1 || age>245 || !foe.awakening?.orbs ||
          self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          foe.y>run.handoff ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP','RSI_DASH_JUMP_POWER_LANDING',
            'RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(self.state) ||
          (self.grounded && self.lineId!==run.from && self.lineId!==run.roof.lineId && !run.rises.has(self.lineId))) return reset();
      run.frame=frame;
      // Reverse on the UP after a dive and tap again on landing. The
      // turn must finish far enough from either edge to jump again.
      const offset=self.x*run.dir-run.edge;
      const back=run.dir>0?'LEFT':'RIGHT';
      if ((self.lineId??self.lastTouchLineId)===run.roof.lineId && self.state!=='RSI_DASH_JUMP') {
        const aim=run.turn??back;
        if (!self.grounded) return [];
        if (self.state==='RSI_WALK' && previous.includes(aim)) return [];
        if (self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP')) return [aim,'UP'];
        return [aim];
      }
      if (self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===run.roof.lineId) {
        const travel=self.facing===run.dir?key:back;
        const aim=offset<320?key:offset>660?back:travel;
        if (self.downForce && previous.includes('DOWN') && self.vy<0) {
          run.turn=aim;
          return [aim,'UP'];
        }
        if (self.y>run.roof.start[1]+75 && self.vy>0 && !previous.includes('DOWN')) return [travel,'DOWN'];
        return [travel];
      }
      if (age===1) return [];
      if (self.state==='RSI_DASH' && self.facing===run.dir && self.canNotJumpTime<=0 &&
          !previous.includes('UP')) return [key,'UP'];
      if (self.state==='RSI_DASH_JUMP') {
        if (self.downForce && previous.includes('DOWN') && self.vy<0) return [key,'UP'];
        // At a seam the reported support can switch to the low floor
        // for a frame. Dive only when a new, higher landing is in reach.
        const h=run.rises.get(self.lastTouchLineId);
        if (h!=null && self.y>h+45 && self.vy>0 && !previous.includes('DOWN') &&
            (run.dived==null || h>run.dived)) {
          run.dived=h;
          return [key,'DOWN'];
        }
      }
      return [key];
    }
    if (!run) {
      const dir=Math.sign(self.x-foe.x);
      if (!exchange?.paid || exchange.groundFire || !foe.invincible || !isStandupRolling(foe) ||
          !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
          self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || self.facing!==dir ||
          held.length || previous.length || !(foe.awakening?.orbs>0) || foe.awakening.remaining ||
          foe.mp<100 || foe.animationTime<.29 || foe.animationTime>.45 ||
          (foe.state.endsWith('_BACK')?-foe.facing:foe.facing)!==dir ||
          self.y-foe.y<200 || self.y-foe.y>285 || Math.abs(self.z-foe.z)>25 ||
          Math.abs(self.x-foe.x)<400 || Math.abs(self.x-foe.x)>650) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const lower=map.lines.find(l=>l.lineId===foe.lineId);
      if (!normalFloor(floor) || !normalFloor(lower)) return null;
      const near=dir>0?floor.start:floor.end,edge=dir>0?lower.end:lower.start;
      if (Math.abs(edge[0]-near[0])>65 || Math.abs(edge[2]-near[2])>25 ||
          Math.abs(near[0]-self.x)>145) return null;
      const chain=runway(map,floor,dir,self);
      if (!chain) return null;
      run={map,frame,start:frame,x:self.x,chain,dir,roll:foe.stateSerial};
    } else if (map!==run.map || frame!==run.frame+1 || frame-run.start>=42 ||
        (self.x-run.x)*run.dir>=480 || (self.x-foe.x)*run.dir<120 ||
        (self.grounded && !run.chain.has(self.lineId)) ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP','RSI_DASH_JUMP_POWER_LANDING'].includes(self.state) ||
        !(isStandupRolling(foe) && foe.stateSerial===run.roll && foe.invincible ||
          ['RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(foe.state) && foe.y<self.y ||
          foe.state==='RSI_HYPER_MODE' && foe.y<self.y)) return reset();
    run.frame=frame;
    const key=run.dir>0?'RIGHT':'LEFT', age=frame-run.start;
    if (age===1) return [];
    if (age===6) return self.state==='RSI_DASH' && !(self.canNotJumpTime>0)?[key,'UP']:reset();
    if (age===13) return self.state==='RSI_DASH_JUMP' && self.vy>0?[key,'DOWN']:reset();
    return [key];
  }
  return {keys,reset};
}
