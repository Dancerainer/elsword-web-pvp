import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// A confirmed 668Z can carry GM past several short, connected lines.
// The ordinary pickup waits for world depth to converge. On a bend
// that can leave enough time for GM to act on the first landing frame.
export function canCatchFallingBend(self,foe,map) {
  if (!map?.lines || !self.grounded || self.state!=='RSI_DASH' || self.animationTime>1/60 ||
      self.lineId==null || self.lineId===foe.lastTouchLineId || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || foe.professionId!=='GM' || foe.grounded ||
      foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.buffs?.some(b=>b.templateId===238) || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
      foe.vy> -760 || foe.vy< -1040 || Math.abs(foe.vx)>65) return false;

  const dx=(foe.x-self.x)*self.facing,depth=Math.abs(foe.z-self.z);
  if (dx<=0 || depth<45 || Math.hypot(dx,depth)>300) return false;
  const target=surfaceBelow(map,foe.x,foe.y,foe.z,25);
  if (!normalFloor(target) || target.lineId!==foe.lastTouchLineId) return false;
  const along=(foe.x-target.start[0])/(target.end[0]-target.start[0]);
  const y=target.start[1]+along*(target.end[1]-target.start[1]);
  // Dash Z needs twelve ticks. Check height relative to the defender's
  // landing surface, since the two fighters are on different segments.
  const delay=12/60, above=foe.y-y+(foe.vy-2000*delay)*delay;
  if (above<40 || above>100) return false;

  let line=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(line)) return false;
  let x=self.x,z=self.z,travel=0;
  const seen=new Set();
  while (line && !seen.has(line)) {
    seen.add(line);
    const [ex,ey,ez]=line===target?[foe.x,y,foe.z]:self.facing>0?line.end:line.start;
    if ((ex-x)*self.facing<0 || Math.abs(ey-self.y)>25) return false;
    travel+=Math.hypot(ex-x,ez-z);
    if (travel>300) return false;
    if (line===target) return travel>=210;
    line=joinedFloor(map,line,self.facing);
    x=ex; z=ez;
  }
  return false;
}
