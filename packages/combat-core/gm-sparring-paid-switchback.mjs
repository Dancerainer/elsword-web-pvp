import {normalFloor} from './sparring-lane-navigation.mjs';

const side = sign => sign>0 ? 'RIGHT' : 'LEFT';
const level = line => line && normalFloor(line) && line.end[0]>line.start[0] &&
  Math.abs(line.start[1]-line.end[1])<10;

// A walk into empty space can be suppressed at the lip. Check whether
// the very same direction has an elevated landing in this depth lane.
function escapeStep(self,foe,map) {
  const settled=['ESSI_SWORD_WAIT','RSI_WAIT'].includes(self.state) && self.animationTime>=.07 &&
    foe.animationTime<=.8 && /^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(foe.state);
  const immediate=self.state==='ESSI_SWORD_WAIT' && foe.state==='RSI_DAMAGE_DOWN_FRONT' && foe.animationTime<=.36;
  // Once the retreat reaches the lip, an LK on the raised center
  // deck can pay for Mortal Blow and awaken. Allow one MP of recovery
  // during the run and start climbing before he leaves the ground.
  const funded=foe.mp+1>=100;
  // With Critical Dive affordable and the knight still short of MP,
  // keep the intercept lane open during the long wake-up instead.
  const feint=!funded && self.mp>=70 && foe.mp>self.mp && foe.state==='RSI_DAMAGE_AIR_DOWN_LANDING' &&
    !(self.cooldowns?.[28036]>0) && self.loadout?.some(slot=>slot?.skillId===28036);
  const distant=(self.state==='RSI_WAIT'||self.state==='ESSI_SWORD_WAIT') &&
    self.lineId!==foe.lineId && foe.lineId!=null && foe.y-self.y>=120 && foe.y-self.y<=190 &&
    !self.buffControls?.dashBlock && !self.manaBreak?.active && !self.manaBreak?.pendingDown &&
    !self.knockdown?.activated && self.mp<100 && (funded || feint) && foe.awakening?.orbs>0 && !self.superArmor &&
    self.facing*(self.x-foe.x)>900 && Math.abs(foe.z-self.z)<20 &&
    /^(?:RSI_DAMAGE_(?:AIR_DOWN_LANDING|DOWN_(?:FRONT|BACK))|ESSI_STANDUP_ROLLING_)/.test(foe.state);
  if ((!distant && !immediate && !settled) || !self.grounded || self.canNotJumpTime>0 ||
      self.lineId==null || (!distant && self.lineId!==foe.lineId) ||
      !foe.invincible || !foe.grounded || foe.superArmor ||
      Math.abs(self.vx)>25 || (!distant && Math.abs(self.y-foe.y)>15)) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  const dir=Math.sign(self.x-foe.x);
  if (!dir || !level(floor) || (dir>0?floor.nextLine:floor.beforeLine)!==-1) return null;
  const [back,front]=dir>0?['start','end']:['end','start'];
  const dx=floor[front][0]-floor[back][0],dz=floor[front][2]-floor[back][2];
  const len=Math.hypot(dx,dz),x=dx/len,z=dz/len;
  const along=(a,b)=>(a[0]-b[0])*x+(a[2]-b[2])*z;
  const at=(actor,p)=>(actor.x-p[0])*x+(actor.z-p[2])*z;
  const away=p=>Math.abs((p[0]-self.x)*z-(p[2]-self.z)*x);
  const room=-at(self,floor[front]);
  const gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  if (room<45 || room>155 || (!distant && gap>470)) return null;
  const step=map.lines.find(l=>level(l) && l.start[1]-self.y>=215 && l.start[1]-self.y<=265 &&
    away(l[back])<15 && away(l[front])<22 && Math.abs(along(l[back],floor[front]))<=65 &&
    along(l[front],l[back])>=440);
  if (!step) return null;
  // The return jump goes above the wake-up lane. Never turn onto a
  // shelf that only appears to line up in horizontal screen coordinates.
  const high=map.lines.find(l=>level(l) && l.start[1]-step.start[1]>=215 &&
    l.start[1]-step.start[1]<=265 && away(l[front])<=20 && away(l[back])<=25 &&
    Math.abs(along(l[front],step[back]))<=65 && along(l[front],l[back])>=350);
  const route={floor,step,high,dir,front,back,at};
  // Stay on a straight lane. A short outward step with no way back
  // above the pursuer would just leave GM in a different corner.
  if (distant) {
    if (!high || Math.abs(z)>=.03 || feint && at(self,step[back])>-20) return null;
    return {...route,distant:true,feint};
  }
  if (high && immediate && gap<=340) return route;
  // A retreat can stop at a lip after the initial dash. Even a
  // single landing clears the returning dash slash on a straight lane.
  if (!settled || self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      self.knockdown?.activated || Math.abs(z)>.02 || Math.abs(self.z-foe.z)>15 ||
      Math.abs(self.z-floor[front][2])>15 || !high && !map.lines.some(l=>
        level(l) && floor.start[1]-l.start[1]>=215 && floor.start[1]-l.start[1]<=265 &&
        away(l[back])<15 && away(l[front])<22 &&
        along(step[back],l[back])>=-15 && along(l[front],step[back])>=350)) return null;
  return route;
}

export function createGmPaidSwitchback() {
  let plan;
  function reset(){plan=null;return null;}
  function keys(self,foe,map,tick,previous,advantage,held) {
    if (!advantage?.paid || advantage.groundFire || !map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.buffControls?.inputBlock || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
        self.skillId!=null || self.downForce || foe.professionId!=='LK' ||
        held.some(k=>!['UP','DOWN','LEFT','RIGHT'].includes(k))) return reset();
    if (!plan && foe.superArmor && !advantage.protected && self.state==='ESSI_SWORD_WAIT' &&
        self.grounded && self.animationTime>.16 && !held.length && !previous.length && self.y-foe.y>=180) {
      const high=map.lines.find(l=>l.lineId===self.lineId);
      const armor=foe.buffs?.find(b=>b.templateId===18)?.finalizers?.find(t=>t.kind==='time')?.remaining;
      if (!level(high) || !(armor>1) || Math.abs(high.start[2]-high.end[2])<45) return null;
      const length=Math.hypot(high.end[0]-high.start[0],high.end[2]-high.start[2]);
      if (length<350 || length>570) return null;
      plan={patrol:high,start:tick,last:tick-1,dir:self.x<(high.end[0]+high.start[0])/2?1:-1};
    }
    if (!plan) {
      if (held.length || previous.length || !advantage.protected || foe.skillId!=null) return null;
      plan=escapeStep(self,foe,map);
      if (!plan) return null;
      plan.start=tick;
    } else if (tick!==plan.last+1 || tick-plan.start>145) return reset();
    plan.last=tick;
    if (plan.patrol) {
      const line=plan.patrol;
      if (!self.grounded || !map.lines.includes(line) || self.lineId!==line.lineId ||
          !foe.superArmor || self.y-foe.y<150 || !['ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state)) return reset();
      const aim=plan.dir>0?line.end:line.start;
      if (Math.hypot(aim[0]-self.x,aim[2]-self.z)<100) return reset();
      return [side(plan.dir)];
    }
    const {floor,step,high,dir,front,back,at}=plan;
    const out=side(dir),inside=side(-dir);
    if (!map.lines.includes(floor) || !map.lines.includes(step) || high && !map.lines.includes(high)) return reset();
    if (plan.feint) {
      if (foe.skillId!=null || foe.superArmor || Math.abs(self.x-foe.x)<520) return reset();
      // Shorten the first hop on the way up. Jump on the landing to
      // cancel recovery while LK is still protected on the center deck.
      if (!plan.jumped) {plan.jumped=true;return ['UP'];}
      if (!self.grounded) return !plan.second && self.vy>0 && self.y-floor.start[1]>190?['DOWN']:[];
      if (plan.second || !foe.invincible || self.lineId!==floor.lineId ||
          self.state!=='RSI_JUMP_LANDING' || self.canNotJumpTime>0) return reset();
      plan.second=true;
      return ['UP'];
    }
    if (plan.returning) {
      if (self.grounded && self.lineId!==high.lineId) return reset();
      return at(self,high[front])>-215 ? [inside] : reset();
    }
    if (plan.distant) {
      // The knight may already be in the air as GM lands on the
      // intermediate ledge. Keep climbing while the separation holds.
      if (foe.skillId!=null || Math.abs(self.x-foe.x)<360) return reset();
    } else if (!advantage.protected || !foe.grounded || !foe.invincible || foe.skillId!=null) return reset();
    if (!self.grounded) {
      if (!plan.jumped) return reset();
      // A recent direction tap can turn the first air input into a dash
      // below the lip. Get above the step before steering a vertical jump.
      if (plan.vertical && self.y<step.start[1] && self.vy>0) return [];
      return at(self,step[back])<125?[out]:[];
    }
    if (self.lineId===floor.lineId) {
      if (plan.jumped || self.canNotJumpTime>0) return reset();
      if (self.facing===dir) {
        plan.jumped=true;
        plan.vertical=self.state!=='RSI_WALK';
        return plan.vertical?['UP']:[out,'UP'];
      }
      return [out];
    }
    if (!high || self.lineId!==step.lineId) return reset();
    if (['RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING'].includes(self.state)) return [];
    if (!['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state)) return reset();
    if (at(self,high[front])<300 && -at(self,step[front])>85) return [out];
    if (self.canNotJumpTime>0 || previous.includes('UP')) return reset();
    plan.returning=true;
    return [inside,'UP'];
  }
  return {keys,reset};
}
