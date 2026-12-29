import {isBungee, lineMotionBasis, lineType} from './map-mechanics.mjs';

// Some arenas fork into distinct depth lanes with the same projected X/Y.
// A lane is a chain of physically joined floors. Transfers only use authored
// endpoints with matching X/Z and a one-jump change in elevation.
const layouts = new WeakMap();
const returnDecks = new WeakMap();
const normalTypes = [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'];
const horizontalKey = direction => direction > 0 ? 'RIGHT' : 'LEFT';

function enabled(line) {
  const flag = line?.nativeFields?.ENABLE ?? line?.ENABLE;
  return ![0,false,'FALSE'].includes(flag?.symbol ?? flag?.$symbol ?? flag);
}

export function normalFloor(line) {
  return normalTypes.includes(lineType(line)) && enabled(line) && line.start[0] !== line.end[0];
}

export function joinedFloor(map,floor,side) {
  const [link,reverse,edge,entry] = side < 0 ?
    ['beforeLine','nextLine','start','end'] : ['nextLine','beforeLine','end','start'];
  const next = map.lines.find(line=>line.lineId===floor[link]);
  if (!normalFloor(next) || next[reverse]!==floor.lineId ||
      !floor[edge].every((value,index)=>value===next[entry][index])) return null;
  return next;
}

const floorGrade = ({start,end}) =>
  Math.abs(end[1]-start[1])/Math.hypot(end[0]-start[0],end[2]-start[2]);

// A step or a depth fork needs a new landing decision. Count only one
// reciprocal, shallow extension when reserving room for an outward feint.
export function connectedSlopeWakeupPosition(self,opponent,map,finishingHop) {
  if ((!self.grounded && !finishingHop) || !opponent.grounded) return null;
  const floor = map?.lines?.find(line=>line.lineId===(self.lineId??self.lastTouchLineId));
  const other = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!normalFloor(floor) || !normalFloor(other)) return null;
  const before = joinedFloor(map,floor,-1), next = joinedFloor(map,floor,1);
  if (floor!==other && before!==other && next!==other) return null;
  const grade = Math.max(floorGrade(floor),floorGrade(other));
  if (grade <= .05 || grade > .35) return null;
  const [vx,,vz] = lineMotionBasis(self,map).direction;
  const horizontal = Math.hypot(vx,vz);
  const axisX = vx/horizontal, axisZ = vz/horizontal;
  if (axisX < .95) return null;
  const along = (x,z) => x*axisX+z*axisZ;
  const depth = (x,z) => Math.abs(z*axisX-x*axisZ);
  const x = opponent.x-self.x, z = opponent.z-self.z;
  if (depth(x,z) > 45) return null;
  const projected = along(x,z), toward = Math.sign(projected)||self.facing;
  const [edge,rear] = toward > 0 ? ['start',before] : ['end',next];
  let retreatFloor = floor;
  if (rear && floorGrade(rear) <= .35) {
    const dx = rear[edge][0]-floor[edge][0], dz = rear[edge][2]-floor[edge][2];
    if (along(dx,dz)*toward < 0 && depth(dx,dz) <= 45) retreatFloor = rear;
  }
  const [endX,,endZ] = retreatFloor[edge];
  return {gap:Math.abs(projected),toward,available:along(self.x-endX,self.z-endZ)*toward,floor,retreatFloor};
}

function layout(map) {
  if (layouts.has(map)) return layouts.get(map);
  const floors = map.lines.filter(normalFloor);
  const junctions = new Map();
  for (const line of floors) {
    for (const [tip,inner] of [[line.start,line.end],[line.end,line.start]]) {
      const key = tip[0]+','+tip[2];
      const ends = junctions.get(key) ?? [];
      ends.push({line,x:tip[0],y:tip[1],into:Math.sign(inner[0]-tip[0]),
        insideX:tip[0]+Math.sign(inner[0]-tip[0])*Math.min(84,Math.abs(inner[0]-tip[0])/2)});
      junctions.set(key,ends);
    }
  }
  const laneOf = new Map();
  for (const line of floors) {
    if (laneOf.has(line.lineId)) continue;
    const lane = {lines:[],links:[]}, queue = [line];
    while (queue.length) {
      const floor = queue.pop();
      if (laneOf.has(floor.lineId)) continue;
      laneOf.set(floor.lineId,lane);
      lane.lines.push(floor);
      for (const [x,y,z] of [floor.start,floor.end]) {
        for (const end of junctions.get(x+','+z)) if (Math.abs(end.y-y)<2) queue.push(end.line);
      }
    }
  }
  for (const ends of junctions.values()) for (const from of ends) for (const to of ends) {
    const source = laneOf.get(from.line.lineId), dest = laneOf.get(to.line.lineId);
    const rise = to.y-from.y;
    if (source !== dest && Math.abs(rise) <= 290) source.links.push({dest,from,to,rise});
  }
  layouts.set(map,laneOf);
  return laneOf;
}

function depthAt(lane,x) {
  const floor = lane.lines.find(({start,end}) => x >= Math.min(start[0],end[0]) && x <= Math.max(start[0],end[0]));
  if (!floor) return null;
  return floor.start[2] + (x-floor.start[0])/(floor.end[0]-floor.start[0])*(floor.end[2]-floor.start[2]);
}

function firstTransfer(source,target,x) {
  const queue = [{lane:source,x,cost:0,first:null}], visited = new Set();
  while (queue.length) {
    queue.sort((a,b) => b.cost-a.cost);
    const node = queue.pop();
    if (node.lane === target) return node.first;
    if (visited.has(node.lane)) continue;
    visited.add(node.lane);
    for (const link of node.lane.links) {
      if (!visited.has(link.dest)) queue.push({lane:link.dest,x:link.to.insideX,
        cost:node.cost+Math.abs(node.x-link.from.x)+220,first:node.first ?? link});
    }
  }
  return null;
}

function pointAtX(line,x) {
  const [start,end] = [line.start,line.end], dx = end[0]-start[0];
  const along = (x-start[0])/dx;
  if (!dx || along < 0 || along > 1) return null;
  return [start[1]+along*(end[1]-start[1]),start[2]+along*(end[2]-start[2])];
}

export function surfaceBelow(map,x,y,z,depthTolerance=45) {
  let highest, height = -Infinity;
  for (const line of map.lines) {
    if (!enabled(line) || (!isBungee(line) && !normalFloor(line))) continue;
    const point = pointAtX(line,x);
    if (point && point[0] < y-10 && point[0] > height && Math.abs(point[1]-z) < depthTolerance) {
      highest = line;
      height = point[0];
    }
  }
  return highest;
}

// A short hazard can fit entirely between the lip and the landing point.
// Require continuous support and reject intervening surfaces in the fall lane.
export function clearDropDeck(map,floor,direction,reach,depthTolerance=35) {
  const [x,y,z] = direction > 0 ? floor.end : floor.start;
  const far = x+direction*reach;
  const lower = surfaceBelow(map,x,y,z,depthTolerance);
  if (!normalFloor(lower) || surfaceBelow(map,far,y,z,depthTolerance)!==lower) return null;
  const bottom = Math.min(lower.start[1],lower.end[1]);
  for (const line of map.lines) {
    if (line===floor || line===lower || !enabled(line) || (!isBungee(line) && !normalFloor(line))) continue;
    const left = Math.max(Math.min(x,far),Math.min(line.start[0],line.end[0]));
    const right = Math.min(Math.max(x,far),Math.max(line.start[0],line.end[0]));
    if (right<=left) continue;
    const [y1,z1] = pointAtX(line,left), [y2,z2] = pointAtX(line,right);
    if (Math.min(y1,y2)<=y && Math.max(y1,y2)>=bottom &&
        Math.min(z1,z2)<=z+depthTolerance && Math.max(z1,z2)>=z-depthTolerance) return null;
  }
  return lower;
}

// Down needs a lower surface beneath the fighter. Move into the overlap
// before attempting the drop from a shelf whose edge is offset.
export function offsetShelfApproach(self,opponent,map,edgeMargin = 0) {
  if (!self.grounded || !opponent.grounded || self.lineId === opponent.lineId ||
      Math.abs(self.z-opponent.z) >= 35 || !map?.lines) return null;
  const upper = map.lines.find(line=>line.lineId === self.lineId);
  const lower = map.lines.find(line=>line.lineId === opponent.lineId);
  if (![upper,lower].every(line=>normalFloor(line) && line.end[0] > line.start[0] &&
      Math.abs(line.end[2]-line.start[2]) < 30 && Math.abs(line.start[2]-self.z) < 35 &&
      Math.abs(line.end[1]-line.start[1]) <= 8)) return null;
  const left = Math.max(upper.start[0],lower.start[0]), right = Math.min(upper.end[0],lower.end[0]);
  if (right-left < 40 || self.x >= lower.start[0]+edgeMargin && self.x <= lower.end[0]-edgeMargin) return null;
  const canDown = upper.nativeFields?.CAN_DOWN;
  if ([false,0,'FALSE'].includes(canDown?.symbol ?? canDown?.$symbol ?? canDown)) return null;
  const underfoot = surfaceBelow(map,self.x,self.y,self.z,35);
  if (underfoot && underfoot !== lower) return null;
  const target = Math.max(left+12,Math.min(right-12,self.x));
  if (surfaceBelow(map,target,self.y,self.z,35) !== lower) return null;
  return [horizontalKey(Math.sign(target-self.x))];
}

export function bungeeBeyondEdge(map,floor,direction) {
  const delta = floor.end.map((value,axis)=>value-floor.start[axis]);
  const length = Math.hypot(...delta);
  if (!length) return false;
  const edge = direction > 0 ? floor.end : floor.start;
  const beyond = edge.map((value,axis)=>value+delta[axis]*direction*64/length);
  return isBungee(surfaceBelow(map,...beyond));
}

export function highDropBeyondEdge(map,floor,direction) {
  if (floor[direction > 0 ? 'nextLine' : 'beforeLine'] >= 0) return false;
  const [start,end] = floor.start[0] < floor.end[0] ? [floor.start,floor.end] : [floor.end,floor.start];
  const [x,y,z] = direction > 0 ? end : start;
  const nextX = x + direction*32;
  const landing = surfaceBelow(map,nextX,y+45,z);
  return normalFloor(landing) && pointAtX(landing,nextX)[0] < y-185;
}

function bungeeReturnDecks(map) {
  if (returnDecks.has(map)) return returnDecks.get(map);
  const decks = new Map();
  for (const hazard of map.lines) {
    if (!isBungee(hazard) || !enabled(hazard)) continue;
    const destination = hazard.nativeFields?.TELEPORT_LINE;
    const deck = map.lines.find(line => line.lineId === destination);
    if (normalFloor(deck)) decks.set(destination,deck);
  }
  returnDecks.set(map,decks);
  return decks;
}

function bungeeRecoveryKeys(self,opponent,map) {
  if (!map?.lines || !self.grounded || self.lineId == null || self.y-opponent.y < 160) return null;
  const deck = bungeeReturnDecks(map).get(self.lineId);
  if (!deck || Math.abs(self.z-opponent.z) >= 70) return null;
  const foeFloor = opponent.grounded ? map.lines.find(line => line.lineId === opponent.lineId) :
    opponent.vy <= 0 ? surfaceBelow(map,opponent.x,opponent.y,opponent.z) : null;
  const pitId = opponent.mapMechanics?.bungeeLineId ?? (isBungee(foeFloor) ? foeFloor.lineId : null);
  const pit = pitId == null ? null : map.lines.find(line => line.lineId === pitId);
  if (pit?.nativeFields?.TELEPORT_LINE === deck.lineId) {
    // The opponent returns above the center of this deck. Reposition before
    // they land, accounting for resources that increase their catch range.
    const center = (deck.start[0]+deck.end[0])/2;
    const clearance = Math.min(Math.abs(deck.end[0]-deck.start[0])/2-125,
      opponent.mp >= 80 || opponent.awakening?.orbs ? 650 : 400);
    if (Math.abs(self.x-center) >= clearance) return [];
    const away = Math.sign(self.x-center) || Math.sign(center-opponent.x) || -opponent.facing;
    return [horizontalKey(away)];
  }
  if (!opponent.grounded || !normalFloor(foeFloor) || self.y-opponent.y > 330 ||
      Math.abs(self.x-opponent.x) > 950) return null;
  const underfoot = surfaceBelow(map,self.x,self.y,self.z);
  // This route is needed only across the gap. Preserve the usual chase on
  // ordinary overlapping floors and the command-specific drop continuations.
  if (!isBungee(underfoot) || underfoot.nativeFields?.TELEPORT_LINE !== deck.lineId) return null;
  const low = Math.max(Math.min(deck.start[0],deck.end[0]),Math.min(foeFloor.start[0],foeFloor.end[0]))+65;
  const high = Math.min(Math.max(deck.start[0],deck.end[0]),Math.max(foeFloor.start[0],foeFloor.end[0]))-65;
  if (low > high) return [];
  const x = Math.max(low,Math.min(high,opponent.x));
  if (surfaceBelow(map,x,self.y,self.z) !== foeFloor) return [];
  return [horizontalKey(Math.sign(x-self.x))];
}

function crossingAboveBungee(self, opponent, map) {
  if (!self.grounded || self.inputLock > 0 ||
      !['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(self.state) ||
      /^RSI_(DAMAGE_|STANDUP_)/.test(opponent.state)) return null;
  const direction = Math.sign(opponent.x-self.x);
  const gap = (opponent.x-self.x)*direction;
  if (self.facing !== direction || gap < 190 || gap > 780) return null;
  const floor = map.lines.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[2]-floor.start[2]) > 35) return null;
  const edge = (floor.end[0]-floor.start[0])*direction > 0 ? floor.end : floor.start;
  const runway = (edge[0]-self.x)*direction;
  if (runway < 0 || runway > 530 || (edge[0]-opponent.x)*direction > 150 ||
      Math.abs(opponent.z-edge[2]) > 55 || opponent.y < self.y-55) return null;

  const lower = surfaceBelow(map,edge[0]+direction*64,edge[1],edge[2],55);
  if (!isBungee(lower)) return null;

  // This authored bungee returns to an upper deck. Use it as a stepping
  // surface before leaving the current floor when a native jump can reach it.
  const destination = map.lines.find(line=>line.lineId===lower.nativeFields?.TELEPORT_LINE);
  if (!normalFloor(destination)) return null;
  const x = self.x+direction*(self.state === 'RSI_DASH' ? 385 : 230);
  const landing = pointAtX(destination,x);
  if (!landing || Math.abs(landing[1]-self.z) > 50 || landing[0]-self.y < 90 || landing[0]-self.y > 275 ||
      Math.min(Math.abs(x-destination.start[0]),Math.abs(x-destination.end[0])) < 65) return null;
  return {from:floor.lineId,x,jumpHeld:false,airborne:false};
}

export function createSparringLaneNavigation() {
  let transfer, destination, source, dropHeld, bungeeStep;
  function reset() { transfer = destination = source = bungeeStep = null; dropHeld = false; }
  reset();
  function keys(self,opponent,map) {
    if (!map?.lines) return null;
    if (self.grounded && bungeeStep && (bungeeStep.airborne || self.lineId !== bungeeStep.from)) {
      bungeeStep = null;
      return null;
    }
    if (!bungeeStep) {
      bungeeStep = crossingAboveBungee(self,opponent,map);
      if (bungeeStep) { transfer = destination = source = null; dropHeld = false; }
    }
    if (bungeeStep) {
      const dx = bungeeStep.x-self.x, toward = horizontalKey(Math.sign(dx));
      if (!self.grounded) {
        bungeeStep.airborne = true;
        return Math.abs(dx) < 40 ? [] : [toward];
      }
      if (self.canNotJumpTime > 0) {
        bungeeStep.jumpHeld = false;
        return [];
      }
      // A direction change can consume the initial Up edge during dash
      // recovery. Release it before retrying from the same approach.
      bungeeStep.jumpHeld = !bungeeStep.jumpHeld;
      return bungeeStep.jumpHeld ? [toward,'UP'] : [toward];
    }
    const gap = Math.abs(self.x-opponent.x), drop = self.y-opponent.y;
    const ledgeBelow = drop>150 && drop<=290 && gap<185;
    if (!transfer && (!self.grounded || !opponent.grounded || gap>570 || Math.abs(drop)>290 ||
        Math.abs(self.z-opponent.z)<180 && !ledgeBelow)) return null;
    // A target that returned to our floor may already be airborne by
    // the time a screen stop ends our approach. Retire the old transfer
    // while the frozen target is still directly above this floor.
    if (transfer && self.grounded && self.lineId!=null && !opponent.grounded &&
        opponent.lastTouchLineId===self.lineId && opponent.worldStop>0 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        surfaceBelow(map,opponent.x,opponent.y+20,opponent.z,25)?.lineId===self.lineId) {
      reset();
      return null;
    }
    const laneOf = layout(map);
    const here = laneOf.get(self.lineId), foeLane = laneOf.get(opponent.lineId);
    if (foeLane && foeLane === here) { reset(); return null; }
    if (!transfer) {
      if (!here || !foeLane) return null;
      const mid = (self.x+opponent.x)/2;
      const a = depthAt(here,mid), b = depthAt(foeLane,mid);
      const split = a !== null && b !== null && Math.abs(a-b)>=150;
      // If the lower line begins at the far lip, DOWN at our current X
      // cannot drop through to it. Walk off the shared edge instead.
      const walkOff = ledgeBelow && depthAt(foeLane,self.x) === null &&
        here.links.some(link => link.dest===foeLane && link.rise<0 && link.from.into!==link.to.into);
      if (!split && !walkOff) return null;
    }
    if (self.grounded && here && (!transfer || source !== here || (foeLane && destination !== foeLane))) {
      const target = foeLane ?? destination;
      const link = firstTransfer(here,target,self.x);
      if (!link) { reset(); return null; }
      transfer = link;
      destination = target;
      source = here;
    }
    if (!transfer) return null;
    const {from,to,rise} = transfer;
    const horizontal = x => Math.abs(self.x-x)<9 ? [] : [x>self.x?'RIGHT':'LEFT'];
    if (!self.grounded) { dropHeld = false; return horizontal(to.insideX); }
    if (from.into === to.into && rise<0 && Math.abs(self.x-to.insideX)<16) {
      dropHeld = !dropHeld;
      return dropHeld ? ['DOWN'] : [];
    }
    const move = horizontal(to.insideX);
    if (rise>0 && Math.abs(self.x-from.x)<145 && self.y < to.y-35) return [...move,'UP'];
    return move;
  }
  return {keys,recoveryKeys:bungeeRecoveryKeys,reset};
}
