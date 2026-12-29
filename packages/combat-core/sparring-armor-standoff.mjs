import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const waiting=a=>a.grounded && (a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT') && Math.abs(a.vx)<10;
const key=sign=>sign>0?'RIGHT':'LEFT';
const timed=b=>b?.finalizers?.find(t=>t.kind==='time')?.remaining ?? 0;

// An overlapping side platform can be reachable by jump even when
// there is no walkable exit. Turn after takeoff so the turn itself
// does not consume Up. On top, vary the landing inside the shelf.
function shelfHop(self,foe,map,dir,gap) {
  if (self.professionId!=='LK' || !self.superArmor || !dir || !waiting(self) ||
      self.lineId==null || self.canNotJumpTime>0 || self.buffControls?.jumpBlock ||
      protection(self)<.45 || protection(foe)<.4 || Math.abs(self.z-foe.z)>20) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!shelf(floor,self,12) || surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor) return null;
  const room=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
  if (gap>=300 && gap<=730 && foe.grounded && foe.lineId===self.lineId && room>=35 && room<=95) {
    const at=x=>surfaceBelow(map,self.x+dir*x,self.y+390,self.z,25);
    const top=at(170);
    if (at(0)===floor && normalFloor(top) && top!==floor &&
        top.start[1]-self.y>=200 && top.start[1]-self.y<=255 &&
        Math.abs(top.start[1]-top.end[1])<8 && [70,260,385].every(x=>at(x)===top))
      return {side:dir,cut:13};
  }
  const width=floor.end[0]-floor.start[0];
  if (gap>=650 && self.y-foe.y>=-160 && width>=400 && width<=540 &&
      surfaceBelow(map,self.x,self.y+390,self.z,25)===floor) {
    const side=room<width*.5?-dir:dir;
    if (surfaceBelow(map,self.x+side*180,self.y+390,self.z,25)===floor)
      return {side,cut:2,brake:true};
  }
  return null;
}

// Both swords can stall when their armor overlaps with GM endurance.
// Release only an extended neutral wait. A single empty sample may be
// the release half of a dash, jump cancel or delayed skill input.
export function createEnduranceRetreat() {
  let run,count=0,last,stalled=0;
  function clearDash(){run=null;count=0;return null;}
  function reset(){stalled=0;last=null;return clearDash();}
  function keys(self,foe,map,frame,held) {
    if (last!=null && frame!==last+1) reset();
    stalled=last===frame-1 && !held.length && waiting(self) && self.superArmor &&
      foe.professionId==='GM' && foe.superArmor && !self.inputLock && !self.worldStop &&
      !self.hitStop && !self.buffControls?.inputBlock ? stalled+1 : 0;
    last=frame;
    if (foe.professionId!=='GM' || !foe.superArmor || !map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        held.some(k=>k!=='LEFT' && k!=='RIGHT' && k!=='UP' && k!=='DOWN')) return reset();
    const dir=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    if (run?.hop) {
      const age=frame-run.start;
      if (self.grounded || age<1 || age>(run.hop.brake?40:run.hop.cut) || run.map!==map || !self.superArmor ||
          run.dir!==dir || self.buffControls?.jumpBlock || foe.skillId!=null ||
          !['RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      if (run.hop.brake && age>=run.hop.cut) return ['DOWN'];
      if (age===run.hop.cut) {
        reset();
        return ['DOWN'];
      }
      return [key(run.hop.side)];
    }
    if (!run) {
      if (stalled>=3 && foe.skillId==null) {
        const hop=shelfHop(self,foe,map,dir,gap);
        if (hop) {
          run={hop,start:frame,dir,map};
          return ['UP'];
        }
      }
      if (!self.superArmor || !dir || held.length || !waiting(self) || gap>815 || Math.abs(self.z-foe.z)>50 ||
          self.lineId==null || !foe.grounded || foe.lineId!==self.lineId || protection(foe)<.8) return clearDash();
      if (++count<12) return null;
      const arc=retreatArc(map,self,dir);
      if (!(arc?.reach>=780)) return clearDash();
      run={dir,start:frame,map};
    }
    const age=frame-run.start,k=key(dir);
    if (run.map!==map || run.dir!==dir || age>32 || gap>=1060 ||
        self.state.startsWith('RSI_DAMAGE_') || (foe.skillId!=null && age>0)) return reset();
    if (!self.grounded) return self.state==='RSI_DASH_JUMP'?[k]:reset();
    const lane=retreatArc(map,self,dir);
    if (!(lane?.reach>170)) return reset();
    if (age===1) return [];
    if (age>=3 && self.state==='RSI_DASH' && self.canNotJumpTime<=0 &&
        !self.buffControls?.jumpBlock && lane.reach>=775) return [k,'UP'];
    return [k];
  }
  return {keys,reset};
}

// Iron Body pauses Destruction Rage. The latter can still be running
// when the knight loses the Iron Body buff on the way back down.
export function knightArmorRemaining(actor) {
  const iron=timed(actor.buffs?.find(b=>b.templateId===18));
  return Math.max(0,iron)+Math.max(0,actor.destructionRageRemaining??0);
}

export function protection(actor) {
  let buff=0;
  for (const effect of actor.buffs??[]) {
    if (effect.behaviors?.some(b=>b.kind==='superArmor')) buff=Math.max(buff,timed(effect));
  }
  // Destruction Rage pauses while a separate armor effect is active.
  return buff+Math.max(0,actor.destructionRageRemaining??0);
}

// Follow the actual walkable path, including changes in depth. A projected
// X distance alone is misleading near the short, curved seams on Besma Lake.
export function retreatArc(map,actor,sign,maxGrade=.4) {
  if (Math.abs(sign)!==1 || actor.lineId==null) return null;
  let line=map?.lines?.find(l=>l.lineId===actor.lineId),reach=0;
  const lines=new Set();
  while (normalFloor(line) && !lines.has(line)) {
    const {start:a,end:b}=line,dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
    if (dx<=0 || Math.abs(b[1]-a[1])>maxGrade*length) break;
    if (!lines.size) {
      const x=actor.x-a[0],z=actor.z-a[2],along=(x*dx+z*dz)/length;
      if (along<-.5 || along>length+.5 || Math.abs(x*dz-z*dx)>25*length) return null;
      reach=Math.max(0,sign>0?length-along:along);
    } else reach+=length;
    lines.add(line);
    line=joinedFloor(map,line,sign);
  }
  return lines.size?{reach,lines}:null;
}

function shelf(line,self,margin) {
  return normalFloor(line) && Math.abs(line.start[1]-line.end[1])<8 &&
    Math.min(self.x-line.start[0],line.end[0]-self.x)>=margin &&
    Math.max(Math.abs(line.start[2]-self.z),Math.abs(line.end[2]-self.z))<=25;
}

// A side shelf must continue the tangent of the final segment. The deck
// overhead and the floor below the lip can share its X and Z coordinates.
export function raisedExit(map,floor,sign,minWidth=700) {
  const [a,b,exit]=sign>0?['start','end','nextLine']:['end','start','beforeLine'];
  if (!normalFloor(floor) || floor[exit]!==-1 || Math.abs(floor[a][1]-floor[b][1])>8) return null;
  const [x,y,z]=floor[b],dx=x-floor[a][0],dz=z-floor[a][2];
  const length=Math.hypot(dx,dz);
  return map.lines.find(l=>{
    if (!normalFloor(l) || Math.abs(l[b][1]-l[a][1])>8 ||
        Math.hypot(l[a][0]-x,l[a][2]-z)>5 || l[a][1]-y<200 || l[a][1]-y>260) return false;
    const vx=l[b][0]-l[a][0],vz=l[b][2]-l[a][2];
    const width=Math.hypot(vx,vz);
    return vx*sign>0 && width>=minWidth && vx*dx+vz*dz>=.99*width*length;
  })??null;
}

// A straight jump can reach a shelf that follows the same bend in
// depth. Require clearance at the takeoff point and on both sides of
// the landing, since the actors may drift slightly during recovery.
function overheadShelf(map,self,floor) {
  const top=surfaceBelow(map,self.x,self.y+335,self.z,25);
  if (!normalFloor(top) || top===floor || Math.abs(top.start[1]-top.end[1])>8 ||
      top.start[1]-self.y<200 || top.start[1]-self.y>305 ||
      Math.min(self.x-top.start[0],top.end[0]-self.x)<50 ||
      surfaceBelow(map,self.x,top.start[1],self.z,25)!==floor) return null;
  const dx=top.end[0]-top.start[0],dz=top.end[2]-top.start[2];
  if (Math.hypot(dx,dz)<310) return null;
  for (const side of [-1,1]) {
    const x=self.x+side*40,z=self.z+side*40*dz/dx;
    if (surfaceBelow(map,x,self.y+375,z,25)!==top ||
        surfaceBelow(map,x,top.start[1],z,25)!==floor) return null;
  }
  return top;
}

// In a two-level corner, the direction away from the other actor can
// lead straight into the wall. Take the long side of the lower lane.
function stairRun(self,foe,map,floor,upper) {
  if (self.professionId!=='LK' || !normalFloor(upper) || !flatLane(floor,self.z) ||
      !flatLane(upper,self.z) || foe.y-self.y<430 || foe.y-self.y>505) return null;
  const dir=Math.sign(floor.start[0]+floor.end[0]-2*self.x);
  if (!dir) return null;
  const [back,front]=dir>0?['start','end']:['end','start'];
  if (Math.abs(floor[back][0]-self.x)>240 || (floor[front][0]-self.x)*dir<2300 ||
      Math.abs(upper[back][0]-floor[back][0])>45 || (upper[front][0]-self.x)*dir<100) return null;
  const middle=surfaceBelow(map,self.x,self.y+355,self.z);
  if (!normalFloor(middle) || !flatLane(middle,self.z) ||
      middle.start[1]-self.y<200 || middle.start[1]-self.y>270 ||
      (middle[front][0]-self.x)*dir<285 || (middle[front][0]-self.x)*dir>520 ||
      surfaceBelow(map,self.x+dir*225,self.y+355,self.z)!==middle ||
      surfaceBelow(map,self.x+dir*225,middle.start[1],self.z)!==floor) return null;
  for (const x of [600,950,1300,1650,1950])
    if (surfaceBelow(map,self.x+dir*x,self.y+370,self.z)!==floor) return null;
  return {map,dir,middle,upper,floor};
}

function flatLane(line,z) {
  return Math.abs(line.start[1]-line.end[1])<8 &&
    Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<=25;
}

export function clearRunway(self,map,dir,margin) {
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=6 &&
    Math.abs(floor.end[2]-floor.start[2])<=25 &&
    [-90,0,95,190,margin].every(v=>surfaceBelow(map,self.x+v*dir,self.y+180,self.z,25)===floor);
}

// Reverse with Up immediately after the dive. Callers check the
// landing corridor, opponent state and time left before committing.
export function pairedHopKeys(run,self,age,previous) {
  if (age<0 || age>16 || self.canNotJumpTime>0) return null;
  // The first landing tap can enter Dash directly if the earlier
  // turn did not consume the double tap. In that case holding away
  // through touchdown prevents a fresh dash toward the opponent.
  if (age===9) run.earlyDash=self.state==='RSI_DASH';
  if (age===15 && run.earlyDash) return [key(run.dir)];
  if (age===16) return self.grounded ? [key(run.earlyDash?run.dir:-run.dir)] : null;
  const dir=age<8 ? run.dir : -run.dir, horizontal=key(dir);
  switch (age%8) {
    case 0: return self.grounded ? [horizontal] : null;
    case 1: case 7: return [];
    case 2: return self.grounded ? [horizontal] : null;
    case 3: return self.state==='RSI_DASH' ? [horizontal,'UP'] : null;
    case 4: return self.state==='RSI_DASH_JUMP' ? [horizontal] : null;
    case 5: return self.state==='RSI_DASH_JUMP' && self.vy>0 ? [horizontal,'DOWN'] : null;
    case 6: return self.downForce && previous.includes('DOWN') ? [key(-dir),'UP'] : null;
  }
  return null;
}

// Endurance can expire well before the knight's Destruction Rage.
// Use a connected slope, then two staggered shelves, to change sides.
// Require walkable terrain under the inward drop before starting the run.
function ridgePath(self,map,dir) {
  const path=retreatArc(map,self,dir);
  if (!path || path.reach<840 || path.lines.size<2) return null;
  const base=[...path.lines].at(-1),[x,y,z]=dir>0?base.end:base.start;
  const at=(d,h)=>surfaceBelow(map,x+dir*d,y+h,z,25);
  const side=at(90,330),high=at(-245,560);
  if (Math.abs(base.start[1]-base.end[1])>8 || Math.abs(base.start[2]-base.end[2])>25 ||
      !normalFloor(side) || !normalFloor(high) || Math.abs(side.end[1]-side.start[1])>8 ||
      Math.abs(high.end[1]-high.start[1])>8 || side.start[1]-y<205 || side.start[1]-y>265 ||
      high.start[1]-side.start[1]<210 || high.start[1]-side.start[1]>270 ||
      ![15,275].every(d=>at(d,330)===side) || ![-115,-440].every(d=>at(d,560)===high)) return null;
  const lip=(dir>0?high.start:high.end)[0];
  if (![45,180,335,440].every(d=>path.lines.has(surfaceBelow(map,lip-dir*d,high.start[1],z,25)))) return null;
  return {map,dir,base,side,high};
}

function runRidge(path,self,foe,frame,previous) {
  const {dir,base,side,high,map}=path,back=key(-dir);
  const gap=(self.x-foe.x)*dir;
  if (frame-path.start>330 || foe.skillId!=null || Math.abs(self.z-foe.z)>35) return null;
  if (path.climbing) {
    if (!self.grounded) {
      if (path.crossed) return gap<0 && self.state==='RSI_DASH_JUMP' ? [back] : null;
      return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ? [back] : null;
    }
    if (self.lineId===side.lineId && frame-path.climbing<=5 && self.canNotJumpTime<=0)
      return self.state==='RSI_WALK' && self.facing===-dir ? [back,'UP'] : [back];
    if (self.lineId===high.lineId && self.y-foe.y>=45 &&
        (gap<=100 || (gap<=200 && foe.vx*dir>=650 && self.y-foe.y>=350))) {
      path.crossed=true;
      if (self.state==='RSI_JUMP_LANDING'||self.state==='RSI_WALK') return [];
      return waiting(self)||self.state==='RSI_DASH' ? [back] : null;
    }
    if (!path.crossed || gap>=0 || self.state!=='RSI_DASH' || self.vx*dir>=-500) return null;
    // Carry the landing dash onto the next safe slope if the knight is still armored.
    const next=ridgePath(self,map,-dir);
    if (!next) return null;
    Object.assign(path,next,{climbing:0,crossed:false,start:frame});
    return [back];
  }
  if (gap<=0) return null;
  if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [key(dir)] : null;
  if (self.lineId===side.lineId && self.state==='RSI_DASH' && gap>=750 && self.y-foe.y>=95) {
    path.climbing=frame;
    return [];
  }
  const lane=retreatArc(map,self,dir);
  if (!lane || lane.reach<245 || !lane.lines.has(base) ||
      !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_DASH','RSI_WALK'].includes(self.state)) return null;
  if (self.lineId===base.lineId && self.state==='RSI_DASH' && self.vx*dir>750 && self.vx*dir<860 &&
      gap>=525 && lane.reach>=440 && lane.reach<=460 && self.canNotJumpTime<=0 && !previous.includes('UP'))
    return [key(dir),'UP'];
  return frame===path.start+1 && self.state!=='RSI_DASH' ? [] : [key(dir)];
}

// At the closed end of a bend the short segment can hide a long
// descending lane behind the knight. Cross under guard only where
// the ramp has its own shelf and a second step above its far edge.
function guardedSteps(self,foe,map,floor,dir) {
  const [a,b,stop]=dir>0?['start','end','beforeLine']:['end','start','nextLine'];
  if (floor[stop]!==-1 || Math.abs(floor.start[1]-floor.end[1])>8) return null;
  const ramp=joinedFloor(map,floor,dir);
  if (!ramp || ramp[a][1]-ramp[b][1]<45 ||
      !(retreatArc(map,self,dir)?.reach>=1300)) return null;
  const [x,y,z]=floor[b],dx=x-floor[a][0],dz=z-floor[a][2],size=Math.hypot(dx,dz);
  const toLip=Math.hypot(x-self.x,z-self.z);
  if (toLip<190 || toLip>305 || Math.hypot(x-foe.x,z-foe.z)>190) return null;
  const at=d=>surfaceBelow(map,x+dx*d/size,y+365,z+dz*d/size,25);
  const middle=at(70);
  // Two normal jumps carry GM about 670 units along the tangent.
  // The first landing must have space for the second takeoff.
  if (!normalFloor(middle) || Math.abs(middle[a][1]-y-240)>8 ||
      Math.hypot(middle[a][0]-x,middle[a][2]-z)>5 ||
      Math.hypot(middle[b][0]-ramp[b][0],middle[b][2]-ramp[b][2])>5 ||
      toLip+Math.hypot(middle[b][0]-x,middle[b][2]-z)>670 ||
      at(310)!==middle || at(-toLip)!==floor ||
      surfaceBelow(map,foe.x,foe.y+365,foe.z,25)!==floor) return null;
  const upper=raisedExit(map,middle,dir,335);
  if (!upper || !(retreatArc(map,{lineId:upper.lineId,x:upper[a][0],z:upper[a][2]},dir)?.reach>=850)) return null;
  return {map,dir,floor,middle,upper};
}

// A prior landing may already have put GM on the middle step. A
// knight below it can wait out her shorter guard and jump through
// the shelf. Cross above him before he turns and reserve the upper
// deck for the return. Project both points onto the bend in depth.
function finishSteps(self,map,middle,other,dir) {
  const [a,b]=dir>0?['start','end']:['end','start'];
  if (!normalFloor(other) || Math.abs(middle[a][2]-middle[b][2])<80 ||
      surfaceBelow(map,self.x,self.y+370,self.z,25)!==middle) return null;
  const upper=raisedExit(map,middle,dir,335);
  if (!upper || Math.abs(upper[a][1]-self.y-240)>15) return null;
  const [x,,z]=upper[a],distance=Math.hypot(x-self.x,z-self.z);
  if (distance<175 || distance>285 ||
      !(retreatArc(map,{lineId:upper.lineId,x,z},dir)?.reach>=850)) return null;
  const below=surfaceBelow(map,self.x,self.y,self.z,25);
  if (!normalFloor(below)) return null;
  const lane=retreatArc(map,{lineId:below.lineId,x:self.x,z:self.z},dir);
  if (!lane?.lines.has(other)) return null;
  return {map,dir,floor:middle,middle,upper,fromMiddle:true};
}


// A short side deck offers no retreat when the other sword holds the
// open end. Cross under the remaining armor only if the next shelf
// can catch a forward dash jump well beyond the blocking fighter.
function cornerShelf(self,foe,map,dir,gap) {
  if (self.professionId!=='GM' || foe.professionId!=='LK' || !waiting(foe) ||
      self.lineId==null || self.lineId!==foe.lineId || foe.invincible || foe.forceInvincible ||
      gap<185 || gap>330 || Math.abs(self.z-foe.z)>15 || self.downForce ||
      protection(self)<1.1 || protection(foe)<protection(self)+.4) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const [a,b]=dir>0?['start','end']:['end','start'];
  if (!normalFloor(floor) || !flatLane(floor,self.z) || floor.beforeLine!==-1 || floor.nextLine!==-1 ||
      (self.x-floor[a][0])*dir>145 || (floor[b][0]-foe.x)*dir>155) return null;
  const surface=d=>surfaceBelow(map,self.x+dir*d,self.y+395,self.z,20);
  const upper=surface(535);
  if (!normalFloor(upper) || !flatLane(upper,self.z) || upper[a][1]-self.y<210 || upper[a][1]-self.y>250 ||
      surface(0)!==floor || surface(gap)!==floor || surface(445)!==upper || surface(655)!==upper)
    return null;
  return {floor,upper,dir};
}

function climbCorner(move,self,foe,age) {
  const {floor,upper,dir}=move.cross,k=key(dir);
  if (age>38 || foe.y>upper.start[1]+100 || protection(self)<.2) return null;
  if (age<=3) {
    if (!self.grounded || self.lineId!==floor.lineId || self.facing!==dir) return null;
    if (age<3) return age===1?[]:[k];
    return self.state==='RSI_DASH' && !self.canNotJumpTime ? [k,'UP'] : null;
  }
  if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.vx*dir>0?[k]:null;
  return self.lineId===upper.lineId && (self.x-foe.x)*dir<425 &&
    ((dir>0?upper.end:upper.start)[0]-self.x)*dir>110 ? [k] : null;
}

// Long armor overlaps can leave both fighters waiting at opposite lips.
// A return hop needs room to brake on the way back as well as on takeoff.
export function createArmorPace() {
  let idle=0,last,move;
  function reset(){move=null;last=null;idle=0;return null;}
  function keys(self,foe,map,tick,previous,wanted) {
    if (last!=null && tick!==last+1)reset();
    last=tick;
    if (!self.superArmor || !foe.superArmor || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.hitStop || self.worldStop ||
        foe.hitStop || foe.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_') ||
        foe.state.startsWith('RSI_DAMAGE_') || !['LK','GM'].includes(foe.professionId) ||
        wanted.some(k=>!['LEFT','RIGHT','DOWN','UP'].includes(k)))return reset();
    const away=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    if (!away) return reset();
    if (move) {
      const age=tick-move.start;
      if (move.map!==map || move.target!==foe.id || age<=0)return reset();
      if (move.cross) return climbCorner(move,self,foe,age)??reset();
      if (move.away!==away)return reset();
      if (move.hop) {
        // Check each leg separately. Finish the Down to Up cancel before
        // deciding whether another approach is still safe.
        const leg=age<8?move.dir:-move.dir;
        if (leg===-away && age%8!==6 && (gap<520 || foe.vx*away>650))return reset();
        return pairedHopKeys(move,self,age,previous)??reset();
      }
      // GM slides back toward the other fighter in the landing pose.
      // A single outward tap on the first grounded frame stops the slide.
      if (move.brake && age<=52 && !wanted.length && self.facing===away) {
        if (self.grounded && self.lineId===move.line && self.state==='RSI_JUMP_LANDING') {
          reset();
          return [key(away)];
        }
        if (age>22 && !self.grounded && ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state))return [];
      }
      if (age>22 || self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state))
        return reset();
      // A standing hop uses a short held brake. The dash-hop branch
      // above reverses with a fresh Up on the very next frame.
      if (age<=2)return move.dir?[key(move.dir)]:[];
      if (self.vy>0 && !self.downForce && age<=6)return ['DOWN'];
      if (previous.includes('DOWN'))return ['UP'];
      return [];
    }
    if (wanted.length || previous.length || !waiting(self) || self.canNotJumpTime>0 ||
        protection(self)<.82 || protection(foe)<.82)return reset();
    const split=Math.abs(self.z-foe.z)>60 || Math.abs(self.y-foe.y)>100;
    if (++idle===5 && !split) {
      const cross=cornerShelf(self,foe,map,-away,gap);
      if (cross) {
        move={map,target:foe.id,start:tick,cross};
        return [key(cross.dir)];
      }
    }
    if (idle<(split?32:40))return null;
    idle=0;
    const back=retreatArc(map,self,away),front=retreatArc(map,self,-away);
    if (!back || !front)return null;
    const open=back.reach>325 && Math.abs(self.z-foe.z)<65;
    const edge=protection(self)-protection(foe);
    const dir=open && gap<(edge<0?900:700)?away:
      gap>1000 && front.reach>320 && back.reach>80 && !split && foe.vx*away<150 && edge>=-.15?-away:0;
    if (dir) {
      move={map,target:foe.id,start:tick,away,dir,hop:true};
      return [key(dir)];
    }
    if (Math.min(back.reach,front.reach)<20 || back.reach+front.reach<290)return null;
    const brake=self.professionId==='GM' && self.facing===away && gap>=810 && back.reach>=80;
    move={map,target:foe.id,start:tick,away,dir:back.reach>=135 && gap<810?away:0,hop:false,
      brake,line:self.lineId};
    return ['UP'];
  }
  return {keys,reset};
}

// Both fighters can hold timed armor while only one of them is moving.
// Reserve a clear lane for the double jump. A short retreat over joined
// ground still works when the path curves out of the current depth lane.
export function createArmorFootwork() {
  let still=0,run;
  const reset=()=>{still=0;run=null;return null;};
  function keys(self,foe,map,frame,previous,held) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || !self.superArmor || !foe.superArmor ||
        !['GM','LK'].includes(foe.professionId) || self.skillId!=null || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.hitStop || self.worldStop || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.state.startsWith('RSI_DAMAGE') || foe.state.startsWith('RSI_DAMAGE') ||
        foe.worldStop || foe.hitStop || held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)))return reset();
    const dir=Math.sign(self.x-foe.x),gap=Math.abs(foe.x-self.x);
    if (run) {
      const age=frame-run.start;
      if (age<1 || run.last!==frame-1 || run.map!==map || run.id!==foe.id || run.dir!==dir)return reset();
      run.last=frame;
      if (run.hop)return pairedHopKeys(run,self,age,previous)??reset();
      if (age>=run.length || !self.grounded || !run.lines.has(map.lines.find(l=>l.lineId===self.lineId)))return reset();
      if (age===1)return [];
      if (age===3 && self.state==='RSI_DASH')return [key(dir),'UP'];
      return [key(dir)];
    }
    if (!waiting(self) || held.length || !dir || self.canNotJumpTime>0 ||
        gap>980 || Math.abs(foe.y-self.y)>100 || Math.abs(foe.z-self.z)>65 ||
        protection(self)<1.1 || protection(foe)<1.1)return reset();
    if (++still<18)return null;
    still=0;
    const path=retreatArc(map,self,dir);
    if (!path || path.reach<320)return null;
    const hop=gap>480 && (clearRunway(self,map,dir,245) ||
      path.reach>360 && path.lines.size>1 && Math.abs(self.z-foe.z)<20);
    run={start:frame,last:frame,map,id:foe.id,dir,hop,lines:path.lines,
      length:gap<120 && Math.abs(self.y-foe.y)<35 ? 4 : 3};
    return [key(dir)];
  }
  return {keys,reset};
}

export function createSparringArmorStandoff() {
  let last,wait=0,run;
  function reset(){wait=0;run=null;return null;}
  function keys(self,foe,map,frame,previous,escape) {
    if (frame!==last+1) reset();
    last=frame;
    if ((!self.superArmor && !run?.exitLane && !run?.ridge && !run?.steps) || !foe.superArmor || foe.professionId!=='LK' || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (!(timed(foe.buffs?.find(b=>b.templateId===18))>0)) {
      if (!(foe.destructionRageRemaining>0)) return reset();
      if (!run?.ridge) {
        const own=timed(self.buffs?.find(b=>b.templateId===542)),gap=Math.abs(self.x-foe.x);
        if (self.professionId!=='GM' || !(own>0 && own<=.6) || !(self.mp<self.manaBreak?.minimumCharge) ||
            foe.destructionRageRemaining<=own+1 || !waiting(self) || !waiting(foe) || foe.skillId!=null ||
            !Array.isArray(escape) || escape.length || self.lineId!==foe.lineId ||
            gap<235 || gap>470 || Math.abs(self.z-foe.z)>30) return reset();
        const path=ridgePath(self,map,Math.sign(self.x-foe.x));
        if (!path) return reset();
        run={ridge:true,...path,start:frame};
      }
      if (map!==run.map) return reset();
      return runRidge(run,self,foe,frame,previous) ?? reset();
    }
    if (run?.ridge) return reset();
    const iron=knightArmorRemaining(foe);
    const sign=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    if (run) {
      if (run.steps) {
        const {dir,middle,upper,floor}=run;
        if (map!==run.map || frame-run.start>320 || !map.lines.includes(middle) ||
            !map.lines.includes(upper)) return reset();
        // Once the higher step catches the descent, release the
        // horizontal input and pace inside the lip until pursuit.
        if (self.lineId===upper.lineId || !self.grounded && self.lastTouchLineId===upper.lineId) {
          // Crossing the lip can change lastTouchLineId before the apex.
          if (!self.grounded) {
            const above=run.fromMiddle && self.state==='RSI_JUMP_UP' && self.y>upper.start[1];
            return above || self.state==='RSI_JUMP_DOWN' ? [] : reset();
          }
          const close=gap<380 && (!run.fromMiddle || self.y-foe.y<410);
          if (foe.skillId!=null || foe.y>middle.start[1]+85 || close) return reset();
          if (self.state==='RSI_JUMP_LANDING') return [];
          if (!waiting(self) && self.state!=='RSI_WALK') return reset();
          const edge=dir>0?upper.start:upper.end;
          const margin=Math.hypot(self.x-edge[0],self.z-edge[2]);
          if (margin<70) run.back=false;
          if (margin>190) run.back=true;
          const walk=key(run.back?-dir:dir);
          return previous.length && !previous.includes(walk) ? [] : [walk];
        }
        if (!self.grounded) {
          if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
              self.lastTouchLineId!==floor.lineId && self.lastTouchLineId!==middle.lineId) return reset();
          return [key(dir)];
        }
        if (self.lineId!==middle.lineId) return reset();
        if (self.state==='RSI_JUMP_LANDING') return [];
        if (!waiting(self) || previous.includes('UP') || self.canNotJumpTime>0) return reset();
        return ['UP'];
      }
      if (run.hop) {
        // The two low jumps use opposite directions. Reverse together
        // with Up immediately after Down. The short walk on touchdown
        // cancels the horizontal slide before re-arming the next dash.
        const age=frame-run.start;
        if (age>16 || map!==run.map || sign!==run.dir ||
            self.grounded && self.lineId!==run.floor.lineId || Math.abs(self.x-run.x)>355 ||
            self.canNotJumpTime>0) return reset();
        if (run.abort) {
          if (age===run.abort+1) return [];
          reset();
          return self.grounded ? [key(sign)] : null;
        }
        if (!waiting(foe) || foe.skillId!=null) {
          // Abort the return on pursuit, but finish a dive already in
          // progress. Release after the reversal, then brake away.
          if (age%8!==6 || self.state!=='RSI_DASH_JUMP' || !self.downForce || !previous.includes('DOWN'))
            return reset();
          run.abort=age;
          return [key(age<8?-sign:sign),'UP'];
        }
        return pairedHopKeys(run,self,age,previous) ?? reset();
      }
      if (run.middle) {
        const {floor,middle,upper,dir}=run,age=frame-run.start,forward=key(dir);
        if (map!==run.map || age>=120 || foe.skillId!=null || foe.lineId!==upper.lineId ||
            !map.lines.includes(middle) || !map.lines.includes(floor) ||
            self.grounded && self.lineId!==floor.lineId && self.lineId!==middle.lineId ||
            (floor[dir>0?'end':'start'][0]-self.x)*dir<530) return reset();
        if (age===1) return [];
        if (!run.launched && self.state==='RSI_DASH' && self.facing===dir && self.grounded) {
          if (self.canNotJumpTime>0 || previous.includes('UP')) return reset();
          run.launched=true;
          return [forward,'UP'];
        }
        if (!run.launched && age>5) return reset();
        if (!self.grounded) {
          if (self.state!=='RSI_DASH_JUMP' || self.vx*dir<=0) return reset();
          // Dip onto the lower step and buffer Up on the descending
          // sample so the next rebound is ready as the shelf ends.
          if (!run.dive && self.vy>0 && self.y>=middle.start[1]-20 &&
              surfaceBelow(map,self.x,self.y+60,self.z)===middle) {
            run.dive=true;
            return [forward,'DOWN'];
          }
          if (run.dive && !run.up && self.downForce && self.vy<0) {
            run.up=true;
            return [forward,'UP'];
          }
        } else if (!['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP_POWER_LANDING',
            'RSI_DASH_JUMP_LANDING'].includes(self.state)) return reset();
        return [forward];
      }
      if (run.rim) {
        const age=frame-run.start;
        if (map!==run.map || !waiting(foe) || foe.lineId!==run.below.lineId ||
            foe.skillId!=null || foe.facing!==-run.dir) return reset();
        if (self.grounded) {
          // With longer protection, walk out and back. Hand over
          // once safe ground is directly below the return path.
          const {top,below,dir}=run;
          if (!run.returning || self.lineId!==top.lineId || age>145 ||
              !['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state)) return reset();
          if ((top[dir>0?'end':'start'][0]-self.x)*dir<=125 || iron<1.75) run.back=true;
          if (!run.back) return [key(dir)];
          if (surfaceBelow(map,self.x,self.y,self.z,25)!==below)
            return (self.x-top[dir>0?'start':'end'][0])*dir>25 ? [key(-dir)] : reset();
          reset();
          return [];
        }
        if (age>50 ||
            !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
            surfaceBelow(map,self.x,run.top.start[1]+80,self.z,25)!==run.top) return reset();
        // Start vertically. A single air input carries the landing farther
        // inside the extension without running off the lower platform.
        return age===1 && self.vy>0 ? [key(run.dir)] : [];
      }
      if (run.overhead) {
        if (map!==run.map || frame-run.start>340 || !waiting(foe) || foe.lineId!==run.below.lineId ||
            foe.skillId!=null || !map.lines.includes(run.top) || !map.lines.includes(run.below) ||
            Math.abs(self.x-run.x)>80) return reset();
        if (!self.grounded) return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)?[]:reset();
        if (self.lineId!==run.top.lineId || iron<1.2) return reset();
        if (self.state==='RSI_JUMP_LANDING') return [];
        if (!waiting(self) || surfaceBelow(map,self.x,self.y+375,self.z,25)!==run.top) return reset();
        if (frame-run.jump<81 || self.canNotJumpTime>0) return [];
        run.jump=frame;
        return ['UP'];
      }
      if (map!==run.map || frame-run.start>185) return reset();
      if (run.exit) {
        const {exit,from,sign:dir}=run;
        if (!map.lines.includes(from) || raisedExit(map,from,dir)!==exit ||
            frame-run.launch>54 || self.vx*dir<=0) return reset();
        if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [key(dir)] : reset();
        if (self.lineId!==exit.lineId) return reset();
        const edge=exit[dir>0?'end':'start'];
        const room=Math.hypot(edge[0]-self.x,edge[2]-self.z);
        if (self.state==='RSI_DASH') return room>335 ? [key(dir)] : [];
        if (self.state==='RSI_DASH_END' && room>155) return [];
        return reset();
      }
      if (run.turn) {
        const support=map.lines.find(l=>l.lineId===self.lineId);
        if (!waiting(foe) || foe.skillId!=null || sign!==run.sign || !self.grounded ||
            !normalFloor(support) || !(run.arc?run.arc.has(support):support===run.turn) ||
            !(waiting(self)||self.state==='RSI_WALK') || !run.late && iron<.45) return reset();
        const age=frame-run.start;
        if (age<run.width) return [key(run.dir)];
        if (age===run.width) return [];
        if (run.arc && gap<=run.spacing) return reset();
        if (age<=run.width*2) return [key(-run.dir)];
        return reset();
      }
      if (run.landing) {
        if (self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
            !map.lines.includes(run.landing) || !shelf(run.landing,self,25)) return reset();
        return [];
      }
      if (sign!==run.sign || !self.grounded || foe.skillId!=null ||
          !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      const path=retreatArc(map,self,sign);
      const from=map.lines.find(l=>l.lineId===self.lineId);
      if (!path || !run.lines.has(from)) return reset();
      if (self.state==='RSI_DASH' && self.professionId==='GM' && self.vx*sign>=760 &&
          self.vx*sign<=860 && !(self.canNotJumpTime>0) && !previous.includes('UP') &&
          path.reach>=315 && path.reach<=365 && path.lines.size===1) {
        const exit=raisedExit(map,from,sign);
        if (exit) {
          Object.assign(run,{from,exit,launch:frame});
          return [key(sign),'UP'];
        }
      }
      if (path.reach<245 || (gap>1500 && !run.exitLane)) return reset();
      if (frame===run.start+1) return [];
      return [key(sign)];
    }
    if (!waiting(self) || !waiting(foe) || foe.skillId!=null || !Array.isArray(escape) ||
        escape.length || self.invincible || self.forceInvincible>0 || self.canNotJumpTime>0 ||
        previous.includes('UP')) return reset();
    // A full standoff delay can consume the last second of Iron Body.
    // On a long diagonal, step in and back while GM still has the
    // longer armor and LK cannot fund a 70 MP catch during the walk.
    const nearEnd=self.professionId==='GM' && self.lineId===foe.lineId && sign &&
      gap>=550 && gap<=750 && iron>=20/60 && iron<=2.25 && foe.mp<65 &&
      protection(self)>iron+.5 && !previous.length;
    if (!nearEnd && iron<.8) return reset();
    if (++wait<6) return null;
    if (nearEnd) {
      const lane=map.lines.find(l=>l.lineId===self.lineId);
      const edge=sign>0?lane?.end:lane?.start;
      if (normalFloor(lane) && Math.abs(lane.start[1]-lane.end[1])<=5 &&
          Math.abs(lane.start[2]-lane.end[2])>=200 &&
          Math.hypot(edge[0]-self.x,edge[2]-self.z)<=100 &&
          surfaceBelow(map,self.x,self.y+20,self.z,15)===lane &&
          surfaceBelow(map,foe.x,foe.y+20,foe.z,15)===lane) {
        // Six samples to settle and two nine-tick walks with a release
        // leave 25 ticks between taps of the same direction.
        run={map,sign,start:frame,turn:lane,dir:-sign,width:9,late:true};
        return [key(-sign)];
      }
    }
    if (iron<.8) return reset();
    if (wait<10) return null;
    const own=protection(self);
    if (own<.55 || own<.85 && gap<1080) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor)) return reset();
    const other=map.lines.find(l=>l.lineId===foe.lineId);
    const path=retreatArc(map,self,sign);
    // Keep earlier feints. Leave enough guard for one normal jump
    // and the landing before LK can punish the expiry from below.
    if (self.professionId==='GM' && sign && !previous.length && !self.downForce &&
        foe.facing===-sign && foe.mp>=100 && self.mp<self.manaBreak?.minimumCharge &&
        own>=.9 && own<=1.5 && iron>=own+1 && self.y-foe.y>=300 && self.y-foe.y<=365 &&
        gap>=110 && gap<=475 && !foe.invincible && !(foe.forceInvincible>0)) {
      const steps=finishSteps(self,map,floor,other,-sign);
      if (steps) {
        run={...steps,steps:true,start:frame};
        return ['UP'];
      }
    }
    // Only reverse a fast fall on an open, level runway. Overlapping
    // shelves, changes of lane and shallow lips get a walking feint.
    // Stay on the ground inside the wake-up threat range of an awakened
    // knight with Mortal Blow ready. Keep the short walking feint below.
    const holdGround=foe.awakening?.remaining>0 && foe.mp>=(foe.wayOfSword?.state===2?70:100) &&
      gap<1180 && !(foe.cooldowns?.[21034]>0) && foe.loadout?.some(s=>s?.skillId===21034);
    if (self.professionId==='GM' && floor===other && sign && gap>=100 && gap<=235 &&
        own>=1.25 && iron>own+.45 && !previous.length && !holdGround &&
        !foe.invincible && !(foe.forceInvincible>0) && path?.reach<130) {
      const steps=guardedSteps(self,foe,map,floor,-sign);
      if (steps) {
        run={...steps,steps:true,start:frame};
        return ['UP'];
      }
    }
    if (!holdGround && wait>=11 && sign && gap>=1080 && !previous.length && Math.abs(self.vx)<2) {
      if (floor===other && iron>=1.35 && own>=.85 && shelf(floor,self,395) &&
          [-185,0,185].every(dx=>surfaceBelow(map,self.x+dx,self.y+160,self.z,25)===floor)) {
        run={map,floor,hop:true,start:frame,dir:sign,x:self.x};
        return [key(sign)];
      }
      const room=Math.hypot(self.x-floor[sign>0?'end':'start'][0],self.z-floor[sign>0?'end':'start'][2]);
      const back=Math.hypot(self.x-floor[sign>0?'start':'end'][0],self.z-floor[sign>0?'start':'end'][2]);
      const dir=room>=140 ? sign : gap>1350 && back>=140 ? -sign : 0;
      if (dir && path && own>=.55 && (floor!==other || gap>=1500 || own<.85)) {
        // A brake before the feint can leave a live directional tap.
        // Extend the outward walk by four ticks where there is space
        // so that the return cannot become an unintended double tap.
        const tapped=dir===sign && self.tapTimes?.[key(-dir)]!=null && room>=180;
        run={map,sign,start:frame,turn:floor,dir,width:tapped?12:8};
        return [key(dir)];
      }
    }
    if (own<.85) return null;
    // The lower lip has no run-up. The shelf above overlaps takeoff and
    // continues away from a stationary, retreating opponent.
    if (self.professionId==='LK' && floor===other && sign && foe.facing===-sign &&
        gap>=350 && gap<=550 && own>=1.35 && iron>=1.35 && !previous.length &&
        Math.abs(self.vx)<1 && shelf(floor,self,0) && floor[sign>0?'nextLine':'beforeLine']===-1 &&
        Math.abs(self.x-floor[sign>0?'end':'start'][0])<=35) {
      const top=surfaceBelow(map,self.x,self.y+370,self.z,25);
      if (shelf(top,self,35) && top.start[1]-self.y>=200 && top.start[1]-self.y<=270 &&
          (top[sign>0?'end':'start'][0]-self.x)*sign>=300 &&
          surfaceBelow(map,self.x,top.start[1],self.z,25)===floor &&
          surfaceBelow(map,self.x+sign*120,self.y+370,self.z,25)===top) {
        const returning=own>iron+.8 && iron>=2.4 && iron<=4 &&
          (top[sign>0?'end':'start'][0]-self.x)*sign>=375;
        run={rim:true,map,below:floor,top,start:frame,dir:sign,returning};
        return ['UP'];
      }
    }
    // Use the middle step before a stationary armor feint takes
    // priority. The route itself checks support all the way to center.
    if (wait>=9 && iron>2.75 && own>2.5 && gap<260 && other!==floor) {
      const stair=stairRun(self,foe,map,floor,other);
      if (stair) {
        run={...stair,start:frame};
        return [key(run.dir)];
      }
    }
    if (wait>=19 && iron>1.5 && own>1.35 && floor===other && gap<235 &&
        Math.abs(floor.end[2]-floor.start[2])>35 && self.y>=foe.y) {
      const top=overheadShelf(map,self,floor);
      if (top) {
        run={map,overhead:true,top,below:floor,x:self.x,start:frame,jump:frame};
        return ['UP'];
      }
    }
    if (own+.18<iron && gap<600 && path?.reach>=840 && path.lines.size>1 &&
        retreatArc(map,self,-sign)?.lines.has(other)) {
      // A funded knight can close the bend as GM loses armor. Reserve
      // the longer run for a reachable step at the end of the lane.
      // Finish that climb even if our protection ends on the approach.
      const exitLane=gap>=480 && self.professionId==='GM' && own<=1.75 && foe.mp>=100 &&
        path.reach<=1900 && raisedExit(map,[...path.lines].at(-1),sign);
      if (gap<480 || exitLane) {
        run={map,sign,start:frame,lines:path.lines,exitLane};
        return [key(sign)];
      }
    }
    if (wait<18) return null;
    // When our protection will last, make a short retreat over linked
    // ground, then turn back within pickup distance. A moving knight
    // cancels the return. Only walk back as far as the original spacing.
    const shortStep=self.professionId==='GM' && floor!==other && Math.abs(foe.y-self.y)<10 &&
      gap>=180 && gap<240 && path?.reach>=80 && path.lines.size>1;
    if (sign && own>=iron && (shortStep || (path?.reach>=235 && gap>=240 && gap<=520)) &&
        retreatArc(map,self,-sign)?.lines.has(other)) {
      const local=Math.hypot(self.x-floor[sign>0?'end':'start'][0],self.z-floor[sign>0?'end':'start'][2]);
      const width=shortStep?5:local<145?7:12;
      run={map,sign,start:frame,turn:floor,dir:sign,width,arc:path.lines,spacing:gap+8};
      return [key(sign)];
    }
    // Reverse a short walk only while the pursuer remains idle. Keep
    // the same support throughout and reserve the lip for braking.
    if (sign && path && gap>520 && gap<1500 &&
        (floor===other || gap>=950 || self.y-foe.y>=260) &&
        (self.professionId==='GM' || floor===other && (gap<950 || own>=iron))) {
      const room=Math.hypot(self.x-floor[sign>0?'end':'start'][0],self.z-floor[sign>0?'end':'start'][2]);
      const back=Math.hypot(self.x-floor[sign>0?'start':'end'][0],self.z-floor[sign>0?'start':'end'][2]);
      const dir=room>110 ? sign : back>110 ? -sign : 0;
      if (dir) {
        run={map,sign,start:frame,turn:floor,dir,width:8};
        return [key(dir)];
      }
    }
    if (Math.abs(self.z-foe.z)>35 || !shelf(floor,self,65)) return null;
    const top=surfaceBelow(map,self.x,self.y+365,self.z);
    if (!shelf(top,self,65)) return null;
    const climb=self.professionId==='LK' && top!==floor && top.start[1]-self.y>=150 && top.start[1]-self.y<=320 &&
      surfaceBelow(map,self.x,top.start[1],self.z)===floor && top.start[1]-foe.y>=150;
    // Keep high ground when the opponent is below.
    const feint=top===floor && self.y-foe.y>=260;
    if (!climb && !feint) return null;
    run={map,landing:top,start:frame};
    return ['UP'];
  }
  return {keys,reset};
}

// Use spare armor to change elevation while the normal escape has no
// movement to offer. Check both depth and support on oblique walkways.
function feintDirection(self,map,floor,top) {
  const width=floor.end[0]-floor.start[0];
  if (width<=0 || top!==floor) return 0;
  const left=self.x-floor.start[0],right=floor.end[0]-self.x;
  const dir=Math.sign(right-left);
  if (!dir || Math.max(left,right)<110) return 0;
  // Starting a turn on a short rim can carry the landing across the
  // lip. A flat raised extension can safely catch that drift.
  const drift=Math.min(left,right);
  if (drift<85 && !joinedFloor(map,floor,-dir) &&
      !(self.professionId==='LK' && drift>=55 && raisedExit(map,floor,-dir,285))) return 0;
  const slope=(floor.end[2]-floor.start[2])/width;
  for (const offset of [-60,60]) {
    const x=self.x+offset*dir,z=self.z+offset*dir*slope;
    if (surfaceBelow(map,x,self.y+390,z,25)!==floor) return 0;
  }
  return dir;
}

export function createArmorJumpFeint() {
  let last,still,flight;
  function reset() {still=0;flight=null;return null;}
  reset();
  function keys(self,foe,map,frame,previous,escape) {
    if (frame!==last+1) reset();
    last=frame;
    if (!map?.lines || !self.superArmor || !foe.superArmor || foe.professionId!=='LK' ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.hitStop>0 ||
        self.worldStop>0 || self.inputLock>0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.invincible || self.forceInvincible>0 || !foe.grounded || !Array.isArray(escape)) return reset();
    const left=timed(foe.buffs?.find(b=>b.templateId===18));
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    const pacing=foe.state==='RSI_WALK' && gap>=450 && Math.abs(foe.vx)<650;
    if (!(left>0) || !waiting(foe) && !pacing) return reset();
    if (flight) {
      const age=frame-flight.start;
        if (flight.map!==map || self.grounded || age>60 ||
          !['RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state) ||
          Math.abs(self.x-flight.x)>85 || !map.lines.includes(flight.top)) return reset();
        // A descending GM can still be high above the end of the slope
        // when the initial turn finishes. Another outward tap here can
        // trigger an air dash even though the landing has very little room.
        if (age>25) {
          const {top}=flight;
          if (!flight.settle || self.state!=='RSI_JUMP_DOWN' || self.vy>0 ||
              gap<450 || pacing || Math.min(self.x-top.start[0],top.end[0]-self.x)<15 ||
              surfaceBelow(map,self.x,self.y+20,self.z,25)!==top) return reset();
          return [];
        }
      if (flight.dir && age<=12) return [key(age<=6?flight.dir:-flight.dir)];
      return [];
    }
    if (!waiting(self) || escape.length || previous.length || self.canNotJumpTime>0 ||
        left<1.35 || protection(self)<1.35) return reset();
    // Let a dash, spring escape, stair run or climb take precedence.
    const highGuard=self.professionId==='GM' && waiting(foe) && foe.lineId!=null && self.y-foe.y>=200 &&
      self.y-foe.y<=280 && gap>=525 && gap<=825 && Math.abs(self.z-foe.z)<20 &&
      surfaceBelow(map,self.x,self.y,self.z,25)?.lineId===foe.lineId;
    if (++still<(highGuard?12:27)) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const top=surfaceBelow(map,self.x,self.y+385,self.z,25);
    if (!normalFloor(floor) || !normalFloor(top) ||
        Math.min(self.x-floor.start[0],floor.end[0]-self.x)<9 ||
        surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor) return reset();
    if (top!==floor && (top.start[1]-self.y<125 || top.start[1]-self.y>335 ||
        Math.abs(top.start[1]-top.end[1])>8 || Math.min(self.x-top.start[0],top.end[0]-self.x)<10 ||
        surfaceBelow(map,self.x,top.start[1],self.z,25)!==floor)) return reset();
    still=0;
    const settle=self.professionId==='GM' && top===floor && Math.abs(floor.start[1]-floor.end[1])>25;
    flight={map,top,start:frame,x:self.x,dir:feintDirection(self,map,floor,top),settle};
    return ['UP'];
  }
  return {keys,reset};
}

// On a sloping join the dash can alternate between the floor and a point
// just under it without making any horizontal progress. Releasing movement
// lets normal landing recovery run. A real dash jump travels horizontally.
export function createSlopeRelease() {
  let last,escape,changes=0,release=0;
  function reset(){last=escape=null;changes=release=0;return null;}
  function keys(self,map,frame) {
    if (!map?.lines || self.hp<=0 || self.skillId!=null || self.inputLock>0 ||
        self.hitStop>0 || self.worldStop>0 || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.buffControls?.inputBlock) return reset();
    // A shove can leave the dash airborne for a single sample while
    // the dash jump is already touching the ramp on the next one.
    const dash=self.state==='RSI_DASH',id=self.lineId??self.lastTouchLineId;
    const {x,y,z}=self;
    const near=last && last.frame+1===frame && last.map===map && last.id===id &&
      Math.hypot(x-last.x,z-last.z)<1;
    // On a slope a landing command can lose its first active frame
    // to another short fall. Repeating a jab, skill or Awakening then
    // traps both bodies. Jump away once and release as soon as clear.
    const landing=self.state==='RSI_JUMP_LANDING' && self.grounded;
    const falling=self.state==='RSI_JUMP_DOWN' && !self.grounded;
    if (escape) {
      if (escape.map!==map || escape.id!==id || escape.last+1!==frame ||
          frame-escape.start>12 || Math.hypot(x-escape.x,z-escape.z)>75 ||
          (!landing && !falling && self.state!=='RSI_JUMP_UP' && self.state!=='RSI_WALK')) return reset();
      escape.last=frame;
      return [escape.key,'UP'];
    }
    if (id!=null && (landing || falling)) {
      changes=near && last.landing!=null && last.landing!==landing &&
        Math.abs(y-last.y)>32 && Math.abs(y-last.y)<51?changes+1:0;
      last={map,frame,id,x,y,z,landing};
      release=0;
      if (!landing || changes<6 || self.canNotJumpTime>0 || self.buffControls?.jumpBlock) return null;
      const floor=map.lines.find(l=>l.lineId===id);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])<8) return reset();
      escape={map,id,x,z,start:frame,last:frame,key:self.facing>0?'LEFT':'RIGHT'};
      return [escape.key,'UP'];
    }
    // Holding a direction on the first landing frame restarts the same
    // dash on steep ramps. Finish the release through that landing.
    if (release && near && self.state==='RSI_DASH_JUMP_LANDING') {
      reset();
      return [];
    }
    if (!dash && self.state!=='RSI_DASH_JUMP' || id==null) return reset();
    if (!near) release=0;
    const height=near && Math.abs(y-last.y);
    changes=near && last.dash!=null && last.dash!==dash && height>32 && height<51 ? changes+1 : 0;
    last={frame,map,id,dash,x,y,z};
    if (dash && changes>=7) {
      const floor=map.lines.find(l=>l.lineId===id);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])<8) return reset();
      changes=0;
      release=3;
    }
    if (!release) return null;
    release--;
    return [];
  }
  return {keys,reset};
}
