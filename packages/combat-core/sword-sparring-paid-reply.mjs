import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const commands=new Set(['RSI_COMBO_Z','RSI_COMBO_X','RSI_DASH_COMBO_Z','RSI_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_Z']);

// A sword-ready wait can outlast the roll. Cover the first visible swing
// while keeping enough MP for the next Mana Break.
export function coverPaidCommand(self,foe,map,held,exchange,cast) {
  if (!exchange?.paid || exchange.groundFire ||
      !self.grounded || self.lineId==null || self.hp<=0 || foe.hp<=0 ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.skillId!=null ||
      self.invincible || self.forceInvincible>0 || self.superArmor || self.hitStop>0 ||
      self.inputLock>0 || self.worldStop>0 || self.canNotAttackTime>0 || self.buffControls?.inputBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
      foe.skillId!=null || foe.superArmor ||
      foe.worldStop>0 || foe.hitStop>0 || !commands.has(foe.state) || foe.animationTime>.1 ||
      Math.abs(foe.z-self.z)>30 || Math.abs(foe.y-self.y)>175 || !map?.lines) return null;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
  if (!dir || foe.facing!==-dir || (foe.grounded?foe.lineId:foe.lastTouchLineId)!==self.lineId) return null;
  const dash=foe.state.startsWith('RSI_DASH_');
  if (gap>(dash?410:foe.state==='RSI_COMBO_X'?320:270) || (!foe.grounded && foe.vy>950)) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || surfaceBelow(map,self.x,self.y+25,self.z)!==floor) return null;
  // Once protection ends, a jab closing from behind can catch LK before
  // the turn. Impact Smash turns and armors the strike in a single cast.
  if (!exchange.protected) {
    if (self.professionId!=='LK' || self.facing!==-dir || !foe.grounded ||
        foe.invincible || foe.forceInvincible>0 || !(foe.mp<foe.manaBreak?.minimumCharge) ||
        !['RSI_COMBO_Z','RSI_DASH_COMBO_Z'].includes(foe.state) || !(foe.vx*dir<0) ||
        gap<160 || gap>380 || Math.abs(foe.y-self.y)>60 ||
        (held.length && (held.length!==1 || held[0]!==cast(self,'ironBody')?.[0]))) return null;
    const impact=cast(self,'impact',self.manaBreak.minimumCharge,exchange.budget);
    return impact ? [dir>0?'RIGHT':'LEFT',...impact] : null;
  }
  if (held.length || !foe.invincible || !(foe.forceInvincible>0 && foe.forceInvincible<=.32)) return null;
  // Dodge and Slash moves GM forward. Leave space on the actual deck.
  if (self.professionId==='GM' && ((dir>0?floor.end[0]:floor.start[0])-self.x)*dir<370) return null;
  const skill=self.professionId==='LK'?'counter':'dodge';
  const guard=cast(self,skill,self.manaBreak.minimumCharge,Math.min(25,exchange.budget));
  if (!guard) return null;
  return [dir>0?'RIGHT':'LEFT',...guard];
}
