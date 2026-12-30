import {retapRavenReturn} from './lk-sparring-backslide.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Start only during Raven's own freeze, once the forward jump slash
// has actually started. The intent timer can run during the stop.
// Waiting for damage can miss ZZXX and pay for the next landing jab.
export function braceFrozenDash(self,foe) {
  const gauge=self.manaBreak;
  // A long run can leave only a few frozen frames at the slash.
  // Protect active Vitality once the low swing is committed, even
  // when LK has less than the usual reserve for a second break.
  const late=self.wayOfSword?.state===2 && self.worldStop<=.25;
  if (self.professionId!=='LK' || foe.professionId!=='RF' || self.state!=='RSI_WALK' ||
      !self.grounded || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
      self.worldStop<=(late ? .075 : .25) || self.sourceStopQueues?.world?.at(-1)?.sourceId!==foe.id ||
      self.hp<self.hpMax*.65 || self.mp<(late?gauge.minimumCharge:Math.max(gauge.minimumCharge,self.mpMax*.60)) ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated ||
      self.hitStop || self.skillId!=null || self.buffControls?.manaBreakBlock ||
      gauge.active || gauge.pendingDown || gauge.noDetonation || gauge.charge || gauge.holdIntent?.x ||
      foe.state!=='RSI_DASH_JUMP_COMBO_Z' || foe.grounded || foe.skillId!=null ||
      !(foe.awakening?.remaining>0) || foe.worldStop || foe.hitStop ||
      self.facing!==-foe.facing || Math.abs(self.z-foe.z)>25) return false;
  const gap=(self.x-foe.x)*foe.facing,rise=foe.y-self.y;
  const continuing=gauge.holdIntent?.z>0;
  if (late) return gap>=(continuing?105:165) && gap<=285 && rise>=55 && rise<=115 &&
    foe.vx*foe.facing>=475 && foe.vy>100 && foe.vy<=500 &&
    foe.animationTime>=.04 && foe.animationTime<=(continuing ? .14 : .075);
  return gap>=(continuing?125:230) && gap<=315 && rise>=25 && rise<=80 &&
    foe.vx*foe.facing>=475 && foe.vy>100 && foe.vy<=625 &&
    foe.animationTime<=(continuing ? .13 : .025);
}

// Both routes leave enough time for a fresh hold before the same
// payable hit. Never discard accrued charge or a low-health hold.
function rearmOnApproach(self,foe,map) {
  const gauge=self.manaBreak;
  if (self.professionId!=='LK' || foe.professionId!=='RF' ||
      self.hp<=self.hpMax*.55 || self.mp<Math.max(gauge.minimumCharge+35,self.mpMax*.6) ||
      !self.grounded || self.lineId==null || !foe.grounded || self.lineId!==foe.lineId ||
      foe.skillId!=null || self.facing!==-foe.facing || Math.abs(self.y-foe.y)>10 ||
      Math.abs(self.z-foe.z)>20 || self.worldStop || foe.worldStop || foe.hitStop ||
      self.invincible || self.forceInvincible>0 || self.superArmor || self.buffControls?.manaBreakBlock ||
      self.knockdown?.activated || gauge.active || gauge.pendingDown || gauge.noDetonation ||
      gauge.charge || gauge.holdIntent?.x) return false;
  const dir=foe.facing,gap=(self.x-foe.x)*dir;
  const held=Math.round((gauge.holdIntent?.z??0)*60);
  // The Core stops charge while the intent clock keeps running. From
  // dash Z range Raven takes about 41 ticks to reach the landing jab.
  // Leave 37 more ticks to close, covering 30 intent and 47 charge ticks.
  if (foe.state==='RSI_DASH') {
    const speed=foe.vx*dir/60;
    return held===30 && self.state==='RSI_DAMAGE_BIG_BACK' && self.wayOfSword?.state===2 &&
      foe.awakening?.remaining>0 && foe.core?.phase==='attack' && self.hitStop>=.08 &&
      self.hitStop<=.22 && speed>=12 && speed<=15 && Math.round((gap-95)/speed)===37;
  }
  // A shelf in the launch path shortens the next drop. If the first
  // hold began on ZZX, its gauge cannot pay on the next ZZ. Move the
  // window to the next heavy slash, before the launcher connects.
  if (held!==18 || self.hitStop || self.state!=='RSI_DAMAGE_BIG_FRONT' ||
      foe.state!=='RSI_COMBO_ZZXX' || foe.awakening?.remaining || foe.core?.phase!=='absent' ||
      foe.animationTime<.11 || foe.animationTime>.16 || self.vx*dir<300 ||
      self.knockdown?.now>=self.knockdown?.max*.5 || gap<120 || gap>165 || !map?.lines) return false;
  const shelf=surfaceBelow(map,self.x+dir*220,self.y+275,self.z,20);
  if (!shelf || !normalFloor(shelf) || Math.abs(shelf.start[1]-self.y-240)>10 ||
      Math.abs(shelf.end[1]-shelf.start[1])>6) return false;
  const lip=((dir>0?shelf.start:shelf.end)[0]-self.x)*dir;
  return lip>=120 && lip<=185 && surfaceBelow(map,self.x+dir*320,self.y+275,self.z,20)===shelf;
}

// One release before charge starts shifts the payable window. Derive the
// timing of repeated standing jabs from clean contacts in this exchange.
export function createLkBreakTiming() {
  let lastJab,previousGap,period;
  function reset() { lastJab=previousGap=period=null; }
  function observe(self,foe,events,frame) {
    if (foe.professionId!=='RF' || frame-lastJab>45 ||
        (foe.state!=='RSI_COMBO_Z' && foe.state!=='RSI_WAIT')) reset();
    for (const e of events) {
      if (e.type==='manaBreakTriggered' && e.actorId===self.id) reset();
      if (e.type!=='hit' || e.targetId!==self.id || e.actorId!==foe.id) continue;
      // RF's first Z can report the contact through its effect. Confirm
      // the live attack and its early animation before counting that hit.
      const jab=e.origin?.state==='RSI_COMBO_Z' ||
        (e.origin?.kind==='effect' && e.origin.state==null && foe.animationTime<=.16);
      if (!(e.amount>0) || e.guarded || e.countered || !jab || e.origin?.skillId!=null ||
          foe.professionId!=='RF' || foe.state!=='RSI_COMBO_Z' || foe.skillId!=null) { reset(); continue; }
      const gap=lastJab==null ? 0 : frame-lastJab;
      // Losing even one tick per interval can move the next payable
      // contact ahead of the new gauge. Do not extrapolate a changing beat.
      period=gap>=32 && gap<=40 && gap===previousGap ? gap : null;
      previousGap=gap;
      lastJab=frame;
    }
  }

  // Uphill, Raven can land earlier and start the next ZZXX sooner. A
  // close spike can fund the last few MP of a Vitality break. Start the
  // input delay just before impact only where the ramp shortens the fall.
  function braceForSpike(self,foe,map) {
    const m=self.manaBreak;
    if (self.wayOfSword?.state!==2 || self.state!=='RSI_DAMAGE_AIR_UP' ||
        foe.professionId!=='RF' || foe.state!=='RSI_JUMP_COMBO_X' ||
        self.mp<m.minimumCharge-10 || self.mp>=m.minimumCharge ||
        self.grounded || foe.grounded || self.hitStop>0 || self.worldStop>0 ||
        self.invincible || self.superArmor || self.forceInvincible>0 ||
        self.knockdown?.activated || m.charge || m.active || m.pendingDown ||
        m.holdIntent?.x || m.holdIntent?.z) return false;
    const gap=(self.x-foe.x)*foe.facing, rise=self.y-foe.y;
    if (foe.animationTime<.10 || foe.animationTime>=.16 || self.vy<=0 || self.vy>=foe.vy ||
        Math.abs(self.z-foe.z)>30 || gap<=0 || gap>=140 || rise<=135 || rise>=220 ||
        self.lastTouchLineId==null) return false;
    const floor=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
    if (!floor || !normalFloor(floor)) return false;
    const [start,end]=foe.facing>0?[floor.start,floor.end]:[floor.end,floor.start];
    const along=(self.x-start[0])*foe.facing, width=(end[0]-start[0])*foe.facing;
    return along>=65 && width-along>=120 && end[1]-start[1]>=width*.2 &&
      Math.abs(end[2]-start[2])<30;
  }

  // A wall limits the push from the next hits. Start on touchdown to
  // cover the earlier falling X. On an open lane the extra travel and
  // core hit can change the timing, so keep the normal threshold there.
  function holdOnLanding(self,foe,frame,map) {
    if (braceForSpike(self,foe,map)) return true;
    if (lastJab==null || frame-lastJab!==3 || !self.grounded || self.lineId==null) return false;
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    if (!floor || Math.abs(floor.end[1]-floor.start[1])>8 || Math.abs(floor.end[2]-floor.start[2])>25) return false;
    const right=foe.facing>0;
    const room=((right?floor.end:floor.start)[0]-self.x)*foe.facing;
    if ((right?floor.nextLine:floor.beforeLine)!==-2 || room<0 || room>85) return false;
    const gauge=self.manaBreak, threshold=self.mpMax*.60;
    const gap=(self.x-foe.x)*foe.facing;
    return self.professionId==='LK' &&
      self.hp>self.hpMax*.55 && self.mp>=Math.max(gauge.minimumCharge,threshold-6) && self.mp<threshold &&
      self.state==='RSI_DAMAGE_SMALL_BACK' && foe.state==='RSI_COMBO_Z' && foe.professionId==='RF' &&
      foe.grounded && self.lineId===foe.lineId &&
      gap>0 && gap<=135 && Math.abs(self.z-foe.z)<=25 && Math.abs(self.y-foe.y)<20 &&
      !self.invincible && !self.superArmor && !self.knockdown?.activated && !self.hitStop && !self.worldStop &&
      !gauge.charge && !gauge.active && !gauge.pendingDown && !gauge.holdIntent?.x && !gauge.holdIntent?.z;
  }

  // Critical Dive's second hit stops the charge clock but not the
  // initial hold. Against an awakened GM with Power Break available,
  // five stop ticks leave time for a fresh hold before the jab after
  // Power Break. Never interrupt a charged or emergency break.
  function retapAfterDive(self,foe) {
    const m=self.manaBreak,gap=(self.x-foe.x)*foe.facing;
    return self.professionId==='LK' && self.state==='RSI_DAMAGE_BIG_BACK' &&
      foe.skillId===28036 && foe.state==='ESI_SA_SGM_CRITICAL_DIVE_HIT' &&
      foe.animationTime>1.1 && foe.awakening?.remaining>2 && foe.mp>=40 &&
      !(foe.cooldowns?.[28203]>0) && foe.loadout?.some(s=>s?.skillId===28203) &&
      self.hitStop>4/60 && self.hitStop<=5/60 && !self.worldStop && !foe.worldStop &&
      self.hp>self.hpMax*.40 && self.mp>=m.minimumCharge+35 &&
      self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
      self.facing===foe.facing && gap>0 && gap<=105 && Math.abs(self.y-foe.y)<15 &&
      Math.abs(self.z-foe.z)<25 && !self.superArmor && !self.invincible &&
      !(self.forceInvincible>0) && !self.knockdown?.activated && !self.buffControls?.manaBreakBlock &&
      !m.active && !m.charge && !m.pendingDown && !m.noDetonation && !m.holdIntent?.x &&
      m.holdIntent?.z>=.5;
  }

  function release(self,foe,frame,map) {
    if (foe.professionId==='GM') return retapAfterDive(self,foe);
    if (retapRavenReturn(self,foe) || rearmOnApproach(self,foe,map)) return true;
    const gauge=self.manaBreak;
    if (self.professionId!=='LK' || foe.professionId!=='RF' ||
        self.hp<self.hpMax*.65 || self.mp<gauge.minimumCharge+35 ||
        gauge.charge!==0 || gauge.holdIntent?.x>0 || gauge.active ||
        gauge.noDetonation || gauge.pendingDown || self.buffControls?.manaBreakBlock ||
        self.worldStop>0 || self.hitStop>0 || self.superArmor || self.invincible ||
        self.forceInvincible>0 || self.knockdown?.activated || Math.abs(self.z-foe.z)>30) return false;
    const held=Math.round((gauge.holdIntent?.z??0)*60);
    const gap=(self.x-foe.x)*foe.facing, rise=foe.y-self.y;
    if (foe.skillId===24203 && !foe.grounded && foe.vy<0 && foe.core?.phase==='idle' &&
        foe.awakening?.remaining>0 && foe.lastTouchLineId!=null &&
        foe.lastTouchLineId===(self.grounded ? self.lineId : self.lastTouchLineId)) {
      // Descending Drill can cross behind LK or pull both fighters down
      // together. The crossing leaves less time for the new hold.
      if (self.grounded) return held===18 && self.state==='RSI_DAMAGE_BIG_BACK' &&
        gap>=-55 && gap<0 && rise>=200 && rise<=245 && foe.mp<30;
      return held===26 && self.state==='RSI_DAMAGE_AIR_SMALL' && self.vy<0 &&
        rise<=-75 && rise>=-135 && gap>=100 && gap<=170 && foe.mp<80;
    }
    if (foe.skillId!=null || !foe.grounded || foe.lineId==null || gap<=0) return false;
    if (!self.grounded) {
      // A steep fall into a jab on the same ramp leaves time for ZZXX.
      return self.state==='RSI_DAMAGE_AIR_DOWN' && self.vy< -800 && held===13 &&
        self.lastTouchLineId===foe.lineId && rise<=-150 && rise>=-210 && gap<=115 &&
        foe.state==='RSI_COMBO_Z' && foe.animationTime<=.04 && !foe.awakening?.remaining;
    }
    if (self.lineId!==foe.lineId || Math.abs(rise)>20 || held!==29 ||
        self.state!=='RSI_DAMAGE_SMALL_BACK' || !(foe.awakening?.remaining>0) ||
        foe.core?.phase!=='idle') return false;
    if (foe.state==='RSI_COMBO_ZZX') return self.facing===foe.facing &&
      gap>=100 && gap<=140 && foe.animationTime<=.10;
    if (foe.state!=='RSI_WAIT' || gap>95 || !period || self.animationTime<.4) return false;
    // Two further jabs would still be below threshold. Rearm only if
    // the third is close to the 30 intent + 47 charging ticks required.
    const untilThird=3*period-(frame-lastJab)-1;
    return untilThird>=78 && untilThird<=81;
  }

  // A descending Drill can carry both fighters down to the same floor.
  // The landing released Z. If Raven is still driving in behind LK,
  // start again as he restarts the heavy hits. Waiting for the first
  // damage event leaves the gauge just short on the following jab.
  function braceAfterLanding(self,foe) {
    const sign=foe.facing,gap=(self.x-foe.x)*sign;
    return foe.professionId==='RF' && foe.skillId===24203 && foe.awakening?.remaining>2 &&
      self.state==='RSI_WALK' && self.facing===sign && self.vx*sign>0 &&
      foe.animationTime>=1.22 && foe.animationTime<=1.26 && foe.vx*sign>0 &&
      self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
      gap>0 && gap<=100 && Math.abs(self.y-foe.y)<=20 && Math.abs(self.z-foe.z)<=35 &&
      self.hp>=self.hpMax*.65 && self.mp>=self.mpMax*.6 &&
      !self.invincible && !self.superArmor && !self.knockdown?.activated &&
      !self.manaBreak?.charge && !self.manaBreak?.holdIntent?.z;
  }

  // While suspended over a close Awakening, the half-second hold can
  // mature during the freeze. Charge still needs an actual hit. Starting
  // on the falling X instead misses ZZX and can pay for a whole launcher.
  function braceForAwakening(self,foe) {
    const m=self.manaBreak;
    if (foe.professionId!=='RF' || self.grounded || self.state!=='RSI_JUMP_DOWN' ||
        self.sourceStopQueues?.world?.at(-1)?.sourceId!==foe.id || self.worldStop<=.10 ||
        self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated ||
        self.buffControls?.manaBreakBlock || m.noDetonation || m.active || m.pendingDown ||
        m.charge || m.holdIntent?.x || Math.abs(self.z-foe.z)>30) return false;
    const hp=self.hp/self.hpMax;
    if (self.mp<m.minimumCharge || (hp>.25 && self.wayOfSword?.state!==2 &&
        self.mp<self.mpMax*(hp>.55 ? .60 : .45))) return false;
    const gap=(self.x-foe.x)*foe.facing,rise=self.y-foe.y;
    // A rising dash slash can reach a suspended knight before the
    // Awakening stop expires. Start the hold on the committed swing.
    // Waiting for damage can leave ZZXX just below the break threshold.
    if (foe.state==='RSI_DASH_JUMP_COMBO_Z') {
      const holding=m.holdIntent?.z>0;
      return self.wayOfSword?.state===2 && self.worldStop>.20 && !self.hitStop &&
        self.lastTouchLineId!=null && self.lastTouchLineId===foe.lastTouchLineId &&
        self.facing===-foe.facing && !foe.grounded && foe.skillId==null &&
        foe.awakening?.remaining>0 && !foe.worldStop && !foe.hitStop &&
        foe.vx*foe.facing>=500 && foe.vy>100 && foe.vy<550 &&
        gap>=(holding?95:155) && gap<=245 && rise>=-20 && rise<=55 &&
        foe.animationTime>=.04 && foe.animationTime<=(holding ? .14 : .08);
    }
    if (gap<=0 || gap>145) return false;
    if (foe.state==='RSI_HYPER_MODE')
      return foe.grounded && rise>=105 && rise<=235 && foe.animationTime>=.75;
    // Carry the press through a direct 82X. A retreat, a different
    // attack or an expiring stop gives control back before LK can jab.
    return m.holdIntent?.z>0 && rise>=-80 && rise<=235 &&
      (foe.state==='RSI_WAIT' || foe.state==='RSI_JUMP_UP' || foe.state==='RSI_JUMP_COMBO_X');
  }

  // A rising GM can catch LK with jump X before either knight lands.
  // Start the intent timer on the approach. Waiting for impact leaves
  // the gauge short on the next skill or dash ZZ.
  function braceGmChase(self,foe) {
    const m=self.manaBreak;
    if (self.professionId!=='LK' || self.grounded || foe.grounded || foe.skillId!=null ||
        self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId ||
        self.hitStop || foe.hitStop || foe.worldStop || Math.abs(self.z-foe.z)>25 ||
        self.invincible || self.forceInvincible>0 || self.superArmor || self.knockdown?.activated ||
        self.buffControls?.manaBreakBlock || m.noDetonation || m.pendingDown || m.active ||
        m.charge || m.holdIntent?.x || self.mp<m.minimumCharge) return false;
    const gap=(self.x-foe.x)*foe.facing, rise=self.y-foe.y;
    if (gap<30 || gap>115 || foe.state!=='RSI_JUMP_UP' && foe.state!=='RSI_JUMP_COMBO_X') return false;
    if (self.worldStop>0) {
      // Protect Vitality when caught from behind. Carry the hold through
      // the spike only while GM's Awakening still locks out movement.
      if (self.state!=='RSI_JUMP_DOWN' || self.wayOfSword?.state!==2 ||
          self.sourceStopQueues?.world?.at(-1)?.sourceId!==foe.id ||
          self.worldStop<=.15 || self.facing!==foe.facing || !(foe.awakening?.remaining>0)) return false;
      if (m.holdIntent?.z>0) return rise>=20 && rise<=130;
      return foe.state==='RSI_JUMP_UP' && rise>=100 && rise<=130 && foe.vy>=900 && foe.vy<=1300;
    }
    // Near the apex of a launch, the spike can supply the last few
    // MP of the healthy reserve. Require GM to be closing from below.
    const reserve=self.mpMax*.60;
    return self.state==='RSI_DAMAGE_AIR_UP' && self.facing===-foe.facing &&
      self.hp>self.hpMax*.55 && self.mp>=reserve-6 && self.mp<reserve && !m.holdIntent?.z &&
      foe.state==='RSI_JUMP_UP' && foe.vx*foe.facing>=400 && foe.vy-self.vy>700 &&
      self.vy>0 && self.vy<=200 && rise>=140 && rise<=160;
  }

  // Weapon Crash or the launched Core can supply the last six MP
  // needed to start a healthy hold. Waiting for the damage event
  // misses the preceding sword hit by a few charge ticks.
  function anticipateCrash(self,foe) {
    if (foe.professionId==='GM') return braceGmChase(self,foe);
    if (self.worldStop>0) return braceFrozenDash(self,foe) || braceForAwakening(self,foe);
    const threshold=self.mpMax*.6, gap=(self.x-foe.x)*foe.facing;
    if (foe.professionId!=='RF' || foe.skillId!==24204 || !self.grounded || !foe.grounded ||
        self.lineId==null || self.lineId!==foe.lineId || gap<=0 || gap>130 ||
        Math.abs(self.y-foe.y)>20 || Math.abs(self.z-foe.z)>35 ||
        self.mp<Math.max(self.manaBreak.minimumCharge,threshold-6) ||
        self.hp<self.hpMax*.65 || self.superArmor || self.invincible || self.forceInvincible>0 ||
        self.hitStop>0 || self.worldStop>0 || self.knockdown?.activated ||
        self.manaBreak.charge>0 || self.manaBreak.noDetonation || self.buffControls?.manaBreakBlock) return false;
    // A blocked jab does not stop an outgoing Weapon Crash. With the
    // full reserve already available, brace as soon as the Core guard
    // animates. Waiting for damage misses the second X or third Z, and
    // releasing during guard loses that same hit if Raven delays it.
    // Leave Iron Body available to cleanse during the counterattack.
    if (foe.state==='RSI_PARRYING_SMALL' && foe.core?.phase==='guard') {
      const brace=self.mp>=threshold ? self.cooldowns?.[21218]>.75 && self.facing===-foe.facing && foe.animationTime>0 :
        foe.animationTime>=.055;
      return brace && foe.animationTime<=.24 &&
        (self.state==='RSI_COMBO_Z' || self.state==='RSI_COMBO_ZZ' && self.manaBreak.holdIntent?.z>0);
    }
    return self.mp<threshold && self.state==='RSI_DAMAGE_BIG_BACK' && foe.state==='RSI_A_ROT_WEAPON_BREAK' &&
      foe.animationTime>=.56 && foe.animationTime<.65 && foe.core?.phase==='attack';
  }
  reset();
  return {observe,release,holdOnLanding,braceAfterLanding,anticipateCrash,reset};
}
