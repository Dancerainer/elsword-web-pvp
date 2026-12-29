import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

const powerBreak = 28203;
const ready = (foe,skill) => foe.mp>=40 && !(foe.cooldowns?.[skill]>0) &&
  foe.loadout?.some(slot=>slot?.skillId===skill)===true;

function canRetapImpact(self,foe,map) {
  const gap=(self.x-foe.x)*foe.facing;
  if (foe.professionId==='LK' && foe.skillId===21203 &&
      self.state==='RSI_DAMAGE_GROGGY' && self.grounded && foe.grounded &&
      self.lineId!=null && foe.lineId!=null && self.lineId!==foe.lineId &&
      gap>=225 && gap<=345 && foe.y-self.y>=205 && foe.y-self.y<=275 &&
      self.hp>=self.hpMax*.65 && self.mp>=self.mpMax*.65 &&
      foe.mp<50 && foe.animationTime>=1.35 && foe.animationTime<=1.7) {
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    const above=map?.lines?.find(l=>l.lineId===foe.lineId);
    return normalFloor(floor) && normalFloor(above);
  }
  return false;
}

// LK can follow an aerial pickup with ZZZ, dash X and jump X.
// During the second jab the original hold would just miss the
// launcher. Re-arm once while the gauge is still empty so the
// following spike costs close to one bar on a long, flat lane.
function rearmKnightSpike(self,foe,map) {
  const gauge=self.manaBreak;
  if (foe.professionId!=='LK' || foe.state!=='RSI_COMBO_ZZ' || foe.skillId!=null ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(self.state) ||
      !gauge || gauge.charge!==0 || gauge.active || gauge.pendingDown || gauge.noDetonation ||
      gauge.holdIntent?.x>0 || self.buffControls?.manaBreakBlock || self.knockdown?.activated ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.hitStop>0 ||
      self.worldStop>0 || self.hp<self.hpMax*.60 || self.mp<gauge.minimumCharge*2 ||
      Math.abs(self.z-foe.z)>25 || Math.abs(self.y-foe.y)>10) return false;
  const held=Math.round((gauge.holdIntent?.z??0)*60), kd=self.knockdown?.now/self.knockdown?.max;
  if (!(kd>0 && kd<=.2 && foe.animationTime>=.04 && foe.animationTime<=.1 &&
      (held===26 && kd<.15 || held===30 && kd>=.15))) return false;
  const gap=(self.x-foe.x)*foe.facing;
  if (!(gap>=50 && gap<=115)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
    Math.abs(floor.end[2]-floor.start[2])<=25 &&
    ((foe.facing>0?floor.end:floor.start)[0]-self.x)*foe.facing>=900;
}

// Called only while RF is already holding Z to break. These delays are
// estimates from 60 Hz web duels. Release one input sample before the
// gauge starts, leaving the decision to continue holding to the caller.
export function retapRfBreak(self,foe,map) {
  if (rearmKnightSpike(self,foe,map)) return true;
  const gauge=self.manaBreak;
  if (!gauge || gauge.charge!==0 || gauge.active || gauge.pendingDown || gauge.noDetonation ||
      gauge.holdIntent?.x>0 || self.buffControls?.manaBreakBlock || self.knockdown?.activated ||
      self.knockdown?.now>=self.knockdown?.max || self.superArmor || self.invincible ||
      self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 ||
      self.mp<gauge.minimumCharge+35 || self.hp<self.hpMax*(foe.professionId==='GM' ? .60 : .65) ||
      Math.abs(self.z-foe.z)>35) return false;

  const held=Math.round((gauge.holdIntent?.z??0)*60);
  const gap=(self.x-foe.x)*foe.facing;
  // At a wall, Armor Break can feed three jabs and dash X. Restart
  // early enough to cover the faster jab cadence as well.
  if (foe.professionId==='LK' && held===6 && foe.skillId===21204 &&
      foe.state==='ESSI_A_ESK_ARMOR_BREAK' && foe.animationTime>=.12 && foe.animationTime<=.15 &&
      self.state==='RSI_DAMAGE_SMALL_FRONT' && self.grounded && foe.grounded &&
      self.lineId!=null && self.lineId===foe.lineId && self.facing===-foe.facing &&
      gap>=60 && gap<=85 && Math.abs(self.y-foe.y)<=8 && Math.abs(self.vx)<100) {
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
        (foe.facing>0?floor.nextLine:floor.beforeLine)===-1 &&
        Math.abs(self.x-(foe.facing>0?floor.end:floor.start)[0])<1) return true;
  }
  // Impact Smash can leave Raven stunned on the shelf below the caster.
  // When landing has consumed almost the entire initial hold, rearm once
  // before charge starts. The approach still needs a descent and a jab.
  if (held===29 && canRetapImpact(self,foe,map)) return true;
  if (foe.skillId!=null || !(gap>0 && gap<=160)) return false;
  // On a short high flat between descending ramps the second jab
  // can feed dash X, with the launch just below the payment threshold.
  // A late standing Z on the same flat can already pay on dash X.
  // Only anticipate the faster first jab across the lip in Awakening.
  const jab=foe.state==='RSI_COMBO_Z' && self.lineId!==foe.lineId &&
    foe.awakening?.remaining>1 && foe.animationTime>=.22 && foe.animationTime<=.28;
  const second=foe.state==='RSI_COMBO_ZZ' && foe.animationTime<=.093;
  if (foe.professionId==='LK' && held===30 && (jab || second) &&
      self.grounded && foe.grounded && !foe.superArmor && self.lineId!=null &&
      foe.wayOfSword?.state===-1 && foe.mp<100 && self.mp>=self.mpMax*.6 &&
      gap>=50 && gap<=95 && Math.abs(self.y-foe.y)<=15 &&
      ['RSI_DAMAGE_SMALL_FRONT','RSI_DAMAGE_SMALL_BACK'].includes(self.state)) {
    const deck=map?.lines?.find(l=>l.lineId===self.lineId);
    if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<5 &&
        Math.abs(deck.start[2]-deck.end[2])<15 && deck.end[0]-deck.start[0]>=420 &&
        deck.end[0]-deck.start[0]<=620) {
      const left=joinedFloor(map,deck,-1),right=joinedFloor(map,deck,1);
      if (left && right && self.y-left.start[1]>=120 && self.y-right.end[1]>=120 &&
          [left,deck,right].some(l=>l.lineId===foe.lineId)) return true;
    }
  }
  // After picking up a spike, an awakened knight can feed a second
  // launcher into jump X. Restart on the first standing jab, before MP
  // has built up. A late or partial hold cannot afford this reset.
  if (foe.professionId==='LK' && held===29 &&
      self.state==='RSI_DAMAGE_SMALL_FRONT' && self.grounded && foe.grounded &&
      self.lineId!=null && self.lineId===foe.lineId && self.facing!==foe.facing &&
      Math.abs(self.y-foe.y)<=15 && gap>=45 && gap<=105 &&
      self.knockdown?.now>0 && self.knockdown.now<=self.knockdown.max*.15 &&
      self.awakening?.remaining>0 && foe.awakening?.remaining>0 && foe.superArmor &&
      foe.state==='RSI_COMBO_Z' && foe.animationTime>=.2 && foe.animationTime<=.26 &&
      self.animationTime>=.05 && self.animationTime<=.12) {
    // The projected launch and payment take about two seconds. If Iron
    // Body can outlast both, take the earlier escape before the chase.
    const armor=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time');
    if (!(armor?.remaining>0 && armor.remaining<=2)) return false;
    // Close to the far edge the knight can repeat ZZZ instead. Keep the
    // original hold for that earlier contact unless two open strings fit.
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor)) return false;
    const end=foe.facing>0?floor.end:floor.start;
    return (end[0]-self.x)*foe.facing>=1600 && Math.abs(end[2]-self.z)<=35 &&
      Math.abs(end[1]-self.y)<=15;
  }
  // A rear air catch can lead into a landing jab, Awakening and ZZZ.
  // Release before touching down. Waiting one more sample lets the jab
  // restart the opening pulse and can move the break past the third Z.
  if (foe.professionId==='LK' && held===12 && self.state==='RSI_DAMAGE_SMALL_BACK' &&
      self.facing===foe.facing && !self.grounded && foe.grounded && self.lineId==null &&
      self.lastTouchLineId!=null && self.lastTouchLineId===foe.lineId && self.vy< -650 &&
      self.y-foe.y>=20 && self.y-foe.y<=55 && gap>=40 && gap<=120 &&
      self.mp>=self.mpMax*.6 && foe.state==='RSI_COMBO_Z' && foe.animationTime>=.06 && foe.animationTime<=.12 &&
      foe.awakening?.orbs>0 && !(foe.awakening.remaining>0) && foe.mp<100) return true;
  // A rear dash ZZ under both Awakening and Iron Body can feed the
  // third slash into Armor Break. Re-arm the hold to cross 100 MP on
  // the following jab. The cooldown can finish during the third slash.
  if (foe.professionId==='LK' && held===25 && self.state==='RSI_DAMAGE_BIG_BACK' &&
      foe.state==='RSI_DASH_COMBO_ZZ' && foe.animationTime>=.34 && foe.animationTime<=.43 &&
      self.facing===foe.facing && self.grounded && foe.grounded && self.lineId!=null &&
      self.lineId===foe.lineId && Math.abs(self.y-foe.y)<=15 && gap>=50 && gap<=110 &&
      foe.superArmor && foe.buffs?.some(b=>b.templateId===18) && foe.awakening?.remaining>0 &&
      self.mp>=self.mpMax*.6 && foe.mp>=140 && !(foe.cooldowns?.[21204]>.5) &&
      foe.loadout?.some(slot=>slot?.skillId===21204)) return true;
  // A rising double slash can lead to the landing strike, awakening
  // and a new jab string. A descending blade has much less travel left.
  if (foe.professionId==='LK' && foe.state==='RSI_DASH_JUMP_COMBO_ZZ') {
    return held===17 && !foe.grounded && foe.vy>0 && foe.awakening?.orbs>0 &&
      !(foe.awakening?.remaining>0) && foe.mp<100 && Math.abs(self.y-foe.y)<=110 &&
      (self.state==='RSI_DAMAGE_SMALL_FRONT' || self.state==='RSI_DAMAGE_AIR_SMALL');
  }

  // LK can jab before Armor Break from a grounded dash. Keep holding
  // through that mixup even when the debuff is available.
  if (foe.professionId!=='GM' || !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>25 || !normalFloor(map?.lines?.find(line=>line.lineId===self.lineId))) return false;
  return held===30 && gap<=115 && self.state==='RSI_DAMAGE_BIG_FRONT' &&
    foe.state==='ESI_DASH_COMBO_SSK_ZZ' && foe.animationTime>=.4 && foe.animationTime<.67 &&
    ready(foe,powerBreak);
}

// A stunned Raven can fall from the knight's ledge to the bottom
// deck. A direct drop and a jump via the upper shelf reach him at
// different times. Hold Z for the fast route and briefly overlap X
// so the slower hold is available if an upward jump actually starts.
export function createRfImpactHold() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,knight,map,tick,previous) {
    const gauge=self.manaBreak;
    if (knight.professionId!=='LK' || self.hp<=0 || knight.hp<=0 || gauge.noDetonation ||
        gauge.pendingDown || gauge.active || self.knockdown?.activated || self.buffControls?.manaBreakBlock ||
        !self.state.startsWith('RSI_DAMAGE_')) return reset();
    if (plan && (tick!==plan.last+1 || plan.target!==knight.id)) reset();
    if (!plan) {
      if (self.state!=='RSI_DAMAGE_GROGGY' || knight.skillId!==21203 ||
          self.grounded || !knight.grounded || self.hp<self.hpMax*.60 ||
          self.mp<Math.max(gauge.minimumCharge+60,self.mpMax*.6) || self.hitStop>0 || self.worldStop>0 ||
          self.superArmor || self.invincible || self.forceInvincible>0 || !previous.includes('Z') ||
          gauge.charge>0 || gauge.holdIntent?.x>0 || Math.round(60*gauge.holdIntent?.z)!==5 ||
          self.vy> -185 || self.vy< -320 || self.vx*knight.facing<650 ||
          Math.abs(self.z-knight.z)>25 || !map?.lines) return null;
      const gap=(self.x-knight.x)*knight.facing;
      if (gap<135 || gap>195) return null;
      const base=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      const lip=map.lines.find(l=>l.lineId===knight.lineId);
      if (!normalFloor(base) || !normalFloor(lip) || Math.abs(base.end[1]-base.start[1])>5 ||
          Math.abs(lip.end[1]-lip.start[1])>5 || Math.abs(lip.start[1]-base.start[1]-240)>15 ||
          self.x<base.start[0] || self.x>base.end[0]) return null;
      const x=self.x+knight.facing*125;
      const top=map.lines.find(l=>normalFloor(l) && x>=l.start[0] && x<=l.end[0] &&
        Math.abs(l.start[1]-knight.y-240)<15 && Math.abs(l.end[1]-l.start[1])<5 &&
        Math.abs(l.start[2]-self.z)<25 && Math.abs(l.end[2]-self.z)<25);
      if (!top) return null;
      plan={last:tick,start:tick,shallow:self.vy> -215,target:knight.id,base:base.lineId,lip:lip.lineId};
      return ['Z'];
    }
    plan.last=tick;
    if (plan.slow) return ['X'];
    if (tick-plan.start<23) return ['Z'];
    // One tick less fall time can leave RF about to re-tap Z. Start X
    // two packets before Z would come back, enough for the landing jab.
    // If Z would stay held, don't give up its earlier airborne coverage.
    if (plan.shallow && tick-plan.start===23 &&
        !canRetapImpact(self,knight,map)) return reset();
    if (tick-plan.start>38 || self.state!=='RSI_DAMAGE_GROGGY' || self.lineId!==plan.base ||
        self.hp<self.hpMax*.60 || knight.state==='RSI_JUMP_DOWN' || knight.skillId!=null && knight.skillId!==21203)
      return reset();
    if (knight.state==='RSI_JUMP_UP' && knight.vy>1000 && knight.lastTouchLineId===plan.lip &&
        previous.includes('X') && gauge.charge<20 && knight.y-self.y>245) {
      plan.slow=true;
      return ['X'];
    }
    return ['Z','X'];
  }
  return {keys,reset};
}
