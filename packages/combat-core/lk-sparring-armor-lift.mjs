import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const armorBreak='ESSI_A_ESK_ARMOR_BREAK',lift='RSI_DASH_COMBO_X',spike='RSI_JUMP_COMBO_X';

// Armor Break leaves a long stagger but does not clear the gauge.
// Allow room for both the slide and the jab after the rising X.
function landing(self,foe,map) {
  if (!self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>6 || !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(foe.state)) return null;
  const kd=foe.knockdown,after=kd?.now+Math.max(0,kd?.pending??0);
  const dir=self.facing,gap=(foe.x-self.x)*dir;
  if (!(kd?.max>0 && after>=kd.max*.85 && after<kd.max) || gap<55 || gap>105) return null;
  const base=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!base || !normalFloor(base) || Math.abs(base.start[1]-base.end[1])>6) return null;
  const at=(d,h)=>surfaceBelow(map,foe.x+dir*d,self.y+h,foe.z,18);
  const deck=at(300,280);
  if (!deck || !normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>6 ||
      Math.abs(deck.start[1]-self.y-240)>8 || Math.abs(deck.start[2]-deck.end[2])>18 ||
      at(120,280)!==base || at(150,25)!==base || at(265,280)!==deck ||
      at(490,280)!==deck || at(415,470)!==deck) return null;
  return {dir,base:base.lineId,upper:deck.lineId,y:self.y,target:foe.id,map};
}

export function createArmorLift() {
  let path;
  function reset() {path=null;return null;}
  function keys(self,foe,map,frame,previous,events) {
    if (!path && self.state!==armorBreak) return null;
    if (foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 || self.inputLock ||
        foe.skillId!=null || self.skillId!=null && self.state!==armorBreak ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        self.worldStop || foe.worldStop || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || !foe.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>18) return reset();
    const hit=state=>events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.amount>0 && !e.guarded && !e.countered && e.origin?.state===state);
    if (!path) {
      if (!hit(armorBreak)) return null;
      path=landing(self,foe,map);
      if (!path) return null;
      path.start=frame;
      path.last=frame-1;
    }
    const p=path,f=p.dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*p.dir;
    if (p.last+1!==frame || frame-p.start>95 || p.map!==map || foe.id!==p.target ||
        self.facing!==p.dir || gap<0 || gap>265) return reset();
    p.last=frame;
    if (hit(lift)) p.launched=true;
    if (hit(spike)) p.hit=true;
    const dash=previous.includes(f)?[]:[f];
    if (self.state===lift) return p.launched?dash:[];
    if (!p.launched) {
      if (!self.grounded || self.lineId!==p.base || !foe.grounded || foe.lineId!==p.base ||
          frame-p.start>30) return reset();
      return self.state==='RSI_DASH'?[f,'X']:dash;
    }
    if (self.grounded) {
      if (!p.air && self.lineId===p.base)
        return self.canNotJumpTime>0 || previous.includes('UP')?[f]:[f,'UP'];
      if (!p.hit || self.lineId!==p.upper || self.state==='RSI_COMBO_Z') return reset();
      return previous.includes('Z')?[]:[f,'Z'];
    }
    p.air=true;
    if (self.state===spike) return [f,'DOWN'];
    if (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_DASH_JUMP') return reset();
    return self.y-p.y<90 && self.vy>0 ? [f] : [f,'DOWN','X'];
  }
  return {keys,reset};
}
