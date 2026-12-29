import {normalFloor,surfaceBelow,joinedFloor} from './sparring-lane-navigation.mjs';

// When a falling target is just under a floating shelf, slash during
// the ascent and brake immediately so the jab starts on the shelf.
function underShelf(self,foe,map) {
  // Leave room for the MP gained before ZZ. Strong Iron Body can
  // interrupt this route even while GM is taking damage.
  if (foe.mp+32>=102) return null;
  const stop=foe.sourceStopQueues?.world?.at(-1),dir=self.facing;
  if (self.state!=='RSI_JUMP_UP' || self.grounded || self.vy<1190 || self.vy>1340 ||
      self.vx*dir<465 || self.vx*dir>570 || self.canNotAttackTime>0 || self.downForce ||
      !(self.awakening?.remaining>0) || foe.state!=='RSI_JUMP_DOWN' || foe.grounded ||
      foe.facing!==-dir || foe.vy>=0 || stop?.sourceId!==self.id ||
      Math.min(stop.remaining,foe.worldStop)<24/60 || Math.abs(self.z-foe.z)>20) return null;
  const gap=(foe.x-self.x)*dir;
  if (gap<190 || gap>245 || Math.abs(self.y-foe.y)>18) return null;
  const shelf=surfaceBelow(map,self.x,self.y+130,self.z,20);
  if (!normalFloor(shelf) || Math.abs(shelf.start[1]-shelf.end[1])>6 ||
      Math.abs(shelf.start[1]-self.y-100)>15 || Math.abs(shelf.start[1]-foe.y-95)>15 ||
      ![foe.x,foe.x+dir*40].every(x=>surfaceBelow(map,x,self.y+130,self.z,20)===shelf)) return null;
  return shelf.lineId;
}

// At the top of a downhill ramp the opponent can land and roll
// before a normal jump slash finishes. Check where the blade will
// meet a stopped rising knight, then brake through the descent.
export function createFrozenCrestFall() {
  let fall,shelf;
  function reset() {fall=shelf=null;return null;}
  function keys(self,foe,map,tick,events) {
    if (shelf || self.state==='RSI_JUMP_UP' && foe.professionId==='GM') {
      if (!map?.lines || self.skillId!=null || self.worldStop || self.inputLock || self.hitStop ||
          self.buffControls?.inputBlock || self.buffControls?.attackBlock || foe.skillId!=null ||
          foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.hp<=0) return reset();
      if (!shelf) {
        const deck=underShelf(self,foe,map);
        if (deck!=null) {
          shelf={deck,start:tick,target:foe.id,origin:foe.stateSerial};
          return ['Z'];
        }
      } else {
        if (foe.id!==shelf.target || tick-shelf.start>16 || foe.superArmor || foe.knockdown?.activated) return reset();
        if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.origin?.state==='RSI_JUMP_COMBO_Z' && e.amount>0 && !e.guarded && !e.countered))
          shelf.hit=foe.stateSerial;
        if (shelf.hit!=null ? foe.stateSerial!==shelf.hit || foe.state!=='RSI_DAMAGE_AIR_SMALL' :
            foe.stateSerial!==shelf.origin || !foe.worldStop) return reset();
        if (!self.grounded && self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
        const jab=shelf.hit!=null && self.state==='RSI_JUMP_LANDING' && self.lineId===shelf.deck &&
          self.canNotAttackTime<=0 && (foe.x-self.x)*self.facing>0 && Math.abs(self.x-foe.x)<=195;
        reset();
        return jab?['Z']:null;
      }
    }
    if (!fall && (self.state!=='RSI_JUMP_COMBO_Z' || self.stateTime!==0)) return null;
    if (self.state!=='RSI_JUMP_COMBO_Z' || self.grounded || !map?.lines ||
        self.lastTouchLineId==null || !(self.awakening?.remaining>0) || self.skillId!=null ||
        self.inputLock || self.worldStop || self.hitStop || self.buffControls?.inputBlock ||
        foe.professionId!=='LK' || foe.grounded || foe.skillId!=null || foe.wayOfSword?.state===-2 ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || Math.abs(foe.z-self.z)>20) return reset();
    const dir=self.facing,stop=foe.sourceStopQueues?.world?.at(-1);
    const held=foe.worldStop>0 && stop?.sourceId===self.id && stop.remaining>0;
    if (!fall) {
      if (!held || foe.worldStop<6/60 || self.lastTouchLineId!==foe.lastTouchLineId ||
          !['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(foe.state) || foe.downForce ||
          foe.vy<=0 || foe.vx*dir>=0 || foe.facing!==-dir || self.vx*dir<380 || self.vy<=0) return null;
      const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
          Math.abs(floor.start[2]-floor.end[2])>20) return null;
      const slope=joinedFloor(map,floor,dir),lip=floor[dir>0?'end':'start'];
      if (!normalFloor(slope) || lip[1]-slope[dir>0?'end':'start'][1]<180 ||
          ![self,foe].every(a=>surfaceBelow(map,a.x,a.y+20,a.z,20)===floor)) return null;
      // Five ticks of air braking at 2000 horizontal and 8000 vertical.
      const gap=(foe.x-self.x)*dir-(self.vx*dir-100)*5/60;
      const height=foe.y-self.y-(self.vy-400)*5/60;
      const room=(lip[0]-foe.x)*dir;
      if (gap<135 || gap>275 || height< -100 || height>105 || room<0 || room>220) return null;
      // Preserve the existing pickup when both the push and jab fit
      // on the flat. Start early at the lip or at full blade extension.
      if (room>65 && !(gap>220 && height>25)) return null;
      fall={tick,deck:floor.lineId,target:foe.id,swing:self.stateSerial,jump:foe.stateSerial};
    }
    if (tick-fall.tick>32 || fall.deck!==self.lastTouchLineId || fall.target!==foe.id ||
        fall.swing!==self.stateSerial) return reset();
    if (fall.hit==null && events.some(e=>e.type==='hit' && e.actorId===self.id &&
        e.targetId===foe.id && e.origin?.kind==='character' && e.origin.state===self.state &&
        e.amount>0 && !e.guarded && !e.countered)) fall.hit=foe.stateSerial;
    if (fall.hit==null ? !held || foe.stateSerial!==fall.jump :
        foe.stateSerial!==fall.hit || foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
    return ['DOWN'];
  }
  return {keys,reset};
}

// Integrate the observed 2000 units/s² horizontal braking of a jump
// slash at the simulation input rate. Clamp the last step at rest.
function bladeDrift(speed) {
  const steps=Math.floor(speed*60/2000);
  return (speed-1000*(steps+1)/60)*steps/60;
}

// A narrow overhead swing against a rising dash jump can miss if
// started below GM. Begin on the way up, once the feet have cleared
// hers, and fast fall through the blade's active frames.
function earlyRisingSlash(self,foe,map,previous) {
  if (foe.professionId!=='GM' || foe.grounded || foe.state!=='RSI_DASH_JUMP' ||
      foe.vy<=0 || foe.vx*self.facing>=0 || self.grounded ||
      !(self.awakening?.remaining>0) || self.lastTouchLineId==null ||
      self.lastTouchLineId!==foe.lastTouchLineId || self.skillId!=null || foe.skillId!=null ||
      self.hp<=0 || foe.hp<=0 || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
      self.inputLock || self.hitStop || self.worldStop || foe.invincible || foe.forceInvincible ||
      foe.superArmor || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
      !(foe.worldStop>0) || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      Math.abs(self.z-foe.z)>25 || !map?.lines) return null;
  const ahead=(foe.x-self.x)*self.facing;
  if (ahead<45 || ahead>100 || Math.abs(self.vx)>300) return null;
  if (self.state==='RSI_JUMP_COMBO_Z' && (previous.includes('Z') || previous.includes('DOWN')))
    return ['DOWN'];
  if (self.state!=='RSI_JUMP_UP' || self.canNotAttackTime>0 || previous.includes('Z') ||
      self.vy<700 || self.vy>1150 || self.y-foe.y<78 || self.y-foe.y>110 ||
      foe.worldStop<18/60) return null;
  const floor=surfaceBelow(map,self.x,self.y+30,self.z,25);
  if (!normalFloor(floor) || floor.lineId!==self.lastTouchLineId ||
      Math.abs(floor.start[1]-floor.end[1])>8 || foe.y-floor.start[1]<130 || foe.y-floor.start[1]>190 ||
      surfaceBelow(map,foe.x+self.facing*95,self.y+30,self.z,25)!==floor) return null;
  return ['Z'];
}

// A jump Z can reach well past the standing blade. On confirmed
// contact, finish the descent over the opponent's floor and let
// the landing jab advance into the last part of the gap.
export function createRavenLandingJab(reactionLeft) {
  let catchState,rising,lip;
  function reset() {lip=rising=catchState=null;return null;}
  function keys(self,foe,map,tick,previous,events,stop) {
    // A spike can push the knight off a short ledge. A vertical jump Z
    // keeps the target on our level without buying a second screen stop.
    if (lip || self.state==='RSI_WAIT' && foe.state==='RSI_DASH_JUMP_COMBO_ZZ') {
      const dir=self.facing,gap=(foe.x-self.x)*dir;
      const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
      if (!map?.lines || !(self.awakening?.remaining>0) || self.hp<=0 || foe.hp<=0 ||
          self.skillId!=null || foe.skillId!=null || self.worldStop || self.inputLock ||
          self.hitStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
          foe.professionId!=='LK' || foe.superArmor || foe.invincible || foe.forceInvincible ||
          foe.manaBreak?.pendingDown || foe.knockdown?.activated || foe.wayOfSword?.state===-2 ||
          Math.abs(self.z-foe.z)>20) return reset();
      if (!lip) {
        const height=foe.y-self.y;
        if (!frozen || foe.worldStop<12/60 || !self.grounded || foe.grounded || foe.facing!==-dir ||
            self.canNotAttackTime || self.canNotJumpTime || self.buffControls?.jumpBlock ||
            previous.includes('UP') || Math.abs(self.vx)>60 || foe.vy>=0 ||
            gap<40 || gap>125 || height<135 || height>195) return null;
        const floor=surfaceBelow(map,self.x,self.y+25,self.z,20);
        const room=((dir>0?floor?.end:floor?.start)?.[0]-foe.x)*dir;
        if (!normalFloor(floor) || floor.lineId!==self.lineId || foe.lastTouchLineId!==self.lineId ||
            room<40 || room>115 || Math.abs(floor.start[1]-floor.end[1])>6 ||
            surfaceBelow(map,foe.x,foe.y+20,foe.z,20)!==floor) return null;
        lip={dir,floor:self.lineId,start:tick,target:foe.id,contact:false};
        return ['UP'];
      }
      if (lip.target!==foe.id || tick-lip.start>46 || dir!==lip.dir || gap<15 || gap>195)
        return reset();
      if (tick===lip.start+1) return frozen && self.state==='RSI_JUMP_UP' && !self.canNotAttackTime ?
        ['DOWN','Z']:reset();
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_Z'))
        lip.contact=true;
      if (!frozen && !(lip.contact && foe.state.startsWith('RSI_DAMAGE_'))) return reset();
      if (!self.grounded) return self.state==='RSI_JUMP_COMBO_Z'?['DOWN']:reset();
      if (!lip.contact || self.lineId!==lip.floor || self.canNotAttackTime ||
          !['RSI_JUMP_COMBO_Z','RSI_JUMP_LANDING','RSI_WAIT','RSI_COMBO_Z'].includes(self.state))
        return reset();
      return previous.includes('Z')?[]:['Z'];
    }
    if (!catchState && (self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_COMBO_Z')) {
      const early=earlyRisingSlash(self,foe,map,previous);
      if (early && (early[0]==='Z' || rising?.target===foe.id && rising.tick===tick-1)) {
        rising={target:foe.id,tick};
        return early;
      }
    }
    if (!catchState && stop?.tick!==tick-1 && self.state!=='RSI_JUMP_UP') return null;
    if (foe.professionId!=='LK' || !(self.awakening?.remaining>0) || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.inputLock || self.hitStop || self.worldStop || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.superArmor || foe.invincible || foe.forceInvincible ||
        foe.wayOfSword?.state===-2 || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
        foe.knockdown?.activated) return reset();
    const dir=self.facing, gap=(foe.x-self.x)*dir;
    if (!catchState && self.state==='RSI_JUMP_UP') {
      // On the last rising tick before reaching a shelf, releasing
      // forward can put the end of the jump slash short of the lip.
      const speed=self.vx*dir, owner=foe.sourceStopQueues?.world?.at(-1);
      if (foe.state!=='RSI_JUMP_DOWN' || foe.grounded || foe.vy>=0 ||
          owner?.sourceId!==self.id || !(Math.min(owner.remaining,foe.worldStop)>=12/60) ||
          self.vy<750 || self.vy>1400 || speed<425 || speed>625 || self.canNotAttackTime>0 ||
          gap<260 || gap>310 || foe.y-self.y<45 || foe.y-self.y>85 ||
          previous.includes('Z') || Math.abs(self.z-foe.z)>25) return null;
      const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
      if (!normalFloor(deck) || deck.lineId!==foe.lastTouchLineId || deck.lineId===self.lastTouchLineId ||
          Math.abs(deck.start[1]-deck.end[1])>8 || Math.abs(deck.start[2]-deck.end[2])>25 ||
          Math.abs(self.y-deck.start[1])>55) return null;
      const lip=((dir>0?deck.start:deck.end)[0]-self.x)*dir;
      const glide=bladeDrift(speed);
      if (lip>glide && lip<glide+speed/60) {
        // Keep the first tick at normal gravity, then hold Down. At
        // the tick where horizontal drift reaches the lip, Raven's
        // feet must still clear the near edge.
        let n=1,x=speed/60;
        while (x<lip && n<20) {
          x+=Math.max(0,speed-n*2000/60)/60;
          n++;
        }
        const y=self.y+n*(self.vy-n*4000/60)/60;
        if (x<lip || y<(dir>0?deck.start:deck.end)[1]) return null;
        catchState={deck,dir,start:tick,target:foe.id,glide:true,jump:foe.stateSerial};
        return [dir>0?'RIGHT':'LEFT','Z'];
      }
      return null;
    }
    if (catchState?.glide && !catchState.swing) {
      if (tick!==catchState.start+1 || self.state!=='RSI_JUMP_COMBO_Z') return reset();
      catchState.swing=self.stateSerial;
    }
    if (catchState?.glide && tick-catchState.start<=10 && !self.grounded &&
        self.stateSerial===catchState.swing && self.state==='RSI_JUMP_COMBO_Z' &&
        catchState.target===foe.id && foe.stateSerial===catchState.jump && foe.worldStop>0 &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id) return ['DOWN'];
    if (!/^RSI_DAMAGE_(AIR_SMALL|SMALL_)/.test(foe.state)) return reset();
    // A lingering skill can launch the same target during this swing.
    // Only an actual jump Z confirms the transition to the landing jab.
    if (catchState?.glide && !catchState.confirmed) {
      if (self.state!=='RSI_JUMP_COMBO_Z' || self.stateSerial!==catchState.swing ||
          !events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.kind==='character' &&
            e.origin.state==='RSI_JUMP_COMBO_Z')) return reset();
      catchState.confirmed=true;
    }
    if (!catchState) {
      if (!stop || stop.target!==foe.id || stop.serial!==self.stateSerial ||
          self.state!=='RSI_JUMP_COMBO_Z' || previous.includes('DOWN') ||
          self.vx*dir<0 ||
          !events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_Z')) return null;
      const height=foe.y-self.y;
      const edge=Math.abs(self.z-foe.z)<25 && gap>=150 && gap<=270 && self.vy>=220 && self.vy<=850 &&
        height>=-100 && height<=75;
      const above=gap>=45 && gap<=100 && Math.hypot(gap,self.z-foe.z)<=120 && self.vy>=1150 && self.vy<=1350 &&
        height>=110 && height<=170 && foe.vy>0 && self.lastTouchLineId===foe.lastTouchLineId;
      if (!edge && !above) return null;
      const deck=surfaceBelow(map,foe.x,foe.y+25,foe.z,25);
      if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8 ||
          self.y-deck.start[1]<50 ||
          self.y-deck.start[1]>410 || foe.y-deck.start[1]>390 ||
          (above ? surfaceBelow(map,self.x,self.y+20,self.z,25)!==deck :
            Math.abs(deck.start[2]-deck.end[2])>25 || surfaceBelow(map,foe.x+dir*45,foe.y+20,foe.z,25)!==deck)) return null;
      catchState={deck,dir,above,start:tick,target:foe.id,swing:self.stateSerial,reaction:foe.stateSerial};
    }
    const {deck}=catchState;
    if (dir!==catchState.dir || catchState.target!==foe.id || tick-catchState.start>32 ||
        gap<30 || gap>275 || (foe.grounded ? foe.lineId!==deck.lineId :
          surfaceBelow(map,foe.x,foe.y+25,foe.z,25)!==deck)) return reset();
    if (!self.grounded) {
      if (self.state!=='RSI_JUMP_COMBO_Z' || self.stateSerial!==catchState.swing) return reset();
      if (surfaceBelow(map,self.x,self.y+10,self.z,25)===deck) return ['DOWN'];
      // Clear a narrow lip before pressing Down.
      if (self.vx*dir>0 && self.y>deck.start[1] &&
          surfaceBelow(map,self.x+dir*45,self.y,self.z,25)===deck) {
        const room=((dir>0?deck.start:deck.end)[0]-self.x)*dir;
        return catchState.glide || (room>0 && room<=bladeDrift(self.vx*dir) && self.y-deck.start[1]>40) ? ['DOWN'] : [];
      }
      return reset();
    }
    // A wounded knight with break resources may hold through a combo. At a shelf
    // entrance the jump slash can leave a full frontal stagger. Close
    // the gap during that stagger, varying the time of the next hit.
    // Leave five samples for the jab and five more before a legal Roll.
    const entry=(self.x-(dir>0?deck.start:deck.end)[0])*dir;
    if (self.lineId===deck.lineId && foe.grounded && foe.state==='RSI_DAMAGE_SMALL_FRONT' &&
        self.state==='RSI_JUMP_LANDING' && gap>150 && gap<=240 &&
        catchState.reaction===foe.stateSerial && entry>=0 && entry<=65 &&
        foe.hp<=foe.hpMax*.25 && foe.mp>=foe.manaBreak?.minimumCharge &&
        !foe.manaBreak.noDetonation && !foe.manaBreak.charge &&
        !catchState.above && !catchState.glide)
      catchState.walkReaction=foe.stateSerial;
    if (catchState.walkReaction!=null && catchState.walkReaction===foe.stateSerial &&
        tick-catchState.start<30 && self.lineId===deck.lineId && foe.grounded && foe.state==='RSI_DAMAGE_SMALL_FRONT' &&
        ['RSI_JUMP_LANDING','RSI_WALK'].includes(self.state) && !self.canNotAttackTime &&
        gap>120 && gap<=240 && foe.vx===0 && Math.abs(self.z-foe.z)<25 &&
        reactionLeft?.(foe)>10/60)
      return [dir>0?'RIGHT':'LEFT'];
    if (catchState.above && self.lineId===deck.lineId &&
        (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WALK') &&
        foe.y-self.y>245 && foe.vy<0) return [dir>0?'RIGHT':'LEFT'];
    reset();
    if (self.lineId===deck.lineId && ['RSI_JUMP_LANDING','RSI_WALK'].includes(self.state) &&
        !previous.includes('Z') && !self.canNotAttackTime && gap<=240 &&
        foe.y-self.y<=330) return ['Z'];
    return null;
  }
  return {keys,reset};
}
