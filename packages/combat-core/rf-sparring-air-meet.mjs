// Intercept two fast, rising dash jumps. At Z startup the two fighters
// have about six more samples of closing speed before contact. Wait for
// matching arcs so that an early slash will not pass below a high jump.
export function createAirMeet() {
  let plan;
  function reset() { plan=null; return null; }
  function keys(self,foe,tick,previous,held,events) {
    if (self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null ||
        self.worldStop || foe.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.downForce || self.manaBreak?.pendingDown ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.knockdown?.activated ||
        foe.manaBreak?.pendingDown || Math.abs(self.z-foe.z)>22) return reset();
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
    const gap=(foe.x-self.x)*dir,height=foe.y-self.y;
    if (plan) {
      if (foe.id!==plan.target || tick!==plan.last+1 || dir!==plan.dir ||
          tick-plan.start>46 || gap<0 || gap>510) return reset();
      plan.last=tick;
      if (!plan.confirmed) {
        if (self.state!=='RSI_DASH_JUMP_COMBO_Z') return reset();
        plan.confirmed=events.some(e=>e.type==='hit' && e.actorId===self.id &&
          e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered &&
          e.origin?.state==='RSI_DASH_JUMP_COMBO_Z');
        if (!plan.confirmed) return null;
      }
      if (plan.second) {
        // A standing jab can start on the landing itself. If the
        // target flew higher, run underneath and use the longer
        // startup of dash Z to catch the descent instead.
        if (!['RSI_DAMAGE_AIR_SMALL','RSI_DAMAGE_SMALL_FRONT'].includes(foe.state))
          return reset();
        if (!self.grounded || self.hitStop || foe.hitStop || self.canNotAttackTime>0 ||
            previous.includes('Z') || held.some(k=>k!==forward && k!=='UP')) return null;
        // With a higher bounce, dash Z passes underneath. Coast
        // through the run-out and jab before the landing instead.
        if (self.state==='RSI_DASH_JUMP_LANDING' && height>333) plan.high=true;
        if (plan.high && gap<221 && height>=135 && foe.vy< -600 &&
            (self.state==='RSI_DASH' || self.state==='RSI_DASH_END')) {
          if (height>175) return [];
          reset();
          return ['Z'];
        }
        const jab=self.state==='RSI_DASH_JUMP_LANDING' && foe.grounded &&
          gap>=180 && gap<=300 && height>=-65 && height<=10;
        const dash=self.state==='RSI_DASH' && !foe.grounded && foe.vy< -600 &&
          gap>=150 && gap<=216 && height>=145 && height<=250;
        if (!jab && !dash) return null;
        reset();
        return ['Z'];
      }
      // ZZ would knock the target down. Land, then cut again on the
      // next rising jump before the falling target can recover.
      if (foe.state!=='RSI_DAMAGE_AIR_SMALL' || foe.grounded) return reset();
      if (self.grounded) plan.landed=true;
      // Preserve an Up edge for the resumed dash. Wait one more
      // sample for a slow descent just above the blade.
      if (self.state==='RSI_DASH_JUMP_LANDING' && height>340 && gap<335 &&
          held.includes('UP') && held.every(k=>k==='UP' || k===forward)) return [forward];
      if (!plan.landed || self.state!=='RSI_DASH_JUMP' || self.grounded ||
          self.hitStop || foe.hitStop || self.canNotAttackTime>0 || previous.includes('Z') ||
          self.vy<1600 || foe.vy>=0 || gap<245 || gap>370 ||
          height<195 || height>342 || height>320 && foe.vy> -600 ||
          held.some(k=>k!==forward)) return null;
      plan={target:foe.id,start:tick,last:tick,dir,second:true};
      return ['Z'];
    }
    if (foe.professionId!=='LK' && foe.professionId!=='GM' ||
        self.state!=='RSI_DASH_JUMP' || foe.state!=='RSI_DASH_JUMP' ||
        self.grounded || foe.grounded || self.hitStop || foe.hitStop ||
        self.canNotAttackTime>0 || previous.includes('Z') || held.some(k=>k!==forward) ||
        dir!==-foe.facing || self.vx*dir<1000 || foe.vx*dir> -1000 ||
        self.vy<1000 || foe.vy<1000 || Math.abs(height)>85) return null;
    const closing=(self.vx-foe.vx)*dir;
    const reach=gap-closing*.1,rise=height+(foe.vy-self.vy)*.1;
    if (reach<150 || reach>235 || Math.abs(rise)>50) return null;
    plan={target:foe.id,start:tick,last:tick,dir};
    return [forward,'Z'];
  }
  return {keys,reset};
}
