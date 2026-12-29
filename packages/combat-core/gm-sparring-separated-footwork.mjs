import {isBungee} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {pairedHopKeys} from './sparring-armor-standoff.mjs';

const still=a=>a.grounded && (a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT') && Math.abs(a.vx)<5;
const movement=k=>['UP','DOWN','LEFT','RIGHT'].includes(k);

// There is time for a short V while a fallen knight is out of the lane,
// or while both armored fighters are separated by several decks.
// The first hop goes into the longer part of the runway. A second
// fast fall brings GM back to the launch area before the chase resumes.
export function createGmSeparatedFootwork() {
  let last,quiet,plan,pin;
  function reset(){last=null;quiet=0;plan=pin=null;return null;}
  reset();
  function keys(self,foe,map,tick,previous,held) {
    if (tick!==last+1) reset();
    last=tick;
    if (self.professionId!=='GM' || foe.professionId!=='LK' ||
        !map?.lines || self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
        self.skillId!=null || self.invincible || self.forceInvincible>0 ||
        self.knockdown?.activated || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        held.some(k=>!movement(k)) || Math.abs(self.z-foe.z)>40) return reset();
    // On disconnected ledges a held reversal can keep alternating
    // Dash and Dash End at the wall. Release it until the skid ends.
    const facing=self.facing,back=facing>0?'LEFT':'RIGHT';
    if (!plan && self.grounded && foe.grounded && self.lineId!==foe.lineId &&
        self.y>foe.y+160 && (self.x-foe.x)*facing>0 && held.length===1 && held[0]===back &&
        (self.state==='RSI_DASH' || self.state==='RSI_DASH_END') && self.vx*facing>0) {
      if (!pin || pin.map!==map || pin.floor!==self.lineId || pin.dir!==facing ||
          Math.hypot(self.x-pin.x,self.z-pin.z)>2) {
        pin={map,floor:self.lineId,dir:facing,x:self.x,z:self.z,start:tick};
      }
      quiet=0;
      return tick-pin.start>=5 ? [] : null;
    }
    pin=null;
    const time=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
    const armored=foe.superArmor && time>0;
    const dy=self.y-foe.y;
    const gap=Math.abs(self.x-foe.x);
    // A knight banking two bars below us can still cover the lane
    // quickly. Stay on the upper route while drawing out his approach.
    const funded=!armored && !self.superArmor && self.mp<100 &&
      foe.mp>=180 && !foe.invincible && !(foe.forceInvincible>0) && !foe.knockdown?.activated &&
      !foe.state.startsWith('RSI_DAMAGE_') && foe.worldStop<=0 && (dy>425 || gap>1000 && dy>=0);
    if (!plan && (!(armored || funded) || foe.skillId!=null)) return reset();
    const pit=dy>550 && foe.mapMechanics?.bungeeLineId!=null &&
      isBungee(map.lines.find(l=>l.lineId===foe.mapMechanics.bungeeLineId));
    const wake=foe.invincible && foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
      dy< -200 && dy> -290 && Math.abs(self.x-foe.x)>1050;
    const high=self.superArmor && dy< -400 && Math.abs(self.x-foe.x)>525 && foe.mp<100 &&
      (foe.vy>=0 || dy< -575) && (foe.x-self.x)*foe.vx>=0;
    if (!plan) {
      if ((!funded && !pit && !high && !wake) || !still(self) || self.lineId==null || self.canNotJumpTime>0 ||
          !funded && time<.68 || previous.length || held.length) return reset();
      // Let the previous double tap expire between pairs. In a longer
      // standoff this also leaves time to read a change of direction.
      if (++quiet<(funded?12:wake?18:27)) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>6 ||
          Math.abs(floor.start[2]-floor.end[2])>25) return reset();
      if (funded && dy>425 && floor.end[0]-floor.start[0]<450) {
        // A short shelf cannot fit both legs of the V. Only jump
        // if an upper landing overlaps a full step beyond its lip.
        for (const dir of [-1,1]) {
          const edge=dir>0 ? floor.end[0] : floor.start[0];
          if ((edge-self.x)*dir>175) continue;
          const next=surfaceBelow(map,edge+dir*135,self.y+320,self.z,25);
          if (!normalFloor(next) || next===floor ||
              Math.abs(next.start[1]-next.end[1])>6 || next.start[1]-self.y<150 ||
              next.start[1]-self.y>270 || (edge-(dir>0?next.start[0]:next.end[0]))*dir<0) continue;
          plan={map,floor,dir,x:self.x,start:tick,upper:next};
          break;
        }
        if (!plan) return reset();
      }
      const dir=self.x<(floor.start[0]+floor.end[0])/2?1:-1;
      if (!plan) {
        for(const x of [-75,0,90,190,260]){
          if(surfaceBelow(map,self.x+dir*x,self.y+175,self.z,25)!==floor)return reset();
        }
        plan={map,floor,dir,x:self.x,start:tick,funded};
      }
    }
    const {floor,dir,x}=plan;
    if (plan.upper) {
      const age=tick-plan.start, key=dir>0?'RIGHT':'LEFT';
      if (plan.map!==map || !map.lines.includes(plan.upper) || foe.skillId!=null ||
          age>38 || dy<330 && gap<700 || (self.x-x)*dir>310) return reset();
      // Pressing the direction with Up can start a walk or dash
      // instead. Steer once takeoff is visible.
      if (!age) return ['UP'];
      if (self.grounded || self.lastTouchLineId!==floor.lineId ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      const edge=dir>0 ? plan.upper.start[0] : plan.upper.end[0];
      return (self.x-edge)*dir>60 ? [] : [key];
    }
    if (plan.map!==map || (self.grounded?self.lineId:self.lastTouchLineId)!==floor.lineId ||
        !map.lines.includes(floor) || (self.x-x)*dir< -60 || (self.x-x)*dir>210 ||
        self.grounded && !(still(self)||['RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_DASH_JUMP_LANDING','RSI_JUMP_LANDING'].includes(self.state)) ||
        !self.grounded && !['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    const age=tick-plan.start;
    if ((plan.funded ? !funded : !armored) || foe.skillId!=null || !pit && !high && Math.abs(dy)<360 && gap<1000) {
      // Do not begin another hop on pursuit. Complete the reversal
      // if Down has already taken effect and input is still free.
      const finish=age%8===6 && self.state==='RSI_DASH_JUMP'
        ? pairedHopKeys(plan,self,age,previous) : null;
      reset();
      return finish;
    }
    return pairedHopKeys(plan,self,age,previous) ?? reset();
  }
  return {keys,reset};
}
