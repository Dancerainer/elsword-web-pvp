import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

function level(line,z) {
  return normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=6 &&
    Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<25;
}

// A spring can carry the opponent through several floors in one jump.
// Allow four simulation ticks for the stop to take effect. A target just
// under the lip will fall through it after a jab, stranding LK above.
function springCatch(self,foe,map,previous,held,gap,forward) {
  if(self.professionId!=='LK' || !self.grounded || self.hitStop>0 || self.canNotAttackTime>0 ||
      !(self.awakening?.orbs>0) || self.awakening.remaining>0 || self.buffControls?.jumpBlock ||
      foe.state!=='RSI_JUMP_UP' || foe.vy<2750 || foe.downForce || foe.vx*self.facing>=0 || foe.hitStop>0 ||
      foe.worldStop>0 || foe.core?.canParry || foe.wayOfSword?.state===-2 ||
      held.includes('X') || held.includes('Z'))return null;
  const x=foe.x+foe.vx*4/60, reach=(x-self.x)*self.facing;
  if(gap>305 || reach<100 || reach>200)return null;
  const upper=surfaceBelow(map,x,self.y+265,self.z,25);
  if(!level(upper,self.z) || Math.abs(upper.start[1]-self.y-240)>5 ||
      ![self.x,x+self.facing*95].every(px=>surfaceBelow(map,px,self.y+265,self.z,25)===upper))
    return null;
  // The simulation applies gravity before position on each tick.
  const above=foe.y+foe.vy*4/60-4000*(1+2+3+4)/3600-upper.start[1];
  if(above>=5 && (above<=100 || (above<=190 && reach<=140)))
    return ordinaryAwakeningKeys(self,previous);
  if(above>=-50 && above<5 && !self.buffControls?.moveBlock)return [forward];
  return held.includes('AWAKEN')?[forward]:null;
}

// A 240-unit deck can be crossed within the remaining Awakening stop.
// The downward route needs one release before Down. The upward one must
// wait until the sword is above the platform the opponent will land on.
export function createDeckPickup() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,frame,previous,held,events) {
    if (self.professionId==='GM' || !map?.lines || !foe || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.inputLock>0 || self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.knockdown?.activated || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        Math.abs(self.z-foe.z)>20 || self.state.includes('DAMAGE')) return reset();
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
    const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if(!route) {
      if(!frozen)return springCatch(self,foe,map,previous,held,gap,forward);
      if (!(self.awakening?.remaining>0) || self.hitStop>0 || self.canNotAttackTime>0 ||
          previous.includes('Z') || previous.includes('X') || foe.wayOfSword?.state===-2 ||
          foe.core?.canParry) return null;
      // An opponent dropping against a closed wall has no horizontal drift.
      // Leave the free space behind us and meet the descent vertically.
      const wall=self.professionId==='RF' && self.state==='RSI_WAIT' && self.grounded &&
        !self.buffControls?.jumpBlock && !self.canNotJumpTime && !previous.includes('UP') &&
        held.every(k=>k==='LEFT'||k==='RIGHT') && Math.abs(self.vx)<30 &&
        foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && Math.abs(foe.vx)<30 &&
        gap>=85 && gap<=145 && foe.y-self.y>=300 && foe.y-self.y<=355 &&
        foe.worldStop*60>=25 && Math.abs((dir>0?map.bounds?.max:map.bounds?.min)?.[0]-foe.x)<=40;
      if(!wall && held.some(k=>k!==forward))return null;
      const drop=self.professionId==='RF' && self.state==='RSI_DASH' && self.grounded &&
        self.vx*dir>600 && foe.grounded && foe.state==='RSI_WAIT' && Math.abs(foe.vx)<10 &&
        self.y-foe.y>=235 && self.y-foe.y<=245 && gap>=205 && gap<=285 &&
        foe.worldStop*60>=13 && !self.buffControls?.jumpBlock && !previous.includes('DOWN');
      const rise=self.professionId==='LK' && self.state==='RSI_JUMP_UP' && !self.downForce &&
        self.vy>1500 && foe.state==='RSI_JUMP_UP' && foe.vy>2000 && foe.vx*dir<0 &&
        gap>=65 && gap<=205 && foe.worldStop*60>=28;
      if(!drop && !rise && !wall)return null;
      const deck=map.lines.find(l=>l.lineId===(drop?foe.lineId:foe.lastTouchLineId));
      if(!level(deck,self.z))return null;
      const lift=foe.y-deck.start[1];
      if(wall){
        if(deck.lineId!==self.lineId || surfaceBelow(map,foe.x,foe.y+25,self.z,25)!==deck ||
           surfaceBelow(map,self.x,self.y+390,self.z,25)!==deck)return null;
      }else{
        if(lift < -6 || lift>190)return null;
        const y=deck.start[1]+160;
        if (![self.x,foe.x,foe.x+dir*95].every(x=>surfaceBelow(map,x,y,self.z,25)===deck))return null;
        if(drop) {
          const upper=map.lines.find(l=>l.lineId===self.lineId);
          const down=upper?.nativeFields?.CAN_DOWN;
          if(!level(upper,self.z) || [false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down) ||
              surfaceBelow(map,self.x+dir*35,self.y-15,self.z,25)!==deck)return null;
        }else{
          const floor=surfaceBelow(map,self.x,self.y,self.z,25);
          if(!level(floor,self.z) || Math.abs(deck.start[1]-floor.start[1]-240)>5 ||
              (lift>100 && gap>145))return null;
        }
      }
      route={dir,drop,wall,floor:deck.lineId,height:deck.start[1],target:foe.id,start:frame,
        last:frame-1,button:lift>100?'X':'Z',struck:false,contact:false};
    }
    if(frame!==route.last+1 || frame-route.start>(route.wall?100:64) || route.target!==foe.id || dir!==route.dir ||
        gap<0 || gap>330) return reset();
    route.last=frame;
    if(frame===route.start && route.wall)return ['UP'];
    if(route.drop && frame===route.start)return [];
    if(!route.drop && !route.struck){
      if(!frozen || self.state!=='RSI_JUMP_UP' || self.vy<=0 || foe.lastTouchLineId!==route.floor)
        return reset();
      // Do not drift past a close target. For a high spring, spike near
      // the apex so that both fighters return to the upper platform.
      if(route.wall){
        // A low spike lands too late for the jab on one facing. Wait
        // until the blade is nearly level with the descending target.
        if(self.y-route.height<280 && self.vy>400)return [];
      }else if(route.button==='X'){
        if(self.y<route.height+100)return [];
      }else if(self.y<route.height || foe.y-self.y>55){
        return gap>115?[forward]:[];
      }
      route.struck=true;
      return ['DOWN',route.button];
    }
    if(route.drop && frame-route.start===1)
      return frozen && self.state==='RSI_DASH_END' && foe.grounded?['DOWN']:reset();
    if(route.drop && frame-route.start===2)
      return frozen && self.state==='RSI_JUMP_DOWN' && foe.grounded?[forward,'Z']:reset();
    if(events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.state==='RSI_JUMP_COMBO_'+route.button && e.amount>0 && !e.guarded && !e.countered))route.contact=true;
    if(!frozen && !(route.contact && foe.state.startsWith('RSI_DAMAGE_')))return reset();
    if(!self.grounded) {
      if(self.state!=='RSI_JUMP_COMBO_'+route.button)return reset();
      return route.drop?[forward,'DOWN']:['DOWN'];
    }
    // A clean spike and two jabs pin the opponent at the wall. Keep
    // building MP with ZZXX while the victim is still staggered.
    if(route.wall && route.contact && self.lineId===route.floor && gap<=155 &&
       (self.state==='RSI_COMBO_ZZ' || self.state==='RSI_COMBO_ZZX') &&
       foe.grounded && foe.lineId===route.floor && foe.hp>foe.hpMax*.3 &&
       foe.knockdown?.max-foe.knockdown?.now>40 && !self.canNotAttackTime &&
       /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(foe.state))return previous.includes('X')?[]:['X'];
    if(!route.contact || self.lineId!==route.floor || gap>215 || self.canNotAttackTime>0 ||
       !['RSI_JUMP_COMBO_Z','RSI_JUMP_COMBO_X','RSI_JUMP_LANDING','RSI_WAIT','ESSI_SWORD_WAIT','RSI_COMBO_Z'].includes(self.state))return reset();
    return previous.includes('Z')?[]:['Z'];
  }
  return {keys,reset};
}
