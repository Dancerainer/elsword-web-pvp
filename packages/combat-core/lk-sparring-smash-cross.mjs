import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {IMPACT_SMASH} from './sparring-break-standup.mjs';

const ROLL=21217;
const direction=d=>d>0?'RIGHT':'LEFT';
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.abs(line.start[2]-line.end[2])<=15;
const edge=(l,d)=>l[d>0?'end':'start'][0];

// A standing back hit on a downhill join is already stable. A second
// aerial Z adds lift to LK and can pass over the defender's head.
function landAfterSlash(self,foe,map,wanted){
  if(self.state!=='RSI_DASH_JUMP_COMBO_Z' || self.grounded || !wanted.includes('Z') ||
      foe.state!=='RSI_DAMAGE_SMALL_BACK' || !foe.grounded || foe.facing!==self.facing ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.skillId!=null ||
      self.hitStop || foe.hitStop || foe.manaBreak?.active || foe.knockdown?.activated ||
      self.vy> -300 || self.vy< -1200 || self.vx*self.facing<0)return false;
  const d=self.facing,gap=(foe.x-self.x)*d,drop=self.y-foe.y;
  if(gap<40 || gap>135 || drop<10 || drop>150)return false;
  let floor=surfaceBelow(map,self.x,self.y,self.z,20);
  if(!normalFloor(floor) || (floor.start[1]-floor.end[1])*d<10)return false;
  for(let i=0;i<4;i++){
    if(!floor || Math.abs(floor.start[2]-floor.end[2])>20 ||
        Math.abs(floor.start[1]-floor.end[1])>Math.abs(floor.start[0]-floor.end[0])*.4)return false;
    if(floor.lineId===foe.lineId)return true;
    floor=joinedFloor(map,floor,d);
  }
  return false;
}

// The animation is visible before the armor flag. An orb spent on this
// startup holds the armored sword in front of LK until the stop ends.
export function createLkSmashCross(){
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,frame,previous,wanted,cast){
    if(!map?.lines || foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || foe.worldStop || self.manaBreak?.pendingDown || self.manaBreak?.active ||
        self.knockdown?.activated || self.state.startsWith('RSI_DAMAGE_') ||
        self.buffControls?.inputBlock || Math.abs(self.z-foe.z)>25)return reset();
    if(!route){
      if(landAfterSlash(self,foe,map,wanted))return [];
      if(foe.skillId!==IMPACT_SMASH || !foe.grounded || foe.animationTime>.075 ||
          self.skillId!=null || !self.grounded || self.lineId==null || self.inputLock ||
          self.hitStop || foe.hitStop || foe.facing===self.facing ||
          !(self.awakening?.orbs>0) || self.awakening.remaining>0)return null;
      const d=self.facing,forward=direction(d),gap=(foe.x-self.x)*d,h=foe.y-self.y;
      if(!(previous.includes(forward) || wanted.includes(forward)) || gap<135 || gap>390 || Math.abs(h)>95)return null;
      const ramp=map.lines.find(l=>l.lineId===self.lineId);
      if(!normalFloor(ramp) || Math.abs(ramp.start[2]-ramp.end[2])>15)return null;
      const grade=(ramp.end[1]-ramp.start[1])/(ramp.end[0]-ramp.start[0])*d;
      if(Math.abs(grade)<.15 || Math.abs(grade)>.4)return null;
      const next=joinedFloor(map,ramp,d);
      if(!flat(next) || (edge(next,d)-self.x)*d<480)return null;
      const start={id:foe.id,serial:foe.stateSerial,d,start:frame,last:frame,ramp:ramp.lineId,deck:next.lineId};
      if(self.state==='RSI_JUMP_LANDING' && grade>0 && foe.lineId===self.lineId &&
          gap<=205 && h>0 && wanted.includes('AWAKEN') && !self.superArmor){
        const low=joinedFloor(map,ramp,-d);
        if(!flat(low) || (self.x-edge(low,-d))*d<470)return null;
        const roll=cast(self,'roll',self.mp>=100?100:0,15);
        if(!roll)return null;
        route={...start,roll:true,low:low.lineId};
        return [forward,...roll];
      }
      // An uphill approach needs the first visible frame to clear the
      // blade. Going downhill we have time to see the charge closing.
      const uphill=grade>0;
      if(self.state!=='RSI_DASH' || foe.lineId!==next.lineId || self.vx*d<650 ||
          self.canNotJumpTime || self.buffControls?.jumpBlock || previous.includes('UP') ||
          (uphill ? !self.superArmor || foe.animationTime>.01 || gap<310 || h<30 :
           !wanted.includes('AWAKEN') || gap<245 || h> -30))return null;
      route={...start,uphill};
      return [forward,'UP'];
    }
    const r=route,age=frame-r.start,forward=direction(r.d),back=direction(-r.d);
    if(frame!==r.last+1 || r.id!==foe.id || age>100 || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || foe.state.startsWith('RSI_DAMAGE_'))return reset();
    r.last=frame;
    const same=foe.skillId===IMPACT_SMASH && foe.stateSerial===r.serial;
    const crossed=(self.x-foe.x)*r.d;
    if(r.roll){
      if(!self.grounded || self.skillId!=null && self.skillId!==ROLL ||
          self.lineId!==r.deck && self.lineId!==r.ramp || age>8 && crossed<=0)return reset();
      if(self.hitStop || foe.hitStop)return null;
      if(same){
        if(foe.facing!==-r.d || ![r.ramp,r.low].includes(foe.lineId))return reset();
        if(crossed>=630)r.reversed=true;
        return r.reversed?[back]:[forward];
      }
      if(foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.skillId!=null ||
          (!foe.grounded && foe.facing!==r.d) || crossed<245 || crossed>800 || !self.awakening?.orbs ||
          self.awakening.remaining>0 || self.inputLock || self.skillId!=null)return reset();
      if(foe.grounded)return age<76 && foe.lineId===r.low?[back]:reset();
      if(foe.state!=='RSI_JUMP_UP' || ![r.low,r.ramp].includes(foe.lastTouchLineId) || foe.vx*r.d<300 ||
          foe.vy<=0 || foe.y-self.y>260)return reset();
      // Follow the approach until the rise can actually be intercepted.
      if(crossed>320 || foe.y-self.y<145)return [back];
      const orb=ordinaryAwakeningKeys(self,previous);
      reset();
      return orb;
    }
    if(!same || foe.facing!==-r.d || self.hitStop || foe.hitStop || self.skillId!=null ||
        ![r.deck,r.ramp].includes(foe.lineId))return reset();
    if(!self.grounded){
      if(r.landed || !['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state))return reset();
      if(!r.turned && crossed<(r.uphill?75:300))return age<19?[forward]:reset();
      r.turned=true;
      return [back,'DOWN'];
    }
    if(!r.turned || ![r.deck,r.ramp].includes(self.lineId) || crossed<=0)return reset();
    r.landed??=frame;
    if(frame===r.landed+1)return [];
    if(r.uphill ? crossed<200 && self.state==='RSI_DASH' : crossed<85 && foe.animationTime>1.68)return reset();
    return [back];
  }
  return {keys,reset};
}
