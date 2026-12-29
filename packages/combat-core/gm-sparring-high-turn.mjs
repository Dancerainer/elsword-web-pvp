import {normalFloor,joinedFloor} from './sparring-lane-navigation.mjs';
import {retreatArc,knightArmorRemaining} from './sparring-armor-standoff.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const endpoint=(line,dir)=>dir>0?line.end:line.start;
const horizontal=(x,z,p)=>Math.hypot(p[0]-x,p[2]-z);
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<6;

// A bend can hide a second escape above the uphill run. Find the
// shared edge where a low side platform meets a higher return lane.
function findHighTurn(self,foe,map,dir,close) {
  const here=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(here)) return null;
  if (close) {
    if (!flat(here) || !self.superArmor || self.facing!==dir || foe.facing!==-dir ||
        Math.abs(self.y-foe.y)>8) return null;
  } else if (joinedFloor(map,here,-dir)?.lineId!==foe.lineId ||
      endpoint(here,dir)[1]-self.y<70) return null;
  const arc=retreatArc(map,self,dir,.5);
  if (close && !arc?.lines.has(map.lines.find(line=>line.lineId===foe.lineId))) return null;
  if (!arc) return null;
  let reach=0;
  for (const line of arc.lines) {
    const edge=endpoint(line,dir);
    reach+=line===here?horizontal(self.x,self.z,edge):Math.hypot(line.end[0]-line.start[0],line.end[2]-line.start[2]);
    if (reach>1550) break;
    if ((!close && reach<1150) || !flat(line)) continue;
    if (close && ((edge[0]-self.x)*dir<350 || (edge[0]-self.x)*dir>390 ||
        Math.abs(self.y-edge[1])>8)) continue;
    const mid=map.lines.find(l=>flat(l) && horizontal(edge[0],edge[2],endpoint(l,-dir))<5 &&
      Math.abs(l.start[1]-edge[1]-240)<10);
    if (!mid || mid.end[0]-mid.start[0]<410 || Math.abs(mid.start[2]-mid.end[2])>30) continue;
    const high=map.lines.find(l=>flat(l) && horizontal(edge[0],edge[2],endpoint(l,dir))<5 &&
      Math.abs(l.start[1]-mid.start[1]-240)<10);
    if (!high) continue;
    const top=new Set();
    let width=0;
    for (let l=high;flat(l)&&!top.has(l.lineId);l=joinedFloor(map,l,-dir)) {
      top.add(l.lineId);
      width+=l.end[0]-l.start[0];
    }
    if (width>=430) return {dir,edge,mid,top,close,base:new Set([...arc.lines].map(l=>l.lineId)),stage:'run'};
  }
  return null;
}

export function createGmHighTurn() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,tick,prev,wanted) {
    if (foe.professionId!=='LK' || !foe.superArmor || !map?.lines || self.skillId!=null ||
        self.hp<=0 || foe.hp<=0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.downForce ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_'))
      return reset();
    if (!route) {
      if (wanted.length || prev.length || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || !self.grounded ||
          !foe.grounded || foe.state!=='RSI_WAIT' || knightArmorRemaining(foe)<2 ||
          Math.abs(self.vx)>2 || Math.abs(foe.vx)>2) return null;
      const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
      // With armor of her own, GM can clear a waiting knight at the
      // crest and take the side platform without a preceding uphill run.
      const close=gap>=85 && gap<=145;
      const dir=Math.sign(self.x-foe.x)*(close?-1:1);
      if (!dir || foe.facing!==-dir || Math.abs(self.y-foe.y)>45 ||
          !close && (gap<500 || gap>780 || knightArmorRemaining(foe)<4)) return null;
      route=findHighTurn(self,foe,map,dir,close);
      if (!route) return null;
      route.start=tick;
      route.last=tick-1;
    }
    const {dir,stage,mid,edge,top}=route,age=tick-route.start,out=key(dir),back=key(-dir);
    if (tick!==route.last+1 || !map.lines.includes(mid) || age>415 || foe.skillId!=null) return reset();
    route.last=tick;
    if (stage==='run') {
      // The first left/right tap can still slide onto the previous
      // segment. Require the uphill run again after the dash jump.
      if (age>85 || (age>3 && self.grounded && !route.base.has(self.lineId))) return reset();
      if (age===1) return [];
      if (age===3) {
        if (route.close) route.stage='climb';
        return self.state==='RSI_DASH'?[out,'UP']:reset();
      }
      if (self.grounded && self.state==='RSI_DASH' && (edge[0]-self.x)*dir<=370) {
        if ((edge[0]-self.x)*dir<340 || Math.abs(self.y-edge[1])>8) return reset();
        route.stage='climb';
        return [out,'UP'];
      }
      return [out];
    }
    if (stage==='climb') {
      if (age>125) return reset();
      if (!self.grounded) return self.state==='RSI_DASH_JUMP'?[out]:reset();
      if (self.lineId!==mid.lineId) return reset();
      if (self.state==='RSI_DASH') return [];
      if (self.state!=='RSI_DASH_END') return reset();
      if (self.vx*dir>(route.close?780:750)) return [];
      route.stage='turn';
      route.ready=0;
      return ['UP'];
    }
    if (stage==='turn') {
      if (age>160) return reset();
      if (!self.grounded) return [back];
      if (self.lineId===mid.lineId && self.state==='RSI_JUMP_READY') return ++route.ready>=4?[back]:[];
      if (!top.has(self.lineId)) return reset();
      route.stage='high';
      route.aim=-dir;
      route.landed=tick;
    }
    if ((self.grounded && !top.has(self.lineId)) || (foe.y>mid.start[1]+150 && Math.abs(foe.x-self.x)<250))
      return reset();
    // Feint inside the upper run, leaving a full landing step on both sides.
    const fromLip=(edge[0]-self.x)*dir;
    if ((fromLip>310 && route.aim===-dir) || (fromLip<100 && route.aim===dir)) {
      route.aim*=-1;
      return [];
    }
    const aim=key(route.aim);
    if (self.state==='RSI_WALK' && Math.abs(self.vx)>200 && (route.close ? tick-route.landed>=10 : fromLip>=140) &&
        self.canNotJumpTime<=0 && !prev.includes('UP')) return [aim,'UP'];
    return [aim];
  }
  return {keys,reset};
}

// A ground charge can slide underneath a rising dash jump on a ramp.
// Cover the approach with a screen stop if a break is still affordable.
export function gmCanCoverUphillDash(self,foe,map) {
  if (self.skillId!=null || !self.grounded || self.hp>=self.hpMax*.25 ||
      foe.professionId!=='LK' || foe.state!=='RSI_DASH' || !foe.grounded ||
      foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
      foe.facing!==-self.facing || foe.vx*self.facing>=-650 ||
      foe.mp>=foe.manaBreak?.minimumCharge || !map?.lines) return false;
  const gap=(foe.x-self.x)*self.facing, height=self.y-foe.y;
  if (gap<=320 || gap>=440 || height<=20 || height>=65 || Math.abs(self.z-foe.z)>=70) return false;
  const lane=retreatArc(map,foe,foe.facing);
  return !!lane?.lines.has(map.lines.find(line=>line.lineId===self.lineId));
}
