import {normalFloor,joinedFloor} from './sparring-lane-navigation.mjs';

const forward=dir=>dir>0?'RIGHT':'LEFT';
const strikeFor=route=>route==='lip'?'RSI_JUMP_COMBO_Z':
  route==='downhill'?'RSI_DASH_COMBO_X':'RSI_DASH_JUMP_COMBO_Z';

function frozen(self,foe) {
  return self.awakening?.remaining>0 && !self.worldStop && !self.hitStop && !self.inputLock &&
    !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && !self.canNotAttackTime &&
    self.skillId==null && foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
    !foe.invincible && !foe.forceInvincible && !foe.superArmor && !foe.manaBreak?.pendingDown &&
    !foe.knockdown?.activated && foe.skillId==null && Math.abs(foe.z-self.z)<=20;
}

// At the foot of the ramp the transition may use several short
// segments. Follow reciprocal links in the intended direction. A
// projected height difference alone can also describe two shelves.
function runnerLane(self,foe,map) {
  if (self.state!=='RSI_WAIT' || self.canNotJumpTime || self.buffControls?.jumpBlock ||
      foe.professionId!=='GM' || !foe.grounded || foe.state!=='RSI_DASH' ||
      self.lineId===foe.lineId || foe.buffs?.some(b=>b.templateId===238)) return false;
  const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x),rise=foe.y-self.y;
  if (gap<430 || gap>555 || rise< -145 || rise>90 || Math.abs(rise)<35 ||
      foe.facing===dir || foe.vx*dir>=0 || foe.worldStop*60<14+Math.ceil((gap-315)/12)) return false;
  let line=map?.lines?.find(l=>l.lineId===self.lineId);
  while (normalFloor(line)) {
    const run=line.end[0]-line.start[0],grade=(line.end[1]-line.start[1])*dir/run;
    if (run<=0 || grade*rise<0 || Math.abs(grade)>.4 ||
        Math.abs(line.start[2]-self.z)>20 || Math.abs(line.end[2]-self.z)>20) break;
    const room=(line[dir>0?'end':'start'][0]-foe.x)*dir;
    if (line.lineId===foe.lineId) return room>=240;
    if (room>=0) break;
    line=joinedFloor(map,line,dir);
  }
  return false;
}

// Stop time must pay for two direction edges, the approach and the
// remaining startup. A shelf above the opponent is not a downhill lane.
function approach(self,foe,map) {
  if (!self.grounded || !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ||
      self.buffControls?.dashBlock || !['LK','GM'].includes(foe.professionId)) return null;
  if (runnerLane(self,foe,map)) return 'runner';
  const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
  const ramp=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(ramp) || Math.abs(ramp.start[2]-ramp.end[2])>20) return null;
  const grade=dir*(ramp.end[1]-ramp.start[1])/(ramp.end[0]-ramp.start[0]);
  // A walk and a standing jump overshoot an approaching GM above
  // the slope. Budget both direction edges, the run and a rising Z.
  if (Math.abs(grade)<.01 && self.state==='RSI_WAIT' && !self.canNotJumpTime &&
      !self.buffControls?.jumpBlock && foe.professionId==='GM' && !foe.grounded &&
      foe.state==='RSI_DASH_JUMP' && foe.vx*dir<0 && foe.vy<=0 &&
      !(foe.sourceElesisBreakCharge>=2000) && !foe.buffs?.some(b=>b.templateId===238) &&
      gap>=425 && gap<=480 && rise>=160 && rise<=195 &&
      foe.worldStop*60>=18+Math.ceil((gap-330)/12)) {
    const slope=joinedFloor(map,ramp,dir);
    if (slope && slope.lineId===foe.lastTouchLineId && Math.abs(slope.end[2]-slope.start[2])<=20) {
      const edge=dir>0?ramp.end:ramp.start,tip=dir>0?slope.end:slope.start;
      const downhill=(edge[1]-tip[1])/Math.abs(edge[0]-tip[0]);
      // Leave enough deck for takeoff and slope for the landing jab.
      if (downhill>=.1 && downhill<=.4 && (edge[0]-self.x)*dir>=gap-270 &&
          (tip[0]-foe.x)*dir>=230) return 'descent';
    }
  }
  // A descending knight just beyond a flat lip is already in reach
  // on the first rising slash. At greater height the landing jab can
  // hit too soon for the second slash to continue the stagger.
  if (Math.abs(grade)<.01 && self.state==='RSI_WAIT' && !self.canNotJumpTime &&
      !self.buffControls?.jumpBlock && foe.professionId==='LK' && !foe.grounded &&
      foe.state==='RSI_DASH_JUMP' && foe.vx*dir>0 && foe.vy<0 && foe.worldStop*60>=20 &&
      gap>=60 && gap<=115 && rise>=160 && rise<=191) {
    const slope=joinedFloor(map,ramp,dir);
    const edge=(dir>0?ramp.end:ramp.start)[0];
    if (slope && slope.lineId===foe.lastTouchLineId && (edge-self.x)*dir<=35 &&
        Math.abs(slope.start[2]-slope.end[2])<=20) {
      const downhill=dir*(slope.start[1]-slope.end[1])/(slope.end[0]-slope.start[0]);
      if (downhill>=.1 && downhill<=.4) return 'lip';
    }
  }
  if (Math.abs(grade)>.4 || Math.abs(grade)<.1) return null;
  const deck=joinedFloor(map,ramp,dir);
  if (!deck || Math.abs(deck.end[1]-deck.start[1])>4 || Math.abs(deck.end[2]-deck.start[2])>15) return null;
  const frames=foe.worldStop*60-(self.state==='RSI_DASH'?0:4);
  if (grade<0 && foe.grounded && deck.lineId===foe.lineId &&
      ['RSI_WAIT','RSI_WALK'].includes(foe.state) && gap>=475 && gap<=645 &&
      rise<=-30 && rise>=-145 && frames>=12+(gap-450)/12) return 'downhill';
  if (grade>0 && !foe.grounded && foe.state==='RSI_DASH_JUMP' && deck.lineId===foe.lastTouchLineId &&
      foe.vx*dir<0 && foe.vy>0 && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
      gap>=435 && gap<=550 && rise>=195 && rise<=260 && frames>=15+(gap-420)/12) return 'crest';
  return null;
}

export function createRampCatch() {
  let plan;
  function reset() {plan=null;return null;}
  function confirmed(self,foe,tick,events) {
    if (!plan?.swing || plan.target!==foe.id || tick!==plan.tick+1) return false;
    const strike=strikeFor(plan.route);
    if (self.state!==strike || !events.some(e=>e.type==='hit' && e.actorId===self.id &&
        e.targetId===foe.id && e.origin?.state===strike && e.amount>0 && !e.countered && !e.guarded))
      return false;
    plan.hit=true;
    return true;
  }
  function keys(self,foe,map,tick,previous,awaiting) {
    if (plan?.swing) {
      const p=plan,gap=(foe.x-self.x)*p.dir;
      if (tick!==p.tick+1 || tick-p.swing>44 || p.target!==foe.id || self.facing!==p.dir ||
          self.hp<=0 || foe.hp<=0 || self.worldStop || self.inputLock || self.skillId!=null ||
          foe.skillId!=null || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
          foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || gap<0 || gap>485 || Math.abs(foe.z-self.z)>25) return reset();
      p.tick=tick;
      if (p.route==='descent') {
        // Give control back at contact, including a paid Iron Body escape.
        if (p.hit || self.state!=='RSI_DASH_JUMP_COMBO_Z' || !frozen(self,foe)) return reset();
        return ['DOWN',forward(p.dir)];
      }
      const air=p.route!=='downhill',strike=strikeFor(p.route);
      if (self.state===strike && (p.hit || frozen(self,foe) || self.hitStop)) return air?['DOWN']:[];
      if (p.route==='lip') {
        // The jab reaches a falling target several frames after landing.
        const jab=p.hit && self.grounded && self.state==='RSI_JUMP_LANDING' && gap<=130 &&
          foe.state==='RSI_DAMAGE_AIR_SMALL' && foe.vy<0 && foe.y-self.y<=235 &&
          !self.canNotAttackTime && !previous.includes('Z');
        reset();
        return jab ? ['Z'] : null;
      }
      if (!p.hit || !self.grounded || !['RSI_WAIT','RSI_DASH_JUMP_LANDING'].includes(self.state) ||
          !foe.state.startsWith('RSI_DAMAGE_') || gap>370 || Math.abs(foe.y-self.y)>110) return reset();
      return self.canNotAttackTime || previous.includes('Z') ? [] : ['Z'];
    }
    if (!awaiting || !frozen(self,foe)) return reset();
    if (plan && (plan.tick!==tick-1 || plan.target!==foe.id || plan.serial!==foe.stateSerial ||
        plan.dir!==self.facing)) return reset();
    if (!plan) {
      const route=approach(self,foe,map);
      if (!route) return null;
      const dir=route==='runner'?Math.sign(foe.x-self.x):self.facing;
      plan={route,target:foe.id,serial:foe.stateSerial,dir,start:tick};
    }
    plan.tick=tick;
    const f=forward(plan.dir),gap=(foe.x-self.x)*plan.dir;
    if (plan.route==='lip') {
      if (tick-plan.start>5 || gap<35 || gap>140 || self.buffControls?.jumpBlock) return reset();
      if (self.grounded && !self.canNotJumpTime && ['RSI_WAIT','RSI_WALK'].includes(self.state))
        return [f,'UP'];
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || previous.includes('Z')) return reset();
      plan.swing=tick;
      return ['DOWN','Z'];
    }
    const descent=plan.route==='descent';
    if (plan.jump!=null) {
      if (plan.route==='runner') {
        if (self.state!=='RSI_DASH_JUMP' || tick-plan.jump>5 || gap<180 || foe.worldStop*60<7)
          return reset();
        if (foe.y-self.y>40) return [f];
        plan.swing=tick;
        return [f,'Z'];
      }
      if (descent) {
        if (self.state!=='RSI_DASH_JUMP' || tick-plan.jump>8 || gap<165 || foe.worldStop*60<7)
          return reset();
        if (foe.y-self.y>18) return [f];
        plan.swing=tick;
        return [f,'Z'];
      }
      // Approach the crest with momentum, then brake the instant the
      // first slash is accepted. Leave the grounded confirm to the combo.
      if (self.state!=='RSI_DASH_JUMP' || tick-plan.jump>7 || gap<230) return reset();
      if (foe.y-self.y>65) return [f];
      plan.swing=tick;
      return ['Z'];
    }
    if (!self.grounded || self.buffControls?.dashBlock || tick-plan.start>24 ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) || gap<(plan.route==='runner'?280:descent?310:325)) return reset();
    if (self.state!=='RSI_DASH') return previous.includes(f)?[]:[f];
    if (plan.route==='downhill') {
      if (foe.worldStop*60<10 || !foe.grounded) return reset();
      if (gap>450) return [f];
      plan.swing=tick;
      return ['X'];
    }
    if (self.canNotJumpTime || self.buffControls?.jumpBlock || foe.worldStop*60<14) return reset();
    if (gap>(plan.route==='runner'?325:descent?330:420)) return [f];
    plan.jump=tick;
    return [f,'UP'];
  }
  return {keys,reset,confirmed};
}
