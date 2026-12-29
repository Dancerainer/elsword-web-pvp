import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';

const horizontal = sign => sign > 0 ? 'RIGHT' : 'LEFT';
const airborne = new Set(['RSI_JUMP_UP','RSI_JUMP_DOWN']);
const flat = line => normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.abs(line.start[2]-line.end[2])<=25;

function outerWall(line,map,sign) {
  const edge=(sign>0 ? line.end : line.start)[0];
  const bound=(sign>0 ? map.bounds?.max : map.bounds?.min)?.[0];
  if (Math.abs(edge-bound)<=1 && (sign>0 ? line.nextLine : line.beforeLine)===-2) return edge;
  return null;
}

// The lower floor may have an open endpoint. Require the same continuous
// support under the two fighters and under the far side of the hop.
function stackedWall(self,foe,map,away) {
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  const top=map?.lines?.find(l=>l.lineId===foe.lineId);
  if (!flat(floor) || !flat(top) || top.start[1]-floor.start[1]<225 ||
      top.start[1]-floor.start[1]>260) return null;
  const edge=outerWall(top,map,away);
  if (edge==null || Math.abs((away>0?floor.end:floor.start)[0]-edge)>1 ||
      surfaceBelow(map,foe.x,top.start[1],foe.z,25)!==floor ||
      surfaceBelow(map,self.x,top.start[1],self.z,25)!==floor ||
      surfaceBelow(map,edge-20*away,top.start[1],self.z,25)!==floor) return null;
  return (edge-self.x)*away;
}

function canHop(foe,profile,frames=18) {
  const pose=profile?.(foe)?.states?.[foe.state];
  const duration=pose?.clip?.durationSeconds;
  if (!(duration>0)) return false;
  const left=(duration-Math.max(.03,duration/10)-foe.animationTime)/actionAnimationSpeed(foe,pose);
  // Stay below the ceiling. The fast fall begins on the first airborne
  // frame and needs enough time to clear the apex before a wakeup.
  return left>=frames/60;
}

// A short side shelf may overlap both a lower landing and a higher
// return deck. A lateral step can run straight off its inner lip.
// Keep the same takeoff point for the final awakening dodge.
function shortRise(self,foe,map,advantage,combatProfile) {
  if (!map?.lines || !advantage.protected || foe.professionId!=='RF' || !foe.invincible || !foe.grounded ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || !foe.awakening?.orbs || foe.awakening.remaining ||
      self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 || self.downForce ||
      Math.abs(self.vx)>1 || !(self.mp<self.manaBreak?.minimumCharge) ||
      !(foe.mp>=2*foe.manaBreak?.minimumCharge) || Math.abs(self.x-foe.x)>75 ||
      !canHop(foe,combatProfile,36)) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  const lower=map?.lines?.find(l=>l.lineId===foe.lineId);
  const upper=surfaceBelow(map,self.x,self.y+280,self.z,25);
  if (![floor,lower,upper].every(flat) || self.y-foe.y<220 || self.y-foe.y>260 ||
      surfaceBelow(map,self.x,self.y,self.z,25)!==lower) return null;
  const rise=upper.start[1]-self.y;
  const overlap=Math.min(upper.end[0],floor.end[0])-Math.max(upper.start[0],floor.start[0]);
  const lip=Math.min(self.x-floor.start[0],floor.end[0]-self.x);
  if (rise<220 || rise>260 || overlap<30 || overlap>90 || lip<0 || lip>25) return null;
  return {floor:self.lineId,ceiling:upper.start[1],serial:foe.stateSerial,map};
}

export function createRfStackedReturn(combatProfile) {
  let hop, retreat, climb;
  function reset(){hop=retreat=climb=null;}
  function keys(self,foe,map,tick,previous,advantage,drill) {
    const lastHop=hop, lastRun=retreat, lastClimb=climb;
    reset();
    if (!advantage?.paid || advantage.groundFire ||
        foe.skillId!=null || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.superArmor || foe.superArmor || Math.abs(foe.z-self.z)>25) return null;
    const away=Math.sign(self.x-foe.x), gap=Math.abs(self.x-foe.x);
    if (lastHop?.ceiling!=null) {
      if (lastHop.map!==map || tick!==lastHop.tick+1 || tick-lastHop.start>16 ||
          !advantage.protected || !foe.invincible || foe.stateSerial!==lastHop.serial ||
          self.lastTouchLineId!==lastHop.floor || self.grounded || self.downForce ||
          self.state!=='RSI_JUMP_UP' || self.vy<=0 || self.y>=lastHop.ceiling) return null;
      hop={...lastHop,tick};
      return ['DOWN'];
    }
    const rise=!previous.length && shortRise(self,foe,map,advantage,combatProfile);
    if (rise) {
      hop={...rise,start:tick,tick};
      return ['UP'];
    }

    if (!away) return null;
    // Against an awakening-ready knight pinned against the outer wall,
    // dropping late puts Raven under a descending Z. Leave on the visible
    // wake-up and coast onto the inner shelf with room for a dash jump.
    if (lastClimb && lastClimb.tick+1===tick && lastClimb.away===away &&
        lastClimb.map===map && tick-lastClimb.start<=55 && gap>245) {
      const {shelf,origin}=lastClimb;
      if (self.grounded) {
        if (self.lineId!==shelf.lineId || self.state!=='RSI_JUMP_LANDING') return null;
        climb={...lastClimb,tick};
        return [];
      }
      if (!airborne.has(self.state) || self.lastTouchLineId!==origin) return null;
      climb={...lastClimb,tick};
      const edge=(away>0?shelf.start:shelf.end)[0];
      // Release after clearing the lip with enough horizontal speed to
      // coast onto it. A held direction carries RF beyond jab range.
      if (self.y>=shelf.start[1]+80 && (edge-self.x)*away<=25) climb.coast=true;
      return climb.coast ? [] : [horizontal(away)];
    }
    if (advantage.protected && self.state==='RSI_WAIT' && self.grounded && !previous.length &&
        self.canNotJumpTime<=0 && self.mp>=2*self.manaBreak?.minimumCharge &&
        foe.professionId==='LK' && foe.grounded && foe.invincible && foe.facing===-away &&
        foe.awakening?.orbs>0 && !foe.awakening.remaining && foe.mp<foe.manaBreak?.minimumCharge &&
        (foe.state==='RSI_DAMAGE_STANDUP_FRONT' || foe.state==='ESSI_STANDUP_ROLLING_BACK_FRONT') &&
        foe.lineId===self.lineId && gap>=395 && gap<=485) {
      const source=map?.lines?.find(l=>l.lineId===self.lineId);
      const end=flat(source)?outerWall(source,map,-away):null;
      const at=d=>surfaceBelow(map,self.x+away*d,self.y+330,self.z,25);
      const shelf=at(250);
      const lower=surfaceBelow(map,self.x,self.y,self.z,25);
      const offset=shelf && ((away>0?shelf.start:shelf.end)[0]-self.x)*away;
      if (end!=null && Math.abs(end-foe.x)<=15 && flat(shelf) && flat(lower) &&
          self.y-lower.start[1]>=225 && self.y-lower.start[1]<=255 &&
          shelf.start[1]-self.y>=225 && shelf.start[1]-self.y<=255 &&
          offset>=130 && offset<=170 && [190,300,430,530].every(d=>at(d)===shelf)) {
        climb={start:tick,tick,away,shelf,origin:self.lineId,map};
        return ['UP'];
      }
    }
    // A backward roll into the upper wall leaves the knight in place
    // with protection through the drop. Leave the landing lane below
    // and let an existing dash coast before turning back.
    if ((foe.professionId==='LK' || foe.professionId==='GM') &&
        self.grounded && (self.state==='RSI_WAIT' || self.state==='RSI_WALK' ||
          self.state==='RSI_DASH' && self.facing===away) &&
        foe.grounded && foe.invincible && foe.facing===away &&
        /^(?:ESSI|ESI)_STANDUP_ROLLING_FRONT_BACK$/.test(foe.state) &&
        gap>=45 && gap<300 && foe.mp<foe.manaBreak?.minimumCharge) {
      const room=stackedWall(self,foe,map,-away);
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (room!=null && floor && Math.abs(room-gap)<=18 && floor.end[0]-floor.start[0]>=650)
        return [horizontal(away)];
    }
    if (foe.professionId!=='LK') return null;
    if (lastHop && lastHop.tick+1===tick && lastHop.away===away && !self.grounded &&
        airborne.has(self.state) && foe.stateSerial===lastHop.serial && foe.invincible &&
        foe.lineId===lastHop.top && tick-lastHop.start<=25) {
      hop={...lastHop,tick};
      return ['DOWN'];
    }
    if (!self.grounded || self.lineId==null || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return null;
    const out=horizontal(away);
    // A spring launch can cross the caster's entire vertical reach during
    // Drill startup. Give ground, then turn back under the high arc.
    if (foe.state==='RSI_JUMP_UP' && !foe.grounded && foe.vx*away>300 &&
        foe.facing===away && !foe.invincible && !(foe.forceInvincible>0)) {
      if (lastRun && lastRun.tick+1===tick && lastRun.floor===self.lineId &&
          lastRun.serial===foe.stateSerial && lastRun.away===away && foe.vy>0 &&
          self.state==='RSI_WALK' && self.facing===away && (lastRun.edge-self.x)*away>50) {
        retreat={...lastRun,tick};
        return [out];
      }
      if (self.facing!==-away || self.state!=='RSI_WALK' || self.vx*away>=0 ||
          gap<320 || gap>470 || foe.vy<2500 || foe.y>self.y || foe.y+foe.vy/60<self.y ||
          !drill()) return null;
      const top=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!flat(top) || surfaceBelow(map,foe.x,self.y,foe.z,25)?.lineId!==foe.lastTouchLineId) return null;
      const edge=outerWall(top,map,away);
      if (edge==null || (edge-self.x)*away<200 || (edge-self.x)*away>420) return null;
      retreat={tick,away,serial:foe.stateSerial,floor:self.lineId,edge};
      return [out];
    }
    if (!foe.awakening?.orbs || foe.awakening.remaining>0 || foe.mp>=70 ||
        foe.facing!==away || foe.lineId==null || foe.lineId===self.lineId || gap>520) return null;
    if (foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' && foe.grounded && foe.invincible) {
      const room=stackedWall(self,foe,map,away);
      if (room==null || room<10 || room>445 || gap+room<400 || gap+room>520) return null;
      if (room>Math.max(25,Math.abs(self.vx)/60+10)) return [out];
      if (self.state==='RSI_WALK') return [];
      if (self.vx===0 && self.canNotJumpTime<=0 && !previous.includes('UP') && canHop(foe,combatProfile)) {
        hop={start:tick,tick,away,serial:foe.stateSerial,top:foe.lineId};
        return ['UP'];
      }
    }
    // Turn on the actual drop, then recheck protection, direction, cost
    // and the landing floor before committing to the armored intercept.
    if (foe.state==='RSI_JUMP_DOWN' && !foe.grounded && foe.lastTouchLineId===self.lineId &&
        !foe.invincible && !(foe.forceInvincible>0) && foe.vx*away>300 && foe.vy<=0 &&
        foe.y-self.y>165 && foe.y-self.y<=210 && gap>=60 && gap<=145) {
      const room=stackedWall(self,foe,map,away);
      if (room==null || room<10 || room>35) return null;
      const key=drill();
      if (key && !previous.includes(key)) return self.facing===away ? [horizontal(-away)] : [key];
    }
    return null;
  }
  return {keys,reset};
}
