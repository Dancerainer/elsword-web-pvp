import {lineMotionBasis} from './map-mechanics.mjs';
import {raisedExit,retreatArc} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';

const key=dir=>dir>0?'RIGHT':'LEFT';

// A dash jump travels much farther than a standing jump. Recheck the
// lane on every landing, including the tangent at a change of depth.
function stepAhead(map,self,dir,lane) {
  if (lane.reach>=270) return false;
  if (raisedExit(map,[...lane.lines].at(-1),dir,400)) return true;
  const [x,,z]=lineMotionBasis(self,map).direction;
  const at=d=>surfaceBelow(map,self.x+dir*d*x,self.y+370,self.z+dir*d*z,30);
  return [0,170,330].some(d=>{
    const step=at(d);
    return normalFloor(step) && step.start[1]-self.y>145 &&
      Math.abs(step.start[1]-step.end[1])<10 && (step===at(d+95) || step===at(d-95));
  });
}

// A shorter runway can still lead onto the start of a lower lane.
function dropAhead(map,lane,dir) {
  const end=[...lane.lines].at(-1);
  const [x,y,z]=dir>0?end.end:end.start;
  if ((dir>0?end.nextLine:end.beforeLine)!==-1) return false;
  return map.lines.some(floor=>{
    if (!normalFloor(floor)) return false;
    const [a,h,b]=dir>0?floor.start:floor.end;
    return Math.hypot(a-x,b-z)<10 && y-h>=150 && y-h<=290 &&
      retreatArc(map,{lineId:floor.lineId,x:a,z:b},dir)?.reach>=300;
  });
}

// A rising launch is normally the cue for 82X. Endurance can arm
// between ZZXX and the jump while GM still looks like a juggle target.
export function createLaunchRetreat() {
  let run, brake;
  function reset() { run=null; brake=null; return null; }
  function keys(self,foe,map,tick,previous,handOff=false) {
    if (!hasEndurance(foe) || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.state.startsWith('RSI_DAMAGE') || self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !map?.lines) return reset();
    // An outward key can alternate between Dash and Dash End without
    // ever clearing the inward facing at the foot of a tall shelf.
    const prior=brake;
    brake=!run && self.professionId==='RF' && self.state==='RSI_DASH_END' && self.grounded ?
      {map,tick,x:self.x,facing:self.facing,line:self.lineId} : null;
    const stalled=!run && prior?.tick===tick-1 && prior.map===map && prior.line===self.lineId &&
      prior.facing===self.facing && (self.x-prior.x)*self.facing>=0 && self.state==='RSI_DASH' &&
      self.grounded && foe.grounded && foe.y-self.y>350 && foe.y-self.y<650 &&
      self.facing===Math.sign(foe.x-self.x) && previous.includes(key(-self.facing)) &&
      Math.abs(self.x-foe.x)<800 && Math.abs(self.z-foe.z)<25;
    if (!run && !handOff && !stalled && self.state!=='RSI_COMBO_ZZXX') return null;
    const away=Math.sign(self.x-foe.x)||run?.side;
    const span=Math.hypot(self.x-foe.x,self.z-foe.z);
    const lane=self.grounded && retreatArc(map,self,away);
    if (stalled && lane?.reach>=1300) run={map,start:tick,last:tick-1};
    if (handOff && !run && self.grounded && lane && away) run={map,start:tick,last:tick-1};
    if (!run) {
      if (!lane || !away || self.professionId!=='RF' || self.state!=='RSI_COMBO_ZZXX' || foe.grounded ||
          foe.state!=='RSI_DAMAGE_AIR_UP' || self.facing!==-away ||
          self.lineId!==foe.lastTouchLineId || span>210) return null;
      if (lane.reach<650 && !(lane.reach<=240 && raisedExit(map,[...lane.lines].at(-1),away,400))) return null;
      run={map,start:tick,last:tick-1};
    }
    if (map!==run.map || tick!==run.last+1 || tick-run.start>480 ||
        Math.abs(self.y-foe.y)>1300 || (self.grounded && !lane)) return reset();
    run.last=tick;
    run.side=away;
    if (self.grounded) run.takeoffY=self.y;
    if (run.cross) {
      if (!self.grounded) return [key(run.cross.side)];
      if (tick===run.cross.tick+1 && self.state==='RSI_WALK' && self.canNotJumpTime<=0) return [key(run.cross.side),'UP'];
      run.cross=null;
    }
    if (self.professionId==='GM' && self.grounded && self.state==='RSI_JUMP_LANDING' &&
        self.canNotJumpTime<=0 && !previous.includes('UP') &&
        !foe.grounded && foe.vy<0 && span<410 && self.y-foe.y>75 && self.y-foe.y<245 &&
        Math.abs(foe.z-self.z)<25) {
      // Cross above the falling pursuit only if both the next shelf
      // and the lower fallback are supported in this lane.
      const [ax,,az]=lineMotionBasis(self,map).direction;
      const top=d=>surfaceBelow(map,self.x-away*d*ax,self.y+315,self.z-away*d*az,25);
      const step=top(340);
      const low=surfaceBelow(map,self.x,self.y,self.z,25);
      if (normalFloor(step) && step===top(410) && step.start[1]-self.y>=170 &&
          Math.abs(step.start[1]-step.end[1])<10 && normalFloor(low) &&
          Math.abs(low.start[1]-low.end[1])<10 && self.y-low.start[1]>390 && self.y-low.start[1]<540 &&
          retreatArc(map,{lineId:low.lineId,x:self.x,z:self.z},-away)?.reach>=1200) {
        run.turn=null;
        run.cross={tick,side:-away};
        return [key(-away),'UP'];
      }
    }
    if (run.turn) {
      if (!self.grounded) {
        // Keep the initial rise vertical against a fast airborne pursuit.
        // Reversing on takeoff would drift straight into the jumping slash.
        const {fast,y,side}=run.turn;
        return [key(fast && self.state==='RSI_DASH_JUMP' && self.vy>0 && self.y-y<125 ? side : -side)];
      }
      if (tick-run.turn.start===1 && self.state==='RSI_WALK') return [key(-run.turn.side),'UP'];
      run.turn=null;
    }
    const jump=self.canNotJumpTime<=0 && !previous.includes('UP');
    const wall=lane && lane.reach<700 && !map.lines.some(l=>normalFloor(l) &&
      ((away>0 ? l.end : l.start)[0]-self.x)*away>lane.reach+10);
    if (lane && lane.reach<700 && (wall && lane.reach>=270 && foe.vx*away>1000 ||
        span>550 && self.y-foe.y<600 && dropAhead(map,lane,away))) {
      if (jump && self.state==='RSI_DASH' && self.facing===away) return [key(away),'UP'];
    } else if (lane && lane.reach<270) {
      if (stepAhead(map,self,away,lane)) {
        if (jump && self.state==='RSI_DASH' && self.facing===away) return [key(away),'UP'];
      } else if (lane.reach<105 && jump) {
        run.inward=true;
        // On a diagonal, the first frames of the pursuer's jump
        // are a better warning than horizontal speed alone.
        const closing=foe.vx*away;
        const chase=closing>1100 || (closing>650 && foe.state==='RSI_DASH_JUMP' && foe.vy>1800);
        run.turn={start:tick,side:away,y:self.y,fast:span>630 && chase && Math.abs(self.y-foe.y)<300};
        return [key(-away),'UP'];
      }
    }
    // Catch the inside step before a full dash jump overshoots it.
    if (self.professionId==='GM' && !self.grounded && self.state==='RSI_DASH_JUMP' &&
        self.facing===away && self.vx*away>1000 && self.vy>0 &&
        !self.downForce && !previous.includes('DOWN') && span<1200) {
      const shelf=surfaceBelow(map,self.x,self.y,self.z,25);
      const bottom=shelf && surfaceBelow(map,self.x,shelf.start[1],self.z,25);
      if (normalFloor(bottom) && normalFloor(shelf) && self.y-shelf.start[1]<45 &&
          shelf.start[1]-run.takeoffY>150 && Math.abs(shelf.start[1]-shelf.end[1])<10 &&
          Math.abs(bottom.start[1]-bottom.end[1])<10 &&
          Math.abs(shelf.start[1]-bottom.start[1]-240)<12 &&
          (bottom[away>0?'end':'start'][0]-self.x)*away<800 &&
          (shelf[away>0?'end':'start'][0]-self.x)*away>=90) return [key(away),'DOWN'];
    }
    // Leave room for a wake-up roll before closing back in.
    if (span>1450) run.inward=true;
    if (span<1100) run.inward=false;
    const dir=run.inward?-away:away;
    if (stalled && jump && self.facing!==dir &&
        previous.includes(key(dir)) && dir===away && lane?.reach>=1300) return [key(dir),'UP'];
    if (self.grounded && self.state==='RSI_WALK' && previous.includes(key(dir))) return [];
    if (jump && self.grounded && self.state==='RSI_DASH' && self.facing===dir &&
        (dir===away?lane:retreatArc(map,self,dir))?.reach>=700) return [key(dir),'UP'];
    return [key(dir)];
  }
  return {keys,reset};
}
