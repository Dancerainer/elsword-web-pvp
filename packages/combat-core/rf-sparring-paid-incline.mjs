import {clearDropDeck,joinedFloor,normalFloor} from './sparring-lane-navigation.mjs';

const key = side => side>0 ? 'RIGHT' : 'LEFT';
const edge = (floor,side) => side>0 ? floor.end : floor.start;

// A short transition can hide most of a continuous incline from the
// one-floor retreat. Leave room for a turn and a pass through the cast.
export function paidClimbKeys(self,foe,map,previous,canStep) {
  const flight=!self.grounded && self.state==='RSI_DASH_JUMP';
  const floor=flight ? self.lastTouchLineId : self.lineId;
  const rising=foe.state==='RSI_DAMAGE_STANDUP_FRONT';
  if (!foe.grounded || floor==null || foe.lineId==null || !foe.invincible || foe.superArmor ||
      self.skillId!=null || foe.skillId!=null || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      !rising && foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' ||
      Math.abs(foe.z-self.z)>35 || foe.y>self.y || !flight && (!self.grounded || self.y-foe.y>150)) return null;
  const away=Math.sign(self.x-foe.x);
  const gap=Math.abs(self.x-foe.x);
  if (!away || gap>(flight?1150:700)) return null;
  const forward=self.facing===away;
  const walk=self.state==='RSI_WALK';
  const entering=floor===foe.lineId;
  // Keep the first walking input across the lip, including the tick
  // before walk speed builds. A second tap would trigger a dash.
  if (entering && (!walk || !forward || rising || gap>=330)) return null;
  const extend=canStep && rising && forward && !entering && gap>=580 && gap<680;
  const restart=extend && self.state==='RSI_WAIT' && !previous.length && Math.abs(self.vx)<5;
  if (!restart) {
    if (!walk && !flight && (canStep || self.state!=='RSI_DASH')) return null;
    if (!previous.includes(key(self.facing)) || self.vx*self.facing<=0 && !entering && !extend) return null;
  }
  const flat=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (!normalFloor(flat) || Math.abs(flat.end[1]-flat.start[1])>8 ||
      Math.abs(flat.end[2]-flat.start[2])>35) return null;
  const lip=(edge(flat,away)[0]-self.x)*away;
  if (entering && (lip<0 || lip>140)) return null;
  let onRoute=entering;
  for (let line=joinedFloor(map,flat,away); line; line=joinedFloor(map,line,away)) {
    const rise=(line.end[1]-line.start[1])*away;
    if (rise<=0 || rise>(line.end[0]-line.start[0])*.4 || Math.abs(edge(line,away)[2]-foe.z)>35) break;
    if (line.lineId===floor) onRoute=true;
    const top=(edge(line,away)[0]-foe.x)*away;
    if (top<710) continue;
    if (!onRoute) return null;
    // Without a funded pass, show a short turn and carry the next dash
    // over the rise. Check the landing and slide before leaving the ramp.
    if (!canStep || flight) {
      const deck=joinedFloor(map,line,away);
      if (top<930 || !deck || Math.abs(deck.end[1]-deck.start[1])>8 ||
          Math.abs(edge(deck,away)[2]-foe.z)>35 || (edge(deck,away)[0]-foe.x)*away<1270) return null;
      if (flight) return forward ? [key(away)] : null;
      if (self.state==='RSI_DASH')
        return forward && !self.canNotJumpTime && gap>=380 ? [key(away),'UP'] : null;
    }
    // At a short lip, walk farther up the ramp as the knight rises.
    // Stay in reach of the outward dodge until the cast becomes visible.
    if (canStep && (foe.x-edge(flat,-away)[0])*away<410)
      return forward && (gap<600 || extend) ? [key(away)] : null;
    if (restart || !forward && gap<=(canStep?370:310)) return null;
    return [key(forward && gap<(canStep?635:385) ? away : -away)];
  }
  return null;
}

export function hasDownhillStepLanding(map,line,side,room) {
  const lower=clearDropDeck(map,line,side,1020-room,35);
  const drop=edge(line,side)[1]-lower?.start[1];
  return !!lower && Math.abs(lower.start[1]-lower.end[1])<=8 && drop>=240 && drop<=330;
}

// A long jump down this bend would leave the landing for Shadow Step.
// Walk across the short transition while Iron Body is still uphill.
// Turn back before Roll reaches us and release the direction for the cast.
export function createRfInclineFeint() {
  let plan,quiet=0;
  function reset() {plan=null;quiet=0;return null;}
  function keys(self,foe,map,tick,previous,chosen,canStep) {
    if (foe.professionId!=='LK' || !foe.superArmor || foe.skillId!=null || !foe.grounded ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(foe.state) ||
        !self.grounded || !['RSI_WAIT','RSI_WALK'].includes(self.state) ||
        self.skillId!=null || self.inputLock>0 || self.worldStop>0 || self.hitStop>0 ||
        self.buffControls?.inputBlock || self.buffControls?.skillBlock || self.manaBreak?.pendingDown ||
        Math.abs(foe.z-self.z)>35 || chosen.length || !map?.lines) return reset();
    const away=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x);
    if (foe.facing!==away || foe.vx*away< -5 || gap<345 || foe.y<=self.y) return reset();
    if (!plan) {
      if (self.facing!==away || self.state!=='RSI_WAIT' || previous.length || gap<610 ||
          foe.state!=='RSI_WAIT' || foe.y-self.y<165 || foe.y-self.y>310) return reset();
      if (++quiet<10) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || (self.x-edge(floor,-away)[0])*away<27 ||
          (edge(floor,away)[0]-self.x)*away<10 || floor.end[0]-floor.start[0]>80 ||
          edge(floor,-away)[1]<=edge(floor,away)[1]) return reset();
      let line=floor;
      for (let i=0;i<map.lines.length;i++) {
        const next=joinedFloor(map,line,away);
        if (!next) break;
        if (edge(next,away)[1]>edge(line,away)[1] || Math.abs(edge(next,away)[2]-self.z)>35) return reset();
        line=next;
      }
      const room=(edge(line,away)[0]-self.x)*away;
      if (room<380 || room>470 || Math.abs(edge(line,away)[1]-self.y)>25 ||
          line[away>0?'nextLine':'beforeLine']!==-1 || !hasDownhillStepLanding(map,line,away,room)) return reset();
      plan={map,away,floor:self.lineId,x:self.x,side:-1,started:tick,last:tick-1};
    }
    if (plan.map!==map || plan.away!==away || tick!==plan.last+1 || self.lineId!==plan.floor ||
        Math.abs(self.x-plan.x)>38 || !canStep()) return reset();
    plan.last=tick;
    const offset=(self.x-plan.x)*away;
    if (gap<565) plan.returning=true;
    if (plan.returning && offset>=-4 && self.facing===away) return reset();
    if (plan.pause) {
      // Re-tapping a direction within 0.4 s would dash off the lip.
      if (tick-plan.started<15) return null;
      plan.side=plan.returning?1:-plan.side;
      plan.started=tick;
      plan.pause=false;
    }
    const target=plan.side<0?-22:plan.returning?0:6;
    if ((target-offset)*plan.side<=3 || tick-plan.started>=7) {
      plan.pause=true;
      return null;
    }
    return [key(plan.side*away)];
  }
  return {keys,reset};
}

// An exposed descent can land into the forward slashes. Require a clear
// downhill runway for the full move and enough awakening for the pickup.
export function canFinishKnightDescent(self,foe,map,advantage) {
  if (!advantage?.paid || advantage.protected || advantage.groundFire || foe.professionId!=='LK' ||
      !(foe.hp>0 && foe.hp<=foe.hpMax*.17) || !(self.hp>self.hpMax*.32) ||
      !(self.awakening?.remaining>=3) || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
      foe.skillId!=null || foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.manaBreak?.pendingDown ||
      foe.knockdown?.activated || self.state!=='RSI_WAIT' || !self.grounded || self.skillId!=null ||
      self.lineId==null || self.lineId!==foe.lastTouchLineId || self.facing!==-foe.facing ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      Math.abs(foe.z-self.z)>35 || Math.abs(foe.y-self.y)>60) return false;
  const gap=(foe.x-self.x)*self.facing;
  const height=foe.y-foe.landPosition?.[1];
  if (gap<255 || gap>330 || foe.vx*self.facing> -350 || foe.vx*self.facing< -700 ||
      foe.vy> -700 || !(height>=0 && height<=165)) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[2]-floor.start[2])>35 ||
      (edge(floor,self.facing)[0]-self.x)*self.facing<520) return false;
  const grade=(floor.start[1]-floor.end[1])*self.facing/(floor.end[0]-floor.start[0]);
  return grade>=.2 && grade<=.4;
}
