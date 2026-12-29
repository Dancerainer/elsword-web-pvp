import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining,raisedExit,retreatArc} from './sparring-armor-standoff.mjs';

const waiting=a=>a.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(a.state) && Math.abs(a.vx)<10;
const key=dir=>dir>0?'RIGHT':'LEFT';

// A diagonal floor can end at the takeoff point. Check the deck in
// depth as well as X before turning in the air. Leave a clear path for
// the landing slide, including any ramp immediately behind the seam.
function takeoff(self,foe,map) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[2]-floor.end[2])<100 ||
      Math.min(self.x-floor.start[0],floor.end[0]-self.x)>12 ||
      surfaceBelow(map,self.x,self.y+385,self.z,25)!==floor ||
      surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor) return null;
  const dir=self.x-floor.start[0]<12?1:-1;
  if (dir*(foe.x-self.x)<=0 || !(retreatArc(map,self,dir,.45)?.reach>=190)) return null;
  const rear=joinedFloor(map,floor,-dir);
  if (rear) {
    if (!(retreatArc(map,self,-dir,.45)?.reach>=140)) return null;
    return {floor,dir:0};
  }
  if (Math.abs(floor.start[1]-floor.end[1])>8 || Math.abs(self.x-foe.x)<150) return null;
  const depth=(floor.end[2]-floor.start[2])/(floor.end[0]-floor.start[0]);
  for(const d of [40,85]) {
    if (surfaceBelow(map,self.x+dir*d,self.y+385,self.z+dir*d*depth,25)!==floor) return null;
  }
  return {floor,dir};
}

// Spend the last part of wake-up protection leaving the casting lane.
// The pursuer can follow a curved seam even when the actors are far
// apart in depth. Require the same joined lower path and two landings.
function wakeSteps(self,foe,map) {
  const dir=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  if (!dir || gap<245 || gap>445 || Math.abs(self.z-foe.z)<65 || Math.abs(self.y-foe.y)>45 ||
      knightArmorRemaining(foe)<2 || foe.mp<100) return null;
  const base=surfaceBelow(map,self.x,self.y+20,self.z,15);
  if (!normalFloor(base) || base.lineId!==self.lineId ||
      surfaceBelow(map,self.x,self.y+390,self.z,20)!==base ||
      surfaceBelow(map,foe.x,foe.y+20,foe.z,15)?.lineId!==foe.lineId ||
      !retreatArc(map,foe,dir,.45)?.lines.has(base)) return null;
  // The first normal jump advances about 330 units. Reserve space
  // on either side of touchdown for landing drift and the turn.
  const x=self.x+dir*330,middle=surfaceBelow(map,x,self.y+360,self.z,25);
  if (!normalFloor(middle) || Math.abs(middle.start[1]-self.y-240)>8 ||
      Math.min(x-middle.start[0],middle.end[0]-x)<130 ||
      [middle.start,middle.end].some(tip=>Math.abs(tip[2]-self.z)>25)) return null;
  const top=raisedExit(map,middle,-dir,85);
  const edge=dir<0?'start':'end';
  const arc=top && retreatArc(map,{lineId:top.lineId,x:top[edge][0],z:top[edge][2]},-dir);
  if (!arc || arc.reach<650 || !arc.lines.has(surfaceBelow(map,self.x,self.y+550,self.z,20))) return null;
  return {map,dir,middle,upper:arc.lines};
}

// A diagonal stair can be wide in X and Z but leave almost no
// room for retreat. Use the freeze after awakening to gain two
// levels before the armored opponent can follow.
function reverseAscent(self,foe,map,previous) {
  if (!waiting(self) || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || self.canNotJumpTime>0 || self.superArmor || previous.length ||
      foe.skillId!=null || !(foe.worldStop>=.4) || knightArmorRemaining(foe)<2.5 || Math.abs(self.vx)>20 ||
      Math.abs(self.z-foe.z)<70 || Math.abs(self.y-foe.y)>8) return null;
  const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (gap<85 || gap>190 || foe.vx*dir>=0) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const diagonal=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=6 &&
    Math.abs(l.end[2]-l.start[2])>=190;
  if (!diagonal(floor)) return null;
  const [near,far]=dir>0?['start','end']:['end','start'];
  const lip=floor[far],room=(lip[0]-self.x)*dir;
  if (room<65 || room>125) return null;
  const over=(l,entry,rise)=>diagonal(l) && Math.abs(l[entry][1]-lip[1]-rise)<8 &&
    Math.hypot(l[entry][0]-lip[0],l[entry][2]-lip[2])<4;
  const step=map.lines.find(l=>over(l,near,240));
  const top=map.lines.find(l=>over(l,far,480));
  const width=l=>Math.abs(l.end[0]-l.start[0]);
  if (!step || !top || width(step)<210 || width(top)<460) return null;
  return {floor,step,top,dir,edge:lip[0],stage:0};
}

export function createGmBendFootwork() {
  let still=0,last,flight,rise,pace,route;
  function reset(){still=0;flight=rise=pace=route=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (frame!==last+1) reset();
    last=frame;
    if (!map?.lines || self.professionId!=='GM' || foe.professionId!=='LK' ||
        self.hp<=0 || foe.hp<=0 || !foe.superArmor || self.skillId!=null || self.hitStop>0 ||
        self.inputLock>0 || self.knockdown?.activated || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (!route && (!held.length || held.length===1 && held[0]===key(Math.sign(self.x-foe.x)))) {
      route=reverseAscent(self,foe,map,previous);
      if (route) route.start=frame;
    }
    if (route) {
      const {floor,step,top,dir,edge}=route;
      if (self.worldStop>0 || !map.lines.includes(top) || frame-route.start>450) return reset();
      if (self.grounded) {
        if (self.lineId===step.lineId && route.stage===0) route.stage=1;
        if (self.lineId===top.lineId && route.stage===1) route.stage=2;
        if (self.lineId!==[floor,step,top][route.stage].lineId) return reset();
      }
      if (route.stage<2) {
        if (frame-route.start>70) return reset();
        const side=route.stage?-dir:dir,forward=key(side);
        if (!self.grounded) {
          if (self.state!=='RSI_DASH_JUMP') return reset();
          // Fast-land once the boots have cleared the intermediate step.
          if (!route.stage && self.y-step.start[1]>=15 && (self.x-edge)*dir>40)
            return [forward,'DOWN'];
          return [forward];
        }
        if (self.state==='RSI_DASH' && self.vx*side>0 && self.canNotJumpTime<=0)
          return [forward,'UP'];
        if (self.state==='RSI_WALK' && self.vx*side>=0 && previous.includes(forward)) return [];
        return [forward];
      }
      if (foe.lineId===top.lineId && foe.grounded || knightArmorRemaining(foe)<.04) return reset();
      // Stay off the exposed lip while the knight tries to climb.
      // Leave enough runway to brake the initial dash, then walk.
      const far=(top[dir<0?'end':'start'][0]-self.x)*-dir;
      if (far<=(self.state==='RSI_DASH'?145:120)) route.back=true;
      if ((edge-self.x)*dir<205) route.back=false;
      return [key(route.back?dir:-dir)];
    }
    if (rise) {
      const {dir,middle,upper}=rise;
      if (rise.map!==map || frame-rise.start>245 || !map.lines.includes(middle) ||
          held.some(k=>!['LEFT','RIGHT','UP'].includes(k))) return reset();
      // A distant screen stop can freeze the first jump. Resume the
      // turn after the freeze if neither a hit nor a lock interrupted it.
      if (self.worldStop>0) return previous.filter(k=>k==='LEFT' || k==='RIGHT');
      if (!self.grounded) {
        if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
        return [key(rise.second?-dir:dir)];
      }
      if (self.state==='RSI_JUMP_LANDING') return [];
      if (self.lineId===middle.lineId) {
        if (rise.second || !waiting(self) || self.canNotJumpTime>0 || previous.includes('UP') ||
            foe.y>self.y-120 || knightArmorRemaining(foe)<.8) return reset();
        rise.second=true;
        return ['UP'];
      }
      // Keep moving on the linked upper lane while LK is still below.
      if (!rise.second || !upper.has(map.lines.find(l=>l.lineId===self.lineId)) ||
          foe.y>self.y-45 && Math.abs(foe.x-self.x)<240 || !waiting(self) && self.state!=='RSI_WALK') return reset();
      const margin=(self.x-middle[dir<0?'end':'start'][0])*-dir;
      if (margin<115) rise.back=false;
      if (margin>255) rise.back=true;
      const walk=key(rise.back?dir:-dir);
      return previous.length && !previous.includes(walk) ? [] : [walk];
    }
    if (!waiting(foe) || foe.skillId!=null || self.worldStop>0 || held.length) return reset();
    if (!self.superArmor && self.forceInvincible>.15 && waiting(self) && !previous.length &&
        !(self.canNotJumpTime>0)) {
      const path=wakeSteps(self,foe,map);
      if (path) {
        rise={...path,start:frame};
        return ['UP'];
      }
    }
    if (!self.superArmor || self.invincible || self.forceInvincible>0) return reset();
    // On a diagonal, stay inside the landing strip while the knight
    // faces away. Finish on the original side before either armor ends.
    const own=self.buffs?.find(b=>b.templateId===542)?.finalizers?.find(t=>t.kind==='time')?.remaining;
    const dir=Math.sign(self.x-foe.x);
    if (pace) {
      if (map!==pace.map || !self.grounded || self.lineId!==pace.line || foe.lineId!==pace.other ||
          (self.state!=='RSI_WALK' && !waiting(self)) || !own || dir!==pace.dir ||
          foe.facing!==-dir || frame-pace.start>100) return reset();
      const {sign,width}=pace,offset=(pace.x-self.x)*sign;
      if (offset>=width) pace.back=true;
      if (pace.back && (sign!==dir || own<.52) && Math.abs(offset)<4) return reset();
      if (offset<=-width) pace.back=false;
      // Re-pressing a direction inside the tap window starts a dash.
      const walk=key(pace.back?sign:-sign);
      if (!previous.includes(walk)) {
        if (pace[walk]!=null && frame-pace[walk]<=24) return [];
        pace[walk]=frame;
      }
      return [walk];
    }
    if (waiting(self) && !previous.length && foe.facing===-dir && self.lineId!==foe.lineId &&
        self.y-foe.y>=55 && Math.abs(self.z-foe.z)>=65 && own>=1 && own<=1.8) {
      const iron=knightArmorRemaining(foe);
      const away=self.facing!==dir;
      const width=away ? 90 : self.y-foe.y>260 ? 60 : 46;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(floor.start[2]-floor.end[2])>100 &&
          (self.x-floor[self.facing>0?'start':'end'][0])*self.facing>=width+20 &&
          (away ? own>=iron && iron>=.78 && iron<1.15 :
            foe.mp<50 && iron>own+1.5 && (self.y-foe.y>260 || Math.hypot(self.x-foe.x,self.z-foe.z)>410) &&
            (floor[dir>0?'end':'start'][0]-self.x)*dir>width+8)) {
        if (++still<6) return null;
        const walk=key(-self.facing);
        pace={[walk]:frame,map,line:self.lineId,other:foe.lineId,x:self.x,dir,sign:self.facing,width,start:frame};
        return [walk];
      }
    }
    if (flight) {
      const {floor,start,dir,level}=flight;
      const age=frame-start;
      if (level!==map || self.grounded || age>55 || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
          !map.lines.includes(floor) || self.lastTouchLineId!==floor.lineId || foe.lineId!==floor.lineId) return reset();
      if (dir && age<=10) return [key(age<=5?dir:-dir)];
      return [];
    }
    if (!waiting(self) || self.canNotJumpTime>0 || self.lineId!==foe.lineId || previous.length ||
        Math.abs(self.z-foe.z)<50 || Math.hypot(self.x-foe.x,self.z-foe.z)>340) return reset();
    // Leave existing approaches and short feints first choice.
    const remaining=knightArmorRemaining(foe);
    if (!(remaining>=1.35 && own>=remaining)) return reset();
    if (++still<28) return null;
    const plan=takeoff(self,foe,map);
    if (!plan) return reset();
    flight={...plan,start:frame,level:map};
    still=0;
    return ['UP'];
  }
  return {keys,reset};
}

// While both fighters have armor, clear the knight's back before
// the turn. A fast fall just over the crossing can catch a higher
// platform or the running lane underneath it.
function highCrossing(self,foe,map) {
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  const iron=knightArmorRemaining(foe);
  if (!dir || gap<140 || gap>210 || iron<1 || iron>2 || !waiting(self) || !waiting(foe) ||
      self.facing!==dir || foe.facing!==dir || self.lineId!==foe.lineId || self.lineId==null ||
      !(self.mp<self.manaBreak?.minimumCharge) || !(foe.mp>=foe.manaBreak?.minimumCharge) ||
      self.canNotJumpTime>0 || !map?.lines) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const lip=dir>0?'end':'start',back=dir>0?'start':'end';
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>6 ||
      Math.abs(self.x-floor[back][0])>32 || joinedFloor(map,floor,-dir)) return null;
  const slope=joinedFloor(map,floor,dir);
  const runway=slope && joinedFloor(map,slope,dir);
  if (!runway || slope[back][1]-slope[lip][1]<80 ||
      (runway[lip][0]-runway[back][0])*dir<370) return null;
  const depth=(floor.end[2]-floor.start[2])/(floor.end[0]-floor.start[0]);
  if (Math.abs(depth)<.85 || Math.abs(depth)>1.2) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h+30,self.z+dir*d*depth,25);
  const mid=at(315,240),upper=at(570,480);
  if (!normalFloor(mid) || !normalFloor(upper) || at(315,0)!==slope || at(570,0)!==runway ||
      Math.abs(mid[lip][1]-self.y-240)>6 || Math.abs(upper[back][1]-self.y-480)>6 ||
      Math.abs(mid[lip][0]-upper[back][0])>4 || Math.abs(mid[lip][2]-upper[back][2])>5 ||
      at(535,480)!==upper || at(645,480)!==upper || at(645,0)!==runway) return null;
  return {dir,x:self.x,y:self.y,line:self.lineId,upper};
}

// A distant knight with Iron Body can wait on the far end of a diagonal
// lane. Walk a short approach and return to the slope. Releasing between
// legs keeps the next tap outside GM's double-tap window.
export function createGmBendPatrol() {
  let crossing;
  function cross(self,foe,map,held,frame) {
    if (!self.superArmor || !foe.superArmor || foe.professionId!=='LK' ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        (foe.skillId!=null && !(crossing && (!self.grounded || crossing.coast) && foe.skillId===21204)) ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.invincible || self.forceInvincible>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return null;
    if (!crossing) {
      if (held.length) return null;
      const path=highCrossing(self,foe,map);
      if (!path) return null;
      crossing={...path,frame};
    }
    const r=crossing,age=frame-r.frame,dir=key(r.dir),travel=(self.x-r.x)*r.dir;
    if (age>100 || travel< -15 || age && frame!==r.last+1) return null;
    r.last=frame;
    // Coast toward the landing, then walk across the high floor while
    // the knight is stationary. Keep the last direction held through
    // the armor timeout so a rapid second tap cannot cause a dash.
    if (r.coast || travel>=325) {
      r.coast=true;
      if (held.length || age>60 && self.lineId!==r.upper.lineId) return null;
      if (self.state==='RSI_DASH_JUMP' || self.state==='RSI_DASH_JUMP_LANDING') return [];
      if (self.lineId!==r.upper.lineId || !self.grounded || (!waiting(foe) && foe.skillId!==21204) ||
          !waiting(self) && self.state!=='RSI_WALK' || foe.y>r.y+20 || (foe.x-self.x)*r.dir> -300) return null;
      if (r.land==null) {
        const left=(r.dir>0?r.upper.end[0]-self.x:self.x-r.upper.start[0]);
        if (left<125 || knightArmorRemaining(foe)>.65) return null;
        r.land=self.x;
      }
      const dx=(self.x-r.land)*r.dir;
      if (dx>=90) r.back=true;
      if (dx< -15) return null;
      return [key(r.back?-r.dir:r.dir)];
    }
    if (age>31 || self.facing!==r.dir) return null;
    if (self.grounded) {
      if (self.lineId!==r.line || age>6 || foe.facing!==r.dir ||
          !waiting(foe) || !waiting(self) && !['RSI_DASH','RSI_WALK'].includes(self.state)) return null;
      if (age===1) return [];
      if (self.state==='RSI_DASH' && self.vx*r.dir>=600) return [dir,'UP'];
      return [dir];
    }
    if (self.state!=='RSI_DASH_JUMP') return null;
    if (r.drop===frame-1) return [dir,'UP'];
    if (!r.drop && self.y-r.y>=290 && self.vy>0) {
      r.drop=frame;
      return [dir,'DOWN'];
    }
    return [dir];
  }
  let plan;
  function reset(){plan=null;crossing=null;return null;}
  function keys(self,foe,map,held,frame) {
    const hop=cross(self,foe,map,held,frame);
    if (hop) {plan=null;return hop;}
    crossing=null;
    if (!self.grounded || self.lineId==null || self.state!=='RSI_WAIT' && self.state!=='RSI_WALK' ||
        self.skillId!=null || foe.skillId!=null || foe.professionId!=='LK' || !foe.superArmor ||
        self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.invincible || self.forceInvincible>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || held.some(k=>k!=='LEFT' && k!=='RIGHT'))
      return reset();
    const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    const distant=foe.grounded && foe.state==='RSI_WAIT' && foe.facing===dir;
    if (!plan) {
      if (held.length || self.state!=='RSI_WAIT' || !self.superArmor || self.facing!==-dir ||
          !distant || gap<830 || gap>=980 || foe.y-self.y<85 || foe.y-self.y>=130 ||
          Math.abs(foe.z-self.z)<=630 || self.canNotJumpTime>0) return null;
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>=5 ||
          Math.abs(deck.end[2]-deck.start[2])<=300 ||
          Math.abs(self.x-(dir>0?deck.start[0]:deck.end[0]))>=160 ||
          ((dir>0?deck.end[0]:deck.start[0])-self.x)*dir<=185) return null;
      const slope=joinedFloor(map,deck,-dir);
      if (!slope || (slope.start[1]-slope.end[1])*dir<=85) return null;
      plan={frame,dir,x:self.x,line:self.lineId};
    }
    const travel=(self.x-plan.x)*dir;
    if (frame-plan.frame>120 || plan.dir!==dir || self.lineId!==plan.line || gap<520 ||
        travel>130 || travel< -10) return reset();
    // Let the last tap of the previous feint expire before starting.
    const elapsed=frame-plan.frame-13;
    if (elapsed<0) return distant ? null : reset();
    const beat=elapsed%32;
    if (!distant && !(beat>15 && travel>4 && gap>625)) return reset();
    if (beat===15 || beat===31) return [];
    return [key(beat<15?dir:-dir)];
  }
  return {keys,reset};
}

// Holding the reverse direction can keep switching between dash and dash
// end without turning. Use the outgoing momentum for a dash jump before
// the lip, then let the next movement decision turn in the air.
export function gmCanTurnInAir(self,foe,map,previous,held) {
  const dir=self.facing,back=key(-dir);
  if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null || self.vx*dir<=550 ||
      held.length!==1 || held[0]!==back || !previous.includes(back) || previous.includes('UP') ||
      self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.skillId!=null ||
      foe.professionId!=='LK' || foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.skillId!=null ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.vx*dir<950 ||
      Math.abs(foe.z-self.z)>30 || foe.y-self.y<285 || foe.y-self.y>520 ||
      (self.x-foe.x)*dir<880 || (self.x-foe.x)*dir>1450) return false;
  const line=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(line) || (dir>0?line.nextLine:line.beforeLine)!==-1 ||
      Math.abs(line.end[1]-line.start[1])>5 || Math.abs(line.end[2]-line.start[2])>25) return false;
  const lip=dir>0 ? line.end : line.start;
  const room=(lip[0]-self.x)*dir;
  if (room<90 || room>=180 || !joinedFloor(map,line,-dir)) return false;
  const shelf=surfaceBelow(map,lip[0]+dir*35,self.y+285,self.z,25);
  return normalFloor(shelf) && shelf.start[1]-self.y>=200 && shelf.start[1]-self.y<=270 &&
    Math.abs(shelf.end[1]-shelf.start[1])<=5 && Math.abs(shelf.end[2]-shelf.start[2])<=25 &&
    ((dir>0?shelf.end[0]:shelf.start[0])-lip[0])*dir>=285;
}
