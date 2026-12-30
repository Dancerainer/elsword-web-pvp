import {clearDropDeck,normalFloor} from './sparring-lane-navigation.mjs';

const flat=line=>line && normalFloor(line) &&
  Math.abs(line.start[1]-line.end[1])<=6 && Math.abs(line.start[2]-line.end[2])<=12;

// GM can arc back into an overhead X on the way up the step. Catch
// the ascent with 66X only when there is a clear shelf to follow onto.
function intercept(self,foe,map,previous,held) {
  if (self.state!=='RSI_DASH' || !self.grounded || self.lineId==null ||
      self.wayOfSword?.state!==0 || self.superArmor || self.hitStop || self.worldStop ||
      self.canNotJumpTime>0 || self.buffControls?.jumpBlock || self.canNotAttackTime>0 ||
      previous.includes('X') || held.some(k=>k!=='LEFT' && k!=='RIGHT') ||
      foe.state!=='RSI_JUMP_UP' || foe.grounded || foe.facing!==-self.facing ||
      foe.vy<640 || foe.vy>900 || foe.hitStop || foe.worldStop || !map?.lines) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=self.y-foe.y;
  if (gap<250 || gap>320 || rise<135 || rise>185 ||
      self.vx*dir<700 || foe.vx*dir> -420) return null;
  const line=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(line)) return null;
  const edge=(dir>0?line.end:line.start)[0],room=(edge-self.x)*dir;
  if (room<155 || room>220 || gap<room) return null;
  const shelf=clearDropDeck(map,line,dir,475,20);
  if (!flat(shelf) || shelf.lineId!==foe.lastTouchLineId ||
      self.y-shelf.start[1]<220 || self.y-shelf.start[1]>260) return null;
  return {target:foe.id,dir,shelf:shelf.lineId};
}

export function createLkVitalityEntry() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,frame,previous,held,events) {
    if (!plan && self.state!=='RSI_DASH') return null;
    if (self.professionId!=='LK' || foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.manaBreak?.pendingDown ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.superArmor || foe.invincible ||
        foe.forceInvincible>0 || foe.knockdown?.activated || Math.abs(self.z-foe.z)>20) return reset();
    if (!plan) {
      const start=intercept(self,foe,map,previous,held);
      if (!start) return null;
      plan={...start,start:frame,last:frame};
      return [start.dir>0?'RIGHT':'LEFT','X'];
    }
    const p=plan,key=p.dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*p.dir;
    if (frame!==p.last+1 || frame-p.start>95 || p.target!==foe.id ||
        self.facing!==p.dir || gap<0 || gap>400) return reset();
    p.last=frame;
    const hit=events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.origin?.kind==='character' && e.origin.state===self.state &&
      e.amount>0 && !e.guarded && !e.countered);
    if (self.state==='RSI_DASH_COMBO_X') {
      if (hit) p.launched=true;
      return null;
    }
    if (!p.launched || !foe.state.startsWith('RSI_DAMAGE_AIR_') ||
        (self.grounded && self.lineId!==p.shelf)) return reset();
    if (self.state==='RSI_JUMP_COMBO_X' && hit) p.spike=true;
    if (p.spike && self.grounded) {
      if (self.state==='RSI_COMBO_Z') return reset();
      // The buffered jab connects after seven gravity steps. Above
      // 200 the victim falls back into air-small and can roll on landing.
      const steps=7,fall=steps*(foe.vy-4000*(steps+1)/120)/60;
      if (foe.y-self.y+fall>200) return [];
      return previous.includes('Z')?[]:['Z'];
    }
    if (self.state==='RSI_JUMP_COMBO_X') return ['DOWN'];
    // A deeper collision can leave a dash buffered on the lower shelf.
    // Cancel its forward carry before it passes the falling target.
    const brake=p.dir>0?'LEFT':'RIGHT';
    if (self.state==='RSI_DASH') return [brake,'UP'];
    if (self.state==='RSI_DASH_JUMP') return [brake];
    if (self.state==='RSI_JUMP_UP') {
      if (foe.vy< -525 && foe.y-self.y<=310 && gap<=140) return ['DOWN','X'];
      return gap>65?[key]:[];
    }
    if (['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(self.state))
      return self.grounded && foe.vy<265 ? [key,'UP'] : [key];
    return reset();
  }
  return {keys,reset};
}
