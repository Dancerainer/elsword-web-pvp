import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const second='ESSI_KNIGHT_DASH_JUMP_COMBO_X2';
const landing='ESSI_DASH_JUMP_COMBO_X2_LANDING';
const floating='RSI_DAMAGE_AIR_SMALL';

// The second cut can launch a runner far above the landing jab. With a
// continuous floor under both fighters, keep the jab out of the buffer
// and catch the fall with another dash jump instead.
export function createRisingChase() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,frame,previous,events) {
    if(self.professionId!=='LK' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
       self.skillId!=null || foe.skillId!=null || self.inputLock>0 || self.worldStop>0 ||
       self.buffControls?.attackBlock || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
       foe.worldStop>0 || foe.invincible || foe.superArmor || foe.knockdown?.activated ||
       foe.manaBreak?.pendingDown || foe.manaBreak?.active || Math.abs(self.z-foe.z)>20)return reset();
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
    if(!plan){
      if(self.state!==second || foe.state!==floating || self.animationTime>.1 ||
         gap<90 || gap>165 || rise<10 || rise>75 || foe.vy<1150 || foe.vx*dir<500 ||
         self.grounded || self.downForce || previous.includes('Z') || self.buffControls?.dashBlock)return null;
      const floor=surfaceBelow(map,self.x,self.y,self.z,25);
      if(!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>6 ||
          self.y-floor.start[1]<225 || self.y-floor.start[1]>300 ||
          surfaceBelow(map,foe.x,foe.y,self.z,25)!==floor)return null;
      const slope=joinedFloor(map,floor,dir);
      if(!slope || Math.abs(slope.end[2]-self.z)>25 || Math.abs(slope.start[2]-self.z)>25 ||
         Math.abs(slope.end[1]-slope.start[1])>180 ||
         surfaceBelow(map,self.x+dir*480,self.y,self.z,25)!==slope)return null;
      plan={target:foe.id,dir,floor,slope,start:frame,last:frame-1};
    }
    if(plan.last+1!==frame || frame-plan.start>85 || plan.dir!==dir ||
       plan.target!==foe.id || gap<0 || gap>420)return reset();
    plan.last=frame;
    const hit=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.amount>0 && !e.guarded && !e.countered && e.origin?.state);
    if(hit?.origin.state===second)plan.launched=true;
    if(hit?.origin.state==='RSI_DASH_JUMP_COMBO_Z')plan.caught=true;
    if(!plan.caught && foe.state!==floating)return reset();
    if(self.state===second)return [];
    if(!plan.launched)return reset();
    if(self.state===landing) {
      if(self.lineId!==plan.floor.lineId || self.buffControls?.dashBlock)return reset();
      plan.land??=frame;
      const age=frame-plan.land;
      return age<3 || age===4?[]:[forward];
    }
    if(!plan.jumped && self.state==='RSI_WAIT' && plan.land!=null && gap>=235 && gap<=365 &&
       rise>=330 && rise<=465 && foe.vy< -800 && !self.buffControls?.dashBlock) {
      plan.jumped=true;
      return [forward,'UP'];
    }
    if(!plan.jumped)return reset();
    if(!self.grounded) {
      if(self.state==='RSI_DASH' || self.state==='RSI_DASH_JUMP'){
        if(rise>43 && self.vy>0)return [forward];
        return gap<205 && rise>=-55?['DOWN','Z']:reset();
      }
      return self.state==='RSI_DASH_JUMP_COMBO_Z'?['DOWN']:reset();
    }
    if(!plan.caught || self.lineId!==plan.slope.lineId || gap>185 ||
        !foe.state.startsWith('RSI_DAMAGE_') || self.canNotAttackTime>0 ||
        !['RSI_DASH_JUMP_COMBO_Z','RSI_DASH_JUMP_LANDING','RSI_WAIT','RSI_COMBO_Z'].includes(self.state))
      return reset();
    return previous.includes('Z')?[]:['Z'];
  }
  return {keys,reset};
}
