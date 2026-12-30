import {lowMirrorJab} from './sparring-frozen-low-jab.mjs';
import {canLiftFromJab,liftFromJab} from './lk-sparring-jab-lift.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// Against a live frontal Nasod core, dash past the frozen opponent,
// turn above the back shoulder and slash as the blade comes down.
function backCatch(self,foe,map,previous) {
  if (foe.professionId!=='RF' || !foe.grounded ||
      !['RSI_JUMP_LANDING','RSI_COMBO_Z','RSI_A_ROT_WEAPON_BREAK'].includes(foe.state) ||
      !(foe.awakening?.remaining>0) || !(foe.core?.level>0) || foe.core.phase==='attack' ||
      !(foe.worldStop>=29/60) || foe.hitStop || self.state!=='RSI_WAIT' || !self.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || self.facing===foe.facing ||
      self.canNotJumpTime>0 || self.canNotAttackTime>0 || self.buffControls?.dashBlock ||
      self.buffControls?.jumpBlock || previous.length) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (gap<45 || gap>160 || !normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>25 ||
      ((dir>0?floor.end:floor.start)[0]-foe.x)*dir<120) return null;
  const clear=d=>surfaceBelow(map,foe.x+d*dir,self.y+340,foe.z,25)===floor;
  if (!clear(-gap) || !clear(0) || !clear(105)) return null;
  return {back:true,dir,forward:dir>0?'RIGHT':'LEFT',reverse:dir>0?'LEFT':'RIGHT',landing:self.lineId};
}

// A sword recovery can leave the opponent on the upper lip, above a
// free landing or directly over our head. A dive only fits the free
// landing. Attack across the other two with Z, then jab on that floor.
function overhead(self,foe,map,previous) {
  if (foe.worldStop<29/60 || self.buffControls?.jumpBlock || self.buffControls?.attackBlock ||
      previous.length || foe.skillId!=null || foe.knockdown?.activated) return null;
  const dir=Math.sign(foe.x-self.x),height=foe.y-self.y,gap=Math.abs(foe.x-self.x);
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  // At shoulder overlap the frozen jumper can switch sides as LK rises.
  // Stay over the current lane and face the body again on touchdown.
  if (foe.professionId==='RF' && height>=160 && height<=225 && foe.vy>0 &&
      foe.facing*foe.vx>0 && !foe.core?.parrying && !foe.manaBreak?.active &&
      self.awakening?.remaining>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      normalFloor(floor) && foe.lastTouchLineId===floor.lineId &&
      Math.abs(floor.start[1]-floor.end[1])<5 && Math.hypot(gap,self.z-foe.z)<=15 &&
      surfaceBelow(map,foe.x,foe.y+10,foe.z,25)===floor) {
    const slash=foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.facing===-self.facing && gap<=5 && height>=205 &&
      [-120,120].every(dx=>surfaceBelow(map,self.x+dx,self.y+25,self.z,25)===floor);
    const crossing=foe.state==='RSI_DASH_JUMP' && foe.facing===self.facing && height<=185 &&
      self.superArmor && !foe.core?.level && (foe.x-self.x)*foe.facing<=0;
    if (slash || crossing)
      return {vertical:true,earlyJab:crossing,shoulder:slash,cut:12,landing:floor.lineId};
  }
  if (!dir || !normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>5 ||
      Math.abs(floor.end[2]-floor.start[2])>25) return null;
  const forward=dir>0?'RIGHT':'LEFT';
  const at=(distance,y)=>surfaceBelow(map,foe.x+dir*distance,self.y+y,foe.z,25);
  const landing=at(0,height+25);
  // A fast-falling knight frozen above jump Z can still be struck by
  // the descending edge of X. Brake below the body so LK lands in time
  // to jab. A shelf in the pickup lane can turn the spike into a down.
  if (foe.professionId==='LK' && foe.state==='RSI_JUMP_DOWN' && foe.vy<0 && foe.vx*dir<=0 &&
      dir===self.facing && gap>=100 && gap<=135 && height>=320 && height<=375 &&
      self.awakening?.remaining>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      !foe.manaBreak?.active && foe.lastTouchLineId===floor.lineId && landing===floor &&
      [-gap,-70,70].every(d=>at(d,height+25)===floor))
    return {dir,forward,landing:floor.lineId,level:self.y,lift:height-195,cut:8};
  if (foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && foe.vx*dir<0 &&
      foe.lastTouchLineId===floor.lineId && landing===floor &&
      [-80,80,160].every(d=>at(d,235)===floor)) {
    // Brake early enough to get back down for Z. A low dash from
    // behind needs a later X so the downward blade still reaches.
    if (dir===self.facing && gap>=70 && gap<=165 && height>=270 && height<=340)
      return {dir,forward,landing:floor.lineId,level:self.y,lift:120,cut:13};
    // Keep GM on the deck through ZZZ before picking her up below.
    if (dir===-self.facing && gap>=165 && gap<=215 && height>=65 && height<=105)
      return {dir,forward,landing:floor.lineId,level:self.y,lift:20,cut:17};
  }
  // Brake early when Raven jumps away underneath the next shelf.
  // The landing jab must connect before he reaches the same floor.
  if (foe.professionId==='RF' && self.facing===dir && foe.facing===dir &&
      foe.state==='RSI_JUMP_UP' && foe.vx*dir>0 && foe.vy>0 &&
      foe.lastTouchLineId===self.lineId && self.awakening?.remaining>0 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      !foe.core?.parrying && gap>=65 && gap<=105 && height>=215 && height<245 &&
      landing===floor && [-80,0,160,280].every(d=>at(d,210)===floor))
    return {dir,forward,landing:floor.lineId,vertical:true,cut:7,follow:true};
  if (foe.professionId!=='RF' || self.facing!==dir || gap>95 || foe.facing===dir) return null;
  if (foe.state==='RSI_JUMP_UP' && foe.vy>0 && normalFloor(landing) &&
      landing.lineId===foe.lastTouchLineId && height>=225 && height<=270 &&
      Math.abs(landing.end[1]-landing.start[1])<=5 &&
      landing.start[1]-self.y>=230 && landing.start[1]-self.y<=245 &&
      Math.abs(foe.y-landing.start[1])<=20 &&
      at(-70,height+30)===landing && !(foe.awakening?.remaining>0 && foe.core?.level>0))
    return {dir,forward,landing:landing.lineId,level:self.y,lift:120,cut:7,slash:true};
  // A frontal slash can be caught by Raven's core. Cross his back
  // while our dash jump is still below the adjacent step.
  if (foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.vx*dir<0 && gap<=15 &&
      foe.lastTouchLineId===floor.lineId && !self.buffControls?.dashBlock &&
      height>=195 && height<=230 && landing===floor &&
      [-150,-70,70].every(d=>at(d,225)===floor))
    return {dir,forward,reverse:dir>0?'LEFT':'RIGHT',landing:floor.lineId,turn:true,slash:true};
  return null;
}

// The knight can stay under a descending opponent even if collision
// separates the fighters to the other side. Recheck facing on landing.
// Near a closed lower tier Raven needs the opposite treatment. Follow
// him with X and use the wall to keep the back hit within jab range.
function fallingCatch(self,foe,map,previous) {
  if (previous.length || !(self.awakening?.remaining>0) || foe.worldStop<29/60 ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
      foe.vy>=0 || foe.lastTouchLineId!==self.lineId || foe.skillId!=null ||
      self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
      foe.manaBreak?.active || foe.knockdown?.activated) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return null;
  const at=(d,h)=>surfaceBelow(map,self.x+dir*d,self.y+h,self.z,25);
  // A low jump away under a roof leaves time to walk into jab
  // range. Check the recovery floor too, as Z carries the knight forward.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
      foe.facing===dir && foe.vx*dir>0 && !foe.buffs?.some(b=>b.templateId===238)) {
    // A high fall can be frozen just outside an upper shelf. Jump
    // underneath first. During the stop the target's downward velocity
    // does not reduce the height our first Z has to cover.
    if (gap>=115 && gap<=155 && height>=365 && height<=390 && foe.vy>=-850 &&
        at(0,height+25)===floor && at(gap,height+25)===floor &&
        at(gap+60,height+25)===floor) {
      const upper=at(gap+150,height+25);
      if (normalFloor(upper) && Math.abs(upper.start[1]-self.y-240)<8 &&
          Math.abs(upper.start[1]-upper.end[1])<8 && at(gap+205,height+25)===upper)
        return {vertical:true,highFall:true,slash:true,dir,landing:floor.lineId,target:foe.id};
    }
    // A spike from below can plant GM on the raised lip. Hit with
    // a rising Z and drop to the lower floor for the standing pickup.
    if (gap>=84 && gap<=120 && height>=250 && height<=285 &&
        at(gap,height+35)===floor && at(gap+35,height+35)===floor) {
      const top=at(gap+118,height+35);
      if (normalFloor(top) && Math.abs(top.start[1]-self.y-240)<8 &&
          Math.abs(top.end[1]-top.start[1])<8 && at(gap+180,height+35)===top)
        return {vertical:true,slash:true,cut:5,dir,landing:floor.lineId};
    }
    const room=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
    // A descending jumper fleeing beneath the next shelf stays below
    // a dash jump. Run on the lower deck and start the slash in reach.
    if (gap>=370 && gap<=455 && height>=40 && height<=95 && room-gap>=240 &&
        !self.buffControls?.dashBlock && [0,gap/2,gap,gap+220].every(d=>at(d,145)===floor))
      return {runIn:true,forward:dir>0?'RIGHT':'LEFT',dir,landing:floor.lineId};
    const roof=at(0,345);
    if (normalFloor(roof) && roof!==floor) {
      const ceiling=roof.start[1]-self.y;
      if (gap>=215 && gap<=350 && height>=10 && height<=105 &&
          room-gap>=125 && ceiling>=240 && ceiling<=340 &&
          [-140,0,gap/2,gap,gap+120].every(d=>at(d,145)===floor))
        return {walkIn:true,forward:dir>0?'RIGHT':'LEFT',dir,landing:floor.lineId};
      // At a closed end the two bodies separate on takeoff. Stay
      // vertical and let the blade descend inside the low ceiling.
      if (gap>=0 && gap<=85 && room-gap<=25 && height>=120 && height<=205 &&
          ceiling>=225 && ceiling<=270 && [-180,-90,0].every(d=>at(d,215)===floor))
        return {vertical:true,cut:14,dir,landing:floor.lineId};
    }
  }
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
      Math.abs(gap)<=40 && height>=265 && height<=350 &&
      !foe.buffs?.some(b=>b.templateId===238) &&
      [-190,-90,0,90,190].every(d=>at(d,height+25)===floor))
    return {vertical:true,cut:8,dir,landing:floor.lineId};
  if (foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' &&
      foe.facing===dir && foe.vx*dir>0 && gap>=90 && gap<=190 && height>=120 && height<=200 &&
      Math.abs(floor.start[1]-map.bounds?.min?.[1])<=5) {
    const wall=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
    const upper=at(gap,285);
    if (wall-gap>=15 && wall-gap<=120 && normalFloor(upper) && upper!==floor &&
        Math.abs(upper.start[1]-self.y-240)<10 && at(wall-5,285)===upper &&
        [0,gap,wall-5].every(d=>at(d,225)===floor))
      return {dir,forward:dir>0?'RIGHT':'LEFT',landing:floor.lineId,level:self.y,lift:20,cut:14};
  }
  return null;
}

// Slash on the first tick below the shelf. A spike drops Raven out of
// reach, and even two more ticks of falling can let Drill interrupt ZZ.
function dropSlash(self,foe,map,previous) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_JUMP_COMBO_Z' || previous.length ||
      !(self.awakening?.remaining>0) || self.downForce || self.buffControls?.attackBlock ||
      self.buffControls?.jumpBlock || foe.manaBreak?.active || foe.knockdown?.activated ||
      foe.core?.level>0 || foe.worldStop<29/60 ||
      foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),depth=self.y-foe.y;
  const turnDrop=dir!==self.facing;
  if (foe.facing!==-dir || foe.vx*dir>0 || foe.vy>=0 || gap<40 || gap>110 ||
      depth<100 || depth>195 || Math.abs(self.z-foe.z)>10) return null;
  const shelf=map.lines.find(l=>l.lineId===self.lineId);
  const canDown=shelf?.nativeFields?.CAN_DOWN;
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
    Math.abs(l.start[2]-l.end[2])<=10;
  if (!flat(shelf) || [false,0,'FALSE'].includes(canDown?.symbol??canDown?.$symbol??canDown)) return null;
  const at=x=>surfaceBelow(map,x,self.y,self.z,25),landing=at(self.x);
  if (!flat(landing) || landing.lineId!==foe.lastTouchLineId) return null;
  const fall=self.y-landing.start[1];
  // When Raven hangs just past the lip behind LK, turn with the
  // slash instead of waiting until the two bodies separate below.
  if (turnDrop) {
    const lip=((dir>0?shelf.end:shelf.start)[0]-self.x)*dir;
    if (fall<235 || fall>265 || fall-depth<110 || lip<15 || lip>=gap) return null;
  } else if (!(foe.vx*dir<0) || Math.abs(fall-480)>5) return null;
  // Allow for body separation and the small forward carry of jump Z.
  // A neighboring half-step can catch Raven before the landing jab.
  const rear=self.x-dir*25,front=foe.x+dir*18;
  if (at(rear)!==landing || at(front)!==landing || at(foe.x)!==landing ||
      surfaceBelow(map,foe.x+dir*210,landing.start[1]+50,foe.z,25)!==landing) return null;
  for (const line of map.lines) {
    for (const x of [line.start[0],line.end[0]]) {
      if ((x-rear)*dir>0 && (front-x)*dir>0 && at(x)!==landing) return null;
    }
  }
  return {drop:true,turnDrop,slash:true,dir,forward:dir>0?'RIGHT':'LEFT',landing:landing.lineId};
}

function setup(self,foe,map,previous) {
  if (!self.grounded || self.lineId==null || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
      self.canNotJumpTime>0 || self.canNotAttackTime>0 || previous.includes('UP') ||
      foe.grounded || !(foe.worldStop>=16/60) || foe.hitStop>0 || foe.lastTouchLineId==null) return null;
  // A descending Raven can cross behind the knight under a low
  // platform. Turn with the jab rather than jumping onto the roof.
  if (!previous.length && self.awakening?.remaining>0 && foe.worldStop>=29/60 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && foe.professionId==='RF' &&
      foe.state==='RSI_JUMP_DOWN' && foe.vy< -650 && foe.facing===-self.facing &&
      foe.vx*foe.facing>0 && foe.lastTouchLineId===self.lineId && !foe.core?.parrying &&
      !self.buffControls?.attackBlock && !foe.manaBreak?.active && !foe.knockdown?.activated &&
      Math.abs(self.z-foe.z)<15) {
    const dir=foe.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const roof=surfaceBelow(map,self.x,self.y+360,self.z,20);
    if (gap>=80 && gap<=140 && height>=65 && height<=120 && normalFloor(floor) &&
        normalFloor(roof) && roof.start[1]-self.y>=240 && roof.start[1]-self.y<=340 &&
        Math.abs(floor.start[1]-floor.end[1])<8 && Math.abs(roof.start[1]-roof.end[1])<8 &&
        surfaceBelow(map,foe.x,foe.y,foe.z,20)===floor &&
        surfaceBelow(map,foe.x+dir*95,self.y+30,self.z,20)===floor &&
        surfaceBelow(map,foe.x,self.y+360,foe.z,20)===roof)
      return {rearJab:true,target:foe.id,landing:floor.lineId,dir,forward:dir>0?'RIGHT':'LEFT'};
  }
  // Turn a low crossing jump into dash Z. A second jump meets the
  // stopped body and spends the freeze coming back down. Leave the
  // lower lane clear for the slash after dash ZZ carries over the lip.
  if (!previous.length && self.awakening?.remaining>0 && foe.worldStop>=22/60 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && foe.professionId==='LK' &&
      foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.facing===self.facing && foe.vx*self.facing>700 &&
      foe.lastTouchLineId===self.lineId && !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
      !foe.manaBreak?.active && !foe.knockdown?.activated && Math.abs(self.z-foe.z)<15) {
    const dir=-self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<6 && Math.abs(l.start[2]-l.end[2])<15;
    if (gap>=110 && gap<=175 && h>=60 && h<=105 && flat(floor)) {
      const lip=floor[dir>0?'end':'start'][0],room=(lip-foe.x)*dir;
      const at=d=>surfaceBelow(map,lip+d*dir,self.y+30,self.z,20),lower=at(30);
      if (room>=165 && room<=235 && at(-room)===floor && flat(lower) &&
          Math.abs(self.y-lower.start[1]-240)<10 && at(270)===lower)
        return {turnRun:true,dir,forward:dir>0?'RIGHT':'LEFT',landing:floor.lineId,target:foe.id,serial:foe.stateSerial};
    }
  }
  // A crossing jumper can leave LK one floor below the original
  // takeoff during Awakening. Turn first, then clear the upper lip
  // before cutting down to the same landing as the frozen target.
  if (foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' &&
      foe.facing===-self.facing && foe.vx*foe.facing>0 && foe.vy<0 &&
      !(previous.length || self.buffControls?.jumpBlock || self.buffControls?.attackBlock) &&
      self.awakening?.remaining>0 && foe.worldStop>=29/60 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      !foe.buffs?.some(b=>b.templateId===238) && !foe.manaBreak?.active && !foe.knockdown?.activated) {
    const dir=foe.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
    const at=d=>surfaceBelow(map,self.x+dir*d,foe.y+25,foe.z,25);
    const top=at(gap);
    if (gap>=120 && gap<=165 && h>=380 && h<=420 && normalFloor(top) &&
        top.lineId===foe.lastTouchLineId && at(0)?.lineId===self.lineId &&
        Math.abs(top.start[1]-self.y-240)<8 && Math.abs(top.start[1]-top.end[1])<8 &&
        Math.abs(top.start[2]-top.end[2])<25 && at(gap+170)===top && at(gap-50)===top)
      return {climb:true,dir,forward:dir>0?'RIGHT':'LEFT',landing:top.lineId};
  }
  // When the jump starts inside body separation, steering toward
  // the frozen target makes LK change sides. Let contact separate
  // them instead and catch the rising jumper straight above the floor.
  if (!previous.length && self.awakening?.remaining>0 && foe.worldStop>=29/60 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && foe.vy>0 &&
      foe.facing===self.facing && foe.vx*self.facing>0 && foe.lastTouchLineId===self.lineId &&
      !foe.buffs?.some(b=>b.templateId===238) && !foe.manaBreak?.active && !foe.knockdown?.activated &&
      !self.buffControls?.attackBlock && !self.buffControls?.jumpBlock) {
    const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (normalFloor(floor) && gap>=15 && gap<=60 && h>=240 && h<=300 &&
        Math.abs(floor.start[1]-floor.end[1])<8 && Math.abs(floor.start[2]-floor.end[2])<20 &&
        [0,gap,gap+100].every(d=>surfaceBelow(map,self.x+dir*d,foe.y+25,self.z,25)===floor))
      return {vertical:true,cut:8,dir,landing:floor.lineId};
  }
  // Against an incoming dash jump on a downhill slope, steering past
  // the stopped body costs the rest of Awakening. Cut straight up and
  // brake on the same tick so the landing jab beats GM to the ground.
  // Leave enough of Strong Iron Body's cooldown for both Z and ZZ.
  if (foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && !previous.length &&
      self.awakening?.remaining>0 && foe.facing===-self.facing && foe.vx*self.facing< -750 &&
      foe.vy>900 && foe.lastTouchLineId===self.lineId && !foe.manaBreak?.active &&
      !foe.knockdown?.activated && !foe.buffs?.some(b=>b.templateId===238) &&
      !self.buffControls?.attackBlock && !self.buffControls?.jumpBlock &&
      (foe.cooldowns?.[28218]>=.9 || !foe.loadout?.some(s=>s?.skillId===28218))) {
    const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (stop?.sourceId===self.id && Math.min(foe.worldStop,stop.remaining)>=28/60 &&
        gap>=60 && gap<=105 && height>=110 && height<=155 && normalFloor(floor)) {
      const slope=(floor.start[1]-floor.end[1])*dir/(floor.end[0]-floor.start[0]);
      if (slope>=.2 && slope<=.38 && Math.abs(floor.start[2]-floor.end[2])<=15 &&
          [0,gap,gap+120].every(d=>surfaceBelow(map,self.x+d*dir,foe.y+35,self.z,20)===floor))
        return {vertical:true,slash:true,brake:true,cut:1,dir,landing:self.lineId,target:foe.id};
    }
  }
  if (lowMirrorJab(self,foe,map,previous)) return {jab:true};
  const drop=dropSlash(self,foe,map,previous);
  if (drop) return drop;
  const falling=fallingCatch(self,foe,map,previous);
  if (falling) return falling;
  // Strong Iron Body can interrupt during hitstun. Leave enough
  // allowance for MP earned from the opening hit and the pickup.
  if (foe.professionId==='GM' && !(foe.cooldowns?.[28218]>1) &&
      foe.loadout?.some(s=>s?.skillId===28218 && foe.mp+20>=(s.branchId==='memo-27'?102:120))) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
  const high=overhead(self,foe,map,previous);
  if (high) return high;
  if (gap<=0 || height<65 || height>210 || gap>285) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>5) return null;
  const landing=surfaceBelow(map,foe.x,foe.y,foe.z,25);
  const room=((dir>0?floor.end[0]:floor.start[0])-self.x)*dir;
  // A low jumper can still be hit by a standing jab. Stay below the
  // upper deck when the jab and follow-up share the takeoff floor.
  const stop=foe.sourceStopQueues?.world?.at(-1);
  if (!previous.length && self.awakening?.remaining>0 && stop?.sourceId===self.id &&
      Math.min(foe.worldStop,stop.remaining)>=29/60 && landing===floor &&
      foe.lastTouchLineId===self.lineId && !self.buffControls?.attackBlock &&
      !foe.manaBreak?.active && !foe.knockdown?.activated && Math.abs(self.z-foe.z)<15 &&
      [0,70].every(d=>surfaceBelow(map,foe.x+dir*d,self.y+165,foe.z,25)===floor)) {
    // A low dash jumper is within reach of standing Z. A diving X
    // would push Raven past the shelf before the landing jab.
    if (foe.professionId==='RF' && foe.state==='RSI_DASH_JUMP' &&
        foe.vy< -450 && foe.vx*dir< -800 && foe.facing===-dir &&
        gap>=45 && gap<=85 && height>=130 && height<=165 &&
        room-gap>=90 && room-gap<=135 && !foe.core?.parrying &&
        foe.hp<=foe.hpMax*.05 && floor[dir>0?'nextLine':'beforeLine']===-1) {
      const top=surfaceBelow(map,foe.x+dir*(room-gap+35),self.y+285,foe.z,25);
      if (normalFloor(top) && Math.abs(top.start[1]-self.y-240)<8 &&
          Math.abs(top.start[1]-top.end[1])<8) return {jab:true};
    }
    if (foe.professionId==='GM' && foe.state==='RSI_DASH_JUMP' && foe.vy>0 && foe.vx*dir<0 &&
        foe.facing===-dir && gap>=210 && gap<=285 && height<=100 && room-gap>=120 &&
        !foe.buffs?.some(b=>b.templateId===238))
      return {walkIn:true,forward:dir>0?'RIGHT':'LEFT',dir,landing:floor.lineId,inbound:true,target:foe.id};
    if (foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' && foe.vy>0 && Math.abs(foe.vx)<1 &&
        foe.facing===dir && self.superArmor && gap>=45 && gap<=95 && height>=115 && height<=140 &&
        room-gap>=75 && room-gap<=135 && !foe.core?.parrying && !self.buffControls?.jumpBlock)
      return {vertical:true,cut:16,edge:true,landing:floor.lineId,target:foe.id};
  }
  // At the outer wall Raven cannot drift past the end of the floor.
  // Jab a low retreating jump now instead of climbing over it.
  if (foe.professionId==='RF' && foe.state==='RSI_JUMP_UP' && foe.vy>0 &&
      foe.facing===dir && foe.vx*dir>0 && foe.lastTouchLineId===self.lineId &&
      self.awakening?.remaining>0 && foe.worldStop>=29/60 &&
      foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
      !previous.includes('Z') && !self.buffControls?.attackBlock &&
      !foe.manaBreak?.active && !foe.knockdown?.activated && !foe.core?.level &&
      gap>=45 && gap<=80 && height>=100 && height<=140 &&
      landing===floor && Math.abs(self.z-foe.z)<=10 && room>=gap && room-gap<=20 &&
      Math.abs((dir>0?map.bounds?.max:map.bounds?.min)?.[0]-foe.x)<=20)
    return {jab:true};
  // A frozen dash jumper can be closer than the normal body separation.
  // Rise in place and let contact push us back before turning down for X.
  if (gap<45 && (foe.state!=='RSI_DASH_JUMP' || foe.vy<=0 || foe.vx*dir>=0 ||
      (self.x-(dir>0?floor.start[0]:floor.end[0]))*dir<75)) return null;
  const forward=dir>0?'RIGHT':'LEFT';
  // Reserve a full descent for a close pickup. A running slash can
  // meet a shorter freeze because it hits before the second landing.
  // A rising Raven moving toward the blade can also be caught on the
  // outer edge of the dive. Keep the landing jab on the same floor.
  const vertical=Math.abs(foe.vx)<1;
  const approaching=foe.professionId==='RF' && foe.vx*dir<0 && foe.vx*dir>=-520;
  const rising=foe.state==='RSI_JUMP_UP' && foe.vy>0 && (vertical || approaching) &&
    gap>=155 && gap<=(vertical?210:245) && height>=90 && height<=165 && room>=gap+60;
  if (foe.worldStop>=26/60 && landing===floor && (rising || gap<=155 && room>=gap+180) &&
      ['RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_Z'].includes(foe.state)) {
    return {dir,forward,landing:floor.lineId,lift:Math.max(20,(height-60)*.75),level:self.y};
  }
  // Walk-off Z passes below a frozen target outside the lip. Require
  // a clear lower landing with space for the knockback and foot chase.
  if (gap<220 || height>105 || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
      room<65 || room>120 || previous.includes(forward) ||
      !normalFloor(landing) || landing.lineId!==foe.lastTouchLineId ||
      Math.abs(landing.start[1]-landing.end[1])>5 ||
      self.y-landing.start[1]<225 || self.y-landing.start[1]>255 ||
      surfaceBelow(map,foe.x+dir*310,foe.y,foe.z,25)!==landing) return null;
  return {dir,forward,landing:landing.lineId,dash:true,level:self.y};
}

export function createLkFreezeCatch() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,events,frame,previous) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        (foe.skillId!=null && !(foe.skillId===24204 && foe.state==='RSI_A_ROT_WEAPON_BREAK' && foe.grounded)) ||
        self.hitStop>0 && !route?.rearJab || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
        foe.invincible || foe.superArmor || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
        Math.abs(self.z-foe.z)>25) return reset();
    // A stopped air slash just above the lip is still in jab range.
    // A rising X pushes Raven off this shelf before LK can land. Leave
    // the spike for the second hit-confirm on the same deck.
    if (!route && self.grounded && self.lineId!=null && self.state==='RSI_WAIT' &&
        self.superArmor && self.awakening?.remaining>0 && !self.canNotAttackTime &&
        !self.buffControls?.attackBlock && !previous.includes('Z') &&
        foe.professionId==='RF' && !foe.grounded && foe.lastTouchLineId===self.lineId &&
        foe.state==='RSI_JUMP_COMBO_Z' && foe.facing===-self.facing && !foe.hitStop &&
        !foe.core?.parrying && !foe.manaBreak?.active && !foe.knockdown?.activated &&
        foe.vx*self.facing<0 && foe.vy>0 && foe.vy<=800) {
      const stop=foe.sourceStopQueues?.world?.at(-1);
      const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
      const shelf=map.lines.find(l=>l.lineId===self.lineId);
      if (stop?.sourceId===self.id && Math.min(foe.worldStop,stop.remaining)>=10/60 &&
          gap>=40 && gap<=75 && h>=85 && h<=120 && normalFloor(shelf) &&
          Math.abs(shelf.start[1]-shelf.end[1])<=5 && Math.abs(shelf.start[2]-shelf.end[2])<=10 &&
          Math.abs(self.z-foe.z)<=10 && shelf[dir>0?'nextLine':'beforeLine']===-1) {
        const room=((dir>0?shelf.end:shelf.start)[0]-foe.x)*dir;
        if (room>=0 && room<=45) return ['Z'];
      }
    }
    if (!route) {
      const plan=backCatch(self,foe,map,previous) ?? setup(self,foe,map,previous);
      if (!plan) return null;
      if (plan.jab) return ['Z'];
      route={...plan,start:frame,last:frame-1};
    }
    const r=route,k=r.forward,age=frame-r.start;
    if (frame!==r.last+1 || age>(r.jabLift?135:r.guarded || r.rearJab?90:52) || self.state.startsWith('RSI_DAMAGE_')) return reset();
    r.last=frame;
    if ((r.inbound || r.edge) && (r.target!==foe.id || foe.manaBreak?.active || foe.knockdown?.activated ||
        foe.core?.parrying || foe.buffs?.some(b=>b.templateId===238) || self.buffControls?.attackBlock)) return reset();
    if (r.rearJab) {
      if (!age) return [k,'Z'];
      if (foe.id!==r.target || self.facing!==r.dir || foe.manaBreak?.active ||
          foe.knockdown?.activated || foe.core?.parrying || self.buffControls?.attackBlock) return reset();
      // Keep the normal ZZ timing through hit stop. Only replace Armor
      // Break if ZZZ actually sends the opponent over the open lip.
      if (self.hitStop>0) return null;
      const hit=state=>events.some(e=>e.type==='hit' && e.actorId===self.id &&
        e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered && e.origin?.state===state);
      if (r.lower==null) {
        if (!self.grounded || self.lineId!==r.landing || !self.state.startsWith('RSI_COMBO_Z')) return reset();
        if (self.state!=='RSI_COMBO_ZZZ' || !hit(self.state)) return null;
        const floor=map.lines.find(l=>l.lineId===r.landing);
        const lip=(r.dir>0?floor.end:floor.start)[0],room=(lip-foe.x)*r.dir;
        const land=d=>surfaceBelow(map,lip+r.dir*d,self.y-5,self.z,20),lower=land(25);
        if (room<0 || room>10 || (lip-self.x)*r.dir>80 || foe.lineId!==r.landing ||
            foe.vx*r.dir<600 || !normalFloor(lower) || Math.abs(self.y-lower.start[1]-260)>15 ||
            Math.abs(lower.start[1]-lower.end[1])>8 || land(320)!==lower) return reset();
        r.lower=lower.lineId;
        return ['X'];
      }
      // ZZZX steps off the lip. Buffer Z on the first unsupported
      // frame and confirm the slash before jabbing on the lower deck.
      const gap=(foe.x-self.x)*r.dir;
      if (!foe.state.startsWith('RSI_DAMAGE_') || gap<0 || gap>230) return reset();
      if (self.state==='RSI_COMBO_ZZZ' || self.state==='ESSI_COMBO_Z4a' && self.grounded) return [];
      if (self.state==='RSI_JUMP_DOWN' || self.state==='ESSI_COMBO_Z4a')
        return previous.includes('Z')?[]:['Z'];
      if (hit('RSI_JUMP_COMBO_Z')) r.hit=true;
      if (self.state==='RSI_JUMP_COMBO_Z') return [];
      reset();
      if (r.hit && self.grounded && self.lineId===r.lower && !self.canNotAttackTime) return ['Z'];
      return null;
    }
    if (r.jabLift) return liftFromJab(r,self,foe,events,previous) ?? reset();
    if (r.finish) {
      // The landing jab has already brought the opponent into range
      // of the second slash. Finish before the ledge without a special.
      if (frame-r.finish>18 || !self.grounded || self.lineId!==r.landing ||
          self.state!=='RSI_COMBO_Z') return reset();
      if (foe.state==='RSI_DAMAGE_AIR_DOWN') return null;
      if (self.canNotAttackTime>0 || !(foe.hp<foe.hpMax*.004) ||
          !foe.state.startsWith('RSI_DAMAGE_SMALL_') || (foe.x-self.x)*self.facing<=0 ||
          (foe.x-self.x)*self.facing>150 || Math.abs(foe.y-self.y)>95) return reset();
      return previous.includes('Z') ? [] : ['Z'];
    }
    if (r.climb) {
      if (foe.buffs?.some(b=>b.templateId===238)) return reset();
      if (!r.swung) {
        if (foe.state!=='RSI_JUMP_DOWN' || foe.worldStop<.15 ||
            foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
            self.canNotAttackTime>0 || self.buffControls?.attackBlock) return reset();
        if (!age || age===1 && self.state==='RSI_WALK') return [k,'UP'];
        if (self.state!=='RSI_JUMP_UP' || self.facing!==r.dir) return reset();
        if (age<16) return age<14?[k]:[k,'DOWN'];
        r.swung=true;
        return [k,'DOWN','X'];
      }
    }
    if (r.turnRun) {
      if (foe.id!==r.target || foe.stateSerial!==r.serial || foe.state!=='RSI_JUMP_UP' ||
          foe.manaBreak?.active || foe.knockdown?.activated || foe.hitStop>0 ||
          foe.worldStop<11/60 || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
          !self.grounded || self.lineId!==r.landing || self.canNotAttackTime>0 ||
          self.buffControls?.dashBlock || self.buffControls?.attackBlock || (age && self.facing!==r.dir)) return reset();
      if (age<3) return age===1?[]:[k];
      reset();
      return self.state==='RSI_DASH' ? ['Z'] : null;
    }
    if (r.runIn) {
      if (r.swung) {
        // Strong Iron Body can arm on the first slash. Do not queue ZZ
        // into it. Reverse the run while the target is still staggered.
        if (!foe.buffs?.some(b=>b.templateId===238))
          return self.state==='RSI_DASH_COMBO_Z'?null:reset();
        const away=r.dir>0?'LEFT':'RIGHT';
        if (self.state==='RSI_DASH_JUMP' && self.facing===-r.dir &&
            (foe.x-self.x)*r.dir<730 && self.lastTouchLineId===r.landing) return [away];
        if (self.grounded && self.lineId===r.landing) {
          if (self.state==='RSI_WALK' && previous.includes(away)) return [];
          if (self.state==='RSI_DASH' && self.facing===-r.dir && !(self.canNotJumpTime>0) &&
              !self.buffControls?.jumpBlock &&
              surfaceBelow(map,self.x-r.dir*400,self.y+40,self.z,25)?.lineId===r.landing)
            return [away,'UP'];
          r.guarded=true;
          return [away];
        }
        return reset();
      }
      const gap=(foe.x-self.x)*r.dir;
      if (age>19 || !self.grounded || self.lineId!==r.landing || self.facing!==r.dir ||
          self.canNotAttackTime>0 || self.buffControls?.attackBlock || self.buffControls?.dashBlock ||
          foe.state!=='RSI_JUMP_DOWN' || foe.worldStop<11/60 ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
      if (age<3) return age===1?[]:[k];
      if (self.state!=='RSI_DASH') return reset();
      if (gap>265) return [k];
      r.swung=true;
      return ['Z'];
    }
    if (r.inbound && r.jabAt!=null) {
      // Iron Body can cancel Z before the first hit. The opponent is
      // still stopped, so keep the jab and confirm contact instead.
      if (!self.grounded || self.lineId!==r.landing || self.facing!==r.dir ||
          self.state!=='RSI_COMBO_Z' || frame-r.jabAt>16) return reset();
      if (foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
          foe.state==='RSI_DASH_JUMP') return [];
      if (canLiftFromJab(self,foe,map,events)) {
        r.jabLift='dash';
        r.origin=self.y;
        return [];
      }
      reset();
      if (foe.state.startsWith('RSI_DAMAGE_') && !previous.includes('Z')) return ['Z'];
      return null;
    }
    if (r.walkIn) {
      const gap=(foe.x-self.x)*r.dir;
      if (!self.grounded || self.lineId!==r.landing || self.facing!==r.dir ||
          age>19 || !['RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
          self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
          foe.state!==(r.inbound?'RSI_DASH_JUMP':'RSI_JUMP_DOWN') || foe.worldStop<8/60 ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id || gap<100) return reset();
      if (gap>165) return [k];
      if (r.inbound) r.jabAt=frame;
      else reset();
      return ['Z'];
    }
    if (r.back) {
      if (r.swung) {
        if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.amount>0 &&
            !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_Z')) r.hit=true;
        if (!r.hit && !(foe.worldStop>0)) return reset();
        if (!self.grounded) return [r.reverse,'DOWN'];
        if (self.state==='RSI_JUMP_COMBO_Z') return [];
        if (!r.hit || self.lineId!==r.landing || !foe.state.startsWith('RSI_DAMAGE_') ||
            self.facing!==-r.dir) return reset();
        reset();
        return ['Z'];
      }
      if (foe.worldStop<.1 || !foe.grounded || foe.lineId!==r.landing) return reset();
      if (age<3) return age===1?[]:[k];
      if (age===3) return self.state==='RSI_DASH'?[k,'UP']:reset();
      const past=(self.x-foe.x)*r.dir;
      if (!r.turn && past<45) return self.state==='RSI_DASH_JUMP' && self.vy>0 ? [k] : reset();
      r.turn=true;
      if (self.vy<0 && self.facing===-r.dir && self.y-foe.y<250 && past>20) {
        r.swung=true;
        return [r.reverse,'DOWN','Z'];
      }
      return [r.reverse,'DOWN'];
    }
    if (r.drop && !r.swung) {
      if (!age) return ['DOWN'];
      if (age!==1 || !previous.includes('DOWN') || self.grounded || self.state!=='RSI_JUMP_DOWN' ||
          self.lastTouchLineId!==r.landing || self.facing!==(r.turnDrop?-r.dir:r.dir) ||
          self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
          foe.state!=='RSI_JUMP_COMBO_Z' || !(foe.worldStop>.15) ||
          foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id) return reset();
      r.swung=true;
      return r.turnDrop?[k,'Z']:['Z'];
    }
    if (r.turn && !r.swung) {
      if (foe.worldStop<.15 || self.canNotAttackTime>0) return reset();
      if (age<3) return age===1?[]:[k];
      if (age===3) return self.state==='RSI_DASH'?[k,'UP']:reset();
      if (age<6) return [r.reverse];
      if (self.state!=='RSI_JUMP_UP' || self.facing!==-r.dir || (self.x-foe.x)*r.dir<0) return reset();
      if (age<10) return [r.reverse,'DOWN'];
      r.swung=true;
      return [r.reverse,'DOWN','Z'];
    }
    if (r.vertical && !r.swung) {
      if (foe.worldStop<.15 || self.canNotAttackTime>0) return reset();
      if (r.brake && (foe.id!==r.target || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
          foe.state!=='RSI_DASH_JUMP' || self.facing!==r.dir || self.buffControls?.attackBlock)) return reset();
      if (r.edge && (foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
          foe.state!=='RSI_JUMP_UP' || self.buffControls?.jumpBlock)) return reset();
      if (!age) return ['UP'];
      if (self.state!=='RSI_JUMP_UP' && !((age===r.cut || r.edge) && self.state==='RSI_JUMP_DOWN')) return reset();
      if (r.highFall) {
        if (foe.id!==r.target || foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id ||
            foe.state!=='RSI_JUMP_DOWN' || self.buffControls?.attackBlock ||
            self.buffControls?.jumpBlock || self.facing!==r.dir || age>22) return reset();
        if (age===1) return [r.dir>0?'RIGHT':'LEFT'];
        if (foe.y-self.y>60) return [];
        if ((foe.x-self.x)*r.dir<0 || Math.abs(foe.x-self.x)>100) return reset();
        r.swung=true;
        return ['Z'];
      }
      // If the first jump frame left Raven's slash ahead of us, step
      // through his shoulder before collision pushes him onto a shelf.
      if (r.shoulder && age===1 && (foe.x-self.x)*self.facing>=0)
        return [self.facing>0?'RIGHT':'LEFT','DOWN'];
      if (age<r.cut) return r.slash?[]:['DOWN'];
      r.swung=true;
      return r.brake?['DOWN','Z']:r.slash?['Z']:['DOWN','X'];
    }
    if (r.vertical && r.swung && foe.buffs?.some(b=>b.templateId===238)) return reset();
    if (r.swung) {
      // Do not buffer a second air attack. Give control back after a
      // confirmed pickup, or immediately if the freeze ends on a miss.
      if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.amount>0 &&
          !e.guarded && !e.countered && e.origin?.state===(r.slash?'RSI_JUMP_COMBO_Z':r.dash?'RSI_DASH_JUMP_COMBO_Z':'RSI_JUMP_COMBO_X'))) r.hit=true;
      if (!r.hit && !(foe.worldStop>0)) return reset();
      if (r.drop && !r.turnDrop) {
        if (self.lastTouchLineId!==r.landing || self.facing!==r.dir ||
            !r.hit && age>10 || r.hit && foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
        if (!self.grounded) return [];
        if (self.canNotAttackTime>0 || (foe.x-self.x)*r.dir<=0 || foe.lastTouchLineId!==r.landing) return reset();
      }
      if (r.highFall) {
        if (foe.id!==r.target || self.buffControls?.attackBlock ||
            r.hit && foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
        if (!self.grounded) return ['DOWN'];
        if (!r.hit || self.lineId!==r.landing || foe.grounded || self.facing!==r.dir ||
            (foe.x-self.x)*r.dir<0 || Math.abs(foe.x-self.x)>140) return reset();
        // The target can still be above the standing slash when LK
        // touches down. Let the descent bring the feet into range.
        if (foe.y-self.y>275 || foe.vy>=0 || self.state==='RSI_JUMP_COMBO_Z')return [];
      }
      if (!self.grounded && r.vertical && r.slash && !r.brake && age<r.cut+3) return [];
      if (!self.grounded && r.follow && r.hit && (foe.x-self.x)*r.dir>100) return [k,'DOWN'];
      if (!self.grounded) return r.vertical?['DOWN']:[r.turn?r.reverse:k,'DOWN'];
      if (!r.hit || self.lineId!==r.landing ||
          !foe.state.startsWith(r.slash?'RSI_DAMAGE_':'RSI_DAMAGE_AIR_')) return reset();
      // On the low pass LK must buffer Z on the first grounded tick.
      if (!r.earlyJab && ['RSI_JUMP_COMBO_Z','RSI_JUMP_COMBO_X','RSI_DASH_JUMP_COMBO_Z'].includes(self.state)) return [];
      if (r.edge) r.finish=frame;
      else reset();
      if (r.vertical && (foe.x-self.x)*self.facing<0) return [self.facing>0?'LEFT':'RIGHT','Z'];
      return ['Z'];
    }
    if (!(foe.worldStop>.1) || self.canNotAttackTime>0) return reset();
    if (r.dash) {
      // Reverse the vertical velocity before slashing. An early dash Z
      // launches from too far back to reach the victim on the lower deck.
      if (age<3) return age===1?[]:[k];
      if (age===3) return self.state==='RSI_DASH'?[k,'UP']:reset();
      if (self.state!=='RSI_DASH_JUMP') return reset();
      if (self.vy<0) {
        r.swung=true;
        return [k,'Z'];
      }
      return self.y-r.level>=60 ? [k,'DOWN'] : [k];
    }
    if (!age) return ['UP'];
    if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    if (r.cut) {
      if (self.y-r.level<r.lift) return [k];
      if (age<r.cut) return [k,'DOWN'];
      if (self.facing!==r.dir || (foe.x-self.x)*r.dir<0) return reset();
      r.swung=true;
      return [k,'DOWN',r.slash?'Z':'X'];
    }
    if (!r.down && self.y-r.level<r.lift) return [];
    r.down=true;
    // Let the target height set the apex. Check the projected position
    // at the slash, then land before the opponent touches the floor.
    if (self.vy<0 && self.y+.1*self.vy-foe.y<=50) {
      r.swung=true;
      return [k,'DOWN','X'];
    }
    return [k,'DOWN'];
  }
  return {keys,reset};
}
