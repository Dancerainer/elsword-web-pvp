import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {footworkHop} from './sparring-knockdown-pressure.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';
import {retreatLane} from './sparring-armor-run.mjs';

const ironTime=foe=>foe.buffs?.find(b=>b.templateId===(foe.professionId==='GM'?248:18))?.finalizers?.find(f=>f.kind==='time')?.remaining??0;
const horizontal=dir=>dir>0?'RIGHT':'LEFT';
const inDeck=(l,x,margin)=>x>=l.start[0]+margin && x<=l.end[0]-margin;
const flat=(l,z)=>normalFloor(l) && l.end[0]>l.start[0] && Math.abs(l.end[1]-l.start[1])<5 &&
    Math.abs(l.start[2]-z)<25 && Math.abs(l.end[2]-z)<25;
const ground=new Set(['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END']);

// A closing knight outruns a grounded retreat. Pick a takeoff before
// the dash, so the last rebound clears the near edge of the first shelf.
function climb(self,foe,map) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z) || !inDeck(floor,self.x,-1)) return null;
  const gap=Math.abs(self.x-foe.x),height=foe.y-self.y;
  const dir=Math.sign(self.x-foe.x);
  if (!dir || Math.abs(self.z-foe.z)>25) return null;
  const long=self.lineId===foe.lineId && gap>=1050 && Math.abs(height)<=10;
  const descending=height>=215 && height<=265 && gap>=300 && gap<640;
  const stacked=height>=450 && height<=500 && gap>=225 && gap<500;
  if (!long && !descending && !stacked) return null;
  const ahead=l=>((dir>0?l.start:l.end)[0]-self.x)*dir;
  const edge=dir>0?'end':'start';
  const room=(floor[edge][0]-self.x)*dir;
  for (const mid of map.lines) {
    if (!flat(mid,self.z)) continue;
    const rise=mid.start[1]-self.y,distance=ahead(mid);
    const high=descending && rise>=325 && rise<=340;
    if (!high && (rise<230 || rise>250)) continue;
    if (high && distance>=410 && distance<=625 && room>=distance+90 &&
        mid.end[0]-mid.start[0]>=350 && surfaceBelow(map,self.x+dir*(distance+40),self.y+370,self.z,25)===mid)
      return {dir,floor,mid,launch:425};
    if (stacked && distance>=0 && distance<=85 && room<=85 && mid.end[0]-mid.start[0]>=710 &&
        surfaceBelow(map,self.x+dir*520,self.y+360,self.z,25)===mid)
      return {dir,floor,mid,launch:85};
    if (!long || distance<175 || distance>1900 || room<distance+240 || mid.end[0]-mid.start[0]<315) continue;
    const top=map.lines.find(l=>flat(l,self.z) && l.start[1]-mid.start[1]>=225 &&
        l.start[1]-mid.start[1]<=255 && ahead(l)>distance+135 &&
        ahead(l)<distance+380 && l.end[0]-l.start[0]>=240 &&
        l[dir>0?'nextLine':'beforeLine']===-2);
    if (!top) continue;
    // At the tuned RF speed a low Down/Up rebound covers about 127
    // units. A full dash jump to a 240-unit rise covers about 521.
    const dives=Math.max(0,Math.ceil((distance-405)/127));
    const launch=405+127*dives;
    const land=self.x+dir*(Math.max(0,distance-launch)+521+dives*127);
    if (!inDeck(mid,land,22) || surfaceBelow(map,land,self.y+360,self.z,25)!==mid ||
        surfaceBelow(map,land,self.y+15,self.z,25)!==floor) continue;
    return {dir,floor,mid,top,launch,dives};
  }
  return null;
}

// Let the knight pass overhead and take the shelf he just vacated.
// Its far side needs a continuous lane for the next jump.
function cross(self,foe,map) {
  if (self.state!=='RSI_WAIT' || foe.grounded || foe.state!=='RSI_DASH_JUMP' ||
      foe.vy<=0 || Math.abs(foe.vx)<1000 || Math.abs(self.x-foe.x)>80 ||
      foe.y-self.y<490 || Math.abs(self.z-foe.z)>25) return null;
  const dir=-Math.sign(foe.vx);
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z)) return null;
  const lip=floor[dir>0?'end':'start'][0];
  const mid=surfaceBelow(map,self.x+dir*520,self.y+360,self.z,25);
  if (!flat(mid,self.z) || !inDeck(mid,self.x+dir*520,55) ||
      mid.start[1]-self.y<230 || mid.start[1]-self.y>250 ||
      Math.abs(lip-mid[dir>0?'start':'end'][0])>50) return null;
  const lane=retreatLane(map,{lineId:mid.lineId,x:self.x+dir*520,z:self.z,y:mid.start[1]},dir);
  const arc=retreatArc(map,{lineId:mid.lineId,x:self.x+dir*520,z:self.z},dir);
  if (!lane?.linked || lane.reach<180 || !(arc?.reach>915)) return null;
  return {dir,floor,mid,cross:true,launch:520};
}

// Reverse across the pursuer only after gaining two full levels.
// Recheck the next landing after every jump. A portal above a deck
// is not an additional step, even when it is at the right elevation.
function higher(map,self,dir) {
  const x=self.x+dir*520;
  const step=surfaceBelow(map,x,self.y+355,self.z,25);
  if (!flat(step,self.z) || !inDeck(step,x,28) || step.start[1]-self.y<185 ||
      step.start[1]-self.y>255) return null;
  if ([495,520,540].some(d=>surfaceBelow(map,self.x+dir*d,self.y+355,self.z,25)!==step)) return null;
  return step;
}

function returnClimb(r,self,foe,map,tick,previous,iron) {
  const dir=-r.dir,held=horizontal(dir);
  if (!self.grounded) {
    if (!r.leap || self.state!=='RSI_DASH_JUMP' || self.facing!==dir) return null;
    return [held];
  }
  if (r.leap) {
    if (self.lineId!==r.leap.lineId) return null;
    r.platform=r.leap;
    r.leap=null;
  }
  if (self.lineId!==r.platform.lineId || !map.lines.includes(r.platform) ||
      self.y-foe.y<315 || foe.skillId!=null || iron<.8) return null;
  if (self.state==='RSI_DASH_JUMP_LANDING') return [];
  if (!ground.has(self.state) || self.canNotJumpTime>0) return null;
  const next=higher(map,self,dir);
  if (next) {
    if (self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP')) {
      r.leap=next;
      return [held,'UP'];
    }
    return previous.includes(held)?[]:[held];
  }
  return null;
}

function feint(r,self,foe,map,tick,previous,iron) {
  const floor=r.platform;
  if (!map.lines.includes(floor)) return null;
  const gap=Math.abs(self.x-foe.x);
  if (!r.sequence && self.y-foe.y<320 && (gap<970 || !foe.grounded || Math.abs(foe.z-self.z)>25)) return null;
  if (r.sequence) {
    const next=r.sequence.shift();
    if (next) {
      if (r.step && r.sequence.length===1 && self.state==='RSI_JUMP_DOWN') {
        const below=surfaceBelow(map,self.x,self.y+15,self.z,25);
        if (below && below.start[1]!==below.end[1]) return [];
      }
      return next;
    }
    r.sequence=null;
    r.dirNext=-r.dirNext;
    if (--r.hops===0) r.rest=tick;
  }
  if (!self.grounded || self.canNotJumpTime>0 || iron<.45 || tick-(r.rest??r.start)<10 ||
      !ground.has(self.state) && self.state!=='RSI_JUMP_LANDING') return null;
  if (r.step) {
    if (!r.lane.lines.has(map.lines.find(l=>l.lineId===self.lineId))) return null;
  } else if (self.lineId!==floor.lineId || !inDeck(floor,self.x,135)) return null;
  if (!r.hops) {
    if (self.state!=='RSI_WAIT' || previous.length) return null;
    r.dirNext=r.step ? (self.x-r.center)*r.dir>0?-r.dir:r.dir :
      Math.sign(floor.start[0]+floor.end[0]-2*self.x)||-self.facing;
    r.hops=4;
  }
  const dir=r.dirNext,held=horizontal(dir);
  if (r.step) {
    if (!(retreatLane(map,self,dir)?.reach>345)) return null;
  } else if (!inDeck(floor,self.x+dir*200,40)) return null;
  if (self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP')) {
    r.sequence=footworkHop(dir);
    // On a downhill turn the second tap can restore DASH_JUMP a frame
    // above the floor. Buffer Up immediately after the dive and
    // delay the second direction tap until the slope can support it.
    if (r.step) r.sequence[4].push('UP');
    return r.sequence.shift();
  }
  if (self.state==='RSI_DASH' || previous.includes(held)) return [];
  return [held];
}

// If the knight drops through a platform onto the lower flat, wait
// for his descent to commit. A protected pass needs enough connected
// ground beyond the uphill seam for a dash jump and its braking slide.
function uphill(self,foe,map,stepKey,previous) {
  if (!stepKey || self.state!=='RSI_WAIT' || foe.grounded || foe.skillId!=null ||
      !['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state) || foe.vy>=-950 ||
      foe.y-self.y>280 || foe.y-self.y<165 || Math.abs(self.x-foe.x)>105 ||
      Math.abs(self.z-foe.z)>25) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z)) return null;
  for (const dir of [-1,1]) {
    const lane=retreatLane(map,self,dir);
    if (!lane?.linked || lane.local>250 || lane.reach<1600 || lane.rise<105 ||
        lane.rise>225 || lane.lines.size<4) continue;
    const step=stepKey();
    if (!step || previous.includes(step)) return null;
    return {dir,step,lane};
  }
  return null;
}

export function createRfArmorAscent() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous,paid,cast,stepKey) {
    // Annihilation repels Raven without a paid break. Use the remaining
    // stand-up protection for the same two-level climb before the chase.
    const burst=foe.professionId==='GM' && ironTime(foe)>0;
    if (!(burst || paid && foe.professionId==='LK') || self.professionId!=='RF' || !foe.superArmor || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (route && (route.map!==map || route.last!==tick-1 || tick-route.start>(route.platform?480:165))) reset();
    if (route && (route.mid && !map.lines.includes(route.mid) || route.top && !map.lines.includes(route.top))) return reset();
    if (route?.step && self.state==='RSI_SI_A_RF_SHADOW_STEP') {
      route.last=tick;
      return [];
    }
    if (self.skillId!=null) return reset();
    if (!route) {
      if (!self.grounded || !ground.has(self.state) || self.canNotJumpTime>0 ||
          ironTime(foe)<=2) return null;
      if (burst && (!(self.forceInvincible>0) || self.state!=='RSI_WAIT' || self.lineId!==foe.lineId ||
          !foe.grounded || foe.skillId!=null || !(foe.mp>=2*foe.manaBreak?.minimumCharge))) return null;
      const path=(burst || cast) && foe.grounded ? climb(self,foe,map) : cross(self,foe,map) ?? uphill(self,foe,map,stepKey,previous);
      if (!path || burst && !path.top) return null;
      route={...path,map,start:tick,last:tick};
      if (path.step) return [horizontal(path.dir),path.step];
    }
    route.last=tick;
    const {dir,floor,mid,top}=route,key=horizontal(dir);
    if (route.step) {
      if (route.air) {
        if (!route.platform) {
          if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.facing===dir?[key]:reset();
          route.platform=map.lines.find(l=>l.lineId===self.lineId);
          route.center=self.x;
          if (!route.lane.lines.has(route.platform)) return reset();
        }
        const iron=ironTime(foe);
        if (!(iron>.35) || foe.skillId!=null || Math.abs(self.x-foe.x)<960) return reset();
        return feint(route,self,foe,map,tick,previous,iron);
      }
      if (!self.grounded || !ground.has(self.state) ||
          !route.lane.lines.has(map.lines.find(l=>l.lineId===self.lineId))) return reset();
      if (self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP') &&
          !(self.canNotJumpTime>0) && retreatLane(map,self,dir)?.reach>935) {
        route.air=true;
        return [key,'UP'];
      }
      return self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
    }
    if (top && route.air && self.grounded && self.lineId===top.lineId && !route.platform) route.platform=top;
    if (route.platform) {
      const iron=ironTime(foe);
      if (!(iron>.35) || foe.skillId!=null) return reset();
      if (route.sequence || route.hops) return feint(route,self,foe,map,tick,previous,iron);
      const more=returnClimb(route,self,foe,map,tick,previous,iron);
      if (more!==null) return more;
      if (self.lineId!==route.platform.lineId || self.y-foe.y<180) return reset();
      return feint(route,self,foe,map,tick,previous,iron);
    }
    if (self.grounded) {
      if (route.air) {
        if (route.cross && self.lineId===mid.lineId && self.state==='RSI_DASH' &&
            self.facing===dir && !previous.includes('UP') && !(self.canNotJumpTime>0)) {
          route.second=tick;
          return [key,'UP'];
        }
        return reset();
      }
      if (self.lineId!==floor.lineId || !ground.has(self.state) || self.canNotJumpTime>0 ||
          foe.skillId!=null || (self.x-foe.x)*dir<0 && !route.cross) return reset();
      if (self.state==='RSI_DASH') {
        if (self.facing!==dir) return reset();
        const distance=(mid[dir>0?'start':'end'][0]-self.x)*dir;
        if (distance<=route.launch && !previous.includes('UP')) {
          route.air=true;
          return [key,'UP'];
        }
        return [key];
      }
      return previous.includes(key)?[]:[key];
    }
    if (!route.air || self.state!=='RSI_DASH_JUMP' || self.facing!==dir) return reset();
    if (route.second && route.cross) return tick-route.second>=18?reset():[key];
    if (route.dive && self.downForce && self.vy<0 && previous.includes('DOWN')) {
      route.dive=false;
      return [key,'UP'];
    }
    if (route.dives>0 && self.vy>0 && self.y-floor.start[1]>65 && !previous.includes('DOWN')) {
      route.dives--;
      route.dive=true;
      return [key,'DOWN'];
    }
    if (top && !route.dives && !self.downForce && !route.queued &&
        self.vy<0 && self.y>mid.start[1] && !previous.includes('UP')) {
      route.queued=true;
      return [key,'UP'];
    }
    if (route.queued && self.vy>0 && self.lastTouchLineId===mid.lineId) route.second??=tick;
    if (route.second && top && tick-route.second>=6) return [];
    return [key];
  }
  return {keys,reset};
}
