import {retreatArc} from './sparring-armor-standoff.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// With the tuned RF preset, a single steering pulse carries a jump about
// 125 units or 165 to 215 on a longer approach. Reserve the longer pulse for a
// connected incline. A second directional press would start an air dash.
function stepAbove(self,foe,map) {
  const from=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(from) || Math.abs(from.start[2]-from.end[2])>20 ||
      surfaceBelow(map,self.x,self.y+400,self.z,25)!==from) return null;
  const direction=self.x-foe.x>0?1:-1;
  const [lip,back,link]=direction>0?['end','start','nextLine']:['start','end','beforeLine'];
  const edge=from[lip],gap=(edge[0]-self.x)*direction;
  if (gap<50 || gap>173 || Math.abs(edge[2]-self.z)>10) return null;
  const at=dx=>surfaceBelow(map,self.x+direction*dx,self.y+410,self.z,25);
  const extended=gap>95;
  // Each extra rising sample carries RF about eight units up a shallow ramp.
  // Leave at least 25 units of firm ground before the predicted landing.
  const extra=Math.max(0,Math.ceil((gap-125)/8));
  const shift=extra*8;
  const top=at(extended?165+shift:125);
  if (!normalFloor(top) || top===from || Math.abs(top.start[1]-top.end[1])>6 ||
      Math.hypot(top[back][0]-edge[0],top[back][2]-edge[2])>6 ||
      at(extended?150+shift:100)!==top || at(extended?185+shift:150)!==top || at(gap-10)!==from) return null;
  const rise=top[back][1]-edge[1];
  if (!extended && rise>=210 && rise<=260 && Math.abs(from.start[1]-from.end[1])<=6 && from[link]===-1) {
    if ((self.x-foe.x)*direction<620 || self.y-foe.y<290 || foe.vx*direction>0) return null;
  } else if (Math.abs(rise)>6 || edge[1]-self.y<15 || edge[1]-self.y>50+extra*3 ||
      self.y-foe.y<475 || joinedFloor(map,from,direction)!==top) return null;
  return {map,top,from,extended,extra,shift,startX:self.x,direction,steer:direction>0?'RIGHT':'LEFT'};
}

// An armored dash can close the last few hundred units before RF can
// jump from rest. Launch while still running below the overlapping deck.
function runningExit(self,foe,map,previous,iron) {
  if (!self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
      iron<=.8 || previous.includes('UP') || Math.abs(self.z-foe.z)>=30 || Math.abs(self.y-foe.y)>=165 ||
      self.lineId==null || self.lineId!==(foe.grounded ? foe.lineId : foe.lastTouchLineId)) return null;
  const dir=self.facing, gap=(self.x-foe.x)*dir;
  if (gap<475 || gap>1100 || foe.vx*dir<=850 || self.vx*dir<=500) return null;
  const from=map.lines.find(l=>l.lineId===self.lineId);
  const front=dir>0?'end':'start', back=dir>0?'start':'end';
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<25;
  if (!flat(from) || from[dir>0?'nextLine':'beforeLine']!==-1) return null;
  const room=(from[front][0]-self.x)*dir;
  if (room<115 || room>=235) return null;
  const at=distance=>surfaceBelow(map,self.x+dir*distance,self.y+360,self.z,25);
  const top=at(500);
  if (!flat(top) || top.start[1]-self.y<245 || top.start[1]-self.y>280 ||
      (self.x-top[back][0])*dir<25 || (top[front][0]-self.x)*dir<1550 ||
      at(0)!==top || at(400)!==top || at(650)!==top) return null;
  // Only commit when the far end also has a reachable shelf and a
  // continuous runway. Check actual links rather than projected width.
  const upper=surfaceBelow(map,top[front][0]-dir*350,top.start[1]+355,self.z,25);
  if (!flat(upper) || upper.start[1]-top.start[1]<270 || upper.start[1]-top.start[1]>320 ||
      (upper[back][0]-self.x)*dir<1150 || (top[front][0]-upper[back][0])*dir<390) return null;
  const start=upper[back][0];
  const road=retreatArc(map,{lineId:upper.lineId,x:start,z:self.z},dir);
  if (!road || road.reach<3000) return null;
  return {top,upper,dir,startX:start,limit:road.reach-650,steer:dir>0?'RIGHT':'LEFT'};
}

function crossDeck(run,self,foe,previous,age) {
  const {top,upper,dir,steer}=run;
  const lead=(self.x-foe.x)*dir;
  if (age>190 || lead<=0 || Math.abs(self.z-foe.z)>30 ||
      (self.x-run.startX)*dir>run.limit || self.facing!==dir ||
      !self.grounded && self.state!=='RSI_DASH_JUMP') return null;
  if (!run.landed) {
    if (!self.grounded) return [steer];
    if (self.lineId!==top.lineId) return null;
    run.landed=true;
  }
  // Rebound on the first fast-fall sample. Suppress the next fast fall
  // near the upper lip so the dash jump clears the full second rise.
  if (self.downForce && previous.includes('DOWN')) return [steer,'UP'];
  if (self.grounded && self.lineId===upper.lineId) run.reached=true;
  if (!run.reached && (self.x-run.startX)*dir>=-90) return [steer];
  if (lead>1500) return null;
  if (self.grounded && self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP'))
    return [steer,'UP'];
  if (self.state==='RSI_DASH_JUMP' && self.vy>0 && self.vy<2300 && !self.downForce) return [steer,'DOWN'];
  return [steer];
}

function mortalBlowReady(foe) {
  return foe.mp>=100 && !(foe.cooldowns?.[21034]>0) && foe.loadout?.some(s=>s?.skillId===21034);
}

// A fast fall here spends the last stretch of runway under the shelf.
// The RF preset travels about 520 units on a full running jump to a
// 240-unit rise. Require room to turn on that shelf, above the pursuit.
function cornerShelf(self,foe,map,previous,iron) {
  if (iron<1 || !self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
      previous.includes('UP') || self.buffControls?.jumpBlock || self.lineId==null ||
      !foe.grounded || foe.lineId!==self.lineId || foe.state!=='RSI_DASH' ||
      Math.abs(self.z-foe.z)>25 || Math.abs(self.y-foe.y)>15) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (gap<650 || gap>1150 || foe.vx*dir<850 || self.vx*dir<0) return null;
  // On the upper floor the knight can dash underneath, jump and
  // descend again. If Iron Body still covers that return, keep the
  // longer ground escape available instead of waiting on the lip.
  if (!mortalBlowReady(foe)) return null;
  const timeToPass=gap/(foe.vx*dir);
  if (iron>timeToPass+1.2) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
  const floor=at(0,25),shelf=at(520,340);
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<25;
  if (!flat(floor) || floor.lineId!==self.lineId || !flat(shelf) ||
      shelf.start[1]-self.y<230 || shelf.start[1]-self.y>250 ||
      floor[dir>0?'nextLine':'beforeLine']!==-1 || (floor[dir>0?'end':'start'][0]-self.x)*dir>1250 ||
      at(400,340)!==shelf || at(610,340)!==shelf || at(610,25)!==floor) return null;
  const upper=at(715,560);
  if (!flat(upper) || Math.abs(upper.start[1]-self.y-480)>20 || at(810,560)!==upper) return null;
  return {map,shelf,dir,steer:dir>0?'RIGHT':'LEFT'};
}

// Shadow Step is cooling down and we cannot pay for a break. Take
// the next step away from the rush, then check for a way back over
// the knight once he jumps. Each jump requires its own landing.
function rageStep(self,foe,map,previous,tick) {
  if (!(foe.destructionRageRemaining>0) || !(self.cooldowns?.[24217]>0) ||
      !self.grounded || self.mp>=self.manaBreak?.minimumCharge || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || previous.includes('UP') || Math.abs(self.z-foe.z)>20 ||
      foe.vx*self.facing<720) return null;
  const gap=(self.x-foe.x)*self.facing,height=self.y-foe.y;
  const reverse=foe.state==='RSI_DASH_JUMP' && foe.vy>0;
  if (reverse) {
    if (!['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT'].includes(self.state) ||
        gap<260 || gap>=420 || height<185 || height>=290) return null;
  } else if (self.state!=='RSI_WAIT' || previous.length || Math.abs(self.vx)>5 ||
      !foe.grounded || foe.state!=='RSI_DASH' || self.facing!==foe.facing ||
      gap<690 || gap>1120 || Math.abs(height-240)>10) return null;
  const dir=reverse?-self.facing:self.facing;
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y+340,self.z,25);
  const shelf=map.lines.find(l=>l.lineId===self.lineId),upper=at(105);
  if (!normalFloor(shelf) || !normalFloor(upper) ||
      Math.abs(upper.start[1]-upper.end[1])>8 || Math.abs(upper.start[1]-self.y-240)>10) return null;
  if (reverse) {
    if ((dir>0?shelf.beforeLine:shelf.nextLine)!==-2 || at(245)!==upper || at(815)!==upper) return null;
  } else if (shelf.nextLine!==-1 || shelf.beforeLine!==-1 ||
      (dir>0?upper.nextLine:upper.beforeLine)!==-2 || at(195)!==upper) return null;
  return {map,dir,start:tick,steer:dir>0?'RIGHT':'LEFT',reverse};
}

export function createRfShortClimb() {
  let last,wait=0,run;
  function reset(){wait=0;run=null;return null;}
  function keys(self,foe,map,tick,previous,escape) {
    if (last+1!==tick) reset();
    last=tick;
    const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (self.professionId!=='RF' || foe.professionId!=='LK' || !map?.lines || !foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (!run) {
      const step=rageStep(self,foe,map,previous,tick);
      if (step) {
        run={...step,rage:true};
        wait=0;
        return ['UP'];
      }
    }
    if (run?.rage) {
      if (map!==run.map || !(foe.destructionRageRemaining>0) || self.state!=='RSI_JUMP_UP' ||
          self.vy<=0 || tick-run.start>(run.reverse?12:5)) return reset();
      return [run.steer];
    }
    if (!(iron>0)) return reset();
    if (run?.upper) return (map===run.map && crossDeck(run,self,foe,previous,tick-run.start)) || reset();
    if (run?.shelf) {
      if (map!==run.map || tick-run.start>45 || self.downForce || (self.x-foe.x)*run.dir<350 ||
          self.buffControls?.jumpBlock) return reset();
      if (run.lift) {
        if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || tick-run.lift>5 ||
            (self.x-run.x)*run.dir>=48) return reset();
        return [run.steer];
      }
      if (!self.grounded) return self.state==='RSI_DASH_JUMP' && self.facing===run.dir ? [run.steer] : reset();
      // Mortal Blow reaches the first shelf from below. Let the dash
      // brake, then jump to the inner edge of the next deck. A second
      // full dash jump would leave a long recovery against the wall.
      if (self.lineId!==run.shelf.lineId || !mortalBlowReady(foe) ||
          !foe.grounded ||
          foe.state!=='RSI_DASH' || foe.vx*run.dir<750) return reset();
      if (self.state!=='RSI_WAIT' || previous.length || self.canNotJumpTime>0) return null;
      const at=d=>surfaceBelow(map,self.x+run.dir*d,self.y+340,self.z,25);
      const upper=at(135);
      if (!normalFloor(upper) || at(104)!==upper || at(195)!==upper ||
          Math.abs(upper.start[1]-upper.end[1])>8 || Math.abs(upper.start[1]-self.y-240)>10) return reset();
      run.lift=tick;
      run.x=self.x;
      return ['UP'];
    }
    if (!run) {
      const turn=cornerShelf(self,foe,map,previous,iron);
      if (turn) {
        run={...turn,start:tick};
        wait=0;
        return [run.steer,'UP'];
      }
      const path=runningExit(self,foe,map,previous,iron);
      if (path) {
        run={...path,start:tick,map};
        wait=0;
        return [run.steer,'UP'];
      }
      if (!self.grounded || self.state!=='RSI_WAIT' || previous.length || escape?.length!==0 ||
          self.invincible || self.forceInvincible>0 || Math.abs(self.vx)>5 || self.canNotJumpTime>0 ||
          iron<2 || self.y-foe.y<275) return reset();
      if (++wait<27) return null;
      const plan=stepAbove(self,foe,map);
      if (!plan) return reset();
      run={...plan,start:tick,first:true};
      wait=0;
      return ['UP'];
    }
    const age=tick-run.start;
    if (map!==run.map || age>95 || !map.lines.includes(run.top) || run.top.start[1]-foe.y<325) return reset();
    if (!self.grounded) {
      if (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN') return reset();
      if (run.returning) {
        if ((self.x-foe.x)*run.direction<380 || self.y-foe.y<400 || !map.lines.includes(run.from)) return reset();
        // Coast the last part of the way back to the launch point.
        if (age>12+run.extra || (self.x-run.startX)*run.direction<=65) return [];
        if (self.vy<=0 || age>1 && !previous.includes(run.turn)) return reset();
        return [run.turn];
      }
      if (run.turn && age===1) return [run.turn];
      if (run.first && age<=(run.extended?12+run.extra:7)) {
        if (self.vy<=0 || (self.x-run.startX)*run.direction>(run.extended?110+run.shift:85) || age>1 && !previous.includes(run.steer)) return reset();
        return [run.steer];
      }
      return [];
    }
    if (self.lineId!==run.top.lineId || !['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state) ||
        escape?.length!==0 || iron<1.4 ||
        surfaceBelow(map,self.x,self.y+400,self.z,25)!==run.top) return reset();
    if (self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || ++wait<12) return [];
    // Stay on the narrow lip while the chase remains on the lower floor.
    // Leave a full jump's worth of time to return to a grounded catch.
    if (Math.min(self.x-run.top.start[0],run.top.end[0]-self.x)<24) return reset();
    wait=0;
    run.start=tick;
    if (run.extended) {
      const offset=(self.x-run.startX)*run.direction-run.shift;
      const separated=(self.x-foe.x)*run.direction>590+run.shift && self.y-foe.y>465;
      // A long crest leaves space to move across it and back. On the
      // final hop return to the incline only if its landing is still clear.
      run.returning=iron<2.4 && separated && offset>=145 && offset<=185 &&
        [-25,0,25].every(dx=>surfaceBelow(map,run.startX+dx,self.y+400,self.z,25)===run.from);
      const dir=offset>=200 || run.returning ? -run.direction : run.direction;
      const target=self.x+75*dir;
      const safe=Math.min(target-run.top.start[0],run.top.end[0]-target)>=30 &&
        surfaceBelow(map,target,self.y+400,self.z,25)===run.top;
      run.turn=run.returning || safe && (offset>=200 || iron>=2.4) ? (dir>0?'RIGHT':'LEFT') : null;
    }
    run.first=false;
    return ['UP'];
  }
  // Preserve the launch window only if there really is a nearby step.
  function pending(self,foe,map,tick) {
    return last===tick && (!!run || (wait>0 && !!stepAbove(self,foe,map)));
  }
  return {keys,reset,pending};
}
