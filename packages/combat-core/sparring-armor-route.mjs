import {clearDropDeck,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {pairedHopKeys,protection,raisedExit,retreatArc} from './sparring-armor-standoff.mjs';

const horizontal=dir=>dir>0?'RIGHT':'LEFT';
const waiting=a=>a.grounded && (a.state==='RSI_WAIT'||a.state==='ESSI_SWORD_WAIT') && Math.abs(a.vx)<2;
const edge=(line,dir)=>dir>0?line.end:line.start;
const length=(line,dir,a)=>Math.hypot(edge(line,dir)[0]-a.x,edge(line,dir)[2]-a.z);
const flat=l=>normalFloor(l)&&Math.abs(l.end[1]-l.start[1])<8;
const straight=l=>normalFloor(l)&&Math.abs(l.end[2]-l.start[2])<25;

// Armor retreats brake on a short segment. A connected route may
// still lead to a ramp, or to a safe drop at the end of the bend.
function escapeRoute(self,foe,map,dir,gap) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || length(floor,dir,self)>130 ||
      surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor) return null;
  const path=retreatArc(map,self,dir);
  if (!path || gap<170 || gap>820) return null;
  const level=gap<=520 && Math.abs(self.y-foe.y)<=8;
  const toward=retreatArc(map,self,-dir);
  if (!toward) return null;
  // LK can take the upper tangent with a neutral jump and a late turn.
  if (self.professionId==='LK') {
    if (!level || path.lines.size!==1 || path.reach<45 || straight(floor) || Math.abs(self.z-foe.z)<100 ||
        !foe.grounded ||
        ![...toward.lines].some(l=>l.lineId===foe.lineId)) return null;
    const high=raisedExit(map,floor,dir,280);
    if (!high || Math.abs(high.end[2]-high.start[2])<90 || high.start[1]-self.y>250) return null;
    return {dir,deck:high,mode:'lift'};
  }
  // Retreat only when GM would lose the armor trade. Validate the
  // entire ramp or the landing across the drop before committing.
  if (path.lines.size<2 || path.reach<320 || protection(self)>=protection(foe)) return null;
  const [first,ramp,top]=path.lines;
  if (level && straight(first) && straight(ramp) && straight(top) && flat(top) &&
      top.start[1]-self.y>=120 && top.start[1]-self.y<=180 &&
      top.end[0]-top.start[0]>=450 && Math.abs(self.z-foe.z)<25 &&
      (foe.lineId??foe.lastTouchLineId)===self.lineId) return {dir,mode:'climb',deck:top,lines:path.lines};
  if (path.reach>620 || Math.abs(self.z-foe.z)<100) return null;
  const other=foe.lineId??foe.lastTouchLineId;
  const upper=raisedExit(map,[...toward.lines].at(-1),-dir,280);
  const onLane=level && foe.grounded && [...toward.lines].some(l=>l.lineId===other);
  if (!onLane && (!upper || upper.lineId!==other)) return null;
  const tail=[...path.lines].at(-1);
  if (!straight(tail) || ![...path.lines].every(flat)) return null;
  const lower=clearDropDeck(map,tail,dir,365,30);
  if (!straight(lower) || !flat(lower) || self.y-lower.start[1]<190 || self.y-lower.start[1]>250) return null;
  return {dir,mode:'drop',deck:lower,lines:path.lines};
}

// Once on a sheltered platform, feint without stepping back off the
// lip. Re-check the end of the floor before each direction change.
function pace(self,foe,map,dir,gap){
  if (gap<670 || gap>1600 ||
      !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK','RSI_JUMP_UP','RSI_JUMP_DOWN',
        'RSI_JUMP_LANDING','RSI_DASH_JUMP_POWER_LANDING','RSI_DASH_JUMP_LANDING'].includes(foe.state) ||
      self.lineId===foe.lineId) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(floor) || surfaceBelow(map,self.x,self.y+20,self.z,25)!==floor) return null;
  const room=length(floor,dir,self),back=length(floor,-dir,self);
  if (Math.min(room,back)<4 || Math.max(room,back)<145) return null;
  // The dash lead of a V jump needs more room than a neutral takeoff.
  const step=room>back?dir:-dir;
  return {mode:'pace',floor,dir,step,hop:!straight(floor) && Math.max(room,back)>225?{dir:step}:null};
}

export function createArmorRoute(){
  let run,last,count=0,home;
  function cancel(){run=null;count=0;return null;}
  function reset(){home=null;last=null;return cancel();}
  function keys(self,foe,map,frame,previous,held){
    if (!self.superArmor || !foe.superArmor) return reset();
    if (frame!==last+1 || (home && home.map!==map)) reset();
    last=frame;
    if (!map?.lines ||
        !['GM','LK'].includes(self.professionId) || foe.professionId===self.professionId ||
        !['GM','LK'].includes(foe.professionId) || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.invincible || self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return cancel();
    const dir=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z),away=horizontal(dir);
    if (!run) {
      if (!dir || !waiting(self) || previous.length || held.length ||
          self.canNotJumpTime>0 || protection(foe)<.35) return cancel();
      // Preserve deliberate release frames in queued commands and dash cancels.
      if (++count<5) return null;
      const route=(self.facing===dir && protection(foe)>=1 && protection(self)>=1 &&
        escapeRoute(self,foe,map,dir,gap)) || (self.lineId===home?.id && pace(self,foe,map,dir,gap));
      if (!route) return cancel();
      run={...route,map,start:frame};
      if (route.deck) home={map,id:route.deck.lineId};
      if (route.hop) return [horizontal(route.hop.dir)];
      return (route.mode==='lift' || route.mode==='pace')?['UP']:[away];
    }
    const age=frame-run.start;
    if (map!==run.map || run.dir!==dir || age>80 ||
        self.state.startsWith('RSI_DAMAGE_')) return cancel();
    if (run.mode==='pace') {
      if (run.hop) {
        if ((self.lineId??self.lastTouchLineId)!==run.floor.lineId || gap<560) return cancel();
        return pairedHopKeys(run.hop,self,age,previous) ?? cancel();
      }
      if (self.grounded || age>8 || gap<560 || self.lastTouchLineId!==run.floor.lineId) return cancel();
      if (age===4) return ['DOWN'];
      if (age===5 && self.downForce) return [horizontal(-run.step),'UP'];
      if (age>4) return cancel();
      return [horizontal(run.step)];
    }
    if (run.mode==='lift'){
      if (self.grounded || self.lastTouchLineId===run.deck.lineId || age>18) return cancel();
      if (age===18) return ['DOWN'];
      return [away];
    }
    if (age===1) return [];
    if (run.mode==='drop' && !self.grounded) {
      run.fell??=age;
      return age-run.fell<4?[away]:cancel();
    }
    if (!self.grounded || ![...run.lines].some(l=>l.lineId===self.lineId)) return cancel();
    if (run.mode==='climb' && self.lineId===run.deck.lineId && length(run.deck,-dir,self)>=160) return cancel();
    return [away];
  }
  return {reset,keys};
}
