import {springRoute} from './gm-sparring-spring-escape.mjs';
import {shadowStepReturnAvailable} from './skill-availability.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

// A lower shelf under a wall can leave no running exit. Check the
// spring under the rear lip and both staggered steps above it before
// paying for Shadow Step. A plain pass would finish against the wall.
function springStairs(self,map,side) {
  const [near,far,wall,exit]=side>0 ? ['start','end','beforeLine','nextLine'] :
    ['end','start','nextLine','beforeLine'];
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
    Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
  const lower=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(lower) || lower[exit]!==-1) return null;
  const lip=lower[far][0],room=(lip-self.x)*side;
  if (room<240 || room>395) return null;
  const above=(y,level)=>map.lines.find(l=>flat(l) && Math.abs(l.start[1]-y)<20 && level(l));
  const upper=above(self.y+240,l=>Math.abs(l[far][0]-lip)<10 && Math.abs(l[near][0]-lower[near][0])<10);
  const deck=above(self.y+480,l=>(lip-l[near][0])*side>=100 && (l[far][0]-lip)*side>=1750);
  if (!upper || upper[wall]!==-2 || !deck || !springRoute(map,upper,lower,deck,lip,side,self)) return null;
  const first=above(self.y+720,l=>Math.abs(l[near][0]-lip)<90 && (l[far][0]-lip)*side>=240);
  const next=first && above(self.y+960,l=>Math.abs(l[near][0]-first[far][0])<8 &&
    (l[far][0]-l[near][0])*side>=260);
  return next && {side,line:first.lineId,mid:(next.start[0]+next.end[0])/2};
}

export function createRavenSpringCounter() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous,step) {
    if (foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.hitStop || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.state.startsWith('RSI_DAMAGE_')) return reset();
    // The spring briefly owns movement while it imparts velocity.
    // Keep the landing plan through that lock without sending keys.
    if (self.inputLock) {
      if (route && !route.jump && tick-route.start>4 && tick-route.start<160 &&
          (self.state==='RSI_JUMP_DOWN' || self.state==='RSI_JUMP_UP')) return null;
      return reset();
    }
    if (!route) {
      if (self.state!=='RSI_COMBO_ZZX' || !self.grounded || self.superArmor || self.invincible ||
          self.skillId!=null || !foe.grounded || !foe.superArmor ||
          foe.state!=='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE' || foe.animationTime>=.05 ||
          self.lineId==null || self.lineId!==foe.lineId || (foe.x-self.x)*self.facing<=0 ||
          Math.hypot(foe.x-self.x,foe.z-self.z)>140) return null;
      const stairs=springStairs(self,map,-self.facing);
      const key=stairs && step();
      if (!key || previous.includes(key)) return null;
      route={...stairs,key,start:tick,target:foe.id};
      return [key];
    }
    const {side,line,mid,key,start,target}=route;
    const age=tick-start;
    if (foe.id!==target || age>205) return reset();
    if (age===3) {
      if (!self.sourceShadowStep?.enhanced || previous.includes(key) ||
          !shadowStepReturnAvailable(self,key)) return reset();
      return [key];
    }
    if (age<4) return null;
    if (!route.jump) {
      if (!self.grounded || self.lineId!==line || self.state!=='RSI_JUMP_LANDING') return null;
      if (!foe.superArmor || self.y-foe.y<145 || self.canNotJumpTime>0 ||
          (foe.x-self.x)*side>0 || Math.abs(foe.z-self.z)>35) return reset();
      route.jump=tick;
    }
    const n=tick-route.jump,travel=side>0?'RIGHT':'LEFT';
    if (n>28 || !foe.superArmor || (self.x-mid)*side>=-70 ||
        self.grounded && self.lineId!==line || self.skillId!=null) return reset();
    if (n===1) return [];
    if (n===3 && self.state==='RSI_DASH' && !previous.includes('UP')) return [travel,'UP'];
    return [travel];
  }
  return {keys,reset};
}
