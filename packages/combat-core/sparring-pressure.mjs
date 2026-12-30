import {createSlopeContest} from './sparring-slope-contest.mjs';
import {springRoute} from './gm-sparring-spring-escape.mjs';
import {protection,retreatArc} from './sparring-armor-standoff.mjs';
import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const walkable = new Set(['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING']);
const air = new Set(['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP']);
const direction = side => side>0 ? 'RIGHT' : 'LEFT';
const movement = k => k==='UP'||k==='DOWN'||k==='LEFT'||k==='RIGHT';
const still = a => a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT';
const unavailable = a => a.hp<=0 || a.worldStop>0 || a.inputLock>0 || a.manaBreak?.active ||
  a.manaBreak?.pendingDown || a.knockdown?.activated || a.buffControls?.inputBlock ||
  /DAMAGE|STANDUP|DEAD|RESURRECT|KNOCKDOWN/.test(a.state);
const guarded = a => a.superArmor || a.invincible || a.forceInvincible>0 ||
  a.buffs?.some(b=>b.templateId===238);
const onDeck = (line,a) => line && normalFloor(line) &&
  Math.abs(line.start[1]-line.end[1])<10 &&
  Math.max(Math.abs(line.start[2]-a.z),Math.abs(line.end[2]-a.z))<30;
function runway(a, map, side) {
  if (!a.grounded || !side || a.lineId==null) return 0;
  const line=map?.lines?.find(l=>l.lineId===a.lineId);
  return onDeck(line,a)?Math.max(line.start[0]*side,line.end[0]*side)-side*a.x:0;
}

function reserveCast(self,skillId,availability,previous) {
  const slot=self.loadout?.findIndex(s=>s?.skillId===skillId);
  if (!(slot>=0)) return null;
  const value=availability?.(slot);
  return value?.available && value.mode==='cast' && !previous.includes(value.key) &&
    self.mp-value.mpCost>=self.manaBreak?.minimumCharge ? [value.key] : null;
}

// Keep defense when only the opponent has armor. During an overlap, use the
// remaining protection clocks to separate a favorable trade from a retreat.
function contest(self,foe,side,gap,previous,held,availability) {
  if (!side || !self.grounded || !foe.grounded ||
      self.lineId==null || self.lineId!==foe.lineId || gap>640 || Math.abs(self.y-foe.y)>35 ||
      self.hp<self.hpMax*.26 || foe.invincible || foe.forceInvincible>0 ||
      self.skillId!=null || !walkable.has(self.state) || self.buffControls?.attackBlock ||
      foe.hitStop>0 || foe.skillId!=null && foe.state.includes('_SA_')) return null;
  const own=protection(self),other=protection(foe);
  if (foe.superArmor && other<=0 || !held.every(movement) && !held.includes('Z')) return null;
  const key=direction(side),facing=self.facing===side;
  if (self.superArmor && facing && gap<=235 && own>=.12 && own<.30 && other<.16 &&
      (foe.superArmor || !walkable.has(foe.state))) {
    // Impact Smash and Drastic Charge start protecting the attack after startup.
    const extension=self.professionId==='LK'?21203:self.professionId==='GM'?28206:null;
    const cast=extension && reserveCast(self,extension,availability,previous);
    if (cast) return cast;
  }
  const rushing=foe.state==='RSI_DASH' && foe.vx*side < -420;
  if (foe.superArmor && facing && other>.08 && other<.33 &&
      (self.superArmor && own>=.15 && own<.6 || rushing) &&
      gap<=245 && !foe.buffControls?.inputBlock) {
    // A committed special can cover the last fraction of the enemy buff.
    // Never spend a bead, empty the break reserve or stack a second buff.
    const skill=self.professionId==='LK'?21011:self.professionId==='GM'?28036:24032;
    const cast=reserveCast(self,skill,availability,previous);
    if (cast) return cast;
  }
  if (!self.superArmor || own<.38 || other>own+.12 || !held.every(movement) ||
      (foe.superArmor && self.hp/self.hpMax+.12 < foe.hp/foe.hpMax)) return null;
  if (gap<190 && facing && !(self.canNotAttackTime>0)) return previous.includes('Z')?[key]:[key,'Z'];
  if (!facing || self.state==='RSI_DASH' || gap<260) return [key];
  return previous.includes(key)?[]:[key];
}

// Strings are relative to the opponent. The first jump is a clean Up edge.
// Down remains held through the cut, and is released immediately on landing.
const quick = ['8','6Z'];
const drop = ['8','62','62Z'];
const cross = ['8','6','','6','4','6Z'];
// Start this from rest. Reversing halfway through an existing dash can
// restart dash jump on the forward press and lose the slash to a fast fall.
const longCut = ['6','','6','68','4','6Z'];
const running = ['68','6Z'];
function keysFor(step,dir) {
  const keys=[];
  for(const c of step)keys.push(c==='8'?'UP':c==='2'?'DOWN':c==='6'?direction(dir):c==='4'?direction(-dir):c);
  return keys;
}

// The far lip must lead to another clear landing. Do not turn an armor
// escape into an uncontrolled fall when a short platform ends in a hazard.
function underpass(self,foe,map,dir,gap) {
  const rise=foe.y-self.y;
  if (!foe.superArmor || self.superArmor || foe.skillId!=null || !foe.grounded ||
      self.buffControls?.jumpBlock || self.canNotJumpTime>0 || gap<210 || gap>560 ||
      rise<185 || rise>520 || !map?.lines) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!onDeck(floor,self) || retreatArc(map,self,-dir)?.reach>=115) return null;
  const room=runway(self,map,dir);
  // Use stand-up protection to pass underneath before they drop.
  if (self.invincible && room>=640 && gap<395) {
    if (room>=1100 || clearDropDeck(map,floor,dir,520)) return {line:floor,dir};
    const upper=map.lines.find(l=>l.lineId===foe.lineId);
    const lip=(dir>0?floor.end:floor.start)[0];
    const deck=map.lines.find(l=>onDeck(l,self) && l.start[1]-foe.y>=215 && l.start[1]-foe.y<=265 &&
        ((dir>0?l.start:l.end)[0]-lip)*dir<=0 && ((dir>0?l.end:l.start)[0]-lip)*dir>=1750);
    if (upper && deck && springRoute(map,upper,floor,deck,lip,dir,self)) return {line:floor,dir};
  }
  // On a narrow shelf, drop to a longer lane and dash during the fall.
  if (room>430 || rise<350) return null;
  const lower=clearDropDeck(map,floor,dir,640);
  if (onDeck(lower,self) && self.y-lower.start[1]<=300 &&
      surfaceBelow(map,self.x,self.y,self.z,25)===lower)
    return {line:lower,dir,dropping:true};
  return null;
}

function passBelow(plan,self,foe,frame,previous) {
  const {line,dir}=plan, age=frame-plan.start, key=direction(dir);
  if (age>50 || unavailable(self) || unavailable(foe) || self.hitStop || self.skillId!=null ||
      self.buffControls?.dashBlock || self.buffControls?.jumpBlock || self.superArmor ||
      !foe.superArmor || foe.skillId!=null || (foe.x-self.x)*dir< -415) return null;
  if (plan.dropping && !self.grounded && air.has(self.state)) return age===2?[]:[key];
  plan.dropping=false;
  if (plan.over && !self.grounded && self.state==='RSI_DASH_JUMP') return [key];
  const room=((dir>0?line.end:line.start)[0]-self.x)*dir;
  if (room<185 || (self.lineId??self.lastTouchLineId)!==line.lineId) return null;
  if (self.grounded && walkable.has(self.state)) {
    if (self.state!=='RSI_DASH') return previous.includes(key)?[]:[key];
    return room>310 && !previous.includes('UP') && !self.downForce && self.canNotJumpTime<=0 ? [key,'UP']:[key];
  }
  if (self.state!=='RSI_DASH_JUMP') return null;
  // Start low hops only after clearing the floor. Cancel the dive on
  // the very next frame to keep dash speed through touchdown.
  if (self.downForce && previous.includes('DOWN')) return [key,'UP'];
  if (self.vy<=0 || self.y<line.start[1]+65 || previous.includes('DOWN')) return [key];
  // Decide at the dive frame. If their body still blocks the way,
  // finish the jump over their head instead of diving into them.
  const gap=(foe.x-self.x)*dir;
  plan.over=!foe.grounded && foe.vy<=0 && gap>=0 && gap<100 && foe.y-self.y<165;
  return plan.over?[key]:[key,'DOWN'];
}

export function createPressure({skillAvailability}) {
  const slope=createSlopeContest();
  let cut, escape, retry, wait, last, lastHit, turn;
  function reset() { slope.reset();cut=escape=null;retry=wait=turn=0;last=lastHit=-Infinity; }
  reset();
  function follow(self,foe,frame,previous,held) {
    const age=frame-cut.start;
    if (foe.id!==cut.target || frame!==cut.last+1 || age>37 || self.skillId!=null ||
        self.buffControls?.attackBlock || self.downForce || self.state.includes('DAMAGE') ||
        self.worldStop>0 || self.inputLock>0) { cut=null;return null; }
    cut.last=frame;
    if (self.hitStop>0) return null;
    const dir=cut.dir;
    const delta=(foe.x-self.x)*dir;
    if (self.grounded) {
      if (cut.route===longCut && age<=3 && walkable.has(self.state) && !self.buffControls?.jumpBlock &&
          !self.buffControls?.dashBlock && !unavailable(foe) && !guarded(foe) && still(foe) &&
          self.lineId===cut.deck && foe.lineId===cut.deck && delta>=310 && delta<=430 &&
          (age<3 || self.state==='RSI_DASH')) return keysFor(cut.route[age],dir);
      cut=null;
      if (frame-lastHit<24 && foe.grounded && foe.state.includes('DAMAGE') &&
          !guarded(foe) && Math.abs(delta)<245 && !previous.includes('Z') &&
          !self.canNotAttackTime && !held.some(k=>!movement(k))) return [direction(Math.sign(foe.x-self.x)||dir),'Z'];
      return null;
    }
    if (/JUMP_COMBO_Z/.test(self.state)) {
      if (delta<35) return ['DOWN'];
      return ['DOWN',direction(dir)];
    }
    if (!air.has(self.state) || guarded(foe) || unavailable(foe) || delta<50 || delta>500 ||
        !foe.grounded || foe.lineId!==cut.deck || age>=cut.route.length) { cut=null;return null; }
    return keysFor(cut.route[age],dir);
  }
  function keys(self,foe,map,frame,previous,held,events,opener) {
    if (last!==frame-1) reset();
    last=frame;
    for(const e of events)if(e.type==='hit' && e.actorId===self.id && e.targetId===foe.id && e.amount>0)lastHit=frame;
    if (cut) {
      const continuation=follow(self,foe,frame,previous,held);
      if (continuation!==null) return continuation;
    }
    const dx=foe.x-self.x,side=Math.sign(dx),gap=Math.abs(dx),dz=Math.abs(foe.z-self.z);
    const free=side && !unavailable(self) && !unavailable(foe) && self.grounded &&
      walkable.has(self.state) && self.skillId==null && !self.hitStop && !foe.hitStop &&
      !self.buffControls?.dashBlock && !self.buffControls?.attackBlock && dz<42;
    // Shadow Step is a live escape. Read the exit before chasing its old direction.
    wait=free && !foe.state.startsWith('RSI_SHADOW_STEP') && still(self) && !held.length && Math.abs(self.vx)<3 ? wait+1 : 0;
    const rush=slope.keys(self,foe,map,frame,previous,held,wait,
      skill=>reserveCast(self,skill,skillAvailability,previous));
    if (rush!==null) return rush;
    if (escape) {
      const move=opener===null && held.every(movement) && passBelow(escape,self,foe,frame,previous);
      if (move) return move;
      escape=null;
    }
    if (!free || frame-lastHit<=24) return opener;
    const trade=contest(self,foe,side,gap,previous,held,skillAvailability);
    if (trade) return trade;
    if (opener!==null) return opener;
    const key=direction(side),risk=guarded(foe);
    const mobile=held.every(movement);
    if ((wait>=5 || wait && self.invincible) && !previous.includes('DOWN') && !previous.includes('UP')) {
      escape=underpass(self,foe,map,side,gap);
      if (escape) {
        escape.start=frame;
        return escape.dropping?['DOWN']:[key];
      }
    }
    if (mobile && !risk && frame>=retry && !self.buffControls?.jumpBlock && self.canNotJumpTime<=0 &&
        !previous.includes('UP') && !previous.includes('Z') && !self.canNotAttackTime &&
        foe.grounded && walkable.has(foe.state) && !foe.skillId && !foe.inputLock &&
        self.lineId===foe.lineId && self.facing===side && Math.abs(foe.vx)<570 &&
        !held.includes('DOWN') && !held.includes(direction(-side)) && !held.includes('UP') &&
        gap>=155 && gap<=420 && runway(self,map,side)>Math.max(gap,320)) {
      const dash=self.state==='RSI_DASH',rf=self.professionId==='RF';
      const approach=gap+foe.vx*side*(rf ? .26 : .18);
      let route=null;
      if (still(self) && still(foe) && !previous.includes(key) && gap>=380 && gap<=418) route=longCut;
      else if (dash && approach>=155 && approach<=(rf?390:303))route=running;
      else if (!dash && (still(self)||self.state==='RSI_WALK') &&
          approach>=(self.professionId==='LK'?160:210) && approach<380) {
        if (approach>305 && Math.abs(foe.vx)<160 && !previous.includes(key))route=cross;
        else route=approach<255 || turn%2 ? drop:quick;
      }
      if (route) {
        cut={start:frame,last:frame,dir:side,deck:foe.lineId,target:foe.id,route};
        retry=frame+49;turn++;
        return keysFor(route[0],side);
      }
    }
    // The high-deck V jump waits for both landing lanes to clear. Leave
    // that controller enough time to issue its first direction edge.
    const patience=foe.superArmor && foe.grounded && still(foe) && self.y-foe.y>=450 ? 18 : 5;
    if (wait<patience || gap<175 || !mobile || !map?.lines || foe.invincible || foe.forceInvincible>0) return null;
    // Off a ledge, keep the height advantage until there is a real catch.
    // If the floor is too short to run, step toward the wider side instead.
    const high=self.y-foe.y>140;
    const winning=self.superArmor && protection(self)>Math.max(.45,protection(foe)+.25);
    const close=(!risk || winning) && !high || gap>780;
    const toward=retreatArc(map,self,side)?.reach??0,away=retreatArc(map,self,-side)?.reach??0;
    const go=close && toward>110 ? side : away>115 ? -side : toward>155 && gap>510 ? side : 0;
    if (!go && (high || risk && !foe.grounded)) {
      if (toward>135 && high && self.y-foe.y>=200) return [key];
      if (!self.buffControls?.jumpBlock && self.canNotJumpTime<=0 &&
          !previous.includes('UP') && !foe.skillId && !foe.worldStop && gap>220) return ['UP'];
    }
    if (!go) {
      // Below an armored runner on the next deck, keep a retreat lane.
      // A vertical hop here would rise straight through the opponent.
      if (risk && foe.grounded && foe.y-self.y>=185 && foe.y-self.y<=340 &&
          away<115 && toward>240 && gap>335) return [key];
      // Backed up against the edge. A neutral hop keeps the platform and
      // avoids spending a movement skill solely to break a stationary wait.
      if (risk && away<115 && toward>240 && !self.buffControls?.jumpBlock &&
          self.canNotJumpTime<=0 && !previous.includes('UP') && !high && foe.grounded &&
          !foe.skillId && foe.y<=self.y+18) return ['UP'];
      return null;
    }
    if (go===side && gap<245 && !risk && !high && self.lineId===foe.lineId &&
        self.facing===side && !previous.includes('Z') && !self.canNotAttackTime) return [key,'Z'];
    return [direction(go)];
  }
  return {keys,reset};
}
