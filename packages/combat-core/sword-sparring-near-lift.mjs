// The next sword hit can push a stagger past the landing on a short
// platform. GM can lift after one jab. LK uses the dash cancel at the
// start of ZZZ, before the third hit advances the defender again.
export function nearLift(self,foe,hit,count,sign,frame,findLane,afterReset=false) {
  const lord=self.professionId==='LK';
  if (!['RF','LK','GM'].includes(foe.professionId) || self.facing!==sign || foe.knockdown?.activated ||
      (lord ? count!==2 || hit!=='RSI_COMBO_ZZ' : count!==1 || hit!=='RSI_COMBO_Z')) return null;
  const gap=(foe.x-self.x)*sign;
  if (gap<65 || gap>(lord?105:120) || !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state)) return null;
  const speed=foe.vx*sign;
  if (lord ? speed<650 || speed>790 : Math.abs(speed)>30) return null;
  const lane=findLane();
  if (lane?.shelf==null) return null;
  // Check the pickup and the second hit on the destination platform.
  // On a long runway keep the normal string and its extra MP instead.
  // After an early flat reset, the pickup ZZ can already carry the
  // target under the lip. Cancel before ZZZ even on a long deck.
  const crossesLip=afterReset && lord && lane.near<135;
  if (lane.near>(lord?255:235) || lane.farEdge<(lord?470:390) ||
      (!crossesLip && lane.farEdge>=lane.runway+145)) return null;
  return {...lane,nearLift:true,stage:'dash',sign,start:frame};
}
