import {isBungee,isPortal} from './map-mechanics.mjs';
import {retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

const horizontal=side=>side>0?'RIGHT':'LEFT';

const stillAbove=foe=>foe.grounded && foe.superArmor &&
  (foe.state==='ESSI_SWORD_WAIT' || foe.state==='RSI_WAIT');

// Use the last bit of floor under a closed shelf while protected after
// wakeup. Turning on a high deck or at an open edge is a different move.
function wallStep(self,foe,map,floor) {
  if (!self.invincible || !(self.forceInvincible>0) || !stillAbove(foe) ||
      foe.y-self.y<420 || foe.y-self.y>525 || Math.abs(self.z-foe.z)>20) return null;
  const gap=Math.abs(self.x-foe.x),side=Math.sign(self.x-foe.x);
  if (gap<150 || gap>310) return null;
  const top=map.lines.find(l=>l.lineId===foe.lineId);
  const level=l=>l && normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 &&
    Math.abs(l.start[2]-l.end[2])<20;
  if (!level(floor) || !level(top) || top.start[0]>self.x || top.end[0]<self.x) return null;
  const edge=side>0?'end':'start',wall=map.bounds?.[side>0?'max':'min']?.[0];
  if (!Number.isFinite(wall) || Math.abs(floor[edge][0]-wall)>3 ||
      Math.abs(top[edge][0]-wall)>3) return null;
  const room=(wall-self.x)*side;
  return room>=30 && room<=85 ? {side,line:self.lineId,top:foe.lineId} : null;
}

// Only fill a sustained gap in neutral inputs. RF may still be protected
// after standing up. Take the available movement time before armor closes in.
export function createRfStandoffStep() {
  let still=0,last,move;
  function reset() {still=0;move=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (last+1!==tick) reset();
    last=tick;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.worldStop || self.hitStop || foe.worldStop || foe.hitStop || self.inputLock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        foe.invincible || foe.forceInvincible>0 ||
        self.state.startsWith('RSI_DAMAGE') || foe.state.startsWith('RSI_DAMAGE') ||
        held.length) return reset();
    const dx=foe.x-self.x,dz=foe.z-self.z,gap=Math.hypot(dx,dz),height=self.y-foe.y;
    if (!move) {
      if (!self.grounded || self.state!=='RSI_WAIT' || Math.abs(self.vx)>2 || self.canNotJumpTime>0 ||
          !foe.superArmor && Math.abs(dz)<900 || gap<200 && Math.abs(height)<190) return reset();
      const committed=foe.state==='RSI_JUMP_DOWN' && height<0 || foe.state.includes('COMBO');
      if (++still<(Math.abs(height)>650?10:committed?14:12)) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      // Keep the portal timer running. Walking in from the exposed lip
      // is safe only on a broad trigger with the foe on a distant lane.
      if (floor && isPortal(floor)) {
        if (self.mapMechanics?.portalLineId!==self.lineId || Math.abs(dz)<=900 ||
            still<12 || floor.end[0]-floor.start[0]<=300) return null;
        const center=(floor.start[0]+floor.end[0])*.5;
        if (Math.abs(center-self.x)<100) return reset();
        move={map,start:tick,portal:floor.lineId,side:Math.sign(center-self.x),center};
        return [horizontal(move.side)];
      }
      if (!floor || !normalFloor(floor)) return reset();
      // A straight deck already has a reversing V jump. Keep its
      // release frames intact unless the opponent is down in a pit.
      const bend=Math.abs(floor.end[2]-floor.start[2])>.1*Math.abs(floor.end[0]-floor.start[0]);
      const pit=gap>850 && isBungee(map.lines.find(l=>
        l.lineId===(foe.mapMechanics?.bungeeLineId??foe.lineId??foe.lastTouchLineId)));
      if (!bend && Math.abs(dz)<100 && !pit) {
        const step=wallStep(self,foe,map,floor);
        if (!step) return reset();
        move={...step,map,start:tick};
        still=0;
        return [horizontal(step.side)];
      }
      const dir=Math.sign(dx)||self.facing;
      const away=retreatArc(map,self,-dir,.45),toward=retreatArc(map,self,dir,.45);
      if (!away || !toward) return reset();
      // Back off along joined ground. If an overhead pursuer has us
      // pinned against the lip, pass underneath before the descent.
      // With no runout or a large height advantage, fake the jump in place.
      const approach=foe.state!=='RSI_JUMP_DOWN' && height< -220 && away.reach<85 && toward.reach>=300;
      const side=approach?dir:-dir,room=approach?toward.reach:away.reach;
      const vertical=room<300 && Math.abs(height)>210 || height>650;
      if (!vertical && room<300) return reset();
      move={map,start:tick,side,vertical};
      still=0;
    }
    if (move.map!==map || tick-move.start>18) return reset();
    const age=tick-move.start,key=horizontal(move.side);
    if (move.top!=null) {
      if (!self.grounded || move.line!==self.lineId || move.top!==foe.lineId ||
          !stillAbove(foe) || age>=7 || !['RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
      return [key];
    }
    if (move.portal!=null) {
      if (move.portal!==self.lineId || self.mapMechanics?.portalLineId!==move.portal ||
          (move.center-self.x)*move.side<35 || age>11 || self.state!=='RSI_WALK') return reset();
      return [key];
    }
    if (!self.grounded) {
      if (!['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return reset();
      return ['DOWN'];
    }
    if (move.vertical) {
      if (age) return reset();
      return ['UP'];
    }
    if (age>4 || !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
    if (self.state==='RSI_DASH' && !previous.includes('UP')) return [key,'UP'];
    return age===1?[]:[key];
  }
  return {keys,reset};
}
