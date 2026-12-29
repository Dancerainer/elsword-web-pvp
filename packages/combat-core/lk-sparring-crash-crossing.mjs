import {sourceScaledSpeed} from './speed-attributes.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatLane} from './sparring-armor-run.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';
const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8;

// Predict the dash jump before giving up the upper deck. Require clearance
// on approach and on descent, plus room to run out behind a committed rush.
// These are steering margins, not the hitbox or range of the screen stop.
function canCross(self,foe,map,profile,target) {
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  const p=profile?.physics,ref=profile?.referenceSemantics,stats=self.stats;
  const reach=(profile?.body?.UNIT_WIDTH+target?.body?.UNIT_WIDTH)/2;
  if (!(reach>0 && target?.body?.UNIT_HEIGHT>0) || !p || !ref || !stats || gap<550 || ![p.RUN_SPEED,p.RELOAD_ACCEL,p.DASH_JUMP_SPEED,
      p.G_ACCEL,p.MAX_G_SPEED,ref.dashJumpHorizontalMultiplier,ref.dashJumpAdditionalGravityMultiplier,
      stats.moveSpeedMultiplier,stats.jumpSpeedMultiplier].every(Number.isFinite)) return false;
  const upper=map.lines.find(line=>line.lineId===self.lineId);
  if (!flat(upper) || (dir>0?upper.nextLine:upper.beforeLine)!==-1) return false;
  const room=((dir>0?upper.end:upper.start)[0]-self.x)*dir;
  if (room<0 || room>self.vx*dir*5/60) return false;
  const lower=clearDropDeck(map,upper,dir,gap-room+200,25);
  if (!flat(lower) || lower.lineId!==foe.lineId || !(retreatLane(map,foe,dir)?.reach>=700)) return false;
  const run=sourceScaledSpeed(p.RUN_SPEED,stats.moveSpeedMultiplier);
  const vx=sourceScaledSpeed(run,ref.dashJumpHorizontalMultiplier)-p.RELOAD_ACCEL/60;
  const gravity=p.G_ACCEL*(1+ref.dashJumpAdditionalGravityMultiplier);
  let dx=self.vx*dir/60,y=self.y,vy=sourceScaledSpeed(p.DASH_JUMP_SPEED,stats.jumpSpeedMultiplier);
  let clear=false;
  for (let n=0;n<60;n++) {
    vy=Math.max(p.MAX_G_SPEED,vy-gravity/60);
    dx+=vx/60;
    y+=vy/60;
    if (vy<=0 && surfaceBelow(map,self.x+dir*dx,y+45,self.z,25)!==lower) return false;
    if (!clear && gap-dx<=reach) clear=y-foe.y>target.body.UNIT_HEIGHT;
    if (y<=foe.y) return clear && dx>gap;
  }
  return false;
}

export function createLkCrashCrossing(combatProfile) {
  let jump;
  function reset(){jump=null;return null;}
  function keys(self,foe,map,frame,previous,held,cast) {
    if (foe.professionId!=='RF' || !map?.lines || self.hp<=0 || foe.hp<=0 || self.superArmor ||
        self.skillId!=null || self.hitStop>0 || self.inputLock>0 || self.state.startsWith('RSI_DAMAGE') ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>=25) return reset();
    if (!jump) {
      if (self.state!=='RSI_DASH' || !self.grounded || !self.facing || self.canNotJumpTime>0 ||
          self.worldStop>0 || previous.includes('UP') || held.length!==1 || held[0]!==key(self.facing) ||
          !(self.mp<self.manaBreak?.minimumCharge) || !foe.grounded || foe.state!=='RSI_WAIT' ||
          foe.superArmor || foe.invincible || foe.skillId!=null || !(self.y>foe.y) ||
          foe.cooldowns?.[24010]>0 || foe.buffControls?.skillBlock) return null;
      const crash=foe.loadout?.find(s=>s?.skillId===24010);
      if (!crash || foe.mp<(crash.branchId==='memo-64'?80:crash.branchId==='memo-56'?120:100) ||
          cast(self,'roll') || !canCross(self,foe,map,combatProfile?.(self),combatProfile?.(foe))) return null;
      jump={dir:self.facing,map,start:frame};
      return [key(jump.dir),'UP'];
    }
    if (map!==jump.map || frame-jump.start>160) return reset();
    if (foe.skillId!==24010) {
      if (self.grounded || foe.skillId!=null || !['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      return null;
    }
    // Keep the takeoff direction through the freeze. X order can reverse
    // while the knight cannot steer, even if he faces the attacker again.
    const dir=jump.dir,side=key(dir);
    if (self.grounded && ((self.x-foe.x)*dir>=1050 || !(retreatLane(map,self,dir)?.reach>=270))) return reset();
    if (self.worldStop>0) return null;
    return self.state==='RSI_WALK' && previous.includes(side) ? [] : [side];
  }
  return {keys,reset};
}
