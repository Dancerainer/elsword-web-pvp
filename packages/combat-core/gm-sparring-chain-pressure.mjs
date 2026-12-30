import {normalFloor} from './sparring-lane-navigation.mjs';

// After an uphill pickup the usual dash extension can leave almost a
// full knockdown bar for the next catch. A wall keeps the sweep in jab
// range. Never rely on the same spacing at an open platform edge.
export function createGmChainPressure() {
  let sweep;
  function reset() {sweep=null;return null;}
  function keys(self,foe,map,frame,previous,held,events) {
    if (self.state!=='ESI_COMBO_ZZZ' || self.wayOfSword?.state!==2 ||
        self.hp<=0 || foe.hp<=0 || !self.grounded || !foe.grounded ||
        self.lineId==null || self.lineId!==foe.lineId || !map?.lines ||
        self.skillId!=null || foe.skillId!=null || self.inputLock || self.worldStop ||
        self.buffControls?.attackBlock || self.buffControls?.inputBlock ||
        self.manaBreak?.pendingDown || foe.manaBreak?.pendingDown ||
        foe.worldStop || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
        foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.knockdown?.activated ||
        Math.abs(self.y-foe.y)>8 || Math.abs(self.z-foe.z)>15) return reset();
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
    if (!sweep) {
      const kd=foe.knockdown,gap=(foe.x-self.x)*dir;
      if (held.length!==1 || held[0]!==forward || previous.includes('X') ||
          !kd || !(kd.max>0) || kd.now<kd.max*.55 || kd.now+(kd.pending??0)>=kd.max*.85 ||
          gap<45 || gap>100 || foe.vx*dir<=0 ||
          !events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.state===self.state)) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!floor || !normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>6 ||
          Math.abs(floor.start[2]-floor.end[2])>20) return null;
      const edge=floor[dir>0?'end':'start'][0];
      const wall=map.bounds?.[dir>0?'max':'min']?.[0];
      const room=(edge-foe.x)*dir;
      if (!Number.isFinite(wall) || Math.abs(edge-wall)>2 || room<55 || room>155) return null;
      sweep={map,dir,serial:self.stateSerial,last:frame-1,target:foe.id};
    }
    if (sweep.map!==map || sweep.serial!==self.stateSerial || sweep.target!==foe.id ||
        sweep.last+1!==frame || sweep.dir!==dir || held.some(k=>k!==forward && k!=='Z' && k!=='X'))
      return reset();
    sweep.last=frame;
    return previous.includes('X')?[]:['X'];
  }
  return {keys,reset};
}
