import {normalFloor,surfaceBelow,joinedFloor} from './sparring-lane-navigation.mjs';

const lift='RSI_DASH_COMBO_X',spike='RSI_JUMP_COMBO_X';
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<5 &&
  Math.abs(line.start[2]-line.end[2])<12;

// With a shelf overhead the dash launcher needs enough travel to
// throw Raven beyond its edge. Check for the lower pickup as well.
function lateLaunch(self,foe,map) {
  const kd=foe.knockdown,after=kd?.now+Math.max(0,kd?.pending??0);
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.state!=='RSI_COMBO_ZZZ' || self.animationTime>.26 || foe.state!=='RSI_DAMAGE_SMALL_FRONT' ||
      !(kd?.max>0 && after>=kd.max*.88 && after<kd.max) ||
      self.canNotJumpTime>0 || self.canNotAttackTime>0 || foe.vx*self.facing<650 ||
      foe.facing===self.facing || !map?.lines) return null;
  const dir=self.facing,edge=dir>0?'end':'start',gap=(foe.x-self.x)*dir;
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  if (!flat(floor) || gap<65 || gap>90 || joinedFloor(map,floor,dir)) return null;
  const room=(floor[edge][0]-self.x)*dir;
  if (room<390 || room>440) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+d*dir,self.y+h,self.z,20);
  const above=at(125,285),below=at(540,25);
  if (!flat(above) || !flat(below) || Math.abs(above.start[1]-self.y-240)>8 ||
      Math.abs(below.start[1]-self.y+240)>8 || at(40,285)!==above || at(225,285)!==above ||
      at(360,480)!==floor || at(480,480)!==below || at(830,25)!==below) return null;
  return {dir,base:floor.lineId,lower:below.lineId,y:self.y,target:foe.id,map};
}

export function createLateLaunch() {
  let path;
  function reset() { path=null;return null; }
  function keys(self,foe,map,frame,previous,events) {
    if (!path && self.state!=='RSI_COMBO_ZZZ') return null;
    if (foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 || self.inputLock ||
        self.skillId!=null || foe.skillId!=null || self.worldStop || foe.worldStop ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || Math.abs(self.z-foe.z)>20) return reset();
    const hit=state=>events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.origin?.state===state && e.amount>0 && !e.guarded && !e.countered);
    if (!path) {
      if (!hit('RSI_COMBO_ZZZ')) return null;
      path=lateLaunch(self,foe,map);
      if (!path) return null;
      path.last=frame-1;
      path.start=frame;
    }
    const p=path,dir=p.dir,gap=(foe.x-self.x)*dir,forward=dir>0?'RIGHT':'LEFT';
    if (p.map!==map || p.target!==foe.id || frame!==p.last+1 || frame-p.start>95 ||
        self.facing!==dir || gap<0 || gap>255) return reset();
    p.last=frame;
    if (hit(lift)) p.launched=true;
    if (hit(spike)) p.hit=true;
    if (self.state===lift) return p.launched && self.animationTime>=.68 ? [forward] : [];
    if (!p.launched) {
      if (!self.grounded || self.lineId!==p.base || !foe.state.startsWith('RSI_DAMAGE_SMALL_') ||
          frame-p.start>10) return reset();
      if (self.state==='RSI_DASH') return [forward,'X'];
      return previous.includes(forward) ? [] : [forward];
    }
    if (!/^RSI_DAMAGE_AIR_(UP|FALL|DOWN)$/.test(foe.state)) return reset();
    if (self.grounded) {
      if (self.lineId===p.base && !p.air && !self.canNotJumpTime)
        return previous.includes('UP') ? [forward] : [forward,'UP'];
      if (p.hit && self.lineId===p.lower && self.state===spike) return [];
      const jab=p.hit && self.lineId===p.lower && self.state==='RSI_JUMP_LANDING' &&
        gap<145 && !self.canNotAttackTime && !previous.includes('Z');
      reset();
      return jab ? ['Z'] : null;
    }
    p.air=true;
    if (self.state===spike) return gap<=105 ? ['DOWN'] : [forward,'DOWN'];
    if (self.state==='RSI_JUMP_UP' && self.y-p.y>=115 && self.vy>0 &&
        !self.canNotAttackTime && !previous.includes('X')) return [forward,'X'];
    if (self.vy>0) return [forward];
    return reset();
  }
  return {keys,reset};
}
