import {normalFloor} from './sparring-lane-navigation.mjs';

const crash=24010,drill=24203,weapon=24204;

// Two fighters can be close in X but far apart along a diagonal
// walkway. A standing Z needs five samples after landing. Keep a
// margin for a frozen runner, especially when walking off a lip.
function frozenRunner(self,foe,map,previous,dx,dy,dz) {
  const stop=foe.sourceStopQueues?.world?.at(-1);
  if (!foe.grounded || foe.lineId==null || stop?.sourceId!==self.id ||
      foe.worldStop<8/60 || foe.hitStop>0 || self.canNotAttackTime>0 ||
      self.vx*self.facing<300 || previous.includes('Z')) return null;
  const dir=self.facing,near=Math.hypot(dx,dz);
  if (foe.state==='RSI_DASH' && self.state==='RSI_WALK' && self.grounded &&
      dir===-foe.facing && foe.vx*dir< -550 && dx>=100 && near<=195 &&
      dz<70 && Math.abs(dy)<18) return ['Z'];
  if (foe.state!=='RSI_DASH_END' || dir!==foe.facing || dx<100 || foe.hp>12500 ||
      self.lastTouchLineId!==foe.lineId) return null;
  const floor=map?.lines?.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])<140) return null;
  if (!self.grounded && self.state==='RSI_JUMP_DOWN' && self.vy<0 &&
      dy<0 && dy>=-210 && near<=360 && !self.buffControls?.downBlock)
    return [dir>0?'RIGHT':'LEFT','DOWN'];
  if (self.grounded && self.state==='RSI_JUMP_LANDING' && self.lineId===foe.lineId &&
      Math.abs(dy)<12 && near<=245) return ['Z'];
  return null;
}

export function grandMasterApproach(self,foe,map,previous,held,affordable) {
  if (foe.professionId!=='GM' || self.skillId!=null || self.hitStop || self.worldStop ||
      self.inputLock || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
      foe.invincible || foe.forceInvincible || foe.superArmor || foe.skillId!=null ||
      foe.manaBreak?.pendingDown || foe.knockdown?.activated || foe.hp<=0 || self.hp<=0 ||
      !(self.awakening?.remaining>.5) || foe.buffs?.some(b=>b.templateId===238)) return null;
  const dir=self.facing,dx=(foe.x-self.x)*dir,dy=foe.y-self.y,dz=Math.abs(foe.z-self.z);
  // A low dash-jump slash will already be active when motion resumes.
  // Catch the feet while running in, before turning away from the blade.
  if (foe.worldStop>=14/60 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      foe.state==='RSI_DASH_JUMP_COMBO_Z' && !foe.grounded && !foe.hitStop &&
      self.grounded && self.state==='RSI_WALK' && self.lineId!=null &&
      self.lineId===foe.lastTouchLineId && self.facing===-foe.facing &&
      dx>=110 && dx<=196 && dz<24 && dy>0 && dy<=80 && self.vx*dir>340 &&
      foe.vx*dir< -330 && Math.abs(foe.vy)<220 && foe.mp<65 &&
      !self.canNotAttackTime && !previous.includes('Z')) return ['Z'];
  if (foe.worldStop>0) return frozenRunner(self,foe,map,previous,dx,dy,dz);
  if (!self.grounded || self.lineId==null || foe.grounded || foe.hitStop>0 ||
      foe.hp>foe.hpMax*.165 || !(foe.mp<100 || foe.cooldowns?.[28218]>.5)) return null;
  // A rising target directly above the landing can pass over Weapon
  // Crash. A fast dive can clear Drill before its active frames.
  const crossing=self.state==='RSI_JUMP_LANDING' && foe.state==='RSI_JUMP_UP' &&
    dir===foe.facing && Math.abs(dx)<55 && dz<40 && dy>0 && dy<110 && foe.vy>350 &&
    held.includes(affordable(self,[weapon],0));
  const diving=self.state==='RSI_WALK' && foe.state==='RSI_DASH_JUMP' &&
    dir!==foe.facing && self.lineId===foe.lastTouchLineId && dx>=320 && dx<=470 &&
    dy>0 && dy<110 && dz<20 && foe.vy< -900 && foe.vx*dir< -850 &&
    self.mp>=self.manaBreak.minimumCharge+50 && held.includes(affordable(self,[drill],0));
  if (!crossing && !diving) return null;
  const key=affordable(self,[crash],self.hp<self.hpMax*.32?self.manaBreak.minimumCharge:0);
  return key && !previous.includes(key)?[key]:null;
}
