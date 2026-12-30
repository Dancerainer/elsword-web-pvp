import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const horizontal=dir=>dir>0?'RIGHT':'LEFT';

// The drill is already facing out over the edge. Running off the
// opposite lip drops LK to a lower lane and gives away the next catch.
// Use the space behind Raven for three short hops while armor is active.
function pocket(self,foe,map) {
  if (self.state!=='ESSI_SWORD_WAIT' || !self.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || self.superArmor || Math.abs(self.vx)>5 ||
      self.facing===foe.facing || foe.animationTime<1.49 || foe.animationTime>1.74) return null;
  const dir=foe.facing,gap=(foe.x-self.x)*dir;
  if (gap<145 || gap>245 || Math.abs(foe.y-self.y)>8) return null;
  const line=map.lines.find(l=>l.lineId===self.lineId);
  if (!line || !normalFloor(line) || Math.abs(line.end[1]-line.start[1])>7 ||
      Math.abs(line.end[2]-line.start[2])>18) return null;
  const room=(line[dir>0?'end':'start'][0]-foe.x)*dir;
  const away=(self.x-line[dir>0?'start':'end'][0])*dir;
  if (room<0 || room>70 || away<45 || away>160 ||
      surfaceBelow(map,foe.x-dir*85,self.y+210,self.z,20)!==line) return null;
  return {dir,line:self.lineId,y:self.y};
}

export function createLkDrillHops() {
  let route;
  function reset(){route=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (foe.professionId!=='RF' || foe.state!=='RSI_A_RF_MEGADRILL_BREAK' ||
        foe.skillId!==24203 || !foe.superArmor || !foe.grounded || self.hp<=0 || foe.hp<=0 ||
        self.hitStop || self.worldStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.canNotJumpTime>0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        Math.abs(self.z-foe.z)>20 || !map?.lines) return reset();
    if (!route) {
      if (held.length || previous.length) return null;
      const plan=pocket(self,foe,map);
      if (!plan) return null;
      route={...plan,map,target:foe.id,start:frame,last:frame-1,drops:0};
    }
    const p=route,dir=horizontal(p.dir);
    if (p.last+1!==frame || p.map!==map || p.target!==foe.id || frame-p.start>=29 ||
        foe.facing!==p.dir || foe.lineId!==p.line || (foe.x-self.x)*p.dir<35 ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==p.line ||
        !['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_JUMP','RSI_DASH_JUMP_LANDING'].includes(self.state))
      return reset();
    p.last=frame;
    if (self.state==='RSI_DASH' && !previous.includes('UP')) return [dir,'UP'];
    if (self.downForce && previous.includes('DOWN')) return [dir,'UP'];
    if (self.state==='RSI_DASH_JUMP' && self.vy>0 && self.y-p.y>90) {
      p.drops++;
      return [dir,'DOWN'];
    }
    if (self.grounded && self.state!=='RSI_DASH' && previous.includes(dir)) return [];
    if (p.drops===3) reset();
    return [dir];
  }
  return {keys,reset};
}
