import {sourceScaledSpeed} from './speed-attributes.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {retreatLane} from './sparring-armor-run.mjs';

const side=dir=>dir>0?'RIGHT':'LEFT';

// The first reversed input consumes one more tick of outward travel before
// normal jump steering takes over. Aim inside the shelf, not at its lip.
function turnInset(self,run,profile,wait) {
  const {dir,shelf}=run,p=profile?.physics,ref=profile?.referenceSemantics;
  if (!p || !ref || ![p.WALK_SPEED,p.JUMP_SPEED,p.RELOAD_ACCEL,p.G_ACCEL,p.MAX_G_SPEED,
      ref.lineRadius,ref.dashJumpAdditionalGravityMultiplier,self.stats?.moveSpeedMultiplier,
      self.stats?.jumpSpeedMultiplier].every(Number.isFinite)) return -Infinity;
  const walk=sourceScaledSpeed(p.WALK_SPEED,self.stats.moveSpeedMultiplier)-p.RELOAD_ACCEL/60;
  const jump=sourceScaledSpeed(p.JUMP_SPEED,self.stats.jumpSpeedMultiplier);
  const g=p.G_ACCEL/60;
  let {x,y,vy}=self;
  if (wait) {
    x+=self.vx/60;
    vy-=g*(1+ref.dashJumpAdditionalGravityMultiplier);
    y+=vy/60;
  }
  x+=(self.vx-dir*p.RELOAD_ACCEL/60)/60;
  y+= (vy-g*(1+ref.dashJumpAdditionalGravityMultiplier))/60;
  vy=Math.min(jump,vy-g*(1+ref.dashJumpAdditionalGravityMultiplier));
  for(let i=0;i<60;i++){
    vy=Math.max(p.MAX_G_SPEED,vy-g);
    x-=dir*walk/60;
    y+=vy/60;
    if (vy<0 && y<=shelf.start[1]+ref.lineRadius)
      return Math.min(x-shelf.start[0],shelf.end[0]-x);
  }
  return -Infinity;
}

function returnShelf(map,floor,dir,z) {
  const [x,y]=dir>0?floor.end:floor.start;
  const platform=d=>surfaceBelow(map,x-dir*d,y+350,z,25);
  const deck=platform(600);
  return normalFloor(deck) && deck===platform(750) && Math.abs(deck.end[1]-deck.start[1])<=6 &&
    deck.start[1]-y>160 && deck.start[1]-y<310 ? deck : null;
}

// When the better-funded defender rushes out of wake-up protection,
// keep the lead until a return jump can land above the chase.
export function createGmPursuitTurn(combatProfile) {
  let run,protectedAt=-Infinity;
  function reset(){run=null;protectedAt=-Infinity;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (!map?.lines || !combatProfile || foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.superArmor || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE') || Math.abs(self.z-foe.z)>25) return reset();
    const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
    if (!run) {
      if (foe.invincible && foe.state==='RSI_DASH_JUMP' && foe.vx*dir>0) protectedAt=frame;
      if (frame-protectedAt>1 || self.state!=='RSI_DASH' || !self.grounded || self.facing!==dir ||
          gap<400 || gap>1050 || foe.mp<160 || foe.mp-self.mp<45 || foe.state!=='RSI_DASH_JUMP' ||
          foe.vx*dir<=self.vx*dir || foe.lastTouchLineId!==self.lineId || self.canNotJumpTime>0 ||
          previous.includes('UP') || held.length!==1 || held[0]!==side(-dir)) return null;
      const lane=retreatLane(map,self,dir);
      if (!lane || lane.linked || lane.reach<900 || Math.abs(lane.origin.start[1]-lane.origin.end[1])>6) return null;
      const shelf=returnShelf(map,lane.origin,dir,self.z);
      if (!shelf) return null;
      run={map,dir,shelf,floor:lane.origin,start:frame};
    }
    if (run.map!==map || dir!==run.dir || frame-run.start>210 || gap>1500 || foe.skillId!=null ||
        foe.state.startsWith('RSI_DAMAGE') || foe.y>run.floor.start[1]+420) return reset();
    // A single released direction is also the middle of a double tap.
    // Wait for sustained braking before concluding that the chase ended.
    run.braking=foe.vx*dir>0 ? 0 : (run.braking??0)+1;
    const room=((dir>0?run.floor.end:run.floor.start)[0]-self.x)*dir;
    if (!self.grounded) {
      if (self.state!=='RSI_DASH_JUMP' || self.vx*dir<=0 || room<=50) return reset();
      if (room<500 && self.vy>0) {
        const profile=combatProfile(self),margin=Math.abs(self.vx)/60;
        if (turnInset(self,run,profile,false)>=margin && turnInset(self,run,profile,true)<margin) {
          reset();
          return [side(-dir)];
        }
      }
      return [side(dir)];
    }
    if (self.lineId!==run.floor.lineId || room<120 || self.state!=='RSI_DASH' || self.facing!==dir ||
        self.canNotJumpTime>0 || previous.includes('UP') || (gap>950 && run.braking>=6)) return reset();
    return [side(dir),'UP'];
  }
  return {keys,reset};
}
