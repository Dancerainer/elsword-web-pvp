import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// The last pulse can leave a descending target above the same floor.
// A jab takes several ticks to connect. Step under the falling arc and
// turn first, while the victim is still high enough to avoid a knockdown.
function fallingJab(self,foe,map,previous,elapsed,dx,dy) {
  if (elapsed>44 || !self.grounded || self.lineId==null ||
      !['RSI_WAIT','RSI_WALK'].includes(self.state) || self.canNotAttackTime>0 ||
      previous.includes('Z') || foe.vy>=0 || foe.hitStop>0 ||
      dy<100 || dy>415 || Math.abs(dx)>355 || Math.abs(dx)<100 ||
      self.lineId!==foe.lastTouchLineId) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      surfaceBelow(map,foe.x,foe.y+25,self.z,25)!==floor) return null;
  const side=Math.sign(dx), forward=side>0?'RIGHT':'LEFT';
  const t=5/60;
  const contact=dy+foe.vy*t-2000*t*(t+1/60);
  if (contact<25) return null;
  const reach=contact<160 ? 285 : 250;
  if (self.facing!==side || contact>205 || Math.abs(dx)>reach) return [forward];
  return ['Z'];
}

// Charged Bolt releases RF before a lifted opponent falls. A cross-up
// needs a turn on the ground. Jumping with the turn often flies over
// the landing, even when there is still time for a standing blade.
export function createBoltLanding() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,elapsed,step) {
    // An upper shelf can catch the last core stagger. Rise just far
    // enough to connect with Z, then stay low through its active frames.
    if (plan?.climb) {
      const p=plan,age=tick-p.start;
      if (p.last+1!==tick || age>24 || p.target!==foe.id || foe.skillId!=null ||
          self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.inputLock ||
          self.worldStop || foe.worldStop || self.buffControls?.inputBlock ||
          self.buffControls?.attackBlock || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || foe.invincible || foe.superArmor ||
          foe.forceInvincible>0 || !foe.state.startsWith('RSI_DAMAGE_') ||
          (foe.x-self.x)*p.dir<0 || Math.abs(foe.x-self.x)>165 ||
          Math.abs(foe.z-self.z)>25 || foe.lastTouchLineId!==p.floor) return reset();
      p.last=tick;
      if (age===1 && self.state==='RSI_WALK') return [p.key,'UP'];
      if (self.facing!==p.dir) return reset();
      if (self.state==='RSI_JUMP_UP') {
        if (self.y<p.level-165) return [];
        if (age<=7 && !(self.canNotAttackTime>0) && !previous.includes('Z')) return ['Z'];
        return reset();
      }
      if (!self.grounded && self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
      if (self.grounded && self.lineId===p.floor && foe.lineId===p.floor &&
          foe.state.startsWith('RSI_DAMAGE_SMALL_') && !previous.includes('Z') &&
          !(self.canNotAttackTime>0)) {
        reset();
        return ['Z'];
      }
      return reset();
    }
    if (plan?.shelf!=null) {
      if (plan.last+1!==tick || plan.target!==foe.id || tick-plan.start>45 ||
          self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
          self.inputLock || self.worldStop || self.buffControls?.inputBlock ||
          foe.wayOfSword?.state===-2 || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || foe.invincible || foe.superArmor ||
          Math.abs(foe.x-self.x)>230) return reset();
      plan.last=tick;
      if (plan.across && tick-plan.start<=4) {
        if (self.state!=='RSI_JUMP_UP' || foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
        const steer=tick-plan.start<4 ? plan.across : -plan.across;
        return [steer>0?'RIGHT':'LEFT'];
      }
      if ((foe.x-self.x)*self.facing<=0) return reset();
      if (self.state==='RSI_JUMP_UP' && foe.state==='RSI_DAMAGE_AIR_SMALL') {
        if (tick-plan.start<(plan.across?5:6)) return [];
        if (!self.canNotAttackTime && !previous.includes('Z')) return ['Z'];
      }
      if (self.state==='RSI_JUMP_COMBO_Z' && !self.grounded) return plan.across ? ['DOWN'] : [];
      if (!self.grounded || self.lineId!==plan.shelf || foe.lineId!==plan.shelf ||
          !foe.state.startsWith('RSI_DAMAGE_SMALL_')) return reset();
      if (self.canNotAttackTime || previous.includes('Z')) return [];
      reset();
      return ['Z'];
    }
    // The jab itself can fill Destruction. Do not buffer ZZ into a
    // grounded counter. Leave across the opponent if our back
    // is at the lip and the deck continues beyond the knight.
    if (plan?.jab!=null) {
      if (plan.target!==foe.id || plan.last+1!==tick || tick-plan.jab>92 ||
          !['RSI_COMBO_Z','RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP'].includes(self.state) || foe.hp<=0 || self.hp<=0 || self.skillId!=null ||
          foe.skillId!=null || self.worldStop || self.inputLock || self.buffControls?.inputBlock)
        return reset();
      plan.last=tick;
      if (foe.wayOfSword?.state!==-2) return self.state==='RSI_COMBO_Z' ? null : reset();
      if (self.state==='RSI_COMBO_Z') return [];
      if (self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          !map?.lines || self.hitStop || self.grounded && self.lineId!==plan.floor) return reset();
      const exit=plan.side>0?'RIGHT':'LEFT';
      if (self.grounded && (surfaceBelow(map,self.x+plan.side*360,self.y+50,self.z,25)?.lineId!==plan.floor ||
          surfaceBelow(map,self.x-plan.side*180,self.y+50,self.z,25)?.lineId===plan.floor)) return reset();
      if (self.state==='RSI_WALK' && previous.includes(exit)) return [];
      if (self.state==='RSI_DASH' && !self.canNotJumpTime) return [exit,'UP'];
      return [exit];
    }
    if (plan?.strike!=null) {
      if (plan.target!==foe.id || plan.last+1!==tick || tick-plan.strike>36 || self.hp<=0 || foe.hp<=0 ||
          self.worldStop || self.skillId!=null || self.buffControls?.inputBlock ||
          !(foe.state==='RSI_DAMAGE_AIR_SMALL' || foe.state==='RSI_DAMAGE_AIR_DOWN') ||
          foe.manaBreak?.pendingDown || foe.knockdown?.activated || foe.superArmor ||
          foe.invincible || foe.skillId!=null) return reset();
      plan.last=tick;
      if (self.state==='RSI_JUMP_COMBO_X' && !self.grounded) return ['DOWN'];
      if (!self.grounded || self.lineId!==plan.floor) return reset();
      // A core impact during the spike can replace Air Down with a
      // second falling stagger. Keep the landing jab on the same deck.
      if (foe.state!=='RSI_DAMAGE_AIR_DOWN' &&
          (foe.vy>=0 || (foe.x-self.x)*self.facing<0 || Math.abs(foe.x-self.x)>345 ||
           !map?.lines || surfaceBelow(map,foe.x,foe.y+25,self.z,25)?.lineId!==plan.floor))
        return reset();
      if (self.canNotAttackTime>0 || previous.includes('Z')) return [];
      reset();
      return ['Z'];
    }
    if (self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
        self.buffControls?.inputBlock || self.hp<=0 || foe.hp<=0 ||
        foe.grounded || foe.skillId!=null ||
        foe.worldStop || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
        foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
        Math.abs(foe.z-self.z)>25 || !map?.lines) return reset();
    const dx=foe.x-self.x,gap=Math.abs(dx),dy=foe.y-self.y;
    if (!plan && (foe.state==='RSI_DAMAGE_AIR_FLY_FRONT' || foe.state==='RSI_DAMAGE_AIR_FLY_BACK'))
      return fallingJab(self,foe,map,previous,elapsed,dx,dy);
    if (!plan && elapsed<=44 && foe.professionId==='RF' && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
        self.state==='RSI_WAIT' && self.grounded && self.lineId!=null && foe.hitStop>0 &&
        Math.abs(foe.vx)<45 && Math.abs(foe.vy)<50 && dy>=225 && dy<=290 &&
        gap>=45 && gap<=120 && dx*self.facing<0 && !previous.includes('UP') &&
        !(self.canNotJumpTime>0) && !(self.canNotAttackTime>0) &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock) {
      const shelf=surfaceBelow(map,foe.x,foe.y+20,self.z,25);
      if (normalFloor(shelf) && foe.lastTouchLineId===shelf.lineId && self.lineId!==shelf.lineId &&
          shelf.start[1]-self.y>=220 && shelf.start[1]-self.y<=260 &&
          Math.abs(shelf.start[1]-shelf.end[1])<8 &&
          surfaceBelow(map,self.x,foe.y+20,self.z,25)===shelf) {
        const dir=Math.sign(dx),key=dir>0?'RIGHT':'LEFT';
        plan={climb:true,dir,key,start:tick,last:tick,target:foe.id,floor:shelf.lineId,level:shelf.start[1]};
        return [key,'UP'];
      }
    }
    // A core hit may replace the flight with a low, nearly stationary
    // heavy stagger. In jab range the standing string is already safe.
    if (!plan && elapsed<=33 && (foe.state==='RSI_DAMAGE_BIG_FRONT' || foe.state==='RSI_DAMAGE_BIG_BACK') &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') &&
        self.canNotAttackTime<=0 && !previous.includes('Z') && Math.abs(foe.vx)<80 &&
        foe.vy<=0 && foe.vy>=-150 && dy>=-30 && dy<=165 && gap>=45 && gap<=195 &&
        !(foe.professionId==='LK' && foe.wayOfSword?.state===-2) &&
        surfaceBelow(map,foe.x,Math.max(self.y,foe.y)+25,self.z,25)?.lineId===self.lineId)
      return dx*self.facing>0 ? ['Z'] : [dx>0?'RIGHT':'LEFT'];
    if (foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
    // A close cross-up can leave the knight just behind RF after the
    // last core pulse. Walk under him while he rises, then face back
    // with a standing jab. This keeps the rest of the string on deck.
    if (!plan && elapsed<=32 && self.grounded && self.state==='RSI_WAIT' &&
        self.lineId!=null && foe.lastTouchLineId===self.lineId && foe.professionId==='LK' &&
        foe.wayOfSword?.state!==-2 && !self.buffControls?.attackBlock &&
        self.canNotAttackTime<=0 && dx*self.facing<0 && gap<=75 &&
        dy>=210 && dy<=330 && foe.vy>=500 && foe.vy<=750 &&
        // Keep the fast rear spike when there is room to turn and
        // keep dash jump Z for a low overlap.
        (foe.vy<600 || gap<15 && dy>=300) &&
        foe.vx*self.facing>0 && Math.abs(foe.vx)<=220 && foe.hitStop<=4/60) {
      const dir=Math.sign(dx),floor=map.lines.find(l=>l.lineId===self.lineId);
      const apex=foe.y+foe.vy*foe.vy/8000;
      const run=foe.hitStop+(foe.vy+Math.sqrt(foe.vy*foe.vy+8000*(dy-155)))/4000;
      const reach=Math.max(190,(run-4/60)*550);
      if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          Math.abs(floor.start[2]-floor.end[2])<20 &&
          [self.x,foe.x,self.x+dir*reach].every(x=>surfaceBelow(map,x,apex+20,self.z,25)===floor))
        plan={under:true,target:foe.id,dir,floor:self.lineId,start:tick,last:tick-1};
    }
    if (plan?.under) {
      const {dir,floor}=plan;
      if (plan.last+1!==tick || tick-plan.start>31 || plan.target!==foe.id ||
          !self.grounded || self.lineId!==floor || foe.lastTouchLineId!==floor ||
          !['RSI_WAIT','RSI_WALK'].includes(self.state) || foe.wayOfSword?.state===-2 ||
          self.buffControls?.attackBlock || gap>255 || dy<65) return reset();
      plan.last=tick;
      const t=Math.max(0,5/60-foe.hitStop);
      const height=dy+foe.vy*t-2000*t*(t+1/60);
      if (foe.vy>=0 || height>175) return [dir>0?'RIGHT':'LEFT'];
      if (dx*dir>=-55 || height<25 || previous.includes('Z') || self.canNotAttackTime>0)
        return reset();
      plan.jab=tick;
      return [dir>0?'LEFT':'RIGHT','Z'];
    }
    // At point blank range, a rising Z after a core hit can leave LK
    // on the ground first, free to start Iron Body. Fast fall through
    // the slash and jab from the shared floor while LK is still airborne.
    if (!plan && elapsed<=38 && self.state==='RSI_JUMP_COMBO_Z' && !self.grounded &&
        self.vy>1000 && foe.professionId==='LK' && foe.wayOfSword?.state!==-2 &&
        self.lastTouchLineId!=null && foe.lastTouchLineId===self.lastTouchLineId &&
        dx*self.facing>0 && gap<=105 && dy>=60 && dy<=180 && foe.vy>0 &&
        Math.abs(foe.vx)<150 && [self.x,foe.x].every(x=>
          surfaceBelow(map,x,foe.y+90,self.z,25)?.lineId===self.lastTouchLineId))
      plan={fastFall:true,target:foe.id,floor:self.lastTouchLineId,start:tick};
    if (plan?.fastFall) {
      if (tick-plan.start>35 || plan.target!==foe.id || dx*self.facing<=0 ||
          gap>150 || foe.wayOfSword?.state===-2 || foe.lastTouchLineId!==plan.floor) return reset();
      if (self.state==='RSI_JUMP_COMBO_Z' && !self.grounded) return ['DOWN'];
      if (!['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state) || self.lineId!==plan.floor ||
          foe.vy>=0 || dy<40 || dy>290 || previous.includes('Z') || self.canNotAttackTime>0) return reset();
      // At high contact the first Z can connect above the range of ZZ.
      // Allow for five startup ticks and sample the fall again next tick.
      if (dy+foe.vy*5/60>182) return [];
      reset();
      return ['Z'];
    }
    // A long core lift has enough air time to walk into a standing
    // pickup. Jumping after it can put RF on the shelf above the victim.
    // Follow the lower lane only if no shelf can catch the falling body.
    const side=Math.sign(dx);
    if (!plan && elapsed<=32 && self.grounded && self.state==='RSI_WAIT' &&
        self.lineId!=null && gap>265 && gap<=480 && dy>=170 && dy<=310 &&
        foe.vy>=450 && foe.vy<=800 && Math.abs(foe.vx)<=225 &&
        foe.wayOfSword?.state!==-2 && self.canNotAttackTime<=0) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const apex=foe.y+foe.vy*foe.vy/8000;
      const deck=surfaceBelow(map,foe.x,apex+25,self.z,25);
      const time=foe.hitStop+(foe.vy+Math.sqrt(foe.vy*foe.vy+8000*dy))/4000;
      if (normalFloor(floor) && normalFloor(deck) &&
          (deck===floor || joinedFloor(map,floor,side)===deck) &&
          surfaceBelow(map,foe.x+foe.vx*.05,apex+25,self.z,25)===deck &&
          gap<=235+Math.max(0,time-7/60)*500)
        plan={chase:true,target:foe.id,side,floor:self.lineId,deck:deck.lineId,start:tick,last:tick-1};
    }
    if (plan?.chase) {
      if (plan.last+1!==tick || plan.target!==foe.id || tick-plan.start>40 ||
          !self.grounded || (self.lineId!==plan.floor && self.lineId!==plan.deck) ||
          !['RSI_WAIT','RSI_WALK'].includes(self.state) || foe.wayOfSword?.state===-2 ||
          side!==plan.side || gap>500) return reset();
      plan.last=tick;
      const t=Math.max(0,5/60-foe.hitStop);
      const contact=dy+foe.vy*t-2000*t*(t+1/60);
      if (self.facing!==side || gap>245 || foe.vy>=0 || contact>160)
        return [side>0?'RIGHT':'LEFT'];
      if (contact<20 || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
      reset();
      return ['Z'];
    }
    if (!plan) {
      // When a core lift peaks just below an overhead floor, the knight
      // snaps onto it at the apex. Rise in place, let Z hit as the feet
      // meet that floor, then jab on landing before the stagger expires.
      if (foe.professionId==='LK' && elapsed<=32 && foe.wayOfSword?.state!==-2 &&
          self.grounded && self.lineId!=null && self.state==='RSI_WAIT' &&
          !self.buffControls?.jumpBlock && !self.canNotJumpTime && !previous.includes('UP') &&
          gap>=100 && gap<=185 && dx*self.facing>0 && dy>=145 && dy<=190 &&
          foe.vy>=670 && foe.vy<=730 && Math.abs(foe.vx)<=210 &&
          foe.hitStop>2/60 && foe.hitStop<=3/60) {
        const apex=foe.y+foe.vy*foe.vy/8000;
        const shelf=surfaceBelow(map,foe.x,apex+40,self.z,25);
        if (normalFloor(shelf) && shelf.start[1]-self.y>=230 && shelf.start[1]-self.y<=255 &&
            Math.abs(shelf.start[1]-shelf.end[1])<=4 && Math.abs(shelf.start[1]-apex)<=20 &&
            [self.x,foe.x+foe.vx*.1].every(x=>surfaceBelow(map,x,apex+40,self.z,25)===shelf)) {
          plan={shelf:shelf.lineId,target:foe.id,start:tick,last:tick};
          return ['UP'];
        }
      }
      // The core can lift someone through a platform from below. Waiting
      // to see feet above the platform misses the grounded jab window.
      if (elapsed<=32 && self.grounded && self.lineId!=null && self.state==='RSI_WAIT' &&
          self.canNotAttackTime<=0 && !previous.includes('Z') && foe.vy>=450 && foe.vy<=800 &&
          dy>=-95 && dy<0 && gap>=55 && gap<=185 && dx*self.facing>0 &&
          foe.hitStop<=3/60 && Math.abs(foe.vx)<=220 &&
          surfaceBelow(map,foe.x,self.y+30,self.z,25)?.lineId===self.lineId)
        return ['Z'];
      if (elapsed>32 || !self.grounded || self.lineId==null || self.state!=='RSI_WAIT' ||
          self.lineId!==foe.lastTouchLineId || dy<145 || dy>375 || gap>265 ||
          foe.vy<=0 || foe.vy>800 || Math.abs(foe.vx)>250 || self.canNotAttackTime>0) return null;
      // Jump Z leaves RF aloft after the victim recovers. For a lower
      // core lift, bring the jump down early and let X meet the ascent.
      // A delayed core lift starts low while the knight is still in
      // hit stop. Brake immediately, but let X meet the rising body.
      const delayedLift=foe.professionId==='LK' && dy<175 && gap>=85 && gap<=145 &&
        dx*self.facing>0 && foe.hitStop>3/60 && foe.vx*self.facing>0 &&
        surfaceBelow(map,foe.x,foe.y+foe.vy*foe.vy/8000+25,self.z,25)?.lineId===self.lineId;
      const lowSpike=(delayedLift || dy>=200 && dy<300 && gap<=215) && foe.vy>=600 && foe.wayOfSword?.state!==-2;
      const turn=dx*self.facing<0 && gap>=15 && gap<=85 && dy>=205 && dy<=350 &&
        foe.vx*self.facing>0 && foe.vy>=600 && !(foe.professionId==='LK' && foe.wayOfSword?.state===-2);
      // Body separation can push an overlapping opponent onto a higher
      // shelf before X becomes active. Keep the grounded turn in that case.
      const spike=(turn || (lowSpike || dy>=300 && gap<=140) && dx*self.facing>0) &&
        (gap>=70 || surfaceBelow(map,self.x+Math.sign(dx)*70,foe.y+foe.vy*foe.vy/8000+12,self.z,25)?.lineId===self.lineId) &&
        !self.buffControls?.jumpBlock &&
        self.canNotJumpTime<=0 && !previous.includes('UP');
      // A short core lift in front of RF gives time to step back and
      // meet the descent. Walking straight through turns a jab into a
      // chase after the opponent is already free to jump.
      const settle=foe.professionId==='GM' && foe.wayOfSword?.state!==-2 &&
        dx*self.facing>0 && gap>=80 && gap<=130 && dy>=150 && dy<200 &&
        foe.vy>=600 && foe.vx*self.facing>0 && foe.cooldowns?.[28218]>1 &&
        surfaceBelow(map,self.x-self.facing*150,self.y+35,self.z,25)?.lineId===self.lineId;
      if (!spike && !settle && dx*self.facing>=0) return null;
      // Keep jump Z for an overlap with no reliable turn direction.
      if (!spike && gap<=85 && foe.professionId==='LK') return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      // The short lift brakes horizontally during the jump. Extending
      // its current velocity for the entire chase would overshoot the lip.
      const drift=delayedLift ? foe.vx*Math.abs(foe.vx)/4000 : foe.vx*.3;
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
          ![foe.x,self.x,foe.x+drift].every(x=>surfaceBelow(map,x,foe.y+35,self.z,25)===floor))
        return null;
      // If body separation would push GM onto a shelf, a vertical
      // jump gives her a landing cancel before even the first slash.
      const cross=turn && !spike && foe.professionId==='GM' && foe.wayOfSword?.state!==-2 &&
        !foe.hitStop && gap<=45 && dy<=235 && !self.buffControls?.dashBlock &&
        !self.buffControls?.jumpBlock && self.canNotJumpTime<=0 &&
        !previous.includes('UP') && !previous.includes(side>0?'RIGHT':'LEFT') &&
        surfaceBelow(map,self.x+side*235,self.y+40,self.z,25)===floor &&
        surfaceBelow(map,foe.x,foe.y+foe.vy*foe.vy/8000+12,self.z,25)===floor;
      plan={target:foe.id,floor:self.lineId,side,cross,settle,backstep:settle || gap<85,start:tick,last:tick-1,spike,lowSpike,delayedLift,turn};
    }
    if (plan.last+1!==tick || plan.target!==foe.id || tick-plan.start>38 ||
        self.grounded && self.lineId!==plan.floor || gap>285) return reset();
    plan.last=tick;
    const forward=plan.side>0?'RIGHT':'LEFT';
    // The core can lift an overlapping GM through a shelf on the turn.
    // A grounded turn loses two frames to Walk, letting her cast on
    // touchdown. Rise first, pass her shoulder and turn Z back to the deck.
    if (plan.turn && !plan.spike && !plan.cross && foe.professionId==='GM' &&
        elapsed<=28 && self.state==='RSI_WAIT' && self.grounded &&
        !self.buffControls?.jumpBlock && !self.canNotJumpTime && !self.canNotAttackTime &&
        !previous.includes('UP') && gap<=45 && dy>=215 && dy<=255 &&
        foe.vy>=520 && foe.vy<=710 && Math.abs(foe.vx)<220 && foe.wayOfSword?.state!==-2) {
      const apex=foe.y+foe.vy*foe.vy/8000;
      const shelf=surfaceBelow(map,foe.x,apex+25,self.z,25);
      if (normalFloor(shelf) && Math.abs(shelf.start[1]-shelf.end[1])<=5 &&
          shelf.start[1]-self.y>=235 && shelf.start[1]-self.y<=270 &&
          [-75,110].every(d=>surfaceBelow(map,self.x+plan.side*d,apex+25,self.z,25)===shelf)) {
        // Strong Iron Body is legal during the stagger. An airborne
        // slash cannot be cancelled into Shadow Step once it arms.
        const guard=foe.loadout?.find(s=>s?.skillId===28218);
        const cost=guard?.branchId==='memo-27'?102:120;
        if (guard && !(foe.cooldowns?.[28218]>.7) && foe.mp+16>=cost) {
          if (foe.lastTouchLineId===shelf.lineId && !foe.hitStop &&
              dx*self.facing>0 && !(foe.cooldowns?.[28218]>0) && foe.mp>=cost &&
              [400,800,1200,1600].every(d=>surfaceBelow(map,self.x+self.facing*d,
                self.y+35,self.z,25)?.lineId===self.lineId)) {
            const exit=step?.();
            if (exit) { reset(); return exit; }
          }
        } else if (tick===plan.start && gap<=28 && dy<=230 && foe.hitStop>1/60 &&
            foe.hitStop<=2/60 && foe.vy>=680 && Math.abs(foe.vx)>=150) {
          plan={shelf:shelf.lineId,target:foe.id,start:tick,last:tick,across:plan.side};
          return ['UP'];
        }
      }
    }
    if (plan.cross) {
      // Moving through on a low dash jump keeps the victim on the
      // lower deck. Turn as soon as we touch down, then jab on descent.
      const age=tick-plan.start;
      if (age>21 || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          foe.hitStop || foe.wayOfSword?.state===-2) return reset();
      if (age===0) return [forward];
      if (age===1 && self.state==='RSI_WALK') return [];
      if (age===2 && self.state==='RSI_WAIT') return [forward];
      if (age===3 && self.state==='RSI_DASH' && !self.canNotJumpTime) return [forward,'UP'];
      if (!self.grounded && self.state==='RSI_DASH_JUMP') return age<7 ? [forward] : ['DOWN'];
      if (age<7 || !self.grounded || dx*plan.side>=0 || gap>230) return reset();
      if (self.facing===plan.side) return [plan.side>0?'LEFT':'RIGHT'];
      if (self.state==='RSI_WALK' || self.canNotAttackTime>0 || previous.includes('Z')) return [];
      if (self.state!=='RSI_WAIT' || foe.vy>=0 || dy<145 || dy>270) return reset();
      reset();
      return ['Z'];
    }
    if (plan.spike) {
      if (plan.turn && plan.jump==null) {
        // Release the turn before jumping. Up on the walking tick can
        // just return to Wait, losing most of the remaining air stun.
        if (tick===plan.start) return [forward];
        if (self.facing!==plan.side || dx*plan.side<0 || tick-plan.start>3 ||
            !self.grounded || self.canNotJumpTime>0) return reset();
        if (self.state==='RSI_WALK') return [];
        if (self.state!=='RSI_WAIT' || previous.includes('UP')) return reset();
      }
      if (plan.jump==null) {
        plan.jump=tick;
        return ['UP'];
      }
      if (self.state!=='RSI_JUMP_UP' || self.buffControls?.jumpBlock) return reset();
      const brakeTicks=plan.turn || plan.delayedLift ? 9 : plan.lowSpike ? 4 : 0;
      if (tick-plan.jump<brakeTicks) return ['DOWN'];
      if (dy<=260 && !previous.includes('X') && !self.canNotAttackTime) {
        plan.strike=tick;
        return ['DOWN','X'];
      }
      return tick-plan.jump<4 ? [] : ['DOWN'];
    }
    if (!self.grounded || !['RSI_WALK','RSI_WAIT','RSI_DASH_END','RSI_DASH'].includes(self.state)) return reset();
    const back=plan.side>0?'LEFT':'RIGHT';
    if (plan.backstep && tick-plan.start<(plan.settle?11:7) && gap<(plan.settle?210:120) && foe.vy>0 &&
        surfaceBelow(map,self.x-plan.side*125,self.y+35,self.z,25)?.lineId===plan.floor)
      return [back];
    plan.backstep=false;
    if (self.facing!==plan.side) return [forward];
    const t=Math.max(0,6/60-foe.hitStop);
    const contact=dy+foe.vy*t-2200*t*(t+1/60);
    if (contact>(gap<45?35:145) || foe.vy>=0) return gap>110 ? [forward] : [];
    if (contact<0 || dx*plan.side< -50 || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
    if (foe.professionId==='LK') plan.jab=tick;
    else reset();
    return ['Z'];
  }
  return {keys,reset};
}
