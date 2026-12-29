import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {normalFloor,joinedFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A dash into the lower wall can be cancelled into Charged Bolt as LK
// drops from the intervening shelf. Armor the first drop while the upper
// deck still separates the fighters and leave a full Mana Break in reserve.
export function lkCoverHighDrop(self,foe,map,held,exchange,cast) {
  if (!exchange?.paid || exchange.protected || exchange.groundFire || held.length!==1 || held[0]!=='DOWN' ||
      self.hp<=0 || foe.hp<=0 || !map?.lines || self.lineId==null || foe.lineId==null ||
      !self.grounded || !foe.grounded || self.state!=='RSI_JUMP_LANDING' ||
      self.superArmor || self.invincible || self.skillId!=null || self.hitStop>0 ||
      self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
      foe.professionId!=='RF' || foe.state!=='RSI_DASH' || foe.skillId!=null ||
      foe.superArmor || foe.invincible || !(foe.awakening?.remaining>0) ||
      foe.mp<80 || foe.cooldowns?.[24032]>0 || !foe.loadout?.some(s=>s?.skillId===24032) ||
      Math.abs(self.z-foe.z)>25 || self.y-foe.y<420 || self.y-foe.y>520) return null;
  const dir=foe.facing, gap=(foe.x-self.x)*dir;
  if (self.facing!==dir || foe.vx*dir<600 || gap<0 || gap>145) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  const bottom=map.lines.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(top) || !normalFloor(bottom)) return null;
  const edge=dir>0?'end':'start';
  if (Math.abs(bottom[edge][0]-foe.x)>30 || Math.abs(top[edge][0]-bottom[edge][0])>60 ||
      Math.abs(top[edge][2]-bottom[edge][2])>30) return null;
  return cast(self,'ironBody',self.manaBreak.minimumCharge,exchange.budget);
}

// After the last Mortal Blow tick, jumping over a grounded Raven can
// leave time to cast Charged Bolt. Take the connected uphill dash Z
// while the hit still holds, especially below the Mana Break reserve.
export function lkContinueMortal(self,foe,map,held,hitAge) {
  if (hitAge>6 || self.state!=='RSI_DASH' || !held.includes('UP') || held.length!==2 ||
      !self.grounded || !foe.grounded || !map?.lines || self.lineId==null || foe.lineId==null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || self.skillId!=null || !(self.cooldowns?.[21034]>0) ||
      !(self.mp<self.manaBreak.minimumCharge) || !(self.awakening?.remaining>0) ||
      foe.professionId!=='RF' || foe.state!=='RSI_DAMAGE_BIG_BACK' || foe.superArmor ||
      foe.invincible || !(foe.awakening?.remaining>0) || foe.mp<80 || foe.cooldowns?.[24032]>0 ||
      !foe.loadout?.some(s=>s?.skillId===24032) || Math.abs(foe.z-self.z)>25) return null;
  const dir=self.facing, gap=(foe.x-self.x)*dir, rise=foe.y-self.y;
  if (gap<145 || gap>225 || rise<10 || rise>50 || self.vx*dir<600 ||
      !held.includes(dir>0?'RIGHT':'LEFT')) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || joinedFloor(map,floor,dir)?.lineId!==foe.lineId) return null;
  return ['Z'];
}

// With Armageddon Blade, Roll can clip a pursuing Shadow Step from
// behind as Raven becomes vulnerable. Avoid turning into Charged Bolt
// below the break reserve when there is only a short flat left.
export function lkRollPastShadowStep(self,foe,map,held,cast) {
  if (foe.professionId!=='RF' || foe.skillId!==24217 || !(foe.animationTime>=.65 && foe.animationTime<=.68) ||
      self.state!=='RSI_DASH' || !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.skillId!=null || self.superArmor || self.invincible || !self.buffs?.some(b=>b.templateId===322) ||
      !(self.mp<self.manaBreak.minimumCharge) || !(foe.awakening?.remaining>0) || foe.mp<80 ||
      foe.cooldowns?.[24032]>0 || !foe.loadout?.some(s=>s?.skillId===24032) || Math.abs(self.z-foe.z)>25) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (foe.facing!==dir || held.length!==1 || !['LEFT','RIGHT'].includes(held[0]) ||
      self.vx*dir<700 || foe.vx*dir<850 || gap<310 || gap>365) return null;
  const flat=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(flat) || joinedFloor(map,flat,-dir)?.lineId!==foe.lineId) return null;
  const room=((dir>0?flat.end:flat.start)[0]-self.x)*dir;
  return room>=135 && room<=205 ? cast(self,'roll',0,15) : null;
}

// Shadow Step is invulnerable during the stop. With armor and a
// clear landing, cross the departing RF and meet the exit on foot.
export function coverShadowExit(self,foe,map,previous,profile) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_SI_A_RF_SHADOW_STEP' ||
      !foe.invincible || !foe.grounded || !self.superArmor || !(self.awakening?.remaining>0) ||
      !map?.lines || self.hitStop || self.inputLock || self.worldStop || self.skillId!=null ||
      self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
      self.hp<=0 || foe.hp<=0 || Math.abs(self.z-foe.z)>25) return null;
  const dir=foe.facing,forward=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
  if (foe.vx*dir<800 || self.facing!==dir) return null;
  if (!(foe.worldStop>0)) {
    // The exit was observed at about 0.80 animation seconds in this
    // simulation. Start Z before immunity ends so the active blade
    // meets the exit ahead of an immediate X Crash.
    if (self.state!=='RSI_WALK' || !self.grounded || self.lineId!==foe.lineId ||
        self.canNotAttackTime || self.buffControls?.attackBlock || !previous.includes(forward) ||
        previous.includes('Z') || gap< -70 || gap>35 || foe.hitStop || self.vx*dir<350) return null;
    const pose=profile?.(foe)?.states?.[foe.state];
    if (!pose) return null;
    const left=(.8-foe.animationTime)/actionAnimationSpeed(foe,pose);
    const reach=gap+foe.vx*dir*left;
    return left>=5.5/60 && left<=6.9/60 && reach>=18 && reach<=160 ? ['Z'] : null;
  }
  if (foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id || gap<0 || gap>215) return null;
  if (!self.grounded) {
    if (self.state==='RSI_DASH_JUMP' && self.vy>0 && self.lastTouchLineId===foe.lineId &&
        previous.includes(forward) && foe.worldStop>20/60) return [forward];
    return null;
  }
  if (self.lineId!==foe.lineId || self.canNotJumpTime || previous.includes('UP') ||
      !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
      gap<120 || foe.worldStop<26/60) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>20 ||
      [0,250,500,800].some(d=>surfaceBelow(map,self.x+dir*d,self.y+550,self.z,25)!==floor)) return null;
  if (self.state==='RSI_DASH') return [forward,'UP'];
  return previous.includes(forward)?[]:[forward];
}
