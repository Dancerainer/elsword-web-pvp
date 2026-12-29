import {normalFloor} from './sparring-lane-navigation.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const close=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])<5;
const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8;

// Two descents can lead to a step at the far bend. Require a connected
// approach, then a higher deck running back over the pursuer.
function highTurn(self,foe,map){
  const dir=self.facing,near=dir>0?'start':'end',far=dir>0?'end':'start';
  const lane=retreatArc(map,self,dir,.45),behind=retreatArc(map,self,-dir);
  if(!lane || lane.reach<2150 || !behind || ![...behind.lines].some(l=>l.lineId===foe.lineId))return null;
  let distance=0,drops=0;
  for(const floor of lane.lines){
    const a=floor[near],b=floor[far];
    if(b[1]<a[1]-75)drops++;
    if(drops>=2 && distance>=1650 && distance<=2100 && self.y-a[1]>=175 &&
        b[1]-a[1]>75 && b[1]-a[1]<145 && Math.abs(b[2]-a[2])>=140){
      const step=map.lines.find(l=>flat(l)&&close(l[near],a)&&close(l[far],b)&&
        l[far][1]-b[1]>=205&&l[near][1]-a[1]<=350);
      const deck=step && map.lines.find(l=>flat(l)&&close(l[far],a)&&
        l[far][1]-step[near][1]>=205&&l[far][1]-step[near][1]<=265);
      if(!deck || Math.hypot(b[0]-a[0],b[2]-a[2])<330)return null;
      const back=retreatArc(map,{x:a[0],z:a[2],lineId:deck.lineId},-dir);
      if(back?.reach>=1400)return {dir,step,deck,lower:lane.lines,upper:back.lines};
    }
    distance+=floor.lineId===self.lineId?Math.hypot(b[0]-self.x,b[2]-self.z):Math.hypot(b[0]-a[0],b[2]-a[2]);
  }
  return null;
}

export function createRfRollingExit(){
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,motion){
    if(!map?.lines || self.hp<=0 || foe.hp<=0 || self.superArmor || self.invincible ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.pendingDown || self.manaBreak?.active ||
        self.skillId!=null || !foe.superArmor || motion.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k)))return reset();
    if(!run){
      if(!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || motion.length || previous.length ||
          foe.professionId!=='LK' || !foe.grounded || foe.state!=='ESSI_SI_A_ES_ROLLING_END' ||
          foe.facing===self.facing || Math.abs(self.y-foe.y)>=90 || Math.abs(self.z-foe.z)>=25)return null;
      const gap=(self.x-foe.x)*self.facing;
      if(gap<170 || gap>370)return null;
      const path=highTurn(self,foe,map);
      if(!path)return null;
      run={...path,map,start:tick,last:tick-1};
    }
    const r=run,age=tick-r.start;
    if(r.last+1!==tick || map!==r.map || age>720 || self.state.startsWith('RSI_DAMAGE_'))return reset();
    r.last=tick;
    if(!r.crest){
      if(age>115 || self.facing!==r.dir)return reset();
      if(!self.grounded)return self.state==='RSI_DASH_JUMP' && self.vx*r.dir>0?[key(r.dir)]:reset();
      if(self.lineId!==r.step.lineId){
        if(![...r.lower].some(l=>l.lineId===self.lineId))return reset();
        if(self.state==='RSI_DASH' && !(self.canNotJumpTime>0))return [key(r.dir),'UP'];
        return age<3?(age===1?[]:[key(r.dir)]):reset();
      }
      // Leave the reversal off the first step to the normal navigator.
      r.crest=true;
    }
    // Clear the top of the stairs before the armored chaser reaches
    // the first step. Carry speed along reciprocal upper segments.
    if(!r.exit){
      if(age>180)return reset();
      if(!self.grounded || self.lineId!==r.deck.lineId || self.y-foe.y<200 ||
          Math.abs(self.x-foe.x)>300 || !(self.state==='RSI_WAIT' ||
          self.state==='RSI_DASH_JUMP_LANDING' && motion.length))return null;
      r.exit=tick;
    }
    if(self.grounded && ![...r.upper].some(l=>l.lineId===self.lineId))return reset();
    const away=key(-r.dir);
    if(!r.clear){
      if((foe.x-self.x)*r.dir>=1200)r.clear=true;
      else {
        if(tick-r.exit>140 || self.y-foe.y<130)return reset();
        if(self.grounded && self.state==='RSI_DASH' && !(self.canNotJumpTime>0) &&
            !previous.includes('UP') && retreatArc(map,self,-r.dir)?.reach>=750)return [away,'UP'];
        return tick===r.exit+1?[]:[away];
      }
    }
    if(!r.moving){
      if(!self.grounded || self.state!=='RSI_WAIT' || motion.length || previous.length ||
          self.y-foe.y<540 || Math.abs(self.x-foe.x)>=145)return null;
      r.moving=tick;
      r.next=r.dir;
    }
    // As soon as the chase passes under us, take the open side. Leave
    // room to brake on each bend and hand back control after one return.
    if(!self.grounded)return self.state==='RSI_DASH_JUMP'?[key(r.next)]:reset();
    const room=retreatArc(map,self,r.next)?.reach;
    if(!(room>=0))return reset();
    const ahead=(self.x-foe.x)*r.next;
    if(room<800 || ahead>1300 && foe.grounded && self.y-foe.y>300){
      if(r.next!==r.dir)return reset();
      r.next=-r.next;
      r.moving=tick;
      return [];
    }
    if(tick===r.moving+1)return [];
    const forward=key(r.next);
    if(room>=1400 && self.state==='RSI_DASH' && self.facing===r.next &&
        !(self.canNotJumpTime>0) && !previous.includes('UP'))return [forward,'UP'];
    return [forward];
  }
  return {keys,reset};
}

// A descending dash Z can run into an armored Roll. Cancel the fast
// fall with UP, then brake if LK keeps charging. Landing first keeps
// Drill available to answer a jump instead.
export function feintRavenDashZ(self,foe,map,previous,keys,skillAvailability) {
  const away=self.facing>0?'LEFT':'RIGHT';
  // Stop the late air Z too if LK keeps dashing into the landing.
  const braking=self.state==='RSI_JUMP_DOWN' && previous.includes(away);
  if ((!braking && self.state!=='RSI_DASH_JUMP') || !self.downForce || self.vy>=0 || self.canNotJumpTime>0 ||
      keys.length!==1 || keys[0]!=='Z' || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
      self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.skillBlock ||
      self.mp>=self.manaBreak.minimumCharge || self.invincible || self.superArmor ||
      !foe.grounded || foe.professionId!=='LK' || foe.state!=='RSI_DASH' ||
      foe.facing!==-self.facing || foe.vx*self.facing> -550 || foe.hp<=0 ||
      foe.hitStop>0 || foe.worldStop>0 || foe.inputLock>0 || foe.buffControls?.skillBlock ||
      !(foe.awakening?.remaining>0) || foe.mp<foe.mpMax*.6 || foe.cooldowns?.[21217]>0 ||
      !foe.loadout?.some(slot=>slot?.skillId===21217) || self.lastTouchLineId!==foe.lineId ||
      Math.abs(self.z-foe.z)>35) return null;
  const gap=(foe.x-self.x)*self.facing,height=self.y-foe.y;
  if (gap<235 || gap>370 || height<70 || height>180) return null;
  const floor=map?.lines?.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return null;
  // Drill is a landing option, so it can be funded but unusable in air.
  const slot=self.loadout.findIndex(entry=>entry?.skillId===24203);
  const drill=slot<0 ? null : skillAvailability(slot);
  if (!drill || drill.mode!=='cast' || drill.mpCost>self.mp || drill.cooldownRemaining>0 ||
      (!drill.available && drill.reason!=='state-or-ground-condition')) return null;
  if (previous.includes('DOWN')) return ['UP'];
  if (previous.includes('UP') || braking) return [away];
  return null;
}
