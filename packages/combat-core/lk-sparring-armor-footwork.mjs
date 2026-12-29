import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {protection as armor,retreatArc} from './sparring-armor-standoff.mjs';

const idle=a=>a.grounded && (a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT') && Math.abs(a.vx)<10;
const key=d=>d>0?'RIGHT':'LEFT';
const level=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8;

// Look past the end of the current ramp. A short overlap on the
// horizontal plane is common where a platform continues above it.
function exitDeck(map,self,dir) {
  const path=retreatArc(map,self,dir);
  if (!path || path.reach<260 || path.reach>1500) return null;
  const floor=[...path.lines].at(-1);
  const end=floor[dir>0?'end':'start'];
  if (!level(floor) || Math.abs(end[2]-self.z)>15 ||
      Math.abs(floor.end[2]-floor.start[2])>8 || floor.end[0]-floor.start[0]<400) return null;
  const at=d=>surfaceBelow(map,end[0]+dir*d,end[1]+350,end[2],20);
  const top=at(160);
  if (!level(top) || Math.abs(top.end[2]-top.start[2])>8 || top.start[1]-end[1]<190 || top.start[1]-end[1]>260 ||
      at(35)!==top || at(325)!==top) return null;
  return {floor,end,top,path};
}

export function createLkArmorFootwork() {
  let quiet=0,last,plan;
  function reset(){quiet=0;plan=null;last=undefined;return null;}
  function keys(self,foe,map,tick,previous,escape) {
    if (last+1!==tick) reset();
    last=tick;
    if (self.professionId!=='LK' || !self.superArmor || !foe.superArmor || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null || !Array.isArray(escape) ||
        self.hitStop>0 || self.inputLock>0 || self.worldStop>0 || self.invincible || self.forceInvincible>0 ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.invincible || foe.forceInvincible>0) return reset();
    const dir=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    const left=Math.min(armor(self),armor(foe));
    if (!dir || !(left>0) || escape.some(k=>k!==key(dir) && k!=='UP')) return reset();
    // A distant rival can keep alternating walks, stops and dash jumps
    // without entering range. Keep the feint clock running across those
    // transitions. Close pursuit and attack states still take priority.
    // Do not jump into a funded opponent who can descend from above.
    const descendingThreat=foe.mp>=100 && foe.y>self.y+120 && foe.vx*dir>0;
    const feintRoom=!plan && !descendingThreat && foe.professionId==='LK' && gap>920 &&
      foe.vx*dir<650 && ['RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_DASH_JUMP','RSI_DASH_JUMP_LANDING',
        'RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(foe.state);
    const watching=idle(foe) || feintRoom || gap>510 && Math.abs(foe.vx)<50 &&
      ['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(foe.state);
    if (!watching && !(plan?.jump && gap>1250 && !foe.grounded)) return reset();
    if (plan) {
      const age=tick-plan.start;
      if (dir!==plan.dir || plan.map!==map || age>145) return reset();
      const away=key(dir);
      if (!map.lines.includes(plan.top) || !map.lines.includes(plan.floor)) return reset();
      if (self.grounded){
        if (plan.jump || !plan.path.lines.has(map.lines.find(l=>l.lineId===self.lineId))) return reset();
        if (self.state==='RSI_DASH' && self.facing===dir && self.lineId===plan.floor.lineId &&
            (plan.end[0]-self.x)*dir<305) {
          if (self.canNotJumpTime>0 || previous.includes('UP') || (plan.end[0]-self.x)*dir<135) return reset();
          plan.jump=true;
          return [away,'UP'];
        }
        if (!idle(self) && !['RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
        return age===1 ? [] : [away];
      }
      if (!plan.jump || !['RSI_DASH_JUMP','RSI_JUMP_DOWN','RSI_JUMP_UP'].includes(self.state)) return reset();
      return (self.x-plan.end[0])*dir<70?[away]:[];
    }
    if (escape.length || self.downForce || !idle(self) || self.canNotJumpTime>0 || previous.length) {
      quiet=0;return null;
    }
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || left<1.3) return reset();
    // On a bend the diagonal vault needs 24 uninterrupted samples to
    // clear the last dash tap. A simple hop would restart that timer.
    const angledMirror=foe.professionId==='LK' && self.lineId===foe.lineId &&
      Math.abs(floor.end[2]-floor.start[2])>=.65*Math.abs(floor.end[0]-floor.start[0]);
    if (++quiet<(angledMirror?25:14)) return null;
    quiet=0;
    if (left>=2.1 && gap<1000 && self.mp<foe.mp && self.y-foe.y<200) {
      const deck=exitDeck(map,self,dir);
      if(deck) {plan={...deck,dir,map,start:tick};return [key(dir)];}
    }
    // Do not synchronize jumps with a distant GM or offer an easy
    // landing punish to an uncommitted, low-MP opponent.
    if (foe.professionId==='GM' && (foe.mp<90 || gap>1000)) return null;
    if (Math.min(self.x-floor.start[0],floor.end[0]-self.x)<24 ||
        surfaceBelow(map,self.x,self.y+32,self.z,25)!==floor) return null;
    const target=surfaceBelow(map,self.x,self.y+390,self.z,25);
    if (target!==floor && (!level(target) || target.start[1]-self.y>315 ||
        Math.min(self.x-target.start[0],target.end[0]-self.x)<50)) return null;
    return ['UP'];
  }
  return {keys,reset};
}
