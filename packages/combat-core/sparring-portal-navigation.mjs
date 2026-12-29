import {isPortal, midpoint} from './map-mechanics.mjs';
import {normalFloor} from './sparring-lane-navigation.mjs';

const graphs = new WeakMap();
const toward = dx => dx > 0 ? 'RIGHT' : 'LEFT';
const clamp = (value, low, high) => Math.max(low,Math.min(high,value));
const inset = line => Math.min(58,(line.end[0]-line.start[0])/3);
const contains = (line,x) => x >= line.start[0] && x <= line.end[0];
const flat = line => Math.abs(line.end[1]-line.start[1]) < 8 && Math.abs(line.end[2]-line.start[2]) < 25;
const dashStates = new Set(['RSI_DASH','RSI_DASH_END']);

function traversableFloor(line) {
  if (normalFloor(line)) return line.end[0] > line.start[0];
  const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
  return isPortal(line) && line.start[0]<line.end[0] &&
    ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled);
}

// After a second climb, brake on an active portal and walk into the
// pad. Dashing back toward the lip exposes the landing to a screen stop.
export function portalRetreatKeys(self,foe,map,dir) {
  const portal=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!self.grounded || !isPortal(portal) || !traversableFloor(portal) ||
      !self.mapMechanics?.portalReady || self.mapMechanics.portalLineId!==self.lineId ||
      self.facing!==dir || self.y-foe.y<55 || (self.x-foe.x)*dir<660 ||
      !(foe.mp>=100) || (portal[dir>0?'end':'start'][0]-self.x)*dir<145) return null;
  const exit=map.lines.find(l=>l.lineId===portal.nativeFields?.TELEPORT_LINE);
  if (!isPortal(exit) || !traversableFloor(exit) || Math.abs(midpoint(exit)[2]-foe.z)<800) return null;
  if (self.state==='RSI_DASH' || self.state==='RSI_DASH_END') return [toward(-dir)];
  return self.state==='RSI_WALK'?[toward(dir)]:null;
}

function graphFor(map) {
  if (graphs.has(map)) return graphs.get(map);
  const floors = map.lines.filter(traversableFloor);
  if (!floors.some(isPortal)) {
    graphs.set(map,null);
    return null;
  }
  const byId = new Map(floors.map(line=>[line.lineId,line]));
  const links = new Map();
  const levelFloors = floors.filter(flat);
  for (const line of floors) {
    const edges = [];
    links.set(line.lineId,edges);
    for (const [side,back,tip,entry] of [
      ['beforeLine','nextLine','start','end'],['nextLine','beforeLine','end','start'],
    ]) {
      const other = byId.get(line[side]);
      if (other?.[back] !== line.lineId || !line[tip].every((v,i)=>v===other[entry][i])) continue;
      const edge = line[tip][0];
      edges.push({type:'walk',to:other,takeoff:edge,landing:edge+Math.sign(other[tip][0]-edge)*inset(other),cost:0});
    }
    if (isPortal(line)) {
      const exit = byId.get(line.nativeFields?.TELEPORT_LINE);
      if (exit) edges.push({type:'portal',to:exit,takeoff:midpoint(line)[0],landing:midpoint(exit)[0],cost:720});
    }
    if (!flat(line)) continue;
    for (const other of levelFloors) {
      if (Math.abs(other.start[2]-line.start[2]) >= 25) continue;
      const rise = other.start[1]-line.start[1];
      if (Math.abs(rise) < 75 || Math.abs(rise) > 290) continue;
      const overlapStart = Math.max(line.start[0],other.start[0]);
      const overlapEnd = Math.min(line.end[0],other.end[0]);
      if (overlapEnd-overlapStart >= 55) {
        const margin = Math.min(58,(overlapEnd-overlapStart)/3);
        const left = overlapStart+margin;
        const right = overlapEnd-margin;
        if (rise > 0) edges.push({type:'jump',to:other,left,right,cost:530});
        else {
          const canDown = line.nativeFields?.CAN_DOWN;
          if ([0,false,'FALSE'].includes(canDown?.symbol ?? canDown?.$symbol ?? canDown)) continue;
          const landing = [left,(left+right)/2,right].find(x=>!levelFloors.some(between=>
            between.start[1]<line.start[1] && between.start[1]>other.start[1] &&
            Math.abs(between.start[2]-line.start[2])<25 && contains(between,x)));
          if (landing != null) edges.push({type:'drop',to:other,takeoff:landing,landing,cost:440});
        }
      } else if (rise > 0 && (line.end[0] <= other.start[0] || other.end[0] <= line.start[0])) {
        const rightward = line.end[0] <= other.start[0];
        const takeoff = rightward ? line.end[0]-inset(line) : line.start[0]+inset(line);
        const landing = rightward ? other.start[0]+inset(other) : other.end[0]-inset(other);
        if (Math.abs(landing-takeoff)<=325) edges.push({type:'jump',to:other,takeoff,landing,cost:560});
      }
    }
  }
  const graph = {byId,links};
  graphs.set(map,graph);
  return graph;
}

function firstStep(graph,self,opponent) {
  const start = graph.byId.get(self.lineId);
  if (!start) return null;
  const queue = [{line:start,x:self.x,cost:0,first:null}];
  const visited = new Set();
  while (queue.length) {
    queue.sort((a,b)=>b.cost-a.cost);
    const node = queue.pop();
    if (visited.has(node.line)) continue;
    visited.add(node.line);
    if (Math.abs(midpoint(node.line)[2]-opponent.z)<350) return node.first;
    for (const edge of graph.links.get(node.line.lineId)) {
      const mustLeavePortal = edge.type==='portal' && node.line===start && self.mapMechanics?.portalReady===false;
      if (visited.has(edge.to) || mustLeavePortal) continue;
      const takeoff = edge.takeoff ?? clamp(node.x,edge.left,edge.right);
      const landing = edge.landing ?? takeoff;
      let cost = node.cost+Math.abs(node.x-takeoff)+edge.cost;
      if (edge.type==='portal') {
        const [,y,z] = midpoint(edge.to);
        const drop = opponent.y-y;
        // The exit locks movement. Prefer another crossing if this arrival
        // would put the fighter right under an opponent with a short descent.
        if (drop>150 && drop<760 && Math.abs(opponent.z-z)<100 && Math.abs(opponent.x-landing)<525) cost += 1500;
      }
      queue.push({line:edge.to,x:landing,cost,
        first:node.first ?? {...edge,takeoff,landing,from:start.lineId}});
    }
  }
  return null;
}

// This route runs only when depth separates the fighters far enough that a
// horizontal approach cannot reach the other lane. Use ordinary Inputs to
// land on portal lines and wait for the same timer as the keyboard player.
export function createSparringPortalNavigation() {
  let step = null;
  function reset() { step = null; }

  function keys(self,opponent,map,previous) {
    if (!map?.lines || Math.abs(opponent.z-self.z)<850) {
      reset();
      return null;
    }
    const graph = graphFor(map);
    if (!graph) return null;

    if (!self.grounded) {
      if (!step || !['jump','drop'].includes(step.type)) return [];
      const dx = step.landing-self.x;
      const stopping = self.vx*dx>0 ? self.vx**2/4000 : 0;
      return Math.abs(dx)<=Math.max(22,stopping+8) ? [] : [toward(dx)];
    }
    if (!step || step.from!==self.lineId || step.type==='portal' && self.mapMechanics?.portalReady===false)
      step = firstStep(graph,self,opponent);
    if (!step) return null;
    if (step.type==='portal') {
      const entrance = graph.byId.get(self.lineId);
      const room = Math.min(self.x-entrance.start[0],entrance.end[0]-self.x);
      return room<inset(entrance) ? [toward(midpoint(entrance)[0]-self.x)] : [];
    }
    const dx = (step.type==='walk' ? step.landing : step.takeoff)-self.x;
    // Dash End can interpret the held turn as another dash with the old
    // facing. Let the release settle before approaching the takeoff.
    if (dashStates.has(self.state) &&
        (dx*self.facing<0 || step.type!=='walk' && Math.abs(dx)<self.vx**2/4000+60)) return [];
    const takeoffTolerance = step.landing===step.takeoff ? 11 : 27;
    if (step.type==='walk' || Math.abs(dx)>takeoffTolerance) return [toward(dx)];

    // A direction pressed on landing can take the walk or dash transition
    // before Up. Jump from settled footing and steer on the next air sample.
    if (Math.abs(self.vx)>245) return [];
    const key = step.type==='drop' ? 'DOWN' : 'UP';
    return previous.includes(key) || key==='UP' && self.canNotJumpTime>0 ? [] : [key];
  }
  return {keys,reset};
}
