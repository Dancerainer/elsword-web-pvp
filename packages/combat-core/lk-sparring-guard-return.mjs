import {clearRunway,pairedHopKeys} from './sparring-armor-standoff.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const move = sign => sign>0?'RIGHT':'LEFT';
const idle = new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const grounded = new Set([...idle,'RSI_WALK','RSI_DASH']);
const air = new Set(['RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_DOWN']);
const loop = 'ESI_A_SGM_DRASTIC_CHARGE_LOOP';

// Roll can put GM far behind, but an immediate reversal runs straight
// into a funded Sonic Blade. Look for a safe overlap at the far end of
// this deck. Use the actual lip to decide when to stop the low hops.
function retreatShelf(self,foe,map) {
  const sign=self.facing;
  if (foe.state!=='ESI_A_SGM_DRASTIC_CHARGE_END' || !foe.grounded || foe.mp<100 ||
      foe.lineId!==self.lineId || foe.facing!==-sign || (self.x-foe.x)*sign<560 ||
      self.state!=='RSI_DASH' || self.vx*sign<600) return null;
  const lane=retreatLane(map,self,sign);
  if (!lane || Math.abs(lane.origin.end[1]-lane.origin.start[1])>8) return null;
  const lip=self.x+sign*lane.local;
  const above=x=>surfaceBelow(map,x,self.y+360,self.z,30);
  const shelf=above(lip);
  if (!normalFloor(shelf) || shelf.start[1]-self.y<200 || shelf.start[1]-self.y>290 ||
      Math.abs(shelf.end[1]-shelf.start[1])>8 || above(lip-sign*340)!==shelf) return null;
  const entry=(sign>0?shelf.start:shelf.end)[0], distance=(entry-self.x)*sign;
  if (distance<280 || distance>1100 || above(entry+sign*470)!==shelf) return null;
  return {floor:lane.origin,shelf,entry,sign};
}

// A successful guard cancel only protects the roll itself. Look for a
// safe crossing before the follow-up traps LK at the end of a short deck.
export function createLkGuardReturn() {
  let run, recovery;
  function reset() { run=null; recovery=null; return null; }
  function keys(self,foe,map,age,previous,cast) {
    if (!(age>0 && age<=(run?.shelf?155:120))) return reset();
    // Only arm on actual Roll recovery following the guard cancel.
    // A fresh roll input alone can be rejected by the skill gate.
    if (self.state==='ESSI_SI_A_ES_ROLLING_END' && self.skillId===21217) {
      recovery=age;
      return null;
    }
    if (recovery==null || (!run && age-recovery>10) || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.state.startsWith('RSI_DAMAGE_') ||
        foe.hitStop>0 || foe.worldStop>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.superArmor ||
        self.invincible || self.forceInvincible>0 || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        foe.invincible || foe.forceInvincible>0 || Math.abs(self.z-foe.z)>30) return reset();
    const gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
    if (run) {
      const {sign,start}=run;
      const elapsed=age-start;
      if (age!==run.last+1) return reset();
      run.last=age;
      if (run.shelf) {
        if (self.canNotJumpTime>0 || !map?.lines?.includes(run.shelf) ||
            (self.x-foe.x)*sign<=0 || elapsed>95) return reset();
        if (run.top && self.grounded) {
          // Hold the reverse through Dash End. Repeated taps here
          // re-arm the original dash and carry LK into the far wall.
          if (self.lineId!==run.top.lineId) return reset();
          if (self.facing===sign && ['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(self.state))
            return [move(-sign)];
          if (self.facing===-sign && self.state==='RSI_WALK' && previous.includes(move(-sign))) return [];
          reset();
          return idle.has(self.state) && self.facing===-sign ? [move(-sign)] : null;
        }
        if (self.grounded) {
          // If GM follows along the lower deck, take one more step up.
          if (self.state!=='RSI_DASH' || self.lineId!==run.shelf.lineId ||
              !foe.grounded || foe.lineId!==run.floor.lineId || foe.state!=='RSI_DASH' ||
              foe.facing!==sign || foe.mp<100 || previous.includes('UP')) return reset();
          const above=dx=>surfaceBelow(map,self.x+sign*dx,self.y+360,self.z,30);
          const top=above(400);
          if (!normalFloor(top) || above(320)!==top || above(550)!==top ||
              Math.abs(top.end[1]-top.start[1])>8 || top.start[1]-self.y<220 ||
              top.start[1]-self.y>315) return reset();
          run.top=top;
          return [move(sign),'UP'];
        }
        if (self.state!=='RSI_DASH_JUMP' || self.vx*sign<=0 ||
            self.lastTouchLineId==null || ![run.floor.lineId,run.shelf.lineId,run.top?.lineId].includes(self.lastTouchLineId)) return reset();
        if (run.top) return [move(sign)];
        if (self.downForce && previous.includes('DOWN')) return [move(sign),'UP'];
        if ((run.entry-self.x)*sign>220 && self.vy>0 && self.y-run.floor.start[1]>=65 &&
            !previous.includes('DOWN')) return [move(sign),'DOWN'];
        return [move(sign)];
      }
      if (run.vault) {
        if (elapsed>20 || self.grounded || !air.has(self.state) || foe.state!==loop ||
            !foe.grounded || foe.facing!==sign || (foe.x-self.x)*sign>=50) return reset();
        // A reversal at takeoff drops into the charge. Turn after clearing its height.
        return self.vy>2100?[]:[move(-sign)];
      }
      if (elapsed>46 || foe.skillId!=null || foe.superArmor || !run.lane.has(self.lineId??self.lastTouchLineId) ||
          !run.lane.has(foe.lineId??foe.lastTouchLineId) || (self.x-foe.x)*sign<=0) return reset();
      if (elapsed<=4) {
        if (!self.grounded || self.canNotJumpTime>0 || !grounded.has(self.state)) return reset();
        if (elapsed===1) return [];
        if (elapsed===4) return self.state==='RSI_DASH' && !previous.includes('UP')?[move(sign),'UP']:reset();
        return [move(sign)];
      }
      if (self.grounded || !air.has(self.state)) return reset();
      if (self.state==='RSI_DASH_JUMP' && self.vy>920) return [move(sign)];
      // Leave the turn to ordinary air steering. Cut the pursuer's jump
      // with Z before its rising slash reaches LK on the way down.
      if (self.state==='RSI_JUMP_DOWN' && self.facing===-sign && foe.state==='RSI_JUMP_UP' &&
          foe.vy>1250 && foe.facing===sign && gap>=180 && gap<=340 && height<0 && height>=-315 &&
          !(self.canNotAttackTime>0) && !previous.includes('Z')) {
        reset();
        return [move(-sign),'Z'];
      }
      return null;
    }
    if (!self.grounded || !map?.lines || self.lineId==null || !map.lines.some(l=>l.lineId===self.lineId) || self.canNotJumpTime>0) return null;
    const dir=self.facing;
    if (foe.professionId==='GM' && foe.superArmor) {
      if (!previous.includes('UP')) {
        const route=retreatShelf(self,foe,map);
        if (route) {
          run={...route,start:age,last:age};
          return [move(dir),'UP'];
        }
      }
      // A late counter covers the descent. An early one lets a dash jump
      // cross LK while the guard is facing the wrong way.
      if (idle.has(self.state) && !foe.grounded && foe.lastTouchLineId===self.lineId &&
          foe.skillId==null && air.has(foe.state) && gap<=90 && height>=290 && height<=420 &&
          foe.vy<=100 && foe.vy>=-1150 && !self.canNotAttackTime) {
        const counter=cast(self,'counter');
        if (counter) return foe.vy<=-800 ? counter : [];
      }
      if (self.state!=='RSI_DASH' || foe.state!==loop || !foe.grounded || foe.facing!==dir ||
          foe.vx*dir<700 || height<0 || height>95 || (self.x-foe.x)*dir<190 || gap>285 ||
          previous.includes('UP')) return null;
      const away=retreatLane(map,self,dir),across=retreatLane(map,self,-dir);
      if (!away || away.local<170 || away.reach>600 || !across ||
          ![...across.lines].some(l=>l.lineId===foe.lineId) ||
          across.reach<500 || surfaceBelow(map,self.x+100*dir,self.y+370,self.z,30)!==away.origin) return null;
      run={sign:dir,start:age,last:age,vault:true};
      return [move(dir),'UP'];
    }
    // With little MP, crossing the crest on foot exposes LK to X Crash.
    // Draw the pursuit over a connected downhill ramp instead.
    if (foe.professionId!=='RF' || self.mp>=50 || !idle.has(self.state) || !foe.grounded ||
        foe.state!=='RSI_DASH' || foe.skillId!=null || foe.superArmor || foe.mp<80 ||
        foe.lineId!==self.lineId || foe.facing!==-dir || (foe.x-self.x)*dir<580 || gap>800 ||
        Math.abs(height)>30 || previous.includes(move(-dir))) return null;
    const slope=retreatLane(map,self,-dir);
    const next=slope && [...slope.lines][1];
    if (!next || slope.local<40 || slope.local>220 || slope.reach<610 || (next.end[1]-next.start[1])*dir<75 ||
        surfaceBelow(map,self.x-320*dir,self.y+390,self.z,30)!==next) return null;
    run={sign:-dir,start:age,last:age,lane:new Set([...slope.lines].map(l=>l.lineId))};
    return [move(-dir)];
  }
  return {keys,reset};
}

// A paid guard can arm while the dash slash is still in the air.
// Look for an open run to two rising steps and a return deck above them.
function guardStairs(self,foe,map,tick) {
  const dir=-self.facing,gap=(self.x-foe.x)*dir;
  if (gap<95 || gap>220 || foe.lastTouchLineId!==self.lineId ||
      foe.y-self.y<250 || foe.y-self.y>390 || foe.vy>=0) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<8 && Math.abs(l.end[2]-l.start[2])<20;
  const at=(distance,height)=>surfaceBelow(map,self.x+dir*distance,self.y+height,self.z,25);
  if (!flat(floor) || ![350,700,950,1300,1650].every(d=>at(d,40)===floor) ||
      at(600,390)!==floor) return null;
  const step=at(1200,280),outer=at(1580,510),top=at(1150,760);
  if (![step,outer,top].every((l,i)=>flat(l) && Math.abs(l.start[1]-self.y-240*(i+1))<10) ||
      at(350,760)!==top || at(900,760)!==top) return null;
  const inside=dir>0?'start':'end',edge=outer[inside][0];
  if (Math.abs(edge-top[dir>0?'end':'start'][0])>20 ||
      Math.abs(outer.end[0]-outer.start[0])<350) return null;
  return {stairs:true,dir,map,start:tick,edge,outer,top};
}

// Strong Iron Body can be armed during a juggle. If the landing
// jab would trigger it above the ledge, dash back to the next deck.
export function createLkGuardClimb() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous,held) {
    if (foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        run && (tick!==run.last+1 || map!==run.map) || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.hitStop>0 || self.inputLock>0 || self.worldStop>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>30 || !map?.lines) return reset();
    // Finish a committed fast fall even if the guard expires this tick.
    if (run?.hop && self.downForce && !self.grounded && previous.includes('DOWN') &&
        self.state==='RSI_DASH_JUMP' && self.vy<0) {
      const rebound=pairedHopKeys(run.hop,self,tick-run.hop.start,previous);
      if (rebound) { run.last=tick; return rebound; }
    }
    if (!foe.buffs?.some(buff=>buff.templateId===238)) return reset();
    if (!run && self.grounded && self.state==='RSI_DASH_JUMP_LANDING' &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded && !self.superArmor &&
        previous.includes('DOWN') && !self.buffControls?.jumpBlock)
      run=guardStairs(self,foe,map,tick);
    if (run?.stairs) {
      run.last=tick;
      const {dir,edge,outer,top}=run,age=tick-run.start;
      if (age>280 || self.buffControls?.jumpBlock) return reset();
      // Step over the outer ledge before reversing. Follow the upper
      // deck across GM's pursuit instead of turning into the counter.
      if (self.y>=outer.start[1] && (self.x-edge)*dir>=165) run.turn=true;
      if (run.turn) {
        if ((foe.x-self.x)*dir>880 && self.y>=top.start[1] || self.y<outer.start[1]-35) return reset();
        return self.grounded?[move(-dir),'UP']:[move(-dir)];
      }
      if (age===1) return [];
      if (age>=3 && self.state==='RSI_DASH' && self.canNotJumpTime<=0) return [move(dir),'UP'];
      return [move(dir)];
    }
    if (!run) {
      if (self.superArmor || foe.grounded) return null;
      const dir=-self.facing,gap=(self.x-foe.x)*dir;
      const rising=self.state==='RSI_JUMP_UP' && !self.grounded && self.vy>700 &&
        held.includes('X') && foe.state==='RSI_DAMAGE_AIR_UP' && foe.y-self.y>=220 && gap>=120;
      const landed=self.grounded && self.state==='RSI_JUMP_COMBO_X' && previous.includes('DOWN') &&
        foe.state==='RSI_DAMAGE_AIR_DOWN' && foe.lastTouchLineId===self.lineId &&
        foe.y-self.y>=75 && foe.y-self.y<=220;
      if ((!rising && !landed) || gap<60 || gap>200) return null;
      const floor=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
      const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<8 && Math.abs(l.end[2]-l.start[2])<20;
      if (!flat(floor)) return null;
      // Before the aerial X, estimate the landing with body separation.
      // After the strike we can use the actual landing instead.
      const x=rising ? foe.x+dir*70 : self.x;
      if (rising && surfaceBelow(map,self.x,self.y+130,self.z,25)!==floor) return null;
      const room=((dir>0?floor.end:floor.start)[0]-x)*dir;
      const at=d=>surfaceBelow(map,x+dir*d,floor.start[1]+330,self.z,25);
      const top=at(350);
      if (room<135 || room>230 || !flat(top) || top.start[1]-floor.start[1]<205 ||
          top.start[1]-floor.start[1]>260 || ![200,300,425,525].every(d=>at(d)===top)) return null;
      const center=(top.start[0]+top.end[0])/2;
      if ((center-x)*dir<300 || (center-x)*dir>395) return null;
      run={map,start:tick,dir,floor,top,center,rising};
    }
    run.last=tick;
    const {dir,top,center,floor}=run;
    const away=move(dir),toward=move(-dir);
    if (run.rising) {
      if (tick-run.start>45) return reset();
      if (!self.grounded)
        return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ? [toward] : reset();
      run.rising=false;
      run.start=tick;
    }
    // Start the turn on landing, then wait out the jump lock in dash.
    if (!run.jump) {
      if (!self.grounded || self.lineId!==floor.lineId || tick-run.start>18) return reset();
      if (self.state==='RSI_DASH' && self.facing===dir && !(self.canNotJumpTime>0)) {
        run.jump=tick;
        return [away,'UP'];
      }
      return tick===run.start+1 ? [] : [away];
    }
    if (!run.landed) {
      if (tick-run.jump>45) return reset();
      if (!self.grounded) {
        if (self.state==='RSI_DASH_JUMP' && (self.x-center)*dir<95) return [away];
        return air.has(self.state) ? [toward] : reset();
      }
      if (self.lineId!==top.lineId) return reset();
      run.landed=true;
      run.vertical=true;
    }
    if ((self.grounded?self.lineId:self.lastTouchLineId)!==top.lineId || foe.y>top.start[1]-140 ||
        foe.skillId!=null) return reset();
    if (run.hop) {
      const input=pairedHopKeys(run.hop,self,tick-run.hop.start,previous);
      if (input) return input;
      run.hop=null;
      run.vertical=true;
    }
    if (!idle.has(self.state) || previous.length || self.canNotJumpTime>0 || Math.abs(self.vx)>1) return [];
    // A vertical hop lets the previous double tap expire. An immediate
    // second V can leave LK sliding off the far side of a short deck.
    if (run.vertical) { run.vertical=false; return ['UP']; }
    const side=self.x<center?1:-1;
    if (clearRunway(self,map,side,200)) {
      run.hop={dir:side,start:tick};
      return pairedHopKeys(run.hop,self,0,previous);
    }
    return reset();
  }
  return {keys,reset};
}
