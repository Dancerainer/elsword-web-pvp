import {lineType} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=(line,z)=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.abs(line.start[2]-z)<25 && Math.abs(line.end[2]-z)<25;
const direction=dir=>dir>0?'RIGHT':'LEFT';

// A corner hop is safe only once the knight has landed and started
// walking away. Require an overlapping deck with room to dash and turn.
function departure(self,foe,map,previous,held,armor) {
  if (!(armor>2) || self.state!=='RSI_WAIT' || !self.grounded || self.canNotJumpTime>0 ||
      previous.length || held.length || !foe.grounded || foe.lineId!==self.lineId ||
      foe.state!=='RSI_WALK' || Math.abs(foe.y-self.y)>20) return null;
  const dir=Math.sign(foe.x-self.x), gap=Math.abs(self.x-foe.x);
  if (gap<380 || gap>650 || foe.facing!==dir || dir*foe.vx<550) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const [rear,front]=dir>0?['start','end']:['end','start'];
  if (!flat(floor,self.z) || (dir>0?floor.beforeLine:floor.nextLine)!==-2 ||
      Math.abs(floor[rear][0]-self.x)>110 || surfaceBelow(map,self.x,self.y+400,self.z)!==floor) return null;
  const lip=floor[front][0],reach=(lip-self.x)*dir;
  const deck=surfaceBelow(map,lip,self.y+300,self.z);
  if (reach<600 || reach>900 || !flat(deck,self.z) || deck.start[1]-self.y<210 ||
      deck.start[1]-self.y>260 || (lip-deck[rear][0])*dir<160 || (deck[front][0]-lip)*dir<2000 ||
      surfaceBelow(map,lip+dir*290,self.y+330,self.z)!==deck) return null;
  return {map,dir,floor:floor.lineId,deck:deck.lineId,base:self.y,lip,end:deck[front][0],phase:'hop'};
}

function aboveSpring(self,foe,map) {
  const pad=map.lines.find(line=>line.lineId===foe.lastTouchLineId);
  if (!pad || ![4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(pad))) return false;
  const enabled=pad.nativeFields?.ENABLE??pad.ENABLE;
  return ![false,0,'FALSE'].includes(enabled?.symbol??enabled?.$symbol??enabled) &&
    Math.abs(pad.start[2]-self.z)<30 && Math.abs(pad.end[2]-self.z)<30 &&
    self.x>=Math.min(pad.start[0],pad.end[0])+80 && self.x<=Math.max(pad.start[0],pad.end[0])-80 &&
    surfaceBelow(map,self.x,self.y,self.z)==null;
}

// Landing a falling jab over a spring can put the knight on the upper
// deck while GM falls through. Prefer a standing jab on the rebound
// when the lower shelf reaches the pad and has room for a turn.
function sideShelf(self,foe,run) {
  const {map,dir,end,base}=run;
  const shelf=surfaceBelow(map,end,self.y,self.z);
  if (!flat(shelf,self.z) || Math.abs(shelf.start[1]-base)>10 ||
      surfaceBelow(map,end+dir*350,self.y,self.z)!==shelf) return false;
  const edge=(dir>0?shelf.start:shelf.end)[0],overlap=(end-edge)*dir;
  const spring=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!spring || overlap<165 || overlap>225 || (edge-foe.x)*dir<350 ||
      Math.abs((dir>0?spring.end:spring.start)[0]-edge)>15) return false;
  return {edge,line:shelf.lineId,pad:spring.lineId};
}

export function createGmWallReturn() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (self.professionId!=='GM' || foe.professionId!=='LK' || !map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.inputLock>0 || (self.hitStop>0 && run?.phase!=='pressure') || self.worldStop>0 || self.state.startsWith('RSI_DAMAGE_') ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || self.buffControls?.dashBlock ||
        self.buffControls?.inputBlock || foe.skillId!=null || foe.invincible || foe.forceInvincible>0 ||
        foe.mp>=foe.manaBreak?.minimumCharge || Math.abs(self.z-foe.z)>30) return reset();
    if (run && run.last!=null && tick!==run.last+1) return reset();
    if (run) run.last=tick;
    if (run?.phase==='pressure') {
      if (map!==run.map || tick>run.turn+145 || !self.grounded ||
          self.lineId!==run.shelf.line || foe.superArmor || (foe.grounded && self.lineId!==foe.lineId) ||
          !foe.state.startsWith('RSI_DAMAGE_') || Math.abs(foe.x-self.x)>260) return reset();
      return null;
    }
    const armor=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (run?.shelf) {
      const {dir,deck,shelf:{edge,line,pad}}=run;
      const key=direction(dir),ahead=(edge-self.x)*dir;
      const gap=(self.x-foe.x)*dir,height=self.y-foe.y;
      if (run.map!==map || tick-run.turn>75 || gap<45 || gap>630 ||
          (foe.lastTouchLineId!==pad && !['face','jab'].includes(run.phase)) ||
          (foe.grounded && foe.lineId!==pad) || (foe.superArmor && !(armor>0))) return reset();
      if (run.phase==='approach') {
        if (self.state!=='RSI_DASH' || !self.grounded || self.lineId!==deck) return reset();
        if (ahead>30) return [key];
        if (height<280 || foe.vy>-1100 || ahead<0 || self.canNotJumpTime>0 || foe.superArmor) return reset();
        run.phase='drop';
        return [key,'DOWN'];
      }
      if (run.phase==='drop') {
        if (!self.grounded) return self.state==='RSI_DASH_JUMP' && ahead> -350?[key]:reset();
        if (self.lineId!==line || self.state!=='RSI_DASH') return reset();
        if (ahead> -365) return [key];
        run.phase='face';
      }
      if (!self.grounded || self.lineId!==line || ahead> -190) return reset();
      if (run.phase==='face') {
        if (self.facing===dir || height>250) return [direction(-dir)];
        if (foe.state!=='RSI_JUMP_UP' || foe.vy<2450 || height<180 || gap>355 || gap<180 ||
            self.canNotAttackTime>0 || previous.includes('Z')) return reset();
        run.phase='jab';
        return ['Z'];
      }
      if (self.state!=='RSI_COMBO_Z') return reset();
      // Avoid spending the armor skill during an uncontested jab.
      if (foe.state==='RSI_JUMP_UP') return [];
      if (!foe.state.startsWith('RSI_DAMAGE_')) return reset();
      // Return the string to the normal controller while preserving
      // the command follow-up at the edge.
      run.phase='pressure';
      return null;
    }
    if (!(armor>0) || !foe.superArmor) return reset();
    if (!run) {
      run=departure(self,foe,map,previous,held,armor);
      if (!run) return null;
      run.start=run.last=tick;
    }
    const {dir,floor,deck,lip,start,base}=run;
    const gap=(foe.x-self.x)*dir,age=tick-start,key=direction(dir);
    if (run.map!==map || age>300 || (run.end-self.x)*dir<220 ||
        (foe.grounded && Math.abs(self.y-foe.y)<260 && (gap<430 && run.phase!=='hop' || foe.vx*dir< -100 && gap<730))) return reset();
    if (run.phase==='hop') {
      if (age>55 || gap<320) return reset();
      if (age<2 || self.state==='RSI_JUMP_READY') return ['UP'];
      if (!self.grounded) return self.y-base>145 || self.vy<0?['DOWN']:[];
      if (self.lineId!==floor || gap<620) return reset();
      run.phase='run';
    }
    if (run.phase==='run') {
      const ahead=(lip-self.x)*dir;
      if (!self.grounded || self.lineId!==floor || ahead<145 || gap<640) return reset();
      if (self.state==='RSI_DASH' && ahead<260 && !(self.canNotJumpTime>0)) {
        run.phase='climb';
        return [key,'UP'];
      }
      return self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
    }
    if (run.phase==='climb') {
      if (!self.grounded) return self.state==='RSI_DASH_JUMP'?[key]:reset();
      if (self.lineId!==deck) return reset();
      run.phase='cross';
    }
    const height=self.y-foe.y;
    if (run.phase==='cross') {
      const fallingAway=foe.state==='RSI_JUMP_DOWN' && !foe.grounded && foe.lineId===deck &&
        foe.lastTouchLineId!==deck && foe.vy< -650 && height>135 && height-foe.vy/15>235;
      if (!self.grounded || self.lineId!==deck ||
          (height<200 && gap<445 && armor>.45 && !fallingAway)) return reset();
      // The armored jump passed underneath. If there is no safe landing,
      // turn before the apex for a falling jab as Iron Body expires.
      if (armor<=.11 && self.state==='RSI_DASH' && gap< -105 && gap> -205 &&
          height>40 && height<110 && foe.state==='RSI_DASH_JUMP' && foe.vx*dir>900 &&
          foe.vy>300 && aboveSpring(self,foe,map)) {
        run.turn=tick;
        run.shelf=sideShelf(self,foe,run);
        if (run.shelf) {run.phase='approach';return [key];}
        run.phase='turn';
      } else return self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
    }
    if (tick-run.turn>5 || gap> -20 || gap< -230 || Math.abs(height)>125 ||
        foe.state!=='RSI_DASH_JUMP' || foe.vx*dir<500 || !aboveSpring(self,foe,map)) return reset();
    const back=direction(-dir);
    if (self.grounded && self.lineId===deck) {
      if (self.facing===dir) return [back];
      if (self.state!=='RSI_WALK' || previous.includes('DOWN') || self.canNotJumpTime>0) return reset();
      return [back,'DOWN'];
    }
    reset();
    return self.state==='RSI_JUMP_DOWN' && self.facing===-dir && !previous.includes('Z') &&
      armor<3/60 && Math.abs(height)<60 && gap>=-150 && self.canNotAttackTime<=0?['Z']:null;
  }
  return {reset,keys,pressingShelf:()=>run?.phase==='pressure'};
}
