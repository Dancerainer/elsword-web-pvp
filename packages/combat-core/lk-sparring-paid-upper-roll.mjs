import {normalFloor} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

// A low roll can reach underneath the upper landing. Raven can awaken
// before climbing with dash jump Z, even on very little remaining MP.
// Cancel the landing with a short outward jump while the roll is visible.
export function lkPaidUpperRoll(self,foe,map,previous,held,exchange) {
  if (!exchange?.paid || exchange.groundFire || held.length || !map?.lines ||
      self.hp<=0 || foe.hp<=0 || !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      !foe.invincible || !isStandupRolling(foe) || foe.professionId!=='RF' ||
      !(foe.awakening?.orbs>0) || foe.awakening?.remaining || self.superArmor || self.invincible ||
      self.y-foe.y<200 || self.y-foe.y>285 || Math.abs(foe.z-self.z)>25 ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
      self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      self.knockdown?.activated || self.canNotJumpTime>0 || foe.skillId!=null) return null;
  const dir=Math.sign(self.x-foe.x), key=dir>0?'RIGHT':'LEFT';
  if ((foe.state.endsWith('_BACK')?-foe.facing:foe.facing)!==dir ||
      foe.animationTime<.45 || foe.animationTime>.62 || Math.abs(foe.x-self.x)>700 || self.facing!==dir ||
      !(self.state==='RSI_JUMP_LANDING' || (self.state==='RSI_WALK' && previous.includes(key) && previous.includes('UP')))) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const lower=map.lines.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(floor) || !normalFloor(lower)) return null;
  const [near,far]=dir>0?[floor.start,floor.end]:[floor.end,floor.start];
  const edge=dir>0?lower.end:lower.start;
  if (Math.abs(edge[0]-near[0])>65 || Math.abs(edge[2]-near[2])>25 ||
      Math.abs(self.x-near[0])>145 || (far[0]-self.x)*dir<200 ||
      Math.abs(far[1]-near[1])>10 || Math.abs(far[2]-near[2])>20) return null;
  return [key,'UP'];
}

// A rolling opponent can lose protection as soon as the upper floor ends.
// Jump straight up, then recheck the fall before spending the air attack.
// Moving toward the falling body can cross through its first jump slash.
export function createLkRollDropCut() {
  let roll, jump;
  function reset() {roll=jump=null;return null;}
  function keys(self,foe,map,frame,previous,held,exchange) {
    if (!map?.lines || !exchange?.paid || foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
        self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.knockdown?.activated || self.invincible || self.superArmor || foe.skillId!=null ||
        foe.superArmor || Math.abs(foe.z-self.z)>30) return reset();
    if (foe.invincible && isStandupRolling(foe) && foe.grounded && self.grounded &&
        foe.lineId!=null && self.lineId!=null && foe.y-self.y>=190 && foe.y-self.y<=285) {
      jump=null;
      roll={map,frame,from:foe.lineId,to:self.lineId};
      return null;
    }
    const dx=(foe.x-self.x)*self.facing,dy=foe.y-self.y;
    if (foe.invincible || foe.forceInvincible>0 || foe.grounded || foe.state!=='RSI_JUMP_DOWN' ||
        foe.vy>=0 || foe.vy< -380 || dx<90 || dx>190 || dy<135 || dy>230 ||
        self.canNotAttackTime>0 || held.some(k=>!['LEFT','RIGHT'].includes(k))) return reset();
    if (jump) {
      const ready=jump.map===map && frame===jump.frame+1 && jump.serial===foe.stateSerial &&
        self.state==='RSI_JUMP_UP' && self.vy>0 && previous.includes('UP');
      reset();
      return ready?['Z']:null;
    }
    if (roll?.map!==map || roll.frame+1!==frame || self.lineId!==roll.to ||
        self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 ||
        previous.length || foe.lastTouchLineId!==self.lineId) return reset();
    const top=map.lines.find(l=>l.lineId===roll.from),bottom=map.lines.find(l=>l.lineId===roll.to);
    if (!normalFloor(top) || !normalFloor(bottom)) return reset();
    const edge=self.facing<0?top.end:top.start,near=self.facing<0?bottom.start:bottom.end;
    if (Math.abs(edge[0]-near[0])>40 || Math.abs(edge[2]-near[2])>30 ||
        Math.abs(foe.x-edge[0])>65) return reset();
    roll=null;
    jump={map,frame,serial:foe.stateSerial};
    return ['UP'];
  }
  return {keys,reset};
}
