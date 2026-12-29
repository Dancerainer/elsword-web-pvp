import {isPortal,lineMotionBasis} from './map-mechanics.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';

// X Crash takes five moving frames to freeze the fall. Too shallow a
// crossing can put the defender back on the shelf between pulses.
// Wait up to two frames, rechecking the fall before committing.
export function waitForCrashDrop(self,foe,map,direction,distance,height,dz) {
  if (!map?.lines || self.state!=='RSI_JUMP_LANDING' || self.animationTime>=2/60 ||
      self.vx*direction<=350 || self.facing!==direction || foe.grounded ||
      foe.state!=='RSI_JUMP_DOWN' || foe.vx*direction>=-350 || foe.vy>=-300 ||
      distance<360 || distance>500 || Math.abs(dz)<175 || height>=-20) return false;
  const fall=n=>height+n*foe.vy/60-2000*n*(n+1)/3600;
  const shallow=fall(5)>-85 && fall(7)<=-85;
  const [ax,,az]=lineMotionBasis(foe,map).direction;
  const x=foe.x+ax*foe.vx/12,z=foe.z+az*foe.vx/12;
  const shelf=surfaceBelow(map,x,self.y+25,z,25);
  if (Math.abs(az)<=.15 || !normalFloor(shelf) ||
      Math.abs(shelf.start[1]-self.y)>=5 || Math.abs(shelf.end[1]-self.y)>=5) return false;
  if (shallow) return true;
  // When the fall just reaches an open end, let the target travel
  // further in. Waiting until the blade is out cannot recover footing.
  const lip=shelf[direction>0?'end':'start'];
  const inside=((lip[0]-x)*ax+(lip[2]-z)*az)*direction;
  return inside>=0 && inside<39 && height>=-70 && !joinedFloor(map,shelf,direction);
}

const sideKey=side=>side>0?'RIGHT':'LEFT';

// From the portal's lower landing, look for a connected lane one step
// down with an uphill exit at the far end. Reject gaps and depth forks.
function underpass(map,lower,side) {
  const exit=side>0?'end':'start',entry=side>0?'start':'end';
  const step=(line,up)=>{
    const [x,y,z]=line[exit];
    return map.lines.find(l=>{
      if (!normalFloor(l)) return false;
      const [a,b,c]=l[entry],rise=(b-y)*up;
      return a===x && c===z && rise>=180 && rise<=275 && l.start[1]===l.end[1];
    });
  };
  const lane=new Set([lower.lineId]);
  let floor=step(lower,-1),run=0;
  while (floor && !lane.has(floor.lineId)) {
    if (floor.start[1]!==floor.end[1]) return null;
    lane.add(floor.lineId);
    run+=Math.hypot(floor.end[0]-floor.start[0],floor.end[2]-floor.start[2]);
    const next=joinedFloor(map,floor,side);
    if (!next && run>=1050) {
      const far=step(floor,1);
      if (!far || far.lineId===lower.lineId) return null;
      lane.add(far.lineId);
      // An intermediate ledge may catch the dash jump. Accept it only
      // when both edges are supported above the same flight path.
      for (const shelf of map.lines) {
        if (normalFloor(shelf) && [shelf.start,shelf.end].every(([x,y,z])=>
            y===lower.start[1] && lane.has(surfaceBelow(map,x,y,z,20)?.lineId))) lane.add(shelf.lineId);
      }
      // If GM pursues along the bottom, climb above her instead.
      // Require support for each tier all the way to the lower lane.
      const upper=new Set(lane);
      for (const shelf of map.lines.filter(normalFloor).sort((a,b)=>a.start[1]-b.start[1])) {
        if (shelf.start[1]<=far.start[1] || shelf.start[1]!==shelf.end[1]) continue;
        if ([shelf.start,shelf.end].every(([x,y,z])=>{
          const below=surfaceBelow(map,x,y,z,20);
          return upper.has(below?.lineId) && y-below.start[1]<=750;
        })) upper.add(shelf.lineId);
      }
      return {lane,upper,far:far.lineId,home:lower.lineId};
    }
    floor=next;
  }
  return null;
}

function runUnder(self,foe,route,side,previous) {
  if (self.grounded) {
    const supported=route.high?route.upper:route.lane;
    if (!supported.has(self.lineId) || Math.abs(self.x-foe.x)>1800) return null;
    // Change direction on the raised landing while the pursuer is
    // overhead. Stay low until we have passed the descending attack.
    if (self.lineId===route.far) {
      if ((self.x-foe.x)*side<380) return null;
      if (foe.y-self.y<360) {
        if (route.upper.size===route.lane.size) return null;
        route.high=true;
      }
      route.turned=true;
    } else if (route.turned && self.lineId===route.home) return null;
  }
  const dir=route.turned?-side:side,key=sideKey(dir);
  if (self.state==='RSI_WALK' && previous.includes(key)) return [];
  if (self.state==='RSI_DASH' && (!route.turned || route.high || (self.x-foe.x)*dir>180)) return [key,'UP'];
  return [key];
}

// A drop from a diagonal shelf still travels along its tangent. The target
// can be a blade's length ahead even with a large world-space depth gap.
export function createCrashDrop(strongIronBody) {
  let drop;
  function reset() {drop=null;return null;}
  function keys(self,foe,map,tick,previous,elapsed,events) {
    if (!drop && elapsed>8) return null;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
        self.buffControls?.inputBlock || foe.skillId!=null ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_')) return reset();
    if (!drop) {
      const high=self.y-foe.y;
      if (self.state!=='RSI_DASH_JUMP' || self.grounded || self.vy>=0 || self.vx*self.facing<850 ||
          high<140 || high>174 || !foe.grounded || foe.hitStop<.2 || !/^RSI_DAMAGE_BIG_/.test(foe.state) ||
          self.canNotAttackTime>0 || previous.includes('Z')) return null;
      const [ax,ay,az]=lineMotionBasis(self,map).direction;
      const dx=foe.x-self.x,dz=foe.z-self.z,reach=(dx*ax+dz*az)*self.facing;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const floor=map.lines.find(l=>l.lineId===foe.lineId);
      if (Math.abs(az)<.15 || Math.abs(ay)>.04 || Math.abs(az*dx-ax*dz)>25 || reach<145 || reach>185 ||
          !deck || !(normalFloor(deck) || isPortal(deck)) || !normalFloor(floor) || deck===floor) return null;
      const back=-self.facing;
      const rise=deck.start[1]-floor.start[1];
      const margin=Math.min(self.x-deck.start[0],deck.end[0]-self.x);
      // Horizontal movement can already be one step beyond the portal
      // when the falling dash enters blade range.
      const step=Math.abs(self.vx)/60;
      if (rise<180 || rise>275 || margin< -ax*step ||
          (deck[back>0?'end':'start'][0]-self.x)*back<ax*305) return null;
      const below=d=>surfaceBelow(map,self.x+back*ax*d,foe.y+50,self.z+back*az*d,25);
      const lower=below(200);
      if (!normalFloor(lower) || lower!==below(310) || foe.y-lower.start[1]>275 || lower===floor) return null;
      // The falling slash carries RF about 146 units along this diagonal.
      // Leave a little room inside an open lip, provided the next frame
      // still fits the attack window and stays over the same deck.
      const lip=floor[back>0?'end':'start'];
      const run=(self.x-lip[0])*back*ax+(self.z-lip[2])*back*az;
      if (run>=138 && !joinedFloor(map,floor,back) && margin>=ax*step && elapsed<8 &&
          foe.hitStop>=13/60 && reach-step>=145 && high+self.vy/60>=144) return [sideKey(-back)];
      drop={start:tick,target:foe.id,back,deck,lower};
      return ['Z'];
    }
    if (tick-drop.start>480 || foe.id!==drop.target || self.buffControls?.dashBlock ||
        self.buffControls?.jumpBlock || !foe.grounded && !drop.out) return reset();
    if (!drop.blade) {
      drop.blade=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.amount>0 && !e.countered && !e.guarded && e.origin?.state==='RSI_DASH_JUMP_COMBO_Z');
      if (!drop.blade) return tick-drop.start<=12?null:reset();
    }
    if (foe.professionId!=='GM') return reset();
    // The jab can land before Endurance comes off cooldown. Preserve the
    // option to reverse until GM either arms the counter or lets it pass.
    if (!hasEndurance(foe)) {
      if (drop.out || !foe.state.startsWith('RSI_DAMAGE_')) return reset();
      if (self.state==='RSI_COMBO_Z' && self.animationTime<=.2 && foe.cooldowns?.[strongIronBody]<=.16 &&
          foe.loadout?.some(s=>s?.skillId===strongIronBody && foe.mp>=(s.branchId==='memo-27'?102:120))) return [];
      return null;
    }
    // Drop through the portal as the pursuer descends. Dash jump from
    // the lower landing before reversing to avoid the descending blade.
    const back=sideKey(drop.back);
    if (drop.cross && !drop.route && self.grounded && self.lineId===drop.lower.lineId) {
      drop.route=underpass(map,drop.lower,-drop.back);
      if (!drop.route) return reset();
    }
    if (drop.route) return runUnder(self,foe,drop.route,-drop.back,previous) ?? reset();
    if (drop.cross && self.grounded && self.lineId!==drop.deck.lineId) return reset();
    if (drop.cross && !self.grounded)
      return ['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)?[]:reset();
    if (self.grounded && self.lineId===drop.deck.lineId) {
      if (!isPortal(drop.deck)) return reset();
      if (!foe.grounded && foe.vy>0) return [back];
      const below=surfaceBelow(map,self.x,self.y,self.z,25);
      if (!normalFloor(below) || self.y-below.start[1]>550) return reset();
      drop.cross=true;
      return previous.includes('DOWN')?[]:['DOWN'];
    }
    if (!drop.out && self.state!=='RSI_COMBO_Z') return reset();
    drop.out=true;
    if (self.state==='RSI_WALK' && previous.includes(back)) return [];
    if (self.state==='RSI_DASH') return [back,'UP'];
    return [back];
  }
  return {keys,reset};
}
