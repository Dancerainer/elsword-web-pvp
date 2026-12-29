import {retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const down='RSI_DAMAGE_AIR_DOWN_LANDING';
const jumping='RSI_DASH_JUMP';

// A launch can end two levels above the floor where RF will land.
// Once the upper landing is invulnerable, pass underneath and use
// the slope as a second takeoff instead of turning into the wall.
function crossing(self,foe,map) {
  const sign=self.facing,gap=(foe.x-self.x)*sign;
  if (foe.state!==down || !foe.grounded || !foe.invincible || self.state!==jumping ||
      self.grounded || self.vx*sign<350 || self.vy< -550 || self.vy>550 ||
      gap<210 || gap>410 || foe.y-self.y<75 || foe.y-self.y>175 ||
      !(self.mp<self.manaBreak?.minimumCharge && foe.mp>=2*foe.manaBreak?.minimumCharge)) return null;
  const top=map.lines.find(l=>l.lineId===foe.lineId);
  if(!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>10) return null;
  const foot=surfaceBelow(map,foe.x,self.y,self.z,25);
  if(!normalFloor(foot) || Math.abs(foot.start[1]-foot.end[1])>5 ||
      Math.abs(foe.y-foot.start[1]-480)>20 ||
      surfaceBelow(map,foe.x+100*sign,self.y,self.z,25)!==foot) return null;
  const lane=retreatArc(map,{lineId:foot.lineId,x:foe.x,z:self.z},sign);
  if(!lane || lane.reach<1850) return null;
  const [,slope,crest]=lane.lines;
  const exit=line=>sign>0?line.end:line.start;
  if(!crest || exit(slope)[1]-exit(foot)[1]<120 || exit(slope)[1]-exit(foot)[1]>200 ||
      Math.abs(crest.start[1]-crest.end[1])>5 ||
      (exit(slope)[0]-foe.x)*sign<550 || (exit(slope)[0]-foe.x)*sign>800) return null;
  return {sign,foot,slope,crest,lines:lane.lines,jumps:0};
}

export function createRfShelfPass() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if(foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.superArmor || self.invincible || self.forceInvincible>0 ||
        Math.abs(self.z-foe.z)>35 || held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if(!run){
      const path=crossing(self,foe,map);
      if(!path)return null;
      run={...path,map,start:tick,last:tick-1};
    }
    const r=run,k=r.sign>0?'RIGHT':'LEFT',lead=(self.x-foe.x)*r.sign;
    if(r.last+1!==tick || tick-r.start>135 || r.map!==map || self.facing!==r.sign ||
        self.vx*r.sign<=0 || foe.skillId!=null || foe.superArmor ||
        (lead<650 && (!foe.invincible || foe.state!==down && !/^RSI_DAMAGE_STANDUP_(FRONT|BACK)$/.test(foe.state))) ||
        (!foe.invincible && foe.facing!==r.sign)) return reset();
    r.last=tick;
    if(!self.grounded){
      if(self.state!==jumping)return reset();
      // A fast pursuer can reach the next landing. Give the air catch
      // controller the turn two ticks before reaching the ground.
      if(r.jumps===2 && lead<1050 && foe.vx*r.sign>1000 && foe.vy<0 && self.vy<0){
        const ground=surfaceBelow(map,self.x,self.y,self.z,25);
        if(r.lines.has(ground) && surfaceBelow(map,self.x,self.y+self.vy*2/60,self.z,25)!==ground)
          return reset();
      }
      return [k];
    }
    const lane=retreatArc(map,self,r.sign);
    if(!lane || !r.lines.has([...lane.lines][0]) || lane.reach<=420 ||
        self.state!=='RSI_DASH' || self.canNotJumpTime>0 || previous.includes('UP')) return reset();
    if(r.jumps===0){
      if(self.lineId!==r.foot.lineId)return reset();
      r.jumps++;
      return [k,'UP'];
    }
    if(r.jumps===1){
      if(self.lineId!==r.slope.lineId && self.lineId!==r.crest.lineId)return reset();
      const edge=r.sign>0?r.slope.end:r.slope.start;
      if((edge[0]-self.x)*r.sign>16)return [k];
      r.jumps++;
      return [k,'UP'];
    }
    return [k];
  }
  return {keys,reset};
}
