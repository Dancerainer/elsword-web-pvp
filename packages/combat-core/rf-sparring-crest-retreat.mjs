import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const edge=(line,sign)=>(sign>0 ? line.end : line.start)[0];
const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8;
const inLane=(line,z)=>line.end[0]>line.start[0] &&
  Math.abs(line.start[2]-z)<=30 && Math.abs(line.end[2]-z)<=30;

// RF's running jump clears about 780 units on this grade. Leave a runway
// below the slope and a reachable shelf beyond it, in the same depth lane.
function escapeRoute(self,map,away) {
  const crest=map.lines.find(line=>line.lineId===self.lineId);
  if (!flat(crest) || !inLane(crest,self.z)) return null;
  const lip=edge(crest,away);
  if ((lip-self.x)*away<130 || (lip-self.x)*away>460) return null;
  const ramp=joinedFloor(map,crest,away);
  const deck=ramp && joinedFloor(map,ramp,away);
  if (!flat(deck) || !inLane(ramp,self.z) || !inLane(deck,self.z)) return null;
  const drop=self.y-deck.start[1], end=edge(deck,away);
  if (drop<120 || drop>200 || ramp.end[0]-ramp.start[0]<drop*2.5) return null;
  const landing=lip+690*away;
  const room=(end-landing)*away;
  if (room<250 || room>405 || (landing-edge(deck,-away))*away<90 ||
      surfaceBelow(map,landing,self.y+160,self.z,35)!==deck) return null;
  const shelf=map.lines.find(line=>{
    if (!flat(line) || !inLane(line,self.z)) return false;
    const rise=line.start[1]-deck.start[1], overlap=(end-edge(line,-away))*away;
    return rise>=180 && rise<=280 && overlap>=20 && overlap<=130 &&
      (edge(line,away)-end)*away>=250;
  });
  if (!shelf || surfaceBelow(map,end+80*away,deck.start[1]+340,self.z,35)!==shelf) return null;
  return {crest:crest.lineId,deck:deck.lineId,lip,end,away,key:away>0?'RIGHT':'LEFT'};
}

export function createRfCrestRetreat() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,tick,previous) {
    const away=Math.sign(self.x-foe.x);
    if (!map?.lines || !foe.superArmor || !away || Math.abs(foe.z-self.z)>35 ||
        self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
        self.canNotJumpTime>0 || self.manaBreak?.pendingDown) return reset();
    if (!route) {
      // Spend the roll's remaining protection on the dash, not on a trade.
      if (!self.grounded || self.state!=='RSI_WAIT' || !(self.forceInvincible>0) ||
          !foe.grounded || self.y-foe.y<100 || Math.abs(foe.x-self.x)<900 ||
          !(self.hp<=self.hpMax*.32 || self.buffs?.some(b=>b.templateId===78 && b.sourceActorId===foe.id))) return null;
      route=escapeRoute(self,map,away);
      if (!route) return null;
      route.start=route.last=tick;
      return [route.key];
    }
    if (tick!==route.last+1 || tick-route.start>80 || away!==route.away ||
        Math.abs(foe.x-self.x)<500) return reset();
    route.last=tick;
    const {key,lip,end}=route;
    if (!self.grounded) {
      if (self.state!=='RSI_DASH_JUMP' || self.vx*away<=0) return reset();
      // Let the normal air controller brake the second jump onto the shelf.
      if (route.rebound && (end-self.x)*away<290) return reset();
      return [key];
    }
    if (self.lineId===route.crest && !route.launched) {
      if (!['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state)) return reset();
      if (tick===route.start+1) return [];
      if ((lip-self.x)*away>90) return [key];
      if ((lip-self.x)*away<72) return reset();
      route.launched=true;
    } else if (self.lineId===route.deck && route.launched && !route.rebound) {
      if ((end-self.x)*away<220 || (end-self.x)*away>425) return reset();
      route.rebound=true;
    } else return reset();
    if (self.state!=='RSI_DASH' || self.facing!==away || previous.includes('UP')) return reset();
    return [key,'UP'];
  }
  return {keys,reset};
}
