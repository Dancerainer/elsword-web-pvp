import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

// The low ceiling above a jab can also be the landing for an escape.
// Check both sides of the landing band while still on the lower deck.
export function guardShelf(map,self,sign,lane) {
  if (!lane || lane.reach<470 || lane.reach>=850 || lane.rise>=10) return null;
  const at=d=>surfaceBelow(map,self.x-sign*d,self.y+355,self.z,25);
  const roof=at(400);
  if (!normalFloor(roof) || roof.start[1]-self.y<220 || roof.start[1]-self.y>335 ||
      Math.abs(roof.start[1]-roof.end[1])>=8 || Math.abs(roof.start[2]-roof.end[2])>25 ||
      at(615)!==roof) return null;
  return roof;
}

// Keep the high ground after the jump. Turning straight back on landing
// can carry LK off the roof into an Endurance counter on the lower deck.
export function guardShelfInput(plan,self,foe,map,frame,previous) {
  const {shelf,sign}=plan;
  if (plan.leap==null || !shelf || !foe.buffs.some(b=>b.templateId===238) ||
      self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
      self.buffControls?.inputBlock || self.buffControls?.jumpBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown ||
      Math.abs(self.z-foe.z)>50 || (foe.x-self.x)*sign<=0) return null;
  const lip=sign>0?shelf.start[0]:shelf.end[0],room=(self.x-lip)*sign;
  const away=sign>0?'LEFT':'RIGHT',back=sign>0?'RIGHT':'LEFT';
  if (!plan.landed && !self.grounded) {
    if (self.state!=='RSI_DASH_JUMP' || self.facing!==-sign || frame-plan.leap>=43) return null;
    return room<155 && self.y>=shelf.start[1]?['DOWN']:[away];
  }
  if (self.grounded) {
    if (self.lineId!==shelf.lineId) {
      // A second jump can touch the next tier from beneath the lip.
      // Verify there is room to carry on in the same direction.
      const upper=surfaceBelow(map,self.x-sign*110,self.y+25,self.z,25);
      if (!plan.landed || !normalFloor(upper) || upper.lineId!==self.lineId ||
          self.y<=shelf.start[1] || Math.abs(upper.start[1]-upper.end[1])>8 ||
          surfaceBelow(map,self.x-sign*370,self.y+25,self.z,25)!==upper) return null;
      plan.shelf=upper;
      return [away];
    }
    if (!/^(RSI_(DASH_JUMP_(?:POWER_)?LANDING|JUMP_LANDING|WAIT|WALK|DASH|DASH_END)|ESSI_SWORD_WAIT)$/.test(self.state)) return null;
    plan.landed=true;
    if (foe.y>=self.y-90 && Math.abs(self.x-foe.x)<380) return null;
    if (room>200 && Math.abs(self.x-foe.x)<1050) return [away];
    if (!self.canNotJumpTime && !previous.includes('UP')) return ['UP'];
    return room<85?[back]:[away];
  }
  if (!plan.landed || !/^RSI_(JUMP_UP|JUMP_DOWN|DASH_JUMP)$/.test(self.state) ||
      self.y<shelf.start[1]-15) return null;
  const key=room<110 || (room<190 && self.vy>0) || Math.abs(self.x-foe.x)>1050?back:away;
  return self.y>shelf.start[1]+105 || self.vy<0 ? [key,'DOWN'] : [key];
}
