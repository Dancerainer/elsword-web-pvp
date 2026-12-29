import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const inRange=(x,lo,hi)=>x>=lo && x<=hi;
const ticks=t=>Math.round(t*60);

// Only revise a previous estimate if two slow Drill hits have actually
// connected. The rapid pulses end too early to pay even on the old hold.
// An unawakened Raven without MP has to recover before the standing jab.
export function rearmDuringDrill(self,foe,hits,frame,held) {
  const [last,prior]=hits;
  return self.professionId==='LK' && foe.professionId==='RF' && foe.skillId===24203 &&
    foe.state==='RSI_A_RF_MEGADRILL_BREAK' && prior?.attack===foe.state && last.attack===foe.state &&
    inRange(last.frame-prior.frame,14,16) && frame-last.frame===20 &&
    held===29 && self.manaBreak.charge===0 && self.hp>=self.hpMax*.65 &&
    self.state==='RSI_DAMAGE_BIG_FRONT' && self.grounded && foe.grounded &&
    self.lineId!=null && self.lineId===foe.lineId && Math.abs(self.y-foe.y)<10 &&
    Math.abs(self.z-foe.z)<20 && inRange((self.x-foe.x)*foe.facing,65,100) &&
    !(foe.awakening?.remaining>0) && foe.mp<30 && !self.hitStop && !foe.hitStop &&
    !foe.worldStop && inRange(ticks(foe.animationTime),70,73);
}

// Estimates for the fixed sparring builds. Only use these after a
// confirmed hit. The common release guard protects low HP and blocks.
export function rearmKnightLaunch(self,foe,map,hits,frame,held) {
  // An awakened GM building Annihilation can run from ZZZ into two dash cuts.
  // The next standing jab comes after the dash recovery. Restart on ZZ
  // while both cuts are still too early for the current gauge to pay.
  if (self.professionId==='LK' && foe.professionId==='GM' &&
      self.hp>=self.hpMax*.6 && self.mp>=self.mpMax*.6 &&
      self.knockdown?.now<self.knockdown?.max*.4 &&
      foe.awakening?.remaining>2 && foe.wayOfSword?.state===-1 &&
      foe.skillId==null && foe.state==='ESI_COMBO_ZZ' &&
      hits[0].attack===foe.state && hits[0].frame===frame &&
      hits[1]?.attack==='RSI_COMBO_Z' && inRange(frame-hits[1].frame,16,18) &&
      inRange(held,22,30) && self.manaBreak.charge===0 &&
      /^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(self.state) &&
      self.grounded && foe.grounded && self.lineId!=null && self.lineId===foe.lineId &&
      Math.abs(self.y-foe.y)<=12 && Math.abs(self.z-foe.z)<=25 &&
      inRange((self.x-foe.x)*foe.facing,55,100) && !foe.worldStop) return true;

  if (self.professionId!=='LK' || self.hp<self.hpMax*.6 || !foe.grounded ||
      self.hitStop>0 || foe.hitStop>0 || foe.worldStop>0 || foe.skillId!=null ||
      Math.abs(self.z-foe.z)>25 || !(self.knockdown?.now<self.knockdown?.max*.3)) return false;
  const [last,prior,first]=hits, age=frame-last.frame;
  const dir=foe.facing, gap=(self.x-foe.x)*dir, phase=ticks(foe.animationTime);
  const gauge=self.manaBreak;
  if (foe.professionId==='GM') {
    // ZZZZ into a wall bounce. Start before jump X, allowing for the
    // frozen samples on the way down to the third standing jab.
    if (foe.state!=='ESI_COMBO_ZZZZ' || last.attack!==foe.state ||
        prior?.attack!=='ESI_COMBO_ZZZ' || !inRange(last.frame-prior.frame,19,21) ||
        age!==17 || held!==17 || gauge.charge!==0 || !inRange(phase,28,32) ||
        self.grounded || self.state!=='RSI_DAMAGE_AIR_UP' || !inRange(self.vy,1150,1350) ||
        !inRange(self.y-foe.y,170,235) || !inRange(gap,60,85)) return false;
    const deck=map?.lines?.find(l=>l.lineId===foe.lineId);
    const wall=dir>0?map?.bounds?.max:map?.bounds?.min;
    return normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
      Math.abs((dir>0?deck.end:deck.start)[0]-wall?.[0])<2 && Math.abs(self.x-wall?.[0])<2;
  }
  if (foe.professionId!=='RF' || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      Math.abs(self.y-foe.y)>12 || !(foe.awakening?.remaining>2) || !['idle','absent'].includes(foe.core?.phase) ||
      !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(self.state)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return false;
  // A forward ZZ at the edge can send LK past the shelf during ZZXX.
  // Only restart if the landing deck lies below the launch and there
  // is no higher shelf in the pickup lane. A level spike lands earlier.
  if (foe.state==='RSI_COMBO_ZZX' && self.state==='RSI_DAMAGE_SMALL_FRONT' &&
      last.attack==='RSI_COMBO_ZZ' && prior?.kind==='effect' && prior.attack==null &&
      inRange(last.frame-prior.frame,15,17) && age===18 && inRange(phase,11,15) &&
      held===30 && gauge.charge>0 && gauge.charge<gauge.minimumCharge*.45 &&
      self.hp>=self.hpMax*.65 && self.mp>=self.mpMax*.6 && inRange(gap,90,135) &&
      (dir>0?floor.nextLine:floor.beforeLine)===-1 &&
      inRange(((dir>0?floor.end:floor.start)[0]-self.x)*dir,175,250)) {
    const lower=clearDropDeck(map,floor,dir,180,25);
    return !!lower && [lower.start,lower.end].every(p=>inRange(self.y-p[1],215,265)) &&
      [290,345,400].every(d=>surfaceBelow(map,self.x+d*dir,self.y+395,self.z,25)===lower);
  }
  if (foe.core.phase!=='idle') return false;
  // The gap is still closing. React to the landing jab's startup:
  // waiting for its hit misses the later spike by one charge sample.
  if (foe.state==='RSI_COMBO_Z' && last.attack==='RSI_DASH_JUMP_COMBO_Z') {
    // Do not assume a flat-lane spike when the landing could clip a
    // shelf. Reconsider once the jab has arrested the knockback.
    return gauge.charge===0 && held===14 && inRange(age,13,15) && inRange(phase,1,4) &&
      inRange(gap,210,255) && self.vx*dir>150 && (foe.vx-self.vx)*dir>380 &&
      ((dir>0?floor.end:floor.start)[0]-self.x)*dir>600 &&
      [315,390,465].every(d=>surfaceBelow(map,self.x+d*dir,self.y+395,self.z,25)===floor);
  }
  // A rear string stopping just short of a low shelf delays the next
  // jab. The observed double knockback travels roughly 340 units.
  if (foe.state!=='RSI_COMBO_ZZX' || self.state!=='RSI_DAMAGE_SMALL_BACK' ||
      last.attack!=='RSI_COMBO_ZZ' || prior?.kind!=='effect' || prior.attack!=null ||
      first?.attack!=='RSI_DASH_JUMP_COMBO_Z' || !inRange(last.frame-prior.frame,16,18) ||
      age!==14 || !inRange(phase,6,10) || !inRange(gap,155,195) || held!==30 ||
      !inRange(gauge.charge,gauge.minimumCharge*.32,gauge.minimumCharge*.41)) return false;
  const ahead=d=>surfaceBelow(map,self.x+d*dir,self.y+395,self.z,25);
  const lip=ahead(440);
  return ahead(360)===floor && normalFloor(lip) && inRange(lip.start[1]-self.y,200,255) &&
    Math.abs(lip.end[1]-lip.start[1])<8;
}
