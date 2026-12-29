import {clearDropDeck,normalFloor} from './sparring-lane-navigation.mjs';

// The airborne follow-up can lift the defender onto a shelf beyond
// the edge. Only inspect the part of the lane crossed by the launch.
function ceiling(map,line,dir,maxRise) {
  const [x,y,z]=dir>0?line.end:line.start;
  return map.lines.some(l=>normalFloor(l) && l.start[1]>y+10 && l.start[1]<=y+maxRise &&
    Math.abs(l.start[2]-z)<35 && Math.abs(l.end[2]-z)<35 &&
    (dir>0?l.end[0]-x:x-l.start[0])>0 && (dir>0?l.start[0]-x:x-l.end[0])<=235);
}

// After the third Z, dash Z can leave GM committed until Raven lands.
// Follow a near-immediate fall, or launch while both are still grounded
// so the returning air Z can hold the target over the lower deck.
export function gmLipPrep(self,foe,map,previous) {
  if (foe.professionId!=='RF' || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(foe.state) ||
      foe.knockdown?.activated || self.canNotAttackTime>0 || Math.abs(self.z-foe.z)>25) return null;
  const dir=self.facing, gap=(foe.x-self.x)*dir, speed=foe.vx*dir;
  if (speed<400 || speed>820 || gap<55 || gap>95) return null;
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(upper) || Math.abs(upper.start[1]-upper.end[1])>8 ||
      Math.abs(upper.start[2]-upper.end[2])>25 || (dir>0?upper.nextLine:upper.beforeLine)>=0) return null;
  const room=((dir>0?upper.end:upper.start)[0]-foe.x)*dir;
  // The hit slides under 2000 units/s² of drag. The fourth blade can
  // launch just inside the lip even when dash ZZ would cross it.
  const stop=room-speed*speed/4000+speed/120;
  // The fourth Z lands before the final five units of sliding.
  const launch=self.state==='ESI_COMBO_ZZZ' && stop>=-5 && stop<=135;
  const follow=self.state==='RSI_DASH' && room>=0 && room<35;
  // With a low ceiling, brake the dash while the defender still has footing.
  const brake=self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP') &&
    stop>=-5 && stop<=32;
  if (!launch && !follow && !brake) return null;
  const lower=clearDropDeck(map,upper,dir,360);
  if (!lower || Math.abs(lower.start[1]-lower.end[1])>8 ||
      Math.abs(lower.start[2]-lower.end[2])>25 || Math.abs(self.y-lower.start[1]-240)>12) return null;
  if (follow) return [dir>0?'RIGHT':'LEFT'];
  if (ceiling(map,upper,dir,400)) return brake ? ['UP',dir>0?'RIGHT':'LEFT'] : null;
  if (brake) return null;
  return previous.includes('Z')?[]:['Z'];
}

// Keep facing the launched target through takeoff. Steering away when
// Raven is already above the lip would send GM back onto a higher shelf.
export function gmLipChase(self,foe,previous,line,map) {
  if (!/^RSI_DAMAGE_AIR_(UP|FALL)$/.test(foe.state) || foe.grounded || self.canNotAttackTime>0 ||
      foe.knockdown?.activated || Math.abs(self.z-foe.z)>25) return null;
  const ahead=(foe.x-self.x)*self.facing, height=foe.y-self.y;
  if (ahead<65 || ahead>245 || height<20 || height>345) return null;
  const key=self.facing>0?'RIGHT':'LEFT';
  if (self.grounded && self.lineId===line && self.state==='RSI_WALK' &&
      previous.includes('UP') && self.canNotJumpTime<=0) return [key,'UP'];
  if (self.state!=='RSI_JUMP_UP' || self.vy<=0) return null;
  const upper=map?.lines?.find(l=>l.lineId===line);
  if (!upper || self.lastTouchLineId!==line && clearDropDeck(map,upper,self.facing,360)?.lineId!==self.lastTouchLineId) return null;
  // When a ceiling is close, wait until the target has started falling.
  const ready=ceiling(map,upper,self.facing,455) ? foe.vy<=-300 && height<=65 : height<=165;
  return ready && ahead<=180 && !previous.includes('Z') ? ['Z'] : [key];
}
