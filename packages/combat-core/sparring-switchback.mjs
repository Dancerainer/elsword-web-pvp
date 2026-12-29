import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {raisedExit} from './sparring-armor-standoff.mjs';

const key = d=>d>0?'RIGHT':'LEFT';
const edge = (floor,d)=>d>0?floor.end:floor.start;
const span = ([x,,z],b)=>Math.hypot(x-b[0],z-b[2]);
const width = f=>span(f.start,f.end);
const gap = (actor,point)=>Math.hypot(actor.x-point[0],actor.z-point[2]);
const idle = a=>a.grounded && (a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT');
const jump = a=>!a.grounded && (a.state==='RSI_JUMP_UP'||a.state==='RSI_JUMP_DOWN');
const flat = f=>normalFloor(f) && Math.abs(f.start[1]-f.end[1])<8;
const floorOf = (map,a)=>map.lines.find(l=>l.lineId===a.lineId);
const moving = (a,d)=>a.vx*d>0 || (!a.vx && a.facing===d);

// The turns share a vertical seam. Check both coordinates for takeoff
// and landing, so two unrelated lanes never form an apparent staircase.
function steps(map,deck,out) {
  if (!flat(deck) || width(deck)<310 || width(deck)>415) return null;
  const middle=raisedExit(map,deck,-out,315);
  if (!middle || width(middle)>455) return null;
  const upper=raisedExit(map,middle,out,640);
  if (!upper) return null;
  return {deck,middle,upper,out,lip:edge(deck,-out)};
}

function downhill(map,self,foe) {
  const d=self.facing;
  if (self.superArmor || foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.vy>=0 ||
      foe.y-self.y<160 || foe.y-self.y>300 || foe.vx*d<250 || foe.lastTouchLineId!==self.lineId ||
      (self.x-foe.x)*d<=0 || Math.hypot(self.x-foe.x,self.z-foe.z)>145) return null;
  const slope=floorOf(map,self);
  if (!normalFloor(slope) || edge(slope,-d)[1]-edge(slope,d)[1]<65 ||
      gap(self,edge(slope,d))>170) return null;
  const runway=joinedFloor(map,slope,d);
  if (!flat(runway) || width(runway)<550 || width(runway)>920) return null;
  const rise=joinedFloor(map,runway,d);
  if (!normalFloor(rise) || edge(rise,d)[1]-edge(rise,-d)[1]<50) return null;
  // The final rebound must carry the runner to a ledge above the ramp.
  const low=edge(runway,d);
  const deck=map.lines.find(f=>flat(f) && span(edge(f,-d),low)<5 &&
    f.start[1]-low[1]>=300 && f.start[1]-low[1]<=360 && span(edge(f,d),edge(rise,d))<12);
  return steps(map,deck,d);
}

function corner(map,self,foe) {
  const d=self.facing;
  if (!self.superArmor || !idle(foe) || foe.lineId!==self.lineId || foe.facing!==d ||
      (foe.x-self.x)*d<=0) return null;
  const separation=Math.hypot(self.x-foe.x,self.z-foe.z);
  if (separation<200 || separation>310) return null;
  const deck=floorOf(map,self);
  if (!flat(deck) || gap(self,edge(deck,-d))>60) return null;
  return steps(map,deck,-d);
}

// Bounce along the runway, then leave the last arc uncut. Release the
// direction before the lip so the landing skid stays on the first step.
function approach(r,a,age) {
  const forward=key(r.out);
  if (age===0 || age===2) return [forward];
  if (age===1) return [];
  if (age>85) return null;
  if (a.state==='RSI_DASH' && a.facing===r.out) return [forward,'UP'];
  if (a.state==='RSI_DASH_JUMP' && !a.grounded) {
    if (a.downForce) return [forward,'UP'];
    const distance=gap(a,r.lip);
    if (distance<=115) r.coast=true;
    if (r.coast) return [];
    if (distance>300 && a.vy>0 && a.vy<2200) return [forward,'DOWN'];
    return [forward];
  }
  if (!a.grounded || a.lineId!==r.deck.lineId) return null;
  if (Math.abs(a.vx)>1) return [];
  r.stage='inward';
  return [key(-r.out)];
}

function climb(r,a) {
  const back=key(-r.out),forward=key(r.out);
  if (r.stage==='inward') {
    if (a.grounded && a.lineId===r.deck.lineId && (idle(a)||a.state==='RSI_WALK'))
      return a.state==='RSI_WALK' && gap(a,r.lip)<=192 ? [back,'UP'] : [back];
    if (jump(a)) {
      if (r.run && (a.x-r.lip[0])*r.out<0 && gap(a,r.lip)>=135) return [];
      return [back];
    }
    if (!a.grounded || a.lineId!==r.middle.lineId) return null;
    r.stage=r.run?'pace':'outward';
  }
  if (r.stage==='outward') {
    if (a.grounded && a.lineId===r.middle.lineId) return idle(a)?['UP']:[];
    if (jump(a)) return [forward];
    if (!a.grounded || a.lineId!==r.upper.lineId) return null;
    r.stage='feint';
  }
  if (r.stage==='pace') {
    if (!a.grounded || a.lineId!==r.middle.lineId) return null;
    if (a.state==='RSI_JUMP_LANDING') return [];
    // Leave room for a turn even if a step becomes a dash.
    const along=gap(a,r.lip)/width(r.middle);
    return [along>.66 || (along>=.265 && moving(a,r.out)) ? forward : back];
  }
  if (a.grounded && a.lineId===r.upper.lineId) return idle(a)?['UP']:[];
  if (!jump(a)) return null;
  const along=gap(a,edge(r.upper,-r.out));
  if (a.vy>0 && along<280) return [forward];
  if (a.vy<0 && along>201) return [back];
  return [];
}

export function createSwitchbackExit() {
  let route,waiting;
  function reset(){route=waiting=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if ((!route && !idle(self)) || !map?.lines || !foe.superArmor || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_') ||
        held.some(k=>!['LEFT','RIGHT','DOWN','UP'].includes(k))) return reset();
    const clock=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining??0;
    if (!route) {
      if (clock<=3.5 || held.length || previous.includes('UP') ||
          self.canNotJumpTime>0 || Math.abs(self.vx)>1) return reset();
      const run=self.professionId==='RF';
      const path=run?downhill(map,self,foe):self.professionId==='LK'?corner(map,self,foe):null;
      if (!path) return reset();
      if (!run) {
        if (!waiting || waiting.last!==tick-1 || waiting.map!==map || waiting.deck!==path.deck || waiting.out!==path.out)
          waiting={...path,map,start:tick};
        waiting.last=tick;
        if (tick-waiting.start<5) return null;
      }
      waiting=null;
      route={...path,map,run,stage:run?'approach':'inward',start:tick,last:tick-1};
    }
    const r=route,age=tick-r.start;
    if (r.map!==map || tick!==r.last+1 || age>475 || clock<=(r.run ? .4 : 1.2) ||
        !map.lines.includes(r.deck) || !map.lines.includes(r.middle) || !map.lines.includes(r.upper) ||
        ((r.stage==='pace'||r.stage==='feint') && self.y-foe.y<170)) return reset();
    r.last=tick;
    return (r.stage==='approach'?approach(r,self,age):climb(r,self)) ?? reset();
  }
  return {keys,reset};
}
