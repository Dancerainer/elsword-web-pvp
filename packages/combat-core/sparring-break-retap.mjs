import {retapLkDrill} from './sparring-air-pressure.mjs';
import {rearmDuringDrill,rearmKnightLaunch} from './lk-sparring-break-launch.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const frames=s=>Math.round(s*60);
const inside=(v,a,b)=>v>=a && v<=b;
const light=/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/;

// A hit can cross the short seams of a sloping lane. Do not transfer
// a timing estimate across a gap or between two stacked platforms.
function sameLane(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null) return false;
  if (self.lineId===foe.lineId) return true;
  let floor=map?.lines?.find(l=>l.lineId===self.lineId);
  const dir=Math.sign(foe.x-self.x);
  for (let i=0; i<3 && dir && normalFloor(floor); ++i) {
    floor=joinedFloor(map,floor,dir);
    if (floor?.lineId===foe.lineId) return true;
  }
  return false;
}

// LK can cross through Raven on the third dash slash and immediately
// resume with ZZZ or XX. Waiting for that slash to fund the usual hold
// can leave the gauge a few ticks short at the end of either string.
function anticipateCrossingSlash(self,foe,hits,frame) {
  if (self.professionId!=='RF' || foe.professionId!=='LK' ||
      foe.state!=='ESSI_KNIGHT_DASH_COMBO_Z3' || foe.animationTime>.24) return false;
  // The first slash can also register its passive effect on the same tick.
  const second=hits[0], first=hits.find(h=>h.attack==='RSI_DASH_COMBO_Z');
  if (second?.attack!=='RSI_DASH_COMBO_ZZ' || !first ||
      !inside(second.frame-first.frame,14,21) || !inside(frame-second.frame,8,14)) return false;
  const gap=(self.x-foe.x)*foe.facing;
  return self.state==='RSI_DAMAGE_BIG_BACK' && self.grounded && foe.grounded &&
    self.lineId!=null && self.lineId===foe.lineId && Math.abs(self.z-foe.z)<30 &&
    gap>0 && gap<140 && self.hp>=self.hpMax*.55 &&
    self.mp>=Math.max(self.manaBreak.minimumCharge,self.mpMax*.60-7) &&
    self.knockdown?.now<self.knockdown?.max*.55 && !self.knockdown?.activated &&
    !self.invincible && !self.superArmor && !(self.forceInvincible>0 || self.worldStop>0);
}

// A full restart needs the input delay and another 47 active gauge ticks.
// These cues leave a gap after the next hit. Move the first payable
// contact towards 100 MP without discarding an existing charge.
function restartBeforeCharge(self,foe,hits,frame,held,range) {
  if (!self.grounded || self.lineId==null || range>135 || (self.hitStop>0 && foe.skillId!==24032) ||
      !(self.knockdown?.now<self.knockdown?.max*.7)) return false;
  const [last,prior]=hits;
  const age=frame-last.frame, interval=prior ? last.frame-prior.frame : null;
  const anim=frames(foe.animationTime), gap=(self.x-foe.x)*foe.facing;
  const rear=self.facing===foe.facing && self.state==='RSI_DAMAGE_BIG_BACK';
  // On the uphill transition, GM's rear ZZZX resets knockdown.
  // A hold started on that hit can restart before it charges and
  // still cover Power Break after the next jab string.
  if (self.professionId==='RF' && foe.professionId==='GM' && foe.grounded &&
      foe.state==='ESI_COMBO_SGM_ZZZX' && last.attack===foe.state &&
      prior?.attack==='ESI_COMBO_ZZZ' && inside(interval,17,19) &&
      held===17 && age===held && rear && gap>0 && range<=110 &&
      self.lineId!==foe.lineId && inside(self.y-foe.y,2,30) &&
      self.knockdown.now<=self.knockdown.max*.05 && self.hp>=self.hpMax*.65 &&
      self.mp>=self.mpMax*.55 && foe.wayOfSword?.state===1 &&
      !(foe.awakening?.remaining>0) && foe.mp>=150 &&
      !(foe.cooldowns?.[28203]>0) && foe.loadout?.some(s=>s?.skillId===28203)) return true;
  if (foe.professionId==='RF') {
    // A descending Drill has to finish crossing the defender before
    // the landing pickup. A lower or faster descent shortens that gap.
    if (self.professionId==='LK' && foe.skillId===24203 && !foe.grounded)
      return held===17 && rear && self.hp>=self.hpMax*.65 && foe.awakening?.remaining>0 &&
        foe.lastTouchLineId===self.lineId && inside(gap,1,25) && Math.abs(self.z-foe.z)<=30 &&
        inside(foe.y-self.y,215,245) && inside(foe.vy,-250,-50) && inside(anim,42,48) &&
        last.attack==='RSI_A_RF_MEGADRILL_BREAK' && foe.mp<105;
    if (self.professionId!=='RF' || !foe.grounded) return false;
    // The intent clock runs during Charged Bolt hit stop. The caster
    // has to turn before chasing and has little MP left for the chase.
    if (foe.skillId===24032)
      return held===23 && rear && self.lineId===foe.lineId && inside(gap,-110,-50) &&
        age<=4 && inside(frames(self.hitStop),16,20) && foe.mp<40 && self.mp>=200;
    // Confirm the first X after two jabs. LK can already break on the
    // downward X here, so this rearm is specific to a Raven mirror.
    return held===28 && foe.skillId==null && foe.state==='RSI_COMBO_ZZX' && inside(anim,1,5) &&
      last.attack==='RSI_COMBO_ZZ' && prior && inside(interval,15,17) && age===12 && light.test(self.state) &&
      gap>0 && range>=65 && foe.mp>=140 && self.knockdown.now<self.knockdown.max*.5;
  }
  if (foe.professionId!=='GM' || !foe.grounded || foe.lineId!==self.lineId || gap<=0 ||
      foe.skillId!=null || foe.cooldowns?.[28203]>0 ||
      !foe.loadout?.some(s=>s?.skillId===28203) ||
      self.buffs?.some(b=>b.templateId===237 || b.templateId===249)) return false;
  // The unawakened Annihilation string can go from standing ZZ
  // through running ZZ to a delayed jab. Rearm on contact, before
  // hit stop or charge. Drastic Charge can land sooner, so risk
  // that extra hit only with health and knockdown to spare.
  if (self.professionId==='LK' && self.hp>=self.hpMax*.65 &&
      foe.wayOfSword?.state===-2 && !foe.awakening?.remaining &&
      self.state==='RSI_DAMAGE_SMALL_FRONT' && self.facing===-foe.facing &&
      self.knockdown.now<self.knockdown.max*.55 && range<=110 &&
      foe.state==='ESI_COMBO_ZZ' && last.attack===foe.state && prior?.attack==='RSI_COMBO_Z' &&
      interval===17 && age===0 && held===interval && inside(anim,14,16)) return true;
  // An awakened GM can follow two spaced jabs with a running pickup
  // and Power Break. Wait for the third jab to start. Preserve an
  // uninterrupted hold that is already near the 30-frame latch.
  if (self.professionId==='RF' && foe.state==='ESI_COMBO_ZZZ' && foe.awakening?.remaining>0)
    return self.hp>=self.hpMax*.6 && self.mp>=self.manaBreak.minimumCharge+80 &&
      self.state==='RSI_DAMAGE_SMALL_FRONT' && self.facing===-foe.facing &&
      inside(held,20,24) && inside(age,10,12) && inside(anim,1,3) && range>=80 &&
      prior?.attack==='RSI_COMBO_Z' && last.attack==='ESI_COMBO_ZZ' && inside(interval,16,18) &&
      self.knockdown.now>=self.knockdown.max*.45 && foe.mp>=foe.mpMax*.5 &&
      !(foe.hitStop>0 || foe.worldStop>0);
  if (!(foe.mp>=foe.mpMax*.65)) return false;
  // A funded Power Break after ZZZ delays the next standing jab.
  // Confirm the actual hit interval before releasing, from either side.
  if (foe.state==='ESI_COMBO_ZZ' && light.test(self.state))
    return held>=18 && held<=23 && prior?.attack==='RSI_COMBO_Z' && last.attack===foe.state &&
      inside(interval,16,18) && age===6 && inside(anim,20,24);
  // The awakened dash string can hit again much sooner.
  return self.professionId==='RF' && rear && held===30 && !(foe.awakening?.remaining>0) &&
    foe.state==='ESI_DASH_COMBO_SSK_ZZ' && prior?.attack==='RSI_DASH_COMBO_Z' &&
    last.attack===foe.state && inside(interval,12,14) && inside(anim,38,45) &&
    range<=110 && self.knockdown.now<self.knockdown.max*.5;
}

// Offsets are from confirmed hits, observed in 60 Hz web duels. The
// attacker can change the route. Avoid borrowing a full charge window
// from one animation alone. No predicted inputs or future hits are read.
function releaseWindow(self,foe,hits,frame,held,charge,range) {
  const [last,prior,first]=hits;
  const age=frame-last.frame;
  const anim=frames(foe.animationTime);
  const awake=foe.awakening?.remaining>0;
  if (!self.grounded) {
    // LK has already landed while RF is still falling from a jump Z.
    // A closer pickup leaves too little time to refill from the landing.
    return self.professionId==='RF' && foe.professionId==='LK' && foe.grounded &&
      self.state==='RSI_DAMAGE_AIR_SMALL' && self.hitStop<=0 && self.hp>=self.hpMax*.65 &&
      self.facing===foe.facing && self.lastTouchLineId!=null && self.lastTouchLineId===foe.lineId &&
      inside(self.y-foe.y,260,310) && inside(self.vy,-1000,-675) && inside(range,45,105) &&
      last.attack==='RSI_JUMP_COMBO_Z' && foe.state==='RSI_JUMP_LANDING' && foe.skillId==null &&
      awake && inside(anim,11,16) && age===22 && held===22 && charge===0;
  }
  if (self.professionId==='GM' && foe.professionId==='LK' && foe.skillId===21034) {
    // Mortal Blow stops the victim but the half-second hold still runs.
    // At range the attacker has to travel before the follow-up jabs.
    return self.state==='RSI_DAMAGE_BIG_FRONT' && last.attack===21034 &&
      self.hp>=self.hpMax*.65 && awake && foe.mp<60 && inside(range,215,290) &&
      self.facing===-foe.facing && inside(anim,29,36) && inside(frames(self.hitStop),18,21) &&
      age===11 && held===11 && charge===0;
  }
  if (self.hitStop>0 || range>190) return false;
  if (charge===0 && foe.skillId==null && self.lineId===foe.lineId) {
    // A standing Z after the third jab confirms a fresh string. Do not
    // reset on ZZZ itself, which can still lead directly into a launcher.
    // An awakened socket hit can separate the two command contacts.
    if (awake && foe.professionId==='LK' && foe.state==='RSI_COMBO_Z' &&
        last.attack===foe.state && light.test(self.state) && inside(range,115,150) &&
        held===16 && inside(age,3,4) && inside(anim,11,15) &&
        hits.some(h=>h.attack==='RSI_COMBO_ZZZ' && frame-h.frame===held)) return true;
    // GM's running double slash has two distinct opportunities. Only
    // rearm on the first contact if RF has room before natural knockdown.
    if (foe.professionId==='GM' && foe.state==='ESI_DASH_COMBO_SSK_ZZ' && range<=110) {
      if (!awake && held===10 && age===held && last.attack===foe.state &&
          self.state==='RSI_DAMAGE_BIG_FRONT' && inside(anim,22,27)) return true;
      if (self.professionId==='RF' && held===6 && age===held && inside(anim,1,3) &&
          last.attack==='RSI_DASH_COMBO_Z' && range<=105 && /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) &&
          self.knockdown?.now<self.knockdown?.max*.7) return true;
    }
  }
  if (!prior) return false;
  const gap=last.frame-prior.frame;
  if (charge===0 && foe.professionId==='RF' && range<=115) {
    const drill=hit=>hit.attack==='RSI_A_RF_MEGADRILL_BREAK' || hit.attack===24203;
    if (foe.skillId===24203 && self.professionId==='LK' && self.lineId===foe.lineId &&
        Math.abs(self.y-foe.y)<10 && inside(anim,65,76)) {
      // A grounded burst at the wall has a shorter recovery than a
      // crossing Drill. Restart during the windup, before charge begins.
      if (!awake && self.state==='RSI_DAMAGE_BIG_BACK' && self.facing===foe.facing)
        return drill(last) && drill(prior) && inside(gap,15,17) && age===18 && held===18;
      return awake && self.state==='RSI_DAMAGE_BIG_FRONT' && foe.mp<45 &&
        drill(prior) && last.attack===24008 && inside(gap,10,12) && age===10 && held===21;
    }
    // A new ZZX after an aerial reset leaves room to rearm early in
    // the hold. A later hold could already break on the downward X.
    if (foe.skillId==null && foe.state==='RSI_COMBO_ZZX' && self.professionId!=='GM' &&
        light.test(self.state) && first?.attack==='RSI_JUMP_COMBO_X' && last.attack==='RSI_COMBO_ZZ' &&
        inside(gap,15,17) && inside(prior.frame-first.frame,9,21) && held===10 && anim<=2)
      return age===10;
    if (self.professionId==='GM' && foe.skillId===24204 && self.state==='RSI_DAMAGE_BIG_BACK' &&
        self.hp>=self.hpMax*.65 && awake && foe.mp<60 && prior.attack==='RSI_JUMP_COMBO_Z' &&
        last.attack===24204 && inside(gap,18,20) && inside(anim,24,28))
      return held===29 && age===10;
  }
  if (self.professionId==='LK' && foe.professionId==='LK') {
    // Two awakened running slashes pushing the defender downhill.
    return self.state==='RSI_DAMAGE_BIG_BACK' && last.attack==='RSI_DASH_COMBO_ZZ' &&
      prior.attack==='RSI_DASH_COMBO_Z' && foe.state===last.attack && foe.skillId==null &&
      awake && self.facing===foe.facing && self.hp>=self.hpMax*.65 &&
      foe.mp>=foe.mpMax*.65 && inside(foe.y-self.y,15,40) && range<=125 &&
      inside(gap,16,18) && age===9 && inside(held,18,23) && charge===0;
  }
  if (!first || held!==30) return false;
  const opening=prior.frame-first.frame;
  if (self.professionId==='LK' && foe.professionId==='RF') {
    // The first widely spaced Drill hits precede the faster ticks.
    // An unawakened Raven can reach the next contact much sooner.
    return foe.skillId===24203 && self.state==='RSI_DAMAGE_BIG_BACK' &&
      hits.every(h=>h.attack===24203 || h.attack==='RSI_A_RF_MEGADRILL_BREAK') &&
      awake && foe.mp<45 && range<=135 && inside(opening,14,16) && inside(gap,22,24) &&
      age===4 && inside(anim,77,84) && inside(charge,20,28);
  }
  if (foe.skillId!=null || !light.test(self.state)) return false;
  if (foe.professionId==='GM' && (self.professionId==='LK' || self.professionId==='RF')) {
    // Landing Z into the second slash. A late release here can push
    // the break through the first standing jab of the next string.
    if (first.attack!=='RSI_JUMP_COMBO_Z' || prior.attack!=='RSI_COMBO_Z' ||
        last.attack!=='ESI_COMBO_ZZ' || foe.state!==last.attack || !inside(gap,16,18) ||
        !inside(anim,15,22) || age!==4 || range>130) return false;
    if (inside(opening,12,16) && inside(charge,7,13)) return true;
    return inside(opening,8,10) && charge===0 && foe.mp>=180 &&
      !(foe.cooldowns?.[28203]>0) && foe.loadout?.some(s=>s?.skillId===28203);
  }
  if (self.professionId!=='RF' || foe.professionId!=='LK') return false;
  // Leave the bar alone on a short repeat, a frontal catch or an
  // unavailable Armor Break. React before a possible third-Z cancel.
  return self.state==='RSI_DAMAGE_SMALL_BACK' && self.facing===foe.facing &&
    first.attack==='RSI_COMBO_ZZZ' && prior.attack==='RSI_COMBO_Z' && last.attack==='RSI_COMBO_ZZ' &&
    foe.state==='RSI_COMBO_ZZZ' && inside(opening,11,13) && inside(gap,14,16) &&
    inside(anim,1,5) && age===12 && inside(charge,18,25) &&
    awake && foe.mp>=180 && inside(foe.y-self.y,15,40) && self.lineId!==foe.lineId &&
    !(foe.cooldowns?.[21204]>0) && foe.loadout?.some(s=>s?.skillId===21204);
}

// On a bend, depth changes along the floor. Measure the offset across
// that floor instead of rejecting a confirmed hit along its length.
function sameStrikeLine(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId) return false;
  const dz=self.z-foe.z;
  if (Math.abs(dz)<=45) return true;
  const line=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(line)) return false;
  const x=line.end[0]-line.start[0], z=line.end[2]-line.start[2];
  const length=Math.hypot(x,z);
  return length>0 && Math.abs(dz*x-(self.x-foe.x)*z)<=length*8;
}

// The first standing jab after a heavy finisher or Drastic Charge can
// start GM's ZZZZ into jump X. In the slower stance, a fresh hold on
// that contact still covers a spike two samples earlier than usual.
function ravenHeavyPickup(self,foe,hits,frame,held,range) {
  if (self.professionId!=='RF' || foe.professionId!=='GM' || foe.wayOfSword?.state!==-1 ||
      foe.state!=='RSI_COMBO_Z' || foe.skillId!=null || foe.awakening?.remaining>0 ||
      !inside(held,16,23) || self.manaBreak.charge!==0 || !light.test(self.state) ||
      range>145 || (self.x-foe.x)*foe.facing<=0 || Math.abs(self.y-foe.y)>15 ||
      !(self.knockdown?.now<self.knockdown?.max*.65)) return false;
  const [last,prior]=hits;
  return last.attack===foe.state && last.frame===frame &&
    (prior?.attack==='ESI_COMBO_SGM_ZZZX' || prior?.attack===28206);
}

// During a rear stagger the contact and the key clock can advance on
// different ticks. Only move the hold before a confirmed long follow-up.
function ravenRearm(self,foe,hits,frame,held,range) {
  if (foe.professionId!=='RF' || self.facing!==foe.facing ||
      self.state!=='RSI_DAMAGE_BIG_BACK' || Math.abs(foe.y-self.y)>12 ||
      self.knockdown?.now>=self.knockdown?.max*.6 || foe.worldStop>0 ||
      (self.x-foe.x)*foe.facing<=0 || range>135) return false;
  const [last,prior]=hits;
  const age=frame-last.frame, charge=self.manaBreak.charge;
  const animation=frames(foe.animationTime);
  if (foe.skillId===24203 && foe.state==='RSI_A_RF_MEGADRILL_BREAK') {
    // Both early drill hits connected. The remaining drill pulses end
    // before a new gauge is payable. Leave a few ticks of margin before
    // the first possible standing jab after the recovery.
    return self.hitStop<=0 && held===30 && charge>=6 && charge<10 &&
      inside(animation,66,73) && inside(age,17,20) && last.attack===foe.state &&
      prior?.attack===foe.state && inside(last.frame-prior.frame,14,17);
  }
  // A delayed hit behind a guarding Raven pins him in hit stop. A
  // standing jab is already starting. Restart the empty intent clock
  // once, leaving enough active samples for the spike after ZZXX.
  return self.professionId==='RF' && self.hp>=self.hpMax*.65 &&
    foe.skillId==null && foe.state==='RSI_COMBO_Z' && held===9 && charge===0 &&
    age===held && last.afterGuard && last.attack==null && inside(animation,2,5) && foe.hitStop<=0 &&
    inside(frames(self.hitStop),10,14) && inside(range,55,100);
}

// A Gale pickup can carry LK into the second slash while he is still
// falling. On a downhill landing the dash string can finish too soon
// for a restart on impact. On level ground wait for the actual hit.
function lkLandingRearm(self,foe,hits,frame,held,range,map) {
  const [last,prior,first]=hits;
  if (self.professionId!=='LK' || foe.professionId!=='GM' || !prior ||
      self.hp<self.hpMax*.6 || !light.test(self.state) || foe.skillId!=null ||
      foe.state!=='ESI_COMBO_ZZ' || foe.worldStop>0 || !foe.grounded ||
      (self.x-foe.x)*foe.facing<=0 || !inside(range,45,105) || Math.abs(self.z-foe.z)>35 ||
      !(self.knockdown?.now<self.knockdown?.max*.5)) return false;
  const charge=self.manaBreak.charge, phase=frames(foe.animationTime);
  const gale=foe.wayOfSword?.state===2;
  if (gale && !self.grounded && self.lastTouchLineId===foe.lineId) {
    return last.attack==='RSI_COMBO_Z' && prior.attack==='RSI_JUMP_COMBO_Z' &&
      self.facing===-foe.facing && self.hitStop<=0 && phase===0 && foe.mp<80 &&
      held===30 && inside(charge,2,7) && inside(frame-last.frame,7,11) &&
      inside(last.frame-prior.frame,21,26) && inside(self.y-foe.y,5,35) &&
      inside(self.vy,-1100,-700);
  }
  if (last.attack!==foe.state || prior.attack!=='RSI_COMBO_Z' || frame!==last.frame ||
      !inside(last.frame-prior.frame,16,18) || !inside(phase,14,17) ||
      Math.abs(self.y-foe.y)>35 || !sameStrikeLine(self,foe,map)) return false;
  if (gale) return first?.attack==='RSI_JUMP_COMBO_Z' &&
    inside(prior.frame-first.frame,26,30) && self.facing===-foe.facing &&
    held===30 && inside(charge,20,27) && foe.mp<80;
  // After an awakened, low MP aerial catch, a late hold cannot
  // cover the running slashes. Keep the normal clock on plain jabs.
  return charge===0 && foe.wayOfSword?.state!==-2 && foe.awakening?.remaining>0 &&
    foe.mp<80 && inside(held,16,25) &&
    (first?.attack==='RSI_JUMP_COMBO_Z' || first?.attack==='RSI_JUMP_COMBO_X') &&
    inside(prior.frame-first.frame,7,16);
}

// At the end of Rushing Sword, GM can turn inward and start a new
// jab with LK pinned to the wall. The rush has left a small charge.
// Commit only after the turn, with little chance of a funded cancel.
function cornerRushRearm(self,foe,last,held,range,map) {
  if (self.professionId!=='LK' || foe.professionId!=='GM' ||
      last.attack!=='ESI_SI_A_EL_RUSHING_SWORD' || self.state!=='RSI_DAMAGE_BIG_FRONT' ||
      foe.state!=='RSI_COMBO_Z' || foe.skillId!=null || frames(foe.animationTime)>2 ||
      !(foe.awakening?.remaining>0) || foe.mp>=40 || self.hp<self.hpMax*.65 ||
      held!==30 || !inside(self.manaBreak.charge,10,18) || range>15 ||
      self.facing!==foe.facing || self.hitStop>0 || foe.hitStop>0 ||
      !(self.knockdown?.now<self.knockdown?.max*.2)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor)) return false;
  const edge=self.facing<0?floor.end:floor.start;
  return (self.facing<0?floor.nextLine:floor.beforeLine)===-1 &&
    Math.abs(self.x-edge[0])<15 && Math.abs(self.z-edge[2])<15;
}

// The second jab tells us which part of a string the hold began on.
// Stay on the original clock for a faster reset, a different hit rhythm,
// an intervening effect or an attacker without Awakening.
function swordRearm(self,foe,hits,frame,held,range) {
  const [last,prior]=hits;
  if (!prior || !light.test(self.state) || range>145 ||
      Math.abs(self.y-foe.y)>45 || (self.x-foe.x)*foe.facing<=0 ||
      foe.skillId!=null || !(foe.awakening?.remaining>0) || foe.worldStop>0 ||
      self.manaBreak.charge!==0 || prior.attack!=='RSI_COMBO_Z' ||
      self.knockdown?.now>=self.knockdown?.max*.9) return false;
  const age=frame-last.frame, interval=last.frame-prior.frame;
  const phase=frames(foe.animationTime);
  // RF can be just short of 100 MP on GM's airborne X. Confirm the
  // third jab before shifting the still-empty hold into the launch.
  // A fresh string or high knockdown can lead to a quicker pickup.
  if (self.professionId==='RF' && foe.professionId==='GM' && foe.wayOfSword?.state===-2 &&
      foe.state==='ESI_COMBO_ZZZ' && last.attack==='ESI_COMBO_ZZ' &&
      self.hp>=self.hpMax*.65 && self.facing===-foe.facing && self.hitStop<=0 && foe.hitStop<=0 &&
      self.knockdown?.now>=self.knockdown?.max*.2 && self.knockdown.now<self.knockdown.max*.5)
    return held===23 && inside(interval,16,18) && inside(age,9,11) && phase<=3;
  if (last.attack!==foe.state) return false;
  // LK can launch early after the next ZZZ. Move only six samples to
  // keep the first payable dash X, even if he skips the longer route.
  if (foe.professionId==='LK') return foe.state==='RSI_COMBO_ZZ' &&
    interval===15 && held===5 && age===held && inside(phase,16,19) && self.hitStop<=0;
  // GM's awakened ZZZ into running ZZ leaves time for a new hold on
  // the confirmed second jab. A full Annihilation bar changes the route.
  return foe.professionId==='GM' && foe.state==='ESI_COMBO_ZZ' && foe.wayOfSword?.state!==-2 &&
    interval===17 && age===0 && inside(held,12,17) && inside(phase,14,16) &&
    (held<=14 || self.knockdown?.now>=self.knockdown?.max*.45) && foe.mp<240;
}

// The input clock advances during hit stop. Rearm an empty gauge only
// after a confirmed stagger with enough separation for another hold.
function staggeredRearm(self,foe,hits,frame,held,range) {
  if (self.hp<self.hpMax*.65 || self.grounded || self.lastTouchLineId==null ||
      self.manaBreak.charge!==0 || foe.worldStop>0 || !(foe.awakening?.remaining>0) ||
      self.knockdown?.now>=self.knockdown?.max*.7) return false;
  const [last,prior]=hits;
  const gap=(self.x-foe.x)*foe.facing,age=frame-last.frame;
  // GM's armored X caught a falling opponent on its own slope. Preserve
  // the shorter hold on a grounded hit or an attack from behind.
  if (self.professionId==='GM' && foe.professionId==='GM')
    return held===11 && age===held && foe.state==='RSI_COMBO_X' && last.attack===foe.state &&
      self.state==='RSI_DAMAGE_BIG_FRONT' && foe.grounded && self.lastTouchLineId===foe.lineId &&
      foe.wayOfSword?.state===-2 && foe.superArmor && self.hitStop<=0 &&
      self.facing===-foe.facing && gap>0 && range<=110 &&
      inside(self.y-foe.y,45,100) && self.vy<0 && inside(frames(foe.animationTime),18,23);
  if (!prior || Math.abs(self.z-foe.z)>35) return false;
  // A second air slash leaves GM below the falling Raven. A single strike
  // or a shallower fall can lead to a much earlier standing pickup.
  if (self.professionId==='RF' && foe.professionId==='GM')
    return held===16 && self.state==='RSI_DAMAGE_AIR_SMALL' && foe.state==='RSI_JUMP_COMBO_Z' &&
      last.attack===foe.state && prior.attack===foe.state && inside(last.frame-prior.frame,24,30) &&
      !foe.grounded && self.lastTouchLineId===foe.lastTouchLineId && self.hitStop<=0 &&
      self.facing===-foe.facing && age===held && gap>0 && range<=125 &&
      inside(self.y-foe.y,80,130) && self.vy<0 && foe.vy<self.vy-750;
  // Charged Bolt clipped a knight behind the caster. Wait for a separate
  // hit to confirm a long freeze and the need for a turn before pursuit.
  if (foe.professionId!=='RF' || foe.skillId!==24032 || !foe.grounded ||
      prior.attack!==24032 || last.attack!=null || self.lastTouchLineId!==foe.lineId ||
      self.facing!==foe.facing) return false;
  // The core caught GM high behind Raven. He needs a running slash
  // before the jab. A lower pickup can reach the jab much sooner.
  if (self.professionId==='GM')
    return last.kind==='core' && self.state==='RSI_DAMAGE_BIG_FRONT' && held===25 &&
      inside(self.y-foe.y,115,160) && inside(gap,-410,-315) &&
      inside(age,7,9) && inside(frames(self.hitStop),10,14);
  if (self.professionId!=='LK' || Math.abs(self.y-foe.y)>75) return false;
  if (self.state==='RSI_DAMAGE_BIG_BACK')
    return held===24 && age===7 && inside(gap,-105,-55) && inside(frames(self.hitStop),10,14);
  return self.state==='RSI_DAMAGE_BIG_FRONT' && held===18 && inside(age,5,9) &&
    inside(gap,-410,-315) && inside(frames(self.hitStop),10,16);
}

// After a grounded ZZ into X, the knockback can carry LK off a shelf.
// Raven's second X then launches LK above the lower landing. A steeper
// drop can separate them before the first X has finished its swing.
function retapBeforeRavenDrop(self,foe,map,hits,held) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || foe.state!=='RSI_COMBO_ZZX' ||
      foe.skillId!=null || !(foe.awakening?.remaining>0) || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || held!==30 ||
      self.hp<self.hpMax*.65 || !(self.knockdown?.now<self.knockdown?.max*.4) ||
      foe.worldStop>0 || foe.hitStop>0) return false;
  // A delayed Core hit during the freeze changes the pickup time,
  // but the two confirmed sword hits still identify the launch.
  const core=hits[0].attack===24402 && hits[0].kind==='effect';
  const [last,prior]=core?hits.slice(1):hits,dir=foe.facing,charge=self.manaBreak.charge;
  if (!last) return false;
  const gap=(self.x-foe.x)*dir,anim=frames(foe.animationTime),stop=frames(self.hitStop);
  // When the defender is already at the lip, waiting for impact
  // leaves too little time to rearm for the jumping pursuit.
  const early=self.state==='RSI_DAMAGE_SMALL_BACK' && last.attack==='RSI_COMBO_ZZ' &&
    prior?.kind==='effect' && inside(anim,10,12) && !stop && inside(charge,38,48) &&
    inside(gap,220,275) && self.hp>=self.hpMax*.8 && foe.mp<110;
  if (!early && (!/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) ||
      !(charge>0 && charge<self.manaBreak.minimumCharge*.35) || last.attack!==foe.state ||
      prior?.attack!=='RSI_COMBO_ZZ' || !inside(last.frame-prior.frame,20,22) ||
      !(self.vx*dir>650) || !inside(gap,50,100))) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || (dir>0?floor.nextLine:floor.beforeLine)!==-1 ||
      Math.abs(floor.start[1]-floor.end[1])>8 || Math.abs(floor.start[2]-floor.end[2])>25)
    return false;
  const edge=dir>0?floor.end:floor.start,room=(edge[0]-self.x)*dir;
  if (core) {
    if (early || self.state!=='RSI_DAMAGE_BIG_FRONT' || !inside(room,35,65) || stop ||
        !inside(anim,31,34) || !inside(hits[0].frame-last.frame,5,7)) return false;
    const lower=clearDropDeck(map,floor,dir,200,25);
    return !!lower && [lower.start,lower.end].every(p=>inside(edge[1]-p[1],235,320));
  }
  if (early) {
    if (!inside(room,0,20)) return false;
    const lower=clearDropDeck(map,floor,dir,200,25);
    return !!lower && [lower.start,lower.end].every(p=>inside(edge[1]-p[1],315,500));
  }
  const farther=room>105 && room<=130 && self.state==='RSI_DAMAGE_BIG_BACK' &&
    stop===5 && inside(anim,20,24) && inside(charge,25,34) && foe.mp<90;
  if (!farther && (!inside(room,45,105) || stop!==1 || !inside(anim,28,32))) return false;
  const lower=clearDropDeck(map,floor,dir,200,25);
  return !!lower && [lower.start,lower.end].every(p=>inside(edge[1]-p[1],235,320));
}

// Raven's descending X can put the victim down on an upper deck while
// Raven lands below it. Check after ZZXX, when both trajectories are
// visible. Preserve a funded bar, and keep holding if either landing
// could be on the other fighter's level.
function separatedSpike(self,foe,map,range) {
  const m=self.manaBreak;
  if (foe.professionId!=='RF' || foe.state!=='RSI_JUMP_COMBO_X' || foe.skillId!=null ||
      self.state!=='RSI_DAMAGE_AIR_UP' || self.grounded || foe.grounded || self.hitStop>0 ||
      foe.hitStop>0 || foe.worldStop>0 || self.lastTouchLineId==null || foe.lastTouchLineId==null ||
      self.lastTouchLineId===foe.lastTouchLineId || !map?.lines || self.hp<self.hpMax*.55 ||
      m.charge<m.minimumCharge-3 || m.charge>=m.minimumCharge ||
      !inside(frames(foe.animationTime),7,9) || range>155 || Math.abs(self.z-foe.z)>25 ||
      !inside(self.vy,200,750) || !inside(foe.vy,0,700) ||
      (self.x-foe.x)*foe.facing<=0 || self.vx*foe.facing<0) return false;
  const upper=surfaceBelow(map,self.x,self.y,self.z,25);
  if (!normalFloor(upper) || upper.lineId!==self.lastTouchLineId ||
      Math.abs(upper.end[1]-upper.start[1])>6 || Math.abs(upper.end[2]-upper.start[2])>20) return false;
  const height=Math.min(upper.start[1],upper.end[1]);
  // Bound Raven's remaining rise conservatively with ordinary jump
  // gravity. A fast fall slows his ascent sooner in this simulation.
  if (foe.y+foe.vy*foe.vy/8000+12>=height || !inside(self.y-height,75,145)) return false;
  const lower=surfaceBelow(map,foe.x,foe.y,foe.z,25);
  if (!normalFloor(lower) || lower.lineId!==foe.lastTouchLineId ||
      Math.max(lower.start[1],lower.end[1])>height-225) return false;
  return [65,140,190].every(d=>surfaceBelow(map,self.x+foe.facing*d,self.y,self.z,25)===upper);
}

// Moving the start of a hold is useful only when the next likely hit
// arrives well after the minimum. Keep an existing bar on short routes.
// These are 60 Hz web timings. No enemy input or future event is read.
function longPickup(self,foe,map,hits,frame,held) {
  const [last,prior,first]=hits;
  if (!self.grounded || !foe.grounded || self.lineId==null ||
      !(self.knockdown?.now<self.knockdown?.max*.6) || foe.worldStop>0 ||
      Math.abs(self.y-foe.y)>40 || !sameLane(self,foe,map)) return false;
  const m=self.manaBreak;
  const ahead=(self.x-foe.x)*foe.facing;
  const age=frame-last.frame, anim=frames(foe.animationTime);
  const range=Math.hypot(self.x-foe.x,self.z-foe.z);
  if (range>145) return false;
  if (foe.professionId==='LK') {
    // A landing jab after a long aerial hit can carry a small charge
    // into ZZ. With space for a full launcher, the first payable hit can
    // be the spike. Re-arm once while ZZ is starting, never on a short
    // floor where another standing jab could reach the charge sooner.
    // After air X, use the first confirmed ZZ. Waiting two more ticks
    // can leave the meter at 99.67 on the next spike.
    if (self.professionId==='RF' && held===30 && inside(m.charge,1,14) &&
        self.hp>=self.hpMax*.65 && self.hitStop<=0 && foe.hitStop<=0 &&
        light.test(self.state) && self.lineId===foe.lineId && self.knockdown.now<self.knockdown.max*.2 &&
        foe.skillId==null && foe.state==='RSI_COMBO_ZZ' && inside(anim,1,5) &&
        last.attack==='RSI_COMBO_Z' &&
        (age===9 || age===7 && prior?.attack==='RSI_JUMP_COMBO_X') &&
        ['RSI_JUMP_COMBO_X','RSI_JUMP_COMBO_Z'].includes(prior?.attack) &&
        inside(last.frame-prior.frame,22,28) && Math.abs(self.y-foe.y)<=10 &&
        Math.abs(self.z-foe.z)<=25 && inside(ahead,55,105)) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor)) {
        const edge=foe.facing>0?floor.end:floor.start;
        if ((edge[0]-self.x)*foe.facing>=1350 && Math.abs(edge[1]-self.y)<10 &&
            Math.abs(edge[2]-self.z)<25) return true;
      }
    }
    // On a clean aerial reset, wait for the landing jab. An earlier
    // pickup or an armored LK can still take a much shorter route.
    if (foe.state==='RSI_COMBO_Z' && last.attack===foe.state && foe.skillId==null)
      return held===29 && m.charge===0 && inside(age,6,7) && !foe.superArmor &&
        self.hitStop<=0 && light.test(self.state) && self.hp>=self.hpMax*.55 &&
        self.knockdown.now<self.knockdown.max*.2 && self.lineId===foe.lineId &&
        ahead>0 && range<=120 && (foe.cooldowns?.[21204]>0 || prior?.attack===21402) &&
        hits.some(h=>h.attack==='RSI_JUMP_COMBO_X' && inside(last.frame-h.frame,20,24));
    // The roll crossed through us. Its return dash has two early
    // strikes before the third slash can trigger the payment.
    return last.attack==='ESSI_SI_A_ES_ROLLING' && age===10 && held===10 &&
      foe.skillId===21217 && foe.state===last.attack && m.charge===0 &&
      self.state==='RSI_DAMAGE_BIG_FRONT' && self.lineId===foe.lineId &&
      inside(ahead,-90,-25) && inside(anim,9,16) && self.hitStop>0;
  }
  if (foe.professionId==='RF') {
    // Jump Z into Weapon Crash. A live core adds an earlier hit that
    // can already break the string with the original hold.
    return last.attack==='RSI_JUMP_COMBO_Z' && age===10 && held===10 &&
      light.test(self.state) && m.charge===0 && self.hitStop<=0 &&
      foe.skillId===24204 && !(foe.awakening?.remaining>0) &&
      inside(anim,5,10) && inside(ahead,50,140);
  }
  if (foe.professionId!=='GM' || !light.test(self.state) || self.hitStop>0 ||
      foe.skillId!=null || foe.state!=='ESI_COMBO_ZZ' || foe.state!==last.attack ||
      first?.attack!=='RSI_JUMP_COMBO_Z' || prior?.attack!=='RSI_COMBO_Z' ||
      held!==30 || !inside(m.charge,1,15) || age!==5 || ahead<=0 ||
      !inside(prior.frame-first.frame,11,16) || !inside(last.frame-prior.frame,16,18) ||
      !inside(anim,17,23)) return false;
  // A short jump immediately followed by Z, ZZ leaves the bar just
  // started at the second jab. A funded Power Break after ZZZ delays
  // the following standing Z by most of its recovery.
  return foe.mp>=150 && !(foe.cooldowns?.[28203]>0) &&
    foe.loadout?.some(s=>s?.skillId===28203) &&
    !self.buffs?.some(b=>b.templateId===237 || b.templateId===249);
}

// A funded Power Break adds a long recovery before GM can jab again.
// Reset during a confirmed approach, while a fresh hold can still
// cover both the active skill and its grounded follow-up.
function powerBreakPickup(self,foe,hits,frame,held,range) {
  if (foe.professionId!=='GM' || foe.skillId!=null || range>125 ||
      !(foe.mp>=195) || foe.cooldowns?.[28203]>0 || !foe.loadout?.some(s=>s?.skillId===28203) ||
      self.buffs?.some(b=>b.templateId===237 || b.templateId===249) ||
      self.hitStop>0 || foe.worldStop>0 || foe.hitStop>0) return false;
  const [last,prior]=hits, age=frame-last.frame;
  // GM's third running slash can carry both fighters to the same
  // position. Confirm the second and third hits before rearming.
  if (foe.state==='ESI_DASH_COMBO_SSK_ZZZ' && last.attack===foe.state)
    return prior?.attack==='ESI_DASH_COMBO_SSK_ZZ' && inside(last.frame-prior.frame,13,17) &&
      self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
      Math.abs(self.y-foe.y)<=35 && range<=75 && self.facing===-foe.facing &&
      self.state==='RSI_DAMAGE_BIG_FRONT' && self.knockdown?.now<self.knockdown?.max*.4 &&
      held===30 && age===5 && inside(frames(foe.animationTime),16,24) && inside(self.manaBreak.charge,2,12);
  const dash=foe.state==='ESI_DASH_COMBO_SSK_ZZ';
  if (self.professionId!=='LK' || (self.x-foe.x)*foe.facing<=0 ||
      !(self.knockdown?.now<self.knockdown?.max*(dash ? .9 : .8))) return false;
  if (!self.grounded && !foe.grounded && self.lastTouchLineId!=null &&
      self.lastTouchLineId===foe.lastTouchLineId && self.state==='RSI_DAMAGE_AIR_SMALL' &&
      foe.state==='RSI_JUMP_COMBO_Z' && last.attack===foe.state && inside(age,16,20) &&
      held===18 && self.manaBreak.charge===0 && inside(self.vy,-425,-190) &&
      foe.vy < -1050 && inside(self.y-foe.y,35,90) && range<=95) return true;
  if (!foe.grounded || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>35) return false;
  const anim=frames(foe.animationTime), charge=self.manaBreak.charge;
  if (last.attack!==foe.state || !prior) return false;
  if (dash && prior.attack==='RSI_DASH_COMBO_Z')
    return held===30 && inside(age,15,20) && inside(anim,32,36) && inside(charge,15,35) && inside(last.frame-prior.frame,11,15);
  return foe.state==='ESI_COMBO_ZZ' && prior.attack==='RSI_COMBO_Z' &&
    held===29 && inside(age,4,8) && inside(anim,18,24) && charge===0 && inside(last.frame-prior.frame,15,19);
}

// A low pickup from LK can lead straight into a launch. Confirm the
// landing jab and the follow-up animation while the bar is still empty.
// Preserve the old hold if an earlier Armor Break is affordable.
function landingJab(self,foe,hits,frame,held,ahead) {
  const [last,prior,first]=hits;
  if (!prior || last.attack!=='RSI_COMBO_Z' || foe.skillId!=null ||
      foe.awakening?.remaining>0 || foe.superArmor || !light.test(self.state) ||
      !(self.knockdown?.now<self.knockdown?.max*.33) || self.lastTouchLineId==null ||
      self.lastTouchLineId!==foe.lineId || !inside(self.y-foe.y,-5,65)) return false;
  const age=frame-last.frame;
  const second=foe.state==='RSI_COMBO_ZZ' && age===7 && frames(foe.animationTime)<=3 && held<26;
  const lastEmpty=foe.state==='RSI_COMBO_Z' && age===5 && held===30;
  if (!second && !lastEmpty) return false;
  const socket=prior.attack===21402 && last.frame-prior.frame===1;
  const jump=socket ? first : prior;
  if (!jump) return false;
  const interval=last.frame-jump.frame;
  if (jump.attack==='RSI_JUMP_COMBO_X')
    return inside(interval,8,16) && ahead>=90 && (foe.cooldowns?.[21204]>0 || foe.mp<150);
  return jump.attack==='RSI_JUMP_COMBO_Z' && socket && inside(interval,7,27) && foe.mp<100;
}

// A jump pickup into grounded Z can leave a long wait through 66X
// and the falling X. Keep a few spare gauge ticks for a faster cancel.
function ravenPickup(self,foe,hits,frame,held,ahead) {
  const [last,prior,first]=hits;
  if (self.professionId!=='RF' || foe.skillId!=null || !inside(ahead,50,105) ||
      Math.abs(self.z-foe.z)>25 || self.hp<self.hpMax*.55 ||
      !(self.knockdown?.now<self.knockdown?.max*.25) ||
      self.lastTouchLineId==null || self.lastTouchLineId!==foe.lineId) return false;
  const age=frame-last.frame;
  // On a rear catch, the landing jab can hit before Raven touches
  // down. Waiting for that hit leaves little margin on a quick launch.
  if (self.facing===foe.facing) {
    if (self.grounded || self.state!=='RSI_DAMAGE_AIR_SMALL' || last.attack!=='RSI_JUMP_COMBO_Z' ||
        age!==held || foe.mp>=30 || !inside(self.y-foe.y,75,175) || self.vy>=-650) return false;
    // With active Iron Body, allow the fast follow-up as soon as the
    // knight reaches the ground. Otherwise confirm the new jab first.
    if (foe.superArmor) return foe.state===last.attack && inside(held,18,21);
    return foe.awakening?.remaining>0 && held===24 && foe.state==='RSI_COMBO_Z' &&
      inside(frames(foe.animationTime),3,6);
  }
  if (!prior || last.attack!=='RSI_COMBO_Z' || self.state!=='RSI_DAMAGE_SMALL_FRONT' ||
      !self.grounded || self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>10 ||
      !(self.awakening?.remaining>0) || foe.awakening?.remaining>0 || foe.mp>=150) return false;
  // A socket one sample before the jab displaces the spike from the
  // previous hit slot. Leave direct spikes to the existing pickup.
  if (prior.attack===21402 && last.frame-prior.frame===1)
    return first?.attack==='RSI_JUMP_COMBO_X' && inside(last.frame-first.frame,23,26) &&
      foe.state===last.attack && foe.superArmor && age===3 && inside(held,26,29) &&
      self.knockdown.now<self.knockdown.max*.15;
  return prior.attack==='RSI_JUMP_COMBO_Z' && inside(last.frame-prior.frame,12,16) && inside(held,18,22) &&
    foe.state==='RSI_COMBO_ZZ' && age===7 && frames(foe.animationTime)<=3 &&
    !foe.superArmor && foe.cooldowns?.[21204]>1;
}

function steadyPickup(self,foe,hits,frame,held,range,map) {
  const ahead=(self.x-foe.x)*foe.facing;
  // The fourth GM jab launches high enough for an air X and a
  // grounded pickup. If the empty hold began on that launch, shift
  // it into the ascent. Allow four more ticks of margin at lower
  // health and preserve any earlier charge for the spike.
  if (foe.professionId==='GM' && held===(self.hp>=self.hpMax*.6 ? 17 : 13) && self.manaBreak.charge===0 &&
      frame-hits[0].frame===held && hits[0].attack==='ESI_COMBO_ZZZZ' &&
      foe.state===hits[0].attack && foe.skillId==null && !(foe.awakening?.remaining>0) &&
      self.state==='RSI_DAMAGE_AIR_UP' && !self.grounded && foe.grounded &&
      self.hitStop<=0 && foe.hitStop<=0 && foe.worldStop<=0 &&
      self.knockdown?.now<self.knockdown?.max*.4 && self.lastTouchLineId!=null &&
      inside(self.vy,1050,1600) && inside(self.y-foe.y,90,245) &&
      ahead>0 && inside(range,85,205)) return true;
  if (self.manaBreak.charge!==0 || foe.worldStop>0 || foe.hitStop>0 || self.hitStop>0 ||
      !foe.grounded || range>135 || !inside(held,10,30) || ahead<=0) return false;
  // A low jab after a long fall can be followed by a dash launch.
  // Wait to see the second jab start. A protected attacker or an
  // affordable Armor Break can shorten the gap to the next hit.
  if (foe.professionId==='LK' && foe.state==='RSI_COMBO_ZZ' && foe.skillId==null &&
      !foe.superArmor && foe.mp>=100 && (foe.mp<155 || foe.cooldowns?.[21204]>0) &&
      frames(foe.animationTime)<=3 && held>=22 && frame-hits[0].frame===7 &&
      hits[0].attack==='RSI_COMBO_Z' && hits[1] &&
      ['RSI_JUMP_COMBO_X','RSI_JUMP_COMBO_Z'].includes(hits[1].attack) &&
      inside(hits[0].frame-hits[1].frame,17,26) && light.test(self.state) &&
      self.grounded && self.lineId!=null && self.lineId===foe.lineId &&
      self.hp>=self.hpMax*.55 && self.knockdown?.now<self.knockdown?.max*.3 &&
      range<=110) return true;
  if (foe.professionId==='LK') return ravenPickup(self,foe,hits,frame,held,ahead) ||
    landingJab(self,foe,hits,frame,held,ahead);
  if (foe.professionId!=='RF' || !(foe.awakening?.remaining>0) ||
      !self.grounded || Math.abs(self.y-foe.y)>35 || !sameLane(self,foe,map) ||
      !(self.knockdown?.now<self.knockdown?.max*.6)) return false;
  const [last,prior]=hits, age=frame-last.frame;
  if (!prior) return false;
  // A grounded Drill has to finish its rapid pulses before the
  // standing follow-up. A crossing Drill can recover much sooner.
  if (foe.skillId===24203 && foe.state==='RSI_A_RF_MEGADRILL_BREAK')
    return self.state==='RSI_DAMAGE_BIG_FRONT' && last.attack===foe.state && prior.attack===foe.state &&
      inside(last.frame-prior.frame,15,17) && inside(frames(foe.animationTime),63,70) &&
      age===16 && inside(held,26,29);
  // Confirm two periodic effect hits on the same lane. A normal jab
  // or a new cast invalidates this estimate.
  return foe.state==='RSI_WAIT' && foe.skillId==null && held===28 && age===27 &&
    last.kind==='effect' && prior.kind==='effect' && last.attack==null && prior.attack==null &&
    last.frame-prior.frame===36 && self.state==='RSI_DAMAGE_SMALL_BACK' && range<=110;
}

// A late pickup can leave a full second hold before the next payable
// hit. The offsets below use observed hits and current animation time.
// Keep the earlier hold at low HP or near natural knockdown.
function latePickup(self,foe,hits,frame,held,range) {
  if (self.hp<self.hpMax*.60 || self.hitStop>0 || foe.lineId==null ||
      !(self.knockdown?.now<self.knockdown?.max*.35) || range>145 ||
      Math.abs(self.z-foe.z)>35 || (self.x-foe.x)*foe.facing<=0 ||
      !foe.grounded || foe.hitStop>0 || foe.worldStop>0) return false;
  const [last,prior]=hits;
  const age=frame-last.frame;
  const anim=frames(foe.animationTime);
  // LK has landed under a falling Raven. A ready Armor Break after ZZ
  // leaves room for another tap. An awakened chase can be faster.
  if (foe.professionId!=='RF' && self.manaBreak.charge!==0) return false;
  if (foe.professionId==='LK') return held===18 && self.professionId==='RF' &&
    !self.grounded && self.state==='RSI_DAMAGE_AIR_SMALL' && self.facing===foe.facing &&
    self.lastTouchLineId!=null && foe.lineId===self.lastTouchLineId &&
    foe.state==='RSI_JUMP_LANDING' && foe.skillId==null && foe.superArmor &&
    foe.mp>=150 && !(foe.awakening?.remaining>0) && foe.loadout?.some(s=>s?.skillId===21204) &&
    !(foe.cooldowns?.[21204]>0) && age===held && last.attack==='RSI_JUMP_COMBO_Z' &&
    inside(self.y-foe.y,265,345) && self.vy<0 && anim<=9;
  if (!self.grounded || self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>40 ||
      !(foe.awakening?.remaining>0)) return false;
  // Drill's opening hit can be followed by a second slow pulse.
  // A late entry into the fast pulses must keep the original hold.
  if (foe.professionId==='RF') return held===30 && foe.skillId===24203 &&
    foe.state==='RSI_A_RF_MEGADRILL_BREAK' && last.attack===foe.state &&
    self.manaBreak.charge>=6 && self.manaBreak.charge<8 && inside(anim,64,73) &&
    /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) &&
    (age===33 || prior?.attack===foe.state && frame-prior.frame===33 && inside(age,15,19));
  // A low knockdown jab after a long stagger gives GM time to
  // launch. A ready, funded Power Break shortens this window.
  return foe.professionId==='GM' && held===29 && last.attack==='RSI_COMBO_Z' &&
    foe.skillId==null && light.test(self.state) && self.knockdown.now<self.knockdown.max*.2 &&
    (foe.mp<135 || foe.cooldowns?.[28203]>0) &&
    (foe.state===last.attack && inside(age,6,9) && anim<=21 ||
     foe.state==='ESI_COMBO_ZZ' && inside(age,10,13) && anim<=6 && prior?.attack===28206);
}

// LK can be a few charge ticks short on the airborne X. Confirm two clean
// jabs and the attack rhythm before moving an empty hold to the landing Z.
function lkBeforeLaunch(self,foe,hits,frame,held,range,map) {
  const [last,prior]=hits;
  if (self.professionId!=='LK' || !prior || !light.test(self.state) ||
      self.hp<self.hpMax*.6 || self.manaBreak.charge!==0 ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.hitStop>0 || foe.hitStop>0 || foe.worldStop>0 || foe.skillId!=null ||
      (self.x-foe.x)*foe.facing<=0 || !inside(range,65,135)) return false;
  const age=frame-last.frame, interval=last.frame-prior.frame;
  const anim=frames(foe.animationTime),kd=self.knockdown;
  // A slower first X lets LK break on the spike itself. Do not restart
  // against a busy Core or a string that is already near knockdown.
  if (foe.professionId==='RF') return foe.state==='RSI_COMBO_ZZX' &&
    prior.kind==='effect' && prior.attack==null && last.attack==='RSI_COMBO_ZZ' && interval===16 &&
    age===12 && held===28 && inside(anim,3,4) && foe.awakening?.remaining>2 &&
    foe.core?.phase==='idle' && kd?.now<kd?.max*.3 && Math.abs(self.y-foe.y)<=50;
  // At lower knockdown GM can continue into running ZZ. Near an edge
  // or a wall the fourth jab also leads to a much earlier payable hit.
  // Restart late in the second jab. Waiting for the third jab loses
  // two charge ticks on GM's fastest standing pickup.
  if (foe.professionId!=='GM' || foe.state!=='ESI_COMBO_ZZ' || foe.awakening?.remaining>0 ||
      prior.attack!=='RSI_COMBO_Z' || last.attack!=='ESI_COMBO_ZZ' || interval!==17 ||
      age!==8 || held!==21 || !inside(anim,25,26) || self.facing!==-foe.facing ||
      !(kd?.now>=kd?.max*.65 && kd.now<kd.max*.8) || !(foe.cooldowns?.[28203]>1.5)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=8 &&
    Math.abs(floor.start[2]-floor.end[2])<=25 &&
    ((foe.facing>0?floor.end:floor.start)[0]-self.x)*foe.facing>=320;
}

// A close ZZ gives Raven time to start the hold before ZZZ or Power
// Break brings his MP over the usual reserve. The same cue can restart
// an early hold. Count from actual contact, including both hit stops.
function ravenJabWindow(self,foe,hits,frame,map) {
  if (self.professionId!=='RF' || foe.professionId!=='GM' || !map?.lines ||
      !self.grounded || self.lineId==null || !foe.grounded || self.lineId!==foe.lineId ||
      self.state!=='RSI_DAMAGE_SMALL_FRONT' || foe.state!=='ESI_COMBO_ZZ' ||
      foe.skillId!=null || foe.awakening?.remaining>0 || self.facing!==-foe.facing ||
      self.hitStop>0 || self.worldStop>0 || foe.hitStop>0 || foe.worldStop>0 ||
      self.hp<self.hpMax*.5 || self.mp<self.manaBreak.minimumCharge+50 ||
      self.manaBreak.charge>0 ||
      self.manaBreak.holdIntent?.x>0 || self.manaBreak.pendingDown || self.manaBreak.active ||
      foe.mp<180 || Math.abs(self.y-foe.y)>20) return false;
  const [last,prior]=hits;
  // The lake walkway is diagonal. Measure across its depth as well.
  const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  if ((self.x-foe.x)*foe.facing<=0 || last?.attack!==foe.state || prior?.attack!=='RSI_COMBO_Z' ||
      !inside(last.frame-prior.frame,16,18) || !inside(frames(foe.animationTime),19,24)) return false;
  // At point-blank range with Power Break still active, a running
  // follow-up can leave a late gap before the next jab. Re-time
  // only a continuous hold that started on the first hit.
  if (self.knockdown.now>=self.knockdown.max*.55) {
    return self.knockdown.now<=self.knockdown.max*.7 && gap<40 &&
      frame-last.frame===5 && frames(self.manaBreak.holdIntent?.z)===frame-prior.frame &&
      self.hp>=self.hpMax*.53 && self.mp>=self.mpMax*.6 &&
      foe.wayOfSword?.state===-2 && foe.mp>=foe.mpMax*.75 &&
      self.buffs?.some(b=>b.templateId===237);
  }
  if (frame-last.frame!==6 || !inside(gap,40,120)) return false;
  // With Power Break available the early window covers its first
  // grounded follow-up. Do not restart a hold already covering it.
  if (foe.wayOfSword?.state===-1) {
    // At a flat wall a fourth cut and jump X reach the next jab
    // later than Power Break. Keep the existing hold on that route.
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(self.z-foe.z)<25 &&
        Math.abs((foe.facing>0?floor.end:floor.start)[0]-self.x)<35) return false;
    return gap<=75 && self.mp>=self.mpMax*.55 && !self.manaBreak.holdIntent?.z &&
      !(foe.cooldowns?.[28203]>0) && foe.loadout?.some(s=>s?.skillId===28203);
  }
  return foe.wayOfSword?.state===-2 && foe.mp>=foe.mpMax*.75 &&
    self.knockdown.now>=self.knockdown.max*.3 && self.buffs?.some(b=>b.templateId===237);
}

// A wall launch and a delayed second hit of Critical Dive have different
// clocks. During the latter the input latch fills while charge is frozen.
function ravenLaunchReset(self,foe,map,hits,frame,held,range) {
  if (self.professionId!=='RF' || foe.professionId!=='GM' || self.manaBreak.charge!==0 ||
      !foe.grounded || !map?.lines || foe.awakening?.remaining>0 || foe.worldStop>0 ||
      range>155 || (self.x-foe.x)*foe.facing<=0 || Math.abs(self.z-foe.z)>30) return false;
  const [last,prior]=hits;
  if (foe.state==='ESI_COMBO_ZZZZ' && last.attack===foe.state &&
      prior?.attack==='ESI_COMBO_ZZZ' && inside(last.frame-prior.frame,19,21) &&
      !self.grounded && self.lastTouchLineId===foe.lineId && self.state==='RSI_DAMAGE_AIR_UP' &&
      self.hp>=self.hpMax*.6 && self.hitStop<=0 && self.facing===-foe.facing &&
      foe.wayOfSword?.state===-1 && held===15 && frame-last.frame===15 &&
      inside(self.y-foe.y,145,200) && self.vy>900 && range<=100) {
    const floor=map.lines.find(l=>l.lineId===foe.lineId);
    return normalFloor(floor) && (foe.facing>0?floor.nextLine:floor.beforeLine)===-2 &&
      Math.abs((foe.facing>0?floor.end:floor.start)[0]-self.x)<=8;
  }
  return foe.skillId===28036 && foe.state==='ESI_SA_SGM_CRITICAL_DIVE_HIT' &&
    last.attack===foe.state && prior?.attack==='ESI_SA_SGM_CRITICAL_DIVE' &&
    inside(last.frame-prior.frame,16,19) && frame-last.frame===19 && held===30 &&
    self.state==='RSI_DAMAGE_BIG_BACK' && !self.grounded && self.facing===foe.facing &&
    self.hitStop>0 && self.lastTouchLineId!==foe.lineId && inside(foe.y-self.y,20,65) &&
    self.knockdown.now<self.knockdown.max*.2;
}

export function createBreakRetap() {
  const hits=[];
  let lastSeen,lastRelease,guardedCrash;
  function reset(){hits.length=0;lastSeen=null;lastRelease=guardedCrash=-Infinity;}
  function observe(self,foe,events,frame) {
    if (lastSeen!==frame-1) reset();
    lastSeen=frame;
    for (const e of events) {
      if (e.actorId===self.id && (e.type==='manaBreakTriggered'||e.type==='hit')) {
        hits.length=0;
        guardedCrash=-Infinity;
      } else if (e.type==='hit' && e.actorId===foe.id && e.targetId===self.id) {
        const attack=e.origin?.state??e.origin?.skillId??e.skillId;
        if (e.guarded || e.countered || !(e.amount>0)) {
          hits.length=0;
          guardedCrash=e.guarded && !e.countered && attack===24204 ? frame : -Infinity;
          continue;
        }
        if (hits.length && frame-hits[0].frame>45) hits.length=0;
        hits.unshift({attack,frame,kind:e.origin?.kind,afterGuard:inside(frame-guardedCrash,24,30)});
        guardedCrash=-Infinity;
        if (hits.length>3) hits.pop();
      }
    }
  }
  // A class-specific timing decision also starts a fresh hold.
  // Protect that hold from later cues in this same exchange.
  function markRelease(frame) { lastRelease=frame; }
  function release(self,foe,map,frame) {
    const m=self.manaBreak;
    if (hits.length && lastSeen===frame && frame-lastRelease>=90 && self.wayOfSword?.state!==-2 &&
        retapLkDrill(self,foe)) {
      markRelease(frame);
      return true;
    }
    if (!hits.length || lastSeen!==frame || !m || m.active || m.pendingDown ||
        m.noDetonation || m.holdIntent?.x>0 || self.buffControls?.manaBreakBlock ||
        self.hp<self.hpMax*.45 || self.mp<m.minimumCharge+50 || self.worldStop>0 ||
        self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated ||
        self.knockdown?.now>=self.knockdown?.max || self.wayOfSword?.state===-2 ||
        !self.state.startsWith('RSI_DAMAGE_')) return false;
    const dx=self.x-foe.x,range=Math.hypot(dx,self.z-foe.z);
    const held=frames(m.holdIntent?.z);
    if (frame-lastRelease>=90 &&
        (held>=20 && held<=24 && ravenJabWindow(self,foe,hits,frame,map) ||
         ravenLaunchReset(self,foe,map,hits,frame,held,range))) {
      markRelease(frame);
      return true;
    }
    // The first Victorious Sword pulse pauses gauge growth long enough
    // to restart the hold. The second pulse also lands during the stop.
    // Preserve a payable break. A fast cancel can add one more hit,
    // so only trade life for a substantial saving on a healthy hold.
    if (self.professionId==='RF' && foe.professionId==='GM' && foe.skillId===28008 &&
        foe.state==='ESI_SI_SA_SSK_VICTORIOUS_SWORD' && hits[0].attack===foe.state &&
        hits[0].frame===frame && frames(foe.animationTime)<40 && frames(self.hitStop)>=40 &&
        frame-lastRelease>=90 && held===30 && m.charge>=m.minimumCharge*.4 && m.charge<m.minimumCharge && range<=125 &&
        /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) &&
        Math.abs(self.y-foe.y)<35 && sameLane(self,foe,map)) {
      markRelease(frame);
      return true;
    }
    const lane=!self.grounded || Math.abs(self.y-foe.y)<=40 && sameLane(self,foe,map);
    // A first tap can precede the second running slash. Only that
    // confirmed rear follow-up can revise a locked estimate, and only
    // before the gauge accrues its first point.
    if (rearmDuringDrill(self,foe,hits,frame,held)) {
      markRelease(frame);
      return true;
    }
    if (frame-lastRelease<90 && !(self.professionId==='RF' && foe.state==='ESI_DASH_COMBO_SSK_ZZ' &&
        hits[0].attack===foe.state && hits[0].frame>lastRelease && held===30 && m.charge===0)) return false;
    if (frame-lastRelease>=90 && (rearmKnightLaunch(self,foe,map,hits,frame,held) ||
        lkBeforeLaunch(self,foe,hits,frame,held,range,map) ||
        retapBeforeRavenDrop(self,foe,map,hits,held) ||
        latePickup(self,foe,hits,frame,held,range) ||
        steadyPickup(self,foe,hits,frame,held,range,map) ||
        powerBreakPickup(self,foe,hits,frame,held,range) ||
        longPickup(self,foe,map,hits,frame,held))) {
      markRelease(frame);
      return true;
    }
    if (self.hp<self.hpMax*.55) return false;
    const confirmed=range<=145 && sameStrikeLine(self,foe,map) &&
      (cornerRushRearm(self,foe,hits[0],held,range,map) ||
       ravenHeavyPickup(self,foe,hits,frame,held,range) ||
       swordRearm(self,foe,hits,frame,held,range) || ravenRearm(self,foe,hits,frame,held,range));
    const early=confirmed || lkLandingRearm(self,foe,hits,frame,held,range,map) ||
      (hits.some(h=>h.attack==='RSI_COMBO_ZZXX' && frame-h.frame<=24) &&
      separatedSpike(self,foe,map,range)) || staggeredRearm(self,foe,hits,frame,held,range) ||
      m.charge===0 && (lane || !foe.grounded) && restartBeforeCharge(self,foe,hits,frame,held,range);
    if (!early && (frame-lastRelease<90 || self.hp<self.hpMax*.57 || dx*foe.facing<=0 || range>290 || !lane ||
        !releaseWindow(self,foe,hits,frame,held,m.charge,range))) return false;
    // One released sample resets both the input clock and the gauge.
    // Protect the new hold through its expected charge time.
    markRelease(frame);
    return true;
  }
  reset();
  function anticipate(self,foe,map,frame) {
    return !self.manaBreak.holdIntent?.z &&
      (anticipateCrossingSlash(self,foe,hits,frame) || ravenJabWindow(self,foe,hits,frame,map));
  }
  return {observe,release,anticipate,markRelease,reset,justReleased:frame=>frame===lastRelease+1};
}
