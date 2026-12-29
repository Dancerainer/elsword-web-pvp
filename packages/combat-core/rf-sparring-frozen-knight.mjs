import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';
import {isJumpPlatform} from './map-mechanics.mjs';

// A falling knight can be beside an upper platform while her last
// ground contact is still the deck below. Read the floor under her feet.
export function createFrozenKnightDrop() {
  let cut;
  function reset(){cut=null;return null;}
  function keys(self,foe,map,tick,previous) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.grounded || self.skillId!=null ||
        self.inputLock || self.worldStop || self.hitStop || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.professionId!=='GM' || foe.skillId!=null ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || hasEndurance(foe) ||
        foe.sourceElesisBreakCharge>=2000 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || Math.abs(self.z-foe.z)>25 || !(self.awakening?.remaining>0))
      return reset();
    if (cut) {
      if (foe.id!==cut.target || tick-cut.tick>15 || self.state!=='RSI_JUMP_COMBO_Z' ||
          self.facing!==cut.dir || self.lastTouchLineId!==cut.floor) return reset();
      if (cut.drop) return foe.worldStop>0 || foe.state==='RSI_DAMAGE_AIR_SMALL'?[]:reset();
      return ['DOWN'];
    }
    const stop=foe.sourceStopQueues?.world?.at(-1);
    if (stop?.sourceId!==self.id || !(Math.min(stop.remaining,foe.worldStop)>=22/60) ||
        foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.vy>=0 || foe.facing!==self.facing ||
        foe.vx*self.facing<=0 || self.canNotAttackTime>0) return null;
    const gap=(foe.x-self.x)*self.facing, height=foe.y-self.y;
    const deck=map.lines.find(l=>l.lineId===self.lastTouchLineId);
    if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8) return null;
    const floor=surfaceBelow(map,foe.x,foe.y+10,foe.z,25);
    // Falling straight through an upper shelf can put the jab in reach
    // without starting a dash. A dash slash here carries RF off the pad.
    if (self.state==='RSI_JUMP_DOWN' && self.vx===0 && self.vy===0 &&
        previous.length===1 && previous[0]==='DOWN' && !floor &&
        gap>=125 && gap<=175 && height>=-275 && height<=-225) {
      const upper=map.lines.find(l=>l.lineId===self.lineId);
      const pad=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
      const edge=self.facing>0?'end':'start';
      const over=(foe.x-deck[edge][0])*self.facing;
      if (normalFloor(upper) && pad && isJumpPlatform(pad) && over>=0 && over<=55 &&
          Math.abs(upper[edge][0]-deck[edge][0])<=10 && Math.abs(upper.start[1]-self.y-45)<12 &&
          self.y-deck.start[1]>=170 && self.y-deck.start[1]<=215 &&
          Math.abs(foe.y-deck.start[1])<=75 && Math.abs(foe.z-pad.start[2])<=20 &&
          foe.x>=pad.start[0] && foe.x<=pad.end[0] &&
          foe.y-pad.start[1]>350 && foe.y-pad.start[1]<650) {
        cut={tick,target:foe.id,dir:self.facing,floor:deck.lineId,drop:true};
        return ['DOWN','Z'];
      }
    }
    if (previous.length) return null;
    if (self.state==='RSI_JUMP_UP' && self.vy>900 && gap>=45 && gap<=105 &&
        height>=10 && height<=70 && floor===deck && foe.lastTouchLineId===deck.lineId &&
        foe.y-deck.start[1]>=115 && foe.y-deck.start[1]<=185 &&
        surfaceBelow(map,foe.x+self.facing*125,foe.y,foe.z,25)===deck) {
      cut={tick,target:foe.id,dir:self.facing,floor:deck.lineId};
      return ['Z'];
    }
    // The ledge ends over a jump pad. Check both the current drop and
    // the landing past the target, leaving enough MP for a break.
    const pad=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
    if (self.state==='RSI_DASH_JUMP' && self.vy<0 && self.vx*self.facing>950 &&
        gap>=65 && gap<=100 && height>=-260 && height<=-190 &&
        self.mp>=self.manaBreak.minimumCharge+9 && !floor && pad && isJumpPlatform(pad) &&
        Math.abs(pad.start[1]-pad.end[1])<8 && Math.abs(pad.start[2]-foe.z)<20 &&
        Math.abs(pad.end[2]-foe.z)<20 && foe.y-pad.start[1]>=370 && foe.y-pad.start[1]<=620 &&
        [foe.x,foe.x+self.facing*300].every(x=>x>pad.start[0] && x<pad.end[0] &&
          !surfaceBelow(map,x,foe.y,foe.z,25)))
      return ['DOWN','X'];
    return null;
  }
  return {keys,reset};
}
