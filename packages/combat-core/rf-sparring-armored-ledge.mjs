import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {protection} from './sparring-armor-standoff.mjs';

// A late drop exposes RF to a dash slash while he is still close to
// the deck. Rebound early enough to clear the lip at the next apex.
export function createArmoredLedgeJump() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,tick,previous) {
    if (!route && (self.state!=='RSI_DASH' || !self.grounded || foe.state!=='RSI_DASH')) return null;
    if (self.hp<=0 || foe.hp<=0 || !map?.lines || self.skillId!=null || foe.skillId!=null ||
        foe.professionId!=='GM' || !foe.superArmor || self.hitStop || self.inputLock || self.worldStop ||
        foe.worldStop || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
        self.buffControls?.dashBlock || Math.abs(foe.z-self.z)>25) return reset();
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
    if (!route) {
      const gap=(self.x-foe.x)*dir,left=protection(foe);
      if (self.lineId==null || !foe.grounded || self.lineId!==foe.lineId || foe.facing!==dir ||
          self.vx*dir<650 || foe.vx*dir<self.vx*dir || self.canNotJumpTime>0 ||
          gap<380 || gap>455 || left<.42 || left>.73 ||
          !previous.includes(forward) || previous.includes('UP') || previous.includes('DOWN')) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=8 &&
        Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<20;
      if (!flat(deck)) return null;
      const edge=(dir>0?deck.end:deck.start)[0],room=(edge-self.x)*dir;
      const approach=self.vx*dir*.35;
      if (room<approach-85 || room>approach) return null;
      const below=n=>surfaceBelow(map,edge+n*dir,self.y+35,self.z,25);
      const lower=below(40);
      if (!flat(lower) || self.y-lower.start[1]<180 || self.y-lower.start[1]>280 ||
          below(300)!==lower || below(535)!==lower) return null;
      route={tick,dir,target:foe.id,floor:self.lineId,landing:lower.lineId};
      return [forward,'UP'];
    }
    const age=tick-route.tick;
    if (age>24 || foe.id!==route.target || dir!==route.dir ||
        (self.lastTouchLineId!==route.floor && self.lastTouchLineId!==route.landing) ||
        self.state!=='RSI_DASH_JUMP' || self.grounded || self.vx*dir<500 ||
        age>6 && self.vy<200) return reset();
    if (age===2 && self.vy>0 && !previous.includes('DOWN')) return [forward,'DOWN'];
    if (age===3 && previous.includes('DOWN')) return [forward,'UP'];
    return [forward];
  }
  return {keys,reset};
}
