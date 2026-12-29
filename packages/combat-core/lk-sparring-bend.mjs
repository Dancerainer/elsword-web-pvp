import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const down=foe=>/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state);
const walking=self=>['RSI_WAIT','RSI_WALK'].includes(self.state);

// A large Z gap on a bend need not mean different lanes. Verify both
// directions of every link and reject drops, steep rises and forks.
function connected(map,from,to,sign) {
  let floor=map?.lines?.find(line=>line.lineId===from);
  for(let i=0;floor&&i<20;i++){
    if(!normalFloor(floor)||floor.end[0]<=floor.start[0]||
        Math.abs(floor.end[1]-floor.start[1])>.25*(floor.end[0]-floor.start[0]))return false;
    if(floor.lineId===to)return true;
    floor=joinedFloor(map,floor,sign);
  }
  return false;
}

export function createLkBendFeint(){
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,frame,previous,advantage){
    if(!advantage?.paid||advantage.groundFire||foe.professionId!=='LK'||foe.superArmor||
        self.skillId!=null||foe.skillId!=null||self.hitStop>0||self.worldStop>0||self.inputLock>0||
        self.buffControls?.inputBlock||self.downForce)return reset();
    const sign=Math.sign(foe.x-self.x),dx=Math.abs(foe.x-self.x),dz=Math.abs(foe.z-self.z);
    if(!plan){
      if(!advantage.protected||!self.grounded||self.state!=='RSI_WAIT'||previous.length||
          !foe.grounded||!foe.invincible||!down(foe)||foe.animationTime<.34||foe.animationTime>.55||
          self.superArmor||self.mp>=100||foe.mp<100||dx<145||dx>320||dz<75||dz>205||
          Math.abs(foe.y-self.y)>55||!connected(map,self.lineId,foe.lineId,sign))return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const rear=sign>0?floor.start[0]:floor.end[0];
      if((self.x-rear)*sign<420)return null;
      plan={x:self.x,sign,start:frame,last:frame-1};
    }
    if(plan.last+1!==frame||frame-plan.start>120||plan.sign!==sign)return reset();
    plan.last=frame;
    const forward=key(sign);
    if(plan.jumped){
      if(self.grounded||self.state!=='RSI_JUMP_UP'||self.facing!==sign||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP'].includes(foe.state))return reset();
      // Only slash a real incoming jump as the wakeup protection runs out.
      if(foe.state==='RSI_DASH_JUMP'&&!advantage.protected&&foe.vx*sign<0&&foe.vy>0&&
          dx<=190&&dz<=165&&self.y-foe.y<225&&self.y-foe.y>-60&&
          !(self.canNotAttackTime>0)&&!previous.includes('Z')){
        reset();
        return ['Z'];
      }
      return dx>135?[forward]:reset();
    }
    if(!self.grounded||!foe.grounded||!walking(self)||!advantage.protected||
        !connected(map,self.lineId,foe.lineId,sign))return reset();
    const offset=(plan.x-self.x)*sign;
    if(down(foe)||isStandupRolling(foe)){
      if(isStandupRolling(foe)&&(foe.state.endsWith('_FRONT')?foe.facing:-foe.facing)!==sign)return reset();
      if(!plan.returning&&down(foe)&&offset<320&&foe.animationTime<1.08)return [key(-sign)];
      plan.returning=true;
      if(offset>=0&&dx>350)return [forward];
      return [];
    }
    if(dx<400||dx>630||!['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(foe.state)||
         foe.facing!==-sign||foe.vx*sign>0)return reset();
    // The release between dash taps briefly returns the runner to WAIT.
    if(foe.state==='RSI_WAIT'&&!previous.includes(forward))return [];
    if(self.state==='RSI_WALK'&&self.facing===sign&&self.vx*sign>0&&
        !(self.canNotJumpTime>0)&&!previous.includes('UP')){
      plan.jumped=true;
      return [forward,'UP'];
    }
    return [forward];
  }
  return {keys,reset};
}
