import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

function hit(self,foe,events,state) {
  return events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
    e.amount>0 && !e.guarded && !e.countered && e.origin?.state===state);
}

// After an airborne jab the defender still has to land. This gives LK
// enough time for dash X. A grounded jab can recover before X arrives.
export function canLiftFromJab(self,foe,map,events) {
  const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
  const gauge=foe.knockdown;
  const after=gauge?.now+Math.max(0,gauge?.pending??0);
  const speed=self.animationPlaybackSpeed;
  if (!self.grounded || self.lineId==null || self.state!=='RSI_COMBO_Z' ||
      !hit(self,foe,events,'RSI_COMBO_Z') || foe.professionId!=='GM' ||
      foe.grounded || foe.lastTouchLineId!==self.lineId || !foe.state.startsWith('RSI_DAMAGE_SMALL_') ||
      !map?.lines || Math.abs(self.z-foe.z)>15 || h<80 || h>95 || gap<140 || gap>165 ||
      !(gauge?.max>0 && after>=gauge.max-10 && after<gauge.max) ||
      !(speed>=1.36 && speed<=1.375) || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
      foe.buffs?.some(b=>b.templateId===238) || foe.manaBreak?.active || foe.manaBreak?.pendingDown) return false;
  // Include MP from the launch, the extra blade hit and the entire
  // following Z string. Strong Iron Body is usable during hitstun.
  const body=foe.loadout?.find(s=>s?.skillId===28218);
  if (body && !(foe.cooldowns?.[28218]>2.2) && foe.mp+32>=(body.branchId==='memo-27'?102:120)) return false;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  const ledge=surfaceBelow(map,foe.x,self.y+290,self.z,20);
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<6 && Math.abs(l.start[2]-l.end[2])<15;
  if (!flat(deck) || !flat(ledge) || ledge.start[1]-self.y<225 || ledge.start[1]-self.y>255) return false;
  // The landing must clear the short shelf, without clearing the
  // lower floor. The two lips need not be symmetric.
  const lip=dir>0?'end':'start';
  const edge=(ledge[lip][0]-foe.x)*dir,runway=(deck[lip][0]-foe.x)*dir;
  return edge>=170 && edge<=260 && runway>=300 &&
    [0,160,270,300].every(d=>surfaceBelow(map,foe.x+dir*d,self.y+160,self.z,20)===deck) &&
    surfaceBelow(map,foe.x+dir*270,self.y+475,self.z,20)===deck;
}

export function liftFromJab(r,self,foe,events,previous) {
  const k=r.forward,gap=(foe.x-self.x)*r.dir;
  if (self.facing!==r.dir || gap<30 || gap>260 || self.buffControls?.dashBlock ||
      self.buffControls?.jumpBlock || !foe.state.startsWith('RSI_DAMAGE_') ||
      self.grounded && self.lineId!==r.landing) return null;
  const tap=key=>previous.includes(key)?[]:[key];
  if (r.jabLift==='dash') {
    if (self.state==='RSI_COMBO_Z') return self.animationTime>=.60?tap(k):[];
    if (self.state==='RSI_WAIT' || self.state==='RSI_WALK') return tap(k);
    if (self.state!=='RSI_DASH' || self.canNotAttackTime>0) return null;
    r.jabLift='launch';
    return ['X'];
  }
  if (r.jabLift==='launch') {
    if (hit(self,foe,events,'RSI_DASH_COMBO_X')) r.launched=true;
    if (self.state==='RSI_DASH_COMBO_X') return r.launched && self.animationTime>=.45?[k]:[];
    if (!r.launched || foe.state!=='RSI_DAMAGE_AIR_UP' || !self.grounded) return null;
    if (self.state==='RSI_WAIT') return [k];
    if (self.state!=='RSI_WALK' || self.canNotJumpTime>0) return null;
    r.jabLift='jump';
  }
  if (r.jabLift==='jump') {
    if (self.grounded) return ['UP'];
    if (self.state!=='RSI_JUMP_UP') return null;
    r.jabLift='brake';
    return [k];
  }
  if (r.jabLift==='brake') {
    if (!self.grounded) {
      if (self.state!=='RSI_DASH_JUMP') return null;
      return self.y-r.origin>=130 || self.vy<0?['DOWN']:[];
    }
    if (self.state!=='RSI_DASH_JUMP_POWER_LANDING' || foe.state!=='RSI_DAMAGE_AIR_FALL') return null;
    r.jabLift='catch';
  }
  if (r.jabLift==='catch' && self.grounded) {
    if (hit(self,foe,events,'RSI_COMBO_ZZ')) return null;
    if (['RSI_DASH_JUMP_POWER_LANDING','RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(self.state)) return tap('Z');
  }
  return null;
}
