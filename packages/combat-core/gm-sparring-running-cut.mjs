import {normalFloor} from './sparring-lane-navigation.mjs';

// Shadow Step can start on the visible frame before Critical Dive
// freezes Raven. Meet an approach with a free slash. In pursuit, let
// Raven commit to the jump before deciding whether to spend the MP.
export function createGmDiveRead(canStep) {
  let pursuit;
  function reset() { pursuit=null; return null; }
  function keys(self,foe,map,frame,previous,dive,cast) {
    if (!pursuit && !dive) return null;
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
    const air=pursuit?.jump;
    if (foe.professionId!=='RF' || (!air && (!self.grounded || self.lineId==null)) ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.inputLock>0 || self.worldStop>0 || foe.worldStop>0 || foe.hitStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.canNotAttackTime>0 || self.manaBreak?.active || foe.manaBreak?.active ||
        foe.manaBreak?.pendingDown || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        Math.abs(foe.z-self.z)>25 || gap<=0 || gap>570) return reset();
    if (!pursuit) {
      if (self.state!=='RSI_WALK' || self.vx*dir<450 || !previous.includes(forward) ||
          foe.lineId!==self.lineId || !foe.grounded || Math.abs(foe.y-self.y)>18 ||
          !canStep(foe) || gap<425 || gap>545) return null;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
          Math.abs(floor.start[2]-floor.end[2])>20) return null;
      const runway=((dir>0?floor.end:floor.start)[0]-foe.x)*dir;
      const away=foe.facing===dir;
      if (self.buffControls?.dashBlock) {
        // With dash sealed, Rushing Sword limits the MP risk and
        // carries GM past the later hits if both attacks start together.
        const crash=foe.loadout?.some(s=>s?.skillId===24010) && !(foe.cooldowns?.[24010]>0);
        return !away && crash && foe.mp>=80 && foe.state==='RSI_WALK' && foe.vx*dir< -450 &&
          gap>515 && runway>=400 ? cast(self,'rush',0,28) : null;
      }
      if (away) {
        // A fleeing Raven can start Shadow Step before Dive freezes him.
        // With no armor or break, use the cheaper invincible approach
        // and keep enough room to follow his dash with Rushing Sword.
        if (!self.superArmor && self.mp<self.manaBreak.minimumCharge &&
            foe.state==='RSI_DASH' && foe.vx*dir>=700 && foe.awakening?.remaining>0 &&
            foe.mp>=2*foe.manaBreak.minimumCharge && !foe.buffControls?.skillBlock &&
            gap>=440 && gap<=505 && runway>=750)
          return cast(self,'dodge',0,25);
        if (!self.superArmor || !['RSI_WAIT','RSI_DASH'].includes(foe.state)) return null;
        if (runway>=320) return cast(self,'dodge',self.manaBreak.minimumCharge);
        if (runway<85) return null;
        if (foe.state==='RSI_WAIT' && gap>465) return null;
      } else {
        if (foe.state==='RSI_DASH' && foe.vx*dir< -650 && gap<=515 &&
            self.buffs.some(b=>b.templateId===326) && !previous.includes('Z')) return ['Z'];
        // A grounded dash slash passes under a hop. Rise as Raven
        // closes in and only press Z once the gap has actually closed.
        if (foe.state!=='RSI_WAIT' || runway<240 || gap<440 || self.canNotJumpTime ||
            self.buffControls?.jumpBlock || previous.includes('UP')) return null;
        pursuit={frame,dir,foe:foe.id,line:self.lineId,jump:true};
        return [forward,'UP'];
      }
      pursuit={frame,dir,foe:foe.id,line:self.lineId};
      return [];
    }
    const age=frame-pursuit.frame;
    if (air) {
      if (age<1 || age>24 || self.grounded || pursuit.foe!==foe.id || pursuit.dir!==dir ||
          self.lastTouchLineId!==pursuit.line || foe.facing===dir ||
          (foe.lineId??foe.lastTouchLineId)!==pursuit.line) return reset();
      if (self.state==='RSI_JUMP_COMBO_Z') return ['DOWN'];
      if (self.state!=='RSI_JUMP_UP' || age>5 || foe.vx*dir>0) return reset();
      if (age===5) return gap<=450 ? [forward,'DOWN','Z'] : reset();
      return [forward];
    }
    if (self.buffControls?.dashBlock || age<1 || age>10 || self.lineId!==pursuit.line || pursuit.foe!==foe.id ||
        dir!==pursuit.dir || foe.facing!==dir ||
        (foe.lineId??foe.lastTouchLineId)!==pursuit.line ||
        !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
    if (!foe.grounded) return reset();
    if (foe.state==='RSI_WAIT' && age<=4 && gap<=465) {
      if (self.state!=='RSI_DASH' || age<3) return [forward];
      reset();
      return ['Z'];
    }
    return foe.state==='RSI_DASH' ? [forward] : reset();
  }
  return {keys,reset};
}

// Critical Dive can freeze Raven just after Shadow Step starts. If GM
// is already hopping after him on open ground, keep the last rebound.
// Look for a dash stop before committing to the air slash.
export function createGmRunningCut(canStep) {
  let run;
  const reset=()=>{ run=null; return null; };
  function keys(self,foe,map,events,frame,previous,held) {
    if (!run && (held.length || !previous.includes('DOWN') || !self.downForce ||
        !self.superArmor || self.hp>self.hpMax*.32)) return null;
    if (foe.professionId!=='RF' || !(self.awakening?.remaining>0) || !(foe.awakening?.remaining>0) ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null || self.inputLock>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        self.manaBreak?.active || foe.manaBreak?.active || self.canNotAttackTime>0 ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || Math.abs(self.z-foe.z)>30) return reset();
    const sign=self.facing,toward=sign>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*sign,height=self.y-foe.y;
    if (!run) {
      if (self.state!=='RSI_DASH_JUMP' || self.grounded || !foe.grounded || foe.state!=='RSI_DASH' ||
          foe.facing!==sign || self.lastTouchLineId==null || self.lastTouchLineId!==foe.lineId ||
          self.vx*sign<1050 || self.vy>=0 || foe.vx*sign<670 || !canStep(foe) ||
          gap<430 || gap>550 || height<0 || height>135) return null;
      const line=map?.lines?.find(l=>l.lineId===foe.lineId);
      if (!normalFloor(line) || Math.abs(line.end[1]-line.start[1])>8 ||
          Math.abs(line.end[2]-line.start[2])>20 ||
          ((sign>0?line.end:line.start)[0]-foe.x)*sign<700) return null;
      run={start:frame,floor:foe.lineId,sign,stage:'chase'};
    }
    if (frame-run.start>65 || sign!==run.sign || (self.lineId??self.lastTouchLineId)!==run.floor ||
        (foe.lineId??foe.lastTouchLineId)!==run.floor || gap<0 || gap>555) return reset();
    if (run.stage==='chase') {
      if (frame-run.start>30 || self.grounded || !foe.grounded || self.state!=='RSI_DASH_JUMP' ||
          self.vx*sign<1050 || foe.vx*sign<670 || foe.facing!==sign || height<0 || height>135) return reset();
      if (foe.state==='RSI_DASH_END' && self.vy>1950 && gap>=240 && gap<=340 &&
          !previous.includes('Z') && !self.hitStop ) {
        run.stage='cut';
        return ['Z'];
      }
      if (foe.state!=='RSI_DASH') return reset();
      if (gap<=325) return null;
      if (self.downForce && self.vy<0) return previous.includes('DOWN')?[toward,'UP']:[toward];
      return self.vy>0 && height>65?[toward,'DOWN']:[toward];
    }
    const slash='RSI_DASH_JUMP_COMBO_Z';
    if (run.stage==='cut') {
      if (self.state!==slash) return reset();
      if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.origin?.state===slash && e.amount>0 && !e.guarded && !e.countered)) return null;
      run.stage='pickup';
    }
    // Stop after one confirmed air slash. A buffered third Z knocks
    // Raven down. Meet the fall on the rise before he can land and act.
    if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded) return reset();
    if (self.state===slash && !self.grounded) return [toward,'DOWN'];
    if (self.state==='RSI_JUMP_UP' && !self.grounded && self.vy>1150 && foe.vy<0 &&
        height< -30 && height> -100 && gap>=160 && gap<=215 && !previous.includes('Z')) {
      reset();
      return ['Z'];
    }
    if (!['RSI_DASH_JUMP_LANDING','RSI_WALK','RSI_JUMP_UP'].includes(self.state)) return reset();
    return null;
  }
  return {keys,reset};
}
