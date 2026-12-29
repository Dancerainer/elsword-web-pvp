import {hasEndurance} from './rf-sparring-endurance-route.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const sideKey=dir=>dir>0?'RIGHT':'LEFT';
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<8;
const room=(line,x,dir)=>((dir>0?line.end:line.start)[0]-x)*dir;

// On the last sliver of a lower platform, turning on the ground can
// walk RF into the gap. Take off vertically under an overlapping shelf,
// then turn into a departing runner while still rising.
function rearShelf(self,foe,map) {
  const dir=-self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  if (foe.professionId!=='GM' || foe.state!=='RSI_DASH' || foe.facing!==dir ||
      foe.vx*dir<500 || gap<55 || gap>135 || rise<225 || rise>255 ||
      Math.abs(foe.z-self.z)>20 || Math.abs(self.vx)>40) return null;
  const from=map.lines.find(l=>l.lineId===self.lineId);
  const top=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(from) || !flat(top) || room(from,self.x,dir)>25 || room(from,self.x,dir)<0 ||
      (dir>0?from.nextLine:from.beforeLine)>=0 ||
      room(top,self.x,-dir)<90 || room(top,foe.x,dir)<250 ||
      surfaceBelow(map,self.x,foe.y+20,self.z,20)!==top) return null;
  return {kind:'rearShelf',dir,landing:top.lineId};
}

function approach(self,foe,map) {
  const dx=foe.x-self.x,dz=foe.z-self.z,rise=foe.y-self.y;
  const gap=Math.hypot(dx,dz),dir=Math.sign(dx);
  const from=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(from)) return null;
  // A frozen dash slash has already passed the upper lip. Bring the
  // first Z down with it so RF can jab before the knight lands.
  if (foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP_COMBO_ZZ' && foe.vy<0 &&
      foe.facing===-dir && foe.vx*dir<0 && dir===self.facing && Math.abs(dz)<15 &&
      gap>=50 && gap<=105 && rise>=140 && rise<=185 && flat(from) &&
      room(from,foe.x,dir)>=100 && room(from,self.x,-dir)>=45 &&
      [self.x,foe.x].every(x=>surfaceBelow(map,x,self.y+320,self.z,20)===from))
    return {kind:'fallingSlash',dir,landing:from.lineId};
  // A target directly above a diagonal path needs height before the
  // spike. Moving forward can cross under the target during takeoff.
  if (foe.professionId==='GM' && foe.lastTouchLineId===self.lineId &&
      ['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state) && foe.vy< -400 &&
      rise>=285 && rise<=335 && gap>=10 && gap<=75 && dir &&
      Math.abs(dz)>8 && Math.abs(dz)<60 && Math.abs(self.vx)<40 &&
      room(from,self.x,dir)>35 && surfaceBelow(map,self.x,self.y+220,self.z,20)===from)
    return {kind:'overhead',dir,landing:self.lineId,turnFirst:dir!==self.facing && gap>55};
  // An ascending LK at the very end of a deck can slip under the
  // higher lip. Cross before the collision pushes RF back, then cut
  // towards the lower lane instead of sending LK onto a third level.
  if (foe.professionId==='LK' && foe.state==='RSI_JUMP_UP' && flat(from) &&
      foe.lastTouchLineId===self.lineId && foe.wayOfSword?.state!==-2 &&
      gap>=12 && gap<=32 && Math.abs(dz)<12 && dir===-self.facing &&
      foe.vx*dir>150 && foe.vy>0 && foe.vy<520 && rise>=165 && rise<=205 &&
      room(from,foe.x,dir)>=0 && room(from,foe.x,dir)<=12 &&
      room(from,foe.x,-dir)>325 && (dir>0?from.nextLine:from.beforeLine)===-1) {
    const top=surfaceBelow(map,foe.x+70*dir,self.y+320,foe.z,20);
    if (flat(top) && top.start[1]-self.y>=225 && top.start[1]-self.y<=255 &&
        Math.abs(room(top,foe.x,-dir))<12 && room(top,foe.x,dir)>200)
      return {kind:'lip',dir,landing:top.lineId};
  }
  const gm=foe.professionId==='GM';
  // A low jump under a shelf leaves enough time for a running slash,
  // but walking the final gap lets the target rise past a ground Z.
  if (gm && flat(from) && foe.state==='RSI_JUMP_UP' && foe.lastTouchLineId===self.lineId &&
      foe.vy>1250 && Math.abs(foe.vx)<90 && dir===self.facing && gap>=480 && gap<=545 &&
      rise>=30 && rise<=90 && Math.abs(dz)<20 && room(from,foe.x,dir)>390 &&
      surfaceBelow(map,foe.x,foe.y+20,foe.z,20)===from) {
    const top=surfaceBelow(map,foe.x,self.y+300,foe.z,20);
    if (flat(top) && top.start[1]-self.y>=215 && top.start[1]-self.y<=265)
      return {kind:'lowRun',dir,landing:from.lineId};
  }
  const falling=gm && foe.state==='RSI_JUMP_DOWN' && foe.vy<0;
  const rushing=gm && foe.state==='RSI_DASH_JUMP';
  const inbound=foe.facing===-self.facing && foe.vx*self.facing<0;

  // Cross the seam before turning. A straight dive from the ramp
  // can hit the high floor, leaving the opponent above the jab.
  if (falling && inbound && dir===-self.facing && gap>=18 && gap<=65 &&
      rise>=230 && rise<=375 && Math.abs(dz)>12 && Math.abs(dz)<gap*.82 &&
      Math.abs(from.start[1]-from.end[1])>=65) {
    const top=joinedFloor(map,from,dir);
    if (flat(top) && top.lineId===foe.lastTouchLineId &&
        top.start[1]>=self.y && top.start[1]-self.y<32 &&
        surfaceBelow(map,foe.x,foe.y,foe.z,24)===top)
      return {kind:'turn',dir,landing:top.lineId};
  }
  // On a descending bend, meet an ascending dash jump on the
  // connected lower floor. The target is behind the starting facing.
  if (rushing && foe.vy>1200 && dir===-self.facing && foe.facing===self.facing &&
      foe.vx*dir<0 && gap>=240 && gap<=315 && rise>=65 && rise<=130 && Math.abs(dz)>gap*.5) {
    const lower=joinedFloor(map,from,dir);
    if (flat(lower) && lower.lineId===foe.lastTouchLineId &&
        self.y-lower.start[1]>=25 && self.y-lower.start[1]<=80 &&
        Math.abs(foe.x-(dir>0?lower.start:lower.end)[0])<=140)
      return {kind:'cross',dir,landing:lower.lineId};
  }
  // A jumper next to a platform can land on either level. On the
  // ramp both feet can reach the upper deck. At an overhanging lip
  // dive to the floor below before the victim reaches the rim.
  if (falling && inbound && dir===self.facing && gap>=300 && gap<=405 &&
      Math.abs(dz)<20 && rise>=200 && rise<=285 && foe.vy> -1100) {
    const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
    const top=surfaceBelow(map,foe.x,self.y+345,foe.z,25);
    if (flat(deck) && deck.lineId===foe.lastTouchLineId) {
      if (deck!==from && joinedFloor(map,from,dir)===deck && flat(top) &&
          top.start[1]-self.y>=240 && top.start[1]-self.y<=310 &&
          room(top,foe.x,-dir)>290 && room(top,foe.x,dir)>25)
        return {kind:'crest',dir,landing:top.lineId};
      const shelf=surfaceBelow(map,foe.x+dir*55,foe.y+45,foe.z,25);
      if (deck===from && flat(shelf) && shelf!==from && room(shelf,foe.x,-dir)<0 &&
          shelf.start[1]-self.y>=215 && shelf.start[1]-self.y<=255 &&
          rise>=250 && gap>=345 && room(deck,foe.x,dir)>285)
        return {kind:'under',dir,landing:from.lineId};
    }
  }
  if (!flat(from) || !inbound || Math.abs(dz)>24) return null;
  const deck=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
  if (!flat(deck) || deck.lineId!==foe.lastTouchLineId) return null;
  if (falling && gap<35 && rise>=175 && rise<=230 && foe.vy> -650 &&
      deck===from && room(deck,self.x,self.facing)>285)
    return {kind:'vertical',dir:self.facing,landing:from.lineId};
  if (dir!==self.facing) return null;
  // A low falling jump is already within standing Z's vertical reach.
  // Walking into range also leaves space at the lip for the next hit.
  if (rushing && foe.vy< -1200 && deck===from && rise>=110 && rise<=205 &&
      gap>=370 && gap<=465 && room(deck,foe.x,dir)>=145 && room(deck,foe.x,dir)<240)
    return {kind:'walk',dir,landing:from.lineId};
  // Land on the higher shelf before the target can act. The taller
  // step needs more lift and a longer walk under the ledge.
  const step=deck.start[1]-self.y;
  // Less than a body width of support on the near side will push RF
  // back to the lower floor. Cross underneath and turn over the lip.
  if (foe.professionId==='LK' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
      !self.buffControls?.dashBlock && step>=230 && step<=250 && rise>=310 && rise<=335 &&
      gap>=105 && gap<=155 && room(deck,foe.x,-dir)<70 && room(deck,foe.x,dir)>=140 &&
      room(from,self.x,dir)>gap+130 && [foe.x,foe.x+dir*120].every(x=>
        surfaceBelow(map,x,self.y+20,self.z,24)===from &&
        surfaceBelow(map,x,foe.y+25,self.z,24)===deck) &&
      surfaceBelow(map,foe.x-dir*70,foe.y+25,self.z,24)===from)
    return {kind:'underpass',dir,landing:deck.lineId};
  if (foe.state!=='RSI_JUMP_UP' || foe.vy<=0 || rise<step || rise>step+65 ||
      room(deck,foe.x,dir)<45 || room(deck,foe.x,-dir)<190) return null;
  if (foe.professionId==='RF' && gap>=205 && gap<=260 && step>=220 && step<=255 &&
      room(from,self.x,dir)>=250)
    return {kind:'shelf',dir,landing:deck.lineId};
  if (gm && gap>=405 && gap<=460 && step>=310 && step<=350 &&
      room(from,self.x,dir)>=165 && room(deck,foe.x,-dir)>=300)
    return {kind:'high',dir,landing:deck.lineId};
  return null;
}

// Endurance can become visible during the first hit. Do not leave a
// landing jab queued while GM is still in the damage animation.
function leaveEndurance(self,foe,map,tick,previous,exit) {
  if (!map?.lines || tick-exit.start>480 || foe.id!==exit.target || !hasEndurance(foe) ||
      self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.inputLock || self.hitStop ||
      self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      self.state.startsWith('RSI_DAMAGE_') || self.manaBreak?.pendingDown) return null;
  if (self.worldStop) return [];
  if (self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
  let away=Math.sign(self.x-foe.x)||exit.side;
  const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  if (gap<850) exit.feint=false;
  if (exit.cross) {
    if ((self.x-foe.x)*exit.cross>135) exit.cross=null;
    else away=exit.cross;
  }
  if (self.grounded) {
    let reach=retreatArc(map,self,away,.5)?.reach??0;
    if (gap>1380 || reach<280 && gap>780) exit.feint=true;
    if (exit.feint && gap>780) return [sideKey(-away)];
    // Start the turn while the pursuer still needs a long approach.
    // At closer range use the remaining runway before crossing.
    const turn=gap>850 && foe.vx*away>180?560:245;
    if (reach<turn) {
      const line=map.lines.find(l=>l.lineId===self.lineId);
      const lower=normalFloor(line) && clearDropDeck(map,line,away,620);
      if (!lower || self.y-lower.start[1]>400) {
        const back=retreatArc(map,self,-away,.5)?.reach??0;
        if (exit.cross || back<720 || self.buffControls?.jumpBlock) return null;
        exit.cross=away=-away;
        reach=back;
      }
    }
    const key=sideKey(away);
    if (self.state==='RSI_WALK' && previous.includes(key)) return [];
    if (self.state==='RSI_DASH' && reach>=685 && self.canNotJumpTime<=0 &&
        !self.buffControls?.jumpBlock && !previous.includes('UP')) return [key,'UP'];
  }
  return [sideKey(away)];
}

// With Destruction ready, the next strike against a grounded LK
// would arm his counter. After the confirmed ZZ, clear the lower
// lane in the same direction and take the far platform.
function crossAfterSpike(self,foe,map,tick,previous,events,route) {
  const {dir,top,base}=route,go=sideKey(dir);
  const dx=(self.x-foe.x)*dir;
  if (route.last!==tick-1 || tick-route.start>195 || route.map!==map || route.target!==foe.id ||
      self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.worldStop || self.hitStop ||
      self.inputLock || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
      self.buffControls?.dashBlock || self.facing!==dir || Math.abs(foe.z-self.z)>24 ||
      self.state.startsWith('RSI_DAMAGE_') || self.manaBreak?.pendingDown) return null;
  route.last=tick;
  if (!route.goal) {
    if (tick-route.start>28 || self.lineId!==top || foe.wayOfSword?.state!==-2 ||
        !foe.state.startsWith('RSI_DAMAGE_') || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || foe.superArmor || dx< -160 || dx>=0) return null;
    if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.state==='RSI_COMBO_ZZ' && e.amount>0 && !e.guarded && !e.countered)) return false;
    const floor=map.lines.find(l=>l.lineId===base);
    if (!flat(floor) || room(floor,self.x,dir)<2200 ||
        ![0,500,1000,1500,2000].every(d=>surfaceBelow(map,self.x+dir*d,floor.start[1]+30,self.z,24)===floor))
      return null;
    const far=surfaceBelow(map,self.x+dir*2100,self.y+35,self.z,24);
    if (!flat(far) || far.lineId===top || Math.abs(far.start[1]-self.y)>8 ||
        room(far,self.x+dir*2100,dir)<120 || Math.abs(far.start[2]-far.end[2])>24) return null;
    route.goal=far;
  }
  if (self.state==='RSI_COMBO_ZZ' && self.lineId===top) return [];
  if (room(route.goal,self.x,dir)<=25) return null;
  if (self.state==='RSI_DASH_JUMP' && self.vx*dir>0) return [go];
  if (!self.grounded) return null;
  // Continue into the platform before turning. Turning at its lip
  // exposes the feet to an incoming dash slash from the lower lane.
  if (self.lineId===route.goal.lineId) return self.state==='RSI_DASH'?[go]:null;
  if (self.lineId===top) {
    if (foe.lineId!==base || dx< -165 || dx>0) return null;
    if (self.state==='RSI_WAIT') return [go];
    if (self.state==='RSI_WALK' && previous.includes(go)) return [];
  } else if (self.lineId!==base || dx<250 || room(route.goal,self.x,-dir)> -95) return null;
  if (self.state!=='RSI_DASH') return null;
  if (self.lineId===base && self.vx*dir>1000) return [go];
  const edge=-room(route.goal,self.x,-dir);
  if (self.lineId===base && edge<385 && edge>190) return [go];
  return self.canNotJumpTime>0 || Math.abs(self.vx)<600?[go]:[go,'UP'];
}

// The first actionable sample selects a reachable floor. Only continue
// while the same stop or our own confirmed hit holds the opponent.
export function createFrozenLanding() {
  let plan,awakening,exit,watch,cross;
  function reset() {plan=null;awakening=null;exit=null;watch=null;cross=null;return null;}
  function keys(self,foe,map,tick,previous,events,opening) {
    if (cross) {
      const input=crossAfterSpike(self,foe,map,tick,previous,events,cross);
      if (input===null) cross=null;
      else if (input!==false) return input;
    }
    if (watch && (tick-watch.start>28 || foe.id!==watch.target)) watch=null;
    if (!exit && (plan?.swing && plan.target===foe.id || watch) && hasEndurance(foe)) {
      exit={side:Math.sign(self.x-foe.x)||-self.facing,start:tick,target:foe.id};
      plan=null;
      watch=null;
    }
    // Yield to the defensive controller while being hit. If GM is
    // still armed on recovery, do not restart pressure into the shield.
    if (exit && exit.target===foe.id && hasEndurance(foe) && tick-exit.start<=480 &&
        (self.hitStop || self.inputLock || self.state.startsWith('RSI_DAMAGE_'))) return null;
    if (exit) return leaveEndurance(self,foe,map,tick,previous,exit)??reset();
    // A passive hit can clear the ordinary opening flag during the flash.
    // The transition is still observable. Check ownership again below.
    const released=awakening===tick-1;
    awakening=self.state==='RSI_HYPER_MODE'?tick:null;
    if (!plan && ((!opening && !released) || previous.length || !self.grounded || self.state!=='RSI_WAIT')) return null;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || !(self.awakening?.remaining>0) ||
        self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.buffControls?.jumpBlock || foe.skillId!=null || foe.invincible ||
        foe.forceInvincible>0 || foe.superArmor || foe.knockdown?.activated ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || hasEndurance(foe)) return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const held=stop?.sourceId===self.id && stop.remaining>0 && foe.worldStop>0;
    if (!plan) {
      if (!held || Math.min(stop.remaining,foe.worldStop)<35/60 ||
          self.canNotAttackTime>0 || self.canNotJumpTime>0) return null;
      const route=foe.grounded?rearShelf(self,foe,map):approach(self,foe,map);
      if (!route) return null;
      plan={...route,target:foe.id,jump:foe.stateSerial,from:self.lineId,start:tick,last:tick-1};
    }
    const {kind,dir,landing}=plan;
    const age=tick-plan.start,forward=sideKey(dir);
    if (age>50 || plan.last!==tick-1 || plan.target!==foe.id) return reset();
    plan.last=tick;
    if (plan.swing!=null && plan.hit==null && events.some(e=>e.type==='hit' &&
        e.actorId===self.id && e.targetId===foe.id && e.amount>0 && !e.guarded &&
        !e.countered && e.origin?.kind==='character' && e.origin.state===plan.swing))
      plan.hit=foe.stateSerial;
    const moved=kind==='rearShelf'?(!foe.grounded || foe.lineId!==landing):foe.grounded;
    if (plan.hit==null ? !held || foe.stateSerial!==plan.jump || moved :
        foe.stateSerial!==plan.hit || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
    const gap=Math.hypot(foe.x-self.x,foe.z-self.z),rise=foe.y-self.y;
    if (self.grounded) {
      if (plan.swing!=null) {
        // At the top of the ramp the target can still be rising
        // through the floor. The standing slash reaches below the lip.
        const behind=(foe.x-self.x)*self.facing< -5;
        if (kind==='overhead' && self.state==='RSI_JUMP_LANDING' && plan.hit!=null &&
            self.lineId===landing && gap<195 && rise>=-35 && rise<230 && !self.canNotAttackTime) {
          if (!plan.waited) {plan.waited=true;return [];}
          reset();watch={start:tick,target:foe.id};
          return behind?[sideKey(-self.facing),'Z']:['Z'];
        }
        const jab=plan.hit!=null && self.lineId===landing && (kind==='lowRun'?self.state==='RSI_DASH_JUMP_LANDING':self.state==='RSI_JUMP_LANDING') &&
          !self.canNotAttackTime && (!behind || kind==='turn' && gap<45) && gap<265 &&
          rise>=(kind==='lip'?-100:kind==='crest' && foe.vy>0?-45:-30) && rise<=(kind==='under'?300:245) &&
          !previous.includes('Z');
        if (kind==='underpass' && jab && foe.wayOfSword?.state!==-2) {
          // Let the spike carry LK over the lip. A premature Z pins
          // RF on top while his opponent falls outside ZZ's reach.
          if (foe.state==='RSI_DAMAGE_AIR_DOWN' && rise>10 && (foe.vy> -500 || rise>52)) return [];
        }
        const base=plan.from;
        reset();
        if (!jab) return null;
        if (kind==='underpass' && foe.wayOfSword?.state===-2)
          cross={dir:self.facing,top:landing,base,target:foe.id,start:tick,last:tick,map};
        if (foe.professionId==='GM') watch={start:tick,target:foe.id};
        return behind?[sideKey(-self.facing),'Z']:['Z'];
      }
      if (kind==='lowRun') {
        if (self.lineId!==landing || self.buffControls?.dashBlock || self.canNotJumpTime>0 ||
            self.facing!==dir || age>25 || gap<200) return reset();
        if (self.state==='RSI_WALK' && previous.includes(forward)) return [];
        if (self.state==='RSI_WAIT' && !previous.length) return [forward];
        if (self.state!=='RSI_DASH') return reset();
        return gap>315?[forward]:[forward,'UP'];
      }
      if (kind==='underpass') {
        if (self.lineId!==plan.from || self.buffControls?.dashBlock || self.canNotJumpTime>0 ||
            age>10 || self.facing!==dir || (foe.x-self.x)*dir<65) return reset();
        if (self.state==='RSI_WALK' && previous.includes(forward)) return [];
        if (self.state==='RSI_WAIT' && !previous.length) return [forward];
        if (self.state!=='RSI_DASH') return reset();
        return gap>119?[forward]:[forward,'UP'];
      }
      if (self.lineId!==plan.from || age>27 || !['RSI_WAIT','RSI_WALK'].includes(self.state) ||
          self.canNotJumpTime>0) return reset();
      if (kind==='walk') {
        if (gap>280) return [forward];
        reset();
        watch={start:tick,target:foe.id};
        return ['Z'];
      }
      if (kind==='overhead') return plan.turnFirst?[forward,'UP']:['UP'];
      if (kind==='fallingSlash') return ['UP'];
      if (kind==='lip') return [forward,'UP'];
      if (kind==='vertical' || kind==='rearShelf') return ['UP'];
      const pickup=kind==='high'?355:kind==='crest'||kind==='under'?280:0;
      if (pickup?gap>pickup:kind!=='turn' && age<2) return [forward];
      return [forward,'UP'];
    }
    if (plan.swing!=null) {
      if (self.state!==plan.swing) return reset();
      if (kind==='overhead' || kind==='fallingSlash') return ['DOWN'];
      if (kind==='rearShelf') return [forward,'DOWN'];
      if (kind==='lowRun') return tick-plan.strike<=13?['DOWN']:[];
      if (kind==='lip') return tick-plan.strike<=9?['DOWN']:[];
      return ['turn','crest','under'].includes(kind) || tick-plan.strike<=8?['DOWN']:[];
    }
    if (kind==='lowRun') {
      if (self.state!=='RSI_DASH_JUMP' || self.facing!==dir || self.canNotAttackTime>0 ||
          self.vy<=0 || Math.min(stop.remaining,foe.worldStop)<9/60) return reset();
      if (rise>28) return [forward];
      plan.swing='RSI_DASH_JUMP_COMBO_Z';
      plan.strike=tick;
      return [forward,'Z'];
    }
    if (kind==='underpass') {
      const past=(self.x-foe.x)*dir,back=sideKey(-dir);
      if (self.canNotAttackTime>0 || self.vy<=0 || past>145 ||
          Math.min(stop.remaining,foe.worldStop)<9/60) return reset();
      if (self.state==='RSI_DASH_JUMP' && self.facing===dir) {
        if (rise<100 && past<0) return reset();
        return past>=80?[back]:[forward];
      }
      if (self.state!=='RSI_JUMP_UP' || past<40) return reset();
      if (self.facing===dir) return [back];
      // Brake on the ascent. Let the blade reach LK just above the shelf.
      if (self.vy>230) return [back,'DOWN'];
      if (rise>0 || gap>105) return reset();
      plan.swing='RSI_JUMP_COMBO_X';
      plan.strike=tick;
      return ['DOWN','X'];
    }
    if (self.state!=='RSI_JUMP_UP' || self.canNotAttackTime>0 || self.vy<=0) return reset();
    if (kind==='lip') {
      const past=(self.x-foe.x)*dir;
      if (past< -24 || past>110 || age>16 || Math.min(stop.remaining,foe.worldStop)<12/60)
        return reset();
      if (self.facing===dir) return past>=0?[sideKey(-dir)]:[];
      if (past<35) return reset();
      // Swing as the jump reaches the frozen knight's feet.
      if (rise>18) return [];
      plan.swing='RSI_JUMP_COMBO_X';
      plan.strike=tick;
      return ['DOWN','X'];
    }
    if (kind==='overhead') {
      if (age>21 || gap>95 || Math.min(stop.remaining,foe.worldStop)<12/60) return reset();
      if (rise>60) return [];
      plan.swing='RSI_JUMP_COMBO_X';
      plan.strike=tick;
      return plan.turnFirst?['DOWN','X']:[forward,'DOWN','X'];
    }
    if (kind==='fallingSlash') {
      if (gap>130 || rise>165 || self.facing!==dir) return reset();
      plan.swing='RSI_JUMP_COMBO_Z';
      return ['DOWN','Z'];
    }
    if (kind==='rearShelf') {
      if ((foe.x-self.x)*dir<=0 || gap>150 || Math.min(stop.remaining,foe.worldStop)<8/60)
        return reset();
      if (self.facing!==dir || rise>115) return [forward];
      plan.swing='RSI_JUMP_COMBO_Z';
      plan.strike=tick;
      return [forward,'Z'];
    }
    const vertical=kind==='vertical';
    if (kind==='turn') {
      // Contact can stop the crossing a few units before the seam.
      // Reverse the spike at close range, then face the landing jab.
      if ((foe.x-self.x)*dir>15 || rise>125 || self.vy>1100) return [forward];
      plan.swing='RSI_JUMP_COMBO_X';
      plan.strike=tick;
      return [sideKey(-dir),'DOWN','X'];
    }
    // Check which side collision left open before pressing Z.
    const displaced=vertical && (foe.x-self.x)*dir< -30;
    const reach={vertical:displaced?-30:-75,cross:-115,high:110,shelf:190,crest:70,under:100}[kind];
    // Wait until late ascent over the crest. An earlier slash leaves
    // one free tick between the aerial hit and the landing jab.
    if (rise>reach || kind==='crest' && self.vy>1100) return vertical?[]:[forward];
    plan.swing='RSI_JUMP_COMBO_Z';
    plan.strike=tick;
    return displaced?[sideKey(-dir),'Z']:vertical?['Z']:[forward,'Z'];
  }
  return {keys,reset};
}
