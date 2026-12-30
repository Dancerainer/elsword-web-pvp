import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Finishing dash jump ZZZ knocks a grounded target down. At the crest,
// follow the second hit with X while still airborne. The flat deck leaves
// room to walk into ZZZZ and cut the launch with a falling X.
function crestConfirm(self,foe,map,previous,held) {
  if (self.state!=='ESI_DASH_JUMP_COMBO_ZZ' || !held.includes('Z') || previous.includes('X') ||
      self.wayOfSword?.state!==1 || self.vy>=0 || foe.facing!==self.facing || !foe.grounded ||
      foe.state!=='RSI_DAMAGE_SMALL_BACK' || foe.animationTime>.05 || foe.hitStop ||
      foe.worldStop || foe.lineId!==self.lastTouchLineId || foe.knockdown?.now>20) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=self.y-foe.y;
  if (gap<60 || gap>100 || height<65 || height>105) return null;
  const ramp=map.lines.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(ramp)) return null;
  const crest=ramp[dir>0?'end':'start'],base=ramp[dir>0?'start':'end'];
  if (crest[1]<=base[1] || Math.abs(crest[0]-foe.x)>30) return null;
  const deck=joinedFloor(map,ramp,dir);
  if (deck && Math.abs(deck.end[1]-deck.start[1])<5 && deck.end[0]-deck.start[0]>=400)
    return ['X'];
  return null;
}

// At the apex, a dash slash coming off the upper deck can run into
// the rising part of air X. Leave room for the second X to land on top.
function interceptLip(self,foe,map,previous,held) {
  if (self.state!=='RSI_DASH_JUMP' || self.wayOfSword?.state!==0 ||
      held.length || previous.includes('X') || self.canNotAttackTime>0 ||
      foe.state!=='RSI_DASH_COMBO_Z' || !foe.grounded || foe.hitStop || foe.worldStop ||
      foe.facing!==-self.facing || self.vy<0 || self.vy>250) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,level=foe.y-self.y;
  if (gap<45 || gap>110 || level<65 || level>110 || self.vx*dir<400 || foe.vx*dir> -400)
    return null;
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  if (!deck || !normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>5) return null;
  const lip=deck[dir>0?'start':'end'][0];
  if (Math.abs(lip-foe.x)<=30 && deck.end[0]-deck.start[0]>=500)
    return [dir>0?'RIGHT':'LEFT','X'];
  return null;
}

// The first hit from neutral sets the gauge direction. Once GM has
// already banked red, throwing X at a falling opponent earns very little.
export function gmBlueReturn(self,foe,map,previous,held) {
  if (foe.professionId!=='RF' ||
      self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
      self.manaBreak?.pendingDown || self.hp<=0 || foe.hp<=0 || foe.skillId!=null ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      Math.abs(self.z-foe.z)>20 || !map?.lines) return null;
  if (!self.grounded) return interceptLip(self,foe,map,previous,held) ??
    crestConfirm(self,foe,map,previous,held);
  if (self.lineId==null) return null;
  const face=self.facing,dx=(foe.x-self.x)*face,height=foe.y-self.y;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor)) return null;
  const grade=(floor.end[1]-floor.start[1])*face/(floor.end[0]-floor.start[0]);
  // A descending ramp keeps the frozen dash slash within reach of a
  // standing X. One heavy hit leaves enough time for the regular Z launch.
  // The full spin instead carries RF out of reach down the incline.
  if (grade<-.20 && grade>-.40 && self.awakening?.remaining>0 && dx>0 && dx<=150) {
    if (self.state==='RSI_WAIT' && self.wayOfSword?.state===0 && held.includes('Z') &&
        !previous.includes('X') && !self.canNotAttackTime && !foe.grounded &&
        foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.facing===-face &&
        foe.lastTouchLineId===self.lineId && height>=55 && height<=115 &&
        foe.worldStop>=.35 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id)
      return ['X'];
    if (self.state==='RSI_COMBO_X' && self.wayOfSword?.state===1 && held.includes('X') &&
        foe.state==='RSI_DAMAGE_BIG_FRONT' && height<110) return [];
  }
  if (foe.worldStop || Math.abs(floor.start[1]-floor.end[1])>5) return null;
  const edge=d=>floor[d>0?'end':'start'][0];
  const wall=d=>Math.abs(edge(d)-map.bounds?.[d>0?'max':'min']?.[0])<3;
  // After landing the airborne pair near the lip, separate the two
  // standing X hits. Buffering XX instead spins RF out of jab range.
  if (self.state==='RSI_COMBO_X' && held.includes('X') && self.wayOfSword?.state===1 &&
      self.wayOfSword.point>=1600 && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
      self.lineId===foe.lineId && foe.grounded && dx>0 && dx<=100 &&
      (self.x-edge(-face))*face<=320 && (edge(face)-foe.x)*face>=450) return [];
  // Repeating the spin pushes knockdown past 80 before the next jab
  // string can reach ZZZX. Release X and let the sweep clear the meter.
  if (self.state==='ESI_COMBO_SGM_XX_DOWN_X_START' && self.wayOfSword?.state===1 &&
      self.wayOfSword.point>=1250 && foe.grounded && self.lineId===foe.lineId &&
      foe.state==='RSI_DAMAGE_BIG_BACK' && dx>0 && dx<155 && wall(face) &&
      (edge(face)-foe.x)*face<150 && held.includes('X')) return [];
  if (self.wayOfSword?.state!==0 || foe.grounded || foe.hitStop || self.canNotAttackTime>0 ||
      previous.includes('X') || held.some(k=>k!=='LEFT' && k!=='RIGHT' && k!=='UP')) return null;
  // Start 66X while a fast jump from the shelf below is still rising.
  // The launcher reaches below the floor before RF can turn above it.
  if (self.state==='RSI_DASH' && foe.state==='RSI_DASH_JUMP' &&
      foe.facing===face && foe.vx*face>=1000 && self.vx*face>=700 &&
      foe.vy>=2050 && foe.vy<=2250 && height>=-430 && height<=-380 &&
      dx>=160 && dx<=220 && (edge(face)-foe.x)*face>=175) {
    const lower=surfaceBelow(map,foe.x,foe.y,foe.z,22);
    if (lower && normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
        lower.lineId!==self.lineId && Math.abs(lower.end[1]-lower.start[1])<=5)
      return ['X'];
  }
  // Cut into an approaching rise before stepping off the shelf.
  if (self.state==='RSI_DASH' && foe.facing===-face && foe.vx*face< -400) {
    const room=(edge(face)-self.x)*face;
    const rising=foe.state==='RSI_JUMP_UP' && foe.vy>=1150 && foe.vy<=1320 &&
      height>=-255 && height<=-195 && dx>=180 && dx<=250 && room>=55 && room<=110;
    // After Shadow Step RF can fall back toward the lip. Intercept
    // before the descent carries him past the standing X hit box.
    const falling=foe.state==='RSI_JUMP_DOWN' && foe.vy>=-550 && foe.vy<=-440 &&
      height>=-60 && height<=-35 && dx>=245 && dx<=285 && room>=95 && room<=130;
    if (!rising && !falling) return null;
    const ramp=surfaceBelow(map,foe.x,foe.y,foe.z,22);
    if (normalFloor(ramp) && ramp.lineId===foe.lastTouchLineId &&
        (ramp.end[1]-ramp.start[1])*face>0) return ['X'];
  }
  // A vertical descent just inside a closed wall gives standing X
  // time to turn around and meet RF before he lands.
  if (self.state==='RSI_WALK' && foe.state==='RSI_JUMP_DOWN' && foe.facing===-face &&
      foe.lastTouchLineId===self.lineId && Math.abs(foe.vx)<30 && foe.vy<=-800 && foe.vy>=-950 &&
      dx>=-165 && dx<=-125 && height>=245 && height<=285 && wall(-face) &&
      (foe.x-edge(-face))*face<135) return [face>0?'LEFT':'RIGHT','X'];
  return null;
}
