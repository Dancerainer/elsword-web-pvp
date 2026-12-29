import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const waiting=state=>state==='RSI_WAIT' || state==='ESSI_SWORD_WAIT';
const edge=(floor,side)=>(side>0?floor.end:floor.start)[0];
const aligned=(line,z)=>normalFloor(line) && line.start[0]<line.end[0] &&
  Math.abs(line.start[2]-z)<=30 && Math.abs(line.end[2]-z)<=30;

// Leave the first response to the existing retreat and pursuit routes.
// This feint starts only after LK has stopped with RF against the far lip.
function chooseRoute(self,foe,map,away) {
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  if (!aligned(floor,self.z) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      joinedFloor(map,floor,-away)) return null;
  const pinned=(foe.x-edge(floor,-away))*away;
  const space=(edge(floor,away)-self.x)*away;
  if (pinned<0 || pinned>40 || space<0) return null;
  // A second Down press here drops LK below the fight. Keep both feet
  // on the deck and turn back before Raven can use Shadow Step.
  if (space>=350) return 'walk';
  // With no flat runway, rise over the connected incline and reverse
  // in the air. Check the outer arc and the return lane for other decks.
  const ramp=joinedFloor(map,floor,away);
  if (self.canNotJumpTime>0 || space>135 || !aligned(ramp,self.z)) return null;
  const rise=(ramp.end[1]-ramp.start[1])*away;
  if (rise<=8 || rise>(ramp.end[0]-ramp.start[0])*.4 || (edge(ramp,away)-self.x)*away<315) return null;
  const support=offset=>surfaceBelow(map,self.x+offset*away,self.y+370,self.z,35);
  return support(220)===ramp && support(-90)===floor ? 'jump' : null;
}

// A corner overlap has no reliable horizontal separation. Use the same
// depth lane above the wall and leave braking room before its open edge.
function overheadExit(self,foe,map,previous) {
  if (!self.grounded || !waiting(self.state) || previous.length || self.canNotJumpTime>0 ||
      self.lineId==null || self.lineId!==foe.lineId || foe.animationTime<.7 ||
      Math.abs(self.x-foe.x)>15 || Math.abs(self.y-foe.y)>20 || self.facing!==foe.facing) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId), sign=-self.facing;
  if (!aligned(floor,self.z) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      joinedFloor(map,floor,-sign) || (self.x-edge(floor,-sign))*sign>20 ||
      (edge(floor,sign)-self.x)*sign<450) return null;
  const above=d=>surfaceBelow(map,self.x+d*sign,self.y+365,self.z,35);
  const shelf=above(0);
  if (!aligned(shelf,self.z) || Math.abs(shelf.end[1]-shelf.start[1])>8 ||
      shelf.start[1]-self.y<210 || shelf.start[1]-self.y>270 ||
      above(180)!==shelf || above(395)!==shelf) return null;
  return {x:self.x,sign,key:sign>0?'RIGHT':'LEFT'};
}

export function createLkPinnedRaven() {
  let idle,move;
  function reset() { idle=move=null; return null; }
  function keys(self,foe,map,frame,previous,advantage) {
    if (foe.professionId!=='RF' || !advantage?.paid || !advantage.protected || advantage.groundFire ||
        !map?.lines || !self.superArmor || !foe.grounded || !foe.invincible || foe.superArmor ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null || foe.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || Math.abs(self.z-foe.z)>35) return reset();
    if (move?.route==='overhead') {
      if (move.last+1!==frame || frame-move.start>55 || self.grounded ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      move.last=frame;
      return (self.x-move.x)*move.sign<295 ? [move.key] : [];
    }
    if (foe.state==='RSI_DAMAGE_DOWN_BACK') {
      reset();
      const exit=overheadExit(self,foe,map,previous);
      if (!exit) return null;
      move={...exit,route:'overhead',start:frame,last:frame};
      return ['UP'];
    }
    if (!['RSI_DAMAGE_DOWN_FRONT','RSI_DAMAGE_STANDUP_FRONT'].includes(foe.state)) return reset();
    const side=Math.sign(self.x-foe.x);
    if (!move) {
      const gap=Math.abs(self.x-foe.x);
      if (!self.grounded || !waiting(self.state) || Math.abs(self.vx)>1 || previous.some(k=>k!=='DOWN') ||
          self.lineId==null || self.lineId!==foe.lineId || self.facing!==side || foe.facing!==side ||
          gap<210 || gap>495 || foe.state!=='RSI_DAMAGE_DOWN_FRONT') return reset();
      if (!idle || idle.last+1!==frame || idle.floor!==self.lineId)
        idle={start:frame,last:frame,floor:self.lineId};
      idle.last=frame;
      if (frame-idle.start<8 || foe.animationTime<.8) return null;
      const route=chooseRoute(self,foe,map,side);
      if (!route) return null;
      move={route,floor:self.lineId,x:self.x,side,last:frame,start:frame,
        out:side>0?'RIGHT':'LEFT',back:side>0?'LEFT':'RIGHT'};
      return route==='jump'?['UP']:[move.out];
    }
    if (move.last+1!==frame || frame-move.start>65 || move.side!==side || move.floor!==foe.lineId) return reset();
    move.last=frame;
    const travel=(self.x-move.x)*side;
    if (move.route==='jump') {
      if (self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
      if (self.vy>0) return travel<125 ? [move.out] : [];
      return travel>40 ? [move.back] : [];
    }
    if (!self.grounded || self.lineId!==move.floor || !waiting(self.state) && self.state!=='RSI_WALK')
      return reset();
    if (!move.turn) {
      if (travel<220) return [move.out];
      move.turn=true;
      return [];
    }
    return travel>5 ? [move.back] : reset();
  }
  return {keys,reset};
}
