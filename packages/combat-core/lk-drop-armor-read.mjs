import {normalFloor} from './sparring-lane-navigation.mjs';

// Preserve this snapshot while airborne. Refresh it only from actual grounded poses.
export function observeGroundedSupport(previous, opponent, frame) {
  return opponent.grounded && opponent.lineId != null ?
    {frame,lineId:opponent.lineId,height:opponent.y} : previous;
}

export function canPrepLkIronBodyForDrop(self,opponent,map,frame,lastGround,held,previous) {
  if (self.professionId!=='LK' || opponent.professionId!=='RF' ||
      held.length!==1 || held[0]!=='UP' || previous.includes('UP') ||
      !self.grounded || self.lineId==null || self.superArmor ||
      self.buffs.some(buff=>buff.templateId===18) ||
      opponent.grounded || opponent.state!=='RSI_JUMP_DOWN' || opponent.skillId!=null || opponent.vy>0 ||
      opponent.lastTouchLineId!==self.lineId || !lastGround || lastGround.lineId===self.lineId ||
      frame-lastGround.frame<1 || frame-lastGround.frame>3) return false;
  const dx=self.x-opponent.x, outward=Math.sign(dx), gap=Math.abs(dx);
  const height=opponent.y-self.y, step=lastGround.height-self.y;
  if (opponent.facing!==outward || gap<100 || gap>210 || height<170 || height>245 ||
      step<140 || step>300 || Math.abs(opponent.z-self.z)>35) return false;

  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  const upper=map?.lines?.find(line=>line.lineId===lastGround.lineId);
  if (!normalFloor(floor) || !normalFloor(upper) || floor.start[0]>=floor.end[0] ||
      Math.abs(floor.start[1]-floor.end[1])>8 || Math.abs(floor.start[2]-floor.end[2])>25) return false;
  return (outward<0 ? self.x-floor.start[0] : floor.end[0]-self.x)>=180;
}
