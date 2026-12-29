import {pairedHopKeys} from './sparring-armor-standoff.mjs';
import {normalFloor,surfaceBelow} from './sparring-lane-navigation.mjs';

const flat=(line,z)=>line && normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=5 &&
  [line.start,line.end].every(p=>Math.abs(p[2]-z)<25);

function centerPlan(self,foe,map,dir,frame) {
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  if (!flat(deck,self.z) || Math.abs(deck.end[0]-deck.start[0])<2600) return null;
  const lip=(dir>0?deck.end:deck.start)[0], key=dir>0?'RIGHT':'LEFT';
  if ((lip-self.x)*dir<720) return null;
  const at=(offset,y)=>surfaceBelow(map,lip+dir*offset,y,self.z,20);
  const step=at(160,self.y),bottom=at(160,self.y-260);
  if (!flat(step,self.z) || !flat(bottom,self.z) ||
      Math.abs(step.start[1]-self.y+240)>10 || Math.abs(bottom.start[1]-self.y+480)>10 ||
      at(-160,self.y)!==step || at(-160,self.y-260)!==bottom ||
      at(500,self.y)!==step || at(500,self.y-260)!==bottom) return null;
  const low=foe.grounded && foe.lineId===bottom.lineId && Math.abs(foe.y-bottom.start[1])<=5;
  if (low) {
    if ((foe.x-lip)*dir<230 || foe.vx*dir<0 || !['RSI_DASH','RSI_DASH_END'].includes(foe.state))return null;
  } else if ((foe.lineId??foe.lastTouchLineId)!==deck.lineId ||
       Math.abs(foe.y-self.y)>360 || (lip-foe.x)*dir<150) return null;
  return {map,dir,deck,step,bottom,lip,key,low,at:frame};
}

// Under a two-step overhang a full jump would land beside the
// armored chaser. Stay on the sheltered floor. Use short paired
// steps at distance and keep walking as the knight comes down.
function shelteredFloor(self,foe,map,dir,gap) {
  if (!self.grounded || self.state!=='RSI_WAIT' || Math.abs(self.vx)>5 ||
      !foe.grounded || gap<620 || gap>1150 || Math.abs(foe.y-self.y-480)>10) return null;
  const low=map.lines.find(l=>l.lineId===self.lineId);
  const deck=map.lines.find(l=>l.lineId===foe.lineId);
  const cover=surfaceBelow(map,self.x,self.y+300,self.z,20);
  if (!flat(low,self.z) || !flat(cover,self.z) || !flat(deck,self.z) ||
      Math.abs(cover.start[1]-self.y-240)>10 ||
      (dir>0 ? cover.beforeLine : cover.nextLine)!==-2) return null;
  const back=dir>0?'start':'end', front=dir>0?'end':'start';
  const limit=(dir>0?map.bounds?.min:map.bounds?.max)?.[0];
  if (limit==null || Math.abs(low[back][0]-limit)>5 ||
      (self.x-low[back][0])*dir>110 || (low[front][0]-self.x)*dir<600 ||
      Math.abs(low[front][0]-cover[front][0])>10 || Math.abs(low[back][0]-cover[back][0])>10 ||
      (low[front][0]-deck[back][0])*dir<160 || (deck[front][0]-deck[back][0])*dir<2600) return null;
  return {dir,map,low,cover,deck};
}

// If the knight's jump runs out near the edge of the upper deck, a full
// spring rebound leaves GM too high to reach the next jab. Brake the
// ascent, then swing as the blade clears the lower shelf.
function brakeSpring(self,foe,map,previous,held,dir,gap) {
  if (self.state!=='RSI_JUMP_UP' || foe.state!=='RSI_JUMP_UP' || self.facing!==dir ||
      self.vy<1800 || foe.vy<=0 || gap<100 || gap>290 || foe.vx*dir>0 ||
      held.some(k=>!['LEFT','RIGHT','DOWN','Z'].includes(k)) || previous.includes('Z') ||
      !previous.includes('DOWN') && self.vy<3100) return null;
  const shelf=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if(!flat(shelf,self.z))return null;
  const y=shelf.start[1];
  const deck=surfaceBelow(map,self.x,y+280,self.z,20);
  if(!flat(deck,self.z) || Math.abs(deck.start[1]-y-240)>10 ||
      self.y<y-440 || self.y>y+35 || foe.y-self.y<140) return null;
  // Horizontal drag acts before each step. Project the landing relative to the edge.
  const edge=(dir>0?deck.end:deck.start)[0];
  const speed=Math.abs(foe.vx);
  const outside=(foe.x-edge)*dir - speed*Math.max(0,speed/4000-1/120);
  // A late jump can also clear the lip just before contact. Keep
  // the normal slash for higher jumps that will land on the deck.
  if (outside< -55 || outside>24 || outside<0 && foe.y-self.y>300 ||
      surfaceBelow(map,edge+dir*45,y+30,self.z,20)!==shelf) return null;
  if (self.y<y-15)return [dir>0?'RIGHT':'LEFT','DOWN'];
  return gap<=180 && !(self.canNotAttackTime>0)?['Z','DOWN']:null;
}

// Close a large lead from the center deck during the end of Iron Body.
// Stop the pursuit on a turn, a skill, or a change of supported lane.
export function createGmLateArmorApproach(){
  let shelter,still=0;
  function clearShelter(){shelter=null;still=0;return null;}
  function shelterKeys(self,foe,map,frame,previous,held,dir,gap,left) {
    if(!foe.superArmor || left<=.63 || self.canNotJumpTime>0 ||
        !/^RSI_(?:WAIT|WALK|DASH|DASH_END|JUMP_(?:UP|DOWN|LANDING))$/.test(foe.state) ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)))return clearShelter();
    if(!shelter){
      if (left<2.6 || held.length || previous.length ||
          !self.grounded || self.state!=='RSI_WAIT')return clearShelter();
      if (++still<9) return null;
      shelter=shelteredFloor(self,foe,map,dir,gap);
      if (!shelter)return clearShelter();
      shelter.start=frame;
    }
    const {low,cover,deck,start}=shelter;
    const support=foe.grounded ? foe.lineId : foe.lastTouchLineId;
    // A jumping knight can pass another ledge on the way up.
    const above=support===deck.lineId || support===cover.lineId ||
      !foe.grounded && foe.y>=deck.start[1];
    if (shelter.map!==map || dir!==shelter.dir || gap<45 || gap>1500 ||
        !above || foe.y-self.y<195 || !map.lines.includes(low) || !map.lines.includes(cover) ||
        !flat(low,self.z) || !flat(cover,self.z) ||
        (self.grounded ? self.lineId : self.lastTouchLineId)!==low.lineId ||
        (dir>0 ? low.end[0]-self.x : self.x-low.start[0])<240 ||
        shelter.last!=null && frame!==shelter.last+1) return clearShelter();
    shelter.last=frame;
    // Allow the landing to settle before each new double tap.
    const beat=(frame-start)%25;
    if (!beat && (gap<=610 || left<=2.1 || foe.y-self.y<=420)) shelter.walk??=frame;
    if (shelter.walk==null) return pairedHopKeys(shelter,self,beat,previous)??[];
    const forward=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    const turn=(frame-shelter.walk)%27;
    return turn<8?[forward]:turn>8 && turn<17?[back]:[];
  }

  // Use a pair of short hops while there is room for both landings.
  // If the knight turns back the ordinary escape controller takes over.
  let wait=0,hop;
  function resetFeint(){wait=0;hop=null;return null;}
  function feintKeys(self,foe,map,frame,previous,held,dir,gap,left) {
    if(!foe.superArmor || left<=1.8 || self.canNotJumpTime>0 ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)))return resetFeint();
    if(hop){
      if(map!==hop.map || gap<850 || dir!==-hop.dir ||
          self.grounded && self.lineId!==hop.floor)return resetFeint();
      return pairedHopKeys(hop,self,frame-hop.at,previous)??resetFeint();
    }
    if(left<(gap>1900?1.8:2.1) || !self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
        held.length || Math.abs(self.vx)>3)return resetFeint();
    if(++wait<12)return null;
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if(!flat(deck,self.z))return resetFeint();
    const room=dir>0?self.x-deck.start[0]:deck.end[0]-self.x;
    const front=dir<0?self.x-deck.start[0]:deck.end[0]-self.x;
    if(room>205 && front>1900 && gap>=1100 && foe.vx*dir>=-750 &&
        Math.abs(foe.y-self.y)<630 && surfaceBelow(map,self.x-dir*195,self.y+95,self.z,20)===deck){
      hop={dir:-dir,at:frame,map,floor:self.lineId};wait=0;
      return pairedHopKeys(hop,self,0,previous);
    }
    resetFeint();
    if(room<110 && front>600 && gap>=300 && gap<530 &&
        foe.state==='RSI_DASH_JUMP' && foe.vx*dir< -1000 && foe.vy<0 &&
        foe.y-self.y>80 && foe.y-self.y<250 &&
        surfaceBelow(map,self.x,self.y+400,self.z,20)===deck &&
        surfaceBelow(map,foe.x,self.y+20,self.z,20)===deck)return ['UP'];
    return null;
  }
  let run,armorAt,stepRun,returning=false;
  // The same spring can put LK one step higher. A held UP can run
  // off the inside lip while the landing is locked. Let the slide slow,
  // double tap again and brake as the blade clears the upper floor.
  function followStep(self,foe,map,frame,dir,gap,previous) {
    if (armorAt==null || frame-armorAt>75 || foe.superArmor || !foe.grounded ||
        !['RSI_JUMP_LANDING','RSI_WAIT','ESSI_SWORD_WAIT'].includes(foe.state))return reset();
    if (!stepRun) {
      if (self.state!=='RSI_JUMP_LANDING' || !self.grounded || self.facing===dir ||
          self.vx*dir>=0 || foe.state!=='RSI_JUMP_LANDING' || gap<335 || gap>440 ||
          Math.abs(foe.y-self.y-240)>10 || self.canNotJumpTime>0)return null;
      const base=map.lines.find(l=>l.lineId===self.lineId);
      const top=map.lines.find(l=>l.lineId===foe.lineId);
      if (!flat(base,self.z) || !flat(top,self.z))return null;
      const edge=(dir>0?base.end:base.start)[0];
      if (Math.abs((dir>0?top.start:top.end)[0]-edge)>5 ||
          (edge-self.x)*dir<70 || (edge-self.x)*dir>140 ||
          (foe.x-edge)*dir<210 || (dir>0?top.end[0]-foe.x:foe.x-top.start[0])<5) return null;
      stepRun={base,top,dir,map,begin:frame};
    }
    const step=stepRun;
    if (step.map!==map || dir!==step.dir || foe.lineId!==step.top.lineId ||
        frame-step.begin>24 || gap>475 || step.tick!=null && step.tick+1!==frame)return reset();
    step.tick=frame;
    const forward=dir>0?'RIGHT':'LEFT';
    if (step.brake) {
      reset();
      return self.state==='RSI_JUMP_UP' && self.facing===dir && gap<205 && !previous.includes('Z')?['Z']:null;
    }
    if(self.grounded) {
      if(self.lineId!==step.base.lineId || self.canNotJumpTime>0)return reset();
      if(step.start==null && self.state==='RSI_JUMP_LANDING' && Math.abs(self.vx)>330)return [];
      step.start??=frame;
      const age=frame-step.start;
      if (age===0 || age===2)return [forward];
      if (age===1)return [];
      return age===3 && self.state==='RSI_DASH'?[forward,'UP']:reset();
    }
    if(self.state!=='RSI_DASH_JUMP'||self.vy<0)return reset();
    if(gap>160 || self.y<foe.y-15)return [forward];
    step.brake=true;
    return [dir>0?'LEFT':'RIGHT'];
  }

  function reset(){clearShelter();resetFeint();run=null;stepRun=null;return null;}
  function keys(self,foe,map,frame,previous,held){
    // Extend the reserve only through uninterrupted hit reactions.
    // A new armor, a recovery, or a paid break ends the string.
    returning=(returning || armorAt!=null && frame-armorAt<=280) &&
      foe.professionId==='LK' && !foe.superArmor && !foe.invincible && !(foe.forceInvincible>0) &&
      !foe.manaBreak?.pendingDown && /^RSI_DAMAGE_(SMALL|BIG|AIR_(SMALL|UP|FALL|FLY))/.test(foe.state);
    const iron=foe.buffs?.find(b=>b.templateId===18);
    if (foe.professionId==='LK' && foe.superArmor && foe.mp<foe.manaBreak?.minimumCharge && iron)
      armorAt=frame;
    if(foe.professionId!=='LK'||!(foe.mp<foe.manaBreak?.minimumCharge)||
        self.skillId!=null||foe.skillId!=null||self.hitStop>0||self.worldStop>0||self.inputLock>0||
        self.buffControls?.dashBlock||self.buffControls?.inputBlock||
        self.manaBreak?.active||self.manaBreak?.pendingDown||
        foe.invincible||foe.forceInvincible>0||Math.abs(self.z-foe.z)>30||self.hp<=0||foe.hp<=0||
        self.state.startsWith('RSI_DAMAGE_')||!map?.lines)return reset();
    const left=iron?.finalizers?.find(f=>f.kind==='time')?.remaining??0;
    const dir=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    if(!run){
      if (!foe.superArmor && armorAt!=null && frame-armorAt<=75) {
        const brake=brakeSpring(self,foe,map,previous,held,dir,gap);
        if (brake)return brake;
      }
      const covered=shelterKeys(self,foe,map,frame,previous,held,dir,gap,left);
      if(covered)return covered;
      if(stepRun || self.state==='RSI_JUMP_LANDING' && !foe.superArmor) {
        const step=followStep(self,foe,map,frame,dir,gap,previous);
        if(step)return step;
      }
      const feint=feintKeys(self,foe,map,frame,previous,held,dir,gap,left);
      if(feint)return feint;
      // A dash covers about 810 units per second. Keep a margin in
      // case the target turns back or leaves the upper platform.
      if(!foe.superArmor || !(left>0 && left<2.2)||!self.grounded||
          !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state)||previous.length||self.canNotJumpTime>0||
          held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))||
          foe.vx*dir< -760||gap<1200||gap<600+left*850)return null;
      run=centerPlan(self,foe,map,dir,frame);
      if(!run)return null;
    }
    const {key,low,lip,deck,bottom}=run;
    const room=(lip-self.x)*dir;
    if(run.map!==map||dir!==run.dir||frame-run.at>160||
        run.last!=null && frame!==run.last+1 ||
        foe.vx*dir< -750 && gap<1400 || low && foe.lineId!==bottom.lineId)return reset();
    run.last=frame;
    if (run.brake) {
      reset();
      if (self.state==='RSI_JUMP_UP' && !foe.superArmor && gap<280 && self.facing===dir &&
          foe.state==='RSI_JUMP_UP' && !previous.includes('Z'))return ['Z'];
      return null;
    }
    if (run.until && frame>=run.until)return reset();
    if (!low && left>0 && left<.18 && !run.until && self.state==='RSI_DASH' && gap>680 && gap<1120)
      run.until=frame+65;
    if (run.until && foe.superArmor && !(left>0 && left<.4))return reset();
    if (!low && run.until && !foe.superArmor){
      if(room<230)return reset();
      if ((foe.lineId??foe.lastTouchLineId)!==deck.lineId) {
        // LK can pass the lip of the next shelf while rising.
        const shelf=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
        if(foe.grounded || gap>275 || foe.state!=='RSI_JUMP_UP' || !flat(shelf,self.z) ||
            Math.abs(shelf.start[1]-deck.start[1]-240)>10)return reset();
      }
      if(gap<=240) {
        // Brake once to convert the dash slash into a rising Z. The
        // shorter recovery lets the blade touch down on the next shelf.
        if (gap>=180 && self.state==='RSI_DASH_JUMP' && self.vy>1200 && self.vy<2180 &&
            foe.state==='RSI_JUMP_UP' && foe.y-self.y>70 && foe.y-self.y<170) {
          run.brake=true;
          return [dir>0?'LEFT':'RIGHT'];
        }
        // Let the rebound gain height before starting the air slash.
        if (gap>=176 && self.state==='RSI_DASH_JUMP' && self.vy>1300 &&
            foe.state==='RSI_JUMP_UP' && foe.y-self.y>150) return [key];
        return reset();
      }
      if(self.state==='RSI_DASH' && self.canNotJumpTime<=0 && gap<1000)return [key,'UP'];
      return self.state==='RSI_DASH'||self.state==='RSI_DASH_JUMP'?[key]:reset();
    }
    if (low && !run.until && left>0 && left<.4 && gap>=900 && self.state==='RSI_DASH')
      run.until=frame+93;
    if (low && run.until) {
      // Two stacked landings. Brake before the upper one so that a
      // buffered UP cannot carry the fighter back above the target.
      if (self.state==='RSI_DASH_JUMP' && self.jumpOnLanding && self.vy< -230 &&
          !previous.includes('DOWN') && self.y-run.step.start[1]<85 && room<110 && room>0)
        return [key,'DOWN'];
      if(self.state==='RSI_DASH' && self.lineId===deck.lineId && room<360 &&
          room>240 && self.canNotJumpTime<=0 && !previous.includes('DOWN'))return [key,'DOWN'];
      return self.state==='RSI_DASH' && self.lineId===deck.lineId || self.state==='RSI_DASH_JUMP'?[key]:reset();
    }
    if(!foe.superArmor||left<=0||gap<520+left*300||!self.grounded||self.lineId!==deck.lineId||room<145||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k)))return reset();
    return self.state==='RSI_DASH'||!previous.includes(key)?[key]:[];
  }
  // A returning knight can fund a break on the next few jabs.
  // Keep enough MP for the next catch instead of spending 255 on a buff.
  function pressingShelf(self,foe,map,frame,nearCap=false) {
    if (foe.professionId!=='LK' || armorAt==null || !returning && frame-armorAt>280 || !self.grounded || !foe.grounded ||
        foe.superArmor || foe.invincible || self.lineId!==foe.lineId || foe.skillId!=null ||
        !/^RSI_DAMAGE_(SMALL|BIG)_/.test(foe.state) || Math.abs(foe.x-self.x)>280) return false;
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    // On wide floors, save the 255 MP buff near the cap. Keep the
    // cheaper Power Break available while still building the gauge.
    return flat(floor,self.z) && (Math.abs(floor.start[0]-floor.end[0])<1550 ||
      nearCap && returning && foe.mp>=foe.manaBreak?.minimumCharge);
  }
  return {keys,pressingShelf,reset(){armorAt=null;returning=false;reset();}};
}
