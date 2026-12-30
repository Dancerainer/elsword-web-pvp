import {retreatArc} from './sparring-armor-standoff.mjs';

// Two lake paths can overlap on screen while still being hundreds of
// units apart in depth. A knight on the upper path cannot drop through
// every seam. Follow the lower path instead of waiting under the bend.
export function lakeStep(self,foe,map,previous) {
  if (foe.professionId!=='LK' || !foe.superArmor || self.superArmor || !self.grounded ||
      self.state!=='RSI_WAIT' || self.hp<=0 || foe.hp<=0 || self.worldStop || foe.worldStop ||
      self.inputLock || self.hitStop || self.buffControls?.inputBlock || self.skillId!=null ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || foe.state.startsWith('RSI_DAMAGE_'))
    return null;
  const dx=self.x-foe.x,dz=self.z-foe.z,rise=foe.y-self.y;
  const distance=Math.hypot(dx,dz);
  if (Math.abs(dz)<120 || rise< -145 || distance>1350) return null;
  const line=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!line) return null;
  const x=line.end[0]-line.start[0],z=line.end[2]-line.start[2];
  if (Math.abs(z)<x*.7 || Math.abs(z)<120) return null;
  // Project the separation onto the walkable segment. A retreat
  // across its crest can continue onto a connected steeper slope.
  const dir=Math.sign(dx*x+dz*z),away=dir>0?'RIGHT':'LEFT';
  const reach=retreatArc(map,self,dir,.48)?.reach??0;
  if (reach<300 || distance>900) {
    return retreatArc(map,self,-dir,.48)?.reach>=400 ? [dir>0?'LEFT':'RIGHT'] : null;
  }
  if (!self.canNotJumpTime && !self.buffControls?.jumpBlock && !previous.includes('UP') &&
      rise<180 && reach>=520) return [away,'UP'];
  return [away];
}
