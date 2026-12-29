import {clearRunway, pairedHopKeys, retreatArc} from './sparring-armor-standoff.mjs';
import {breakCounterThreat} from './sparring-break-standup.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {jumpPlatformRequest} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const key=side=>side>0?'RIGHT':'LEFT';
const down=actor=>/^RSI_DAMAGE_(?:DOWN_(?:FRONT|BACK)|AIR_DOWN_(?:LANDING|INVINCIBLE))$/.test(actor.state);
const neutral=actor=>actor.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(actor.state) && Math.abs(actor.vx)<3;
const moving=actor=>neutral(actor) || ['RSI_DASH','RSI_WALK','RSI_DASH_END','RSI_JUMP_LANDING'].includes(actor.state);
const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Measure travel along reciprocal joins. The same amount of horizontal
// space on screen can contain a long runway on a banked curve.
function lane(self,map,dir) {
  const arc=retreatArc(map,self,dir,.62);
  if (!arc || [...arc.lines].some(l=>l.nativeFields?.TELEPORT_LINE!=null)) return null;
  return arc;
}

// Allow a shallow connected ramp under a short dash jump, with a full
// landing and braking zone. On depth bends stay on the ground.
function lowArc(path,self,dir) {
  if (path.reach<650) return false;
  for (const l of path.lines) {
    if (Math.abs(l.start[2]-l.end[2])>20 ||
        Math.abs(l.start[1]-l.end[1])>.33*(l.end[0]-l.start[0])) return false;
    if (((dir>0?l.end:l.start)[0]-self.x)*dir>620) return true;
  }
  return false;
}

// A downed fighter on a spring can pass the lip before a dash jump
// lands. Keep Sonic Blade in range by walking a short loop on the deck.
function springFeint(self,foe,map,floor,dir,threat) {
  if (self.professionId!=='GM' || threat==='awakening' || !(self.mp>=100) ||
      !self.loadout?.some(s=>s?.skillId===28011) || self.cooldowns?.[28011]>0 ||
      self.buffControls?.attackBlock || self.canNotAttackTime>0 ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || !foe.grounded || foe.lineId==null ||
      !normalFloor(floor) || surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor) return false;
  const pad=map.lines.find(l=>l.lineId===foe.lineId);
  const enabled=pad?.nativeFields?.ENABLE ?? pad?.ENABLE;
  if (!pad || [0,false,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
      ![pad,floor].every(l=>Math.abs(l.start[1]-l.end[1])<=8 &&
        Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25)) return false;
  // The launch resolver can change facing. Probe a standing copy.
  const standing={grounded:true,state:'RSI_WAIT',hp:foe.hp,facing:foe.facing};
  const kick=jumpPlatformRequest(standing,pad);
  const lip=(dir>0?floor.start:floor.end)[0],outside=(lip-foe.x)*dir;
  const room=(self.x-lip)*dir,drop=self.y-foe.y;
  return kick && !kick.absolute && standing.facing===dir && kick.y>=3700 && kick.y<=4000 &&
    drop>=570 && drop<=630 && room>=110 && room<=210 && outside>0 && outside<=150 &&
    kick.x*drop/kick.y>=outside && Math.abs((dir>0?pad.end:pad.start)[0]-lip)<=8 &&
    Math.abs(foe.z-self.z)<=25 && !surfaceBelow(map,foe.x,self.y+20,foe.z,25);
}

function route(self,foe,map) {
  const gap=horizontal(self,foe),height=self.y-foe.y;
  const side=Math.sign(self.x-foe.x)||-self.facing;
  const outward=lane(self,map,side);
  if (!outward) return null;
  const threat=breakCounterThreat(foe);
  const goal=(threat==='command'?685:threat==='awakening'?1280:1110) +
    (isStandupRolling(foe)?160:0);
  const floor=outward.lines.values().next().value;
  if (outward.reach>=180 && springFeint(self,foe,map,floor,side,threat))
    return {kind:'spring',dir:side,floor,origin:self.x};
  const jump=!self.buffControls?.jumpBlock && !self.canNotJumpTime;
  const flat=jump && clearRunway(self,map,side,295);
  // With room already secured, show a short jump in each direction.
  // Keep a landing margin on both sides of the starting point.
  if (gap>=goal-45 && flat && clearRunway(self,map,-side,235) && down(foe))
    return {kind:'pair',dir:side,floor,goal};
  if (isStandupRolling(foe) && height< -155 && outward.reach<400) return null;
  if (gap<goal && outward.reach>=145)
    return {kind:'run',dir:side,lines:outward.lines,goal};

  // When cornered very early in the fall, cross through the protected
  // body only if there is a continuous lane beyond the defender.
  if (gap<245 && Math.abs(height)<105 && foe.grounded && down(foe) &&
      outward.reach<145 && foe.animationTime<.5) {
    const inside=lane(self,map,-side);
    if (inside && inside.reach>gap+1050 && [...inside.lines].some(l=>l.lineId===foe.lineId))
      return {kind:'run',dir:-side,lines:inside.lines,cross:true,goal};
  }

  // A player stuck below an overhang can leave under it before the
  // opponent gets up. Require a clear exit all the way past their X.
  if (gap<400 && height< -340 && down(foe) && Math.abs(self.z-foe.z)<35 &&
      outward.reach<145 && foe.animationTime<.65) {
    const inside=lane(self,map,-side);
    if (inside && inside.reach>gap+1150)
      return {kind:'run',dir:-side,lines:inside.lines,cross:true,under:true,goal:goal+280};
  }

  // A close fall can open the lane through the defender in the
  // next five ticks. Stay grounded so the landing route can start.
  if (outward.reach<145 && gap<245 && Math.abs(height)<105 &&
      foe.state==='RSI_DAMAGE_AIR_DOWN_INVINCIBLE' && foe.vy< -1200)
    return null;

  // Near an edge, make a vertical feint without steering off the deck.
  // Do not jump up into the opponent or through an unknown platform.
  if (jump && gap<goal+180 && down(foe) && height>=-100 && self.lineId!=null &&
      surfaceBelow(map,self.x,self.y+420,self.z,25)===floor &&
      Math.abs(self.vx)<2 && !(Math.abs(self.vz)>2))
    return {kind:'vertical',dir:side,floor};
  return null;
}

export function createWakeSpacing() {
  let run,rest=0,last,opponent,arena;
  function reset() {run=null;rest=0;return null;}
  function keys(self,foe,map,tick,previous,held,exchange) {
    if (tick!==last+1 || opponent!==foe.id || arena!==map) reset();
    last=tick;opponent=foe.id;arena=map;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.worldStop || self.hitStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.knockdown?.activated || self.state.startsWith('RSI_DAMAGE_') ||
        held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
    if (run && tick-run.start>(run.under?165:90)) return reset();
    const safe=!exchange?.groundFire && (down(foe) ||
      exchange?.paid && exchange.protected && isStandupRolling(foe)) &&
      foe.skillId==null && !foe.superArmor && foe.invincible;
    const finish=run && !exchange?.groundFire && (foe.invincible && foe.skillId==null && !foe.superArmor ||
      run.under && (foe.skillId===21218 || foe.superArmor) && (self.x-foe.x)*run.dir>0);
    // Finish a committed dive on the very next input even if the
    // defender's roll just ended. No new jump on an exposed landing.
    if (run?.dive && previous.includes('DOWN') && self.downForce) {
      run.dive=false;
      const dir=run.dir;
      if (self.buffControls?.jumpBlock || self.canNotJumpTime>0) return reset();
      // Consecutive rebounds need not produce any grounded sample.
      // Reverse the last Up while the runway still covers the slide.
      const space=(run.end-self.x)*dir;
      const clear=(self.x-foe.x)*dir;
      const brake=space<355 || clear>run.goal-155;
      if (!finish || brake) {
        reset();
        return [key(brake ? -dir : dir),'UP'];
      }
      return [key(dir),'UP'];
    }
    if (!safe && !finish) return reset();
    if (!run) {
      if (!neutral(self) || held.length || previous.length || self.lineId==null) return reset();
      if (++rest<22) return null;
      const action=route(self,foe,map);
      if (!action) return null;
      run={...action,start:tick};
      rest=0;
    }
    const {kind,dir,goal}=run,age=tick-run.start;
    const gap=horizontal(self,foe);
    if (kind==='spring') {
      if (self.lineId!==run.floor.lineId || !self.grounded || !moving(self) ||
          self.state==='RSI_DASH' || age>30 || breakCounterThreat(foe)==='awakening') return reset();
      const drift=(self.x-run.origin)*dir;
      if (drift>=90 || !down(foe)) run.returning=true;
      if (run.returning && drift<=5) return reset();
      return [key(run.returning ? -dir : dir)];
    }
    if (kind==='vertical') {
      reset();
      return ['UP'];
    }
    if (kind==='pair') {
      if ((self.lineId??self.lastTouchLineId)!==run.floor.lineId ||
          gap<goal-180 || self.buffControls?.jumpBlock) return reset();
      return pairedHopKeys(run,self,age,previous) ?? reset();
    }

    const away=key(dir);
    if (self.grounded) {
      if (!moving(self) || !run.lines.has(map.lines.find(l=>l.lineId===self.lineId))) return reset();
      const path=lane(self,map,dir);
      const braking=self.state==='RSI_DASH'?205:95;
      const cleared=(self.x-foe.x)*dir>=0;
      if (!path || path.reach<braking || gap>=goal-60 && cleared ||
          !cleared && (!run.cross || !down(foe) || age>29)) {
        reset();
        return [];
      }
      if (age===1 && path.reach>395 && gap<goal-210) return [];
      if (self.state==='RSI_DASH' && self.facing===dir && gap<goal-420 && !self.canNotJumpTime &&
          !self.buffControls?.jumpBlock && !previous.includes('UP') && (!run.cross || run.under) &&
          (clearRunway(self,map,dir,520) || lowArc(path,self,dir))) {
        const lastLine=[...path.lines].at(-1);
        run.end=(dir>0?lastLine.end:lastLine.start)[0];
        return [away,'UP'];
      }
      return [away];
    }
    if (self.state!=='RSI_DASH_JUMP' || run.end==null || self.buffControls?.jumpBlock ||
        !run.lines.has(map.lines.find(l=>l.lineId===self.lastTouchLineId))) return reset();
    if (self.vx*dir<0 || (run.end-self.x)*dir<110) return reset();
    if (self.vy>0 && self.vy<2300 && !self.downForce && !previous.includes('UP')) {
      run.dive=true;
      return [away,'DOWN'];
    }
    return [away];
  }
  return {keys,reset};
}
