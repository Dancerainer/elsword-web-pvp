import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A ground link is useful for retreat only when the fighter can actually
// follow it. Ignore nearby decks that overlap in X but are in another lane.
export function retreatLane(map,actor,sign) {
  if ((sign!==1 && sign!==-1) || actor.lineId==null) return null;
  const origin=map?.lines?.find(l=>l.lineId===actor.lineId);
  let line=origin, reach=0, local=0, rise=0;
  const seen=new Set();
  while (normalFloor(line) && !seen.has(line)) {
    const {start,end}=line;
    if (end[0]<=start[0] || Math.abs(end[1]-start[1])>(end[0]-start[0])*.4 ||
        Math.abs(start[2]-actor.z)>25 || Math.abs(end[2]-actor.z)>25) break;
    if (line===origin && (actor.x<start[0] || actor.x>end[0])) return null;
    const edge=sign>0?end:start;
    reach=(edge[0]-actor.x)*sign;
    if (!seen.size) local=reach;
    rise=Math.max(rise,edge[1]-actor.y);
    seen.add(line);
    line=joinedFloor(map,line,sign);
  }
  return seen.size?{origin,local,reach,rise,linked:seen.size>1,lines:seen}:null;
}

const idle=a=>a.grounded && (a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT');
const key=sign=>sign>0?'RIGHT':'LEFT';
const flat=line=>normalFloor(line)&&Math.abs(line.start[1]-line.end[1])<8;
const landing=(line,actor)=>flat(line) && Math.abs(line.start[2]-actor.z)<=25 &&
  Math.abs(line.end[2]-actor.z)<=25 && line.end[0]-line.start[0]>=225;

// Both armored fighters can wait here. Keep the takeoff point clear
// while the retreat controller checks whether the knight stays put.
export function gmOverhangExit(self,foe,map,sign,path,time) {
  if (self.professionId!=='GM' || !self.superArmor || !path || path.reach>=5 ||
      !flat(path.origin) || time<1.5 || self.mp<50 && foe.mp>=100 ||
      !idle(foe) || foe.lineId!==self.lineId || Math.abs(self.x-foe.x)<=375) return null;
  const top=surfaceBelow(map,self.x,self.y+365,self.z);
  if (!landing(top,self) || top.start[1]-self.y<185 || top.start[1]-self.y>265) return null;
  return [40,170].every(dx=>surfaceBelow(map,self.x+sign*dx,self.y+365,self.z)===top)?top:null;
}

// The shelf over a closed corner can start slightly inside the wall.
// Sample the landing band one steering pulse in from the takeoff point.
function insetShelf(map,self,origin,sign) {
  if (origin[sign>0?'nextLine':'beforeLine']!==-2) return null;
  const x=self.x-sign*95;
  const top=surfaceBelow(map,x,self.y+365,self.z,25);
  if (!landing(top,self) || top.start[1]-self.y<200 || top.start[1]-self.y>260 ||
      Math.abs((sign>0?top.end[0]:top.start[0])-self.x)>20) return null;
  for (const offset of [-50,0,50]) {
    if (surfaceBelow(map,x+offset,self.y+365,self.z,25)!==top ||
        surfaceBelow(map,x+offset,top.start[1],self.z,25)!==origin) return null;
  }
  return {target:top,x,inset:origin};
}

// A protected knight can run nearly twice as fast as GM by dash jumping.
// Use low rebounds while the next landing is clear. Reverse the final
// descent so the partner can contest the end of Iron Body from the ground.
function createPursuitSprint() {
  let plan,last;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,frame,previous,escape){
    if (last+1!==frame) reset();
    last=frame;
    if (foe.professionId!=='LK' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.canNotJumpTime>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    const sign=Math.sign(self.x-foe.x),away=key(sign),gap=Math.abs(self.x-foe.x);
    const time=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
    const active=foe.superArmor && time>0 && foe.skillId==null && !self.superArmor &&
      ((foe.lineId??foe.lastTouchLineId)===(self.lineId??self.lastTouchLineId) ||
        plan && !foe.grounded && Math.abs(foe.z-self.z)<=25 && Math.abs(foe.y-self.y)<390) &&
      foe.facing===sign && foe.vx*sign>550 && ['RSI_DASH','RSI_DASH_JUMP'].includes(foe.state);
    if (!plan) {
      if (!active || time<.3 || !sign || !self.grounded || gap<350 || gap>1450 ||
          !Array.isArray(escape) || escape.length && (escape.length!==1 || escape[0]!==away) ||
          self.invincible || self.forceInvincible>0 || Math.abs(self.z-foe.z)>25 || previous.includes('UP') ||
          !(idle(self) || self.state==='RSI_WALK' || self.state==='RSI_DASH' && self.facing===sign)) return null;
      const lane=retreatLane(map,self,sign);
      // Reserve enough room for several short rebounds and the brake.
      // If armor is about to end the same escape needs less space.
      // A sprint already in progress can use a shorter lane when a
      // faster dash jump is closing. Keep the same landing and brake checks.
      const closing=self.professionId==='RF' && self.state==='RSI_DASH' && foe.state==='RSI_DASH_JUMP' &&
        foe.vx*sign>1200 && gap>=500 && gap<=900 && foe.y>=self.y;
      if (!lane || !flat(lane.origin) || lane.local<(closing?800:time>1.5?1200:1000)) return null;
      plan={sign,map,line:lane.origin,start:frame};
    }
    const r=plan;
    if (r.map!==map || sign!==r.sign || (self.lineId??self.lastTouchLineId)!==r.line.lineId ||
        !map.lines.includes(r.line) || frame-r.start>100) return reset();
    const room=(r.line[sign>0?'end':'start'][0]-self.x)*sign;
    const clear=room>480 && [0,140,280,420].every(dx=>
      surfaceBelow(map,self.x+sign*dx,r.line.start[1]+160,self.z,25)===r.line);
    if (r.finish!=null) {
      if(frame===r.finish+1)return [];
      reset();
      return self.grounded && room>180 && foe.skillId==null ? [away] : null;
    }
    if (self.grounded) {
      if (!active || !clear || frame-r.start>6 || gap<260 || gap>1500) return reset();
      if (self.state==='RSI_DASH' && self.facing===sign && !previous.includes('UP')) return [away,'UP'];
      if (self.state==='RSI_WALK' || idle(self)) return previous.includes(away)?[]:[away];
      return reset();
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vx*sign<=0) return reset();
    if (self.downForce && previous.includes('DOWN')) {
      if (active && time>.24 && clear && gap<1390 && gap>190 && frame-r.start<85)
        return [away,'UP'];
      r.finish=frame;
      return [key(-sign),'UP'];
    }
    if (self.vy>0 && self.y-r.line.start[1]>=65 && !previous.includes('DOWN')) return [away,'DOWN'];
    return [away];
  }
  return {keys,reset};
}

// A defender already running toward a short lip has to jump before
// dash Z starts. Reserve the landing and the slide on the upper deck.
function createPursuitClimb() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,frame,previous) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (run) {
      const r=run,age=frame-r.start;
      if (r.exit) {
        // The collision path changes before touchdown. Preserve the
        // dash through that handoff and jump again on clear landings.
        const id=self.lineId??self.lastTouchLineId;
        const gap=(self.x-foe.x)*r.dir;
        if (r.map!==map || age>240 || !foe.superArmor || self.vx*r.dir<=0 ||
            gap<=0 || gap>1550 || foe.vx*r.dir<0 || foe.skillId!=null ||
            self.buffControls?.dashBlock || self.downForce ||
            !r.exit.has(id) && !(age<=18 && !self.grounded && id===r.floor)) return reset();
        if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [key(r.dir)] : reset();
        const reach=retreatLane(map,self,r.dir)?.reach;
        if (!(reach>180) || self.state!=='RSI_DASH' || self.facing!==r.dir) return reset();
        const time=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
        if (time>.45 && reach>965 && self.canNotJumpTime<=0 && !previous.includes('UP'))
          return [key(r.dir),'UP'];
        return [key(r.dir)];
      }
      if (r.map!==map || age>36 || self.grounded || self.lastTouchLineId!==r.floor ||
          self.state!=='RSI_DASH_JUMP' || self.downForce || self.vx*r.dir<=0 ||
          surfaceBelow(map,r.x,r.height+30,self.z,25)!==r.deck) return reset();
      return age<=12 ? [key(r.dir)] : [];
    }
    if (!self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
        self.superArmor || previous.includes('UP') || self.buffControls?.dashBlock ||
        !foe.grounded || foe.skillId!=null || self.lineId==null || self.lineId!==foe.lineId ||
        Math.abs(foe.z-self.z)>25 || Math.abs(foe.y-self.y)>20) return null;
    const dir=self.facing, gap=(self.x-foe.x)*dir;
    if (gap<135 || gap>750 || self.vx*dir<650 || foe.facing!==dir || foe.vx*dir<200 ||
        !['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(foe.state)) return null;
    const stocked=foe.mp>=2*foe.manaBreak?.minimumCharge && self.mp<self.manaBreak?.minimumCharge;
    // The visible buff can precede the derived armor flag by one frame.
    if (!foe.superArmor && !foe.buffs?.some(b=>b.templateId===18) && !stocked) return null;
    const path=retreatLane(map,self,dir);
    if (!path || !flat(path.origin) || path.reach<100 || path.reach>800) return null;
    const at=offset=>surfaceBelow(map,self.x+dir*offset,self.y+355,self.z,25);
    const deck=at(465);
    if (!landing(deck,self) || at(345)!==deck || at(555)!==deck) return null;
    const rise=deck.start[1]-self.y;
    let exit;
    if (path.reach>400) {
      // Leave the low lane before dash Z catches up. A high landing
      // needs both the full ascent and a connected uphill escape.
      const time=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
      if (self.professionId!=='GM' || foe.professionId!=='LK' || !foe.superArmor || !(time>1) ||
          gap<360 || foe.vx*dir<650 || !previous.includes(key(dir)) ||
          rise<=265 || rise>315 || at(720)!==deck) return null;
      const lane=retreatLane(map,{lineId:deck.lineId,x:self.x+dir*465,y:deck.start[1],z:self.z},dir);
      // Do not run into a dead end while the chase is still protected.
      if (!lane?.linked || lane.reach<1650 || lane.rise<60 ||
          time*foe.vx*dir>gap+465+lane.reach) return null;
      exit=new Set([...lane.lines].map(line=>line.lineId));
    } else if (rise<180 || rise>265) return null;
    run={map,start:frame,dir,floor:self.lineId,deck,x:self.x+dir*465,height:deck.start[1],exit};
    return [key(dir),'UP'];
  }
  return {keys,reset};
}

// Don't stand at a seam while Iron Body is ticking. With a long open
// incline there is room for a dash jump and a pair of fast rebounds.
// At a wall, look for a higher landing before committing to a crossing.
export function createSparringArmorRun() {
  const sprint=createPursuitSprint(),climb=createPursuitClimb();
  let run,wait=0,last;
  function reset(){run=null;wait=0;return null;}
  function keys(self,foe,map,frame,previous,escape) {
    if (frame!==last+1) { reset();climb.reset(); }
    if (!run) {
      const upper=climb.keys(self,foe,map,frame,previous);
      if (upper!=null) {sprint.reset();wait=0;last=frame;return upper;}
      const chase=sprint.keys(self,foe,map,frame,previous,escape);
      if (chase!=null) {wait=0;last=frame;return chase;}
    }
    last=frame;
    // Once committed under the ramp, use two low rebounds. A third
    // carries Raven into the landing range of GM's next attack.
    if (self.professionId==='RF' && foe.professionId==='GM' && foe.superArmor &&
        foe.skillId==null && self.skillId==null && !self.hitStop && !self.inputLock && !self.worldStop &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !self.buffControls?.inputBlock &&
        !self.manaBreak?.active && !self.manaBreak?.pendingDown && Math.abs(self.z-foe.z)<35) {
      const dir=self.facing;
      if (!run && self.grounded && self.state==='RSI_DASH' && !self.canNotJumpTime && !previous.includes('UP') &&
          !self.superArmor && foe.y-self.y>520 && (foe.x-self.x)*dir>=0 && (foe.x-self.x)*dir<370 &&
          escape?.length===1 && escape[0]===key(dir) && foe.vx*dir<0) {
        const lane=retreatLane(map,self,dir);
        if (lane?.local>=1600 && flat(lane.origin)) {
          run={floor:lane.origin,under:dir,start:frame,hops:0};
          return [key(dir),'UP'];
        }
      }
      if (run?.under===dir && dir && self.state==='RSI_DASH_JUMP' && !self.grounded && frame-run.start<50 &&
          self.lastTouchLineId===run.floor.lineId && map?.lines?.includes(run.floor)) {
        if (run.serial!==self.stateSerial) {run.hops++;run.serial=self.stateSerial;}
        if (run.hops<=2 && (run.floor[dir>0?'end':'start'][0]-self.x)*dir>500) {
          if (self.downForce && previous.includes('DOWN')) return [key(dir),'UP'];
          if (self.vy>0 && !self.downForce && self.y-run.floor.start[1]>=70) return [key(dir),'DOWN'];
          return [key(dir)];
        }
      }
    }
    if (run?.under) return reset();
    if (!foe.superArmor || foe.professionId!=='LK' || self.skillId!=null ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.hp<=0 || foe.hp<=0 || Math.abs(self.z-foe.z)>35 || !map?.lines) return reset();
    const time=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
    if (!(time>0)) return reset();
    const sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x),away=key(sign);
    if (run) {
      if (frame-run.start>(run.inset?165:85) || (run.sign!==sign && !run.target) || run.map!==map) return reset();
      if (run.step) {
        // On an open deck stay ready to turn. Never spend the return
        // stride walking toward a newly committed dash or cast.
        if (!idle(foe) || foe.skillId!=null || !self.grounded || self.lineId!==run.step.lineId ||
            !flat(run.step) || !map.lines.includes(run.step) || time<.45 ||
            frame-run.start>24 || !(idle(self)||self.state==='RSI_WALK')) return reset();
        const delta=(self.x-run.x)*sign;
        if (!run.back && delta<64) return [away];
        if (!run.back) {
          run.back=true;
          return [];
        }
        if (delta<10 || gap<840) return reset();
        return [key(-sign)];
      }
      if (run.high) {
        if (foe.skillId!=null || self.y-foe.y<440 || self.grounded ||
            !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
            surfaceBelow(map,self.x,self.y+25,self.z,25)!==run.target) return reset();
        const age=frame-run.start;
        return age===1 ? [key(run.dir)] : [];
      }
      if (run.hop) {
        if (!run.target && (!idle(foe) || foe.skillId!=null)) return reset();
        if (run.target && (!map.lines.includes(run.target) || !landing(run.target,self))) return reset();
        if (run.inset && (foe.skillId!=null || !map.lines.includes(run.inset))) return reset();
        if (self.grounded) {
          // The first jump from the bottom can fall short. Keep ordinary
          // movement available until LK makes a late rising dash from
          // the step we just left. Clear the approach and land for expiry.
          if (run.inset) {
            if (run.second || self.lineId!==run.target.lineId || time<=.7 || self.y<=foe.y ||
                Math.min(self.x-run.target.start[0],run.target.end[0]-self.x)<45 ||
                surfaceBelow(map,self.x,self.y+390,self.z,25)!==run.target) return reset();
            if (!idle(self) || self.canNotJumpTime>0 || previous.includes('UP') ||
                time>=1.35 || foe.grounded || foe.state!=='RSI_DASH_JUMP' ||
                foe.lastTouchLineId!==run.inset.lineId || foe.vy<=0 || foe.vx*sign<=0 ||
                self.y-foe.y<=120 || self.y-foe.y>=260 || gap<=55 || gap>=365) return null;
            run.second=true;
            return ['UP'];
          }
          if (!run.target || self.lineId!==run.target.lineId || run.second || !foe.grounded ||
              self.y-foe.y<160 || time<.85 || gap>430 || self.canNotJumpTime>0) return reset();
          if (self.state==='RSI_JUMP_LANDING') return [];
          const roof=surfaceBelow(map,self.x,self.y+345,self.z);
          if (!idle(self) || previous.includes('UP') || !landing(roof,self) ||
              roof.start[1]-self.y<160 || roof.start[1]-self.y>300 ||
              Math.min(self.x-roof.start[0],roof.end[0]-self.x)<30 ||
              surfaceBelow(map,self.x,roof.start[1],self.z)!==run.target) return reset();
          run.target=roof;
          run.second=true;
          run.x=(roof.start[0]+roof.end[0])/2;
          run.start=frame;
          return ['UP'];
        }
        if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
        if (run.target &&
            self.y<run.target.start[1]+100 && self.vy>0 && Math.abs(self.x-run.x)>28 &&
            (run.x-self.x)*self.vx<=0 && !run.steered) {
          run.steered=true;
          return [key(Math.sign(run.x-self.x))];
        }
        return [];
      }
      // A Down already in flight needs its Up even when the pursuer
      // starts a skill on the following tick.
      if (run.dive && !run.up && !self.grounded && self.state==='RSI_DASH_JUMP' &&
          self.stateSerial===run.serial && self.downForce && self.vy<0) {
        run.up=true;
        return [away,'UP'];
      }
      if (gap<175 || gap>1650 || foe.skillId!=null || foe.vx*sign<0) return reset();
      if (self.grounded) {
        if (frame-run.start>6 || self.canNotJumpTime>0 ||
            !(retreatLane(map,self,sign)?.reach>=800)) return reset();
        if (self.state==='RSI_DASH'&&self.facing===sign&&!previous.includes('UP')) return [away,'UP'];
        if (self.state==='RSI_WALK'||idle(self)) return previous.includes(away)?[]:[away];
        return reset();
      }
      if (self.state!=='RSI_DASH_JUMP') return reset();
      if (run.serial!==self.stateSerial) {
        run.serial=self.stateSerial;
        run.height=self.y;
        run.dive=false;
        run.up=false;
        ++run.hops;
      }
      if (run.hops<=2 && !run.dive && self.vy>0 && self.y-run.height>70) {
        run.dive=true;
        return [away,'DOWN'];
      }
      if (run.hops>2) return reset();
      return [away];
    }
    if (!sign || !self.grounded || self.canNotJumpTime>0 || previous.includes('UP') ||
        self.invincible || self.forceInvincible>0 || foe.skillId!=null || !Array.isArray(escape) ||
        !idle(self) && self.state!=='RSI_DASH' && self.state!=='RSI_WALK') return reset();
    const path=retreatLane(map,self,sign);
    if (!path) return reset();
    const {origin,local,reach,rise,linked}=path;
    const free=idle(self) && !escape.length && Math.abs(self.vx)<10;
    wait=free?wait+1:0;
    // A knight running underneath a wide upper deck can change sides
    // several times. Aim the hop at the deck center, not his current X.
    if (self.professionId==='GM' && free && wait>=24 && time>=1.45 && flat(origin) &&
        self.y-foe.y>=580 && foe.grounded && ['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(foe.state) &&
        Math.min(self.x-origin.start[0],origin.end[0]-self.x)>335 &&
        foe.lineId!=null && surfaceBelow(map,self.x,self.y,self.z,25)?.lineId===foe.lineId &&
        [-260,0,260].every(dx=>surfaceBelow(map,self.x+dx,self.y+390,self.z,25)===origin)) {
      const dir=Math.sign((origin.start[0]+origin.end[0])/2-self.x) || -self.facing;
      run={start:frame,sign,high:true,target:origin,map,dir};
      return ['UP'];
    }
    const chase=foe.grounded && foe.vx*sign>350 && ['RSI_DASH','RSI_WALK'].includes(foe.state);
    if (linked && local<140 && reach>=840 && time>.6 && Math.abs(self.y-foe.y)<265 &&
        gap>250 && gap<1100 && (chase || wait>=8 && idle(foe)) &&
        (!escape.length || escape.length===1 && (escape[0]===away ||
          escape[0]==='UP' && surfaceBelow(map,self.x,self.y+365,self.z)===origin)) &&
        (rise>60 || self.professionId==='LK' && wait>=8) &&
        (self.state!=='RSI_DASH'||self.facing===sign)) {
      run={start:frame,sign,hops:0,map};
      if (self.state==='RSI_DASH') return [away,'UP'];
      return previous.includes(away)?[]:[away];
    }
    const jumpingAtWall=idle(self) && escape.length===1 && escape[0]==='UP' && Math.abs(self.vx)<10;
    if ((!free && !jumpingAtWall) || time<.65 || gap<340 || gap>2100 || !flat(origin)) return null;
    const top=surfaceBelow(map,self.x,self.y+365,self.z);
    if (free && wait>=6 && reach<15 && time>=1.6 && gap>1100 && idle(foe) &&
        Math.abs(foe.vx)<10 && self.y-foe.y>=200 && !previous.length) {
      const plan=insetShelf(map,self,origin,sign);
      if (plan) {
        run={start:frame,sign,hop:true,map,...plan};
        return ['UP'];
      }
    }
    // A shelf can also extend beyond the wall. Avoid giving up a
    // grounded punish when LK can afford a freeze and GM is low on MP.
    if (free && wait>=12 && gmOverhangExit(self,foe,map,sign,path,time)) {
      run={start:frame,sign,hop:true,target:top,x:self.x+sign*95,map};
      return ['UP'];
    }
    // When the knight runs away from a closed corner, use the opening
    // to jump onto the aligned shelf before he can turn back.
    if (self.professionId==='GM' && self.superArmor && free && wait>=6 && reach<=4 &&
        time>=1.5 && gap>=550 && foe.grounded && foe.lineId===self.lineId && foe.state==='RSI_DASH' &&
        foe.vx*sign < -350 && landing(top,self) && top.start[1]-self.y>=180 && top.start[1]-self.y<=280 &&
        Math.abs((sign>0?top.end[0]:top.start[0])-self.x)<=4 &&
        [75,160].every(dx=>surfaceBelow(map,self.x-sign*dx,self.y+365,self.z)===top &&
          surfaceBelow(map,self.x-sign*dx,top.start[1],self.z)===origin)) {
      run={start:frame,sign,hop:true,target:top,x:self.x-sign*95,map};
      return ['UP'];
    }
    if (top!==origin && landing(top,self) && top.start[1]-self.y>=150 && top.start[1]-self.y<=320 &&
        Math.min(self.x-top.start[0],top.end[0]-self.x)>=4 &&
        surfaceBelow(map,self.x,top.start[1],self.z)===origin && top.start[1]-foe.y>=150 &&
        reach<155 && chase && gap>550 && gap<950) {
      const x=Math.min(top.end[0]-95,Math.max(top.start[0]+95,self.x));
      if (surfaceBelow(map,x,self.y+365,self.z)===top) {
        run={start:frame,sign,hop:true,target:top,x,map};
        return ['UP'];
      }
    }
    // A knight can keep his dash velocity while pinned against the end
    // of the lower lane. Keep the high ground and leave time to land.
    if (self.professionId==='GM' && free && wait>=20 && gap>1000 && time>1.6 &&
        foe.grounded && foe.state==='RSI_DASH_END' && foe.vx*sign<0 && self.y-foe.y>=140 &&
        top===origin && Math.min(self.x-origin.start[0],origin.end[0]-self.x)>=120 &&
        retreatLane(map,foe,-sign)?.reach<=4) {
      return ['UP'];
    }
    if (wait>=16 && gap>800 && time>1.8 && top===origin && idle(foe) &&
        Math.min(self.x-origin.start[0],origin.end[0]-self.x)>90) {
      if (local>=300) {
        run={start:frame,sign,step:origin,x:self.x,map};
        return [away];
      }
      run={start:frame,sign,hop:true,map};
      return ['UP'];
    }
    return null;
  }
  return {keys,reset(){sprint.reset();climb.reset();return reset();}};
}
