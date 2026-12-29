import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=(line,z)=>normalFloor(line) && line.start[0]<line.end[0] &&
  Math.abs(line.start[1]-line.end[1])<=8 && Math.abs(line.start[2]-z)<=30 && Math.abs(line.end[2]-z)<=30;

// Turning into RF's descending Z from beneath the lip loses the air clash.
// Drift back over the adjoining floor and let the usual landing catch decide.
export function createLkRavenLip() {
  let turn;
  function reset() { turn=null; return null; }
  function keys(self,foe,map,frame,clean) {
    const sign=Math.sign(foe.x-self.x);
    if (!clean || !map?.lines || !sign || foe.professionId!=='RF' || !foe.grounded ||
        foe.state!=='RSI_DASH' || foe.facing!==-sign || foe.vx*sign> -600 ||
        self.grounded || self.state!=='RSI_JUMP_UP' || !(self.vy>0) ||
        self.buffControls?.inputBlock || Math.abs(self.z-foe.z)>30) return reset();
    if (turn) {
      if (frame!==turn.last+1 || frame-turn.start>=4 || turn.sign!==sign ||
          foe.lineId!==turn.high || !map.lines.includes(turn.low)) return reset();
      turn.last=frame;
      return [turn.key];
    }
    const gap=Math.abs(foe.x-self.x), height=foe.y-self.y;
    if (self.facing!==sign || self.vx*sign<250 || self.vy>650 ||
        gap<145 || gap>=220 || height<90 || height>180) return null;
    const high=map.lines.find(l=>l.lineId===foe.lineId);
    const low=map.lines.find(l=>l.lineId===self.lastTouchLineId);
    if (!flat(high,self.z) || !flat(low,self.z)) return null;
    const lip=(sign>0?high.start:high.end)[0];
    const run=(foe.x-lip)*sign, rise=high.start[1]-low.start[1];
    // Compare RF's time to the edge with LK's remaining rise. Regular
    // sword jumps lose 4000 units of vertical speed per second.
    if ((lip-self.x)*sign<=0 || rise<210 || rise>270 || run<0 || run>170 ||
        Math.abs(run/Math.abs(foe.vx)-self.vy/4000)>2.5/60 ||
        surfaceBelow(map,self.x,self.y,self.z,35)!==low ||
        surfaceBelow(map,self.x-sign*135,self.y,self.z,35)!==low) return null;
    turn={start:frame,last:frame,sign,low,high:high.lineId,key:sign>0?'LEFT':'RIGHT'};
    return [turn.key];
  }
  return {keys,reset};
}
