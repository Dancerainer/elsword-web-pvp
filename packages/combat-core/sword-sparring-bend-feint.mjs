import {retreatArc,protection} from './sparring-armor-standoff.mjs';

const waiting=s=>s==='RSI_WAIT'||s==='ESSI_SWORD_WAIT';
const key=dir=>dir>0?'RIGHT':'LEFT';

// On a curved lane, a short step along a connected ramp can create room
// even when the ordinary straight retreat has no safe endpoint.
export function createBendFeint() {
  let still=0,move=null,last,hop;
  function reset(){still=0;move=null;hop=null;return null;}
  function keys(self,foe,map,frame,held) {
    if (last+1!==frame) reset();
    last=frame;
    // Shorten the rise of a distant shelf feint. A real attack,
    // movement command or freeze immediately gives control back.
    if (hop && hop.map===map && frame-hop.start<26 && !self.grounded &&
        self.state==='RSI_JUMP_UP' && !held.length && self.skillId==null && foe.skillId==null &&
        !self.worldStop && !self.hitStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !foe.worldStop && !foe.hitStop) return ['DOWN'];
    if (!map?.lines || !self.grounded || self.lineId==null || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.worldStop || foe.worldStop ||
        self.hitStop || foe.hitStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown || self.invincible || foe.invincible ||
        self.forceInvincible>0 || foe.forceInvincible>0 || foe.state.startsWith('RSI_DAMAGE') ||
        !foe.superArmor || held.length) return reset();
    const gap=Math.hypot(foe.x-self.x,foe.z-self.z),height=Math.abs(self.y-foe.y);
    if (gap<190 && height<200) return reset();
    if (!move) {
      if (!waiting(self.state) || Math.abs(self.vx)>2) return reset();
      if (++still<14) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!floor) return reset();
      const width=floor.end[0]-floor.start[0];
      const short=width<150 && waiting(foe.state) && foe.grounded && self.y-foe.y>210;
      if (!short && Math.abs(floor.start[2]-floor.end[2])<.1*Math.abs(width)) return reset();
      const dir=foe.x>=self.x?1:-1;
      // The approach to a curved crest can climb 44% along the lane.
      // Accept this grade for a short step, leaving dash probes unchanged.
      const away=retreatArc(map,self,-dir,.45),toward=retreatArc(map,self,dir,.45);
      if (!away || !toward) return reset();
      const contest=self.superArmor && protection(self)>protection(foe)+.25;
      const forward=gap-(contest?355:560);
      let sign=-dir,reach=away.reach-70;
      // At the high end of a short shelf a forward tap can complete
      // a buffered dash. Feint vertically while the pursuer is below.
      if (reach<90 && (gap<500 || width<150) && self.y-foe.y>210 && !(self.canNotJumpTime>0) &&
          !self.buffControls?.jumpBlock) {
        reset();
        if (gap>=500) hop={map,start:frame};
        return ['UP'];
      }
      if (reach<90 || (contest && forward>250)) {
        sign=dir;
        reach=Math.min(toward.reach-70,Math.max(forward,height>210?gap-285:0));
      }
      if (reach<45) return reset();
      move={map,x:self.x,z:self.z,sign,distance:Math.min(reach,sign===dir?140:225)};
      still=0;
    }
    if (move.map!==map || !waiting(self.state) && self.state!=='RSI_WALK' ||
        Math.hypot(self.x-move.x,self.z-move.z)>=move.distance ||
        (foe.x-self.x)*move.sign>0 && gap<300 && height<195) return reset();
    return [key(move.sign)];
  }
  return {keys,reset};
}
