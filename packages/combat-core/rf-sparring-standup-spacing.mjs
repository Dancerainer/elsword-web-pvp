import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';

const horizontal=dir=>dir>0?'RIGHT':'LEFT';
const down=foe=>/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state);
const walking=self=>self.state==='RSI_WAIT' || self.state==='RSI_WALK';
const flat=(line,z)=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<5 &&
    Math.abs(line.start[2]-z)<25 && Math.abs(line.end[2]-z)<25;

// The floor ends behind RF, but the next deck can overhang that edge.
// Reserve a landing AND the outward half of the subsequent air feint.
function outsideShelf(self,foe,map,dir) {
  // Keep the grounded dash counter when there is no Awakening stop
  // to cover the wake-up. Jumping prevents that turn and jab.
  if (!foe.awakening?.orbs || foe.awakening.remaining>0) return null;
  if (self.state!=='RSI_WAIT' || self.vx!==0 || self.facing!==dir || self.canNotJumpTime>0 ||
      self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>25) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor,self.z) || floor[dir>0?'nextLine':'beforeLine']!==-1) return null;
  const room=(floor[dir>0?'end':'start'][0]-self.x)*dir;
  if (room<25 || room>125) return null;
  const at=d=>surfaceBelow(map,self.x+d*dir,self.y+385,self.z,25);
  const shelf=at(190);
  if (!flat(shelf,self.z) || shelf.start[1]-self.y<220 || shelf.start[1]-self.y>260 ||
      at(135)!==shelf || at(380)!==shelf || shelf[dir>0?'nextLine':'beforeLine']!==-1) return null;
  // Reject even a short spring or another landing inside the rebound.
  const near=self.x+dir*135,far=self.x+dir*380;
  if (map.lines.some(l=>l!==shelf && l!==floor &&
      Math.min(l.start[0],l.end[0])<=Math.max(near,far) && Math.max(l.start[0],l.end[0])>=Math.min(near,far) &&
      Math.min(l.start[1],l.end[1])<=shelf.start[1]+385 && Math.max(l.start[1],l.end[1])>=shelf.start[1]-5 &&
      Math.min(l.start[2],l.end[2])<=self.z+25 && Math.max(l.start[2],l.end[2])>=self.z-25)) return null;
  return {floor,shelf,origin:self.x};
}

// Preserve the retreat across the short segments of a bend. A chord
// between the endpoints can cut through empty space on a forked lane.
function bend(self,foe,map,dir) {
  if (self.state!=='RSI_WALK' || self.vx*dir>=-350 || Math.abs(self.y-foe.y)>35 ||
      Math.abs(self.z-foe.z)>60) return null;
  let line=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(line) || (line.lineId!==foe.lineId && joinedFloor(map,line,-dir)?.lineId!==foe.lineId)) return null;
  const lines=new Set(),end=dir>0?'end':'start';
  let min=Infinity,max=-Infinity;
  while (line && !lines.has(line.lineId)) {
    const dx=line.end[0]-line.start[0],dy=line.end[1]-line.start[1],dz=line.end[2]-line.start[2];
    if (dx<=0 || Math.abs(dy)>.46*Math.hypot(dx,dz)) break;
    const angle=Math.atan2(dz,dx);
    min=Math.min(min,angle);
    max=Math.max(max,angle);
    lines.add(line.lineId);
    if ((line[end][0]-self.x)*dir>=540)
      return max-min>.45 ? {lines,origin:self.x} : null;
    line=joinedFloor(map,line,dir);
  }
  return null;
}

function roundBend(r,self,foe,age) {
  if (!self.grounded || !walking(self) || !r.lines.has(self.lineId) || age>135) return null;
  const gap=(self.x-foe.x)*r.dir, travel=(self.x-r.origin)*r.dir;
  // Let a roll away open the gap before showing a turn. Leave the
  // catch and any screen stop to the normal selector on recovery.
  const rolling=isStandupRolling(foe);
  if (!down(foe) && !rolling &&
      !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(foe.state)) return null;
  if (rolling && gap>680 && travel>=370 && !r.turned) r.returning=true;
  if (r.returning && (travel<370 || gap<635 || foe.state==='RSI_DASH')) {
    r.returning=false;
    r.turned=true;
  }
  if (travel>=475 && !r.returning) return down(foe) ? [] : null;
  return [horizontal(r.returning?-r.dir:r.dir)];
}

function climb(r,self,foe) {
  const landing=r.shelf.lineId;
  if (self.grounded) {
    if (self.lineId!==landing || r.rebound || !down(foe)) return null;
    if (self.state==='RSI_JUMP_LANDING') return [];
    if (self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || self.facing!==r.dir ||
        foe.lineId!==r.floor.lineId || Math.abs(self.x-foe.x)<200) return null;
    r.rebound=true;
    r.origin=self.x;
    return ['UP'];
  }
  if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
      self.lastTouchLineId!==landing && (r.rebound || self.lastTouchLineId!==r.floor.lineId)) return null;
  const travel=(self.x-r.origin)*r.dir;
  if (!r.rebound) return travel<120 ? [horizontal(r.dir)] : [];
  // Reverse on the descent and allow for air friction on both passes.
  if (self.vy>0) return travel<75 ? [horizontal(r.dir)] : [];
  return self.vy< -480 && travel>60 ? [horizontal(-r.dir)] : [];
}

// At the inner lip of a side platform, walking away for the whole
// startup can still leave Raven inside a wake-up slash. Jump only on
// the visible swing and keep the ordinary response to a roll or buff.
export function leapOverStandup(self,foe,map,previous,wanted) {
  if (self.state!=='RSI_WALK' || foe.professionId!=='LK' || !foe.state.startsWith('RSI_STANDUP_ATTACK_') ||
      foe.animationTime>=.05 || !self.grounded || !foe.grounded || self.lineId!==foe.lineId ||
      self.skillId!=null || foe.skillId!=null || self.hp<=0 || foe.hp<=0 || self.canNotJumpTime>0 ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.downForce || self.manaBreak?.pendingDown || self.manaBreak?.active ||
      previous.includes('UP') || wanted.some(k=>k!=='LEFT' && k!=='RIGHT')) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (gap<80 || gap>240 || self.vx*dir<=350 || Math.abs(foe.z-self.z)>25) return null;
  const line=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!flat(line,self.z) || line.end[0]-line.start[0]<360 || line.end[0]-line.start[0]>540 ||
      (line[dir>0?'end':'start'][0]-self.x)*dir>265) return null;
  return [horizontal(dir),'UP'];
}

export function createRfStandupSpacing() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,tick,previous,canFeint) {
    if (!canFeint || !map?.lines || foe.professionId!=='LK' || !foe.invincible || foe.superArmor ||
        !foe.grounded || self.skillId!=null || foe.skillId!=null || self.worldStop>0 ||
        self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.downForce) return reset();
    const dir=Math.sign(self.x-foe.x);
    if (route) {
      if (route.last+1!==tick || route.dir!==dir || route.map!==map || tick-route.start>140) return reset();
      route.last=tick;
      const command=route.shelf ? climb(route,self,foe) : roundBend(route,self,foe,tick-route.start);
      return command ?? reset();
    }
    if (!self.grounded || !down(foe) || !dir || Math.abs(self.x-foe.x)>300 ||
        foe.animationTime>.2 || previous.includes('UP')) return null;
    const path=outsideShelf(self,foe,map,dir) ?? bend(self,foe,map,dir);
    if (!path) return null;
    route={...path,dir,map,start:tick,last:tick};
    return path.shelf ? ['UP'] : [horizontal(dir)];
  }
  return {keys,reset};
}
