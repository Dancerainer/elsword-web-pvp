import {normalFloor} from './sparring-lane-navigation.mjs';

// The stock pair dealt at least 5,518 / 6,023 / 7,760 in noncritical
// tests. Leave a margin below each and never rely on a temporary buff.
function supportedDamage(self,foe) {
  const attack=self.stats,defence=foe.stats;
  return self.formulaRules?.combatLevel===85 && foe.formulaRules?.combatLevel===85 &&
    (self.wayOfSword?.state===0 || self.wayOfSword?.state===1) &&
    !self.onlineBuffs?.length && !foe.onlineBuffs?.length &&
    self.buffBaseStats?.physicalAttack>=1820 && attack?.physicalAttack>=1820 &&
    self.buffBaseStats.magicAttack>=1453 && attack.magicAttack>=1453 &&
    attack.additionalAttackRatio>=.2 && attack.animationSpeedMultiplier>=1.37 &&
    (attack.finalDamageMultiplierMelee??1)>=1 && (attack.finalDamageMultiplierRange??1)>=1 &&
    self.equipmentAttributes?.physicalAttack>=13290 && self.equipmentAttributes?.magicAttack>=10565 &&
    defence?.physicalDefence<=354 && defence.magicDefence<=298 && defence.damageReduction<=.4 &&
    foe.equipmentAttributes?.physicalDefence<=2434 && foe.equipmentAttributes?.magicDefence<=2053 &&
    foe.equipmentAttributes.damageReduction<=.4 && (defence.finalDefenceMultiplier??1)>=1 &&
    (foe.pvpModifiers?.receivedMultiplier??1)>=1 && (self.pvpModifiers?.damageMultiplier??1)>=1 &&
    !foe.buffs?.length && !foe.skillDamageReducePercent &&
    (self.buffs??[]).every(buff=>buff.behaviors?.every(b=>
      b.kind==='stat' && b.stat==='physicalAttack' && b.changeType===3 && b.value>=1));
}

// At full knockdown a jump Z ends the catch. A short runway also
// lets a falling X push Raven over the lip before the landing jab.
// Spend only for a finish before the outgoing Awakening recovers HP.
export function lkFrozenAirFinish(self,foe,map,previous,held,cast) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || foe.hp<=0 || foe.hp>6600 ||
      self.hp<=0 || !self.grounded || self.lineId==null || self.state!=='RSI_WAIT' ||
      self.inputLock || self.hitStop || self.worldStop || self.skillId!=null ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock || previous.length ||
      !(self.awakening?.remaining>1) || !held.includes('UP') ||
      foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id || !(foe.worldStop>=.35) ||
      !(foe.awakening?.remaining>=.32 && foe.awakening.remaining<foe.worldStop) ||
      foe.skillId!=null || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
      !(foe.knockdown?.max>0 && foe.knockdown.now>=foe.knockdown.max) ||
      foe.facing!==self.facing || Math.abs(self.z-foe.z)>15 || !supportedDamage(self,foe)) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
  if (gap<110 || gap>155 || height<110 || height>160) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5 ||
      Math.abs(floor.start[2]-floor.end[2])>12) return null;
  const room=(floor[dir>0?'end':'start'][0]-foe.x)*dir;
  if (room<65 || room>120) return null;
  const ready=(id,branch)=>self.loadout?.some(s=>s?.skillId===id && s.branchId===branch && s.level>=1);
  if (foe.hp<=4600 && height<=140 && ready(21217,'memo-12')) {
    const roll=cast(self,'roll',0,15);
    if (roll) return roll;
  }
  if (foe.hp<=5100 && ready(21204,'memo-41')) {
    const strike=cast(self,'armorBreak',0,40);
    if (strike) return strike;
  }
  return ready(21034,'memo-33') ? cast(self,'mortal',0,100) : null;
}
