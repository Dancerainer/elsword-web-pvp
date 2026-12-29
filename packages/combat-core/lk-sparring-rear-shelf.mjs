import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isStandupRolling} from './standup-policy.mjs';
import {createLkBendFeint} from './lk-sparring-bend.mjs';

const edge=(line,sign)=>(sign>0?line.end:line.start)[0];
const level=(line,z)=>normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.end[1]-line.start[1])<=8 && Math.abs(line.start[2]-z)<=30 &&
  Math.abs(line.end[2]-z)<=30;

// A walking jump can reach an overlapping shelf behind LK even when a
// retreating dash would run off the lower floor. Save room to brake.
function landing(self,map,away) {
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!level(floor,self.z)) return null;
  const rear=edge(floor,away), room=(rear-self.x)*away;
  if (room<0 || room>145) return null;
  for (const shelf of map.lines) {
    if (!level(shelf,self.z)) continue;
    const rise=shelf.start[1]-self.y;
    if (rise<190 || rise>275 || (rear-edge(shelf,-away))*away<20 ||
        (edge(shelf,away)-rear)*away<250) continue;
    const center=(shelf.start[0]+shelf.end[0])/2;
    const travel=(center-self.x)*away;
    if (travel<120 || travel>320 || (edge(shelf,away)-center)*away<150) continue;
    if (surfaceBelow(map,center,self.y+360,self.z,35)===shelf &&
        surfaceBelow(map,center+100*away,self.y+360,self.z,35)===shelf) return center;
  }
  return null;
}

export function createLkRearShelf() {
  let hop, crossedAt=-Infinity;
  const bend=createLkBendFeint();
  function cancel() { hop=null; return null; }
  function reset() { crossedAt=-Infinity; cancel(); bend.reset(); }
  // The exchange includes the descent, Impact Smash and its hit stops.
  // Keep the reserve through the following airborne challenge.
  function armorReserve(self,frame) {
    return frame-crossedAt<4*60 && self.hp>self.hpMax*.32 ? self.manaBreak.minimumCharge+100 : 0;
  }
  function keys(self,foe,map,frame,previous,advantage) {
    const turn=bend.keys(self,foe,map,frame,previous,advantage);
    if(turn!=null){ cancel(); return turn; }
    const away=Math.sign(self.x-foe.x);
    if (!advantage?.paid || !advantage.protected || advantage.groundFire ||
        !away || Math.abs(self.z-foe.z)>35 || self.skillId!=null || foe.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce) return cancel();
    if (hop?.cross) {
      const age=frame-hop.start;
      if (hop.last+1!==frame || age>42) return cancel();
      hop.last=frame;
      if (age<=3) {
        if (!self.grounded || self.lineId!==hop.floor || self.facing!==hop.away || self.canNotJumpTime>0)
          return cancel();
        if (age===1 && self.state==='RSI_WALK') return [];
        if (age===2 && self.state==='RSI_WAIT') return [hop.key];
        if (age===3 && self.state==='RSI_DASH' && !previous.includes('UP')) return [hop.key,'UP'];
        return cancel();
      }
      if (!self.grounded && self.state==='RSI_DASH_JUMP' && self.vx*hop.away>0) {
        if (age===4) crossedAt=frame;
        return [hop.key];
      }
      return cancel();
    }
    // RF has rolled underneath the outside shelf. Cross above him only
    // while the roll is committed and the next deck has room to land.
    if (!hop && self.grounded && self.state==='RSI_WAIT' && self.facing===away && !previous.length &&
        !(self.canNotJumpTime>0) && !self.superArmor && foe.professionId==='RF' && foe.invincible &&
        foe.grounded && isStandupRolling(foe) && (foe.state.endsWith('_FRONT')?foe.facing:-foe.facing)===away &&
        self.y-foe.y>=190 && self.y-foe.y<=275 && Math.abs(self.x-foe.x)<=300 && foe.animationTime>=.45) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const target=self.x-away*520;
      const top=level(floor,self.z) && surfaceBelow(map,target,self.y+350,self.z,35);
      if (top && (edge(floor,away)-self.x)*away<=210 && level(top,self.z) &&
          top.start[1]-self.y>=220 && top.start[1]-self.y<=260 &&
          top.start[0]+95<=target && target<=top.end[0]-95) {
        hop={start:frame,last:frame,floor:self.lineId,away:-away,key:away>0?'LEFT':'RIGHT',cross:true};
        return [hop.key];
      }
    }
    if (!hop) {
      if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
          !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.canNotJumpTime>0 ||
          previous.length || Math.abs(self.x-foe.x)>620 || Math.abs(self.y-foe.y)>35 ||
          !/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state) || foe.animationTime<.55) return null;
      // Against a funded return, only give up the lower lane with armor
      // and a health lead. Otherwise keep the ordinary wakeup pressure.
      if (!(foe.mp<foe.manaBreak?.minimumCharge) &&
          !(self.superArmor && self.hp/self.hpMax>foe.hp/foe.hpMax)) return null;
      const center=landing(self,map,away);
      if (center==null) return null;
      hop={start:frame,last:frame,floor:self.lineId,away,center,key:away>0?'RIGHT':'LEFT'};
      return [hop.key];
    }
    if (hop.last+1!==frame || frame-hop.start>50 || hop.away!==away) return cancel();
    hop.last=frame;
    if (self.grounded) {
      // On the turn, a simultaneous direction and Up can be read as a walk.
      if (frame!==hop.start+1 || self.lineId!==hop.floor || self.facing!==away ||
          self.state!=='RSI_WALK' || self.canNotJumpTime>0 || previous.includes('UP') ||
          !previous.includes(hop.key)) return cancel();
      return [hop.key,'UP'];
    }
    if (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN') return cancel();
    return (hop.center-self.x)*away>10 ? [hop.key] : [];
  }
  return {keys,reset,armorReserve};
}
