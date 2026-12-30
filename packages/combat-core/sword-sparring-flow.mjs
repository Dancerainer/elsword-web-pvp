import {normalFloor} from './sparring-lane-navigation.mjs';

// With a fresh gauge, a red command banks points toward blue.
// Protect a substantial red investment after Vitality or Gale runs out.
export function prefersBlueOpener(self,seekRed=false) {
  const meter=self.wayOfSword;
  if (!meter || (self.professionId!=='LK' && self.professionId!=='GM') || meter.state===2) return false;
  return meter.state===-2 || !seekRed && meter.point >= (self.wayOfSwordLimits?.destruction ?? 0)*.25;
}

// Both classes profit from spending less time in a blue-mode juggle.
// Only LK loses meter to incoming hits. Preserve a little more MP for GM.
export function protectBlue(self,opponent) {
  if (self.wayOfSword?.state!==2 || !self.state.startsWith('RSI_DAMAGE_') ||
      self.invincible || self.superArmor || self.forceInvincible>0 ||
      self.knockdown?.activated || self.manaBreak?.pendingDown || self.manaBreak?.active ||
      self.knockdown?.now>=self.knockdown?.max || opponent.hp<=0) return false;
  const reserve=self.manaBreak.minimumCharge;
  return self.mp>=reserve+(self.professionId==='GM'?25:0);
}

const wait=new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const groundedReturn=new Set([...wait,'RSI_WALK','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING','RSI_DASH_JUMP_POWER_LANDING']);
const stage=new Map([
  ['RSI_COMBO_X',1],['RSI_COMBO_XX',2],['ESI_COMBO_XX',2],
  ['RSI_COMBO_XXX',3],['ESI_COMBO_XXX',3],
]);

// On level ground, X attacks charge blue, spend red, or preserve an
// already active blue gauge. Leave ledges and launch conversions to the
// normal juggle planner. Stop before a new hit would knock the target down.
function clearLane(self,foe,map,lord,sweep=false) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>10 || Math.abs(self.z-foe.z)>20) return false;
  const kd=foe.knockdown;
  if (!kd || !(kd.max>0)) return false;
  if (!sweep && kd.max-kd.now-(kd.pending??0)<=(lord?58:43)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!floor || !normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return false;
  const dir=self.facing;
  const edge=Math.max(dir*floor.start[0],dir*floor.end[0]);
  // A wall retains the slide. Only use this shorter runway for GM's
  // knockdown reduction or LK's heavy string with blue progress.
  const wallRoute=sweep ? kd.now>=kd.max*.45 : lord && self.wayOfSword.point>0;
  if (wallRoute && edge-dir*foe.x<180) {
    const wall=dir>0?map.bounds?.max:map.bounds?.min;
    return Math.abs(dir*wall?.[0]-edge)<2;
  }
  return edge-dir*foe.x>(lord?360:780);
}

// A red gauge can be completed with a cheap confirmed attack. Only
// spend the gap closer on a level lane with a safe return. The roll
// and slash do not replace the launcher near the knockdown limit.
function switchAfterThird(self,foe,map,lord,cast,events,seekRed) {
  if (self.state!==(lord?'RSI_COMBO_ZZZ':'ESI_COMBO_ZZZ') ||
      self.wayOfSword.state!==-1 || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || self.hitStop || self.worldStop || foe.worldStop ||
      self.buffControls?.dashBlock || self.canNotAttackTime>0 || foe.skillId!=null ||
      self.knockdown?.activated || !/^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(foe.state) ||
      Math.abs(foe.z-self.z)>18 || Math.abs(foe.y-self.y)>10) return null;
  const needed=self.wayOfSword.point-self.wayOfSwordLimits?.destruction;
  const kd=foe.knockdown;
  const gap=(foe.x-self.x)*self.facing;
  if (!(needed>0) || !kd || gap<45 || gap>110 ||
      kd.now+Math.max(0,kd.pending??0)>kd.max*.55) return null;
  // A near-complete gauge, or a funded defender about to escape after
  // blue expires. Reserve the entire cost of a break before committing.
  const finish=needed<=(lord?630:405);
  const challenge=seekRed && foe.mp>=foe.manaBreak.minimumCharge &&
    self.mp>=self.manaBreak.minimumCharge*1.5 && foe.hp>=foe.hpMax*.16;
  if (!finish && !challenge) return null;
  if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.amount>0 && !e.guarded && !e.countered && e.origin?.kind==='character' &&
      e.origin.state===self.state)) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>24) return null;
  const dir=self.facing,edge=(dir>0?floor.end:floor.start)[0];
  const wall=(dir>0?map.bounds?.max:map.bounds?.min)?.[0];
  if ((edge-foe.x)*dir<(lord?460:620) && !(Math.abs(edge-wall)<2)) return null;
  return cast(self,lord?'roll':'rush',self.manaBreak.minimumCharge,lord?15:25);
}

// A funded defender can break before another full string. While blue
// discounts the cast, convert the third confirmed jab into a reset or
// a short burst and keep one full Mana Break in reserve.
export function spendBlueOnConfirm(self,foe,map,lord,cast,events) {
  const meter=self.wayOfSword,kd=foe.knockdown;
  if (meter?.state!==2 || !(meter.point>0) || self.mp<self.mpMax*.75 ||
      self.state!==(lord?'RSI_COMBO_ZZZ':'ESI_COMBO_ZZZ') || self.skillId!=null ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
      self.buffControls?.attackBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      foe.worldStop || foe.hp<foe.hpMax*.14 || foe.skillId!=null || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      foe.wayOfSword?.state===-2 || !kd || kd.activated || !(kd.max>0) ||
      Math.abs(self.z-foe.z)>18 || Math.abs(self.y-foe.y)>10 ||
      !/^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(foe.state)) return null;
  const gap=(foe.x-self.x)*self.facing;
  const load=(kd.now+Math.max(0,kd.pending??0))/kd.max;
  if (gap<40 || gap>110 || load>=.85 || !events.some(e=>e.type==='hit' && e.actorId===self.id &&
      e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered &&
      e.origin?.kind==='character' && e.origin.state===self.state)) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>24) return null;
  const room=(floor[self.facing>0?'end':'start'][0]-foe.x)*self.facing;
  const late=meter.point<=self.wayOfSwordLimits?.vigor*.2;
  const reserve=self.manaBreak.minimumCharge;
  if (lord) {
    // Sonic Blade clears knockdown. Near an edge allow it to replace a
    // launcher only if Vitality is nearly gone and the next X is risky.
    if (room>=200 && late && load>=.55 && self.mp>=reserve+100)
      return cast(self,'sonic',reserve,70);
    if (room>=700 && load>=.15 && foe.mp>=foe.manaBreak.minimumCharge && self.superArmor)
      return cast(self,'sonic',reserve,70);
    return null;
  }
  if (load>.55 || foe.mp<foe.manaBreak.minimumCharge) return null;
  // On a short deck, use the double hit for the low knockdown route
  // or let the sweep after Sonic Blade reduce accumulated knockdown.
  if (late && load>=.30 && room>=240 && self.mp>=self.mpMax*.9)
    return cast(self,'sonic',reserve,80);
  if ((late && load<=.25 && room>=120) || (room>=780 && load>=.30))
    return cast(self,'dive',reserve,56);
  return null;
}

export function createSwordFlow(lord,cast) {
  let spent,route, seekRed, lastMode, next, sweep, pickup, landing, heavyStart;
  function reset() {
    route=null;
    spent=false;
    seekRed=false;
    lastMode=null;
    pickup=null;
    landing=null;
    heavyStart=null;
    sweep=null;
    next=0;
  }
  reset();
  function cancel() { route=null; sweep=null; return null; }

  function keys(self,foe,map,frame,previous,held,events) {
    const mode=self.wayOfSword?.state;
    if (lastMode===2 && mode!==2) seekRed=true;
    if (mode===-2 || mode===2) {seekRed=false;spent=false;}
    lastMode=mode;
    // A continuous juggle can cross several floors while GM builds Gale.
    if (heavyStart!=null && (mode!==1 || !foe.state.startsWith('RSI_DAMAGE_') ||
        foe.id!==heavyStart || foe.knockdown?.activated ||
        foe.invincible || foe.superArmor || foe.manaBreak?.pendingDown)) heavyStart=null;
    const convert=spendBlueOnConfirm(self,foe,map,lord,cast,events);
    if (convert) { cancel(); landing=null; pickup=null; return convert; }
    const approach=landing;
    landing=null;
    // Leave a confirmed screen-stop conversion to the free pickup planner
    // through the landing jab and its follow-ups. Release on escape.
    if (foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id)
      pickup=foe.id;
    if (pickup!=null && pickup===foe.id && (foe.worldStop>0 || foe.state.startsWith('RSI_DAMAGE')))
      return cancel();
    pickup=null;
    if (mode==null || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.buffControls?.attackBlock || self.buffControls?.inputBlock || self.inputLock>0 ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.knockdown?.activated || foe.manaBreak?.active ||
        foe.manaBreak?.pendingDown || foe.wayOfSword?.state===-2) return cancel();

    const gap=(foe.x-self.x)*self.facing;
    const reserve=self.manaBreak.minimumCharge;
    // A jump Z locks a neutral gauge toward red. Finish the last few
    // frames of the climb with Down only if we can land facing a quiet
    // target. Recheck the defender every frame and yield to air catches.
    const arriving=approach && approach.target===foe.id && approach.line===foe.lineId &&
      frame-approach.start<=8 && approach.dir===self.facing;
    if (!self.grounded) {
      cancel();
      if (mode!==0 || seekRed || frame<next || self.state!=='RSI_JUMP_UP' ||
          (!arriving && !held.includes('Z')) || !wait.has(foe.state) || !foe.grounded ||
          foe.facing!==self.facing || !Number.isFinite(foe.mp) ||
          foe.skillId!=null || foe.mp>=foe.manaBreak?.minimumCharge || Math.abs(foe.vx)>10 ||
          self.buffControls?.jumpBlock || foe.hp<foe.hpMax*.14 ||
          self.hitStop || self.worldStop || foe.worldStop || self.canNotAttackTime>0 ||
          self.vy<=0 || self.vy>550 || self.vx*self.facing<300 ||
          gap<85 || gap>150 || Math.abs(self.z-foe.z)>15 ||
          foe.y-self.y<0 || foe.y-self.y>21 || foe.knockdown?.now>0) return null;
      const floor=map?.lines?.find(l=>l.lineId===foe.lineId);
      if (!floor || !normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
          Math.abs(floor.start[2]-floor.end[2])>25 ||
          (self.x-floor.start[0])*(floor.end[0]-self.x)<0 ||
          Math.max(floor.start[0]*self.facing,floor.end[0]*self.facing)-foe.x*self.facing<=780) return null;
      landing=arriving?approach:{target:foe.id,line:foe.lineId,dir:self.facing,start:frame};
      return [self.facing>0?'RIGHT':'LEFT','DOWN'];
    }
    if (arriving && self.state==='RSI_JUMP_DOWN' && self.lineId===foe.lineId && wait.has(foe.state))
      landing=approach;
    if (!route) {
      const change=!spent && switchAfterThird(self,foe,map,lord,cast,events,seekRed);
      if (change) {spent=true;return change;}
      // GM's ZZZX removes knockdown while banking blue. LK's similarly
      // named fourth slash has a different sword type and reaction.
      if (!lord && self.state==='ESI_COMBO_ZZZ' && gap>0 && gap<140 && !seekRed &&
          (prefersBlueOpener(self) || mode===2) && clearLane(self,foe,map,lord,true) &&
          /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(foe.state)) {
        if (events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.origin?.state===self.state && e.amount>0 && !e.guarded && !e.countered))
          sweep=self.stateSerial;
        if (sweep===self.stateSerial) return previous.includes('X')?[]:['X'];
      } else sweep=null;
      if (frame<next || seekRed || !groundedReturn.has(self.state) ||
          self.hitStop>0 || self.worldStop>0 || self.canNotAttackTime>0 ||
          gap<32 || gap>135 || previous.includes('X') || foe.hp<foe.hpMax*.14 ||
          !(prefersBlueOpener(self) || mode===2 && self.mp>=reserve+60)) return null;
      const still=gap<=115 && wait.has(foe.state) && Math.abs(foe.vx)<10 && !foe.worldStop;
      // A fresh grounded jab after a slash cancel can be exchanged for X.
      // Never change the dash launcher or the landing jab on a falling foe.
      const locked=held.includes('Z') && /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(foe.state) &&
        (foe.state.includes('_BIG_') || (gap<=105 && foe.stateTime<.16));
      if (!still && !locked || !clearLane(self,foe,map,lord)) return null;
      const pressure=foe.mp>=foe.manaBreak?.minimumCharge;
      const affordable=name=>cast(self,name,reserve,40);
      const debuff=lord?'armorBreak':'powerBreak';
      const attack=lord && pressure && affordable('impact') ? 'impact' :
        affordable(debuff) ? debuff : lord && affordable('impact') ? 'impact' : null;
      const first=arriving && still && mode===0;
      route={target:foe.id,dir:self.facing,floor:self.lineId,start:frame,attack,hits:0,
        first,jab:first || !lord && heavyStart!=null};
      next=frame+150;
      return ['X'];
    }
    if (frame-route.start>105 || self.lineId!==route.floor || route.target!==foe.id ||
        self.facing!==route.dir || gap<0 || gap>260 || Math.abs(self.z-foe.z)>30) return cancel();
    const depth=stage.get(self.state);
    const forward=route.dir>0?'RIGHT':'LEFT';
    if (!depth) {
      const launch=!lord && !route.attack && route.hits===2 && self.state==='RSI_DASH';
      cancel();
      // The low-MP spinning XX leaves enough recovery for a buffered
      // escape. Re-enter with dash Z and let the juggle planner lift later.
      return launch?[forward,'Z']:null;
    }
    for (const event of events) {
      if (event.type!=='hit' || event.actorId!==self.id || event.targetId!==foe.id ||
          event.origin?.kind!=='character' || event.origin.state!==self.state) continue;
      if (event.guarded || event.countered || !(event.amount>0)) return cancel();
      route.hits++;
    }
    if (self.hitStop>0 || self.worldStop>0) return [];
    if (route.hits===0) return [];
    const tossing=!lord && depth===3 && route.hits>=4 && foe.state.startsWith('RSI_DAMAGE_AIR_FLY_');
    if (!tossing && (!foe.grounded || foe.lineId!==route.floor ||
        !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(foe.state))) return cancel();
    // Leave room for ZZZ into the launcher or GM's knockdown sweep.
    // A second X here can carry the defender beyond the reset window.
    if (depth===1 && route.jab) {
      if (route.first && !lord && mode===1) heavyStart=foe.id;
      return previous.includes('Z')?[]:['Z'];
    }
    if (depth===1 || depth===2 && route.attack)
      return route.hits>=depth && !previous.includes('X')?['X']:[];
    if (depth===2) {
      if (!lord && route.hits===2 && !previous.includes(forward)) return [forward];
      return [];
    }
    // Power Break intercepts the second hit of GM's XXX before the
    // launch carries the opponent out of reach. LK cancels the third hit.
    if (route.hits<(lord?3:4)) return [];
    const input=cast(self,route.attack,reserve,40);
    if (input) { cancel(); return input; }
    return [];
  }
  return {keys,reset,buildingRed:()=>seekRed};
}
