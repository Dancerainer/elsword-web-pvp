import {protection,retreatArc} from './sparring-armor-standoff.mjs';

const key=d=>d>0?'RIGHT':'LEFT';
const freeGround=p=>p.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH',
  'RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING'].includes(p.state);
const hurt=p=>p.hp<=0 || p.knockdown?.activated || p.manaBreak?.pendingDown ||
  p.manaBreak?.active || p.state.startsWith('RSI_DAMAGE_');
const navKeys=new Set(['LEFT','RIGHT','UP','DOWN']);

// Both timed armors can be active for several seconds. Treat that
// overlap as an opportunity to trade, with room to leave before expiry.
// Brief armor on a command or a guard does not start a pursuit.
export function createArmorDuel() {
  let last,foeId,hop,linked;
  function reset() {last=foeId=hop=linked=null;return null;}
  function keys(self,foe,map,frame,previous,held,cast,approach,events) {
    if (self.superArmor && foe.superArmor && events.some(e=>e.type==='hit' &&
        e.actorId===self.id && e.targetId===foe.id && e.origin?.state===self.state &&
        e.amount>0 && !e.guarded && !e.countered)) linked=self.stateSerial;
    if (!self.superArmor || !foe.superArmor || !map?.lines ||
        (foe.professionId!=='LK' && foe.professionId!=='GM') ||
        self.skillId!=null || self.inputLock || self.buffControls?.inputBlock ||
        self.worldStop || foe.worldStop ||
        hurt(self) || hurt(foe) || self.invincible || foe.invincible || foe.forceInvincible>0)
      return reset();
    const mine=protection(self),theirs=protection(foe);
    if (!(mine>0 && theirs>0)) return reset();
    if (last!==frame-1 || foeId!==foe.id) reset();
    last=frame;
    foeId=foe.id;
    if (self.hitStop || foe.hitStop) return null;
    const dx=foe.x-self.x,dy=foe.y-self.y,dir=Math.sign(dx)||self.facing;
    const gap=Math.hypot(dx,foe.z-self.z),face=dir===self.facing;
    const aligned=Math.abs(foe.z-self.z)<=45 || gap<=150;
    const moving=held.every(k=>navKeys.has(k));
    // A drop against a funded opponent needs more time to recover
    // than a ground exchange. Keep the high route while it is safe.
    const highGround=self.grounded && dy< -210 && gap<550;
    const loaded=foe.mp>=100 || (foe.awakening?.orbs>0 && !foe.awakening.remaining);
    const vulnerable=mine<=(highGround && loaded && foe.grounded?1.5:1.05) && theirs>mine+.12;
    const caution=mine<.5 && theirs>=mine && gap>320;
    const risk=vulnerable || caution || (self.hp<self.hpMax*.14 && mine<theirs-.45);
    const attack=!self.canNotAttackTime && !self.buffControls?.attackBlock;
    const jump=!self.canNotJumpTime && !self.buffControls?.jumpBlock;
    const near=aligned && dy>=-100 && dy<=135;
    const forward=key(dir);
    const pursuit=!risk && mine>1.75 && theirs>1.25 && aligned && face &&
      foe.state==='RSI_DASH_JUMP' && !foe.grounded && foe.vx*dir>650 && foe.skillId==null;
    // Holding the opposite direction through Dash End can re-arm
    // the old dash. Release it once before changing facing.
    if (moving && self.state==='RSI_DASH_END' &&
        self.facing!==(risk?-dir:dir) && self.vx*self.facing>500 &&
        previous.includes(key(-self.facing))) return [];
    if (hop && previous.includes('DOWN') && self.state==='RSI_DASH_JUMP' && jump) {
      const run=hop;
      hop=null;
      return [key(run),'UP'];
    }
    hop=null;
    const air=!self.grounded && ['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state);
    if (air && moving && !risk && aligned) {
      const projected=gap+(foe.vx-self.vx)*dir*.07;
      const high=dy+(foe.vy-self.vy)*.07;
      // Both a fast fall and the opening slash lose dash speed. Wait
      // for the arcs to meet before swinging at the tip of the blade.
      if (pursuit && self.state==='RSI_DASH_JUMP' && gap>165 && dy>=-180 &&
          (gap>210 || self.vy>0 && Math.abs(high)>35)) return [forward];
      if (face && attack && !previous.includes('Z') && gap<=320 && projected>=-40 &&
          projected<=170 && high>=-155 && high<=145) return [forward,'Z'];
      if (dy< -135 && self.vy>-850 && gap<440 && !previous.includes('DOWN'))
        return [forward,'DOWN'];
      if (gap>155 && (gap<440 || !face || dy>95 || self.state!=='RSI_DASH_JUMP'))
        return [forward];
    }
    if (self.state==='RSI_DASH_JUMP' && !self.grounded && moving && face && jump &&
        gap>425 && !risk && self.vy>0 && !self.downForce && aligned && Math.abs(dy)<110) {
      hop=dir;
      return [forward,'DOWN'];
    }
    if (!freeGround(self)) {
      // Link a confirmed hit while there is time to recover. Save
      // the last part of the buff for leaving or covering the exit.
      if (linked===self.stateSerial && !risk && mine>1.35 && face && near && gap<205 && moving) {
        if (self.state==='RSI_COMBO_Z' || self.state==='RSI_COMBO_ZZ' || self.state==='ESI_COMBO_ZZ')
          return previous.includes('Z')?[]:['Z'];
        if (self.state==='RSI_COMBO_X' || self.state==='ESI_COMBO_X')
          return previous.includes('X')?[]:['X'];
      }
      // The opening dash slash already committed. Follow it only while
      // there is still a target in the lane.
      if (face && near && gap<215 && self.state==='RSI_DASH_COMBO_Z' && !risk &&
          moving && !previous.includes('X')) return ['X'];
      return null;
    }
    if (!moving) return null;
    const away=-dir;
    if (risk) {
      const budget=self.manaBreak?.minimumCharge??100;
      // Spend a stop only when it can reach and leave break MP. The
      // shorter armor should run out during the disengage, not on contact.
      if (attack && near && face && foe.skillId==null && theirs<=1.8 && gap<=315) {
        const stop=cast(self,'sonic',budget,100);
        if (stop) return stop;
      }
      const back=retreatArc(map,self,away);
      const lane=back && back.reach>255;
      if (lane && gap<820) {
        if (self.state==='RSI_DASH' && self.facing===away) {
          if (jump && gap<410 && back.reach>470) return [key(away),'UP'];
          return [key(away)];
        }
        return previous.includes(key(away))?[]:[key(away)];
      }
      // At a high lip, a forward jump carries the landing into the
      // pursuer's range. Brake the walk first so Up starts a vertical
      // feint without renewing a buffered dash over the lower lane.
      if (back && highGround && jump) {
        if (self.state==='RSI_WALK' || previous.includes('UP')) return [];
        return ['UP'];
      }
      if (jump && !previous.includes('UP') && gap<550) return [forward,'UP'];
      return null;
    }
    // Match a rising dash jump over connected ground. Starting from
    // the lip is too late to swing at a runner bound for a higher lane.
    if (pursuit && self.state==='RSI_DASH' && jump && !previous.includes('UP') &&
        gap>=155 && gap<=650 && dy>50 && dy<=265 && foe.vy>900) {
      const runway=retreatArc(map,self,dir);
      if (runway?.reach>=gap+45 && runway.lines.has(map.lines.find(l=>l.lineId===foe.lastTouchLineId)))
        return [forward,'UP'];
    }
    if (aligned && gap<285 && dy>135 && dy<395 && face && jump &&
        !previous.includes('UP') && !foe.skillId) return [forward,'UP'];
    if (near && attack && face && foe.skillId==null) {
      const dash=self.state==='RSI_DASH';
      const closing=foe.vx*dir<-250;
      const reach=dash?(closing?310:235):(closing?225:155);
      if (gap<=reach) {
        // X commands build the blue side. At contact use the faster
        // opener when the opponent is already swinging.
        const swing=foe.state.includes('COMBO') && foe.animationTime<.22;
        const first=dash && self.professionId==='LK' && swing?'Z':
          self.wayOfSword?.state!==2 && !swing?'X':'Z';
        return previous.includes(first)?[]:[first];
      }
    }
    const path=retreatArc(map,self,dir);
    if (!aligned || Math.abs(dy)>130 || !path ||
        (!path.lines.has(map.lines.find(l=>l.lineId===foe.lineId)) && path.reach<gap)) {
      return approach(self,foe,map,dx,dy);
    }
    if (self.state==='RSI_DASH' && face) {
      if (gap>520 && path.reach>420 && jump && !previous.includes('UP')) return [forward,'UP'];
      return [forward];
    }
    if (self.buffControls?.dashBlock || gap<165 || !face) return [forward];
    return previous.includes(forward)?[]:[forward];
  }
  return {keys,reset};
}
