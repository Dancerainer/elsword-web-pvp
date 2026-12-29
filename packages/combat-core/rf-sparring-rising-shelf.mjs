import {sourceScaledSpeed} from './speed-attributes.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {hasEndurance} from './rf-sparring-endurance-route.mjs';

// Keep moving until the rising target can be struck over the shelf.
// Re-evaluate on every sample, including a turn or dash toward RF.
export function createRisingShelfCatch(combatProfile) {
  let read, shelfJab, jab, chase, drop, spacing;
  function reset() { read=shelfJab=jab=chase=drop=spacing=null; }
  function jabLanded(self,foe,tick,lastIncoming) {
    return (jab?.id===foe.id && lastIncoming<jab.tick && tick-jab.tick<=10 && self.lineId===jab.line) ||
      (drop?.id===foe.id && lastIncoming<drop.tick && tick-drop.tick<=34 && self.lineId===drop.line &&
        foe.grounded && foe.lineId===drop.line);
  }
  function rearCatch(self,foe,tick,lastIncoming) {
    return chase?.id===foe.id && lastIncoming<chase.tick && tick-chase.tick<=40 &&
      self.lastTouchLineId===chase.line;
  }
  function intercept(self,opponent,map,tick,keys,previous,lastOutgoing,lastIncoming) {
    if (opponent.professionId!=='GM' || !map?.lines || self.hp<=0 || opponent.hp<=0) {
      reset();
      return null;
    }
    const stop=opponent.sourceStopQueues?.world?.at(-1);
    const dir=self.facing,reach=(opponent.x-self.x)*dir,forward=dir>0?'RIGHT':'LEFT';
    const rising=opponent.state==='RSI_JUMP_UP';
    const below=self.y-opponent.y;
    const exposed=!opponent.invincible && !opponent.superArmor && !hasEndurance(opponent) &&
      opponent.wayOfSword?.state!==-2 && !(opponent.forceInvincible>0);
    const pursuing=read?.tick===tick-1 && read.id===opponent.id && read.line===self.lineId && read.dir===dir;
    read=null;
    if (keys.includes('AWAKEN') && self.state==='RSI_WALK' && self.grounded && self.lineId!=null &&
        self.vx*dir>400 && self.mp<self.manaBreak.minimumCharge && !opponent.grounded &&
        exposed && Math.abs(self.z-opponent.z)<25 && below>0 && below<125 &&
        (rising && dir===-opponent.facing && Math.abs(opponent.vx)<60 &&
          opponent.vy>850 && opponent.vy<1375 && reach>345 && reach<435 ||
         pursuing && (rising || opponent.state==='RSI_DASH_JUMP') && below>20 &&
          opponent.vy>250 && reach>160 && reach<445) &&
        surfaceBelow(map,opponent.x,self.y+15,self.z,25)?.lineId===self.lineId &&
        surfaceBelow(map,opponent.x+35*dir,self.y+15,self.z,25)?.lineId===self.lineId) {
      read={tick,id:opponent.id,line:self.lineId,dir};
      return [forward];
    }

    // A rising Z can freeze too far below the lip. A hit there leaves
    // GM airborne and able to land on the lower floor before ZZX.
    const risingBlade=opponent.state==='RSI_JUMP_COMBO_Z' && opponent.facing===-dir &&
      Math.abs(opponent.vx)<60 && opponent.vy>0;
    if (risingBlade && keys.includes('AWAKEN') && exposed && !opponent.grounded &&
        self.state==='RSI_WALK' && self.grounded && self.vx*dir>400 && self.lineId!=null &&
        self.mp<self.manaBreak.minimumCharge && Math.abs(self.z-opponent.z)<25 &&
        reach>=315 && reach<435 && below>65 && below<125 && opponent.vy>750 &&
        surfaceBelow(map,opponent.x,self.y+12,self.z,25)?.lineId===self.lineId)
      return [forward];

    // An X below the ledge or a Z drifting past its edge can land
    // during Weapon Crash. Walk into position for a lower-deck pickup.
    if (keys.includes('AWAKEN') && exposed && !opponent.grounded &&
        self.state==='RSI_WALK' && self.grounded && self.vx*dir>400 && self.lineId!=null &&
        self.mp<self.manaBreak.minimumCharge && Math.abs(self.z-opponent.z)<25 &&
        reach>=150 && reach<435 && Math.abs(opponent.vx)<600 &&
        surfaceBelow(map,self.x+90*dir,self.y+12,self.z,25)?.lineId===self.lineId) {
      const cut=opponent.state==='RSI_JUMP_COMBO_X' && below>40 && below<265 &&
        opponent.vy<1280 && reach>=205;
      const outside=opponent.state==='RSI_JUMP_COMBO_Z' && opponent.facing===dir &&
        opponent.vx*dir>=0 && below>=-120 && below<265 &&
        surfaceBelow(map,opponent.x+10*dir,self.y+12,self.z,25)?.lineId!==self.lineId;
      if (cut || outside) {
        const lower=surfaceBelow(map,opponent.x,self.y-30,self.z,25);
        if (normalFloor(lower) && self.y-lower.start[1]>=210 && self.y-lower.start[1]<=295 &&
            Math.abs(lower.start[1]-lower.end[1])<8) return [forward];
      }
    }

    if (rising && exposed && !opponent.grounded && self.grounded && self.lineId!=null &&
        stop?.sourceId===self.id && opponent.worldStop>0 && self.awakening?.remaining>0 &&
        below>=-115 && below<=0 && reach>175 && reach<425 && Math.abs(self.z-opponent.z)<25 &&
        surfaceBelow(map,opponent.x,self.y+12,self.z,25)?.lineId===self.lineId)
      chase={id:opponent.id,line:self.lineId,tick};

    if (drop && tick-drop.tick<=28 && drop.id===opponent.id && drop.line===opponent.lineId &&
        self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId===drop.line &&
        opponent.grounded && opponent.state==='RSI_DAMAGE_SMALL_FRONT' && exposed &&
        reach>35 && reach<130 && Math.abs(below)<25 && Math.abs(self.z-opponent.z)<25 &&
        lastOutgoing>drop.tick && lastIncoming<drop.tick && !opponent.manaBreak?.pendingDown &&
        !opponent.knockdown?.activated && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.canNotAttackTime && !self.buffControls?.attackBlock && !previous.includes('Z'))
      return ['Z'];

    // A dash from the lip carries the swing above a grounded target.
    // Keep the first forward input held until we can drop through the
    // shelf, then use jump Z once the fighter has actually left it.
    if (exposed && opponent.state==='RSI_WAIT' && opponent.grounded && opponent.lineId!=null &&
        stop?.sourceId===self.id && opponent.worldStop>15/60 && self.awakening?.remaining>0 &&
        self.mp<self.manaBreak.minimumCharge && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.canNotAttackTime && !self.buffControls?.attackBlock && Math.abs(self.z-opponent.z)<25 &&
        below>=180 && below<=270 && reach>=95 && reach<=205) {
      if (drop?.tick===tick-1 && drop.id===opponent.id && drop.line===opponent.lineId &&
          !self.grounded && self.state==='RSI_JUMP_DOWN' && previous.includes('DOWN') &&
          !previous.includes('Z')) return ['DOWN',forward,'Z'];
      const lower=surfaceBelow(map,self.x,opponent.y+15,self.z,25);
      const upper=surfaceBelow(map,self.x,opponent.y+275,self.z,25);
      if (normalFloor(lower) && lower.lineId===opponent.lineId && normalFloor(upper) &&
          upper.lineId!==lower.lineId && Math.abs(upper.start[1]-upper.end[1])<8 &&
          ((dir>0?upper.end[0]:upper.start[0])-opponent.x)*dir<0 &&
          surfaceBelow(map,opponent.x+100*dir,opponent.y+15,self.z,25)===lower) {
        if (self.grounded && self.lineId===upper.lineId && self.state==='RSI_WALK' &&
            previous.includes(forward) && !self.canNotJumpTime && !self.buffControls?.jumpBlock) {
          if (reach>171 || self.vx*dir<400) return [forward];
          drop={tick,id:opponent.id,line:opponent.lineId};
          return ['DOWN',forward];
        }
      }
    }

    // The landing is frozen and first Z is already on its way.
    if (self.state==='RSI_COMBO_Z' && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && exposed &&
        opponent.state==='RSI_DASH_JUMP_LANDING' && self.awakening?.remaining>0 &&
        stop?.sourceId===self.id && opponent.worldStop>.2 &&
        reach>70 && reach<205 && Math.abs(below)<15 && Math.abs(self.z-opponent.z)<20 &&
        self.mp<self.manaBreak.minimumCharge) {
      jab={tick,id:opponent.id,line:self.lineId};
      return [];
    }

    // At less than normal body separation the first ground Z can slide
    // through the landing. Step back while the fall still leaves time
    // to turn and keep the second Z on the same side.
    const adjusting=spacing && spacing.tick===tick-1 && spacing.id===opponent.id &&
      spacing.line===self.lineId && spacing.dir===Math.sign(opponent.x-self.x);
    spacing=null;
    if ((adjusting || reach>40 && reach<70 && below< -475) &&
        self.grounded && self.lineId!=null && exposed && self.awakening?.remaining>0 &&
        !opponent.grounded && opponent.state==='RSI_DAMAGE_AIR_FALL' &&
        opponent.lastTouchLineId===self.lineId && !opponent.knockdown?.activated &&
        !opponent.manaBreak?.pendingDown && opponent.vy< -850 && !self.canNotAttackTime &&
        tick-lastOutgoing<64 && lastOutgoing>lastIncoming && !self.hitStop && !self.worldStop &&
        !self.inputLock && !self.buffControls?.attackBlock && Math.abs(self.z-opponent.z)<20 &&
        (self.state==='RSI_WAIT'||self.state==='RSI_WALK') &&
        Math.abs(reach)<145 && Math.abs(reach)>40 && below< -240 && below> -550) {
      const sign=Math.sign(opponent.x-self.x);
      if (surfaceBelow(map,self.x-130*sign,self.y+12,self.z,25)?.lineId===self.lineId &&
          surfaceBelow(map,opponent.x,self.y+12,self.z,25)?.lineId===self.lineId) {
        spacing={tick,id:opponent.id,line:self.lineId,dir:sign};
        if (below< -345 && Math.abs(reach)<125) return [sign>0?'LEFT':'RIGHT'];
        if (dir!==sign) return [sign>0?'RIGHT':'LEFT'];
        if (below>= -310 && !previous.includes('Z')) return ['Z'];
        return [];
      }
    }

    // Against a low jump, allow the walk plus six ticks for a jab.
    // Only the opponent's remaining stop from this fighter buys time.
    const closing=(rising || opponent.state==='RSI_DASH_JUMP') && opponent.vx*dir < -300;
    const lowJump=(rising || closing) && below>=(closing?-85:-50) && below<=0;
    const lowBlade=risingBlade && Math.abs(below)<=25;
    if ((lowJump || lowBlade) && exposed && !opponent.grounded && opponent.vy>0 &&
        self.grounded && self.lineId!=null && self.awakening?.remaining>0 &&
        self.mp<self.manaBreak.minimumCharge && !self.hitStop && !self.worldStop &&
        !self.inputLock && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        (self.state==='RSI_WALK' || self.state==='RSI_WAIT') && stop?.sourceId===self.id &&
        opponent.worldStop>5/60 && !previous.includes('Z') && Math.abs(self.z-opponent.z)<25) {
      // A low, incoming dash jump looks stationary during stop. Start
      // walking from rest, then recheck with the actual stride.
      const starting=closing && self.vx===0;
      let stride=self.vx*dir/60;
      if (starting) {
        const p=combatProfile?.(self)?.physics;
        if (![p?.WALK_SPEED,p?.RELOAD_ACCEL,self.stats?.moveSpeedMultiplier].every(Number.isFinite)) return null;
        stride=(sourceScaledSpeed(p.WALK_SPEED,self.stats.moveSpeedMultiplier)-p.RELOAD_ACCEL/60)/60;
      }
      const startup=starting?3:0;
      if (reach>80 && reach<=390 && stride>7 &&
          startup+Math.ceil(Math.max(0,reach-175)/stride)+6<=opponent.worldStop*60+.01 &&
          surfaceBelow(map,opponent.x,self.y+12,self.z,25)?.lineId===self.lineId) {
        if (reach>175) return [forward];
        jab={id:opponent.id,line:self.lineId,tick};
        return ['Z'];
      }
    }

    // Follow the launch to the overhead shelf. Rising in place keeps the
    // opponent in front and leaves room to restart the jab on landing.
    if (!shelfJab && self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
        self.awakening?.remaining>0 && !self.inputLock && !self.canNotJumpTime &&
        !self.buffControls?.jumpBlock && !self.hitStop && !self.worldStop && map?.lines &&
        opponent.professionId==='GM' && opponent.state==='RSI_DAMAGE_AIR_UP' &&
        !opponent.superArmor && !opponent.invincible && !hasEndurance(opponent) &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        opponent.vy>600 && opponent.y-self.y>250 && opponent.y-self.y<295 &&
        (opponent.x-self.x)*self.facing>115 && (opponent.x-self.x)*self.facing<155 &&
        Math.abs(self.z-opponent.z)<25 && tick-lastOutgoing<20 && lastOutgoing>lastIncoming) {
      const shelf=surfaceBelow(map,self.x,self.y+340,self.z,25);
      // The higher end of a ramp can exceed the reach of a vertical
      // jump. Use the local height, with surfaceBelow's 10 unit margin.
      const overhead=surfaceBelow(map,self.x,self.y+360,self.z,25);
      if (normalFloor(overhead) &&
          surfaceBelow(map,opponent.x,self.y+420,self.z,25)===overhead &&
          (overhead.end[1]-overhead.start[1])*dir>120 &&
          overhead[dir>0?'start':'end'][1]-self.y>=290 && overhead[dir>0?'start':'end'][1]-self.y<340)
        shelfJab={slope:true,start:tick,y:self.y,line:overhead.lineId,foe:opponent.id,map,dir:self.facing};
      else if (normalFloor(shelf) && Math.abs(shelf.start[1]-shelf.end[1])<10 &&
          shelf.start[1]-self.y>=295 && shelf.end[1]-self.y<=325 &&
          surfaceBelow(map,opponent.x,self.y+340,self.z,25)===shelf)
        shelfJab={start:tick,y:self.y,deck:shelf.start[1],line:shelf.lineId,foe:opponent.id,map,dir:self.facing};
    }
    if (shelfJab) {
      const p=shelfJab;
      if (tick-p.start>42 || map!==p.map || self.facing!==p.dir || opponent.id!==p.foe || self.inputLock || self.skillId!=null ||
          self.hitStop || self.worldStop || self.buffControls?.attackBlock || opponent.invincible || opponent.superArmor ||
          hasEndurance(opponent) || opponent.manaBreak?.pendingDown || opponent.knockdown?.activated ||
          !opponent.state.startsWith('RSI_DAMAGE_')) shelfJab=null;
      else if (self.grounded && self.lineId===p.line) {
        shelfJab=null;
        if (opponent.grounded && opponent.lineId===p.line) return ['Z'];
      } else if (self.state==='RSI_JUMP_COMBO_Z') {
        // Land sooner when Endurance may recharge before the second loop.
        // Do not press down until the blade connects above the new floor.
        const cooldown=opponent.cooldowns?.[28218];
        return !p.slope && cooldown>0 && cooldown<4 && self.y>=p.deck && lastOutgoing>p.start &&
          lastOutgoing>lastIncoming && tick>lastOutgoing?['DOWN']:[];
      }
      else if (self.y-p.y>=(p.slope?70:120)) return ['Z'];
      else return self.y-p.y<55?['UP']:[];
    }
    return null;
  }
  return {intercept,jabLanded,rearCatch,reset};
}
