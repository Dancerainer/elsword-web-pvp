import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isJumpPlatform,jumpPlatformRequest} from './map-mechanics.mjs';
import {springRoute} from './gm-sparring-spring-escape.mjs';

// A pursuing GM can drop through the upper floor before a standstill is safe.
// Run off the open lip only if a relative spring covers the entire gap.
export function createUnderpassExit() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,intended) {
    if (!map?.lines || foe.professionId!=='GM' || !foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || self.canNotJumpTime>0 && self.grounded ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>25)
      return reset();
    if (!run) {
      const sign=self.facing,gap=(self.x-foe.x)*sign,dy=foe.y-self.y;
      if (intended.length || previous.length || !self.grounded || !foe.grounded ||
          self.state!=='RSI_WAIT' || foe.state!=='RSI_DASH' || foe.vx*sign<620 ||
          gap<310 || gap>510 || dy<215 || dy>265) return null;
      const [front,back,open]=sign>0?['end','start','nextLine']:['start','end','beforeLine'];
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=8 &&
        Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const upper=map.lines.find(l=>l.lineId===foe.lineId);
      if (!flat(floor) || !flat(upper) || floor[open]!==-1 || upper[open]!==-1) return null;
      const lip=floor[front][0],room=(lip-self.x)*sign;
      if (room<75 || room>145 || Math.abs(upper[front][0]-lip)>8) return null;
      const deck=map.lines.find(l=>flat(l) && l.start[1]-foe.y>=215 && l.start[1]-foe.y<=265 &&
        (l[back][0]-lip)*sign<=-160 && (l[front][0]-lip)*sign>=1750);
      const path=deck && springRoute(map,upper,floor,deck,lip,sign,self);
      if (!path) return null;
      run={start:tick,map,sign,floor,upper,lip,pad:path.spring};
    }
    const {sign,lip,floor,upper,pad}=run,age=tick-run.start;
    if (map!==run.map || self.facing!==sign || age>28 || !map.lines.includes(pad)) return reset();
    const key=sign>0?'RIGHT':'LEFT';
    if (age<=3) {
      if (!self.grounded || self.lineId!==floor.lineId || !foe.grounded || foe.lineId!==upper.lineId ||
          foe.vx*sign<500 || age===3 && self.state!=='RSI_DASH') return reset();
      return age===1?[]:age===3?[key,'UP']:[key];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vx*sign<=0 || (self.x-lip)*sign>375 || self.vy< -680) return reset();
    return [key];
  }
  return {keys,reset};
}

// After a rising slash, the fighter can land on a deck that the victim
// already fell through. Meet the rebound instead of swinging above it.
export function createRavenSpringPickup() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,foe,map,tick,previous,intended) {
    if (!plan && self.state!=='RSI_JUMP_LANDING') return null;
    if (!self.grounded || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.inputLock || self.hitStop ||
        self.worldStop || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.attackBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || Math.abs(foe.z-self.z)>25) return reset();
    const height=self.y-foe.y;
    if (!plan) {
      const side=self.facing,gap=(foe.x-self.x)*side;
      if (!intended.includes('Z') || foe.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
          gap<30 || gap>160 || height<430 || height>820 || foe.vy> -1350 ||
          Math.abs(foe.vx)>100 || previous.length) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const pad=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
      if (!normalFloor(deck) || !pad || !isJumpPlatform(pad)) return null;
      const flat=l=>Math.abs(l.start[1]-l.end[1])<8 &&
        Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
      if (!flat(deck) || !flat(pad) || foe.y-pad.start[1]<245 || foe.y-pad.start[1]>620 ||
          Math.min(foe.x-pad.start[0],pad.end[0]-foe.x)<160 ||
          surfaceBelow(map,foe.x,foe.y+5,foe.z,25) ||
          ![-300,350].every(d=>surfaceBelow(map,self.x+d*side,self.y+15,self.z,25)===deck)) return null;
      const standing={hp:foe.hp,grounded:true,facing:foe.facing,state:'RSI_WAIT'};
      const kick=jumpPlatformRequest(standing,pad);
      if (!kick || kick.absolute || standing.facing!==-side || kick.x<1250 || kick.x>1750 ||
          kick.y<3550 || kick.y>4100 || self.y-pad.start[1]>1150) return null;
      plan={side,start:self.x,from:tick,target:foe.id,deck:deck.lineId,pad:pad.lineId,map};
    }
    const {side,start,from,target,deck,pad}=plan;
    const age=tick-from,forward=side>0?'RIGHT':'LEFT',back=side>0?'LEFT':'RIGHT';
    if (age>32 || map!==plan.map || self.lineId!==deck || foe.id!==target ||
        !['RSI_JUMP_LANDING','RSI_WAIT','RSI_WALK'].includes(self.state) ||
        foe.lastTouchLineId!==pad || Math.abs(foe.x-self.x)>290 ||
        !['RSI_DAMAGE_AIR_SMALL','RSI_JUMP_UP'].includes(foe.state) &&
        !(foe.state==='RSI_JUMP_LANDING' && foe.lineId===pad && foe.pendingPlatformJump?.lineId===pad)) return reset();
    if (foe.vy>0 && foe.state==='RSI_JUMP_UP') {
      if (height<=560) {
        reset();
        return height>=370 && self.canNotJumpTime<=0 && !previous.includes('UP')?['UP']:null;
      }
      plan.turned=true;
    }
    if ((self.x-foe.x)*side>=5) plan.turned=true;
    if (!plan.turned) return [forward];
    if ((self.x-start)*side> -2) return [back];
    return [];
  }
  return {keys,reset};
}
