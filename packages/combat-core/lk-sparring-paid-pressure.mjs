import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {pairedHopKeys} from './sparring-armor-standoff.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {verticalEscapeKeys} from './sparring-break-standup.mjs';

// A funded roll can carry Raven back into skill range before LK can
// brake at an open end. Use two steps above the lane to leave room for
// a descending catch. A flea step needs more room to stop than a dash.
function staircase(self,foe,map,exchange) {
  const sign=Math.sign(self.x-foe.x),speed=self.vx*sign;
  const flying=self.state==='RSI_DASH_JUMP' && !self.grounded && self.vy>1850 && self.vy<2350;
  if (!exchange.protected || !foe.grounded || !/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) ||
      foe.mp<80 || self.facing!==sign || Math.abs(self.x-foe.x)<750 || Math.abs(self.x-foe.x)>1170 ||
      speed<675 || speed>1350 || (!flying && (!self.grounded || self.state!=='RSI_DASH')) ||
      (self.lineId??self.lastTouchLineId)!==foe.lineId || self.canNotJumpTime>0) return null;
  const near=l=>sign>0?l.start[0]:-l.end[0],far=l=>sign>0?l.end[0]:-l.start[0];
  const flat=l=>l && normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
  const floor=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor) || (sign>0?floor.nextLine:floor.beforeLine)!==-1) return null;
  // At 2,000 units/s² ground drag, coasting from a dash adds about
  // 150 units. Reversing a running jump can add almost 400.
  const stop=self.x*sign+speed*speed/4000;
  if (far(floor)-stop<220 || far(floor)-stop>450) return null;
  const above=(l,base)=>flat(l) && l.start[1]-base.start[1]>=225 && l.start[1]-base.start[1]<=250;
  const first=map.lines.find(l=>above(l,floor) && stop-near(l)>=80 && stop-near(l)<=155 &&
    far(l)-stop>=140 && far(l)<=far(floor));
  if (!first) return null;
  const second=map.lines.find(l=>above(l,first) && Math.abs(far(l)-near(first))<=5 && far(l)-near(l)>=285);
  if (!second) return null;
  return {first:first.lineId,top:second.lineId,sign,flying,edge:far(second)};
}

// A paid roll above a downhill lane can put X Crash in range while LK
// waits at its open end. Start outside the rear catch range to leave
// time to clear the outboard step before the rolling fighter closes.
function outerStep(self,foe,map,exchange) {
  const sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  // On a shorter approach the entire roll can finish before the first
  // landing. Leave on the paid knockdown while the lip is still clear.
  // A roll that starts on the incline can also freeze LK from below.
  // Awakening needs no MP, even after a costly break.
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const incline=gap>=860 && gap<960 && foe.lineId===(sign>0?floor?.beforeLine:floor?.nextLine) &&
    foe.awakening?.orbs>0 && !(foe.awakening.remaining>0);
  // Facing back toward an awakened Raven after braking leaves a
  // longer approach to the outside shelf. Start on the paid down,
  // before his roll, so the return jump can clear the upper lip.
  const inside=gap>=1100 && gap<1280 && self.superArmor && self.facing===-sign &&
    foe.awakening?.remaining>0 && foe.state==='RSI_DAMAGE_DOWN_BACK';
  // A front roll from the crest can reach the wall before LK can
  // clear an awakening freeze. Climb on the paid knockdown, including
  // the sword stance, while the outer shelf is still out of reach.
  const front=(self.state==='ESSI_SWORD_WAIT' || self.state==='RSI_WAIT') &&
    foe.state==='RSI_DAMAGE_DOWN_FRONT' && gap>=900 && gap<1090 &&
    foe.awakening?.orbs>0 && !(foe.awakening?.remaining>0);
  const early=(front || (inside || incline || gap>=900 && gap<1090) && foe.state==='RSI_DAMAGE_DOWN_BACK') &&
    !(foe.cooldowns?.[24032]>.35) && foe.loadout?.some(slot=>slot?.skillId===24032);
  if (!exchange.protected || !self.grounded || (!front && self.state!=='RSI_WAIT') || self.canNotJumpTime>0 ||
      (!inside && self.facing!==sign) || Math.abs(self.vx)>1 || (!early && gap<1090) || gap>1300 ||
      !foe.grounded || !foe.invincible || (!early && !foe.state.startsWith('RSI_STANDUP_ROLLING_')) ||
      (foe.state.endsWith('_BACK')?-foe.facing:foe.facing)!==sign ||
      (!incline && foe.mp<80) || foe.cooldowns?.[24010]>.35 || !foe.loadout?.some(slot=>slot?.skillId===24010)) return null;
  const flat=l=>l && normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
  const near=l=>sign>0?l.start[0]:-l.end[0],far=l=>sign>0?l.end[0]:-l.start[0];
  if (!flat(floor) || (sign>0?floor.nextLine:floor.beforeLine)!==-1 ||
      far(floor)-self.x*sign<55 || far(floor)-self.x*sign>(inside?240:135)) return null;
  const ramp=joinedFloor(map,floor,-sign);
  if (!ramp || foe.y-self.y<125 || foe.y-self.y>200) return null;
  const crest=joinedFloor(map,ramp,-sign);
  if (incline ? near(ramp)>foe.x*sign || !flat(crest) : crest?.lineId!==foe.lineId) return null;
  const shelf=map.lines.find(l=>flat(l) && l.start[1]-self.y>=225 && l.start[1]-self.y<=250 &&
    near(l)-self.x*sign>=10 && near(l)-self.x*sign<=(inside?190:90) && near(l)<=far(floor) &&
    far(l)-near(l)>=395 && far(l)-self.x*sign<=(inside?650:550));
  if (!shelf) return null;
  const high=map.lines.find(l=>flat(l) && l.start[1]-shelf.start[1]>=225 && l.start[1]-shelf.start[1]<=250 &&
    far(l)>=near(shelf) && far(l)-near(shelf)<=100 && far(l)-near(l)>=360);
  if (!high) return null;
  return {early,incline,inside,outside:shelf.lineId,high:high.lineId,height:shelf.start[1],lip:near(shelf),baseEnd:far(floor),edge:far(shelf),sign};
}

// A launch across a ramp can leave Raven knocked down on the upper
// shelf. Walk up the ramp before the roll, with room for Impact Smash
// after a drop. Do not turn into a dash off an unconnected step.
function uphillSpace(self,foe,map,exchange) {
  if (!exchange.protected || self.state!=='RSI_WAIT' || !self.grounded || !foe.grounded ||
      !foe.invincible || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || Math.abs(self.vx)>1 || foe.mp<80 ||
      foe.y-self.y<375 || foe.y-self.y>480 || Math.abs(self.x-foe.x)>200) return null;
  const sign=Math.sign(self.x-foe.x);
  const ramp=map.lines.find(l=>l.lineId===self.lineId),shelf=map.lines.find(l=>l.lineId===foe.lineId);
  if (!sign || !ramp || !shelf || !normalFloor(ramp) || !normalFloor(shelf) ||
      (ramp.end[1]-ramp.start[1])*sign<95 ||
      (foe.x-(sign>0?shelf.end:shelf.start)[0])*sign< -140) return null;
  const crest=joinedFloor(map,ramp,sign);
  if (!crest || Math.abs(crest.end[1]-crest.start[1])>5 ||
      Math.max(Math.abs(crest.start[2]-self.z),Math.abs(crest.end[2]-self.z))>25 ||
      ((sign>0?crest.end:crest.start)[0]-foe.x)*sign<900) return null;
  return {sign,ramp:ramp.lineId,crest:crest.lineId,shelf:shelf.lineId};
}

// A long roll under the first ledge can pin LK against the wall with
// a Drill ready. Leave the ground at walking speed so the first jump
// lands on the step. Dashing would carry the whole jump underneath it.
function walkingExit(self,foe,map,held,exchange) {
  if (!exchange.protected || !foe.grounded || !foe.invincible || self.state!=='RSI_WALK' ||
      !self.grounded || self.lineId==null || self.lineId!==foe.lineId || self.canNotJumpTime>0 ||
      !isStandupRolling(foe) || !(foe.awakening?.remaining>0) || foe.mp<160) return null;
  const sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  const roll=foe.state.endsWith('_BACK')?-foe.facing:foe.facing;
  if (gap<1100 || gap>1150 || roll!==sign || self.facing!==sign || self.vx*sign<450 ||
      held.length!==1 || held[0]!==(sign>0?'RIGHT':'LEFT')) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5) return null;
  const at=d=>surfaceBelow(map,self.x+d*sign,self.y+350,self.z,25);
  // Check the rising crossing, the 320-unit landing and another
  // body width of runway to brake without sliding off the far lip.
  const step=at(320);
  if (!normalFloor(step) || Math.abs(step.start[1]-step.end[1])>5 ||
      Math.abs(step.start[1]-self.y-240)>15 || at(120)!==step || at(390)!==step) return null;
  return {sign,walking:self.lineId,step:step.lineId};
}

// A short overhead shelf is not cover from a dive. A plain run on
// the floor below still leaves LK inside Arc Enemy range at wakeup.
// Cross the long flat while the break is paid and climb both steps
// at the far end, leaving a return path over the pursuer.
function underpass(self,foe,map,exchange) {
  if (!exchange.protected || !self.grounded || self.state!=='RSI_JUMP_LANDING' ||
      self.lineId==null || Math.abs(self.vx)>90 || self.canNotJumpTime>0 ||
      !foe.grounded || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || !foe.invincible ||
      foe.lineId==null || foe.mp<185 || foe.y-self.y<220 || foe.y-self.y>260 ||
      ![24008,24010].every(id=>foe.loadout?.some(s=>s?.skillId===id) && !(foe.cooldowns?.[id]>1))) return null;
  const base=map.lines.find(l=>l.lineId===self.lineId),roof=map.lines.find(l=>l.lineId===foe.lineId);
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 &&
    Math.abs(l.start[2]-self.z)<25 && Math.abs(l.end[2]-self.z)<25;
  if (!flat(base) || !flat(roof)) return null;
  const sign=self.x<(base.start[0]+base.end[0])/2?1:-1;
  const near=l=>sign>0?l.start[0]:-l.end[0],far=l=>sign>0?l.end[0]:-l.start[0];
  const start=self.x*sign,lip=far(roof),end=far(base);
  if (Math.abs(near(roof)-near(base))>35 || lip-start<80 || lip-start>155 ||
      lip-foe.x*sign<0 || lip-foe.x*sign>85 || end-start<2220 || end-start>2490) return null;
  const above=(l,f)=>flat(l) && l.start[1]-f.start[1]>=225 && l.start[1]-f.start[1]<=250;
  const ledge=map.lines.find(l=>above(l,base) && Math.abs(far(l)-end)<35 &&
    near(l)-start>=1810 && near(l)-start<=1950);
  if (!ledge) return null;
  const cap=map.lines.find(l=>above(l,ledge) && Math.abs(far(l)-end)<35 &&
    near(l)-near(ledge)>=145 && far(l)-near(l)>=240);
  if (!cap) return null;
  for (let x=lip+45;x<near(ledge);x+=100) {
    if (surfaceBelow(map,x*sign,self.y+365,self.z,30)!==base) return null;
  }
  return {base:base.lineId,sign,lip,ledge:ledge.lineId,climbAt:near(cap)+40,
    height:cap.start[1],cap:cap.lineId,limit:end,runout:far(cap)-near(cap)};
}

// After a paid knockdown a single shelf above a funded Raven still
// leaves LK in reach of his rising slash. Take the cover overhead and
// cross above his roll while there is enough runway to brake.
function bridgeExit(self,foe,map,exchange) {
  const sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  // A paid back roll can eat most of the separation by the time
  // a vertical jump reaches the first step. Keep climbing on landing.
  const rolling=self.state==='RSI_JUMP_LANDING' && isStandupRolling(foe) &&
    foe.state.endsWith('_BACK') && foe.facing===-sign && gap>=415 && gap<=700;
  const down=self.state==='RSI_DASH_JUMP_LANDING' && gap>=650 && gap<=970 &&
    /^RSI_DAMAGE_(DOWN_(FRONT|BACK)|AIR_DOWN_LANDING)$/.test(foe.state);
  if (!exchange.protected || !self.grounded || !(down || rolling) ||
      self.facing!==sign || Math.abs(self.vx)>1 || self.canNotJumpTime>0 ||
      !foe.grounded || !foe.invincible ||
      foe.mp<80 || foe.cooldowns?.[24032]>.5 || !foe.loadout?.some(s=>s?.skillId===24032) ||
      self.y-foe.y<220 || self.y-foe.y>255) return null;
  const near=l=>sign>0?l.start[0]:-l.end[0],far=l=>sign>0?l.end[0]:-l.start[0];
  const flat=l=>l && normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
  const x=sign*self.x;
  if (!flat(map.lines.find(l=>l.lineId===self.lineId)) || !flat(map.lines.find(l=>l.lineId===foe.lineId))) return null;
  const cap=map.lines.find(l=>flat(l) && l.start[1]-self.y>=220 && l.start[1]-self.y<=255 &&
    x-near(l)>=35 && far(l)-x>=50);
  if (!cap) return null;
  const bridge=map.lines.find(l=>flat(l) && l.start[1]-cap.start[1]>=170 &&
    l.start[1]-cap.start[1]<=220 && x-far(l)>=160 && x-far(l)<=(rolling?390:365) &&
    far(l)-near(l)>=1450);
  return bridge && {sign,cap:cap.lineId,bridge:bridge.lineId,edge:near(bridge),rolling};
}

// A paid reverse roll can close the gap before a runner at the wall can
// turn. Jump from rest so both landings stay above the same footprint.
// Do not depend on the direction LK faced while braking.
function bottomRollExit(self,foe,map,exchange,previous) {
  if (!exchange?.paid || !exchange.protected || exchange.groundFire || !map?.lines ||
      self.professionId!=='LK' || foe.professionId!=='RF' ||
      self.state!=='RSI_WAIT' || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>10 || Math.abs(self.vx)>1 ||
      self.superArmor || self.invincible || self.canNotJumpTime>0 || previous.includes('UP') ||
      self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
      !foe.invincible || !isStandupRolling(foe) || !foe.state.endsWith('_BACK') ||
      foe.buffControls?.skillBlock || foe.cooldowns?.[24010]>0) return null;
  const crash=foe.loadout?.find(s=>s?.skillId===24010);
  if (!crash || foe.mp<(crash.branchId==='memo-64'?80:crash.branchId==='memo-56'?120:100)) return null;
  const sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (foe.facing!==-sign || gap<950 || gap>1350) return null;
  const flat=l=>l && normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const near=l=>sign>0?l.start[0]:-l.end[0],far=l=>sign>0?l.end[0]:-l.start[0];
  const x=sign*self.x;
  if (!flat(floor) || far(floor)-x<45 || far(floor)-x>155) return null;
  const step=l=>flat(l) && x-near(l)>=35 && far(l)-x>=50;
  const first=surfaceBelow(map,self.x,self.y+345,self.z,25);
  if (!step(first) || first.start[1]-self.y<220 || first.start[1]-self.y>255) return null;
  const cap=surfaceBelow(map,self.x,first.start[1]+345,self.z,25);
  if (!step(cap) || cap.start[1]-first.start[1]<220 || cap.start[1]-first.start[1]>255) return null;
  // The same exit as bridgeExit. Verify the inward jump has a runway.
  const bridge=surfaceBelow(map,self.x-sign*560,cap.start[1]+345,self.z,25);
  if (!flat(bridge) || bridge.start[1]-cap.start[1]<170 || bridge.start[1]-cap.start[1]>220 ||
      x-far(bridge)<160 || x-far(bridge)>390 || far(bridge)-near(bridge)<1450) return null;
  return {sign,cap:cap.lineId,bridge:bridge.lineId,edge:near(bridge),rolling:true,
    ascent:{map,first:first.lineId,base:floor.lineId,x:self.x,roll:foe.stateSerial}};
}

function createStepRetreat(cast) {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,frame,held,exchange,previous) {
    // Contact ends the paid exchange. Keep only this confirmed return
    // blade through landing, then use a fresh Down edge to follow Raven.
    if (route?.jab) {
      const r=route;
      if (frame!==r.last+1 || frame-r.jab>26 || self.hp<=0 || foe.hp<=0 ||
          self.skillId!=null || foe.skillId!=null || foe.invincible || foe.superArmor ||
          self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
          self.facing!==-r.sign || Math.abs(self.z-foe.z)>30) return reset();
      r.last=frame;
      if (!r.release && !self.grounded) return self.state==='RSI_JUMP_COMBO_Z' ? null : reset();
      if (!/^RSI_DAMAGE_(AIR_)?SMALL/.test(foe.state) || foe.forceInvincible>0 ||
          Math.abs(foe.x*r.sign-r.lip)>35 || Math.abs(foe.x-self.x)>105) return reset();
      if (!r.release) {
        const shelf=map?.lines?.find(l=>l.lineId===r.outside);
        const down=shelf?.nativeFields?.CAN_DOWN;
        if (!shelf || [false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down) ||
            self.lineId!==r.outside || self.state!=='RSI_JUMP_COMBO_Z' ||
            self.x*r.sign-r.baseEnd>25 || foe.y-self.y>155 || foe.y-self.y< -15) return reset();
        r.release=frame;
        return [];
      }
      if (frame===r.release+1)
        return self.grounded && self.lineId===r.outside && self.state==='RSI_JUMP_LANDING' ? ['DOWN'] : reset();
      reset();
      return !self.grounded && self.state==='RSI_JUMP_DOWN' && !(self.canNotAttackTime>0) ? ['Z'] : null;
    }
    const returning=route?.early && route.turn && !self.grounded && self.lastTouchLineId===route.outside &&
      ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state);
    const crossing=route?.outside!=null && route.turn && foe.skillId===24010 &&
      (self.grounded ? self.lineId===route.high : ['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state));
    // A back roll can finish before the jump to the cap. Let LK
    // complete the crossing unless the pursuer interrupts it.
    if ((!exchange?.paid && !route?.rolling) || exchange?.groundFire || !map?.lines || foe.professionId!=='RF' ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || (!crossing &&
        (foe.skillId!=null || foe.superArmor || (!returning && self.worldStop>0))) ||
        self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.state.startsWith('RSI_DAMAGE_') || self.knockdown?.activated || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>35) return reset();
    if (!route) {
      if (held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return null;
      const lane=(!held.length ? bridgeExit(self,foe,map,exchange) : null) ??
        (!held.length ? bottomRollExit(self,foe,map,exchange,previous) : null) ??
        (!held.length ? underpass(self,foe,map,exchange) : null) ??
        walkingExit(self,foe,map,held,exchange) ?? staircase(self,foe,map,exchange) ??
        (!held.length && (outerStep(self,foe,map,exchange) ?? uphillSpace(self,foe,map,exchange)));
      if (!lane) return null;
      route={...lane,start:frame,last:frame-1};
    }
    const r=route,age=frame-r.start;
    if (frame!==r.last+1 || age>(r.early?190:150)) return reset();
    r.last=frame;
    const back=r.sign>0?'LEFT':'RIGHT';
    if (r.bridge!=null) {
      if (r.ascent) {
        const a=r.ascent;
        if (map!==a.map || age>55 || Math.abs(self.x-a.x)>20 || self.buffControls?.jumpBlock ||
            self.buffControls?.dashBlock || !foe.grounded || foe.lineId!==a.base ||
            foe.stateSerial!==a.roll || !foe.invincible || !isStandupRolling(foe) ||
            held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
        if (!age) return ['UP'];
        if (self.state==='RSI_JUMP_READY' && age<8) return [];
        if (!self.grounded) return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ? [] : reset();
        if (self.state!=='RSI_JUMP_LANDING' || self.lineId!==a.first || self.canNotJumpTime>0 ||
            previous.includes('UP')) return reset();
        r.ascent=null;
        r.start=frame;
        return ['UP'];
      }
      if (self.canNotJumpTime>0 || self.y-foe.y<(r.rolling ? 65 : 190)) return reset();
      if (!age) return ['UP'];
      if (!r.turn) {
        if (self.state==='RSI_JUMP_READY' && age<8) return [];
        if (!self.grounded) return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ? [] : reset();
        if (self.lineId!==r.cap || self.state!=='RSI_JUMP_LANDING') return reset();
        r.turn=frame;
      }
      const step=frame-r.turn;
      if (step<=2) return step===1 ? [] : [back];
      if (step===3) return self.state==='RSI_DASH' && self.facing===-r.sign ? [back,'UP'] : reset();
      if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [back] : reset();
      if (self.lineId!==r.bridge || self.state!=='RSI_DASH') return reset();
      // Allow room for another dash jump on the bridge if Raven follows.
      return (foe.x-self.x)*r.sign>=950 || self.x*r.sign-r.edge<=630 ? reset() : [back];
    }
    if (r.base!=null) {
      if (self.canNotJumpTime>0 || frame-r.start>145 || (foe.x-self.x)*r.sign>150 ||
          (foe.y-self.y>300 && !foe.invincible)) return reset();
      const away=r.sign>0?'RIGHT':'LEFT',at=self.x*r.sign;
      if (!age) return [away];
      if (age===1) return [];
      if (age===2) return [away];
      if (self.grounded) {
        if (self.state!=='RSI_DASH' || self.facing!==r.sign) return reset();
        if (self.lineId===r.ledge) {
          if (r.limit-at<110) return reset();
          if (at<r.climbAt) return [away];
          r.climbing=true;
          return [away,'UP'];
        }
        if (self.lineId!==r.base || r.limit-at<560) return reset();
        // The first grounded sample may still carry dash-jump speed.
        const speed=self.vx*r.sign;
        return at>=r.lip-60 && speed>=675 && speed<=900 ? [away,'UP'] : [away];
      }
      if (self.state!=='RSI_DASH_JUMP' || ![r.base,r.ledge,r.cap].includes(self.lastTouchLineId)) return reset();
      // Turn as soon as the upper lip clears the boots to land near
      // the inner edge and keep the hunter underneath the platform.
      // A jump reversed on the rise travels about 270 units inward.
      // A shorter deck needs a later turn, closer to the apex.
      if (r.climbing && self.y>=r.height+15 && (r.runout>=275 || self.vy<700)) {
        reset();
        return [back];
      }
      return [away];
    }
    if (r.walking!=null) {
      const away=r.sign>0?'RIGHT':'LEFT';
      if (!age) return [away,'UP'];
      if (age>45 || self.grounded || ![r.walking,r.step].includes(self.lastTouchLineId) ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
          held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
      return [away];
    }
    if (r.crest!=null) {
      if (age>115 || !self.grounded || ![r.ramp,r.crest].includes(self.lineId) ||
          !/^(RSI_DAMAGE_AIR_DOWN_LANDING|RSI_STANDUP_ROLLING_.*|RSI_JUMP_DOWN)$/.test(foe.state) ||
          (foe.grounded && foe.lineId!==r.shelf) || held.some(k=>!['LEFT','RIGHT'].includes(k))) return reset();
      const gap=(self.x-foe.x)*r.sign,away=r.sign>0?'RIGHT':'LEFT';
      // Beat the first landing input. Turn first, then check the cast
      // and the resource reserve again on the next sample.
      const rise=foe.y-self.y;
      if (foe.state==='RSI_JUMP_DOWN' && !foe.invincible && !(foe.forceInvincible>0) &&
          rise>135 && rise<260 && foe.vy< -400 && foe.vy> -1050 &&
          gap>=310 && gap<=455 && foe.vx*r.sign>=300 && foe.vx*r.sign<=690) {
        const impact=cast?.(self,'impact',self.manaBreak.minimumCharge,exchange.budget);
        if (impact) return self.facing===-r.sign ? impact : [back];
      }
      if (!r.turn && gap<560) return [away];
      r.turn=true;
      if (held.length || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return null;
      if (gap<=495) r.out=true;
      if (gap>=605) r.out=false;
      return [r.out?away:back];
    }
    if (r.outside!=null) {
      // If Raven actually casts, use the inward jump to reach the next
      // shelf. Falling straight back to the first one meets the late hits.
      if (crossing) {
        if (self.worldStop>0) return null;
        if (!self.grounded) return self.x*r.sign>r.lip ? [back] : null;
        if (held.length || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return null;
        // Leave room for the last burst and turn once. A second turn
        // here would dash away just before Raven's landing recovery.
        const gap=(foe.x-self.x)*r.sign;
        if (gap>370) r.returning=true;
        return [r.returning?r.sign>0?'RIGHT':'LEFT':back];
      }
      if (returning) {
        if (self.worldStop>0 || foe.state==='RSI_HYPER_MODE') return null;
        if (held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
        const gap=(self.x-foe.x)*r.sign,rise=self.y-foe.y;
        // A short roll and a screen freeze can put the rising chase
        // directly below the second jump. Intercept before the apex.
        if (r.incline && self.vy>0 && self.facing===-r.sign && !(self.canNotAttackTime>0) &&
            !foe.invincible && !(foe.forceInvincible>0) && (foe.state==='RSI_JUMP_UP' || foe.state==='RSI_JUMP_COMBO_Z') &&
            foe.vy>0 && foe.vx*r.sign>=300 && gap>=85 && gap<=200 && rise>=150 && rise<=240) {
          reset();
          return ['Z'];
        }
        if (self.vy>0) return self.y-r.height<(r.deep?310:230) ? [back] : null;
        if (foe.invincible || foe.forceInvincible>0 || foe.vx*r.sign<300 ||
            self.facing!==-r.sign || gap<45 || gap>450 || self.y<r.height+70) return null;
        // A runner closes from the lower floor. Angle the last part of
        // the fall, or leave it to the normal approach after an awakening.
        if (gap>260 && self.y-r.height<270 &&
            (foe.state==='RSI_WALK' || foe.state==='RSI_JUMP_UP')) return [back];
        if (gap<=265 && rise>=175 && rise<(self.vy< -750?405:315) && foe.vy>0 &&
            (foe.state==='RSI_JUMP_UP' || foe.state==='RSI_JUMP_COMBO_Z') &&
            !(self.canNotAttackTime>0)) {
          if (r.deep) reset();
          else r.jab=frame;
          return ['Z'];
        }
        return null;
      }
      if (age>65 || self.canNotJumpTime>0 || Math.abs(foe.x-self.x)<600 || !foe.grounded ||
          foe.state.includes('HYPER_MODE') || held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
      // An immediate dash jump falls short of this lip. Rise vertically
      // before adding a direction, then turn while there is room to brake.
      if (!age) return ['UP'];
      const away=r.sign>0?'RIGHT':'LEFT';
      if (!self.grounded) {
        if (r.turn) return self.vy>0 && self.y-r.height<230 ? [back] : null;
        if (self.vy<=0 && self.y<r.height) return reset();
        return self.y<r.height-20 ? ['UP'] : [away];
      }
      if (r.turn || self.lineId!==r.outside) return reset();
      // If the roll has already reached the foot of the ramp, give it
      // more room before turning and carry the return jump farther in.
      r.deep=r.early && Math.abs(self.x-foe.x)<850;
      // From an inward start, turn sooner to leave room for the upper landing.
      const turnRoom=r.deep?90:r.inside?205:160;
      if (r.edge-self.x*r.sign>turnRoom) return [away];
      r.turn=frame;
      return [back,'UP'];
    }
    if (!age) return [back];
    if (!r.turn) {
      if (self.grounded && self.lineId===r.first) r.turn=frame;
      else if (age>52 || self.grounded && (r.flying || age>6)) return reset();
      else return self.grounded && age>=2 ? ['UP'] : [];
    }
    if (!r.landed) {
      if (self.grounded && self.lineId===r.top) r.landed=frame;
      else if (frame-r.turn>48) return reset();
      else if (self.grounded) return self.lineId===r.first ? [back,'UP'] : reset();
      else return r.edge-self.x*r.sign<85 ? [back] : [];
    }
    if (frame-r.landed>52) return reset();
    // Intercept the rising blade from above. Drop first, turn during
    // free fall, then use a neutral jab before Raven reaches the lip.
    if (r.cut) {
      if (self.state!=='RSI_JUMP_DOWN' || self.grounded || foe.state!=='RSI_JUMP_UP' || foe.invincible || foe.forceInvincible>0) return reset();
      if (frame===r.cut+1) return [r.sign>0?'RIGHT':'LEFT'];
      reset();
      return self.facing===r.sign ? ['Z'] : null;
    }
    if (!self.grounded || self.lineId!==r.top) return reset();
    const gap=(foe.x-self.x)*r.sign, height=self.y-foe.y;
    if (!held.length && !foe.invincible && !(foe.forceInvincible>0) && self.state==='RSI_WAIT' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
        gap>=40 && gap<=125 && height>=175 && height<=315) {
      r.cut=frame;
      return ['DOWN'];
    }
    return null;
  }
  return {keys,reset};
}

// The last stretch of a dash down from a shelf can enter X Crash
// before LK reaches a waiting Raven. Jump with the momentum of the
// dash and brake in flight to land behind him.
function crossCrest(self,foe,map,held,exchange) {
  if (!exchange?.paid || exchange.groundFire || self.state!=='RSI_DASH' || !self.superArmor ||
      !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotJumpTime>0 ||
      self.buffControls?.inputBlock || self.skillId!=null || foe.professionId!=='RF' ||
      foe.state!=='RSI_WAIT' || !(foe.awakening?.remaining>0) || foe.mp<80 ||
      foe.invincible || foe.superArmor || foe.cooldowns?.[24010]>0 ||
      !foe.loadout?.some(s=>s?.skillId===24010) || Math.abs(self.z-foe.z)>25) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (held.length!==1 || held[0]!==(dir>0?'RIGHT':'LEFT') || self.vx*dir<700 ||
      Math.abs(foe.vx)>5 || gap<475 || gap>540) return null;
  const ramp=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(ramp) || joinedFloor(map,ramp,dir)?.lineId!==foe.lineId ||
      (ramp.end[1]-ramp.start[1])*dir<100) return null;
  return [dir>0?'LEFT':'RIGHT','UP'];
}

// The upper platform covers an approaching Raven until he drops.
// Walk under it while he recovers, preserving the first actionable
// frame for the actual descent. Tapping faster would trigger a dash.
export function createLkCoveredWalk() {
  let walk;
  function reset() {walk=null;return null;}
  function keys(self,foe,map,frame,held) {
    if (foe.professionId!=='RF' || !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null || self.inputLock ||
        self.worldStop || self.hitStop || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.superArmor ||
        Math.abs(foe.y-self.y-240)>15 || Math.abs(self.z-foe.z)>25 ||
        !['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state) ||
        held.some(k=>k!=='LEFT' && k!=='RIGHT')) return reset();
    if (!walk) {
      const sign=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
      if (held.length || !foe.invincible) return null;
      // A roll toward us is still protected. Move with it until it
      // passes overhead, then return along the covered side of the lane.
      const rolling=self.state==='RSI_WAIT' && !self.superArmor &&
        isStandupRolling(foe) && foe.facing===sign && self.facing===sign &&
        gap>=60 && gap<=120 && foe.mp>=80 && foe.mp<100;
      if (!rolling && (self.state!=='ESSI_SWORD_WAIT' || !self.superArmor || foe.mp>=80 ||
          foe.state!=='RSI_DAMAGE_DOWN_BACK' || gap<=330 || gap>=500)) return null;
      const lower=map?.lines?.find(l=>l.lineId===self.lineId);
      const upper=map?.lines?.find(l=>l.lineId===foe.lineId);
      if (![lower,upper].every(l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<10 &&
          self.x-l.start[0]>=200 && l.end[0]-self.x>=200)) return null;
      if (rolling && ((sign>0?upper.nextLine:upper.beforeLine)!==-2 ||
          (self.x-(sign>0?lower.start:lower.end)[0])*sign<450)) return null;
      walk={map,lower,upper,sign:rolling?-sign:sign,start:frame,rolling};
    }
    const {sign,lower,upper,start,rolling}=walk;
    const waiting=/^(RSI_DAMAGE_DOWN_|RSI_DAMAGE_STANDUP_|RSI_WALK$|RSI_WAIT$|RSI_DASH$)/.test(foe.state);
    if (frame-start>=(rolling?56:96) || map!==walk.map || self.lineId!==lower.lineId || foe.lineId!==upper.lineId ||
        (rolling ? foe.mp>=100 : foe.mp>=80 || (foe.x-self.x)*sign<=135) ||
        !waiting && !(rolling && isStandupRolling(foe)))
      return reset();
    const phase=(frame-start)%28;
    if (phase===13 || phase===27) return [];
    const dir=phase<13 ? sign : -sign;
    const edge=dir>0?'end':'start';
    if ([lower,upper].some(l=>(l[edge][0]-self.x)*dir<45)) return reset();
    return [dir>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}

// An attempted drop during walk or dash recovery can consume Down.
// The idle state needs a fresh key edge to leave the wake-up hitbox.
export function createLkPaidPressure(cast) {
  const climb=createStepRetreat(cast);
  let pending,ridge;
  function reset() {pending=ridge=null;return null;}
  function keys(self,foe,map,frame,previous,held,exchange) {
    // Use the connected slope to build a lead. Brake with a pair of
    // short hops while there is still floor for both landings, then
    // jump back over a pursuit instead of dashing into a screen stop.
    if (ridge) {
      const r=ridge;
      if (frame-r.frame<=132 && r.map===map && r.supports.includes(self.grounded?self.lineId:self.lastTouchLineId) &&
          /^(RSI_(JUMP_UP|DASH_JUMP|JUMP_DOWN|DASH_JUMP_LANDING|JUMP_LANDING|DASH|DASH_END|WALK|WAIT))$/.test(self.state) &&
          exchange?.paid && !exchange.groundFire && self.hp>0 && foe.hp>0 &&
          self.skillId==null && !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
          (r.edge-self.x)*r.sign>(r.turn ? 10 : 115) && (self.x-foe.x)*r.sign>0) {
        const room=(r.edge-self.x)*r.sign;
        if (!r.turn && self.grounded && self.state==='RSI_DASH' && self.facing===r.sign &&
            room<=245 && room>=190 && !self.buffControls?.jumpBlock && !previous.includes('UP') &&
            (self.x-foe.x)*r.sign>800) r.turn={dir:r.sign,start:frame-3};
        if (r.turn) {
          const age=frame-r.turn.start;
          if (age<=16) return pairedHopKeys(r.turn,self,age,previous) ?? reset();
          const back=r.sign>0?'LEFT':'RIGHT';
          if (age===17 && self.state==='RSI_WALK') return [back];
          if (age<=18 && self.state==='RSI_DASH' && !self.buffControls?.jumpBlock && self.canNotJumpTime<=0) return [back,'UP'];
          if (self.state==='RSI_DASH_JUMP' && self.vy>0) return [back];
          return reset();
        }
        if (frame===r.frame+1) return [];
        const key=r.sign>0?'RIGHT':'LEFT';
        if (self.state==='RSI_DASH' && self.lineId===r.exit && !previous.includes('UP') &&
            !self.buffControls?.jumpBlock && self.canNotJumpTime<=0 && (r.edge-self.x)*r.sign>440)
          return [key,'UP'];
        return [key];
      }
      ridge=null;
    }
    // A dash restart on the high deck gives an uphill X Crash time
    // to freeze LK near takeoff. Rise from the walk while the approach
    // is still outside its horizontal reach.
    if (exchange?.paid && !exchange.protected && !exchange.groundFire &&
        self.state==='RSI_WALK' && foe.professionId==='RF' && foe.state==='RSI_DASH' &&
        self.grounded && foe.grounded && !self.superArmor && self.canNotJumpTime<=0 &&
        !self.buffControls?.jumpBlock && !self.inputLock && !self.worldStop && !self.hitStop &&
        held.length===1 && held[0]===(self.facing>0?'RIGHT':'LEFT') && !previous.includes('UP') &&
        foe.facing===-self.facing && foe.vx*foe.facing>650 && self.vx*self.facing>300 &&
        foe.mp>=80 && !(foe.cooldowns?.[24010]>0) && foe.loadout?.some(s=>s?.skillId===24010) &&
        self.y-foe.y>=70 && self.y-foe.y<145 && Math.abs(self.z-foe.z)<30) {
      const dir=self.facing,gap=(foe.x-self.x)*dir;
      const top=map?.lines?.find(l=>l.lineId===self.lineId);
      if (gap>660 && gap-(self.vx-foe.vx)*dir*8/60<610 &&
          normalFloor(top) && Math.abs(top.start[1]-top.end[1])<8 &&
          ((dir>0?top.end:top.start)[0]-self.x)*dir>=430 &&
          (self.x-(dir>0?top.start:top.end)[0])*dir>=350 &&
          joinedFloor(map,top,dir)?.lineId===foe.lineId) {
        const exit=joinedFloor(map,top,-dir);
        const land=exit && normalFloor(exit) && Math.abs(exit.end[2]-exit.start[2])<30 &&
          Math.abs(exit.start[1]-exit.end[1])<260 ? exit : top;
        const supports=[self.lineId,land.lineId];
        let edge=land;
        while (supports.length<7) {
          const next=joinedFloor(map,edge,-dir);
          if (!normalFloor(next) || supports.includes(next.lineId) ||
              Math.abs(next.end[2]-next.start[2])>30 || Math.abs(next.end[1]-next.start[1])>30) break;
          supports.push(next.lineId);
          edge=next;
        }
        pending=null;
        ridge={map,frame,supports,exit:land.lineId,sign:-dir,edge:(dir>0?edge.start:edge.end)[0]};
        return [dir>0?'LEFT':'RIGHT','UP'];
      }
    }
    const steps=climb.keys(self,foe,map,frame,held,exchange,previous) ?? crossCrest(self,foe,map,held,exchange);
    if (steps!==null) {pending=null;return steps;}
    if (!exchange?.paid || exchange.groundFire || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotJumpTime>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.knockdown?.activated || !foe.invincible || !/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) ||
        !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || Math.abs(self.vx)>1 ||
        Math.abs(self.x-foe.x)>385 || Math.abs(self.z-foe.z)>30 ||
        held.length!==1 || held[0]!=='DOWN' || !previous.includes('DOWN')) return reset();
    if (!pending || pending.frame+1!==frame || pending.map!==map ||
        pending.floor!==self.lineId || pending.serial!==foe.stateSerial)
      pending={frame,map,floor:self.lineId,serial:foe.stateSerial,wait:0};
    pending.frame=frame;
    if (++pending.wait<3) return null;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const lower=surfaceBelow(map,self.x,self.y,self.z,30);
    if (!normalFloor(floor) || !normalFloor(lower) ||
        verticalEscapeKeys(self,floor,map)?.[0]!=='DOWN' ||
        Math.abs(lower.start[1]-lower.end[1])>10 ||
        self.y-lower.start[1]<140 || self.y-lower.start[1]>300) return reset();
    reset();
    return [];
  }
  return {keys,reset(){climb.reset();reset();}};
}
