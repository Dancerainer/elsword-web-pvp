import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {SKILL_SLOT_KEYS} from './skill-availability.mjs';

const idle=s=>s==='RSI_WAIT' || s==='ESSI_SWORD_WAIT' || s==='RSI_WALK';

// A rising slash can put GM and Raven on the same spot with too much
// knockdown for three jabs. Lift toward the adjacent high shelf before
// starting the jab string. Reserve a connected descent for the next lift.
function climb(self,foe,map,previous,held) {
  const kd=foe.knockdown,dir=self.facing;
  if (self.state!=='RSI_JUMP_LANDING' || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || !previous.includes('DOWN') ||
      !held.includes('Z') || foe.state!=='RSI_DAMAGE_SMALL_BACK' || foe.facing!==dir ||
      !kd || kd.now<kd.max*.77 || Math.hypot(self.x-foe.x,self.z-foe.z)>12) return null;
  const start=map.lines.find(l=>l.lineId===self.lineId);
  if (!start || !normalFloor(start) || Math.abs(start.end[1]-start.start[1])>8) return null;
  const [front,rear]=dir>0?['end','start']:['start','end'];
  const lip=start[front],room=(lip[0]-self.x)*dir;
  if (room<30 || room>70 || Math.abs(lip[2]-self.z)<25) return null;
  const deck=map.lines.find(l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
    Math.hypot(l[rear][0]-lip[0],l[rear][2]-lip[2])<12 &&
    l.start[1]-self.y>220 && l.start[1]-self.y<260 && l.end[0]-l.start[0]>245);
  const slope=deck && joinedFloor(map,deck,dir);
  const foot=slope && joinedFloor(map,slope,dir);
  if (!foot || slope[rear][1]-slope[front][1]<80 || Math.abs(foot.start[1]-foot.end[1])>8) return null;
  return {dir,lip,deck,slope,foot,stage:'dash',high:true};
}

export function createGmBendLift() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (self.professionId!=='GM' || foe.professionId!=='RF' || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.dashBlock ||
        self.buffControls?.inputBlock || self.knockdown?.activated || foe.knockdown?.activated ||
        foe.superArmor ||
        self.manaBreak?.pendingDown ||
        !foe.state.startsWith('RSI_DAMAGE_')) return reset();
    if (foe.manaBreak?.pendingDown) {
      // Do not spend a jab on a paid break. On a connected descent,
      // keep moving until the fall is steep enough to brake over the ramp.
      if (run?.stage!=='spike' || run.map!==map || run.last+1!==tick ||
          self.state!=='RSI_JUMP_COMBO_X' || self.grounded || self.lastTouchLineId!==run.slope.lineId ||
          self.vy<= -1800 || self.vy>=0) return reset();
      run.last=tick;
      return self.vy> -800 ? [run.dir>0?'RIGHT':'LEFT'] : ['DOWN'];
    }
    if (foe.invincible || foe.forceInvincible>0) return reset();
    if (!run) {
      const lift=climb(self,foe,map,previous,held);
      if (!lift) return null;
      run={...lift,map,last:tick-1,start:tick};
    }
    if (map!==run.map || tick!==run.last+1 || tick-run.start>410) return reset();
    run.last=tick;
    const {dir,deck,foot,slope,lip}=run,drive=dir>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*dir;
    if (run.stage==='dash') {
      if (self.state==='RSI_DASH_COMBO_X') {
        if (self.animationTime<.466) return [];
        if (foe.state!=='RSI_DAMAGE_AIR_UP') return reset();
        run.stage='launch';
        return [drive];
      }
      if (!self.grounded || tick-run.start>8) return reset();
      if (self.state==='RSI_DASH') return [drive,'X'];
      return previous.includes(drive)?[]:[drive];
    }
    if (run.stage==='jab') {
      if (self.state==='RSI_JUMP_DOWN' && !self.grounded && !foe.grounded &&
          self.lastTouchLineId===foe.lastTouchLineId && foe.state==='RSI_DAMAGE_SMALL_BACK' &&
          foe.y-self.y>150 && foe.vy< -900 && gap>0 && gap<=18) {
        reset();
        return ['Z'];
      }
      if (self.state==='ESI_COMBO_ZZZZ' && foe.state==='RSI_DAMAGE_AIR_UP') {
        run.stage='launch';
        run.high=false;
      } else {
        const slot=self.loadout?.findIndex(s=>s?.skillId===28008);
        if (slot>=0 && held.includes(SKILL_SLOT_KEYS[slot]) && self.grounded &&
            (self.lineId===deck.lineId || self.lineId===slope.lineId) && gap>=0 && gap<130 &&
            foe.hp>foe.hpMax*.35 && /^RSI_DAMAGE_(SMALL|BIG)_BACK$/.test(foe.state))
          return previous.includes('Z')?[]:['Z'];
        return null;
      }
    }
    if (run.stage==='launch') {
      if (self.state==='ESI_COMBO_ZZZZ') return null;
      if (self.grounded && idle(self.state) && foe.state==='RSI_DAMAGE_AIR_UP') return [drive,'UP'];
      if (self.state!=='RSI_JUMP_UP') return reset();
      run.stage='rise';
    }
    if (run.stage==='rise') {
      if (self.state!=='RSI_JUMP_UP' || self.vy<200 || gap<0 || gap>190) return reset();
      const motion=run.high && (self.x-lip[0])*dir>=15?[]:[drive];
      const high=run.high && self.lastTouchLineId===deck.lineId && self.y>=deck.start[1]+22;
      if (!high && (run.high || self.vy>940)) return motion;
      run.stage='spike';
      return [...motion,'X'];
    }
    if (run.stage==='spike') {
      if (!self.grounded) return !run.high && self.vy> -1200?[drive,'DOWN']:['DOWN'];
      if (![deck,slope,foot].some(l=>l.lineId===self.lineId)) return reset();
      run.stage='catch';
    }
    if (self.state==='RSI_COMBO_Z') {
      run.stage='jab';
      return null;
    }
    if (foe.state!=='RSI_DAMAGE_AIR_FLY_BACK' || gap<0 || gap>150) return reset();
    if (run.high?foe.vy> -370:self.animationTime<.11) return [];
    return previous.includes('Z')?[]:['Z'];
  }
  return {keys,reset};
}
