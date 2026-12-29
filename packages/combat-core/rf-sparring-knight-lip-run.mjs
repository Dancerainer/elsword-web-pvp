import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Catch a frozen knight at the outer edge of a one-way shelf.
// Cross under a rising target and turn back, or chase a low fall
// from the inside and let the existing pickup follow it to the floor.
export function createKnightLipRun() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,foe,map,tick) {
    if (foe.professionId!=='LK' || foe.grounded || foe.skillId!=null || !map?.lines ||
        !(foe.worldStop>0) || foe.invincible || foe.superArmor || foe.wayOfSword?.state===-2 ||
        self.skillId!=null || self.worldStop>0 || self.hitStop>0 || self.inputLock ||
        self.buffControls?.dashBlock || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.state.startsWith('RSI_DAMAGE_') || Math.abs(self.z-foe.z)>20) return reset();
    if (!plan) {
      if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
          !self.awakening?.remaining || Math.round(foe.worldStop*60)<35) return null;
      const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
      const cross=foe.state==='RSI_DASH_JUMP' && foe.facing===-dir &&
        gap>=200 && gap<=220 && rise>=340 && rise<=360 && foe.vy>1700;
      const chase=foe.state==='RSI_JUMP_DOWN' && foe.facing===dir &&
        gap>=600 && gap<=625 && rise>=185 && rise<=200 && Math.abs(foe.vx)<60;
      if (!cross && !chase) return null;
      const toward=cross?dir:-dir;
      const shelf=surfaceBelow(map,foe.x+100*toward,self.y+260,self.z,25);
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(shelf) || !normalFloor(floor) ||
          Math.abs(shelf.start[1]-self.y-240)>5 || Math.abs(shelf.start[1]-shelf.end[1])>5 ||
          Math.abs((toward>0?shelf.start:shelf.end)[0]-foe.x)>15 ||
          (cross ? foe.lastTouchLineId!==shelf.lineId : foe.lastTouchLineId!==self.lineId) ||
          surfaceBelow(map,foe.x-200*toward,self.y+25,self.z,25)!==floor) return null;
      plan={dir,cross,target:foe.id,y:self.y,last:tick-1,start:tick};
    }
    const p=plan,age=tick-p.start;
    if (p.target!==foe.id || tick!==p.last+1 || age>33) return reset();
    p.last=tick;
    const forward=p.dir>0?'RIGHT':'LEFT',back=p.dir>0?'LEFT':'RIGHT';
    if (p.blade) return tick-p.blade<=4?['DOWN']:reset();
    if (age===1) return [];
    const gap=(foe.x-self.x)*p.dir;
    if (self.grounded) {
      if (self.state==='RSI_DASH' && gap<=(p.cross?148:510)) return [forward,'UP'];
      return [forward];
    }
    if (self.y-p.y<285) return [forward];
    if (p.cross && (self.facing===p.dir || self.y<foe.y-22)) return [back];
    p.blade=tick;
    return [p.cross?back:forward,'Z'];
  }
  return {keys,reset};
}
