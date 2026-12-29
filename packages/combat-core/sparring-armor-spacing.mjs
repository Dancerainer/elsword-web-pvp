import {isPortal} from './map-mechanics.mjs';
import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';
import {clearRunway,pairedHopKeys,raisedExit,retreatArc} from './sparring-armor-standoff.mjs';

const direction=d=>d>0?'RIGHT':'LEFT';
const still=p=>p.grounded && (p.state==='RSI_WAIT'||p.state==='ESSI_SWORD_WAIT') && Math.abs(p.vx)<2;
const mobile=p=>still(p)||p.state==='RSI_WALK'||p.state==='RSI_DASH';

// A bend can separate the actors in depth while keeping them on one
// walkable path. Take the step at the exit before the pursuer closes.
function findEscapeShelf(self,foe,map,dir,gap,anticipate=false) {
  if (!dir || !foe.grounded || foe.facing!==dir || (!anticipate && foe.vx*dir<250) ||
      gap<540 || gap>1800 ||
      Math.abs(self.y-foe.y)>150 || !mobile(foe)) return null;
  const lane=retreatArc(map,self,dir),back=retreatArc(map,self,-dir);
  if (!lane || lane.reach<95 || lane.reach>740 ||
      ![...(back?.lines??[])].some(l=>l.lineId===foe.lineId)) return null;
  const end=[...lane.lines].at(-1);
  const top=raisedExit(map,end,dir);
  if(top && lane.reach<=460 && Math.abs(self.z-foe.z)>120)return {top,lines:lane.lines,dir};
  const edge=dir>0?end.end:end.start;
  if(Math.abs(edge[2]-self.z)>25 || Math.abs(self.z-foe.z)>25 ||
     Math.abs(end.start[1]-end.end[1])>8 || lane.reach<240)return null;
  const at=dx=>surfaceBelow(map,edge[0]+dir*dx,edge[1]+340,edge[2],20);
  const shelf=at(130);
  if(!normalFloor(shelf)||Math.abs(shelf.start[1]-shelf.end[1])>8||
     shelf.start[1]-edge[1]<210 || shelf.start[1]-edge[1]>260 ||
     at(15)!==shelf||at(365)!==shelf)return null;
  return {top:shelf,lines:lane.lines,dir,straight:true};
}

// The bend may have only a few hundred units of runway on the
// outside while both hops still fit along the tangent of the floor.
function bendFootwork(self,foe,map,side,gap){
  if (!side || foe.professionId!=='LK' || !foe.grounded || foe.skillId!=null ||
      !(self.mp<1.2*self.manaBreak?.minimumCharge))return null;
  const above=foe.y-self.y,away=foe.vx*side< -650 && foe.facing===-side;
  const high=self.professionId==='GM' && above>460 && above<635 && gap<820 && Math.abs(self.z-foe.z)<760;
  const far=self.professionId==='RF' && Math.abs(self.z-foe.z)>=190 && gap>=870 && Math.abs(above)<190 &&
    (away || gap>=1250 && foe.vx*side<=0);
  if(!high && !far)return null;
  const lane=retreatArc(map,self,side,.46),back=retreatArc(map,self,-side,.46);
  if(!lane || !back || Math.min(lane.reach,back.reach)<140 || Math.max(lane.reach,back.reach)<300)return null;
  const [floor]=lane.lines;
  if(Math.abs(floor.end[2]-floor.start[2])<150 ||
       Math.abs(floor.end[2]-floor.start[2])<.65*(floor.end[0]-floor.start[0]))return null;
  const dir=lane.reach>=310 ? side : -side;
  return {dir,hop:true,bend:new Set([...lane.lines,...back.lines]),high};
}

// Keep a gap on connected inclines even when the camera projects the
// opponent onto a different lane. Only move toward a verified support.
function followBend(self,foe,map,dir,gap) {
  if(!dir || !foe.grounded || !mobile(foe) || gap<475 || gap>1850 ||
     Math.abs(self.z-foe.z)<190 || Math.abs(foe.y-self.y)>190) return null;
  const path=retreatArc(map,self,dir,.46);
  if(!path || path.reach<520 || ![...(retreatArc(map,self,-dir,.46)?.lines??[])].some(l=>l.lineId===foe.lineId))
    return null;
  if (gap>1100 || foe.facing!==dir)return {dir,width:7,grade:.46};
  return {dir,arc:path.lines};
}

// Clear the projected drop zone before the chaser leaves an upper
// deck. On a descending bend require room for both jumps, including
// a raised continuation when the lower lane is too short.
function escapeJumps(self,foe,map,side,gap,left) {
  if(!side || !foe.grounded || Math.abs(self.z-foe.z)>=110)return null;
  if(left>=1 && gap>=180 && gap<=520 && foe.y-self.y>=540 && foe.y-self.y<=820 &&
      foe.vx*side>=400 && Math.abs(self.z-foe.z)<35){
    const lane=retreatArc(map,self,side);
    const clear=d=>surfaceBelow(map,self.x+side*d,self.y+420,self.z,20)?.lineId===self.lineId;
    if(lane?.reach>=1450 && [0,225,410,650].every(clear))return {dir:side,jumpLane:lane.lines};
  }
  const overhead=gap<=280 && foe.y-self.y>=210 && foe.y-self.y<=400 && still(foe);
  const closing=gap>=410 && gap<=960 && foe.vx*side>600 && Math.abs(foe.y-self.y)<145;
  if(!overhead && !closing)return null;
  const lane=retreatArc(map,self,side,.46);
  if(!lane || lane.reach<940 || lane.lines.size<2)return null;
  const floors=[...lane.lines];
  const near=side>0?'start':'end';
  if(!floors.some(l=>(l.start[1]-l.end[1])*side>=80 &&
      (l===floors[0] || Math.hypot(l[near][0]-self.x,l[near][2]-self.z)<230)))return null;
  if(lane.reach<1450 && !raisedExit(map,floors.at(-1),side,320))return null;
  if(closing && ![...(retreatArc(map,self,-side,.46)?.lines??[])].some(l=>l.lineId===foe.lineId))return null;
  return {dir:side,jumpLane:lane.lines};
}

// A V hop follows the tangent of a diagonal deck. Test the support
// at the actual projected depths of both landings and the turn.
function diagonalHop(self,foe,map,dir) {
  if (self.y-foe.y<225 || !dir || (!foe.grounded && foe.vy>0 && self.y-foe.y<345))return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if(!normalFloor(floor))return null;
  const x=floor.end[0]-floor.start[0],z=floor.end[2]-floor.start[2],length=Math.hypot(x,z);
  if (Math.abs(z)<100 || x<=0 || Math.abs(floor.end[1]-floor.start[1])>6)return null;
  const ok=d=>surfaceBelow(map,self.x+d*x/length,self.y+190,self.z+d*z/length,20)===floor;
  if(![-115,0,110,190].every(d=>ok(d*dir)))return null;
  return {dir,hop:true,floor};
}

function feintOnDeck(self,foe,map,dir,gap) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!dir || !normalFloor(floor)) return null;
  const above=self.y-foe.y;
  const receding=self.professionId==='LK' && foe.grounded && above>=300 && gap<720 && foe.vx*dir< -750;
  const ledge=above>=215 && (receding || still(foe) || above>550 && foe.inputLock>0 ||
      !foe.grounded && above>=280 && foe.vy<0 && gap>210 || above>=420 && mobile(foe));
  if (!ledge && (gap<970 || !mobile(foe) || foe.facing!==dir || Math.abs(self.z-foe.z)>100)) return null;
  const path=retreatArc(map,self,dir),opposite=retreatArc(map,self,-dir);
  if (!path || !opposite) return null;
  const free=path.reach,back=opposite.reach;
  // The first dash must stay clear of the lip and its return needs
  // support behind the starting point. Keep the close high ground.
  const hop=free>=170 && back>=110 && clearRunway(self,map,dir,155) &&
      surfaceBelow(map,self.x,self.y+190,self.z,20)===floor;
  if (hop && (ledge || gap>1150)) return {dir,hop,floor};
  const inward=free<120;
  // A short inward step must not meet a funded crossing attack.
  if (inward && (back<150 || !ledge && gap<1200 ||
      foe.mp>=foe.manaBreak?.minimumCharge && foe.facing===dir && !still(foe))) return null;
  const width=Math.min(8,Math.floor(((inward?back:free)-60)/13));
  return width>=4 ? {dir:inward?-dir:dir,width} : null;
}

// The high platform has run out of room. Raven can run off its end
// if the lower lane leads to two successive rises away from Iron Body.
function dropToStairs(self,foe,map,side,gap) {
  if(self.professionId!=='RF' || !side || gap<=420 || gap>=960 ||
      self.y-foe.y<200 || self.y-foe.y>360 || Math.abs(foe.z-self.z)>=75 ||
      !(retreatArc(map,self,side)?.reach<215))return null;
  const below=d=>surfaceBelow(map,self.x+side*d,self.y+30,self.z,25);
  const lower=below(380);
  if(!normalFloor(lower) || self.y-lower.start[1]<210 || self.y-lower.start[1]>370 ||
      ![280,560,700].every(d=>below(d)===lower))return null;
  const middle=raisedExit(map,lower,side,320);
  if(!middle || !raisedExit(map,middle,side,320))return null;
  return {dir:side,lower,middle,origin:self.lineId};
}

function climbAfterDrop(r,self,foe,frame,previous) {
  const age=frame-r.start,key=direction(r.dir);
  if(age>105 || foe.skillId!=null || self.downForce)return null;
  if(r.secondJump!=null)return !self.grounded && self.state==='RSI_DASH_JUMP' ?
    (frame-r.secondJump<9?[key]:[]):null;
  if(r.launch!=null){
    if(!self.grounded)return self.state==='RSI_DASH_JUMP' ? (frame-r.launch<12?[key]:[]):null;
    if(self.lineId!==r.middle.lineId || (foe.x-self.x)*r.dir>0 && foe.y>=self.y-120)return null;
    r.landed??=frame;
    if(frame-r.landed>18)return null;
    if(self.state==='RSI_DASH' && self.facing===r.dir && !(self.canNotJumpTime>0)){
      r.secondJump=frame;
      return [key,'UP'];
    }
    if(self.state==='RSI_DASH_JUMP_LANDING' && self.animationTime<.08)return [];
  }else if(self.grounded && self.lineId===r.lower.lineId){
    const edge=r.dir>0?r.lower.end:r.lower.start;
    if(self.state==='RSI_DASH' && self.facing===r.dir && !(self.canNotJumpTime>0) && Math.abs(edge[0]-self.x)<=290){
      r.launch=frame;
      return [key,'UP'];
    }
  }else if(age>35 || self.grounded && self.lineId!==r.origin)return null;
  return age===1 || self.state==='RSI_WALK' && previous.includes(key) ? []:[key];
}

// A distant chaser may be facing away or airborne. Keep the feint on
// supported ground and avoid turning inward under a rising opponent.
function guardedShuffle(self,foe,map,side,gap) {
  if(!side || foe.skillId!=null || foe.vy>0 || gap<1230 && self.y-foe.y<540 || self.y<foe.y-20)return null;
  const path=retreatArc(map,self,side,.46),back=retreatArc(map,self,-side,.46);
  if(!path || !back || (self.y-foe.y<200 && Math.abs(foe.z-self.z)>220 && path.reach>140))return null;
  const dir=path.reach<180 ? -side : side;
  if(dir!==side && self.y-foe.y<540 && (gap<1300 || foe.vx*side>400 && gap<1550))return null;
  const free=dir===side?path.reach:back.reach;
  if(free<135)return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  // Do not turn into a nearby ascent on a diagonal. Only the tangent
  // check above verifies the whole path on that kind of landing.
  if(!normalFloor(floor) || dir!==side && Math.abs(floor.end[2]-floor.start[2])>35)return null;
  const hop= Math.abs(floor.end[1]-floor.start[1])<8 &&
      Math.abs(floor.end[2]-floor.start[2])<35 && (dir===side?gap>=1180:gap>1460) &&
      [180,80,0,-125].every(x=>surfaceBelow(map,self.x+dir*x,self.y+190,self.z,30)===floor);
  if(hop)return {dir,hop,floor};
  return {dir,width:Math.min(7,Math.floor((free-55)/13)),grade:.46};
}

// A rich opponent can close a grounded gap under temporary armor even
// without Iron Body. Follow a connected exit or climb out of the corner.
function fundedExit(self,foe,map,side,gap) {
  if(!side || gap<370 || gap>1350 || !foe.superArmor || foe.facing!==side ||
      Math.abs(self.y-foe.y)>195 || Math.abs(self.z-foe.z)>35 ||
      !(foe.vx*side>250 || foe.skillId!=null))return null;
  const lane=retreatArc(map,self,side,.46);
  const from=foe.lineId??foe.lastTouchLineId;
  if(!lane || ![...(retreatArc(map,self,-side,.46)?.lines??[])].some(l=>l.lineId===from))return null;
  if(lane.reach>=520 && gap<1150 && foe.grounded)return {dir:side,arc:lane.lines,escape:true};
  if(lane.reach>=150 || gap<680 || foe.skillId!=null)return null;
  const rise=landingAbove(map,self);
  if(rise)return {dir:side,rise};
  return null;
}

// A rising chase from the lower floor leaves the inside shelf free.
// Reverse the outward tap even when there is still a little room to run.
function gmRisingExit(self,foe,map,side,gap) {
  if (foe.professionId!=='LK' || !side || foe.skillId!=null || foe.grounded ||
      foe.state!=='RSI_JUMP_UP' || foe.vy<=1050 || foe.vx*side<=350 ||
      !(foe.mp<foe.manaBreak?.minimumCharge) || Math.abs(self.z-foe.z)>25 ||
      self.y-foe.y<155 || self.y-foe.y>235 || gap<270 || gap>375) return null;
  const back=retreatArc(map,self,-side);
  const above=d=>surfaceBelow(map,self.x-side*d,self.y+320,self.z,25);
  const top=above(480),below=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (back?.reach>=235 && back.reach<=395 && retreatArc(map,self,side)?.reach<=160 &&
      normalFloor(below) && Math.abs(self.y-below.start[1]-240)<=10 &&
      normalFloor(top) && Math.abs(top.start[1]-top.end[1])<8 &&
      Math.abs(top.start[1]-self.y-240)<=10 && above(0)?.lineId===self.lineId &&
      [370,600,690].every(d=>above(d)===top))
    return {dir:-side,top,lines:back.lines,drops:0};
  return null;
}

// A long Iron Body can cover the landing too. Carry the running jump
// down to a wide deck, then use the connected lower lane if still chased.
function gmLowerLanding(self,map,dir,first) {
  const at=d=>surfaceBelow(map,self.x+dir*d,self.y+35,self.z,25);
  const floor=at(first?910:850);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return null;
  const drop=self.y-floor.start[1];
  if (first) return drop>=300 && drop<=390 && at(780)===floor && at(1020)===floor ? floor : null;
  const path=retreatArc(map,self,dir);
  return drop>=145 && drop<=175 && path?.reach>=1100 && path.lines.has(floor) &&
    at(1020)===floor && path.lines.has(at(810)) ? floor : null;
}

// Cross the climber from the end of a short shelf. Without a break
// in reserve, LK needs to start while the armored jump is still a
// full step below. Keep dash speed only over a broad, flat landing.
function crossToHighDeck(self,foe,map,side,gap) {
  const height=self.y-foe.y;
  const knight=self.professionId==='LK' && foe.professionId==='LK' &&
    self.mp<self.manaBreak?.minimumCharge && foe.mp>=foe.manaBreak?.minimumCharge &&
    foe.state==='RSI_JUMP_UP' && foe.vy>0 && foe.vx*side>350 && height>=240 && height<350;
  const raven=self.professionId==='RF' && height>60 && height<210;
  if((!knight && !raven) || !side || foe.grounded || gap<260 || gap>=575 || Math.abs(self.z-foe.z)>35 ||
      !(retreatArc(map,self,side)?.reach<70))return null;
  const back=retreatArc(map,self,-side);
  if(!back || back.reach<190 || back.reach>320 ||
      surfaceBelow(map,self.x,self.y+370,self.z,25)?.lineId!==self.lineId)return null;
  const above=d=>surfaceBelow(map,self.x-side*d,self.y+310,self.z,25);
  const top=above(525);
  if(!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>8 || top.start[1]-self.y<175 ||
      ![685,830].every(d=>above(d)===top))return null;
  return {dir:-side,top,lines:back.lines,carry:true};
}

// A narrow wall shelf is too short to keep retreating. With little
// Iron Body left, feint above the approach and keep the landing.
// For a long chase, check the runway and its far portal before jumping
// over LK. The portal must lead to a separate depth lane.
function gmWallRoute(self,foe,map,side,gap,left) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if(!normalFloor(floor) || (side>0?floor.nextLine:floor.beforeLine)!==-2 ||
      Math.abs(floor.start[1]-floor.end[1])>6 || Math.abs(floor.start[2]-floor.end[2])>15) return null;
  const room=point=>(self.x-point[0])*side;
  const back=room(side>0?floor.end:floor.start);
  const strip=room(side>0?floor.start:floor.end);
  if(back< -100 || back>0 || strip<160 || strip>305)return null;
  const above=self.y-foe.y;
  const at=(d,h)=>surfaceBelow(map,self.x-side*d,self.y+h,self.z,25);
  if(left<1.35) {
    if(left<1 && above>220 && gap>270 && [-25,0,75].every(d=>at(d,170)===floor))
      return {dir:side,separated:true};
    if(above>425 && gap>630 && foe.grounded && [-25,0,155].every(d=>at(d,170)===floor))
      return {dir:-side,hop:true,floor};
    return null;
  }
  if(left<1.8 || self.downForce || foe.grounded || above<=60 || above>=210 ||
      gap<270 || gap>540 || !['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(foe.state))return null;
  const top=at(525,310);
  if(!normalFloor(top) || top.start[1]-self.y<175 || top.start[1]-self.y>220 ||
      Math.abs(top.start[1]-top.end[1])>8 || Math.abs(top.start[2]-top.end[2])>15 ||
      ![660,840,1050,1210].every(d=>at(d,310)===top)) return null;
  const edge=side>0?top.start:top.end;
  if(room(edge)<1650 || room(edge)>2500)return null;
  const portal=map.lines.find(l=>isPortal(l) &&
    Math.abs((side>0?l.end:l.start)[0]-edge[0])<10 &&
    l.end[0]-l.start[0]>=350 && [l.start,l.end].every(p=>Math.abs(p[2]-self.z)<20 &&
      p[1]-edge[1]>=210 && p[1]-edge[1]<=260));
  const target=portal && map.lines.find(l=>l.lineId===portal.nativeFields?.TELEPORT_LINE);
  if(!normalFloor(target) || Math.abs(target.start[2]-foe.z)<650)return null;
  return {dir:-side,top,lines:new Set([floor]),carry:true,portal};
}

// An outer shelf can leave just enough room to jump back across the
// pursuer. Check the far landing as well as the short takeoff strip.
function crossShelf(self,foe,map,side) {
  if(!side || Math.abs(self.z-foe.z)>=35 || !(retreatArc(map,self,side)?.reach<=160))return null;
  const lane=retreatArc(map,self,-side);
  if(!lane || lane.reach<260 || lane.reach>405)return null;
  const high=d=>surfaceBelow(map,self.x-side*d,self.y+310,self.z,25);
  const top=high(535);
  if(!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>8 || top.start[1]-self.y<205 ||
      high(405)!==top || high(715)!==top || high(0)?.lineId!==self.lineId)return null;
  return {dir:-side,top,lines:lane.lines,carry:true};
}

// A dash off a short stair carries GM past the second lip. Check the
// full descent including the lower floor where she comes to rest.
function descendingExit(self,foe,map,side,gap) {
  if(self.professionId!=='GM' || !side || !foe.grounded || foe.y-self.y<205 ||
      foe.y-self.y>275 || Math.abs(self.z-foe.z)>=35)return null;
  const at=d=>surfaceBelow(map,self.x+side*d,self.y+40,self.z,20);
  const drop=(from,to)=>normalFloor(to) && Math.abs(to.start[1]-to.end[1])<=8 &&
      from-to.start[1]>=210 && from-to.start[1]<=260;
  const reach=retreatArc(map,self,side)?.reach;
  // A knockdown above us gives time to dash off one ledge and keep
  // going on a long, clear strip below the wake-up attack.
  if(gap<180 && foe.state.startsWith('RSI_DAMAGE_DOWN_') && reach>=300 && reach<=420){
    const floor=at(580);
    if(drop(self.y,floor) && at(470)===floor && at(1160)===floor && at(1430)===floor)
      return {dir:side,descend:floor,coast:true};
  }
  if(gap<720 || gap>1110 || foe.vx*side<=250 || !(reach<=130))return null;
  const middle=at(240),lower=at(450),base=at(760);
  if(!drop(self.y,middle) || !drop(middle.start[1],lower) || !drop(lower.start[1],base) ||
      at(155)!==middle || at(325)!==middle || at(535)!==lower || at(655)!==base || at(900)!==base)return null;
  return {dir:side,descend:lower};
}

function landingAbove(map,self) {
  const ledge=surfaceBelow(map,self.x,self.y+315,self.z,25);
  if(!normalFloor(ledge) || ledge.start[1]-self.y<210 || Math.abs(ledge.end[1]-ledge.start[1])>8 ||
      ledge.end[0]-ledge.start[0]<250 ||
      ![-15,15].every(d=>surfaceBelow(map,self.x+d,self.y+330,self.z,25)===ledge))return null;
  return ledge;
}

// On a bend a lower pursuer can dash into a dead end much closer
// than the normal standoff range. Require the actual end of the
// lower deck and enough depth and height to stay out of the lane.
function stalledBelow(self,foe,map,side) {
  if (self.y-foe.y<215 || Math.abs(self.z-foe.z)<245 ||
      self.lineId===foe.lineId || foe.lineId==null) return false;
  const floor=map.lines.find(l=>l.lineId===foe.lineId);
  if (!normalFloor(floor) || (side<0?floor.nextLine:floor.beforeLine)>=0) return false;
  const edge=side<0?floor.end:floor.start;
  return Math.hypot(foe.x-edge[0],foe.z-edge[2])<=25;
}

function higherBend(self,map,side) {
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if(!normalFloor(deck))return null;
  const lip=side<0?deck.start:deck.end;
  if(Math.hypot(lip[0]-self.x,lip[2]-self.z)>285)return null;
  const upper=map.lines.find(l=>{
    if(!normalFloor(l) || Math.abs(l.end[1]-l.start[1])>6)return false;
    const near=side<0?l.end:l.start;
    return near[0]===lip[0] && near[2]===lip[2] && near[1]-self.y>=205 && near[1]-self.y<=250 &&
      Math.hypot(l.end[0]-l.start[0],l.end[2]-l.start[2])>=345;
  });
  return upper ? {dir:side,upper,lip} : null;
}

function lowerRunway(self,map,side) {
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(deck) || Math.abs(deck.end[1]-deck.start[1])>8) return null;
  const lip=(side>0?deck.end:deck.start)[0];
  const room=(lip-self.x)*side;
  if (room<85 || room>200 || surfaceBelow(map,self.x+70*side,self.y+400,self.z,20)!==deck) return null;
  const lower=surfaceBelow(map,lip,self.y,self.z,20);
  if (!normalFloor(lower)) return null;
  const lane=retreatArc(map,{x:lip,z:self.z,lineId:lower.lineId},side);
  if (!lane || lane.reach<1300-room) return null;
  const safe=[250,470,680,900,1100,1300].every(d=>{
    const floor=surfaceBelow(map,self.x+d*side,self.y+400,self.z,20);
    return lane.lines.has(floor) && [floor.start,floor.end].every(
      p=>self.y-p[1]>=200 && self.y-p[1]<=500);
  });
  return safe ? {dir:side,jumpLane:new Set([deck])} : null;
}

// A knight below the outer bend can keep Destruction Rage while climbing.
// Cross onto a supported landing or stay above the approach.
function rageExit(self,foe,map) {
  if (self.professionId!=='RF' || foe.professionId!=='LK' || !foe.superArmor ||
      !still(self) || self.canNotJumpTime>0 || foe.skillId!=null || self.downForce) return null;
  const dir=Math.sign(self.x-foe.x),line=map.lines.find(l=>l.lineId===self.lineId);
  const height=self.y-foe.y;
  if (!dir || !normalFloor(line) || isPortal(line) || height<175 || height>640 ||
      Math.hypot(self.x-foe.x,self.z-foe.z)>730) return null;
  if (foe.state==='ESSI_DESTRUCTION_RAGE') {
    const top=raisedExit(map,line,-dir,335);
    if (top && (self.x-line[dir>0?'start':'end'][0])*dir<250) return {dir:-dir,line};
    const below=surfaceBelow(map,self.x,self.y-30,self.z,20);
    if (normalFloor(below) && self.y-below.start[1]>=430 && self.y-below.start[1]<510 &&
        Math.abs(line.start[2]-line.end[2])<20 && below.end[0]-below.start[0]>=760 &&
        [0,130,250].every(d=>surfaceBelow(map,self.x-dir*d,self.y-30,self.z,20)===below))
      return {dir:-dir,line,feint:true};
  }
  // Stay on the curved deck instead of dropping on top of a funded
  // knight. Check headroom and a continuous lane for the next exit.
  if (foe.grounded || foe.vy>=0 || height<=350 || Math.abs(line.start[2]-line.end[2])<190 ||
      Math.abs(self.z-foe.z)>300 || surfaceBelow(map,self.x,self.y+390,self.z,20)!==line) return null;
  const lane=retreatArc(map,self,dir,.46);
  return lane?.reach>=940 && retreatArc(map,self,-dir,.46)?.reach>=190 ? {dir,line,feint:true} : null;
}

function rageKeys(self,foe,r,age) {
  const k=direction(r.dir);
  if (age>45 || foe.skillId!=null || !foe.superArmor) return null;
  if (r.feint) return age===0?['UP']:null;
  if (age<3) return self.lineId===r.line.lineId && self.grounded ? (age===1?[]:[k]) : null;
  if (age===3) return self.grounded && self.state==='RSI_DASH' ? [k,'UP'] : null;
  return !self.grounded && self.state==='RSI_DASH_JUMP' ? [k] : null;
}

// LK can jump repeatedly under a diagonal shelf while waiting for
// GM to drop into his armor. Stay over the same lower lane. A rising
// dash jump leaves time to feint across the landing. If he has turned
// back on the way down, a full jump covers the next ascent.
function gmUpperFeint(self,foe,map,gap,left) {
  if (self.professionId!=='GM' || foe.professionId!=='LK' || gap>115 ||
      !(self.mp<self.manaBreak?.minimumCharge) || foe.mp<100 || self.canNotJumpTime>0 ||
      !still(self) || foe.grounded || foe.skillId!=null) return null;
  const dir=self.facing,above=self.y-foe.y;
  const rising=left>=1.5 && left<=2.1 && above>=350 && foe.state==='RSI_DASH_JUMP' &&
    foe.vy>500 && foe.vy<1250 && foe.facing===-dir && foe.vx*dir< -400;
  const falling=left>=.8 && left<=1.2 && above>=300 && foe.state==='RSI_JUMP_DOWN' &&
    foe.vy<0 && foe.facing===dir && foe.vx*dir>400;
  if (!rising && !falling) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const below=surfaceBelow(map,self.x,self.y,self.z,25);
  if (!normalFloor(floor) || !normalFloor(below) || below.lineId!==foe.lastTouchLineId ||
      self.y-Math.max(below.start[1],below.end[1])<500 || Math.abs(floor.start[2]-floor.end[2])<100 ||
      Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.min(self.x-floor.start[0],floor.end[0]-self.x)<(rising?75:30) ||
      surfaceBelow(map,self.x,self.y+390,self.z,25)!==floor ||
      !(retreatArc(map,self,-dir)?.reach>=650)) return null;
  return {dir,floor,rising,separated:true,upperFeint:true,x:self.x,z:self.z};
}

function upperTurn(r,self,foe,age) {
  if (age>56 || foe.skillId!=null || foe.y>r.floor.start[1]-180 ||
      (self.grounded?self.lineId:self.lastTouchLineId)!==r.floor.lineId)
    return null;
  if (!self.grounded) {
    const climbing=!r.rising && self.state==='RSI_JUMP_UP';
    return climbing || self.state==='RSI_JUMP_DOWN' ? [] : null;
  }
  if (!r.rising || (!still(self) && self.state!=='RSI_WALK' && self.state!=='RSI_JUMP_LANDING')) return null;
  // Let him cross underneath before taking one step against his
  // approach. Release on the turn so the return stays on the shelf.
  if (self.state==='RSI_JUMP_LANDING' && age<32 && (foe.x-self.x)*r.dir>=0) return [];
  const travel=Math.hypot(self.x-r.x,self.z-r.z);
  if (!r.back && travel>=50) {r.back=true;return [];}
  if (r.back && (travel<13 || (self.x-r.x)*r.dir<0)) return null;
  return [direction(r.back?-r.dir:r.dir)];
}

// Along a connected descent, bait the armored dash before the pursuer
// reaches the ramp. A fresh dash leaves time for a walking fake and a
// turn. Against a running start use a low V jump across the seam.
function rampFeint(self,foe,map,frame) {
  if (self.professionId!=='RF' || foe.professionId!=='LK' || !still(self) ||
      foe.state!=='RSI_DASH' || !foe.grounded || !foe.superArmor || foe.facing!==self.facing ||
      !(foe.destructionRageRemaining>=1.5) || !(self.mp>=self.manaBreak?.minimumCharge) ||
      !(foe.mp>=foe.manaBreak?.minimumCharge) || self.canNotJumpTime>0 ||
      self.buffControls?.jumpBlock || foe.skillId!=null || Math.abs(self.z-foe.z)>=35 ||
      foe.y-self.y<95 || foe.y-self.y>175) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir;
  const step=Math.abs(foe.vx)<25 && self.tapReleased?.[direction(-dir)];
  if (gap<=575 || gap>=680 || !step && (foe.vx*dir<=650 || gap<620)) return null;
  const ramp=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(ramp) || (ramp.end[1]-ramp.start[1])*dir>=-85 ||
      joinedFloor(map,ramp,-dir)?.lineId!==foe.lineId) return null;
  const flat=joinedFloor(map,ramp,dir);
  const room=((dir>0?ramp.end[0]:ramp.start[0])-self.x)*dir;
  const at=d=>surfaceBelow(map,self.x+d*dir,self.y+190,self.z,25);
  if (!flat || room<65 || room>135 || Math.abs(flat.end[1]-flat.start[1])>=8 ||
      at(-125)!==ramp || at(0)!==ramp || at(160)!==flat || at(260)!==flat) return null;
  return {dir,start:frame,rampBait:true,ramp,flat,step};
}

function rampFeintKeys(r,self,foe,map,frame,previous,reset) {
  const age=frame-r.start, gap=(self.x-foe.x)*r.dir;
  // An early dash slash travels down the slope. Leave the floor at
  // startup and avoid converting the rising jump to a forward dash.
  if (r.lift!=null && foe.state==='RSI_DASH_COMBO_Z' && frame-r.lift<=9 &&
      ['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state))
    return self.state==='RSI_DASH_JUMP' ? [direction(-r.dir)] : [];
  if (age>(r.step?10:16)) {
    if (!foe.superArmor || !foe.grounded || foe.skillId!=null || age>48 ||
        foe.facing!==r.dir || gap<220) return reset();
    if (foe.state==='RSI_DASH') return null;
    if (foe.state==='RSI_DASH_COMBO_Z' && self.lineId===r.ramp.lineId &&
        (foe.lineId===r.ramp.lineId || joinedFloor(map,r.ramp,-r.dir)?.lineId===foe.lineId) &&
        gap<415 && !previous.includes('UP') && !(self.canNotJumpTime>0)) {
      if (still(self)) {r.lift=frame;return ['UP'];}
      if (self.state==='RSI_DASH' && self.facing===r.dir) {r.lift=frame;return [direction(r.dir),'UP'];}
      if (self.state==='RSI_DASH_END') return [direction(r.dir)];
      if (self.state==='RSI_WALK') return [];
    }
    return reset();
  }
  const cancel=self.downForce && previous.includes('DOWN');
  if (!cancel && (foe.skillId!=null || !foe.superArmor || foe.state!=='RSI_DASH' ||
      foe.facing!==r.dir || gap<340 || self.grounded &&
      self.lineId!==r.ramp.lineId && self.lineId!==r.flat.lineId)) return reset();
  if (r.step) {
    if (age===5 || age===10) return [];
    return [direction(age<5?r.dir:-r.dir)];
  }
  // Descending past the seam can add a frame to the first landing.
  if (age===8 && !self.grounded && !r.delayed) {
    r.delayed=true;
    r.start++;
    return [];
  }
  return pairedHopKeys(r,self,age,previous)??reset();
}

// A retreating fighter can turn back into a funded dash or screen
// stop before either player reaches the lip. Preserve momentum for one
// jump if the lane still supports a landing, including connected seams.
function chaseHop(self,foe,map,held,previous,side) {
  if (!side || !self.grounded || !(self.hp<=self.hpMax*.25) || self.facing!==side ||
      !(self.mp<self.manaBreak?.minimumCharge) || !(foe.mp>=foe.manaBreak?.minimumCharge) ||
      foe.mp-self.mp<80 || foe.skillId!=null || foe.facing!==side || self.buffControls?.jumpBlock ||
      self.vx*side<400 || foe.vx*side<400 || Math.abs(self.z-foe.z)>35 ||
      Math.abs(self.y-foe.y)>225 || self.canNotJumpTime>0 ||
      !['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(self.state) ||
      !['RSI_DASH','RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(foe.state)) return false;
  const dx=(self.x-foe.x)*side;
  if (dx<700 || dx>1080 || held.includes(direction(side)) || held.includes('DOWN') ||
      previous.includes('UP') || self.state==='RSI_WALK' && !held.length) return false;
  const lane=retreatArc(map,self,side);
  if (!(lane?.reach>=500)) return false;
  const landing=surfaceBelow(map,self.x+side*435,self.y+330,self.z,25);
  if (!normalFloor(landing)) return false;
  if (lane.lines.has(landing)) return lane.reach>=650;
  return landing.start[1]-self.y>=160 && landing.start[1]-self.y<=280 &&
    surfaceBelow(map,self.x+side*520,self.y+330,self.z,25)===landing;
}

export function createArmorSpacing(){
  let last,wait=0,run;
  function reset(){wait=0;run=null;return null;}
  function keys(self,foe,map,frame,previous,held,roll){
    if(frame!==last+1)reset();
    last=frame;
    if(!map?.lines || self.superArmor || self.hp<=0 || foe.hp<=0 ||
        self.invincible || self.forceInvincible>0 || self.skillId!=null || self.hitStop>0 ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        held.some(k=>!['LEFT','RIGHT','DOWN','UP'].includes(k)))return reset();
    const away=Math.sign(self.x-foe.x);
    if (!run && chaseHop(self,foe,map,held,previous,away))
      run={chase:true,start:frame,dir:away,map};
    if (run?.chase) {
      if (run.map!==map || frame-run.start>34 || run.dir!==away || self.buffControls?.jumpBlock ||
          self.state.startsWith('RSI_DAMAGE') || self.facing!==away) return reset();
      const key=direction(away);
      if (self.grounded) {
        if (self.state==='RSI_WALK') return previous.includes(key)?[]:[key];
        if (self.state==='RSI_DASH_END' || still(self)) return [key];
        if (self.state!=='RSI_DASH' || self.canNotJumpTime>0) return reset();
        if (run.jump!=null) {
          reset();
          return retreatArc(map,self,away)?.reach>=745 ? [key,'UP'] : null;
        }
        run.jump=frame;
        return [key,'UP'];
      }
      if (self.state!=='RSI_DASH_JUMP' || run.jump==null) return reset();
      // Buffer the next jump while falling. Once the forced landing
      // state begins, UP alone cannot cancel its initial recovery.
      if (previous.includes('DOWN') && self.downForce) return [key,'UP'];
      if (run.diving) {
        if (self.downForce) return [key];
        reset();
        return null;
      }
      if (frame-run.jump<11) return [key];
      // Leave two physics ticks of clearance above the landing.
      // On a raised platform a shallow dive can touch down before UP.
      const floor=surfaceBelow(map,self.x+away*60,self.y+20,self.z,25);
      if (!normalFloor(floor)) return reset();
      if (self.y-Math.max(floor.start[1],floor.end[1])<82)
        return self.vy>0?[key]:reset();
      run.diving=true;
      return [key,'DOWN'];
    }
    const left=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
    // If Iron Body expires during the pit lock, let the return route
    // handle the landing. The opponent cannot chase from the pit.
    if (foe.mapMechanics?.bungeeLineId!=null && left<=foe.inputLock)return reset();
    const armored=left>0 && foe.superArmor;
    const stocked=foe.mp>=2*foe.manaBreak?.minimumCharge && self.mp<self.manaBreak?.minimumCharge;
    if (!run && !armored && !held.length && !previous.length) run=rampFeint(self,foe,map,frame);
    if (run?.rampBait) return rampFeintKeys(run,self,foe,map,frame,previous,reset);
    if (!armored && !stocked && !run?.top)return reset();
    const gap=Math.hypot(self.x-foe.x,self.z-foe.z),side=Math.sign(self.x-foe.x);
    // Re-tap the retreat direction on landing. Walking lets a funded
    // knight above RF reach the drop before RF reaches the next step.
    if (run?.belowPursuit) {
      if (run.map!==map || frame-run.start>8 || side!==run.dir || foe.lineId!==run.upper ||
          foe.state!=='RSI_DASH' || !foe.grounded || !self.grounded || self.lineId!==run.deck ||
          self.buffControls?.jumpBlock || !stocked) return reset();
      if (self.state==='RSI_WAIT') return [direction(side)];
      if (self.state!=='RSI_DASH' || self.facing!==side || self.canNotJumpTime>0) return reset();
      reset();
      return [direction(side),'UP'];
    }
    if (!run && stocked && self.professionId==='RF' && foe.professionId==='LK' &&
        foe.wayOfSword?.state===-2 && foe.grounded && foe.state==='RSI_DASH' &&
        self.grounded && self.state==='RSI_WALK' && self.facing===side && self.vx*side<0 &&
        foe.vx*side>600 && gap>=275 && gap<=470 && Math.abs(self.z-foe.z)<25 &&
        foe.y-self.y>=600 && foe.y-self.y<=725 && !self.buffControls?.jumpBlock &&
        held.length===1 && held[0]===direction(side) && previous.includes(held[0])) {
      const at=(d,h)=>surfaceBelow(map,self.x+side*d,self.y+h,self.z,25);
      const upper=at(0,foe.y-self.y+30),step=at(950,330);
      if (normalFloor(upper) && upper.lineId===foe.lineId &&
          normalFloor(step) && step.start[1]-self.y>=180 &&
          [0,360,720,1060].every(d=>at(d,90)?.lineId===self.lineId) &&
          at(700,420)?.lineId===self.lineId) {
        run={belowPursuit:true,dir:side,start:frame,map,upper:foe.lineId,deck:self.lineId};
        return [];
      }
    }
    if (!run && armored && !held.length && !previous.length) {
      const bend=gmUpperFeint(self,foe,map,gap,left);
      if (bend) run={...bend,start:frame,map};
    }
    if (!run && stocked && !armored && !previous.length && !held.length) {
      const escape=rageExit(self,foe,map);
      if (escape)run={...escape,start:frame,map,rage:true};
    }
    // When the pursuer jumps from the first step towards a high wall
    // deck, take the open floor underneath. A jump before the crossover
    // puts Raven on the short step in reach of a falling attack.
    if(!run && stocked && self.professionId==='RF' && side && still(self) && !held.length &&
        !previous.length && self.facing===-side && !(self.canNotJumpTime>0) &&
        !foe.grounded && foe.skillId==null && foe.superArmor && foe.state==='RSI_JUMP_UP' &&
        foe.vy>=1100 && foe.vx*side>=375 && gap>=425 && gap<=675 && Math.abs(self.z-foe.z)<35 &&
        retreatArc(map,self,side)?.reach<85){
      const at=(x,h)=>surfaceBelow(map,x,self.y+h,self.z,25);
      const deck=at(self.x,560),step=at(foe.x,340),lane=retreatArc(map,self,-side);
      if(lane?.reach>=2500 && lane.lines.size===1 && normalFloor(deck) && normalFloor(step) &&
          step.lineId===foe.lastTouchLineId && step.start[1]-self.y>=205 &&
          deck.start[1]-step.start[1]>=205 && foe.y>=step.start[1] && foe.y<deck.start[1]-100 &&
          [185,310].every(d=>at(self.x-side*d,560)===deck) &&
          [0,410,840,1150,1680,2350].every(d=>at(self.x-side*d,185)?.lineId===self.lineId))
        run={dir:-side,start:frame,map,underDeck:deck,line:self.lineId};
    }
    // With less than a break in hand, avoid beginning an inward jump
    // across a funded catch lane if a side deck is already reachable.
    if (!run && stocked && !armored && gap>=780 && still(self) && !previous.length &&
        !(self.canNotJumpTime>0) && foe.skillId==null && foe.vx*side>=0 &&
        held.includes(direction(-side)) && !held.includes('DOWN')) {
      const step=findEscapeShelf(self,foe,map,side,gap,true);
      if(step)run={...step,start:frame,map,side};
    }
    if(!run && stocked && !armored && still(self) && !held.length && !previous.length &&
        !(self.canNotJumpTime>0)){
      const exit=fundedExit(self,foe,map,side,gap);
      if(exit)run={...exit,start:frame,map,side};
    }
    if (!run && armored && left>=1 && self.professionId==='GM' && still(self) &&
        !previous.length && !(self.canNotJumpTime>0) && (!held.length || held.length===1 && held[0]===direction(side))) {
      const climb=gmRisingExit(self,foe,map,side,gap);
      if (climb) run={...climb,start:frame,map,side};
    }
    if(!run && armored && left>=.45 && self.professionId==='GM' && foe.professionId==='LK' &&
        still(self) && !held.length && !previous.length && !(self.canNotJumpTime>0) &&
        foe.skillId==null && side && Math.abs(self.z-foe.z)<35) {
      const exit=gmWallRoute(self,foe,map,side,gap,left);
      if(exit)run={...exit,start:frame,map,side};
    }
    // Leave a high ledge while Iron Body still covers the opponent's
    // rising jump. Reserve a connected lower lane for the dash jump.
    if (!run && armored && left>=.65 && self.professionId==='LK' && still(self) && !held.length &&
        !previous.length && !(self.canNotJumpTime>0) && foe.skillId==null && side &&
        foe.state==='RSI_JUMP_UP' && foe.vy>0 && gap>=300 && gap<=550 && Math.abs(self.z-foe.z)<35 &&
        self.y-foe.y>=110 && self.y-foe.y<=270) {
      const exit=lowerRunway(self,map,side);
      if (exit) run={...exit,start:frame,map};
    }
    // At an exposed lip, gain height while a rising pursuer is still
    // below us. Once bodies overlap there is too little room to turn.
    if(!run && armored && left>=.65 && still(self) && !held.length && !previous.length && !(self.canNotJumpTime>0) &&
        foe.skillId==null && side && gap>=125 && gap<=240 && foe.state==='RSI_JUMP_UP' && foe.vy>1000 &&
        foe.vx*side>250 && Math.abs(self.z-foe.z)<35 && self.y-foe.y>=125 && self.y-foe.y<=235 &&
        retreatArc(map,self,side)?.reach<145 && retreatArc(map,self,-side)?.reach>=650 &&
        [0,130,235,420].every(d=>surfaceBelow(map,self.x-side*d,self.y+430,self.z,20)?.lineId===self.lineId))
      run={dir:-side,start:frame,map,over:true};
    // A fast jump can reach the corner before the last Iron Body
    // frames expire. Face back along the connected floor before rolling.
    if(!run && armored && left<.45 && self.professionId==='LK' && still(self) &&
        !held.length && !previous.length && foe.skillId==null && foe.state==='RSI_DASH_JUMP' &&
        foe.vx*side>1000 && gap<460 && gap>280 && Math.abs(self.y-foe.y)<=180 &&
        Math.abs(self.z-foe.z)<=35 && self.mp>=self.manaBreak?.minimumCharge+20 &&
        retreatArc(map,self,side)?.reach<170){
      const back=retreatArc(map,self,-side,.46);
      if(back?.reach>=1200 && [...back.lines].some(l=>l.lineId===foe.lastTouchLineId) && roll?.())
        run={dir:-side,start:frame,map,rollThrough:true};
    }
    if(!run){
      if(!still(self) || held.length || previous.length || self.canNotJumpTime>0 ||
         foe.skillId!=null || armored && left<.45)return reset();
      // A descending chaser may land during the normal six-frame wait.
      // Cross early only if the height window is about to close and
      // both the takeoff strip and the high landing have been checked.
      const cross=armored ? crossToHighDeck(self,foe,map,side,gap) : null;
      const closing=cross && foe.vx*side>0 && foe.vy<0 && self.y-foe.y-foe.vy*(6-wait)/60>=210;
      // LK must clear a rising jump before the chaser can land and
      // intercept the crossing. A funded dash below gives more time.
      const rising=armored && self.professionId==='LK' && !foe.grounded && foe.state==='RSI_JUMP_UP' &&
        gap>=220 && gap<=410 && foe.y>=self.y && foe.y-self.y<135 && foe.vy>=350 && foe.vx*side>300;
      const cut=rising ? crossShelf(self,foe,map,side) : null;
      if(++wait<6 && !closing && !cut)return null;
      const dash=stocked && !armored && foe.grounded && gap>=720 && gap<=1170 &&
        self.y-foe.y>=145 && self.y-foe.y<=260 && foe.vx*side>700;
      const step=cross ?? cut ?? findEscapeShelf(self,foe,map,side,gap) ??
        (dash ? crossShelf(self,foe,map,side) : null);
      // A fast-fall feint can look like a committed dash jump. Wait
      // for headroom and a continuous exit beyond the crossing.
      // Raven's follow-up jump can strand him on the first short
      // shelf. Against sustained Iron Body, run through on the floor
      // from farther out when already facing the escape lane.
      if(!step && side && foe.state==='RSI_DASH_JUMP' && foe.lastTouchLineId===self.lineId &&
          Math.abs(self.z-foe.z)<35 && retreatArc(map,self,side)?.reach<=130){
        const sprint=armored && self.professionId==='RF';
        const height=foe.y-self.y;
        const crossing=sprint
          ? left>=1 && self.facing===-side && foe.vx*side>=1500 && foe.vy>550 &&
            gap>=820 && gap<=1100 && height>=25 && height<=185
          : foe.vx*side>=900 && foe.vy>0 && gap>=460 && gap<=765 && height>=140 && height<=315;
        const lane=crossing && retreatArc(map,self,-side);
        if(lane?.reach>=1550 && lane.lines.size===1)
          run={dir:-side,under:lane.lines,passClearance:sprint?null:armored?120:0};
      }
      // At a dead end on an incline, keep the height advantage over
      // the approaching armored runner. Check depth along the connected
      // floor and headroom before a vertical fast-fall feint.
      if(!step && armored && left>=1 && gap>=860 && gap<=1450 && side &&
          foe.grounded && foe.facing===side && foe.vx*side>=0 &&
          Math.abs(self.z-foe.z)>470 && self.y-foe.y>=50 && self.y-foe.y<=165 &&
          retreatArc(map,self,side)?.reach<135 &&
          [...(retreatArc(map,self,-side,.46)?.lines??[])].some(l=>l.lineId===foe.lineId) &&
          surfaceBelow(map,self.x,self.y+265,self.z,25)?.lineId===self.lineId)
        run={dir:side,separated:true};
      // When a dash jump is closing from below, keep the lead across
      // a rising bend. Require a connected runway for both landings.
      if(!step && armored && self.professionId==='LK' && gap>=540 && gap<=1180 &&
          foe.state==='RSI_DASH_JUMP' && foe.vx*side>500 && Math.abs(self.z-foe.z)<45 &&
          Math.abs(self.y-foe.y)<180 && foe.lastTouchLineId!==self.lineId){
        const lane=retreatArc(map,self,side,.46),back=retreatArc(map,self,-side,.46);
        const floor=lane?.lines.values().next().value;
        if(floor && (floor.end[1]-floor.start[1])*side>0 && lane.reach>=1150 &&
            lane.lines.size>=2 && back && [...back.lines].some(l=>l.lineId===foe.lastTouchLineId))
          run={dir:side,jumpLane:lane.lines};
      }
      // A rising pursuer can intercept a vertical jump at the end of
      // the floor. GM can dash underneath while the landing is clear.
      if(!run && !step && armored && self.professionId==='GM' && !foe.grounded &&
          foe.vy>0 && foe.vx*side>350 && foe.y-self.y>=200 && gap<395 &&
          Math.abs(self.z-foe.z)<35 && retreatArc(map,self,side)?.reach<150){
        const back=retreatArc(map,self,-side,.46);
        if(back?.reach>=1080 && [...back.lines].some(l=>l.lineId===foe.lastTouchLineId))
          run={dir:-side,under:back.lines};
      }
      // At the end of a lower lane, LK can pass under a fast chase.
      // Plain running leaves a descending jump attack in reach. Keep
      // Roll available without spending the last mana break.
      if(!run && !step && armored && self.professionId==='LK' && side && foe.vx*side>=900 &&
          foe.y-self.y>=280 && foe.y-self.y<=530 && gap>=650 && gap<=975 &&
          Math.abs(self.z-foe.z)<35 && retreatArc(map,self,side)?.reach<=85 &&
          (self.mp<self.manaBreak?.minimumCharge || self.mp>=self.manaBreak?.minimumCharge+20)){
        const back=retreatArc(map,self,-side);
        if(back?.reach>=740 && roll?.())run={dir:-side,under:back.lines,slip:true};
      }
      // GM can clear a funded wake-up attack by taking the adjacent
      // uphill route while the opponent is still down. Leave space to
      // turn at the far end and release control on a skill or a pass.
      if(!run && !step && !armored && stocked && self.professionId==='GM' &&
          foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' && self.lineId===foe.lineId && foe.grounded &&
          gap>=275 && gap<=520 && Math.abs(self.y-foe.y)<40){
        const lane=retreatArc(map,self,side,.46);
        const ramp=lane && [...lane.lines][1];
        if(lane?.reach>=1150 && ramp && (ramp.end[1]-ramp.start[1])*side>=100)
          run={dir:side,under:lane.lines,wake:true};
      }
      // Leave before a rich opponent drops into the lane, or while
      // the attacker is stunned on a ramp leading directly to us.
      const overhead=stocked && !armored && (foe.lineId??foe.lastTouchLineId)!==self.lineId &&
        gap<1150 && foe.y-self.y>=185 && foe.y-self.y<=730 &&
        Math.abs(foe.z-self.z)<360 && (foe.invincible || foe.forceInvincible>0 || foe.vx*side>0 || !foe.grounded);
      const separated=stocked && !armored && side && wait>=26 && gap<520 && still(foe) &&
        foe.y-self.y>=400 && foe.y-self.y<=680 && Math.abs(foe.z-self.z)>215;
      const ramp=armored && gap<680 && foe.grounded && self.y-foe.y<100 && self.y-foe.y> -110 &&
        (foe.state==='RSI_DAMAGE_GROGGY' || self.lineId===foe.lineId && Math.abs(self.z-foe.z)>80 &&
          foe.facing===side && Math.abs(self.y-foe.y)>35);
      // When both fighters are parked on different levels of a bend,
      // a short vertical hop preserves the depth gap. Keep an exit and
      // leave enough headroom to return to the same floor.
      if(!step && separated && retreatArc(map,self,side,.46)?.reach>=260 &&
          surfaceBelow(map,self.x,self.y+255,self.z,30)?.lineId===self.lineId)
        run={dir:side,separated:true};
      if(!step && !run && side && (overhead || ramp)){
        const lane=retreatArc(map,self,side,.46);
        if(lane && (overhead ? lane.reach>=465 : lane.reach>=640 && lane.lines.size>=2))
          run={dir:side,arc:lane.lines};
      }
      // When a low-MP pursuer is dashing into the lower wall, stay
      // above them. A lateral reversal could open a route onto our deck.
      if(!run && !step && armored && left>=.75 && self.professionId==='RF' &&
          foe.grounded && gap<210 && self.y-foe.y>=280 && self.y-foe.y<400 &&
          foe.mp<foe.manaBreak?.minimumCharge && foe.vx*side<0 && retreatArc(map,foe,-side)?.reach<=45 &&
          [-130,0,115,200].every(dx=>surfaceBelow(map,self.x+side*dx,self.y+190,self.z,20)?.lineId===self.lineId))
        run={dir:side,separated:true};
      if(!run && !step && !armored && stocked)run=descendingExit(self,foe,map,side,gap);
      if(!run && !step && armored && left>=.8)run=escapeJumps(self,foe,map,side,gap,left);
      if(!run && !step && armored && left>=1)run=dropToStairs(self,foe,map,side,gap);
      // A diagonal incline can run out of retreat space beneath a
      // shallow shelf. Leave the path of an armored dash before its
      // user reaches the last segment, with room to land on both sides.
      if(!run && !step && armored && left>=.95 && self.professionId==='GM' &&
          self.mp<self.manaBreak?.minimumCharge && foe.grounded && foe.state==='RSI_DASH' &&
          foe.facing===side && foe.vx*side>=700 && gap>=650 && gap<=1150 &&
          Math.abs(self.z-foe.z)>=230 && Math.abs(self.y-foe.y)<150) {
        const path=retreatArc(map,self,side,.46),back=retreatArc(map,self,-side,.46);
        const floor=path?.lines.values().next().value;
        const top=landingAbove(map,self);
        if(top && floor && path.reach>=440 && path.reach<520 && (floor.end[1]-floor.start[1])*side>0 &&
            [...(back?.lines??[])].some(l=>l.lineId===foe.lineId) &&
            Math.min(self.x-top.start[0],top.end[0]-self.x)>=45 &&
            surfaceBelow(map,self.x,top.start[1],self.z,25)===floor)
          run={dir:side,rise:top,second:true,vault:true};
      }
      // Feint vertically when an armored runner is pinned against a
      // lower wall and there is too little deck for a lateral reversal.
      if(!run && !step && armored && left>=1 && wait>=12 && self.professionId==='LK' &&
          self.mp<self.manaBreak?.minimumCharge && foe.grounded && foe.state==='RSI_DASH' &&
          foe.facing===-side && foe.vx*side< -750 && gap>=720 && gap<1050 &&
          self.y-foe.y>=220 && self.y-foe.y<=260 && Math.abs(self.z-foe.z)<35 &&
          retreatArc(map,foe,-side)?.reach<=25 && retreatArc(map,self,side)?.reach<130 &&
          [-45,0,45].every(d=>surfaceBelow(map,self.x+d,self.y+225,self.z,25)?.lineId===self.lineId))
        run={dir:side,separated:true};
      // A low-MP defender can run out of ground below a side platform.
      // Check the entire landing strip before the armored chase reaches it.
      if(!run && !step && armored && side && wait>=8 && left>=.6 &&
          self.mp<self.manaBreak?.minimumCharge && gap>=680 && gap<=1320 &&
          foe.grounded && foe.vx*side>=0 && Math.abs(self.z-foe.z)<35 &&
          Math.abs(foe.y-self.y)<=195 && retreatArc(map,self,side)?.reach<=95){
        const above=d=>surfaceBelow(map,self.x+d*side,self.y+315,self.z,25);
        const shelf=above(75);
        if(normalFloor(shelf) && Math.abs(shelf.start[1]-shelf.end[1])<=8 &&
            shelf.start[1]-self.y>=210 && [0,35,160,240].every(d=>above(d)===shelf))
          run={dir:side,rise:shelf,corner:true,drift:above(-15)!==shelf};
      }
      // A full deck below us can keep the opponent's dash stalled
      // against the same wall for the entire duration of Iron Body.
      // Against an armored dash away from the wall, hop in place
      // before the knight can reverse on the next step. Keep the
      // existing paired jump for a sustained standoff.
      const earlyHop=wait>=8 && wait<16 && left>=1.5 && self.professionId==='RF' &&
        foe.professionId==='LK' && foe.state==='RSI_DASH' && foe.vx*side< -750 &&
        foe.facing===-side;
      if(!run && !step && armored && (wait>=16 || earlyHop) && left>.9 && foe.grounded && side &&
          self.y-foe.y>=450 && gap<410 && Math.abs(self.z-foe.z)<30 &&
          retreatArc(map,self,side)?.reach<75 && retreatArc(map,self,-side)?.reach>=405 &&
          [0,85,170,275,375].every(d=>surfaceBelow(map,self.x-side*d,self.y+200,self.z,25)?.lineId===self.lineId))
        run=earlyHop ? {dir:side,separated:true} :
          {dir:-side,hop:true,wall:true,floor:map.lines.find(l=>l.lineId===self.lineId)};
      // Start the climb on a developing chase. Require a longer pause
      // and active armor before displacing a stationary guard.
      const tangent=armored && wait>=8 && left>=.75 ? diagonalHop(self,foe,map,side) : null;
      // When the chase stays on the lower floor, keep LK on the
      // short upper deck. A fast vertical hop leaves both exits open.
      if (!run && !step && !tangent && armored && left>=.9 && self.professionId==='LK' &&
          foe.professionId==='LK' && self.y-foe.y>=320 && gap<=920 && Math.abs(self.z-foe.z)<=35 &&
          (foe.grounded || foe.vy<0)) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=5 &&
            floor.end[0]-floor.start[0]>=450 && floor.end[0]-floor.start[0]<=600 &&
            [-75,0,75].every(dx=>surfaceBelow(map,self.x+dx,self.y+255,self.z,20)===floor))
          run={dir:side,separated:true};
      }
      // A knight two levels below cannot reach a wide deck in one
      // jump. Start the V hop as soon as both landings are safe.
      if (!run && !step && !tangent && armored && self.professionId==='GM' && foe.professionId==='LK' &&
          self.y-foe.y>=450 && Math.abs(self.z-foe.z)<40 && left>=.75 && wait>=6 && wait<16) {
        const turn=feintOnDeck(self,foe,map,side,gap);
        if (turn?.hop && Math.min(self.x-turn.floor.start[0],turn.floor.end[0]-self.x)>215) {
          // A final dash rebound can carry a buffered jump into the next
          // step down. Keep the feint vertical if the knight is walking
          // away below us and the remaining armor barely covers a hop.
          const leaving=foe.grounded && foe.state==='RSI_WALK' && foe.vx*side<0;
          if (left<1 && leaving && surfaceBelow(map,self.x,self.y+350,self.z,20)===turn.floor)
            return ['UP'];
          run=turn;
        }
      }
      // A knight can slide against a lower wall for all of Iron Body.
      // Use low reversals above it, leaving a full landing strip both ways.
      if (!run && !step && !tangent && armored && wait>=8 && left>=.30 && side &&
          self.professionId==='RF' && foe.professionId==='LK' &&
          foe.grounded && foe.facing===-side && foe.vx*side< -750 &&
          (foe.state==='RSI_DASH' || foe.state==='RSI_DASH_END') &&
          self.y-foe.y>=175 && self.y-foe.y<=260 && Math.abs(self.z-foe.z)<30 &&
          gap>=990 && gap<1450 && retreatArc(map,foe,-side)?.reach<20) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=8 &&
            [-200,0,200].every(dx=>surfaceBelow(map,self.x+dx,self.y+190,self.z,25)===floor))
          run={dir:side,hop:true,lane:new Set([floor])};
      }
      // With the knight pinned against the upper wall, reverse on
      // the clear lane below him. Check both landings and the turn.
      if (!run && !step && !tangent && armored && self.professionId==='RF' && foe.professionId==='LK' &&
          left>=.45 && gap>=1300 && foe.grounded && foe.vx*side< -700 && Math.abs(self.z-foe.z)<30 &&
          (foe.state==='RSI_DASH' || foe.state==='RSI_DASH_END') && foe.y-self.y>=200 && foe.y-self.y<=280 &&
          wait>=6) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=8 &&
            surfaceBelow(map,foe.x,foe.y,foe.z,25)===floor && retreatArc(map,foe,-side)?.reach<15 &&
            [-260,0,260].every(dx=>surfaceBelow(map,self.x+dx,self.y+350,self.z,25)===floor))
          run={dir:-side,hop:true,floor};
      }
      if(!run && !step && !tangent && (!armored || wait<16 || left<.75))return null;
      let plan=run??step??tangent??followBend(self,foe,map,side,gap)??
        feintOnDeck(self,foe,map,side,gap)??(armored?guardedShuffle(self,foe,map,side,gap):null);
      // If the chase stalls at a lower wall, climb the next step
      // when there is time. Otherwise hop without leaving the deck.
      if(!plan && armored && wait>=24 && left>=.9 && self.professionId==='LK' &&
          foe.grounded && foe.vx*side< -750 && Math.abs(self.y-foe.y)<=260 &&
          (foe.state==='RSI_DASH' || foe.state==='RSI_DASH_END') &&
          (gap>=1050 || gap>=400 && stalledBelow(self,foe,map,side)) &&
          surfaceBelow(map,self.x,self.y+225,self.z,20)?.lineId===self.lineId){
        if(gap<1050 && left>=1.6)plan=higherBend(self,map,side);
        plan??={dir:side,separated:true};
      }
      // When the armored chaser is on a distant depth lane, a horizontal
      // feint can step off the lip. Jump in place on the clear lower lane.
      if (!plan && armored && self.professionId==='RF' && wait>=16 && left>=.8 &&
          Math.abs(foe.z-self.z)>=600 && foe.y-self.y>=120 && foe.y-self.y<=800 &&
          (foe.lineId??foe.lastTouchLineId)!==self.lineId && Math.abs(self.vx)<1) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=5 &&
            Math.min(self.x-floor.start[0],floor.end[0]-self.x)>=12 &&
            surfaceBelow(map,self.x,self.y+255,self.z,25)===floor)
          plan={dir:side,separated:true,depthHop:true};
      }
      // A retreating knight leaves time to feint at the end of a short
      // runway. Keep Raven over the lower lane: drifting onto the side
      // shelf can leave him pinned when the dash reverses.
      if (!plan && armored && self.professionId==='RF' && left>=1.5 && side &&
          self.mp<self.manaBreak?.minimumCharge && Math.abs(self.vx)<1 &&
          foe.grounded && foe.facing===-side && foe.vx*side< -750 &&
          gap>=780 && gap<=1190 && Math.abs(self.z-foe.z)<35 && Math.abs(self.y-foe.y)<180 &&
          retreatArc(map,self,side)?.reach<=100) {
        const at=d=>surfaceBelow(map,self.x+side*d,self.y+340,self.z,20);
        const shelf=at(110);
        if (normalFloor(shelf) && shelf.start[1]-self.y>=210 && shelf.start[1]-self.y<=260 &&
            Math.abs(shelf.start[1]-shelf.end[1])<=8 && [35,205,315].every(d=>at(d)===shelf) &&
            surfaceBelow(map,self.x,self.y+415,self.z,20)?.lineId===self.lineId)
          plan={dir:side,verticalFeint:true};
      }
      // On an incline, the two low jumps can touch several short
      // segments. Require a continuous lane from both landings back to LK.
      if (!plan && armored && left>=1.25 && side && gap>=820 &&
          (self.professionId==='GM' || self.professionId==='LK') && foe.grounded &&
          foe.facing===-side && foe.vx*side< -750 && Math.abs(self.z-foe.z)<35 &&
          foe.y-self.y>=90 && foe.y-self.y<=275) {
        const out=retreatArc(map,self,side),back=retreatArc(map,self,-side);
        if (out?.reach>=400 && back?.reach>=360 && [...back.lines].some(l=>l.lineId===foe.lineId)) {
          const lane=new Set([...out.lines,...back.lines]);
          const floor=map.lines.find(l=>l.lineId===self.lineId);
          if (floor.start[1]!==floor.end[1] &&
              [-150,-75,0,75,150,225,300].every(dx=>lane.has(surfaceBelow(map,self.x+side*dx,self.y+350,self.z,20))))
            plan={dir:side,hop:true,lane};
        }
      }
      if(!plan && armored && left>=.6)plan=bendFootwork(self,foe,map,side,gap);
      if(!plan)return null;
      // When a chaser is still accelerating on the same level, give
      // the usual outbound dash priority over a reversing jump.
      if(plan.hop && self.y-foe.y<215 && foe.vx*side>0 && wait<24)return null;
      run={...plan,start:frame,map,x:self.x,side};
    }
    const r=run,age=frame-r.start,key=direction(r.dir);
    if (r.map!==map)return reset();
    if(r.rage)return rageKeys(self,foe,r,age)??reset();
    if(r.over){
      if(!age)return ['UP'];
      reset();
      return !self.grounded && self.state==='RSI_JUMP_UP' && foe.skillId==null ? [key] : null;
    }
    if(r.rollThrough){
      if(age>3 || foe.skillId!=null || !self.grounded || side!==-r.dir || !armored)return reset();
      if(self.facing!==r.dir)return [key];
      reset();
      return roll?.()??null;
    }
    if(r.descend){
      if(age>(r.coast?80:60) || foe.skillId!=null || side!==r.dir)return reset();
      if(!r.coast && (self.lineId===r.descend.lineId || (self.x-r.x)*r.dir>=420))return reset();
      return age===1 || self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
    }
    if(r.underDeck){
      if(age>150 || foe.skillId!=null)return reset();
      if(!self.grounded)return self.state==='RSI_DASH_JUMP' && self.vx*r.dir>0?[key]:reset();
      if(!mobile(self) || self.lineId!==r.line || self.facing!==r.dir || !foe.superArmor ||
          !(retreatArc(map,self,r.dir)?.reach>=950))return reset();
      if(!r.passed){
        if(age>38 || foe.grounded || foe.vx*r.dir>=0)return reset();
        if(side!==r.dir)return age===1?[]:[key];
        if(foe.y<r.underDeck.start[1] || gap>100)return reset();
        r.passed=true;
      }
      // A plain dash lets the descending attacker overtake us. Carry
      // the jump through landing and recheck the runway before each hop.
      if(side!==r.dir || gap>=950 || self.state!=='RSI_DASH' || self.canNotJumpTime>0)return reset();
      return [key,'UP'];
    }
    if(r.under){
      if(age>(r.wake?105:38) || r.wake && side!==r.dir || !self.grounded || foe.skillId!=null || !mobile(self) ||
          ![...r.under].some(l=>l.lineId===self.lineId) ||
          !(retreatArc(map,self,r.dir,.46)?.reach>=300))return reset();
      if(r.passClearance!=null && side===r.dir && gap>r.passClearance &&
          self.state==='RSI_DASH' && self.facing===r.dir && !(self.canNotJumpTime>0)){
        reset();
        return [key,'UP'];
      }
      if(r.slip && armored && side===r.dir && self.facing===r.dir &&
          !foe.grounded && foe.vy<0 && gap<=145 && foe.y>self.y && foe.y-self.y<=260 &&
          (self.mp<self.manaBreak?.minimumCharge || self.mp>=self.manaBreak?.minimumCharge+20)){
        const dodge=roll?.();
        if(dodge){reset();return dodge;}
      }
      return self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
    }
    if(r.jumpLane){
      if(age>48 || foe.skillId!=null)return reset();
      if(!self.grounded)return self.state==='RSI_DASH_JUMP'?[key]:reset();
      if(!mobile(self) || ![...r.jumpLane].some(l=>l.lineId===self.lineId))return reset();
      if(self.state==='RSI_DASH' && self.facing===r.dir && !(self.canNotJumpTime>0))return [key,'UP'];
      return age===1?[]:[key];
    }
    if(r.cross){
      if(age>85 || foe.skillId!=null || !map.lines.includes(r.cross))return reset();
      const away=direction(-r.dir);
      if(!self.grounded)return self.state==='RSI_JUMP_UP' || self.state==='RSI_JUMP_DOWN' ? [away] : reset();
      // A descending chaser can catch this landing. Only roll when the
      // pursuer is closing from above and there is still room to run.
      const height=foe.y-self.y;
      if(self.lineId!==r.cross.lineId || foe.grounded || !(foe.vy<0 && height>0 && height<=520) ||
          gap>=270 || (foe.x-self.x)*foe.vx>0 || Math.abs(self.z-foe.z)>=35 ||
          !(retreatArc(map,self,-r.dir)?.reach>=480))return reset();
      const dodge=self.facing===-r.dir && roll?.();
      if(dodge){reset();return dodge;}
      return [away];
    }
    if(r.verticalFeint){
      if(!age)return ['UP'];
      if(!armored || self.grounded || !self.state.startsWith('RSI_JUMP_') ||
          foe.skillId!=null || side!==r.dir || gap<670 || age>60)return reset();
      return [];
    }
    if(r.rise){
      if(!age)return ['UP'];
      if(age>64 || !map.lines.includes(r.rise))return reset();
      if(r.vault && !self.grounded && self.state.startsWith('RSI_JUMP_')) {
        if(self.y>=r.rise.start[1])r.cleared=true;
        return r.cleared ? [key] : [];
      }
      if(r.vault && self.grounded && self.lineId!==r.rise.lineId &&
          side===r.dir && !foe.grounded && foe.state==='RSI_DASH_JUMP' &&
          foe.vx*r.dir>850 && foe.vy>950 && foe.y-self.y>=90 && gap<400) {
        const back=retreatArc(map,self,-r.dir,.46);
        if(back?.reach>=1000 && [...back.lines].some(l=>l.lineId===foe.lastTouchLineId)) {
          run={dir:-r.dir,under:back.lines,start:frame,map};
          return [direction(-r.dir)];
        }
      }
      if(r.drift && !r.second && age<=10 && !self.grounded && self.state==='RSI_JUMP_UP')return [key];
      if(!self.grounded)return self.state.startsWith('RSI_JUMP_')?[]:reset();
      if(r.second || self.lineId!==r.rise.lineId || foe.skillId!=null || gap<270 ||
          foe.y-self.y>195)return reset();
      if(!landingAbove(map,self)){
        // The upper deck may overhang the opposite side of the middle step.
        if(!r.corner || r.drift || gap<=295 || foe.y-self.y>=185)return reset();
        const high=d=>surfaceBelow(map,self.x-r.dir*d,self.y+300,self.z,25);
        const top=high(50);
        if(!normalFloor(top) || top.start[1]-self.y<210 || Math.abs(top.start[1]-top.end[1])>8 ||
            ![0,130,240].every(d=>high(d)===top))return reset();
      }
      if(self.state==='RSI_JUMP_LANDING')return [];
      if(!still(self) || self.canNotJumpTime>0)return reset();
      // Cross the chaser on the second jump only if we can clear the
      // short shelf and land on a continuous lower runway.
      if(self.professionId==='LK' && gap<450 && !foe.grounded && foe.y>=self.y &&
          Math.abs(self.z-foe.z)<35 && foe.skillId==null){
        const below=d=>surfaceBelow(map,self.x-r.dir*d,self.y,self.z,25);
        const lower=below(0), reach=retreatArc(map,self,-r.dir)?.reach;
        if(normalFloor(lower) && reach>=250 && reach<=400 && Math.abs(lower.start[1]-lower.end[1])<=8 &&
            self.y-lower.start[1]>=210 && self.y-lower.start[1]<=260 &&
            [450,620,760,980].every(d=>below(d)===lower))r.cross=lower;
      }
      r.second=true;
      r.start=frame;
      return ['UP'];
    }
    if(r.upper){
      if(!age)return ['UP'];
      if(age>48 || self.grounded || !self.state.startsWith('RSI_JUMP_') ||
          foe.skillId!=null || !map.lines.includes(r.upper))return reset();
      return (self.x-r.lip[0])*r.dir<65?[key]:[];
    }
    if(r.separated){
      if (r.upperFeint && age>(r.rising?14:0)) {
        if (!armored) return reset();
        return upperTurn(r,self,foe,age)??reset();
      }
      if (r.depthHop && (!armored || Math.abs(foe.z-self.z)<550 || Math.abs(self.x-r.x)>4 ||
          held.includes('LEFT') || held.includes('RIGHT')))return reset();
      if(age===0)return ['UP'];
      if(self.grounded || !self.state.startsWith('RSI_JUMP_') || age>14 || foe.skillId!=null)return reset();
      if(self.downForce && previous.includes('DOWN'))return ['UP'];
      return ['DOWN'];
    }
    if (r.lower)return climbAfterDrop(r,self,foe,frame,previous)??reset();
    if(r.portal && (self.lineId===r.top.lineId || r.landed)) {
      // Carry the landing dash across the long deck, then let the last
      // jump rise to the portal. Leave space for the Up after each dive.
      r.landed=true;
      const room=r.dir>0?r.top.end[0]-self.x:self.x-r.top.start[0];
      if(!armored || side!==r.dir || foe.skillId!=null || age>145 || !map.lines.includes(r.portal) ||
          (self.grounded?self.lineId:self.lastTouchLineId)!==r.top.lineId)return reset();
      if(self.state==='RSI_DASH_JUMP' && self.downForce && previous.includes('DOWN'))return [key,'UP'];
      if(room<240)return reset();
      if(self.grounded)return self.state==='RSI_DASH' && gap<850 && !(self.canNotJumpTime>0)?[key,'UP']:reset();
      if(self.state!=='RSI_DASH_JUMP')return reset();
      return room>=270 && !self.downForce && self.y-r.top.start[1]>=70 && self.vy>0?[key,'DOWN']:[key];
    }
    if (r.drops!=null && r.launch==null &&
        (!armored || foe.skillId!=null || foe.grounded || foe.vy<=0 || side===r.dir))return reset();
    if (r.drops!=null && r.launch!=null) {
      if (age>125 || self.vx*r.dir<=0 || self.downForce || !map.lines.includes(r.top))return reset();
      if (!self.grounded)return self.state==='RSI_DASH_JUMP'?[key]:reset();
      if (self.lineId!==r.top.lineId || self.state!=='RSI_DASH' || self.facing!==r.dir ||
          self.canNotJumpTime>0 || previous.includes('UP') || !armored || left<1 || foe.skillId!=null ||
          side!==r.dir || gap>=1250 || r.drops>=2 || !r.drops && self.y-foe.y<100)return reset();
      const landing=gmLowerLanding(self,map,r.dir,!r.drops);
      if (!landing)return reset();
      r.top=landing;
      r.drops++;
      return [key,'UP'];
    }
    if (age>55)return reset();
    if (r.arc) {
      if(!self.grounded || age>18 || !mobile(self) || foe.skillId!=null && !r.escape ||
         ![...r.arc].some(l=>l.lineId===self.lineId) ||
         !(retreatArc(map,self,r.dir,.46)?.reach>=245))return reset();
      return age===1?[]:[key];
    }
    if (r.top) {
      if (!map.lines.includes(r.top) || self.downForce)return reset();
      if(!self.grounded)return r.launch!=null && self.state==='RSI_DASH_JUMP'&&self.vx*r.dir>0 ?
          (r.carry || frame-r.launch<14?[key]:[]) : reset();
      if (self.lineId===r.top.lineId || age>34 ||
          ![...r.lines].some(l=>l.lineId===self.lineId))return reset();
      if(age===1)return [];
      if(age>2 && self.state==='RSI_DASH' && self.facing===r.dir && !(self.canNotJumpTime>0) &&
          retreatArc(map,self,r.dir)?.reach<=(r.straight?285:350)) {
        r.launch=frame;
        return [key,'UP'];
      }
      return [key];
    }
    const cancel=self.downForce && previous.includes('DOWN');
    if(r.bend){
      const id=self.grounded?self.lineId:self.lastTouchLineId;
      if(![...r.bend].some(l=>l.lineId===id))return reset();
      if(!armored || foe.skillId!=null || (r.high?foe.y-self.y<320:gap<775 || foe.vx*r.side>0))r.abort=true;
      if(r.abort && !cancel && (age<4 || age>=8 && age<12))return reset();
      return pairedHopKeys(r,self,age,previous)??reset();
    }
    if(!cancel && (foe.skillId!=null || side!==r.side && self.y-foe.y<215 ||
        gap<805 && self.y-foe.y<185))return reset();
    if(r.hop) {
      if (r.lane) {
        if (![...r.lane].some(l=>l.lineId===(self.grounded?self.lineId:self.lastTouchLineId)))return reset();
        if (foe.vx*side>0 || !foe.grounded || !armored || gap<820) r.abort=true;
        // Finish the low jump in progress, including its braking tap.
        // Never start a second jump toward a returning opponent.
        if (r.abort && (age<4 || age>=8 && age<12))return reset();
      } else if((self.grounded?self.lineId:self.lastTouchLineId)!==r.floor.lineId)return reset();
      // Over a stationary knight, keep the return tap instead of
      // braking between pairs. Leave room for a full jump on exit.
      if (age===15 && !r.lane && !r.wall && self.professionId==='RF' && foe.professionId==='LK' &&
          still(foe) && armored && left>=1.7 && r.floor.start[1]-foe.y>=600 && gap>300 &&
          side===r.dir && Math.abs(self.z-foe.z)<=25 && self.state==='RSI_JUMP_DOWN' &&
          self.downForce && self.jumpOnLanding && previous.includes('UP') &&
          surfaceBelow(map,self.x,r.floor.start[1],self.z,25)?.lineId===foe.lineId &&
          [-200,0,200,400,600,800,1000].every(dx=>
            surfaceBelow(map,self.x+dx*side,r.floor.start[1]+425,self.z,25)===r.floor))
        r.longFeint=true;
      if (r.longFeint) {
        if (!cancel && (!armored || !still(foe) || side!==r.dir))return reset();
        if (age<36) {
          // Release after each pair. On the third reversal hold the
          // return direction through contact to stop the outer slide.
          if (age===15 || age===31)return [];
          if (age===23)return [direction(-r.dir)];
          return pairedHopKeys(r,self,age%16,previous)??reset();
        }
        if(self.grounded || self.state!=='RSI_DASH_JUMP')return reset();
        // Reverse at the apex to land without dash-jump recovery.
        if(self.vy<0){
          reset();
          return [direction(-r.dir)];
        }
        return [key];
      }
      if(r.wall && age>16){
        if(!self.grounded || age>24 || Math.abs(self.x-r.x)<=6 || self.y-foe.y<390)return reset();
        return [direction(-r.dir)];
      }
      return pairedHopKeys(r,self,age,previous)??reset();
    }
    if(!self.grounded || !mobile(self) || age>2*r.width || self.state==='RSI_DASH')return reset();
    if(age===r.width)return [];
    const dir=age<r.width?r.dir:-r.dir;
    if(age>r.width && (self.x-r.x)*r.dir<8 || !(retreatArc(map,self,dir,r.grade)?.reach>=45))return reset();
    return [direction(dir)];
  }
  return {keys,reset};
}
