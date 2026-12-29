import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const charging='ESI_A_SGM_DRASTIC_CHARGE_LOOP';
const finishing='ESI_A_SGM_DRASTIC_CHARGE_END';
const flat=(line,z)=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=6 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<25;

// On a narrow shelf a neutral jump clears Drastic Charge. Against a wall
// on a longer floor, dash across it and land on the next inside platform.
function route(self,foe,map,previous,held) {
  if(foe.state!==charging || !foe.superArmor || !foe.grounded || !self.grounded ||
     self.lineId==null || self.lineId!==foe.lineId || self.superArmor || self.invincible ||
     self.forceInvincible>0 || self.canNotJumpTime>0 || self.downForce ||
     !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || Math.abs(self.vx)>2 ||
     held.length || previous.length || Math.abs(self.y-foe.y)>10)return null;
  const dir=-foe.facing,gap=(foe.x-self.x)*dir;
  if(foe.vx*dir> -750 || gap<250 || gap>525)return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if(!flat(floor,self.z))return null;
  const room=(floor[dir>0?'end':'start'][0]-self.x)*dir;
  const back=(self.x-floor[dir>0?'start':'end'][0])*dir;
  if(self.professionId==='LK' && gap<=315 && room>=350 && back>=60 && back<140 &&
      surfaceBelow(map,self.x,self.y+380,self.z,25)===floor)return {dir,landing:floor};
  if(self.professionId!=='RF' || gap<420 || back>45 || room<850 || self.buffControls?.dashBlock)return null;
  const at=d=>surfaceBelow(map,self.x+d*dir,self.y+355,self.z,25);
  const deck=at(550);
  if(!flat(deck,self.z) || Math.abs(deck.start[1]-self.y-240)>10 ||
      at(300)!==floor || at(510)!==deck || at(740)!==deck)return null;
  return {dir,landing:deck,cross:true};
}

export function createChargeEscape() {
  let path;
  function reset(){path=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if(!map?.lines || foe?.professionId!=='GM' || foe.skillId!==28206 ||
       (foe.state!==charging && foe.state!==finishing) || self.skillId!=null ||
       self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
       self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.manaBreak?.active ||
       self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>24)return reset();
    if(!path) {
      const plan=route(self,foe,map,previous,held);
      if(!plan)return null;
      path={...plan,target:foe.id,start:frame,last:frame-1};
    }
    const {dir,cross}=path,age=frame-path.start,key=dir>0?'RIGHT':'LEFT';
    if(path.target!==foe.id || path.last+1!==frame || age>40 || foe.facing!==-dir ||
       !map.lines.includes(path.landing))return reset();
    path.last=frame;
    if(!cross) {
      if(!age)return ['UP'];
      return self.state==='RSI_JUMP_UP' && !self.grounded && (foe.x-self.x)*dir> -220 ? []:reset();
    }
    if(self.buffControls?.dashBlock)return reset();
    if(!age)return [key];
    if(age<=2 && self.grounded && ['RSI_WALK','RSI_WAIT','RSI_DASH','RSI_DASH_END'].includes(self.state))
      return age===1?[]:[key];
    if(age===3 && self.state==='RSI_DASH' && !self.canNotJumpTime)return [key,'UP'];
    return self.state==='RSI_DASH_JUMP' && !self.grounded?[key]:reset();
  }
  return {keys,reset};
}
