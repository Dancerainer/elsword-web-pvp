import {retreatArc} from './sparring-armor-standoff.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=d=>d>0?'RIGHT':'LEFT';

// When the knight will land in Destruction with a spear already armed,
// a long screen chase can feed a grounded counter. Keep the orbs and
// climb only when both landings and a runway above the bend are present.
export function createRfSpearClimb(){
  let path;
  function reset(){path=null;return null;}
  function keys(self,foe,map,tick,previous,opening){
    if(!path && !opening)return null;
    if(foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 || foe.hp<=0 || self.hp<=0 ||
        !map?.lines || self.skillId!=null || foe.skillId!=null || self.inputLock || self.hitStop ||
        self.worldStop || foe.worldStop || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.pendingDown)return reset();
    if(!path){
      const dir=-self.facing,gap=(self.x-foe.x)*dir,height=foe.y-self.y;
      if(!self.grounded || self.state!=='RSI_WALK' || self.lineId==null || self.canNotJumpTime ||
          !self.sourceArcEnemy?.data?.length || !self.awakening?.orbs || self.awakening.remaining>0 ||
          previous.includes(key(dir)) || foe.grounded || foe.state!=='RSI_JUMP_DOWN' ||
          foe.lastTouchLineId!==self.lineId || Math.abs(foe.z-self.z)>25 || foe.vy> -900 ||
          foe.vx*dir<=0 || gap<435 || gap>540 || height<155 || height>245 || foe.mp<100)return null;
      const at=(d,h)=>surfaceBelow(map,self.x+d*dir,self.y+h,self.z,35);
      const first=at(355,375),top=at(880,630);
      const lip=top?.[dir>0?'end':'start'];
      if(!normalFloor(first) || !normalFloor(top) || at(-gap,40)?.lineId!==self.lineId ||
          first.start[1]-self.y<290 || first.start[1]-self.y>345 ||
          Math.abs(first.start[1]-first.end[1])>6 || at(410,375)!==first ||
          Math.abs(top.start[1]-first.start[1]-240)>12 || Math.abs(top.start[1]-top.end[1])>6 ||
          !(retreatArc(map,{lineId:top.lineId,x:lip[0],z:lip[2]},dir)?.reach>=500))return null;
      path={dir,target:foe.id,base:self.lineId,first:first.lineId,top:top.start[1],start:tick,last:tick-1};
    }
    const {dir,base,first,top}=path;
    const age=tick-path.start;
    if(tick!==path.last+1 || age>74 || foe.id!==path.target || (self.x-foe.x)*dir<270 ||
        !['RSI_WALK','RSI_WAIT','RSI_DASH','RSI_DASH_JUMP'].includes(self.state))return reset();
    path.last=tick;
    if(self.grounded){
      if(self.lineId!==base && self.lineId!==first &&
          (Math.abs(self.y-top)>10 || !(retreatArc(map,self,dir)?.reach>=500)))return reset();
      if(age===1)return [];
      if(self.state==='RSI_DASH' && self.facing===dir && !self.canNotJumpTime)return [key(dir),'UP'];
      if(age>3)return reset();
    }else if(self.y>top+100 && self.vy<=0)return reset();
    return [key(dir)];
  }
  return {keys,reset};
}

const loop='ESI_A_SGM_DRASTIC_CHARGE_LOOP';
const end='ESI_A_SGM_DRASTIC_CHARGE_END';

// A connected incline can end inside a Drastic Charge. The short
// distance to the next segment is not a reason to brake there.
function chargeRunway(self,foe,map){
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if(foe.professionId!=='GM' || foe.state!==loop || !foe.superArmor || !foe.grounded ||
      foe.facing!==dir || foe.vx*dir<650 || self.vx*dir<650 || self.lineId!==foe.lineId ||
      gap<=180 || gap>=425 || Math.abs(self.z-foe.z)>30 || Math.abs(self.y-foe.y)>150 ||
      !(self.mp<self.manaBreak?.minimumCharge && foe.mp>=2*foe.manaBreak?.minimumCharge))return null;
  const lane=retreatArc(map,self,dir);
  if(!lane || lane.reach<530)return null;
  const [floor]=lane.lines,after=joinedFloor(map,floor,dir);
  const edge=dir>0?floor.end:floor.start;
  const room=Math.hypot(edge[0]-self.x,edge[1]-self.y,edge[2]-self.z);
  if(!after || room>=130 || Math.abs(edge[2]-self.z)>25)return null;
  // A jump can outlast a short runway. Do not jump off a lower
  // segment unless the upper shelf spans its outside edge.
  if(lane.reach<930 && !sideShelf(self,map,dir,lane))return null;
  return {dir,floor,after,down:self.y-edge[1]>12,up:edge[1]-self.y>12};
}

// After crossing a crest, a funded pursuer can still reach the landing
// with Rushing Sword. Only extend the run for a shelf over the far lip.
function sideShelf(self,map,dir,lane){
  const last=[...lane.lines].at(-1),edge=dir>0?last.end:last.start;
  const at=d=>surfaceBelow(map,edge[0]+d*dir,edge[1]+320,edge[2],25);
  const shelf=at(90);
  if(!normalFloor(shelf) || Math.abs(shelf.start[1]-shelf.end[1])>8 ||
      shelf.start[1]-edge[1]<200 || shelf.start[1]-edge[1]>260 ||
      at(0)!==shelf || at(250)!==shelf)return null;
  return shelf;
}

// From a short runway, cross above Drastic Charge instead of running
// into the wall. Coast onto the inner shelf, then reverse to climb a
// second time once the charge has passed beneath the first landing.
export function createRfChargeClimb(){
  let path;
  function reset(){path=null;return null;}
  function keys(self,foe,map,tick,previous){
    // Armor starts a few ticks after the sword commits. Release the
    // first tap and dash jump across the charge before spending X Crash.
    if(!path && foe.professionId==='GM' && foe.skillId===28206 && foe.grounded &&
        foe.state==='ESI_A_SGM_DRASTIC_CHARGE_START' && !foe.superArmor &&
        self.grounded && self.state==='RSI_WALK' && self.lineId!=null && self.lineId===foe.lineId &&
        self.facing===-foe.facing && self.mp<self.manaBreak?.minimumCharge+80 &&
        self.vx*self.facing>0 && previous.length===1 && previous[0]===key(self.facing) &&
        self.tapTimes?.[previous[0]]!=null && Math.abs(self.z-foe.z)<25 &&
        Math.abs(self.y-foe.y)<10 && map?.lines){
      const dir=self.facing,gap=(foe.x-self.x)*dir;
      const at=d=>surfaceBelow(map,self.x+d*dir,self.y+375,self.z,25);
      const lane=at(475);
      if(gap>=370 && gap<=465 && normalFloor(lane) && lane.lineId===self.lineId &&
          Math.abs(lane.start[1]-lane.end[1])<6 && [180,710,855].every(d=>at(d)===lane))
        path={map,dir,cross:lane,start:tick,last:tick-1};
    }
    if(path?.cross){
      const {dir,cross}=path;
      if(tick!==path.last+1 || tick-path.start>75 || path.map!==map ||
          foe.skillId!==28206 || foe.facing!==-dir || !foe.grounded || foe.lineId!==cross.lineId ||
          self.skillId!=null || self.hitStop || self.worldStop || self.inputLock || self.hp<=0 ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          self.manaBreak?.active || self.manaBreak?.pendingDown)return reset();
      const age=tick-path.start,forward=key(dir);
      path.last=tick;
      if(!age)return self.canNotJumpTime>0?reset():[];
      if(age===1 && self.state==='RSI_WAIT')return [forward];
      if(self.state==='RSI_DASH' && self.lineId===cross.lineId && !self.canNotJumpTime){
        if(age===2)return [forward,'UP'];
        // Keep moving during the armored finish. Brake on the way
        // down to turn back once the charge is no longer a threat.
        if(!path.second && (self.x-foe.x)*dir>530 &&
            surfaceBelow(map,self.x+dir*755,self.y+375,self.z,25)===cross){
          path.second=true;
          return [forward,'UP'];
        }
      }
      if(!self.grounded && self.state==='RSI_DASH_JUMP')
        return [path.second && foe.state===end && self.vy<0?key(-dir):forward];
      return reset();
    }
    if(foe.professionId!=='GM' || foe.skillId!==28206 || !foe.grounded || !foe.superArmor ||
        !map?.lines || self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>30)return reset();
    const dir=foe.facing;
    if(!path){
      const gap=(self.x-foe.x)*dir;
      if(foe.state!=='ESI_A_SGM_DRASTIC_CHARGE_START' || self.state!=='RSI_JUMP_UP' ||
          self.grounded || !previous.includes('UP') || self.lastTouchLineId!==foe.lineId ||
          self.vy<1550 || gap<310 || gap>470 || Math.abs(self.vx)>80)return null;
      const at=(d,h)=>surfaceBelow(map,self.x+d*dir,foe.y+h,self.z,24);
      const inner=at(-160,330),outer=at(180,560);
      if(!normalFloor(inner) || !normalFloor(outer) || at(-220,330)!==inner || at(130,560)!==outer ||
          Math.abs(inner.start[1]-inner.end[1])>5 || Math.abs(outer.start[1]-outer.end[1])>5 ||
          Math.abs(inner.start[1]-foe.y-240)>12 || Math.abs(outer.start[1]-inner.start[1]-240)>12)return null;
      path={map,dir,inner,outer,base:foe.lineId,start:tick,last:tick-1};
    }
    const p=path;
    if(p.map!==map || dir!==p.dir || foe.lineId!==p.base || tick-p.start>90 || tick!==p.last+1)return reset();
    p.last=tick;
    if(self.grounded){
      if(self.lineId!==p.inner.lineId || p.second || self.state!=='RSI_JUMP_LANDING')return reset();
      if(foe.state!==end || (foe.x-self.x)*dir<200 || self.canNotJumpTime>0 || previous.includes('UP'))return [];
      p.second=true;
      return ['UP'];
    }
    if(self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN')return reset();
    if(p.second)return self.vy>0?[key(dir)]:reset();
    return self.y<p.inner.start[1]+20 && self.vy>0?[key(-dir)]:[];
  }
  return {keys,reset};
}

export function createRfShelfTurns() {
  let perch;
  function reset(){perch=null;return null;}
  function keys(self,opponent,map,held) {
    // When Drastic Charge is already ending and moving away below us,
    // walk to the near lip. Keep enough shelf to brake or turn before
    // dropping, and leave the next approach to the normal catch logic.
    if (!held.length && !perch && self.grounded && self.lineId!=null &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && !self.skillId &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !self.manaBreak?.active && !self.manaBreak?.pendingDown && self.hp>0 && opponent.hp>0 &&
        opponent.professionId==='GM' && opponent.state===end && opponent.skillId===28206 &&
        opponent.superArmor && opponent.grounded && !opponent.worldStop &&
        Math.abs(self.z-opponent.z)<25 && self.y-opponent.y>=290 && self.y-opponent.y<=330 &&
        map?.lines) {
      const dir=opponent.facing, gap=(opponent.x-self.x)*dir;
      const deck=surfaceBelow(map,self.x,self.y+20,self.z,25);
      const lane=x=>surfaceBelow(map,x,opponent.y+20,opponent.z,25);
      if (gap>=850 && gap<=1030 && opponent.vx*dir>=0 && normalFloor(deck) &&
          deck.lineId===self.lineId && Math.abs(deck.start[1]-deck.end[1])<8 &&
          surfaceBelow(map,self.x+dir*180,self.y+20,self.z,25)===deck &&
          lane(self.x)?.lineId===opponent.lineId && lane(opponent.x)===lane(self.x))
        return [key(dir)];
    }
    // Stay above the charged sword while the pursuit passes underneath.
    // A short change of direction preserves the drop as armor expires.
    const buff=opponent.buffs?.find(b=>b.templateId===248);
    if (held.some(k=>k!=='LEFT' && k!=='RIGHT') ||
        self.hp<=0 || opponent.hp<=0 || self.manaBreak?.pendingDown ||
        (perch && self.lineId!==perch.floor.lineId) ||
        !opponent.superArmor || opponent.professionId!=='GM' || self.skillId!=null ||
        !self.grounded || self.lineId==null || self.hitStop || self.worldStop ||
        self.inputLock || self.buffControls?.inputBlock || self.manaBreak?.active ||
        opponent.skillId!=null || self.y-opponent.y<280 || self.y-opponent.y>520 ||
        Math.abs(self.z-opponent.z)>30 || Math.abs(self.x-opponent.x)>560 ||
        !buff ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH_END','RSI_DASH'].includes(self.state)) perch=null;
    else {
      if (!perch && self.state==='RSI_WAIT' && !held.length && self.y-opponent.y>=320) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
            Math.abs(floor.end[2]-floor.start[2])<18 &&
            floor.end[0]-floor.start[0]>=390 && floor.end[0]-floor.start[0]<650) {
          const dir=self.x<(floor.start[0]+floor.end[0])*.5?1:-1;
          perch={dir,floor};
        }
      }
      if (perch) {
        if (self.x<perch.floor.start[0]+85) perch.dir=1;
        else if (self.x>perch.floor.end[0]-85) perch.dir=-1;
        const life=buff.finalizers?.find(f=>f.kind==='time')?.remaining;
        const dx=opponent.x-self.x;
        if (life>0 && life<.65 && opponent.grounded &&
            (dx>0?perch.floor.end[0]-self.x:self.x-perch.floor.start[0])>=85 &&
            Math.abs(dx)-65>=(life-.08)*520) {
          if (Math.abs(dx)<=85) return [];
          perch.dir=Math.sign(dx);
        }
        return [key(perch.dir)];
      }
    }
    return null;
  }
  return {keys,reset};
}

// A rush from the descending ramp can reach the end of this floor
// before RF can turn around. Carry the existing dash to a side shelf
// while the blade is still winding up. Leave other exits to the caller.
function outsideLanding(self,foe,map) {
  const dir=self.facing;
  if (foe.professionId!=='GM' || foe.state!=='ESI_A_SGM_DRASTIC_CHARGE_START' ||
      foe.skillId!==28206 || !foe.superArmor || !foe.grounded || foe.facing!==dir ||
      self.buffControls?.jumpBlock || self.lineId==null || Math.abs(foe.z-self.z)>25) return false;
  const gap=(self.x-foe.x)*dir;
  if (gap<345 || gap>545 || foe.y-self.y<0 || foe.y-self.y>55) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>5) return false;
  const room=(floor[dir>0?'end':'start'][0]-self.x)*dir;
  if (room<75 || room>185 || joinedFloor(map,floor,dir) ||
      joinedFloor(map,floor,-dir)?.lineId!==foe.lineId) return false;
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y+345,self.z,25);
  const shelf=at(390);
  return normalFloor(shelf) && Math.abs(shelf.start[1]-shelf.end[1])<5 &&
    Math.abs(shelf.start[1]-self.y-240)<=12 && at(260)===shelf && at(460)===shelf;
}

export function createRfChargeExit(){
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held){
    if(!map?.lines || self.hp<=0 || foe.hp<=0 || self.superArmor || self.invincible ||
        self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.skillId!=null || held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)))
      return reset();
    if(!run){
      if(held.length || !self.grounded || self.state!=='RSI_DASH' ||
          self.canNotJumpTime>0 || !previous.includes(key(self.facing)))return null;
      if (!previous.includes('UP') && outsideLanding(self,foe,map)) {
        run={dir:self.facing,map,start:tick,last:tick,jumped:true};
        return [key(self.facing),'UP'];
      }
      const lane=chargeRunway(self,foe,map);
      if(!lane)return null;
      run={...lane,map,start:tick,last:tick-1};
    }
    const r=run,k=key(r.dir);
    if(tick!==r.last+1 || tick-r.start>100 || r.map!==map || self.facing!==r.dir)return reset();
    r.last=tick;
    if(!self.grounded)return self.state==='RSI_DASH_JUMP' && self.vx*r.dir>0?[k]:reset();
    if(self.state!=='RSI_DASH' || self.canNotJumpTime>0 || previous.includes('UP'))return reset();
    if(!r.jumped){
      if(foe.state!==loop || foe.facing!==r.dir || !foe.superArmor || !foe.grounded)return reset();
      // Take off downhill from the flatter segment. On an ascent the
      // dash jump needs the full flight to clear the following slope.
      if(r.down && self.lineId===r.floor.lineId)return [k];
      if(r.down && self.lineId!==r.after.lineId)return reset();
      r.jumped=true;
      return [k,'UP'];
    }
    if(!r.up || r.second || !(foe.mp>=2*foe.manaBreak?.minimumCharge) ||
        foe.facing!==r.dir || foe.skillId!=null && foe.state!==end ||
        (self.x-foe.x)*r.dir<250 || (self.x-foe.x)*r.dir>850)return reset();
    const lane=retreatArc(map,self,r.dir);
    if(!lane || lane.reach<350 || lane.reach>1050)return reset();
    const shelf=sideShelf(self,map,r.dir,lane);
    if(!shelf)return reset();
    if(surfaceBelow(map,self.x+r.dir*500,self.y+320,self.z,25)!==shelf)return [k];
    r.second=true;
    return [k,'UP'];
  }
  return {keys,reset};
}
