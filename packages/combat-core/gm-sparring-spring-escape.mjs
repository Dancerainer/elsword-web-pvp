import {lineType} from './map-mechanics.mjs';
import {createGmHighReturn} from './gm-sparring-high-return.mjs';
import {createGmPaidSwitchback} from './gm-sparring-paid-switchback.mjs';
import {createGmArmorRefuge} from './gm-sparring-armor-refuge.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat = (line,z)=>line && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.abs(line.start[2]-z)<=25 && Math.abs(line.end[2]-z)<=25;
const ironBody=21218;

function clearFlight(lines,upper,floor,spring,deck,landing,lip,sign,z) {
  // Include oblique lines, vertical walls and non-walkable hazards.
  // A nearer surface can interrupt either the fall or the rebound.
  const x=lip*sign;
  return lines.every(line=>{
    if (line===upper || line===floor || line===spring || line===deck || line===landing) return true;
    const [a,b]=[line.start,line.end];
    if (Math.max(a[0]*sign,b[0]*sign)<x || Math.min(a[0]*sign,b[0]*sign)>x+1750 ||
        Math.max(a[1],b[1])<spring.start[1] || Math.min(a[1],b[1])>landing.start[1]+100 ||
        Math.max(a[2],b[2])<z-40 || Math.min(a[2],b[2])>z+40) return true;
    // Short side steps behind the rebound do not intercept its landing.
    return normalFloor(line) && Math.min(a[1],b[1])>deck.start[1]+100 &&
      Math.max(a[0]*sign,b[0]*sign)<=x+620;
  });
}

export function springRoute(map,upper,floor,deck,lip,sign,self) {
  const {y,z}=self;
  const [minDrop,maxDrop]=self.lineId===upper.lineId ? [760,880] : [570,630];
  const [back,front]=sign>0 ? ['start','end'] : ['end','start'];
  const spring=map.lines.find(line=>{
    const raw=line.nativeFields;
    const enabled=raw?.ENABLE ?? line.ENABLE;
    const direction=raw?.LINEMAP_DIRECTION_OPTION;
    return [4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(line)) &&
      [0,'LDO_NONE','LINEMAP_DIRECTION_OPTION.LDO_NONE'].includes(direction?.symbol ?? direction?.$symbol ?? direction) &&
      ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) &&
      flat(line,z) && Math.abs(line[back][0]-lip)<=8 && (line[front][0]-lip)*sign>=1750 &&
      y-line.start[1]>=minDrop && y-line.start[1]<=maxDrop &&
      raw?.JUMP_SPEED_Y>=3700 && raw.JUMP_SPEED_Y<=4000 &&
      raw.JUMP_SPEED_X>=1400 && raw.JUMP_SPEED_X<=1600;
  });
  if (!spring) return null;
  // Require room both on the safety deck and near the rebound apex.
  const landing=map.lines.find(line=>normalFloor(line) && flat(line,z) &&
    line.start[1]-spring.start[1]>=1650 && line.start[1]-spring.start[1]<=1850 &&
    (line[back][0]-lip)*sign<=950 && (line[front][0]-lip)*sign>=1750);
  if (!landing || !clearFlight(map.lines,upper,floor,spring,deck,landing,lip,sign,z)) return null;
  return {spring,landing};
}

function escapeLane(self,foe,map) {
  const sign=foe.facing;
  if (self.state!=='RSI_WAIT' || !self.grounded || self.facing!==-sign ||
      self.lineId==null || self.mp<100 || Math.abs(self.vx)>30 ||
      foe.state!=='RSI_DAMAGE_DOWN_FRONT' || !foe.grounded || foe.lineId==null ||
      Math.abs(foe.vx)>50 || Math.abs(foe.z-self.z)>25 ||
      foe.mp<50 || foe.mp>=100 || foe.cooldowns?.[ironBody]>0 ||
      (foe.loadout && !foe.loadout.some(slot=>slot?.skillId===ironBody))) return null;
  const upper=map?.lines?.find(line=>line.lineId===self.lineId);
  const floor=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (!normalFloor(upper) || !normalFloor(floor) || !flat(upper,self.z) || !flat(floor,self.z) ||
      self.y-foe.y<215 || self.y-foe.y>265) return null;
  const [back,front,wall,exit]=sign>0 ? ['start','end','beforeLine','nextLine'] :
    ['end','start','nextLine','beforeLine'];
  const lip=upper[front][0], room=(lip-self.x)*sign;
  if (upper[wall]!==-2 || upper[exit]!==-1 || room<525 || room>620 ||
      Math.abs(floor[front][0]-lip)>8 || Math.abs(floor[back][0]-upper[back][0])>8 ||
      (foe.x-floor[back][0])*sign>250 || Math.abs(self.x-foe.x)>85) return null;

  // The upper ledge ends in open air. Confirm the spring spans the fall
  // and can lift GM back onto a normal deck before committing to the dash.
  const deck=map.lines.find(line=>normalFloor(line) && flat(line,self.z) &&
      line.start[1]-self.y>=215 && line.start[1]-self.y<=265 &&
      (line[back][0]-lip)*sign<=0 && (line[front][0]-lip)*sign>=1750);
  const route=deck && springRoute(map,upper,floor,deck,lip,sign,self);
  if (!route) return null;
  return {upper,floor,...route,deck,lip,sign,key:sign>0?'RIGHT':'LEFT',phase:'release'};
}

// When LK pays by the outside wall, preserve the dash to the inner
// lip. A launch from the upper shelf reaches the center deck directly.
// From the lower shelf the spring must support the entire missed jump.
export function pinnedKnightEscape(self,foe,map,previous,advantage) {
  if (!advantage?.paid || !advantage.protected || advantage.groundFire ||
      foe.professionId!=='LK' || !foe.grounded || !self.grounded || foe.skillId!=null ||
      !foe.invincible || foe.superArmor || self.skillId!=null || self.inputLock>0 ||
      self.hitStop>0 || self.worldStop>0 || self.canNotJumpTime>0 ||
      !['RSI_DAMAGE_DOWN_BACK','RSI_DAMAGE_DOWN_FRONT'].includes(foe.state) ||
      self.lineId==null || self.lineId!==foe.lineId || self.buffControls?.inputBlock ||
      self.buffControls?.dashBlock || Math.abs(self.z-foe.z)>25 || !map?.lines) return null;
  const sign=Math.sign(self.x-foe.x);
  if (!sign) return null;
  const [back,front,wall,exit]=sign>0?['start','end','beforeLine','nextLine']:['end','start','nextLine','beforeLine'];
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || !flat(floor,self.z) || floor[exit]!==-1 ||
      Math.abs(foe.x-floor[back][0])>100 || floor.end[0]-floor.start[0]<750 ||
      floor.end[0]-floor.start[0]>860) return null;
  const lip=floor[front][0],room=(lip-self.x)*sign;
  if (room<100) return null;
  const upper=map.lines.find(line=>normalFloor(line) && flat(line,self.z) && line[wall]===-2 &&
      line[exit]===-1 && Math.abs(line[front][0]-lip)<=8 && Math.abs(line[back][0]-floor[back][0])<=8);
  if (!upper || (upper!==floor && (upper.start[1]-self.y<215 || upper.start[1]-self.y>265))) return null;
  const deck=map.lines.find(line=>normalFloor(line) && flat(line,self.z) &&
      line.start[1]-upper.start[1]>=215 && line.start[1]-upper.start[1]<=265 &&
      (line[back][0]-lip)*sign<=-160 && (line[front][0]-lip)*sign>=1750);
  if (!deck) return null;
  if (floor!==upper) {
    // A Knight already facing the exit can follow the low dash in armor.
    // Leave the vertical climb and the high spring approach available.
    if (foe.facing===sign && foe.mp>=50 && !(foe.cooldowns?.[ironBody]>0) &&
        foe.loadout?.some(slot=>slot?.skillId===ironBody)) return null;
    if (!springRoute(map,upper,floor,deck,lip,sign,self)) return null;
  }
  const away=sign>0?'RIGHT':'LEFT';
  if (self.state==='RSI_WAIT') return [away];
  if (self.state==='RSI_WALK') return previous.includes(away)?[]:[away];
  if (self.state==='RSI_DASH' && self.facing===sign) return room<170?[away,'UP']:[away];
  return null;
}

// On a high deck a second pursuit can catch the retreating dash from
// behind. Jump at the visible start of the slash. A full running arc
// travels roughly 970 units before landing two steps below the crest.
function jumpPastPursuit(self,foe,map,previous,advantage) {
  const sign=self.facing;
  const gap=(self.x-foe.x)*sign;
  if (!advantage?.paid || advantage.groundFire || advantage.protected ||
      foe.professionId!=='LK' || !foe.superArmor || foe.skillId!=null ||
      foe.state!=='RSI_DASH_COMBO_Z' || foe.animationTime>.01 || foe.facing!==sign ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.state!=='RSI_DASH' || self.vx*sign<750 || self.vx*sign>900 ||
      gap<335 || gap>425 || Math.abs(self.z-foe.z)>25 || Math.abs(self.y-foe.y)>10 ||
      self.skillId!=null || self.canNotJumpTime>0 || self.inputLock>0 || self.hitStop>0 ||
      self.worldStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      self.downForce || previous.includes('UP')) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || !flat(floor,self.z)) return null;
  const near=((sign>0?floor.end:floor.start)[0]-self.x)*sign;
  if (near<250 || near>450) return null;
  const at=dx=>surfaceBelow(map,self.x+sign*dx,self.y,self.z,25);
  const shelf=at(970);
  if (!normalFloor(shelf) || !flat(shelf,self.z) || self.y-shelf.start[1]<425 ||
      self.y-shelf.start[1]>500 || at(920)!==shelf || at(990)!==shelf) return null;
  // Reserve space to brake beyond the shelf and reject an obstructed arc.
  const lip=((sign>0?shelf.end:shelf.start)[0]-self.x)*sign;
  const exit=lip>=1110 ? shelf : clearDropDeck(map,shelf,sign,1110-lip,25);
  if (!normalFloor(exit) || self.y-exit.start[1]>745 || map.lines.some(l=>
      Math.max(l.start[1],l.end[1])>self.y+8 && Math.min(l.start[1],l.end[1])<self.y+400 &&
      Math.max((l.start[0]-self.x)*sign,(l.end[0]-self.x)*sign)>0 &&
      Math.min((l.start[0]-self.x)*sign,(l.end[0]-self.x)*sign)<970 &&
      Math.max(l.start[2],l.end[2])>=self.z-35 && Math.min(l.start[2],l.end[2])<=self.z+35)) return null;
  return [sign>0?'RIGHT':'LEFT','UP'];
}

export function createGmSpringEscape() {
  const highReturn=createGmHighReturn();
  let lane=null;
  function reset() { lane=null; highReturn.reset(); return null; }
  function flight(self,foe,map,frame,advantage) {
    const {upper,floor,spring,deck,landing,lip,sign,key}=lane;
    if (!advantage?.paid || advantage.groundFire || foe.professionId!=='LK' ||
        frame!==lane.frame+1 || self.hp<=0 || foe.hp<=0 ||
        self.hitStop>0 || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
        self.facing!==sign || self.vx*sign<=0 || Math.abs(self.z-foe.z)>35 ||
        !map?.lines?.includes(spring) || !map.lines.includes(deck) || !map.lines.includes(landing) ||
        !clearFlight(map.lines,upper,floor,spring,deck,landing,lip,sign,self.z)) return reset();
    lane.frame=frame;
    // The spring catches a falling dash one tick before it launches GM.
    if (self.grounded) return lane.phase==='fall' && self.lineId===spring.lineId &&
      self.inputLock>0 && self.state==='RSI_DASH_JUMP' ? null : reset();
    if (self.worldStop>0) return null;
    if (lane.phase==='fall') {
      if (self.lastTouchLineId!==spring.lineId) return reset();
      if (self.state==='RSI_DASH_JUMP' && self.vy<0) return null;
      // A pursuer already falling onto our spring will reach the same
      // landing. Steer continuously instead of re-tapping into an air dash.
      if (foe.state!=='RSI_DASH_JUMP' || foe.lastTouchLineId!==spring.lineId ||
          foe.vy>=0 || foe.vx*sign<=0 || (self.x-foe.x)*sign<=0 ||
          (self.x-foe.x)*sign>450) return reset();
      lane.phase='rise';
    }
    if (!foe.superArmor || foe.skillId!=null || self.state!=='RSI_JUMP_UP' || self.vy<=0 ||
        ![spring,deck,landing].some(line=>line.lineId===self.lastTouchLineId) ||
        Math.abs(self.x-foe.x)>550 || self.y>=landing.start[1]) return reset();
    // The pad locks movement for the first few ticks of the ascent.
    return self.inputLock>0 ? null : [key];
  }
  function keys(self,foe,map,frame,previous,advantage) {
    if (!lane) {
      const turn=highReturn.keys(self,foe,map,frame,previous,advantage);
      if (turn!==null) return turn;
    }
    if (!lane && foe.state==='RSI_DASH_COMBO_Z' && foe.superArmor)
      return jumpPastPursuit(self,foe,map,previous,advantage);
    if (lane?.phase==='fall' || lane?.phase==='rise') return flight(self,foe,map,frame,advantage);
    if (!advantage?.paid || !advantage.protected || advantage.groundFire || foe.superArmor ||
        foe.professionId!=='LK' || self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock) return reset();
    if (!lane) {
      const start=escapeLane(self,foe,map);
      if (!start || previous.includes(start.key)) return null;
      lane={...start,frame};
      return [lane.key];
    }
    const {upper,floor,spring,deck,landing,lip,sign,key}=lane;
    if (frame!==lane.frame+1 || foe.lineId!==floor.lineId || foe.facing!==sign ||
        !['RSI_DAMAGE_DOWN_FRONT','ESSI_STANDUP_ROLLING_FRONT_BACK'].includes(foe.state) ||
        !map?.lines?.includes(spring) || !map.lines.includes(deck) || !map.lines.includes(landing) ||
        !clearFlight(map.lines,upper,floor,spring,deck,landing,lip,sign,self.z)) return reset();
    lane.frame=frame;
    if (!self.grounded) {
      const crossed=self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===spring.lineId &&
        self.vy<0 && self.vx*sign>0;
      if (!crossed) return reset();
      lane.phase='fall';
      return [key];
    }
    if (self.lineId!==upper.lineId || self.facing!==sign) return reset();
    if (lane.phase==='release' && self.state==='RSI_WALK') {
      lane.phase='retap';
      return [];
    }
    if (lane.phase==='retap' && self.state==='RSI_WAIT') {
      lane.phase='run';
      return [key];
    }
    if (lane.phase==='run' && self.state==='RSI_DASH') return [key];
    return reset();
  }
  return {keys,reset};
}

// A paid airborne fall can leave GM on a different step or on the
// wrong side of a short staircase. Use only the visible landing and
// an empty movement decision. No commands replace a cast or an attack.
const towardEdge=(line,dir)=>dir>0?line.end[0]:line.start[0];
const ahead=(line,x,dir)=>(towardEdge(line,dir)-x)*dir;
const sideKey=dir=>dir>0?'RIGHT':'LEFT';
const level=(line,z)=>normalFloor(line)&&flat(line,z)&&line.end[0]>line.start[0];
const stepAbove=(line,floor)=>line.start[1]-floor.start[1]>=215&&line.start[1]-floor.start[1]<=265;

function climbPlan(self,foe,map,groundedBreak=false) {
  if (!self.grounded || self.canNotJumpTime>0 || self.lineId==null || self.animationTime<.085 ||
      (groundedBreak ? foe.animationTime>.40 : foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || foe.animationTime>.72) ||
      !['ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state) || Math.abs(self.x-foe.x)>570) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId),other=map.lines.find(l=>l.lineId===foe.lineId);
  if (!level(floor,self.z)||!level(other,self.z)) return null;
  let dir=Math.sign(self.x-foe.x);
  if (!dir) return null;
  const width=floor.end[0]-floor.start[0];
  if (foe.professionId==='RF' && other===floor && width>=250 && width<=320 &&
      (dir>0?floor.beforeLine:floor.nextLine)===-2 && ahead(floor,self.x,dir)>105 &&
      ahead(floor,foe.x,-dir)<60) {
    const gap=map.lines.find(l=>level(l,self.z) && l.start[1]-self.y>=185 &&
      l.start[1]-self.y<=230 && ahead(l,self.x,-dir)<=-240 && ahead(l,self.x,-dir)>=-430 &&
      ahead(l,self.x,dir)>1050);
    if (gap) return {dir,floor,step:gap,inset:100,cross:true};
  }
  if (groundedBreak) return null;
  if (foe.professionId==='RF' && stepAbove(other,floor)) {
    // On a short ledge beneath the roll, a one-level drop leaves
    // GM in Awakening range. Take the open floor away from the wall.
    if (width>=320 && width<=400 && foe.awakening?.orbs>0 && !foe.awakening.remaining &&
        foe.facing===dir && foe.mp<100 && self.mp>=100 && Math.abs(self.x-foe.x)<=200 &&
        ahead(floor,self.x,dir)>=195 && ahead(other,foe.x,dir)<=145 &&
        (dir>0?other.beforeLine:other.nextLine)===-2) {
      const base=map.lines.find(l=>level(l,self.z)&&stepAbove(floor,l)&&
        ahead(l,self.x,dir)>2030&&ahead(l,self.x,-dir)>350);
      if (base && map.lines.every(l=>l===floor || l===base || l===other ||
          Math.max(l.start[1],l.end[1])<base.start[1] ||
          Math.min(l.start[1],l.end[1])>self.y+130 ||
          Math.min((l.start[0]-self.x)*dir,(l.end[0]-self.x)*dir)>1900 ||
          Math.max((l.start[0]-self.x)*dir,(l.end[0]-self.x)*dir)<0 ||
          Math.max(l.start[2],l.end[2])<self.z-40 || Math.min(l.start[2],l.end[2])>self.z+40))
        return {dir,floor,base};
    }
    if (width<740||width>875) return null;
    const room=ahead(floor,self.x,dir);
    // When Raven is pinned above the far end, waiting for the roll
    // puts both fighters over the spring at once. Take the open lane
    // before he stands and jump clear of the lip under his shelf.
    const leading=room>=445&&room<=620&&foe.facing===dir&&foe.mp>=100&&self.mp>=100&&
        ahead(other,foe.x,-dir)<80&&(dir>0?other.beforeLine:other.nextLine)===-2&&
        (dir>0?other.nextLine:other.beforeLine)===-1;
    if (leading) {
      if (Math.abs(towardEdge(other,dir)-towardEdge(floor,dir))>8) return null;
    } else {
      // GM is trapped against the wall. Run beneath Raven and cross
      // his landing only while he is still down.
      if (foe.animationTime>.59||room>165||(dir>0?other.nextLine:other.beforeLine)!==-2||
          ahead(floor,self.x,-dir)<540||Math.abs(towardEdge(other,-dir)-towardEdge(floor,-dir))>8) return null;
      dir=-dir;
    }
    const lip=towardEdge(floor,dir);
    const deck=map.lines.find(l=>level(l,self.z)&&stepAbove(l,other)&&ahead(l,lip,-dir)>=150&&ahead(l,lip,dir)>=1750);
    const route=deck && springRoute(map,other,floor,deck,lip,dir,self);
    if (!route) return null;
    return {dir,floor,spring:route.spring,deck,landing:route.landing,release:leading?90:335};
  }
  if (foe.animationTime>.59) return null;
  const same=other===floor;
  if (!same&&!stepAbove(floor,other)) return null;
  // Cross to a protected outer shelf, or climb the two steps at the
  // edge of a wide deck when the wake-up stays level with us.
  const wall=width>=340&&width<=415;
  if (wall) {
    if (same||foe.professionId!=='LK'||foe.mp<100||!self.awakening?.orbs) return null;
    dir=-dir;
  } else if (width<1750 || (same ? foe.professionId!=='LK' : foe.professionId!=='RF')) return null;
  const step=map.lines.find(l=>{
    if (!level(l,self.z)||!stepAbove(l,floor)) return false;
    const lip=-ahead(l,self.x,-dir);
    return lip>=35&&lip<=125&&ahead(l,self.x,dir)>=350&&
       (wall?(dir>0?l.nextLine:l.beforeLine)===-2:l.end[0]-l.start[0]<=420);
  });
  if (!step) return null;
  if (wall) return {dir,floor,step,inset:205};
  if (!same) return {dir,floor,step,inset:55,patrol:true};
  const lip=towardEdge(step,-dir);
  const next=map.lines.find(l=>level(l,self.z)&&stepAbove(l,step)&&
    Math.abs(towardEdge(l,dir)-lip)<=12&&ahead(l,lip,-dir)>=280);
  return next?{dir,floor,step,inset:145,next}:null;
}

export function createGmPaidClimb() {
  let plan;
  const switchback=createGmPaidSwitchback();
  const refuge=createGmArmorRefuge();
  function reset(){refuge.reset();switchback.reset();plan=null;return null;}
  function keys(self,foe,map,tick,previous,advantage,held) {
    const shelter=refuge.keys(self,foe,map,tick,previous,held);
    if (shelter!==null) {plan=null;switchback.reset();return shelter;}
    const moving=switchback.keys(self,foe,map,tick,previous,advantage,held);
    if (moving!==null) {plan=null;return moving;}
    // A standing jab can trigger a paid knockdown without an air landing.
    // Only the short wall crossing has clearance for this faster wake-up.
    const groundedBreak=foe.state==='RSI_DAMAGE_DOWN_FRONT' && foe.professionId==='RF';
    if (!advantage?.paid || !advantage.protected || advantage.groundFire || !foe.invincible ||
        !foe.grounded || foe.superArmor || self.skillId!=null || foe.skillId!=null ||
        self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || !map?.lines || Math.abs(self.z-foe.z)>25 ||
        !groundedBreak && !/^RSI_DAMAGE_(AIR_DOWN_LANDING|STANDUP_)/.test(foe.state) && !foe.state.includes('STANDUP_ROLLING') ||
        !held.every(k=>['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!plan && held.length===1 && held[0]==='DOWN' && previous.length===1 && previous[0]==='DOWN') {
      const turn=climbPlan(self,foe,map,groundedBreak);
      if (turn?.cross) plan={...turn,start:tick,target:foe.lineId,last:tick-1};
    }
    if (groundedBreak && !plan?.cross) return reset();
    if (!plan) {
      if (held.length||previous.length) return null;
      plan=climbPlan(self,foe,map);
      if (!plan) return null;
      plan.start=tick;
      plan.target=foe.lineId;
    } else if (plan.last+1!==tick || plan.target!==foe.lineId || tick-plan.start>115) return reset();
    plan.last=tick;
    const {dir,floor,step,spring}=plan,key=sideKey(dir);
    if (!map.lines.includes(floor) || step && !map.lines.includes(step) ||
        plan.next && !map.lines.includes(plan.next) ||
        spring && (!map.lines.includes(spring) || !map.lines.includes(plan.deck) ||
          !map.lines.includes(plan.landing))) return reset();
    if (plan.base) {
      const gap=(self.x-foe.x)*dir;
      if (!map.lines.includes(plan.base) || gap>1820 || ahead(plan.base,self.x,dir)<330 ||
          (self.grounded && self.lineId!==floor.lineId && self.lineId!==plan.base.lineId)) return reset();
      if (self.state==='RSI_WALK' && previous.includes(key)) return [];
      // Carry momentum into the roll, then let normal pursuit pick
      // the return angle once Raven leaves the shelf.
      if (!plan.launched && self.lineId===plan.base.lineId && self.state==='RSI_DASH' &&
          self.grounded && !self.canNotJumpTime && gap>=1120) {
        plan.launched=true;
        return [key,'UP'];
      }
      return [key];
    }
    if (self.grounded && self.lineId!==floor.lineId) {
      if (self.lineId!==step?.lineId) return reset();
      if (!['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state)) return null;
      if (plan.cross) {
        const back=sideKey(-dir);
        if (ahead(step,self.x,-dir)>105) return [back];
        if (groundedBreak || foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING') return [];
        return reset();
      }
      if (plan.next) {
        plan={dir:-dir,floor:step,step:plan.next,next:null,inset:-25,
              start:tick,last:tick,target:foe.lineId};
        return [sideKey(-dir)];
      }
      // The short side deck is too narrow for a V. Turn back toward
      // the lip in time to punish a Raven climbing after his roll.
      if (plan.patrol) {
        if (!plan.pace) {
          if (self.animationTime<.16||self.state!=='ESSI_SWORD_WAIT') return null;
          plan.pace={origin:self.x};
        }
        const pace=plan.pace;
        const distance=(self.x-pace.origin)*dir;
        if (distance>=110)pace.back=true;
        if (pace.back&&distance<5) return reset();
        return [pace.back?sideKey(-dir):key];
      }
      return reset();
    }
    if (self.grounded) {
      if (plan.launched||self.canNotJumpTime>0) return reset();
      if (plan.cross && self.state==='RSI_DASH' && self.facing===dir) {
        if (ahead(floor,self.x,dir)>150) return [key];
        plan.launched=true;
        return [key,'UP'];
      }
      if (plan.cross && self.state==='RSI_WALK') return previous.includes(key)?[]:[key];
      if (self.facing===dir&&self.state===(spring?'RSI_DASH':'RSI_WALK')) {
        if (spring&&ahead(floor,self.x,dir)>165) return [key];
        plan.launched=true;
        return [key,'UP'];
      }
      return previous.includes(key)?[]:[key];
    }
    if (!plan.launched) return reset();
    // With a head start, brake just past the lip. The pad carries GM
    // to the near half of the high deck for a falling Z on the steps.
    if (spring) return ahead(floor,self.x,dir)>-plan.release ? [key] : [];
    return ahead(step,self.x,-dir)<plan.inset?[key]:[];
  }
  return {keys,reset};
}
