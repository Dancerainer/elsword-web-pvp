import {isPortal} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining} from './sparring-armor-standoff.mjs';

const idle=actor=>actor.state==='RSI_WAIT' || actor.state==='ESSI_SWORD_WAIT';

// A direct transfer would lock GM in front of the knight as he lands.
// Require a reciprocal portal, a jump toward its exit and a short drop
// from which GM can return to the entrance.
function approach(self,foe,map,previous) {
  const state=self.mapMechanics;
  if (!self.grounded || !idle(self) || !state?.portalReady || state.portalLineId==null ||
      state.portalLineId!==self.lineId || state.portalElapsed<.10 || state.portalElapsed>.4 ||
      foe.grounded || foe.state!=='RSI_JUMP_UP' || foe.vy<900 || Math.abs(foe.vx)>60 ||
      Math.abs(foe.z-self.z)<850 || previous.includes('DOWN')) return null;
  const entry=map.lines.find(l=>l.lineId===self.lineId);
  const exit=entry && map.lines.find(l=>l.lineId===entry.nativeFields?.TELEPORT_LINE);
  if (!exit || !isPortal(exit) || !isPortal(entry) || exit.nativeFields?.TELEPORT_LINE!==entry.lineId ||
      Math.abs(exit.start[2]-foe.z)>30 || Math.min(foe.x-exit.start[0],exit.end[0]-foe.x)<25 ||
      exit.start[1]-foe.y>145 || exit.start[1]-foe.y<60) return null;
  const floor=surfaceBelow(map,self.x,self.y-30,self.z,20);
  if (!normalFloor(floor) || Math.min(self.x-floor.start[0],floor.end[0]-self.x)<25 ||
      self.y-floor.start[1]<210 || self.y-floor.start[1]>260) return null;
  return {floor,exit};
}

// A knight already across can cast as Iron Body expires. Steer off
// the lip before landing recovery, then approach from the lower step.
function clearLanding(self,foe,map) {
  if (self.grounded || self.state!=='RSI_JUMP_DOWN' || self.downForce || self.vy> -250 ||
      self.y-foe.y>110 || self.y-foe.y<40 || Math.abs(self.z-foe.z)>35 ||
      !foe.grounded || !idle(foe) || !foe.superArmor || knightArmorRemaining(foe)>.4) return null;
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  const side=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
  if (!deck || !isPortal(deck) || gap<150 || gap>300) return null;
  const room=((side>0?deck.end:deck.start)[0]-self.x)*side;
  if (room<0 || room>70) return null;
  const at=d=>surfaceBelow(map,self.x+side*d,foe.y-20,self.z,20),floor=at(140);
  if (!normalFloor(floor) || foe.y-floor.start[1]<210 || foe.y-floor.start[1]>260 ||
      at(75)!==floor || at(220)!==floor) return null;
  return [side>0?'RIGHT':'LEFT'];
}

export function createGmPortalGuard() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (!map?.lines || foe.professionId!=='LK' || foe.mp<100 || self.mp<100 ||
        self.superArmor || self.invincible || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.skillId!=null || foe.skillId!=null || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.hp<=0 || foe.hp<=0 || self.buffControls?.inputBlock || self.buffControls?.moveBlock) return reset();
    if (plan) {
      if (frame-plan.start>46 || !map.lines.includes(plan.floor) || Math.abs(self.z-foe.z)<850 ||
          held.some(k=>!['LEFT','RIGHT','UP'].includes(k))) return reset();
      if (!self.grounded) return null;
      if (self.lineId!==plan.floor.lineId || foe.x<plan.exit.start[0] || foe.x>plan.exit.end[0] ||
          (foe.grounded && foe.lineId!==plan.exit.lineId)) return reset();
      // Let LK start the transfer before taking the return jump.
      // His landing is visible from this deck; no enemy input is needed.
      if (!foe.grounded) return [];
      plan.landed??=frame;
      return frame-plan.landed<5 ? [] : reset();
    }
    if (held.length) return null;
    const route=approach(self,foe,map,previous);
    if (!route) return clearLanding(self,foe,map);
    plan={...route,start:frame};
    return ['DOWN'];
  }
  return {keys,reset};
}
