import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {knightArmorRemaining,retreatArc} from './sparring-armor-standoff.mjs';
import {ordinaryAwakeningKeys} from './skill-availability.mjs';
import {createLkDiagonalEscape} from './lk-sparring-diagonal-escape.mjs';

const idle=a=>a.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(a.state) && Math.abs(a.vx)<10;
const protectedTarget=a=>a.invincible || a.forceInvincible>0 || a.manaBreak?.pendingDown;
const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8;
const timedBody=a=>a.buffs?.some(b=>b.templateId===18 &&
  b.finalizers?.some(f=>f.kind==='time' && f.remaining>0));

// Find the level ground at the head of an uphill run, with room to
// coast onto it and stop outside the opponent's immediate casting range.
function crest(self,foe,map,line,dir){
  const top=joinedFloor(map,line,dir);
  if (!flat(top) || Math.abs(top.start[2]-top.end[2])>25 ||
      top.start[1]-self.y<85 || top.start[1]-self.y>195 ||
      top.start[1]-foe.y<80 || top.end[0]-top.start[0]<450) return null;
  const edge=top[dir>0?'start':'end'][0];
  const rise=(edge-self.x)*dir;
  if (rise<260 || rise>610 || (foe.x-edge)*dir<900 ||
      Math.abs(foe.z-self.z)>25 || Math.abs(top.start[2]-self.z)>25) return null;
  return {top,edge};
}

// An armored mirror can hold both actors motionless until the same frame.
// Use connected ground while it is safe. Recheck range and the opponent's
// action before committing any orb or MP after protection drops.
export function createLkStandoffExit(){
  const diagonal=createLkDiagonalEscape();
  let plan,last,quiet=0,clash,climb;
  function reset(){plan=clash=climb=null;quiet=0;return null;}
  function keys(self,foe,map,tick,previous,escape,roll){
    const step=diagonal.keys(self,foe,map,tick,previous);
    if(step!=null){reset();return step;}
    if (tick!==last+1) reset();
    last=tick;
    if (foe.professionId!=='LK' || self.professionId!=='LK' || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || protectedTarget(self) ||
        protectedTarget(foe)) return reset();
    const dir=Math.sign(foe.x-self.x),key=dir>0?'RIGHT':'LEFT';
    const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
    const left=knightArmorRemaining(foe);
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const other=map.lines.find(l=>l.lineId===foe.lineId);
    // A knight launching from the ramp reaches a jumper above the
    // crest before the rising jab is active. Cross underneath on the
    // ground as Iron Body ends, retaining the usual break reserve.
    if (idle(self) && !self.superArmor && foe.state==='RSI_DASH_JUMP' && !foe.grounded &&
        foe.facing===-dir && foe.vx*dir< -800 && foe.vy>850 && gap>=230 && gap<=480 &&
        foe.y-self.y>-140 && foe.y-self.y<130 && left<.25 && flat(floor) &&
        Math.abs(floor.start[2]-floor.end[2])>55 && foe.lastTouchLineId!=null &&
        joinedFloor(map,floor,dir)?.lineId===foe.lastTouchLineId &&
        surfaceBelow(map,self.x,self.y+20,self.z,10)===floor && retreatArc(map,self,dir)?.reach>=650) {
      const skill=roll?.();
      if (skill && !previous.includes(skill[0])) {
        reset();
        return [key,...skill];
      }
    }
    if (climb) {
      if (tick-climb.tick>42 || dir!==climb.dir || self.grounded || foe.superArmor ||
          ![climb.floor,climb.top].includes(self.lastTouchLineId) || Math.abs(self.z-foe.z)>35 ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      // The first six lateral samples fake an exit. Turn back while
      // rising and cut only if the knight jumps toward the same shelf.
      const height=self.y-foe.y;
      if (!foe.grounded && foe.vy>500 && foe.vx*dir< -250 && self.facing===dir &&
          self.vy<650 && height>0 && height<260 && gap<265 &&
          !(self.canNotAttackTime>0) && !previous.includes('Z')) {
        reset();
        return [key,'Z'];
      }
      return tick-climb.tick>=7?[key]:[dir>0?'LEFT':'RIGHT'];
    }
    if (!dir || !normalFloor(other) || !foe.grounded) return reset();
    if (!plan) {
      const level=self.grounded && floor===other && flat(floor);
      const own=level && self.superArmor ? knightArmorRemaining(self) : 0;
      // A dash Z started in the last fraction of Iron Body would reach
      // an awakening-ready opponent after losing its own protection.
      if (own>=.2 && own<=.28 && timedBody(self) && idle(self) && idle(foe) &&
          !foe.superArmor && foe.awakening?.orbs>0 && !foe.awakening.remaining && foe.mp>=90 &&
          gap>310 && gap<470 && self.canNotJumpTime<=0 && !previous.includes('UP') &&
          Math.abs(self.z-foe.z)<=25 && surfaceBelow(map,self.x-dir*70,self.y+50,self.z,25)===floor) {
        const top=surfaceBelow(map,self.x+dir*200,self.y+355,self.z,25);
        if (flat(top) && top.start[1]-self.y>190 && top.start[1]-self.y<290 &&
            surfaceBelow(map,self.x+dir*350,self.y+355,self.z,25)===top) {
          climb={tick,dir,floor:self.lineId,top:top.lineId};
          return ['UP'];
        }
      }
      // A grounded first hit can give the rival Destruction Rage.
      // Clear the dash for free and let the air catch read the next rise.
      if (!clash && own>0 && own<.12 && left>0 && left<.12 && idle(self) && idle(foe) &&
          timedBody(self) && timedBody(foe) && gap>=320 && gap<=620 && self.mp<100 &&
          foe.mp>=100 && foe.wayOfSword?.state===-2) clash={dir,tick,floor};
      if (clash) {
        if (!level || floor!==clash.floor || tick-clash.tick>36 ||
            dir!==clash.dir || foe.wayOfSword?.state!==-2) return reset();
        if (!self.superArmor && !foe.superArmor && self.state==='RSI_DASH' && self.facing===dir &&
            foe.state==='RSI_DASH' && foe.facing===-dir && self.vx*dir>500 && foe.vx*dir< -500 && gap<=235) {
          reset();
          return self.canNotJumpTime<=0 && !previous.includes('UP') &&
            retreatArc(map,self,dir)?.reach>=400?[key,'UP']:null;
        }
        return null;
      }
      if (!self.superArmor || !foe.superArmor || !timedBody(self) || !timedBody(foe) ||
          left<2.5 || Math.abs(knightArmorRemaining(self)-left)>.12 ||
          !idle(self) || !idle(foe) || !normalFloor(floor) || self.canNotJumpTime>0 ||
          previous.length || !Array.isArray(escape) || escape.length) return reset();
      const path=retreatArc(map,self,dir);
      if (!path?.lines.has(other)) return reset();
      quiet++;
      if (gap>1100 && gap<2200) {
        if (quiet<6) return null;
        const rise=crest(self,foe,map,floor,dir);
        if (!rise) return reset();
        plan={map,dir,origin:floor,other,path,start:tick,...rise};
      } else {
        if (quiet<19) return null;
        // The short end of a bent path has no safe outward dash. In
        // Destruction mode a grounded jab can give LK six more seconds
        // of armor. Wait above the lip, then cross with the cheaper roll.
        const room=retreatArc(map,self,-dir)?.reach;
        if (floor!==other || !flat(floor) || gap<230 || gap>330 || !(room>=55 && room<130) ||
            path.reach<gap+380 || foe.wayOfSword?.state!==-2 ||
            surfaceBelow(map,self.x,self.y+390,self.z)!==floor) return reset();
        plan={map,dir,origin:floor,other,path,start:tick,rim:true};
      }
    }
    if (plan.map!==map || dir!==plan.dir || tick-plan.start>520 ||
        !plan.path.lines.has(other) || self.grounded && !plan.path.lines.has(floor)) return reset();
    if (foe.superArmor) {
      if (!self.superArmor || !idle(foe) || !timedBody(foe) || other!==plan.other ||
          Math.abs(knightArmorRemaining(self)-left)>.12 || plan.free!=null) return reset();
      if (plan.top && !plan.braked) {
        if (!self.grounded || floor!==plan.origin && floor!==plan.top || gap<700 ||
            tick-plan.start>55 || !(idle(self)||['RSI_DASH','RSI_WALK'].includes(self.state))) return reset();
        if ((plan.edge-self.x)*dir>50) return tick===plan.start+1?[]:[key];
        plan.braked=true;
        return [];
      }
      if (!self.grounded) return plan.hop!=null &&
        ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)?[]:reset();
      if (plan.rim && left<=.051) return [key];
      if (self.state==='RSI_DASH_END' || self.state==='RSI_DASH' || self.state==='RSI_JUMP_LANDING') return [];
      if (!idle(self) || floor!==(plan.top??plan.origin) || gap<(plan.rim?220:610)) return reset();
      if (left>1.55 && self.canNotJumpTime<=0 && !previous.includes('UP') &&
          (plan.hop==null || tick-plan.hop>=(plan.rim?81:79)) &&
          surfaceBelow(map,self.x,self.y+390,self.z)===floor) {
        plan.hop=tick;
        return ['UP'];
      }
      return [];
    }

    plan.free??=tick;
    const age=tick-plan.free;
    if (left>0 || age>60 || !self.grounded || !normalFloor(floor) ||
        !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
        !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH'].includes(foe.state) ||
        foe.vx*dir>100 || !retreatArc(map,self,dir)?.lines.has(other)) return reset();
    if (plan.rim) {
      if (age>10 || floor!==other || foe.wayOfSword?.state!==-2 || gap<110 || gap>330) return reset();
      if (gap>195 || self.facing!==dir) return [key];
      const skill=foe.vx*dir<0 && roll();
      reset();
      return skill?[key,...skill]:null;
    }
    if (Math.abs(foe.z-self.z)>25 || Math.abs(foe.y-self.y)>180) return reset();
    if (gap>480) return age===1?[]:[key];
    const closing=foe.vx*dir< -400 && self.vx*dir>400 && self.facing===dir;
    reset();
    if (closing && self.awakening?.orbs>0 && !self.awakening.remaining &&
        foe.wayOfSword?.state!==-2 && foe.mp>=100 && self.mp<100)
      return ordinaryAwakeningKeys(self,previous);
    return null;
  }
  return {keys,reset(){reset();diagonal.reset();}};
}
