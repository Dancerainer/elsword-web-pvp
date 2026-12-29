import {normalFloor} from './sparring-lane-navigation.mjs';

export function createLkRavenLedgeReturn() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,frame,advantage) {
    if (!advantage?.paid || !advantage.protected || advantage.groundFire || !self.superArmor ||
      foe.professionId!=='RF' || !map?.lines || Math.abs(self.z-foe.z)>25 ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.dashBlock ||
      self.buffControls?.inputBlock) return reset();
    const sign=Math.sign(foe.x-self.x);
    const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<8 && Math.abs(self.z-l.start[2])<=20 && Math.abs(self.z-l.end[2])<=20;
    const ahead=(l,s)=>(s>0?l.end:l.start)[0];
    // RF is falling just beyond our edge. Check both the runway behind LK
    // and the shelf that will catch the return jump and its landing slide.
    if (!route) {
      if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || self.facing!==sign ||
        Math.abs(foe.x-self.x)>110 || foe.state!=='RSI_DAMAGE_AIR_DOWN_INVINCIBLE' ||
        foe.vy>=0 || foe.y<self.y+120 || foe.y>self.y+260) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId), low=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
      if (!flat(floor)||!flat(low)||(ahead(floor,sign)-self.x)*sign>75 ||
        (self.x-ahead(floor,-sign))*sign<1120 || (foe.x-ahead(floor,sign))*sign<=0 ||
        self.y-low.start[1]<220 || self.y-low.start[1]>260) return null;
      const shelf=map.lines.find(l=>flat(l)&&l.start[1]-self.y>=220&&l.start[1]-self.y<=260&&
        (self.x-ahead(l,sign))*sign>=90&&(self.x-ahead(l,sign))*sign<=155&&
        (self.x-ahead(l,-sign))*sign>400&&(self.x-ahead(l,-sign))*sign<530);
      if (!shelf) return null;
      route={sign,floor,low,shelf,x:self.x,y:self.y,start:frame,last:frame-1};
    }
    if (route.last+1!==frame || sign!==route.sign || frame-route.start>172 || !map.lines.includes(route.floor) ||
       !map.lines.includes(route.shelf) || !map.lines.includes(route.low)) return reset();
    route.last=frame;
    // Only jump in place if RF actually rolled on the floor two steps below.
    if (route.second&&self.grounded&&self.lineId===route.shelf.lineId) {
      if (self.state==='RSI_DASH_JUMP_LANDING') return [];
      if (self.state==='RSI_WAIT'&&!route.hop&&foe.lineId===route.low.lineId&&foe.state.startsWith('RSI_STANDUP_ROLLING_')) {
        route.hop=true;return ['UP'];
      }
      return reset();
    }
    if (route.hop) return self.state==='RSI_JUMP_UP'||self.state==='RSI_JUMP_DOWN'?[]:reset();
    // Remeasure from the actual landing before reversing. The return arc
    // needs to cross the near edge without sliding off the far one.
    if (!route.second && frame>route.start+4 && self.grounded && self.state==='RSI_WAIT') {
      if (self.lineId!==route.floor.lineId || !foe.grounded || foe.lineId!==route.low.lineId ||
          foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || (ahead(route.shelf,sign)-self.x)*sign<755 ||
          (ahead(route.shelf,-sign)-self.x)*sign>500) return reset();
      route.second=frame;
    }
    const age=frame-(route.second??route.start), dir=sign*(route.second?1:-1)>0?'RIGHT':'LEFT';
    // A tap, release, then another tap starts each dash. Wait for the dash
    // state and let momentum finish the jump after clearing the lip.
    if (age===1) return [];
    if (self.state==='RSI_DASH') return [dir,'UP'];
    if (age<3) return [dir];
    if (self.state==='RSI_DASH_JUMP') {
      if (route.second ? self.y-route.y<230 : (route.x-self.x)*sign<395) return [dir];
      return [];
    }
    if (self.state==='RSI_DASH_JUMP_LANDING' && self.grounded && self.lineId===route.floor.lineId && !route.second) return [];
    return reset();
  }
  return {reset,keys};
}
