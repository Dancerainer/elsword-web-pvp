import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Timing estimates in the web simulation. Only use a visible follow-up
// after a hit. The engine still owns charge, costs and legal break frames.
const recentStagger = /^RSI_DAMAGE_SMALL_(FRONT|BACK)$/;
const aligned = (self,foe) => Math.abs(self.z-foe.z)<=35;
const ahead = (self,foe) => (self.x-foe.x)*foe.facing;

// A grounded hit on a curved deck can have a large world-Z offset.
// Only admit that offset on the very same line and within strike range.
const sameDeck=(self,foe)=>self.grounded && foe.grounded &&
  self.lineId!=null && self.lineId===foe.lineId;
const powerBreakLane=(self,foe)=>foe.professionId==='GM' && foe.skillId===28203 &&
  sameDeck(self,foe) && Math.hypot(self.x-foe.x,self.z-foe.z)<=105;

// These offsets move the start of the empty gauge, never a funded bar.
// Measured in active web frames, the frontal Power Break pickup reaches
// the third Z six charge ticks past the minimum. Dash ZZZ into standing
// Z has four extra input samples in hit stop before the gauge can move.
function staggerDelay(self,foe) {
  if (!(self.animationTime<=.03) || self.knockdown?.now>=self.knockdown?.max) return 0;
  const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  const dy=self.y-foe.y;
  const animation=Math.round(foe.animationTime*60);
  const front=self.state==='RSI_DAMAGE_BIG_FRONT';
  if (foe.professionId==='GM') {
    if (front && powerBreakLane(self,foe) && ahead(self,foe)>0 &&
        animation>=17 && animation<=21) return 6;
    if (self.professionId==='RF' && front && !self.grounded && foe.grounded &&
        self.lastTouchLineId!=null && self.lastTouchLineId===foe.lineId &&
        foe.skillId===28206 && foe.state==='ESI_A_SGM_DRASTIC_CHARGE_START' &&
        animation>=10 && animation<=14 && dy>=105 && dy<=160 && gap<=150) return 12;
    if (self.professionId==='RF' && self.state==='RSI_DAMAGE_BIG_BACK' &&
        foe.state==='ESI_DASH_COMBO_SSK_ZZZ' && sameDeck(self,foe) && gap<=90 &&
        Math.abs(dy)<=30 && animation>=10 && animation<=16) return 8;
  }
  if (foe.skillId!=null || !['GM','RF'].includes(foe.professionId)) return 0;
  // Allow only a short shift on jabs. A skill cancel can bring the
  // payable hit forward even before the next command has started.
  if (foe.state==='RSI_COMBO_Z' && recentStagger.test(self.state) &&
      sameDeck(self,foe) && gap<=145 && Math.abs(dy)<=35 && animation>=5 && animation<=9) {
    // Annihilation pressure can make the rising X the first payable
    // hit. Keep the first hold while there is room for a full string.
    if (foe.professionId==='GM' && foe.wayOfSword?.state===-2 &&
        self.knockdown?.max>0 && self.knockdown.now<self.knockdown.max*.5) return 0;
    return 4;
  }
  if (foe.professionId!=='RF') return 0;
  if (foe.state==='RSI_JUMP_COMBO_Z' && !foe.grounded && animation>=7 && animation<=11) {
    if (self.state==='RSI_DAMAGE_AIR_SMALL' && !self.grounded && gap<=155 && Math.abs(dy)<=115) return 8;
    if (recentStagger.test(self.state) && self.grounded && self.lineId!=null &&
        self.lineId===foe.lastTouchLineId && gap<=145 && dy>=-110 && dy<=0) return 5;
  }
  return 0;
}

// These are input timings measured in web duels, in 60 Hz samples.
// At 130 MP/s the gauge first clears 100 after 47 active samples,
// following 30 consecutive input samples. A short pulse can move that
// window without giving up a partially charged gauge.
function openingDelay(self,foe) {
  if (foe.professionId!=='LK') return staggerDelay(self,foe);
  if (foe.skillId!=null || !(self.animationTime<=.03) || self.hitStop>2/60)
    return 0;
  const small=recentStagger.test(self.state);
  // RF has separate rearm cues for the falling pickup and the short
  // shelf. An early release here can displace the later ledge timing.
  if (foe.state==='RSI_JUMP_COMBO_Z' && self.professionId!=='RF') {
    if (self.state==='RSI_DAMAGE_AIR_SMALL') {
      // A restart can miss the first payable ZZ or dash X. If LK has
      // two breaks, keep the first hold to preserve the second one.
      const crossing=!self.grounded && self.vy>0 && foe.vy<0 &&
        self.lastTouchLineId!=null && self.lastTouchLineId===foe.lastTouchLineId;
      if (crossing && self.professionId==='LK' && self.manaBreak?.minimumCharge>0 &&
          self.mp>=2*self.manaBreak.minimumCharge) return 0;
      // Against GM the early continuation needs an awakened frontal jab.
      return crossing && self.professionId==='GM' && foe.awakening?.remaining>0 &&
        ahead(self,foe)>0 && ahead(self,foe)<145 ? 0 : 4;
    }
    if (small) return self.professionId==='LK' ? 2 : 4;
  }
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId) return 0;
  const awake=foe.awakening?.remaining>0;
  if (foe.state==='RSI_COMBO_Z' && small && self.professionId!=='GM') return awake ? 2 : 5;
  if (foe.state==='RSI_DASH_COMBO_Z' && self.professionId!=='RF' &&
      /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state)) return awake ? 5 : 3;
  return 0;
}

// A buffered Z can arrive ten ticks earlier than a Z after the full
// Weapon Crash recovery. The two attack keys have independent hold
// clocks. Start X in the middle of the stagger while keeping Z for
// the early jab. Only hand over to X if Raven is still recovering
// before the first gauge tick. Twelve samples leave room for a faster
// ZZZ pickup too. A fifteen-sample shift can miss that contact.
function weaponCrashWindup(self,foe) {
  const g=self.manaBreak;
  return foe.professionId==='RF' && foe.skillId===24204 && foe.state==='RSI_A_ROT_WEAPON_BREAK' &&
    foe.awakening?.remaining>0 && !foe.worldStop && !foe.hitStop && sameDeck(self,foe) &&
    ahead(self,foe)>0 && Math.hypot(self.x-foe.x,self.z-foe.z)<=180 && Math.abs(self.y-foe.y)<=30 &&
    /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) && self.hp>=self.hpMax*.55 &&
    self.mp>=g.minimumCharge+50 && self.wayOfSword?.state!==-2 && !self.worldStop &&
    !self.superArmor && !self.invincible && !self.forceInvincible && !self.knockdown?.activated &&
    self.knockdown?.now<self.knockdown?.max && !self.buffControls?.manaBreakBlock &&
    !g.active && !g.noDetonation && !g.pendingDown && g.charge===0;
}

// A heavy fourth slash can lead straight into a jab or into Power
// Break. Keep the live Z gauge while starting X in hit stop. Only
// transfer to X after the skill actually starts. Its first hit would
// arrive before Z could pay, and the next jab follows a long recovery.
function canCoverPowerBreak(self,foe) {
  const g=self.manaBreak;
  return self.professionId==='LK' && foe.professionId==='GM' && sameDeck(self,foe) &&
    aligned(self,foe) && Math.abs(self.y-foe.y)<=25 && ahead(self,foe)>0 && ahead(self,foe)<=115 &&
    /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) && !self.worldStop && !foe.worldStop &&
    self.hp>=self.hpMax*.6 && self.mp>=g.minimumCharge+50 && self.wayOfSword?.state!==-2 &&
    !self.superArmor && !self.invincible && !self.forceInvincible && !self.knockdown?.activated &&
    self.knockdown?.now<self.knockdown?.max*.7 && !self.buffControls?.manaBreakBlock &&
    !g.active && !g.noDetonation && !g.pendingDown && !(foe.awakening?.remaining>0);
}

// Keep the original hold until a visible GM follow-up distinguishes
// a longer route. Both keys count independently during hit stop. Drop
// the backup on a skill cancel, a missing sample or a funded gauge.
function canCoverGrandMaster(self,foe) {
  const g=self.manaBreak;
  return foe.professionId==='GM' && foe.skillId==null && sameDeck(self,foe) &&
    aligned(self,foe) && Math.abs(self.y-foe.y)<=30 && ahead(self,foe)>0 && ahead(self,foe)<=145 &&
    !self.worldStop && !foe.worldStop && !self.superArmor && !self.invincible &&
    !self.forceInvincible && !self.knockdown?.activated && self.knockdown?.now<self.knockdown?.max*.8 &&
    !self.buffControls?.manaBreakBlock && self.wayOfSword?.state!==-2 &&
    self.hp>=self.hpMax*.5 && self.mp>=g.minimumCharge+50 && g.charge===0 &&
    !g.active && !g.pendingDown && !g.noDetonation;
}

function grandMasterWindow(self,foe,z) {
  if (!canCoverGrandMaster(self,foe) || foe.state!=='ESI_COMBO_ZZZ') return;
  // With two breaks in reserve a wall jab can be walk-cancelled to
  // overcharge the first. A single sample still covers a direct ZZ.
  if (z===1 && self.professionId==='RF' && self.state==='RSI_DAMAGE_BIG_FRONT' &&
      self.hitStop>0 && self.facing===-foe.facing && self.mp>=2*self.manaBreak.minimumCharge &&
      self.knockdown.now<self.knockdown.max*.6 && !(foe.awakening?.remaining>0))
    return {shift:1};
  // A fourth blade launches into the jump X. Leave the early hold
  // available for dash Z, the alternate finisher or a skill instead.
  if (z===12 && recentStagger.test(self.state) && foe.animationTime<=.12 &&
      self.knockdown.now<self.knockdown.max*.55)
    return {shift:12};
}

function grandMasterFollowUp(plan,self,foe,z,x) {
  if (z>30 || x!==z-plan.shift || !canCoverGrandMaster(self,foe)) return;
  const move=foe.state;
  if (plan.shift===1) {
    if (self.state!=='RSI_DAMAGE_BIG_FRONT' || self.facing!==-foe.facing ||
        foe.awakening?.remaining>0 || self.mp<2*self.manaBreak.minimumCharge) return;
    if (move==='RSI_DASH_COMBO_Z' && z>=11 && z<=14 && self.hitStop>0) plan.rush=true;
    if (move==='ESI_DASH_COMBO_SSK_ZZ' && plan.rush && z>=25 && z<=26 &&
        self.animationTime<=2/60 && foe.animationTime>=.15 && foe.animationTime<=.22 &&
        ahead(self,foe)<=90) return 'transfer';
    if (z<26) return 'cover';
  } else if (move==='ESI_COMBO_ZZZ' && z<30) {
    return 'cover';
  } else if (move==='ESI_COMBO_ZZZZ' && z>=28 && foe.animationTime<=1/60 &&
      /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state)) return 'transfer';
}

// A jump pickup can leave a small bar already charging during ZZ.
// Prepare X without releasing Z. A fourth standing hit, a skill or
// a missed dash still needs the earlier clock. Transfer only once the
// dash has landed and the original bar cannot cover its second hit.
function coverGmDashPickup(self,foe,z,x,plan) {
  const g=self.manaBreak;
  if (foe.professionId!=='GM' || !foe.grounded || !self.grounded ||
      self.hp<self.hpMax*(plan ? .55 : .6) || self.mp<2*g.minimumCharge ||
      g.active || g.pendingDown || g.noDetonation || self.worldStop || foe.worldStop ||
      self.superArmor || self.invincible || self.forceInvincible || self.buffControls?.manaBreakBlock ||
      self.wayOfSword?.state===-2 || foe.skillId!=null || self.knockdown.activated ||
      self.knockdown.now>=self.knockdown.max*.55 || !aligned(self,foe) ||
      ahead(self,foe)<=0 || ahead(self,foe)>145 || Math.abs(self.y-foe.y)>30 ||
      !self.state.startsWith('RSI_DAMAGE_') || x>=29) return;
  const age=Math.round(foe.animationTime*60),move=foe.state;
  if (!plan) {
    if (move!=='ESI_COMBO_ZZ' || age<20 || age>22 || !sameDeck(self,foe) ||
        !recentStagger.test(self.state) || self.hitStop || foe.hitStop ||
        g.charge>g.minimumCharge*.2 || !(foe.awakening?.remaining>0) ||
        foe.mp>=50 && !(foe.cooldowns?.[28036]>1)) return;
    return {dashPickup:true,target:foe.id,line:foe.lineId,start:z};
  }
  if (plan.target!==foe.id || plan.line!==foe.lineId || z!==Math.min(plan.start+x,30)) return;
  if (move==='ESI_COMBO_ZZZ') plan.third=true;
  if (move==='RSI_DASH_COMBO_Z' && plan.third) {
    if (x>=25 && age>=10 && age<=14 && self.animationTime<=1/60 &&
        /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) && g.charge<=g.minimumCharge*.7 &&
        (foe.mp<60 || foe.cooldowns?.[28036]>.5)) return 'transfer';
    if (age<=11) return plan;
  }
  if (['ESI_COMBO_ZZ','ESI_COMBO_ZZZ','RSI_DASH'].includes(move)) return plan;
}

// Keep charging Z while preparing a later hold on X. A confirmed ZZX
// after Raven's landing jab or a dash cancel after GM's third hit can
// put the next payable hit well beyond the start of the first bar.
// A delay, a skill or a change of floor keeps the earlier hold instead.
function coverString(self,foe,z,x,plan) {
  const g=self.manaBreak;
  // A late change of route can still cost a hit. Only take that risk
  // with a health cushion and enough MP for a second break.
  const raven=foe.professionId==='RF';
  const offset=raven?15:30;
  // GM can gain about 18 MP on the next two dash contacts. Keep Z
  // early enough to break on the first hit of a 70 MP Critical Dive.
  if (!raven && !(foe.mp<50)) return;
  if (!plan && (g.charge || x || self.hitStop || foe.hitStop)) return;
  if ((!raven && foe.professionId!=='GM') || self.hp<self.hpMax*(raven ? .85 : .70) ||
      !(self.mp>=g.minimumCharge*2) || g.active || g.pendingDown || g.noDetonation ||
      self.worldStop || foe.worldStop || self.superArmor || self.invincible || self.forceInvincible ||
      self.buffControls?.manaBreakBlock || self.wayOfSword?.state===-2 || foe.skillId!=null ||
      !self.state.startsWith('RSI_DAMAGE_') || !foe.grounded || foe.lineId==null ||
      !(self.knockdown?.now<self.knockdown?.max*.65) || self.knockdown.activated ||
      !aligned(self,foe) || !(ahead(self,foe)>0 && ahead(self,foe)<=145) ||
      z!==Math.min(offset+x,30) || x>=29) return;
  const move=foe.state;
  const age=Math.round(foe.animationTime*60);
  if (!plan) {
    if (raven) {
      if (move!=='RSI_COMBO_Z' || age<5 || age>7 ||
          !(sameDeck(self,foe) && recentStagger.test(self.state) ||
            self.state==='RSI_DAMAGE_AIR_SMALL' && self.lastTouchLineId===foe.lineId &&
            self.vy<=0 && self.y>=foe.y && self.y-foe.y<220)) return;
    } else if (!sameDeck(self,foe) || !recentStagger.test(self.state) ||
        move!=='ESI_COMBO_ZZ' || age<20 || age>24) return;
    return {target:foe.id,line:foe.lineId,raven};
  }
  if (plan.target!==foe.id || plan.line!==foe.lineId || plan.raven!==raven ||
      self.grounded && self.lineId!==plan.line) return;
  const together=sameDeck(self,foe) && Math.abs(self.y-foe.y)<30;
  if (raven) {
    if (g.charge>28 || !recentStagger.test(self.state) && self.state!=='RSI_DAMAGE_AIR_SMALL') return;
    if (move==='RSI_COMBO_ZZ') plan.second=true;
    if (move==='RSI_COMBO_ZZX' && plan.second && together && age<=1 && x>=26)
      return 'transfer';
    if (move==='RSI_COMBO_Z' || move==='RSI_COMBO_ZZ') return plan;
  } else if (together && g.charge<38) {
    if (move==='ESI_COMBO_ZZZ') plan.third=true;
    if (move==='RSI_DASH_COMBO_Z' && plan.third && age<=1 && x>=17 &&
        /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state)) return 'transfer';
    if (['ESI_COMBO_ZZ','ESI_COMBO_ZZZ','RSI_DASH'].includes(move)) return plan;
  }
}

export function createOpeningBreakPulse() {
  let pulse, lastRelease, overlap;
  function reset() { pulse=overlap=null; lastRelease=-Infinity; }
  function hold(self,foe,tick) {
    const intent=self.manaBreak.holdIntent;
    const z=Math.round((intent?.z??0)*60), x=Math.round((intent?.x??0)*60);
    // The caller must still want to break. Never carry the secondary
    // attack into a free frame or restart it after a missing packet.
    if (overlap && (overlap.last!==tick-1 || !x || !self.state.startsWith('RSI_DAMAGE_'))) overlap=null;
    if (overlap?.committed) {
      overlap.last=tick;
      return ['X'];
    }
    const pickup=overlap?.string?.dashPickup || !overlap && !x && foe.professionId==='GM' && z>=20 && (z<30 || self.manaBreak.charge>0);
    if (pickup || overlap?.string || !overlap && !x && (z===15 || z===30)) {
      const choice=pickup ? coverGmDashPickup(self,foe,z,x,overlap?.string) : coverString(self,foe,z,x,overlap?.string);
      if (choice) {
        overlap={last:tick,string:choice,committed:choice==='transfer'};
        return overlap.committed?['X']:['Z','X'];
      }
      if (overlap?.string) {
        overlap=null;
        return ['Z'];
      }
    }
    if (!overlap && x===0 && (z===1 || z===12)) {
      const grand=grandMasterWindow(self,foe,z);
      if (grand) overlap={grand};
    }
    if (overlap?.grand) {
      const choice=grandMasterFollowUp(overlap.grand,self,foe,z,x);
      if (choice) {
        overlap.last=tick;
        overlap.committed=choice==='transfer';
        return overlap.committed?['X']:['Z','X'];
      }
      overlap=null;
      return ['Z'];
    }
    if (z===30 && x===0 && foe.state==='ESI_COMBO_SGM_ZZZX' &&
        Math.round(self.hitStop*60)===5 && foe.hitStop>0 &&
        self.manaBreak.charge>0 && self.manaBreak.charge<20 &&
        foe.mp>=40 && !(foe.cooldowns?.[28203]>0) && foe.loadout?.some(s=>s?.skillId===28203) &&
        canCoverPowerBreak(self,foe)) {
      overlap={last:tick,serial:foe.stateSerial,power:true};
      return ['Z','X'];
    }
    if (overlap?.power) {
      if (z===30 && x<=19 && canCoverPowerBreak(self,foe)) {
        overlap.last=tick;
        if (foe.skillId===28203 && x>=14 && foe.animationTime<=1/60 &&
            self.manaBreak.charge>0 && self.manaBreak.charge<50) {
          overlap.committed=true;
          return ['X'];
        }
        if (foe.stateSerial===overlap.serial && foe.state==='ESI_COMBO_SGM_ZZZX') return ['Z','X'];
      }
      overlap=null;
      return ['Z'];
    }
    // A late hold can reach the end of core hit stop before the first
    // gauge tick. Keep Z until a real jab replaces the stagger. If the
    // core misses or Raven delays Z, preserve the earlier clock.
    if (z===12 && x===0 && self.professionId==='LK' && self.hp>=self.hpMax*.65 &&
        !self.hitStop && weaponCrashWindup(self,foe) &&
        foe.animationTime>=.56 && foe.animationTime<=.63 && self.animationTime<=.21 &&
        ahead(self,foe)<=110)
      overlap={last:tick,serial:foe.stateSerial,late:true};
    if (overlap?.late) {
      const g=self.manaBreak;
      if (x<=23 && z===Math.min(30,x+12) && g.charge===0 && !g.pendingDown && !g.active &&
          !g.noDetonation && !self.buffControls?.manaBreakBlock && !self.knockdown?.activated &&
          !self.invincible && !self.forceInvincible && !self.superArmor && !self.worldStop &&
          self.hp>=self.hpMax*.55 && self.mp>=g.minimumCharge+50 &&
          sameDeck(self,foe) && ahead(self,foe)>0 && ahead(self,foe)<=135 &&
          Math.abs(self.z-foe.z)<35 && foe.awakening?.remaining>0 && !foe.worldStop) {
        overlap.last=tick;
        if (foe.stateSerial===overlap.serial && foe.skillId===24204 &&
            /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) && self.hitStop>=13/60) overlap.core=true;
        if (overlap.core && recentStagger.test(self.state) && foe.state==='RSI_COMBO_Z' &&
            x>=21 && foe.animationTime<=.16) {
          overlap.committed=true;
          return ['X'];
        }
        if (foe.stateSerial===overlap.serial || (overlap.core && ['RSI_WAIT','RSI_COMBO_Z'].includes(foe.state)))
          return ['Z','X'];
      }
      overlap=null;
      return ['Z'];
    }
    if (z<12 || !weaponCrashWindup(self,foe)) {
      overlap=null;
      return ['Z'];
    }
    const phase=Math.round(foe.animationTime*60);
    if (z===12 && x===0 && !self.hitStop && phase>=28 && phase<=30 && self.animationTime<=.15)
      overlap={last:tick,serial:foe.stateSerial};
    if (!overlap || overlap.serial!==foe.stateSerial || x!==z-12) {
      overlap=null;
      return ['Z'];
    }
    overlap.last=tick;
    if (z<30) return ['Z','X'];
    if (phase>=52 && phase<=55) {
      overlap.committed=true;
      return ['X'];
    }
    overlap=null;
    return ['Z'];
  }
  function release(self,foe,tick) {
    const g=self.manaBreak;
    if (!g || self.hp<self.hpMax*.65 || self.mp<g.minimumCharge+35 || g.charge!==0 ||
        g.noDetonation || g.pendingDown || g.active || self.buffControls?.manaBreakBlock ||
        self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated ||
        self.worldStop>0 || (self.professionId==='GM' && self.wayOfSword?.state===-2) ||
        (!aligned(self,foe) && !powerBreakLane(self,foe)) || !self.state.startsWith('RSI_DAMAGE_') || g.holdIntent?.x>0) {
      pulse=null;
      return false;
    }
    const held=Math.round((g.holdIntent?.z??0)*60);
    if (held===0) {
      // Hit stop can show the same opening a second time. Give the
      // restarted Z its full input window before considering a new pulse.
      const delay=tick-lastRelease>=30 ? openingDelay(self,foe) : 0;
      const fallingBlade=self.grounded && foe.professionId==='RF' && foe.state==='RSI_JUMP_COMBO_Z';
      pulse=delay ? {start:tick,delay,serial:self.stateSerial,fallingBlade} : null;
      return false;
    }
    if (!pulse) return false;
    // An early landing can cancel straight into Weapon Crash. Leave
    // its own restart timing intact instead of stacking two releases.
    if (held!==tick-pulse.start || self.stateSerial!==pulse.serial ||
        pulse.fallingBlade && (foe.grounded || foe.skillId!=null || foe.state!=='RSI_JUMP_COMBO_Z')) {
      pulse=null;
      return false;
    }
    if (held<pulse.delay-1) return false;
    lastRelease=tick;
    pulse=null;
    return true;
  }
  reset();
  return {hold,release,reset};
}

// Raven is still facing away from the Knight. These two pauses can arm
// the input latch long before the first payable sword hit. Drop just one
// sample, while the gauge is empty, and keep the original hold decision.
export function rearmRavenAgainstKnight(self,foe) {
  const gauge=self.manaBreak;
  if (foe.professionId!=='LK' || self.state!=='RSI_DAMAGE_BIG_BACK' ||
      self.hp<self.hpMax*.65 || self.mp<gauge.minimumCharge+35 || gauge.charge!==0 ||
      gauge.noDetonation || gauge.pendingDown || gauge.active || self.buffControls?.manaBreakBlock ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.facing!==foe.facing || !aligned(self,foe) || Math.abs(self.y-foe.y)>12 ||
      !(foe.awakening?.remaining>0) || foe.wayOfSword?.state===2) return false;
  const gap=ahead(self,foe);
  const held=Math.round((gauge.holdIntent?.z??0)*60);
  if (foe.state==='RSI_HYPER_MODE') {
    // A jab can end the world stop early. Leave the full half-second
    // latch plus the walk back into Z range, including the first stop tick.
    return foe.skillId==null && foe.mp<40 && gap>=230 && gap<=295 &&
      held===30 && Math.round(self.worldStop*60)===35 && self.hitStop<=0 &&
      self.buffs?.some(b=>b.templateId===78 && b.sourceActorId===foe.id)===true;
  }
  // The Roll pushes Raven back while the Knight crosses through him.
  // Wait for that crossing and allow for the turn before the next slash.
  return foe.skillId===21217 && foe.mp<80 && Math.abs(gap)<=45 && self.worldStop<=0 &&
    held===6 && Math.round(self.hitStop*60)===7 && foe.vx*foe.facing>600 && self.vx*foe.facing<0;
}

export function anticipateKnightFollowup(self,foe) {
  // A 66X launcher can move a staggered defender into the lower health
  // band. Budget for that only near the boundary and in the same lane.
  // Starting on the launcher itself can leave ZZ after 82X just short.
  const launch=foe.state==='RSI_DASH_COMBO_X';
  const nearBand=launch && foe.awakening?.remaining>0 && self.hp<=self.hpMax*.57 &&
    self.lineId!=null && self.lineId===foe.lineId;
  const threshold=self.mpMax*(nearBand ? .45 : .60);
  if (foe.professionId!=='LK' || foe.skillId!=null || !foe.grounded || !self.grounded ||
      !recentStagger.test(self.state) || !aligned(self,foe) || Math.abs(self.y-foe.y)>40 ||
      ahead(self,foe)<=0 || ahead(self,foe)>135 || self.hitStop>0 || self.worldStop>0 ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.hp<self.hpMax*.55 ||
      self.mp<Math.max(self.manaBreak.minimumCharge,threshold-6) ||
      self.mp>=self.mpMax*.60 || self.knockdown?.activated || self.knockdown?.now>=self.knockdown?.max ||
      self.manaBreak.charge>0 || self.manaBreak.holdIntent?.z>0) return false;
  // The next contact typically funds the usual 60% MP threshold. Waiting
  // until that hit starts the hold too late for a later jab in the string.
  if (launch) {
    // Armageddon Blade can replace ZZ after the landing jab. Its screen
    // stop freezes the gauge. Start at lift-off to pay on the blade itself.
    const blade=foe.mp>=250 && !(foe.cooldowns?.[21008]>0) &&
      foe.loadout?.some(slot=>slot?.skillId===21008);
    return (blade || foe.animationTime>=.15) && foe.animationTime<=.23;
  }
  return foe.state==='RSI_COMBO_ZZ' && foe.animationTime>=.08 && foe.animationTime<=.18;
}

// In hitstun, a close Weapon Crash can supply the last few MP needed
// for the normal hold decision. Waiting for its impact can put the
// gauge just below the threshold on ZZX, one full attack too late.
export function anticipateWeaponCrash(self,foe) {
  if (foe.professionId!=='RF' || foe.skillId!==24204 || !foe.grounded ||
      !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !/^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(self.state) ||
      self.hp<self.hpMax*.65 || self.superArmor || self.invincible ||
      self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 ||
      self.knockdown?.activated || self.knockdown?.now>=self.knockdown?.max ||
      self.manaBreak.charge>0 || self.manaBreak.holdIntent?.z>0 ||
      self.manaBreak.noDetonation || self.buffControls?.manaBreakBlock) return false;
  const threshold=self.mpMax*.60;
  return self.mp>=Math.max(self.manaBreak.minimumCharge,threshold-5) && self.mp<threshold &&
    foe.animationTime>=.08 && foe.animationTime<=.14 && aligned(self,foe) &&
    Math.abs(self.y-foe.y)<=40 && ahead(self,foe)>0 && ahead(self,foe)<=130;
}

export function holdThroughDrillGuard(self,foe) {
  if (self.state!=='ESSI_SI_P_ESK_AUTO_GUARD_END_SMALL' || foe.professionId!=='RF' ||
      foe.skillId!==24203 || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || !aligned(self,foe) || ahead(self,foe)<=0 || ahead(self,foe)>110 ||
      self.manaBreak.noDetonation || self.buffControls?.manaBreakBlock ||
      foe.animationTime<1 || foe.animationTime>1.3) return false;
  // The next hit can fund a break. Releasing at low HP also loses the
  // half-second input hold even if the gauge has not reached 100 MP yet.
  if (self.hp<=self.hpMax*.25) return true;
  if (self.mp<self.manaBreak.minimumCharge) return false;
  // Auto Guard recovery can outlast the ordinary damage reaction. Protect
  // a half-filled bar. If it was only a short tap, rearm on the next rush.
  return self.manaBreak.charge>=self.manaBreak.minimumCharge*.45 ||
    (self.manaBreak.charge===0 && foe.animationTime>=1.22 &&
      self.mp>=self.mpMax*(self.hp>self.hpMax*.55 ? .60 : .45));
}

// A frozen animation does not pause the half-second input clock. Release
// for one sample only while the bar is still empty. The next hold starts
// inside the stop, before Raven launches out of the grounded burst.
function beforeCrashLaunch(self,foe,gap,map) {
  if (self.state!=='RSI_DAMAGE_BIG_FRONT' || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>=8 ||
      self.facing!==-foe.facing || gap<=0 || gap>105 || foe.skillId!==24010 ||
      foe.animationTime<.97 || foe.animationTime>1.12 || foe.mp<30 ||
      Math.round(self.hitStop*60)!==10 || self.manaBreak.charge!==0 ||
      !(self.manaBreak.holdIntent?.z>=.5)) return false;
  // The rising slashes travel about 390 units. An intervening shelf
  // catches Raven on the way down, changing the timing of the next hit.
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!floor || !normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>35) return false;
  const far=foe.x+foe.facing*410;
  if (far<floor.start[0] || far>floor.end[0]) return false;
  const left=Math.min(far,self.x),right=Math.max(far,self.x);
  return !map.lines.some(l=>l!==floor && l.start[0]<=right && l.end[0]>=left &&
    Math.min(l.start[1],l.end[1])<=self.y+420 && Math.max(l.start[1],l.end[1])>self.y &&
    Math.min(l.start[2],l.end[2])<=self.z+35 && Math.max(l.start[2],l.end[2])>=self.z-35);
}

// LK's flying Z has just touched down above GM. Waiting for the drop
// input can leave the gauge one frame short when Wind Slicer connects.
// Use the physical landing and keep a margin for that possible hit.
function beforeKnightDrop(self,foe,gap,map) {
  if (self.state!=='RSI_DAMAGE_SMALL_BACK' || self.grounded || !foe.grounded ||
      self.lastTouchLineId==null || foe.lineId==null || self.lastTouchLineId===foe.lineId ||
      foe.state!=='RSI_DASH_JUMP_COMBO_Z' || foe.skillId!=null || self.vy>=-350 ||
      self.facing!==foe.facing || gap<=0 || gap>115 || foe.y-self.y<115 || foe.y-self.y>190 ||
      self.hitStop>0 || self.worldStop>0 || self.wayOfSword?.state===-2 ||
      self.manaBreak.charge!==0 || Math.round(self.manaBreak.holdIntent?.z*60)!==5) return false;
  const upper=map?.lines?.find(l=>l.lineId===foe.lineId);
  if (!upper || !normalFloor(upper)) return false;
  const down=upper.nativeFields?.CAN_DOWN;
  if ([false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down)) return false;
  const lower=surfaceBelow(map,foe.x,foe.y,foe.z,35);
  return lower?.lineId===self.lastTouchLineId && normalFloor(lower) &&
    surfaceBelow(map,self.x,self.y,self.z,35)===lower;
}

// Raven has landed first after an aerial hit. If his grounded jab can
// carry the falling LK into ZZXX, align a fresh hold with the air pickup.
// Keep one extra sample for the ordinary hit that reads the prior gauge.
function onLandingJab(self,foe,gap) {
  return self.state==='RSI_DAMAGE_AIR_SMALL' && !self.grounded && foe.grounded &&
    self.lastTouchLineId!=null && self.lastTouchLineId===foe.lineId &&
    foe.skillId==null && foe.state==='RSI_COMBO_Z' && foe.animationTime<=.08 &&
    self.y-foe.y>=85 && self.y-foe.y<=140 && self.vy<0 && self.vy>=-350 &&
    gap>0 && gap<=120 && self.hitStop<=0 && !self.knockdown?.activated &&
    self.manaBreak.charge===0 && Math.round(self.manaBreak.holdIntent?.z*60)===13;
}

// The core follows Weapon Crash with a long stop. If the input was armed
// during the aerial approach, it can miss ZZX by a few MP and overpay
// on ZZXX. Restart before the first gauge tick, while the core is visible.
export function retapWeaponCrashCore(self,foe) {
  const gauge=self.manaBreak;
  return foe.professionId==='RF' && foe.skillId===24204 && foe.core?.phase==='prepare' &&
    (self.professionId==='LK' || self.professionId==='GM' && self.wayOfSword?.state!==-2) &&
    /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) && self.grounded && foe.grounded &&
    self.lineId!=null && self.lineId===foe.lineId && aligned(self,foe) &&
    ahead(self,foe)>0 && ahead(self,foe)<=125 && Math.abs(foe.y-self.y)<=35 &&
    self.hp>=self.hpMax*.65 && self.mp>=gauge.minimumCharge+35 && gauge.charge===0 &&
    self.hitStop<=0 && self.worldStop<=0 && !self.superArmor && !self.invincible &&
    !self.forceInvincible && !self.knockdown?.activated && !self.buffControls?.manaBreakBlock &&
    !gauge.noDetonation && !gauge.active && !gauge.pendingDown && !gauge.holdIntent?.x &&
    Math.round(gauge.holdIntent?.z*60)===29 && foe.animationTime>=.45 && foe.animationTime<=.60;
}

// These follow-ups leave enough time to start a new half-second hold.
// Wait for a visible pause, and never discard a partial bar on a short string.
function rearmKnightAgainstRaven(self,foe,gap,map) {
  const gauge=self.manaBreak;
  if (!self.grounded || self.lineId==null || self.worldStop>0 || gauge.active ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.knockdown?.activated) return false;
  const rise=foe.y-self.y, held=Math.round(60*(gauge.holdIntent?.z??0));
  // A rising X Crash crosses the Knight into a stack of shelves. A falling
  // Raven or an attacking core can connect earlier. In the latter case
  // only reset a gauge that has received at most one charging tick.
  const crossing=foe.core?.phase==='attack'
    ? /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) && gauge.charge<=130/60+1e-5 && foe.vy>1000
    : self.state==='RSI_DAMAGE_BIG_FRONT' && gauge.charge>0 && gauge.charge<gauge.minimumCharge*.30;
  if (foe.skillId===24010 && !foe.grounded && foe.vy>0 && crossing &&
      Math.round(self.hitStop*60)===8 && gap>=-210 && gap<=-145 && rise>=160 && rise<=190 && held===30) {
    const shelf=(height,x)=>map?.lines?.some(l=>normalFloor(l) &&
      Math.abs(l.start[1]-self.y-height)<20 && Math.abs(l.end[1]-l.start[1])<=8 &&
      Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<35 &&
      x>=l.start[0]+15 && x<=l.end[0]-15)===true;
    return shelf(240,self.x+foe.facing*310) && shelf(480,self.x+foe.facing*115);
  }
  if (self.hitStop>0 || gauge.charge!==0 || !foe.grounded || self.lineId!==foe.lineId) return false;
  // Drill must have settled on the same floor. A drop shortens the delay.
  if (foe.skillId===24203) return self.state==='RSI_DAMAGE_BIG_BACK' && self.facing===foe.facing &&
    foe.awakening?.remaining>0 && foe.core?.phase==='idle' && held===18 && Math.abs(rise)<=20 &&
    gap>=70 && gap<=120 && foe.mp>=80 && foe.animationTime>=1.10 && foe.animationTime<=1.20;
  if (self.facing!==-foe.facing) return false;
  // A core parry interrupts Weapon Crash before the next attack.
  if (foe.skillId===24204) return self.state==='RSI_DAMAGE_BIG_BACK' && foe.state==='RSI_PARRYING_SMALL' &&
    foe.core?.phase==='guard' && foe.mp<80 && gap>=45 && gap<=115 && Math.abs(rise)<20 &&
    held===15 && foe.animationTime>.55 && foe.animationTime<.7;
  // Raven starts ZZX from the lower end of the same slope.
  return self.state==='RSI_DAMAGE_SMALL_FRONT' && foe.skillId==null && foe.state==='RSI_COMBO_ZZX' &&
    rise<=-25 && rise>=-50 && gap>=85 && gap<=135 && held===12 && foe.animationTime<=.09;
}

export function retapAirBreak(self,foe,map) {
  const gauge=self.manaBreak;
  if (self.hp<self.hpMax*.65 || self.mp<gauge.minimumCharge+35 ||
      !aligned(self,foe) || gauge.noDetonation || gauge.pendingDown ||
      self.buffControls?.manaBreakBlock) return false;
  const gap=ahead(self,foe);
  if (self.professionId==='LK' && foe.professionId==='RF' && rearmKnightAgainstRaven(self,foe,gap,map)) return true;
  if (self.professionId==='GM' && foe.professionId==='LK' && beforeKnightDrop(self,foe,gap,map)) return true;
  if (self.professionId==='LK' && foe.professionId==='RF' && foe.awakening?.remaining>0 &&
      self.worldStop<=0) {
    if (foe.grounded) return beforeCrashLaunch(self,foe,gap,map) || onLandingJab(self,foe,gap);
    // The rising burst left Raven beyond the lip. In the paired approach
    // tests the returning air Z supplied up to 95.33 more charge. Preserve
    // any bar within one simulation tick of breaking on that earlier hit.
    if (foe.skillId===24010) return self.state==='RSI_DAMAGE_BIG_FRONT' && self.grounded &&
      self.lineId!=null && foe.lastTouchLineId!=null && self.lineId!==foe.lastTouchLineId &&
      foe.vy>0 && gap< -190 && gap>=-245 && foe.y-self.y>=190 && foe.y-self.y<=235 &&
      foe.mp<30 && gauge.charge>0 && gauge.charge+97.5<gauge.minimumCharge;
  }
  // The Knight awakened while GM was pushed off the back of his shelf.
  // Rearm during the stop, allowing time to charge through the drop.
  return self.professionId==='GM' && foe.professionId==='LK' && foe.state==='RSI_HYPER_MODE' &&
    foe.grounded && !self.grounded && self.state==='RSI_DAMAGE_AIR_SMALL' &&
    self.vy>0 && gap< -100 && gap>=-220 && foe.y>self.y && foe.y-self.y<=65 &&
    self.worldStop>.60 && self.worldStop<=.65+1e-6 && gauge.charge>0 && gauge.charge<=25;
}
