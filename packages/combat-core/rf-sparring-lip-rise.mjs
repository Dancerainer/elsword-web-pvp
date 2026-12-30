import {normalFloor} from './sparring-lane-navigation.mjs';

const flat=line=>line && normalFloor(line) && Math.abs(line.end[1]-line.start[1])<5 &&
  Math.abs(line.end[2]-line.start[2])<20;
const spans=(line,x)=>line.start[0]+25<=x && x<=line.end[0]-25;

// A turn and jump on the same tick can walk Raven off a short lip.
// Use the floor above as the landing only if it spans both fighters.
function landing(self,foe,map,dir) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor)) return null;
  const edge=floor[dir>0?'end':'start'][0],room=(edge-self.x)*dir;
  if (room<11 || room>52 || (foe.x-edge)*dir<15) return null;
  return map.lines.find(l=>flat(l) && l.start[1]-self.y>=235 && l.start[1]-self.y<=245 &&
    Math.abs(l.start[2]-self.z)<20 && spans(l,self.x) && spans(l,foe.x));
}

export function createRfLipRise() {
  let plan;
  function reset() {plan=null;return null;}
  function keys(self,foe,map,tick,previous,awaiting) {
    if (self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.inputLock || self.worldStop || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.manaBreak?.pendingDown ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
        Math.abs(self.z-foe.z)>20 || !map?.lines) return reset();
    if (plan && (plan.map!==map || plan.last+1!==tick || plan.target!==foe.id ||
        tick-plan.start>34)) return reset();
    if (plan) plan.last=tick;
    if (plan?.slash && self.grounded) {
      const gap=(foe.x-self.x)*plan.dir;
      const confirmed=self.lineId===plan.deck && self.state==='RSI_JUMP_LANDING' &&
        self.facing===plan.dir && gap>0 && gap<=145 && foe.state==='RSI_DAMAGE_AIR_SMALL' &&
        !self.canNotAttackTime && !previous.includes('Z');
      reset();
      return confirmed?['Z']:null;
    }
    if (!awaiting || !(self.awakening?.remaining>0) || !(foe.worldStop>0) ||
        foe.sourceStopQueues?.world?.at(-1)?.sourceId!==self.id || foe.hitStop ||
        self.hitStop || foe.state!=='RSI_DASH_JUMP' || foe.grounded) return reset();
    if (!plan) {
      const dir=-self.facing,gap=(foe.x-self.x)*dir,height=foe.y-self.y;
      if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
          self.buffControls?.jumpBlock || self.canNotJumpTime>0 || previous.includes('UP') ||
          foe.worldStop<.48 || foe.facing!==dir || foe.vx*dir<550 || foe.vy>=0 ||
          gap<48 || gap>115 || height<145 || height>175) return null;
      const deck=landing(self,foe,map,dir);
      if (!deck) return null;
      plan={start:tick,last:tick,target:foe.id,map,dir,deck:deck.lineId,level:deck.start[1]};
      return ['UP'];
    }
    if (plan.slash) return self.state==='RSI_JUMP_COMBO_Z'?['DOWN']:reset();
    if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || tick-plan.start>10) return reset();
    const toward=plan.dir>0?'RIGHT':'LEFT';
    // Turn after takeoff. Start the fast fall just above the target,
    // close enough to the shelf to land before the freeze runs out.
    if (self.y<Math.max(foe.y+14,plan.level-80)) return [toward];
    if (self.facing!==plan.dir || self.canNotAttackTime>0 || previous.includes('Z')) return reset();
    plan.slash=true;
    return [toward,'DOWN','Z'];
  }
  return {keys,reset};
}
