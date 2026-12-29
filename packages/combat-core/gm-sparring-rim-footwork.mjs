import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const idle=actor=>actor.grounded && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(actor.state) && Math.abs(actor.vx)<10;
const remaining=b=>b?.finalizers?.find(t=>t.kind==='time')?.remaining??0;

// A dash at a short rim runs out of floor. A vertical feint from a
// clear landing strip keeps the punish distance as Iron Body runs out.
export function createGmRimFootwork() {
  let watch;
  function reset(){watch=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (self.professionId!=='GM'||foe.professionId!=='LK'||!map?.lines||
        !self.superArmor||!foe.superArmor||self.hp<=0||foe.hp<=0||
        self.skillId!=null||foe.skillId!=null||self.hitStop>0||self.worldStop>0||
        self.inputLock>0||self.buffControls?.inputBlock||self.buffControls?.dashBlock||
        self.manaBreak?.active||self.manaBreak?.pendingDown||self.invincible||self.forceInvincible>0||
        held.length||!idle(foe)||Math.abs(self.z-foe.z)>25) return reset();
    const sign=Math.sign(self.x-foe.x);
    const iron=remaining(foe.buffs?.find(b=>b.templateId===18));
    if (!idle(self)||self.canNotJumpTime>0||previous.length||!sign||foe.facing!==-sign||
        self.facing!==sign||iron<1.1||iron>2) return reset();
    // Both must be looking away. On the same level keep the short
    // dash Z available. On a high deck allow space to dive back in.
    const gap=Math.abs(self.x-foe.x),rise=self.y-foe.y;
    if (self.lineId===foe.lineId ? gap<265||gap>385||Math.abs(rise)>10 :
        gap<520||gap>820||rise<200||rise>270) return reset();
    // Require a sustained pause. Leave the longer escape routes to
    // the usual pursuit controller when the knight starts moving.
    if (!watch||watch.last!==frame-1||map!==watch.map||self.lineId!==watch.line||
        Math.abs(foe.x-watch.x)>5||foe.lineId!==watch.other) {
      watch={map,line:self.lineId,other:foe.lineId,x:foe.x,start:frame};
    }
    watch.last=frame;
    if (frame-watch.start<14) return null;
    reset();
    // Check the full jump above the takeoff point and both sides.
    // An overlapping shelf would change the landing and its timing.
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor)||Math.abs(floor.end[1]-floor.start[1])>8||
        Math.abs(floor.start[2]-floor.end[2])>25||
        (floor[sign>0?'end':'start'][0]-self.x)*sign>145||
        ![-25,0,25].every(dx=>surfaceBelow(map,self.x+dx,self.y+420,self.z,25)===floor)) return null;
    // Keep both armor windows intact through landing recovery.
    if (!self.buffs?.some(b=>remaining(b)>=1.1&&b.behaviors?.some(v=>v.kind==='superArmor'))) return null;
    return ['UP'];
  }
  return {keys,reset};
}
