import {rfSwitchback,switchbackKeys} from './rf-sparring-switchback.mjs';
import {joinedFloor, normalFloor, surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';
import {footworkHop} from './sparring-knockdown-pressure.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const idle=a=>a.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(a.state) && Math.abs(a.vx)<2;

// Measure along the authored ground links. Local depth changes invalidate
// a constant-Z lane test on bends even when every endpoint is connected.
function bend(map,self,foe,dir,minimum=1120) {
  const origin=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(origin) || !dir || self.lineId===foe.lineId) return null;
  const lines=new Map();
  let room=0,turn=false;
  for (let l=origin; normalFloor(l) && !lines.has(l); l=joinedFloor(map,l,dir)) {
    const [a,b]=dir>0?[l.start,l.end]:[l.end,l.start];
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if ((b[0]-a[0])*dir<=0 || Math.abs(b[1]-a[1])>length*.46) break;
    room+=l===origin?Math.hypot(b[0]-self.x,b[2]-self.z):length;
    lines.set(l,room);
    if (Math.abs(b[2]-a[2])>25) turn=true;
  }
  if (room<minimum) return null;
  const seen=new Set();
  for (let l=origin; normalFloor(l) && !seen.has(l); l=joinedFloor(map,l,-dir)) {
    seen.add(l);
    if (Math.abs(l.end[2]-l.start[2])>25) turn=true;
    if (l.lineId===foe.lineId) return turn?{lines,room}:null;
  }
  return null;
}

// A runner well below a broad platform can change sides without ever
// approaching a hit. Turn on the platform instead of chasing each turn.
function upperDeck(self,foe,map) {
  if (self.y-foe.y<600 || Math.abs(self.z-foe.z)>25 || foe.skillId!=null ||
      !['RSI_WALK','RSI_DASH'].includes(foe.state)) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>5 ||
      Math.max(Math.abs(self.z-top.start[2]),Math.abs(self.z-top.end[2]))>25 ||
      Math.min(self.x-top.start[0],top.end[0]-self.x)<310 ||
      surfaceBelow(map,self.x,self.y,self.z,25)?.lineId!==foe.lineId ||
      ![-250,0,250].every(dx=>surfaceBelow(map,self.x+dx,self.y+390,self.z,25)===top)) return null;
  return top;
}

// An inbound dash below a shelf can reach its outer lip as Iron Body
// expires. Cross back above the dash onto a higher shelf. Measure along
// the tangent in depth, including the distance needed to brake.
function crossing(self,foe,map,iron) {
  if (!idle(self) || self.canNotJumpTime>0 || self.downForce ||
      !foe.grounded || foe.skillId!=null ||
      self.y-foe.y<210 || self.y-foe.y>380) return null;
  // Against a slower, close approach from below, take the next step
  // away before the knight can rise into a jump Z at the near edge.
  const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  const away=iron>=1.35 && foe.state==='RSI_WALK' && gap>=300 && gap<525 &&
    Math.abs(self.z-foe.z)<25 && self.cooldowns?.[24217]>0;
  const dir=Math.sign(foe.x-self.x)*(away?-1:1);
  if (away ? !(foe.vx*dir>=400) : foe.state!=='RSI_DASH' || foe.vx*dir>=-500 || gap<725) return null;
  const home=map.lines.find(l=>l.lineId===self.lineId);
  return crossingLane(self,foe,map,dir,away,home,self.y);
}

// Also validate the exit from an overhead shelf before jumping to it.
function crossingLane(self,foe,map,dir,away,home,fromY) {
  if (!normalFloor(home) || Math.abs(home.start[1]-home.end[1])>5 ||
      (dir>0?home.nextLine:home.beforeLine)!==-1) return null;
  const [start,edge]=dir>0?[home.start,home.end]:[home.end,home.start];
  const dx=edge[0]-start[0],dz=edge[2]-start[2],width=Math.hypot(dx,dz);
  const distance=Math.hypot(edge[0]-self.x,edge[2]-self.z);
  if (width<290 || width>520 || distance<40 || distance>350 ||
      (away ? distance>155 : (dx*(foe.x-self.x)+dz*(foe.z-self.z))/width<700)) return null;
  const dash=distance>=190;
  const sample=d=>surfaceBelow(map,self.x+dx*d/width,fromY+390,self.z+dz*d/width,25);
  const landing=dash?520:275;
  const top=sample(landing);
  if (!normalFloor(top) || top===home || top.start[1]-fromY<220 || top.start[1]-fromY>255 ||
      Math.abs(top.start[1]-top.end[1])>6 || sample(landing-55)!==top || sample(landing+55)!==top)
    return null;
  // The first direction can also complete a buffered dash. Check its
  // longer landing on the same shelf before leaving the lower lip.
  if (away && sample(540)!==top) return null;
  const lip=dir>0?top.start:top.end;
  if (Math.hypot(lip[0]-edge[0],lip[2]-edge[2])>10) return null;
  return {home,top,dir,dash,lip};
}

// Check both the landing and the coast beyond it before turning.
function secondStep(self,map,dir,home) {
  const [start,end]=dir>0?[home.start,home.end]:[home.end,home.start];
  const dx=end[0]-start[0],dz=end[2]-start[2],length=Math.hypot(dx,dz);
  const sample=d=>surfaceBelow(map,self.x+dx*d/length,self.y+390,self.z+dz*d/length,25);
  const top=sample(520);
  if (!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>5 ||
      top.start[1]-self.y<225 || top.start[1]-self.y>255 ||
      sample(465)!==top || sample(645)!==top) return null;
  return top;
}

function follow(r,self,foe,map,tick,previous,iron) {
  if (tick-r.start>95 || foe.skillId!=null || !map.lines.includes(r.top) ||
      !map.lines.includes(r.home) || self.downForce) return null;
  const held=key(r.dir);
  if (self.grounded) {
    if (self.lineId===r.top.lineId) {
      if (r.second) return self.state==='RSI_DASH' &&
        Math.hypot(self.x-r.x,self.z-r.z)<565?[held]:null;
      if (r.dash) {
        if (Math.abs(self.vx)>0 && self.state==='RSI_DASH_JUMP_LANDING') return [];
        return null;
      }
      if (iron<1.2 || self.y-foe.y<230 || self.canNotJumpTime>0) return null;
      const top=secondStep(self,map,-r.dir,r.top);
      if (!top) return null;
      Object.assign(r,{home:r.top,top,second:true,dir:-r.dir,x:self.x,z:self.z,dash:true});
      return [key(r.dir)];
    }
    if (self.lineId!==r.home.lineId || self.canNotJumpTime>0) return null;
    if (self.state==='RSI_DASH' && self.facing===r.dir && !previous.includes('UP')) return [held,'UP'];
    if (self.state==='RSI_WALK' && self.facing===r.dir && !r.dash) return [held,'UP'];
    if (idle(self) || self.state==='RSI_WALK') return previous.includes(held)?[]:[held];
    return null;
  }
  if (!['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state) ||
      self.lastTouchLineId!==r.home.lineId && self.lastTouchLineId!==r.top.lineId) return null;
  if (r.second) return [held];
  if (self.lastTouchLineId===r.top.lineId &&
      (r.dash || Math.hypot(self.x-r.lip[0],self.z-r.lip[2])>=135)) return [];
  return [held];
}

// A knight dashing away on the bottom lane needs to turn before
// climbing. Use the overhang to cross above the dash, then leave
// through the open side of the shelf and run below it.
function overhang(self,foe,map,tick,previous,iron) {
  const dir=self.facing;
  if (iron<4 || !self.grounded || self.state!=='RSI_DASH' || self.vx*dir<720 || self.vx*dir>850 ||
      self.canNotJumpTime>0 || previous.includes('UP') || !previous.includes(key(dir)) ||
      foe.state!=='RSI_DASH' || !foe.grounded || foe.lineId!==self.lineId || foe.vx*dir> -750 ||
      foe.facing!==-dir || foe.skillId!=null || Math.abs(self.z-foe.z)>25 ||
      (self.x-foe.x)*dir<890 || (self.x-foe.x)*dir>1320) return null;
  const far=dir>0?'end':'start',back=dir>0?'start':'end',link=dir>0?'nextLine':'beforeLine';
  const level=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<10 &&
    Math.abs(l.start[2]-self.z)<25 && Math.abs(l.end[2]-self.z)<25;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!level(floor) || floor[link]>=0) return null;
  const edge=floor[far][0],room=(edge-self.x)*dir;
  if (room<395 || room>448 || (edge-floor[back][0])*dir<2520) return null;
  const at=(offset,height)=>surfaceBelow(map,edge-dir*offset,self.y+height,self.z,25);
  const middle=at(250,320),top=at(110,580),lane=at(550,765);
  if (!level(middle) || !level(top) || !level(lane) || middle[link]!==-2 || top[link]!==-2 ||
      Math.abs(middle[far][0]-edge)>20 || Math.abs(top[far][0]-edge)>20 ||
      Math.abs(middle.start[1]-self.y-240)>10 || Math.abs(top.start[1]-middle.start[1]-240)>10 ||
      Math.abs(lane.start[1]-top.start[1]-200)>10 || (edge-top[back][0])*dir<220 ||
      (edge-top[back][0])*dir>280 || Math.abs(lane[far][0]-middle[back][0])>30 ||
      at(room,320)!==middle || at(500,580)!==floor || at(1270,580)!==floor) return null;
  return {map,middle,top,dir,floor,lip:middle[back][0],start:tick};
}

// Use a neutral jump to let the pursuer pass below. Once clear
// of the inside lip, air dash only on the descent. The upper deck
// would intercept an earlier dash.
function followOverhang(path,self,foe,map,tick) {
  const age=tick-path.start,{floor,middle,top,dir,lip}=path;
  if (map!==path.map || age>215 || foe.skillId!=null || self.invincible ||
      Math.abs(foe.z-self.z)>45 || self.downForce) return null;
  if (!age) return [key(dir),'UP'];
  const away=key(-dir),clearance=(lip-self.x)*dir;
  if (!path.cross) {
    if (self.grounded) {
      if ((self.lineId!==middle.lineId && self.lineId!==top.lineId) || self.canNotJumpTime>0) return null;
      return ['UP'];
    }
    if (!['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return null;
    if (clearance<=80 || self.vy> -900) return self.y>top.start[1]+124 ? [away] : [];
    if ((foe.x-self.x)*dir<260 || foe.vx*dir<0) return null;
    path.cross=true;
  }
  const gap=(foe.x-self.x)*dir;
  if (gap<240 || gap>=1940 || foe.vx*dir< -350 ||
      (self.x-floor[dir>0?'start':'end'][0])*dir<520) return null;
  if (self.grounded) {
    if (self.lineId!==floor.lineId) return null;
    path.landed??=tick;
  }
  const d=path.landed==null ? -1 : tick-path.landed;
  if (d===1) return [];
  if (d===4 && self.state==='RSI_DASH' && self.canNotJumpTime<=0) return [away,'UP'];
  return [away];
}

export function createRfOverhangExit() {
  let run,last;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (tick!==last+1) reset();
    last=tick;
    if (self.professionId!=='RF' || foe.professionId!=='LK' || !foe.superArmor || !map?.lines ||
        self.state.startsWith('RSI_DAMAGE_') || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.skillId!=null ||
        self.manaBreak?.pendingDown || self.manaBreak?.active || self.hp<=0 || foe.hp<=0 ||
        held.some(k=>!['LEFT','RIGHT','DOWN','UP'].includes(k))) return reset();
    const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (!(iron>0)) return reset();
    run??=overhang(self,foe,map,tick,previous,iron);
    return run ? followOverhang(run,self,foe,map,tick) ?? reset() : null;
  }
  return {keys,reset};
}

// A short segment at a crest can hide a long runway. Require a
// continuous lane both to the pursuer and through the rebound.
function crestRun(self,foe,map,dir) {
  const forward=retreatArc(map,self,dir,.4);
  if (!(forward?.reach>=1130) || forward.lines.size<2) return null;
  const back=retreatArc(map,self,-dir,.4);
  if (!back || ![...back.lines].some(l=>l.lineId===foe.lineId)) return null;
  const lines=new Map();
  let room=0;
  for (const l of forward.lines) {
    const edge=dir>0?l.end:l.start;
    if (Math.max(Math.abs(self.z-l.start[2]),Math.abs(self.z-l.end[2]))>25) break;
    room+=Math.abs(edge[0]-(lines.size?(dir>0?l.start:l.end)[0]:self.x));
    lines.set(l,room);
  }
  if (room<1130) return null;
  for (let dx=0;dx<=1050;dx+=75) {
    const line=surfaceBelow(map,self.x+dx*dir,self.y+400,self.z,25);
    if (!lines.has(line)) return null;
  }
  return {lines,room};
}

// A pursuer who jumps out over the inside edge leaves the corner
// free for a dash jump. The upper shelf is too far inside for a vertical jump.
// Check the descent and the uphill run before taking the shelf.
function cornerCrossing(self,foe,map,iron) {
  const dir=-self.facing;
  if (!idle(self) || iron<1 || self.canNotJumpTime>0 || self.downForce ||
      foe.grounded || foe.state!=='RSI_JUMP_UP' || foe.lastTouchLineId!==self.lineId ||
      foe.vy<500 || foe.vx*dir<500 || foe.facing!==dir || foe.skillId!=null ||
      Math.abs(self.z-foe.z)>25 || foe.y<self.y || foe.y-self.y>160 ||
      (foe.x-self.x)*dir<175 || (foe.x-self.x)*dir>365) return null;
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<10 &&
    Math.abs(l.start[2]-self.z)<25 && Math.abs(l.end[2]-self.z)<25;
  const shelf=map.lines.find(l=>l.lineId===self.lineId);
  const front=l=>dir>0?l.end:l.start, back=l=>dir>0?l.start:l.end;
  if (!flat(shelf) || joinedFloor(map,shelf,-dir)) return null;
  const wall=back(shelf)[0], room=(self.x-wall)*dir;
  if (room<65 || room>125 || (front(shelf)[0]-self.x)*dir<265) return null;
  const upper=surfaceBelow(map,wall+dir*475,self.y+350,self.z,25);
  if (!flat(upper) || Math.abs(upper.start[1]-self.y-240)>15 ||
      (back(upper)[0]-wall)*dir<375 || (back(upper)[0]-wall)*dir>410 ||
      (front(upper)[0]-back(upper)[0])*dir<465) return null;
  const ramp=surfaceBelow(map,front(upper)[0]+dir*260,self.y,self.z,25);
  const crest=normalFloor(ramp) && joinedFloor(map,ramp,dir);
  const descent=crest && joinedFloor(map,crest,dir);
  const lower=normalFloor(ramp) && joinedFloor(map,ramp,-dir);
  if (!flat(crest) || !flat(lower) || !descent ||
      (front(lower)[0]-back(lower)[0])*dir<400 || (front(ramp)[1]-back(ramp)[1])<100 ||
      Math.abs(back(ramp)[0]-front(upper)[0])>20 || Math.abs(front(ramp)[2]-self.z)>25 ||
      front(descent)[1]>front(crest)[1]-100 || Math.abs(front(descent)[2]-self.z)>25 ||
      (front(descent)[0]-back(crest)[0])*dir<925) return null;
  return {dir,wall,shelf,upper,lower,ramp,crest,descent,map};
}

function crossCorner(path,self,foe,map,tick,previous) {
  const {dir,shelf,upper,lower,ramp,crest,wall}=path;
  if (map!==path.map || tick-path.start>230 || foe.skillId!=null ||
      !map.lines.includes(shelf) || !map.lines.includes(upper) ||
      Math.abs(self.z-foe.z)>35 || self.downForce) return null;
  const toward=key(dir);
  if (!path.jumped) {
    if (!self.grounded || self.lineId!==shelf.lineId || tick-path.start>15) return null;
    if (self.state==='RSI_WALK' && previous.includes(key(-dir))) return [];
    if ((self.x-wall)*dir>15 || foe.vy>500) return [key(-dir)];
    if (self.state!=='RSI_DASH' || self.canNotJumpTime>0 || previous.includes('UP')) return null;
    // If the knight cuts back into the corner, delay steering to pass
    // above the blade and descend under the opposite shelf.
    path.steerRise=(foe.x-self.x)*dir<300 ? 200 : 90;
    path.jumped=true;
    return ['UP'];
  }
  if (!self.grounded) {
    if (!['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return null;
    if (!path.steering && self.y-shelf.start[1]<path.steerRise) return [];
    path.steering=true;
    return [toward];
  }
  // With a long lead, turn from the far ledge onto its high shelf
  // instead of stopping at the second wall. Release on the next landing.
  if (path.returning) return self.lineId===upper.lineId ? [toward] : null;
  if (path.high) {
    if (self.lineId!==path.high.lineId || (self.x-foe.x)*dir<600 ||
        self.canNotJumpTime>0 || self.state!=='RSI_DASH') return null;
    const x=self.x-dir*475;
    const next=surfaceBelow(map,x,self.y+350,self.z,25);
    if (!normalFloor(next) || Math.abs(next.start[1]-self.y-240)>15 ||
        Math.abs(next.end[1]-next.start[1])>10) return null;
    Object.assign(path,{dir:-dir,shelf:path.high,upper:next,returning:true,
      steering:false,steerRise:90,start:tick});
    return ['UP'];
  }
  if (self.state==='RSI_DASH' && self.facing===dir &&
      (self.x-foe.x)*dir>500 && self.y<crest.start[1]) {
    const deck=joinedFloor(map,path.descent,dir);
    if (deck && self.lineId===deck.lineId && self.canNotJumpTime<=0) {
      const room=((dir>0?deck.end:deck.start)[0]-self.x)*dir;
      const high=surfaceBelow(map,self.x+dir*535,self.y+360,self.z,25);
      if (room>180 && normalFloor(high) && Math.abs(high.start[1]-self.y-240)<15 &&
          Math.abs(high.end[1]-high.start[1])<10) {
        if (room>265) return [toward];
        path.high=high;
        return [toward,'UP'];
      }
    }
  }
  if (![upper,lower,ramp,crest,path.descent].some(l=>l.lineId===self.lineId)) return null;
  // Leave the crest with enough runway to clear the downhill approach.
  if (self.lineId===crest.lineId && self.state==='RSI_DASH' && self.facing===dir &&
      self.canNotJumpTime<=0 && !previous.includes('UP') &&
      (self.x-(dir>0?crest.start:crest.end)[0])*dir>=100 &&
      (self.x-foe.x)*dir>240 && (self.x-foe.x)*dir<440) return [toward,'UP'];
  return [toward];
}

export function createRfIronSpacing() {
  let run,wait=0,last,exit;
  function reset() {run=exit=null;wait=0;return null;}
  function keys(self,foe,map,tick,previous,bolt) {
    if (tick!==last+1) reset();
    last=tick;
    // Destruction Rage can outlast the cast. Recheck the next shelf
    // before crossing back over a Knight who is still armored.
    if (self.professionId!=='RF' || foe.professionId!=='LK' || !map?.lines ||
        self.state.startsWith('RSI_DAMAGE_') || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.pendingDown || self.manaBreak?.active || self.hp<=0 || foe.hp<=0) return reset();
    if (!foe.superArmor) {
      // Drop onto the crest when the knight is still outside jab
      // range. Dashing back into his rising blade gives away the
      // grounded Awakening opportunity on this landing.
      if (run?.dodge && run.climb.quick && !self.grounded && self.skillId==null &&
          foe.skillId==null && self.awakening?.orbs>0 && !(self.awakening.remaining>0) &&
          (self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN') &&
          self.lastTouchLineId===run.climb.top.lineId && map.lines.includes(run.climb.top) &&
          Math.abs(self.vx)<2 && self.y>=foe.y && Math.abs(self.x-foe.x)>255)
        return self.y-run.climb.top.start[1]>140 ? ['DOWN'] : [];
      return reset();
    }
    if (exit) {
      if (tick-exit.start>125 || !map.lines.includes(exit.home)) return reset();
      if (self.skillId===24032) return null;
      if (self.skillId!=null || foe.skillId!=null || self.y-foe.y<250) return reset();
      if (!exit.second) {
        if (!idle(self) || self.lineId!==exit.home.lineId) return reset();
        const top=secondStep(self,map,exit.dir,exit.home);
        if (!top) return reset();
        Object.assign(exit,{second:true,dash:true,top,x:self.x,z:self.z,start:tick});
      }
      const keys=follow(exit,self,foe,map,tick,previous,0);
      return keys===null?reset():keys;
    }
    const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (!(iron>0) || self.skillId!=null) return reset();
    // A roll off the middle shelf can leave Raven in landing recovery
    // as an armored knight runs past. Take the jump cancel before the
    // knight turns. Only count separation during the initial ascent.
    const landing=self.grounded && self.state==='RSI_JUMP_LANDING' && self.lineId===foe.lineId &&
      Math.abs(self.vx)<=2 && foe.state==='RSI_DASH' && foe.facing===Math.sign(foe.x-self.x);
    const opening=landing ? Math.min(270,Math.abs(foe.vx)*.25) : 0;
    if (!run && !previous.length && (idle(self) || landing) && foe.grounded && foe.skillId==null &&
        iron>2 && Math.abs(foe.z-self.z)<20 && Math.abs(foe.x-self.x)+opening>550) {
      // Climb before the armored opponent turns back down the ramp.
      const dir=Math.sign(self.x-foe.x);
      if (foe.vx*dir< -700 && foe.y>=self.y && foe.y-self.y<=180) {
        const climb=rfSwitchback(self,map,dir);
        if (climb) run={climb,start:tick};
      }
    }
    if (run?.climb) {
      const {top,center}=run.climb;
      if (!map.lines.includes(top) || foe.skillId!=null || self.downForce ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.pendingDown)
        return reset();
      // On the crest, jump out of each approaching slash. Pick the
      // direction anew at touchdown, then brake a body width past the
      // center so the landing skid cannot take Raven over either edge.
      if (self.grounded && self.lineId===top.lineId) {
        if (self.state!=='RSI_JUMP_LANDING' || self.canNotJumpTime>0 || previous.includes('UP')) return reset();
        run.dodge=Math.sign(self.x-foe.x) || run.climb.dir;
        return ['UP'];
      }
      if (run.dodge) {
        if (self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
        return (self.x-center)*run.dodge<70 ? [key(run.dodge)] : [];
      }
      if (tick-run.start>100) return reset();
      return switchbackKeys(run.climb,self,previous) ?? reset();
    }
    if (!run && !previous.length) {
      const corner=cornerCrossing(self,foe,map,iron);
      if (corner) run={corner:{...corner,start:tick}};
    }
    if (run?.corner) return crossCorner(run.corner,self,foe,map,tick,previous) ?? reset();
    if (run?.home) {
      // The descending Knight is in vertical reach as the last armor
      // ticks expire. Keep a 50 MP follow-up after Charged Bolt.
      if (run.dash && !run.second && self.grounded && self.lineId===run.top.lineId &&
          self.state==='RSI_DASH_JUMP_LANDING' && Math.abs(self.vx)<2 &&
          !foe.grounded && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vy> -450 &&
          !foe.invincible && foe.skillId==null && Math.hypot(foe.x-self.x,foe.z-self.z)<65 &&
          self.y-foe.y>80 && self.y-foe.y<180 && iron<=2/60 && self.mp>=130) {
        const home=run.top,skill=bolt?.();
        reset();
        if (skill && !previous.includes(skill)) {
          exit={home,dir:-self.facing,start:tick};
          return [skill];
        }
        return null;
      }
      const keys=follow(run,self,foe,map,tick,previous,iron);
      return keys===null?reset():keys;
    }
    if (!run && !previous.length && iron>=.65) {
      const step=crossing(self,foe,map,iron);
      if (step) {
        run={...step,start:tick};
        return [key(step.dir)];
      }
    }
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    const dir=Math.sign(self.x-foe.x);
    if (run?.vertical) {
      // Let the normal crossing decision read the actual chase on landing.
      if (self.grounded || tick-run.start>55 || foe.skillId!=null || !map.lines.includes(run.vertical) ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
          ![run.origin,run.vertical.lineId].includes(self.lastTouchLineId)) return reset();
      return [];
    }
    // The curved runway ends too soon for a flea step. Take the shelf
    // straight above the slope while there is time to jump and recover.
    if (!run && idle(self) && idle(foe) && !self.superArmor && !(self.forceInvincible>0) &&
        !self.downForce && !previous.length && !(self.canNotJumpTime>0) && foe.skillId==null &&
        iron>=1.6 && gap>=1150 && gap<=1550 && Math.abs(self.z-foe.z)>=500) {
      const path=bend(map,self,foe,dir,0);
      const shelf=surfaceBelow(map,self.x,self.y+380,self.z,25);
      if (path && path.room<700 && normalFloor(shelf) &&
          Math.min(self.x-shelf.start[0],shelf.end[0]-self.x)>60 &&
          shelf.start[1]-self.y>=225 && shelf.start[1]-self.y<=315 &&
          crossingLane(self,foe,map,-dir,false,shelf,shelf.start[1])) {
        run={vertical:shelf,origin:self.lineId,start:tick};
        return ['UP'];
      }
    }
    // A protected wakeup at a dead end can leave RF under a high
    // shelf with nowhere to run. Take the shelf before the armored
    // knight can cross the lane. Reserve a landing away from its lip.
    if (!run && self.forceInvincible>0 && idle(self) && idle(foe) &&
        self.lineId!=null && foe.lineId===self.lineId && !previous.length &&
        !self.superArmor && !(self.canNotJumpTime>0) && !self.downForce &&
        gap>=1080 && gap<=1570 && iron>=1.45 && foe.skillId==null && self.mp<80) {
      const ground=map.lines.find(l=>l.lineId===self.lineId);
      const top=surfaceBelow(map,self.x,self.y+370,self.z,25);
      if (normalFloor(ground) && normalFloor(top) && surfaceBelow(map,self.x,self.y+20,self.z,25)===ground &&
          top.start[1]-self.y>=200 &&
          top.start[1]-self.y<=270 && Math.abs(top.start[1]-top.end[1])<8 &&
          Math.min(self.x-top.start[0],top.end[0]-self.x)>10 &&
          (dir>0?ground.end[0]-self.x:self.x-ground.start[0])<95 &&
          surfaceBelow(map,self.x-dir*225,self.y+370,self.z,25)===top) {
        run={refuge:top,origin:ground,dir:-dir,start:tick};
        return ['UP'];
      }
    }
    if (run?.refuge) {
      if (self.grounded || tick-run.start>55 || foe.skillId!=null || !map.lines.includes(run.refuge) ||
          !map.lines.includes(run.origin) ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
          (self.lastTouchLineId!==run.origin.lineId && self.lastTouchLineId!==run.refuge.lineId)) return reset();
      // A released tap may still qualify for an air dash. The shelf
      // covers a gentle drift, not the full length of that dash.
      const drift=key(run.dir);
      const tapped=self.tapTimes?.[drift]!=null && self.tapReleased?.[drift];
      return tick===run.start+1 && !tapped ? [drift] : [];
    }
    if (!run) {
      if (!idle(self) || previous.length || self.canNotJumpTime>0 || self.downForce ||
          iron<.65 || !foe.grounded) return reset();
      if (++wait<9) return null;
      if (iron>=.65 && gap>=525 && gap<=1330 && !self.superArmor &&
          !(self.forceInvincible>0) && self.lineId!==foe.lineId &&
          foe.vx*dir>=0 && foe.skillId==null && Math.abs(self.z-foe.z)<25 &&
          Math.abs(self.y-foe.y)<=210 && !foe.invincible &&
          ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(foe.state)) {
        const path=crestRun(self,foe,map,dir);
        if (path) {
          run={...path,start:tick,dir,crest:true};
          return [key(dir)];
        }
      }
      if (iron<1.35) return reset();
      const top=upperDeck(self,foe,map);
      if (top) {
        const toward=Math.sign(top.start[0]+top.end[0]-2*self.x)||self.facing;
        run={top,start:tick,dir:toward,hops:0};
        return [key(toward)];
      }
      if (!(self.forceInvincible>0) || !idle(foe) || foe.skillId!=null ||
          gap<285 || gap>1100 || Math.abs(self.y-foe.y)>190) return reset();
      const path=bend(map,self,foe,dir);
      if (!path) return reset();
      run={...path,start:tick,dir};
      return [key(dir)];
    }
    const held=key(run.dir);
    if (run.top) {
      if (self.y-foe.y<410 || tick-run.start>58 || foe.skillId!=null ||
          (self.grounded?self.lineId:self.lastTouchLineId)!==run.top.lineId ||
          !map.lines.includes(run.top)) return reset();
      if (run.inputs?.length) {
        const next=run.inputs.shift();
        if (!run.inputs.length) run.dir=-run.dir;
        return next;
      }
      if (run.hops>=4 || !self.grounded || iron<.6 || self.canNotJumpTime>0 ||
          Math.min(self.x-run.top.start[0],run.top.end[0]-self.x)<230) return reset();
      if (self.state==='RSI_DASH' && self.facing===run.dir && !previous.includes('UP')) {
        ++run.hops;
        run.inputs=footworkHop(run.dir);
        return run.inputs.shift();
      }
      if (!idle(self) && !['RSI_WALK','RSI_DASH','RSI_JUMP_LANDING'].includes(self.state)) return reset();
      return previous.includes(held)?[]:[held];
    }
    if (dir!==run.dir || tick-run.start>90 || foe.skillId!=null) return reset();
    const floor=map.lines.find(l=>l.lineId===(self.grounded?self.lineId:self.lastTouchLineId));
    if (!run.lines.has(floor)) return reset();
    if (self.grounded) {
      if (tick-run.start>6 || self.canNotJumpTime>0) return reset();
      if (self.state==='RSI_DASH' && self.facing===dir && !previous.includes('UP')) return [held,'UP'];
      if (idle(self) || self.state==='RSI_WALK') return previous.includes(held)?[]:[held];
      return reset();
    }
    if (self.state!=='RSI_DASH_JUMP' || self.facing!==dir) return reset();
    // Cancel the forced fall on the first available tick. A complete
    // rebound clears the landing lock before we release for the coast.
    if (self.downForce) return [held,'UP'];
    // Reserve the complete next hop plus a neutral landing skid, even
    // when the turn shortens the straight-line distance to the edge.
    const edge=dir>0?floor.end:floor.start;
    const remaining=run.room-run.lines.get(floor)+Math.hypot(self.x-edge[0],self.z-edge[2]);
    if (gap>=1360 || remaining<690 || iron<(run.crest ? .45 : .85)) return reset();
    if (self.vy>0 && self.vy<2200) return [held,'DOWN'];
    return [held];
  }
  return {keys,reset};
}
