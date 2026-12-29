import {joinedFloor,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=line=>normalFloor(line)&&Math.abs(line.start[1]-line.end[1])<=6;
const key=sign=>sign>0?'RIGHT':'LEFT';

// Ascending on foot can alternate dash and fall on a steep bend. The
// first air dash clears the bend. The rebound then needs a takeoff run,
// a landing beyond it and a second shelf leading back over the run.
function route(map,self,foe) {
  const ramp=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(ramp)) return null;
  const dir=Math.sign(ramp.end[1]-ramp.start[1]);
  const [front,rear]=dir>0?['end','start']:['start','end'];
  const [x,y,z]=ramp[front];
  const grade=(y-ramp[rear][1])/Math.hypot(x-ramp[rear][0],z-ramp[rear][2]);
  const gap=(x-self.x)*dir;
  if (grade<=.4 || grade>.5 || gap<45 || gap>75 || y-self.y<24 || y-self.y>50 ||
      (foe.x-self.x)*dir>=0 || Math.abs(z-self.z)>90) return null;
  let edge=ramp,base;
  const seen=new Set();
  while (flat(base=joinedFloor(map,edge,dir)) && !seen.has(base) && Math.abs(base[front][1]-y)<=8) {
    seen.add(base);
    edge=base;
  }
  const [lip,h,depth]=edge[front],distance=(lip-x)*dir;
  if (distance<375 || distance>425 || !normalFloor(base) || base[front][1]>=h) return null;
  const landing=surfaceBelow(map,lip+dir*140,h+330,depth,25);
  if (!flat(landing) || Math.abs(landing[rear][0]-lip)>5 ||
      Math.abs(landing[rear][2]-depth)>8 || landing[rear][1]-h<210 || landing[rear][1]-h>260 ||
      (landing[front][0]-lip)*dir<300 || Math.abs(landing[front][2]-depth)>25 ||
      surfaceBelow(map,lip+dir*240,h+350,depth,25)!==landing) return null;
  const top=surfaceBelow(map,lip-dir*30,h+540,depth,25);
  if (!flat(top) || Math.abs(top[front][0]-lip)>5 || Math.abs(top[front][2]-depth)>8 ||
      top[front][1]-landing[rear][1]<210 || top[front][1]-landing[rear][1]>260) return null;
  const roof=new Set();
  let segment=top;
  while(flat(segment) && !roof.has(segment) && Math.abs(segment[rear][1]-top[front][1])<=8) {
    roof.add(segment);
    if ((lip-segment[rear][0])*dir>=430) return {dir,landing,roof,lip,brow:x,hop:-Infinity};
    segment=joinedFloor(map,segment,-dir);
  }
  return null;
}

// Wait for repeated failed attacks below the same bend. A single
// opposing Z can still hit before the vertical jump clears its reach.
export function createLkSlopeRebound() {
  let run,last,still=0,landings=0;
  function reset(){run=null;still=landings=0;return null;}
  function keys(self,foe,map,frame,previous,escape) {
    if (last+1!==frame) reset();
    last=frame;
    const iron=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(f=>f.kind==='time')?.remaining;
    if (self.professionId!=='LK' || foe.professionId!=='LK' || !foe.superArmor || !map?.lines ||
        !(iron>0) || self.hp<=0 || foe.hp<=0 || self.superArmor || self.invincible || self.skillId!=null ||
        foe.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.manaBreak?.active ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock) return reset();
    if (!run) {
      if (!self.grounded || self.state!=='RSI_WAIT' || previous.length || !Array.isArray(escape) || escape.length ||
          iron<3 || Math.abs(self.vx)>=2 || self.canNotJumpTime>0 || self.lineId==null ||
          self.lineId!==(foe.lineId??foe.lastTouchLineId) || Math.hypot(self.x-foe.x,self.z-foe.z)>25 ||
          Math.abs(self.y-foe.y)>60 || Math.abs(foe.vx)>10 ||
          !['RSI_COMBO_Z','RSI_JUMP_DOWN','RSI_JUMP_LANDING'].includes(foe.state)) return reset();
      if (foe.state==='RSI_JUMP_LANDING') landings++;
      if (++still<19 || landings<2 || foe.state!=='RSI_COMBO_Z' || foe.grounded || foe.vy>=0) return null;
      const path=route(map,self,foe);
      if (!path) return reset();
      run={...path,map,start:frame};
      return ['UP'];
    }
    const age=frame-run.start,uphill=key(run.dir),back=key(-run.dir);
    if (map!==run.map || age>460 || iron<.7) return reset();
    if (!run.turned) {
      if (age>48) return reset();
      if (self.grounded) {
        if (self.lineId!==run.landing.lineId || self.state!=='RSI_DASH' ||
            self.canNotJumpTime>0 || !map.lines.includes(run.landing)) return reset();
        run.turned=frame;
        return [back,'UP'];
      }
      if (!['RSI_JUMP_UP','RSI_DASH_JUMP'].includes(self.state)) return reset();
      if (age===2) return [];
      if (!run.dive && self.state==='RSI_DASH_JUMP' && self.vy>0 &&
          self.y-run.landing.start[1]>=-110 && self.x*run.dir<run.lip*run.dir-300) {
        run.dive=true;
        return [uphill,'DOWN'];
      }
      if (run.dive && !run.up && self.downForce && self.vy<0) {
        run.up=true;
        return [uphill,'UP'];
      }
      return [uphill];
    }
    if (!run.top) {
      if (frame-run.turned>50) return reset();
      if (!self.grounded) return ['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)?[back]:reset();
      run.top=true;
    }
    if (self.y-foe.y<125) return reset();
    if (!self.grounded) return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)?[]:reset();
    const support=map.lines.find(l=>l.lineId===self.lineId);
    if (!run.roof.has(support) || !['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state))
      return reset();
    // Brake before the brow, leaving room for a retreat if the chase
    // comes up the same intermediate shelf. Stop hopping before expiry.
    if (!run.braked && (self.x-run.brow)*run.dir>45) return [back];
    run.braked=true;
    if (self.state==='RSI_WALK' || self.state==='RSI_JUMP_LANDING' || self.canNotJumpTime>0 ||
        previous.includes('UP') || iron<=1.15 || frame-run.hop<79) return [];
    if (surfaceBelow(map,self.x,self.y+380,self.z,25)!==support) return reset();
    run.hop=frame;
    return ['UP'];
  }
  return {keys,reset};
}
