import {raisedExit,retreatArc} from './sparring-armor-standoff.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const direction=sign=>sign>0?'RIGHT':'LEFT';
const edge=(floor,sign)=>sign>0?floor.end:floor.start;
const distance=(self,p)=>Math.hypot(self.x-p[0],self.z-p[2]);
const mobile=new Set(['RSI_WAIT','RSI_WALK','RSI_DASH']);

// Spend the remaining rise protection on the dash startup. On a curved
// ramp the pursuer can be several linked segments away in depth.
function route(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !(self.forceInvincible>=.2) || foe.skillId!=null ||
      !foe.buffs?.some(b=>b.templateId===18 && b.finalizers?.some(f=>f.kind==='time' && f.remaining>=2.5)))
    return null;
  const toward=Math.sign(foe.x-self.x), gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  if (!toward || gap>440) return null;
  const from=map.lines.find(l=>l.lineId===self.lineId);
  // A knight waiting two levels below cannot guard the upper exit.
  if (foe.grounded && self.y-foe.y>=400 && Math.abs(self.z-foe.z)<35 &&
      (foe.state==='RSI_WAIT'||foe.state==='ESSI_SWORD_WAIT')) {
    const exit=raisedExit(map,from,toward);
    const room=exit && distance(self,edge(from,toward));
    if (room>=300 && room<=600 && distance(self,edge(from,-toward))<=110)
      return {sign:toward,from,exit,lines:new Set([from])};
    return null;
  }
  const chase=foe.grounded ? foe.state==='RSI_DASH' :
    foe.state==='RSI_DASH_JUMP' && foe.vy>0;
  if (!chase || foe.vx*toward> -850 || Math.abs(foe.y-self.y)>200) return null;
  const pursuit=map.lines.find(l=>l.lineId===(foe.grounded?foe.lineId:foe.lastTouchLineId));
  if (!retreatArc(map,self,toward)?.lines.has(pursuit)) return null;
  const sign=-toward, path=retreatArc(map,self,sign);
  if (!path || path.reach<1300 || path.reach>2050) return null;
  const crest=[...path.lines].at(-1);
  if (edge(crest,sign)[1]-self.y<90) return null;
  // The shorter shelf works only with a later launch and a brake on top.
  const exit=raisedExit(map,crest,sign,400);
  if (exit) return {sign,from:crest,exit,lines:path.lines,uphill:true};
  return null;
}

// If an armored GM waits one level below RF's stand-up, use the
// protected dash to cross her lane and land on the overlapping shelf.
// At sparring speed the last supported step of the jump is about 565
// units from takeoff. Check both the shelf and a safe floor underneath.
function overlapExit(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !(self.forceInvincible>=.2) || !foe.grounded ||
      foe.skillId!=null || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) ||
      Math.abs(self.z-foe.z)>25 || self.y-foe.y<225 || self.y-foe.y>255) return null;
  const sign=Math.sign(foe.x-self.x), gap=Math.abs(self.x-foe.x);
  if (gap<100 || gap>255 || self.facing!==sign) return null;
  const from=map.lines.find(l=>l.lineId===self.lineId);
  const at=(dx,dy)=>surfaceBelow(map,self.x+dx*sign,self.y+dy,self.z,25);
  const exit=at(565,350), lower=at(0,0);
  if (!normalFloor(from) || !normalFloor(exit) || !normalFloor(lower) ||
      lower.lineId!==foe.lineId || at(gap,0)!==lower ||
      distance(self,edge(from,-sign))>95 || exit.start[1]-self.y<230 || exit.start[1]-self.y>250 ||
      Math.abs(exit.start[1]-exit.end[1])>5 || distance(self,edge(exit,sign))<1200 ||
      [0,250,565].some(d=>at(d,30)!==from) || [630,850,1100].some(d=>at(d,350)!==exit)) return null;
  return {sign,from,exit,lines:new Set([from]),overlap:true};
}

export function createRfWakeupClimb() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous) {
    if (!map?.lines || !['LK','GM'].includes(foe.professionId) || !foe.superArmor || self.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.hp<=0 || foe.hp<=0) return reset();
    if (!run) {
      if (!self.grounded || self.canNotJumpTime>0 || previous.includes('UP')) return null;
      const plan=foe.professionId==='GM' ? overlapExit(self,foe,map) : route(self,foe,map);
      if (!plan || previous.includes(direction(plan.sign))) return null;
      run={...plan,map,start:tick,last:tick-1};
    }
    if (map!==run.map || tick!==run.last+1) return reset();
    run.last=tick;
    const {sign,from,exit,uphill}=run, key=direction(sign);
    if (run.onTop) return keepMoving(run,self,foe,tick,previous,reset);
    if (tick-run.start>145) return reset();
    if (!self.grounded) {
      if (self.state!=='RSI_DASH_JUMP' || self.vx*sign<=0 || run.launch==null ||
          tick-run.launch>48) return reset();
      return [key];
    }
    if (!mobile.has(self.state)) return reset();
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (run.overlap && (floor===exit || run.launch!=null)) return reset();
    if (floor===exit) {
      if (uphill || distance(self,edge(exit,-sign))>=500 || distance(self,edge(exit,sign))<300) {
        run.onTop=true;
        run.wait=0;
        return null;
      }
      return [key];
    }
    if (!run.lines.has(floor) || run.finish || foe.skillId!=null && foe.skillId!==21204) return reset();
    if (tick===run.start+1) return [];
    // The landing sample still carries the faster dash-jump velocity.
    if (uphill && run.launch!=null && self.state==='RSI_DASH' && self.vx*sign>830) return [key];
    if (self.state!=='RSI_DASH' || self.vx*sign<750 || self.vx*sign>830 ||
        self.canNotJumpTime>0 || previous.includes('UP')) return tick-run.start<6 ? [key] : reset();
    if ((uphill || run.overlap) && run.launch==null) {
      run.launch=tick;
      return [key,'UP'];
    }
    // The early jump over Armor Break passes below the upper shelf.
    // Require a continuous lower floor before leaving the crest.
    if (uphill && foe.skillId===21204 && (self.x-foe.x)*sign>0) {
      const room=retreatArc(map,self,sign)?.reach;
      const lower=clearDropDeck(map,from,sign,520);
      if (room>=610 && room<=710 && lower && self.y-lower.start[1]<=265) {
        run.launch=tick;
        run.finish=true;
        return [key,'UP'];
      }
    }
    if (floor!==from) return [key];
    const room=distance(self,edge(from,sign)), launch=uphill?355:220;
    if (room<launch-25) return reset();
    if (room<=launch && raisedExit(map,from,sign,uphill?400:700)===exit) {
      run.launch=tick;
      run.finish=true;
      return [key,'UP'];
    }
    return [key];
  }
  return {keys,reset};
}

// Hand control back to normal spacing on the new floor. If that would
// leave RF standing still above the pursuer, make a low dash hop on a
// broad deck. On a short shelf use a few steps toward the middle.
function keepMoving(run,self,foe,tick,previous,reset) {
  const {exit}=run;
  if (foe.skillId!=null || (self.grounded?self.lineId:self.lastTouchLineId)!==exit.lineId ||
      Math.abs(exit.start[2]-exit.end[2])>25) return reset();
  if (!run.move) {
    if (!self.grounded || self.state!=='RSI_WAIT' || self.y-foe.y<370 || self.canNotJumpTime>0 ||
        Math.abs(self.vx)>1 || previous.length) {
      run.wait=0;
      return null;
    }
    if (++run.wait<7) return null;
    run.wait=0;
    const away=Math.sign(self.x-foe.x) || run.sign;
    const room=distance(self,edge(exit,away));
    const short=room<660 || Math.abs(self.x-foe.x)>1100;
    const sign=short ? (self.x<(exit.start[0]+exit.end[0])/2?1:-1) : away;
    if (distance(self,edge(exit,sign))<175) return null;
    run.move={sign,short,start:tick};
  }
  const {move}=run,key=direction(move.sign),age=tick-move.start;
  if (age>38 || exit.start[1]-foe.y<230 || distance(self,edge(exit,move.sign))<110) return reset();
  if (move.short) {
    if (age<7 && (self.state==='RSI_WAIT'||self.state==='RSI_WALK')) return [key];
    run.move=null;
    return [];
  }
  // The previous landing tap may already have supplied the first press.
  if (age===1 && self.state!=='RSI_DASH') return [];
  if (self.grounded) {
    if (move.finish && self.state==='RSI_DASH_JUMP_POWER_LANDING' && !previous.includes(key)) {
      run.move=null;
      return [key];
    }
    if (!mobile.has(self.state)) return reset();
    if (move.air) {run.move=null;return [key];}
    if (self.state==='RSI_DASH' && self.vx*move.sign>=750 && !(self.canNotJumpTime>0)) return [key,'UP'];
    return [key];
  }
  if (self.state!=='RSI_DASH_JUMP' || self.vx*move.sign<=0) return reset();
  move.air=true;
  if (!move.dive && self.vy>0 && self.y-exit.start[1]>65) {
    move.dive=true;
    return [key,'DOWN'];
  }
  if (move.dive && self.downForce && self.vy<0 && !move.rebound) {
    move.rebound=true;
    return [key,'UP'];
  }
  if (move.rebound && self.vy>0 && self.y-exit.start[1]>65 && !move.finish) {
    move.finish=true;
    return [key,'DOWN'];
  }
  // Release before touchdown so the fresh direction cancels the last landing.
  if (move.finish) return [];
  return [key];
}
