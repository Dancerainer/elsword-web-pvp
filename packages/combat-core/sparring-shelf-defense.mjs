import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A rising slash from under a short lip catches the start of a drop.
// Turn on this deck and jab when the ascent will meet the jab at foot
// level. Keep room behind the jab for knockback and below it for jump X.
function catchRisingRaven(self,foe,map,previous,held) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' || held.length!==1 || held[0]!=='DOWN' ||
      !self.grounded || self.state!=='RSI_WAIT' || self.lineId==null || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || previous.includes('Z') || self.manaBreak?.active ||
      self.manaBreak?.pendingDown || self.superArmor || self.invincible ||
      foe.state!=='RSI_JUMP_UP' || foe.grounded || foe.skillId!=null ||
      foe.hitStop>0 || foe.worldStop>0 || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
      foe.lastTouchLineId==null || foe.lastTouchLineId===self.lineId) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (foe.facing!==dir || gap<foe.vx*dir/60 || gap>45 || foe.vx*dir<310 || foe.vx*dir>660 ||
      Math.abs(self.z-foe.z)>30 || foe.vy<1300 || foe.vy>1800) return null;
  const rise=foe.y+foe.vy*.1-20-self.y;
  if (rise< -45 || rise>10) return null;
  const support=map?.lines?.find(l=>l.lineId===self.lineId);
  const lower=map?.lines?.find(l=>l.lineId===foe.lastTouchLineId);
  if (!normalFloor(support) || !normalFloor(lower) ||
      Math.abs(support.start[1]-support.end[1])>10 || Math.abs(lower.start[1]-lower.end[1])>10) return null;
  const lip=(dir>0?support.start:support.end)[0],room=(self.x-lip)*dir;
  if (room<gap || room>55 || self.y-lower.start[1]<215 || self.y-lower.start[1]>265 ||
      self.x>lower.end[0] || self.x<lower.start[0]) return null;
  if (surfaceBelow(map,lip-dir*210,self.y+30,self.z,25)!==lower ||
      surfaceBelow(map,lip-dir*350,self.y+30,self.z,25)!==lower) return null;
  return [dir>0?'LEFT':'RIGHT','Z'];
}

// A continuous forward input at the instant of a ledge exit can carry
// a buffered dash into the intended falling X. Center for that tick,
// then let the ordinary drop route steer the rest of the descent.
function releaseDashOnDrop(self,foe,map,previous,held) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' ||
      self.state!=='RSI_COMBO_ZZZ' || self.grounded || self.lineId!=null ||
      self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded || foe.skillId!=null ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
      held.length!==2 || !held.includes('DOWN') || previous.includes('DOWN')) return null;
  const dir=self.facing,key=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
  if (!self.doubleHeldDirections?.includes(key) || !held.includes(key) || !previous.includes(key) ||
      foe.facing!==dir || self.vx*dir<420 ||
      self.vy>0 || self.vy< -120 || foe.vy>0 || foe.vy< -250 ||
      gap<80 || gap>145 || foe.y-self.y<25 || foe.y-self.y>80 || Math.abs(self.z-foe.z)>30) return null;
  const floor=surfaceBelow(map,self.x,self.y,self.z,25);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>10 ||
      self.y-floor.start[1]<165 || self.y-floor.start[1]>225 ||
      surfaceBelow(map,foe.x+dir*160,foe.y,foe.z,25)!==floor) return null;
  return ['DOWN'];
}

// At the top of a short jump the upper runner can still dive across
// the lip before the climber clears it. Briefly brake while there is
// room to land on the takeoff shelf, then let the normal catch resume.
function brakeBelowRunner(self,foe,map,previous,held) {
  if (self.professionId!=='LK' || foe.professionId!=='RF' ||
      self.grounded || self.state!=='RSI_JUMP_UP' || self.lastTouchLineId==null ||
      !foe.grounded || foe.state!=='RSI_DASH' || foe.lineId==null ||
      self.skillId!=null || foe.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
      self.inputLock>0 || self.superArmor || self.invincible || self.forceInvincible>0 ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      Math.abs(self.z-foe.z)>30 || self.vy<500 || self.vy>600 ||
      foe.y-self.y<120 || foe.y-self.y>165) return null;
  const dir=self.facing,key=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
  if (held.length!==1 || held[0]!==key || !previous.includes(key) ||
      foe.facing!==-dir || gap<225 || gap>265 || self.vx*dir<400 || foe.vx*dir> -650) return null;
  const low=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
  const high=map?.lines?.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(low) || !normalFloor(high)) return null;
  const lip=dir>0?low.end:low.start,top=dir>0?high.start:high.end;
  if (Math.abs(lip[0]-top[0])>25 || top[1]-lip[1]<215 || top[1]-lip[1]>265 ||
      (lip[0]-self.x)*dir<55 || (lip[0]-self.x)*dir>125 ||
      (self.x-(dir>0?low.start[0]:low.end[0]))*dir<190) return null;
  return [dir>0?'LEFT':'RIGHT'];
}

// A rising dash jump Z can still reach the landing even when we cancel
// the drop. Rebound on the upper deck before the blade comes through.
export function shelfDefenseKeys(self,opponent,map,previous,held) {
  const catchKeys=brakeBelowRunner(self,opponent,map,previous,held) ??
    releaseDashOnDrop(self,opponent,map,previous,held) ?? catchRisingRaven(self,opponent,map,previous,held);
  if (catchKeys) return catchKeys;
  if (held.length!==1 || held[0]!=='DOWN' || previous.includes('UP') ||
      !self.grounded || (self.state!=='RSI_JUMP_LANDING' && self.state!=='RSI_DASH') || self.lineId==null ||
      self.canNotJumpTime>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.skillId!=null ||
      !['RF','LK'].includes(opponent.professionId) || opponent.grounded ||
      opponent.state!=='RSI_DASH_JUMP_COMBO_Z' || opponent.skillId!=null ||
      opponent.hitStop>0 || opponent.worldStop>0 ||
      opponent.lastTouchLineId==null || self.lineId===opponent.lastTouchLineId) return null;
  // Vertical speed falls by about 67 units per sample after the cut.
  // A running takeoff has no initial lift, so require one more sample
  // than a landing jump. At low speed the cut can hit on the next tick.
  if (!(opponent.vy>=(self.state==='RSI_DASH'?350:300))) return null;
  const gap=(self.x-opponent.x)*opponent.facing;
  const height=self.y-opponent.y;
  if (gap<0 || gap>175 || height<135 || height>215 ||
      opponent.vx*opponent.facing<450 || Math.abs(self.z-opponent.z)>35) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  const lower=map?.lines?.find(line=>line.lineId===opponent.lastTouchLineId);
  if (!normalFloor(floor) || !normalFloor(lower) ||
      Math.max(lower.start[1],lower.end[1])>=self.y) return null;
  return ['UP'];
}
