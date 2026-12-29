import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {ordinaryAwakeningKeys} from './skill-availability.mjs';

// The small backward motion during Awakening can carry RF off an
// open edge. Keep the landing direction for one tick, then reassess
// the overhead target before actually spending the orb.
export function createInsetAwakening() {
  let step;
  function reset(){step=null;}
  function keys(self,foe,map,tick,choice,previous,allowed) {
    const pending=step;
    reset();
    if (!allowed || !map?.lines || !self.grounded || self.lineId==null ||
        self.awakening?.remaining>0 || !(self.awakening?.orbs>0) || self.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        foe.professionId!=='LK' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
        foe.facing===self.facing || foe.vy<=0 || foe.vx*self.facing>=0) return null;
    const forward=self.facing>0?'RIGHT':'LEFT';
    const rise=foe.y-self.y,gap=Math.hypot(foe.x-self.x,foe.z-self.z);
    if (pending) {
      if (tick!==pending.next || pending.target!==foe.id || pending.floor!==self.lineId ||
          forward!==pending.key || !previous.includes(forward) || gap>55 || rise<225 || rise>355 ||
          !['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(foe.state) ||
          !ordinaryAwakeningKeys(self,previous)) return null;
      return [forward,'AWAKEN'];
    }
    if (self.state!=='RSI_JUMP_LANDING' || !choice.includes('AWAKEN') ||
        foe.state!=='RSI_DASH_JUMP' || gap>30 || rise<245 || rise>320 ||
        self.buffControls?.dashBlock || self.vx*self.facing<=0) return null;
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8 ||
        deck[self.facing>0?'beforeLine':'nextLine']!==-1) return null;
    const edge=self.facing>0?deck.start:deck.end;
    const x=deck.end[0]-deck.start[0],z=deck.end[2]-deck.start[2],run=Math.hypot(x,z);
    if (run<240 || Math.hypot(edge[0]-self.x,edge[2]-self.z)>30) return null;
    const probe=-self.facing*15/run;
    const lower=surfaceBelow(map,edge[0]+x*probe,self.y+40,edge[2]+z*probe,25);
    if (!normalFloor(lower) || self.y-Math.max(lower.start[1],lower.end[1])<180) return null;
    step={next:tick+1,target:foe.id,floor:self.lineId,key:forward};
    return [forward];
  }
  return {keys,reset};
}

// Do not spend a full set of orbs after the opponent has already
// left dash-jump range. Allow for the first five moving frames before
// the freeze and for the distance around a bend in the ground plane.
// This gate is for an attacking opener, not a reversal or a refresh.
export function inOpeningReach(self,foe,canCoverDepth) {
  const dx=foe.x-self.x,dz=foe.z-self.z;
  const gap=Math.hypot(dx,dz);
  if (gap<600 && (Math.abs(dz)<340 || canCoverDepth())) return true;
  if (self.awakening.orbs!==3 || gap>760) return false;
  const projected=Math.hypot(dx+(foe.vx??0)*5/60,dz);
  return projected<700 && Math.abs(foe.y-self.y)<220;
}

// Running off a lip carries downward speed into the approach. The
// slash itself lifts RF again. Only delay it above the same support
// while enough stop remains for the active blade. Stagger covers the landing jab.
export function holdFrozenSlash(self,foe,map,keys,previous) {
  const diving=self.downForce && previous.includes('DOWN');
  if (self.state!=='RSI_DASH_JUMP' || self.grounded || self.vy> -320 || !map?.lines ||
      self.skillId!=null || self.canNotAttackTime>0 || self.buffControls?.inputBlock || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      !(foe.worldStop>=6/60) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      !foe.grounded || foe.skillId!=null || foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
      foe.state!=='RSI_DASH' || foe.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>30) return null;
  const gap=(foe.x-self.x)*self.facing, height=self.y-foe.y;
  if (gap<50 || gap>230 || height<35 || height>230 ||
      surfaceBelow(map,self.x,self.y,self.z,30)?.lineId!==foe.lineId) return null;
  // In a straight drop the dash can start one tick later. Begin
  // diving before the normal slash request if the target is already
  // in front and closing, leaving five ticks for the blade.
  if (height<=100) return diving ? ['Z'] : null;
  if (!diving && !keys.includes('Z') && (keys.length || gap>165 ||
      foe.vx*self.facing>=0 || self.vx*self.facing<200)) return null;
  if (foe.worldStop*60<5+Math.ceil((height-100)/33)+(diving?0:1)) return null;
  return ['DOWN'];
}

// Catch an opponent jumping up through the floor. RF can reach farther
// with a low dash slash than a walking jab. Let the jump rise one tick
// before pressing down, otherwise the landing eats the slash input.
export function createLowRisingCatch() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,events) {
    // A knight just under a one-way lip drops to the lower deck on
    // contact. Walk into jab range while the stop is still live.
    // A dash slash or Drill carries RF past the second standing hit.
    const through=foe.professionId==='LK' && foe.lastTouchLineId!==self.lineId &&
      (foe.state==='RSI_JUMP_UP' && foe.vy>=700 && foe.vy<=1400 ||
       foe.state==='RSI_JUMP_DOWN' && foe.vy===0) && self.y-foe.y>=30 && self.y-foe.y<=50;
    if (!run && (!through && (foe.state!=='RSI_JUMP_UP' || foe.vy<700 || foe.vy>1500) ||
        foe.grounded || self.state!=='RSI_WAIT' ||
        !self.grounded || self.lineId==null || !map?.lines || previous.length ||
        self.canNotJumpTime>0 || Math.round(foe.worldStop*60)<29 ||
        !(self.awakening?.remaining>0))) return null;
    if (self.hp<=0 || foe.hp<=0 || self.worldStop>0 || self.hitStop>0 || self.inputLock>0 ||
        self.skillId!=null || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.inputBlock || self.knockdown?.activated || self.manaBreak?.active ||
        foe.skillId!=null || foe.invincible || foe.superArmor || foe.forceInvincible>0 ||
        foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        Math.abs(self.z-foe.z)>25) return reset();
    const gap=(foe.x-self.x)*self.facing;
    const stopped=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if (!run && through && stopped && gap>=360 && gap<=455 && !self.canNotAttackTime) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const below=surfaceBelow(map,foe.x,self.y-75,foe.z,25);
      // Preserve the dash drop into X, Z, ZZ when there is floor under
      // the braking point. The jab is for a rise above a short lip.
      if (foe.state==='RSI_JUMP_UP' && below &&
          surfaceBelow(map,foe.x-self.facing*165,self.y-70,self.z,25)===below) return null;
      if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<=8 &&
          normalFloor(below) && below.lineId===foe.lastTouchLineId &&
          self.y-below.start[1]>=245 && self.y-below.start[1]<=275 &&
          surfaceBelow(map,foe.x,self.y+30,self.z,25)===deck)
        run={through:true,facing:self.facing,id:foe.id,floor:self.lineId,start:tick,last:tick-1};
    }
    // Hold the outward dash jump until LK has actually left the
    // lower deck. A reversal on takeoff crosses the first rising Z.
    if (run?.outward) {
      if (run.last+1!==tick || run.id!==foe.id || tick-run.outward>10 ||
          self.state!=='RSI_DASH_JUMP' || self.facing!==-run.facing ||
          self.vy<=0 || gap>=0 || -gap>=380 || foe.y-run.lowerY>45) return reset();
      run.last=tick;
      return [self.facing>0?'RIGHT':'LEFT'];
    }
    if (run?.through && !run.leave) {
      if (run.last+1!==tick || run.id!==foe.id || self.facing!==run.facing || !self.grounded ||
          self.lineId!==run.floor || tick-run.start>82 || self.buffControls?.attackBlock) return reset();
      if (stopped && through && ['RSI_WAIT','RSI_WALK'].includes(self.state) &&
          foe.worldStop>=7/60 && !self.canNotAttackTime) {
        run.last=tick;
        return gap>305?[run.facing>0?'RIGHT':'LEFT']:['Z'];
      }
      if (self.state==='RSI_COMBO_Z' && (stopped || foe.state.startsWith('RSI_DAMAGE_'))) {
        run.last=tick;
        return previous.includes('Z')?[]:['Z'];
      }
      // Once below the lip, the knight falls out of ZZX. Use the
      // remaining stagger to disengage instead of swinging at empty air.
      if (self.state!=='RSI_COMBO_ZZ' || foe.y>=self.y-20) return reset();
      run.leave=true;
    }
    if (!run) {
      const height=foe.y-self.y;
      if (foe.state!=='RSI_JUMP_UP' || !stopped || self.canNotAttackTime>0 || gap>460 || foe.vx*self.facing>=0 ||
          height< -35 || height>55 || (foe.professionId!=='LK' && foe.professionId!=='GM')) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8) return null;
      // If the landing check will put LK back on this platform, an X
      // through the floor strands RF underneath. Clip the rise with Z
      // and use the open edge to lift LK clear of grounded Destruction.
      const lip=(deck[self.facing>0?'end':'start'][0]-foe.x)*self.facing;
      const lift=foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
        height>=-27 && height<0 && gap>=185 && gap<=235 && lip>=95 && lip<=140 &&
        deck[self.facing>0?'nextLine':'beforeLine']===-1 && foe.lastTouchLineId!==self.lineId &&
        surfaceBelow(map,foe.x,self.y-65,self.z,25)?.lineId===foe.lastTouchLineId;
      if (!lift && (gap<310 || foe.lastTouchLineId!==self.lineId || foe.wayOfSword?.state===-2)) return null;
      // When the jumper is already above the runway the slash can
      // carry them past its lip. Keep RF's landing on the upper side.
      const nearLip=foe.professionId==='LK' && foe.y-self.y>=15 && gap<=355;
      if ([self.x,(self.x+foe.x)/2,foe.x,foe.x+(lift?0:nearLip?25:145)*self.facing].some(x=>
            surfaceBelow(map,x,self.y+125,self.z,25)!==deck)) return null;
      // Outside the platform's landing tolerance, a slash can send
      // the opponent down a level before standing ZZ. Walk just far
      // enough for the first jab to hold them over the same floor.
      const walk=!lift && (height< -26 || nearLip && height>35 && lip<100);
      run={walk,lift,id:foe.id,floor:self.lineId,facing:self.facing,start:tick,last:tick-1};
    }
    const age=tick-run.start;
    // The last few units of carry decide whether a second hit will
    // trigger Rage. Wait for the actual departure from the lip. When
    // knockback runs out, use the remaining stagger to dash away.
    if (run.leave || run.lift && run.hit && self.grounded) {
      if (run.id!==foe.id || tick!==run.last+1 || age>(run.through?86:55) || self.lineId!==run.floor ||
          !self.grounded || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
      run.last=tick;
      if (!run.leave && !foe.grounded && self.facing===run.facing && gap>0 && gap<300 &&
          !self.canNotAttackTime && !previous.includes('Z')) {
        reset();
        return ['Z'];
      }
      if (!run.leave && age<35 && foe.vx*run.facing>30) return [];
      run.leave=true;
      if (run.through && self.state==='RSI_COMBO_ZZ') return [];
      const away=run.facing>0?'LEFT':'RIGHT';
      if (surfaceBelow(map,self.x-run.facing*380,self.y+30,self.z,25)?.lineId!==run.floor) return reset();
      if (self.state==='RSI_DASH' && self.facing===-run.facing && !self.canNotJumpTime) {
        if (run.through && foe.grounded && foe.wayOfSword?.state!==-2) {
          run.outward=tick;
          run.lowerY=foe.y;
        }
        else reset();
        return [away,'UP'];
      }
      return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
    }
    // The third jab holds a falling target long enough for a drop.
    // Release DOWN through recovery and press it only once RF can
    // leave the deck. A fresh 2Z keeps the target standing below.
    if (run.follow) {
      if (run.id!==foe.id || tick!==run.last+1 || age>127 || self.facing!==run.facing ||
          gap<=0 || gap>345 || !map?.lines || (!stopped && !foe.state.startsWith('RSI_DAMAGE_'))) return reset();
      run.last=tick;
      if (self.state==='RSI_COMBO_Z' || self.state==='RSI_COMBO_ZZ') {
        if (foe.y>=self.y-20 || self.lineId!==run.floor) return reset();
        return previous.includes('Z')?[]:['Z'];
      }
      if (self.state==='RSI_COMBO_ZZZ') {
        run.third=true;
        return [];
      }
      if (run.third && self.state==='RSI_WAIT' && self.lineId===run.floor && foe.grounded &&
          !previous.includes('DOWN') && self.y-foe.y>210 && self.y-foe.y<=275 && gap<220) {
        const lower=surfaceBelow(map,self.x,self.y-80,self.z,25);
        if (!normalFloor(lower) || lower.lineId!==foe.lineId ||
            surfaceBelow(map,foe.x,foe.y+30,foe.z,25)!==lower) return reset();
        run.lower=lower.lineId;
        return ['DOWN'];
      }
      if (run.lower!=null && foe.lineId===run.lower) {
        if (self.state==='RSI_JUMP_DOWN' && previous.includes('DOWN') && !self.canNotAttackTime)
          return ['Z'];
        if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.kind==='character' &&
            e.origin.state==='RSI_JUMP_COMBO_Z')) run.dropHit=true;
        if (self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
        if (run.dropHit && self.state==='RSI_JUMP_LANDING' && self.lineId===run.lower && !self.canNotAttackTime) {
          reset();
          return ['Z'];
        }
      }
      return reset();
    }
    if (run.id!==foe.id || tick!==run.last+1 || age>42 || self.facing!==run.facing ||
        (self.lineId??self.lastTouchLineId)!==run.floor || gap<=0) return reset();
    run.last=tick;
    if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) run.hit=true;
    if (!run.hit && (!stopped || foe.state!=='RSI_JUMP_UP')) return reset();
    if (run.hit && !foe.state.startsWith('RSI_DAMAGE_')) return reset();
    const forward=self.facing>0?'RIGHT':'LEFT';
    if (run.walk) {
      if (!stopped || !self.grounded || self.canNotAttackTime>0 ||
          !['RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
      if (gap>285) return [forward];
      if (foe.y<self.y-26 && foe.professionId==='GM') run.follow=true;
      else reset();
      return ['Z'];
    }
    if (age<3) return age===1?[]:[forward];
    if (self.state==='RSI_DASH' && !run.hit && !self.canNotJumpTime)
      return gap>410?[forward]:[forward,'UP'];
    if (self.state==='RSI_DASH_JUMP' && !run.hit) {
      if (previous.includes('UP')) return [forward];
      if (!previous.includes('DOWN')) return ['DOWN'];
      if (self.canNotAttackTime<=0 && !previous.includes('Z')) return ['DOWN','Z'];
    }
    if (self.state==='RSI_DASH_JUMP_COMBO_Z') return ['DOWN'];
    const hit=run.hit;
    reset();
    if (hit && self.state==='RSI_DASH_JUMP_LANDING' && self.grounded && !stopped &&
        self.canNotAttackTime<=0 && gap<=350 && !previous.includes('Z')) return ['Z'];
    return null;
  }
  return {keys,reset};
}

// The electric field can deal damage without locking the target. Confirm
// the jump slash itself before sending the next Z on the landing.
export function createFrozenRun() {
  const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=10 &&
    Math.abs(line.start[2]-line.end[2])<=20;
  let run;
  function reset() {run=null; return null;}
  function keys(self,foe,map,tick,previous,events,ready) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.knockdown?.activated || self.skillId!=null || foe.skillId!=null || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || foe.invincible ||
        foe.forceInvincible>0 || foe.superArmor || foe.knockdown?.activated ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || Math.abs(foe.z-self.z)>(run?.inside?95:30)) return reset();
    const ours=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    const sign=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    // When an opponent stands at the outer lip there is no room to
    // land on the near side. Pass underneath before turning in midair.
    // The shelf can follow a bend in depth, so use its own direction.
    if (!run && ready && ours && self.state==='RSI_WAIT' && !previous.length &&
        self.grounded && foe.grounded && self.lineId!=null && foe.lineId!=null &&
        self.lineId!==foe.lineId && self.facing===sign && self.awakening?.remaining>0 &&
        !self.hitStop && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        ['RSI_WAIT','RSI_JUMP_LANDING'].includes(foe.state) &&
        Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)*60>=32 &&
        foe.y-self.y>=220 && foe.y-self.y<=260 && Math.hypot(foe.x-self.x,foe.z-self.z)<=80) {
      const top=map.lines.find(l=>l.lineId===foe.lineId);
      const outer=sign>0?'start':'end',inner=sign>0?'end':'start';
      if (normalFloor(top) && Math.abs(top.start[1]-top.end[1])<10 &&
          !joinedFloor(map,top,-sign) &&
          Math.hypot(foe.x-top[outer][0],foe.z-top[outer][2])<70 &&
          Math.hypot(foe.x-top[inner][0],foe.z-top[inner][2])>200) {
        run={inside:true,target:foe.id,start:tick,last:tick-1,sign,landing:foe.lineId};
      }
    }
    if (run?.inside) {
      if (tick!==run.last+1 || foe.id!==run.target || tick-run.start>55 ||
          foe.lineId!==run.landing || !foe.grounded || self.buffControls?.attackBlock ||
          self.buffControls?.jumpBlock) return reset();
      run.last=tick;
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_Z')) run.hit=true;
      if (run.hit) {
        if (!self.grounded) return [];
        const landed=self.lineId===run.landing && self.facing===sign &&
          foe.state.startsWith('RSI_DAMAGE_') && !self.canNotAttackTime;
        reset();
        return landed?['Z']:null;
      }
      if (!ours) return reset();
      if (run.swung) return [];
      const forward=run.sign>0?'RIGHT':'LEFT',back=run.sign>0?'LEFT':'RIGHT';
      const along=(foe.x-self.x)*run.sign;
      if (self.grounded) {
        if (tick-run.start>12 || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
        if (tick-run.start>=6 && along<=12 && !self.canNotJumpTime) return [forward,'UP'];
        return [forward];
      }
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0) return reset();
      if (self.y<foe.y-155 || along>=0) return [forward];
      if (self.y<foe.y || self.facing!==-run.sign) return [back];
      if (self.canNotAttackTime || foe.worldStop<7/60) return reset();
      run.swung=true;
      return [back,'Z'];
    }
    // A grounded GM frozen mid-run may awaken on the first free tick.
    // Keep the approach on this deck and start the two-hit dash X
    // before reaching jab range. Leave room for the standing follow-up.
    if ((run?.groundRush || !run && ready && self.state==='RSI_WAIT' &&
         !previous.length && gap>=380 && gap<=550) && ours &&
        foe.professionId==='GM' && foe.state==='RSI_DASH' && foe.grounded &&
        self.grounded && self.lineId!=null && self.lineId===foe.lineId &&
        self.facing===sign && foe.facing===sign && Math.abs(foe.y-self.y)<15 &&
        self.awakening?.remaining>0 && !self.hitStop && !self.canNotAttackTime &&
        !self.buffControls?.attackBlock && foe.cooldowns?.[28218]>1.5 &&
        !foe.buffs?.some(b=>b.templateId===238)) {
      const stop=foe.sourceStopQueues.world.at(-1);
      const left=Math.round(Math.min(foe.worldStop,stop.remaining)*60);
      if (!run) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        if (left<14+Math.ceil((gap-340)/12) || !flat(deck) ||
            surfaceBelow(map,foe.x+sign*240,self.y+25,self.z,25)!==deck) return null;
        run={groundRush:true,target:foe.id,start:tick,last:tick-1,sign,floor:self.lineId};
      }
      if (tick!==run.last+1 || foe.id!==run.target || run.sign!==sign ||
          self.lineId!==run.floor || left<11 || tick-run.start>26 ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      run.last=tick;
      const forward=sign>0?'RIGHT':'LEFT';
      if (self.state==='RSI_DASH' && gap<=340) {
        reset();
        return [forward,'X'];
      }
      return tick===run.start+1?[]:[forward];
    }
    if (run?.groundRush) return reset();
    // A low falling slash can freeze behind RF. Turn once, then jab
    // from the same deck before the blade can resume. Jumping here
    // would pass over GM and give up the rest of the stop.
    if (run?.turn || !run && ready && ours && self.state==='RSI_WAIT' && self.facing===-sign &&
        !previous.length && foe.professionId==='GM' &&
        ['RSI_JUMP_COMBO_Z','RSI_JUMP_COMBO_X','RSI_DASH_JUMP_COMBO_Z',
         'ESI_DASH_JUMP_COMBO_ZZ','ESI_DASH_JUMP_COMBO_ZZZ'].includes(foe.state)) {
      const turn=run;
      reset();
      const stop=foe.sourceStopQueues?.world?.at(-1);
      if (!ready || !ours || Math.min(foe.worldStop,stop.remaining)*60<12 ||
          !self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
          !(self.awakening?.remaining>0) || self.hitStop || self.canNotAttackTime || self.buffControls?.attackBlock ||
          // Endurance can interrupt even an otherwise gapless string.
          // Keep its cooldown beyond the first ZZXX and jumping X.
          !(foe.cooldowns?.[28218]>=1.6) || foe.grounded || foe.vy> -700 || foe.facing!==-sign || foe.buffs?.some(b=>b.templateId===238) ||
          gap<25 || gap>160 || foe.y-self.y<15 || foe.y-self.y>125) return null;
      const forward=sign>0?'RIGHT':'LEFT';
      if (turn) {
        if (tick!==turn.start+1 || turn.target!==foe.id || foe.state!==turn.state || self.lineId!==turn.floor ||
            self.state!=='RSI_WALK' || sign!==turn.sign || self.facing!==sign ||
            !previous.includes(forward) || previous.includes('Z')) return null;
        return ['Z'];
      }
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (!flat(deck) || [self.x,foe.x,foe.x+sign*240].some(x=>surfaceBelow(map,x,self.y+180,self.z,25)!==deck))
        return null;
      run={turn:true,target:foe.id,state:foe.state,start:tick,sign,floor:self.lineId};
      return [forward];
    }
    // An upward dash may stop between two overlapping decks. Get
    // over the lower runway before dropping, then jab from the floor.
    // The airborne X would lift us out of range of the follow-up.
    // Reserve 24 ticks for starting the dash, falling and the jab.
    if (!run && ready && ours && self.state==='RSI_WAIT' && self.grounded && self.facing===sign &&
        !self.hitStop && !self.canNotJumpTime && !self.canNotAttackTime && !previous.length &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        !foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.professionId==='LK' &&
        foe.wayOfSword?.state!==-2 && gap>=195 && gap<=260 && self.y-foe.y>=105 && self.y-foe.y<=155 &&
        Math.round(foe.worldStop*60)>=24+Math.ceil((gap-160)/12)) {
      const upper=surfaceBelow(map,self.x,self.y+25,self.z,25);
      const lower=surfaceBelow(map,foe.x,self.y,self.z,25);
      if (flat(upper) && upper.lineId===self.lineId && flat(lower) && lower.lineId===foe.lastTouchLineId &&
          self.y-lower.start[1]>=225 && self.y-lower.start[1]<=255 &&
          surfaceBelow(map,foe.x-sign*140,self.y+25,self.z,25)===upper &&
          surfaceBelow(map,foe.x-sign*140,self.y,self.z,25)===lower &&
          surfaceBelow(map,foe.x+sign*200,self.y,self.z,25)===lower)
        run={target:foe.id,start:tick,last:tick-1,sign,floor:self.lineId,landing:lower.lineId,under:true};
    }
    if (run?.under) {
      const age=tick-run.start,ahead=sign>0?'RIGHT':'LEFT';
      if (tick!==run.last+1 || run.target!==foe.id || age>30 || !ours ||
          sign!==run.sign || self.facing!==sign || foe.state!=='RSI_DASH_JUMP' ||
          self.buffControls?.jumpBlock || self.buffControls?.attackBlock) return reset();
      run.last=tick;
      if (!self.grounded) return ['DOWN'];
      if (self.lineId===run.landing) {
        reset();
        return !self.canNotAttackTime && gap<=190 ? ['Z'] : null;
      }
      if (self.lineId!==run.floor || gap<110 || age>14) return reset();
      if (self.state==='RSI_DASH' && gap<=155 &&
          surfaceBelow(map,self.x,self.y,self.z,25)?.lineId===run.landing)
        return [ahead,'DOWN'];
      return age===1?[]:[ahead];
    }
    // Both idle poses can stay frozen on the upper deck. Check the
    // lower floor up to takeoff and the upper deck through the jab.
    if (!run && ready && ours && Math.min(foe.worldStop,foe.sourceStopQueues.world.at(-1).remaining)>=.48 &&
        self.state==='RSI_WAIT' &&
        self.grounded && !self.hitStop && !self.canNotJumpTime && !self.canNotAttackTime &&
        !previous.length && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        foe.professionId==='GM' && foe.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) &&
        !foe.buffs?.some(b=>b.templateId===238) && gap>=200 && gap<=425 &&
        foe.y-self.y>=230 && foe.y-self.y<=265) {
      const upper=surfaceBelow(map,foe.x,foe.y+16,foe.z,25);
      const lower=surfaceBelow(map,self.x,self.y+16,self.z,25);
      // Jump at a gap of 320. Keep one stride and body clearance on the lower floor.
      const takeoff=self.x+sign*(Math.max(0,gap-320)+65);
      if (flat(upper) && upper.lineId===foe.lineId && flat(lower) && lower.lineId===self.lineId &&
          surfaceBelow(map,self.x,foe.y+16,self.z,25)===upper &&
          surfaceBelow(map,foe.x+sign*200,foe.y+16,self.z,25)===upper &&
          surfaceBelow(map,takeoff,self.y+16,self.z,25)===lower)
        run={target:foe.id,start:tick,last:tick-1,sign,floor:self.lineId,landing:foe.lineId,rise:true};
    }
    // Use the straight runway to reach a frozen airborne opponent.
    // A shelf behind us can otherwise draw navigation away from LK.
    // Reserve the jump, blade startup and first walking step.
    if (!run && ready && ours && self.grounded && self.lineId!=null && self.facing===sign &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && !self.hitStop &&
        !self.canNotJumpTime && !self.buffControls?.jumpBlock && !foe.grounded &&
        foe.professionId==='LK' && foe.lastTouchLineId===self.lineId && foe.state==='RSI_DASH_JUMP' &&
        gap>330 && gap<=510 && foe.y-self.y>=290 && foe.y-self.y<=350 &&
        Math.round(foe.worldStop*60)>=17+Math.ceil((gap-330)/8.8)+(self.state==='RSI_WAIT'?2:0) &&
        surfaceBelow(map,foe.x,self.y+30,self.z,25)?.lineId===self.lineId)
      return [sign>0?'RIGHT':'LEFT'];
    // With no break reserve, the late dash-stop jab leaves too little
    // margin against a reversal. Meet a distant, high launch with a
    // second low cut. Keep ordinary low pickups on the ground.
    if (!run && self.mp<self.manaBreak?.minimumCharge && self.state==='RSI_DASH_JUMP_LANDING' && self.grounded &&
        foe.professionId==='LK' && !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        self.awakening?.remaining>0 && self.facing===sign && self.lineId!=null &&
        foe.lastTouchLineId===self.lineId && gap>=230 && gap<295 &&
        foe.y-self.y>=365 && foe.y-self.y<=440 && foe.vy<0 && foe.vy> -550 &&
        !previous.length && !self.buffControls?.jumpBlock &&
        surfaceBelow(map,foe.x+sign*290,self.y+25,self.z,25)?.lineId===self.lineId)
      run={sign,lower:true,start:tick,floor:self.lineId};
    if (run?.lower) {
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || self.facing!==sign || run.sign!==sign ||
          tick-run.start>18 || self.buffControls?.jumpBlock || foe.grounded || self.canNotAttackTime>0 ||
          events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id)) return reset();
      const key=sign>0?'RIGHT':'LEFT';
      if (self.grounded && self.lineId===run.floor)
        return gap>215 || foe.y-self.y>370 ? [key] : [key,'UP'];
      if (self.state==='RSI_DASH_JUMP' || self.state==='RSI_DASH_JUMP_COMBO_Z') return [key,'Z'];
      return reset();
    }

    if (!run) {
      if (!ready || !ours || foe.worldStop<.48 || self.state!=='RSI_WAIT' || !self.grounded ||
          self.hitStop>0 || self.canNotJumpTime>0 || self.canNotAttackTime>0 ||
          !foe.grounded || self.lineId==null || foe.lineId==null ||
          gap>630 || previous.length ||
          foe.professionId!=='LK' || foe.wayOfSword?.state===-2 ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','ESSI_SWORD_WAIT'].includes(foe.state)) return null;
      const lane=map.lines.find(l=>l.lineId===self.lineId);
      const drop=self.lineId!==foe.lineId;
      const floor=drop?map.lines.find(l=>l.lineId===foe.lineId):lane;
      // A jab can follow a push up a connected incline. A cliff or a
      // separate depth lane still needs the full flat landing.
      const next=drop && floor && joinedFloor(map,floor,sign);
      const ramp=foe.state==='RSI_DASH_END' && next && foe.vx*sign< -400 &&
        Math.abs(next.end[0]-next.start[0])>380 && sign*(next.end[1]-next.start[1])>0 &&
        Math.max(Math.abs(next.start[2]-self.z),Math.abs(next.end[2]-self.z))<=25 &&
        Math.abs(next.end[1]-next.start[1])<180;
      if (!flat(lane) || (drop && !flat(floor)) ||
          (sign>0?floor.end[0]-foe.x:foe.x-floor.start[0])<(ramp?40:400) ||
          surfaceBelow(map,foe.x,self.y+185,self.z,25)!==floor) return null;
      if (drop) {
        // Run off the lip instead of jumping from it. Leave enough time
        // for the fast fall and the first active slash before thaw.
        const edge=sign>0?lane.end[0]:lane.start[0];
        const approach=(edge-self.x)*sign,beyond=(foe.x-edge)*sign;
        if (Math.abs(self.y-foe.y-240)>10 || beyond<135 || beyond>(ramp?410:230) ||
            approach<120 || Math.ceil(approach/13)+15>Math.round(foe.worldStop*60) ||
            clearDropDeck(map,lane,sign,beyond+(ramp?35:300),25)!==floor) return null;
      } else if (gap<315 || Math.abs(self.y-foe.y)>12) return null;
      run={target:foe.id,start:tick,last:tick-1,sign,floor:self.lineId,drop,landing:foe.lineId,ramp:ramp?next.lineId:null};
    }
    // As soon as the dash leaves the edge, lastTouchLineId changes
    // to the support below, even while the actor is still in the air.
    const expectedFloor=run.drop && (!self.grounded || run.hit) ? run.landing : run.floor;
    if (tick!==run.last+1 || run.target!==foe.id || tick-run.start>(run.drop?65:52) ||
        (self.lineId??self.lastTouchLineId)!==expectedFloor) return reset();
    run.last=tick;
    const ahead=run.sign>0?'RIGHT':'LEFT',age=tick-run.start;
    if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) run.hit=true;
    if (!run.hit && !ours) return reset();
    if (run.hit && self.grounded) {
      if (self.state!=='RSI_DASH_JUMP_LANDING' || self.canNotAttackTime>0 ||
          !foe.state.startsWith('RSI_DAMAGE_') || sign!==self.facing || gap>(run.ramp!=null && foe.lineId===run.ramp?285:260)) return reset();
      if (previous.includes('Z')) return [];
      reset();
      return ['Z'];
    }
    if (age<3) return age===1?[]:[ahead];
    if (run.rise) {
      if (self.facing!==run.sign || foe.lineId!==run.landing || self.buffControls?.jumpBlock ||
          self.canNotJumpTime>0 || self.canNotAttackTime>0 || foe.worldStop<.11) return reset();
      if (self.state==='RSI_DASH') return gap>320 ? [ahead] : [ahead,'UP'];
      if (self.state!=='RSI_DASH_JUMP' || self.vy<=0) return reset();
      if (foe.y-self.y>60) return [ahead];
      // Let the existing confirmed dash-blade pickup handle the landing.
      reset();
      return [ahead,'Z'];
    }
    if (run.drop) {
      if (run.hit && run.ramp!=null && foe.lineId===run.ramp && self.facing===run.sign && self.state==='RSI_DASH_JUMP_COMBO_Z')
        return [ahead];
      if (self.facing!==run.sign || foe.lineId!==run.landing) return reset();
      if (self.state==='RSI_DASH_JUMP_COMBO_Z' || self.state==='RSI_DASH') return [ahead];
      if (self.state!=='RSI_DASH_JUMP' || self.vy>0 || foe.worldStop<.11) return reset();
      // The slash lifts RF. Start it low enough to land during stagger.
      return self.downForce && self.y-foe.y<=100 ? [ahead,'Z'] : [ahead,'DOWN'];
    }
    if (!run.jump) {
      // Leave enough stop for takeoff, a low dive and the active blade.
      // Jumping sooner makes the landing jab run out of reach.
      if (self.state!=='RSI_DASH' || self.facing!==run.sign || self.canNotJumpTime>0 ||
          foe.worldStop<.21) return reset();
      if (gap>350) return [ahead];
      run.jump=tick;
      return [ahead,'UP'];
    }
    if (self.grounded) return reset();
    if (self.state==='RSI_DASH_JUMP_COMBO_Z') return tick-run.jump<=7?[ahead]:[];
    if (self.state!=='RSI_DASH_JUMP') return reset();
    // The quick fall has to register before Z. Pressing both on
    // the same tick can leave the slash too high to pick up.
    if (self.downForce && previous.includes('DOWN')) return [ahead,'Z'];
    if (self.vy>0 && self.y-foe.y>=35) return [ahead,'DOWN'];
    return [ahead];
  }
  return {keys,reset};
}

// A high dash slash can leave a falling knight too far away for Z.
// Take a second low cut before he lands. Grounded Destruction would
// punish another jab, so leave along a checked route to a higher ledge.
export function createHighKnightCut() {
  let plan;
  function reset() { plan=null;return null; }
  function keys(self,foe,map,tick,previous,events,choice,age) {
    if (!plan && (self.state!=='RSI_DASH_JUMP_LANDING' || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
        foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 || !(self.awakening?.remaining>0) ||
        self.mp>=self.manaBreak?.minimumCharge || !self.grounded || !map?.lines ||
        foe.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
        previous.length || age>18 || age<1 || self.canNotJumpTime>0 || self.canNotAttackTime>0)) return null;
    if (self.hp<=0 || foe.hp<=0 || self.hitStop || self.worldStop || self.inputLock || self.skillId!=null ||
        self.manaBreak?.pendingDown || self.knockdown?.activated || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.buffControls?.jumpBlock || self.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>24) return reset();
    const sign=plan?.sign??self.facing,go=sign>0?'RIGHT':'LEFT',back=sign>0?'LEFT':'RIGHT';
    const gap=(foe.x-self.x)*sign,h=foe.y-self.y;
    if (!plan) {
      if (gap<295 || gap>=316 || h<390 || h>440 || foe.vy>=0 || foe.vy<=-230 ||
          choice.length!==1 || choice[0]!==back) return null;
      const base=map.lines.find(l=>l.lineId===self.lineId);
      const upper=surfaceBelow(map,self.x-sign*520,self.y+275,self.z,24);
      if (![base,upper].every(l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
          Math.abs(l.start[2]-l.end[2])<20) || Math.abs(upper.start[1]-self.y-240)>10 ||
          surfaceBelow(map,foe.x+sign*290,self.y+25,self.z,24)!==base ||
          surfaceBelow(map,self.x-sign*520,self.y+25,self.z,24)!==base) return null;
      const lip=upper[sign>0?'end':'start'][0],edge=upper[sign>0?'start':'end'][0];
      if ((self.x-lip)*sign<360 || (lip-edge)*sign<250 || (lip-edge)*sign>500) return null;
      plan={target:foe.id,serial:foe.stateSerial,base:base.lineId,upper:upper.lineId,
        sign,lip,edge,start:tick,last:tick-1};
    }
    const p=plan;
    if (tick!==p.last+1 || p.target!==foe.id || tick-p.start>110) return reset();
    p.last=tick;
    if (p.cut==null) {
      if (self.facing!==sign || !self.grounded || self.lineId!==p.base || tick-p.start>14 ||
          foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.stateSerial!==p.serial || foe.grounded ||
          self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
          foe.superArmor || foe.forceInvincible>0 || foe.invincible || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || gap<135 || h<280 || foe.vy>=0) return reset();
      if (gap>215 || h>340) return [go];
      if (self.state!=='RSI_DASH') return reset();
      p.cut=tick;
      return [go,'UP'];
    }
    if (!p.hit) {
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z')) p.hit=true;
      else {
        const step=tick-p.cut;
        if (step>10 || foe.stateSerial!==p.serial || foe.grounded || foe.invincible || foe.superArmor ||
            self.facing!==sign || self.buffControls?.attackBlock) return reset();
        if (step===1) return self.state==='RSI_DASH_JUMP' && !self.canNotAttackTime?[go,'Z']:reset();
        if (self.state!=='RSI_DASH_JUMP_COMBO_Z') return reset();
        return step<8?[go,'DOWN']:[];
      }
    }
    if (self.state==='RSI_DASH_JUMP_COMBO_Z') return [];
    if (self.state==='RSI_DASH_JUMP_LANDING' && self.lineId===p.base) return [back];
    if (self.facing!==-sign) return reset();
    if (self.state==='RSI_DASH_JUMP' && self.vx*sign<0) return [back];
    if (!self.grounded) return reset();
    if (self.lineId===p.upper)
      return self.state==='RSI_DASH' && (self.x-p.edge)*sign>100?[back]:reset();
    if (self.lineId!==p.base || gap<=0) return reset();
    if (self.state==='RSI_WALK' && previous.includes(back)) return [];
    if (self.state==='RSI_WAIT') return [back];
    if (self.state!=='RSI_DASH' || p.launched) return reset();
    if ((self.x-p.lip)*sign>490) return [back];
    if ((self.x-p.lip)*sign<405 || self.canNotJumpTime>0) return reset();
    p.launched=true;
    return [back,'UP'];
  }
  return {keys,reset};
}

// A frozen dash jump just above a narrow step leaves little time
// before the knight can absorb a grounded hit. Start the run on the
// lower level, then slash low enough to land on the step for one Z.
export function createRisingStepCatch() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous) {
    if (!run && (self.state!=='RSI_WAIT' || !self.grounded || previous.length ||
        !map?.lines || self.lineId==null || self.mp>=self.manaBreak?.minimumCharge ||
        !(self.awakening?.remaining>0) || Math.round(foe.worldStop*60)<30)) return null;
    if (self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.worldStop || self.hitStop ||
        self.inputLock || self.canNotAttackTime>0 || self.buffControls?.dashBlock ||
        self.buffControls?.attackBlock || self.buffControls?.jumpBlock || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.knockdown?.activated || foe.professionId!=='LK' ||
        foe.wayOfSword?.state!==-2 || foe.destructionRageRemaining>0 || foe.manaBreak?.active ||
        foe.manaBreak?.pendingDown || foe.knockdown?.activated || foe.superArmor ||
        foe.forceInvincible>0 || foe.invincible || foe.skillId!=null || Math.abs(foe.z-self.z)>25 ||
        foe.grounded || foe.state!=='RSI_DASH_JUMP' || foe.vy<=0 || foe.vx*self.facing>=0 ||
        !(foe.worldStop>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
    const dir=self.facing,go=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
    if (!run) {
      if (gap<410 || gap>495 || self.canNotJumpTime>0) return null;
      const step=surfaceBelow(map,foe.x,foe.y,foe.z,25);
      if (!normalFloor(step) || step.lineId!==foe.lastTouchLineId ||
          Math.abs(step.end[1]-step.start[1])>6 || Math.abs(step.start[1]-self.y-240)>5 ||
          foe.y-step.start[1]<70 || foe.y-step.start[1]>100 ||
          surfaceBelow(map,foe.x-dir*130,foe.y,self.z,25)!==step ||
          surfaceBelow(map,foe.x+dir*125,foe.y,self.z,25)!==step ||
          (step[dir>0?'end':'start'][0]-foe.x)*dir>285 ||
          surfaceBelow(map,foe.x-dir*350,self.y+35,self.z,25)?.lineId!==self.lineId ||
          clearDropDeck(map,step,dir,1500,25)?.lineId!==self.lineId) return null;
      run={dir,id:foe.id,start:tick,last:tick-1,base:self.lineId,y:step.start[1]};
    }
    if (dir!==run.dir || run.id!==foe.id || tick!==run.last+1 || tick-run.start>25 ||
        gap<135 || Math.round(foe.worldStop*60)<8) return reset();
    run.last=tick;
    if (!self.grounded) {
      if (self.state!=='RSI_DASH_JUMP' || self.vy<=0) return reset();
      if (self.y<run.y-50) return [go];
      reset();
      return gap<=255 && !previous.includes('Z')?[go,'Z']:null;
    }
    if (self.lineId!==run.base || self.canNotJumpTime>0 || Math.round(foe.worldStop*60)<15) return reset();
    if (self.state==='RSI_WALK' && previous.includes(go)) return [];
    if (self.state==='RSI_WAIT') return [go];
    if (self.state!=='RSI_DASH') return reset();
    return gap>366?[go]:[go,'UP'];
  }
  return {keys,reset};
}
