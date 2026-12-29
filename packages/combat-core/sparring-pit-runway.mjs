import {clearRunway,pairedHopKeys} from './sparring-armor-standoff.mjs';
import {BUNGEE_WAIT,isBungee,midpoint} from './map-mechanics.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {STANDUP_INPUT_STATES} from './standup-policy.mjs';

// Keep the same margin as the natural RF wake-up. Where the normal
// escape chose a roll toward the pit, leave the direction unpressed.
export const standupRollRunway=700;
const keyFor=sign=>sign>0?'RIGHT':'LEFT';
const flat=line=>normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
  Math.abs(line.start[2]-line.end[2])<=25 && line.end[0]>line.start[0];
function lip(self,map,sign) {
  if (!map?.lines || self.lineId==null) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor)) return null;
  const limit=floor[sign>0?'end':'start'][0],room=(limit-self.x)*sign;
  if (room<0 || room>standupRollRunway) return null;
  const pit=surfaceBelow(map,limit+sign*40,self.y+22,self.z,35);
  if (!isBungee(pit)) return null;
  return {limit,room,pit};
}

function safeRise(self,map,held) {
  if (!STANDUP_INPUT_STATES.has(self.state) || !self.grounded || held.length!==1 ||
      !['LEFT','RIGHT'].includes(held[0])) return null;
  const sign=held[0]==='RIGHT'?1:-1;
  const danger=lip(self,map,sign);
  return danger && danger.room<standupRollRunway ? [] : null;
}

// Once a fighter falls into a pit, their current location is no longer
// the pursuit target. Jump to the deck they will return to while there
// is still runway on the near side.
// A protected GM in the pit can remain armored through the return to
// the bridge. Allow for the teleport destination, not the pit bottom.
// Move away before each reversal when close. Alternate directions
// across the side deck when there is already room for the return.
function lowerDeckHops() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,held,id) {
    if (self.professionId!=='RF' || foe.professionId!=='GM' || !map?.lines ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.inputLock>0 || self.worldStop>0 || self.hitStop>0 || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.buffControls?.jumpBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE') ||
        held.some(k=>k!=='LEFT' && k!=='RIGHT')) return reset();
    const life=foe.buffs?.find(b=>b.templateId===542)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (!(life>0 && foe.superArmor)) return reset();
    if (!run) {
      if (id==null || previous.length || held.length || !self.grounded ||
          self.state!=='RSI_WAIT' || Math.abs(self.vx)>5 || self.canNotJumpTime>0) return null;
      const pit=map.lines.find(l=>l.lineId===id);
      if (!isBungee(pit)) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const bridge=map.lines.find(l=>l.lineId===pit.nativeFields?.TELEPORT_LINE);
      if (!flat(deck) || !flat(bridge) || deck===bridge || bridge.start[1]-self.y<180 ||
          Math.min(self.x-deck.start[0],deck.end[0]-self.x)<310) return null;
      const dx=midpoint(bridge)[0]-self.x;
      const stride=Math.min(44,Math.floor((Math.round(60*life)-3)/4));
      if (Math.abs(dx)<1080 || stride<24 ||
          (Math.abs(dx)<1900 && (dx>0?self.x-deck.start[0]:deck.end[0]-self.x)<1350)) return null;
      run={map,id,start:tick,deck,bridge,wide:Math.abs(dx)>=1900,dir:-Math.sign(dx),stride};
    }
    const {deck,bridge,dir,stride,start}=run;
    const age=tick-start,slot=age%stride;
    if (map!==run.map || age>=4*stride || (id!==run.id && (foe.grounded?foe.lineId:foe.lastTouchLineId)!==bridge.lineId) ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==deck.lineId ||
        (id==null && Math.abs(self.x-foe.x)<950) || self.x-deck.start[0]<120 || deck.end[0]-self.x<120) return reset();
    if (slot===0) run.hop={dir:!run.wide || Math.floor(age/stride)%2===0?dir:-dir};
    if (slot<17) return pairedHopKeys(run.hop,self,slot,previous) ?? reset();
    if (!self.grounded) return reset();
    return slot<stride-1 ? [keyFor(run.hop.dir)] : [];
  }
  return {reset,keys};
}

export function createPitRunway() {
  const lower=lowerDeckHops();
  let jump,hop,last,wait=0;
  function reset(){lower.reset();jump=hop=null;wait=0;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (tick!==last+1) reset();
    last=tick;
    const rise=safeRise(self,map,held);
    if (rise!=null) {reset();return rise;}
    const id=foe.mapMechanics?.bungeeLineId;
    const below=lower.keys(self,foe,map,tick,previous,held,id);
    if (below!==null) return below;
    if (id==null || !map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.manaBreak?.pendingDown || self.manaBreak?.active) return reset();
    if (jump) {
      const {start,from,sign,target}=jump;
      if (jump.map!==map || id!==jump.id || tick-start>50 || self.grounded || self.lastTouchLineId!==from ||
          !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)) return reset();
      return (target-self.x)*sign>0?[keyFor(sign)]:[];
    }
    if (hop) {
      if (hop.map!==map || id!==hop.id || (self.grounded?self.lineId:self.lastTouchLineId)!==hop.deck ||
          self.buffControls?.dashBlock || Math.abs(self.x-hop.x)>215) return reset();
      return pairedHopKeys(hop,self,tick-hop.start,previous) ?? reset();
    }
    // Give the previous double tap time to clear. On the return deck
    // reserve one complete V before the teleported fighter can arrive.
    if (held.length===0 && previous.length===0 && self.grounded && Math.abs(self.vx)<5 &&
        (self.state==='RSI_WAIT'||self.state==='ESSI_SWORD_WAIT') &&
        !self.buffControls?.dashBlock && !(self.canNotJumpTime>0) &&
        foe.mapMechanics.bungeeElapsed<BUNGEE_WAIT-.38) {
      if (++wait<15) return null;
      const pit=map.lines.find(line=>line.lineId===id);
      if (!isBungee(pit) || pit.nativeFields?.TELEPORT_LINE!==self.lineId) return reset();
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      if (!flat(deck)) return reset();
      const gap=midpoint(deck)[0]-self.x;
      const dir=Math.abs(gap)>810 ? Math.sign(gap) : -Math.sign(gap);
      if (!dir || !clearRunway(self,map,dir,225)) return reset();
      hop={dir,x:self.x,id,deck:self.lineId,start:tick,map};
      wait=0;
      return pairedHopKeys(hop,self,0,previous);
    }
    wait=0;
    if (!self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 || previous.includes('UP') ||
        self.vx*self.facing<500 || foe.mapMechanics.bungeeElapsed>BUNGEE_WAIT-.55) return null;
    const sign=self.facing,hazard=lip(self,map,sign);
    if (!hazard || hazard.room>375 || hazard.pit.lineId!==id) return null;
    const deck=map.lines.find(l=>l.lineId===hazard.pit.nativeFields?.TELEPORT_LINE);
    const target=hazard.limit+sign*160;
    if (!flat(deck) || Math.abs(deck.start[1]-self.y-260)>30 ||
        surfaceBelow(map,target,self.y+330,self.z,30)!==deck ||
        surfaceBelow(map,self.x+sign*295,self.y+330,self.z,30)!==deck) return null;
    jump={id,map,start:tick,from:self.lineId,sign,target};
    return [keyFor(sign),'UP'];
  }
  return {reset,keys};
}
