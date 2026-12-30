import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 &&
  Math.abs(l.start[2]-l.end[2])<15;
const key=dir=>dir>0?'RIGHT':'LEFT';

// A frontal jab or Roll would strike the Core. Cross above Raven,
// turn onto the overlapping shelf and cut back from its inner lip.
function crossing(self,foe,map,previous) {
  if (self.state!=='RSI_WAIT' || previous.length || !self.grounded || self.lineId==null ||
      !self.superArmor || !self.awakening?.remaining || self.canNotJumpTime>0 ||
      self.wayOfSword?.state!==1 || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
      !foe.grounded || foe.lineId!==self.lineId || foe.state!=='RSI_COMBO_Z' ||
      foe.facing!==self.facing || foe.worldStop<30.99/60 ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      !(foe.awakening?.remaining>1) || !foe.core?.level || foe.core.phase!=='idle' ||
      Math.abs(self.y-foe.y)>5 || !map?.lines) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  if (gap<60 || gap>115) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const ledge=surfaceBelow(map,foe.x-dir*100,self.y+335,self.z,20);
  if (!flat(floor) || !flat(ledge) || Math.abs(ledge.start[1]-self.y-240)>5) return null;
  const room=(floor[dir>0?'end':'start'][0]-foe.x)*dir;
  const lip=ledge[dir>0?'end':'start'][0],run=(foe.x-lip)*dir;
  if (run<45 || run>68 || room<320 || (lip-floor[dir>0?'start':'end'][0])*dir<45 ||
      surfaceBelow(map,foe.x,self.y+335,self.z,20)!==floor) return null;
  return {dir,target:foe.id,source:self.lineId,top:ledge.lineId};
}

export function createLkBlueReturn() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous,events) {
    if (foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 || self.inputLock ||
        self.worldStop || self.skillId!=null || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.manaBreak?.pendingDown || foe.skillId!=null ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.core?.parrying ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
        Math.abs(self.z-foe.z)>20) return reset();
    if (!plan) {
      plan=crossing(self,foe,map,previous);
      if (!plan) return null;
      plan.start=frame;
      plan.last=frame-1;
    }
    const p=plan,age=frame-p.start,back=key(p.dir),toward=key(-p.dir);
    if (age>120 || p.target!==foe.id || frame!==p.last+1 ||
        self.state.startsWith('RSI_DAMAGE_') || !foe.grounded || foe.lineId!==p.source) return reset();
    p.last=frame;
    for (const e of events) {
      if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==foe.id || !(e.amount>0)) continue;
      if (e.guarded || e.countered) return reset();
      if (e.origin?.state==='RSI_JUMP_COMBO_Z') p.hit=true;
      if (e.origin?.state==='RSI_COMBO_XXX') return reset();
    }
    if (p.hit) {
      if (!/^RSI_DAMAGE_(SMALL|BIG)_BACK$/.test(foe.state) || self.facing!==p.dir ||
          Math.abs(self.x-foe.x)>185) return reset();
      if (self.state==='RSI_JUMP_COMBO_Z') return [];
      if (!self.grounded || self.lineId!==p.source || !['RSI_JUMP_LANDING','RSI_COMBO_X','RSI_COMBO_XX','RSI_COMBO_XXX'].includes(self.state)) return reset();
      if (self.state==='RSI_COMBO_XXX' || previous.includes('X')) return [];
      return ['X'];
    }
    if (self.state==='RSI_JUMP_COMBO_Z') return age<=32?['DOWN']:reset();
    if (foe.worldStop<=0 || foe.state!=='RSI_COMBO_Z' || age>27 ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock) return reset();
    if (age<3) return age===1?[]:[toward];
    if (age===3) return self.state==='RSI_DASH'?[toward,'UP']:reset();
    if (self.state==='RSI_DASH_JUMP') {
      if (self.y-foe.y<290) return [toward];
      return (foe.x-self.x)*p.dir>70?[back,'DOWN']:reset();
    }
    if (self.state==='RSI_JUMP_UP') return [back,'DOWN'];
    if (self.state==='RSI_JUMP_LANDING' && self.lineId===p.top) {p.landed=true;return ['DOWN'];}
    if (self.state!=='RSI_JUMP_DOWN') return reset();
    if (!p.landed) return ['DOWN'];
    const gap=(foe.x-self.x)*p.dir;
    return self.facing===p.dir && gap>=30 && gap<=75 && self.y-foe.y<210?['Z']:reset();
  }
  return {keys,reset};
}
