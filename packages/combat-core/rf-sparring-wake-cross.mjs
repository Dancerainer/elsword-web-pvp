import {bungeeBeyondEdge,normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const level=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<8 && Math.abs(l.end[2]-l.start[2])<20;
const side=dir=>dir>0?'RIGHT':'LEFT';
const edge=(l,dir)=>l[dir>0?'end':'start'][0];

// A break can leave GM on the far side of a short shelf or rolling
// towards a pit. Do not wait at the brake point for the wake-up X.
export function createRfWakeCross() {
  let run;
  function reset(){run=null;return null;}
  function keys(self,foe,map,tick,previous,paid,wanted) {
    if (!map?.lines || foe.professionId!=='GM' || !(paid?.paid>0) || paid.groundFire ||
        self.hp<=0 || foe.hp<=0 || self.worldStop || self.hitStop || self.skillId!=null ||
        self.inputLock || self.buffControls?.inputBlock || self.manaBreak?.pendingDown ||
        self.manaBreak?.active || self.knockdown?.activated || self.state.startsWith('RSI_DAMAGE_') ||
        foe.skillId!=null || foe.superArmor || foe.hitStop || foe.worldStop ||
        Math.abs(self.z-foe.z)>25) return reset();
    if (!run) {
      if (!self.grounded || self.lineId==null || self.canNotJumpTime ||
          self.buffControls?.jumpBlock || previous.includes('UP') ||
          wanted.some(k=>!['LEFT','RIGHT','DOWN','UP'].includes(k))) return null;
      const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
      if (!dir || !previous.includes(side(dir))) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!level(floor)) return null;
      const above=x=>surfaceBelow(map,x,self.y+380,self.z,25);
      if (foe.state==='RSI_DAMAGE_AIR_FALL' && !foe.grounded &&
          self.state==='RSI_DASH' && self.facing===dir && self.vx*dir>650 &&
          foe.mp>=100 && foe.vy<0 && self.y-foe.y>=70 && self.y-foe.y<=185 &&
          gap>=210 && gap<=250 && Math.abs(foe.x-edge(floor,dir))<=35) {
        const top=above(foe.x+dir*125),under=surfaceBelow(map,foe.x,foe.y+25,foe.z,25);
        if (!level(top) || !level(under) || (foe.lastTouchLineId!==self.lineId && foe.lastTouchLineId!==under.lineId) || Math.abs(self.y-under.start[1]-240)>12 ||
            Math.abs(top.start[1]-self.y-240)>12 || above(foe.x)!==top ||
            above(foe.x+dir*310)!==top || above(self.x)!==floor) return null;
        run={climb:true,top};
      } else if (paid.protected && foe.grounded && foe.lineId===self.lineId &&
          foe.state.startsWith('ESI_STANDUP_ROLLING_') && foe.facing===-dir &&
          self.state==='RSI_WALK' && self.vx*dir< -550 && gap>=800 && gap<=940 &&
          Math.abs(foe.y-self.y)<10 && bungeeBeyondEdge(map,floor,-dir)) {
        const top=above(self.x),room=(self.x-edge(floor,-dir))*dir;
        if (!level(top) || Math.abs(top.start[1]-self.y-260)>15 ||
            room<50 || room>110 || above(self.x+dir*200)!==top ||
            above(self.x+dir*380)!==floor) return null;
        run={top,long:foe.mp>=100 || self.mp<self.manaBreak?.minimumCharge};
      } else return null;
      Object.assign(run,{target:foe.id,map,dir,base:floor.lineId,start:tick,last:tick});
      return [side(dir),'UP'];
    }
    const {dir,base,top}=run,age=tick-run.start;
    if (run.target!==foe.id || run.map!==map || tick!==run.last+1 || age>(run.climb?100:64)) return reset();
    run.last=tick;
    if (run.feint) {
      const height=self.y-top.start[1];
      if (self.grounded || (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN') ||
          !foe.state.startsWith('RSI_DAMAGE_STANDUP_') || tick-run.feint>=20) return reset();
      if (height<180 && self.vy>0) return [side(-dir)];
      // Turn back before falling through the inside edge of the shelf.
      return (edge(top,dir)-self.x)*dir>=100 ? ['DOWN',side(dir)] : reset();
    }
    if (run.perch) {
      if (!/^RSI_DAMAGE_(AIR_DOWN|STANDUP_)/.test(foe.state)) return reset();
      if (!self.grounded) return self.state==='RSI_DASH_JUMP'?null:reset();
      if (self.lineId!==top.lineId) return reset();
      if (self.state==='RSI_DASH_JUMP_LANDING') return null;
      const room=(edge(top,dir)-self.x)*dir;
      if (self.state!=='RSI_WAIT' || self.canNotJumpTime || self.buffControls?.jumpBlock ||
          previous.length || wanted.length || !foe.state.startsWith('RSI_DAMAGE_STANDUP_') ||
          self.y-foe.y<440 || room<135 || room>220 || (self.x-edge(top,-dir))*dir<200 ||
          surfaceBelow(map,self.x,self.y+400,self.z,25)!==top) return reset();
      run.feint=tick;
      return ['UP'];
    }
    if (run.climb) {
      if (self.state!=='RSI_DASH_JUMP' || self.grounded || age>22 ||
          !/^RSI_DAMAGE_(AIR_FALL|AIR_DOWN)/.test(foe.state)) return reset();
      // Release as the dash clears the lip. Down would force a long
      // power landing at the same time that the opponent can jump.
      if ((self.x-edge(top,-dir))*dir<120 || self.y<top.start[1]+40) return [side(dir)];
      run.perch=true;
      return null;
    }
    if (self.grounded) {
      // Crossing the end of the shelf can give one landing tick
      // before the feet leave its edge. Keep the downward input.
      if (!run.long && self.lineId===top.lineId && self.state==='RSI_JUMP_LANDING' &&
          previous.includes('DOWN') && (edge(top,dir)-self.x)*dir<25 && age<44)
        return ['DOWN'];
      if (run.turned) {
        if (self.lineId!==base || self.state!=='RSI_WALK' || foe.state!=='RSI_JUMP_DOWN' ||
            foe.invincible || foe.forceInvincible || foe.vy>=0 ||
            Math.abs(self.x-foe.x)>65 || foe.y-self.y<145 || foe.y-self.y>245 ||
            self.buffControls?.attackBlock || self.canNotAttackTime) return reset();
        if (tick===run.turned+1 && self.facing===-dir) return [side(dir)];
        const jab=tick===run.turned+2 && foe.vx*dir>0 && self.facing===dir && !previous.includes('Z');
        reset();
        return jab?['Z']:null;
      }
      if (!run.long || self.lineId!==base || self.state!=='RSI_JUMP_LANDING' ||
          !['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(foe.state) ||
          Math.abs(foe.x-self.x)>160 || foe.y-self.y<205 || foe.y-self.y>275) return reset();
      if (foe.forceInvincible>0 || foe.invincible || foe.vy>=0 || (foe.x-self.x)*dir>0) return [];
      if (foe.vx*dir>=0 || self.canNotJumpTime || self.buffControls?.jumpBlock) return reset();
      run.turned=tick;
      return [side(-dir),'UP'];
    }
    if (!['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) ||
        (!foe.state.includes('STANDUP_ROLLING_') &&
          !['RSI_JUMP_UP','RSI_DASH_JUMP','RSI_WAIT'].includes(foe.state))) return reset();
    // Clear the edge on the way down. Carry further past a funded
    // defender so their jump has to cross over before they can swing.
    const room=(edge(top,dir)-self.x)*dir;
    if (room>(run.long?-28:65) && age<40) return [side(dir)];
    return ['DOWN'];
  }
  return {keys,reset};
}
