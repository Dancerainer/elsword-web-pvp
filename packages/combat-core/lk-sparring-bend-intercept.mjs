import {retreatArc} from './sparring-armor-standoff.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const gap=(self,foe)=>Math.hypot(self.x-foe.x,self.z-foe.z);

// The rolling knight has time to turn back and dash jump from the
// far side of a bend. Stay on the connected slope on both approaches.
function departure(self,foe,map,frame,paid) {
  if (!paid?.paid || !paid.protected || paid.groundFire || !isStandupRolling(foe) ||
      foe.animationTime>.02 || !foe.grounded || !self.grounded || self.state!=='RSI_DASH_END' ||
      self.canNotJumpTime>0 || self.superArmor || foe.superArmor || Math.abs(self.vx)>180 ||
      !(self.mp<self.manaBreak?.minimumCharge) || !(foe.awakening?.remaining>0) ||
      gap(self,foe)<780 || gap(self,foe)>910 || Math.abs(self.y-foe.y)>100 ||
      Math.abs(self.z-foe.z)<175) return null;
  const dir=Math.sign(foe.x-self.x),roll=foe.state.endsWith('_BACK')?-foe.facing:foe.facing;
  if (roll!==dir || self.facing===dir) return null;
  const forward=retreatArc(map,self,dir,.25),back=retreatArc(map,self,-dir,.25);
  if (!forward || forward.reach<1180 || !back || back.reach<850 ||
      ![...forward.lines].some(l=>l.lineId===foe.lineId)) return null;
  const floor=[...forward.lines][0],lip=(dir>0?floor.end:floor.start)[0];
  if ((lip-self.x)*dir<555 || (lip-self.x)*dir>635 || Math.abs(floor.end[1]-floor.start[1])<40) return null;
  return {dir,lip,back:back.reach,x:self.x,z:self.z,lines:new Set([...forward.lines,...back.lines].map(l=>l.lineId)),
    map,start:frame,phase:'close'};
}

export function createLkBendIntercept(){
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,frame,previous,held,paid,events){
    if (foe.professionId!=='LK' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.state.startsWith('RSI_DAMAGE_') ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.inputLock>0 ||
        self.hitStop>0 || self.worldStop>0 || self.buffControls?.dashBlock || self.buffControls?.inputBlock)
      return reset();
    if (!run && !held.length && !previous.length) run=departure(self,foe,map,frame,paid);
    if (!run) return null;
    const {dir,lip,lines}=run,age=frame-run.start,toward=key(dir),away=key(-dir);
    if (run.map!==map || age>180 || run.last!=null && frame!==run.last+1 ||
        !lines.has(self.lineId??self.lastTouchLineId) || !lines.has(foe.lineId??foe.lastTouchLineId) ||
        (foe.x-self.x)*dir<0 || foe.manaBreak?.pendingDown) return reset();
    run.last=frame;
    run.back+=Math.hypot(self.x-run.x,self.z-run.z)*Math.sign((self.x-run.x)*dir);
    run.x=self.x;
    run.z=self.z;
    const distance=gap(self,foe);
    // Abort the rising slash when Iron Body comes out on wake.
    if (foe.superArmor || foe.skillId===21218) {
      if (run.phase==='land')return reset();
      if (run.phase==='brake') {
        // Let the landing slide finish. A dash feint near the end of a
        // bend could leave the floor, so jump vertically if LK stops.
        if (distance<470 || foe.skillId!=null) return reset();
        if (!self.grounded || self.state!=='RSI_WAIT' || !foe.grounded || Math.abs(foe.vx)>150)return null;
        reset();
        return self.canNotJumpTime<=0 && !previous.length && Math.abs(self.vx)<5 ? ['UP'] : null;
      }
      if ((run.back<600 || distance>1210) && self.downForce && previous.includes('DOWN')) {
        run.phase='brake';
        return [toward,'UP'];
      }
      run.phase='flee';
      if (self.downForce && previous.includes('DOWN'))return [away,'UP'];
      if (run.back<440 || distance>1390)return reset();
      if (self.grounded && self.state!=='RSI_DASH')return previous.includes(away)?[]:[away];
      if (self.grounded && !previous.includes('UP') && self.canNotJumpTime<=0)return [away,'UP'];
      if (!self.grounded && self.state==='RSI_DASH_JUMP' && self.vy>0 && self.vy<2250)return [away,'DOWN'];
      return [away];
    }
    if (foe.skillId!=null || run.phase==='flee')return reset();
    if (run.phase==='close') {
      if (!isStandupRolling(foe) || age>35 || (foe.x-self.x)*dir<415)return reset();
      if (age===1)return [];
      if (self.grounded && self.state==='RSI_DASH' && !previous.includes('UP'))return [toward,'UP'];
      if (self.downForce && previous.includes('DOWN'))return [toward,'UP'];
      if (self.state==='RSI_DASH_JUMP' && self.vy>0) {
        // Brake the last rebound into a regular air Z before the seam.
        if ((lip-self.x)*dir<=95 && self.vy<=2400 && distance<775) {
          run.phase='rise';
          return [away];
        }
        if (self.vy<2250) return [toward,'DOWN'];
      }
      return [toward];
    }
    if (run.phase==='rise') {
      if (!paid?.paid || age>60 || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      if (!foe.grounded && foe.state==='RSI_DASH_JUMP' && foe.vx*dir< -850 && !foe.invincible &&
          !(foe.forceInvincible>0) && foe.vy>850 && foe.vy<=2000 && self.y-foe.y<290 &&
          distance>=130 && distance<=305 && !previous.includes('Z') && self.canNotAttackTime<=0) {
        run.phase='swing';
        return ['Z'];
      }
      return [toward];
    }
    if (run.phase==='swing') {
      if (self.state!=='RSI_JUMP_COMBO_Z')return reset();
      if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.origin?.state===self.state && e.amount>0 && !e.guarded && !e.countered))return [];
      run.phase='land';
    }
    if (!foe.state.startsWith('RSI_DAMAGE_') || foe.invincible || distance>240) return reset();
    if (self.state==='RSI_JUMP_COMBO_Z')return self.grounded?['UP']:['DOWN'];
    if (['RSI_JUMP_LANDING','RSI_WAIT','RSI_WALK'].includes(self.state))return previous.includes('Z')?[]:['Z'];
    return reset();
  }
  return {keys,reset};
}
