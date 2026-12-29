import {normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';

// A knight rolling underneath in Destruction can punish the first
// jab. Two walking jumps fit the narrow steps that a dash jump skips.
function rollingClimb(self,foe,map,route) {
  if (foe.professionId!=='LK' || foe.skillId!==21217 || foe.wayOfSword?.state!==-2 || !foe.grounded ||
      foe.lineId!==route.from || self.y-foe.y<200) return null;
  const {side}=route, edge=side>0?'start':'end';
  let ledge=map.lines.find(l=>l.lineId===route.to);
  const steps=[];
  for (let i=0;i<2;i++) {
    const lip=ledge[edge][0], height=ledge.start[1];
    const next=surfaceBelow(map,lip-side*145,height+290,self.z,24);
    if (!normalFloor(next) || next.start[1]!==next.end[1] ||
        Math.abs(next.start[2]-next.end[2])>12 || next.start[1]-height<210 ||
        next.start[1]-height>260 || (lip-next[edge][0])*side<290 ||
        surfaceBelow(map,lip-side*245,height+290,self.z,24)!==next) return null;
    steps.push({line:ledge.lineId,lip});
    ledge=next;
  }
  if (Math.abs(ledge.start[0]-ledge.end[0])<950) return null;
  return {steps,top:ledge.lineId,limit:ledge[edge][0],taps:0};
}

// A dash blade can land long before a launched knight. The gap is
// already too wide for a jab. Climb away from the landing screen stop.
export function createKnightShelfExit() {
  let route;
  const reset=()=>{route=null;};
  function keys(self,foe,map,tick,sinceHit) {
    if (!route) {
      if (self.state!=='RSI_DASH_JUMP_LANDING' || !self.grounded ||
          sinceHit>20 || foe.professionId!=='LK' || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
          foe.grounded || foe.knockdown?.activated || self.lineId!==foe.lastTouchLineId ||
          self.mp>=100 || foe.mp<200 || (foe.cooldowns?.[21034]??0)>.35 ||
          !foe.loadout?.some(s=>s?.skillId===21034) || self.buffControls?.dashBlock ||
          self.buffControls?.jumpBlock || Math.abs(self.z-foe.z)>30) return null;
      const side=Math.sign(self.x-foe.x), gap=Math.abs(self.x-foe.x);
      if (gap<275 || gap>430 || foe.y-self.y<350 || foe.y-self.y>470 ||
          foe.vx*side>=0 || foe.vy>150 || foe.vy< -450) return null;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const edge=side>0?'end':'start', entry=side>0?'start':'end';
      if (!normalFloor(floor) || (floor[edge][0]-self.x)*side<780) return null;
      const shelf=surfaceBelow(map,self.x+side*550,self.y+310,self.z,24);
      if (!normalFloor(shelf) || shelf.start[1]!==shelf.end[1] ||
          shelf.start[1]-self.y<210 || shelf.start[1]-self.y>260 ||
          Math.abs(shelf.start[2]-shelf.end[2])>12) return null;
      const lip=(shelf[entry][0]-self.x)*side;
      if (lip<350 || lip>480 || (shelf[edge][0]-self.x)*side<730) return null;
      route={side,edge:shelf[edge][0],entry:shelf[entry][0],from:self.lineId,to:shelf.lineId,
        base:self.y,target:foe.id,start:tick};
    }
    const {side,edge,entry,from,to,target,start}=route;
    // A long screen stop can outlast the movement timeout. Count
    // suspended jump samples separately so the first free input still
    // carries RF toward the shelf. A stale route remains bounded.
    if (self.worldStop>0 && !self.grounded && self.state==='RSI_DASH_JUMP')
      route.frozen=(route.frozen??0)+1;
    const age=tick-start-(route.frozen??0);
    if (!route.climb && age<=90 && tick-start<=240 && self.grounded && self.lineId===to && (edge-self.x)*side<=105)
      route.climb=rollingClimb(self,foe,map,route);
    if (route.climb) {
      const {steps,top,limit}=route.climb;
      const step=steps.find(s=>s.line===self.lineId);
      if (age>180 || foe.id!==target || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
          self.inputLock || self.hitStop || self.worldStop || self.buffControls?.inputBlock ||
          self.buffControls?.jumpBlock || self.state.startsWith('RSI_DAMAGE_') ||
          !foe.grounded || foe.lineId!==from || foe.wayOfSword?.state!==-2 ||
          foe.skillId!=null && foe.skillId!==21217 || self.y<route.base+190 ||
          self.grounded && !step && self.lineId!==top || (self.x-limit)*side<160 ||
          (foe.x-self.x)*side>=720) {
        reset();
        return null;
      }
      const across=side>0?'LEFT':'RIGHT';
      if (self.lineId===top && self.state==='RSI_WALK' &&
          !self.buffControls?.dashBlock && route.climb.taps<2) {
        route.climb.taps++;
        return [];
      }
      if (step && self.grounded && self.state==='RSI_WALK' && (self.x-step.lip)*side<=190)
        return [across,'UP'];
      return [across];
    }
    if (age>90 || tick-start>240 || target!==foe.id || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.inputLock || self.hitStop || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.state.startsWith('RSI_DAMAGE_') || (self.x-foe.x)*side<220 ||
        self.grounded && self.lineId!==from && self.lineId!==to ||
        self.grounded && self.lineId===to && (edge-self.x)*side<=105 ||
        !self.grounded && ((edge-self.x)*side<85 || self.y<route.base-20) ||
        self.grounded && self.lineId===from && age>22) {
      reset();
      return null;
    }
    const away=side>0?'RIGHT':'LEFT';
    // A stop can suspend the dash jump. Keep its destination on thaw,
    // so a new chase cannot steer back into the trailing hits.
    if (self.worldStop) return null;
    if (age===1) return [];
    // Aim for the jump apex as the knight lands.
    if (self.grounded && self.lineId===from && self.state==='RSI_DASH' &&
        (entry-self.x)*side<=390 && foe.y-self.y<=330) return [away,'UP'];
    return [away];
  }
  return {keys,reset};
}
