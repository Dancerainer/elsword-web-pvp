import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=(line,z)=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<6 &&
  Math.abs(line.start[2]-z)<20 && Math.abs(line.end[2]-z)<20;

// If GM holds the platform above a corner, waiting for her to drop
// wastes the protection from standing up. Run under the lip, keeping
// the jumps low until the descending slash can no longer reach.
function passage(self,foe,map,previous) {
  if (!self.grounded || self.state!=='RSI_WAIT' || !(self.forceInvincible>.24) ||
      self.lineId==null || !foe.grounded || foe.lineId==null ||
      !['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(foe.state) ||
      foe.y-self.y<450 || foe.y-self.y>500 || Math.abs(foe.vx)>600 ||
      previous.length || foe.skillId!=null) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (foe.facing!==-dir || gap<140 || gap>320) return null;
  const time=foe.buffs?.find(b=>b.templateId===542)?.finalizers?.find(f=>f.kind==='time')?.remaining;
  if (!(time>1.6)) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const shelf=map.lines.find(l=>l.lineId===foe.lineId);
  if (!flat(floor,self.z) || !flat(shelf,self.z)) return null;
  const wall=dir>0?'start':'end',lip=dir>0?'end':'start';
  if ((self.x-floor[wall][0])*dir>120 || (floor[lip][0]-self.x)*dir<2600 ||
      Math.abs(floor[wall][0]-shelf[wall][0])>30 ||
      (shelf[lip][0]-foe.x)*dir<145) return null;
  // A low ceiling or another lane crossing the first hops can put
  // Raven on the same platform as the pursuer.
  for (let x=80;x<=1200;x+=80)
    if (surfaceBelow(map,self.x+dir*x,self.y+175,self.z,18)!==floor) return null;
  return {dir,floor:floor.lineId,y:self.y};
}

export function createRfStandupPass() {
  let run,turn;
  function reset(){run=turn=null;return null;}
  function keys(self,foe,map,tick,previous) {
    if (turn || foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING') {
      if (!map?.lines || foe.professionId!=='GM' || foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' ||
          !foe.grounded || self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
          self.hp<=0 || foe.hp<=0 || self.canNotJumpTime>0 || self.buffControls?.jumpBlock ||
          self.buffControls?.dashBlock || self.buffControls?.inputBlock || Math.abs(self.z-foe.z)>20)
        return reset();
      if (!turn) {
        if (self.state!=='RSI_JUMP_UP' || self.grounded || self.vy<=0 || self.vy>520 ||
            foe.y-self.y<70 || foe.y-self.y>150) return null;
        const dir=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
        if (gap<280 || gap>400 || self.vx*dir<320) return null;
        const mid=surfaceBelow(map,self.x+dir*120,self.y,self.z,18);
        const high=map.lines.find(l=>l.lineId===foe.lineId);
        const low=surfaceBelow(map,self.x+dir*600,self.y+300,self.z,18);
        if (!flat(mid,self.z) || !flat(high,self.z) || !flat(low,self.z) ||
            Math.abs(high.start[1]-mid.start[1]-240)>15 || Math.abs(mid.start[1]-low.start[1]-240)>15 ||
            surfaceBelow(map,self.x+dir*215,self.y+15,self.z,18)!==mid ||
            self.lastTouchLineId!==mid.lineId) return null;
        turn={dir,mid:mid.lineId,foe:foe.id,last:tick-1,start:tick};
      }
      // Feint away from the wake-up on the middle shelf. Reverse in
      // the air before the outer platform slips out of reach.
      const key=turn.dir>0?'RIGHT':'LEFT';
      if (turn.foe!==foe.id || ++turn.last!==tick || tick-turn.start>48 ||
          (self.x-foe.x)*turn.dir>=790 || self.grounded && self.lineId!==turn.mid ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_JUMP_LANDING','RSI_DASH','RSI_DASH_JUMP',
            'RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
      if (self.state==='RSI_DASH') return [key,'UP'];
      return self.grounded && previous.includes(key)?[]:[key];
    }
    if (!run && self.state!=='RSI_WAIT') return null;
    if (!map?.lines || foe.professionId!=='GM' || !foe.superArmor ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || self.manaBreak?.pendingDown ||
        self.manaBreak?.active || self.inputLock || self.worldStop || self.hitStop ||
        self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || Math.abs(self.z-foe.z)>20) return reset();
    if (!run) {
      const route=passage(self,foe,map,previous);
      if (!route) return null;
      run={...route,target:foe.id,map,start:tick,last:tick-1};
    }
    const r=run,forward=r.dir>0?'RIGHT':'LEFT',lead=(self.x-foe.x)*r.dir;
    if (tick!==r.last+1 || tick-r.start>80 || r.target!==foe.id || r.map!==map ||
        (self.grounded && self.lineId!==r.floor) || self.facing!==r.dir ||
        (lead<0 && foe.y-self.y<215)) return reset();
    r.last=tick;
    if (self.state==='RSI_DASH_JUMP' && self.downForce && previous.includes('DOWN'))
      return [forward,'UP'];
    if (lead>=405) return reset();
    if (self.state==='RSI_DASH') return previous.includes('UP')?[forward]:[forward,'UP'];
    if (self.grounded && ['RSI_WAIT','RSI_WALK','RSI_DASH_JUMP_LANDING'].includes(self.state))
      return previous.includes(forward)?[]:[forward];
    if (self.state!=='RSI_DASH_JUMP') return reset();
    if (!self.downForce && self.vy>0 && self.y-r.y>=90) return [forward,'DOWN'];
    return [forward];
  }
  return {keys,reset};
}
