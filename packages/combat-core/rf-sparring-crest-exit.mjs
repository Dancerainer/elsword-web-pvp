import {normalFloor,surfaceBelow,joinedFloor} from './sparring-lane-navigation.mjs';
import {retreatLane} from './sparring-armor-run.mjs';
import {knightArmorRemaining,protection} from './sparring-armor-standoff.mjs';
import {canThreatenMortalBlow} from './sparring-disengage.mjs';
import {footworkHop} from './sparring-knockdown-pressure.mjs';

const key=sign=>sign>0?'RIGHT':'LEFT';
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<8;

// A dash jump from the end of a high side shelf can clear the rising
// slope and land on the flat crown. Reserve the far slope for braking.
function landingRoute(map,self,sign,floor) {
  if (!flat(floor) || Math.abs(floor.start[2]-floor.end[2])>25 ||
      floor[sign>0?'nextLine':'beforeLine']!==-1) return null;
  const lip=floor[sign>0?'end':'start'][0],room=(lip-self.x)*sign;
  if (room<60 || room>145) return null;
  const at=distance=>surfaceBelow(map,self.x+sign*distance,self.y+20,self.z,25);
  const top=at(870);
  if (!flat(top) || self.y-top.start[1]<270 || self.y-top.start[1]>350 ||
      Math.abs(top.start[2]-top.end[2])>25 || at(750)!==top || at(1000)!==top) return null;
  const rise=joinedFloor(map,top,-sign),exit=joinedFloor(map,top,sign);
  if (!rise || !exit || at(400)!==rise ||
      top.start[1]-Math.min(rise.start[1],rise.end[1])<80 ||
      top.start[1]-Math.min(exit.start[1],exit.end[1])<80) return null;
  const lane=retreatLane(map,{...self,lineId:top.lineId,x:self.x+sign*870,y:top.start[1]},sign);
  if (!lane?.lines.has(exit) || lane.reach<950) return null;
  return {floor,top,exit,sign};
}

// With LK waiting directly below an oblique shelf, keep the landing
// on the raised lane and leave time for a grounded punish.
function shortDeck(self,foe,map) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || floor.end[0]<=floor.start[0] || Math.abs(floor.end[2]-floor.start[2])<45 ||
      surfaceBelow(map,self.x,self.y,self.z,25)?.lineId!==foe.lineId) return null;
  const dx=floor.end[0]-floor.start[0],dz=floor.end[2]-floor.start[2];
  const width=Math.hypot(dx,dz);
  const left=Math.hypot(self.x-floor.start[0],self.z-floor.start[2]);
  if (width>550 || width<270 || Math.min(left,width-left)<60) return null;
  const dir=left<width/2?1:-1;
  for(const distance of [-35,0,65,125]) {
    const x=self.x+dir*distance*dx/width,z=self.z+dir*distance*dz/width;
    if (surfaceBelow(map,x,self.y+395,z,25)!==floor) return null;
  }
  return {floor,dir};
}

// V steps on a wide refuge. The direction reverses as the fast fall
// approaches the floor. Releasing after the last takeoff carries RF
// farther along the same deck and clears the returning knight's lane.
// Dash speed is still positive when a wall stops the knight. Check
// the end of the lane before treating a lower opponent as pinned.
function pinnedBelow(foe,map,dir,height,gap) {
  return gap>=650 && height>=180 && height<=255 && foe.grounded &&
    (foe.state==='RSI_DASH' || foe.state==='RSI_DASH_END') &&
    foe.facing===-dir && foe.vx*dir<0 && foe.mp<35 && !(foe.awakening?.orbs>0) &&
    retreatLane(map,foe,-dir)?.reach<=4 &&
    map.lines.find(l=>l.lineId===foe.lineId)?.[dir>0?'beforeLine':'nextLine']===-2;
}

// On a short upper deck or at the far end of a slope, spend the
// remaining armor time moving within the same landing corridor.
function createShelterSteps(){
  let last,quiet=0,run=null;
  function reset(){quiet=0;run=null;return null;}
  function keys(self,foe,map,frame,previous,escape){
    if(frame!==last+1) reset();
    last=frame;
    if(!map?.lines || self.professionId!=='RF' || !['LK','GM'].includes(foe.professionId) || !foe.superArmor || !Array.isArray(escape) ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>35) return reset();
    const gap=Math.abs(foe.x-self.x);
    if(!run){
      // Preserve the existing short-deck turn against Iron Body.
      if(foe.professionId==='LK' && self.y-foe.y<345 && gap<145 && foe.buffs?.some(b=>b.templateId===18)) return reset();
      const remaining=protection(foe);
      if(!(remaining>.42) || escape.length || previous.length || self.state!=='RSI_WAIT' ||
          !self.grounded || self.canNotJumpTime>0 || Math.abs(self.vx)>5 || (!foe.grounded && gap<360) ||
          (self.y-foe.y<285 && gap<1380)) return reset();
      if(++quiet<(gap<1380?7:12)) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if(!normalFloor(deck) || Math.abs(deck.start[2]-deck.end[2])>20 ||
          Math.abs(deck.end[1]-deck.start[1])>(deck.end[0]-deck.start[0])*.34) return reset();
      const left=self.x-deck.start[0],right=deck.end[0]-self.x;
      const slope=!flat(deck);
      if(slope && gap<1380 || !slope && right+left>740 || Math.min(left,right)<(slope?110:35) ||
          Math.max(left,right)<225) return reset();
      const dir=right>left?1:-1;
      for(const d of [-30,0,60,120,180]){
        if(surfaceBelow(map,self.x+dir*d,self.y+420,self.z,25)!==deck) return reset();
      }
      // With the knight directly below, keep the far edge clear.
      if(!slope && gap<475) {
        if(remaining<1.05) return reset();
        reset();
        return ['UP'];
      }
      const forward=key(dir);
      // Buffer Up on the direction reversal immediately after Down.
      const hop=direction=>{
        const input=footworkHop(direction);
        input[4].push('UP');
        return input;
      };
      const pair=[...hop(dir),...hop(-dir)];
      const repeats=Math.min(slope?2:1,Math.floor((remaining*60-8)/pair.length));
      if(!repeats) return reset();
      run={start:frame,floor:deck,x:self.x,inputs:[[forward],[],[forward],...Array(repeats).fill(pair).flat()]};
    }
    const input=run.inputs[frame-run.start];
    if(!input || !map.lines.includes(run.floor) || Math.abs(self.x-run.x)>205 ||
        run.floor.start[1]-foe.y<120 && gap<960 ||
        surfaceBelow(map,self.x,self.y+35,self.z,25)!==run.floor) return reset();
    if(self.grounded){
      if(self.lineId!==run.floor.lineId || !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_JUMP_LANDING'].includes(self.state) ||
          input.includes('DOWN') || input.includes('UP') && self.state!=='RSI_DASH') return reset();
    }else if(!['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state) ||
        input.includes('DOWN') && (self.state!=='RSI_DASH_JUMP'||self.vy<=0)) return reset();
    return input;
  }
  return {keys,reset};
}

export function createRfDeckFeint() {
  const shelter=createShelterSteps();
  let last,quiet=0,plan;
  function reset() {plan=null;quiet=0;return null;}
  function keys(self,foe,map,frame,previous,escape) {
    if (frame!==last+1) reset();
    last=frame;
    if (!plan) {
      const moves=shelter.keys(self,foe,map,frame,previous,escape);
      if(moves!==null){quiet=0;return moves;}
    }
    // Finish a committed dive even when LK jumps or starts a cast.
    if (plan?.perch && frame===plan.start+5 && map===plan.map && self.state==='RSI_DASH_JUMP' &&
        self.downForce && self.vy<0 && !self.grounded && self.hp>0 && self.skillId==null &&
        !(self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
          self.manaBreak?.active || self.manaBreak?.pendingDown)) return ['UP'];
    const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (!map?.lines || self.professionId!=='RF' || foe.professionId!=='LK' ||
        !foe.superArmor || !(iron>0) || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        foe.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || !Array.isArray(escape)) return reset();
    const height=self.y-foe.y;
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
    if (plan?.perch) {
      const age=frame-plan.start;
      if (map!==plan.map || !foe.grounded || foe.lineId!==plan.base || Math.abs(foe.vx)>5 ||
          self.grounded || age>65 || !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state) ||
          surfaceBelow(map,self.x,self.y+25,self.z,25)!==plan.floor) return reset();
      // Tap the direction twice in the air. Turn only once the jump
      // event has consumed the buffered Up on the same upper deck.
      if (age===1 || age===3) return [key(plan.dir)];
      if (age===4 && self.state==='RSI_DASH_JUMP' && self.vy>0) return ['DOWN'];
      if (age>5 && self.state==='RSI_DASH_JUMP' && self.vy>0) return [key(-plan.dir)];
      return [];
    }
    if (!plan) {
      if (height>=265 && height<345 && gap<145 && self.grounded && self.state==='RSI_WAIT' &&
          self.canNotJumpTime<=0 && Math.abs(self.vx)<5 && !previous.length && !escape.length &&
          iron>1.45 && !self.invincible && !(self.forceInvincible>0) && foe.grounded &&
          ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state) && Math.abs(foe.vx)<5) {
        if (++quiet<8) return null;
        const route=shortDeck(self,foe,map);
        if (!route) return reset();
        plan={...route,map,start:frame,base:foe.lineId,perch:true};
        return ['UP'];
      }
      const wall=pinnedBelow(foe,map,Math.sign(self.x-foe.x),height,gap);
      if (!self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 || Math.abs(self.vx)>5 ||
          previous.length || escape.length || iron<1.4 || self.invincible || self.forceInvincible>0 ||
          !wall && height<345 && (gap<1500 || Math.abs(height)<200)) return reset();
      if (++quiet<27) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!flat(floor) || Math.abs(floor.start[2]-floor.end[2])>25) return reset();
      const left=self.x-floor.start[0],right=floor.end[0]-self.x;
      if (Math.min(left,right)<(wall?220:250) || Math.max(left,right)<790) return reset();
      const dir=right>=left?1:-1;
      for (const dx of [-100,0,120,240,360,480,600]) {
        if (surfaceBelow(map,self.x+dir*dx,self.y+390,self.z,25)!==floor) return reset();
      }
      if (wall && (self.x-foe.x)*dir<=0) return reset();
      const out=key(dir);
      const pair=[...footworkHop(dir),...footworkHop(-dir)];
      const finish=wall ? [[]] : [[out,'UP'],[out]];
      plan={map,floor,wall,dir,x:self.x,start:frame,inputs:[[out],[],[out],...pair,...pair,...finish]};
    }
    const age=frame-plan.start,input=plan.inputs[age];
    if (!input || plan.map!==map || !map.lines.includes(plan.floor) ||
        Math.abs(self.x-plan.x)>175 || (plan.wall ?
          !pinnedBelow(foe,map,plan.dir,plan.floor.start[1]-foe.y,gap) :
          plan.floor.start[1]-foe.y<325 && gap<1180)) return reset();
    if (self.grounded) {
      if (self.lineId!==plan.floor.lineId ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_JUMP_LANDING'].includes(self.state)) return reset();
    } else if (!['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    if (input.includes('UP') && (!self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
        !input.includes(key(self.facing)) || previous.includes('UP'))) return reset();
    if (input.includes('DOWN') && (self.grounded || self.state!=='RSI_DASH_JUMP' || self.vy<=0)) return reset();
    return input;
  }
  return {keys,reset(){shelter.reset();return reset();}};
}

export function createRfCrestExit(){
  let plan,last,wait=0;
  function reset(){plan=null;wait=0;return null;}
  function keys(self,foe,map,tick,previous){
    if (tick!==last+1) reset();
    last=tick;
    if (!map?.lines || foe.professionId!=='LK' || !foe.superArmor || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || Math.abs(foe.z-self.z)>35) return reset();
    const left=knightArmorRemaining(foe);
    if (!plan) {
      if (!self.grounded || self.state!=='RSI_WAIT' || previous.length || self.canNotJumpTime>0 ||
          foe.skillId!=null || left<1.7 || Math.abs(self.vx)>10) return reset();
      if (++wait<9) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const dir=Math.sign(self.x-foe.x),gap=Math.abs(foe.x-self.x);
      if (!normalFloor(floor) || !dir) return reset();
      // A distant opponent on a connected incline leaves time to jump
      // over a short seam, even during the end of wakeup protection.
      if (gap>2400 && wait>=15 && foe.grounded && ['RSI_DASH','RSI_DASH_END'].includes(foe.state) &&
          Math.abs(self.y-foe.y)<80 && floor.end[0]-floor.start[0]<120 &&
          retreatLane(map,self,-dir)?.lines.has(map.lines.find(l=>l.lineId===foe.lineId)) &&
          retreatLane(map,self,dir)?.reach>350 && surfaceBelow(map,self.x,self.y+400,self.z)===floor) {
        plan={map,seam:true,first:tick,x:self.x};
        return ['UP'];
      }
      if (foe.grounded || gap>240 || self.y-foe.y<120 || self.y-foe.y>510 ||
          foe.vy>=0 || foe.vx*dir<500 || !['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(foe.state)) return null;
      // A low-health Raven can die to the lingering fire when he lands
      // on the middle slope. Keep the shelf and the grounded dodge.
      if (self.hp<=self.hpMax*.32 && canThreatenMortalBlow(foe)) return reset();
      const route=landingRoute(map,self,dir,floor);
      if (!route) return reset();
      plan={...route,first:tick,map};
    }
    const age=tick-plan.first;
    if (map!==plan.map || age>115) return reset();
    if (plan.seam) {
      if (foe.skillId!=null || Math.abs(foe.x-self.x)<2000 || Math.abs(self.x-plan.x)>35 || left<1.5)
        return reset();
      if (age<81 || !self.grounded || self.state!=='RSI_WAIT') return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      reset();
      if (!normalFloor(floor) || self.canNotJumpTime>0 || previous.includes('UP') ||
          surfaceBelow(map,self.x,self.y+400,self.z)!==floor) return null;
      return ['UP'];
    }
    const {sign,top,exit,floor}=plan,forward=key(sign);
    if (!plan.launched) {
      if (!self.grounded || self.lineId!==floor.lineId || self.canNotJumpTime>0 ||
          foe.skillId!=null || self.y-foe.y<95 || age>6) return reset();
      // The first dash sample can still have zero velocity. The facing
      // and the direction held on the second tap confirm the launch.
      if (self.state==='RSI_DASH' && self.facing===sign && self.vx*sign>=0 &&
          previous.includes(forward) && !previous.includes('UP')) {
        plan.launched=true;
        return [forward,'UP'];
      }
      if (self.state!=='RSI_WAIT' && self.state!=='RSI_WALK') return reset();
      return age===1?[]:[forward];
    }
    if (age>=65 || self.vx*sign<=0 || (self.x-foe.x)*sign< -165 ||
        foe.skillId!=null && foe.skillId!==21217) return reset();
    if (!self.grounded) return self.state==='RSI_DASH_JUMP'?[forward]:reset();
    if (self.state!=='RSI_DASH' || self.lineId!==top.lineId && self.lineId!==exit.lineId ||
        !(retreatLane(map,self,sign)?.reach>660)) return reset();
    return [forward];
  }
  return {keys,reset};
}
