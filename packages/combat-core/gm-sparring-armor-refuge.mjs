import {normalFloor,joinedFloor} from './sparring-lane-navigation.mjs';
import {isBungee} from './map-mechanics.mjs';
import {gmOverhangExit,retreatLane} from './sparring-armor-run.mjs';

const side=dir=>dir>0?'RIGHT':'LEFT';
const endurance=actor=>actor.buffs?.find(b=>b.templateId===542)?.finalizers?.find(t=>t.kind==='time')?.remaining;
const idle=actor=>actor.state==='RSI_WAIT'||actor.state==='ESSI_SWORD_WAIT';
const flat=(line,z)=>line && normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.start[1]-line.end[1])<=8 && Math.abs(line.start[2]-z)<25 && Math.abs(line.end[2]-z)<25;

function refuge(self,foe,map,remaining) {
  if (!idle(self) || !self.grounded || self.lineId==null || self.canNotJumpTime>0 ||
      Math.abs(self.vx)>10 || Math.abs(self.z-foe.z)>25 || remaining<1.5) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z) || self.x<floor.start[0]-5 || self.x>floor.end[0]+5) return null;
  // A falling pursuer can return to the same bridge after a pit reset.
  // Move up before that happens. Require room on both sides of the jump.
  if (self.y-foe.y>450 && foe.vy<0 && !foe.grounded && Math.abs(self.x-foe.x)<180 &&
      map.lines.some(l=>l.lineId===foe.lastTouchLineId && isBungee(l))) {
    const top=map.lines.find(l=>flat(l,self.z) && self.x-l.start[0]>150 && l.end[0]-self.x>150 &&
      l.start[1]-self.y>200 && l.start[1]-self.y<325);
    if (top) return {floor,top};
  }
  const dir=Math.sign(self.x-foe.x);
  if (!dir || !foe.grounded || foe.skillId!=null || Math.abs(self.x-foe.x)<390 ||
      (dir>0?floor.end[0]-self.x:self.x-floor.start[0])>105) return null;
  const [back,front]=dir>0?['start','end']:['end','start'];
  // When both fighters have armor there is no need to concede the full
  // lane. Show movement while preserving a safe gap for the expiry.
  if (self.superArmor && idle(foe) && foe.facing===-dir &&
      (foe.lineId===self.lineId || foe.y-self.y>=200 && foe.y-self.y<=270) &&
      (self.x-floor[back][0])*dir>350) {
    if (gmOverhangExit(self,foe,map,dir,retreatLane(map,self,dir),remaining)) return null;
    return {floor,pace:true,dir:-dir};
  }
  if (self.superArmor || (dir>0?floor.nextLine:floor.beforeLine)!==-1 ||
      Math.abs(foe.y-self.y)>160 || foe.vx*dir>0) return null;
  const top=map.lines.find(l=>flat(l,self.z) && l.start[1]-self.y>=215 && l.start[1]-self.y<=265 &&
     (self.x-l[back][0])*dir>=0 && (self.x-l[back][0])*dir<=100 && (l[front][0]-self.x)*dir>=365);
  if (top) return {floor,top,dir};
  return null;
}

export function createGmArmorRefuge(){
  let plan,watch,climb;
  function reset(){climb=watch=plan=null;return null;}
  function paceCenter(self,foe,map,tick,remaining,previous) {
    // Wall collisions can leave a nonzero dash speed. Count stationary
    // samples on the same lower deck before leaving the center.
    const dir=Math.sign(self.x-foe.x);
    if (!self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
        foe.skillId!=null || foe.facing!==-dir || (foe.state!=='RSI_DASH' && foe.state!=='RSI_DASH_END') ||
        self.y-foe.y<140 || self.y-foe.y>240 || Math.abs(self.z-foe.z)>25 ||
        Math.abs(self.x-foe.x)<1120 || remaining<.25 || (!idle(self) && self.state!=='RSI_WALK')) {
      watch=null;
      return null;
    }
    if (!watch || watch.last+1!==tick || watch.foe!==foe.lineId || watch.floor.lineId!==self.lineId ||
        watch.dir!==dir || Math.abs(foe.x-watch.wall)>2 || !map.lines.includes(watch.floor)) {
      watch=null;
      if (!idle(self) || remaining<.60 || Math.abs(self.vx)>10) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const short=remaining<1.5;
      const margin=short ? 150 : 200;
      if (!flat(floor,self.z) || self.x-floor.start[0]<margin || floor.end[0]-self.x<margin) return null;
      watch={floor,short,foe:foe.lineId,origin:self.x,dir,wall:foe.x,start:tick};
    }
    watch.last=tick;
    // Retain the original empty input during observation so the parent
    // controller keeps this plan alive for the next sample.
    // Let a previous reversal expire before a short feint on a narrower deck.
    if (tick-watch.start<(watch.short ? 16 : 8)) return [];
    // Use walking inputs only. Reverse before the edge and come back
    // facing the knight in time to contest the expiry.
    const offset=(self.x-watch.origin)*dir;
    if (Math.abs(offset)>130) return reset();
    if (offset>=(watch.short ? 60 : 85)) watch.back=true;
    if (watch.back && offset<5 && offset> -15 && remaining<.8) return reset();
    if (watch.back && offset<=-65) watch.back=false;
    const key=side(watch.back?-dir:dir);
    // Pressing a direction twice inside the 0.4 s window requests
    // a dash. Leave the keys up until the next walking input is safe.
    if (!previous.includes(key)) {
      if (watch[key]!=null && tick-watch[key]<=24) return [];
      watch[key]=tick;
    }
    return [key];
  }
  // The middle shelf overlaps a lower runway and has a higher shelf
  // back over the runway. Keep those two exits distinct: jump away
  // from a pursuer first, then reverse above him when armor runs low.
  function shelfExit(self,foe,map,dir,remaining) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.start[2]-self.z)>25 || Math.abs(floor.end[2]-self.z)>25) return null;
    const [front,back]=dir>0?['end','start']:['start','end'];
    const gap=Math.abs(self.x-foe.x),height=self.y-foe.y;
    const middle=flat(floor,self.z) && map.lines.some(l=>flat(l,self.z) &&
      floor[back][1]-l[front][1]>=215 && floor[back][1]-l[front][1]<=265 &&
      (l[front][0]-floor[back][0])*dir>=0 && (l[front][0]-floor[back][0])*dir<85);
    if (middle && gap>=310 && foe.lineId===self.lineId && self.superArmor && foe.facing===-dir && self.facing===-dir) {
      // With both fighters armored, keep the punish distance. If there
      // is no time for a full jump, show a step and return before expiry.
      if (remaining>=1) return {hop:true};
      return gap>=350 ? {shift:true,floor,origin:self.x} : null;
    }
    const armor=endurance(self);
    if (middle && height>=225 && gap>=550) return {hop:true};
    // A knight still two lanes away can face away for a single frame
    // after a roll. Without our own armor, keep the delayed dash jump
    // until his approach commits instead of revealing the landing early.
    if (!middle && !self.superArmor && gap>1000) return null;
    // With less than one full jump of armor left, turn on the lower
    // deck. Reserve enough protection for the run-up and landing.
    const feint=!middle && flat(floor,self.z) && self.lineId===foe.lineId &&
      self.superArmor && self.facing===dir && foe.facing===-dir &&
      armor>=.8 && armor<=1.1 && gap>=285 && gap<=390;
    if ((gap<560 && !feint) || Math.abs(height)>160 || foe.facing===dir) return null;
    if (middle && (height<70 || gap<820 || armor>=.65)) return null;
    if (middle && (self.x-floor[back][0])*dir<100) return {hop:true};
    if (remaining<(middle ? .8 : 1.3)) return null;
    const turn=middle?-dir:dir;
    const base=flat(floor,self.z)?floor:joinedFloor(map,floor,turn);
    if (!flat(base,self.z) || self.y<base.start[1]-10 || self.y>base.start[1]+135) return null;
    const edge=base[turn>0?'end':'start'][0],entry=turn>0?'start':'end';
    const reach=(edge-self.x)*turn;
    if (reach<60 || reach>(feint ? 145 : 825)) return null;
    const target=map.lines.find(l=>flat(l,self.z) && l.start[1]-base.start[1]>=215 &&
      l.start[1]-base.start[1]<=265 && (edge-l[entry][0])*turn>=0 &&
      (edge-l[entry][0])*turn<85 && (l[turn>0?'end':'start'][0]-edge)*turn>=350);
    if (target && feint) return {floor,feint:true,origin:self.x};
    return target ? {floor,base,target,turn,entry} : null;
  }
  function shelter(self,foe,map,tick,remaining,previous,held) {
    const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
    if (!dir || self.downForce || Math.abs(self.z-foe.z)>25) {climb=null;return null;}
    if (!climb) {
      if (held.length || !self.grounded || !idle(self) || !foe.grounded || !idle(foe) ||
          foe.skillId!=null || self.canNotJumpTime>0 || previous.includes('UP') ||
          Math.abs(self.vx)>10 || Math.abs(foe.vx)>10 || remaining<.48) return null;
      const route=shelfExit(self,foe,map,dir,remaining);
      if (!route) return null;
      if (route.hop) return ['UP'];
      climb={...route,dir,start:tick,last:tick-1};
    }
    const {floor,base,target,turn,entry}=climb;
    if (climb.last+1!==tick || climb.dir!==dir || !map.lines.includes(floor)) return reset();
    climb.last=tick;
    if (climb.feint) {
      const {start,origin}=climb;
      if (tick-start>25 || !self.superArmor || !(endurance(self)>=.45) || self.lineId!==floor.lineId ||
          !self.grounded || !foe.grounded || !idle(foe) || foe.skillId!=null || foe.facing!==-dir ||
          self.lineId!==foe.lineId || gap<245 || remaining<.65 ||
          !(idle(self) || self.state==='RSI_WALK' || self.state==='RSI_DASH')) return reset();
      const runway=(floor[dir>0?'end':'start'][0]-self.x)*dir;
      if ((self.x-origin)*dir>=50 || runway<12) climb.returning=true;
      if (!climb.returning) return [side(dir)];
      const key=side(-dir);
      // A dash animation at the wall can report speed without gaining
      // distance. Confirm the reversal on the floor before jumping.
      const moving=climb.lastX!=null && self.state==='RSI_DASH' && self.facing===-dir && self.vx*dir<0 &&
        (self.x-climb.lastX)*dir<0;
      climb.lastX=self.x;
      if (moving && runway>=120) {
        reset();
        return self.canNotJumpTime>0 ? null : ['UP'];
      }
      // A prior directional tap may have expired. Release the first
      // walking input so the next press requests a real dash.
      if (self.state==='RSI_WALK' && previous.includes(key)) return [];
      return [key];
    }
    if (climb.shift) {
      if (!self.grounded || !idle(foe) || self.lineId!==foe.lineId || !self.superArmor ||
          tick-climb.start>19 || remaining<.17) return reset();
      const offset=(climb.origin-self.x)*dir;
      if (offset>=48 || gap<320) climb.returning=true;
      if (climb.returning && offset<5) return reset();
      return [side(climb.returning?dir:-dir)];
    }
    if (tick-climb.start>68 || !map.lines.includes(target) || gap<375 ||
        self.grounded && self.lineId!==base.lineId && self.lineId!==floor.lineId ||
        !/^RSI_(WALK|WAIT|DASH|DASH_JUMP|JUMP_UP|JUMP_READY|JUMP_DOWN)$/.test(self.state)) return reset();
    const key=side(turn);
    // At a short overlap, clear the lip vertically before steering.
    // From farther down the slope build dash speed before takeoff.
    if (!self.grounded) return self.y>=target.start[1]||self.state==='RSI_DASH_JUMP'?[key]:[];
    if (self.state==='RSI_JUMP_READY' || previous.includes('UP')) return [];
    const gapToStep=(target[entry][0]-self.x)*turn;
    if (gapToStep<215) return ['UP'];
    if (self.state==='RSI_WALK' && previous.includes(key)) return [];
    if (self.state==='RSI_DASH' && gapToStep<=610) return [key,'UP'];
    return [key];
  }
  function keys(self,foe,map,tick,previous,held) {
    if (!foe.superArmor || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop>0 || self.inputLock>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || !map?.lines ||
        held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
    const remaining=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
    if (!(remaining>0)) return reset();
    const move=shelter(self,foe,map,tick,remaining,previous,held);
    if (move) {plan=watch=null;return move;}
    if (!plan && !held.length && !previous.includes('UP')) {
      // Let the armored knight pass under a high curved deck. Do not
      // drop into his rising blade while he is still directly below us.
      if (self.grounded && idle(self) && !self.canNotJumpTime && !foe.grounded &&
          remaining>=.65 && foe.vy>0 && self.mp-foe.mp>=75 && foe.skillId==null &&
          self.y-foe.y>=285 && Math.hypot(self.x-foe.x,self.z-foe.z)<85) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[2]-floor.end[2])>100 &&
            Math.abs(floor.start[1]-floor.end[1])<15) return ['UP'];
      }
      const walk=paceCenter(self,foe,map,tick,remaining,previous);
      if (walk) return walk;
    } else watch=null;
    if (self.downForce) {plan=null;return null;}
    if (!plan) {
      if (held.length || previous.includes('UP')) return null;
      plan=refuge(self,foe,map,remaining);
      if (!plan) return null;
      plan.last=plan.start=tick;
      if (!plan.pace) return ['UP'];
    } else if (tick!==plan.last+1 || tick-plan.start>320) return reset();
    plan.last=tick;
    const {floor,top}=plan;
    if (!map.lines.includes(floor) || top && !map.lines.includes(top)) return reset();
    if (!plan.pace) {
      if (!self.grounded) {
        if (tick-plan.start>55 || !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)) return reset();
        // A vertical takeoff clears the edge before the first air dash.
        if (!plan.dir || self.y<top.start[1] || (self.x-floor[plan.dir>0?'end':'start'][0])*plan.dir>=80) return [];
        return [side(plan.dir)];
      }
      if (self.lineId!==top.lineId || plan.dir) return reset();
      if (self.state==='RSI_JUMP_LANDING') return [];
      plan.pace=true;
      plan.dir=self.x<(top.start[0]+top.end[0])/2?1:-1;
    }
    if (self.lineId!==(top??floor).lineId || !self.grounded || (!idle(self) && self.state!=='RSI_WALK') ||
        foe.skillId!=null || (!top && (!idle(foe) || !self.superArmor)) ||
        top && Math.abs(self.x-foe.x)<360 && self.y-foe.y<230) return reset();
    plan.origin??=self.x;
    const distance=(self.x-plan.origin)*plan.dir;
    const reach=top || foe.y>self.y+180 ? 135 : 65;
    // Reserve the last part of Iron Body for a neutral reversal, with
    // more time needed to disengage on the same floor than high above it.
    if (distance>=reach || remaining<(top ? .53 : .75)) plan.back=true;
    if (plan.back && distance<5) {
      if (remaining<(top ? .72 : 1.15)) return reset();
      plan.back=false;
    }
    return [side(plan.back?-plan.dir:plan.dir)];
  }
  return {keys,reset};
}
