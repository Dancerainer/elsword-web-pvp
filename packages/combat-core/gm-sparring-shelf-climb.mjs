import {isPortal} from './map-mechanics.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

const jab='RSI_COMBO_Z', launch='RSI_DASH_COMBO_X', slash='RSI_JUMP_COMBO_Z';
const stagger=/^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/;
const edge=(line,sign)=>sign>0?line.end[0]:line.start[0];
const room=(line,x,sign)=>(edge(line,sign)-x)*sign;
const level=(line,z)=>normalFloor(line) && line.start[0]<line.end[0] &&
  Math.abs(line.start[1]-line.end[1])<8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<25;

// The second launch reaches well above the top shelf. A portal ending
// flush with the wall takes the victim out of this lane on the way down.
function clearWall(map,top,sign) {
  if ((sign>0?top.nextLine:top.beforeLine)!==-2) return false;
  const wall=edge(top,sign);
  return !map.lines.some(line=>{
    if (line===top || Math.max(line.start[1],line.end[1])<=top.start[1]+10 ||
        Math.min(line.start[1],line.end[1])>top.start[1]+490 ||
        Math.min(line.start[2],line.end[2])>top.start[2]+35 ||
        Math.max(line.start[2],line.end[2])<top.start[2]-35) return false;
    // Allow for residual drift as the pinned target loses horizontal speed.
    const margin=isPortal(line)?4:30;
    return Math.min(line.start[0],line.end[0])<=wall+margin && Math.max(line.start[0],line.end[0])>=wall-margin;
  });
}

function findClimb(self,foe,map) {
  const sign=self.facing;
  const low=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!level(low,self.z) || room(low,foe.x,sign)<310) return null;
  const step=(y,x)=>map.lines.find(line=>level(line,self.z) &&
    line.start[1]-y>=225 && line.start[1]-y<=250 && room(line,x,-sign)>=0 && room(line,x,sign)>=0);
  // A dash X from body contact carries the victim about 230 units by
  // the rising slash. Leave room behind them for GM's second landing.
  const middle=step(self.y,foe.x), top=middle && step(middle.start[1],foe.x+sign*230);
  if (!top || room(middle,foe.x,sign)<325 || room(top,foe.x,sign)<345 || room(top,foe.x,sign)>410 ||
      room(top,foe.x+sign*230,-sign)<65 || !clearWall(map,top,sign)) return null;
  return {sign,low,middle,top,stage:'lower'};
}

// Each transfer requires a fresh, unguarded command hit. Air X would
// knock a grounded target down. Two rising slashes follow the launch up
// the steps, then the wall gives GM a standing pickup on the return.
export function createGmShelfClimb() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,events,map,previous,paid) {
    if (!route && !paid) return null;
    const kd=foe.knockdown;
    if (foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.inputLock>0 ||
        self.state.startsWith('RSI_DAMAGE_') || foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
        Math.abs(self.z-foe.z)>30 || !(kd?.max>0) || kd.activated || kd.now>=kd.max ||
        events.some(e=>e.actorId===foe.id && (e.type==='manaBreakTriggered' || e.type==='manaBreakConsumed' ||
          e.type==='knockdownTriggered' || e.type==='mapTeleported'))) return reset();
    const contact=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id);
    const hit=contact?.origin?.state;
    if (contact && (contact.guarded || contact.countered || !(contact.amount>0) ||
        contact.origin?.kind!=='character' || contact.origin.skillId!=null || hit!==self.state)) return reset();
    const height=foe.y-self.y, gap=(foe.x-self.x)*self.facing;
    const hurt=stagger.test(foe.state);
    if (!route) {
      if (hit!==jab || !self.grounded || !hurt || foe.grounded || foe.vy>=0 ||
          height<125 || height>195 || gap<30 || gap>110 || kd.now<kd.max*.80 ||
          foe.lastTouchLineId!==self.lineId || kd.now+Math.max(0,kd.pending??0)>=kd.max) return null;
      route=findClimb(self,foe,map);
      if (!route) return null;
    } else if (contact) {
      if (route.stage==='lower' && hit===launch) route.stage='rise';
      else if (route.stage==='rise' && hit===slash) route.stage='transfer';
      else if (route.stage==='transfer' && hit===slash) route.stage='upper';
      else if (route.stage==='upper' && hit===launch) route.stage='fall';
      else if (route.stage==='fall' && hit===jab) route.stage=route.pinned?'upper':'string';
      else if (route.stage==='string' && hit==='ESI_COMBO_ZZZZ') {
        // Chasing this launch with air Z leaves a skill window at the
        // apex. Stay grounded and relaunch from each confirmed pickup.
        route.pinned=true;
        route.stage='fall';
      }
      else if (route.stage!=='string' || !/^ESI_COMBO_Z{2,3}$/.test(hit)) return reset();
      route.confirmed=hit;
    }
    const {sign,stage,low,middle,top}=route;
    const drive=sign>0?'RIGHT':'LEFT';
    const on=(actor,line)=>actor.grounded && actor.lineId===line.lineId;
    if (sign!==self.facing || gap<0 || gap>230 || !map?.lines?.includes(top) ||
        !level(low,self.z) || !level(middle,self.z) || !level(top,self.z) ||
        !hurt && !['RSI_DAMAGE_AIR_UP','RSI_DAMAGE_AIR_FALL'].includes(foe.state) ||
        self.grounded && ![low,middle,top].some(line=>on(self,line)) ||
        foe.grounded && ![low,middle,top].some(line=>on(foe,line))) return reset();
    if (self.hitStop>0 || self.worldStop>0) return [];
    if (stage==='lower' || stage==='upper') {
      const floor=stage==='lower'?low:top;
      if (!hurt || !on(self,floor) && self.state!==slash) return reset();
      if (self.state===slash) return ['DOWN'];
      if (self.state===jab && self.animationTime<.52) return [];
      if (!on(foe,floor) || gap>145 || !clearWall(map,top,sign) ||
          floor===top && room(top,foe.x,sign)>145) return reset();
      if (self.state===launch) return self.animationTime<.20?[]:reset();
      if (self.state==='RSI_DASH' && self.canNotAttackTime>0) return reset();
      if (self.state==='RSI_DASH')
        return self.vx*sign>=650 && self.animationTime>=.005?['X']:[drive];
      if (self.state===jab || self.state==='RSI_JUMP_LANDING') return [drive];
      return previous.includes(drive)?[]:[drive];
    }
    if (stage==='rise' || stage==='fall') {
      if (hurt) return reset();
      if (self.state===launch || self.state==='ESI_COMBO_ZZZZ') return self.animationTime>=.466?[drive]:[];
      if (stage==='fall') {
        if (!on(self,top) || gap>160 || height<15) return reset();
        if (self.state===jab) return self.animationTime<.16?[]:reset();
        if (foe.state!=='RSI_DAMAGE_AIR_FALL' || foe.vy>=0) return [];
        // An overhead platform can briefly be the nearest support during
        // ascent. Require the actual return lane as the target falls.
        if (height>320) return [];
        if (foe.lastTouchLineId!==top.lineId || self.canNotAttackTime>0) return reset();
        // Lead the falling target by the startup of the standing jab.
        const contactHeight=height+foe.vy*.1-20;
        if (contactHeight<20) return reset();
        return contactHeight<=100 && !previous.includes('Z')?['Z']:[];
      }
      if (on(self,low)) return [drive,'UP'];
      if (self.state===slash) return self.animationTime<.13?[drive]:reset();
      if (self.state!=='RSI_JUMP_UP' || foe.vy<0 || self.y>middle.start[1]+65) return reset();
      return self.y>=middle.start[1] && height<=200?[drive,'Z']:[drive];
    }
    if (stage==='transfer') {
      if (!hurt) return reset();
      if (self.state===slash) return ['DOWN'];
      if (!on(foe,top) || gap>155) return reset();
      if (on(self,middle)) return self.canNotJumpTime>0 || previous.includes('UP')?[]:['UP'];
      if (self.state!=='RSI_JUMP_UP' || self.lastTouchLineId!==middle.lineId) return reset();
      return height<=140?['Z']:[drive];
    }
    if (!hurt || !on(self,top) || gap>145 || self.state!==jab && !/^ESI_COMBO_Z{2,4}$/.test(self.state))
      return reset();
    if (self.state!==route.confirmed) return self.animationTime<.35?[]:reset();
    return previous.includes('Z')?[]:['Z'];
  }
  return {keys,reset};
}
