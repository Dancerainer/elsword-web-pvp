import {normalFloor,surfaceBelow,joinedFloor} from './sparring-lane-navigation.mjs';
import {breakCounterThreat} from './sparring-break-standup.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {isPortal} from './map-mechanics.mjs';

const flat=line=>normalFloor(line) && !isPortal(line) && Math.abs(line.end[1]-line.start[1])<6 &&
  Math.abs(line.end[2]-line.start[2])<20;
const key=s=>s>0?'RIGHT':'LEFT';
const riseDirection=actor=>isStandupRolling(actor) && actor.state.endsWith('_BACK')?-actor.facing:actor.facing;
const edge=(line,s)=>line[s>0?'end':'start'][0];
const support=(map,self,d,h)=>surfaceBelow(map,self.x+d,self.y+h,self.z,20);

// Follow the dash onto the outside ledge instead of turning back
// into X Crash. At the apex, allow a return towards the higher deck.
function turnAbove(self,foe,map,dir,gap) {
  if (self.professionId!=='GM' || foe.professionId!=='RF' || self.state!=='RSI_DASH' ||
      foe.state!=='RSI_DASH' || self.facing!==dir || foe.facing!==dir || self.vx*dir<620 || foe.vx*dir<1000 ||
      gap<580 || gap>760 || foe.y-self.y<95 || foe.y-self.y>200 ||
      !(foe.awakening?.orbs>0) || foe.awakening.remaining>0 || foe.mp<80 ||
      foe.cooldowns?.[24010]>0 || !foe.loadout?.some(s=>s?.skillId===24010)) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || joinedFloor(map,floor,-dir)?.lineId!==foe.lineId) return null;
  const at=(d,h)=>support(map,self,d*dir,h);
  const shelf=at(410,310),cap=at(0,540);
  if (!flat(shelf) || !flat(cap) || Math.abs(shelf.start[1]-self.y-240)>8 ||
      Math.abs(cap.start[1]-shelf.start[1]-240)>8 || at(310,310)!==shelf || at(540,310)!==shelf ||
      at(170,540)!==cap || at(-135,540)!==cap ||
      (edge(floor,dir)-edge(shelf,-dir))*dir<20) return null;
  return {kind:'swing',dir,shelf};
}

// A short upper platform gives no clearance if Raven rolls towards
// its edge. Jump before he can freeze the takeoff. Steer into the
// next ledge, then coast to leave enough room to turn on landing.
function balcony(self,foe,map,dir,gap) {
  if (self.professionId!=='GM' || foe.professionId!=='RF' || self.state!=='ESSI_SWORD_WAIT' ||
      !foe.invincible || !isStandupRolling(foe) || foe.awakening.remaining>0 || !foe.awakening.orbs ||
      gap<550 || gap>970 || riseDirection(foe)!==dir ||
      Math.abs(self.y-foe.y-240)>8 || foe.animationTime>.55) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const base=map.lines.find(l=>l.lineId===foe.lineId);
  const at=(d,h)=>support(map,self,-d*dir,h);
  const shelf=at(340,275);
  if (!flat(floor) || !flat(base) || !flat(shelf) || at(0,-10)!==base ||
      Math.abs(shelf.start[1]-self.y-240)>8 || at(270,275)!==shelf || at(430,275)!==shelf ||
      (edge(floor,dir)-self.x)*dir>150 || Math.abs(edge(floor,-dir)-edge(shelf,dir))>15) return null;
  const jump=(self.x-edge(shelf,dir))*dir;
  if (jump<185 || jump>265) return null;
  return {kind:'climb',dir,shelf};
}

// A roll's displacement comes from its animation, not horizontal
// velocity. Start the low hops directly from an existing dash.
function flee(self,foe,map,dir,gap) {
  if (self.professionId!=='RF' || foe.professionId!=='GM' || self.state!=='RSI_DASH' ||
      self.facing!==dir || !foe.invincible || self.lineId!==foe.lineId || !isStandupRolling(foe) ||
      riseDirection(foe)!==dir ||
      breakCounterThreat(foe)==='command' || gap>1050) return null;
  const line=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(line) || (edge(line,dir)-self.x)*dir<1260 ||
      [0,315,630,945,1260].some(d=>support(map,self,dir*d,350)!==line)) return null;
  return {kind:'sprint',dir,line};
}

// Chase the next ledge while a cornered Raven is down. Once he
// commits to the climb, vary the gap and meet the second jump.
export function createGmStairReturn() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous,wanted,exchange) {
    if (self.professionId!=='GM' || foe.professionId!=='RF' || !map?.lines || self.hitStop || self.worldStop ||
        self.inputLock || self.skillId!=null || foe.skillId!=null || foe.worldStop || foe.hitStop ||
        self.hp<=0 || foe.hp<=0 || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.buffControls?.inputBlock || Math.abs(self.z-foe.z)>15 || foe.superArmor ||
        exchange?.groundFire || self.manaBreak?.pendingDown || foe.state==='RSI_HYPER_MODE' ||
        wanted.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!route) {
      if (!exchange?.paid || self.downForce || !self.grounded || !foe.grounded || self.state!=='ESSI_SWORD_WAIT' ||
          self.canNotJumpTime>0 || previous.length ||
          self.lineId==null || foe.lineId==null || !foe.loadout?.some(s=>s?.skillId===24010) ||
          !foe.state.startsWith('RSI_DAMAGE_DOWN_') ||
          !(foe.awakening?.remaining>0) || foe.mp>116 || foe.cooldowns?.[24010]>0) return null;
      // A second awakening can still freeze the wall exit after a
      // costly break. Keep the meter check on separated platforms.
      if (foe.mp<45 && (self.lineId!==foe.lineId || breakCounterThreat(foe)!=='awakening')) return null;
      const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
      const floor=map.lines.find(l=>l.lineId===self.lineId),base=map.lines.find(l=>l.lineId===foe.lineId);
      const at=(d,h)=>support(map,self,d*dir,h);
      if (!flat(floor) || !flat(base)) return null;
      // At the wall, jump from the same step and skim under the next
      // shelf. Reserve the full runway before committing to low hops.
      if (floor===base) {
        const top=at(640,275),shelf=at(820,520);
        if (wanted.length!==1 || wanted[0]!==key(dir) || self.facing!==-dir || !foe.invincible ||
            gap<55 || gap>90 || foe.mp>75 || foe.stateTime>.06 || Math.abs(edge(floor,-dir)-foe.x)>15 ||
            !flat(top) || !flat(shelf) || Math.abs(top.start[1]-self.y-240)>8 ||
            Math.abs(shelf.start[1]-top.start[1]-240)>8 ||
            at(500,275)!==floor || at(650,30)!==floor || at(2100,275)!==top) return null;
        route={map,dir,wall:true,foe:foe.id,base,floor,top,tick,start:tick};
        return wanted;
      }
      if (wanted.length || Math.abs(self.y-foe.y-240)>8) return null;
      // A shorter run-up works when he cannot afford X Crash yet.
      // Starting closer to the next shelf requires earlier braking.
      const close=dir===-self.facing && foe.mp<70 && gap>=260 && gap<=310;
      if (!close && (dir!==self.facing || gap<220 || gap>278 || foe.mp<80)) return null;
      const top=at(420,275);
      if (!flat(top) || Math.abs(edge(base,-dir)-foe.x)>(close?75:20) ||
          Math.abs(top.start[1]-self.y-240)>8 || at(close?240:320,275)!==floor ||
          at(375,275)!==top || at(750,275)!==top || at(close?440:500,30)!==floor ||
          (edge(floor,dir)-self.x)*dir>620) return null;
      route={map,dir,close,foe:foe.id,base,floor,top,tick,start:tick};
      return [key(dir)];
    }
    if (map!==route.map || foe.id!==route.foe || tick!==route.tick+1 || tick-route.start>(route.paceLimit?210:route.wall?150:125)) return reset();
    route.tick=tick;
    const {dir,base,floor,top}=route,gap=(self.x-foe.x)*dir;
    if (gap<=0 || gap>(route.hopping?1250:830) || gap<45 && (!route.close || !route.landed)) return reset();
    const go=key(dir),back=key(-dir);
    if (!route.inAir) {
      if (self.lineId!==floor.lineId || !foe.state.startsWith('RSI_DAMAGE_DOWN_')) return reset();
      if (self.state==='RSI_WALK' && previous.includes(go)) return [];
      if (self.state==='ESSI_SWORD_WAIT' && !previous.includes(go)) return [go];
      if (self.state!=='RSI_DASH' || self.canNotJumpTime>0) return reset();
      if (route.wall && (edge(top,-dir)-self.x)*dir>455) return [go];
      route.inAir=true;
      return [go,'UP'];
    }
    if (!route.landed) {
      if (self.state==='RSI_DASH_JUMP') {
        if (self.vx*dir<300 || self.y<floor.start[1]-20) return reset();
        const brake=route.wall ? self.vy<200 : self.y>top.start[1] || route.close && self.vy<2000;
        if (brake) route.brake=true;
        return route.brake?[]:[go];
      }
      if (self.state!=='RSI_DASH_JUMP_LANDING' || self.lineId!==top.lineId) return reset();
      route.landed=true;
    }
    if (route.hopping && self.state==='RSI_DASH_JUMP') {
      if (!foe.invincible || self.lastTouchLineId!==top.lineId || self.vx*dir<=0 ||
          (edge(top,dir)-self.x)*dir<400) return reset();
      if (self.downForce && previous.includes('DOWN')) return [go,'UP'];
      if (self.vy>0 && self.y-top.start[1]>=65 && !previous.includes('DOWN')) return [go,'DOWN'];
      return [go];
    }
    if (self.lineId!==top.lineId || !self.grounded) return reset();
    if (self.state==='RSI_DASH_JUMP_LANDING') return [];
    if (route.wall) {
      if (foe.lineId!==base.lineId ||
          !['RSI_WALK','ESSI_SWORD_WAIT','RSI_DASH','RSI_DASH_END'].includes(self.state)) return reset();
      const rolling=isStandupRolling(foe),toward=rolling && riseDirection(foe)===dir;
      if (!route.hopping && !toward && !foe.state.startsWith('RSI_DAMAGE_DOWN_')) {
        // Stay on the upper step through a stationary rise or a roll
        // into the wall. Use a shorter turn against a wake-up slash.
        const slash=foe.state.startsWith('RSI_STANDUP_ATTACK_');
        if (!rolling && !slash && !foe.state.startsWith('RSI_DAMAGE_STANDUP_') &&
            !(route.paceLimit && (foe.state==='RSI_WAIT' || foe.state==='RSI_WALK'))) return reset();
        route.paceLimit??=slash?155:170;
      } else if (!foe.invincible || route.hopping && !toward) return reset();
      // Turn back above the wall until the roll commits. Re-tap
      // away from the wall and stay below the next shelf.
      if (!route.hopping) {
        const room=(self.x-edge(top,-dir))*dir;
        // Walk far enough to clear the double-tap window between turns.
        if (room>=(route.paceLimit??170)) route.returning=true;
        if (room<=(route.paceLimit?45:70)) route.returning=false;
        if (!toward || foe.animationTime<.04) return [route.returning?back:go];
        if (room<65 || room>110 || gap<630 || gap>755) return reset();
        route.hopping=true;
        return [];
      }
      if (!previous.includes(go)) return [go];
      if (!route.retap) {route.retap=true;return [];}
      if (self.state!=='RSI_DASH' || self.canNotJumpTime>0) return reset();
      return [go,'UP'];
    }
    if (!['RSI_WALK','ESSI_SWORD_WAIT','RSI_DASH'].includes(self.state)) return reset();
    // Face the roll and turn in a narrower band above the first
    // jump. Release control when he lands or starts a different attack.
    if (isStandupRolling(foe) || foe.state==='RSI_WAIT') {
      if (foe.lineId!==base.lineId || riseDirection(foe)!==dir || gap>480) return reset();
      if (route.close && gap<145) route.near=true;
      if (route.near && gap>=178) route.inward=true;
      return [route.inward?back:go];
    }
    const rising=foe.state==='RSI_JUMP_UP';
    if ((!rising && foe.state!=='RSI_JUMP_DOWN') || foe.y>=self.y-80 || Math.abs(foe.vx)>=100)
      return reset();
    if (route.close) {
      // Wait for the crest before peeling away. An early turn puts
      // Raven on the upper floor between two aerial slashes.
      if (self.y-foe.y<140) route.inward=false;
      return [route.inward?back:go];
    }
    if (gap>=280) route.inward=true;
    if (rising && gap<180) route.inward=false;
    return [route.inward?back:go];
  }
  return {keys,reset};
}

export function createPaidEscape() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (!map?.lines || !exchange?.paid || exchange.groundFire || self.hitStop || self.worldStop ||
        self.inputLock || self.skillId!=null || self.hp<=0 || foe.hp<=0 || self.buffControls?.jumpBlock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_') ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
        Math.abs(self.z-foe.z)>20 || plan && (plan.target!==foe.id || plan.map!==map ||
        tick!==plan.last+1 || tick-plan.start>56)) return reset();
    const dx=self.x-foe.x,sign=Math.sign(dx),gap=Math.abs(dx);
    if (!plan) {
      if (!self.grounded || !foe.grounded || !sign || self.lineId==null || foe.lineId==null ||
          self.downForce || self.canNotJumpTime>0 || previous.includes('UP') || self.superArmor ||
          self.invincible || foe.skillId!=null || foe.superArmor || held.length>1) return null;
      let route;
      if (!exchange.protected && held[0]===key(-sign)) route=turnAbove(self,foe,map,sign,gap);
      if (exchange.protected && held[0]===key(sign)) route=flee(self,foe,map,sign,gap);
      if (exchange.protected && !held.length && !previous.length) route=balcony(self,foe,map,sign,gap);
      if (!route) return null;
      plan={...route,map,target:foe.id,start:tick,last:tick};
      return plan.kind==='climb'?['UP']:[key(sign),'UP'];
    }
    plan.last=tick;
    const {kind,dir}=plan,go=key(dir);
    if (kind==='climb') {
      if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
          foe.skillId!=null || foe.state==='RSI_HYPER_MODE' || self.y-foe.y<210 ||
          held.some(k=>!['RIGHT','LEFT'].includes(k))) return reset();
      if ((edge(plan.shelf,dir)-self.x)*dir>=12) return reset();
      return [key(-dir)];
    }
    if (sign!==dir || foe.skillId!=null || foe.state==='RSI_HYPER_MODE' ||
        held.some(k=>!['RIGHT','LEFT','UP','DOWN'].includes(k))) return reset();
    // Cancel the dive on the next input. Once the roll is ending,
    // turn on the cancel and land ready to meet a skill pursuit.
    if (kind==='sprint' && self.downForce && previous.includes('DOWN')) {
      if ((foe.invincible && isStandupRolling(foe) && foe.animationTime<.85) ||
          (foe.mp<(foe.wayOfSword?.state===2?56:70) && breakCounterThreat(foe)==='awakening')) return [go,'UP'];
      plan.turn=tick;
      return [key(-dir),'UP'];
    }
    if (plan.turn) {
      if (self.state!=='RSI_JUMP_DOWN') return reset();
      if (tick===plan.turn+1) return [];
      reset();
      return [key(-dir)];
    }
    if (kind==='swing') {
      if (self.state!=='RSI_DASH_JUMP' || self.vy<0 || self.vx*dir<=0 ||
          (edge(plan.shelf,dir)-self.x)*dir<180) return reset();
      return [go];
    }
    if (!exchange.protected || !foe.invincible) return reset();
    if (self.state!=='RSI_DASH_JUMP' || self.lastTouchLineId!==plan.line.lineId ||
        self.vx*dir<=0 || (edge(plan.line,dir)-self.x)*dir<375 || gap>=1170) return reset();
    if (self.vy>0 && self.y-plan.line.start[1]>=65 && !previous.includes('DOWN')) return [go,'DOWN'];
    return [go];
  }
  return {keys,reset};
}
