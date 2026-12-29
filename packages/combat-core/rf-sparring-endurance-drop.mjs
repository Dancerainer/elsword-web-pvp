import {retreatArc} from './sparring-armor-standoff.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const remaining=foe=>foe.buffs?.find(b=>b.templateId===238)?.finalizers?.find(f=>f.kind==='time')?.remaining ?? 0;

// Check the far landing before dropping and again at the actual takeoff.
function landingRun(map,x,y,z,sign) {
  const at=offset=>surfaceBelow(map,x+offset*sign,y+360,z,22);
  const top=at(480);
  if (!normalFloor(top) || top.start[1]-y<=130 || top.start[1]-y>=330 ||
      Math.abs(top.end[1]-top.start[1])>=12 || top!==at(390) || top!==at(570)) return null;
  const arc=retreatArc(map,{lineId:top.lineId,x:x+sign*480,z},sign);
  return arc?.reach>=725 ? arc : null;
}

// A downed Grand Master can still have most of Endurance left. If the
// dash reaches a short lip, check the whole landing across the lower
// deck before turning back into the wake-up.
export function createRfEnduranceDrop() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick) {
    if (foe.professionId!=='GM' || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        Math.abs(self.z-foe.z)>35 || self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    const time=remaining(foe),sign=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
    if (!sign || time<=.55 || self.facing!==sign || self.vx*sign<350) return reset();
    // Give the turn and landing a few more frames when a grounded
    // pursuer will enter normal attack range as Endurance expires.
    // An airborne or distant approach still needs the extra space.
    if (route?.climb && time<=.6 && self.grounded && foe.grounded &&
        foe.state==='RSI_DASH' && foe.vx*sign>0) {
      const clearance=gap-foe.vx*sign*time;
      if (clearance>=65 && clearance<=340) return reset();
    }
    if (!route) {
      if (time<2 || !self.grounded || self.state!=='RSI_DASH' || !foe.grounded ||
          !/^RSI_DAMAGE_(?:AIR_)?DOWN(?:_|$)/.test(foe.state) || gap<370 || gap>900) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const [end,link]=sign>0?['end','nextLine']:['start','beforeLine'];
      if (!normalFloor(deck) || deck[link]!==-1 || (deck[end][0]-self.x)*sign>170) return null;
      const lower=clearDropDeck(map,deck,sign,950,25);
      if (!lower || Math.abs(lower.end[1]-lower.start[1])>15 ||
          self.y-lower.start[1]<100 || self.y-lower.start[1]>420) return null;
      if (lower.lineId===foe.lineId ||
          !landingRun(map,lower[end][0]-sign*400,lower[end][1],lower[end][2],sign)) return null;
      route={sign,start:tick,upper:self.lineId,lower:lower.lineId,edge:lower[end][0]};
    }
    if (sign!==route.sign || tick-route.start>410 || gap>2050) return reset();
    const key=sign>0?'RIGHT':'LEFT';
    if (route.climb) {
      if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [key] : reset();
      if (self.state!=='RSI_DASH' || !route.arc.has(self.lineId) ||
          (route.finish-self.x)*sign<250) return reset();
      return [key];
    }
    if (self.grounded && self.lineId===route.lower && (route.edge-self.x)*sign<410 &&
        self.state==='RSI_DASH' && !(self.canNotJumpTime>0) && !self.buffControls?.jumpBlock) {
      const arc=landingRun(map,self.x,self.y,self.z,sign);
      if (arc) {
        route.climb=true;
        route.arc=new Set(Array.from(arc.lines,l=>l.lineId));
        route.finish=self.x+sign*(480+arc.reach);
        return [key,'UP'];
      }
    }
    if ((route.edge-self.x)*sign<=135 ||
        self.grounded && self.lineId!==route.upper && self.lineId!==route.lower ||
        !['RSI_DASH','RSI_JUMP_DOWN','RSI_JUMP_LANDING','RSI_WALK','RSI_DASH_JUMP'].includes(self.state)) return reset();
    return [key];
  }
  return {keys,reset};
}
