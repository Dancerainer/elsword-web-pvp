import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const opener='RSI_DASH_JUMP_COMBO_Z';
const stagger=s=>/^RSI_DAMAGE_(?:SMALL|BIG|AIR_SMALL|AIR_FLY)/.test(s);
const level=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=6;

// A second rising cut misses if the first hit carries Raven off the lip.
// Estimate the slide using the executor's pre-move deceleration.
function exit(self,foe,map,combatProfile) {
  const sign=self.facing, speed=foe.vx*sign;
  const acceleration=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  if (!(acceleration>0 && speed>0) || self.grounded || foe.grounded ||
      self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId) return null;
  const top=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
  if (!level(top)) return null;
  const down=top.nativeFields?.CAN_DOWN ?? combatProfile?.(self)?.referenceSemantics?.lineCanDownDefault;
  if (![true,1,'TRUE'].includes(down?.symbol ?? down?.$symbol ?? down)) return null;
  const height=top.start[1],edge=top[sign>0?'end':'start'][0];
  const ticks=Math.floor(speed/acceleration*60);
  const travel=ticks*(speed-acceleration*(ticks+1)/120)/60;
  const room=(edge-foe.x)*sign;
  if (room<35 || room>=travel || self.y-height<55 || self.y-height>145 ||
      foe.y-height<35 || foe.y-height>135 || (foe.x-self.x)*sign<45 ||
      (foe.x-self.x)*sign>125 || Math.abs(self.vy)>240 || self.vx*sign<200 ||
      surfaceBelow(map,self.x,self.y+20,self.z,25)!==top) return null;
  const below=x=>surfaceBelow(map,x,height-10,self.z,25);
  const floor=below(self.x);
  if (!level(floor) || Math.abs(height-floor.start[1]-240)>18 ||
      below(edge+sign*145)!==floor ||
      surfaceBelow(map,edge+sign*25,height+50,self.z,25)!==floor) return null;
  return {sign,top:top.lineId,floor:floor.lineId,edge};
}

// A second dash slash can send the defender over the drop while GM
// is still recovering. If the first slash leaves just enough ground
// for standing ZZ, walk out of the dash and let the falling X connect.
function canBrakeAtLip(self,foe,map,combatProfile) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      foe.state!=='RSI_DAMAGE_BIG_FRONT' || foe.facing!==-self.facing ||
      !(foe.knockdown?.max>0 && foe.knockdown.now>=.55*foe.knockdown.max &&
        foe.knockdown.now<=.72*foe.knockdown.max)) return false;
  const sign=self.facing, speed=foe.vx*sign, gap=(foe.x-self.x)*sign;
  const top=map?.lines?.find(l=>l.lineId===self.lineId);
  if (speed<680 || speed>800 || gap<55 || gap>95 || !level(top) ||
      (sign>0?top.nextLine:top.beforeLine)>=0 || Math.abs(top.start[2]-top.end[2])>25) return false;
  const acceleration=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  if (!(acceleration>0)) return false;
  const ticks=Math.floor(speed/acceleration*60);
  const slide=ticks*(speed-acceleration*(ticks+1)/120)/60;
  const rest=(top[sign>0?'end':'start'][0]-foe.x)*sign-slide;
  if (rest<8 || rest>55) return false;
  const lower=clearDropDeck(map,top,sign,550);
  if (!level(lower) || surfaceBelow(map,self.x,self.y-10,self.z,25)!==lower) return false;
  const drop=top.start[1]-lower.start[1];
  return drop>=250 && drop<=265;
}

// On a diagonal step, ZZZX can leave LK falling just beyond the lip.
// Retap forward while GM can still dash cancel. Walking to the edge
// and waiting for neutral lets Roll start before a falling X hits.
function bendExit(self,foe,map,follow,combatProfile) {
  // The upper ZZZ can reach the lip before the X hitbox becomes
  // active. Preserve the last knockdown allowance for a falling X.
  const unfinished=foe.state==='RSI_DAMAGE_AIR_SMALL' && self.vx*self.facing>=1150 &&
    foe.vy>=70 && foe.vy<=500 && foe.knockdown?.max>0 &&
    foe.knockdown.now>=.85*foe.knockdown.max &&
    foe.knockdown.now<foe.knockdown.max;
  // At the lip, the ground hit can persist until the first falling tick.
  const levelHit=foe.state==='RSI_DAMAGE_BIG_FRONT' && Math.abs(foe.vy)<1 &&
    Math.abs(self.y-foe.y)<8 && foe.vx*self.facing>=400;
  const low=foe.state==='RSI_DAMAGE_BIG_FRONT' && foe.vy<=-860 && foe.vy>=-1040 &&
    self.y-foe.y>=125 && self.y-foe.y<=180;
  if (!self.grounded || self.buffControls?.dashBlock ||
      foe.grounded || (!low && !levelHit && (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.vy>700 || foe.vy<-470)) ||
      !(foe.knockdown?.now>0 && (unfinished || foe.knockdown.now+35<foe.knockdown.max))) return null;
  const sign=self.facing,gap=(foe.x-self.x)*sign;
  const early=!low && foe.vy>-330;
  if (gap<40 || gap>72 || foe.vx*sign<0 || (!follow && foe.vx*sign>(early?700:100)) ||
      (!follow && (early || low) && self.vx*sign<600)) return null;
  const top=map?.lines?.find(l=>l.lineId===self.lineId);
  const lower=map?.lines?.find(l=>l.lineId===foe.lastTouchLineId);
  if (!level(top) || !level(lower) || Math.abs(top.start[1]-lower.start[1]-240)>5 ||
      Math.abs(lower.end[2]-lower.start[2])<180) return null;
  const lip=sign>0?top.end:top.start,start=sign>0?lower.start:lower.end;
  const edge=(sign>0?lower.end:lower.start)[0],room=(edge-foe.x)*sign;
  if (room<165 || room>230 ||
      Math.abs(lip[0]-start[0])>2 || Math.abs(lip[2]-start[2])>2) return null;
  const distance=Math.abs(lip[0]-self.x);
  const outside=distance>(follow?22:early || low?10:18);
  let coast=false;
  // When LK is still rising, even a shorter run to the lip can
  // leave the follow-up pinned halfway across the second deck.
  if (!follow && !unfinished && early && gap<=65 && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
      foe.vy>=200 && foe.vy<=350 && (outside || foe.vy>=250)) {
    // On consecutive steps a fast ZZZX can leave the first deck
    // in one tick. Project that tick onto the diagonal floor.
    const accel=combatProfile?.(self)?.physics?.RELOAD_ACCEL;
    const dx=Math.abs(top.end[0]-top.start[0]);
    const travel=accel>0?(self.vx*sign-accel/60)/60*dx/Math.hypot(dx,top.end[2]-top.start[2]):0;
    const [,y,z]=sign>0?lower.end:lower.start;
    const next=surfaceBelow(map,edge+sign*10,y,z,25);
    coast=travel>0 && distance<=travel && level(next) && Math.abs(y-next.start[1]-240)<=5;
  }
  if (outside && !coast) return null;
  return {sign,top:top.lineId,lip:lip[0],floor:lower.lineId,edge,low,unfinished,follow,coast};
}

// After Drastic Charge, a rising Z can spend the last knockdown
// allowance at the wall. Spike on takeoff and land into standing
// ZZZX. At point blank the usual dash cancel can miss its second hit.
function cornerCut(self,foe,map,previous) {
  const sign=self.facing,gap=(foe.x-self.x)*sign,height=foe.y-self.y;
  const kd=foe.knockdown;
  if (!(kd?.max>0 && kd.now<kd.max) || gap<0 || gap>95 || Math.abs(self.z-foe.z)>105) return null;
  const jab=self.state==='ESI_COMBO_ZZZ' && self.grounded && foe.grounded &&
    self.lineId!=null && self.lineId===foe.lineId && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
    gap<20 && kd.now>=.48*kd.max;
  const rising=self.state==='RSI_JUMP_UP' && !self.grounded && !foe.grounded &&
    self.lastTouchLineId!=null && self.lastTouchLineId===foe.lastTouchLineId &&
    previous.includes('UP') && !previous.includes('X') && self.vy>=1580 &&
    self.hitStop<=0 && self.canNotAttackTime<=0 && kd.now>=.8*kd.max &&
    foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy>=-650 && foe.vy<=250 &&
    foe.vx*sign>=350 && foe.vx*sign<=900 && height>=165 && height<=225;
  if (!jab && !rising) return null;
  const deck=map?.lines?.find(l=>l.lineId===(jab?self.lineId:self.lastTouchLineId));
  if (!level(deck) || Math.abs(deck.end[2]-deck.start[2])<180 ||
      (sign>0?deck.nextLine:deck.beforeLine)>=0) return null;
  const edge=(sign>0?deck.end:deck.start)[0];
  if (Math.abs(edge-foe.x)>8 || (rising && Math.abs(self.y-deck.start[1]-30)>6)) return null;
  return {sign,floor:deck.lineId,edge,corner:true,cut:true,jab};
}

// A dash launcher can send the defender onto a deck two steps up.
// Check the near edge again after the fourth standing hit pushes them.
function highShelfAhead(map,self,foe,near,far) {
  const dir=self.facing;
  return map.lines.some(line=>{
    if (!level(line)) return false;
    const [x,y,z]=dir>0?line.start:line.end;
    const gap=(x-foe.x)*dir;
    return Math.abs(z-self.z)<20 && Math.abs(y-self.y-480)<10 && gap>=near && gap<=far;
  });
}

export function createGmDashDrop(combatProfile) {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,events,map,frame,previous) {
    const contact=state=>events.some(e=>e.type==='hit' && e.actorId===self.id &&
      e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered &&
      e.origin?.state===state && e.origin.skillId==null);
    // After dash ZZZ, pushing through the next lip can drop both
    // fighters onto a spring. Cross beneath LK and jab back into the
    // deck. A lower fall needs the turn one tick earlier.
    if (plan?.stage==='crossBack' ||
        !plan && foe.professionId==='LK' && foe.state==='RSI_DAMAGE_AIR_SMALL' && self.grounded &&
        (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WALK')) {
      const height=foe.y-self.y;
      const open=self.hp>0 && foe.hp>0 && self.grounded && self.lineId!=null && !foe.grounded &&
        self.skillId==null && foe.skillId==null && !self.hitStop && !foe.hitStop &&
        !self.worldStop && !foe.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.attackBlock && !foe.invincible &&
        !foe.superArmor && !foe.forceInvincible && !foe.knockdown?.activated &&
        !foe.manaBreak?.pendingDown && !foe.manaBreak?.active && Math.abs(self.z-foe.z)<20 &&
        foe.state==='RSI_DAMAGE_AIR_SMALL';
      if (plan) {
        const age=frame-plan.start;
        if (!open || frame!==plan.last+1 || age>14 || map!==plan.map ||
            self.lineId!==plan.top || foe.id!==plan.target) return reset();
        plan.last=frame;
        const behind=(self.x-foe.x)*plan.sign,turn=height<=272?8:9;
        if (age<turn || age<10 && behind< -5) return [plan.sign>0?'RIGHT':'LEFT'];
        if (behind< -5 || behind>115 || height<130) return reset();
        const reverse=plan.sign<0?'RIGHT':'LEFT';
        if (self.state==='RSI_DASH' || self.state==='RSI_DASH_END') return [reverse];
        reset();
        return self.state==='RSI_WALK' && !self.canNotAttackTime ? [reverse,'Z'] : null;
      }
      const sign=self.facing,gap=(foe.x-self.x)*sign;
      if (open && foe.lastTouchLineId===self.lineId && height>=405 && height<=455 &&
          gap>=100 && gap<=125 && foe.vx*sign< -175 && foe.vx*sign>=-260 &&
          foe.vy>=-800 && foe.vy<=-660 && !self.canNotAttackTime &&
          previous.includes(sign>0?'RIGHT':'LEFT')) {
        const deck=map?.lines?.find(l=>l.lineId===self.lineId);
        if (level(deck) && Math.min(foe.x-deck.start[0],deck.end[0]-foe.x)>180) {
          plan={stage:'crossBack',sign,top:self.lineId,start:frame,last:frame,target:foe.id,map};
          return [];
        }
      }
    }
    // Keep LK under the next high shelf. Dash X would launch him onto
    // it before GM could follow. The fourth jab has a shorter arc.
    if (!plan && map?.lines && self.state==='ESI_COMBO_ZZZ' && foe.professionId==='LK' &&
        self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
        foe.state==='RSI_DAMAGE_BIG_FRONT' && foe.vx*self.facing>=300 &&
        !foe.superArmor && !foe.invincible && !foe.forceInvincible && !foe.manaBreak?.pendingDown &&
        !foe.knockdown?.activated && !foe.manaBreak?.active && !self.inputLock && !self.worldStop &&
        !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && Math.abs(self.z-foe.z)<20 &&
        foe.knockdown?.now>=0 && foe.knockdown.now<.92*foe.knockdown.max) {
      const dir=self.facing,base=map.lines.find(l=>l.lineId===self.lineId);
      if (level(base) && foe.knockdown.now<.58*foe.knockdown.max) {
        const room=((dir>0?base.end:base.start)[0]-foe.x)*dir;
        // Dash ZZ would send both fighters into a deep drop. A low
        // knockdown gauge leaves time to follow the fourth hit up.
        if (room>=35 && room<=135 &&
            (dir>0?base.nextLine:base.beforeLine)===-1 && !self.buffControls?.jumpBlock &&
            (foe.x-self.x)*dir>=45 && (foe.x-self.x)*dir<=110) {
          const above=x=>surfaceBelow(map,x,self.y+300,self.z,20);
          const edge=foe.x+dir*room,upper=above(foe.x);
          const lower=surfaceBelow(map,edge+dir*50,self.y,self.z,20);
          if (level(upper) && Math.abs(upper.start[1]-self.y-240)<10 &&
              upper===above(edge+dir*390) && (!lower || self.y-lower.start[1]>600))
            return previous.includes('Z')?[]:['Z'];
        }
      } else if (level(base)) {
        const room=((dir>0?base.end:base.start)[0]-foe.x)*dir;
        // At a covered wall the dash string caps knockdown before the next
        // pickup. Carry to the wall with ZZZX, then lift onto the shelf.
        const reduce=foe.knockdown.now>=.65*foe.knockdown.max;
        // A charged break can leave GM recovering at the wall against
        // Iron Body. Preserve the usual break and escape decisions.
        const readyBreak=foe.mp>=foe.manaBreak?.minimumCharge &&
          foe.manaBreak.charge>=.75*foe.manaBreak.minimumCharge;
        if (!readyBreak && room>=0 && room<=(reduce?230:30) &&
            Math.abs((dir>0?base.end:base.start)[0]-(dir>0?map.bounds?.max:map.bounds?.min)?.[0])<5) {
          const roof=surfaceBelow(map,foe.x,self.y+300,self.z,20);
          if (level(roof) && Math.abs(roof.start[1]-self.y-240)<10 &&
              Math.abs((dir>0?roof.end:roof.start)[0]-(dir>0?base.end:base.start)[0])<5) {
            const key=reduce?'X':'Z';
            return previous.includes(key)?[]:[key];
          }
        }
        // ZZZX sheds knockdown before the dash string would cap it.
        // Leave the falling X to the normal pickup on the open step.
        if (room>=55 && room<=160 && foe.knockdown.now>=.74*foe.knockdown.max) {
          const lower=clearDropDeck(map,base,dir,450);
          if (level(lower) && Math.abs(self.y-lower.start[1]-240)<10)
            return previous.includes('X')?[]:['X'];
        }
        // When trading from behind against a funded defender, let the
        // normal Power Break decision run before starting a long launch.
        const preserveBreak=self.hp*foe.hpMax<foe.hp*self.hpMax && foe.hp>foe.hpMax*.45 &&
          self.mp>=self.mpMax*.65 && foe.mp>=foe.manaBreak?.minimumCharge &&
          !(self.cooldowns?.[28203]>0) && !foe.buffs?.some(b=>b.templateId===237 || b.templateId===249);
        if (!preserveBreak && room>650 && highShelfAhead(map,self,foe,290,370))
          return previous.includes('Z')?[]:['Z'];
      }
    }
    if (!plan && map?.lines && !foe.manaBreak?.active && self.state==='ESI_COMBO_ZZZZ' && foe.professionId==='LK' &&
        self.grounded && !foe.grounded && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
        foe.state==='RSI_DAMAGE_AIR_UP' && foe.vy>0 && foe.vx*self.facing>0) {
      const dir=self.facing,base=map.lines.find(l=>l.lineId===self.lineId);
      if (level(base) && ((dir>0?base.end:base.start)[0]-foe.x)*dir>600 &&
          highShelfAhead(map,self,foe,160,230))
        plan={stage:'lowCut',map,sign:dir,start:frame,last:frame-1,level:self.y,top:self.lineId,target:foe.id};
    }
    if (plan?.stage==='lowCut') {
      const gap=(foe.x-self.x)*plan.sign,height=foe.y-plan.level,key=plan.sign>0?'RIGHT':'LEFT';
      if (map!==plan.map || frame!==plan.last+1 || frame-plan.start>75 || self.facing!==plan.sign ||
          self.skillId!=null || foe.skillId!=null || self.worldStop || self.inputLock ||
          self.buffControls?.dashBlock || self.buffControls?.attackBlock || self.buffControls?.inputBlock ||
          foe.id!==plan.target || foe.invincible || foe.superArmor || foe.forceInvincible ||
          foe.knockdown?.activated || foe.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>20 ||
          self.hp<=0 || foe.hp<=0 || gap< -80 || gap>240 ||
          (foe.state!=='RSI_DAMAGE_AIR_UP' && foe.state!=='RSI_DAMAGE_AIR_FALL' && !stagger(foe.state))) return reset();
      plan.last=frame;
      // Let the launch climb before running under it. Cut across the
      // shelf from below, then wait for Z to catch the descent only once.
      if (self.state==='ESI_COMBO_ZZZZ') return height<270?[]:[key];
      if (self.state==='RSI_WAIT' || self.state==='RSI_WALK') return [key];
      if (self.state==='RSI_DASH') return gap>135?[key]:[key,'DOWN'];
      if (self.state==='RSI_DASH_JUMP') return [key,'X','DOWN'];
      if (self.state==='RSI_DASH_JUMP_COMBO_X') return [key,'DOWN'];
      if (self.grounded && self.lineId===plan.top && self.state==='RSI_DASH_JUMP_LANDING') {
        if (height>245) return [];
        reset();
        return ['Z'];
      }
      return reset();
    }
    // After a dash Z carries both fighters down a step, the target
    // can still be falling into standing Z range. Dashing again lets
    // Raven recover and awaken on his first grounded tick.
    if (!plan && self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
        foe.professionId==='RF' && !foe.grounded && foe.lastTouchLineId===self.lineId &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<=-800 && foe.vy>=-1150 &&
        foe.y-self.y>=145 && foe.y-self.y<=215 && Math.abs(self.z-foe.z)<=20 &&
        foe.vx*self.facing>=0 && foe.vx*self.facing<=185 &&
        !self.canNotAttackTime && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.buffControls?.attackBlock && !self.buffControls?.inputBlock &&
        !foe.worldStop && !foe.hitStop && !foe.invincible && !foe.superArmor &&
        !foe.forceInvincible && !foe.knockdown?.activated && !foe.manaBreak?.pendingDown &&
        !foe.manaBreak?.active && !previous.includes('Z')) {
      const sign=self.facing,gap=(foe.x-self.x)*sign;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (level(floor) && gap>=125 && gap+foe.vx*sign/12<=205 &&
          (floor[sign>0?'end':'start'][0]-foe.x)*sign>=165 &&
          surfaceBelow(map,foe.x,foe.y,foe.z,20)===floor) return ['Z'];
    }

    // A second jump Z gives Raven time to land back on our shelf.
    // Start the drop while he is still facing away on the next deck.
    // A descending X meets a jump without lifting him through the shelf.
    if (!plan && self.state==='RSI_WALK' && foe.professionId==='RF' &&
        self.grounded && foe.grounded && self.lineId!=null && foe.lineId!=null &&
        self.lineId!==foe.lineId && self.facing===foe.facing && foe.state==='RSI_WAIT' &&
        foe.stateTime>.32 && Math.abs(foe.vx)<15 && self.vx*self.facing>440 &&
        !previous.includes('DOWN') && !previous.includes('X') && !self.canNotJumpTime &&
        !self.canNotAttackTime && Math.abs(self.z-foe.z)<15 && foe.mp<100 &&
        foe.knockdown?.now>=.65*foe.knockdown?.max && foe.knockdown.now<.90*foe.knockdown.max) {
      const sign=self.facing,gap=(foe.x-self.x)*sign,edge=sign>0?'end':'start';
      const top=map.lines.find(l=>l.lineId===self.lineId);
      const base=map.lines.find(l=>l.lineId===foe.lineId);
      const down=top?.nativeFields?.CAN_DOWN ?? combatProfile?.(self)?.referenceSemantics?.lineCanDownDefault;
      if (level(top) && level(base) && [true,1,'TRUE'].includes(down?.symbol??down?.$symbol??down) &&
          Math.abs(self.y-foe.y-240)<=8 && gap>=170 && gap<=185 &&
          (top[edge][0]-foe.x)*sign>=0 && (top[edge][0]-foe.x)*sign<45 &&
          (base[edge][0]-foe.x)*sign>=135 &&
          surfaceBelow(map,self.x,self.y-10,self.z,20)===base)
        plan={intercept:true,sign,id:foe.id,base:foe.lineId,map,start:frame,last:frame-1};
    }
    if (plan?.intercept) {
      const {sign,base}=plan,gap=(foe.x-self.x)*sign;
      if (plan.map!==map || plan.last+1!==frame || frame-plan.start>30 || foe.id!==plan.id ||
          self.facing!==sign || gap<15 || gap>220 || self.skillId!=null || foe.skillId!=null ||
          self.worldStop || self.hitStop || self.inputLock || self.buffControls?.attackBlock ||
          self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.superArmor ||
          foe.invincible || foe.superArmor || foe.forceInvincible>0 || foe.knockdown?.activated ||
          self.hp<=0 || foe.hp<=0 || foe.manaBreak?.active) return reset();
      plan.last=frame;
      if (frame===plan.start) return ['DOWN'];
      if (self.state==='ESSI_SWORD_WAIT' || self.state==='RSI_WAIT')
        return previous.includes('DOWN')?[]:['DOWN'];
      if (self.state==='RSI_JUMP_DOWN' && self.lastTouchLineId===base && foe.state==='RSI_WAIT' &&
          foe.facing===sign && !self.canNotAttackTime) return ['DOWN','X'];
      if (self.state==='RSI_JUMP_COMBO_X') {
        if (contact(self.state)) plan.hit=true;
        if (plan.hit && gap<=75) plan.braked=true;
        return plan.braked?['DOWN']:[sign>0?'RIGHT':'LEFT','DOWN'];
      }
      // If Raven stays on the floor under the swing, he can still be
      // inside standing Z range. Check it on landing before spending MP.
      if (!plan.hit && self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId===base &&
          foe.grounded && foe.lineId===base && foe.state==='RSI_WAIT' &&
          foe.facing===sign && !self.canNotAttackTime && gap<=125 && !previous.includes('Z')) {
        reset();
        return ['Z'];
      }
      const jab=plan.hit && self.lineId===base && self.state==='RSI_JUMP_LANDING' &&
        foe.state.startsWith('RSI_DAMAGE_AIR_FLY_') && gap<145;
      if (jab && self.animationTime===0) return [];
      reset();
      return jab?['Z']:null;
    }
    // When Power Break is cooling down or below its spending threshold,
    // a dash ZZ after the third jab can leave Raven free on landing.
    // ZZZX takes knockdown off, but needs room for its full forward slide.
    if (!plan && self.state==='ESI_COMBO_ZZZ' && foe.professionId==='RF' &&
        self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
        foe.state==='RSI_DAMAGE_BIG_FRONT' && foe.facing===-self.facing && foe.hp>foe.hpMax*.45 &&
        (self.mp<self.mpMax*.65 || self.cooldowns?.[28203]>0) &&
        foe.knockdown?.max>0 && foe.knockdown.now>=.75*foe.knockdown.max &&
        foe.knockdown.now<=.88*foe.knockdown.max &&
        contact(self.state)) {
      const top=map?.lines?.find(line=>line.lineId===self.lineId);
      const sign=self.facing,slide=foe.vx*sign;
      if (level(top) && Math.abs(top.end[2]-top.start[2])<25 && slide>=680 && slide<=800 &&
          (sign>0?top.nextLine:top.beforeLine)===-1) {
        const edge=(sign>0?top.end:top.start)[0],room=(edge-foe.x)*sign;
        const lower=room>=185 && room<=220 ? clearDropDeck(map,top,sign,900) : null;
        // Keep both feet on the deck through recovery. Require a clear
        // landing for the usual descending X after the next standing ZZ.
        if (level(lower) && Math.abs(top.start[1]-lower.start[1]-260)<=15 &&
            surfaceBelow(map,edge-sign*40,self.y,self.z,25)===lower)
          plan={stage:'walk',sign,top:self.lineId,foe:foe.id,first:frame,last:frame-1};
      }
    }
    if (plan?.stage==='walk') {
      const {sign,top}=plan,forward=sign>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*sign;
      if (foe.id!==plan.foe || frame!==plan.last+1 || frame-plan.first>80 || self.facing!==sign ||
          self.hp<=0 || foe.hp<=0 || self.inputLock || self.worldStop || self.skillId!=null || foe.skillId!=null ||
          self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.inputBlock ||
          self.buffControls?.attackBlock || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
          foe.state!=='RSI_DAMAGE_BIG_FRONT' || gap<=0 || gap>140 || Math.abs(self.z-foe.z)>25 ||
          !self.grounded || self.lineId!==top || !foe.grounded || foe.lineId!==top) return reset();
      plan.last=frame;
      if (self.state==='ESI_COMBO_ZZZ') return previous.includes('X')?[]:['X'];
      if (self.state==='ESI_COMBO_SGM_ZZZX') {
        if (contact(self.state)) plan.hit=true;
        return plan.hit?[forward]:[];
      }
      if (!plan.hit) return reset();
      if (self.state==='RSI_WAIT') return [forward];
      if (self.state==='RSI_WALK') return previous.includes('Z')?[]:['Z'];
      return reset();
    }
    // ZZZ sends Raven off the upper lip before dash Z becomes active.
    // Brake the dash, then strike only after both fighters have dropped.
    if (!plan && self.state==='ESI_COMBO_ZZZ' && foe.professionId==='RF' &&
        self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
        foe.state==='RSI_DAMAGE_BIG_FRONT' && foe.facing===-self.facing &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !previous.includes('DOWN') &&
        events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state===self.state &&
          e.origin.id==='state-'+self.stateSerial)) {
      const sign=self.facing, speed=foe.vx*sign, gap=(foe.x-self.x)*sign;
      const top=map?.lines?.find(l=>l.lineId===self.lineId);
      const decel=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
      if (level(top) && (sign>0?top.nextLine:top.beforeLine)<0 && speed>=700 && speed<=800 &&
          gap>=55 && gap<=85 && decel>0 && Math.abs(top.start[2]-top.end[2])<15) {
        const ticks=Math.floor(speed*60/decel);
        const slide=ticks*(speed-decel*(ticks+1)/120)/60;
        const edge=top[sign>0?'end':'start'][0],room=(edge-foe.x)*sign;
        const lower=clearDropDeck(map,top,sign,450);
        if (level(lower) && room>=65 && room<=95 && room+gap<=165 && slide>=room+25 &&
            Math.abs(top.start[1]-lower.start[1]-310)<=12 &&
            surfaceBelow(map,self.x,self.y-20,self.z,25)===lower)
          plan={stage:'rim',sign,top:self.lineId,floor:lower.lineId,edge,foe:foe.id,first:frame,last:frame-1};
      }
    }
    if (plan?.stage==='rim') {
      const {sign,edge,top,floor}=plan,forward=sign>0?'RIGHT':'LEFT';
      const gap=(foe.x-self.x)*sign;
      if (foe.id!==plan.foe || frame!==plan.last+1 || frame-plan.first>55 || self.facing!==sign ||
          self.hp<=0 || foe.hp<=0 || self.inputLock || self.worldStop || self.skillId!=null || foe.skillId!=null ||
          self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.dashBlock ||
          self.buffControls?.inputBlock || self.buffControls?.attackBlock || foe.superArmor || foe.invincible ||
          foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
          !stagger(foe.state) || gap<=0 || gap>190 || Math.abs(self.z-foe.z)>25) return reset();
      plan.last=frame;
      if (self.grounded && self.lineId===top) {
        if (self.state==='ESI_COMBO_ZZZ') return previous.includes(forward)?[]:[forward];
        if (self.state==='RSI_DASH') return (edge-self.x)*sign>110?[forward]:['DOWN'];
        return self.state==='RSI_DASH_END'?['DOWN']:reset();
      }
      if (!self.grounded && self.state==='RSI_JUMP_DOWN' && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
          !foe.grounded && gap<=135 && !self.canNotAttackTime && !previous.includes('X') &&
          surfaceBelow(map,self.x,self.y,self.z,25)?.lineId===floor) return ['DOWN','X'];
      if (!self.grounded && self.state==='RSI_JUMP_COMBO_X') return ['DOWN'];
      reset();
      return self.grounded && self.lineId===floor && self.state==='RSI_JUMP_LANDING' &&
        foe.state.startsWith('RSI_DAMAGE_AIR_FLY') && !self.canNotAttackTime ? ['Z']:null;
    }
    // On consecutive drops, LK can cross the next lip during the
    // third jab. Read the slide before GM accelerates into ZZZX.
    const speed=self.vx*self.facing;
    // If the third jab meets LK at the apex, both fighters can cross
    // the lip together before the new hit is visible.
    const apex=foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded && Math.abs(foe.y-self.y)<10 &&
      speed>=680 && speed<=840 && foe.vx*self.facing>=300 && foe.vx*self.facing<=460 &&
      foe.vy>=0 && foe.vy<=250;
    const follow=self.state==='ESI_COMBO_ZZZ' && (apex || foe.vx*self.facing>=710 && foe.vx*self.facing<=840 &&
      ((foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy>=300 && foe.vy<=520 && speed>=360 && speed<=490) ||
       (!foe.grounded && foe.state==='RSI_DAMAGE_BIG_FRONT' && Math.abs(foe.vy)<1 && speed>=550 && speed<=680)));
    const spike=!plan && (self.state==='RSI_JUMP_UP' || self.state==='ESI_COMBO_ZZZ')
      ? cornerCut(self,foe,map,previous) : null;
    if (plan?.stage==='bend' || spike || !plan && (follow || self.state==='ESI_COMBO_SGM_ZZZX')) {
      if (foe.professionId!=='LK' || self.professionId!=='GM' ||
          self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
          self.manaBreak?.active || self.manaBreak?.pendingDown || self.invincible ||
          self.inputLock>0 || self.worldStop>0 || self.buffControls?.inputBlock ||
          foe.superArmor || foe.invincible || foe.forceInvincible>0 || !stagger(foe.state) ||
          foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
          foe.facing!==-self.facing || Math.abs(foe.z-self.z)>165) return reset();
      if (spike?.jab) return previous.includes('X')?[]:['X'];
      if (!plan) {
        const route=spike || bendExit(self,foe,map,follow,combatProfile);
        if (!route) return null;
        plan={...route,stage:'bend',first:frame,last:frame-1};
      }
      const {sign,top,lip,floor,edge}=plan,forward=sign>0?'RIGHT':'LEFT';
      const gap=(foe.x-self.x)*sign,kd=foe.knockdown;
      if (plan.last+1!==frame || frame-plan.first>115 || self.facing!==sign ||
          gap<0 || gap>155 || foe.lastTouchLineId!==floor) return reset();
      plan.last=frame;
      if (spike) return ['X'];
      if (plan.unfinished && self.state==='RSI_JUMP_DOWN' && self.lastTouchLineId===floor &&
          !self.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded &&
          foe.vy>1250 && gap>=35 && gap<=65 && events.some(e=>e.type==='hit' && e.actorId===self.id &&
            e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered &&
            e.origin?.state==='ESI_COMBO_SGM_ZZZX')) plan.launched=true;
      // If ZZZX connects as GM steps off, follow the launch from
      // the lower deck. Cut on the way up and brake before the jab.
      if (plan.launched && !plan.cut) {
        if (self.lastTouchLineId!==floor || foe.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL') return reset();
        if (self.state==='RSI_JUMP_DOWN' && !self.grounded) return [forward,'DOWN'];
        if (self.state==='RSI_JUMP_LANDING' && self.grounded && foe.y-self.y>300)
          return previous.includes('UP')?[]:['UP'];
        if (self.state!=='RSI_JUMP_UP' || self.grounded || gap>90) return reset();
        if (foe.y-self.y>140) return [];
        plan.cut=true;
        plan.first=frame;
        return ['X'];
      }
      // ZZZX can carry GM off the edge before the dash cancel opens.
      // Use a normal falling X here. Hold the diagonal to get under LK
      // and start Z while he is still airborne, before the knockdown.
      if (self.state==='RSI_JUMP_DOWN' && !self.grounded && self.lastTouchLineId===floor &&
          self.vy<=0 && self.vy>=(plan.coast?-150:-100) && !previous.includes('X') &&
          foe.state==='RSI_DAMAGE_AIR_SMALL' && !foe.grounded && gap>=35 && gap<=(plan.follow?80:65) &&
          foe.y-self.y>=-20 && foe.y-self.y<=40 && foe.vy>=-250 && foe.vy<=(plan.follow?710:660)) {
        // Carry past the lip before cutting. An immediate X here
        // strands the follow-up jab halfway across the middle deck.
        if (plan.coast && self.vy>=-100) return [];
        plan.relaunch=foe.vy>660;
        plan.cut=true;
        return ['DOWN','X'];
      }
      // If LK is about to land, steering forward overshoots him. A
      // reversal can then start an air dash instead of a grounded jab.
      if (plan.low) {
        if (self.grounded && self.lineId===top && self.state==='ESI_COMBO_SGM_ZZZX') return null;
        if (!self.grounded && self.state==='RSI_JUMP_DOWN' && self.lastTouchLineId===floor &&
            foe.state==='RSI_DAMAGE_BIG_FRONT' && gap<=90) return ['DOWN'];
        if (self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId===floor &&
            foe.grounded && foe.lineId===floor && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
            gap<=90 && !previous.includes('Z')) return ['Z'];
      }
      if (plan.cut || plan.low) {
        // Brake after a high cut so ZZ does not cross underneath the target.
        if (self.state==='RSI_JUMP_COMBO_X' && !self.grounded)
          return plan.corner || plan.launched || (foe.state==='RSI_DAMAGE_AIR_FLY_FRONT' && (foe.y-self.y>125 || plan.follow && gap<=50))
            ? ['DOWN'] : ['DOWN',forward];
        if (!self.grounded || self.lineId!==floor || gap>105) return reset();
        // A third jab on the way off the lip lifts LK a second time.
        // Let him descend into standing Z before moving on landing.
        if (plan.relaunch && self.state==='RSI_JUMP_LANDING' && foe.state==='RSI_DAMAGE_AIR_FLY_FRONT' &&
            foe.y-self.y>225) return [];
        if (self.state==='RSI_JUMP_LANDING' && foe.state==='RSI_DAMAGE_AIR_FLY_FRONT' &&
            (plan.corner || foe.vy<0) && !previous.includes('Z') &&
            (foe.y-self.y<245 || plan.launched && foe.vy<=-400 && foe.y-self.y<335)) return ['Z'];
        if (self.state==='RSI_COMBO_Z' || self.state==='ESI_COMBO_ZZ')
          return previous.includes('Z')?[]:['Z'];
        if (self.state==='ESI_COMBO_ZZZ' && foe.grounded && foe.lineId===floor)
          return previous.includes('X')?[]:['X'];
        return reset();
      }
      if (self.lineId===top && self.grounded) {
        // If the next step leaves the floor, release X for a fresh air cut.
        if (plan.follow && self.state==='ESI_COMBO_ZZZ') return Math.abs(lip-self.x)<8?[]:null;
        if (self.state==='ESI_COMBO_SGM_ZZZX' && foe.vy>-330) return null;
        if (self.state==='ESI_COMBO_SGM_ZZZX') return previous.includes(forward)?[]:[forward];
        if (self.state==='RSI_DASH') return Math.abs(lip-self.x)>3?[forward,'DOWN']:['DOWN'];
        return reset();
      }
      if (self.state==='RSI_DASH_JUMP' && !self.grounded && previous.includes('DOWN') &&
          self.vx*sign>680 && self.vy<=0 && self.vy>-350 && !foe.grounded && foe.vy>=-765)
        return foe.vy>-620 ? ['DOWN'] : ['DOWN','X'];
      if (self.state==='RSI_DASH_JUMP_COMBO_X') return null;
      if (!self.grounded || !foe.grounded || self.lineId!==floor || foe.lineId!==floor ||
          Math.abs(edge-foe.x)>70) return reset();
      // Walk into the blade's depth before pressing Z. Spend the
      // remaining knockdown allowance on a full ZZZX before Power Break.
      if (self.state==='RSI_WALK' && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
          Math.abs(foe.vx)<10 && gap>=90 && kd?.now>=70 && kd.now+22<kd.max)
        return gap>115?[forward]:['Z'];
      if ((self.state==='RSI_COMBO_Z' || self.state==='ESI_COMBO_ZZ') &&
          foe.state==='RSI_DAMAGE_SMALL_FRONT' && kd?.now<kd.max)
        return previous.includes('Z')?[]:['Z'];
      if (self.state==='ESI_COMBO_ZZZ' && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
          Math.abs(edge-foe.x)<12 && kd?.now+Math.max(0,kd?.pending??0)>=.95*kd?.max && kd.now<kd.max)
        return previous.includes('X')?[]:['X'];
      return self.state==='ESI_COMBO_SGM_ZZZX'?reset():null;
    }
    const ground=foe.professionId==='LK' && self.state==='RSI_DASH_COMBO_Z';
    const crossing=foe.professionId==='LK' && (plan?.stage==='spike' ||
      self.state==='ESI_DASH_COMBO_SSK_ZZ' || self.state==='RSI_JUMP_UP');
    if (!plan && !ground && !crossing && self.state!==opener) return null;
    if (self.professionId!=='GM' || (!ground && !crossing && foe.professionId!=='RF') || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.inputLock>0 || self.worldStop>0 ||
        self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.invincible || foe.superArmor || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || !stagger(foe.state) || Math.abs(self.z-foe.z)>25) return reset();
    // LK may step off immediately before or after the second dash hit.
    // The latter case needs a jab while GM is farther from the edge.
    // AIR_SMALL can replace BIG_FRONT before the second dash hit is observed.
    if (!plan && crossing && self.state==='ESI_DASH_COMBO_SSK_ZZ' &&
        self.grounded && !foe.grounded && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        foe.knockdown?.now>=.76*foe.knockdown?.max && foe.knockdown.now<=.84*foe.knockdown.max &&
        Math.abs(self.z-foe.z)<=20 && foe.vy>=320 && foe.vy<=680) {
      const top=map?.lines?.find(l=>l.lineId===self.lineId),sign=self.facing;
      const gap=(foe.x-self.x)*sign, height=self.y-foe.y;
      if (level(top) && gap>=60 && gap<=95 && height>=32 && height<=95 &&
          (sign>0?top.nextLine:top.beforeLine)<0) {
        const room=(top[sign>0?'end':'start'][0]-self.x)*sign;
        const lower=clearDropDeck(map,top,sign,550);
        if (room>=5 && room<=80 && room<gap && level(lower) &&
            Math.abs(top.start[1]-lower.start[1]-260)<=8)
          return previous.includes('Z')?[]:['Z'];
      }
    }
    if (plan?.stage==='spike') {
      if (self.grounded || self.state!=='RSI_JUMP_COMBO_X' || self.facing!==plan.sign ||
          frame!==plan.last+1 || frame-plan.first>18) return reset();
      plan.last=frame;
      return [self.facing>0?'RIGHT':'LEFT','DOWN'];
    }
    // After crossing underneath a falling knight, the normal rising Z
    // spends the last knockdown allowance. Spike on the first jump tick
    // only if the target is still above GM and coming into the blade.
    if (!plan && crossing && self.state==='RSI_JUMP_UP' && !self.grounded &&
        previous.includes('UP') && !previous.includes('X') && self.lastTouchLineId!=null &&
        self.lastTouchLineId===foe.lastTouchLineId && !foe.grounded &&
        foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        foe.knockdown?.now>=.84*foe.knockdown?.max && foe.knockdown.now<foe.knockdown.max &&
        self.vy>1550 && foe.vy>=-860 && foe.vy<=-680 && Math.abs(self.z-foe.z)<=20 &&
        self.canNotAttackTime<=0 && self.hitStop<=0) {
      const line=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
      const gap=(foe.x-self.x)*self.facing,height=foe.y-self.y;
      if (level(line) && gap>=90 && gap<=125 && height>=135 && height<=195 &&
          ((self.facing>0?line.end:line.start)[0]-foe.x)*self.facing>=520) {
        plan={stage:'spike',sign:self.facing,first:frame,last:frame};
        return [self.facing>0?'RIGHT':'LEFT','X'];
      }
    }
    if (crossing) return reset();
    if (ground) {
      if (!plan && contact(self.state) && canBrakeAtLip(self,foe,map,combatProfile))
        plan={stage:'brake',serial:self.stateSerial,top:self.lineId,sign:self.facing,first:frame,last:frame-1};
      if (!plan || plan.stage!=='brake' || plan.serial!==self.stateSerial || frame!==plan.last+1 ||
          frame-plan.first>40 || !self.grounded || !foe.grounded || plan.sign!==self.facing ||
          self.lineId!==plan.top || foe.lineId!==plan.top) return reset();
      plan.last=frame;
      return [self.facing>0?'RIGHT':'LEFT'];
    }
    if (!plan) {
      if (!contact(opener)) return null;
      const drop=exit(self,foe,map,combatProfile);
      if (!drop) return null;
      plan={...drop,first:frame,last:frame-1,stage:'wait',serial:self.stateSerial};
    }
    const {sign,top,floor}=plan;
    if (plan.last+1!==frame || frame-plan.first>60 || self.facing!==sign ||
        (foe.x-self.x)*sign<0 || Math.abs(self.x-foe.x)>170) return reset();
    plan.last=frame;
    const forward=sign>0?'RIGHT':'LEFT';
    if (plan.stage==='wait') {
      if (self.state===opener && self.stateSerial===plan.serial && !self.grounded) return [];
      if (self.state!=='RSI_DASH_JUMP_LANDING' || !self.grounded || self.lineId!==top ||
          previous.includes('DOWN') || self.hitStop>0 || (plan.edge-foe.x)*sign>38 ||
          (plan.edge-self.x)*sign<60 || Math.abs(foe.y-self.y)>55) return reset();
      plan.stage='drop';
      return ['DOWN'];
    }
    if (plan.stage==='drop') {
      if (self.grounded || self.state!=='RSI_JUMP_DOWN' || self.vy>0 ||
          previous.includes('X') || self.hitStop>0 || self.canNotAttackTime>0) return reset();
      plan.stage='strike';
      return ['DOWN',forward,'X'];
    }
    if (!self.grounded && self.state==='RSI_JUMP_COMBO_X') {
      if (contact(self.state)) plan.stage='pickup';
      return ['DOWN',forward];
    }
    if (plan.stage!=='pickup' || !self.grounded || self.state!=='RSI_JUMP_LANDING' ||
        self.lineId!==floor || foe.y-self.y>260 || foe.y-self.y<0) return reset();
    reset();
    return ['Z'];
  }
  return {keys,reset};
}
