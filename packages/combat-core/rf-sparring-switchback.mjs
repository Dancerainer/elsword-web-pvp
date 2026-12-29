import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const edge=(line,dir)=>(dir>0 ? line.end : line.start)[0];
const key=dir=>dir>0?'RIGHT':'LEFT';
const flat=(line,z)=>normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.end[1]-line.start[1])<6 && Math.abs(line.start[2]-z)<20 && Math.abs(line.end[2]-z)<20;

// Two overlapping ledges let Raven reverse direction a level above a
// pursuer. Check the actual landings and leave room for the first skid.
export function rfSwitchback(self,map,dir) {
  if (!self.grounded || !map?.lines || Math.abs(dir)!==1 || self.canNotJumpTime>0 ||
      self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce) return null;
  const dash=self.state==='RSI_DASH' && self.facing===dir;
  if (!dash && (!['RSI_WAIT','RSI_JUMP_LANDING'].includes(self.state) || Math.abs(self.vx)>2)) return null;
  const floor=map.lines.find(line=>line.lineId===self.lineId);
  if (!flat(floor,self.z)) return null;
  const out=edge(floor,dir),space=(out-self.x)*dir;
  if (space<0 || space>(dash?460:120)) return null;
  const mid=surfaceBelow(map,out+dir*80,self.y+370,self.z,25);
  if (!flat(mid,self.z) || mid.start[1]-self.y<230 || mid.start[1]-self.y>250) return null;
  const lip=edge(mid,-dir),overlap=(out-lip)*dir,gap=(lip-self.x)*dir;
  if (overlap<20 || overlap>90 || (edge(mid,dir)-lip)*dir<380 ||
      (dash ? gap<330 || gap>370 : gap< -60 || gap>95)) return null;
  const top=surfaceBelow(map,lip-dir*165,mid.start[1]+370,self.z,25);
  if (!flat(top,self.z) || top.start[1]-mid.start[1]<230 || top.start[1]-mid.start[1]>250 ||
      Math.abs(edge(top,dir)-out)>15 || top.end[0]-top.start[0]<420 ||
      top.end[0]-top.start[0]>580 || Math.abs(edge(top,-dir)-edge(floor,-dir))>20) return null;
  const quick=self.state==='RSI_JUMP_LANDING';
  return {floor,mid,top,dir,dash,quick,turn:lip+dir*(quick?170:100),center:(top.start[0]+top.end[0])/2};
}

export function switchbackKeys(route,self,previous) {
  const {floor,mid,dir,dash}=route;
  if (self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.downForce ||
      self.manaBreak?.pendingDown) return null;
  if (!self.grounded) {
    if (route.returning) return /^RSI_JUMP_(UP|DOWN)$/.test(self.state) ?
      (self.x-route.center)*dir>0 ? [key(-dir)] : [] : null;
    if (dash) return self.state==='RSI_DASH_JUMP' && self.facing===dir ? [key(dir)] : null;
    if (!/^RSI_JUMP_(UP|DOWN)$/.test(self.state)) return null;
    const drive=(route.turn-self.x)*dir>0 ? [key(dir)] : [];
    // Keep the outward drift while braking the ascent just below the
    // lip. The first landing then occurs before the knight's air slash.
    if (route.quick && self.y>=mid.start[1]-45) drive.push('DOWN');
    return drive;
  }
  if (route.returning) {
    if (self.lineId!==mid.lineId || self.state!=='RSI_JUMP_READY') return null;
    return ++route.ready>=3 ? [key(-dir)] : [];
  }
  if (previous.includes('UP') || self.canNotJumpTime>0) return null;
  if (self.lineId===floor.lineId) return dash ? [key(dir),'UP'] : ['UP'];
  if (self.lineId!==mid.lineId) return null;
  // Release a running jump before takeoff so the reverse jump can
  // reach the inner platform without a second outward dash.
  if (dash) {
    if (self.state==='RSI_DASH') return [];
    if (self.state!=='RSI_DASH_END') return null;
    if (self.vx*dir>500) return [];
  } else if (self.state!=='RSI_JUMP_LANDING') return null;
  route.returning=true;
  route.ready=0;
  return ['UP'];
}
