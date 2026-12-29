import {normalFloor} from './sparring-lane-navigation.mjs';
import {STANDUP_INPUT_STATES, isStandupRolling} from './standup-policy.mjs';

const horizontal = direction => direction > 0 ? 'RIGHT' : 'LEFT';
const edge = (floor,sign) => (sign>0 ? floor.end : floor.start)[0];
const space = (floor,x,sign) => (edge(floor,sign)-x)*sign;
const flat = (line,z) => normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.max(Math.abs(line.start[2]-z),Math.abs(line.end[2]-z))<=35;
const onStep = (line,z,y) => flat(line,z) && line.start[1]-y>=215 && line.start[1]-y<=260;

// A dash jump out of a corner can reach a short intermediate step.
// Require a second, higher refuge back toward the wall before crossing
// the defender. A single isolated shelf can leave us in a rising slash.
function staircase(self,opponent,map,floor,direction) {
  const gmShort=self.professionId==='GM' && opponent.professionId==='LK' &&
    opponent.mp>=100 && opponent.state==='RSI_DAMAGE_DOWN_FRONT';
  if (self.state!=='RSI_WAIT' || Math.abs(self.vx)>1 || self.lineId!==opponent.lineId ||
      space(floor,self.x,-direction)>(gmShort?125:105) || Math.abs(self.x-opponent.x)>570 ||
      opponent.animationTime>.35 || space(floor,self.x,direction)<950) return null;
  const ahead=x=>(x-self.x)*direction;
  for (const step of map.lines) {
    if (!onStep(step,self.z,self.y)) continue;
    const lip=ahead(edge(step,-direction)), end=ahead(edge(step,direction));
    if (lip<315 || lip>510 || end<(gmShort?710:735) || end>1080) continue;
    // RF and GM can brake earlier on a full-width step against LK.
    const short=end<770;
    if (short && (end-lip<340 || (!gmShort && self.professionId!=='RF') || opponent.professionId!=='LK')) continue;
    const refuge=map.lines.find(line=>onStep(line,self.z,step.start[1]) &&
      ahead(edge(line,direction))>=lip-35 && ahead(edge(line,direction))<=lip+80 &&
      ahead(edge(line,-direction))<=lip-410);
    if (!refuge) continue;
    if (short && opponent.mp<100) {
      // Keep the landing within Awakening range when the Knight cannot
      // afford a full-cost screen stop. A vertical feint must come back
      // to the same floor before he can pursue the roll.
      if (self.awakening?.orbs>0 && !self.awakening.remaining && Math.abs(self.x-opponent.x)>365 &&
          !map.lines.some(line=>flat(line,self.z) && line.start[1]>self.y && line.start[1]<self.y+400 &&
            space(line,self.x,1)>=-45 && space(line,self.x,-1)>=-45)) return {vertical:true};
      continue;
    }
    return {step,refuge,direction,phase:'dash'};
  }
  return null;
}

// A paid break on a shelf can leave the attacker directly underneath.
// Use the side with a clear runway, even if neither shelf end meets a wall.
function lowerRunway(self,opponent,map,floor,direction) {
  if (self.lineId===opponent.lineId || Math.abs(self.x-opponent.x)>500) return false;
  const shelf=map.lines.find(line=>line.lineId===opponent.lineId);
  return onStep(shelf,self.z,self.y) && space(floor,self.x,direction)>1500 &&
    space(floor,shelf.start[0],-1)>160 && space(floor,shelf.end[0],1)>160 &&
    space(shelf,self.x,direction)<385;
}

function clearHop(map,floor,self,direction) {
  if (space(floor,self.x,direction)<255) return false;
  // A short forced descent must return to the same deck. A low
  // intermediate platform can catch it, changing both speed and facing.
  return !map.lines.some(line=>line!==floor && flat(line,self.z) &&
    line.start[1]>floor.start[1] && line.start[1]-floor.start[1]<180 &&
    space(line,self.x,direction)>0 && space(line,self.x,-direction)>-255);
}

export function createWakeupRetreat() {
  let plan,pace;
  function reset() { plan=null; return null; }

  // If spacing has no better action, use the spare room for a short
  // walk. Keep the next dash, slash or cast available on every tick.
  function watch(self,opponent,map,tick,previous,reach) {
    const idle=self.state==='RSI_WAIT' || self.state==='ESSI_SWORD_WAIT';
    if (!self.grounded || !opponent.grounded || self.lineId==null || !map?.lines ||
        self.skillId!=null || opponent.skillId!=null || self.inputLock>0 || self.worldStop>0 ||
        self.hitStop>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        opponent.superArmor || Math.abs(self.z-opponent.z)>35 ||
        !idle && self.state!=='RSI_WALK') return null;
    const floor=map.lines.find(line=>line.lineId===self.lineId);
    if (!flat(floor,self.z)) return null;
    const high=self.y-opponent.y>=350;
    const away=Math.sign(self.x-opponent.x) || -self.facing;
    // On the upper landing, turn and show a jump toward the next
    // platform while the Knight can still pay for a screen stop below.
    if (high && self.professionId==='RF' && opponent.professionId==='LK' && self.y-opponent.y>435 &&
        opponent.mp>=100 && !self.canNotJumpTime && space(floor,self.x,-away)>135 &&
        space(floor,self.x,-away)<275 && map.lines.some(line=>onStep(line,self.z,self.y) &&
          Math.abs(edge(line,away)-edge(floor,-away))<=12 && space(line,self.x,-away)>1100)) {
      const forward=horizontal(-away);
      return self.facing===-away && self.state==='RSI_WALK' ? [forward,'UP'] : [forward];
    }
    const slack=Math.abs(self.x-opponent.x)-Math.max(615,reach);
    if (!high && (self.lineId!==opponent.lineId || slack<85)) return null;
    // At a lip keep the inward double tap free for the reverse V. A
    // single walking press would spend the turn before the roll starts.
    if (!high && self.professionId==='LK' && opponent.professionId==='RF' &&
        reach>0 && space(floor,self.x,away)<235 && slack>=300) return null;
    if (!pace || pace.last!==tick-1 || pace.id!==self.lineId || !previous.includes(horizontal(pace.direction))) {
      if (!idle || previous.length || self.animationTime<.10) return null;
      const inward=space(floor,self.x,-away)>200 && (high || slack>295);
      const direction=inward ? -away : away;
      if (space(floor,self.x,direction)<180) return null;
      pace={id:self.lineId,direction,x:self.x};
    }
    if (space(floor,self.x,pace.direction)<105 || Math.abs(self.x-pace.x)>110 ||
        (!high && pace.direction===-away && slack<150)) {
      pace=null;
      return [];
    }
    pace.last=tick;
    return [horizontal(pace.direction)];
  }

  function climb(self,previous) {
    const {step,refuge,direction}=plan;
    const out=horizontal(direction), back=horizontal(-direction);
    if (plan.phase==='dash') {
      if (self.grounded && self.lineId===step.lineId) plan.phase='turn';
      else if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [out] : reset();
      else if (self.lineId!==plan.floor.lineId) return reset();
      else if (self.state==='RSI_DASH' && self.facing===direction) return [out,'UP'];
      else return previous.includes(out) ? [] : [out];
    }
    if (plan.phase==='turn') {
      if (self.lineId!==step.lineId || !self.grounded) return reset();
      if (self.state==='RSI_DASH' || self.state==='RSI_DASH_END' && !plan.braked) {
        plan.braked=self.state==='RSI_DASH_END';
        return [];
      }
      if (self.facing===-direction && self.state==='RSI_WALK' && !previous.includes('UP')) {
        plan.phase='rise';
        return [back,'UP'];
      }
      return [back];
    }
    if (self.grounded || !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    return space(refuge,self.x,direction)<140 ? [back] : [];
  }

  function retreat(self,opponent,map,previous,gap,reach) {
    const {floor,away,goal}=plan;
    const move=plan.inward ? -away : away;
    const out=horizontal(move), back=horizontal(-move);
    if (self.grounded && self.lineId!==floor.lineId) return reset();
    if ((self.x-opponent.x)*away<0) {
      if (!plan.crossing || !STANDUP_INPUT_STATES.has(opponent.state)) return reset();
    } else plan.crossing=false;
    if (plan.reversing) {
      if (self.grounded && self.state==='RSI_DASH' && self.facing===-move) {
        // The second half of a V must leave room to turn back before a
        // possible counter. Never hop toward a rolling or rising target.
        if (!STANDUP_INPUT_STATES.has(opponent.state) || !clearHop(map,floor,self,-move) ||
            (!plan.inward && gap<Math.max(615,reach)+205)) {
          reset();
          return [];
        }
        plan.reversing=0;
        plan.inward=!plan.inward;
        return [back,'UP'];
      }
      if (++plan.reversing>7) return reset();
      return plan.reversing===2 ? [] : [back];
    }
    if (self.grounded) {
      if (self.state==='RSI_DASH' && self.facing===away && clearHop(map,floor,self,away)) return [out,'UP'];
      if (self.state==='RSI_WALK' && previous.includes(out)) return [];
      if (!['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH_END'].includes(self.state)) return reset();
      return [out];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.lastTouchLineId!==floor.lineId) return reset();
    // A new Up edge immediately after Down queues the next jump at
    // touchdown. At the end of the runway, double tap the reverse instead.
    if (self.downForce && self.vy<0) {
      if (previous.includes('DOWN')) {
        if (!plan.inward && (plan.crossing || gap<goal) && clearHop(map,floor,self,away)) return [out,'UP'];
        plan.reversing=1;
        return [back];
      }
    } else if (self.vy>0 && self.y-floor.start[1]>65) return [out,'DOWN'];
    return [out];
  }

  function keys(self,opponent,map,tick,previous,reach) {
    if (!map?.lines || self.skillId!=null || opponent.skillId!=null ||
        self.hitStop>0 || self.inputLock>0 || self.worldStop>0 || self.canNotJumpTime>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || !opponent.grounded ||
        Math.abs(self.z-opponent.z)>35 || !(opponent.invincible || opponent.forceInvincible>0) ||
        !(STANDUP_INPUT_STATES.has(opponent.state) || plan && (isStandupRolling(opponent) ||
          opponent.state.startsWith('RSI_DAMAGE_STANDUP_')))) return reset();
    const gap=Math.abs(self.x-opponent.x);
    if (plan && (plan.last+1!==tick || tick-plan.start>85 || plan.target!==opponent.lineId)) reset();
    if (!plan) {
      if (!self.grounded || self.lineId==null || !STANDUP_INPUT_STATES.has(opponent.state)) return null;
      const floor=map.lines.find(line=>line.lineId===self.lineId);
      if (!flat(floor,self.z)) return null;
      let away=Math.sign(self.x-opponent.x) || -self.facing;
      const stairs=staircase(self,opponent,map,floor,-away);
      if (stairs?.vertical) return ['UP'];
      if (!stairs) {
        const same=self.lineId===opponent.lineId;
        // Sword stance can already dash while Raven lands on the lower
        // ledge. Use the long deck before his protected roll starts.
        const upper=!same && self.professionId==='LK' && self.state==='ESSI_SWORD_WAIT' &&
          opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
          opponent.lineId!=null && gap<=520 && onStep(floor,self.z,opponent.y) &&
          flat(map.lines.find(line=>line.lineId===opponent.lineId),self.z) && space(floor,self.x,away)>1500;
        // For a short, ready counter the normal ground turn already
        // clears the skill and can punish a pursuit on the next deck.
        if (same && reach>0 && reach<615) return null;
        // When trapped under the outside half of an inset shelf, the
        // short route ends at the wall. Cross below the downed opponent
        // while there is still time to clear the lip before a roll.
        const crossing=!same && gap<=275 && opponent.animationTime<.22 &&
          space(floor,self.x,away)<850 && lowerRunway(self,opponent,map,floor,-away);
        if (crossing) away=-away;
        const running=self.state==='RSI_DASH' && self.facing===away;
        const shortMirror=self.professionId==='LK' && opponent.professionId==='LK' && same &&
          self.superArmor && self.state==='RSI_WAIT' && opponent.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
          gap>=350 && gap<=570;
        const goal=Math.max(780,reach+(shortMirror?60:180));
        if (!clearHop(map,floor,self,away) || space(floor,self.x,away)<goal+(crossing?gap:-gap)+255 ||
            opponent.animationTime>.69 ||
            (!running && ((!upper && self.state!=='RSI_WAIT') || previous.length)) ||
            (same ? !(shortMirror || running && gap<goal-350 || !reach && gap<=goal+100) :
              !upper && !lowerRunway(self,opponent,map,floor,away))) return null;
        plan={goal,away,crossing};
      } else plan=stairs;
      Object.assign(plan,{floor,start:tick,target:opponent.lineId});
    }
    plan.last=tick;
    return plan.step ? climb(self,previous) : retreat(self,opponent,map,previous,gap,reach);
  }
  return {keys,watch,reset,resetWatch() { pace=null; }};
}
