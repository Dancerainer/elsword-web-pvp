import {isBungee} from './map-mechanics.mjs';
import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {clearDropDeck,joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const shadowStepSkills = new Set([24200,24217]);

// Unused skills have no cooldown entry. Check the equipped variant
// before treating a landing as a possible escape.
export function canPayForShadowStep(raven,window=0) {
  return raven.loadout?.some(slot => shadowStepSkills.has(slot?.skillId) &&
    (raven.cooldowns?.[slot.skillId] ?? 0) <= window &&
    raven.mp >= (slot.branchId === 'memo-18' ? 14 : 20));
}

// A last hit is not a damage guarantee for the next strike. Reserve the
// orb while the opponent is captured, including an airborne reaction.
// Once they can move again, the same exchange can offer a fresh catch.
const reaction=/^(?:RSI|ESI|ESSI)_(?:DAMAGE_|(?:QUICK_)?STANDUP_|HYPER_MODE|PARRYING|SI_P_ESK_AUTO_GUARD|REVENGE_WAIT)|GROGGY|STUNNED/;
// LK's automatic counter needs ground contact. GM needs a full break
// charge as well as the red gauge. An airborne LK can still be caught.
export function destructionReady(foe) {
  return foe.wayOfSword?.state===-2 && (foe.professionId==='LK' && foe.grounded ||
    foe.professionId==='GM' && foe.sourceElesisBreakCharge>=2000);
}

export function openScreenTarget(foe) {
  const pending=foe.sourceStateRequestByte!==foe.sourceAppliedStateByte ? foe.sourcePendingState : null;
  if (pending?.awakePlan || pending?.reason==='skill-input' || reaction.test(pending?.state)) return false;
  // Drastic Charge can gain armor between the visible start and the
  // first blade after a screen stop. Wait for the end of the rush.
  if (foe.professionId==='GM' && foe.state==='ESI_A_SGM_DRASTIC_CHARGE_START') return false;
  if (destructionReady(foe)) return false;
  return foe.hp>0 && !foe.invincible && !(foe.forceInvincible>0) && !foe.superArmor &&
    !foe.knockdown?.activated && !foe.manaBreak?.active && !foe.manaBreak?.pendingDown &&
    !(foe.worldStop>0) && !(foe.hitStop>0) && !foe.buffControls?.inputBlock &&
    !(foe.inputLock>0) && !foe.core?.parrying && !reaction.test(foe.state) &&
    !(foe.professionId==='GM' && foe.buffs?.some(b=>b.templateId===238));
}

// A falling opponent can reverse direction while the screen stop is
// starting. At body overlap allow for knockback on either side, and
// for a jump attack lifting them back onto a shelf they just left.
function wallAt(map,deck,dir,self) {
  const edge=dir>0?'end':'start',link=dir>0?'nextLine':'beforeLine';
  return map.lines.some(l=>l[link]===-2 && Math.abs(l[edge][0]-deck[edge][0])<2 &&
    Math.abs(l[edge][2]-self.z)<25 && Math.abs(l[edge][1]-self.y)<510);
}

function openDrop(self,foe,map,projectedX) {
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8) return false;
  for (const dir of [-1,1]) {
    const edge=dir>0?'end':'start',link=dir>0?'nextLine':'beforeLine';
    const x=(dir>0?Math.max:Math.min)(foe.x,projectedX)+dir*135;
    if (deck[link]!==-1 || (x-deck[edge][0])*dir<=0 || wallAt(map,deck,dir,self)) continue;
    const next=surfaceBelow(map,x,self.y+40,self.z,25);
    if (!normalFloor(next) || self.y-Math.max(next.start[1],next.end[1])>80) return true;
  }
  const shelf=surfaceBelow(map,foe.x,foe.y+110,foe.z,25);
  return normalFloor(shelf) && shelf!==deck && shelf.lineId===foe.lineId &&
    shelf[projectedX>foe.x?'nextLine':'beforeLine']===-1 &&
    surfaceBelow(map,projectedX,foe.y+110,foe.z,25)!==shelf;
}

// A dash slash can lift Raven back onto a wall shelf even if his last
// projected landing has already switched to the lower floor. GM has to
// turn for the pickup, so a charged core would guard the first blade.
function blockedRavenPickup(self,foe,map,projected,rise) {
  if (self.professionId!=='GM' || foe.professionId!=='RF' || !self.grounded ||
      !map?.lines || Math.abs(self.z-foe.z)>=25 || rise<120 || Math.abs(projected)>190 ||
      !(foe.awakening?.remaining>0) || !(foe.core?.level>0 || foe.core?.canParry) ||
      foe.core.phase==='attack' ||
      (foe.state!=='RSI_DASH_JUMP' && foe.state!=='RSI_DASH_JUMP_COMBO_Z')) return false;
  const dir=Math.sign(foe.x-self.x);
  if (!dir || foe.vx*dir>=0 || foe.facing!==-dir || projected*dir<=0) return false;
  const upper=surfaceBelow(map,foe.x,foe.y+75,foe.z,25);
  if (!normalFloor(upper) || Math.abs(upper.end[1]-upper.start[1])>8) return false;
  const edge=dir>0?upper.start:upper.end;
  return (dir>0?upper.beforeLine:upper.nextLine)===-2 && Math.abs(self.x-edge[0])<=60 &&
    edge[1]-self.y>150 && Math.abs(edge[1]-foe.y)<=60;
}

// A runner two floors below can clear a short lip during startup.
// If there is another floor below the lip, the fall continues through
// the stop. Drop first and keep the orb for the return.
function ravenNeedsApproach(self,foe,map,dx,dz) {
  if (self.professionId!=='RF' || !self.grounded || self.lineId==null ||
      !map?.lines || Math.abs(dz)>25) return false;
  const t=5/60,rise=foe.y-self.y,step=foe.vx*t;
  if (foe.grounded && rise< -405 && foe.state==='RSI_DASH' && Math.abs(foe.vx)>650 &&
      dx*foe.vx>0) {
    const lower=map.lines.find(l=>l.lineId===foe.lineId),dir=Math.sign(foe.vx);
    if (!normalFloor(lower) || joinedFloor(map,lower,dir)) return false;
    const lip=lower[dir>0?'end':'start'][0];
    if ((lip-foe.x)*dir>Math.abs(step)) return false;
    const landing=surfaceBelow(map,foe.x+step,foe.y+20,foe.z,25);
    return normalFloor(landing) && Math.max(landing.start[1],landing.end[1])<foe.y-100;
  }
  // On an uphill approach, a fast descent toward the adjoining
  // platform can be intercepted for free. A stop here leaves RF
  // below the platform and too far from the suspended target.
  if (foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.vy>=-500 ||
      dx*foe.vx>=0 || self.vx*dx<=0 || Math.abs(dx+step)<405 ||
      rise+foe.vy*t-2000*t*t<150) return false;
  const dir=Math.sign(dx),ramp=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(ramp) || (ramp.end[1]-ramp.start[1])*dir<20) return false;
  const deck=joinedFloor(map,ramp,dir);
  if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8 ||
      deck.lineId!==foe.lastTouchLineId || surfaceBelow(map,foe.x+step,foe.y,foe.z,25)!==deck) return false;
  const arrival=foe.x+foe.vx*.2;
  return foe.y+foe.vy*.2-2000*.2*.2<=deck.start[1] &&
    surfaceBelow(map,arrival,deck.start[1]+20,foe.z,25)===deck;
}

export function openingReach(self,foe,map) {
  if (!openScreenTarget(foe)) return false;
  const dx=foe.x-self.x,dz=foe.z-self.z;
  if (ravenNeedsApproach(self,foe,map,dx,dz)) return false;
  // With Iron Body covering a close landing, turn and jab instead of
  // freezing a Shadow Step that can start during Awakening startup.
  if (self.professionId==='LK' && self.superArmor && self.grounded && self.lineId!=null &&
      foe.professionId==='RF' && canPayForShadowStep(foe,5/60) &&
      Math.abs(dx)<185 && Math.abs(dz)<25) {
    const landing=foe.grounded && foe.lineId===self.lineId &&
      ['RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING'].includes(foe.state);
    const falling=!foe.grounded && foe.state==='RSI_JUMP_COMBO_Z' && foe.vy<0 &&
      foe.lastTouchLineId===self.lineId && dx*self.facing<0 && foe.y>self.y && foe.y+foe.vy*5/60<=self.y;
    if (landing || falling) return false;
    // A close back chase and a vertical landing also leave time for
    // Shadow Step. Only yield to a free jab that can reach on startup.
    const gap=dx*self.facing;
    if (gap>0 && gap<105 && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        !foe.buffControls?.skillBlock) {
      const speed=foe.vx*self.facing;
      if (self.state==='RSI_JUMP_LANDING' && foe.state==='RSI_DASH' &&
          foe.grounded && foe.lineId===self.lineId && Math.abs(foe.y-self.y)<20 &&
          foe.facing===self.facing && speed>650 && gap+speed*6/60<=175) return false;
      if (self.state==='RSI_WALK' && !foe.grounded && foe.state==='RSI_JUMP_DOWN' &&
          foe.lastTouchLineId===self.lineId && Math.abs(speed)<80 && foe.vy<0 &&
          foe.y>self.y && foe.y+foe.vy*5/60<=self.y) return false;
    }
  }
  if (foe.grounded) {
    // A two-level drop can hide a second lip. Reaching the first one
    // spends most of the stop and dash Z lifts RF above the lower floor.
    if (self.professionId==='RF' && foe.professionId==='GM' && map?.lines &&
        self.grounded && self.lineId!=null && foe.lineId!=null && self.state==='RSI_DASH' &&
        self.y-foe.y>=420 && Math.abs(dx)>460 && Math.abs(dz)<25 &&
        ['RSI_WALK','RSI_WAIT','RSI_DASH_END'].includes(foe.state)) {
      const deck=map.lines.find(l=>l.lineId===self.lineId),dir=Math.sign(dx);
      if (normalFloor(deck) && !joinedFloor(map,deck,dir)) {
        const edge=deck[dir>0?'end':'start'][0];
        const step=surfaceBelow(map,edge+dir*15,self.y+20,self.z,25);
        if ((edge-self.x)*dir>0 && (foe.x-edge)*dir>0 && normalFloor(step) &&
            Math.min(step.start[1],step.end[1])>foe.y+100 &&
            surfaceBelow(map,foe.x,self.y+20,foe.z,25)?.lineId===foe.lineId) return false;
      }
    }
    // A runner on the lower deck can leave it during startup.
    // Even at close range the extra fall can put LK out of reach.
    if (self.professionId==='RF' && foe.professionId==='LK' && self.grounded && map?.lines &&
        self.lineId!=null && foe.lineId!=null && self.y-foe.y>=420 && Math.abs(dz)<25 &&
        foe.state==='RSI_DASH' && foe.vx*dx<0 && Math.abs(foe.vx)>650) {
      const deck=map.lines.find(l=>l.lineId===foe.lineId),dir=Math.sign(foe.vx);
      if (normalFloor(deck) && !joinedFloor(map,deck,dir) &&
          (deck[dir>0?'end':'start'][0]-foe.x)*dir<=Math.abs(foe.vx)*5/60) return false;
    }
    // A nearby lower deck still costs a walk to the edge and a fall.
    // Leave five ticks for the jab inside the 36-tick pickup window.
    if (self.professionId==='RF' && foe.professionId==='LK' && map?.lines &&
        self.grounded && self.lineId!=null && foe.lineId!=null && self.state==='RSI_WALK' && self.vx*dx>0 && Math.abs(dz)<25 &&
        self.y-foe.y>=210 && self.y-foe.y<=260 && Math.abs(dx)<350 &&
        ['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT','RSI_DASH'].includes(foe.state)) {
      const deck=map.lines.find(l=>l.lineId===self.lineId),dir=Math.sign(dx);
      if (normalFloor(deck) && !joinedFloor(map,deck,dir)) {
        const edge=deck[dir>0?'end':'start'][0],room=(edge-self.x)*dir;
        if (room>0 && room<Math.abs(dx) && surfaceBelow(map,edge+dir*15,self.y+20,self.z,25)?.lineId===foe.lineId &&
            room/Math.abs(self.vx)+Math.sqrt((self.y-foe.y)/2000)>31/60) return false;
      }
    }
    // RF can run off a ledge, including a two-level drop. Its existing
    // approach also checks depth and the available follow-up.
    if (self.professionId==='RF') return self.y-foe.y<505 && foe.y-self.y<265 && Math.hypot(dx,dz)<600;
    return Math.abs(self.y-foe.y)<265 && Math.hypot(dx,dz)<=490;
  }
  // Project through the startup before the screen stop takes effect.
  const t=5/60;
  const rise=foe.y-self.y;
  const projected=dx+foe.vx*t;
  // At the far edge of the rising catch, Strong Iron Body can
  // interrupt on the first X. Close before spending Awakening.
  if (self.professionId==='LK' && self.grounded && foe.professionId==='GM' &&
      foe.state==='RSI_JUMP_UP' && foe.vy>0 && rise+foe.vy*t-2000*t*t>270 &&
      Math.abs(projected)>300 && !(foe.cooldowns?.[28218]>1) &&
      foe.loadout?.some(s=>s?.skillId===28218 && foe.mp+20>=(s.branchId==='memo-27'?102:120))) return false;
  // Full Awakening can hit through the stop. An outgoing dash jump
  // high above sword reach can wake Raven before dash Z is active.
  // Keep the orbs for his return instead of running into the aura.
  if (self.professionId==='LK' && self.grounded && foe.professionId==='RF' &&
      foe.awakening?.full && foe.awakening.remaining>1 && foe.state==='RSI_DASH_JUMP' &&
      foe.vx*Math.sign(dx)>950 && foe.vy>0 && Math.abs(projected)>345 &&
      rise+foe.vy*t-2000*t*t>255) return false;
  if (blockedRavenPickup(self,foe,map,projected,rise)) return false;
  // A descending dash jump can freeze one movement sample before the
  // five-tick estimate. Bound the dash Z carry between coasting for
  // four ticks and holding forward for five. A shelf inside that
  // range is a reason to keep walking for another tick.
  if (self.professionId==='LK' && foe.professionId==='GM' && self.grounded &&
      self.state==='RSI_WALK' && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
      self.vx*self.facing>0 && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
      foe.vx*self.facing<0 && projected*self.facing>212 && Math.abs(dz)<25 && map?.lines) {
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8) {
      // Measured in the simulation with the direction released.
      let coast=foe.x;
      for (let i=1;i<=4;i++)
        coast-=self.facing*Math.max(0,Math.abs(foe.vx)-i*2000/60)/60;
      for (const [x,dt] of [[coast,4/60],[foe.x+foe.vx*t,t]]) {
        const top=foe.y+foe.vy*dt+40;
        if (surfaceBelow(map,x,top,foe.z,25)!==deck) continue;
        const landing=surfaceBelow(map,x+self.facing*205,top,foe.z,25);
        if (normalFloor(landing) && landing!==deck &&
            Math.min(landing.start[1],landing.end[1])>self.y+100) return false;
      }
    }
  }
  // An idle core can absorb the first frontal hit. Let the jump close
  // before spending the orb. Keep the defensive stop against a live slash.
  if (self.state==='RSI_WALK' && self.grounded && self.lineId!=null &&
      foe.professionId==='RF' && foe.awakening?.remaining>.5 && foe.core?.level>0 &&
      foe.core.phase==='idle' && self.facing*dx>0 && foe.facing===-self.facing &&
      foe.vx*dx<0 && Math.abs(dz)<25) {
    if (self.professionId==='LK' && foe.lastTouchLineId!=null && foe.lastTouchLineId!==self.lineId &&
        rise<45 && rise>=-115 && foe.vy>0 && Math.abs(dx)<=310 && foe.state==='RSI_JUMP_UP') return false;
    if (self.professionId==='GM' && foe.lastTouchLineId===self.lineId &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && rise>245 && Math.abs(projected)>305) return false;
  }
  if (self.professionId==='RF' && self.grounded && foe.professionId==='GM') {
    // A jump slash can tag GM above the lip but her body blocks RF
    // from landing on the shelf. Run underneath until the descent
    // lines up with a short jump and a ground jab on the lower floor.
    if (self.state==='RSI_DASH' && self.lineId!=null && map?.lines &&
        (foe.state==='RSI_JUMP_UP' || foe.state==='RSI_JUMP_DOWN') &&
        foe.vx*dx<0 && rise>320 && Math.abs(projected)>55) {
      const dir=Math.sign(dx);
      const deck=surfaceBelow(map,foe.x+dir*150,self.y+510,self.z,25);
      if (normalFloor(deck) && Math.abs(deck.start[1]-self.y-240)<10 &&
          Math.abs(deck.start[1]-deck.end[1])<8 &&
          Math.abs(self.x+projected-(dir>0?deck.start:deck.end)[0])<185 &&
          surfaceBelow(map,foe.x-dir*125,self.y+510,self.z,25)?.lineId===self.lineId) return false;
    }
    // On wake-up, use the remaining protection to close on a falling
    // target above a higher shelf. A level seam needs no extra approach.
    if (self.forceInvincible>=5/60 && map?.lines && self.lineId!=null &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && rise>240 && Math.abs(projected)>=390 &&
        foe.lastTouchLineId!=null && foe.lastTouchLineId!==self.lineId) {
      const shelf=surfaceBelow(map,self.x+projected,foe.y+40,foe.z,25);
      if (normalFloor(shelf) && shelf.lineId!==self.lineId &&
          Math.min(shelf.start[1],shelf.end[1])-self.y>=150) return false;
    }
  }
  if (self.professionId==='RF' && self.grounded && (foe.professionId==='GM' ||
      foe.professionId==='LK' && self.state==='RSI_DASH' && self.lineId!=null && foe.lastTouchLineId===self.lineId)) {
    // A low dash jumper can force a fast fall during startup. Check
    // four frames of closing speed as well as five before spending a bead
    // on a red gauge. This leaves room to confirm a grounded jab.
    if (foe.state==='RSI_DASH_JUMP' && foe.wayOfSword?.state===-2 &&
        rise>0 && rise<160 && foe.vy>1800 && dx*foe.vx<0 &&
        Math.abs(dx+foe.vx*4/60)>445) return false;
  }
  // A falling jumper below a ledge cannot travel through the wall.
  // The apparent closing speed would put our catch over a hazard.
  if (self.professionId==='RF' && self.grounded && map?.lines && rise<0 && foe.vy<0 &&
      isBungee(surfaceBelow(map,foe.x,foe.y+25,foe.z,25))) return false;
  // Near the ground RF needs enough room below a frozen dash jump
  // to lift LK before Destruction becomes active. Save the orb if
  // startup leaves neither a short blade nor time to bridge the gap.
  if (self.professionId==='RF' && foe.professionId==='LK' && foe.wayOfSword?.state===-2 &&
      self.grounded && self.lineId!=null && foe.lastTouchLineId===self.lineId &&
      foe.vy<0 && map?.lines && ['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(foe.state)) {
    const lane=map.lines.find(l=>l.lineId===self.lineId);
    const atStop=rise+foe.vy*t-4400*t*(t+1/60);
    const gap=Math.abs(projected);
    // At long range the first slash can tag LK, yet the jab runs
    // into Destruction after he lands. Wait through the high part
    // of a normal descent or skip a dash jump about to touch down.
    const lateDash=foe.state==='RSI_DASH_JUMP' &&
      (rise<=125 && (atStop<43 || gap>225) || atStop<75 && gap>350);
    const highFall=foe.state==='RSI_JUMP_DOWN' && self.state==='RSI_DASH' &&
      foe.vx*self.facing<0 && rise>=225 && projected*self.facing>100;
    if ((lateDash || highFall) && normalFloor(lane) && Math.abs(lane.end[1]-lane.start[1])<8) return false;
  }
  if (foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && rise>=110 && Math.abs(dx)<35 &&
      Math.abs(dz)<25 && self.lineId!=null && foe.lastTouchLineId===self.lineId &&
      map?.lines && openDrop(self,foe,map,self.x+projected)) {
    // A crossing knight can move away from the dangerous edge during
    // startup. Check the space behind RF for a turn, spike and jab.
    if (self.professionId!=='RF' || self.state!=='RSI_JUMP_LANDING' || foe.professionId!=='LK' ||
        rise>175 || projected*self.facing> -35 || foe.vx*self.facing>=0 ||
        ![0,110,220].every(d=>surfaceBelow(map,self.x-self.facing*d,self.y+265,self.z,20)?.lineId===self.lineId))
      return false;
  }
  // A close, rising opponent can cross the blade during the freeze.
  // Let the existing rising Z response handle that crossing.
  const rising=foe.vy>1000 && rise>0 && rise<150 && dx*self.facing>0 && Math.abs(dx)>=60;
  if ((!rising && Math.abs(projected)<35) || Math.abs(projected)>445 || projected*self.facing<0 && Math.abs(projected)>190) return false;

  return Math.abs(dz)<55 && Math.abs(dx)<=560 &&
    rise>=-115 && rise<=415 && rise+foe.vy*t<=435;
}

const jumpClaimCeiling=385;

export function claimJump(self,foe,map,previous) {
  if (!self.grounded || !(self.awakening?.orbs>0) || self.awakening.remaining>0 ||
      self.skillId!=null || self.canNotJumpTime>0 || self.canNotAttackTime>0 ||
      self.buffControls?.jumpBlock || !map?.lines || !openingReach(self,foe,map) ||
      foe.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state) ||
      foe.lastTouchLineId!==self.lineId || self.lineId==null || Math.abs(self.z-foe.z)>25) return null;
  const t=5/60,dx=foe.x+foe.vx*t-self.x, gap=Math.abs(dx);
  const h=foe.y-self.y+foe.vy*t-2000*t*t;
  if (h<110 || h>jumpClaimCeiling || gap>440 || gap<35) return null;
  const lane=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(lane) || Math.abs(lane.start[1]-lane.end[1])>8 ||
      Math.abs(lane.start[2]-lane.end[2])>25) return null;
  const height=self.y+Math.max(h,foe.y-self.y)+30;
  const land=self.x+dx+Math.sign(dx)*(gap>200?205:135);
  if ([self.x,self.x+dx/2,self.x+dx,land].some(x=>surfaceBelow(map,x,height,self.z,25)!==lane)) return null;
  return ordinaryAwakeningKeys(self,previous);
}

// A low retreating jump can be caught on foot. On a bend, use distance
// along the lane and check depth against its centerline. A fixed world-Z
// tolerance can reject a jab even when both fighters share the same path.
function lowRetreatJab(self,foe,map,previous,left) {
  if (self.professionId!=='LK' || !self.grounded || self.lineId==null ||
      !(self.awakening?.remaining>0) || self.lineId!==foe.lastTouchLineId ||
      !map?.lines || !self.hp || !foe.hp || self.skillId!=null || self.hitStop || self.worldStop ||
      self.inputLock || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
      self.canNotAttackTime || foe.skillId!=null || foe.hitStop || foe.grounded ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
      foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.facing!==self.facing ||
      foe.vx*self.facing<=0 || !(left>=9)) return null;
  const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
  const walking=self.state==='RSI_WALK' && previous.length===1 && previous[0]===forward;
  if (!walking && (previous.length || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state))) return null;
  const dx=(foe.x-self.x)*dir,h=foe.y-self.y;
  const low=foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
    h>=40 && h<=90 && !destructionReady(foe) && !foe.buffs?.some(b=>b.templateId===238);
  const rising=foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
    h>=135 && h<=(walking?170:160) && !foe.core?.level;
  if ((!low && !rising) || dx<=0) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor)) return null;
  const slope=(floor.end[2]-floor.start[2])/(floor.end[0]-floor.start[0]);
  const gap=dx*Math.hypot(1,slope);
  // Jumping here lands LK on the shelf above the descending target.
  // Keep both fighters and the jab follow-through on the lower deck.
  const above=low && gap<=195 && gap>=65 &&
    surfaceBelow(map,foe.x,self.y+340,foe.z,20);
  const underShelf=above && normalFloor(above) && above!==floor && above.start[1]-self.y>=210;
  if (Math.abs(foe.z-self.z-dir*dx*slope)>6 ||
      gap>(low?435:235) || !underShelf && gap<(walking?155:low?275:190) ||
      (low ? Math.abs(floor.end[1]-floor.start[1])>6 :
        Math.abs(slope)<.15 || Math.abs(slope)>.4 || (floor.end[1]-floor.start[1])*dir>=0 ||
        Math.abs(floor.end[1]-floor.start[1])>.15*(floor.end[0]-floor.start[0]))) return null;
  const reach=rising?180:195;
  // Vitality lets LK cover the longer approaches in the same stop.
  const stride=self.wayOfSword?.state===2?11:8;
  if (left<9+Math.ceil(Math.max(0,gap-reach)/stride)) return null;
  const at=d=>surfaceBelow(map,foe.x+dir*d,foe.y+30,foe.z+dir*d*slope,20);
  if (at(-dx)!==floor || at(0)!==floor || at(75)!==floor) return null;
  return gap<=reach?['Z']:[forward];
}

// Simulated input samples at 60 Hz. The first number is the start of fast
// fall, the second is the additional delay before X. A low spike still needs
// downward velocity at contact so the target can be picked up from below.
function spikeTiming(gm,h) {
  if (gm) {
    if (h>330) return [14,4];
    if (h>310) return [10,4];
    return h>250 ? [7,3] : [4,3];
  }
  if (h<170) return [3,9];
  if (h<245) return [5,7];
  return h>310 ? [8,4] : [6,4];
}

// A forward jump slash can cross above a descending Raven, or let a
// live core parry at the upper lip. Rise in place for the first case.
// On the lower deck, dash jump without drifting onto the shelf.
function overheadSpike(self,foe,map,previous,left) {
  if (!(left>=28) || previous.length || !(self.awakening?.remaining>0) ||
      !self.grounded || self.lineId==null || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
      self.skillId!=null || self.canNotAttackTime>0 || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || self.buffControls?.attackBlock || self.buffControls?.inputBlock ||
      self.hitStop || self.worldStop || self.inputLock || self.hp<=0 || foe.hp<=0 ||
      foe.professionId!=='RF' || foe.grounded || foe.skillId!=null || foe.superArmor ||
      foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      foe.knockdown?.activated || !foe.core?.level || foe.core.parrying || foe.core.phase==='attack' ||
      Math.abs(self.z-foe.z)>20 || foe.facing===self.facing || !map?.lines) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<=8 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
  if (!flat(floor) || at(0,400)!==floor) return null;
  if (self.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*dir<0 &&
      height>=300 && height<=355 && gap>=10 && gap<=48 && foe.lastTouchLineId===floor.lineId &&
      at(-75,400)===floor && at(gap,400)===floor && at(gap+120,400)===floor)
    return {dash:false};
  if (self.professionId!=='GM' || self.buffControls?.dashBlock || foe.state!=='RSI_DASH_JUMP_COMBO_Z' ||
      foe.vx*dir>=0 || foe.vy<0 || foe.vy>550 || height<190 || height>225 ||
      gap<60 || gap>90 || at(310,40)!==floor) return null;
  const shelf=at(gap,400);
  if (!flat(shelf) || shelf.lineId!==foe.lastTouchLineId ||
      Math.abs(shelf.start[1]-self.y-240)>8 || at(gap+140,400)!==shelf || at(15,400)!==floor) return null;
  return {dash:true,upper:shelf.lineId};
}

export function createSuspendedCatch(cast) {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,frame,previous,risingDive=false,events=[]) {
    // A charged Annihilation break repels LK on contact. Near the
    // wall, the rising gauge can fill before the third jab lands.
    // Use the current stagger to jump away while LK has little HP.
    if (!plan && self.professionId==='LK' && self.state==='RSI_COMBO_ZZ' &&
        self.grounded && self.lineId!=null && self.lineId===foe.lineId && foe.grounded &&
        self.hp<self.hpMax*.3 && self.awakening?.remaining>0 && foe.hp>foe.hpMax*.3 &&
        foe.professionId==='GM' && foe.wayOfSword?.state===-2 &&
        foe.sourceElesisBreakCharge>=1500 && !foe.manaBreak?.noDetonation &&
        foe.state.startsWith('RSI_DAMAGE_SMALL_') && self.facing*(foe.x-self.x)>0 &&
        Math.abs(self.x-foe.x)<105 && Math.abs(self.z-foe.z)<20 && map?.lines) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<10 &&
          (floor[self.facing>0?'end':'start'][0]-foe.x)*self.facing<40 &&
          surfaceBelow(map,self.x-self.facing*310,self.y+25,self.z,25)===floor)
        plan={breakOff:true,dir:self.facing,target:foe.id,floor:self.lineId,last:frame-1,begin:frame};
    }
    if (plan?.breakOff) {
      if (plan.last+1!==frame || plan.target!==foe.id || frame-plan.begin>42 ||
          self.grounded && self.lineId!==plan.floor || self.hp<=0 || self.skillId!=null ||
          self.worldStop || self.inputLock || self.hitStop || self.superArmor ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
          foe.hp<=0 || foe.skillId!=null || foe.wayOfSword?.state!==-2 ||
          !foe.state.startsWith('RSI_DAMAGE_') || foe.manaBreak?.pendingDown || foe.manaBreak?.active) return reset();
      plan.last=frame;
      const away=plan.dir>0?'LEFT':'RIGHT';
      if (self.state==='RSI_COMBO_ZZ' || self.state==='RSI_WALK') return [];
      if (self.state==='RSI_DASH' && !self.canNotJumpTime) return [away,'UP'];
      if (['RSI_WAIT','ESSI_SWORD_WAIT','RSI_DASH_JUMP'].includes(self.state)) return [away];
      return reset();
    }
    // GM can arm Strong Iron Body during either jab. Cancel out of
    // the string as soon as the buff appears, even during hitstop.
    // On a rising slash GM can arm the guard on the aerial hit or
    // on the first landing jab. Keep watching the same retreat lane.
    if (plan?.dashRise && plan.sent && !plan.jabGuard && foe.id===plan.target &&
        (self.grounded || foe.buffs?.some(b=>b.templateId===238))) {
      plan.jabGuard=true;
      plan.begin=frame;
    }
    // Strong Iron Body can arm on the pickup. Continue down the
    // same ledge instead of jumping back into the armored chase.
    if (plan?.jabGuard && plan.lower!=null && foe.buffs?.some(b=>b.templateId===238)) {
      const lower=map?.lines?.find(l=>l.lineId===plan.lower);
      if (plan.last+1!==frame || plan.target!==foe.id || frame-plan.begin>100 ||
          !self.hp || !foe.hp || self.skillId!=null || self.inputLock || self.worldStop ||
          self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_') ||
          (foe.x-self.x)*plan.dir<=0 || (foe.x-self.x)*plan.dir>600 ||
          ![plan.lower,plan.floor].includes(self.lineId??self.lastTouchLineId) ||
          !normalFloor(lower)) return reset();
      plan.last=frame;
      // At a solid wall, let LK cover the turn. Avoid an immediate
      // dash slash into the guard while still near the wall.
      if (surfaceBelow(map,self.x-plan.dir*90,lower.start[1]+20,self.z,20)!==lower) {
        if (lower[plan.dir>0?'beforeLine':'nextLine']!==-2 || self.lineId!==plan.lower) return reset();
        return null;
      }
      const away=plan.dir>0?'LEFT':'RIGHT';
      return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
    }
    if (plan?.jabGuard) {
      if (frame!==plan.last+1 || foe.id!==plan.target || (self.lineId??self.lastTouchLineId)!==plan.floor ||
          self.skillId!=null || self.inputLock || self.worldStop || self.buffControls?.inputBlock ||
          !self.hp || !foe.hp || (foe.x-self.x)*plan.dir<0 || self.state.startsWith('RSI_DAMAGE_')) return reset();
      plan.last=frame;
      if (!foe.buffs?.some(b=>b.templateId===238)) {
        if (plan.leave!=null || frame-plan.begin>30) return reset();
        return null;
      }
      plan.leave??=frame;
      if (frame-plan.leave>75 || Math.abs(foe.x-self.x)>690) return reset();
      const away=plan.dir>0?'LEFT':'RIGHT';
      if (plan.dashRise && !self.grounded && self.state==='RSI_JUMP_COMBO_Z') return [away,'DOWN'];
      if (!self.grounded) return self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN'?[away]:reset();
      if (surfaceBelow(map,self.x-plan.dir*35,self.y+40,self.z,25)?.lineId!==plan.floor) {
        if (self.canNotJumpTime || self.buffControls?.jumpBlock || previous.includes('UP')) return reset();
        return [away,'UP'];
      }
      return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
    }
    // The guard can arm during the first jab. Do not buffer ZZ over a retreat.
    if (plan && foe.professionId==='GM' && foe.buffs?.some(b=>b.templateId===238)) {
      // A dash slash over a downhill seam has no room for a forward
      // roll. Drop without a second slash and dash back along the crest.
      if (plan.leaveRamp && plan.target===foe.id && frame===plan.last+1 &&
          frame-plan.begin<=200 && !self.worldStop &&
          !self.inputLock && !self.buffControls?.inputBlock && !self.buffControls?.dashBlock && !self.skillId &&
          map?.lines && (foe.x-self.x)*plan.dir>450 && (foe.x-self.x)*plan.dir<1310 &&
          /^RSI_(DASH_JUMP|JUMP_UP|JUMP_DOWN|DASH_JUMP_LANDING|DASH_END|DASH|JUMP_LANDING|WAIT|WALK)$/.test(self.state) &&
          normalFloor(surfaceBelow(map,self.x-plan.dir*120,self.y+35,self.z,25))) {
        plan.last=frame;
        const away=plan.dir>0?'LEFT':'RIGHT';
        if (self.grounded) return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
        return (foe.x-self.x)*plan.dir>930?[away,'DOWN']:[away];
      }
      if (plan.downhill && plan.sent && plan.target===foe.id && frame===plan.last+1 &&
          frame-plan.begin<=115 && self.hp>0 && foe.hp>0 && !self.skillId &&
          !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
          (self.lineId??self.lastTouchLineId)===plan.floor && map?.lines &&
          (foe.x-self.x)*plan.dir>0 && (foe.x-self.x)*plan.dir<780 &&
          Math.abs(self.z-foe.z)<30) {
        plan.last=frame;
        const away=plan.dir>0?'LEFT':'RIGHT';
        if (self.state==='RSI_DASH_JUMP_COMBO_Z' && !self.grounded) return ['DOWN'];
        if (self.grounded && !self.buffControls?.dashBlock &&
            ['RSI_DASH_JUMP_COMBO_Z','RSI_DASH_JUMP_LANDING','RSI_WALK','RSI_WAIT','RSI_DASH'].includes(self.state) &&
            surfaceBelow(map,self.x-plan.dir*90,self.y+25,self.z,25)?.lineId===plan.floor) {
          // Roll still takes both hits of Sonic Blade at this distance.
          // Only cover a visible attack. Keep running against the guard alone.
          if (self.state==='RSI_DASH' && foe.facing===-plan.dir &&
              [28011,28036,28203].includes(foe.skillId) && Math.abs(foe.y-self.y)<80 &&
              Math.abs(foe.x-self.x)<390 && !self.buffControls?.attackBlock) {
            const cover=cast?.(self,'sonic');
            if (cover) return [away,...cover];
          }
          if (self.state==='RSI_DASH' && Math.abs(foe.x-self.x)>630 &&
              !self.buffControls?.jumpBlock && !self.canNotJumpTime && !previous.includes('UP') &&
              normalFloor(surfaceBelow(map,self.x-plan.dir*460,self.y+25,self.z,25))) {
            plan.leaveRamp=true;
            return [away,'UP'];
          }
          return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
        }
      }
      return reset();
    }
    const owner=foe.sourceStopQueues?.world?.at(-1);
    const left=owner?.sourceId===self.id ? Math.round(Math.min(foe.worldStop,owner.remaining)*60) : 0;
    // A long dash jump lifts LK onto the next shelf. Brake on the lower
    // floor and cancel the short jump into X while the stop still holds.
    if (plan?.lowStep || !plan && left>=34 && self.professionId==='GM' &&
        foe.professionId==='LK' && self.awakening?.remaining>0 && !previous.length &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.hitStop &&
        !self.canNotAttackTime && !self.canNotJumpTime && !foe.grounded &&
        foe.state==='RSI_DASH_JUMP' && foe.facing===-self.facing && foe.vx*self.facing< -600 &&
        foe.vy<0 && !foe.hitStop && foe.wayOfSword?.state!==-2 && map?.lines) {
      const dir=self.facing, gap=(foe.x-self.x)*dir, height=foe.y-self.y;
      if (!plan && gap>=250 && gap<=335 && height>=136 && height<=165) {
        const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
          Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=20;
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const edge=dir>0?'start':'end';
        if (flat(floor) && (floor[dir>0?'end':'start'][0]-foe.x)*dir>=240 && map.lines.some(l=>{
          const room=(l[edge][0]-foe.x)*dir;
          return room>=60 && room<=155 && l.start[1]-self.y>=225 && l.start[1]-self.y<=260 && flat(l);
        })) plan={lowStep:true,dir,floor:self.lineId,target:foe.id,serial:foe.stateSerial,begin:frame,last:frame-1};
      }
      if (plan) {
        const age=frame-plan.begin, forward=dir>0?'RIGHT':'LEFT';
        if (plan.last+1!==frame || age>42 || dir!==plan.dir || plan.target!==foe.id ||
            self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
            self.inputLock || self.worldStop || self.buffControls?.inputBlock ||
            self.buffControls?.attackBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
            foe.invincible || foe.superArmor || foe.forceInvincible>0 || foe.knockdown?.activated ||
            foe.manaBreak?.active || foe.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_') ||
            gap<=0 || Math.abs(self.z-foe.z)>20 || self.grounded && self.lineId!==plan.floor) return reset();
        plan.last=frame;
        const hit=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.origin?.state===self.state && e.amount>0 && !e.guarded && !e.countered);
        if (hit && self.state==='RSI_JUMP_COMBO_X') plan.connected=true;
        if (!plan.connected && (left<6 || foe.stateSerial!==plan.serial)) return reset();
        if (age===0 || age===2 && self.state==='RSI_WAIT') return [forward];
        if (age===1 && self.state==='RSI_WALK') return [];
        if (self.state==='RSI_DASH' && age<=16) {
          if (gap>190) return [forward];
          return gap>=165 && left>=16?['DOWN']:reset();
        }
        if (self.state==='RSI_DASH_END' && previous.includes('DOWN')) return ['UP'];
        if (self.state==='RSI_JUMP_READY') return previous.includes('UP')?['DOWN']:['DOWN','X'];
        if (self.state==='RSI_JUMP_COMBO_X' && !self.grounded) return ['DOWN'];
        if (!plan.connected || !self.grounded || gap>170) return reset();
        if (self.state==='RSI_JUMP_LANDING' && foe.state.startsWith('RSI_DAMAGE_AIR_FLY')) return ['Z'];
        if (self.state!=='RSI_COMBO_Z') return reset();
        if (!hit) return [];
        reset();
        return ['Z'];
      }
    }
    // A rising dash slash can put the opponent onto the shelf just
    // beyond the jump. Walk into the standing blade while the stop
    // still covers the approach and its startup, keeping ZZ underneath.
    if (!plan && left>=7 && self.professionId==='LK' && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) &&
        self.hp>0 && foe.hp>0 && !self.skillId && !self.inputLock && !self.hitStop && !self.worldStop &&
        !self.canNotAttackTime && !self.buffControls?.inputBlock && !self.buffControls?.attackBlock &&
        !foe.grounded && (foe.professionId==='RF' || foe.professionId==='GM') &&
        foe.state==='RSI_DASH_JUMP' && foe.vy<0 && foe.facing===-self.facing &&
        foe.vx*self.facing< -600 && !foe.skillId && !foe.superArmor && !foe.forceInvincible &&
        !foe.invincible && !foe.core?.parrying && !foe.knockdown?.activated &&
        !foe.manaBreak?.active && !foe.manaBreak?.pendingDown && Math.abs(foe.z-self.z)<25 && map?.lines) {
      const dir=self.facing, gap=(foe.x-self.x)*dir, height=foe.y-self.y;
      // Starting a walk consumes one tick without moving. Preserve the
      // closer vertical X pickup when the approach has not started.
      const forward=dir>0?'RIGHT':'LEFT';
      const walking=self.state==='RSI_WALK' && previous.includes(forward);
      const budget=left-(walking?7:8);
      if (height>=140 && height<=180 && gap>=(walking?150:240) && gap<=170+8*budget) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const beyond=foe.x+dir*120,upper=surfaceBelow(map,beyond,self.y+285,self.z,25);
        if (normalFloor(deck) && normalFloor(upper) && Math.abs(deck.start[1]-deck.end[1])<8 &&
            Math.abs(upper.start[1]-upper.end[1])<8 && upper.start[1]-self.y>=225 && upper.start[1]-self.y<=275 &&
            [foe.x,beyond,foe.x+dir*220].every(x=>surfaceBelow(map,x,foe.y+20,foe.z,25)===deck)) {
          // A walking jab can fill the gauge before a launcher fits.
          // If GM will land on a long upper deck, lift during the stop.
          const lip=((dir>0?upper.start:upper.end)[0]-foe.x)*dir;
          if (foe.professionId==='GM' && !previous.length && left>=26 && height>=150 &&
              gap>=310 && gap<=370 && foe.knockdown?.max>0 &&
              foe.knockdown.now>=foe.knockdown.max-20 && foe.knockdown.now<foe.knockdown.max &&
              !destructionReady(foe) && !foe.buffs?.some(b=>b.templateId===238) &&
              !self.canNotJumpTime && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
              lip>=60 && lip<=120 && Math.abs(upper.start[1]-self.y-240)<5 &&
              ((dir>0?upper.end:upper.start)[0]-foe.x)*dir>=600 &&
              surfaceBelow(map,foe.x+dir*220,self.y+640,self.z,20)===upper)
            plan={shelfLift:true,begin:frame,last:frame-1,dir,target:foe.id,
              floor:self.lineId,shelf:upper.lineId,serial:foe.stateSerial};
          else return gap>170 ? [forward] : previous.includes('Z') ? [] : ['Z'];
        }
      }
    }
    if (plan?.shelfLift) {
      const age=frame-plan.begin,forward=plan.dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*plan.dir;
      if (plan.last+1!==frame || age>88 || self.hp<=0 || foe.hp<=0 || foe.id!==plan.target ||
          self.skillId!=null || foe.skillId!=null || self.facing!==plan.dir || self.inputLock ||
          self.worldStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
          self.state.startsWith('RSI_DAMAGE_') || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.knockdown?.activated ||
          destructionReady(foe) || Math.abs(foe.z-self.z)>25) return reset();
      plan.last=frame;
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state===self.state)) {
        if (self.state==='RSI_DASH_COMBO_X' && foe.state==='RSI_DAMAGE_AIR_UP') plan.launched=true;
        if (self.state==='RSI_JUMP_COMBO_X' && foe.state==='RSI_DAMAGE_AIR_DOWN') plan.spiked=true;
      }
      if (!plan.launched) {
        if (foe.stateSerial!==plan.serial || !self.grounded || self.lineId!==plan.floor ||
            self.hitStop || !left || age>27) return reset();
        if (self.state==='RSI_DASH_COMBO_X') return [];
        if (left<16 || gap<=0 || self.buffControls?.dashBlock || self.canNotAttackTime>0 || self.canNotJumpTime>0 ||
            self.buffControls?.jumpBlock || previous.includes('X')) return reset();
        if (self.state==='RSI_DASH') return gap>300?[forward]:[forward,'X'];
        if (!['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
        return previous.includes(forward)?[]:[forward];
      }
      if (!/^RSI_DAMAGE_AIR_(UP|FALL|DOWN)$/.test(foe.state)) return reset();
      if (self.hitStop) return [];
      if (plan.spiked) {
        if (!self.grounded) return [forward,'DOWN'];
        if (self.lineId!==plan.shelf || gap<=0 || gap>195 || previous.includes('Z')) return reset();
        plan={jabGuard:true,dir:plan.dir,target:foe.id,floor:plan.shelf,lower:plan.floor,last:frame,begin:frame};
        return ['Z'];
      }
      if (self.state==='RSI_DASH_COMBO_X') return self.animationTime>=.69?[forward]:[];
      if (self.grounded) {
        if (self.lineId!==plan.floor || self.canNotJumpTime>0 || self.buffControls?.jumpBlock) return reset();
        return previous.includes('UP')?[forward]:[forward,'UP'];
      }
      // Coast once the remaining drift will carry LK onto the shelf.
      // Holding forward through contact can reverse the spike.
      const drive=gap<120?[]:[forward];
      if (self.state==='RSI_JUMP_COMBO_X') return [...drive,'DOWN'];
      if (self.state==='RSI_WALK' && previous.includes('UP')) return [forward];
      if (self.state!=='RSI_JUMP_UP') return reset();
      // A normal spike lands too early. Let GM fall close to the
      // blade, then brake one frame before the aerial X.
      if (foe.y-self.y>210) return drive;
      return previous.includes('DOWN')?[...drive,'DOWN','X']:[...drive,'DOWN'];
    }
    const spike=!plan && overheadSpike(self,foe,map,previous,left);
    if (spike) plan={overhead:spike,begin:frame,last:frame-1,dir:self.facing,
      floor:self.lineId,target:foe.id,serial:foe.stateSerial};
    if (plan?.overhead) {
      const age=frame-plan.begin,{dash}=plan.overhead,toward=plan.dir>0?'RIGHT':'LEFT';
      if (plan.last+1!==frame || age>45 || self.hp<=0 || foe.hp<=0 || foe.id!==plan.target ||
          self.skillId!=null || foe.skillId!=null || self.facing!==plan.dir || self.inputLock ||
          self.worldStop || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
          self.state.startsWith('RSI_DAMAGE_') || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          foe.core?.parrying || foe.manaBreak?.pendingDown || foe.manaBreak?.active) return reset();
      plan.last=frame;
      if (!plan.sent) {
        if (left<9 || foe.stateSerial!==plan.serial || self.hitStop || self.canNotAttackTime>0 ||
            (foe.x-self.x)*plan.dir<=0 || self.buffControls?.jumpBlock) return reset();
        if (dash) {
          if (age<3) return age===1?[]:[toward];
          if (age===3) return self.state==='RSI_DASH'?[toward,'UP']:reset();
        } else if (!age) return ['UP'];
        if (self.state!==(dash?'RSI_DASH_JUMP':'RSI_JUMP_UP')) return reset();
        if (self.y-foe.y<(dash?80:-100)) return [];
        plan.sent=true;
        return ['DOWN','X'];
      }
      // A guard can also deal positive chip damage. Require the hit
      // and the matching reaction before committing to the landing Z.
      if (!plan.hit && events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state===self.state &&
          self.state.endsWith('JUMP_COMBO_X') && foe.state.startsWith('RSI_DAMAGE_'))) plan.hit=true;
      if (plan.hit ? !foe.state.startsWith('RSI_DAMAGE_') : !(left>0)) return reset();
      if (!self.grounded) return ['DOWN'];
      const jab=plan.hit && self.lineId===plan.floor && (foe.x-self.x)*plan.dir>0 &&
        Math.abs(foe.x-self.x)<=205 && !previous.includes('Z');
      // At the top of the window the upper lip can catch Raven.
      // Start the climb immediately instead of swinging underneath.
      const climb=jab && dash && foe.grounded && foe.lineId===plan.overhead.upper &&
        !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock;
      if (climb && !plan.lifting) {
        plan.lifting=frame;
        return [toward,'UP'];
      }
      if (plan.lifting) {
        if (!climb || self.state!=='RSI_DASH' || frame-plan.lifting>2) return reset();
        if (previous.includes('UP')) return [toward];
        reset();
        return [toward,'UP'];
      }
      reset();
      return jab?['Z']:null;
    }
    const retreat=!plan && lowRetreatJab(self,foe,map,previous,left);
    if (retreat) {
      if (retreat[0]==='Z' && foe.professionId==='GM')
        plan={jabGuard:true,dir:self.facing,target:foe.id,floor:self.lineId,last:frame,begin:frame};
      return retreat;
    }
    const lowJab=self.professionId==='LK' && self.state==='RSI_COMBO_Z';
    if (!plan && !(left>=(lowJab?14:19))) return null;
    // A suspended dash slash will interrupt LK when the stop expires.
    // Treat it as a jump only while winding up a validated vertical spike.
    const dive=left>0 && !foe.grounded && foe.professionId==='RF' &&
      foe.state==='RSI_DASH_JUMP_COMBO_Z' && !foe.core?.parrying;
    const suspended=left>0 && !foe.grounded && ['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state);
    // RF can pass above the first forward swing when stopped at the
    // height of a short hop. Jump straight up, let the blade reach his
    // height and fall through Z. Keep the landing open for a jab.
    if (!plan && left>=27 && self.professionId==='LK' && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId && map?.lines &&
        !previous.length && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
        self.skillId==null && !self.canNotAttackTime && !self.canNotJumpTime && !self.inputLock &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock && !self.buffControls?.inputBlock &&
        !self.hitStop && !self.worldStop && foe.professionId==='RF' && !foe.grounded &&
        foe.skillId==null && !foe.invincible && !foe.forceInvincible && !foe.superArmor && !foe.core?.level &&
        !foe.knockdown?.activated && !foe.manaBreak?.pendingDown && !foe.manaBreak?.active) {
      const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      // Meet an incoming air slash on the descending lane. Two frames
      // of drift bring the blade into reach without crossing Raven.
      if (normalFloor(floor) && foe.state==='RSI_JUMP_COMBO_Z' && foe.facing===-dir &&
          foe.vy>0 && foe.vx*dir<0 && gap>=195 && gap<=235 && h>=118 && h<=140 &&
          Math.abs(foe.z-self.z)<15 && Math.abs(floor.start[2]-floor.end[2])<15) {
        const slope=dir*(floor.end[1]-floor.start[1])/(floor.end[0]-floor.start[0]);
        const room=(floor[dir>0?'end':'start'][0]-foe.x)*dir;
        if (slope>=-.4 && slope<=-.3 && room>=170 &&
            [self.x,foe.x,foe.x+dir*160].every(x=>surfaceBelow(map,x,foe.y+40,foe.z,25)===floor))
          plan={timedZ:true,downhill:true,dir,floor:self.lineId,last:frame-1,start:frame,target:foe.id,state:foe.state};
      }
      if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8) {
        const room=(floor[dir>0?'end':'start'][0]-foe.x)*dir;
        // At the end of a diagonal lane, a stationary Raven is already
        // inside the standing blade. Jumping carries LK off the end.
        if (foe.state==='RSI_JUMP_UP' && foe.vy>0 && Math.abs(foe.vx)<1 &&
            self.state==='RSI_WAIT' && gap>=0 && gap<45 && room>=0 && room<25 &&
            Math.abs(foe.z-self.z)<40 && h>=100 && h<=145 && foe.facing===dir &&
            Math.abs(floor.start[2]-floor.end[2])>100 && floor[dir>0?'nextLine':'beforeLine']===-1)
          return ['Z'];
        const near=foe.facing===-dir && h>=175 && h<=230 && gap>=170 && gap<=225 &&
          (foe.state==='RSI_JUMP_COMBO_Z' && gap<=195 && foe.vy<0 && Math.abs(foe.vx)<5 ||
           foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.vx*dir<0 && room<135);
        if (near && room>=75 && Math.abs(foe.z-self.z)<15 &&
            Math.abs(floor.start[2]-floor.end[2])<15 &&
            [self.x,foe.x,foe.x+dir*65].every(x=>surfaceBelow(map,x,foe.y+40,foe.z,25)===floor))
          plan={timedZ:true,dir,floor:self.lineId,last:frame-1,start:frame,target:foe.id,state:foe.state};
      }
    }
    if (plan?.timedZ) {
      if (plan.last+1!==frame || frame-plan.start>55 || plan.target!==foe.id ||
          self.skillId!=null || self.hp<=0 || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
          foe.hp<=0 || foe.invincible || foe.forceInvincible || foe.superArmor || foe.skillId!=null ||
          foe.knockdown?.activated || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
          Math.abs(foe.z-self.z)>25) return reset();
      plan.last=frame;
      if (!plan.sent) {
        if (left<7 || foe.state!==plan.state || self.buffControls?.jumpBlock ||
            (foe.x-self.x)*plan.dir<5 || self.buffControls?.attackBlock) return reset();
        if (self.grounded) {
          if (self.lineId!==plan.floor || self.canNotJumpTime>0 || frame-plan.start>2) return reset();
          return ['UP'];
        }
        if (!['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return reset();
        plan.air??=frame;
        if (frame-plan.air<(plan.downhill?2:4)) return plan.downhill?[plan.dir>0?'RIGHT':'LEFT']:[];
        if (self.canNotAttackTime>0 || previous.includes('Z')) return reset();
        plan.sent=true;
        return ['Z'];
      }
      if (!self.grounded) {
        if (!['RSI_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_Z'].includes(self.state) ||
            (!left && !foe.state.startsWith('RSI_DAMAGE_'))) return reset();
        return ['DOWN'];
      }
      reset();
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || self.lineId!==foe.lastTouchLineId ||
          self.canNotAttackTime>0 || (foe.x-self.x)*self.facing<=0) return null;
      return ['Z'];
    }
    // A low rising target near the lip lacks the usual 135 units of carry.
    // Keep the vertical jump, brake early and delay X so the landing jab
    // arrives before the airborne reaction touches the adjoining ramp.
    if (!plan && map?.lines && left>=26 && self.professionId==='LK' && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !previous.includes('UP') &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        suspended && foe.state==='RSI_JUMP_UP' && foe.vy>0 && !destructionReady(foe) &&
        foe.hp>=foe.hpMax*.05 && foe.y-self.y>=95 && foe.y-self.y<=145 &&
        (foe.x-self.x)*self.facing>0 && Math.hypot(foe.x-self.x,foe.z-self.z)<=95) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8) {
        const edge=deck[self.facing>0?'end':'start'];
        const room=Math.hypot(edge[0]-foe.x,edge[2]-foe.z);
        if (room>=42 && room<135 && (edge[0]-foe.x)*self.facing>0)
          plan={shortRise:true,last:frame-1,begin:frame,dir:self.facing,floor:self.lineId,
            target:foe.id,cut:3,wind:13,h:foe.y-self.y,y:self.y};
      }
    }
    if ((plan?.rearLift || plan?.verticalCatch) && self.hitStop) return [];
    if (!map?.lines || !self.hp || !foe.hp || self.skillId!=null || (self.hitStop && plan?.leave==null) || self.worldStop ||
        self.inputLock || self.buffControls?.inputBlock || foe.invincible || foe.forceInvincible>0 ||
        foe.superArmor || foe.skillId!=null || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        (!plan?.shortRise && Math.abs(self.z-foe.z)>30)) return reset();
    const dx=foe.x-self.x,h=foe.y-self.y,dir=Math.sign(dx)||self.facing,gap=Math.abs(dx);
    const forward=dir>0?'RIGHT':'LEFT',gm=self.professionId==='GM';
    // Raven can cross GM during Awakening and stop almost directly
    // above her back. A turn on the ground adds enough horizontal
    // drift to cross under him again. Above the normal catch ceiling,
    // rise vertically and turn just before the descending X.
    if (!plan && gm && left>=30 && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !previous.length &&
        dir===-self.facing && !self.canNotAttackTime && !self.canNotJumpTime &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        foe.professionId==='RF' && suspended && foe.state==='RSI_DASH_JUMP' &&
        foe.facing===dir && foe.vx*dir>950 && foe.vy<0 && !foe.core?.parrying &&
        !foe.downForce && !self.downForce && h>380 && h<=410 && gap>=30 && gap<=85) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          [self.x,foe.x,foe.x+dir*125,foe.x+dir*250].every(x=>surfaceBelow(map,x,foe.y+40,foe.z,25)===floor))
        plan={rearTurn:true,last:frame-1,begin:frame,dir,floor:self.lineId,target:foe.id,
          cut:14,wind:0,h,y:self.y};
    }
    // A rising dash from the downhill side can freeze just beyond the
    // crest. Delay the spike so the jab meets Raven on the joined ramp.
    if (!plan && self.professionId==='LK' && self.awakening?.remaining>0 && left>=28 &&
        !previous.length && self.grounded && self.lineId!=null && self.facing===dir &&
        ['ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state) && !self.canNotAttackTime &&
        !self.canNotJumpTime && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        suspended && foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' && foe.facing===-dir &&
        foe.vx*dir< -600 && foe.vy>1000 && !foe.core?.parrying && foe.core?.phase!=='attack' &&
        !foe.knockdown?.activated && Math.abs(self.z-foe.z)<15 &&
        gap>=145 && gap<=195 && h>=95 && h<=120) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const ramp=normalFloor(deck) && joinedFloor(map,deck,dir);
      if (ramp && ramp.lineId===foe.lastTouchLineId && Math.abs(deck.end[1]-deck.start[1])<=5 &&
          Math.abs(deck.start[2]-deck.end[2])<15 && Math.abs(ramp.start[2]-ramp.end[2])<15) {
        const slope=dir*(ramp.end[1]-ramp.start[1])/(ramp.end[0]-ramp.start[0]);
        const lip=(foe.x-deck[dir>0?'end':'start'][0])*dir;
        const at=x=>surfaceBelow(map,x,self.y+285,self.z,20);
        if (slope>=-.4 && slope<=-.25 && lip>=20 && lip<=55 &&
            at(self.x)===deck && at(foe.x)===ramp && at(foe.x+dir*240)===ramp)
          plan={dir,floor:self.lineId,target:foe.id,begin:frame,last:frame-1,cut:3,wind:15,h};
      }
    }
    // The normal spike carries a rear target onto the raised shelf.
    // If the lower deck extends underneath, brake early enough for
    // a low spike. Otherwise keep the target afloat with a rising Z.
    if (!plan && self.professionId==='LK' && left>=28 && !previous.length &&
        self.grounded && self.lineId!=null && self.awakening?.remaining>0 &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.canNotAttackTime &&
        !self.canNotJumpTime && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        suspended && foe.facing===dir && dir===self.facing && foe.vx*dir>250 &&
        foe.lastTouchLineId===self.lineId && !foe.knockdown?.activated && Math.abs(self.z-foe.z)<15 &&
        !foe.core?.parrying && foe.core?.phase!=='attack' && !foe.buffs?.some(b=>b.templateId===238) &&
        !destructionReady(foe) && gap>=70 && gap<=165) {
      const low=foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' &&
        foe.vy>0 && gap<=110 && h>=205 && h<=235;
      const high=h>=295 && h<=350 && gap>=100 &&
        (foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' && foe.vy>0 ||
         foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0);
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if ((low || high) && normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<5 &&
          Math.abs(deck.start[2]-deck.end[2])<15) {
        const at=(d,y=275)=>surfaceBelow(map,foe.x+dir*d,self.y+y,self.z,20);
        const upper=at(135);
        if (normalFloor(upper) && Math.abs(upper.start[1]-self.y-240)<5 &&
            Math.abs(upper.end[1]-upper.start[1])<5 && at(45)===deck && at(95)===upper) {
          const rise=high || at(185,30)!==deck;
          plan={rise,verticalRise:rise,earlyBrake:rise && low,dir,target:foe.id,floor:self.lineId,
            begin:frame,last:frame-1,cut:3,wind:9,h};
        }
      }
    }
    // Stay below the overhead deck for a retreating high jumper. On a
    // downhill approach the spike needs forward drift through contact
    // to land on the same part of the slope for the standing jab.
    if (!plan && self.professionId==='LK' && left>=28 && !previous.length &&
        self.awakening?.remaining>0 && self.grounded && self.lineId!=null &&
        ['ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state) && !self.canNotJumpTime &&
        !self.canNotAttackTime && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        suspended && foe.state==='RSI_DASH_JUMP' && foe.lastTouchLineId===self.lineId &&
        self.facing===dir && Math.abs(self.z-foe.z)<20 && !foe.knockdown?.activated &&
        gap>=135 && gap<=200) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && surfaceBelow(map,foe.x,foe.y+15,foe.z,25)===deck) {
        const slope=dir*(deck.end[1]-deck.start[1])/(deck.end[0]-deck.start[0]);
        const down=foe.professionId==='RF' && foe.facing===-dir && foe.vx*dir< -900 &&
          foe.vy>850 && foe.vy<1700 && h>=105 && h<=145 && slope<-.25 && slope>-.45 &&
          !foe.awakening?.remaining && gap<=175 && surfaceBelow(map,foe.x+dir*145,foe.y,foe.z,25)===deck;
        const high=foe.professionId==='GM' && foe.facing===dir && foe.vx*dir>950 &&
          foe.vy<0 && !destructionReady(foe) && h>=315 && h<=350 && gap>=155 &&
          Math.abs(slope)<.02 && surfaceBelow(map,self.x,self.y+400,self.z,25)===deck &&
          surfaceBelow(map,foe.x+dir*35,foe.y+15,foe.z,25)===deck;
        if (down || high)
          plan={verticalCatch:true,down,dir,target:foe.id,floor:self.lineId,start:frame};
      }
    }
    if (plan?.verticalCatch) {
      const age=frame-plan.start;
      if (age>49 || foe.id!==plan.target || dir!==plan.dir || self.facing!==dir ||
          self.buffControls?.attackBlock || gap>230 || self.grounded && self.lineId!==plan.floor) return reset();
      if (!age) return ['UP'];
      if (self.grounded) {
        reset();
        return /^RSI_DAMAGE_AIR_(SMALL|DOWN)$/.test(foe.state) ? [forward,'Z'] : null;
      }
      if (age<=(plan.down?9:11) && (!suspended || self.state!=='RSI_JUMP_UP' || self.canNotAttackTime)) return reset();
      if (plan.down) {
        if (age>9 && self.state!=='RSI_JUMP_COMBO_X') return reset();
        if (age>18) return ['DOWN'];
        return age===9?[forward,'DOWN','X']:[forward,'DOWN'];
      }
      if (age>11 && self.state!=='RSI_JUMP_COMBO_Z') return reset();
      if (age===11) return ['Z'];
      return age>=25?['DOWN']:[];
    }
    // A spike from behind can drop a rising Raven below the
    // shelf. Lift with dash jump X and follow the arc
    // from the same floor before crossing to the upper deck.
    if (!plan && !gm && left>=27 && !previous.length && self.state==='ESSI_SWORD_WAIT' &&
        self.awakening?.remaining>0 && self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.dashBlock &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock && !foe.knockdown?.activated &&
        foe.professionId==='RF' && suspended && foe.state==='RSI_JUMP_UP' && !foe.core?.parrying &&
        dir===self.facing && foe.facing===dir && Math.abs(foe.vx)<=100 && foe.vy>0 &&
        gap>=83 && gap<=124 && h>=155 && h<=196 && Math.abs(foe.z-self.z)<15) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const room=(floor?.[dir>0?'end':'start']?.[0]-foe.x)*dir;
      const above=x=>surfaceBelow(map,x,self.y+260,self.z,25);
      const deck=above(foe.x);
      if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          floor[dir>0?'nextLine':'beforeLine']===-1 && room>=60 && room<=110 && room+gap>=165 &&
          normalFloor(deck) && Math.abs(deck.start[1]-self.y-240)<8 && Math.abs(deck.start[1]-deck.end[1])<8 &&
          above(self.x+60*dir)===deck && above(foe.x+350*dir)===deck)
        plan={rearLift:true,start:frame,dir,target:foe.id,y:self.y,floor:self.lineId};
    }
    if (plan?.rearLift) {
      const age=frame-plan.start;
      if (age>52 || dir!==plan.dir || foe.id!==plan.target || self.facing!==dir || self.buffControls?.attackBlock ||
          self.buffControls?.jumpBlock || self.grounded && self.lineId!==plan.floor || gap>245) return reset();
      if (age<=5) {
        if (!suspended || self.buffControls?.dashBlock || age===3 && self.state!=='RSI_DASH' ||
            age>3 && self.state!=='RSI_DASH_JUMP') return reset();
        return age===1?[]:age===3?[forward,'UP']:age===5?['X']:[forward];
      }
      if (self.state==='RSI_DASH_JUMP_COMBO_X') return [];
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
      if (self.state==='RSI_DASH_JUMP_LANDING') return ['UP'];
      if (self.state==='RSI_JUMP_READY') return [];
      if (self.state!=='RSI_JUMP_UP') return reset();
      if (self.y-plan.y<72) return [];
      reset();
      return ['Z'];
    }

    // A knight dropping through a high shelf can be almost overhead.
    // Spike vertically before the advancing jump would cross onto the ramp.
    if (!plan && gm && self.awakening?.remaining>0 && left>=28 && !previous.length &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.canNotJumpTime &&
        !self.canNotAttackTime && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        suspended && foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
        !destructionReady(foe) && dir===self.facing && foe.facing===dir && foe.vx*dir>0 &&
        gap<=35 && h>=235 && h<=275) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const ramp=normalFloor(floor) && joinedFloor(map,floor,dir);
      const shelf=surfaceBelow(map,foe.x,self.y+390,foe.z,25);
      const room=ramp && (floor[dir>0?'end':'start'][0]-foe.x)*dir;
      if (ramp && room>=20 && room<=105 && normalFloor(shelf) && shelf.lineId===foe.lineId &&
          Math.abs(floor.end[1]-floor.start[1])<8 && Math.abs(shelf.start[1]-self.y-340)<=20 &&
          (ramp.end[1]-ramp.start[1])*dir>0 && Math.abs(ramp.end[2]-ramp.start[2])<20 &&
          surfaceBelow(map,foe.x+dir*155,foe.y+25,foe.z,25)===ramp)
        plan={last:frame-1,begin:frame,dir,floor:self.lineId,target:foe.id,cut:3,wind:2,h,y:self.y};
    }
    // Carry a rising Raven across a single open step. Jump from the
    // upper lip, then land the jab on the same lower deck as the target.
    if (!plan && self.professionId==='LK' && self.awakening?.remaining>0 && left>=28 &&
        self.grounded && self.lineId!=null && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
        !previous.length && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock && !foe.core?.parrying &&
        suspended && foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
        dir===self.facing && foe.facing===dir && foe.vx*dir>0 &&
        gap>=165 && gap<=340 && h>=80 && h<=140 && Math.abs(self.z-foe.z)<25) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const edge=deck?.[dir>0?'end':'start'][0],lip=(edge-self.x)*dir;
      // Set up the dash well before the lip. Strike low so the descent
      // reaches the lower deck in time for the landing jab.
      const dash=!self.buffControls?.dashBlock && foe.core?.phase!=='attack' && gap>=280 && h>=105 &&
        lip>=230 && lip<=265 && gap-lip>=35 && gap-lip<=85 &&
        surfaceBelow(map,edge-dir*120,self.y+180,self.z,25)===deck;
      if (normalFloor(deck) && (dash || gap<=205 && h<=115 && lip>=35 && lip<=75) &&
          Math.abs(deck.start[1]-deck.end[1])<8 && deck[dir>0?'nextLine':'beforeLine']===-1) {
        const lower=clearDropDeck(map,deck,dir,gap-lip+(dash?275:160),25);
        if (lower && lower.lineId===foe.lastTouchLineId && Math.abs(self.y-lower.start[1]-240)<8 &&
            Math.abs(lower.end[1]-lower.start[1])<8 && surfaceBelow(map,foe.x,foe.y+30,foe.z,25)===lower)
          plan={dropTo:lower.lineId,dir,target:foe.id,begin:frame,last:frame-1,
            floor:self.lineId,h,y:self.y,cut:3,wind:9,dash,dropEdge:dash?edge:null};
      }
    }
    // The deck below may start partway through the approach. Dropping
    // short and steering in the air turns into a dash jump over GM.
    if (!plan && self.professionId==='LK' && self.awakening?.remaining>0 && left>=28 &&
        self.grounded && self.lineId!=null && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
        !previous.length && !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        foe.professionId==='GM' && suspended && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
        !destructionReady(foe) && dir===self.facing && gap>=190 && gap<=290) {
      const lower=surfaceBelow(map,foe.x,foe.y,foe.z,25);
      const landing=normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
        Math.abs(lower.start[1]-lower.end[1])<8 && Math.abs(self.y-lower.start[1]-240)<8 &&
        surfaceBelow(map,foe.x-dir*100,foe.y,self.z,25)===lower &&
        surfaceBelow(map,foe.x+dir*220,foe.y,self.z,25)===lower;
      if (landing && h>=-145 && h<=-90 && gap<=275 && (foe.mp<80 || foe.cooldowns?.[28218]>1) &&
          surfaceBelow(map,foe.x-dir*90,self.y+30,self.z,25)?.lineId===self.lineId) {
        plan={transfer:true,step:self.lineId,dir,target:foe.id,floor:lower.lineId,
          begin:frame,last:frame};
        return [forward];
      }
      // GM can still be above the takeoff lip. Jump before the edge,
      // striking below the next shelf so LK can land on the lower floor.
      if (landing && h>=90 && h<=120 && gap>=240 && foe.facing===dir && foe.vx*dir>0 &&
          !self.buffControls?.dashBlock && !foe.buffs?.some(b=>b.templateId===238)) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const lip=deck && (deck[dir>0?'end':'start'][0]-self.x)*dir;
        if (normalFloor(deck) && lip>=35 && lip<=80 && deck[dir>0?'nextLine':'beforeLine']===-1)
          plan={dash:true,dropTo:lower.lineId,dir,target:foe.id,begin:frame,last:frame-1,
            floor:self.lineId,h,y:self.y};
      }
    }
    // Spike away from a raised shelf, or GM will land on it before
    // LK can jab. Walk under a close target. A longer approach needs
    // a dash and an earlier turn to carry the jump back over the lip.
    if (!plan && self.professionId==='LK' && self.awakening?.remaining>0 && left>=30 &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && self.grounded && self.lineId!=null &&
        !previous.length && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        foe.professionId==='GM' && suspended && foe.vy<0 &&
        !destructionReady(foe) && !foe.buffs?.some(b=>b.templateId===238) &&
        dir===self.facing && foe.lastTouchLineId===self.lineId) {
      const close=gap>=60 && gap<=95 && h>=330 && h<=355;
      const drift=foe.state==='RSI_DASH_JUMP' && foe.facing===dir && foe.vx*dir>0 &&
        gap>=10 && gap<=45 && h>=310 && h<=340;
      // A frozen dash jump has the same clearance as a falling jump.
      // Cross under either one before striking away from the shelf.
      const run=(foe.state==='RSI_JUMP_DOWN' || foe.state==='RSI_DASH_JUMP' && foe.facing===dir) &&
        gap>=120 && gap<=150 && h>=250 && h<=300 && foe.vx*dir>0 && !self.buffControls?.dashBlock;
      if (drift || run || foe.state==='RSI_JUMP_DOWN' && close) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const top=surfaceBelow(map,foe.x+dir*100,foe.y+20,foe.z,25);
        if (normalFloor(floor) && normalFloor(top) && Math.abs(top.start[1]-self.y-(drift?260:240))<8 &&
            Math.abs(top.start[1]-top.end[1])<8 && Math.abs(floor.start[1]-floor.end[1])<8 &&
            [drift?15:75,0,-180,-300].every(offset=>surfaceBelow(map,foe.x+dir*offset,foe.y+20,foe.z,25)===floor))
          plan={turnShelf:true,run,drift,airState:foe.state,low:h<270,last:frame-1,begin:frame,target:foe.id,dir,floor:self.lineId};
      }
    }
    if (plan?.turnShelf) {
      const toward=plan.dir>0?'RIGHT':'LEFT',back=plan.dir>0?'LEFT':'RIGHT';
      if (frame!==plan.last+1 || frame-plan.begin>46 || foe.id!==plan.target ||
          (self.lineId??self.lastTouchLineId)!==plan.floor ||
          !plan.sent && (!suspended || foe.state!==plan.airState || destructionReady(foe) ||
            self.buffControls?.attackBlock || foe.buffs?.some(b=>b.templateId===238))) return reset();
      plan.last=frame;
      if (plan.jump==null) {
        if (!self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
            left<(plan.run?14:17) || self.canNotJumpTime || self.buffControls?.jumpBlock) return reset();
        if (plan.run && frame-plan.begin===1) return [];
        // Cross farther before turning away from a tall lip. Brake early
        // to avoid landing on that lip instead of on the lower floor.
        if (dx*plan.dir>(plan.run?-21:plan.drift?-25:-5)) return [toward];
        plan.jump=frame;
        return [plan.run?back:toward,'UP'];
      }
      if (!plan.sent) {
        const age=frame-plan.jump;
        if (plan.run && age===1) return [back,'UP'];
        if (self.state!=='RSI_JUMP_UP' || self.grounded) return reset();
        if (plan.run) {
          // A low spike leaves one less tick before the target lands.
          // Start falling sooner without bringing X forward.
          if (age<(plan.low?3:4)) return [back];
        } else {
          const turn=plan.drift?3:5;
          if (age<turn) return [];
          if (age===turn) return [back];
        }
        if (self.facing!==-plan.dir || self.canNotAttackTime) return reset();
        const brake=plan.run?[back,'DOWN']:['DOWN'];
        if (age<(plan.run?6:9)) return brake;
        plan.sent=true;
        return [...brake,'X'];
      }
      if (!self.grounded)
        return self.state==='RSI_JUMP_COMBO_X' ? (plan.run?[back,'DOWN']:['DOWN']) : reset();
      reset();
      return foe.state==='RSI_DAMAGE_AIR_DOWN' && dir===self.facing && gap<200 ? ['Z'] : null;
    }
    // In front of an incoming jump Z, body contact blocks a walk off
    // the lip. Dash down instead. The upward kick from dash-jump Z
    // carries LK onto the lower shelf when he swings just above it.
    if (!plan && self.professionId==='LK' && left>=23 && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && !previous.length && dir===self.facing &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.canNotJumpTime &&
        !self.canNotAttackTime && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
        !self.buffControls?.attackBlock && foe.professionId==='GM' && !foe.grounded &&
        foe.state==='RSI_JUMP_COMBO_Z' && foe.facing===-dir && foe.vx*dir<0 &&
        !destructionReady(foe) && !foe.knockdown?.activated && !foe.buffs?.some(b=>b.templateId===238) &&
        gap<=125 && h>=-130 && h<=-95 && Math.abs(self.z-foe.z)<15) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && deck[dir>0?'nextLine':'beforeLine']===-1 &&
          Math.abs(deck.start[1]-deck.end[1])<5 && Math.abs(deck.start[2]-deck.end[2])<15) {
        const lip=(deck[dir>0?'end':'start'][0]-self.x)*dir,reach=gap-lip;
        const lower=lip>=10 && lip<=85 && reach>=25 && reach<=65 &&
          clearDropDeck(map,deck,dir,reach+185,20);
        if (lower && lower.lineId===foe.lastTouchLineId && Math.abs(self.y-lower.start[1]-240)<5 &&
            Math.abs(lower.start[1]-lower.end[1])<5 && Math.abs(lower.start[2]-lower.end[2])<15)
          plan={dashDrop:true,last:frame-1,begin:frame,dir,target:foe.id,floor:self.lineId,
            top:lower.start[1],early:h>-100 || (foe.x-lower[dir>0?'start':'end'][0])*dir>=65};
      }
    }
    if (plan?.dashDrop) {
      const age=frame-plan.begin;
      if (frame!==plan.last+1 || age>34 || plan.target!==foe.id || dir!==plan.dir ||
          self.facing!==dir || foe.knockdown?.activated || destructionReady(foe) ||
          foe.buffs?.some(b=>b.templateId===238)) return reset();
      plan.last=frame;
      if (plan.sent)
        return !self.grounded && self.state==='RSI_DASH_JUMP_COMBO_Z' ? ['DOWN'] : reset();
      if (left<6 || self.canNotAttackTime || self.buffControls?.attackBlock ||
          self.buffControls?.dashBlock || foe.grounded || foe.state!=='RSI_JUMP_COMBO_Z') return reset();
      if (self.grounded) {
        if (self.lineId!==plan.floor || age>3) return reset();
        if (age<3) return age===1?[]:[forward];
        return self.state==='RSI_DASH'?[forward,'DOWN']:reset();
      }
      if (self.state!=='RSI_DASH_JUMP' || self.y<plan.top || gap>135) return reset();
      // With a floor underneath, start the cut sooner to avoid
      // landing during startup. Fast fall into the standing jab.
      if (self.y+self.vy/60>plan.top+(plan.early?45:15)) return [forward,'DOWN'];
      plan.sent=true;
      return ['Z'];
    }
    // Walking off the lip keeps the jump slash low. A dash jump
    // crosses Raven before he thaws, while X knocks him down.
    if (!plan && !gm && suspended && left>=27 && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
        !previous.length && dir===self.facing && foe.facing===dir && foe.professionId==='RF' &&
        foe.state==='RSI_DASH_JUMP' && foe.vy<0 && foe.vx*dir>800 && !foe.core?.level &&
        h>=-220 && h<=-185 && Math.abs(self.z-foe.z)<20 &&
        !self.canNotAttackTime && !self.buffControls?.attackBlock) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
          deck[dir>0?'nextLine':'beforeLine']===-1) {
        const lip=(deck[dir>0?'end':'start'][0]-self.x)*dir;
        const reach=gap-lip;
        const floor=lip>=100 && lip<=180 && reach>=125 && reach<=195 &&
          left>=Math.ceil(lip/9)+7 && clearDropDeck(map,deck,dir,reach+140,25);
        if (floor && floor.lineId===foe.lastTouchLineId && Math.abs(floor.start[1]-floor.end[1])<8 &&
            Math.abs(self.y-floor.start[1]-240)<8 && foe.y>floor.start[1]+12)
          plan={transfer:true,walkOff:self.lineId,last:frame-1,begin:frame,dir,target:foe.id,floor:floor.lineId};
      }
    }
    if (plan?.walkOff!=null && (!self.grounded || !plan.sent)) {
      if (frame!==plan.last+1 || frame-plan.begin>38 || plan.target!==foe.id ||
          dir!==plan.dir || self.facing!==dir) return reset();
      plan.last=frame;
      if (plan.sent) return self.state==='RSI_JUMP_COMBO_Z'?[forward]:reset();
      if (!suspended || left<6 || self.canNotAttackTime || self.buffControls?.attackBlock) return reset();
      if (self.grounded)
        return self.lineId===plan.walkOff && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state)
          ? [forward] : reset();
      if (self.state!=='RSI_JUMP_DOWN' || gap>195) return reset();
      plan.sent=true;
      return [forward,'Z'];
    }
    // A close Raven can be suspended over a different floor. Land the jab
    // on that floor. Clear the upper shelf before braking, or turn and
    // swing immediately after dropping through the lip.
    if (!plan && self.professionId==='LK' && self.awakening?.remaining>0 && left>=26 &&
        self.grounded && self.lineId!=null && self.lineId!==foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !previous.length &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.jumpBlock &&
        foe.professionId==='RF' && !foe.grounded && foe.facing===self.facing) {
      const close=gap>=50 && gap<=95;
      const rising=dir===self.facing && foe.state==='RSI_DASH_JUMP' && foe.vy>0;
      const climb=rising && left>=28 && h>=245 && h<=290 && gap>=255 && gap<=330;
      const up=rising && (climb || close && h>=410 && h<=455);
      const down=close && dir!==self.facing && h>=-140 && h<=-95 && foe.state==='RSI_JUMP_COMBO_Z' && foe.vy<0;
      if (up || down) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const other=surfaceBelow(map,foe.x,foe.y,foe.z,25);
        if (normalFloor(deck) && normalFloor(other) && other.lineId===foe.lastTouchLineId &&
            Math.abs(other.start[1]-self.y-(up?240:-240))<8 && Math.abs(other.start[1]-other.end[1])<8 &&
            (climb || surfaceBelow(map,self.x-dir*15,foe.y,self.z,25)===other) &&
            surfaceBelow(map,foe.x+dir*130,foe.y,foe.z,25)===other) {
          // For a long climb, carry the walking jump onto the next
          // floor. Rising Z keeps the target on the same step.
          if (climb) {
            const edge=other[dir>0?'start':'end'][0],step=(edge-self.x)*dir;
            if (step<140 || step>205 || gap-step<72 || gap-step>130 ||
                Math.abs(deck.start[1]-deck.end[1])>=8) return null;
            plan={transfer:true,climb:true,edge,last:frame,begin:frame,dir,
              target:foe.id,floor:other.lineId,top:other.start[1]};
            return [forward,'UP'];
          }
          const lip=(deck[dir>0?'end':'start'][0]-self.x)*dir;
          if (up || lip>=20 && lip<gap && clearDropDeck(map,deck,dir,gap-lip+130,25)===other) {
            plan={transfer:true,up,last:frame,begin:frame,dir,target:foe.id,floor:other.lineId,top:other.start[1]};
            return up?['UP']:['DOWN'];
          }
        }
      }
    }
    // Meet the target on the overhead deck. GM rises through the lip
    // with LK. LK may have slipped down a level during Awakening, leaving
    // GM just above the platform. Spiking there knocks her down on it.
    if (!plan && self.awakening?.remaining>0 && left>=25 && self.grounded &&
        self.lineId!=null && !previous.length && suspended && dir===self.facing &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.canNotJumpTime &&
        !self.canNotAttackTime && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        foe.facing===dir && foe.vx*dir>0 && !destructionReady(foe)) {
      const fall=gm && foe.professionId==='LK' && foe.lastTouchLineId===self.lineId &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.wayOfSword?.state!==-2 &&
        gap>=15 && gap<=95 && h>=161 && h<=195 &&
        surfaceBelow(map,foe.x+dir*135,foe.y+40,foe.z,25)?.lineId!==self.lineId;
      const rise=!gm && foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
        h>=260 && h<=285 && gap>=60 && gap<=145 && !foe.buffs?.some(b=>b.templateId===238) &&
        (foe.cooldowns?.[28218]>1 ||
         !foe.loadout?.some(s=>s?.skillId===28218 && foe.mp+20>=(s.branchId==='memo-27'?102:120)));
      const shelf=(fall || rise) && surfaceBelow(map,foe.x,self.y+280,foe.z,25);
      if (shelf && normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<8 &&
          Math.abs(shelf.start[1]-shelf.end[1])<8 && Math.abs(shelf.start[2]-shelf.end[2])<25 &&
          (!rise || shelf.lineId===foe.lastTouchLineId) &&
          [self.x-dir*(rise?15:65),self.x,foe.x+dir*(rise?75:85)]
            .every(x=>surfaceBelow(map,x,self.y+280,self.z,25)===shelf)) {
        plan={transfer:true,shelfJab:true,up:true,last:frame,begin:frame,dir,target:foe.id,
          floor:shelf.lineId,top:shelf.start[1],jabHeight:shelf.start[1]-(rise?105:135)};
        return ['UP'];
      }
    }
    // A rising dash slash can already have an upper landing while
    // Raven is still below its surface. Walk under the blade before
    // jumping. A frontal spike wakes the core and misses the ledge.
    if (!plan && !gm && dive && self.awakening?.remaining>0 && self.grounded &&
        self.lineId!=null && self.lineId!==foe.lastTouchLineId && !previous.length &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.canNotJumpTime &&
        !self.canNotAttackTime && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        foe.facing===-dir && foe.vx*dir<0 && foe.vy>0 && gap>=15 && gap<=65 && h>=205 && h<=260 &&
        left>=25+Math.ceil(Math.max(0,gap-22)/8)+(self.facing===dir?0:2)) {
      const shelf=surfaceBelow(map,foe.x,self.y+350,foe.z,25);
      if (normalFloor(shelf) && shelf.lineId===foe.lastTouchLineId &&
          shelf.start[1]-self.y>=235 && shelf.start[1]-self.y<=260 &&
          Math.abs(shelf.start[1]-shelf.end[1])<8 && foe.y>=shelf.start[1]-28 && foe.y<=shelf.start[1] &&
          surfaceBelow(map,foe.x,self.y+40,self.z,25)?.lineId===self.lineId &&
          [foe.x-dir*55,foe.x+dir*105].every(x=>surfaceBelow(map,x,self.y+350,self.z,25)===shelf))
        plan={under:self.lineId,dir,last:frame-1,target:foe.id,top:shelf.start[1],floor:shelf.lineId};
    }
    if (plan?.under!=null) {
      if (plan.last+1!==frame || plan.target!==foe.id || self.buffControls?.attackBlock) return reset();
      plan.last=frame;
      if (!dive && !(self.state==='RSI_COMBO_Z' && foe.state==='RSI_DAMAGE_SMALL_BACK')) return reset();
      const key=plan.dir>0?'RIGHT':'LEFT';
      if (self.grounded) {
        if (self.lineId===plan.floor) {
          if (dir!==self.facing || dir!==-plan.dir || gap>160) return reset();
          return previous.includes('Z')?[]:['Z'];
        }
        if (self.lineId!==plan.under || self.canNotJumpTime || self.buffControls?.jumpBlock || left<24) return reset();
        return self.facing!==plan.dir || dx*plan.dir>22 ? [key] : [key,'UP'];
      }
      if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      if (-dx*plan.dir<55) return [key];
      return self.y<plan.top-90 ? [forward] : [forward,'DOWN'];
    }
    if (plan?.transfer) {
      if (frame!==plan.last+1 || frame-plan.begin>38 || plan.target!==foe.id || dir!==plan.dir) return reset();
      if (plan.step!=null && !plan.sent && self.grounded) {
        if (self.lineId!==plan.step || self.facing!==dir || left<10 || foe.state!=='RSI_JUMP_DOWN') return reset();
        plan.last=frame;
        if (gap>100) return [forward];
        return self.state==='RSI_WALK'?[]:['DOWN'];
      }
      if (plan.climb && (!self.grounded || !plan.sent)) {
        plan.last=frame;
        if (self.facing!==dir) return reset();
        if (plan.sent) {
          if (self.state!=='RSI_JUMP_COMBO_Z') return reset();
          return (self.x-plan.edge)*dir<10 ? [forward,'DOWN'] : ['DOWN'];
        }
        if (left<6 || !suspended || self.buffControls?.jumpBlock) return reset();
        if (self.grounded) return frame-plan.begin===1 ? [forward,'UP'] : reset();
        if (self.state!=='RSI_JUMP_UP') return reset();
        if (self.y<plan.top || gap>205) return [forward];
        plan.sent=true;
        return [forward,'Z'];
      }
      if (self.grounded) {
        if (!plan.sent || self.lineId!==plan.floor) return reset();
        delete plan.transfer;
      } else {
        plan.last=frame;
        if (plan.shelfJab) {
          if (plan.sent) return self.state==='RSI_JUMP_COMBO_Z'?['DOWN']:reset();
          if (left<8 || !suspended || self.state!=='RSI_JUMP_UP' || self.facing!==dir ||
              self.canNotAttackTime || self.buffControls?.attackBlock) return reset();
          if (self.y<plan.jabHeight) return [];
          plan.sent=true;
          return ['DOWN','Z'];
        }
        if (plan.sent) return self.state==='RSI_JUMP_COMBO_X'?['DOWN']:reset();
        if (left<8 || self.state!==(plan.up?'RSI_JUMP_UP':'RSI_JUMP_DOWN')) return reset();
        if (plan.up && self.y-plan.top<40) return [];
        plan.sent=true;
        return plan.up || plan.step!=null?['DOWN','X']:[forward,'DOWN','X'];
      }
    }
    // A low rising target near an open lip can be caught on foot.
    // A dash jump crosses the target and lands on the wrong shelf.
    if (!plan && self.professionId==='LK' && self.awakening?.remaining>0 && left>=30 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !self.canNotAttackTime &&
        !foe.grounded && foe.vy>0 && !destructionReady(foe) && dir===self.facing &&
        h>=100 && h<=140 && gap>212 && gap<=235 && Math.abs(foe.z-self.z)<20 &&
        (foe.state==='RSI_JUMP_UP' && foe.facing===dir || foe.professionId==='RF' &&
          foe.state==='RSI_JUMP_COMBO_Z' && foe.vx*dir<0)) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const room=deck && (deck[dir>0?'end':'start'][0]-foe.x)*dir;
      if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 && room>=30 && room<135 &&
          surfaceBelow(map,foe.x,foe.y+25,foe.z,25)===deck)
        plan={lowBlade:true,last:frame-1,dir,floor:self.lineId,target:foe.id};
    }
    if (plan?.lowBlade) {
      if (frame!==plan.last+1 || plan.target!==foe.id || !self.grounded || self.lineId!==plan.floor ||
          dir!==plan.dir || self.facing!==dir || destructionReady(foe)) return reset();
      plan.last=frame;
      if (plan.jab==null) {
        if (left<20 || self.canNotAttackTime || !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state))
          return reset();
        if (gap>170) return [forward];
        plan.jab=frame;
        return ['Z'];
      }
      if (self.state!=='RSI_COMBO_Z' || frame-plan.jab>18) return reset();
      if (!foe.state.startsWith('RSI_DAMAGE_')) return left?[]:reset();
      return previous.includes('Z')?[]:['Z'];
    }
    // Drop through the upper shelf to meet an airborne target from
    // behind. Near a wall LK can slash on the first dash jump sample.
    // On an open deck GM needs room to brake and catch the landing.
    if (!plan && left>=28 && self.awakening?.remaining>0 && self.grounded &&
        self.lineId!=null && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
        !previous.length && !self.canNotAttackTime && !self.canNotJumpTime &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
        !foe.grounded && foe.facing===dir && foe.vy<0 && Math.abs(self.z-foe.z)<25) {
      const raven=gm && foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' &&
        foe.vx*dir>800 && h>=-80 && h<=-40 && gap>=280 && gap<=365;
      const wall=!gm && foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
        self.facing===dir && foe.vx*dir>=0 && h>=-185 && h<=-145 && gap>=215 && gap<=275 &&
        !destructionReady(foe);
      if (raven || wall) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const low=surfaceBelow(map,foe.x,foe.y+15,foe.z,25);
        const edge=dir>0?'end':'start';
        if (normalFloor(deck) && normalFloor(low) && low.lineId===foe.lastTouchLineId &&
            Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(low.start[1]-low.end[1])<8 &&
            Math.abs(self.y-low.start[1]-240)<8 &&
            (!wall || deck[dir>0?'nextLine':'beforeLine']===-2 &&
              Math.abs(deck[edge][0]-foe.x)<20 && Math.abs(low[edge][0]-deck[edge][0])<2) &&
            [self.x,self.x+dx/2,foe.x].every(x=>surfaceBelow(map,x,self.y+20,self.z,25)===deck) &&
            [self.x,self.x+dx/2,foe.x+dir*(wall?0:160)].every(x=>surfaceBelow(map,x,foe.y+15,self.z,25)===low))
          plan={rearDrop:true,wall,air:foe.state,last:frame-1,begin:frame,target:foe.id,dir,
            floor:self.lineId,landing:low.lineId};
      }
    }
    if (plan?.rearDrop) {
      if (frame!==plan.last+1 || frame-plan.begin>58 || plan.target!==foe.id || dir!==plan.dir ||
          foe.core?.parrying || self.buffControls?.dashBlock) return reset();
      plan.last=frame;
      if (!plan.sent) {
        if (left<8 || !suspended || foe.state!==plan.air) return reset();
        if (self.grounded) {
          if (self.lineId!==plan.floor || self.buffControls?.jumpBlock) return reset();
          if (frame===plan.begin || self.facing!==dir || gap>285) return [forward];
          return self.state==='RSI_WALK'?[]:['DOWN'];
        }
        if (self.facing!==dir || self.lastTouchLineId!==plan.landing) return reset();
        if (self.state==='RSI_JUMP_DOWN') return [forward];
        if (self.state!=='RSI_DASH_JUMP') return reset();
        if (!plan.wall && gap>215) return [forward];
        plan.sent=true;
        return ['DOWN','Z'];
      }
      if (self.state==='RSI_DASH_JUMP_COMBO_Z') return [];
      if (!self.grounded || self.lineId!==plan.landing || self.facing!==dir ||
          !foe.state.startsWith('RSI_DAMAGE_') || gap>170 ||
          !['RSI_DASH_JUMP_LANDING','RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_COMBO_Z'].includes(self.state))
        return reset();
      return previous.includes('Z')?[]:['Z'];
    }
    // A descending Raven can hang below the lip of our platform. Drop
    // through now and aim X across the lower floor instead of jumping up.
    if (!plan && gm && left>=24 && self.grounded && self.lineId!=null &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !previous.length &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        foe.professionId==='RF' && !foe.grounded && foe.state==='RSI_DASH_JUMP_COMBO_Z' &&
        foe.vy<0 && dir===self.facing && gap>=175 && gap<=240 && h>=-165 && h<=-95) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && deck[dir>0?'nextLine':'beforeLine']===-1 &&
          Math.abs(deck.start[1]-deck.end[1])<8) {
        const lip=(deck[dir>0?'end':'start'][0]-self.x)*dir;
        const lower=lip>=30 && lip<=120 && clearDropDeck(map,deck,dir,gap-lip+130,25);
        if (lower && lower.lineId===foe.lastTouchLineId &&
            Math.abs(self.y-lower.start[1]-240)<8 && Math.abs(lower.start[1]-lower.end[1])<8) {
          plan={lower:lower.lineId,floor:self.lineId,target:foe.id,begin:frame,last:frame,dir};
          return ['DOWN'];
        }
      }
    }
    if (plan?.lower!=null) {
      if (frame!==plan.last+1 || frame-plan.begin>28 || plan.target!==foe.id ||
          dir!==plan.dir || self.facing!==dir) return reset();
      if (self.grounded) {
        if (self.lineId!==plan.lower || !plan.sent) return reset();
        plan.floor=plan.lower;
        delete plan.lower;
      } else {
        plan.last=frame;
        if (plan.sent) return self.state==='RSI_JUMP_COMBO_X' ? [forward,'DOWN'] : reset();
        if (self.state!=='RSI_JUMP_DOWN' || left<10 || foe.state!=='RSI_DASH_JUMP_COMBO_Z') return reset();
        if (gap>200) return [forward];
        plan.sent=true;
        return [forward,'DOWN','X'];
      }
    }
    // A frontal charge wakes Raven's Nasod guard. Cross the frozen landing,
    // turn during the descent and take the rear hit with jump Z.
    if (!plan && gm && foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP_POWER_LANDING' &&
        foe.core?.level>0 && foe.core.phase!=='attack' && foe.awakening?.remaining>0 &&
        foe.knockdown?.now>=.8*foe.knockdown?.max && left>=35 && self.state==='RSI_WAIT' && !previous.length && self.grounded && foe.grounded &&
        self.lineId!=null && self.lineId===foe.lineId && self.facing===dir && foe.facing===-dir &&
        gap>=320 && gap<=370 && Math.abs(h)<15 && !self.buffControls?.dashBlock &&
        !self.buffControls?.jumpBlock && !(self.canNotJumpTime>0 || self.canNotAttackTime>0)) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8 &&
          Math.abs(deck.end[2]-deck.start[2])<25 &&
          [self.x,(self.x+foe.x)/2,foe.x,foe.x+dir*165].every(x=>
            surfaceBelow(map,x,self.y+355,self.z,25)===deck))
        plan={rear:true,dir,forward,floor:self.lineId,target:foe.id,begin:frame};
    }
    if (plan?.rear) {
      const age=frame-plan.begin,k=plan.forward,back=plan.dir>0?'LEFT':'RIGHT';
      if (age>48 || plan.last!=null && frame!==plan.last+1 || plan.target!==foe.id || (self.lineId??self.lastTouchLineId)!==plan.floor ||
          !foe.grounded || foe.lineId!==plan.floor || self.state.startsWith('RSI_DAMAGE_')) return reset();
      plan.last=frame;
      if (plan.sent) {
        if (!self.grounded) return self.state==='RSI_JUMP_COMBO_Z'?['DOWN']:reset();
        // The landing carries dash momentum. Lift before a second jab
        // can spend the remaining knockdown budget.
        if (foe.state!=='RSI_DAMAGE_SMALL_BACK' || self.facing!==-plan.dir ||
            gap>125 || foe.knockdown?.activated) return reset();
        if (self.state==='RSI_JUMP_LANDING') return [back];
        reset();
        return self.state==='RSI_DASH'?[back,'X']:null;
      }
      if (!left || foe.state!=='RSI_DASH_JUMP_POWER_LANDING') return reset();
      if (age<3) return age===1?[]:[k];
      if (age===3) return self.state==='RSI_DASH'?[k,'UP']:reset();
      if (self.grounded) return reset();
      const past=-dx*plan.dir;
      if (!plan.turn && past<75) return [k];
      plan.turn=true;
      if (self.facing===-plan.dir && self.vy<0 && -h<155 && past>35) {
        plan.sent=true;
        return [back,'DOWN','Z'];
      }
      return [back,'DOWN'];
    }
    // One dash slash leaves the defender above standing Z. Carry a
    // confirmed hit over the next lip and recover on that shelf instead.
    if (!plan && self.professionId==='LK' && self.grounded && self.lineId!=null &&
        self.awakening?.remaining>0 && left>=26 && self.state==='RSI_WAIT' &&
        !previous.length && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        foe.professionId==='GM' && suspended && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
        foe.lastTouchLineId===self.lineId && dir===self.facing && foe.facing===-dir &&
        !destructionReady(foe) && !foe.buffs?.some(b=>b.templateId===238) &&
        gap>=340 && gap<=395 && h>=220 && h<=245) {
      const floor=x=>surfaceBelow(map,x,self.y+280,self.z,25);
      const shelf=floor(foe.x+dir*250);
      if (normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<8 &&
          Math.abs(shelf.end[1]-shelf.start[1])<8 && Math.abs(shelf.end[2]-shelf.start[2])<25 &&
          [self.x,self.x+dx/2,foe.x,foe.x+dir*160].every(x=>floor(x)?.lineId===self.lineId) &&
          floor(foe.x+dir*215)===shelf && floor(foe.x+dir*390)===shelf)
        plan={carry:true,dir,forward,floor:shelf.lineId,target:foe.id,begin:frame,last:frame-1};
    }
    if (plan?.carry) {
      const age=frame-plan.begin,k=plan.forward;
      if (age>98 || frame!==plan.last+1 || plan.target!==foe.id || self.facing!==plan.dir ||
          self.state.startsWith('RSI_DAMAGE_') || foe.knockdown?.activated ||
          self.buffControls?.attackBlock || destructionReady(foe)) return reset();
      plan.last=frame;
      if (!plan.sent) {
        if (!suspended || dir!==plan.dir || foe.state!=='RSI_JUMP_UP') return reset();
        if (age<3) return age===1?[]:[k];
        if (age===3) return self.state==='RSI_DASH'?[k,'UP']:reset();
        if (self.state!=='RSI_DASH_JUMP' || left<5) return reset();
        if (age<19) return gap>70?[k]:[];
        if (gap>90 || -h<65 || -h>130) return reset();
        plan.sent=frame;
        return ['Z'];
      }
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL')
        return !plan.confirmed && frame-plan.sent<=5 && suspended ? [] : reset();
      plan.confirmed=true;
      if (self.grounded) {
        if (self.lineId!==plan.floor || gap>125 || self.state==='RSI_COMBO_Z') return reset();
        if (foe.vy>=0 || h>235) return [];
      } else {
        if (self.state==='ESSI_ESK_DASH_JUMP_ZZZ') return [];
        if (!['RSI_DASH_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_ZZ'].includes(self.state) || gap>225) return reset();
      }
      return previous.includes('Z')?[]:['Z'];
    }
    // At point-blank range the usual approach can cross under a high
    // jumper. Rise in place and keep X low enough to jab on the same
    // floor. If a shelf catches both fighters, drift onto it after X.
    if (!plan && !gm && left>=26 && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.state==='RSI_WAIT' && !previous.length &&
        !self.canNotJumpTime && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        !self.buffControls?.jumpBlock && dir===self.facing && !foe.grounded &&
        foe.facing===-dir && foe.vx*dir<0 && gap>=35 && gap<=70 &&
        !foe.knockdown?.activated && Math.abs(self.z-foe.z)<15 && h>=326 && h<=380) {
      const top=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
      const flat=normalFloor(top) && top.lineId===foe.lastTouchLineId &&
        Math.abs(top.start[1]-top.end[1])<1 && Math.abs(top.start[2]-top.end[2])<15;
      const level=flat && top.lineId===self.lineId && foe.professionId==='RF' &&
        (foe.state==='RSI_JUMP_UP' && foe.vy>0 && h>=345 ||
         foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && h>=340) &&
        !foe.core?.parrying && foe.core?.phase!=='attack' &&
        surfaceBelow(map,foe.x+dir*110,foe.y+20,foe.z,25)===top;
      // Allow eleven ticks between X and the jab before GM lands.
      const upper=flat && foe.vy>0 && Math.abs(top.start[1]-self.y-240)<1 && h<=350 && foe.y-top.start[1]>=86 &&
        foe.professionId==='GM' && foe.state==='RSI_JUMP_COMBO_Z' && !destructionReady(foe) &&
        !foe.buffs?.some(b=>b.templateId===238) &&
        [self.x,foe.x+dir*150].every(x=>surfaceBelow(map,x,foe.y+20,foe.z,25)===top);
      if (level || upper)
        plan={hang:true,dropTo:upper?top.lineId:null,dir,floor:self.lineId,target:foe.id,
          begin:frame,last:frame-1,cut:upper?7:10,wind:0,h};
    }
    // A jump slash can hang above the lower floor as LK falls out of
    // Awakening. Brake below the slash and meet it with the top of X.
    // Diving forward instead can cross under Raven before Z comes out.
    if (!plan && !gm && left>=25 && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        self.state==='RSI_WAIT' && !previous.length && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.attackBlock && !self.buffControls?.jumpBlock &&
        dir===self.facing && foe.professionId==='RF' && foe.facing===-dir &&
        !foe.grounded && !foe.core?.parrying && foe.state==='RSI_JUMP_COMBO_Z' &&
        Math.abs(foe.vx)<50 && foe.vy<=0 && gap>=30 && gap<=95 && h>=270 && h<=310) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<=8 &&
          [self.x,foe.x,foe.x+dir*140].every(x=>surfaceBelow(map,x,foe.y+45,self.z,25)===deck))
        plan={hang:true,dir,floor:self.lineId,target:foe.id,begin:frame,last:frame-1,cut:2,wind:5,h};
    }
    // A running jump passes a rising Raven at the base of a step.
    // Walk into vertical X range, release the direction on the ground
    // and brake early enough to jab before he lands on the lower deck.
    if (!plan && !gm && suspended && self.awakening?.remaining>0 && left>=31 &&
        self.state==='RSI_WAIT' && !previous.length && self.grounded && self.lineId!=null &&
        self.lineId===foe.lastTouchLineId && !self.canNotJumpTime && !self.canNotAttackTime &&
        !self.buffControls?.attackBlock && !self.buffControls?.jumpBlock &&
        dir===self.facing && foe.professionId==='RF' && foe.facing===dir &&
        foe.state==='RSI_JUMP_UP' && foe.vx*dir>0 && foe.vy>0 && !foe.core?.level &&
        gap>=225 && gap<=260 && h>=190 && h<=210 &&
        left>=Math.ceil((gap-160)/8.5)+(h>200?23:21)) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<=8 &&
          Math.abs(deck.start[2]-deck.end[2])<15 &&
          [self.x,foe.x,foe.x+dir*110].every(x=>surfaceBelow(map,x,self.y+320,self.z,25)===deck))
        plan={walkSpike:true,dir,floor:self.lineId,target:foe.id,begin:frame,last:frame-1,cut:h>200?4:2,wind:8,h};
    }
    // Dash jump Z lifts a low incoming knight onto the shelf while GM
    // lands below. Keep both fighters on the approach side with a spike.
    if (!plan && gm && suspended && left>=28 && self.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && !previous.length &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        !self.buffControls?.attackBlock && dir===self.facing && foe.facing===-dir &&
        foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.vy<0 && foe.vx*dir<0 &&
        !foe.knockdown?.activated && foe.wayOfSword?.state!==-2 && Math.abs(self.z-foe.z)<=20 &&
        h>=130 && h<=175 && gap>=195 && gap<=245) {
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const lip=surfaceBelow(map,foe.x+dir*150,self.y+300,foe.z,20);
      if (normalFloor(deck) && normalFloor(lip) && Math.abs(deck.end[1]-deck.start[1])<8 &&
          Math.abs(lip.start[1]-self.y-240)<10 && Math.abs(lip.start[1]-lip.end[1])<8 &&
          surfaceBelow(map,foe.x+dir*85,self.y+300,foe.z,20)===deck &&
          surfaceBelow(map,foe.x+dir*190,self.y+20,foe.z,20)===deck &&
          surfaceBelow(map,self.x,self.y+300,self.z,20)===deck)
        plan={underLip:true,dir,floor:self.lineId,target:foe.id,serial:foe.stateSerial,last:frame-1,begin:frame,h};
    }
    if (!plan) {
      // A low jump slash can hang off the lip, under a higher shelf.
      // Catch it with the standing blade and step off with the hit.
      if (!gm && foe.professionId==='RF' && !foe.grounded && self.grounded &&
          foe.state==='RSI_JUMP_COMBO_Z' && foe.vy< -650 && h>=-35 && h<=0 && gap>=140 && gap<=225 &&
          dir===self.facing && foe.facing===-dir && self.lineId!=null &&
          (self.state==='RSI_COMBO_Z' || self.state==='RSI_WAIT' && !self.canNotAttackTime && left>=26)) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const lower=surfaceBelow(map,foe.x,foe.y+5,foe.z,25);
        if (normalFloor(deck) && normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
            deck[dir>0?'nextLine':'beforeLine']===-1 &&
            (deck[dir>0?'end':'start'][0]-self.x)*dir<=45 &&
            Math.abs(deck.end[1]-deck.start[1])<8 && Math.abs(deck.end[2]-deck.start[2])<25 &&
            Math.abs(self.y-lower.start[1]-240)<10 && Math.abs(lower.start[1]-lower.end[1])<8 &&
            surfaceBelow(map,foe.x+dir*240,foe.y+5,foe.z,25)===lower)
          return self.state==='RSI_COMBO_Z' || previous.includes('Z') ? [] : ['Z'];
      }
      // A dash jump can hang just below an open ledge.
      // Wait for enough clearance to avoid a bounce off the upper deck.
      // Outside standing Z's vertical reach, use X for a deeper catch.
      if (gm && !foe.grounded && self.grounded && self.lineId!=null &&
          ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) &&
          dir===self.facing && !self.canNotAttackTime && !self.buffControls?.dashBlock &&
          foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP_COMBO_ZZ' && foe.vy<0 && foe.vy>=-380 && h<=-40 && h>=-80 && gap<=180 &&
          left>=Math.ceil(Math.max(0,gap-80)/9)+13 && foe.lastTouchLineId!==self.lineId && !destructionReady(foe)) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const lower=surfaceBelow(map,foe.x+dir*10,foe.y+5,foe.z,25);
        if (normalFloor(deck) && normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
            deck[dir>0?'nextLine':'beforeLine']===-1 &&
            Math.abs(deck[dir>0?'end':'start'][0]-foe.x)<=20 &&
            Math.abs(self.y-lower.start[1]-240)<10 && Math.abs(lower.start[1]-lower.end[1])<8 &&
            surfaceBelow(map,foe.x+dir*220,foe.y+5,foe.z,25)===lower)
          return gap>80?[forward]:[h< -50?'X':'Z'];
      }
      if (!gm && foe.vy>1000 && h<255 && gap<90 && foe.hp<foe.hpMax*.05) return null;
      // Against a low incoming Raven, LK can start Z as soon as the
      // dash jump leaves the floor. A normal jump sails over the target.
      const skim=!gm && foe.professionId==='RF' && h<105 && foe.vx*dir<0 &&
        !self.buffControls?.dashBlock && self.awakening?.remaining>0;
      // A low rear hit reaches a rising jump without passing through
      // the overhead platform. The shorter carry fits near the lip.
      const backJump=!gm && foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' &&
        self.awakening?.remaining>0 && !self.buffControls?.dashBlock && foe.facing===dir &&
        foe.vy>0 && foe.vx*dir>0 && h>=90 && h<=125 && gap>=345 && gap<=410 &&
        left>=30 && self.facing===dir;
      // A low normal jump moving toward LK also fits the frontal dash
      // slash. Keep the same landing and forward clearance checks.
      const inwardRise=skim && foe.state==='RSI_JUMP_UP' && foe.facing===-dir &&
        foe.vy>0 && h>=90 && gap>=260 && gap<=380;
      // Stay below an overhead deck when GM rises away from LK.
      // Use the ordinary dash landing checks, including full clearance.
      const rearGmRise=!gm && foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' &&
        self.awakening?.remaining>0 && !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
        foe.facing===dir && foe.vy>0 && foe.vx*dir>0 && h>=80 && h<105 && gap>=250 && gap<=385;
      // A fast fall can freeze just above the floor. Use the low
      // dash slash while LK still owns enough stop to reach the jab.
      const fastFall=skim && foe.state==='RSI_DASH_JUMP' && foe.facing===-dir &&
        foe.downForce && foe.vy< -1500 && h>=30 && h<60 && gap<=370 &&
        foe.lastTouchLineId===self.lineId;
      const lowDash=left>=30 && dir===self.facing && !previous.includes('UP') &&
        (rearGmRise || gap>=225 && (fastFall ||
          (gm || skim) && h>=60 && (foe.state==='RSI_DASH_JUMP' || inwardRise)));
      // Wound prevents a dash. Keep walking into a regular jump Z on
      // a long incoming catch instead of spending stop frames retrying 66.
      const walk=gm && self.buffControls?.dashBlock && self.awakening?.remaining>0 &&
        self.state==='RSI_WAIT' && !previous.length && self.facing===dir &&
        foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.vx*dir<0 &&
        h>=190 && gap>=395 && left>=32 &&
        (h<=275 || h<=330 && gap<=455 && left>=35 && foe.facing===-dir);
      // Extend only the follow-up reach of an already paid stop. The
      // opening still needs the original distance and timing checks.
      const highDash=left>=36 && foe.state==='RSI_DASH_JUMP' && foe.vx*dir<0 && h<=335;
      const reach=walk ? 470 : gm && left>=34 && dir===self.facing && h>=290 && (h<=325 || highDash) ? 455 : 445;
      // An inward GM just above the floor can land in knockdown
      // before Z. Keep the fast fall and delay X as on a rear pickup.
      const lowRise=!gm && foe.professionId==='GM' && h>=100 && h<=112 &&
        left>=26 && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
        (foe.facing===dir && gap>=120 && gap<=175 ||
         self.awakening?.remaining>0 && foe.facing===-dir && foe.vx*dir<0 &&
         h>=105 && gap>=40 && gap<=212);
      // At body overlap, brake two frames sooner. Keep the X input on
      // time so the descending blade connects below the target and LK
      // lands close enough for Z before the airborne reaction ends.
      const closeSpike=!gm && self.awakening?.remaining>0 && left>=27 &&
        gap>=15 && gap<=64 && h>=175 && h<=210 &&
        (dive && foe.vy>0 && foe.vx*dir<0 && foe.facing===-dir ||
          suspended && foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*dir>0 &&
            !foe.buffs?.some(b=>b.templateId===238));
      // When a falling jumper will land in the blade's reach, a standing
      // hit starts the next jab before the usual spike can land.
      // A frozen approach is harmless during the opening jab. Let the
      // blade connect before considering a defensive Iron Body cast.
      const walking=self.state==='RSI_WALK' && previous.length===1 && previous[0]===forward;
      // On a short deck an upward jump can land LK on the shelf above
      // the target. The standing blade reaches a low rise underneath.
      // Close to the inner arc before swinging and protect its startup.
      const shelfJabReach=h>125?170:195;
      // A low rear catch can leave Raven just beyond the shelf while
      // the jumping knight lands on it. Jab from beneath it before he turns.
      const rearRise=foe.professionId==='RF' && foe.facing===dir && h>125 && h<=145 &&
        gap>=20 && gap<=shelfJabReach && !foe.core?.parrying && foe.core?.phase!=='attack';
      if (!gm && suspended && self.grounded && self.awakening?.remaining>0 &&
          (foe.professionId==='GM' || rearRise) && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
          self.lineId!=null && self.lineId===foe.lastTouchLineId && dir===self.facing &&
          (lowJab || !self.canNotAttackTime && (walking || !previous.length &&
            ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state))) &&
          !self.buffControls?.attackBlock && !destructionReady(foe) &&
          !foe.buffs?.some(b=>b.templateId===238) && gap<=260 && h>=85 && h<=155 &&
          left>=14+Math.ceil(Math.max(0,gap-shelfJabReach)/8)) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const shelf=surfaceBelow(map,rearRise?self.x:foe.x,self.y+285,foe.z,25);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<8 &&
            normalFloor(shelf) && shelf!==floor && Math.min(shelf.start[1],shelf.end[1])>foe.y+40 &&
            [self.x,self.x+dx/2,foe.x].every(x=>surfaceBelow(map,x,foe.y+40,foe.z,25)===floor))
          return lowJab?[]:gap>shelfJabReach?[forward]:['Z'];
      }
      if (!gm && suspended && left>=(lowJab?14:walking?21:25) && self.awakening?.remaining>0 && self.grounded &&
          self.lineId!=null && self.lineId===foe.lastTouchLineId &&
          (lowJab || !self.canNotAttackTime && (walking ||
            !previous.length && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state))) &&
          !self.buffControls?.attackBlock &&
          dir===self.facing && h>0 && h<105 && gap<=255 && foe.vy<0 && foe.vx*dir<0 &&
          !destructionReady(foe) && !foe.core?.level && !foe.buffs?.some(b=>b.templateId===238)) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
            [foe.x,(self.x+foe.x)/2,foe.x+dir*135].every(x=>surfaceBelow(map,x,foe.y+40,foe.z,25)===floor)) {
          if (gap<=165 && (lowJab || self.state==='RSI_WAIT')) return lowJab?[]:['Z'];
          // Jumping under a low shelf lands LK above the target. Walk
          // into the blade's inner arc with enough stop left for ZZ.
          const shelf=surfaceBelow(map,foe.x,self.y+355,foe.z,25);
          if (foe.state==='RSI_JUMP_DOWN' && foe.facing===-dir && normalFloor(shelf) && shelf!==floor &&
              (lowJab || left>=21+Math.ceil(Math.max(0,gap-185)/7)))
            return lowJab?[]:gap>185?[forward]:['Z'];
        }
      }
      // Catch an incoming dash jump Z in the upper part of the
      // jump arc. There is room to use the ordinary spike timing.
      const highDive=!gm && dive && self.awakening?.remaining>0 && left>=28 &&
        dir===self.facing && foe.facing===-dir && foe.vx*dir<0 && foe.vy>0 &&
        !foe.core?.level && !self.buffControls?.attackBlock &&
        gap>=130 && gap<=200 && h>=260 && h<=310;
      // Match the jump projection used when spending the orb. A close,
      // descending knight is still in reach of GM's vertical spike at
      // the top of that window. A dash jump needs the lower ceiling.
      const apex=gm && self.awakening?.remaining>0 && left>=28 && !self.buffControls?.attackBlock &&
        dir===self.facing && gap>=70 && gap<=200 && foe.professionId==='LK' &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.facing===-dir && foe.vx*dir<0;
      if ((!suspended && !closeSpike && !highDive) || !self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
          self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.buffControls?.jumpBlock ||
          !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_JUMP_LANDING'].includes(self.state) ||
          (h<105 && !lowDash && !lowRise && !backJump) || h>(apex?jumpClaimCeiling:380) || gap>reach || destructionReady(foe)) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId),dash=gap>(gm?200:212);
      // The vertical catch has already checked for a lower landing.
      // Do not add forward on takeoff and turn the jump into a walk.
      if (risingDive && !gm && foe.professionId==='GM' &&
          (foe.state==='RSI_DASH_JUMP' && (h>210 ||
            dir===-self.facing && foe.vx*dir<0 && h>=65 && h<=105 && gap>=165 && gap<=215) ||
           foe.state==='RSI_JUMP_DOWN' && (gap<=40 || h<=205 && gap<=85))) return null;
      // The dedicated jump can still meet a rising Raven at the
      // edge of the dive. Starting a dash here delays the finisher.
      if (dash && risingDive && foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' &&
          foe.vx*dir<0 && dir===self.facing) return null;
      const edge=dir>0?'end':'start';
      if (!normalFloor(deck)) return null;
      const end=deck[edge][0];
      const wall=wallAt(map,deck,dir,self);
      // A raised floor across the outer boundary stops the same jump.
      // An open ledge still needs room for the entire knockback.
      const support=x=>surfaceBelow(map,x,foe.y+40,foe.z,25)===deck;
      // Under a low platform, spike a low rising target before the jump
      // reaches the ceiling. This short strike needs less carry room.
      const shortSpike=gm && !dash && gap<=96 && h<=200 && foe.vy>0 &&
        support(foe.x+dir*70) && !support(foe.x+dir*135) &&
        surfaceBelow(map,self.x,self.y+280,self.z,25)!==deck;
      // The short rear spike stops a rising Raven near the lip.
      // Check the landing at the shorter carry distance before giving up.
      const rearSpike=!gm && !dash && foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' &&
        foe.vy>0 && foe.facing===dir && h>=150 && h<=220 && left>=26 && self.awakening?.remaining>0;
      const carry=rearSpike?110:135;
      const lead=shortSpike?70:wall?Math.min(carry,Math.max(0,dir*(end-foe.x)-2)):carry;
      // A spike under the next shelf can set the opponent down on the
      // upper floor. A rising Z brings the landing back to our own floor.
      const next=foe.x+dir*lead;
      // An inward descent near the apex leaves room for a spike and
      // a standing jab below the shelf. Require the entire short
      // carry to stay in the open and the lower floor to continue.
      const shortCarry=!gm && !dash && !self.buffControls?.attackBlock && self.awakening?.remaining>0 && left>=29 &&
        dir===self.facing && gap>=20 && gap<=190 && h>=345 && h<=380 &&
        foe.vx*dir<0 && foe.facing===-dir &&
        (foe.professionId==='RF' && (foe.state==='RSI_JUMP_UP' && foe.vy>0 || foe.state==='RSI_JUMP_DOWN' && foe.vy<0) ||
         foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && !foe.buffs?.some(b=>b.templateId===238)) &&
        !support(next) && support(foe.x+dir*123);
      // An outward fall can reach the lip even below the usual spike
      // threshold. Rise in place so the first slash stays on our side.
      const verticalRise=!gm && !dash && self.awakening?.remaining>0 && left>=27 &&
        !self.buffControls?.attackBlock && dir===self.facing && foe.professionId==='GM' &&
        (foe.state==='RSI_JUMP_DOWN' || foe.state==='RSI_DASH_JUMP') &&
        foe.facing===dir && foe.vx*dir>0 && foe.vy<0 &&
        !destructionReady(foe) && !foe.buffs?.some(b=>b.templateId===238) &&
        gap>=120 && gap<=180 && h>=270 && h<=315 && support(foe.x+dir*22);
      const shelf=!gm && gap<260 && (shortCarry || verticalRise || h>=300 && gap>130 && foe.vy<0) && left>=22 &&
        surfaceBelow(map,next,self.y+40,foe.z,25)===deck &&
        surfaceBelow(map,next,foe.y+40,foe.z,25);
      const raised=shelf && shelf!==deck && normalFloor(shelf) &&
        Math.abs(shelf.start[1]-self.y-240)<10 && Math.abs(shelf.end[1]-shelf.start[1])<8;
      const highSpike=raised && shortCarry;
      const rise=raised && !highSpike;
      // The tip of a short spike can reach just beyond a flat crest.
      // Keep takeoff and contact on the deck, and allow only the last
      // part of the carry to pass onto a linked downhill ramp.
      const overrun=dir*(next-end);
      function downhillAt(x) {
        const ramp=joinedFloor(map,deck,dir);
        return ramp && Math.abs(ramp.start[2]-ramp.end[2])<25 &&
          (ramp.end[1]-ramp.start[1])*dir<0 &&
          Math.abs(ramp.end[1]-ramp.start[1])<=(ramp.end[0]-ramp.start[0])*.4 &&
          surfaceBelow(map,x,foe.y+40,foe.z,25)===ramp;
      }
      // LK can turn and spike a high incoming Raven on the crest.
      // Allow for the turn step before measuring the vertical jump.
      const crestSpike=!gm && !dash && self.awakening?.remaining>0 && !self.buffControls?.attackBlock &&
        foe.professionId==='RF' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*dir<0 &&
        h>=280 && h<=350 && gap>=45 && gap+(dir===self.facing?0:10)<=200 &&
        left>=(dir===self.facing?27:28);
      // A descending dash jump can carry GM out over a connected ramp.
      // The spike and the first jab land while LK is still on the crest.
      const dashCrest=!gm && !dash && self.awakening?.remaining>0 && left>=29 &&
        !self.buffControls?.attackBlock && !foe.buffs?.some(b=>b.templateId===238) &&
        foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
        foe.vx*dir>0 && foe.facing===dir && h>=270 && h<=350 && gap>=60 && gap<=150;
      // A rising GM can also be spiked from the flat side of a crest.
      // Keep the jump and the jab on top, with only the last part of
      // the target's knockback reaching the joined downhill segment.
      const risingCrest=!gm && !dash && self.awakening?.remaining>0 && left>=27 &&
        !self.buffControls?.attackBlock && !foe.buffs?.some(b=>b.templateId===238) &&
        foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
        dir===self.facing && h>=245 && h<=310 && gap>=60 && gap<=155;
      const slope=overrun>0 && ((gm && gap<=260 || crestSpike || risingCrest) && overrun<=50 ||
        dashCrest && overrun<=105) && downhillAt(next);
      // LK can start a vertical catch on the last part of an uphill
      // ramp. Only the knockback may cross onto the level continuation.
      const climb=!gm && !dash && gap<=110 && h>=165 && h<=235 && dir===self.facing &&
        foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.vx*dir<0 && left>=26 &&
        (deck.end[1]-deck.start[1])*dir>8 &&
        Math.abs(deck.end[1]-deck.start[1])<=(deck.end[0]-deck.start[0])*.4 &&
        overrun>0 && overrun<120 && joinedFloor(map,deck,dir);
      const crest=climb && Math.abs(climb.end[1]-climb.start[1])<8 &&
        Math.abs(climb.end[2]-climb.start[2])<25 && surfaceBelow(map,next,foe.y+40,foe.z,25)===climb;
      // A high descending GM can still be caught at the foot of a
      // shallow uphill ramp. Allow for the turn before takeoff and
      // keep the first 115 units of the carry on the original deck.
      const highTurn=!gm && !dash && self.awakening?.remaining>0 && left>=29 &&
        !self.buffControls?.attackBlock && foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
        foe.vy<0 && foe.vx*dir>0 && foe.facing===dir && h>=345 && h<=370 &&
        gap>=125 && gap+(dir===self.facing?0:10)<=178 && overrun>0 && overrun<=16 &&
        support(foe.x+dir*115) && !foe.buffs?.some(b=>b.templateId===238);
      // A rear spike can pass the end of the original
      // floor. The jab still reaches a shallow joined incline or the
      // last part of the lower deck under an overlapping shelf.
      let rearCarry=false;
      if (highTurn || !gm && !dash && self.awakening?.remaining>0 && left>=26 &&
          foe.professionId==='RF' && foe.facing===dir && foe.vx*dir>0 &&
          !self.buffControls?.attackBlock && gap>=45 && gap<=180 && h>=150 && h<=335 &&
          overrun>0 && support(foe.x+dir*30) && !support(next)) {
        const ramp=joinedFloor(map,deck,dir);
        const upper=surfaceBelow(map,next,self.y+350,foe.z,25);
        const incline=ramp && upper===ramp && Math.abs(ramp.start[2]-ramp.end[2])<25 &&
          (ramp.end[1]-ramp.start[1])*dir>0 &&
          Math.abs(ramp.end[1]-ramp.start[1])<=(ramp.end[0]-ramp.start[0])*.35;
        const covered=deck[dir>0?'nextLine':'beforeLine']===-1 && normalFloor(upper) &&
          Math.abs(upper.start[1]-upper.end[1])<=8 && upper.start[1]-foe.y>50 &&
          surfaceBelow(map,end-dir*10,self.y+350,foe.z,25)===upper &&
          !surfaceBelow(map,next,foe.y+40,foe.z,25);
        rearCarry=incline || !highTurn && covered;
      }
      // A high spike reaches the jab before the full knockback ends.
      // Keep the first part of the carry supported. A connected uphill
      // grade can take the tail. At a raised lip GM must land underneath.
      let shortLanding=false;
      // GM can jab a descending dash jumper before the end of the
      // knockback. Keep the landing on the lower floor and only allow
      // the tip of the projected carry to pass under a raised shelf.
      if (gm && !dash && !support(next) && self.awakening?.remaining>0 && left>=29 &&
          !self.buffControls?.attackBlock && dir===self.facing &&
          foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP' && foe.facing===-dir &&
          foe.vx*dir<0 && foe.vy<0 && gap>=155 && gap<=200 && h>=220 && h<=280 &&
          support(foe.x+dir*115) && surfaceBelow(map,next,self.y+40,foe.z,25)===deck) {
        const shelf=surfaceBelow(map,next,foe.y+40,foe.z,25);
        shortLanding=normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<8 &&
          Math.abs(shelf.end[1]-shelf.start[1])<8 && Math.abs(shelf.end[2]-shelf.start[2])<25;
      }
      if (!dash && !support(next) && self.awakening?.remaining>0 && left>=27 &&
          !self.buffControls?.attackBlock && !foe.buffs?.some(b=>b.templateId===238) &&
          gap>=60 && gap<=190 && h>=335 && h<=380 && overrun>0 &&
          support(foe.x+dir*100)) {
        const landing=surfaceBelow(map,next,foe.y+40,foe.z,25);
        if (!gm && foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
            landing && joinedFloor(map,deck,dir)===landing) {
          const run=landing.end[0]-landing.start[0],rise=(landing.end[1]-landing.start[1])*dir;
          shortLanding=normalFloor(landing) && Math.abs(landing.start[2]-landing.end[2])<25 &&
            rise>0 && rise<=run*.4;
        } else if (gm && foe.professionId==='LK' && foe.state==='RSI_JUMP_UP' && foe.vy>0) {
          shortLanding=normalFloor(landing) && Math.abs(landing.start[1]-self.y-240)<8 &&
            Math.abs(landing.end[1]-landing.start[1])<8 && Math.abs(landing.start[2]-landing.end[2])<25 &&
            Math.abs(landing[dir>0?'start':'end'][0]-end)<8;
        }
      }
      // The full spike would carry past the end of the floor. Against
      // an incoming Raven, delay X during the fast fall so LK can land
      // close enough for the jab while the last 120 units still hold.
      const shortRoof=!gm && !dash && self.awakening?.remaining>0 && left>=26 &&
        gap>=110 && gap<=170 && h>=120 && h<=155 && foe.professionId==='RF' &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*dir<0 && foe.facing===-dir &&
        foe.lastTouchLineId===self.lineId && overrun>0 && overrun<=15 && support(foe.x+dir*120) &&
        !self.buffControls?.attackBlock && !foe.core?.canParry;
      if ((!crest && Math.abs(deck.start[1]-deck.end[1])>8) ||
          Math.abs(deck.start[2]-deck.end[2])>25 ||
          !support(self.x+dx/2) || !support(foe.x) || (!shortLanding && !shortRoof && !raised && !slope && !crest && !rearCarry && !support(next))) return null;
      if (rise && gap>195) return [forward];
      // Jump at the start of the dash to catch a high Raven in front
      // of a raised shelf. Against a rising jump, reserve room on the
      // lower floor for the landing jab and its follow-up.
      const frontalRise=gm && foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' &&
        foe.vy>0 && foe.facing===-dir && !foe.core?.level && !foe.core?.parrying && !foe.core?.canParry &&
        !previous.length && !self.buffControls?.attackBlock && support(foe.x+dir*170);
      const landing=gm && dash && dir===self.facing && gap>=(frontalRise?320:385) && gap<=440 &&
        h>=340 && h<=380 && left>=30 && !previous.includes(forward) &&
        !self.buffControls?.dashBlock && self.awakening?.remaining>0 &&
        foe.professionId==='RF' && (frontalRise || foe.state==='RSI_JUMP_DOWN' && foe.vy<0) &&
        foe.vx*dir<0 && surfaceBelow(map,foe.x+dir*205,foe.y+40,foe.z,25);
      const shelfDash=landing && landing!==deck && normalFloor(landing) &&
        Math.abs(landing.start[1]-self.y-240)<10 && Math.abs(landing.end[1]-landing.start[1])<8;
      // When a rising GM is just short of a half-step, dash Z puts
      // her on top. Carry a walking jump into a spike on the lower deck.
      const lip=!gm && dash && gap>=365 && gap<=390 && h>=240 && h<=270 &&
        foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' && foe.facing===-dir &&
        foe.vx*dir<0 && foe.vy>0 && self.awakening?.remaining>0 && left>=31 &&
        self.facing===dir && !previous.length && !self.buffControls?.attackBlock &&
        !foe.buffs?.some(b=>b.templateId===238) && support(foe.x+dir*175) &&
        surfaceBelow(map,foe.x+dir*215,self.y+40,foe.z,25)===deck &&
        surfaceBelow(map,foe.x+dir*215,foe.y+40,foe.z,25);
      const lowLip=normalFloor(lip) && lip!==deck && Math.abs(lip.start[1]-self.y-240)<8;
      const longJump=foe.professionId==='GM' && gap>375;
      let downhill=false;
      if (dash && !lowLip && !shelfDash && !support(foe.x+dir*(skim?190:205)) &&
          !(backJump && support(foe.x+dir*155) && clearDropDeck(map,deck,dir,340,25))) {
        // LK lands on the flat deck and jabs before the target touches
        // the slope. Only the end of the dash jump Z carry may cross.
        downhill=!gm && self.awakening?.remaining>0 && left>=30 && !previous.length &&
          dir===self.facing && !self.buffControls?.dashBlock &&
          foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.vx*dir<0 && foe.facing===-dir &&
          (foe.professionId==='RF' && gap>=350 && gap<=410 && h>=165 && h<=225 ||
           foe.professionId==='GM' && gap>=330 && gap<=405 && h>=270 && h<=310 &&
           !self.buffControls?.attackBlock && !foe.buffs?.some(b=>b.templateId===238)) &&
          support(foe.x+dir*(longJump?170:180)) && downhillAt(foe.x+dir*205);
        if (!downhill) {
          if (!skim && gap<280 && left>=23) return [forward];
          return null;
        }
      }
      // The awakening animation can drift a few units under the next
      // platform. Walk out of that overlap before spending the jump edge.
      if (surfaceBelow(map,self.x,foe.y+40,self.z,25)!==deck) {
        if (gap<50 || left<27 || surfaceBelow(map,self.x,self.y+40,self.z,25)!==deck ||
            surfaceBelow(map,self.x+dir*22,foe.y+40,self.z,25)!==deck) return null;
        return [forward];
      }
      // Walking out of an overlap keeps the jump from crossing the target.
      // GM drifts farther while rising to meet high jumps.
      const away=dir>0?'LEFT':'RIGHT',room=gm && h>300?(h>330?95:82):40;
      // A backstep can turn into a dash at the apex. Against a rising
      // GM, it can carry LK past her. Jump straight up in both cases.
      const risingRear=foe.professionId==='GM' && foe.state==='RSI_JUMP_UP' &&
        foe.facing===dir && foe.vx*dir>0 && foe.vy>0 && h>=250 && h<=310 &&
        left>=28 && self.awakening?.remaining>0 && !self.buffControls?.attackBlock &&
        !foe.buffs?.some(b=>b.templateId===238) && support(foe.x+dir*185);
      const overhead=!gm && gap<20 && dir===self.facing && !previous.length &&
        (risingRear || h>=325 && foe.vy<0 && foe.state==='RSI_JUMP_DOWN' && left>=26);
      // LK is already moving away. Step back only for an incoming
      // jump, otherwise GM may spend the entire stop walking out.
      const highRear=gm && gap<20 && self.awakening?.remaining>0 && left>=28 &&
        self.state==='RSI_WAIT' && !previous.length && !self.buffControls?.attackBlock &&
        dir===self.facing && foe.professionId==='LK' && foe.facing===dir &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*dir>0 &&
        h>=330 && h<=365 && foe.wayOfSword?.state!==-2;
      if (!overhead && !highRear && !closeSpike && (gap<20 || (gap<room && previous.includes(away) && self.facing!==dir))) {
        if (left<23 || surfaceBelow(map,self.x-dir*65,foe.y+40,self.z,25)!==deck) return null;
        return [away];
      }
      if (dir!==self.facing) return [forward];
      // Jumping while turning can carry LK past an overhead
      // opponent. If a rear spike would plant GM on the shelf behind
      // us, release the turn and jump on the next tick.
      if (!gm && !dash && self.state==='RSI_WALK' && previous.includes(forward) &&
          foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
          self.awakening?.remaining>0 && left>=28 && !self.buffControls?.attackBlock &&
          foe.facing===dir && foe.vx*dir>0 && foe.vy<0 && gap>=30 && gap<=80 &&
          h>=320 && h<=370 && support(foe.x+dir*180) && support(self.x-dir*25)) {
        const rear=surfaceBelow(map,foe.x-dir*125,foe.y+40,foe.z,25);
        if (normalFloor(rear) && rear!==deck && Math.abs(rear.start[1]-rear.end[1])<8 &&
            rear.start[1]-self.y>=230 && rear.start[1]-self.y<=275) return [];
      }
      // At body overlap a walking jump can cross a descending Raven.
      // Brake after the turn to rise vertically underneath the target.
      if (gm && foe.professionId==='RF' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
          h>=240 && gap<75 && self.state==='RSI_WALK' && previous.includes(forward)) return [];
      // After the turn, let go for one tick before Up. Carrying the
      // walk through takeoff can put a high, receding target behind X.
      if (gm && self.state==='RSI_WALK' && previous.includes(forward) &&
          foe.lastTouchLineId===self.lineId && foe.facing===dir && foe.vx*dir>0 &&
          self.awakening?.remaining>0 && left>=32 && gap>=20 && gap<=65) {
        const highFall=foe.vy<0 && h>330 && h<=365;
        if (foe.professionId==='LK' &&
            (foe.state==='RSI_JUMP_DOWN' && (highFall || foe.vy<0 && h>=185 && h<=235) ||
             foe.state==='RSI_JUMP_UP' && foe.vy>0 && h>=330 && h<=365)) return [];
        if (foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' && highFall) return [];
      }
      // At a high rear catch the walking jump can cross LK. That reverses
      // X and drops him onto the shelf behind GM. Brake on the turn so
      // contact pushes him across the open lower floor instead.
      if (gm && self.state==='RSI_WALK' && previous.includes(forward) &&
          foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
          foe.facing===dir && foe.vx*dir>0 && self.awakening?.remaining>0 &&
          left>=29 && h>=330 && h<=365 && gap>=20 && gap<75 &&
          support(foe.x-dir*70) && !support(foe.x-dir*135) && support(foe.x+dir*165)) {
        const rear=surfaceBelow(map,foe.x-dir*135,foe.y+40,foe.z,25);
        if (normalFloor(rear) && Math.abs(rear.start[1]-self.y-240)<8 &&
            Math.abs(rear.end[1]-rear.start[1])<8) return [];
      }
      // After Armageddon Blade, a turned low catch has too little stop
      // for both the jump and the fall. The extended standing blade reaches it.
      if (!gm && left<23 && h<185 && !dash && gap<178) return previous.includes('Z')?[]:['Z'];
      if (previous.includes('UP')) return [];
      // A standard rise can touch the deck above before X becomes active.
      const lowCeiling=!dash && !gm && h<215 && [self.x,self.x+dx/2,foe.x].some(x=>
        surfaceBelow(map,x,self.y+285,self.z,25)!==deck);
      // An incoming dash jumper can freeze just below a low shelf.
      // Jumping plants LK on the upper deck before X becomes active.
      // Jab from below, keeping ZZ on the floor where GM will land.
      if (lowCeiling && left>=28 && self.awakening?.remaining>0 && !previous.length &&
          foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && foe.vy<0 &&
          foe.facing===-dir && foe.vx*dir<0 && foe.lastTouchLineId===self.lineId &&
          gap>=30 && gap<=100 && h>=120 && h<=176 && !self.buffControls?.attackBlock) {
        const upper=surfaceBelow(map,foe.x,self.y+285,foe.z,25);
        if (normalFloor(upper) && upper.lineId===foe.lineId &&
            Math.abs(upper.start[1]-upper.end[1])<=5 &&
            upper.start[1]-self.y>=225 && upper.start[1]-self.y<=260 &&
            [self.x,foe.x,foe.x+dir*100].every(x=>surfaceBelow(map,x,foe.y+25,foe.z,25)===deck)) {
          plan={jabGuard:true,target:foe.id,dir,floor:self.lineId,last:frame,begin:frame};
          return ['Z'];
        }
      }
      // Keep the fast fall on time. Delaying X gives a low rising
      // target less time to hit the deck before the landing jab.
      const lowTip=!gm && !dash && h>=112 && h<124 && foe.vy>0 && gap>=175;
      if (lowRise && lowCeiling && h<105) return null;
      // A shelf below the usual 240-unit clearance can take over the
      // landing probe before X is active. Start the fast fall one frame
      // sooner, keeping X on time. surfaceBelow ignores the top 10 units.
      const tightFall=lowCeiling && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 &&
        surfaceBelow(map,self.x+dx/2,self.y+240+10,self.z,25)!==deck;
      // A low inward jump at the tip of X can land before the jab.
      // Start falling early but delay X so there is less time between hits.
      const lateSpike=!gm && !lowCeiling && gap>=125 && gap<=175 && h>=145 && h<=178 &&
        foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.vx*dir<0 && left>=26;
      // Low targets can reach the floor on the first active jab frame.
      // Brake normally and let X connect later in the descent.
      // A standard overhead platform leaves room for the same rear
      // spike. An earlier X lets the target land on the jab frame.
      const coveredRear=lowCeiling && !tightFall && foe.professionId==='GM' &&
        foe.lastTouchLineId===self.lineId && foe.facing===dir && foe.vx*dir>0;
      const lowFall=!gm && (!lowCeiling || coveredRear) && h>=105 && left>=27 &&
        self.awakening?.remaining>0 && foe.state==='RSI_JUMP_DOWN' && foe.vy<0;
      const receding=lowFall && gap<=125 && foe.facing===dir && foe.vx*dir>0 &&
        (foe.professionId==='GM' && h<=135 || foe.professionId==='RF' && h<=140);
      // A low inward Raven can land in knockdown before Z reaches him.
      // Keep the jump and fast fall on time. At close range or with
      // Armageddon Blade, start X later to shorten the gap to the jab.
      const approaching=lowFall && !dash && !shortRoof && h<=124 && gap>=65 && gap<=210 &&
        foe.professionId==='RF' && foe.facing===-dir && foe.vx*dir<0;
      const inwardWind=approaching && (self.buffs?.some(b=>b.templateId===322)?13:gap<170?12:11);
      // A low vertical jump can reach the floor just before the jab.
      // Against a rear target keep the fast fall and delay only X.
      const lowVertical=!gm && !lowCeiling && self.awakening?.remaining>0 && left>=26 &&
        foe.state==='RSI_JUMP_UP' && foe.vy>0 && Math.abs(foe.vx)<1 &&
        foe.facing===dir && self.facing===dir && h>=105 && h<=112 && gap>=45 && gap<=155 &&
        (foe.professionId==='RF' || foe.professionId==='GM');
      // At the apex an extra frame of windup can leave a gap before ZZ.
      const [cut,wind]=rearCarry && !highTurn ? [3,9] : highSpike ? [8,3] :
        closeSpike ? [3,9] : lateSpike ? [2,14] : overhead ? [3,7] :
        shortSpike ? [2,2] : receding || lowVertical || lowRise && !lowCeiling ? [3,13] :
        inwardWind ? [3,inwardWind] : lowTip || shortRoof ? [3,11] :
        tightFall ? [2,10] : lowCeiling ? [3,9] : spikeTiming(gm,h);
      // Armageddon Blade can miss a jump above its own hitbox. Spend
      // the remaining stop on the first rising blade, then brake for Z.
      const shortRun=!gm && left>=19 && left<28 && dash && gap<=335 && h>=235 && h<=360 &&
        !self.awakening?.remaining && self.state==='RSI_WAIT' && self.facing===dir &&
        Math.abs(foe.vx)<10 && !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
        foe.state!=='RSI_DASH_JUMP' && !previous.length && !foe.superArmor;
      if (!shortRun && left<(dash?28:cut+wind+7)) return null;
      const dashRise=rise && verticalRise && foe.state==='RSI_DASH_JUMP';
      // A long dash over a crest needs an earlier jump and a later
      // slash. The higher contact keeps GM in the air for the jab.
      const highCrest=downhill && longJump;
      plan={shortRun,lowVertical,lowLip,highCrest,downhill,rise,verticalRise,dashRise,walk,shelfDash,frontalRise,shortLanding,allowDive:closeSpike || highDive,last:frame-1,begin:frame,dir,floor:self.lineId,target:foe.id,dash,cut,wind,h,y:self.y};
    }
    if (plan.dropTo!=null && !self.grounded && self.lastTouchLineId===plan.dropTo) plan.floor=plan.dropTo;
    if (frame!==plan.last+1 || plan.target!==foe.id || (frame-plan.begin>80 && plan.leave==null) ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==plan.floor) return reset();
    plan.last=frame;
    const age=frame-plan.begin;
    if (plan.underLip) {
      if (self.facing!==plan.dir || dir!==plan.dir || self.buffControls?.attackBlock ||
          foe.knockdown?.activated || age>42) return reset();
      if (!plan.sent) {
        if (!suspended || left<10 || foe.stateSerial!==plan.serial || self.buffControls?.jumpBlock) return reset();
        if (!age) return ['UP'];
        if (self.grounded || self.state!=='RSI_JUMP_UP' || self.vy<=0) return reset();
        if (h> -74) return gap>120?[forward]:[];
        if (gap>195 || self.canNotAttackTime>0) return reset();
        plan.sent=true;
        return gap>115?['DOWN','X',forward]:['DOWN','X'];
      }
      if (!self.grounded) {
        if (self.state!=='RSI_JUMP_COMBO_X') return reset();
        return suspended && gap>115?['DOWN',forward]:['DOWN'];
      }
      reset();
      return self.state==='RSI_JUMP_LANDING' && !self.canNotAttackTime && gap<=220 &&
        foe.state.startsWith('RSI_DAMAGE_AIR_FLY_') && foe.vy<0 && h<=180 ? ['Z'] : null;
    }
    // A frontal launch has different drift. Leave space for GM's second Z.
    const frontal=gm && !plan.dash && plan.h>=345 && foe.facing===-plan.dir;
    const distance=plan.shortRise?Math.hypot(dx,self.z-foe.z):gap;
    const move=plan.rearTurn && !plan.sent ?
      (self.facing!==plan.dir && h<=170 ? [forward]:[]) :
      !plan.walkSpike && !plan.hang && distance>(frontal?148:98)?[forward]:[];
    if (plan.rise && !self.grounded && plan.sent) {
      if (self.state!=='RSI_JUMP_COMBO_Z') return reset();
      return age>=(plan.earlyBrake?13:plan.verticalRise?18:21)?['DOWN']:[];
    }
    const hanging=plan.hang && left>0 && !foe.grounded && foe.state==='RSI_JUMP_COMBO_Z' && !foe.core?.parrying;
    if ((suspended || dive && plan.allowDive || hanging) && !plan.sent) {
      if (plan.rise) {
        if (!age) return plan.verticalRise ? ['UP'] : [forward,'UP'];
        if (self.state!=='RSI_JUMP_UP') return reset();
        if (age<(plan.dashRise?10:8))
          return plan.verticalRise && gap>130 ? [forward] : [];
        plan.sent=true;
        return ['Z'];
      }
      if (plan.walk) {
        if (dir!==plan.dir || left<5 || self.buffControls?.jumpBlock) return reset();
        if (self.grounded) {
          if (!['RSI_WAIT','RSI_WALK'].includes(self.state) || self.canNotJumpTime) return reset();
          // Walk closer before jumping at a higher target.
          // An early slash can miss and leave Raven free at thaw.
          return gap>(plan.h>275?320:355) ? [forward] : [forward,'UP'];
        }
        if (self.state!=='RSI_JUMP_UP' || self.canNotAttackTime) return reset();
        if (h>100 || gap>265) return [forward];
        plan.sent=true;
        return [forward,'Z'];
      }
      if (plan.lowLip) {
        if (dir!==plan.dir || self.buffControls?.attackBlock || self.canNotAttackTime>0) return reset();
        if (self.grounded) {
          if (gap>320) return [forward];
          if (left<21 || self.canNotJumpTime>0) return reset();
          plan.begin=frame;
          return [forward,'UP'];
        }
        if (self.state!=='RSI_JUMP_UP') return reset();
        if (age<11) return [forward];
        if (age<13) return [forward,'DOWN'];
        plan.sent=true;
        return [forward,'DOWN','X'];
      }
      if (plan.dash) {
        if (age===0 || age===2) return [forward];
        if (age===1) return [];
        if (self.state==='RSI_DASH') {
          if (plan.dropEdge!=null && (plan.dropEdge-self.x)*dir>175) return [forward];
          const takeoff=plan.shortRun?245:gm ? 220 : plan.highCrest?235:(plan.h>285?243:204);
          return plan.shelfDash || plan.dropTo!=null || gap<=takeoff ? [forward,'UP'] : [forward];
        }
        if (self.state!=='RSI_DASH_JUMP') return reset();
        if (plan.shelfDash) {
          if (dir!==plan.dir || left<7 || self.canNotAttackTime>0) return reset();
          // For a rising target, let Z start before braking. Pressing
          // Down with Z drops the blade below Raven on the active frame.
          if (gap>170 || h>(plan.frontalRise?55:80)) return [forward];
          plan.sent=true;
          return plan.frontalRise?[forward,'Z']:[forward,'DOWN','Z'];
        }
        const height=plan.shortRun?155:plan.highCrest?210:plan.dropEdge!=null?60:plan.dropTo!=null?120:Math.max(30,plan.h-140);
        if (self.y-plan.y<height && left>6) return [forward];
        plan.sent=true;
        return [forward,'Z'];
      }
      if (plan.walkSpike && self.grounded) {
        if (dir!==plan.dir || left<plan.cut+17 || self.canNotJumpTime || self.buffControls?.jumpBlock ||
            !['RSI_WALK','RSI_WAIT'].includes(self.state)) return reset();
        if (gap>160) return [forward];
        if (self.state==='RSI_WALK') return [];
        plan.begin=frame;
        return ['UP'];
      }
      if (!age) return previous.includes(forward)?[forward,'UP']:['UP'];
      if (self.grounded || self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN') return reset();
      if (age<plan.cut) return move;
      if (age<plan.cut+plan.wind) return ['DOWN',...move];
      plan.sent=true;
      return ['DOWN','X',...move];
    }
    if (!plan.sent) return reset();
    // Take the landing jab immediately and link ZZ while Raven is
    // still airborne. Waiting for his feet to land opens a skill gap.
    if (plan.shelfDash && plan.frontalRise && self.grounded && dir===plan.dir && self.facing===dir &&
        gap<=210 && !self.buffControls?.attackBlock && !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        (self.state==='RSI_DASH_JUMP_LANDING' || self.state==='RSI_COMBO_Z'))
      return previous.includes('Z')?[]:['Z'];
    // The victim can still be well above the jab. Let GM's normal
    // air follow-up choose the next blade as soon as her feet land.
    if (plan.shelfDash)
      return !self.grounded && self.state==='RSI_DASH_JUMP_COMBO_Z' ? ['DOWN'] : reset();
    if (!self.grounded) {
      if (plan.walk) {
        if (self.state!=='RSI_JUMP_COMBO_Z' || dir!==plan.dir) return reset();
        return gap>110 ? [forward,'DOWN'] : ['DOWN'];
      }
      if (!['RSI_JUMP_COMBO_X','RSI_DASH_JUMP_COMBO_Z'].includes(self.state)) return reset();
      // Brake after the dash cut to avoid crossing under the falling target.
      if (plan.dropEdge!=null) return ['DOWN'];
      if (plan.hang && plan.dropTo!=null && dir===plan.dir) return [forward,'DOWN'];
      // A high spike leaves LK in the air long enough for a stationary jab.
      // Chasing the last few units carries GM through him before ZZ.
      if (gm && plan.h>250 && self.state==='RSI_JUMP_COMBO_X' && foe.professionId==='LK' &&
          foe.state.startsWith('RSI_DAMAGE_AIR_FLY_') && gap<=125)
        return ['DOWN'];
      return ['DOWN',...move];
    }
    // Against airborne red LK, the second jab is safe. A buffered third
    // jab hits grounded Destruction. A rear hit leaves room to dash out
    // before the knight turns. A frontal Roll can close that lane.
    const redLip=gm && plan.shortLanding && plan.jab!=null &&
      foe.professionId==='LK' && foe.wayOfSword?.state===-2;
    if (plan.leave!=null || redLip && self.state==='ESI_COMBO_ZZ') {
      if (!redLip || dir!==plan.dir || !self.grounded || self.lineId!==plan.floor ||
          self.buffControls?.dashBlock || !['ESI_COMBO_ZZ','RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state))
        return reset();
      if (plan.leave==null) {
        if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.origin?.state==='ESI_COMBO_ZZ' && e.amount>0 && !e.guarded && !e.countered)) return null;
        if (foe.grounded || foe.vy>=0 || h>120 || h+foe.vy*.2-80>0 ||
            foe.lastTouchLineId!==plan.floor || foe.state!=='RSI_DAMAGE_SMALL_BACK' ||
            surfaceBelow(map,self.x-dir*620,self.y+25,self.z,25)?.lineId!==plan.floor) return reset();
        plan.leave=frame;
      }
      if (frame-plan.leave>=56 || gap>=405 ||
          surfaceBelow(map,self.x-dir*170,self.y+25,self.z,25)?.lineId!==plan.floor) return reset();
      // Wait through the pause generated by our own contact.
      if (self.hitStop>0) return [];
      const away=dir>0?'LEFT':'RIGHT';
      return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
    }
    if (!/^RSI_DAMAGE_/.test(foe.state)) return reset();
    if (self.state==='RSI_COMBO_Z') {
      if (redLip && age-plan.jab>12) return null;
      if (plan.jab==null || age-plan.jab>12) return reset();
      return previous.includes('Z')?[]:['Z'];
    }
    if (!['RSI_WAIT','RSI_WALK','ESSI_SWORD_WAIT','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING','RSI_JUMP_COMBO_X','RSI_DASH_JUMP_COMBO_Z'].includes(self.state)) return reset();
    // Predict the target height when the standing blade becomes active.
    const projected=h+foe.vy*.1-20;
    // A crossing spike lands facing away. Turn and jab together on
    // touchdown: another directional sample would start a dash and
    // let the falling target reach the floor before Z becomes active.
    const turnJab=!gm && foe.professionId==='GM' && self.state==='RSI_JUMP_COMBO_X' &&
      dir!==self.facing && previous.includes(forward) && gap<=215 &&
      !foe.grounded && foe.state==='RSI_DAMAGE_AIR_DOWN' && foe.lastTouchLineId===self.lineId &&
      foe.vy<0 && projected>10 && projected<=130 && foe.wayOfSword?.state!==-2;
    if (turnJab || plan.walkSpike && dir===self.facing && gap<=250) {
      plan.jab=age;
      return previous.includes('Z')?[]:[forward,'Z'];
    }
    if (dir!==self.facing || gap>(plan.dropTo!=null?235:gm?220:202)) return [forward];
    // A walking jump carries GM farther on landing. Let Raven fall
    // enough for ZZ to connect without crossing underneath him.
    if (plan.walk && h>205) return [];
    if (gm && plan.shortLanding && !foe.grounded && projected>270) return [];
    if (gm && !plan.dash && foe.professionId==='RF' && !foe.grounded && projected>191) return [];
    if (plan.dash && !foe.grounded && (foe.vy>=0 || projected>(gm ? (gap>165?165:195) : 185)))
      return [];
    plan.jab=age;
    // The landing jab can arm Strong Iron Body. Let the normal jab
    // guard cancel the next Z while the retreat lane is still clear.
    if (plan.lowVertical && foe.professionId==='GM') {
      plan.jabGuard=true;
      plan.begin=frame;
    }
    return previous.includes('Z')?[]:['Z'];
  }
  return {keys,reset};
}
