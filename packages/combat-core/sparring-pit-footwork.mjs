import {BUNGEE_WAIT,isBungee,midpoint} from './map-mechanics.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const idle=actor=>actor.grounded && (actor.state==='RSI_WAIT'||actor.state==='ESSI_SWORD_WAIT');
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8;
const highEnough=(line,actor)=>flat(line) && Math.abs(actor.z-line.start[2])<=25 &&
  Math.abs(actor.z-line.end[2])<=25 && Math.min(actor.x-line.start[0],line.end[0]-actor.x)>=50;
const edge=(line,sign)=>sign>0?line.end[0]:line.start[0];

// A predicted fall can be interrupted. Take only the first safe step until
// the map actually locks the other fighter on the pit line.
function findRoute(self,foe,map) {
  if (!idle(self) || self.canNotJumpTime>0 || self.lineId==null || Math.abs(self.vx)>35) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor)) return null;
  const pitId=foe.mapMechanics?.bungeeLineId;
  const pit=pitId!=null ? map.lines.find(l=>l.lineId===pitId) :
    !foe.grounded && foe.vy<0 && foe.state==='RSI_DAMAGE_AIR_DOWN_INVINCIBLE' ?
      surfaceBelow(map,foe.x,foe.y,foe.z) : null;
  if (!isBungee(pit) || pit.nativeFields?.TELEPORT_LINE==null) return null;
  const deck=map.lines.find(l=>l.lineId===pit.nativeFields.TELEPORT_LINE);
  if (!highEnough(deck,self)) return null;
  const [center,height]=midpoint(deck);
  const sign=Math.sign(self.x-center);
  if (Math.abs(self.x-center)<680 || Math.abs(self.x-center)>1050) return null;
  if (floor!==deck && (height-self.y<160 || height-self.y>285 ||
      (edge(floor,-sign)-self.x)*-sign>200 || (edge(floor,-sign)-self.x)*-sign<0 ||
      surfaceBelow(map,self.x,height,self.z)!==floor)) return null;
  if (floor===deck && pitId==null) return null;
  const needed=floor===deck ? .95 : 1.6;
  if (pitId!=null && foe.mapMechanics.bungeeElapsed>BUNGEE_WAIT-needed) return null;
  const top=surfaceBelow(map,self.x,height+355,self.z);
  if (!highEnough(top,self) || top.start[1]-height<230 || top.start[1]-height>320 ||
      surfaceBelow(map,self.x,top.start[1],self.z)!==deck) return null;
  return {sign,pit,deck,top,locked:pitId!=null,stage:floor===deck?'climb':'first'};
}

function canFeint(self,top,map) {
  if (self.lineId!==top.lineId || surfaceBelow(map,self.x,self.y+380,self.z)!==top) return false;
  if (highEnough(top,self)) return true;
  const side=self.x<midpoint(top)[0]?-1:1;
  return track(self,map,side,125);
}

// Never dash over a gap. Include a slope only when both ends agree
// on the link and the elevation changes continuously within this lane.
function track(self,map,sign,required=800) {
  let floor=map.lines.find(l=>l.lineId===self.lineId);
  for(let i=0;floor && i<map.lines.length;i++) {
    if (!normalFloor(floor) || Math.abs(floor.start[2]-self.z)>25 || Math.abs(floor.end[2]-self.z)>25 ||
        Math.abs(floor.start[1]-floor.end[1])>.4*(floor.end[0]-floor.start[0])) break;
    if ((edge(floor,sign)-self.x)*sign>=required) return true;
    floor=joinedFloor(map,floor,sign);
  }
  return false;
}

export function createSparringPitFootwork() {
  let trip;
  function reset(){trip=null;return null;}
  function keys(self,foe,map,tick,previous,advantage) {
    if (!advantage?.paid || advantage.groundFire || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.pendingDown || self.manaBreak?.active || Math.abs(self.z-foe.z)>35) return reset();
    if (!trip) {
      if (previous.includes('UP') || foe.skillId!=null) return null;
      const plan=findRoute(self,foe,map);
      if (!plan) return null;
      trip={...plan,start:tick,last:tick,jump:tick};
      return ['UP'];
    }
    const {sign,pit,deck,top}=trip;
    const lock=foe.mapMechanics?.bungeeLineId;
    if (tick!==trip.last+1 || tick-trip.start>380 || ![pit,deck,top].every(l=>map.lines.includes(l)) ||
        !flat(deck) || !flat(top) || !isBungee(pit) || (lock!=null && lock!==pit.lineId) ||
        (foe.skillId!=null && foe.skillId!==21218)) return reset();
    trip.last=tick;
    if (lock===pit.lineId) trip.locked=true;
    else if (!trip.locked && (foe.grounded || foe.vy>=0 || surfaceBelow(map,foe.x,foe.y,foe.z)!==pit)) return reset();
    const left=BUNGEE_WAIT-(foe.mapMechanics?.bungeeElapsed??0);
    const gap=(self.x-foe.x)*sign;
    const key=sign>0?'RIGHT':'LEFT';

    // Start the fast fall with the slash. Waiting for the hit spark can
    // give a rising opponent a grounded skill frame before the landing Z.
    // Release Down on contact with the shelf so ordinary confirms take over.
    if (trip.stage==='slash') {
      if (self.grounded || self.state!=='RSI_JUMP_COMBO_Z' || self.vy>=0 ||
          surfaceBelow(map,self.x,self.y+12,self.z)!==top) return reset();
      return ['DOWN'];
    }

    if (trip.runout) {
      // The last rebound carries across the crest. Leave steering to
      // normal spacing, then recheck the runway if the chase continues.
      if (!foe.superArmor || foe.vx*sign<0 || tick-trip.runout>45) return reset();
      if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? null : reset();
      reset();
      if (self.state==='RSI_DASH' && self.facing===sign && !(self.canNotJumpTime>0) &&
          foe.state==='RSI_DASH_JUMP' && gap>350 && gap<850 && !previous.includes('UP') &&
          track(self,map,sign)) return [key,'UP'];
      return null;
    }
    if (trip.sprint) {
      const age=tick-trip.sprint;
      if (!foe.superArmor || gap<200 || gap>1050 || age>24 || foe.vx*sign<0) return reset();
      if (age===1) return [];
      if (age===2) return [key];
      if (age<=5 && self.state==='RSI_DASH' && self.facing===sign && self.grounded &&
          !(self.canNotJumpTime>0) && !previous.includes('UP')) return [key,'UP'];
      if (self.grounded || self.state!=='RSI_DASH_JUMP') return reset();
      if (self.stateSerial!==trip.serial) {
        if (++trip.arcs>2) {
          trip.runout=tick;
          return null;
        }
        Object.assign(trip,{serial:self.stateSerial,launchY:self.y,dived:false,queued:false});
      }
      if (!trip.dived && self.vy>0 && self.y-trip.launchY>70) {
        trip.dived=true;
        return [key,'DOWN'];
      }
      // Queue Up while still airborne. Waiting for the impact frame
      // leaves the fighter in the power landing instead of rebounding.
      if (trip.dived && !trip.queued && self.downForce && self.vy<0) {
        trip.queued=true;
        return [key,'UP'];
      }
      return [key];
    }
    if (trip.dash) {
      const age=tick-trip.dash;
      if (age===1) return [];
      if (age===2) return [key];
      if (age<=5 && self.state==='RSI_DASH' && self.facing===sign && !(self.canNotJumpTime>0))
        return [key,'UP'];
      if (self.state==='RSI_DASH_JUMP' && !self.grounded)
        return (self.x-trip.x)*sign<(trip.run?400:190)?[key]:[];
      if (self.state==='RSI_DASH_JUMP_LANDING') return [];
      if (!idle(self)) return reset();
      if (trip.run) {
        if (!foe.superArmor || foe.vx*sign<=0 || gap<450 || gap>950 ||
            self.canNotJumpTime>0 || !track(self,map,sign,1150)) return reset();
        trip.sprint=tick;
        trip.arcs=0;
        return [key];
      }
      trip.dash=null;
      trip.ready=true;
    }
    if (trip.stage==='catch') {
      // Wait for the actual jump. Do not swing at a protected command,
      // a change of direction or a dash that stays below the platform.
      if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) || foe.superArmor ||
          foe.skillId!=null || gap<0 || gap>875 || self.facing!==-sign) return reset();
      if (!foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.vx*sign>0 &&
          self.vy<0 && gap<=320 && self.y-foe.y>0 && self.y-foe.y<=680 &&
          !foe.invincible && !(foe.forceInvincible>0)) {
        if (foe.professionId==='GM' && highEnough(top,self) &&
            surfaceBelow(map,self.x,self.y,self.z)===top) {
          trip.stage='slash';
          return ['DOWN','Z'];
        }
        reset();
        return ['Z'];
      }
      if (foe.vx*sign<0 || foe.state!=='RSI_DASH' && foe.state!=='RSI_DASH_JUMP') return reset();
      return [];
    }
    if (['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(self.state)) return [];
    const correcting=trip.adjust && self.grounded && self.state==='RSI_WALK';
    if ((!idle(self) && !correcting) || self.canNotJumpTime>0 || previous.includes('UP')) return reset();
    if (trip.stage==='first') {
      if (self.lineId!==deck.lineId) return reset();
      if (trip.locked && lock==null) return reset();
      // GM can slide during the first landing. Move under the shelf
      // while the opponent is locked, then release before jumping so
      // walking momentum cannot carry the next landing over its lip.
      if (trip.adjust || !highEnough(top,self)) {
        if (lock==null || left<1 || !highEnough(deck,self)) return reset();
        const toward=Math.sign(midpoint(top)[0]-self.x);
        if (!trip.adjust) trip.adjust={since:tick,toward};
        if (tick-trip.adjust.since>15 || toward!==trip.adjust.toward) return reset();
        if (Math.min(self.x-top.start[0],top.end[0]-self.x)<85) {
          if (surfaceBelow(map,self.x+toward*80,top.start[1],self.z)!==deck) return reset();
          return [toward>0?'RIGHT':'LEFT'];
        }
        if (correcting) return [];
        if (!highEnough(top,self)) return reset();
        trip.adjust=null;
      }
      if (!trip.locked || left>1.5) return [];
      if (lock==null || left<.8) return reset();
      trip.stage='climb';
      trip.jump=tick;
      return ['UP'];
    }
    if (!trip.ready && self.lineId!==top.lineId) return reset();
    if (lock!=null) {
      // A single feint above the landing deck keeps the fighter moving
      // through the return without drifting over the edge.
      const lead=trip.jump===trip.start ? .75 : .25;
      if (trip.stage==='climb' && tick-trip.jump>=62 && left<=lead &&
          left>=.1 && canFeint(self,top,map)) {
        trip.stage='feint';
        return ['UP'];
      }
      return [];
    }
    if (!trip.locked || (foe.lineId??foe.lastTouchLineId)!==deck.lineId || gap<0) return reset();
    if (self.professionId==='GM' && foe.professionId==='LK') {
      const prepare=foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' && foe.animationTime>=.7;
      // Move onto the incline before a returning knight activates Iron
      // Body, then take another dash jump if the armored rush continues.
      const run=foe.superArmor && foe.state==='RSI_DASH' && foe.vx*sign>0 && gap<=1100;
      if ((prepare&&!trip.ready || run) && track(self,map,sign)) {
        Object.assign(trip,{dash:tick,x:self.x,run});
        return [key];
      }
      if (!advantage.protected && !foe.superArmor) return reset();
    }
    if (!trip.ready && self.professionId==='LK' && !foe.superArmor && self.facing===-sign &&
        foe.state==='RSI_DASH' && foe.vx*sign>0 && gap>=540 && gap<=810 &&
        foe.forceInvincible<=.25 && canFeint(self,top,map)) {
      trip.stage='catch';
      return ['UP'];
    }
    return advantage.protected ? [] : reset();
  }
  return {keys,reset};
}
