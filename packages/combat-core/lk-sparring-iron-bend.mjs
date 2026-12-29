import {retreatArc} from './sparring-armor-standoff.mjs';

const idle=a=>a.grounded && (a.state==='RSI_WAIT' || a.state==='ESSI_SWORD_WAIT');

// A short segment on a bend can have very little room in local X.
// Follow reciprocal ground links in both directions to verify that
// the knight can reach us and that a full retreat stays on the lane.
function startRun(self,foe,map,frame) {
  if (!idle(self) || !idle(foe) || !(self.forceInvincible>0) || self.superArmor ||
      self.canNotJumpTime>0 || self.downForce || foe.invincible || foe.skillId!=null ||
      foe.mp<100 || Math.abs(self.y-foe.y)>=115 || Math.hypot(self.x-foe.x,self.z-foe.z)>=675) return null;
  const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
  if (!(iron>=1.2)) return null;
  const dir=Math.sign(self.x-foe.x);
  const lane=retreatArc(map,self,dir,.46);
  if (!lane || lane.reach<1770 || ![...lane.lines].some(l=>Math.abs(l.end[2]-l.start[2])>25)) return null;
  const approach=retreatArc(map,self,-dir,.46);
  if (!approach || ![...approach.lines].some(l=>l.lineId===foe.lineId)) return null;
  return {map,dir,key:dir>0?'RIGHT':'LEFT',start:frame,x:self.x,z:self.z,room:lane.reach};
}

// Start while stand-up protection still covers the initial dash taps.
// A skill stop can already catch an unprotected runner on the first hop.
export function createLkIronBend() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (foe.professionId!=='LK' || !foe.superArmor || self.skillId!=null ||
        self.state.startsWith('RSI_DAMAGE_') || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.hp<=0 || foe.hp<=0) return reset();
    if (!run && !held.length && !previous.length) run=startRun(self,foe,map,frame);
    if (!run) return null;
    const {key,dir,start}=run,age=frame-start;
    if (run.map!==map || (self.x-foe.x)*dir<=0) return reset();
    run.room-=Math.hypot(self.x-run.x,self.z-run.z);
    run.x=self.x;
    run.z=self.z;
    if (self.downForce && previous.includes('DOWN')) return [key,'UP'];
    if (age>96 || run.room<525 || Math.hypot(self.x-foe.x,self.z-foe.z)>1470 ||
        self.grounded && age>8 && self.state!=='RSI_DASH') return reset();
    if (age===1) return [];
    if (self.grounded && self.state==='RSI_DASH' && !previous.includes('UP')) return [key,'UP'];
    if (!self.grounded && self.state==='RSI_DASH_JUMP' && self.vy>0 && self.vy<2250 && !self.downForce)
      return [key,'DOWN'];
    return [key];
  }
  return {keys,reset};
}
