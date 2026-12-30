import {createRisingChase} from './lk-sparring-rising-chase.mjs';
import {joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';
import {canPayForShadowStep,openScreenTarget} from './sparring-screen-pickup.mjs';
import {prefersBlueOpener} from './sword-sparring-flow.mjs';

const mortalBlow = 21034;
const running = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END']);
const idle = new Set(['RSI_WAIT','ESSI_SWORD_WAIT']);
const tapX = previous => previous.includes('X') ? [] : ['X'];
const forward = sign => sign > 0 ? 'RIGHT' : 'LEFT';

function runway(self,foe,map) {
  if (self.lineId == null || self.lineId !== foe.lineId ||
      Math.abs(foe.y-self.y)>12 || Math.abs(foe.z-self.z)>20) return -Infinity;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!floor || !normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>12 ||
      Math.abs(floor.end[2]-floor.start[2])>25) return -Infinity;
  return Math.max((floor.start[0]-foe.x)*self.facing,(floor.end[0]-foe.x)*self.facing);
}

// Two opposing ramps can put both runners on a flat crest before the
// launcher hits. Require a continuous floor through the entire crossing.
function crossesCrest(self,foe,map) {
  const start=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!start || !normalFloor(start) || start.lineId===foe.lineId) return false;
  const dir=self.facing;
  const crest=joinedFloor(map,start,dir);
  if (!crest || Math.abs(crest.end[1]-crest.start[1])>8 ||
      Math.abs(crest.end[0]-crest.start[0])<390 ||
      Math.abs(crest.start[2]-self.z)>25 || Math.abs(crest.end[2]-self.z)>25) return false;
  return crest.start[1]>self.y && crest.start[1]-self.y<35 && crest.start[1]>=foe.y &&
    joinedFloor(map,crest,dir)?.lineId===foe.lineId;
}

// These are optional grounded approaches. A launch, escape or break hands
// control back to the class controller as soon as it becomes visible.
export function createOpeners({skillAvailability}={}) {
  const chase=createRisingChase();
  let route, next;
  function reset() { route=null; next=0; chase.reset(); }
  reset();
  function follow(self,foe,frame,previous) {
    if (route.name==='air') {
      if (route.target!==foe.id || frame-route.start>41 || self.skillId!=null || self.worldStop>0 ||
          self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.hp<=0 || foe.hp<=0 ||
          foe.manaBreak?.active || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          foe.skillId!=null || self.grounded) return null;
      if (route.takeoff && frame===route.start+1 && self.state==='RSI_DASH_JUMP' &&
          self.facing===route.side && (foe.x-self.x)*route.side>0) return [forward(route.side),'X'];
      if (self.state==='RSI_DASH_JUMP_COMBO_X') return tapX(previous);
      if (self.state==='ESSI_KNIGHT_DASH_JUMP_COMBO_X2') return previous.includes('Z') ? [] : ['Z'];
      return null;
    }
    if (route.target!==foe.id || route.floor!==self.lineId || self.lineId!==foe.lineId ||
        self.facing!==route.side || !foe.grounded || !self.grounded ||
        self.hp<=0 || foe.hp<=0 || frame-route.start>94 || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.worldStop>0 || foe.worldStop>0 ||
        foe.forceInvincible>0 || foe.invincible || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
        foe.knockdown?.activated || foe.superArmor && !self.superArmor) return null;
    const dx=(foe.x-self.x)*route.side;
    if (dx < -25 || Math.abs(self.z-foe.z)>40) return null;
    const hit = /^RSI_DAMAGE_(BIG|SMALL)_/.test(foe.state);
    if (self.state==='RSI_DASH_COMBO_Z' && route.name==='push') {
      if (dx>520 || !hit && !running.has(foe.state) && !self.superArmor) return null;
      return self.animationTime>=.1 && !self.hitStop ? ['X'] : [];
    }
    if (self.state==='RSI_DASH_COMBO_X' && route.name!=='push') {
      // If the initial X launches, do not spend the follow-up on air.
      // At range the traveling wave can hit without causing hit stun.
      if (dx>(route.name==='gale'?595:850) || foe.vx*route.side>300) return null;
      return self.animationTime>=.10 && !self.hitStop ? tapX(previous) : [];
    }
    switch(self.state) {
      case 'ESSI_ESK_DASH_COMBO_ZChargeX':
      case 'ESSI_ELK_DASH_COMBO_XChargeX':
        return [];
      case 'ESSI_ELK_DASH_COMBO_XX':
      case 'ESSI_ESK_DASH_COMBO_ZX':
        if (!hit || dx>280 || self.hitStop>0) return [];
        return tapX(previous);
      case 'ESI_DASH_COMBO_SGM_XX_ATTACK':
        // Let the armored blade land before starting a normal X.
        return hit && dx<=330 ? tapX(previous) : [];
      default: return null;
    }
  }

  function keys(self,foe,map,frame,previous,held,events=[],seekRed=false) {
    const carry=chase.keys(self,foe,map,frame,previous,events);
    if(carry!==null){route=null;return carry;}
    if (self.professionId!=='LK' && self.professionId!=='GM') return null;
    if (route) {
      const nextKeys=follow(self,foe,frame,previous);
      if (nextKeys!==null) return nextKeys;
      route=null;
    }
    // GM can meet a dash at the lip of a higher deck with the rising
    // edge of dash jump X. This needs a slow approach near her apex.
    if (self.professionId==='GM' && frame>=next && self.state==='RSI_DASH_JUMP' &&
        self.skillId==null && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.canNotAttackTime && !self.downForce && !self.buffControls?.attackBlock &&
        !self.buffControls?.inputBlock && !previous.includes('X') && prefersBlueOpener(self,seekRed) &&
        held.length===0 && self.vy>=-175 && self.vy<=220 &&
        foe.grounded && (foe.state==='RSI_DASH' || foe.state==='RSI_DASH_COMBO_Z') &&
        foe.vx*self.facing< -650 && self.vx*self.facing>400 && self.vx*self.facing<650 &&
        foe.y-self.y>=70 && foe.y-self.y<=108 && Math.abs(self.z-foe.z)<20 &&
        (foe.x-self.x)*self.facing>50 && (foe.x-self.x)*self.facing<160 &&
        self.lastTouchLineId!==foe.lineId && openScreenTarget(foe)) {
      const floor=map?.lines?.find(l=>l.lineId===foe.lineId);
      if(normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          Math.abs((self.facing>0?floor.start:floor.end)[0]-foe.x)<180) {
        next=frame+120;
        route={name:'air',target:foe.id,start:frame};
        return [forward(self.facing),'X'];
      }
    }
    // Both blades can catch an approaching runner, but starting in the
    // middle of a crossing often lets a faster Z land first. Pick either
    // the second cut at long range or the first at close range.
    const lord=self.professionId==='LK', dir=self.facing;
    const gap=(foe.x-self.x)*dir, height=self.y-foe.y;
    const lead=foe.professionId==='RF' || lord && foe.professionId==='GM';
    if (lead && frame>=next && !previous.includes('X') && !self.hitStop && !self.worldStop &&
        !self.inputLock && !self.buffControls?.attackBlock && !self.buffControls?.inputBlock &&
        self.skillId==null && self.hp>0 && !foe.skillId && self.canNotAttackTime<=0 &&
        Math.abs(self.z-foe.z)<25 && prefersBlueOpener(self,seekRed) && openScreenTarget(foe)) {
      const incoming=foe.vx*dir;
      // A runner nearing a wall often turns for the dash jab. Use the
      // jump cut while there is room to carry the second blade over him.
      if (lord && self.state==='RSI_DASH' && self.grounded && Math.abs(self.vx)<150 &&
          foe.state==='RSI_WALK' && foe.grounded && incoming>600 && foe.facing===dir &&
          gap>=215 && gap<=270 && held.includes('Z') && !previous.includes('UP') &&
          !self.buffControls?.jumpBlock && !canPayForShadowStep(foe,0.4) &&
          runway(self,foe,map)>=80 && runway(self,foe,map)<=190 &&
          Math.abs((dir>0?map.bounds?.max:map.bounds?.min)?.[0]-foe.x)<=190) {
        next=frame+120;
        route={name:'air',target:foe.id,start:frame,takeoff:true,side:dir};
        return [forward(dir),'UP'];
      }
      if (lord && self.state==='RSI_DASH' && foe.state==='RSI_DASH' &&
          self.grounded && foe.grounded && held.includes('Z') && self.vx*dir>650 &&
          incoming< -650 && gap>=510 && gap<=610 && Math.abs(height)<15 &&
          crossesCrest(self,foe,map) && !canPayForShadowStep(foe)) {
        // The launcher needs a free handoff. Another X here would miss.
        next=frame+120;
        return ['X'];
      }
      if (self.state==='RSI_DASH_JUMP' && !self.downForce && !foe.downForce &&
          self.vx*dir>950 && self.lastTouchLineId!=null && self.lastTouchLineId===foe.lastTouchLineId &&
          held.every(k=>k===forward(dir) || k==='UP')) {
        const seconds=gap/(self.vx*dir-incoming);
        const parallel=Math.abs(self.vy-foe.vy);
        const crossing=foe.state==='RSI_DASH_JUMP' && incoming< -950 && (
          self.vy>1300 && self.vy<1900 && parallel<220 && Math.abs(height)<40 &&
            seconds>=.29 && seconds<=.35 ||
          self.vy>1050 && self.vy<1550 && parallel<450 && height<90 &&
            (height>=-15 || (lord && height>=-45 && height+(self.vy-foe.vy)*.1>=-12)) &&
            gap>=370 && gap<=440 ||
          lord && self.vy< -1200 && self.vy> -1650 && parallel<120 && Math.abs(height)<30 &&
            (gap>=835 && gap<=870 || gap>=700 && gap<=760 && self.vy< -1500 &&
              !canPayForShadowStep(foe,.5)));
        const intercept=incoming< -500 && (
          lord && foe.state==='RSI_DASH' && self.vy>1500 && self.vy<2150 &&
            height>85 && height<200 && gap>=330 && gap<=435 ||
          !lord && foe.state==='RSI_DASH_COMBO_Z' && self.vy>1950 && self.vy<2250 &&
            height>85 && height<145 && gap>=205 && gap<=270);
        if (crossing || intercept) {
          next=frame+120;
          route={name:'air',target:foe.id,start:frame};
          return [forward(dir),'X'];
        }
      }
    }
    if (frame<next || !self.grounded || !foe.grounded || !running.has(self.state) ||
        self.skillId!=null || foe.skillId!=null || self.hp<=0 || self.worldStop>0 || self.hitStop>0 ||
        self.inputLock>0 || self.canNotAttackTime>0 || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        !openScreenTarget(foe) || held.some(key=>key!==forward(self.facing) && key!=='Z' && key!=='UP')) return null;
    if (gap<325 || gap>900 || Math.abs(foe.vx)>80 || held.includes('UP') && gap<565) return null;
    const stationary=idle.has(foe.state) && foe.stateTime>=.25;
    const committed=/^RSI_COMBO_[XZ]/.test(foe.state) && foe.animationTime<.3;
    if (!stationary && !committed) return null;
    const room=runway(self,foe,map);
    if (room<0 || canPayForShadowStep(foe)) return null;
    // Beyond the ordinary 570-unit approach the projectile hits before
    // the lingering fire. Keep a complete Mana Break even at full health.
    if (lord && gap>570 && gap<=900 && !held.includes('Z') && self.mp>=self.manaBreak.minimumCharge) {
      const index=self.loadout.findIndex(slot=>slot?.skillId===mortalBlow);
      const info=index<0 ? null : skillAvailability?.(index);
      if (info?.available && info.mode==='cast' && info.mpCost<=100 &&
          self.mp-info.mpCost>=self.manaBreak.minimumCharge && !previous.includes(info.key)) {
        next=frame+120;
        return [info.key];
      }
    }
    if (self.state!=='RSI_DASH' || !(self.vx*self.facing>450) || previous.includes('X')) return null;
    // LK's close dash X launches above XX. Use the longer lane for
    // 66XXX and keep the armored Z push for the shorter approach.
    const blue=prefersBlueOpener(self,seekRed);
    let name;
    if (lord && gap>=565 && gap<=800 && room>=390 && blue && stationary && !held.includes('Z')) name='drive';
    else if (lord && gap<=465 && room>=530 && !previous.includes('Z')) name='push';
    else if (!lord && gap>=370 && gap<=545 && room>=270 && (blue || self.superArmor)) name='gale';
    if (!name) return null;
    next=frame+150;
    route={name,side:self.facing,target:foe.id,floor:self.lineId,start:frame};
    return [forward(self.facing),name==='push'?'Z':'X'];
  }
  return {keys,reset};
}
