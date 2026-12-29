import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A spike can put the falling target straight onto the shelf in knockdown.
// Lift them with a low dash slash instead. The stored spears and core keep
// the landing staggered as Raven follows from the lower runway.
export function spearClimb(self,foe,map,dir,gap,height) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_JUMP_DOWN' || foe.grounded || foe.vy>=0 ||
      self.lineId!==foe.lastTouchLineId || !map?.lines ||
      gap<135 || gap>180 || height<220 || height>245 || self.buffControls?.attackBlock ||
      self.core?.phase!=='idle' || !self.core.helperLive || !(self.core.level>0) || self.sourceArcEnemy?.cooldown>0 ||
      !(self.sourceArcEnemy?.effects?.filter(e=>e.alive && e.dirSpeed===0).length>=2)) return null;

  const floor=(offset,rise)=>surfaceBelow(map,foe.x+offset*dir,self.y+rise,foe.z,25);
  const runway=floor(0,270),deck=floor(75,270);
  if (!normalFloor(runway) || runway.lineId!==self.lineId || !normalFloor(deck) ||
      Math.abs(runway.start[1]-runway.end[1])>8 || Math.abs(deck.start[1]-deck.end[1])>8 ||
      Math.abs(deck.start[1]-self.y-240)>10 || floor(-gap,270)!==runway ||
      floor(25,270)!==runway || floor(200,30)!==runway || floor(290,270)!==deck) return null;
  // Existing dash-jump execution. Let RF rise before cutting, then hand the
  // follow-up back to ordinary pursuit when he lands below the upper deck.
  return {deck,shelf:true,reach:180,slash:2};
}
