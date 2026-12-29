import {normalFloor} from './sparring-lane-navigation.mjs';
import {springRoute} from './gm-sparring-spring-escape.mjs';
import {knightArmorRemaining,pairedHopKeys} from './sparring-armor-standoff.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const flat=(l,z)=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
  Math.max(Math.abs(l.start[2]-z),Math.abs(l.end[2]-z))<25;

// A knight holding the outer wall one deck above blocks a jump
// but leaves time to escape via the spring on the inside of the stage.
function springExit(self,foe,map) {
  const sign=Math.sign(self.x-foe.x);
  if (!sign || Math.abs(self.x-foe.x)<525 ||
      foe.y-self.y<215 || foe.y-self.y>265 || Math.abs(foe.z-self.z)>25) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const upper=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor,self.z) || !flat(upper,self.z)) return null;
  const [front,back,open,wall]=sign>0?['end','start','nextLine','beforeLine']:
    ['start','end','beforeLine','nextLine'];
  const lip=floor[front][0],room=(lip-self.x)*sign;
  if (room<70 || room>155 || upper[wall]!==-2 || upper[open]!==-1 || floor[open]!==-1 ||
      Math.abs(upper[front][0]-lip)>8 || Math.abs(foe.x-upper[back][0])>35) return null;
  const deck=map.lines.find(l=>flat(l,self.z) && l.start[1]-foe.y>=215 && l.start[1]-foe.y<=265 &&
      (l[back][0]-lip)*sign<=-160 && (l[front][0]-lip)*sign>=1750);
  const route=deck && springRoute(map,upper,floor,deck,lip,sign,self);
  if (!route || route.landing.end[0]-route.landing.start[0]<1400) return null;
  return {map,sign,lip,floor,upper,...route};
}

export function createSpringRetreat() {
  let plan,waiting=0,last;
  function reset(){plan=null;waiting=0;return null;}
  function keys(self,foe,map,tick,previous,approach) {
    if (tick!==last+1) reset();
    last=tick;
    if (!foe.superArmor || foe.professionId!=='LK' || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    const remaining=knightArmorRemaining(foe);
    if (!(remaining>0)) return reset();
    const lord=self.professionId==='LK';
    if (!plan) {
      if (remaining<3 || self.inputLock>0 || !self.grounded || previous.length ||
          !foe.grounded || foe.skillId!=null) return reset();
      if (lord) {
        // Use the last protected standstill under the shelf to change levels.
        if (!self.superArmor || !(self.destructionRageRemaining>2) ||
            !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
            !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) || Math.abs(foe.vx)>10) return reset();
      } else if (self.state!=='RSI_WAIT' || !['RSI_DASH','RSI_DASH_END'].includes(foe.state) ||
          foe.vx*Math.sign(self.x-foe.x)> -500) return reset();
      // The knight already has Rage and an open exit. Leave before
      // the ordinary spacing jump takes him away from the spring.
      if (!lord && ++waiting<9) return null;
      plan=springExit(self,foe,map);
      if (!plan) return reset();
      plan.start=tick;
      plan.timeout=Math.max(410,Math.ceil(remaining*60));
    }
    const {sign,floor,upper,lip,spring,landing}=plan;
    const age=tick-plan.start;
    if (map!==plan.map || age>plan.timeout || !map.lines.includes(spring) || !flat(landing,self.z)) return reset();
    if (self.inputLock>0) return [];
    if (self.lineId===floor.lineId && self.grounded) {
      if (age>22 || !foe.grounded || foe.lineId!==upper.lineId || foe.skillId!=null ||
          foe.vx*sign>0 || !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
      return age===1?[]:[key(sign)];
    }
    if (!plan.top && !self.grounded) {
      if (age>115) return reset();
      if (self.state==='RSI_DASH_JUMP') return (self.x-lip)*sign<(lord?490:335)?[key(sign)]:[];
      // Brake the horizontal spring impulse above the side shelf.
      if (self.state==='RSI_JUMP_UP' && self.vy>0 && self.y>=landing.start[1]-240 &&
          self.y<landing.start[1]-45) return [key(-sign)];
      return [];
    }
    if (!plan.top) {
      // LK can use the ordinary armored high-ground footwork from here.
      if (lord || self.lineId!==landing.lineId) return reset();
      plan.top=tick;
    }
    const gap=(self.x-foe.x)*sign;
    if (foe.lineId!==upper.lineId || foe.skillId!=null || gap<850 || self.y-foe.y<325) return reset();
    if (!foe.grounded || foe.vx*sign>0) return reset();
    if (plan.approach) return approach();
    // Armor spacing can insert a pair of dash jumps above this deck.
    // A single WAIT can split the taps of a V jump. Wait for two
    // neutral samples to avoid latching the return into a walk.
    if (self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===landing.lineId) plan.feint=true;
    if (plan.feint && (self.grounded?self.lineId:self.lastTouchLineId)!==landing.lineId) return reset();
    plan.idle=self.grounded && self.state==='RSI_WAIT' ? (plan.idle??0)+1 : 0;
    // With Rage still queued, there may be only one idle sample
    // before the general spacing policy starts another vertical jump.
    if (!plan.pair && foe.destructionRageRemaining>0 && remaining<=3.2 &&
        remaining>1.05 && plan.idle>=1 && gap>=1400 && !previous.length &&
        Math.min(self.x-landing.start[0],landing.end[0]-self.x)>=245)
      plan.pair={dir:sign,start:tick};
    if (plan.pair) {
      const keys=pairedHopKeys(plan.pair,self,tick-plan.pair.start,previous);
      if (keys) return keys;
      plan.pair=null;
    }
    // Allow for travel at dash-jump speed while armor remains and
    // leave room to brake outside the knight's turn and screen stop.
    const rage=foe.destructionRageRemaining>0;
    if (plan.idle>=(rage?1:2) && remaining*1280<gap-(rage?980:1240)) {
      plan.approach=true;
      return approach();
    }
    if (plan.feint) return null;
    if (!self.grounded && plan.hop && ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return [];
    if (!self.grounded || self.lineId!==landing.lineId) return reset();
    if (self.state==='RSI_WAIT' && self.canNotJumpTime<=0 && remaining>2.75 &&
        (!plan.hop || tick-plan.hop>=80)) {
      plan.hop=tick;
      return ['UP'];
    }
    return [];
  }
  return {keys,reset};
}
