import {retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// After stepping out of a Core guard, RF can meet a returning jump
// near its crest. A running takeoff closes the same gap sooner.
export function createRfGuardReply() {
  let start,run,cast,landing;
  function reset() { start=run=landing=null;cast=false;return null; }
  function arm(tick) { reset();start=tick; }
  function observe(self,events,tick) {
    if (run?.paid && tick!==run.last+1) run=null;
    if (landing) {
      if (tick>landing.until || events.some(e=>e.actorId!==self.id && e.type==='hit' && e.amount>0)) landing=null;
      else if (events.some(e=>e.actorId===self.id && e.type==='hit' && e.amount>0 && !e.guarded && !e.countered &&
          e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) landing.hit=true;
    }
    if (start==null) return;
    if (tick-start>85 || events.some(e=>e.type==='hit' && e.amount>0 && !e.guarded && !e.countered)) return reset();
    if (tick-start<=8 && events.some(e=>e.type==='skillStarted' && e.actorId===self.id && e.skillId===24217)) cast=true;
  }
  function keys(self,foe,map,tick,previous,exchange,drill) {
    const paid=exchange?.paid && !exchange.protected && !exchange.groundFire;
    if (run?.paid && (!paid || run.serial!==foe.stateSerial || run.map!==map)) run=null;
    const guard=cast && tick-start>=38 && tick-start<=85;
    const sword=guard && !exchange?.groundFire && !exchange?.protected &&
      (foe.professionId==='GM' || foe.professionId==='LK');
    if (!guard && !paid && !landing || self.hp<=0 || foe.hp<=0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.skillId!=null ||
        (!sword && foe.professionId!=='RF') || foe.skillId!=null || foe.invincible || foe.superArmor ||
        foe.forceInvincible>0 || foe.grounded || self.canNotAttackTime>0) return null;
    // A second dash delays the pickup until after the landing cancel.
    // Keep the standing jab available as the target falls into its range.
    if (landing?.hit && !guard && !paid && self.grounded && landing.map===map &&
        ['RSI_DASH_JUMP_LANDING','RSI_WAIT'].includes(self.state) &&
        self.lineId===landing.floor && foe.lastTouchLineId===self.lineId &&
        self.facing===landing.dir && Math.abs(self.z-foe.z)<35 &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy< -600 && Math.abs(foe.vx)<175 &&
        !previous.includes('Z')) {
      const gap=(foe.x-self.x)*self.facing,h=foe.y-self.y+foe.vy/12-15;
      // Project a falling Raven at the last possible jab contact.
      // Include five ticks of startup and half of RF's 4000 gravity.
      const remaining=(landing.until-tick+5)/60;
      if (gap>145 && gap<285 && h>=50 && foe.y-self.y+(foe.vy-2000*remaining)*remaining<=100) {
        if (h>100) return [];
        landing=null;
        return ['Z'];
      }
    }
    if (!guard && !paid) return null;
    // A descending blade can reach the deck before a second jump.
    // Turn first, then let the grounded Z travel into the landing.
    if (!sword && paid && foe.state==='RSI_JUMP_DOWN' && self.grounded && self.lineId!=null &&
        ['RSI_WAIT','RSI_WALK'].includes(self.state) && Math.abs(self.z-foe.z)<70 &&
        !previous.includes('Z') && !foe.downForce) {
      const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),height=foe.y-self.y;
      if (gap>65 && gap<270 && height>=120 && height<=240 && foe.vy<0 &&
          foe.vy> -975 && foe.facing===-dir && foe.vx*dir<=-250 &&
          [...(retreatArc(map,self,dir)?.lines??[])].some(l=>l.lineId===foe.lastTouchLineId)) {
        // A frozen drop stays above standing Z. If a full break reserve
        // remains, catch it with Mega Drill Break before the stop
        // expires. Otherwise leave the existing air catch in charge.
        if (foe.worldStop>0 || foe.hitStop>0) {
          if (!(foe.worldStop>=.45) || height<160 || gap>185 || Math.abs(self.z-foe.z)>35) return null;
          const key=drill?.();
          if (!key || previous.includes(key)) return null;
          return self.facing===dir ? [key] : [dir>0?'RIGHT':'LEFT'];
        }
        return self.facing===dir ? ['Z'] : [dir>0?'RIGHT':'LEFT'];
      }
    }
    // A short rebound can still meet an opening dash Z. Keep tracking
    // this one transition only while the two jumps are still closing.
    const swinging=run?.rebound && sword && foe.state==='RSI_DASH_JUMP_COMBO_Z';
    if ((!swinging && foe.state!=='RSI_DASH_JUMP') || Math.abs(self.z-foe.z)>30 ||
        !guard && (exchange.cautious || self.buffControls?.dashBlock)) return null;
    const sign=self.facing, key=sign>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*sign, height=foe.y-self.y;
    if (gap<=0 || foe.facing!==-sign || foe.vx*sign>(swinging?0:-1100)) return null;
    // A simultaneous dive ends the chase only after RF buffers the landing.
    if (foe.downForce && !(run?.rebound && tick===run.start+3 && self.downForce && previous.includes('DOWN'))) return null;
    if (run) {
      if (run.last+1!==tick || self.grounded || self.lastTouchLineId!==run.floor ||
          run.map!==map || ((!swinging || run.swinging) && run.serial!==foe.stateSerial) ||
          !['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return reset();
      run.last=tick;
      // Both dash jumps keep closing during the swing startup.
      let reach=sword?225+(self.vx-foe.vx)*sign*6/60:self.state==='RSI_DASH_JUMP'?320:290;
      if (run.rebound) {
        if (swinging) {
          run.serial=foe.stateSerial;
          run.swinging=true;
        }
        const age=tick-run.start;
        if (self.state!=='RSI_DASH_JUMP' || age>13 || self.canNotJumpTime>0 ||
            self.buffControls?.dashBlock || foe.worldStop>0 || foe.hitStop>0) return reset();
        // Force a low fall after one frame of ascent. Buffer Up on
        // the very next input so the landing never stalls the dash.
        if (age===2) return self.vy>0 && !previous.includes('DOWN') ? [key,'DOWN'] : reset();
        if (age===3) return self.downForce && previous.includes('DOWN') ? [key,'UP'] : reset();
        if (age<6) return [key];
        // Finish the buffered rebound first. A high slash from farther
        // away lands before dash Z can hold the target through pickup.
        // Give normal pursuit the chance to use a grounded counter.
        if (swinging && gap>530 && height>130) return reset();
        // An early swing slows the approach. Let the blade travel
        // another frame to keep both Z and its landing pickup in reach.
        reach=swinging && foe.vy<350 ? 420 : 460;
      }
      if (gap<reach && Math.abs(height)<120 && !previous.includes('Z')) {
        const pickup=(run.paid || sword) && {map,floor:run.floor,dir:sign,until:tick+44,sword,rebound:run.rebound};
        reset();
        landing=pickup;
        return [key,'Z'];
      }
      return [key];
    }
    // Sword dash jumps can bounce out of a fast fall into another
    // full rise. Take off on the rise while the closing speed still
    // allows RF to meet the blade above the deck, before turning away.
    if (sword) {
      // Match GM's fresh takeoff from a long runway with a shorter
      // first jump. A single rise here would meet her Z at blade height.
      const rebound=foe.professionId==='GM' && height>=-3 && height<35 && foe.vy>=2400 && gap>=780 && gap<=875;
      if (foe.worldStop>0 || foe.hitStop>0 || !self.grounded || self.state!=='RSI_DASH' || self.vx*sign<650 ||
          self.lineId==null || self.lineId!==foe.lastTouchLineId || self.canNotJumpTime>0 ||
          previous.includes('UP') || self.buffControls?.dashBlock ||
          (!rebound && height<35) || height>150 || foe.vy<1700 || gap>900 ||
          gap-(self.vx-foe.vx)*sign*.175<350) return null;
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!normalFloor(deck) || Math.abs(deck.end[1]-deck.start[1])>10 ||
          Math.abs(deck.end[2]-deck.start[2])>30 ||
          ((sign>0?deck.end:deck.start)[0]-self.x)*sign<gap ||
          // At eight frames the rising jump can reach a low shelf.
          // Keep the exit free of another deck at the projected crossing.
          surfaceBelow(map,self.x+sign*160,self.y+360,self.z,25)!==deck) return null;
      run={last:tick,floor:self.lineId,map,serial:foe.stateSerial,paid:false,rebound,start:tick};
      return [key,'UP'];
    }
    // From a paid wakeup only challenge with enough runway to reach
    // the crest. The shorter approach leaves us below their first Z.
    if (!guard && (self.state!=='RSI_DASH' || gap<650 || height>220)) return null;
    if (!self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
        !['RSI_WALK','RSI_DASH'].includes(self.state) || previous.includes('UP') || self.canNotJumpTime>0 ||
        self.vx*sign<400 || gap<500 || gap>(self.state==='RSI_DASH'?715:620) ||
        height<95 || height>320 || foe.vy<400) return null;
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>10) return null;
    run={last:tick,floor:self.lineId,map,serial:foe.stateSerial,paid:!guard};
    return [key,'UP'];
  }
  function pickup(self,foe,map,tick,previous,clearRunway) {
    if (!landing?.sword || !landing.hit || !self.grounded) return null;
    const {dir,floor}=landing;
    if (tick>landing.until || landing.map!==map || self.facing!==dir ||
        self.lineId!==floor || foe.lastTouchLineId!==floor || foe.grounded ||
        foe.state!=='RSI_DAMAGE_AIR_SMALL' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.canNotAttackTime>0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        Math.abs(foe.z-self.z)>25 || previous.includes('Z')) return reset();
    const gap=(foe.x-self.x)*dir, height=foe.y-self.y;
    if (!['RSI_DASH_JUMP_LANDING','RSI_DASH'].includes(self.state) ||
        gap<200 || gap>420 || foe.vy>=0 || height<150 || height>430 ||
        !clearRunway(self,map,dir)) return reset();
    const key=dir>0?'RIGHT':'LEFT';
    // Start the landing dash, then fit the falling target into its late
    // hit. The first slash can leave them above a standing Z for several
    // frames. Pressing Z immediately can still pass below them.
    // A high, close launch leaves less room to dash under the target.
    // Use the falling speed to trim the run as they approach the deck.
    if (landing.rebound && self.state==='RSI_DASH_JUMP_LANDING' && height>380 && gap<370+foe.vy*.2) return [];
    if (self.state==='RSI_DASH_JUMP_LANDING' || height+(foe.vy-400)*.2>95) return [key];
    reset();
    return ['Z'];
  }
  return {arm,observe,keys,pickup,reset};
}
