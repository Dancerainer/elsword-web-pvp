import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const level=line=>line && normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.abs(line.start[2]-line.end[2])<=15;

// A running opponent below the edge can escape on thaw. Jumping up
// from a short shelf can put RF on another shelf above the target.
// Budget the dash, a few frames of free fall and the slash instead.
function descent(self,foe,map) {
  if (self.state!=='RSI_WAIT' || !self.grounded || !foe.grounded ||
      !map?.lines || self.lineId===foe.lineId || Math.abs(self.y-foe.y-240)>8) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (gap<295 || gap>620) return null;
  const ledge=map.lines.find(l=>l.lineId===self.lineId);
  const floor=map.lines.find(l=>l.lineId===foe.lineId);
  if (!level(ledge) || !level(floor)) return null;
  // On a short shelf over a continuous lane, step toward the lip
  // before dropping. Going straight down can make the air slash
  // fall short. Jumping back up clears the frozen target entirely.
  if (foe.professionId==='LK' && foe.facing===-dir && foe.state==='RSI_DASH' &&
      foe.vx*dir< -400 && gap<=390 && foe.worldStop*60>=27) {
    const edge=dir>0?'end':'start',room=(ledge[edge][0]-self.x)*dir;
    if (room>=85 && room<=155 && gap-room<=275 && gap-room>=155 &&
        ledge.end[0]-ledge.start[0]<360 && (floor[edge][0]-foe.x)*dir>280 &&
        [self.x,ledge[edge][0],foe.x].every(x=>surfaceBelow(map,x,self.y-25,self.z,20)===floor))
      return {dir,base:self.lineId,lower:foe.lineId,target:foe.id,through:true,room};
  }
  if (gap<350) return null;
  // The opponent is facing away on a second shelf. Drop through the
  // current floor within dash-jump reach. Running to its end can take
  // longer than the freeze, even when the target is already in view.
  if (self.facing===foe.facing) {
    const lane=foe.state==='RSI_WAIT' || foe.state==='ESSI_SWORD_WAIT' ||
      foe.state==='RSI_DASH' && foe.vx*dir>0;
    const edge=dir>0?'end':'start';
    if (!lane || foe.worldStop*60<15+Math.ceil((gap-345)/13) ||
        (ledge[edge][0]-foe.x)*dir< -100 || (floor[edge][0]-foe.x)*dir<185 ||
        surfaceBelow(map,foe.x-dir*180,self.y-25,self.z,20)!==floor ||
        surfaceBelow(map,foe.x,self.y-25,self.z,20)!==floor) return null;
    return {dir,base:self.lineId,lower:foe.lineId,target:foe.id,through:true};
  }
  if (foe.state!=='RSI_DASH' || foe.vx*dir>=0 || gap<455 || gap>580 ||
      ledge[dir>0?'nextLine':'beforeLine']!==-1) return null;
  const edge=dir>0?'end':'start',room=(ledge[edge][0]-self.x)*dir;
  const beyond=gap-room,runout=(floor[edge][0]-foe.x)*dir;
  // When the opponent is underneath the current floor, running off
  // the far end overshoots. Start a drop over the near side instead.
  if (foe.professionId==='LK') {
    const near=floor[dir>0?'start':'end'][0],overlap=(ledge[edge][0]-near)*dir;
    if (beyond>0 || beyond< -130 || overlap<170 || overlap>270 ||
        (foe.x-near)*dir<115 || (foe.x-near)*dir>185 || runout<450 ||
        foe.worldStop*60<15+Math.ceil((gap-280)/13) ||
        surfaceBelow(map,near+dir*65,self.y-25,self.z,20)!==floor) return null;
    return {dir,base:self.lineId,lower:foe.lineId,target:foe.id,near};
  }
  // A long landing lane also works when the main floor continues
  // under the shelf. Check the entire approach for intervening steps.
  if (runout>220 && (surfaceBelow(map,self.x,self.y-25,self.z,20)!==floor ||
      clearDropDeck(map,ledge,dir,beyond,20)!==floor)) return null;
  if (room<90 || beyond<310 || beyond>390 || runout<80 ||
      foe.worldStop*60<12+Math.ceil(room/13)+Math.ceil((beyond-275)/21) ||
      surfaceBelow(map,ledge[edge][0]+dir*25,self.y+10,self.z,20)!==floor ||
      surfaceBelow(map,foe.x,self.y+10,self.z,20)!==floor) return null;
  return {dir,base:self.lineId,lower:foe.lineId,target:foe.id};
}

export function createFallingSlash() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,awaiting) {
    if (!plan && !awaiting) return null;
    if (!['GM','LK'].includes(foe.professionId) || !self.awakening?.remaining || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.inputLock || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.buffControls?.dashBlock ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || foe.buffs?.some(b=>b.templateId===238) ||
        Math.abs(self.z-foe.z)>20) return reset();
    const ice=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
    if (!plan) {
      if (!ice || self.hitStop || self.canNotAttackTime || self.buffControls?.jumpBlock) return null;
      plan=descent(self,foe,map);
      if (!plan) return null;
      plan.start=tick;
      plan.last=tick-1;
    }
    const p=plan,gap=(foe.x-self.x)*p.dir,forward=p.dir>0?'RIGHT':'LEFT';
    if (tick!==p.last+1 || tick-p.start>58 || p.target!==foe.id || p.dir!==self.facing ||
        gap<=0 || gap>640 || !foe.grounded || foe.lineId!==p.lower) return reset();
    p.last=tick;
    if (p.swing) {
      if (!ice && !foe.state.startsWith('RSI_DAMAGE_SMALL_')) return reset();
      if (self.state==='RSI_DASH_JUMP_COMBO_Z') return p.near!=null || p.through ? [forward,'DOWN'] : ['DOWN'];
      const jab=self.grounded && self.lineId===p.lower && (!ice || p.near!=null) && gap<=280 &&
        self.state==='RSI_DASH_JUMP_LANDING' && !self.canNotAttackTime && !previous.includes('Z');
      reset();
      return jab ? ['Z'] : null;
    }
    if (!ice || foe.worldStop*60<6) return reset();
    if (self.grounded && self.lineId===p.base) {
      if (self.state==='RSI_DASH') {
        if (p.through && gap<(p.room?285:345)) return [forward,'DOWN'];
        if (p.near!=null && gap<=300 && (p.near-self.x)*p.dir<=150) return [forward,'DOWN'];
        return [forward];
      }
      if (tick-p.start<6 && ['RSI_WAIT','RSI_WALK'].includes(self.state))
        return previous.includes(forward)?[]:[forward];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vy>0 || self.y-foe.y<60) return reset();
    // Release Down during the first part of the fall. A fresh Down
    // input with Z keeps the slash below the original floor.
    if (p.near!=null || p.through) {
      const early=p.through ? self.y-foe.y>185 : (p.near-self.x)*p.dir>96;
      if (previous.includes('DOWN') || early) return [forward];
      if (self.canNotAttackTime || previous.includes('Z')) return reset();
      p.swing=true;
      return ['DOWN','Z'];
    }
    if (gap>275) return [forward];
    if (self.canNotAttackTime || previous.includes('Z')) return reset();
    p.swing=true;
    return ['Z'];
  }
  return {keys,reset};
}