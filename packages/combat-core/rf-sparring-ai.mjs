import {createRfShelfLift} from './rf-sparring-shelf-lift.mjs';
import {createAirMeet} from './rf-sparring-air-meet.mjs';
import {createRfWakeCross} from './rf-sparring-wake-cross.mjs';
import {createStoppedSlash} from './sparring-stopped-slash.mjs';
import {createRisingShelfCatch} from './rf-sparring-rising-shelf.mjs';
import {createRavenSpringCounter} from './rf-sparring-spring-counter.mjs';
import {naturalMpGain} from './pvp-resource-formulas.mjs';
import {createRavenBurstLanding,createRavenBurstRetreat} from './rf-sparring-annihilation-retreat.mjs';
import {createKnightShelfExit} from './rf-sparring-knight-shelf-exit.mjs';
import {createShadowStepReturn,createFrozenRavenShelf,createRearLedgeCatch,createSpikeLandingJab} from './rf-sparring-ledge-catches.mjs';
import {grandMasterApproach} from './rf-sparring-gm-approach.mjs';
import {createKnightLipRun} from './rf-sparring-knight-lip-run.mjs';
import {createShelfTurnSlash} from './rf-sparring-shelf-turn.mjs';
import {createFrozenKnightDrop} from './rf-sparring-frozen-knight.mjs';
import {createUnderpassExit,createRavenSpringPickup} from './rf-sparring-spring-pickup.mjs';
import {createRfDoubleAwakeningExit} from './rf-sparring-double-awakening.mjs';
import {createSwordApproach} from './rf-sparring-sword-approach.mjs';
import {createDestructionCross} from './rf-sparring-destruction-cross.mjs';
import {createRfEnduranceDrop} from './rf-sparring-endurance-drop.mjs';
import {createRfSlopeTurn} from './rf-sparring-slope-turn.mjs';
import {createArmoredLedgeJump} from './rf-sparring-armored-ledge.mjs';
import {createFrozenCrestFall,createRavenLandingJab} from './rf-sparring-frozen-landing.mjs';
import {createUpperDashPickup} from './rf-sparring-upper-dash.mjs';
import {createRfShelfPass} from './rf-sparring-shelf-pass.mjs';
import {createRfSpearClimb,createRfChargeClimb,createRfChargeExit,createRfShelfTurns} from './rf-sparring-charge-exit.mjs';
import {createRfRollingExit,feintRavenDashZ} from './rf-sparring-rolling-exit.mjs';
import {canCatchFallingBend} from './rf-sparring-falling-bend.mjs';
import {prepareRavenJabBreak} from './sparring-raven-jab-break.mjs';
import {createRampBait,drivesPastCrest,finishCrestDive,paidRampCatch,raisedKnightWall,risingShelfBlade,slopeBoltPickup} from './rf-sparring-ramp-pressure.mjs';
import {createRfPaidIntercept,rfMirrorApproach,rfPaidMirrorEntry,rfPaidRearApproach,rfPaidShelfReply,rfUnderpass,createRfTurnPickup} from './rf-sparring-paid-intercept.mjs';
import {createCoreExit} from './rf-sparring-core-exit.mjs';
import {createRfStandoffStep} from './rf-sparring-standoff-step.mjs';
import {createRfGuardReply} from './rf-sparring-guard-reply.mjs';
import {ravenRollExit,ravenWakeupBend} from './rf-sparring-wakeup-bend.mjs';
import {SKILL_FREE_STATES,ordinaryAwakeningKeys,shadowStepReturnAvailable} from './skill-availability.mjs';
import {createRfArmoredDash} from './rf-sparring-armored-dash.mjs';
import {anticipateKnightFollowup,createOpeningBreakPulse,rearmRavenAgainstKnight} from './sparring-break-rhythm.mjs';
import {retapRfBreak,createRfImpactHold,keepRfClashHold,anticipateGmLoop} from './rf-sparring-break-timing.mjs';
import {createPitRunway,standupRollRunway} from './sparring-pit-runway.mjs';
import {createSparringPitFootwork} from './sparring-pit-footwork.mjs';
import {createArmorSpacing} from './sparring-armor-spacing.mjs';
import {createSparringArmorRun} from './sparring-armor-run.mjs';
import {springRoute} from './gm-sparring-spring-escape.mjs';
import {createRfRearEscape} from './rf-sparring-rear-escape.mjs';
import {canStepThroughCrash,createRfArmoredReturn,paidShadowReturn} from './rf-sparring-shadow-return.mjs';
import {createRfWakeupClimb} from './rf-sparring-wakeup-climb.mjs';
import {createSpringRetreat} from './sparring-spring-retreat.mjs';
import {createRfCrestExit,createRfDeckFeint} from './rf-sparring-crest-exit.mjs';
import {createRfShortClimb} from './rf-sparring-short-climb.mjs';
import {createLaunchRetreat} from './sparring-launch-retreat.mjs';
import {createSlopeRelease,retreatArc} from './sparring-armor-standoff.mjs';
import {createBlockedDashExit} from './sparring-blocked-dash.mjs';
import {createSwitchbackExit} from './sparring-switchback.mjs';
import {createBreakRetap} from './sparring-break-retap.mjs';
import {createWakeupMobility} from './sparring-wakeup-mobility.mjs';
import {createCrossingJump} from './sparring-crossing-jump.mjs';
import {createRampCatch} from './rf-sparring-ramp-catch.mjs';
import {createGuardBait} from './rf-sparring-guard-bait.mjs';
import {createLedgeStop} from './rf-sparring-ledge-stop.mjs';
import {createRfGmFreeze} from './rf-sparring-gm-freeze.mjs';
import {createRfFrozenRise} from './rf-sparring-frozen-rise.mjs';
import {createRfFloorEscape,createRfLowChase,createRfRaisedTurn,createRfShelfClimb} from './rf-sparring-reentry.mjs';
import {createRfLipRise} from './rf-sparring-lip-rise.mjs';
import {createFallingSlash} from './rf-sparring-falling-slash.mjs';
import {lakeStep} from './rf-sparring-lake-move.mjs';
import {createLowerWallCatch,turnAtFrozenLip} from './rf-sparring-lower-wall.mjs';
import {createUpperReturn} from './rf-sparring-upper-return.mjs';
import {createRaisedLanding} from './rf-sparring-raised-landing.mjs';
import {createRavenShelfCarry} from './rf-sparring-shelf-carry.mjs';
import {createFrozenLanding} from './rf-sparring-frozen-step-catch.mjs';
import {createRavenStopLanding,uphillStopRush} from './rf-sparring-awakening-landing.mjs';
import {createFrozenAirRun,createTierIntercept,createHighIntercept,frozenJabKeys,holdForCrossing} from './rf-sparring-frozen-air-run.mjs';
import {createRisingStepCatch,createInsetAwakening,createFrozenRun,createHighKnightCut,createLowRisingCatch,inOpeningReach,holdFrozenSlash} from './rf-sparring-frozen-run.mjs';
import {createPaidRollRun} from './sparring-paid-roll-run.mjs';
import {guardEscape} from './sparring-guard-escape.mjs';
import {paidDropReply} from './sparring-paid-drop.mjs';
import {createRfShelfCrossing} from './rf-sparring-shelf-crossing.mjs';
import {createRfRunwayFeint} from './rf-sparring-runway-feint.mjs';
import {createStandupJump} from './sparring-standup-jump.mjs';
import {atArenaFloorEnd, canCollectBreak, keepCrossFloorJab, keepZzxAgainstAnnihilation, createRfSparringCombo, spikeWouldLosePickup, canJabBeforeLowShelf} from './rf-sparring-combo.mjs';
import {createRfSparringNavigation, RF_FINISHER_HEALTH_RATIO} from './rf-sparring-navigation.mjs';
import {createSparringPaidRushEscape,paidDashReply} from './sparring-paid-rush.mjs';
import {canJumpPastKnightTurn,canStepThroughKnightDash,createRfLinkedExit,createSlopeArmorRetreat,paidKnightDescent} from './rf-sparring-slope-armor-retreat.mjs';
import {createRfCrestEscape} from './rf-sparring-crest-escape.mjs';
import {createRfRageExit} from './rf-sparring-rage-exit.mjs';
import {createRfStandupPass} from './rf-sparring-standup-pass.mjs';
import {createRfArmorAscent} from './rf-sparring-armor-ascent.mjs';
import {createRfStandupSpacing,leapOverStandup} from './rf-sparring-standup-spacing.mjs';
import {createRfWallEvasion} from './rf-sparring-wall-evasion.mjs';
import {createRfRiseRefuge} from './rf-sparring-rise-refuge.mjs';
import {createRfIronSpacing,createRfOverhangExit} from './rf-sparring-iron-spacing.mjs';
import {createBoltLanding} from './rf-sparring-bolt-landing.mjs';
import {claimJump,openingReach,openScreenTarget} from './sparring-screen-pickup.mjs';
import {createFrozenSpike,frozenCornerDive,followLowDashRise} from './rf-sparring-frozen-descent.mjs';
import {createRfCrestRetreat} from './rf-sparring-crest-retreat.mjs';
import {canFinishKnightDescent,createRfInclineFeint,hasDownhillStepLanding,paidClimbKeys} from './rf-sparring-paid-incline.mjs';
import {createRfWakeupFeint,createRfRampRebound} from './rf-sparring-wakeup-feint.mjs';
import {createRfStackedReturn} from './rf-sparring-stacked-return.mjs';
import {createRavenLowerWakeEscape,createRfUpperWakeup} from './rf-sparring-upper-wakeup.mjs';
import {boltWakeupExit,bridgeRollJump,fallingGmCatch,createRfCornerExit,createRfRecoveryExit} from './rf-sparring-recovery-exit.mjs';
import {armorRetreatKeys, canThreatenMortalBlow, createSparringDisengage} from './sparring-disengage.mjs';
import {createSparringBreakAdvantage} from './sparring-break-advantage.mjs';
import {breakCounterThreat,breakWakeupKeys,IMPACT_SMASH} from './sparring-break-standup.mjs';
import {createSparringKnockdownPressure,createSparringWakeupFootwork} from './sparring-knockdown-pressure.mjs';
import {airCatchTakeoff, isClimbingToOpponent} from './sparring-air-approach.mjs';
import {isStandupRolling,STANDUP_INPUT_STATES} from './standup-policy.mjs';
import {createCrashDrop,waitForCrashDrop} from './rf-sparring-crash-drop.mjs';
import {isBungee, isJumpPlatform, lineType, lineMotionBasis} from './map-mechanics.mjs';
import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {bungeeBeyondEdge, clearDropDeck, highDropBeyondEdge, joinedFloor, normalFloor, offsetShelfApproach, surfaceBelow} from './sparring-lane-navigation.mjs';
import {createGuardedPassExit,createEndurancePickupExit,createEnduranceShelfRun,crossingDrop,dropInput,facingEnduranceEscape,hasEndurance,shelfPassUnder,wallPass} from './rf-sparring-endurance-route.mjs';

const freeJumpStates = new Set(['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP']);
const interceptableMovement = new Set([...freeJumpStates,'RSI_DASH','RSI_DASH_END','RSI_WALK']);
const neutralStates = new Set(SKILL_FREE_STATES);
const xCrash = 24010, weaponCrash = 24204, megaDrill = 24203;
const strongIronBody = 28218;
const chargedBolt = 24032, powerAssault = 24027;
const archenemy = 24008, shadowStep = 24217, javelin = 24029;
const knightArmorBreak = 21204, mortalBlow = 21034;
const knightScreenStops = new Set([mortalBlow, 21011]); // Mortal Blow and Sonic Blade
const criticalDive = 28036, grandMasterSonicBlade = 28011, drasticCharge = 28206, dodgeAndSlash = 28217;
const frontalJabs = new Set(['RSI_COMBO_Z', 'RSI_DASH_COMBO_Z']);

// The wind comes out before Raven can walk. On a closed shelf with
// a live spring, Step through it and rebound to the open center deck.
function burstSpring(self,map,front) {
  if (!(front>=100 && front<=260)) return false;
  const sign=self.facing,z=self.z;
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=8 &&
    Math.max(Math.abs(l.start[2]-z),Math.abs(l.end[2]-z))<=25;
  const [back,edge,wall,exit]=sign>0 ? ['start','end','beforeLine','nextLine'] :
    ['end','start','nextLine','beforeLine'];
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!flat(upper) || upper[wall]!==-2 || upper[exit]!==-1) return false;
  const lip=upper[edge][0];
  const lower=map.lines.find(l=>flat(l) && self.y-l.start[1]>=215 && self.y-l.start[1]<=265 &&
    Math.abs(l[edge][0]-lip)<=8 && Math.abs(l[back][0]-upper[back][0])<=8);
  const deck=map.lines.find(l=>flat(l) && l.start[1]-self.y>=215 && l.start[1]-self.y<=265 &&
    (l[back][0]-lip)*sign<=0 && (l[edge][0]-lip)*sign>=1750);
  return lower && deck && springRoute(map,upper,lower,deck,lip,sign,self);
}

// A pursuer can take Dodge and Slash on the first visible frame of
// Charged Bolt, before its stop. Estimate the gap on that frame. At
// the outer edge of the spikes a retreat can already be out of reach.
function canDodgeRearBolt(self,foe,map,gap) {
  if (foe.professionId!=='GM' || !foe.grounded || foe.skillId!=null ||
      self.lineId==null || self.lineId!==foe.lineId || foe.facing!==self.facing ||
      !['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(self.state) ||
      !neutralStates.has(foe.state) || foe.hitStop>0 || foe.worldStop>0 || foe.inputLock>0 ||
      foe.buffControls?.inputBlock || foe.buffControls?.skillBlock ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown || foe.cooldowns?.[dodgeAndSlash]>1/60 ||
      !foe.loadout?.some(slot=>slot?.skillId===dodgeAndSlash) ||
      (foe.mp<20 && !foe.buffs?.some(b=>b.templateId===326))) return false;
  const next=gap+(self.vx-foe.vx)*self.facing/60;
  if (next>470 || Math.abs(foe.y-self.y)>35 || Math.abs(foe.z-self.z)>35) return false;
  const floor=map?.lines?.find(l=>l.lineId===foe.lineId);
  return normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=8 &&
    Math.abs(floor.start[2]-floor.end[2])<=25 &&
    ((foe.facing>0?floor.end[0]:floor.start[0])-foe.x)*foe.facing>=450;
}

// After Power Assault, a jump Z can leave the victim actionable in the
// air. Use X Crash on the low launch only with a full core already flying
// at that same target. Its contribution matters for this finish.
function canFinishWithCore(self,foe,map) {
  const core=self.core;
  if (foe.professionId!=='LK' || foe.state!=='RSI_DAMAGE_AIR_FLY_BACK' || foe.grounded ||
      foe.hp>Math.min(50000,foe.hpMax*.19) || foe.invincible || foe.forceInvincible>0 ||
      foe.superArmor || foe.manaBreak?.pendingDown || foe.knockdown?.activated ||
      self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
      !(self.awakening.remaining>1.75) || core?.phase!=='attack' || core.attackLevel!==5 ||
      core.hit || core.targetId!==foe.id || self.lineId!==foe.lastTouchLineId) return false;
  const gap=(foe.x-self.x)*self.facing, height=foe.y-self.y;
  if (gap<130 || gap>190 || height<40 || height>95 || Math.abs(self.z-foe.z)>25 ||
      foe.vy<400 || foe.vy>850 || foe.vx*self.facing<900 || foe.vx*self.facing>1250) return false;
  const line=map?.lines?.find(l=>l.lineId===self.lineId);
  return normalFloor(line) && Math.abs(line.start[1]-line.end[1])<=8 &&
    Math.abs(line.start[2]-line.end[2])<=25 &&
    ((self.facing>0?line.end[0]:line.start[0])-foe.x)*self.facing>=600;
}

// After the first confirmed spike pickup, a funded knight can pay
// for the next break. Keep the connected command string on open
// ground, even at full MP. A fresh loop travels about 450 units.
function canKeepKnightLoop(self,foe,map,firstPickup) {
  const gauge=foe.manaBreak;
  if (foe.professionId!=='LK' || !gauge || !self.grounded || self.lineId==null ||
      // At critical HP, keep a confirmed loop when the knight can
      // break. A drive for excess MP can leave the knight free to retaliate.
      (self.hp>self.hpMax*.10 && (!(self.awakening.remaining>2) || (foe.hp<foe.hpMax*.5 && !gauge.charge))) ||
      foe.mp<gauge.minimumCharge || gauge.noDetonation ||
      foe.buffControls?.manaBreakBlock || foe.knockdown?.activated ||
      (foe.lineId ?? foe.lastTouchLineId)!==self.lineId || Math.abs(foe.z-self.z)>35) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  // A knight who hasn't started charging may need two more loops.
  // Re-evaluate the next landing after another confirmed pickup.
  const side=self.facing;
  const room=firstPickup && !gauge.charge ? 930 : 480;
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25 ||
      ((side>0?floor.end:floor.start)[0]-foe.x)*side<room) return false;
  // An almost charged break only needs the approaching jab. Otherwise
  // leave the existing shelf conversion in charge near a higher step.
  if (gauge.charge>=gauge.minimumCharge*.75) return true;
  return !map.lines.some(l=>l!==floor && normalFloor(l) &&
    l.start[1]>self.y+25 && l.start[1]<self.y+430 && Math.abs(l.start[2]-self.z)<35 &&
    ((side>0?l.end:l.start)[0]-foe.x)*side>=0 && ((side>0?l.start:l.end)[0]-foe.x)*side<=room);
}

function canFundCriticalDive(opponent) {
  return (opponent.cooldowns?.[criticalDive] ?? 0) <= 0 &&
    opponent.loadout?.some(slot => slot?.skillId === criticalDive &&
      opponent.mp >= (slot.branchId === 'memo-41' ? 70 : 100));
}

export function createRfSparringLoadout() {
  return [
    {skillId:xCrash, branchId:'memo-64'},      // Forward screen-stop catch for 80 MP.
    {skillId:weaponCrash, branchId:'memo-43'}, // Reduce the opponent's attack more strongly.
    {skillId:megaDrill, branchId:'memo-33'},   // Enhanced damage at the same MP cost.
    {skillId:chargedBolt, branchId:'memo-32'}, // Enlarged spikes also cover a cross-up.
    {skillId:powerAssault, branchId:'memo-21'},// Spend 120 MP on a confirmed drive.
    {skillId:archenemy, branchId:'memo-52'},   // Arm four spears for 105 MP.
    {skillId:shadowStep, branchId:'memo-18'},  // Keep the evasive pass available at 14 MP.
    {skillId:javelin, branchId:'memo-29'},     // Critical javelins from the air.
  ];
}

function recoveringFromKnockdown(actor) {
  return /^(RSI_DAMAGE_(DOWN_|STANDUP_|AIR_DOWN_(LANDING|INVINCIBLE))|RSI_STANDUP_ATTACK)/.test(actor.state);
}

function canSeeAttack(actor) {
  return actor.skillId != null || actor.state.includes('COMBO_') || actor.state.startsWith('RSI_STANDUP_ATTACK');
}

// Only keep reversing if there is a clear next stride, including the
// landing deck across the lip of a shelf. Avoid blind drops and walls.
function enduranceRunway(self,map,side) {
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!floor || !normalFloor(floor)) return false;
  const edge=side>0?'end':'start';
  const room=(floor[edge][0]-self.x)*side;
  if (room>=260) return true;
  const link=floor[side>0?'nextLine':'beforeLine'];
  if (link===-2) return false;
  if (link>=0) {
    const next=joinedFloor(map,floor,side);
    return !!next && (next[edge][0]-self.x)*side>=260;
  }
  if (link!==-1) return false;
  const lower=clearDropDeck(map,floor,side,260);
  return !!lower && floor[edge][1]-Math.min(lower.start[1],lower.end[1])<=500;
}

// When Drastic Charge slows at the top of a ramp, GM can still cover
// the next dash with Rushing Sword. Without MP for Shadow Step, leave
// the floor before she recovers and keep the orb for the next approach.
function createRampEscape() {
  let jump;
  function reset() { jump=null; return null; }
  function keys(self,foe,map,tick,previous,held) {
    const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
    if (!jump && foe.state!=='ESI_A_SGM_DRASTIC_CHARGE_END') return null;
    if (foe.professionId!=='GM' || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.inputLock || self.hitStop || self.worldStop || foe.worldStop || foe.hitStop ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
        Math.abs(self.z-foe.z)>20 || !map?.lines) return reset();
    if (jump) {
      if (tick!==jump.last+1 || tick-jump.start>12 || foe.id!==jump.foe || dir!==jump.dir ||
          self.grounded || self.state!=='RSI_DASH_JUMP' || self.vy<=0 ||
          self.lastTouchLineId!==jump.line || foe.skillId!=null && foe.skillId!==drasticCharge) return reset();
      jump.last=tick;
      return [forward];
    }
    const gap=(self.x-foe.x)*dir,rise=self.y-foe.y;
    if (!self.grounded || self.state!=='RSI_DASH' || self.lineId==null ||
        self.vx*dir<700 || self.canNotJumpTime>0 || !previous.includes(forward) ||
        previous.includes('UP') || held.length!==1 || held[0]!==forward ||
        self.mp>=14 || !(self.awakening?.orbs>0) || self.awakening.remaining>0 ||
        !foe.grounded || !foe.superArmor || foe.facing!==dir || Math.abs(foe.vx)>40 ||
        gap<290 || gap>355 || rise<16 || rise>30 || foe.mp<70 ||
        foe.cooldowns?.[28219]>0 || !foe.loadout?.some(s=>s?.skillId===28219)) return null;
    const deck=map.lines.find(l=>l.lineId===self.lineId);
    if (!normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8) return null;
    const rear=joinedFloor(map,deck,-dir),ahead=joinedFloor(map,deck,dir);
    if (!rear || rear.lineId!==foe.lineId || !ahead ||
        (rear.end[1]-rear.start[1])*dir<50 || (ahead.end[1]-ahead.start[1])*dir>=0 ||
        Math.abs(ahead.end[2]-ahead.start[2])>20 ||
        surfaceBelow(map,self.x+dir*180,self.y+360,self.z,25)!==deck ||
        surfaceBelow(map,self.x+dir*340,self.y+360,self.z,25)!==ahead) return null;
    jump={start:tick,last:tick,dir,line:self.lineId,foe:foe.id};
    return [forward,'UP'];
  }
  return {keys,reset};
}

// Shadow Step can leave Raven on an uphill ramp with Grand Master
// pursuing under Endurance. Drop to a long deck, keep walking until
// she commits to the same fall, then cross under her and take the
// stairs back up. The counter is still live throughout the chase.
function createEnduranceDrop() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick) {
    if (!self.grounded && !run || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.state.startsWith('RSI_DAMAGE_') || self.skillId!=null || self.hp<=0 ||
        foe.professionId!=='GM' || foe.hp<=0 || !foe.buffs?.some(b=>b.templateId===238) ||
        Math.abs(foe.z-self.z)>35 || !map?.lines) return reset();
    // Drastic Charge chases along the floor. Keep climbing above it
    // instead of turning back into the active counter on touchdown.
    if (foe.skillId!=null && !(run?.turn && foe.skillId===28206)) return reset();
    const line=id=>map.lines.find(l=>l.lineId===id);
    const floorAt=(x,y)=>surfaceBelow(map,x,y,self.z,25);
    if (!run) {
      const dir=self.facing, gap=(self.x-foe.x)*dir, rise=self.y-foe.y;
      if (self.state!=='RSI_WAIT' || self.animationTime>.01 || !(self.cooldowns?.[shadowStep]>0) ||
          self.mp<self.manaBreak.minimumCharge || self.mp>=self.manaBreak.minimumCharge+30 ||
          foe.state!=='RSI_DASH' || !foe.grounded || foe.facing!==dir || foe.vx*dir<700 ||
          gap<260 || gap>370 || rise<60 || rise>160) return null;
      const ramp=line(self.lineId),lower=floorAt(self.x,self.y-80);
      if (!normalFloor(ramp) || !normalFloor(lower) || Math.abs(lower.start[1]-lower.end[1])>8 ||
          (ramp.end[1]-ramp.start[1])*dir<=0 || self.y-lower.start[1]<530 || self.y-lower.start[1]>900 ||
          floorAt(self.x+dir*780,self.y-80)!==lower) return null;
      const edge=dir>0?lower.start:lower.end;
      const step=floorAt(edge[0]-dir*125,edge[1]+335);
      if ((self.x-edge[0])*dir<850 || !normalFloor(step) || step.start[1]-edge[1]<150) return null;
      run={dir,start:tick,last:tick,base:self.y,lower:lower.lineId};
      return ['DOWN'];
    }
    if (run.last+1!==tick || tick-run.start>360) return reset();
    run.last=tick;
    const dir=run.dir,out=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
    if (!run.turn) {
      if (tick-run.start>95 || self.grounded && self.lineId!==run.lower) return reset();
      if (!self.grounded || foe.grounded) return [out];
      if (foe.state!=='RSI_JUMP_DOWN' || foe.y-self.y<480 ||
          Math.abs(foe.x-self.x)>300 || self.state!=='RSI_WALK') return reset();
      run.turn=tick;
    }
    const age=tick-run.turn;
    if (age>16 && (self.x-foe.x)*dir>=0) return reset();
    if (age<3) return age===1?[]:[back];
    if (self.state==='RSI_DASH_JUMP')
      return run.crest && self.vy<=0 ? reset() : [back];
    if (!self.grounded || self.state!=='RSI_DASH' || self.facing!==-dir || self.canNotJumpTime>0)
      return reset();
    const floor=line(self.lineId);
    if (!normalFloor(floor)) return reset();
    const room=(self.x-(dir>0?floor.start:floor.end)[0])*dir;
    if (self.lineId===run.lower && age>3 && room>=650) return [back];
    // Check the next landing before each takeoff. A missing step or
    // a pit ends the route even when the shield has not yet expired.
    const landing=floorAt(self.x-dir*620,self.y+335);
    if (!normalFloor(landing) || self.y-Math.min(landing.start[1],landing.end[1])>400)
      return reset();
    run.crest=self.y>run.base && Math.abs(floor.start[1]-floor.end[1])<12;
    return [back,'UP'];
  }
  return {keys,reset};
}

// When both jumps are converging, a new Z can trigger Endurance.
// Preserve the exit direction through the crossing.
function createEnduranceAirTurn() {
  let side=0;
  function reset(){side=0;return null;}
  function keys(self,foe,wanted,previous) {
    if (!hasEndurance(foe) || self.grounded || !freeJumpStates.has(self.state) ||
        self.skillId!=null || self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        Math.abs(self.x-foe.x)>660) return reset();
    if (!side) {
      if (!wanted.includes('Z') || previous.includes('Z') || !freeJumpStates.has(foe.state)) return null;
      const away=Math.sign(self.x-foe.x),gap=Math.abs(self.x-foe.x),height=self.y-foe.y;
      const closing=(foe.vx-self.vx)*away,vertical=foe.vy-self.vy;
      const rising=height<0 && self.vy>0 && foe.vy<0 && -vertical>Math.abs(closing);
      const falling=height>0 && self.vy<0 && foe.vy>0 && closing>0 && vertical*gap>=closing*height;
      if (foe.vx*away<=0 || self.vx*away>=0 || !(rising || falling)) return null;
      side=away;
    }
    return [side>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}

// The last Archenemy launch can outlive its projectile in the source
// snapshot. Do not give up a grounded jab for a spear whose entire
// flight falls short of the victim, even allowing a body width of drift.
function unreachableSpearOnLanding(self,foe,map) {
  const orbit=self.sourceArcEnemy;
  if (self.state!=='RSI_JUMP_LANDING' || !self.grounded || self.lineId==null ||
      self.canNotAttackTime>0 || self.buffControls?.inputBlock || foe.hitStop || foe.worldStop ||
      foe.wayOfSword?.state===-2 || foe.manaBreak?.active ||
      foe.vy>=0 || foe.vx*self.facing<=0 || foe.facing!==self.facing ||
      orbit?.data?.length!==0 || !map?.lines) return false;
  // Leave room for the MP GM earns on Z, ZZ and ZZX before the launcher.
  const armor=foe.loadout?.find(slot=>slot?.skillId===strongIronBody);
  if (armor && foe.mp+25>=(armor.branchId==='memo-27'?102:120)) return false;
  const gap=(foe.x-self.x)*self.facing, h=foe.y-self.y;
  if (gap<70 || gap>165 || h<170 || h>225) return false;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
      Math.abs(floor.end[2]-floor.start[2])>25 ||
      ![0,120].every(d=>surfaceBelow(map,foe.x+d*self.facing,foe.y+10,foe.z,25)===floor)) return false;
  return orbit.effects?.every(e=>!e.alive || !(e.dirSpeed>0) ||
    Math.abs(e.position?.[0]-foe.x)>e.dirSpeed*e.maxLifeTime+300);
}


// A deep lower landing behind a second step costs a walk and two
// drops. Keep the dash until a returning jump presents a nearer catch.
function createStepIntercept() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,wantsStop) {
    if (!run && !wantsStop) return null;
    const dir=self.facing,gap=(foe.x-self.x)*dir,drop=self.y-foe.y;
    if (!self.grounded || self.state!=='RSI_DASH' || self.lineId==null || self.vx*dir<=0 ||
        self.worldStop || self.hitStop || self.inputLock || self.buffControls?.inputBlock ||
        self.awakening?.remaining>0 || !(self.awakening?.orbs>0) || self.skillId!=null ||
        !map?.lines || Math.abs(self.z-foe.z)>20 || gap<150 || gap>540 ||
        !openScreenTarget(foe) || foe.skillId!=null || foe.professionId!=='GM') return reset();
    if (!run) {
      if (!foe.grounded || !['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT'].includes(foe.state) ||
          drop<420 || foe.lineId==null) return null;
      const top=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(top) || joinedFloor(map,top,dir)) return null;
      const lip=top[dir>0?'end':'start'][0];
      const step=surfaceBelow(map,lip+dir*20,self.y+20,self.z,25);
      const room=(lip-self.x)*dir;
      if (room<gap || room/Math.abs(self.vx)<30/60 || !normalFloor(step) ||
          Math.max(step.start[1],step.end[1])>=self.y-100 ||
          Math.min(step.start[1],step.end[1])<=foe.y+100 ||
          surfaceBelow(map,foe.x,foe.y+20,foe.z,25)?.lineId!==foe.lineId) return null;
      run={tick,dir,id:foe.id,deck:self.lineId,step};
    }
    if (tick-run.tick>30 || (foe.grounded && tick-run.tick>4) || run.dir!==dir || run.id!==foe.id || run.deck!==self.lineId ||
        !['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT','RSI_JUMP_UP'].includes(foe.state)) return reset();
    // A step under the projected freeze point enables a falling dash Z
    // below the usual 115-unit aerial reach. Skip unsupported drops.
    if (foe.state==='RSI_JUMP_UP' && foe.vx*dir<0 && foe.vy>=0 && foe.vy<=500 &&
        gap<=260 && drop>115 && drop<=165 && !(self.canNotAttackTime>0) &&
        surfaceBelow(map,foe.x+foe.vx*5/60,foe.y,foe.z,25)===run.step) {
      reset();
      return ordinaryAwakeningKeys(self,previous);
    }
    return [dir>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}


// An incoming dash jumper can cross a high shelf lip during Awakening
// startup. Take the free rising Z while both actors can land on the
// same shelf. The normal airborne controller still has to confirm Z.
function jumpBeforeShelfCrossing(self,foe,map,previous) {
  if (self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
      self.canNotJumpTime>0 || self.canNotAttackTime>0 || previous.includes('UP') ||
      self.buffControls?.jumpBlock || self.buffControls?.attackBlock ||
      !map?.lines || foe.professionId!=='GM' || foe.state!=='RSI_DASH_JUMP' ||
      foe.grounded || foe.lastTouchLineId!==self.lineId || foe.facing!==-self.facing ||
      foe.downForce || foe.skillId!=null || foe.wayOfSword?.state===-2 ||
      hasEndurance(foe) || canBreakWithIronBody(foe) || !openScreenTarget(foe) ||
      Math.abs(self.z-foe.z)>20) return false;
  const dir=self.facing,t=5/60,projected=foe.x+foe.vx*t;
  const gap=(projected-self.x)*dir,rise=foe.y-self.y;
  if (foe.vx*dir>=-1000 || foe.vy<0 || foe.vy>400 ||
      rise<310 || rise>365 || gap<205 || gap>275) return false;
  const below=x=>surfaceBelow(map,x,foe.y+20,foe.z,25);
  const step=below(projected);
  if (!normalFloor(step) || Math.abs(step.start[1]-step.end[1])>8 ||
      step.start[1]-self.y<235 || step.start[1]-self.y>285 ||
      below(foe.x)?.lineId!==self.lineId || below(self.x)!==step) return false;
  const lip=step[dir>0?'end':'start'][0];
  return (lip-projected)*dir>=0 && (lip-projected)*dir<=-foe.vx*dir*2/60;
}

// An advancing GM can be caught without spending another orb. A rising
// dash from underneath crosses the back of our shelf at jab height.
// A low dash slash from the front can already be active before Z.
function reawakenIntercept(self,foe,map,previous,crashKey) {
  if (!(self.awakening?.remaining>0) || !self.grounded || self.lineId==null ||
      self.skillId!=null || self.canNotAttackTime>0 || self.buffControls?.attackBlock ||
      !map?.lines || foe.professionId!=='GM' || foe.grounded || foe.skillId!=null ||
      foe.wayOfSword?.state===-2 || hasEndurance(foe) || Math.abs(foe.z-self.z)>20) return null;
  const dx=foe.x-self.x,dir=Math.sign(dx),gap=Math.abs(dx),rise=foe.y-self.y;
  if (foe.facing!==-dir || foe.vx*dir>=0) return null;
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return null;
  const step=x=>surfaceBelow(map,x,self.y+20,self.z,25);
  const forward=dir>0?'RIGHT':'LEFT';
  if (self.state==='RSI_WAIT' && self.facing===-dir && !previous.includes('Z') &&
      foe.state==='RSI_DASH_JUMP' && foe.lastTouchLineId!==self.lineId && !foe.downForce &&
      foe.vx*dir< -950 && foe.vy>1400 && rise<0 && rise> -150) {
    // If Strong Iron Body is ready, a turn at the rear lip leaves no
    // space to retreat from the counter after the first contact.
    if (canBreakWithIronBody(foe) && step(self.x-dir*150)!==floor) return null;
    const t=5/60,closing=gap+foe.vx*dir*t;
    const height=rise+foe.vy*t-4400*t*(t+1/60);
    if (closing>=25 && closing<=145 && height>=0 && height<=90 &&
        step(foe.x+foe.vx*t)===floor && step(self.x+dir*160)===floor) return [forward,'Z'];
  }
  if (self.state==='RSI_WALK' && self.facing===dir && self.vx*dir>0 &&
      foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.lastTouchLineId===self.lineId &&
      self.core?.phase==='idle' && self.core.level>0 && canBreakWithIronBody(foe) &&
      foe.stateTime<=4/60 && foe.downForce && foe.vy>=0 && foe.vy<=450 && foe.vx*dir< -500 &&
      rise>=90 && rise<=150 && gap>=265 && gap<=355 &&
      step(foe.x)===floor && step(foe.x+dir*200)===floor) {
    // The slash can interrupt a normal jab in four ticks and GM can
    // armor out of the first hit. Use the protected catch immediately.
    const crash=crashKey();
    if (crash && !previous.includes(crash)) return [forward,crash];
  }
  return null;
}

function canBreakWithIronBody(opponent) {
  return opponent.professionId === 'GM' && (opponent.cooldowns?.[strongIronBody] ?? 0) <= 0 &&
    opponent.loadout?.some(slot=>slot?.skillId === strongIronBody &&
      opponent.mp >= (slot.branchId === 'memo-27' ? 102 : 120));
}

function canCounterLandingWithIronBody(self, opponent, depth) {
  return opponent.grounded && opponent.state === 'RSI_DAMAGE_SMALL_BACK' &&
    self.state === 'RSI_JUMP_LANDING' && self.lineId != null && self.lineId === opponent.lineId &&
    self.facing === opponent.facing && Math.abs(depth) < 45 && canBreakWithIronBody(opponent);
}

function sharedDashDescent(self, opponent) {
  if (!['LK','RF'].includes(opponent.professionId) || self.state !== 'RSI_DASH_JUMP' || opponent.state !== 'RSI_DASH_JUMP' ||
      self.grounded || opponent.grounded || self.lastTouchLineId == null ||
      self.lastTouchLineId !== opponent.lastTouchLineId || self.vy > -1000 || opponent.vy > -1000 ||
      Math.abs(self.y-opponent.y) > 45 || Math.abs(self.z-opponent.z) > 35 ||
      self.vx*self.facing < 1000 || opponent.vx*self.facing > -1000 ||
      self.facing !== -opponent.facing || (opponent.x-self.x)*self.facing <= 0) return null;
  return self.lastTouchLineId;
}

// Use the last two visible velocities. A knight can accelerate his
// descent while the standard gravity projection still leaves him high.
function walkIntoBoltRange(gap,height,relativeSpeed,vy,fallStep) {
  if (!(fallStep>0) || relativeSpeed>=0) return false;
  for (let i=1;i<=18;i++) {
    vy=Math.max(-2000,vy-fallStep);
    gap+=relativeSpeed/60;
    height+=vy/60;
    if (height<185) return height>0 && vy< -1000 && gap>160 && gap<265;
  }
  return false;
}

// Drill carries both fighters off a short shelf. Against a frozen
// ascent, prefer the spikes that reach below it. With less stop time,
// release forward once to tap into the faster dash-Z instead.
function canCatchFrozenMirror(self,foe,map,previous) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.downForce ||
      foe.worldStop<.40 || foe.sourceStopQueues?.world.at(-1)?.sourceId!==self.id ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.skillId!=null ||
      self.state!=='RSI_WALK' || !self.grounded || self.animationTime>1/60 || self.awakening.remaining<=0 ||
      self.inputLock>0 || self.hitStop>0 || self.worldStop>0 || self.canNotAttackTime>0 ||
      self.buffControls?.dashBlock || self.buffControls?.inputBlock ||
      !previous.includes(self.facing>0?'RIGHT':'LEFT')) return false;
  const gap=(foe.x-self.x)*self.facing,height=self.y-foe.y;
  if (gap<100 || gap>160 || height<45 || height>90 || Math.abs(foe.z-self.z)>25 ||
      foe.vy<700 || foe.vx*self.facing<200 || foe.facing!==self.facing) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return false;
  const edge=self.facing>0?floor.end:floor.start, room=(edge[0]-self.x)*self.facing;
  if (room<90 || Math.abs(room-gap)>45) return false;
  const lower=surfaceBelow(map,foe.x+self.facing*75,foe.y,self.z,25);
  return normalFloor(lower) && lower.lineId===foe.lastTouchLineId &&
    self.y-lower.start[1]>=160 && self.y-lower.start[1]<=330;
}

function mirrorAirApproach(self, opponent, map, toward, gap) {
  if (self.state !== 'RSI_DASH_JUMP' || opponent.state !== 'RSI_DASH_JUMP' || self.grounded || opponent.grounded ||
      self.downForce || opponent.downForce || self.facing !== toward || opponent.facing !== -toward ||
      self.lastTouchLineId == null || self.lastTouchLineId !== opponent.lastTouchLineId ||
      self.vx*toward < 1100 || opponent.vx*toward > -1100 || Math.abs(self.z-opponent.z) > 30 ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining) return null;
  const gapTime = gap/((self.vx-opponent.vx)*toward);
  const height = self.y-opponent.y;
  // A fresh rebound can put the other Raven's blade well below us.
  // Keep dash speed for the crossing so the normal turn can catch
  // his back with a descending jump Z before he reaches the floor.
  const overRebound = gapTime >= .035 && gapTime <= .070 && height >= 230 && height <= 330 &&
    Math.abs(self.vy) <= 380 && opponent.vy >= 2250 && opponent.animationTime < 1/60;
  const cut = gapTime >= .12 && gapTime <= .14 && height >= 20 && height <= 47 &&
    self.vy >= 735 && opponent.vy >= 965;
  const matchedFall = gapTime >= .185 && gapTime <= .209 && Math.abs(height) <= 20 &&
    self.vy >= -270 && self.vy <= -70 && Math.abs(self.vy-opponent.vy) <= 100;
  const risingBelow = gapTime >= .156 && gapTime <= .172 && height >= -54 && height <= -29 &&
    self.vy >= 1240 && self.vy <= 1690 && self.vy-opponent.vy >= 220 && self.vy-opponent.vy <= 410;
  if (!cut && !matchedFall && !risingBelow && !overRebound) return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return null;
  const from = Math.min(self.x,opponent.x), to = Math.max(self.x,opponent.x);
  const edgeRoom = risingBelow ? 20 : 30;
  if (from < Math.min(floor.start[0],floor.end[0])+edgeRoom || to > Math.max(floor.start[0],floor.end[0])-edgeRoom) return null;
  if (overRebound) return Math.abs(opponent.y-floor.start[1])<35 ? 'CROSS' : null;
  if (cut) return 'Z';
  const heightOverFloor = self.y-floor.start[1];
  // A second jump needs a clear landing under the first clash.
  const landingInReach = risingBelow ? heightOverFloor >= 160 && heightOverFloor <= 225 :
    heightOverFloor >= 290 && heightOverFloor <= 355;
  if (!landingInReach || map.lines.some(line=>line!==floor && normalFloor(line) &&
      Math.min(line.start[1],line.end[1]) < self.y && Math.max(line.start[1],line.end[1]) > floor.start[1]+8 &&
      self.z >= Math.min(line.start[2],line.end[2])-25 && self.z <= Math.max(line.start[2],line.end[2])+25 &&
      Math.max(line.start[0],line.end[0]) >= from && Math.min(line.start[0],line.end[0]) <= to)) return null;
  return 'DOWN';
}

function canMeetKnightReboundFromAbove(self, opponent, map, direction, distance, height, depth) {
  if (opponent.professionId !== 'LK' || self.grounded || opponent.grounded ||
      self.state !== 'RSI_DASH_JUMP' || opponent.state !== 'RSI_DASH_JUMP' ||
      self.lastTouchLineId == null || self.lastTouchLineId !== opponent.lastTouchLineId ||
      self.facing !== direction || opponent.facing !== -direction ||
      self.vx*direction < 1100 || opponent.vx*direction > -700 ||
      self.vy < -1700 || self.vy > -1350 || opponent.vy < 2300 || opponent.animationTime > 1/120 ||
      height < -145 || height > -95 || distance < 365 || distance > 430 || Math.abs(depth) > 35 ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0) return false;
  const floor = map?.lines?.find(line=>line.lineId === self.lastTouchLineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
    Math.abs(floor.end[2]-floor.start[2]) <= 25 && [self,opponent].every(actor=>{
      const projectedX = actor.x+actor.vx*.10;
      return projectedX >= Math.min(floor.start[0],floor.end[0])+70 &&
        projectedX <= Math.max(floor.start[0],floor.end[0])-70;
    });
}

function clearDashClashFloor(self, map, direction) {
  const floor = map?.lines?.find(line=>line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  const edge = direction > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  if ((edge-self.x)*direction < 760) return false;
  const ahead = self.x+direction*640;
  const low = Math.min(self.x,ahead), high = Math.max(self.x,ahead);
  return !map.lines.some(line=>line !== floor && normalFloor(line) &&
    Math.min(line.start[1],line.end[1]) < self.y+400 && Math.max(line.start[1],line.end[1]) > self.y+30 &&
    self.z >= Math.min(line.start[2],line.end[2])-25 && self.z <= Math.max(line.start[2],line.end[2])+25 &&
    Math.max(line.start[0],line.end[0]) >= low && Math.min(line.start[0],line.end[0]) <= high);
}

// A rising slash can land while Raven is still below the next deck.
// The knight then touches down before the standing jab becomes active.
// Keep rising when both fighters will clear the same low platform.
function waitForRisingCarry(self,foe,map) {
  if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || foe.professionId!=='LK' ||
      foe.state!=='RSI_DAMAGE_AIR_UP' || foe.grounded || foe.vy<=0 ||
      foe.lastTouchLineId==null || Math.abs(foe.z-self.z)>25 ||
      (foe.x-self.x)*self.facing<30 || (foe.x-self.x)*self.facing>125 ||
      self.vx*self.facing<0 || foe.vx*self.facing<0 || Math.abs(foe.vx-self.vx)>100) return false;
  const upper=map?.lines?.find(line=>line.lineId===foe.lastTouchLineId);
  if (!normalFloor(upper) || Math.abs(upper.start[1]-upper.end[1])>8 ||
      Math.abs(upper.start[2]-upper.end[2])>15) return false;
  const y=upper.start[1],lip=(self.facing>0?upper.start:upper.end)[0];
  if (foe.y-y<55 || foe.y-y>195 || (self.x-lip)*self.facing< -25 ||
      (self.x-lip)*self.facing>110 || self.y>=y+70) return false;
  const lower=surfaceBelow(map,lip,y-20,self.z,25);
  return normalFloor(lower) && Math.abs(y-lower.start[1]-240)<10 &&
    Math.abs(lower.end[1]-lower.start[1])<8 && self.vy*self.vy/8000+self.y>y+80;
}

// A landing jab can touch LK while he is airborne even though the
// next buffered Z would reach him on the floor and trigger Rage.
function createFallingKnightExit() {
  let exit;
  function reset(){exit=null;return null;}
  function keys(self,foe,map,tick,previous,buffered) {
    if (!exit && !buffered) return null;
    if (foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 || foe.destructionRageRemaining>0 ||
        self.hp<=0 || foe.hp<=foe.hpMax*RF_FINISHER_HEALTH_RATIO || self.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.dashBlock || self.buffControls?.jumpBlock || self.manaBreak?.active ||
        foe.manaBreak?.pendingDown || foe.knockdown?.activated || Math.abs(self.z-foe.z)>30 ||
        !map?.lines) return reset();
    // ZZX can fill the opponent's Destruction gauge. Stop before
    // the second X triggers Rage on the ground. Use the remaining
    // stagger for a dash jump, leaving the armor and MP untouched.
    if (!exit && self.state==='RSI_COMBO_ZZX' && self.grounded && self.lineId!=null &&
        self.awakening?.remaining>0 && foe.grounded && foe.lineId===self.lineId &&
        foe.state==='RSI_DAMAGE_BIG_FRONT' && !foe.worldStop && !foe.superArmor &&
        (foe.x-self.x)*self.facing>0 && retreatArc(map,self,-self.facing)?.reach>=1000)
      exit={side:-self.facing,id:foe.id,serial:self.stateSerial,start:tick,rebound:true};
    if (!exit) {
      // The second jab reaches the target about fifteen ticks after
      // the first hit is confirmed. Only project over the same support.
      const side=self.facing;
      if (self.state!=='RSI_COMBO_Z' || !self.grounded || !(self.awakening?.remaining>0) ||
          foe.grounded || !/^RSI_DAMAGE_SMALL_/.test(foe.state) || foe.vy>0 ||
          self.lineId==null || foe.lastTouchLineId!==self.lineId || foe.hitStop>0 || foe.worldStop>0 ||
          (foe.x-self.x)*side<=0 || projectedFallHeight(foe.y-self.y,foe.vy,15/60)>0) return null;
      const floor=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
      if (!normalFloor(floor) || floor.lineId!==self.lineId ||
          Math.abs(floor.start[1]-floor.end[1])>8) return null;
      // Run back on a long floor. On a short shelf, vault over the
      // staggered opponent if there is room to land on the far side.
      const back=retreatArc(map,self,-side)?.reach>=900;
      let descent;
      if (!back && !(retreatArc(map,self,side)?.reach>=900)) {
        const lower=clearDropDeck(map,floor,side,1300,25);
        if (!lower || self.y-lower.start[1]>300 ||
            ((side>0?floor.end:floor.start)[0]-self.x)*side>400) return null;
        descent=lower.lineId;
      }
      // Stay outside Mortal Blow until the pursuit actually closes.
      const clear=back && foe.mp>=100 && retreatArc(map,self,-side)?.reach>=1650;
      exit={side:back?-side:side,id:foe.id,serial:self.stateSerial,start:tick,clear,descent};
    }
    if (exit.id!==foe.id || tick-exit.start>105) return reset();
    if (!exit.leave) {
      if (!foe.state.startsWith('RSI_DAMAGE_')) return reset();
      if (self.stateSerial===exit.serial) return [];
      if (self.state!=='RSI_WAIT' || self.canNotJumpTime>0) return reset();
      exit.leave=tick;
    }
    if (foe.skillId!=null) return reset();
    const key=exit.side>0?'RIGHT':'LEFT';
    if (self.state==='RSI_WAIT' && tick-exit.leave<=3) return [key];
    if (self.state==='RSI_WALK' && tick-exit.leave<=3) return previous.includes(key)?[]:[key];
    if (self.state==='RSI_DASH' && !self.canNotJumpTime) {
      if (tick-exit.leave<6) return [key,'UP'];
      // Vaulting over the knight can leave him one dash behind on
      // landing. Keep the run for one more jump along clear ground.
      if (exit.descent!=null && self.lineId===exit.descent && self.facing===exit.side &&
          foe.mp>=100 && (self.x-foe.x)*exit.side>0 && (self.x-foe.x)*exit.side<1000 &&
          retreatArc(map,self,exit.side)?.reach>=900) {
        exit.descent=null;
        return [key,'UP'];
      }
      if (exit.clear && self.facing===exit.side && (self.x-foe.x)*exit.side<1300 &&
          retreatArc(map,self,exit.side)?.reach>=900) {
        exit.clear=false;
        return [key,'UP'];
      }
      // A heavy stagger can outlast the whole first jump. Take the
      // second when space allows, instead of walking into LK's chase.
      if (exit.rebound && self.facing===exit.side && foe.state==='RSI_DAMAGE_BIG_FRONT' &&
          (self.x-foe.x)*exit.side<1300 && retreatArc(map,self,exit.side)?.reach>=1000) {
        exit.rebound=false;
        return [key,'UP'];
      }
    }
    if ((self.state==='RSI_DASH_JUMP' || self.state==='RSI_JUMP_DOWN') && !self.grounded) return [key];
    return reset();
  }
  return {keys,reset};
}

function projectedFallHeight(height,vy,seconds) {
  return height+(vy-2000*seconds)*seconds;
}

// A grounded second jab can trigger Destruction Rage. An awakened
// Weapon Crash reaches the pinned fall before touchdown. A normal
// hit may need the core to finish, so never count on a critical.
function canFinishFallingKnight(self,foe,map) {
  if (foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 || foe.destructionRageRemaining>0 ||
      foe.grounded || foe.state!=='RSI_DAMAGE_AIR_DOWN' || foe.skillId!=null ||
      foe.hp<=0 || foe.hp>Math.min(6500,foe.hpMax*.025) || foe.hitStop>0 || foe.worldStop>0 ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.active ||
      foe.manaBreak?.pendingDown || foe.knockdown?.activated || !self.grounded ||
      self.state!=='RSI_JUMP_LANDING' || self.skillId!=null || self.animationTime>1/30 ||
      self.lineId==null || self.lineId!==foe.lastTouchLineId || self.hitStop>0 ||
      self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      !(self.awakening?.remaining>.75) || self.core?.phase!=='idle' ||
      !(self.core.level>=3) || self.core.parrying || !self.core.helperLive) return false;
  const gap=(foe.x-self.x)*self.facing, height=foe.y-self.y;
  const contact=projectedFallHeight(height,foe.vy,9/60);
  if (gap<50 || gap>95 || Math.abs(self.z-foe.z)>20 || foe.vy>=-700 || foe.vx*self.facing<0 ||
      !(contact>=45 && contact<=105)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8) return false;
  const edge=self.facing>0?floor.end:floor.start;
  const bound=self.facing>0?map.bounds?.max:map.bounds?.min;
  return Math.abs(edge[0]-bound?.[0])<=1 && Math.abs(edge[0]-foe.x)<15 &&
    Math.abs(edge[2]-self.z)<20;
}

// At a bend the rising slope and its flat landing can differ by a full
// body width in Z while both fighters still travel in the same lane.
function bladeUnderBend(self,foe,map,hits,previous) {
  if (foe.professionId!=='LK' || foe.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.facing*(foe.x-self.x)<=0) return null;
  const floor=map?.lines?.find(l=>l.lineId===(self.lineId??self.lastTouchLineId));
  if (!normalFloor(floor) || (floor.end[1]-floor.start[1])*self.facing<60) return null;
  const top=joinedFloor(map,floor,self.facing);
  if (!top || top.lineId!==foe.lastTouchLineId || Math.abs(top.end[1]-top.start[1])>8) return null;
  const dx=foe.x-self.x,dz=foe.z-self.z;
  const [x,,z]=lineMotionBasis(self,map).direction;
  const gap=Math.hypot(dx,dz),height=foe.y-self.y;
  if (Math.abs(z)<.35 || Math.abs(dx*z-dz*x)>25 || gap>175) return null;
  const forward=self.facing>0?'RIGHT':'LEFT';
  if (self.state==='RSI_JUMP_UP' && hits===1 && self.vy>850 && foe.vy<=0 &&
      height>=130 && height+(foe.vy-self.vy)*.09<=85 && !previous.includes('Z') &&
      !(self.canNotAttackTime>0)) return [forward,'DOWN','Z'];
  if (self.state==='RSI_JUMP_COMBO_Z' && previous.includes('DOWN'))
    return gap>70 ? [forward,'DOWN'] : ['DOWN'];
  if (hits===2 && self.grounded && ['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state) &&
      gap<=90 && foe.vy<0 && height>0) {
    // The standing blade needs the victim low enough to stay in front
    // through its native forward step, before the first landing input.
    if (previous.includes('Z') || self.canNotAttackTime>0 || projectedFallHeight(height,foe.vy,.1)>100) return [];
    return ['Z'];
  }
  return null;
}

// The jab's traced effect starts ticking on the state-entry frame.
// Its hit window uses elapsed time, independently of animation speed.
// Keep the first active tick if the falling target will still be clear
// of the landing radius on the ramp when the blade arrives.
export function imminentAirPickup(self,foe,map,combatProfile) {
  if (self.state!=='RSI_COMBO_Z' || !self.grounded || self.lineId==null || !map?.lines ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
      foe.state!=='RSI_DAMAGE_AIR_DOWN' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
      !(foe.vy<0) || foe.hitStop>0 || foe.worldStop>0 || Math.abs(self.z-foe.z)>20) return false;
  const jab=combatProfile?.(self)?.damageEffects?.DamageEffect_RF_COMBO_Z?.raw;
  const age=self.stateTime+1/60;
  if (jab?.USE_GLOBAL_TIME!==1 || !(age<jab.ATTACK_TIME_START)) return false;
  const ticks=Math.ceil((jab.ATTACK_TIME_START-age)*60),t=ticks/60;
  if (ticks>2 || !(age+t<jab.ATTACK_TIME_END)) return false;
  const x=foe.x+foe.vx*t,gap=(x-self.x)*self.facing;
  // On the first active sample the moving blade can catch the wider
  // fall after ZZXX and a dive. Do not cancel it into Power Assault.
  const reach=ticks===1 && self.vx*self.facing>500 && foe.vy<=-1200 ? 165 : 135;
  if (gap<45 || gap>reach) return false;
  const floor=surfaceBelow(map,x,foe.y+10,foe.z,25);
  if (!normalFloor(floor) || floor.lineId!==self.lineId) return false;
  const {start,end}=floor,land=start[1]+(x-start[0])*(end[1]-start[1])/(end[0]-start[0]);
  const profile=combatProfile(foe);
  const gravity=profile?.physics?.G_ACCEL,radius=profile?.referenceSemantics?.lineRadius;
  const y=foe.y+foe.vy*t-gravity*t*(t+1/60)/2;
  return y>land+radius && y-self.y<=105;
}

// A falling fighter can take a standing stagger while still a little
// above a shelf. Check the support under the projected jab, not just the
// floor they last touched. A dash here can knock them over the lip.
function settlingOnJabFloor(self,foe,map,height) {
  if (foe.grounded || foe.lastTouchLineId !== self.lineId || foe.vy >= 0 || height < 35 || height > 100 ||
      projectedFallHeight(height,foe.vy,7/60) > 35) return false;
  const floor = map?.lines?.find(line=>line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  const x = foe.x + foe.vx*5/60;
  return x >= floor.start[0]+20 && x <= floor.end[0]-20;
}

// The ramp extends the fall past a flat landing. Catch the airborne
// stagger during the forward sweep before LK can act on the lower floor.
function fallingKnightOverRamp(self,foe,map,direction,distance,height) {
  if (self.lineId===foe.lastTouchLineId || distance<230 || distance>275 || Math.abs(foe.vx)>100 ||
      Math.abs(foe.z-self.z)>25 || foe.vy>=-600) return false;
  const jab=projectedFallHeight(height,foe.vy,5/60);
  const sweep=projectedFallHeight(height,foe.vy,9/60);
  if (jab<125 || jab>180 || sweep<40 || sweep>95) return false;
  const deck=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(deck) || Math.abs(deck.end[1]-deck.start[1])>8) return false;
  const ramp=joinedFloor(map,deck,direction);
  if (!ramp || ramp.lineId!==foe.lastTouchLineId || Math.abs(ramp.end[2]-ramp.start[2])>25) return false;
  const grade=(ramp.end[1]-ramp.start[1])*direction/(ramp.end[0]-ramp.start[0]);
  const x=foe.x+foe.vx*9/60;
  return grade>=-.35 && grade<-.1 && direction*(ramp[direction>0?'end':'start'][0]-x)>160 &&
    surfaceBelow(map,x,foe.y,foe.z,25)===ramp;
}

// GM can act as soon as the airborne stagger lands. Standing Z travels
// through several active frames. Check the drop into that sweep and the
// actual support under it before giving up the dash on landing.
function fallingGrandMasterKeys(self,foe,map,direction,distance,height) {
  if (canCatchFallingBend(self,foe,map)) return ['Z'];
  // A high dash jump Z can leave GM just across the crest. The first
  // running frame can still be too high, so keep checking the drop
  // into the late dash Z sweep until the target leaves the approach.
  if (self.grounded && self.state==='RSI_DASH' && self.facing===direction &&
      self.lineId!=null && self.vx*direction>680 && self.hitStop<=0 && self.worldStop<=0 &&
      self.inputLock<=0 && self.canNotAttackTime<=0 && Math.abs(foe.z-self.z)<25 &&
      distance>=265 && distance<=350 && Math.abs(foe.vx)<160 && foe.vy< -600 && foe.vy> -950) {
    const impact=projectedFallHeight(height,foe.vy,12/60);
    if (impact>=60 && impact<=110) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<5 &&
          Math.abs(floor.end[2]-floor.start[2])<20) {
        const ramp=joinedFloor(map,floor,direction);
        const edge=(direction>0?floor.end:floor.start)[0];
        const landing=surfaceBelow(map,foe.x,foe.y,foe.z,20);
        if (ramp && (landing===floor || landing===ramp) && landing.lineId===foe.lastTouchLineId &&
            Math.abs(foe.x-edge)<30 && (ramp.end[1]-ramp.start[1])*direction<0 &&
            Math.abs(ramp.end[2]-ramp.start[2])<20) return ['Z'];
      }
    }
  }
  // A high 668Z can leave the target beyond the standing jab. Start
  // dash Z on the first running frame if its late hit reaches the
  // stagger before landing. Keep this route off ramps and stacked decks.
  if (self.grounded && self.state==='RSI_DASH' && self.animationTime===0 &&
      self.facing===direction && self.lineId!=null && self.lineId===foe.lastTouchLineId &&
      self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 && self.canNotAttackTime<=0 &&
      Math.abs(foe.z-self.z)<=25 && distance>=380 && distance<=425 &&
      Math.abs(foe.vx)<=65 && foe.vy<=-760 && foe.vy>=-1040) {
    const atContact=projectedFallHeight(height,foe.vy,12/60);
    if (atContact>=60 && atContact<=100 && clearDashClashFloor(self,map,direction) &&
        surfaceBelow(map,foe.x,foe.y,foe.z)?.lineId===self.lineId) return ['Z'];
  }
  if (!self.grounded || self.state!=='RSI_DASH_JUMP_LANDING' || self.facing!==direction ||
      self.lineId==null || self.lineId!==foe.lastTouchLineId || self.hitStop>0 || self.worldStop>0 ||
      self.inputLock>0 || self.canNotAttackTime>0 || Math.abs(foe.z-self.z)>35 ||
      foe.vy>=-600 || Math.abs(foe.vx)>130) return null;
  const early=projectedFallHeight(height,foe.vy,5/60);
  const gap=distance+Math.max(0,foe.vx*direction)*5/60;
  if (early<90 || projectedFallHeight(height,foe.vy,11/60)>145 || gap<240 || gap>380) return null;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  const x=self.x+gap*direction;
  if (!floor || !normalFloor(floor) || Math.abs(floor.end[2]-floor.start[2])>25 ||
      x<floor.start[0]+25 || x>floor.end[0]-25 || surfaceBelow(map,x,foe.y,foe.z)!==floor) return null;
  const grade=direction*(floor.end[1]-floor.start[1])/(floor.end[0]-floor.start[0]);
  if (grade<-.34 || grade>.02 || (grade<-.02 && gap>340)) return null;
  // A close hit high over a descending ramp lets GM recover before ZZ.
  // Stay neutral for the drop, rechecking the stagger every frame.
  if (grade<-.02 && distance<300 && early>160) return [];
  return ['Z'];
}

// Against a runner one step up, an immediate dash blade can reach but
// cuts the climb short. Keep rising until Z can put Raven on the deck.
function canLandRisingBlade(self,foe,map,direction,distance,height,depth) {
  if (!map?.lines || foe.professionId!=='LK' || self.state!=='RSI_DASH_JUMP' ||
      !foe.grounded || self.downForce || self.vy<1500 ||
      self.facing!==direction || self.vx*direction<650 || foe.vx*direction>=0 ||
      height<35 || height>255 || Math.abs(depth)>25 || distance<120 ||
      self.canNotAttackTime>0 || self.buffControls?.inputBlock ||
      self.lastTouchLineId==null || foe.lineId==null) return false;
  return shortStepAhead(self,foe,map,direction,0,150);
}

function shortStepAhead(self,foe,map,direction,near,far) {
  if (!map?.lines || foe.lineId==null) return false;
  const source=self.grounded?self.lineId:self.lastTouchLineId;
  const base=map.lines.find(line=>line.lineId===source);
  const top=map.lines.find(line=>line.lineId===foe.lineId);
  if (!normalFloor(base) || !normalFloor(top) ||
      Math.abs(base.end[1]-base.start[1])>8 || Math.abs(top.end[1]-top.start[1])>8 ||
      Math.abs(top.start[1]-base.start[1]-240)>15) return false;
  const lip=(direction>0?base.end:base.start)[0];
  const edge=(direction>0?top.start:top.end)[0];
  const overlap=(lip-edge)*direction;
  const toLip=(lip-self.x)*direction;
  return overlap>0 && overlap<=90 && toLip>=near && toLip<=far &&
    surfaceBelow(map,foe.x+direction*150,foe.y+25,foe.z,25)===top;
}

// A running Knight with Iron Body can armor the delayed blade. Jump
// while a low slash can still land on the takeoff step, then climb on hit.
function interceptShortStep(self,foe,map,direction,distance,height,depth,previous) {
  if (foe.professionId!=='LK' || !foe.grounded || foe.state!=='RSI_DASH' ||
      foe.vx*direction>-650 || self.vx*direction<650 || self.facing!==direction ||
      height<225 || height>255 || Math.abs(depth)>25 || distance<365 || distance>430 ||
      self.canNotAttackTime>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.wayOfSword?.state===-2 ||
      foe.mp<50 || foe.cooldowns?.[21218]>0 || !foe.loadout?.some(slot=>slot?.skillId===21218)) return null;
  if (self.grounded && self.state==='RSI_DASH' && self.canNotJumpTime<=0 && !previous.includes('UP') &&
      distance>=390 && shortStepAhead(self,foe,map,direction,150,168)) return ['UP'];
  if (self.state==='RSI_DASH_JUMP' && self.vy>2200 && previous.includes('UP') && !previous.includes('Z') &&
      distance<=405 && shortStepAhead(self,foe,map,direction,135,160)) return ['Z'];
  return null;
}

// The Knight paid for his escape but can already afford another one.
// Draw the protected approach away from the lip. Reverse on the same
// deck while there is still enough room to brake before the drop.
function shortStepReturn(self,foe,map,direction,distance,height,depth,previous,forward,advantage) {
  // A stocked first awakening can freeze a cross-up from this position.
  // Moving away first can put the knight outside the follow-up.
  if (self.awakening?.orbs>0 && !self.awakening.remaining) return null;
  if (!self.grounded || !['RSI_WAIT','RSI_WALK'].includes(self.state) ||
      foe.professionId!=='LK' || !(foe.mp>=foe.manaBreak?.minimumCharge) || foe.skillId!=null ||
      Math.abs(depth)>20 || self.canNotAttackTime>0 || self.buffControls?.inputBlock ||
      foe.superArmor || foe.wayOfSword?.state===-2 || height<-255 || height>20) return null;
  const away=direction>0?'LEFT':'RIGHT';
  if (foe.grounded && advantage.protected && height<=-220 && distance>405 &&
      shortStepAhead(foe,self,map,-direction,325,465)) {
    const top=map.lines.find(l=>l.lineId===self.lineId);
    const room=((direction>0?top.end:top.start)[0]-self.x)*direction;
    if (self.facing===-direction && isStandupRolling(foe) && room>=100 && room<240) return [away];
    if (self.state==='RSI_WALK' && room>110 && room<260 &&
        (self.facing===direction || isStandupRolling(foe))) return [forward];
    return null;
  }
  // Make room for both fighters over solid ground before turning to
  // jab. Facing the lip too early leaves the rising Knight below it.
  if (foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.downForce ||
      foe.vx*direction>-650 || foe.vy<1200 || foe.facing!==-direction ||
      distance<120 || distance>305 || previous.includes('Z') ||
      foe.invincible || foe.forceInvincible>0 || !shortStepAhead(foe,self,map,-direction,38,235)) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  const room=((direction>0?top.end:top.start)[0]-self.x)*direction;
  if (room<95 || room>175) return null;
  if (height<-30) return [away];
  if (self.facing===-direction) return [forward];
  if (height>=-10 && room>=130) return ['Z'];
  return null;
}

function fallingMirrorPickupKeys(self, opponent, map, direction, distance, height, previous, forward) {
  if (!self.grounded || self.state !== 'RSI_DASH' || self.lineId == null || self.lineId !== opponent.lastTouchLineId ||
      self.facing !== direction || self.vx*direction < 650 || self.canNotJumpTime > 0 || self.canNotAttackTime > 0 ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || Math.abs(self.z-opponent.z) > 35 ||
      opponent.mp >= 30 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      opponent.vy >= -850 || Math.abs(opponent.vx) > 240 || distance < 170 || distance > 315) return null;
  const untilLanding = (height-25)/-opponent.vy;
  if (untilLanding < .098 || untilLanding > .174 || !clearDashClashFloor(self,map,direction)) return null;
  // The landing dash can consume Up on the same sample as a fresh direction.
  // Run while the target is high, then use a fresh Up when the jump can meet its fall.
  const gapAtLanding = distance+(opponent.vx*direction-1270)*untilLanding;
  if (gapAtLanding < 44 || gapAtLanding > 175 || untilLanding > .143 || previous.includes('UP')) return [forward];
  return [forward,'UP'];
}

function canHoldAboveRisingKnight(self, opponent, map, height) {
  if (opponent.professionId !== 'LK' || opponent.grounded || !freeJumpStates.has(opponent.state) ||
      opponent.vy < 700 || height < -275 || Math.abs(self.z-opponent.z) > 40 ||
      self.lineId == null || opponent.lastTouchLineId == null || self.lineId === opponent.lastTouchLineId)
    return false;
  const upper = map?.lines?.find(line=>line.lineId === self.lineId);
  const lower = map?.lines?.find(line=>line.lineId === opponent.lastTouchLineId);
  if (!normalFloor(upper) || !normalFloor(lower) ||
      Math.abs(upper.end[1]-upper.start[1]) > 8 || Math.abs(upper.end[2]-upper.start[2]) > 25 ||
      Math.abs(lower.end[1]-lower.start[1]) > 8 || Math.abs(lower.end[2]-lower.start[2]) > 25) return false;
  const drop = upper.start[1]-lower.start[1];
  if (drop < 140 || drop > 300 || Math.abs(self.z-upper.start[2]) > 35 ||
      Math.abs(opponent.z-lower.start[2]) > 35 ||
      opponent.x < Math.min(lower.start[0],lower.end[0])-35 ||
      opponent.x > Math.max(lower.start[0],lower.end[0])+35) return false;
  // Let dash recovery settle on the upper floor while the knight rises into range.
  const settled = self.x+self.vx*.15;
  return settled >= Math.min(upper.start[0],upper.end[0])+22 &&
    settled <= Math.max(upper.start[0],upper.end[0])-22;
}

function keysAboveRisingGrandMaster(self, opponent, map, direction, distance, height) {
  if (opponent.professionId !== 'GM' || opponent.grounded || opponent.vy <= 0 ||
      !['RSI_JUMP_UP','RSI_JUMP_COMBO_Z'].includes(opponent.state) ||
      height >= -160 || distance >= (self.facing===direction ? 160 : 225) ||
      opponent.facing !== -direction) return null;
  const upper = map?.lines?.find(line=>line.lineId===self.lineId);
  const lower = map?.lines?.find(line=>line.lineId===opponent.lastTouchLineId);
  if (!normalFloor(upper) || !normalFloor(lower) || upper===lower) return null;

  const [x,,z] = lineMotionBasis(self,map).direction;
  const dx = opponent.x-self.x, dz = opponent.z-self.z;
  if (Math.abs(dz*x-dx*z)>42 || (opponent.vx*x + (opponent.vz??0)*z)*direction >= -200) return null;
  const overhead = [upper,joinedFloor(map,upper,direction)].find(line=>line &&
    ['start','end'].every(tip=>line[tip][0]===lower[tip][0] && line[tip][2]===lower[tip][2]));
  if (!overhead || Math.abs(overhead.start[1]-overhead.end[1])>8 ||
      overhead.start[1]-lower.start[1]<320) return null;

  // A normal jump from the matching lower lane falls short of this high
  // deck. Keep our feet and step out of the rising sword's reach.
  const apex = opponent.y+opponent.vy**2/8000-opponent.vy/120;
  if (overhead.start[1]-apex<100 || overhead.start[1]-apex>235) return null;
  const rear = joinedFloor(map,upper,-direction);
  const runway = rear && Math.abs(rear.start[1]-rear.end[1])<=8 ? rear : upper;
  const edge = direction>0 ? runway.start[0] : runway.end[0];
  return (self.x-edge)*direction>=160 ? [direction>0?'LEFT':'RIGHT'] : [];
}

function canStepOutOfMortalBlow(self, opponent, map, direction, distance, height, dz) {
  if (opponent.skillId !== mortalBlow || distance > 1100 || self.facing !== -direction ||
      !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      Math.abs(height) > 55 || Math.abs(dz) > 55) return false;
  return hasFlatRunway(self,map);
}

// An armored Roll can cross multiple short ramp segments before reaching
// Raven's back. Follow the actual joins through the bend to the end of
// the runway. Shadow Step carries beyond the lip and needs space below
// for the running landing and subsequent brake.
export function canStepPastDownhillRoll(self, foe, map, combatProfile) {
  const sign=self.facing;
  const gap=(self.x-foe.x)*sign, rise=foe.y-self.y;
  if (foe.professionId!=='LK' || foe.skillId!==21217 || foe.state!=='ESSI_SI_A_ES_ROLLING' ||
      !foe.superArmor || foe.animationTime>1/60 || foe.vx*sign<850 || foe.facing!==sign ||
      self.state!=='RSI_WAIT' || !self.grounded || !foe.grounded || self.lineId==null ||
      foe.lineId==null || self.lineId===foe.lineId || !map?.lines?.length ||
      gap<=0 || rise<=0 || Math.abs(foe.z-self.z)>35 ||
      self.invincible || self.forceInvincible>0 || self.superArmor || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
      self.buffControls?.inputBlock || self.buffControls?.skillBlock) return false;
  // Roll can still connect across a shallow bend, even if the attacker
  // has not yet reached RF's floor. Predict the remaining travel using
  // the same pre-move deceleration as ground motion. The last part of
  // the kick connected at about 96 units in the simulated slope sweep.
  const deceleration=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  const remaining=actionTimeLeft(foe,combatProfile);
  if (!(deceleration>0 && remaining>0)) return false;
  const speed=foe.vx*sign;
  const frames=Math.floor(Math.min(remaining,speed/deceleration)*60);
  const reach=96+frames*(speed-deceleration*(frames+1)/120)/60;
  let line=map.lines.find(l=>l.lineId===foe.lineId);
  let from=[foe.x,foe.y,foe.z], distance=0;
  let reached=false;
  for (let i=0;i<map.lines.length && normalFloor(line);i++) {
    const near=sign>0?line.start:line.end, far=sign>0?line.end:line.start;
    if ((far[0]-near[0])*sign<=0 || far[1]>near[1]+1 ||
        Math.abs(near[2]-self.z)>35 || Math.abs(far[2]-self.z)>35) return false;
    if (!reached) {
      reached=line.lineId===self.lineId;
      const to=reached?[self.x,self.y,self.z]:far;
      distance+=Math.hypot(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
      if (distance>reach) return false;
      from=far;
    }
    const room=(far[0]-self.x)*sign;
    if (room>510) return false;
    const next=joinedFloor(map,line,sign);
    if (!next) {
      if (!reached || room<360 || Math.abs(far[1]-self.y)>30 ||
          Math.abs(far[1]-near[1])>8 || line[sign>0?'nextLine':'beforeLine']!==-1) return false;
      return hasDownhillStepLanding(map,line,sign,room);
    }
    line=next;
  }
  return false;
}

function hasDownhillShadowStepExit(self, map, direction) {
  const slope = map?.lines?.find(line=>line.lineId === self.lastTouchLineId);
  if (!normalFloor(slope)) return false;
  const exit = joinedFloor(map,slope,direction);
  const edge = direction > 0 ? slope.end : slope.start;
  const bottom = direction > 0 ? exit?.end : exit?.start;
  const retreatSpace = (edge[0]-self.x)*direction;
  return bottom != null && retreatSpace >= 0 && retreatSpace <= 120 &&
    (slope.end[1]-slope.start[1])*direction < -30 &&
    Math.abs(exit.end[1]-exit.start[1]) <= 8 && Math.abs(bottom[2]-self.z) <= 35 &&
    (bottom[0]-self.x)*direction >= 460;
}

function hasFlatRunway(self,map,lineId = self.lineId, room=700) {
  const floor = map?.lines?.find(line => line.lineId === lineId);
  if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) ||
      floor.end[0] <= floor.start[0] || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 45) return false;
  const edge = self.facing > 0 ? floor.end[0] : floor.start[0];
  return (edge-self.x)*self.facing >= room;
}

function actionTimeLeft(foe,combatProfile) {
  const pose = combatProfile?.(foe)?.states?.[foe.state];
  const duration = pose?.clip?.durationSeconds;
  if (!(duration > 0)) return null;
  // Stand-up and LK Roll both leave the clip before its last sample.
  return (duration-Math.max(.03,duration/10)-foe.animationTime)/actionAnimationSpeed(foe,pose);
}

// A vertical jump has no horizontal drift from rest. The usual moving
// escape needs a landing margin that does not exist at a stacked corner.
function canClimbFromCorner(self,foe,map,previous,combatProfile) {
  if (foe.professionId!=='LK' || !foe.invincible || !STANDUP_INPUT_STATES.has(foe.state) ||
      !foe.grounded || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.state!=='RSI_WAIT' || self.vx!==0 || previous.length || self.canNotJumpTime>0 ||
      self.buffControls?.inputBlock || self.skillId!=null || foe.skillId!=null ||
      Math.abs(self.z-foe.z)>35 || Math.abs(self.y-foe.y)>15 ||
      !['skill','awakening'].includes(breakCounterThreat(foe))) return false;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<=0 || gap>360) return false;
  // Rise before a wake-up attack and finish landing before a roll can
  // become an airborne chase. A late jump leaves RF in the slash lane.
  const left=actionTimeLeft(foe,combatProfile);
  if (!(left>=24/60 && left<=30/60)) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || joinedFloor(map,floor,-self.facing)) return false;
  const room=line=>(self.x-(self.facing>0?line.start:line.end)[0])*self.facing;
  if (room(floor)<0 || room(floor)>=100) return false;
  // Reserve the full inward drill path on the upper deck.
  return map.lines.some(line=>normalFloor(line) && line.start[1]-self.y>=220 && line.start[1]-self.y<=260 &&
    Math.abs(line.end[1]-line.start[1])<=8 && Math.abs(line.start[2]-self.z)<=30 &&
    Math.abs(line.end[2]-self.z)<=30 && room(line)>=8 && line.end[0]-line.start[0]-room(line)>=400);
}

// An airborne Mana Break can leave a long recovery below an adjacent
// platform. Take the step while the Knight is still rising and keep
// the upper runway available as he lands.
function createAirBreakClimb() {
  let route;
  function reset() { route=null; return null; }
  function keys(self,foe,map,tick,previous,direction,gap) {
    const airborne=foe.state==='RSI_DAMAGE_AIR_DOWN_INVINCIBLE';
    if (foe.professionId!=='LK' || !foe.invincible || foe.superArmor || foe.skillId!=null ||
        !airborne && foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || Math.abs(self.z-foe.z)>30 ||
        !direction || !map?.lines) return reset();
    const away=-direction, key=away>0?'RIGHT':'LEFT';
    const edge=(line,side)=>(side>0?line.end:line.start)[0];
    const flat=line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
      Math.max(Math.abs(line.start[2]-self.z),Math.abs(line.end[2]-self.z))<=30;
    if (route && (route.away!==away || tick>route.until)) reset();
    if (!route) {
      if (!airborne || foe.grounded || !self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 ||
          foe.y-self.y<=125 || foe.animationTime>=.35 || gap<=90 || gap>=395 || foe.vx*away>=0) return null;
      const floor=map.lines.find(line=>line.lineId===self.lineId);
      if (!flat(floor) || joinedFloor(map,floor,away)) return null;
      const lip=edge(floor,away),room=(lip-self.x)*away;
      if (room<15 || room>=110) return null;
      const top=map.lines.find(line=>flat(line) && Math.abs(edge(line,-away)-lip)<12 &&
        line.start[1]-self.y>=215 && line.start[1]-self.y<=260 && line.end[0]-line.start[0]>=1200);
      if (!top) return null;
      route={floor,top,away,until:tick+145};
    }
    const {floor,top}=route;
    if (!self.grounded) {
      if (!airborne || self.state!=='RSI_DASH_JUMP') return reset();
      // Drift through touchdown without buying another dash. The
      // landing plan still needs to see the Knight reach the floor.
      if (gap>=780) return [];
      return previous.includes(key) ? [key] : reset();
    }
    if (self.lineId===floor.lineId) {
      if (!airborne || self.canNotJumpTime>0 || foe.animationTime>=.35) return reset();
      if (self.state==='RSI_WAIT') return [key];
      if (self.state==='RSI_WALK' && self.facing===away) return [];
      if (self.state==='RSI_DASH' && self.facing===away) return [key,'UP'];
      return reset();
    }
    if (self.lineId!==top.lineId || !airborne && foe.lineId!==floor.lineId ||
        gap>=1160 || (edge(top,away)-self.x)*away<=460) return reset();
    if (self.y-foe.y<=210 || self.y-foe.y>=270) return null;
    if (self.state==='RSI_WALK' && previous.includes(key)) return [];
    return ['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) ? [key] : null;
  }
  return {keys,reset};
}

// A full dash hop needs more runway than a short dead end provides. After
// braking, use the remaining down pose to land back on the same deck.
function createPaidKnightHop(combatProfile) {
  let hop, brake;
  function reset() { hop = brake = null; }
  function keys(self,foe,map,tick,previous,direction,gap) {
    if (foe.professionId !== 'LK' || !foe.grounded || !foe.invincible || foe.state !== 'RSI_DAMAGE_DOWN_FRONT' ||
        foe.skillId != null || self.skillId != null || self.buffControls?.inputBlock || self.buffControls?.dashBlock) {
      reset();
      return null;
    }
    const inward = direction > 0 ? 'RIGHT' : 'LEFT';
    if (hop) {
      const age = tick-hop.start;
      if (age <= 16 && tick === hop.last+1 && hop.serial === foe.stateSerial && hop.floor === foe.lineId &&
          !self.grounded && self.lastTouchLineId === hop.floor && freeJumpStates.has(self.state) &&
          direction === hop.direction) {
        hop.last = tick;
        if (age < 9) return [];
        if (!hop.turn) return age < 13 ? ['DOWN'] : [];
        if (age < 13) return [inward];
        return [direction > 0 ? 'LEFT' : 'RIGHT'];
      }
      hop = null;
    }
    // The brake supplies the first tap for the airborne change of direction.
    if (self.state === 'RSI_WALK' && previous.includes(inward)) brake = tick;
    if (self.state !== 'RSI_WAIT' || !self.grounded || self.vx !== 0 || previous.length ||
        self.lineId == null || self.lineId !== foe.lineId || self.facing !== -direction ||
        self.canNotJumpTime > 0 || Math.abs(self.z-foe.z) > 35 || gap < 310 || gap > 460) return null;
    if (!(actionTimeLeft(foe,combatProfile) >= 65/60)) return null;
    const floor = map?.lines?.find(line=>line.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
        Math.abs(floor.end[2]-floor.start[2])>25 || joinedFloor(map,floor,-direction) ||
        bungeeBeyondEdge(map,floor,-direction)) return null;
    const room = (self.x-(direction>0 ? floor.start : floor.end)[0])*direction;
    if (room < 60 || room > 145) return null;
    // When the pose slides toward Raven, shorten the jump without closing the gap.
    const turn = brake === tick-1 && gap >= 335 && foe.facing === -direction;
    // An intermediate shelf would catch the descent and delay the return Z.
    const end = self.x+(turn ? direction*105 : 0);
    if (map.lines.some(line=>line!==floor && normalFloor(line) &&
        Math.max(line.start[0],line.end[0]) >= Math.min(self.x,end)-15 &&
        Math.min(line.start[0],line.end[0]) <= Math.max(self.x,end)+15 &&
        Math.max(line.start[1],line.end[1]) > self.y && Math.min(line.start[1],line.end[1]) <= self.y+390 &&
        Math.max(line.start[2],line.end[2]) >= self.z-35 && Math.min(line.start[2],line.end[2]) <= self.z+35)) return null;
    hop = {start:tick,last:tick,serial:foe.stateSerial,floor:self.lineId,direction,turn};
    return ['UP'];
  }
  return {keys,reset};
}

function paidKnightResponse(self,foe,map,direction,gap,previous,advantage) {
  if (!advantage.paid || advantage.groundFire || foe.professionId!=='LK' ||
      !self.grounded || !foe.grounded || self.lineId==null || foe.lineId==null ||
      Math.abs(self.z-foe.z)>35 || self.skillId!=null || foe.skillId!=null || self.buffControls?.inputBlock) return null;
  // A funded screen stop can catch the uphill return. Keep the normal
  // spacing and vertical escapes for those wake-ups.
  if (advantage.protected && ['command','impact'].includes(breakCounterThreat(foe))) {
    const descent=paidKnightDescent(self,foe,map,previous);
    if (descent!==null) return descent;
  }
  if (self.lineId===foe.lineId) {
    // LK can follow the wake-up sweep with a protected normal. Read
    // each attack separately and cancel the landing only at a dead end.
    const sweep=foe.state==='RSI_STANDUP_ATTACK_BACK' && foe.animationTime<.12;
    const follow=foe.forceInvincible>0 && foe.animationTime<.03 &&
      (foe.state==='RSI_COMBO_Z' || foe.state==='RSI_COMBO_X');
    if ((sweep || follow) && advantage.protected && map?.lines && self.facing===direction &&
        (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_WAIT') && Math.abs(self.vx)<1 &&
        !previous.length && !(self.canNotJumpTime>0) && gap<=320 && Math.abs(self.y-foe.y)<15) {
      const deck=surfaceBelow(map,self.x,self.y+400,self.z,25);
      if (normalFloor(deck) && deck.lineId===self.lineId && !joinedFloor(map,deck,-direction) &&
          Math.abs(deck.start[1]-deck.end[1])<8 &&
          Math.abs((direction>0?deck.start:deck.end)[0]-self.x)<=125) return ['UP'];
    }
    // A visible unarmored dash Z commits LK to the jab lane before the
    // ordinary watch period expires. Turn into Z on its first sample.
    if (advantage.protected || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
        foe.state!=='RSI_DASH_COMBO_Z' || foe.animationTime>1/120 || foe.facing!==-direction ||
        foe.vx*direction > -720 || foe.vx*direction < -830 || self.state!=='RSI_WAIT' ||
        self.canNotAttackTime>0 || previous.includes('Z') || gap<370 || gap>430 ||
        Math.abs(self.y-foe.y)>15) return null;
    const floor = map?.lines?.find(line=>line.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
        Math.abs(floor.end[2]-floor.start[2])>30) return null;
    return [direction>0?'RIGHT':'LEFT','Z'];
  }
  // A grounded jab can meet an incoming dash at the lip. Wait until
  // the last few strides, turn first, and recheck the pursuit before Z.
  if (!foe.superArmor && !foe.invincible && !(foe.forceInvincible>0) &&
      foe.state==='RSI_DASH' && foe.facing===-direction && foe.vx*direction < -700 &&
      (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && self.canNotAttackTime<=0 &&
      !previous.includes('Z') && gap>=185 && gap<=285 && foe.y-self.y>=220 && foe.y-self.y<=250) {
    const top=map?.lines?.find(line=>line.lineId===foe.lineId);
    const base=map?.lines?.find(line=>line.lineId===self.lineId);
    if ([top,base].every(line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
        Math.abs(line.start[2]-self.z)<=35 && Math.abs(line.end[2]-self.z)<=35)) {
      const lip=(direction>0?top.start:top.end)[0];
      const landing=(direction>0?base.end:base.start)[0];
      const run=(foe.x-lip)*direction;
      if (run>=0 && run<=Math.abs(foe.vx)*.08 && Math.abs(lip-landing)<=12 &&
          (lip-self.x)*direction>=145 && !joinedFloor(map,top,-direction))
        return self.facing===direction ? ['Z'] : [direction>0?'RIGHT':'LEFT'];
    }
  }
  // Landing below a protected shelf does not clear an immediate drop Z.
  // Leave the overlap while the defender is still rolling above the lane.
  if (!advantage.protected || (!STANDUP_INPUT_STATES.has(foe.state) && !isStandupRolling(foe)) ||
      !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) || foe.y-self.y<195 || foe.y-self.y>270 ||
      gap>1200 || breakCounterThreat(foe)==='command') return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  const shelf = map?.lines?.find(line=>line.lineId===foe.lineId);
  if (![floor,shelf].every(line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1])<=8 &&
      Math.abs(line.end[2]-line.start[2])<=30 && Math.abs(line.start[2]-self.z)<=35)) return null;
  const away = Math.abs(floor.end[0]-shelf.end[0])<=30 ? -1 :
    Math.abs(floor.start[0]-shelf.start[0])<=30 ? 1 : 0;
  if (!away || (self.x-foe.x)*away < -35 ||
      ((away>0?floor.end:floor.start)[0]-foe.x)*away<1700) return null;
  const key = away>0?'RIGHT':'LEFT';
  return self.state==='RSI_WALK' && previous.includes(key) ? [] : [key];
}

function hasUpperDashJumpLanding(self,map) {
  if (!hasFlatRunway(self,map,self.lineId,300)) return false;
  const near = self.x+self.facing*210, far = self.x+self.facing*545;
  const start = Math.min(near,far), end = Math.max(near,far);
  // Clear the native lower lip while rising and keep the projected landing
  // within an enabled upper platform along the same depth.
  return map.lines.some(line=>{
    if (!normalFloor(line) || line.lineId === self.lineId ||
        line.start[0]+25 > start || line.end[0]-25 < end) return false;
    const rise = line.start[1]-self.y;
    return rise >= 215 && rise <= 280 && Math.abs(line.end[1]-line.start[1]) <= 8 &&
      Math.abs(line.start[2]-self.z) <= 30 && Math.abs(line.end[2]-self.z) <= 30;
  });
}

// A faster Knight descending an adjoining slope will catch RF on the flat.
// Commit the dash jump only if the outer shelf supports both touchdown and braking.
function outerShelfAgainstArmoredChase(self, opponent, map, direction) {
  if (opponent.professionId !== 'LK' || !opponent.superArmor || !opponent.grounded ||
      opponent.state !== 'RSI_DASH' || self.state !== 'RSI_DASH' || !self.grounded ||
      self.facing !== direction || opponent.facing !== direction || self.vx*direction < 650 ||
      (opponent.vx-self.vx)*direction < 160 || self.canNotJumpTime > 0 ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      self.buffControls?.inputBlock || self.invincible || !map?.lines) return null;
  const gap = (self.x-opponent.x)*direction, rise = opponent.y-self.y;
  if (gap < 210 || gap > 435 || rise < 8 || rise > 100 || Math.abs(opponent.z-self.z) > 35) return null;
  const floor = map.lines.find(line=>line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return null;
  const approach = joinedFloor(map,floor,-direction);
  if (!approach || approach.lineId !== opponent.lineId ||
      (approach.end[1]-approach.start[1])*direction >= -30) return null;
  const edge = direction > 0 ? floor.end[0] : floor.start[0];
  const room = (edge-self.x)*direction;
  if (room < 175 || room > 350) return null;
  const touchdown = self.x+direction*520, brake = self.x+direction*605;
  return map.lines.find(upper=>normalFloor(upper) && upper.start[1]-self.y >= 220 &&
    upper.start[1]-self.y <= 260 && Math.abs(upper.end[1]-upper.start[1]) <= 8 &&
    Math.abs(upper.start[2]-self.z) <= 30 && Math.abs(upper.end[2]-self.z) <= 30 &&
    Math.min(touchdown,brake) >= upper.start[0]+35 && Math.max(touchdown,brake) <= upper.end[0]-35);
}

function hasShadowStepLanding(self,map) {
  if (hasFlatRunway(self,map)) return true;
  const floor = map.lines.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || bungeeBeyondEdge(map,floor,self.facing)) return false;
  const landingX = self.x+self.facing*560;
  return map.lines.some(line=>{
    if (!normalFloor(line) || line.start[0]+30 > landingX || line.end[0]-30 < landingX) return false;
    const at = (landingX-line.start[0])/(line.end[0]-line.start[0]);
    const y = line.start[1]+at*(line.end[1]-line.start[1]);
    const z = line.start[2]+at*(line.end[2]-line.start[2]);
    return y <= self.y+12 && y >= self.y-265 && Math.abs(z-self.z)<45;
  });
}

function canHoldDeckAgainstChargedBolt(self, opponent, map, toward) {
  if (!self.grounded || self.lineId == null || !opponent.grounded || opponent.lineId !== self.lineId ||
      opponent.professionId !== 'RF' || self.facing !== toward || opponent.mp < 80 ||
      opponent.cooldowns?.[chargedBolt] > .35 || !opponent.loadout?.some(slot => slot?.skillId === chargedBolt) ||
      Math.abs(self.y-opponent.y) > 25 || Math.abs(self.z-opponent.z) > 35) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 10 ||
      !highDropBeyondEdge(map,floor,toward)) return false;
  const edge = toward > 0 ? floor.end[0] : floor.start[0];
  return (edge-self.x)*toward <= 410;
}

// A second rebound puts RF into a pursuing knight's rising slash.
// Cross underneath if her counter will expire during Shadow Step
// and the landing deck continues far enough behind her.
function canCrossEnduranceChase(self,foe,map) {
  if (self.state!=='RSI_JUMP_LANDING' || !self.grounded || self.lineId==null ||
      !map?.lines || self.inputLock || self.hitStop || self.worldStop ||
      self.buffControls?.inputBlock || self.skillId!=null || self.hp<=0 ||
      foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
      foe.hp<=0 || foe.hitStop || foe.worldStop || foe.facing!==self.facing ||
      foe.vx*self.facing<=1000 || foe.vy<=0 || Math.abs(foe.z-self.z)>=25 ||
      !hasEndurance(foe)) return false;
  const gap=(self.x-foe.x)*self.facing, height=foe.y-self.y;
  if (gap<80 || gap>270 || height<150 || height>300 ||
      !foe.buffs.some(b=>b.templateId===238 &&
        b.finalizers?.some(f=>f.kind==='time' && f.remaining>0 && f.remaining<=.6))) return false;
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  return normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<8 &&
    Math.abs(deck.start[2]-deck.end[2])<15 &&
    surfaceBelow(map,self.x-self.facing*700,self.y+25,self.z,25)===deck;
}


function canStepAwayFromKnightDrop(self, opponent, map, distance, height, dz) {
  if (self.state !== 'RSI_WAIT' || !self.grounded || self.lineId == null ||
      self.invincible || self.forceInvincible > 0 || self.worldStop > 0 || self.hitStop > 0 || self.inputLock > 0 ||
      opponent.professionId !== 'LK' || opponent.grounded || opponent.state !== 'RSI_DASH_JUMP' ||
      opponent.animationTime > 1/120 || !opponent.invincible || opponent.forceInvincible <= .065 ||
      opponent.forceInvincible > .18 || opponent.lineId === self.lineId || opponent.lastTouchLineId !== self.lineId ||
      opponent.facing !== self.facing || (self.x-opponent.x)*self.facing <= 0 ||
      opponent.vx*self.facing < 400 || opponent.vx*self.facing > 700 || opponent.vy < -150 || opponent.vy > 0 ||
      distance < 100 || distance > 185 || height < 140 || height > 230 || Math.abs(dz) > 35) return false;
  const lower = map?.lines?.find(line=>line.lineId === self.lineId);
  const upper = map?.lines?.find(line=>line.lineId === opponent.lineId);
  if (!normalFloor(lower) || !normalFloor(upper) || Math.abs(upper.end[1]-upper.start[1]) > 8 ||
      Math.abs(upper.start[2]-opponent.z) > 35 || opponent.x < upper.start[0] || opponent.x > upper.end[0]) return false;
  const fromLedge = upper.start[1]-opponent.y;
  return fromLedge >= 25 && fromLedge <= 65 && hasShadowStepLanding(self,map);
}

function canWalkOutOfProtectedKnightDrop(self, opponent, map, height, depth) {
  if (self.state !== 'RSI_WALK' || !self.grounded || self.vx*self.facing < 475 ||
      self.worldStop > 0 || self.hitStop > 0 || self.inputLock > 0 || self.invincible ||
      opponent.professionId !== 'LK' || opponent.grounded || opponent.state !== 'RSI_JUMP_DOWN' ||
      opponent.facing !== self.facing || opponent.vx*self.facing < 450 ||
      !opponent.invincible || opponent.forceInvincible <= 0 || opponent.forceInvincible > .15 ||
      opponent.lineId == null || self.lineId == null || opponent.lineId === self.lineId ||
      opponent.lastTouchLineId !== self.lineId || Math.abs(depth) > 35 || height < 150 || height > 190 ||
      opponent.vy < -950 || opponent.vy > -760) return false;
  const gap = (self.x-opponent.x)*self.facing;
  if (gap < 95 || gap > 155 || !hasFlatRunway(self,map)) return false;
  const ledge = map.lines.find(line=>line.lineId === opponent.lineId);
  if (!normalFloor(ledge) || Math.abs(ledge.end[1]-ledge.start[1]) > 8 ||
      Math.abs(ledge.end[2]-ledge.start[2]) > 25 || Math.abs(ledge.start[2]-self.z) > 35) return false;
  const rise = ledge.start[1]-self.y;
  const lip = self.facing > 0 ? Math.max(ledge.start[0],ledge.end[0]) : Math.min(ledge.start[0],ledge.end[0]);
  const toLip = (lip-opponent.x)*self.facing;
  return rise >= 265 && rise <= 345 && toLip >= -20 && toLip <= 14;
}

// An early jab can advance before the fighters overlap vertically. RF
// then lands the first hit, walks under the falling body and misses ZZ.
// Use the active profiles, with one tick of forward movement as margin.
export function closeBladeLanding(self,foe,map,profile) {
  if (self.lineId==null || foe.lastTouchLineId!==self.lineId ||
      !(foe.vy<=0 && foe.vy> -900) || !(Math.abs(foe.vx)<30)) return null;
  const body=profile?.(self)?.body, target=profile?.(foe)?.body;
  const radius=(body?.UNIT_WIDTH+target?.UNIT_WIDTH)*.5;
  const height=foe.y-self.y;
  if (!(body?.UNIT_HEIGHT>0 && radius>0 && height>0 && height<(foe.professionId==='GM'?250:235)) ||
      Math.hypot(foe.x-self.x,foe.z-self.z)>radius+15) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      surfaceBelow(map,foe.x,foe.y,foe.z,30)!==floor) return null;
  return height>body.UNIT_HEIGHT ? 'settle' : 'jab';
}

function diagonalAirBladeLane(self, opponent, map, dx, dz, lineId = self.grounded ? null : self.lastTouchLineId) {
  if (lineId == null || lineId !== (opponent.lineId ?? opponent.lastTouchLineId)) return null;
  const lane = map?.lines?.find(line => line.lineId === lineId);
  const enabled = lane?.nativeFields?.ENABLE ?? lane?.ENABLE;
  if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(lane)) ||
      [false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled)) return null;
  const [axisX,,axisZ] = lineMotionBasis(self,map).direction;
  if (Math.abs(axisZ) <= .15 || (self.grounded && Math.abs(lane.end[1]-lane.start[1]) > 8)) return null;
  const horizontalLength = Math.hypot(axisX,axisZ);
  return {
    gap: Math.abs(dx*axisX + dz*axisZ) / horizontalLength,
    depth: Math.abs(dz*axisX - dx*axisZ) / horizontalLength,
  };
}

function joinedLandingFloor(self, opponent, map) {
  if (self.lineId === opponent.lastTouchLineId) return true;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  const landing = map?.lines?.find(line => line.lineId === opponent.lastTouchLineId);
  const normal = [0, 'LT_NORMAL', 'LINE_TYPE.LT_NORMAL'];
  if (!normal.includes(lineType(floor)) || !normal.includes(lineType(landing))) return false;
  const next = floor.nextLine === landing.lineId && landing.beforeLine === floor.lineId;
  const back = floor.beforeLine === landing.lineId && landing.nextLine === floor.lineId;
  if (!next && !back) return false;
  const from = next ? floor.end : floor.start;
  const to = next ? landing.start : landing.end;
  return from.every((value, axis) => Math.abs(value - to[axis]) < 5);
}

// A descending blade can land on the upper floor on the same frame
// it staggers a rising LK just below it. A standing jab from above clips
// once but loses the rest of the string as LK falls. Follow without X.
function bladeLandingDeck(self,foe,map,combatProfile) {
  if (foe.professionId!=='LK' || foe.grounded || foe.vy>0 || foe.vy< -250 ||
      Math.abs(foe.vx)>100 || self.state!=='RSI_JUMP_LANDING' || !self.grounded ||
      self.lineId==null || foe.lastTouchLineId==null || self.lineId===foe.lastTouchLineId ||
      self.y-foe.y<35 || self.y-foe.y>90 || Math.abs(self.vx)>100) return null;
  const upper=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(upper)) return null;
  const down=upper.nativeFields?.CAN_DOWN ?? combatProfile?.(self)?.referenceSemantics?.lineCanDownDefault;
  if (![true,1,'TRUE'].includes(down?.symbol??down?.$symbol??down)) return null;
  const lower=surfaceBelow(map,self.x,self.y,self.z,25);
  if (!normalFloor(lower) || lower.lineId!==foe.lastTouchLineId ||
      surfaceBelow(map,foe.x,foe.y,foe.z,25)!==lower ||
      Math.abs(lower.start[1]-lower.end[1])>8 ||
      self.y-lower.start[1]<180 || self.y-lower.start[1]>260 ||
      Math.min(self.x,foe.x)-lower.start[0]<35 || lower.end[0]-Math.max(self.x,foe.x)<35) return null;
  return lower.lineId;
}

function fallingToLowerDeck(self, opponent, map, atLip = false) {
  const foot = opponent.landPosition;
  if (!foot || opponent.grounded || opponent.vy >= 0 || opponent.state !== 'RSI_DAMAGE_AIR_SMALL' ||
      self.lineId == null || opponent.lastTouchLineId == null || opponent.lastTouchLineId === self.lineId) return false;
  // The physics step updates this support point beneath the falling fighter.
  // Reject a remembered point left behind by movement along or across a lane.
  const drop = self.y - foot[1];
  if (drop <= 100 || drop >= 320 || Math.hypot(foot[0]-opponent.x,foot[2]-opponent.z) > 8) return false;
  const upper = map?.lines?.find(line => line.lineId === self.lineId);
  const lower = map?.lines?.find(line => line.lineId === opponent.lastTouchLineId);
  const normal = [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'];
  if (!normal.includes(lineType(upper)) || !normal.includes(lineType(lower))) return false;
  const edge = self.facing > 0 ? upper.end : upper.start;
  const dx = upper.end[0]-upper.start[0], dz = upper.end[2]-upper.start[2];
  const footing = self.facing*((edge[0]-self.x)*dx+(edge[2]-self.z)*dz);
  const beyond = self.facing*((foot[0]-edge[0])*dx+(foot[2]-edge[2])*dz);
  // Within RF's 30-unit ground contact radius the moving strike can carry
  // both fighters off the lip. Preserve that pickup when RF is on the edge.
  const lip = 30*Math.hypot(dx,dz);
  return beyond > 0 && (atLip ? footing >= 0 && footing <= lip : footing > lip);
}

// A late aerial Z from above can land on the shelf just as Raven
// reaches it. Hitting one tick early launches the knight off the lip.
function meetReturningKnight(self,knight,map) {
  if (self.grounded || self.state!=='RSI_JUMP_UP' || self.vy<1450 || self.vx*self.facing<=0 ||
      knight.professionId!=='LK' || knight.grounded || knight.state!=='RSI_JUMP_COMBO_Z' ||
      knight.animationTime<.28 || knight.skillId!=null || knight.superArmor || knight.invincible ||
      knight.forceInvincible>0 || knight.hitStop>0 || knight.inputLock>0 || Math.abs(knight.vx)>50 ||
      knight.manaBreak?.active || knight.manaBreak?.pendingDown || knight.knockdown?.activated ||
      self.lastTouchLineId==null || knight.lastTouchLineId==null || !map?.lines ||
      Math.abs(knight.z-self.z)>25 || self.facing!==-knight.facing) return null;
  const gap=(knight.x-self.x)*self.facing;
  if (gap<=0 || gap>110 || knight.vy<0 || knight.vy>700) return null;
  const top=map.lines.find(l=>l.lineId===knight.lastTouchLineId);
  const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
  if (!normalFloor(top) || !normalFloor(floor) || Math.abs(top.start[1]-top.end[1])>8 ||
      Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(top.start[2]-top.end[2])>25) return null;
  const y=top.start[1];
  if (y-floor.start[1]<180 || y-floor.start[1]>270 || y-self.y<130 || y-self.y>240 ||
      surfaceBelow(map,knight.x,y+20,knight.z,15)!==top ||
      surfaceBelow(map,self.x+self.vx*.08,y+20,self.z,20)!==top) return null;
  // Evaluate the normal and one-tick-later starts against a descending
  // jump attack. Down doubles gravity during the return.
  const h=n=>knight.y-y+knight.vy*n/60-4000*n*(n+1)/3600;
  if (h(5)>30 && h(6)<=30) return ['Z'];
  if (h(6)>30 && h(7)<=30) return [];
  return null;
}

function upperBladeSupport(self, opponent, map) {
  if (self.state !== 'RSI_JUMP_COMBO_Z' || self.grounded || !opponent.grounded ||
      self.lastTouchLineId == null || self.lastTouchLineId === opponent.lineId || self.vy <= 0 ||
      Math.abs(self.z - opponent.z) >= 35 || opponent.knockdown?.activated ||
      opponent.manaBreak?.pendingDown || !/^RSI_DAMAGE_(SMALL|BIG)_/.test(opponent.state)) return null;
  const upper = map?.lines?.find(line => line.lineId === opponent.lineId);
  const lower = map?.lines?.find(line => line.lineId === self.lastTouchLineId);
  if (!normalFloor(upper) || !normalFloor(lower) || Math.abs(upper.end[1] - upper.start[1]) > 8 ||
      Math.abs(upper.end[2] - upper.start[2]) > 25) return null;
  const rise = opponent.y - lower.start[1];
  const height = opponent.y - self.y;
  const gap = (opponent.x - self.x) * self.facing;
  // RF's 4000 gravity doubles with Down. Account for velocity updating before position.
  const downGravity = 2 * 4000;
  const availableRise = self.vy ** 2 / (2 * downGravity) - self.vy / 120;
  if (rise < 155 || rise > 290 || height < -60 || availableRise - height < 14 || gap > 195) return null;
  // A rising 8Z can catch a grounded Knight at pushbox distance. Brake into
  // the deck only if even the unbraked horizontal drift has room to land.
  const closeRise = opponent.professionId === 'LK' && opponent.state === 'RSI_DAMAGE_SMALL_FRONT' &&
    height > 30 && gap > 0 && gap < 110 && self.vx * self.facing >= 0 && self.vy <= 1450;
  // At the rear lip an inward drift can still land safely against a grounded target.
  const tight = closeRise && self.vx*self.facing>0 && self.x>=upper.start[0]+12 &&
    self.x<=upper.end[0]-12 && surfaceBelow(map,self.x,opponent.y+20,self.z,20)===upper;
  if (!tight && (self.x<upper.start[0]+38 || self.x>upper.end[0]-38)) return null;
  if (closeRise) {
    const flight = (self.vy + Math.sqrt(self.vy ** 2 - 2 * downGravity * height)) / downGravity;
    const landing = self.x + self.vx * flight;
    if (landing < upper.start[0] + 38 || landing > upper.end[0] - 38) return null;
  } else if (Math.abs(self.vx) > 120 || gap < 90) return null;
  return upper.lineId;
}

function closingSwordDashJump(self, opponent, map, direction, gap, height, depth) {
  if (self.state !== 'RSI_DASH_JUMP' || opponent.state !== 'RSI_DASH_JUMP' ||
      self.grounded || opponent.grounded || self.facing !== direction || opponent.facing !== -direction ||
      self.lastTouchLineId == null || self.lastTouchLineId !== opponent.lastTouchLineId ||
      self.vx*direction < 1100 || opponent.vx*direction > -1100 ||
      Math.abs(height) > 75 || Math.abs(depth) > 35) return false;
  const level = opponent.professionId === 'GM' && Math.abs(height)<=25 &&
    Math.abs(self.vy-opponent.vy)<=65 && self.vy>=-150 && self.vy<=460 &&
    !self.downForce && !opponent.downForce;
  // Both dash jumps are still rising. Include six samples of approach
  // in the blade's startup so the victim stays above the landing jab.
  const rising = opponent.professionId==='GM' && !self.downForce && !opponent.downForce &&
    self.vy>=480 && opponent.vy>=480 && Math.abs(height+(opponent.vy-self.vy)*.10)<70;
  if (!level && !rising && (self.vy >= -150 || opponent.vy >= -100)) return false;
  const reach = rising ? Math.min(445,176+(self.vx-opponent.vx)*direction*.10) :
    opponent.professionId === 'LK' ? 480 : level ? 482 : 410;
  if (gap < reach-55 || gap > reach) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  // Both fighters need enough height to commit a dash-jump command before
  // landing. Raven's dash blade carries him over the closing sword arc.
  return [self,opponent].every(actor=>{
    const x=actor.x+(rising?actor.vx*.10:0);
    return actor.y-floor.start[1]>=(rising?125:255) && actor.y-floor.start[1]<=385 &&
      x>=floor.start[0]+130 && x<=floor.end[0]-130;
  });
}

// During Raven's own screen stop, a rising 8Z can reach the ledge before his
// feet can. Use the time left in the stop to move the dash blade onto the deck.
function frozenUpperShelf(self, opponent, map) {
  if (self.grounded || !freeJumpStates.has(self.state) || self.vy <= 0 ||
      !opponent.grounded || opponent.lineId == null || self.lastTouchLineId == null ||
      opponent.lineId === self.lastTouchLineId || Math.abs(self.z-opponent.z) > 35) return null;
  const upper = map?.lines?.find(line=>line.lineId === opponent.lineId);
  const lower = map?.lines?.find(line=>line.lineId === self.lastTouchLineId);
  if (!normalFloor(upper) || !normalFloor(lower) || upper.end[0]-upper.start[0] < 190 ||
      Math.abs(upper.end[1]-upper.start[1]) > 8 || Math.abs(upper.end[2]-upper.start[2]) > 25) return null;
  const rise = upper.start[1]-self.landPosition?.[1];
  if (!(rise >= 155 && rise <= 290)) return null;
  const direction = self.facing;
  const lip = upper[direction > 0 ? 'start' : 'end'][0];
  const reachShelf = (lip-self.x)*direction;
  const gap = (opponent.x-self.x)*direction;
  if (reachShelf < -30 || reachShelf > 180 || gap < 65 || gap > 280 ||
      (opponent.x-lip)*direction < 55 || opponent.x < upper.start[0] || opponent.x > upper.end[0]) return null;
  return {reachShelf, height:upper.start[1]-self.y};
}

function fastFallBladeFloor(self, opponent, map) {
  // A paid knockdown can lose support at a lip. Start the dive with Z
  // while the knight falls onto our deck. Waiting for contact gives
  // the knight time to land and use Iron Body before the standing jab.
  if (opponent.state==='RSI_DAMAGE_AIR_FALL' && opponent.professionId==='LK' &&
      self.state==='RSI_JUMP_UP' && !self.grounded && !opponent.grounded &&
      self.vy>=1450 && self.vx*self.facing>0 && opponent.vy<0 && opponent.vy>=-500 &&
      Math.abs(opponent.vx)<100 && !opponent.superArmor && !opponent.invincible &&
      !(opponent.forceInvincible>0) && !opponent.manaBreak?.pendingDown && !opponent.manaBreak?.active &&
      self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lastTouchLineId &&
      Math.abs(self.z-opponent.z)<35 && opponent.y-self.y>=115 && opponent.y-self.y<=185) {
    const floor=map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
    const gap=(opponent.x-self.x)*self.facing;
    if (gap>=0 && gap<70 && normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
        Math.abs(floor.end[2]-floor.start[2])<=35 && self.y-floor.start[1]>=15 && self.y-floor.start[1]<=60 &&
        [self,opponent].every(h=>h.x>=floor.start[0]+95 && h.x<=floor.end[0]-95 &&
          surfaceBelow(map,h.x,h.y,h.z,30)===floor)) return floor.lineId;
  }
  if (self.state !== 'RSI_JUMP_UP' || self.grounded || self.vy < 1450 || opponent.grounded ||
      opponent.state !== 'RSI_JUMP_COMBO_Z' || opponent.vy > -225 || opponent.facing !== self.facing ||
      self.lastTouchLineId == null || self.lastTouchLineId !== opponent.lastTouchLineId ||
      Math.abs(self.z-opponent.z) > 35) return null;
  const floor = map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 35) return null;
  const rise = self.y-floor.start[1], height = opponent.y-self.y;
  const gap = (opponent.x-self.x)*self.facing;
  if (rise < 15 || rise > 60 || height < 115 || height > 185 || gap < 75 || gap > 130) return null;
  const left = Math.min(floor.start[0],floor.end[0]), right = Math.max(floor.start[0],floor.end[0]);
  return [self,opponent].every(actor=>actor.x>=left+95 && actor.x<=right-95) ? floor.lineId : null;
}

function wantsManaBreak(actor) {
  const health = actor.hp / actor.hpMax;
  const minimum = actor.manaBreak.minimumCharge;
  // Begin holding immediately in danger. The normal gauge still has to charge,
  // and can only spend available MP on an eligible hit.
  if (health <= 0.25) return true;
  const reserve = health >= 0.55 ? 0.6 : 0.45;
  return actor.mp >= Math.max(minimum, actor.mpMax * reserve);
}

// A close standing jab can lead to ZZZ, Awakening and Armor Break.
// Waiting for ZZ to start the hold can miss Armor Break by a few frames.
// Anticipate only the MP the second jab can reasonably supply.
function prepareKnightJabBreak(self,knight) {
  if (knight.professionId!=='LK' || knight.state!=='RSI_COMBO_Z' || knight.skillId!=null ||
      knight.animationTime<.24 || knight.animationTime>.30 || !(knight.awakening?.orbs>0) ||
      knight.awakening.remaining>0 || knight.mp<40 || knight.cooldowns?.[knightArmorBreak]>0 ||
      !knight.loadout?.some(slot=>slot?.skillId===knightArmorBreak) ||
      !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(self.state) || !self.grounded || !knight.grounded ||
      self.superArmor || self.invincible || self.forceInvincible>0 || self.hitStop>0 || self.worldStop>0 ||
      self.hp<self.hpMax*.55 || self.mp<Math.max(self.manaBreak.minimumCharge,self.mpMax*.6-6) ||
      self.mp>=self.mpMax*.6 || self.manaBreak.charge>0 || self.manaBreak.holdIntent?.z>0) return false;
  const gap=(self.x-knight.x)*knight.facing;
  return gap>0 && gap<=135 && Math.abs(self.z-knight.z)<=35 && Math.abs(self.y-knight.y)<=40;
}

// After ZZ pushes Raven off a short ledge the next grounded pickup
// comes much later. Re-arm the initial hold during the Knight's hit stop.
// Never release a live charge or delay an emergency break.
function rearmAtKnightLedge(self,foe,map,hold) {
  if (foe.professionId!=='LK' || foe.state!=='RSI_COMBO_ZZ' || foe.skillId!=null || !(foe.hitStop>0) ||
      !foe.grounded || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.state!=='RSI_DAMAGE_SMALL_BACK' || self.facing!==foe.facing || Math.abs(self.z-foe.z)>35 ||
      self.hp<self.hpMax*.65 || self.mp<self.mpMax*.60 || self.superArmor || self.invincible ||
      self.forceInvincible>0 || self.knockdown?.activated || self.hitStop>0 || self.worldStop>0 ||
      self.manaBreak.pendingDown || self.manaBreak.active || self.manaBreak.charge!==0 ||
      Math.round(60*hold)!==26 || !(self.awakening?.remaining>0) || !(foe.awakening?.remaining>0) ||
      self.vx*foe.facing<550 || foe.animationTime<.16 || foe.animationTime>.25) return false;
  const gap=(self.x-foe.x)*foe.facing;
  const deck=map?.lines?.find(line=>line.lineId===foe.lineId);
  if (gap<70 || gap>135 || !normalFloor(deck) || Math.abs(deck.start[1]-deck.end[1])>8 ||
      joinedFloor(map,deck,foe.facing)) return false;
  const room=((foe.facing>0 ? deck.end : deck.start)[0]-self.x)*foe.facing;
  return room>40 && room<=110 && deck.end[0]-deck.start[0]<=500;
}

// A knight dropping through a shelf can extend an air catch with Armor
// Break and Awakening before the next standing string. Rearm the early
// hold once while Raven is still falling. Keep a live charge intact.
function rearmOnKnightDrop(self,knight,hold) {
  if (knight.professionId!=='LK' || self.state!=='RSI_DAMAGE_SMALL_FRONT' ||
      self.hp < self.hpMax*.65 || self.mp < self.manaBreak.minimumCharge+35 ||
      self.manaBreak.charge!==0 || hold < 10/60 || hold > 12/60 ||
      self.grounded || self.vy >= -500 || self.lineId!=null || self.lastTouchLineId==null ||
      knight.grounded || knight.state!=='RSI_JUMP_DOWN' || knight.lineId==null ||
      knight.lineId===self.lastTouchLineId || knight.lastTouchLineId!==self.lastTouchLineId ||
      knight.vy>=0 || knight.vy<=self.vy || knight.vx*knight.facing<=0 ||
      !(knight.awakening?.orbs>0) || knight.awakening.remaining>0 || knight.skillId!=null ||
      knight.mp<40 || knight.cooldowns?.[knightArmorBreak]>0 ||
      !knight.loadout?.some(slot=>slot?.skillId===knightArmorBreak)) return false;
  const gap=(self.x-knight.x)*knight.facing;
  return gap>0 && gap<=145 && knight.y-self.y>=90 && knight.y-self.y<=180 &&
    Math.abs(knight.z-self.z)<40;
}

// Impact Smash can push a stunned Raven up the adjoining ramp. Rearm
// before crossing the lip so an early third Z can still trigger the break.
function rearmAfterImpact(self,knight,hold,map) {
  const heldFrames=Math.round(60*hold);
  if (knight.professionId!=='LK' || knight.skillId!==IMPACT_SMASH ||
      self.state!=='RSI_DAMAGE_GROGGY' || self.hp < self.hpMax*.45 ||
      self.mp < self.manaBreak.minimumCharge+35 || self.manaBreak.charge!==0 ||
      heldFrames < 13 || heldFrames > 14 || !self.grounded || !knight.grounded ||
      !(knight.awakening?.remaining>0) || knight.mp>=70 ||
      self.lineId==null || self.lineId!==knight.lineId ||
      self.vx*knight.facing < 350 || Math.abs(knight.z-self.z)>35) return false;
  const gap=(self.x-knight.x)*knight.facing;
  if (gap<240 || gap>270) return false;
  const deck=map?.lines?.find(line=>line.lineId===knight.lineId);
  const ramp=normalFloor(deck) && joinedFloor(map,deck,knight.facing);
  return ramp && (ramp.end[1]-ramp.start[1])*knight.facing>0 &&
    Math.abs(self.x-(knight.facing>0?deck.end:deck.start)[0])<20;
}

function prepareToJumpGap(self, map, direction) {
  const ground = map?.lines?.find(line => line.lineId === self.lineId);
  if (!ground) return false;
  const end = direction > 0 ? Math.max(ground.start[0], ground.end[0]) : Math.min(ground.start[0], ground.end[0]);
  const toEdge = (end - self.x) * direction;
  if (toEdge < 0 || toEdge > 140) return false;
  const landingX = end + direction * 90;
  return map.lines.some(line => line.lineId !== ground.lineId && line.type?.endsWith('LT_NORMAL') &&
    landingX >= Math.min(line.start[0], line.end[0]) && landingX <= Math.max(line.start[0], line.end[0]) &&
    line.start[1] - self.y > 40 && line.start[1] - self.y < 350);
}

function ledgeBehindStandingJab(self, opponent, map) {
  if (!self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      !/^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(opponent.state)) return null;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 35) return null;
  const facingRight = self.facing > 0;
  if ((facingRight ? floor.beforeLine : floor.nextLine) !== -1) return null;
  const rear = facingRight ? floor.start[0] : floor.end[0];
  const rearRoom = (self.x-rear)*self.facing;
  const gap = (opponent.x-self.x)*self.facing;
  // Collision can pin the forward part of ZZ. Its recovery still moves backward.
  return rearRoom >= 0 && rearRoom <= 31 && gap >= 58 && gap <= 85 && Math.abs(self.z-opponent.z) <= 35 &&
      highDropBeyondEdge(map,floor,-self.facing) ? floor : null;
}

// A funded GM can wake up on the deck directly above RF. Jumping
// into her descent exposes RF to jump Z. Build distance on foot
// and turn once before the back edge, with room for a second retreat.
function createLowerDeckFootwork() {
  let run;
  function reset() { run=null; return null; }
  function keys(self,foe,map,tick,previous) {
    if (foe.professionId!=='GM' || !self.grounded || !foe.grounded || !foe.invincible ||
        self.lineId===foe.lineId || foe.skillId!=null || self.buffControls?.inputBlock ||
        self.state!=='RSI_WAIT' && self.state!=='RSI_WALK' ||
        Math.abs(foe.z-self.z)>25 || Math.abs(foe.y-self.y-240)>25) return reset();
    const toward=Math.sign(foe.x-self.x),gap=Math.abs(foe.x-self.x);
    if (!toward) return reset();
    if (run && (tick!==run.last+1 || toward!==run.dir ||
        self.lineId!==run.below || foe.lineId!==run.above)) reset();
    if (!run) {
      if (foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || gap<75 || gap>260 ||
          self.state!=='RSI_WAIT' || previous.length || !map?.lines) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const ledge=map.lines.find(l=>l.lineId===foe.lineId);
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 && Math.abs(l.start[2]-l.end[2])<10;
      if (!flat(floor) || !flat(ledge)) return null;
      const tip=toward>0?'end':'start',back=floor[toward>0?'start':'end'][0];
      if ((self.x-back)*toward<480 || Math.abs(floor[tip][0]-ledge[tip][0])>50) return null;
      run={below:self.lineId,above:foe.lineId,dir:toward,back,leg:'retreat'};
    }
    run.last=tick;
    const room=(self.x-run.back)*toward;
    if (run.leg==='retreat' && room<=100) run.leg='turn';
    if (run.leg==='turn' && (room>=275 || gap<400)) run.leg='exit';
    if (run.leg==='exit' && room<=100) return reset();
    return [(run.leg==='turn'?toward:-toward)>0?'RIGHT':'LEFT'];
  }
  return {keys,reset};
}

// X Crash can set off Destruction Rage below an outboard shelf. If a
// grounded Shadow Step would drop into the knight's lane, climb first.
function createRageClimb() {
  let path,ramp;
  function reset(){path=ramp=null;return null;}
  function spacing(self,foe,map,held) {
    if (held.length || self.state!=='RSI_WAIT' || !self.grounded || self.skillId!=null ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.canNotJumpTime>0 || foe.skillId!=null || foe.professionId!=='LK' ||
        !(foe.destructionRageRemaining>0) || !foe.superArmor || !map?.lines) return null;
    // A pursuer can run beneath the jump and chase up this same ramp.
    // Feint downhill with space to turn, then jump over the close rush.
    if (ramp && self.lineId===ramp.lineId && foe.grounded && Math.abs(self.y-foe.y)<=180)
      return Math.abs(self.x-foe.x)>420 ? [ramp.back] : ['UP'];
    // On a high platform, clear a possible rising blade without
    // dashing over the edge while we cannot afford another break.
    if (self.mp>=self.manaBreak.minimumCharge || self.y-foe.y<150 || Math.abs(self.vx)>1) return null;
    const top=surfaceBelow(map,self.x,self.y+400,self.z,30);
    if (!normalFloor(top) || top.lineId!==self.lineId || top.beforeLine!==-1 || top.nextLine!==-1 ||
        top.end[0]-top.start[0]<450 || Math.abs(top.start[1]-top.end[1])>8 ||
        self.x-top.start[0]<80 || top.end[0]-self.x<80) return null;
    return ['UP'];
  }
  function keys(self,foe,map,tick,previous,step) {
    if (!map?.lines || foe.professionId!=='LK' || !(foe.destructionRageRemaining>0) ||
        !foe.superArmor || self.hp<=0 || foe.hp<=0 || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>35) return reset();
    if (ramp) {
      if (tick>ramp.until) return reset();
      return null;
    }
    if (foe.skillId!=null) return reset();
    if (!path) {
      if (!self.grounded || self.state!=='RSI_JUMP_LANDING' || self.animationTime>.04 ||
          self.skillId!=null || self.canNotJumpTime>0 || previous.includes('UP') ||
          !(self.cooldowns?.[xCrash]>7) || self.cooldowns?.[shadowStep]>0 ||
          self.mp<self.manaBreak.minimumCharge || !foe.grounded || foe.state!=='ESSI_DESTRUCTION_RAGE' ||
          self.y-foe.y<225 || self.y-foe.y>250) return null;
      const sign=-self.facing, gap=(foe.x-self.x)*sign;
      if (gap<100 || gap>240) return null;
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<=5 &&
        Math.max(Math.abs(self.z-l.start[2]),Math.abs(self.z-l.end[2]))<25;
      const near=l=>sign>0?l.start[0]:-l.end[0],far=l=>sign>0?l.end[0]:-l.start[0];
      const base=map.lines.find(l=>l.lineId===foe.lineId);
      const ramp=base && joinedFloor(map,base,sign);
      if (!flat(base) || !ramp || (ramp.end[1]-ramp.start[1])*sign<100 ||
          far(ramp)-near(ramp)<435 || Math.abs(ramp.end[2]-ramp.start[2])>25) return null;
      const top=map.lines.find(l=>flat(l) && l.start[1]-self.y>=225 && l.start[1]-self.y<=250 &&
        Math.abs(far(l)-far(base))<25 && near(l)>self.x*sign && near(l)-self.x*sign<245 &&
        far(l)-self.x*sign>=580 && far(l)-self.x*sign<=710);
      if (!top) return null;
      path={last:tick,sign,start:tick,y:top.start[1],edge:far(top),top:top.lineId,ramp:ramp.lineId};
      return ['UP'];
    }
    const p=path,forward=p.sign>0?'RIGHT':'LEFT';
    if (tick!==p.last+1 || tick-p.start>75) return reset();
    p.last=tick;
    if (!p.cast) {
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || self.skillId!=null ||
          foe.state!=='ESSI_DESTRUCTION_RAGE') return reset();
      if (self.y<p.y-15) return self.y<p.y-200?['UP']:[];
      if (self.facing!==p.sign) return [forward];
      const key=step();
      if (!key || previous.includes(key) || self.y<p.y) return reset();
      p.cast=true;
      return [forward,key];
    }
    if (self.state==='RSI_SI_A_RF_SHADOW_STEP') return [];
    if (self.skillId!=null || self.facing!==p.sign || (self.x-foe.x)*p.sign<225) return reset();
    // Leave the high shelf towards the supported incline while the
    // opponent is still below. Hand off once the jump clears the lip.
    if (!self.grounded) {
      if (self.state!=='RSI_DASH_JUMP' || ![p.top,p.ramp].includes(self.lastTouchLineId)) return reset();
      if (self.x*p.sign>p.edge+115) {
        ramp={lineId:p.ramp,back:p.sign>0?'LEFT':'RIGHT',until:tick+280};
        path=null;
        return null;
      }
      return self.vy> -600?[forward,'UP']:[forward];
    }
    if (self.lineId!==p.top || self.y-foe.y<310 || self.canNotJumpTime>0) return reset();
    if (self.state==='RSI_WAIT') return [forward];
    if (self.state==='RSI_WALK') return [];
    if (self.state!=='RSI_DASH') return reset();
    return p.edge-self.x*p.sign>12?[forward]:[forward,'UP'];
  }
  return {reset,keys,spacing};
}

// A held double tap takes priority in DashEnd but preserves the old
// facing. Repeating the opposite direction here alternates DashEnd
// and Dash while Raven continues in the original direction.
function createAirChaseTurn() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,motion) {
    if (!self.grounded || self.superArmor || self.invincible || self.forceInvincible>0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        foe.professionId!=='LK' || foe.grounded || foe.superArmor || foe.invincible ||
        foe.skillId!=null || foe.hp<=0 ||
        !['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(foe.state) &&
          !(run && !run.cross && foe.state==='RSI_JUMP_COMBO_Z') ||
        motion.some(k=>!['LEFT','RIGHT','UP'].includes(k))) return reset();
    if (!run) {
      const dir=self.facing,turn=dir>0?'LEFT':'RIGHT';
      if (self.state!=='RSI_DASH_END' || !self.doubleHeldDirections?.includes(turn) ||
          !previous.includes(turn) || !motion.includes(turn) || self.vx*dir<550 ||
          foe.vy<500 || foe.y-self.y<205 || foe.y-self.y>335 ||
          !(foe.mp>=foe.manaBreak?.minimumCharge) || foe.lastTouchLineId!==self.lineId ||
          Math.abs(self.z-foe.z)>25 || (self.x-foe.x)*dir<=0 || Math.abs(self.x-foe.x)>115)
        return null;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
          Math.abs(floor.end[2]-floor.start[2])>25) return null;
      const room=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
      const back=(self.x-(dir>0?floor.start:floor.end)[0])*dir;
      const clear=d=>surfaceBelow(map,self.x+dir*d,self.y+190,self.z,25)===floor;
      if (!clear(0)) return null;
      // At the wall release the double tap, then walk under the rise.
      // On open ground continue the retreat under a funded pursuer.
      if (room>=60 && room<=230 && back>=850 && clear(-250) && clear(-550))
        run={line:self.lineId,dir,key:turn,cross:true,start:tick};
      else if (room>=1100 && clear(280) && clear(700))
        run={line:self.lineId,dir,key:dir>0?'RIGHT':'LEFT',cross:false,start:tick};
      else return null;
    }
    const age=tick-run.start;
    if (age>52 || age>0 && run.last!==tick-1 || self.lineId!==run.line ||
        !['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(self.state) ||
        Math.abs(self.z-foe.z)>35 || Math.abs(self.x-foe.x)>450) return reset();
    run.last=tick;
    if (run.cross) {
      if (foe.vy<=0) return reset();
      if (!age) return [];
    } else if (run.dir!==self.facing || (self.x-foe.x)*run.dir<0) return reset();
    return [run.key];
  }
  return {keys,reset};
}

// A funded knight can reach a retreating Raven with Armor Break as
// soon as wakeup ends. Take the deck above the open lip while LK is
// still down and leave the return to the usual pursuit on recovery.
function createWakeShelfJump() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,previous,motion) {
    if (foe.professionId!=='LK' || !foe.grounded || !foe.invincible || foe.hp<=0 ||
        !/^RSI_DAMAGE_(AIR_DOWN_LANDING|STANDUP_)/.test(foe.state) ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.skillId!=null || Math.abs(self.z-foe.z)>30 ||
        motion.some(k=>!['LEFT','RIGHT','UP'].includes(k))) return reset();
    if (run) {
      if (tick!==run.last+1 || tick-run.start>38 || foe.lineId!==run.floor ||
          self.facing!==run.dir || (self.x-foe.x)*run.dir>860 || self.vx*run.dir<0) return reset();
      run.last=tick;
      if (self.state==='RSI_DASH_JUMP' || tick===run.start+1 && self.state==='RSI_WAIT')
        return [run.key];
      if (self.state!=='RSI_DASH' || !self.grounded || self.canNotJumpTime>0 || previous.includes('UP') ||
          self.buffControls?.jumpBlock || (self.lineId!==run.floor && self.lineId!==run.top)) return reset();
      return [run.key,'UP'];
    }
    if (!self.grounded || self.lineId==null || self.lineId!==foe.lineId || self.state!=='RSI_WALK' ||
        motion.length || previous.includes('UP') || self.canNotJumpTime>0 || self.buffControls?.jumpBlock ||
        foe.state!=='RSI_DAMAGE_AIR_DOWN_LANDING' || !(foe.mp>=foe.manaBreak?.minimumCharge) ||
        self.mp>=self.manaBreak.minimumCharge || !(self.vx*self.facing>350)) return null;
    const dir=self.facing,gap=(self.x-foe.x)*dir,key=dir>0?'RIGHT':'LEFT';
    if (gap<145 || gap>260 || !previous.includes(key)) return null;
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor)) return null;
    const room=((dir>0?floor.end:floor.start)[0]-self.x)*dir;
    if (room<0 || room>85 || !clearDropDeck(map,floor,dir,240)) return null;
    const above=d=>surfaceBelow(map,self.x+dir*d,self.y+360,self.z,25);
    const top=above(250);
    if (!normalFloor(top) || top!==above(140) || top!==above(620) ||
        Math.abs(top.end[1]-top.start[1])>8 || Math.abs(top.start[1]-self.y-240)>25) return null;
    // Release once to re-tap the retreat direction. Jump again from
    // the higher deck only while the knight is still getting up.
    run={start:tick,last:tick,dir,key,floor:self.lineId,top:top.lineId};
    return [];
  }
  return {keys,reset};
}

// If both players spend on the same tick, LK may still be invulnerable
// at Awakening release. Cross above the last swing and let the ordinary
// air approach decide whether a descending Z can punish the recovery.
function createMortalBlowCrossing() {
  let crossing;
  function reset() { crossing=null; return null; }
  function keys(self,foe,map,tick,previous) {
    if (foe.professionId!=='LK' || foe.skillId!==mortalBlow || !foe.invincible ||
        !foe.grounded || !foe.worldStop || self.skillId!=null || self.hp<=0 || foe.hp<=0 ||
        !self.awakening?.remaining || self.inputLock || self.worldStop || self.hitStop ||
        self.buffControls?.inputBlock || self.buffControls?.jumpBlock || self.manaBreak?.pendingDown ||
        Math.abs(foe.z-self.z)>25) return reset();
    const owner=foe.sourceStopQueues?.world?.at(-1);
    if (owner?.sourceId!==self.id || !(owner.remaining>0)) return reset();
    const dir=-foe.facing,forward=dir>0?'RIGHT':'LEFT';
    if (!crossing) {
      const left=Math.round(60*Math.min(foe.worldStop,owner.remaining));
      const gap=(foe.x-self.x)*dir;
      if (left<32 || left>37 || !self.grounded || self.state!=='RSI_WAIT' || self.canNotJumpTime>0 ||
          self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.y-foe.y)>8 ||
          foe.animationTime<.83 || foe.animationTime>.90 || gap<75 || gap>135 ||
          previous.includes('UP') || !map?.lines) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
          Math.abs(floor.end[2]-floor.start[2])>25 ||
          ![self.x,foe.x,foe.x+dir*150,foe.x+dir*315].every(x=>
            surfaceBelow(map,x,self.y+420,self.z,25)===floor)) return null;
      crossing={target:foe.id,serial:foe.stateSerial,line:self.lineId,tick,dir};
      return [forward];
    }
    const age=tick-crossing.tick;
    if (crossing.target!==foe.id || crossing.serial!==foe.stateSerial || dir!==crossing.dir ||
        age>37 || foe.lineId!==crossing.line || !previous.includes(forward)) return reset();
    if (age===1 && self.grounded && self.lineId===crossing.line && self.state==='RSI_WALK' &&
        self.facing===dir && !self.canNotJumpTime) return [forward,'UP'];
    if (self.grounded || self.lastTouchLineId!==crossing.line ||
        (self.state!=='RSI_JUMP_UP' && self.state!=='RSI_JUMP_DOWN')) return reset();
    return [forward];
  }
  return {keys,reset};
}

// A short floor segment can be part of a long bend. After Charged
// Bolt, use the connected runway or the lower landing to leave the
// armored opponent's range before returning to ordinary footwork.
export function createBoltExit() {
  let run;
  function reset() { run=null;return null; }
  function keys(self,foe,map,last,elapsed,desired,tick) {
    if (!self.hp || !foe.hp || self.hitStop || self.worldStop || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.skillId!=null || self.canNotJumpTime>0 && self.grounded || !map?.lines ||
        self.manaBreak?.active || self.manaBreak?.pendingDown) return reset();
    if (!run) {
      if (!self.grounded || self.state!=='RSI_WAIT' || desired.length || self.lineId==null ||
          !(elapsed>=0 && elapsed<=32) || self.stateTime>1/60 || !foe.grounded ||
          foe.lineId==null || foe.lineId===self.lineId) return null;
      const sign=Math.sign(self.x-foe.x),gap=Math.hypot(foe.x-self.x,foe.z-self.z);
      const away=sign>0?'RIGHT':'LEFT',h=foe.y-self.y;
      if (!sign || last.includes(away) || last.includes('UP') || gap>305) return null;
      const arc=retreatArc(map,self,sign);
      const bend=foe.superArmor && Math.abs(h)<20 && arc?.reach>=680 &&
        Math.abs(foe.z-self.z)>90 && retreatArc(map,foe,sign)?.lines.has(map.lines.find(l=>l.lineId===self.lineId));
      const down=foe.invincible && foe.state.startsWith('RSI_DAMAGE_DOWN_') &&
        h>=210 && h<=275 && Math.abs(foe.z-self.z)<25 && gap>=130 &&
        arc?.reach>=120 && arc.reach<=280;
      if (!bend && !down) return null;
      if (down) {
        const at=d=>surfaceBelow(map,self.x+sign*d,self.y+20,self.z,25);
        const lower=at(arc.reach+70);
        if (!normalFloor(lower) || lower!==at(arc.reach+570) ||
            Math.abs(lower.start[1]-lower.end[1])>8 ||
            Math.abs(self.y-lower.start[1]-240)>12) return null;
      }
      run={away,sign,start:tick,last:tick-1,target:foe.id,down};
    }
    const {sign,away,down}=run,age=tick-run.start;
    if (foe.id!==run.target || tick!==run.last+1 || age>42 ||
        (self.x-foe.x)*sign<=0 || !down && age>4 ||
        self.grounded && (!['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) || age>3) ||
        !self.grounded && !['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)) return reset();
    run.last=tick;
    if (age===1) return [];
    if (age===3) return self.state==='RSI_DASH' ? [away,'UP'] : reset();
    return [away];
  }
  return {keys,reset};
}

// A low falling knight can trigger Destruction on the first grounded
// follow-up. If two shelves lead away, keep the orbs and take both.
export function createDestructionClimb() {
  let route;
  function reset() {route=null;return null;}
  function keys(self,foe,map,tick,previous,opening) {
    if (!route && !opening) return null;
    // Mortal Blow can freeze the first jump or the takeoff from the
    // shelf. Do not advance the route while movement is suspended.
    if (route?.first && self.worldStop>0 && foe.skillId===mortalBlow &&
        self.sourceStopQueues?.world?.at(-1)?.sourceId===foe.id &&
        (self.state==='RSI_DASH_JUMP' || self.state==='RSI_DASH' && self.lineId===route.step) &&
        tick===route.last+1 && route.target===foe.id &&
        route.paused<60 && !self.hitStop && self.hp>0 && foe.hp>0) {
      route.last=tick;
      route.paused++;
      return self.grounded?[route.dir>0?'RIGHT':'LEFT']:[];
    }
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
        self.manaBreak?.pendingDown || self.knockdown?.activated || foe.worldStop || foe.hitStop ||
        self.state.startsWith('RSI_DAMAGE_') || foe.state.startsWith('RSI_DAMAGE_')) return reset();
    if (!route) {
      if (foe.skillId!=null || !self.grounded || self.lineId==null || self.canNotJumpTime || previous.includes('UP') ||
          (self.state!=='RSI_WALK' && self.state!=='RSI_WAIT') || foe.professionId!=='LK' ||
          foe.wayOfSword?.state!==-2 || foe.hp<=foe.hpMax*RF_FINISHER_HEALTH_RATIO ||
          foe.state!=='RSI_DASH_JUMP' || foe.grounded || foe.lastTouchLineId!==self.lineId ||
          foe.facing!==-self.facing || foe.vx*self.facing> -900 || foe.vy> -700 ||
          Math.abs(self.z-foe.z)>25) return null;
      // Project the approach during the moving ticks of Awakening.
      // Keep high launches, close pickups and rising jumps available.
      const gap=(foe.x-self.x+foe.vx*4/60)*self.facing;
      const height=foe.y-self.y+foe.vy*4/60;
      if (gap<390 || gap>490 || height<160 || height>245) return null;
      const dir=-self.facing;
      const below=(x,y)=>surfaceBelow(map,x,y,self.z,25);
      if (below(self.x+dir*70,self.y+25)?.lineId!==self.lineId) return null;
      const step=below(self.x+dir*380,self.y+370);
      if (!normalFloor(step) || Math.abs(step.end[1]-step.start[1])>8 ||
          step.start[1]-self.y<320 || step.start[1]-self.y>350 ||
          below(self.x+dir*320,self.y+370)!==step) return null;
      const lip=step[dir>0?'end':'start'][0],runway=(lip-self.x)*dir;
      if (runway<620 || runway>730) return null;
      const top=below(lip+dir*65,step.start[1]+280);
      if (!normalFloor(top) || top.start[1]-step.start[1]<220 || top.start[1]-step.start[1]>260 ||
          Math.abs(top.start[1]-top.end[1])>8 || below(lip+dir*20,step.start[1]+280)!==top) return null;
      const far=below(lip+dir*155,step.start[1]+280);
      if (!normalFloor(far) || Math.abs(far.end[1]-far.start[1])>8 ||
          far!==top && far!==joinedFloor(map,top,dir)) return null;
      route={dir,lip,entry:step[dir>0?"start":"end"][0],top:top.lineId,far:far.lineId,height:top.start[1],
        paused:0,step:step.lineId,start:tick,last:tick-1,target:foe.id};
    }
    const {dir,lip}=route,age=tick-route.start-route.paused;
    // Walking straight back down invites another screen stop against
    // the same low fall. Feint on the upper deck, but release the guard
    // on approach, a skill or a change of stance. Cap the entire detour.
    if (route.guard) {
      if (tick!==route.last+1 || age>280 || foe.id!==route.target ||
          foe.wayOfSword?.state!==-2 || foe.skillId!=null || foe.y>route.height-100 ||
          (self.x-foe.x)*dir<420) return reset();
      route.last=tick;
      const inset=(self.x-lip)*dir;
      const out=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
      // As the knight backs off, bait his next jump from the lower lip.
      if (route.lower) {
        if (!self.grounded) return self.y>route.height-270 ? null:reset();
        if (self.lineId===route.top || self.lineId===route.far) return [back];
        if (self.lineId!==route.step) return reset();
        if ((self.x-route.entry)*dir<=18) route.outward=true;
        if (inset> -160) route.outward=false;
        return [route.outward?out:back];
      }
      if (!route.landed && !self.grounded)
        return age<62 && self.state==='RSI_JUMP_DOWN'?null:reset();
      if (self.grounded) {
        if (self.lineId!==route.top && self.lineId!==route.far) return reset();
        route.landed=true;
        // The opponent backed out of range. Show the lower lip again.
        if ((self.x-foe.x)*dir>970) {route.lower=true;route.outward=false;return [back];}
        if (inset<60 && !self.canNotJumpTime && !previous.includes('UP')) return [out,'UP'];
        return [back];
      }
      if (!['RSI_JUMP_UP','RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(self.state)) return reset();
      if (inset>138) route.outward=false;
      if (inset<50) route.outward=true;
      const key=route.outward?out:back;
      return self.vy>0 && self.y-route.height>123 ? [key,'DOWN'] : [key];
    }
    if (tick!==route.last+1 || age>54 || foe.id!==route.target || (foe.x-self.x)*dir>=0) return reset();
    route.last=tick;
    const away=dir>0?'RIGHT':'LEFT';
    if (age===0) return [away];
    if (self.facing!==dir) return reset();
    if (age===1) return [];
    if (self.grounded) {
      if (age===2) return [away];
      if (self.state!=='RSI_DASH' || self.canNotJumpTime || previous.includes('UP')) return reset();
      if (!route.first) {
        route.first=true;
        return [away,'UP'];
      }
      if (route.second || self.lineId!==route.step) return reset();
      // Launch from the shelf, with room to turn above the upper lip.
      if ((lip-self.x)*dir>235) return [away];
      route.second=true;
      return [away,'UP'];
    }
    if (self.state!=='RSI_DASH_JUMP') return reset();
    // At the crest the normal AI can turn back over solid footing.
    if (route.second && (self.x-lip)*dir>=140 && self.vy<=0) {
      route.guard=true;
      route.outward=false;
      return null;
    }
    return [away];
  }
  return {keys,reset};
}

// A jab at the upper lip can send LK back onto the shelf. Use the
// landing recovery to watch him cross it. Once he is descending over
// clear ground, the turn and the jump cut can both fit in one stop.
function createLandingCross() {
  let read;
  function reset() {read=null;return null;}
  function keys(self,foe,map,tick,previous,wantsStop,canReach) {
    if (!read && !wantsStop) return null;
    if (self.state!=='RSI_JUMP_LANDING' || !self.grounded || self.lineId==null ||
        self.awakening?.remaining>0 || !(self.awakening?.orbs>0) || self.skillId!=null ||
        self.worldStop || self.hitStop || self.inputLock || self.buffControls?.inputBlock ||
        foe.professionId!=='LK' || foe.skillId!=null || foe.wayOfSword?.state===-2 ||
        !openScreenTarget(foe) || Math.abs(self.z-foe.z)>20 || !map?.lines) return reset();
    const dir=self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
    if (!read) {
      if (!canReach || foe.state!=='RSI_COMBO_ZZ' || !foe.grounded || foe.facing!==-dir ||
          foe.vx*dir>=0 || gap<25 || gap>105 || rise<230 || rise>250) return null;
      const top=map.lines.find(l=>l.lineId===foe.lineId),base=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(top) || !normalFloor(base) || top[dir>0?'beforeLine':'nextLine']!==-1 ||
          Math.abs(top.start[1]-top.end[1])>6 || Math.abs(base.start[1]-base.end[1])>6) return null;
      const room=(foe.x-top[dir>0?'start':'end'][0])*dir;
      if (room<0 || room>Math.abs(foe.vx)/60 ||
          surfaceBelow(map,self.x-dir*220,self.y+265,self.z,20)!==base) return null;
      read={tick,dir,id:foe.id,line:self.lineId};
    }
    if (read.dir!==dir || read.id!==foe.id || read.line!==self.lineId ||
        tick-read.tick>9 || gap< -65 || gap>110 || rise<100 || foe.vx*dir>0 ||
        !['RSI_COMBO_ZZ','RSI_JUMP_DOWN'].includes(foe.state)) return reset();
    if (foe.state==='RSI_JUMP_DOWN' && gap+foe.vx*dir*5/60<=-35 && rise<=175 && canReach) {
      reset();
      return ordinaryAwakeningKeys(self,previous);
    }
    return [];
  }
  return {keys,reset};
}

// A rising knight beyond the lip falls out of the landing jab. Pin him
// above the lower deck with dash X, then spend only on a confirmed lift.
function ledgeBolt(self,foe,map,previous,bolt,confirmed) {
  if (!bolt || !map?.lines || self.hp<=0 || self.hp>self.hpMax*.12 || !self.grounded ||
      self.lineId==null || self.skillId!=null || self.hitStop || self.inputLock || self.worldStop ||
      self.canNotJumpTime>0 || self.buffControls?.jumpBlock ||
      self.buffControls?.inputBlock || self.buffControls?.attackBlock || self.canNotAttackTime>0 ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || self.knockdown?.activated ||
      !(self.awakening?.remaining>2) || !self.core?.helperLive || self.core.phase!=='idle' ||
      self.core.level<2 || self.core.parrying || foe.professionId!=='LK' ||
      foe.hp<=0 || foe.hp>Math.min(32000,foe.hpMax*.12) || foe.grounded || foe.invincible ||
      foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null || foe.wayOfSword?.state===-2 ||
      foe.knockdown?.activated || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      foe.facing!==self.facing || Math.abs(self.z-foe.z)>20) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,h=foe.y-self.y;
  if (h<90 || h>120 || gap<75 || gap>205) return null;
  const top=map.lines.find(l=>l.lineId===self.lineId);
  const below=surfaceBelow(map,foe.x,foe.y+20,foe.z,25);
  const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
    Math.abs(l.start[2]-l.end[2])<25;
  if (!flat(top) || !flat(below) || below.lineId!==foe.lastTouchLineId ||
      top[dir>0?'nextLine':'beforeLine']!==-1 || Math.abs(self.y-below.start[1]-240)>10) return null;
  const room=(top[dir>0?'end':'start'][0]-self.x)*dir;
  if (gap-room<38 || gap-room>90) return null;
  // Leave enough damage for the final airborne X even on a weak roll.
  if (confirmed && self.state==='RSI_DASH_COMBO_X' && foe.state==='RSI_DAMAGE_BIG_BACK' &&
      room>10 && room<75 && gap<=140 && foe.hp<=25500 && !previous.includes(bolt)) return [bolt];
  const stop=foe.sourceStopQueues?.world?.at(-1);
  if (foe.state!=='RSI_JUMP_UP' || foe.vy<=0 || foe.vy>500 || foe.vx*dir<300 ||
      stop?.sourceId!==self.id || Math.min(foe.worldStop,stop.remaining)<25/60 ||
      gap<145 || gap-room>65 || room<85 || room>135 ||
      foe.worldStop>=35/60 && room>120 || self.buffControls?.dashBlock || previous.includes('X')) return null;
  const forward=dir>0?'RIGHT':'LEFT';
  if (self.state==='RSI_WAIT' && !previous.length) return [forward];
  if (self.state==='RSI_WALK' && previous.includes(forward)) return [];
  if (self.state==='RSI_DASH' && previous.includes(forward)) return ['X'];
  return null;
}


// A low jump slash frozen behind RF can catch him on the way down.
// Turn into the jump, then hold Down during our blade so it contacts on
// descent. Release Down on landing and let the normal jab logic take over.
function createFrozenBackTurn() {
  let turn;
  function reset() {turn=null;return null;}
  function keys(self,foe,map,tick,previous,events,opening) {
    if (!turn && !opening) return null;
    if (!map?.lines || !(self.awakening?.remaining>0) || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.worldStop || self.inputLock || self.hitStop ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        foe.professionId!=='LK' || foe.wayOfSword?.state===-2 || foe.skillId!=null ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.knockdown?.activated || Math.abs(self.z-foe.z)>20) return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const frozen=stop?.sourceId===self.id && stop.remaining>0 && foe.worldStop>0 &&
      !foe.grounded && foe.state==='RSI_JUMP_COMBO_Z';
    if (!turn) {
      if (!frozen || Math.min(stop.remaining,foe.worldStop)<32/60 || !self.grounded ||
          self.state!=='RSI_WAIT' || self.lineId==null || self.lineId!==foe.lastTouchLineId ||
          self.buffControls?.jumpBlock || self.canNotJumpTime>0 || self.canNotAttackTime>0 ||
          previous.includes('UP') || previous.includes('Z')) return null;
      const dir=-self.facing,gap=(foe.x-self.x)*dir,rise=foe.y-self.y;
      if (foe.facing!==-dir || foe.vx*dir>=0 || foe.vy<0 || foe.vy>450 ||
          gap<55 || gap>90 || rise<45 || rise>95) return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
          Math.abs(floor.start[2]-floor.end[2])>20 ||
          ![self.x-dir*20,self.x,foe.x,foe.x+dir*40].every(x=>
            surfaceBelow(map,x,self.y+220,self.z,20)===floor)) return null;
      // Contact separates the two fighters by about 70 units. Leave
      // the same rear clearance that the next standing jab requires.
      const rear=dir>0?floor.start[0]:floor.end[0];
      const room=(foe.x-rear)*dir-70;
      if (room<=31 && highDropBeyondEdge(map,floor,-dir)) return null;
      turn={tick,dir,deck:self.lineId,target:foe.id,blade:foe.stateSerial};
    }
    const {dir,deck,target,blade}=turn,age=tick-turn.tick;
    const forward=dir>0?'RIGHT':'LEFT',gap=(foe.x-self.x)*dir;
    if (target!==foe.id || age>34 || gap<35 || gap>115 || age>0 && self.facing!==dir ||
        (self.lineId??self.lastTouchLineId)!==deck ||
        (foe.lineId??foe.lastTouchLineId)!==deck) return reset();
    if (turn.swing!=null && turn.hit==null && self.state==='RSI_JUMP_COMBO_Z' &&
        self.stateSerial===turn.swing && events.some(e=>e.type==='hit' && e.actorId===self.id &&
          e.targetId===foe.id && e.origin?.kind==='character' && e.origin.state==='RSI_JUMP_COMBO_Z' &&
          e.amount>0 && !e.guarded && !e.countered)) turn.hit=foe.stateSerial;
    if (turn.hit==null) {
      if (!frozen || foe.stateSerial!==blade) return reset();
    } else if (foe.stateSerial!==turn.hit || !/^RSI_DAMAGE_SMALL_/.test(foe.state)) return reset();
    if (age===0) return [forward,'UP'];
    if (age===1 && self.grounded && self.state==='RSI_WALK' &&
        previous.includes(forward) && previous.includes('UP')) return [forward,'UP'];
    if (age===2 && self.state==='RSI_JUMP_UP' && !self.grounded && self.vy>0 &&
        !previous.includes('Z')) return ['Z'];
    if (age===3 && self.state==='RSI_JUMP_COMBO_Z' && previous.includes('Z')) turn.swing=self.stateSerial;
    if (turn.swing!=null && self.state==='RSI_JUMP_COMBO_Z' && self.stateSerial===turn.swing &&
        !self.grounded) return ['DOWN'];
    reset();
    return null;
  }
  return {keys,reset};
}


// GM can arm Strong Iron Body during the hit stop on the third cut.
// Turning now cancels the buffered finisher before it hits the guard.
function createArmoredJabExit() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,tick,wanted) {
    if (!map?.lines || self.hp<=0 || foe.hp<=0 ||
        self.worldStop || self.hitStop || self.inputLock || self.skillId!=null ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown || !hasEndurance(foe) ||
        self.state.startsWith('RSI_DAMAGE_') || foe.manaBreak?.active || foe.invincible ||
        wanted.some(k=>!['LEFT','RIGHT','UP','DOWN','Z','X'].includes(k)))return reset();
    const away=Math.sign(self.x-foe.x),key=away>0?'RIGHT':'LEFT';
    if (!run) {
      if (!self.grounded || !away || self.state!=='RSI_COMBO_ZZX' || self.facing!==-away ||
          self.lineId==null || self.lineId!==foe.lineId || !foe.grounded || foe.hitStop ||
          foe.state!=='RSI_DAMAGE_BIG_FRONT' || Math.abs(self.x-foe.x)>180 ||
          Math.abs(self.y-foe.y)>20 || Math.abs(self.z-foe.z)>30)return null;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || (floor[away>0?'end':'start'][0]-self.x)*away<950 ||
          Math.abs(floor.start[1]-floor.end[1])>6 || Math.abs(floor.start[2]-floor.end[2])>20)return null;
      run={start:tick,last:tick,away,target:foe.id,floor:self.lineId};
      return [key];
    }
    const age=tick-run.start;
    if (age>105 || run.last+1!==tick || run.target!==foe.id || run.away!==away ||
        (self.grounded && self.lineId!==run.floor))return reset();
    run.last=tick;
    // Let the normal brake finish. The last step out of hitstun can
    // drop GM off the edge, or leave her able to chase on this deck.
    if (Math.abs(self.x-foe.x)>1080 || run.brake!=null) {
      if (run.brake==null)run.brake=tick;
      const floor=map.lines.find(l=>l.lineId===run.floor);
      if (!floor || foe.y<floor.start[1]-20 || foe.vx*away < -100 ||
          Math.abs(self.x-foe.x)>1580 || wanted.includes('X') || wanted.includes('Z'))return reset();
      if (run.second==null) {
        if (tick-run.brake>12 || !foe.grounded || foe.lineId!==run.floor)return reset();
        if (foe.state==='RSI_DAMAGE_BIG_FRONT' || !self.grounded || self.state!=='RSI_WAIT')return null;
        if (foe.facing!==away || self.canNotJumpTime>0 ||
            (floor[away>0?'end':'start'][0]-self.x)*away<860 ||
            !wanted.includes(away>0?'LEFT':'RIGHT'))return reset();
        run.second=tick;
        return [key];
      }
      // A pursuit jump can cross another shelf in midair. Keep going
      // until landing, unless GM drops below the original runway.
      const step=tick-run.second;
      if (step===1)return [];
      if (step===2)return [key];
      if (step===3 && self.state==='RSI_DASH' && self.canNotJumpTime<=0)return [key,'UP'];
    }
    if (age>3) {
      if (!['RSI_DASH_JUMP','RSI_DASH','RSI_DASH_JUMP_LANDING'].includes(self.state))return reset();
      const floor=map.lines.find(l=>l.lineId===run.floor);
      if (!floor || (floor[away>0?'end':'start'][0]-self.x)*away<245)return reset();
      return [key];
    }
    if (age===1)return [];
    if (age===3 && self.state==='RSI_DASH' && self.canNotJumpTime<=0)return [key,'UP'];
    return [key];
  }
  return {keys,reset};
}

// A descending target can be just below a shelf over a sloped seam.
// Brake on takeoff, wait for the feet to come level, then swing X.
// Pressing X together with the initial brake grounds GM before the jab.
function createFrozenRampSpike() {
  let route;
  const reset=()=>{route=null;return null;};
  function keys(self,foe,map,tick,previous,events,opening) {
    if (!route && (!opening || self.state!=='RSI_JUMP_UP')) return null;
    if (!map?.lines || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        self.worldStop || self.hitStop || self.inputLock || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || foe.professionId!=='GM' || foe.skillId!=null ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || hasEndurance(foe) ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.knockdown?.activated)
      return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const dir=self.facing,dx=(foe.x-self.x)*dir,rise=foe.y-self.y;
    const gap=Math.hypot(dx,foe.z-self.z);
    if (!route) {
      if (!(self.awakening?.remaining>0) || self.grounded || self.lastTouchLineId==null ||
          foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.lastTouchLineId==null ||
          foe.vy>=0 || foe.vy< -800 || self.vy<1550 || self.vy>1850 ||
          stop?.sourceId!==self.id || Math.min(foe.worldStop,stop.remaining)<25/60 ||
          dx<30 || gap<70 || gap>120 || rise<120 || rise>165 ||
          !previous.includes('UP') || previous.includes('X'))return null;
      const flat=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      if (!normalFloor(flat) || Math.abs(flat.start[1]-flat.end[1])>5)return null;
      const slope=joinedFloor(map,flat,dir),edge=dir>0?'end':'start';
      if (!normalFloor(slope) || slope.lineId!==foe.lastTouchLineId ||
          slope[edge][1]>flat.start[1]-60 || Math.abs(foe.x-flat[edge][0])>40 ||
          surfaceBelow(map,foe.x,foe.y,foe.z,25)!==slope) return null;
      route={dir,target:foe.id,rx:foe.stateSerial,ground:flat.lineId,slope:slope.lineId,start:tick};
      return ['DOWN'];
    }
    const p=route;
    if (tick-p.start>42 || p.target!==foe.id || dir!==p.dir || gap>215 || dx<0) return reset();
    if (!p.hit && p.swing && events.some(e=>e.type==='hit' && e.actorId===self.id &&
        e.targetId===foe.id && e.amount>0 && !e.guarded && !e.countered &&
        e.origin?.state==='RSI_JUMP_COMBO_X'))p.hit=true;
    if (!p.hit && (foe.stateSerial!==p.rx || !foe.worldStop || stop?.sourceId!==self.id))return reset();
    if (p.hit && foe.state!=='RSI_DAMAGE_AIR_DOWN')return reset();
    if (self.grounded) {
      const jab=p.hit && self.state==='RSI_JUMP_LANDING' && !self.canNotAttackTime &&
        !previous.includes('Z') && (self.lineId===p.ground || self.lineId===p.slope);
      reset();
      return jab?['Z']:null;
    }
    if (p.swing)return self.state==='RSI_JUMP_COMBO_X'?['DOWN']:reset();
    if (self.state!=='RSI_JUMP_UP' || self.vy<250 || foe.worldStop<12/60) return reset();
    if (rise>0)return ['DOWN'];
    if (rise< -30 || self.canNotAttackTime || previous.includes('X'))return reset();
    p.swing=true;
    return ['DOWN','X'];
  }
  return {keys,reset};
}

// On a lane that recedes into the stage, a high target behind Raven
// can still be within one turning spike. Turn during the ascent so
// that the blade crosses the target before reaching the upper shelf.
function createFrozenRearSpike() {
  let chase;
  function reset() {chase=null;return null;}
  function keys(self,foe,map,tick,previous,events,opening,wanted) {
    if (!chase && (!opening || self.state!=='RSI_JUMP_UP')) return null;
    if (chase && map?.lines && chase.target===foe.id && (chase.exit || hasEndurance(foe))) {
      // Endurance can be armed during hit stun. A buffered jab would
      // set off the counter before a retreat becomes possible.
      if (!hasEndurance(foe) || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
          self.worldStop || self.hitStop || self.inputLock || self.buffControls?.inputBlock ||
          self.state.startsWith('RSI_DAMAGE_') || tick-chase.tick>480 ||
          (foe.x-self.x)*chase.dir<=0)
        return reset();
      chase.exit=true;
      // Once the gap is safe, feint back into range without committing
      // an attack into a live shield. Keep the turn inside the lane.
      const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
      if (gap>1180) chase.returning=true;
      if (gap<920) chase.returning=false;
      const side=chase.returning?chase.dir:-chase.dir;
      const away=side>0?'RIGHT':'LEFT';
      if (self.state==='RSI_JUMP_COMBO_X' && self.stateSerial===chase.swing) return ['DOWN'];
      if (!self.grounded) return ['RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state)?[away]:reset();
      if (self.buffControls?.jumpBlock) return reset();
      const [x,,z]=lineMotionBasis(self,map).direction;
      const landing=surfaceBelow(map,self.x+side*x*295,self.y+340,self.z+side*z*295,50);
      if ((!normalFloor(landing) || landing.start[1]<self.y-420) &&
          !(retreatArc(map,self,side)?.reach>=390)) {
        if (!chase.returning && !(gap>850)) return reset();
        return ['UP'];
      }
      return self.canNotJumpTime>0?[away]:[away,'UP'];
    }
    if (chase?.jab!=null) {
      if (tick-chase.jab>33 || !self.grounded || self.lineId!==chase.deck ||
          self.facing!==chase.dir || chase.target!==foe.id || self.skillId!=null ||
          self.worldStop || self.inputLock || self.hitStop || self.buffControls?.inputBlock ||
          self.buffControls?.attackBlock || foe.skillId!=null || foe.superArmor ||
          foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
          !['RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(self.state) ||
          !/^RSI_DAMAGE_(AIR_DOWN|SMALL_)/.test(foe.state)) return reset();
      const next=self.state==='RSI_COMBO_Z'?'Z':'X';
      if (chase.pause) {
        const p=chase.pause;
        if (p.swing!==self.stateSerial || p.reaction!==foe.stateSerial) return reset();
        if (tick-p.tick<2) return [];
        chase.pause=null;
        if (next==='X') reset();
        return [next];
      }
      if (wanted.length===1 && wanted[0]===next && canBreakWithIronBody(foe) &&
          events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.skillId==null)) {
        chase.pause={tick,swing:self.stateSerial,reaction:foe.stateSerial};
        return [];
      }
      return null;
    }
    if (!map?.lines || !(self.awakening?.remaining>0) || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || self.worldStop || self.inputLock || self.hitStop ||
        self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
        foe.professionId!=='GM' || foe.skillId!=null || foe.grounded ||
        foe.invincible || foe.forceInvincible>0 || foe.superArmor || hasEndurance(foe) ||
        foe.manaBreak?.pendingDown || foe.manaBreak?.active || foe.knockdown?.activated)
      return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const suspended=foe.worldStop>0 && stop?.sourceId===self.id && stop.remaining>0 &&
      foe.state==='RSI_JUMP_UP';
    const dir=chase?.dir??-self.facing,dx=(foe.x-self.x)*dir,dz=foe.z-self.z;
    const gap=Math.hypot(dx,dz),rise=foe.y-self.y;
    if (!chase) {
      if (!suspended || Math.min(stop.remaining,foe.worldStop)<15/60 || self.grounded ||
          self.canNotAttackTime>0 || previous.includes('X') || previous.includes('DOWN') ||
          self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId ||
          self.vx*dir> -420 || self.vy<800 || self.vy>1100 || foe.facing!==dir ||
          foe.vx*dir<=0 || foe.vy<=0 || foe.vy>500 || dx<=0 ||
          gap<105 || gap>150 || rise<65 || rise>112) return null;
      const floor=surfaceBelow(map,self.x,self.y,self.z,20);
      if (!normalFloor(floor) || floor.lineId!==self.lastTouchLineId ||
          surfaceBelow(map,foe.x,foe.y,foe.z,20)!==floor ||
          Math.abs(floor.end[1]-floor.start[1])>8) return null;
      const far=dir>0?floor.end:floor.start,near=dir>0?floor.start:floor.end;
      const length=Math.hypot(far[0]-near[0],far[2]-near[2]);
      const depth=(far[2]-near[2])/length;
      if (Math.abs(depth)<.45 || Math.abs(depth)>.82 ||
          Math.abs(dz-depth*gap)>15 || foe.y-far[1]<300 || foe.y-far[1]>390 ||
          Math.hypot(far[0]-foe.x,far[2]-foe.z)<340) return null;
      chase={tick,dir,deck:floor.lineId,target:foe.id,jump:foe.stateSerial};
      return [dir>0?'RIGHT':'LEFT','DOWN','X'];
    }
    const age=tick-chase.tick;
    if (age>32 || self.facing!==dir || chase.target!==foe.id || dx<=0 ||
        self.lastTouchLineId!==chase.deck || foe.lastTouchLineId!==chase.deck) return reset();
    if (age===1 && self.state==='RSI_JUMP_COMBO_X' && previous.includes('X'))
      chase.swing=self.stateSerial;
    if (chase.swing==null) return reset();
    if (chase.hit==null && self.stateSerial===chase.swing &&
        events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.kind==='character' &&
          e.origin.state==='RSI_JUMP_COMBO_X')) chase.hit=foe.stateSerial;
    if (chase.hit==null ? !suspended || chase.jump!==foe.stateSerial :
        foe.state!=='RSI_DAMAGE_AIR_DOWN' || chase.hit!==foe.stateSerial) return reset();
    if (!self.grounded && self.state==='RSI_JUMP_COMBO_X' && chase.swing===self.stateSerial)
      return ['DOWN'];
    const jab=chase.hit!=null && self.grounded && self.lineId===chase.deck &&
      self.state==='RSI_JUMP_LANDING' && !self.canNotAttackTime && !previous.includes('Z') &&
      rise>140 && rise<275 && gap>=115 && gap<=195 && foe.vy<0;
    if (!jab) return reset();
    chase.jab=tick;
    return ['Z'];
  }
  return {keys,reset};
}


/** One controller per duel. All times are fight ticks at the existing 60 Hz input rate. */
export function createRfSparringAI({skillAvailability, seed, combatProfile, adjustIntent}) {
  const shelfLift = createRfShelfLift();
  const airMeet = createAirMeet();
  const armoredDash = createRfArmoredDash();
  const openingPulse = createOpeningBreakPulse();
  const impactHold = createRfImpactHold();
  const breakRetap = createBreakRetap();
  const wakeupMobility = createWakeupMobility();
  const frozenCrestFall=createFrozenCrestFall();
  const ravenLandingJab=createRavenLandingJab(foe=>actionTimeLeft(foe,combatProfile));
  const armoredJabExit=createArmoredJabExit();
  const frozenRampSpike=createFrozenRampSpike();
  const shelfTurnSlash=createShelfTurnSlash();
  const frozenRearSpike=createFrozenRearSpike();
  const lowerSpringSprint=createUnderpassExit();
  const reboundPickup=createRavenSpringPickup();
  const doubleAwakeningExit=createRfDoubleAwakeningExit();
  const swordApproach=createSwordApproach();
  const destructionCross=createDestructionCross();
  const slopeTurn=createRfSlopeTurn();
  const enduranceDropRun=createRfEnduranceDrop();
  const standupPass=createRfStandupPass();
  const ledgeJump=createArmoredLedgeJump();
  const rearLedgeCatch=createRearLedgeCatch();
  const spikeLandingJab=createSpikeLandingJab();
  const rearShelf=createFrozenRavenShelf();
  const frozenKnightDrop=createFrozenKnightDrop();
  const wakeCross=createRfWakeCross();
  const closeSlash=createStoppedSlash();
  const frozenBackTurn=createFrozenBackTurn();
  const frozenRun=createFrozenRun();
  const stepCatch=createRisingStepCatch();
  const highKnightCut=createHighKnightCut();
  const knightShelfExit=createKnightShelfExit();
  const stepReturn=createShadowStepReturn();
  let rampCatch,orbCross;
  const lipRun=createKnightLipRun();
  let risingVault;
  const risingShelf=createRisingShelfCatch(combatProfile);
  const highIntercept=createHighIntercept();
  const stepIntercept=createStepIntercept();
  const insetAwakening=createInsetAwakening();
  const fallingExit=createFallingKnightExit();
  const airRun=createFrozenAirRun();
  const burstRetreat=createRavenBurstRetreat();
  const burstLanding=createRavenBurstLanding();
  const springCounter=createRavenSpringCounter();
  const frozenRamp=createRampCatch();
  const standoffStep=createRfStandoffStep();
  const guardBait=createGuardBait();
  const ledgeStop=createLedgeStop();
  const fallingSlash=createFallingSlash();
  const floorEscape=createRfFloorEscape(combatProfile);
  const shelfClimb=createRfShelfClimb(combatProfile);
  const lowChase=createRfLowChase();
  const raisedTurn=createRfRaisedTurn();
  const gmFreeze=createRfGmFreeze();
  const lipRise=createRfLipRise();
  const frozenRise=createRfFrozenRise();
  const lowerWallCatch=createLowerWallCatch();
  const upperReturn=createUpperReturn();
  const raisedLanding=createRaisedLanding();
  const shelfCarry=createRavenShelfCarry();
  const frozenLanding=createFrozenLanding();
  const stopLanding=createRavenStopLanding();
  const tierIntercept=createTierIntercept();
  const rampEscape=createRampEscape();
  const crossingJump=createCrossingJump();
  const lowRisingCatch=createLowRisingCatch();
  const inclineFeint = createRfInclineFeint();
  const rollingExit = createRfRollingExit();
  const chargeExit = createRfChargeExit();
  const destructionClimb=createDestructionClimb();
  const spearClimb = createRfSpearClimb();
  const chargeClimb = createRfChargeClimb();
  const shelfTurns = createRfShelfTurns();
  const shelfPass = createRfShelfPass();
  const armorSpacing = createArmorSpacing();
  const overhangExit = createRfOverhangExit();
  const paidRollRun = createPaidRollRun();
  const shelfCrossing = createRfShelfCrossing();
  const runwayFeint = createRfRunwayFeint();
  const standupJump = createStandupJump();
  const combo = createRfSparringCombo(combatProfile);
  const navigation = createRfSparringNavigation(seed);
  const slopeRetreat = createSlopeArmorRetreat();
  const linkedExit = createRfLinkedExit();
  const armorAscent = createRfArmorAscent();
  const rampBait = createRampBait();
  const standupSpacing = createRfStandupSpacing();
  const riseRefuge = createRfRiseRefuge();
  const wallEvasion = createRfWallEvasion();
  const rageExit = createRfRageExit();
  const rageClimb = createRageClimb();
  const airChaseTurn = createAirChaseTurn();
  const wakeShelfJump = createWakeShelfJump();
  const breakClimb = createRfBreakClimb();
  const ironSpacing = createRfIronSpacing();
  const disengage = createSparringDisengage(skillAvailability);
  const breakTracker = createSparringBreakAdvantage();
  const pitRunway = createPitRunway();
  const pitFootwork = createSparringPitFootwork();
  const armorRun = createSparringArmorRun();
  const rearEscape = createRfRearEscape();
  const wakeupClimb = createRfWakeupClimb();
  const springRetreat = createSpringRetreat();
  const crestExit = createRfCrestExit();
  const deckFeint = createRfDeckFeint();
  const shortClimb = createRfShortClimb();
  const armoredReturn = createRfArmoredReturn();
  const coreExit = createCoreExit();
  const paidIntercept = createRfPaidIntercept();
  const turnPickup = createRfTurnPickup();
  let paidWindow,priorJump;
  const boltLanding=createBoltLanding();
  const boltExit=createBoltExit();
  let ledgeLift,ledgeFinish;
  let sawPaidBreak=false,lastBolt=-Infinity;
  const guardReply = createRfGuardReply();
  const slopeRelease = createSlopeRelease();
  const blockedDash = createBlockedDashExit();
  const switchback = createSwitchbackExit();
  const knockdownPressure = createSparringKnockdownPressure();
  const wakeupFootwork = createSparringWakeupFootwork(combatProfile);
  const crestEscape = createRfCrestEscape();
  const crestRetreat = createRfCrestRetreat();
  const wakeupFeint = createRfWakeupFeint(combatProfile);
  const rampRebound = createRfRampRebound();
  const stackedReturn = createRfStackedReturn(combatProfile);
  const paidKnightHop = createPaidKnightHop(combatProfile);
  const airBreakClimb = createAirBreakClimb();
  const recoveryExit = createRfRecoveryExit();
  const cornerExit = createRfCornerExit();
  const lowerDeck = createLowerDeckFootwork();
  const paidRushEscape = createSparringPaidRushEscape({allowFollowup:true});
  const upperWakeup = createRfUpperWakeup();
  const lowerWakeEscape = createRavenLowerWakeEscape();
  let spearLanding, breakAwakeningUsed, awaitingAwakeningCatch, risingJumpBrakeUntil;
  let burstReturn,burstJab,burstSlideAt,burstPerch;
  let previous, tick, approachDirection, approachTicks, lastIncoming, lastOutgoing;
  let jabExit, assaultLaunch, canChainAssault, assaultPickup, shadowStagger;
  let breakHeld, evadeUntil, evadeDirection, nextEvade, threatSince, threatSerial;
  const enduranceDrop=createEnduranceDrop();
  const launchRetreat=createLaunchRetreat();
  let enduranceExit=null,guardJab=null;
  const guardedPass=createGuardedPassExit();
  const pickupExit=createEndurancePickupExit();
  const shelfRun=createEnduranceShelfRun();
  const airTurn=createEnduranceAirTurn();
  const crashDrop=createCrashDrop(strongIronBody);
  let lastCrash, crashBlade, landingRead;
  let crashRead, nextCatch, nextDamage, pressureHits, incomingPressure, lastDrillHit, ironBodyReadyAt;
  let pendingBladeX;
  let staggeredBlade, overlap;
  let airBladeHits, lastAirBlade, airBladeFloor, dashBladePickup, fallingDashPickup, previousGapX, previousGapZ;
  let stoppedSlash, upperBladePickup, escapeShelter, fastFallBlade, edgeAirDrop, lowerBladePickup, diveRetreat, paidKnockdown, lastDropFloor;
  let lastOpponentX, pace, lastAttack, repeatedAttack, punishUntil, nextShadow, lastAwakeningGauge;
  let upperLipCast, upperStandupHold, sharedLandingFloor, crossover, dashClashHop, mirrorClashRead, mirrorDashXHop, mirrorRebound, shelfRiseEscape;
  const upperDash=createUpperDashPickup();
  const frozenSpike=createFrozenSpike();
  const mortalCrossing=createMortalBlowCrossing();
  const landingCross=createLandingCross();
  let descendingGrandMasterFloor, frozenDrop, rim, walkIntercept;

  function reset() {
    breakAwakeningUsed = false;
    awaitingAwakeningCatch = false;
    mortalCrossing.reset();
    fallingExit.reset();
    frozenCrestFall.reset();
    ravenLandingJab.reset();
    armoredJabExit.reset();
    frozenRampSpike.reset();
    shelfTurnSlash.reset();
    frozenRearSpike.reset();
    lowerSpringSprint.reset();
    reboundPickup.reset();
    doubleAwakeningExit.reset();
    swordApproach.reset();
    destructionCross.reset();
    slopeTurn.reset();
    enduranceDropRun.reset();
    standupPass.reset();
    ledgeJump.reset();
    rearLedgeCatch.reset();
    spikeLandingJab.reset();
    rearShelf.reset();
    frozenKnightDrop.reset();
    wakeCross.reset();
    closeSlash.reset();
    frozenBackTurn.reset();
    frozenRun.reset();
    stepCatch.reset();
    highKnightCut.reset();
    stepReturn.reset();
    knightShelfExit.reset();
    rampCatch=null;
    orbCross=null;
    lipRun.reset();
    risingVault=null;
    risingShelf.reset();
    highIntercept.reset();
    stepIntercept.reset();
    insetAwakening.reset();
    airRun.reset();
    burstRetreat.reset();
    burstLanding.reset();
    springCounter.reset();
    frozenRamp.reset();
    standoffStep.reset();
    guardBait.reset();
    ledgeStop.reset();
    fallingSlash.reset();
    floorEscape.reset();
    shelfClimb.reset();
    lowChase.reset();
    raisedTurn.reset();
    gmFreeze.reset();
    lipRise.reset();
    frozenRise.reset();
    lowerWallCatch.reset();
    upperReturn.reset();
    raisedLanding.reset();
    shelfCarry.reset();
    frozenLanding.reset();
    stopLanding.reset();
    lowRisingCatch.reset();
    risingJumpBrakeUntil = -Infinity;
    upperLipCast = null;
    upperStandupHold = null;
    walkIntercept = null;
    landingCross.reset();
    sharedLandingFloor = crossover = dashClashHop = mirrorClashRead = mirrorDashXHop = mirrorRebound = shelfRiseEscape = null;
    descendingGrandMasterFloor = null;
    spearLanding=null;
    upperDash.reset();
    frozenSpike.reset();
    rim = frozenDrop = null;
    previous = [];
    tick = approachTicks = 0;
    approachDirection = null;
    shelfLift.reset();
    airMeet.reset();
    pendingBladeX = null;
    burstReturn=null;
    burstJab=null;
    burstSlideAt=null;
    burstPerch=null;
    lastIncoming = lastOutgoing = lastDrillHit = lastCrash = -Infinity;
    crashBlade = null;
    airTurn.reset();
    crashDrop.reset();
    landingRead=null;
    jabExit = null;
    assaultLaunch = null;
    shadowStagger = null;
    canChainAssault = false;
    assaultPickup = null;
    breakHeld = false;
    evadeUntil = nextEvade = nextCatch = 0;
    crashRead=null;
    evadeDirection = null;
    threatSerial = null;
    threatSince = 0;
    nextDamage = pressureHits = 0;
    enduranceDrop.reset();
    launchRetreat.reset();
    enduranceExit=guardJab=null;
    guardedPass.reset();
    pickupExit.reset();
    shelfRun.reset();
    ironBodyReadyAt = 0;
    incomingPressure = 0;
    airBladeHits = 0;
    airBladeFloor = null;
    upperBladePickup = null;
    escapeShelter = null;
    fastFallBlade = stoppedSlash = null;
    lastDropFloor = null;
    edgeAirDrop = null;
    lowerBladePickup = null;
    diveRetreat = null;
    paidKnockdown = false;
    dashBladePickup = null;
    fallingDashPickup = null;
    lastAirBlade = -Infinity;
    overlap=null;
    staggeredBlade = null;
    previousGapX = previousGapZ = null;
    lastOpponentX = lastAttack = null;
    lastAwakeningGauge = null;
    pace = repeatedAttack = punishUntil = nextShadow = 0;
    armoredDash.reset();
    combo.reset();
    navigation.reset();
    slopeRetreat.reset();
    linkedExit.reset();
    armorAscent.reset();
    rampBait.reset();
    standupSpacing.reset();
    riseRefuge.reset();
    wallEvasion.reset();
    rageExit.reset();
    rageClimb.reset();
    airChaseTurn.reset();
    wakeShelfJump.reset();
    breakClimb.reset();
    ironSpacing.reset();
    disengage.reset();
    breakTracker.reset();
    pitRunway.reset();
    pitFootwork.reset();
    armorRun.reset();
    rearEscape.reset();
    wakeupClimb.reset();
    springRetreat.reset();
    crestExit.reset();
    deckFeint.reset();
    shortClimb.reset();
    armoredReturn.reset();
    coreExit.reset();
    paidIntercept.reset();
    turnPickup.reset();
    paidWindow=null;
    priorJump=null;
    sawPaidBreak=false;
    boltLanding.reset();
    boltExit.reset();
    ledgeLift=ledgeFinish=null;
    lastBolt=-Infinity;
    guardReply.reset();
    slopeRelease.reset();
    blockedDash.reset();
    switchback.reset();
    openingPulse.reset();
    impactHold.reset();
    breakRetap.reset();
    wakeupMobility.reset();
    inclineFeint.reset();
    rollingExit.reset();
    chargeExit.reset();
    shelfTurns.reset();
    tierIntercept.reset();
    rampEscape.reset();
    crossingJump.reset();
    destructionClimb.reset();
    spearClimb.reset();
    chargeClimb.reset();
    shelfPass.reset();
    armorSpacing.reset();
    overhangExit.reset();
    paidRollRun.reset();
    shelfCrossing.reset();
    runwayFeint.reset();
    standupJump.reset();
    knockdownPressure.reset();
    wakeupFootwork.reset();
    crestEscape.reset();
    crestRetreat.reset();
    wakeupFeint.reset();
    rampRebound.reset();
    stackedReturn.reset();
    paidKnightHop.reset();
    airBreakClimb.reset();
    recoveryExit.reset();
    cornerExit.reset();
    lowerDeck.reset();
    paidRushEscape.reset();
    upperWakeup.reset();
    lowerWakeEscape.reset();
  }
  reset();

  let allowOpening=false;
  function finishPacket(keys) {
    const held = [...new Set(keys)].filter(key=>key!=='AWAKEN' || allowOpening);
    const pressed = held.filter(key => !previous.includes(key));
    const released = previous.filter(key => !held.includes(key));
    previous = held;
    return {held, pressed, released};
  }

  function turnFromFundedDive(self,opponent,map,direction,distance,height,dz) {
    if (self.grounded || !freeJumpStates.has(self.state) || self.hitStop > 0 || self.worldStop > 0 ||
        self.inputLock > 0 || self.buffControls?.inputBlock) {
      diveRetreat = null;
      return null;
    }
    if (diveRetreat && tick <= diveRetreat.until && self.lastTouchLineId === diveRetreat.floor)
      return [diveRetreat.away];
    diveRetreat = null;
    if (opponent.professionId !== 'GM' || !opponent.grounded || opponent.state !== 'RSI_DASH' ||
        opponent.animationTime > 1/60 || opponent.facing !== -direction || opponent.vx*direction > -680 ||
        !canFundCriticalDive(opponent) ||
        self.state !== 'RSI_DASH_JUMP' || self.facing !== direction || self.vx*direction < 1100 || self.vy < 2180 ||
        !(self.forceInvincible > 0 && self.forceInvincible <= .065) || self.lastTouchLineId == null ||
        self.lastTouchLineId !== opponent.lineId || distance < 580 || distance > 700 ||
        height < -110 || height > -20 || Math.abs(dz) > 35) return null;
    const floor = map?.lines?.find(line=>line.lineId === self.lastTouchLineId);
    if (!normalFloor(floor) || floor.end[0] <= floor.start[0] || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
        Math.abs(floor.end[2]-floor.start[2]) > 25) return null;
    const rearEdge = (direction > 0 ? floor.start : floor.end)[0];
    if ((self.x-rearEdge)*direction < 330) return null;
    // Reversing the rise preserves the break reserve before a late fast fall
    // would put RF on the ground within Critical Dive's screen stop.
    diveRetreat = {away:direction > 0 ? 'LEFT' : 'RIGHT',floor:floor.lineId,until:tick+5};
    return [diveRetreat.away];
  }

  function shelfRiseEscapeKeys(self,opponent,map,keys) {
    if (self.grounded || !freeJumpStates.has(self.state) || self.hitStop > 0 || self.worldStop > 0 ||
        self.inputLock > 0 || self.buffControls?.inputBlock) {
      shelfRiseEscape = null;
      return null;
    }
    if (shelfRiseEscape) {
      const {direction,edge,until} = shelfRiseEscape;
      const forward = direction > 0 ? 'RIGHT' : 'LEFT';
      // Leave room for the dash's remaining drift before turning back onto the deck.
      if (tick <= until && self.vy > 0 && (edge-self.x)*direction >= 48) return [forward];
      shelfRiseEscape = null;
      return [direction > 0 ? 'LEFT' : 'RIGHT'];
    }
    const height = opponent.y-self.y;
    if (keys.length !== 1 || keys[0] !== 'Z' || self.state !== 'RSI_JUMP_UP' ||
        opponent.professionId !== 'GM' || opponent.grounded || opponent.state !== 'RSI_DASH_JUMP' ||
        opponent.facing !== self.facing || opponent.vx*self.facing < 1100 || self.vx*self.facing < 340 ||
        self.vy < 1250 || opponent.vy > -200 || opponent.vy < -850 || height < 240 || height > 320 ||
        Math.abs(opponent.x-self.x) > 30 || Math.abs(opponent.z-self.z) > 35 ||
        opponent.lineId == null || opponent.lastTouchLineId == null || opponent.lineId === opponent.lastTouchLineId) return null;
    const direction = -self.facing;
    const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
    const landing = map?.lines?.find(line=>line.lineId===opponent.lastTouchLineId);
    const onLevelLane = line => normalFloor(line) && line.end[0] > line.start[0] &&
      Math.abs(line.end[1]-line.start[1]) < 8 && Math.abs(line.end[2]-line.start[2]) < 25 &&
      Math.abs(self.z-line.start[2]) < 35 && self.x >= line.start[0] && self.x <= line.end[0];
    if (!onLevelLane(upper) || !onLevelLane(landing)) return null;
    const edge = (direction > 0 ? landing.end : landing.start)[0];
    const shelfEdge = (direction > 0 ? upper.end : upper.start)[0];
    const riseToDeck = landing.start[1]-self.y;
    const shelfHeight = upper.start[1]-landing.start[1];
    if ((shelfEdge-self.x)*direction > 115 || (edge-self.x)*direction < 190 ||
        shelfHeight < 175 || shelfHeight > 310 || riseToDeck < 50 || riseToDeck > self.vy**2/17600-4 ||
        bungeeBeyondEdge(map,landing,direction)) return null;
    // The descending dash is almost directly overhead. Turn out of its current path
    // while the rise can still reach a supported deck instead of committing the air slash.
    shelfRiseEscape = {direction,edge,until:tick+8};
    return [direction > 0 ? 'RIGHT' : 'LEFT'];
  }

  // At a shallow lip, body separation can keep RF just outside the
  // platform. A running slash moves the defender inwards. Jump again
  // from below while the original stagger still covers the ascent.
  function frozenRimKeys(self,foe,map) {
    const reset=()=>{rim=null;return null;};
    if (!rim && !(self.awakening?.remaining>0 && foe.professionId==='GM' &&
        foe.state==='ESSI_SWORD_WAIT' && self.state==='RSI_JUMP_UP' &&
        self.vy>=1600 && self.vx*self.facing>0 && foe.worldStop>=.5 &&
        foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id)) return null;
    if (foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.skillId!=null ||
        !foe.grounded || foe.lineId==null || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        self.skillId!=null || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.state.startsWith('RSI_DAMAGE_') ||
        Math.abs(self.z-foe.z)>20 || (foe.x-self.x)*self.facing<=0) return reset();
    if (!rim) {
      const upper=map?.lines?.find(l=>l.lineId===foe.lineId);
      const lower=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<6 &&
        Math.abs(l.start[2]-l.end[2])<15;
      if (!flat(upper) || !flat(lower) || upper.end[0]-upper.start[0]<400 ||
          Math.abs(upper.start[1]-lower.start[1]-240)>8 || self.buffControls?.dashBlock) return null;
      const sign=self.facing,edge=(sign>0?upper.start:upper.end)[0];
      const depth=(foe.x-edge)*sign;
      if (depth<30 || depth>50 || Math.abs(edge-self.x)>30 ||
          Math.abs(edge-(sign>0?lower.end:lower.start)[0])>10) return null;
      rim={start:tick,lower:lower.lineId,y:lower.start[1],upper:foe.lineId,sign};
    }
    const age=tick-rim.start;
    if (age>70 || self.facing!==rim.sign || foe.lineId!==rim.upper) return reset();
    const drive=rim.sign>0?'RIGHT':'LEFT';
    if (foe.worldStop>0 && !rim.hit) {
      if (age===2 || age===4) return [];
      if (age===6) return [drive,'Z'];
      if (age>11) return reset();
      return self.state==='RSI_DASH_JUMP_COMBO_Z'?[drive,'DOWN']:[drive];
    }
    if (!/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state)) return reset();
    rim.hit=true;
    if (self.grounded) {
      if (self.lineId===rim.lower && !rim.second) return [drive,'UP'];
      if (self.lineId!==rim.upper) return reset();
      reset();
      return [drive,'Z'];
    }
    if (self.state==='RSI_JUMP_UP' && !rim.second) {
      if (self.y-rim.y<70) return [drive];
      rim.second=true;
      return [drive,'Z'];
    }
    return [drive,'DOWN'];
  }

  // A rising Z frees a falling opponent above RF while both can still reach
  // the upper deck. Keep the jump low and land under the descending X instead.
  function frozenDropKeys(self,foe,map,keys) {
    // Brake a point-blank rising turn early, then spike after the climb
    // slows. The usual jump slash lands too late for the grounded pickup.
    if (!frozenDrop && awaitingAwakeningCatch && !keys.length && self.state==='RSI_JUMP_UP' &&
        !self.grounded && self.vy>=1580 && (foe.x-self.x)*self.facing>0 && (foe.x-self.x)*self.facing<=40 &&
        foe.professionId==='GM' && foe.state==='RSI_JUMP_DOWN' && !foe.grounded &&
        foe.worldStop>.45 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && foe.vy<0 &&
        foe.y-self.y>=136 && foe.y-self.y<=182 && Math.abs(self.z-foe.z)<30 &&
        !self.hitStop && !self.canNotAttackTime && self.lastTouchLineId!=null &&
        previous.includes('UP') && previous.includes(self.facing>0?'RIGHT':'LEFT'))
      frozenDrop={floor:self.lastTouchLineId,until:tick+32,turn:true};
    if (!frozenDrop && (!awaitingAwakeningCatch || keys.length!==1 || keys[0]!=='Z')) return null;
    const gap=(foe.x-self.x)*self.facing;
    const stopped=foe.state==='RSI_JUMP_DOWN' && foe.worldStop>0 &&
      foe.sourceStopQueues?.world.at(-1)?.sourceId===self.id;
    const spiked=foe.state==='RSI_DAMAGE_AIR_DOWN' && !foe.grounded;
    // A landing on a slope can move RF sideways in depth on the
    // first grounded tick. Keep the jab only on this confirmed drop
    // back to the launch floor and within one short blade's reach.
    const slopeJab=frozenDrop?.turn && spiked && self.state==='RSI_JUMP_LANDING' &&
      self.lineId===frozenDrop.floor && gap<=50 && Math.abs(self.z-foe.z)<=45;
    if ((!stopped && !spiked) || foe.hp<=0 || foe.invincible || foe.forceInvincible>0 ||
        foe.superArmor || foe.knockdown?.activated || foe.manaBreak?.pendingDown ||
        self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        gap<0 || gap>160 || (!slopeJab && Math.abs(foe.z-self.z)>35)) {
      frozenDrop=null;
      return null;
    }
    if (!frozenDrop) {
      if (!stopped || foe.worldStop<.4 || foe.vy>=0 || self.state!=='RSI_JUMP_UP' ||
          self.vy<1500 || Math.abs(self.vx)>40 || self.hitStop>0 || self.canNotAttackTime>0 ||
          gap<80 || gap>120 || self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId)
        return null;
      const floor=map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
      if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8 ||
          Math.abs(floor.end[2]-floor.start[2])>25 || self.y-floor.start[1]>45 ||
          foe.y-floor.start[1]<170 || foe.y-floor.start[1]>185 ||
          surfaceBelow(map,self.x,self.y+175,self.z)!==floor ||
          surfaceBelow(map,foe.x,foe.y,foe.z)!==floor ||
          // A wall before the launcher crowds the follow-up X under the upper deck.
          surfaceBelow(map,foe.x+300*self.facing,foe.y,foe.z)!==floor) return null;
      frozenDrop={floor:floor.lineId,until:tick+30};
    }
    const {floor,until}=frozenDrop;
    if (self.grounded || tick>until || self.lastTouchLineId!==floor ||
        !['RSI_JUMP_UP','RSI_JUMP_COMBO_X'].includes(self.state)) {
      frozenDrop=null;
      return self.state==='RSI_JUMP_LANDING' && self.lineId===floor && spiked &&
        !previous.includes('Z') ? ['Z'] : null;
    }
    if (self.state==='RSI_JUMP_UP' && self.vy<=(frozenDrop.turn?1100:250) && stopped &&
        foe.worldStop>.15 && !previous.includes('X')) return ['DOWN','X'];
    return gap>120 ? [self.facing>0?'RIGHT':'LEFT','DOWN'] : ['DOWN'];
  }

  function fastFallBladeKeys(self,opponent,map,keys,dropFloor) {
    // On a close rising jump Z against a suspended blade, waiting for
    // hit confirmation leaves GM time to start Endurance on touchdown.
    if (!fastFallBlade && self.state==='RSI_JUMP_COMBO_Z' && !self.grounded &&
        self.awakening?.remaining>0 && self.lastTouchLineId!=null && self.vy>1200 && self.vy<1500 &&
        opponent.professionId==='GM' && opponent.state==='RSI_JUMP_COMBO_Z' && !opponent.grounded &&
        opponent.lastTouchLineId===self.lastTouchLineId && opponent.vy>900 &&
        opponent.worldStop>.22 && opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.superArmor &&
        Math.abs(opponent.z-self.z)<30 && map?.lines) {
      const gap=(opponent.x-self.x)*self.facing,h=opponent.y-self.y;
      const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      if (gap>=55 && gap<=95 && h>=65 && h<=110 && normalFloor(floor) &&
          Math.abs(floor.end[1]-floor.start[1])<8 &&
          [self.x,opponent.x,opponent.x+40*self.facing].every(x=>
            surfaceBelow(map,x,opponent.y,opponent.z,25)===floor))
        fastFallBlade={floor:floor.lineId,until:tick+35};
    }
    // On the lower pass the landing jab and LK's first legal Roll
    // can coincide. Brake while the suspended target is still in range.
    if (!fastFallBlade && stoppedSlash?.tick===tick && opponent.professionId==='LK' &&
        ['RSI_JUMP_DOWN','RSI_DASH_JUMP_COMBO_Z'].includes(opponent.state) && opponent.vy<0 &&
        self.awakening?.remaining>0 && self.vy>=1200 && self.vy<1500 &&
        self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lastTouchLineId &&
        opponent.worldStop>.22 && Math.abs(opponent.z-self.z)<25 && map?.lines) {
      const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      const gap=(opponent.x-self.x)*self.facing,h=opponent.y-self.y;
      if (gap>=55 && gap<=95 && h>=65 && h<=110 && normalFloor(floor) &&
          Math.abs(floor.end[1]-floor.start[1])<8 && Math.abs(floor.end[2]-floor.start[2])<25 &&
          [self.x,opponent.x,opponent.x+40*self.facing].every(x=>
            surfaceBelow(map,x,opponent.y,opponent.z,25)===floor))
        fastFallBlade={floor:floor.lineId,until:tick+35,falling:true};
    }
    if (fastFallBlade !== null) {
      const {floor,until} = fastFallBlade;
      if (tick > until || self.grounded || self.state !== 'RSI_JUMP_COMBO_Z' ||
          self.lastTouchLineId !== floor || (opponent.lineId ?? opponent.lastTouchLineId) !== floor ||
          !(fastFallBlade.falling && stoppedSlash?.tick===tick) &&
          !['RSI_JUMP_COMBO_Z','RSI_DAMAGE_AIR_SMALL','RSI_DAMAGE_AIR_FALL'].includes(opponent.state)) {
        fastFallBlade = null;
      } else if (self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !self.buffControls?.inputBlock &&
          !opponent.invincible && !(opponent.forceInvincible > 0) && !opponent.superArmor &&
          !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated) {
        return ['DOWN'];
      }
    }
    // A close air hit can leave the sword fighter above RF's way back to the floor.
    // Settle under the stagger promptly so the standing jab reaches before landing recovery.
    if (airBladeHits === 1 && tick === lastAirBlade && self.state === 'RSI_JUMP_COMBO_Z' &&
        (opponent.professionId === 'LK' || opponent.professionId === 'GM') && opponent.state === 'RSI_DAMAGE_AIR_SMALL' &&
        !self.grounded && !opponent.grounded && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        !self.buffControls?.inputBlock && !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible > 0) &&
        self.lastTouchLineId != null && self.lastTouchLineId === opponent.lastTouchLineId &&
        opponent.vy > 420 && opponent.vy < 820 && Math.abs(opponent.z-self.z) < 35) {
      const gap = (opponent.x-self.x)*self.facing;
      const floor = map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
      const upper = dropFloor == null ? null : map?.lines?.find(line=>line.lineId===dropFloor);
      // An intercepted platform drop gives RF a head start toward the same
      // lower floor, even if LK's Iron Body is still available at landing.
      const interceptedDrop = normalFloor(upper) && upper.lineId !== self.lastTouchLineId &&
        Math.min(upper.start[1],upper.end[1]) > opponent.y;
      const rise = self.y-floor?.start[1];
      const height = opponent.y-self.y;
      const rising = self.vy >= 1150 && self.vy <= 1450 && height >= 80 && height <= 150 &&
        gap >= 55 && gap <= 105 && rise >= 140 && rise <= 230;
      // Near the apex an unmodified descent can put both fighters on the
      // ground within three ticks of each other. Dive on contact so the
      // first standing Z reaches the airborne stagger before Iron Body.
      const high = self.vy > 0 && self.vy < opponent.vy && height >= -60 && height <= 40 &&
        gap >= 70 && gap <= 155 && rise >= 300 && rise <= 400;
      // A rising Z can also lift RF just above the victim. A brief Down
      // tap then lands both together and leaves the first wakeup input
      // free. Check the target's height at landing plus jab startup.
      const diveTime = (self.vy + Math.sqrt(self.vy**2 + 16000*rise))/8000;
      const atJab = projectedFallHeight(rise+height,opponent.vy,diveTime+6/60);
      const overtaking = self.vy >= opponent.vy && height <= 0 && height >= -90 &&
        gap >= 50 && gap <= 155 && rise > 160 && diveTime < 32/60 && atJab >= 45 && atJab <= 170;
      // The blade can clip a dash jump at full extension after a stop.
      // Both fighters must clear the shelf before we accelerate the fall.
      const tip = self.awakening.remaining>0 && self.vy>0 && self.vy<opponent.vy &&
        gap>155 && gap<=185 && height>=-90 && height<=0 && rise>=300 && rise<=390 &&
        atJab>=45 && atJab<=195 && self.vx*self.facing>0 && opponent.vx*self.facing>=0 &&
        [self,opponent].every(a=>surfaceBelow(map,a.x,a.y,a.z,30)===floor);
      // A jump Z can catch a suspended opponent on the way up. Brake only
      // after contact, then hold Down through the apex. Releasing it when
      // the relative speed reverses lets the defender land first.
      if (stoppedSlash?.tick===tick-1 && stoppedSlash.serial===self.stateSerial &&
          stoppedSlash.target===opponent.id && normalFloor(floor) &&
          Math.abs(floor.end[1]-floor.start[1])<8 && Math.abs(floor.end[2]-floor.start[2])<25 &&
          self.vy>opponent.vy && gap>=50 && gap<=155 && height>0 &&
          diveTime<30/60 && [self,opponent].every(a=>surfaceBelow(map,a.x,a.y,a.z,30)===floor)) {
        // Allow one tick of floor contact tolerance before jab startup.
        const contact=projectedFallHeight(rise+height,opponent.vy,diveTime+4/60);
        const margin=opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 ? 90 : 30;
        if (contact>=margin && contact<=225) {
          fastFallBlade={floor:floor.lineId,until:tick+34};
          return ['DOWN'];
        }
      }
      const knight = opponent.professionId === 'LK' &&
        ((rising && (tick+34 < ironBodyReadyAt || interceptedDrop)) || high || overtaking || tip) &&
        [self,opponent].every(actor=>actor.x >= floor?.start[0]+70 && actor.x <= floor?.end[0]-70);
      // GM can activate Iron Body as soon as her feet touch down. Keep
      // Down held through the apex only if Z can reach her in midair.
      // Near a lip, both fighters must be drifting onto the same floor.
      // A frozen jump can also be caught farther out as GM hangs over the blade.
      const extended = self.awakening.remaining>0 && gap>105 && gap<=180 &&
        self.vy>=1000 && self.vy<=1450 && rise>=140 && rise<=250 && height>=55 && height<=150;
      const master = opponent.professionId === 'GM' && (rising || extended) && atJab >= 60 && atJab <= 150 &&
        self.vx*self.facing >= 0 && opponent.vx*self.facing >= 0 &&
        [self,opponent].every(actor=>actor.x >= floor?.start[0]+20 && actor.x <= floor?.end[0]-20 &&
          surfaceBelow(map,actor.x,actor.y,actor.z,30) === floor &&
          surfaceBelow(map,actor.x+actor.vx*.15,actor.y,actor.z,30) === floor);
      if ((knight || master) && normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) < 8 &&
          Math.abs(floor.end[2]-floor.start[2]) < 45) {
        // The confirmed air blade has already interrupted the pursuit.
        // Do not spend Weapon Crash on the ensuing free Z pickup.
        if (master) incomingPressure=0;
        fastFallBlade = {floor:floor.lineId,until:tick+34};
        return ['DOWN'];
      }
    }
    if (keys.length !== 1 || keys[0] !== 'Z' || previous.includes('Z')) return keys;
    const floor = fastFallBladeFloor(self,opponent,map);
    if (floor == null) return keys;
    // Apply Down with the first slash so RF can land before a close descending target recovers.
    fastFallBlade = {floor,until:tick+34};
    return ['DOWN','Z'];
  }

  function mirrorDashXReturn(self, opponent) {
    if (!mirrorDashXHop || tick === mirrorDashXHop.frame) return null;
    const {frame,floor,sign,falling} = mirrorDashXHop;
    if (self.grounded || self.lastTouchLineId !== floor || opponent.lineId !== floor ||
        !opponent.grounded || opponent.state !== 'RSI_DASH_COMBO_X' || opponent.facing !== -sign ||
        opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
        Math.abs(self.z-opponent.z) > 35 || self.hitStop > 0 || self.worldStop > 0 ||
        self.inputLock > 0 || self.buffControls?.inputBlock || tick-frame > 24) {
      mirrorDashXHop = null;
      return null;
    }
    const toward = sign > 0 ? 'RIGHT' : 'LEFT';
    if (falling && ['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state))
      return [sign > 0 ? 'LEFT' : 'RIGHT'];
    if (self.state !== 'RSI_DASH_JUMP' || self.facing !== sign || self.vy <= 0) {
      mirrorDashXHop = null;
      return null;
    }
    const behind = (self.x-opponent.x)*sign;
    if (behind >= 24 && self.y-opponent.y >= 215 && !previous.includes('DOWN')) {
      // Descend behind the committed X and turn for the grounded punish.
      mirrorDashXHop.falling = true;
      return [toward,'DOWN'];
    }
    return [toward];
  }

  function dashClashAirZ(self, opponent, keys) {
    if (!dashClashHop || tick === dashClashHop.frame) return null;
    const {frame,floor,sign,landingRead} = dashClashHop, age = tick-frame;
    if (age > (dashClashHop.dive ? 12 : 8) || self.grounded || self.state !== 'RSI_DASH_JUMP' ||
        self.lastTouchLineId !== floor || self.facing !== sign) {
      dashClashHop = null;
      return null;
    }
    const forward = sign>0 ? 'RIGHT' : 'LEFT';
    const gap = (opponent.x-self.x)*sign, height = self.y-opponent.y;
    if (landingRead) {
      // When the knight brakes and walks out after landing, the high
      // arc sails over him. Queue a low rebound and read his return.
      const onDeck=opponent.grounded && opponent.lineId===floor && opponent.skillId==null &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
        Math.abs(opponent.z-self.z)<35 && self.hitStop<=0 && self.worldStop<=0 &&
        self.inputLock<=0 && !self.buffControls?.inputBlock;
      if (dashClashHop.dive) {
        if (age===dashClashHop.dive+1 && self.downForce && self.vy<0 && self.canNotJumpTime<=0)
          return [forward,'UP'];
        if (!onDeck || gap<160 || gap>480) {
          dashClashHop=null;
          return null;
        }
        if (self.vy>0 && height>=25 && height<=100 && gap<=335 &&
            opponent.vx*sign< -350 && opponent.facing===-sign &&
            self.canNotAttackTime<=0 && !previous.includes('Z')) {
          dashClashHop=null;
          return [forward,'Z'];
        }
        return [forward];
      }
      if (onDeck && age<=4 && gap>=380 && gap<=500 && opponent.mp<20 &&
          ['RSI_DASH_END','RSI_WALK'].includes(opponent.state) && self.vy>0) {
        if (height>=90 && height<=125 && opponent.vx*sign>350 && opponent.facing===sign &&
            self.canNotJumpTime<=0 && !previous.includes('DOWN')) {
          dashClashHop.dive=age;
          return [forward,'DOWN'];
        }
        if (height<90) return [forward];
      }
      const canKeepApproaching = onDeck && opponent.facing===-sign && gap>235 &&
        ['RSI_DASH_JUMP_LANDING','RSI_DASH','RSI_DASH_COMBO_Z'].includes(opponent.state);
      if (canKeepApproaching && gap <= 290 && height >= 205 && height <= 235 &&
          self.vy > 1100 && self.canNotAttackTime <= 0 && !previous.includes('Z')) {
        dashClashHop = null;
        return [forward,'Z'];
      }
      if (canKeepApproaching && height <= 235) return [forward];
      dashClashHop = null;
      return null;
    }
    // Keep an ordinary attack decision. Use air Z only over a visible dash jab
    // while this hop still has the height to clear the grounded swing. A later
    // mirror read starts the same hop from a shorter gap.
    const mirror = opponent.professionId === 'RF';
    const inWindow = mirror ? age === 3 && opponent.animationTime >= .055 && opponent.animationTime <= .09 &&
      height >= 60 && height <= 95 && gap >= 215 && gap <= 380 :
      opponent.professionId === 'LK' && age >= 4 && opponent.animationTime >= .07 && opponent.animationTime <= .15 &&
      height >= 155 && height <= 205 && gap >= 245 && gap <= 330;
    if (!inWindow || keys.length !== 1 || keys[0] !== forward || self.vy <= 1200 ||
        self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.canNotAttackTime > 0 ||
        previous.includes('Z') || airBladeHits || tick-lastOutgoing <= 30 ||
        !opponent.grounded || opponent.lineId !== floor || opponent.state !== 'RSI_DASH_COMBO_Z' ||
        opponent.facing !== -sign || opponent.skillId != null || opponent.superArmor ||
        opponent.invincible || opponent.forceInvincible > 0 ||
        Math.abs(opponent.z-self.z) > 35) return null;
    dashClashHop = null;
    return [forward,'Z'];
  }

  function affordable(self, skillIds, reserve, maxCost = Infinity) {
    for (const skillId of skillIds) {
      const slot = self.loadout.findIndex(entry => entry?.skillId === skillId);
      if (slot < 0) continue;
      const skill = skillAvailability(slot);
      if (skill.available && skill.mode === 'cast' && skill.mpCost <= maxCost && self.mp - skill.mpCost >= reserve) return skill.key;
    }
    return null;
  }

  function waitBelowCast(self, opponent, map, height) {
    if (upperLipCast && upperLipCast.serial === opponent.stateSerial && upperLipCast.floor === self.lineId) {
      return tick <= upperLipCast.until && height >= 75 && height <= 280 &&
          Math.abs(opponent.x-self.x) < 190 && Math.abs(opponent.z-self.z) < 50;
    }
    upperLipCast = null;
    if (self.lineId == null || opponent.lineId == null || self.lineId === opponent.lineId || !opponent.grounded ||
        opponent.skillId == null || opponent.animationTime > .30 || opponent.vx*opponent.facing < 240 ||
        height < 155 || height > 280 || Math.abs(opponent.z-self.z) >= 50) return false;
    const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
    const lower = map?.lines?.find(line=>line.lineId===self.lineId);
    const normal = [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'];
    if (!normal.includes(lineType(upper)) || !normal.includes(lineType(lower))) return false;
    const edge = opponent.facing>0 ? Math.max(upper.start[0],upper.end[0]) : Math.min(upper.start[0],upper.end[0]);
    const along = (self.x-opponent.x)*opponent.facing;
    const exit = (edge-opponent.x)*opponent.facing;
    if (exit < 0 || exit >= 100 || Math.abs(self.x-edge) >= 95 || along < -38 || along > 180) return false;
    // The same moving cast can keep attacking briefly after leaving its floor.
    upperLipCast = {serial:opponent.stateSerial,floor:self.lineId,until:tick+13};
    return true;
  }

  function approach(self, opponent, map, direction, distance, height, neutral = false) {
    // Wait below a protected rise while both fighters still have footing.
    // Reevaluate immediately when GM drops or exposes the start of a swing.
    if (opponent.professionId === 'GM' && self.grounded && opponent.grounded && self.lineId != null &&
        opponent.lineId != null && self.lineId !== opponent.lineId && height >= 185 && height <= 285 &&
        distance <= 325 && Math.abs(self.z-opponent.z) < 45 && opponent.facing === -direction &&
        (opponent.invincible || opponent.forceInvincible > 0) && !canSeeAttack(opponent)) {
      if (!upperStandupHold && /^RSI_DAMAGE_(?:AIR_DOWN_LANDING|STANDUP_)/.test(opponent.state)) {
        const lower = map?.lines?.find(line => line.lineId === self.lineId);
        const upper = map?.lines?.find(line => line.lineId === opponent.lineId);
        const normal = [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'];
        const spans = (line,x) => x >= Math.min(line.start[0],line.end[0]) &&
          x <= Math.max(line.start[0],line.end[0]);
        if (normal.includes(lineType(lower)) && normal.includes(lineType(upper)) &&
            spans(lower,opponent.x) && spans(upper,opponent.x) && spans(lower,self.x)) {
          upperStandupHold = {lower:self.lineId,upper:opponent.lineId,until:tick+28};
        }
      }
      if (upperStandupHold?.lower === self.lineId && upperStandupHold.upper === opponent.lineId &&
          tick <= upperStandupHold.until) return [];
    } else upperStandupHold = null;
    // A jump from the lower shelf lets GM use Critical Dive before RF can land.
    // Leave some room to react when a Shadow Step would cost the break reserve.
    if (neutral && self.grounded && opponent.grounded && opponent.professionId === 'GM' &&
        self.lineId != null && opponent.lineId != null && self.lineId !== opponent.lineId &&
        height >= 175 && height <= 285 && distance >= 180 && distance < 475 &&
        (interceptableMovement.has(opponent.state) || ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(opponent.state)) &&
        Math.abs(self.z-opponent.z) < 45 &&
        canFundCriticalDive(opponent) &&
        !affordable(self,[shadowStep],self.manaBreak.minimumCharge)) {
      const lower = map?.lines?.find(line=>line.lineId===self.lineId);
      const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
      if (normalFloor(lower) && normalFloor(upper) &&
          Math.abs(lower.end[1]-lower.start[1]) < 15 && Math.abs(upper.end[1]-upper.start[1]) < 15 &&
          Math.min(upper.end[0],lower.end[0])-Math.max(upper.start[0],lower.start[0]) > 300 &&
          self.x >= upper.start[0]-35 && self.x <= upper.end[0]+35) {
        const away = direction>0 ? 'LEFT' : 'RIGHT';
        const edge = direction>0 ? lower.start[0] : lower.end[0];
        return distance < 410 && (self.x-edge)*direction > 180 ? [away] : [];
      }
    }
    const stepKeys = navigation.keys(self, opponent, map, tick);
    if (stepKeys !== null) return stepKeys;
    const forward = direction > 0 ? 'RIGHT' : 'LEFT';
    if (forward !== approachDirection) approachTicks = 0;
    approachDirection = forward;
    approachTicks++;
    if (self.grounded) {
      const spacing = keysAboveRisingGrandMaster(self,opponent,map,direction,distance,height);
      if (spacing!==null) return spacing;
    }
    if (self.grounded && height < -100 && distance < 160) {
      if (canHoldAboveRisingKnight(self,opponent,map,height)) return [];
      return offsetShelfApproach(self,opponent,map,12) ?? (previous.includes('DOWN') ? [] : ['DOWN']);
    }
    if (self.grounded && height > 100 && distance < 340) {
      return neutral && waitBelowCast(self,opponent,map,height) ? [forward] : [forward,'UP'];
    }
    if (self.grounded && distance > 220 && prepareToJumpGap(self, map, direction)) return [forward,'UP'];
    if (distance > 330 && approachTicks === 3) return []; // release, then press again to dash
    return [forward];
  }

  function canReadKnightScreenStop(self,opponent,map,keys) {
    if (keys.length!==2 || !keys.includes('UP') || self.state!=='RSI_DASH' || !self.grounded ||
        !opponent.grounded || opponent.professionId!=='LK' || opponent.skillId!=null || opponent.superArmor ||
        opponent.invincible || opponent.forceInvincible>0 || !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(opponent.state) ||
        self.lineId==null || self.lineId!==opponent.lineId || self.facing!==-opponent.facing) return false;
    const gap=(opponent.x-self.x)*self.facing;
    if (gap<520 || gap>720 || Math.abs(opponent.y-self.y)>55 || Math.abs(opponent.z-self.z)>45 ||
        opponent.vx*self.facing> -300 || !keys.includes(self.facing>0?'RIGHT':'LEFT')) return false;
    const line=map?.lines?.find(row=>row.lineId===self.lineId);
    if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line))) return false;
    const cost=opponent.wayOfSword?.state===2?70:100;
    if (opponent.mp<cost) return false;
    return opponent.loadout.some(slot=>{
      const skill=slot?.skillId;
      const reaches=skill===21034 || skill===21011 && gap<=550;
      return reaches && (opponent.cooldowns?.[skill]??0)<=.15;
    }) && affordable(self,[shadowStep],0)!==null;
  }

  function descendingGrandMasterKeys(self,opponent,map,keys) {
    if (opponent.professionId!=='GM' || !self.grounded || !neutralStates.has(self.state) ||
        opponent.grounded || opponent.vy > -550 || self.lineId==null ||
        self.lineId!==opponent.lastTouchLineId || self.hitStop>0 || self.worldStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || opponent.skillId!=null) {
      descendingGrandMasterFloor = null;
      return null;
    }
    const height = opponent.y-self.y;
    if (height>145 && descendingGrandMasterFloor===self.lineId)
      return keys.filter(key=>!['UP','DOWN','Z','X'].includes(key));
    descendingGrandMasterFloor = null;
    if (height<250 || height>370 || self.state!=='RSI_WALK' || self.vx*self.facing<350 ||
        !['RSI_JUMP_DOWN','RSI_DASH_JUMP'].includes(opponent.state) || opponent.vy > -1350) return null;
    const [x,y,z] = lineMotionBasis(self,map).direction;
    if (Math.abs(y)>.04 || Math.abs(z)<.18) return null;
    const dx = opponent.x-self.x, dz = opponent.z-self.z;
    const behind = -(dx*x+dz*z)*self.facing;
    if (behind<35 || behind>125 || Math.abs(dz*x-dx*z)>35) return null;
    const away = self.facing>0?'RIGHT':'LEFT';
    // The jump would rise into the crossing slash. Keep moving from the
    // ground until the falling sword fighter reaches a grounded catch.
    if (keys.length===2 && keys.includes(away) && keys.includes('UP') && previous.includes(away)) {
      descendingGrandMasterFloor = self.lineId;
      return [away];
    }
    return null;
  }

  function choose(self, opponent, events, map) {
    breakRetap.observe(self,opponent,events,tick);
    if (self.hp <= 0 || opponent.hp <= 0) return [];
    const recovering = recoveringFromKnockdown(self);
    paidKnockdown = recovering && (paidKnockdown ||
      events.some(event => event.actorId === self.id && event.type === 'manaBreakConsumed'));
    const advantage = breakTracker.observe(self, opponent, events, tick);
    paidWindow=advantage;
    const canFeint = advantage?.paid && advantage.protected && !advantage.groundFire;
    if (!canFeint) {
      recoveryExit.reset();
      lowerDeck.reset();
    }
    if (!canFeint) {
      paidKnightHop.reset();
      airBreakClimb.reset();
      wakeupFeint.reset();
      shelfCrossing.reset();
      runwayFeint.reset();
      standupJump.reset();
    }
    knockdownPressure.observe(opponent, events);
    if (!advantage?.paid || events.some(event=>event.actorId===opponent.id && event.type==='manaBreakTriggered'))
      paidRushEscape.reset();
    if (!advantage?.paid) breakAwakeningUsed = false;
    else if (events.some(event => event.actorId === self.id && event.type === 'stateChanged' && event.state === 'RSI_HYPER_MODE')) breakAwakeningUsed = true;
    if (self.state === 'RSI_HYPER_MODE' && events.some(event => event.actorId === self.id && event.type === 'worldStop')) {
      awaitingAwakeningCatch = true;
    } else if (awaitingAwakeningCatch && (opponent.worldStop <= .15 || events.some(event =>
      event.actorId === self.id && (event.type === 'skillStarted' || event.type === 'hit')))) {
      awaitingAwakeningCatch = false;
    }
    const attackKey = (ids, reserve) => affordable(self, ids, reserve, advantage?.budget);
    const dx = opponent.x - self.x, height = opponent.y - self.y;
    const dz = opponent.z - self.z;
    const relativeX = previousGapX === null ? 0 : Math.max(-35, Math.min(35,dx - previousGapX));
    const relativeZ = previousGapZ === null ? 0 : Math.max(-30, Math.min(30,dz - previousGapZ));
    previousGapX = dx;
    previousGapZ = dz;
    const direction = Math.sign(dx) || self.facing, distance = Math.abs(dx);
    const forward = direction > 0 ? 'RIGHT' : 'LEFT';
    const diagonalBlade = diagonalAirBladeLane(self,opponent,map,dx,dz);
    const airBladeGap = diagonalBlade?.gap ?? distance;
    const airBladeDepth = diagonalBlade?.depth ?? Math.abs(dz);
    const canAct = neutralStates.has(self.state);
    const gauge = self.awakening.gauge;
    const gaugeGain = lastAwakeningGauge === null ? 0 : gauge - lastAwakeningGauge;
    lastAwakeningGauge = gauge;
    const hurt = self.state.startsWith('RSI_DAMAGE_') || self.buffControls?.inputBlock;
    const opponentDown = recoveringFromKnockdown(opponent);
    const opponentThreat = canSeeAttack(opponent);
    incomingPressure = Math.max(0, incomingPressure - 1/90);
    // Sample visible displacement. A dash toward us and a retreat call for
    // different openers, even when the two fighters are the same distance apart.
    const travel = lastOpponentX === null ? 0 : Math.max(-25, Math.min(25, opponent.x - lastOpponentX));
    pace = 0.65 * pace + 0.35 * travel;
    lastOpponentX = opponent.x;
    const closing = -direction * pace;
    let confirmed = false;
    let confirmedZzx = false;
    let spearLift = false;
    let bladeLanded = false;
    for (const event of events) {
      // MP gained from the launch can fund a later break. Only commit the
      // second skill if the defender started this cast below the break cost.
      if (event.type === 'skillStarted' && event.actorId === self.id) {
        canChainAssault = event.skillId === powerAssault && opponent.mp < opponent.manaBreak?.minimumCharge;
        assaultLaunch = null;
        assaultPickup = null;
      }
      if (event.type === 'skillStarted' && event.actorId === opponent.id && event.skillId === 21218 &&
          event.cooldown > 0) ironBodyReadyAt = tick + Math.floor(event.cooldown * 60);
      if (event.type !== 'hit') continue;
      if (event.actorId === opponent.id && event.targetId === self.id) {
        lastIncoming = tick;
        incomingPressure = Math.min(8, incomingPressure + 1);
      }
      if (event.actorId === self.id && event.targetId === opponent.id && event.amount > 0 && !event.guarded && !event.countered) {
        if (event.origin?.state==='RSI_JUMP_COMBO_X' && opponent.state==='RSI_DAMAGE_AIR_DOWN' &&
            opponent.professionId==='GM' && self.awakening?.remaining>0 &&
            self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lastTouchLineId &&
            self.sourceArcEnemy?.effects?.some(e=>e.alive && e.dirSpeed>0)) {
          // A spear can carry the spiked fighter all the way to a wall.
          // Keep tracking that landing even as the airborne gap opens.
          const deck=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
          const dir=self.facing,edge=dir>0?deck?.end:deck?.start;
          const room=(edge?.[0]-opponent.x)*dir;
          const wall=normalFloor(deck) && (dir>0?deck.nextLine:deck.beforeLine)<0 &&
            Math.abs(deck.end[1]-deck.start[1])<8 && Math.abs(deck.end[2]-deck.start[2])<20 &&
            room>=70 && room<=145 && (opponent.x-self.x)*dir>=160 &&
            (opponent.x-self.x)*dir<=220 ? edge[0] : null;
          spearLanding={target:opponent.id,floor:self.lastTouchLineId,serial:opponent.stateSerial,
            wall,until:tick+(wall!=null?13:9)};
        }
        if (event.origin?.skillId===archenemy) spearLift=true;
        // Only the actual dash X may authorize the ledge cancel.
        // A lingering effect can deal damage during the same swing.
        ledgeLift=opponent.professionId==='LK' && event.origin?.state==='RSI_DASH_COMBO_X' &&
          self.state===event.origin.state && opponent.state==='RSI_DAMAGE_BIG_BACK' ?
          {target:opponent.id,swing:self.stateSerial,reaction:opponent.stateSerial,tick} : null;
        if (ledgeFinish?.started && event.origin?.skillId===chargedBolt) ledgeFinish.hit=true;
        if (event.origin?.skillId === xCrash) lastCrash = tick;
        if (event.origin?.skillId === megaDrill) lastDrillHit = tick;
        if (edgeAirDrop?.spiked && event.origin?.state === 'RSI_JUMP_COMBO_X' &&
            opponent.state === 'RSI_DAMAGE_AIR_DOWN') edgeAirDrop.downSerial = opponent.stateSerial;
        if (tick - lastOutgoing > 70) pressureHits = 0;
        lastOutgoing = tick;
        assaultLaunch = event.origin?.skillId === powerAssault ? opponent.stateSerial : null;
        shadowStagger = event.origin?.state === 'RSI_SHADOW_STEP_Z_UPGRADE' ? opponent.stateSerial : null;
        pressureHits++;
        // A lingering skill can connect after a new sword swing has started.
        // Only a command contact can advance the ZZXX82X driver.
        if (event.origin?.skillId == null && ['character', 'effect'].includes(event.origin?.kind)) {
          confirmed = true;
          // A frozen jab or a dash jump Z to the back won the exchange.
          // Clear stale pressure before it cancels the grounded follow-up.
          if (opponent.professionId==='GM' && self.awakening?.remaining>0 &&
              self.mp<self.manaBreak.minimumCharge && !opponent.superArmor &&
              !opponent.invincible && !hasEndurance(opponent) &&
              !opponent.knockdown?.activated && !opponent.manaBreak?.pendingDown &&
              (self.state==='RSI_COMBO_Z' && risingShelf.jabLanded(self,opponent,tick,lastIncoming) &&
                /^RSI_DAMAGE_SMALL_/.test(opponent.state) ||
               event.origin.state==='RSI_DASH_JUMP_COMBO_Z' && risingShelf.rearCatch(self,opponent,tick,lastIncoming) &&
                opponent.state==='RSI_DAMAGE_SMALL_BACK'))
            incomingPressure=0;
          // A confirmed pickup reverses the exchange. Pressure measured
          // before Bolt cannot justify cancelling that pickup into Drill.
          if (tick-lastBolt<=70 && lastIncoming<lastBolt && !opponent.superArmor &&
              !opponent.invincible && !opponent.manaBreak?.pendingDown &&
              !opponent.knockdown?.activated &&
              (event.origin.state==='RSI_JUMP_COMBO_X' && opponent.state==='RSI_DAMAGE_AIR_DOWN' ||
               self.state==='RSI_COMBO_Z' && /^RSI_DAMAGE_SMALL_/.test(opponent.state)))
            incomingPressure=0;
          // A falling blade can stagger an airborne knight just before the jump is processed.
          if (event.origin.kind === 'character' && event.origin.state === 'RSI_JUMP_COMBO_Z' &&
              (opponent.state === 'RSI_DAMAGE_AIR_SMALL' ||
               (crossover && tick-crossover.tick<=60 && opponent.professionId==='LK' && !opponent.grounded &&
                self.vy<0 && opponent.vy<=0 && self.lastTouchLineId===opponent.lastTouchLineId &&
                /^RSI_DAMAGE_SMALL_/.test(opponent.state)))) {
            // The intercept settled the previous exchange. Do not cancel
            // the landing jab into Weapon Crash on residual pressure.
            if (walkIntercept?.slash!=null) incomingPressure=0;
            airBladeHits++;
            lastAirBlade = tick;
            airBladeFloor = self.lastTouchLineId;
          }
          if (event.origin.kind === 'character' && event.origin.state === 'RSI_JUMP_COMBO_Z') {
            bladeLanded = true;
            // The falling blade has already reversed the exchange after X Crash.
            // Clear the old pressure before it can pay for Drill or Weapon Crash.
            if (tick-lastCrash<=20 && lastIncoming<lastCrash && opponent.grounded &&
                /^RSI_DAMAGE_SMALL_/.test(opponent.state) && !opponent.superArmor && !opponent.invincible &&
                !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated) {
              incomingPressure=0;
              crashBlade={tick,serial:opponent.stateSerial};
            }
            if ((opponent.professionId==='GM' || opponent.professionId==='LK') &&
                !opponent.grounded && opponent.state==='RSI_DAMAGE_SMALL_FRONT')
              staggeredBlade={serial:opponent.stateSerial,until:tick+6};
            if (assaultPickup) assaultPickup.contact = opponent.stateSerial;
            const floor = upperBladeSupport(self,opponent,map);
            if (floor !== null) upperBladePickup = {floor,serial:opponent.stateSerial,until:tick + 18};
          }
          if (event.origin.kind === 'character' && event.origin.state === 'RSI_DASH_JUMP_COMBO_Z' &&
              /^RSI_DAMAGE_(SMALL|BIG)_/.test(opponent.state))
            dashBladePickup = {serial:opponent.stateSerial,until:tick+38,grounded:opponent.grounded};
          if (event.origin.kind === 'character' && event.origin.state === 'RSI_DASH_JUMP_COMBO_Z' &&
              ['LK','RF','GM'].includes(opponent.professionId) && !opponent.grounded && opponent.state === 'RSI_DAMAGE_AIR_SMALL')
            fallingDashPickup = {serial:opponent.stateSerial,until:tick+38,pursuing:false};
          if (event.origin.state==='RSI_COMBO_ZZX') confirmedZzx=true;
        }
      }
    }
    // Iron Body removes Weapon Crash and gives LK armor. Keep the debuff
    // available during its observed cooldown, or for a low-health finish.
    const canCleanse = opponent.professionId === 'LK' && tick >= ironBodyReadyAt && opponent.mp >= 50 &&
      opponent.hp > opponent.hpMax * .12 && !opponent.superArmor;
    const cheapCatches = canCleanse ? [megaDrill] : [weaponCrash, megaDrill];
    // A jump Z can stagger a rising opponent before the airborne reaction
    // takes over. Confirm that same hit and measure reach along the lane.
    if (staggeredBlade && (tick>staggeredBlade.until || opponent.stateSerial!==staggeredBlade.serial ||
        hurt || lastIncoming>=lastOutgoing || opponent.grounded || opponent.superArmor ||
        opponent.invincible || opponent.manaBreak?.pendingDown)) staggeredBlade=null;
    // A jump blade can inflict standing stagger just before either
    // fighter clears the lip. Confirm support again while that hit
    // is still current, so stale pressure cannot buy a slower Drill.
    if (staggeredBlade && opponent.professionId==='LK' && opponent.vy<0 &&
        self.awakening?.remaining>0 && self.lastTouchLineId!=null &&
        self.lastTouchLineId===opponent.lastTouchLineId && !opponent.knockdown?.activated &&
        self.facing===direction && distance<=275 && Math.abs(height)<=100 && Math.abs(dz)<=35)
      incomingPressure=0;
    if (staggeredBlade && opponent.vy<0 && self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId!=null &&
        self.facing===direction && !previous.includes('Z') && !self.hitStop &&
        !self.worldStop && !self.inputLock && !(self.canNotAttackTime>0) &&
        self.lineId===opponent.lastTouchLineId) {
      const landing=closeBladeLanding(self,opponent,map,combatProfile);
      if (opponent.professionId==='LK' && landing==='settle') {
        // Only intervene above jab height. Lower catches already have
        // grounded follow-ups and may need a different response to guard.
        const height=combatProfile(self).body.UNIT_HEIGHT;
        staggeredBlade.waited=true;
        if (opponent.y-self.y+opponent.vy*.09>height) return [];
      }
      if ((opponent.professionId==='GM' && landing==='jab') || (staggeredBlade.waited && landing)) {
        staggeredBlade=null;
        incomingPressure=0;
        return ['Z'];
      }
    }
    // A stored spear can reverse a spike just as RF touches down.
    // A second jump is still locked. Reach the rising target with Z
    // before the stagger ends, allowing for drift during jab startup.
    if (spearLift && opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
        self.state==='RSI_JUMP_LANDING' && self.grounded && self.canNotJumpTime>0 &&
        self.awakening?.remaining>0 && self.lineId===opponent.lastTouchLineId &&
        self.facing===direction && !previous.includes('Z') && !hurt && lastIncoming!==tick &&
        !self.worldStop && !self.hitStop && !self.inputLock && !self.canNotAttackTime &&
        !self.buffControls?.attackBlock && !self.buffControls?.inputBlock && !self.skillId &&
        opponent.hp>0 && !opponent.grounded && !opponent.superArmor && !opponent.invincible &&
        !opponent.forceInvincible && !opponent.knockdown?.activated && !opponent.manaBreak?.pendingDown &&
        Math.abs(dz)<=25 && opponent.vy>0 && height>0 && height+opponent.vy*5/60<=250 &&
        distance>=40 && distance+opponent.vx*direction*5/60<=200) {
      incomingPressure=0;
      return ['Z'];
    }
    // A fast Archenemy spear can lift the target on the very tick RF
    // lands from a spike. Follow the target on the same deck and jab
    // when the falling body will be back in reach during startup.
    if (spearLanding) {
      const r=spearLanding;
      // W can arm during hitstun. The released spear cannot be
      // recalled, but RF can cancel the jab and move out on landing.
      if (r.target===opponent.id && tick<=r.until && !hurt && hasEndurance(opponent) &&
          !self.hitStop && !self.inputLock && !self.worldStop && !self.skillId &&
          !opponent.grounded && distance<=210 && self.facing===direction &&
          (self.state==='RSI_JUMP_COMBO_X' || self.grounded && self.lineId===r.floor &&
           ['RSI_WALK','RSI_WAIT','RSI_JUMP_LANDING'].includes(self.state))) {
        const away=direction>0?'LEFT':'RIGHT';
        if (!self.grounded) return [away,'DOWN'];
        spearLanding=null;
        return [away];
      }
      // A spear can relaunch GM a few ticks before RF lands. Track the
      // hit now, then leave enough space to jab without crossing over.
      if (r.target===opponent.id && tick<=r.until && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
          events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
            e.origin?.skillId===archenemy && e.amount>0 && !e.countered && !e.guarded)) {
        r.early=!self.grounded;
        r.lift=opponent.stateSerial;
        r.until=tick+26;
      }
      if (r.target!==opponent.id || tick>r.until || hurt || lastIncoming===tick ||
          opponent.hp<=0 || opponent.grounded || opponent.superArmor || opponent.invincible ||
          opponent.forceInvincible>0 || hasEndurance(opponent) || opponent.manaBreak?.pendingDown ||
          opponent.knockdown?.activated || self.worldStop || self.hitStop || self.inputLock ||
          self.buffControls?.attackBlock || self.skillId!=null || self.facing!==direction ||
          r.floor==null || r.floor!==opponent.lastTouchLineId || Math.abs(dz)>25 || distance>(r.wall!=null?340:230))
        spearLanding=null;
      else if (r.early && !self.grounded && self.state==='RSI_JUMP_COMBO_X' && previous.includes(forward) &&
          r.lift===opponent.stateSerial && opponent.state==='RSI_DAMAGE_AIR_SMALL') return [forward];
      else if (self.grounded && self.lineId===r.floor && !previous.includes('Z') &&
          ['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT'].includes(self.state)) {
        const flying=opponent.state==='RSI_DAMAGE_AIR_DOWN' && r.serial===opponent.stateSerial &&
          !unreachableSpearOnLanding(self,opponent,map) &&
          self.sourceArcEnemy?.effects?.some(e=>e.alive && e.dirSpeed>0);
        const lifted=r.lift!=null && r.lift===opponent.stateSerial && opponent.state==='RSI_DAMAGE_AIR_SMALL';
        const pinned=lifted && r.wall!=null && Math.abs(opponent.x-r.wall)<2 &&
          self.state==='RSI_WALK' && self.vx*direction>0 && self.canNotJumpTime>0;
        if (lifted && opponent.vy<0 && height+opponent.vy*.1<=160 &&
            self.canNotAttackTime<=0 && distance<=(pinned?245:185)) {
          spearLanding=null;
          if (canBreakWithIronBody(opponent)) landingRead={target:opponent.id,until:tick+30};
          incomingPressure=0;
          return ['Z'];
        }
        if (lifted && r.wall!=null && distance>185) return [forward];
        if (lifted && r.early && distance<=95) return [];
        const support=map?.lines?.find(l=>l.lineId===r.floor);
        if ((lifted || (flying && height>=170 && height<=240 && opponent.vy> -510)) &&
            distance>45 && normalFloor(support) &&
            surfaceBelow(map,opponent.x+direction*60,self.y+20,opponent.z,25)===support)
          return [forward];
        spearLanding=null;
      }
    }
    const upperPickup=advantage?.protected || advantage?.groundFire ? upperDash.reset() :
      upperDash.keys(self,opponent,map,tick,previous,confirmed,opponent.professionId==='GM' && hasEndurance(opponent));
    if (upperPickup!==null) return upperPickup;
    const rebound=frozenSpike.rebound(self,opponent,tick);
    if (rebound) return rebound;
    const lift=dashBladePickup?.climb;
    if (lift?.vertical) {
      if (confirmed && self.state==='RSI_JUMP_COMBO_Z' && tick-lift.at<=12) {
        lift.connected=true;
        dashBladePickup.until=tick+32;
        dashBladePickup.serial=opponent.stateSerial;
      }
      if (hurt || lastIncoming===tick || tick>dashBladePickup.until || self.skillId!=null ||
          opponent.lineId!==lift.target || !opponent.grounded || opponent.invincible ||
          opponent.forceInvincible>0 || opponent.superArmor || opponent.knockdown?.activated ||
          opponent.manaBreak?.pendingDown || opponent.stateSerial!==dashBladePickup.serial ||
          (self.lastTouchLineId!==lift.base && self.lastTouchLineId!==lift.target) || forward!==lift.forward) dashBladePickup=null;
      else if (tick===lift.at+1 && self.state==='RSI_JUMP_READY' && !previous.includes('Z')) return ['Z'];
      else if (!self.grounded && self.state==='RSI_JUMP_COMBO_Z') {
        // Drift only after the second blade hits. Clear the lip before
        // pressing Down so the recoil of the next ZZ stays on the deck.
        if (!lift.connected && tick-lift.at<=12) return [];
        if (lift.connected) {
          if (height<=-70) lift.descend=true;
          return lift.descend?['DOWN',forward]:[forward];
        }
      } else dashBladePickup=null;
    }
    // A diving target can touch down and cancel into a skill before
    // the usual walk-in finishes. Start Z while the target is still
    // frozen above the same long deck and let ZZ collect the landing.
    if (opponent.professionId==='GM' && opponent.state==='RSI_DASH_JUMP' &&
        !opponent.grounded && opponent.vy<=-1500 && opponent.vx*direction< -850 &&
        height>=45 && height<=95 && distance>=170 && distance<=235 && Math.abs(dz)<25 &&
        self.grounded && self.state==='RSI_WALK' && self.facing===direction &&
        self.lineId!=null && opponent.lastTouchLineId===self.lineId &&
        self.awakening?.remaining>1 && opponent.worldStop>=10/60 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
        !hasEndurance(opponent) && !canBreakWithIronBody(opponent) &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.canNotAttackTime &&
        !previous.includes('Z') && hasFlatRunway(self,map,self.lineId,450)) return ['Z'];
    // When a jump Z leaves the knight above the next sloped segment,
    // the jab can pass under him even on contact. Wait for a low hit
    // so the following ZZ still faces the victim.
    if (opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
        !opponent.grounded && !opponent.superArmor && !opponent.invincible &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        self.grounded && self.state==='RSI_JUMP_LANDING' && self.facing===direction &&
        tick-lastAirBlade<24 && self.lineId!=null && self.lineId!==opponent.lastTouchLineId &&
        distance>=45 && distance<=90 && Math.abs(dz)<35 && Math.abs(opponent.vx)<45 &&
        opponent.vy<0 && height>100 && height<240 && !self.hitStop && !self.inputLock &&
        !self.worldStop && self.canNotAttackTime<=0 && !previous.includes('Z')) {
      const below=surfaceBelow(map,opponent.x,opponent.y,opponent.z,25);
      if (normalFloor(below) && below.lineId===opponent.lastTouchLineId &&
          retreatArc(map,self,direction)?.lines.has(below)) {
        return projectedFallHeight(height,opponent.vy,6/60)>135?[]:['Z'];
      }
    }
    // Do not spend the orb on a knight reaching a shelf during startup.
    // A late GM charge or an LK landing during the stop also calls for space.
    if (opponent.wayOfSword?.state===-2 && self.grounded &&
        !self.worldStop && !self.hitStop && !self.inputLock && self.skillId==null &&
        !self.buffControls?.dashBlock && distance<790) {
      const stopped=opponent.worldStop>0 && opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
      const knight=opponent.professionId==='LK';
      const counter=knight?opponent.grounded:
        opponent.professionId==='GM' && !opponent.grounded && opponent.sourceElesisBreakCharge>=2000;
      let landing=false;
      if (knight && !stopped && self.state!=='RSI_HYPER_MODE' && height>=200 && height<=320 && Math.abs(dz)<30 &&
          opponent.lastTouchLineId!==self.lineId && map?.lines &&
          (opponent.state==='RSI_JUMP_LANDING' || (opponent.grounded && self.state==='RSI_DASH' && self.facing===-direction) ||
           (opponent.state==='RSI_JUMP_DOWN' && opponent.vy<0))) {
        const deck=surfaceBelow(map,opponent.x,opponent.y+25,opponent.z,25);
        const t=5/60;
        landing=normalFloor(deck) && deck.lineId===opponent.lastTouchLineId &&
          Math.abs(deck.start[1]-deck.end[1])<8 &&
          surfaceBelow(map,opponent.x+opponent.vx*t,opponent.y+25,opponent.z,25)===deck &&
          opponent.y+opponent.vy*t-2000*t*(t+1/60)<=deck.start[1]+30;
      }
      if ((stopped && counter || landing) && retreatArc(map,self,-direction)?.reach>=280) {
        frozenSpike.reset();
        const away=direction>0?'LEFT':'RIGHT';
        return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
      }
    }
    if (self.awakening?.orbs>0 && self.awakening.remaining<=0 && !advantage?.protected &&
        !advantage?.groundFire && opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 &&
        openScreenTarget(opponent)) {
      const rise=followLowDashRise(self,opponent,map);
      if (rise && rise!=='AWAKEN') {
        // The generic jump claim estimates a slower fall than a dash jump.
        allowOpening=false;
        return [rise];
      }
      if (rise) {
        const keys=ordinaryAwakeningKeys(self,previous);
        if (keys) {
          // Contact stops the crossing before the linear projection.
          allowOpening=true;
          return keys;
        }
      }
    }
    if (advantage?.protected || advantage?.groundFire) {
      airRun.reset();
      stepCatch.reset();
    }
    const risingCatch=advantage?.protected || advantage?.groundFire ? lowRisingCatch.reset() :
      stepCatch.keys(self,opponent,map,tick,previous) ??
      frozenJabKeys(self,opponent,map,previous) ??
      airRun.keys(self,opponent,map,tick,previous,events,
        ()=>hasShadowStepLanding(self,map) && attackKey([shadowStep],
          self.mp>=self.manaBreak.minimumCharge?self.manaBreak.minimumCharge:0),
        ()=>attackKey([megaDrill],0)) ??
      lowRisingCatch.keys(self,opponent,map,tick,previous,events);
    if (risingCatch!==null) {
      if (self.grounded && risingCatch.includes('Z')) {
        if (!opponent.grounded && canBreakWithIronBody(opponent))
          landingRead={target:opponent.id,until:tick+30};
        incomingPressure=0;
        nextCatch=tick+30;
      }
      return risingCatch;
    }
    const step=frozenRimKeys(self,opponent,map);
    if (step!==null) return step;
    const spike=advantage?.protected || advantage?.groundFire ? frozenSpike.reset() :
      frozenSpike.keys(self,opponent,map,tick,previous,
        ()=>attackKey([shadowStep],self.manaBreak.minimumCharge));
    if (spike!==null) {
      if (spike.includes('Z')) {
        if (self.grounded && !opponent.grounded && canBreakWithIronBody(opponent))
          landingRead={target:opponent.id,until:tick+30};
        incomingPressure=0;
        nextCatch=tick+30;
      }
      return spike;
    }
    // The landing jab after a close downward slash earns MP. A rising
    // slash can leave too little stagger for Drill by the time RF lands.
    // Keep the quicker Weapon Crash available when Iron Body is down.
    if (bladeLanded && (self.vy<0 || canCleanse) && self.awakening?.remaining>0 &&
        opponent.professionId==='LK' && opponent.grounded && /^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(opponent.state) &&
        self.facing===Math.sign(opponent.x-self.x) && Math.abs(self.x-opponent.x)<=105 &&
        Math.abs(self.z-opponent.z)<35 && !opponent.superArmor) incomingPressure=0;
    if (hurt || lastIncoming === tick || tick - lastAirBlade > 75 || opponent.knockdown?.activated ||
        !opponent.state.startsWith('RSI_DAMAGE_') || opponentDown || opponent.invincible ||
        opponent.forceInvincible > 0 || opponent.superArmor || opponent.manaBreak?.pendingDown) airBladeHits = 0;
    if (dashBladePickup && (tick>dashBladePickup.until || opponent.stateSerial!==dashBladePickup.serial ||
        hurt || lastIncoming===tick)) dashBladePickup = null;
    if (fallingDashPickup && (tick>fallingDashPickup.until || opponent.stateSerial!==fallingDashPickup.serial ||
        hurt || lastIncoming===tick || opponent.grounded || opponent.hp<=0 || opponent.superArmor ||
        opponent.invincible || opponent.forceInvincible>0 || opponent.skillId!=null ||
        opponent.manaBreak?.pendingDown || opponent.manaBreak?.active || opponent.knockdown?.activated)) fallingDashPickup = null;
    if (opponentThreat && threatSerial !== opponent.stateSerial) {
      threatSerial = opponent.stateSerial;
      threatSince = tick;
      repeatedAttack = lastAttack === opponent.state ? Math.min(3, repeatedAttack + 1) : 0;
      lastAttack = opponent.state;
    } else if (!opponentThreat && threatSerial !== null) {
      if (lastIncoming < threatSince && tick - threatSince >= 5) punishUntil = tick + 14;
      threatSerial = null;
    }

    if (walkIntercept?.step) {
      const r=walkIntercept,age=tick-r.start;
      if (r.id!==opponent.id || age>11 || self.skillId!=null || self.inputLock || self.worldStop ||
          self.hitStop || hurt || self.facing!==r.dir || direction!==r.dir || Math.abs(dz)>25 ||
          opponent.grounded || opponent.state!=='RSI_JUMP_UP' || opponent.invincible || opponent.superArmor ||
          opponent.skillId!=null || self.buffControls?.attackBlock || self.buffControls?.jumpBlock ||
          self.buffControls?.dashBlock) walkIntercept=null;
      else if (age===1 && self.state==='RSI_WAIT') return [forward];
      else if (age===2 && self.state==='RSI_DASH') return [forward,'UP'];
      else if (age<=4 && self.state==='RSI_DASH_JUMP') return ['DOWN'];
      else if (age<=6 && self.grounded) return [forward,'UP'];
      else if (self.state==='RSI_JUMP_UP' && !self.canNotAttackTime) {
        if (height>165 && age<11) return [forward];
        walkIntercept=null;
        if (height>40 && height<=180 && distance<260) {
          rampCatch={id:r.id,dir:r.dir,until:tick+64};
          return [forward,'Z'];
        }
      } else walkIntercept=null;
    }
    if (walkIntercept) {
      const r=walkIntercept, age=tick-r.start;
      if (opponent.id!==r.id || hurt || self.skillId!=null || self.grounded ||
          self.hitStop || self.inputLock || self.worldStop || self.canNotAttackTime>0 ||
          self.buffControls?.attackBlock || self.facing!==r.dir || Math.abs(dz)>25 ||
          opponent.superArmor || opponent.invincible || opponent.forceInvincible>0 ||
          opponent.skillId!=null || opponent.manaBreak?.pendingDown) walkIntercept=null;
      else if (r.slash!=null) {
        if (self.state==='RSI_JUMP_COMBO_Z' && tick-r.slash<18) return ['DOWN'];
        walkIntercept=null;
      } else if (age>8 || self.state!=='RSI_JUMP_UP' || opponent.grounded ||
          opponent.state!=='RSI_DASH_JUMP' || opponent.vx*r.dir>=0 || direction!==r.dir)
        walkIntercept=null;
      else {
        if (distance>455) return [forward];
        r.slash=tick;
        return ['DOWN','Z'];
      }
    }

    // A high dash cut can launch LK clear of an overhanging platform.
    // Release the run early enough for standing Z before dash Z overshoots.
    if (fallingDashPickup && opponent.professionId==='LK' && self.awakening?.remaining>0 &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && opponent.wayOfSword?.state!==-2 &&
        self.grounded && self.facing===direction && self.lineId!=null &&
        self.lineId===opponent.lastTouchLineId && Math.abs(dz)<30 && !self.hitStop &&
        !self.worldStop && !self.inputLock && !self.buffControls?.dashBlock && !self.buffControls?.inputBlock) {
      if (!fallingDashPickup.high && self.state==='RSI_DASH_JUMP_LANDING' &&
          height>340 && height<445 && distance>=270 && distance<=335 &&
          opponent.vy<0 && projectedFallHeight(height,opponent.vy,18/60)>100) {
        const deck=map?.lines?.find(l=>l.lineId===self.lineId);
        if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8 &&
            Math.abs(deck.end[2]-deck.start[2])<30 &&
            [0,100,235].every(d=>surfaceBelow(map,opponent.x+direction*d,opponent.y+25,opponent.z,25)===deck))
          fallingDashPickup.high=true;
      }
      if (fallingDashPickup.high) {
        if (self.state==='RSI_DASH_JUMP_LANDING') return [forward];
        if (self.state==='RSI_DASH') return distance>245?[forward]:[];
        const hit=projectedFallHeight(height,opponent.vy,6/60);
        if (self.state==='RSI_DASH_END' && hit>145) return [];
        if (distance<=225 && hit>0 && hit<=145 && !previous.includes('Z') &&
            self.canNotAttackTime<=0 && ['RSI_WAIT','RSI_DASH_END'].includes(self.state)) {
          fallingDashPickup=null;
          return ['Z'];
        }
      }
    }
    // Only an actual Annihilation burst can justify cancelling ZZXX.
    // The command advances its clock before checking for a skill. Waiting
    // for the ordinary cast indicator here can lose the frame to the wind.
    if (opponent.professionId==='GM' && opponent.state==='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE' &&
        opponent.animationTime<.05 && opponent.superArmor && self.state==='RSI_COMBO_ZZXX' &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        self.facing===direction && Math.hypot(dx,dz)<180 && !self.hitStop && !self.inputLock &&
        !self.worldStop && !self.superArmor && !self.invincible && self.skillId==null) {
      const strike=combatProfile?.(self)?.states?.[self.state];
      const end=strike?.raw?.SKILL_CANCEL_AFTER;
      if (end>0 && self.animationTime<=end && self.animationTime+actionAnimationSpeed(self,strike)/60>end) {
        const front=retreatArc(map,self,direction)?.reach;
        const reverse=front<940 && retreatArc(map,self,-direction)?.reach>=1200;
        const slot=self.loadout.findIndex(entry=>entry?.skillId===shadowStep);
        const step=slot>=0 && skillAvailability(slot);
        const reserve=self.mp>=self.manaBreak.minimumCharge ? self.manaBreak.minimumCharge : 0;
        const rebound=!reverse && burstSpring(self,map,front);
        if ((front>=940 || reverse || rebound) && step && step.mode==='cast' &&
            (step.available || step.reason==='state-or-ground-condition') && step.mpCost>0 &&
            self.mp-step.mpCost>=reserve && step.cooldownRemaining<=0 && !previous.includes(step.key)) {
          const deck=rebound?.landing;
          if (deck && deck.end[0]-deck.start[0]>=1200) burstPerch={line:deck.lineId,
            dir:-direction,mid:(deck.start[0]+deck.end[0])/2,until:tick+330};
          burstSlideAt=reverse ? tick+3 : null;
          nextShadow=tick+65;
          combo.reset();
          return [forward,step.key];
        }
      }
    }
    // Annihilation can be fully charged before the last X connects.
    // A jab after ZZX can still be cancelled on the actual burst.
    if (confirmedZzx && self.state==='RSI_COMBO_ZZX' && self.grounded &&
        opponent.professionId==='GM' && opponent.wayOfSword?.state===-2 &&
        opponent.manaBreak?.charge>=75 && opponent.grounded &&
        /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(opponent.state) &&
        self.lineId!=null && self.lineId===opponent.lineId && self.facing===direction &&
        distance<115 && Math.abs(height)<20 && Math.abs(dz)<30 &&
        retreatArc(map,self,direction)?.reach>=940 &&
        affordable(self,[shadowStep],self.manaBreak.minimumCharge)) {
      combo.reset();
      burstJab={serial:opponent.stateSerial,line:self.lineId,until:tick+38};
    }
    if (burstJab) {
      if (tick>burstJab.until || hurt || !self.grounded || !opponent.grounded ||
          self.lineId!==burstJab.line || opponent.lineId!==burstJab.line ||
          self.facing!==direction || self.skillId!=null ||
          opponent.forceInvincible>0 || distance>270 || Math.abs(dz)>40) burstJab=null;
      else if (self.state==='RSI_COMBO_Z' && opponent.state==='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE' &&
          opponent.superArmor && opponent.animationTime<.05 && !self.hitStop && !self.inputLock && !self.worldStop) {
        const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
        if (step && !previous.includes(step) && retreatArc(map,self,direction)?.reach>=780) {
          burstJab=null;
          nextShadow=tick+65;
          return [forward,step];
        }
      } else if (opponent.stateSerial!==burstJab.serial || opponent.superArmor || opponent.invincible) burstJab=null;
      else if (self.state==='RSI_COMBO_ZZX') return [];
      else if (self.state==='RSI_WAIT' && !previous.includes('Z')) return ['Z'];
    }
    const boltRetreat=boltWakeupExit(self,opponent,map,tick-lastBolt,previous,opponentDown);
    if (boltRetreat) return boltRetreat;
    const pass=guardEscape(self,opponent,map,previous,skillAvailability);
    if (pass) {
      armoredReturn.guardPass(tick);
      coreExit.arm(tick);
      guardReply.arm(tick);
      breakHeld=false;
      armoredDash.reset();
      combo.reset();
      pressureHits=0;
      nextShadow=tick+65;
      return pass;
    }
    // Iron Body can be followed immediately by Awakening while Raven
    // lands. Start the invincible step before the screen stop freezes
    // the first walk frame, with a supported exit away from the knight.
    // Annihilation burst after a confirmed jab can launch Raven before
    // he can walk away. A step cancel inherits his attack direction.
    if (opponent.professionId==='GM' && opponent.state==='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE' &&
        opponent.animationTime<.04 && opponent.superArmor && self.state==='RSI_COMBO_Z' && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && self.facing===direction &&
        Math.hypot(dx,dz)<=145 && !self.hitStop && !self.inputLock && !self.worldStop &&
        !self.superArmor && !self.invincible && self.skillId==null) {
      const [ax,,az]=lineMotionBasis(self,map).direction;
      const ahead=d=>surfaceBelow(map,self.x+direction*ax*d,self.y+30,self.z+direction*az*d,25);
      const landing=ahead(780);
      const safe=normalFloor(landing) && ahead(850)===landing &&
        self.y-landing.start[1]>=180 && self.y-landing.start[1]<=500;
      const evade=safe && affordable(self,[shadowStep],self.manaBreak.minimumCharge);
      if (evade && !previous.includes(evade)) {
        burstReturn={map,landing,dir:-direction,start:tick};
        return [forward,evade];
      }
    }
    const knightStop=opponent.professionId==='LK' && opponent.state==='RSI_HYPER_MODE' &&
      (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_DASH_JUMP_LANDING' ||
       self.state==='RSI_DASH' && self.facing===-direction && self.vx*direction<0);
    // Once GM's counter actually triggers, the impact comes before
    // a walking retreat can clear it. Step through her only when
    // retreating would put RF over the edge.
    const ejection=opponent.professionId==='GM' && opponent.state==='ESI_SA_A_EL_ENDURANCE_POWER_ACTIVE_MEMO' &&
      (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && distance<=180 &&
      opponent.facing===-direction && opponent.animationTime<.10;
    if (opponent.superArmor && (knightStop || ejection) &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        self.skillId==null && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.invincible && !self.superArmor && !self.manaBreak?.active && !self.manaBreak?.pendingDown &&
        distance>0 && distance<300 && Math.abs(height)<80 && Math.abs(dz)<50) {
      const room=retreatArc(map,self,-direction)?.reach??0;
      const exit=room>=(ejection?900:600)?-direction:
        ejection && retreatArc(map,self,direction)?.reach>=1100?direction:0;
      const reserve=self.manaBreak.minimumCharge;
      const step=exit && affordable(self,[shadowStep],self.mp>=reserve?reserve:0);
      if (step && !previous.includes(step)) {
        nextShadow=tick+65;
        return [exit>0?'RIGHT':'LEFT',step];
      }
    }
    if (canStepThroughCrash(self,opponent,map,events,advantage)) {
      const step=attackKey([shadowStep],self.manaBreak.minimumCharge);
      if (step && !previous.includes(step)) {
        nextShadow=tick+65;
        return [forward,step];
      }
    }
    if (!previous.includes('UP') && paidDashReply(self,opponent,map,advantage)==='jump') return ['UP'];
    const dropReply=paidDropReply(self,opponent,map,advantage);
    if (dropReply) {
      const key=attackKey([dropReply==='step'?shadowStep:megaDrill],self.manaBreak.minimumCharge);
      if (key && !previous.includes(key)) {
        if (dropReply==='step') nextShadow=tick+65;
        return [key];
      }
    }
    if (advantage?.paid && !advantage.groundFire && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0) {
      const turn=shortStepReturn(self,opponent,map,direction,distance,height,dz,previous,forward,advantage);
      if (turn) return turn;
    }
    if (sawPaidBreak && opponent.professionId==='LK' && !opponent.grounded &&
        !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
        !opponent.manaBreak?.pendingDown && !opponent.manaBreak?.active && !opponent.knockdown?.activated &&
        self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 && self.canNotAttackTime<=0 &&
        lastOutgoing>lastIncoming && tick-lastOutgoing<45) {
      if (tick-lastBolt<42 && opponent.state==='RSI_DAMAGE_AIR_SMALL') {
        const jab=slopeBoltPickup(self,opponent,map,previous);
        if (jab!==null) return jab;
      }
      const blade=risingShelfBlade(self,opponent,map,previous);
      if (blade!==null) return blade;
    }
    if (tick>=nextCatch) {
      const catchSkill=paidRampCatch(self,opponent,map,advantage,height);
      const key=catchSkill && affordable(self,[catchSkill==='bolt'?chargedBolt:xCrash],self.manaBreak.minimumCharge,advantage.paid);
      if (key && !previous.includes(key)) {
        nextCatch=tick+45;
        return [key];
      }
    }
    const bait=rampBait.keys(self,opponent,map,advantage,direction,distance,height,
      ()=>affordable(self,[xCrash],self.manaBreak.minimumCharge,advantage.paid));
    if (bait!==null) return bait;
    const refuge=riseRefuge.keys(self,opponent,map,tick,previous,canFeint);
    if (refuge!==null) return refuge;
    const spacing=standupSpacing.keys(self,opponent,map,tick,previous,canFeint);
    if (spacing!==null) return spacing;
    const ironMove=ironSpacing.keys(self,opponent,map,tick,previous,()=>attackKey([chargedBolt],0));
    if (ironMove!==null) return ironMove;
    const ascent=armorAscent.keys(self,opponent,map,tick,previous,advantage?.paid && !advantage.groundFire,
      events.some(e=>e.type==='skillStarted' && e.actorId===opponent.id && e.skillId===21218),
      ()=>attackKey([shadowStep],self.manaBreak.minimumCharge));
    if (ascent!==null) return ascent;
    const crestExitKeys=crestExit.keys(self,opponent,map,tick,previous);
    if (crestExitKeys!==null) return crestExitKeys;
    const springKeys=springRetreat.keys(self,opponent,map,tick,previous,
      ()=>approach(self,opponent,map,direction,distance,height));
    if (springKeys!==null) return springKeys;
    const exit=linkedExit.keys(self,opponent,map,tick,previous,()=>
      attackKey([shadowStep],self.mp>=self.manaBreak.minimumCharge?self.manaBreak.minimumCharge:0));
    if (exit!==null) return exit;
    const slip=armoredReturn.keys(self,opponent,map,tick,previous);
    if (slip!==null) return slip;
    const response=guardReply.keys(self,opponent,map,tick,previous,!airBladeHits && advantage,
      ()=>affordable(self,[megaDrill],self.manaBreak.minimumCharge,advantage.budget));
    if (response!==null) return response;
    // A funded knight can turn off a wall and screen-stop a running Z.
    // Meet the visible turn with X Crash while the dash is still starting.
    if (opponent.professionId==='LK' && !advantage?.protected && !advantage?.groundFire &&
        self.state==='RSI_DASH' && self.grounded && self.facing===direction &&
        opponent.state==='RSI_DASH' && opponent.grounded && opponent.facing===-direction &&
        opponent.animationTime<=.08 && !opponent.superArmor && !opponent.invincible &&
        !(opponent.forceInvincible>0) && opponent.skillId==null && opponent.mp>=100 &&
        self.lineId!=null && self.lineId===opponent.lineId && Math.abs(height)<15 &&
        Math.abs(dz)<25 && distance>=315 && distance<=465 && tick>=nextCatch) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const wall=direction>0?floor?.nextLine:floor?.beforeLine;
      if (wall===-2 && normalFloor(floor) &&
          Math.abs(opponent.x-floor[direction>0?'end':'start'][0])<=65) {
        const crash=attackKey([xCrash],self.hp<=self.hpMax*.32?self.manaBreak.minimumCharge:0);
        if (crash && !previous.includes(crash)) {
          nextCatch=tick+45;
          return [crash];
        }
      }
    }
    const shadowCounter=paidShadowReturn(self,opponent,map,previous,advantage);
    if (shadowCounter!==null) return shadowCounter;
    const climb=wakeupClimb.keys(self,opponent,map,tick,previous);
    if (climb!==null) {
      armoredDash.reset();
      combo.reset();
      return climb;
    }
    const pitKeys=pitFootwork.keys(self,opponent,map,tick,previous,advantage);
    if (pitKeys!==null) return pitKeys;
    if (STANDUP_INPUT_STATES.has(self.state)) {
      armoredDash.reset();
      combo.reset();
      breakHeld = false;
      if (opponent.superArmor) return armorRetreatKeys(self, opponent, map, previous);
      if (distance < 170 && Math.abs(height) < 95) return ['X'];
      // Rolling off the deck loses the protection before the opponent's screen stop.
      if (distance <= 420 && canHoldDeckAgainstChargedBolt(self,opponent,map,direction)) return ['Z'];
      const sharesGround = self.grounded && opponent.grounded && self.lineId === opponent.lineId;
      const floor = !paidKnockdown && sharesGround && self.facing === direction &&
        map?.lines?.find(line=>line.lineId === self.lineId);
      if (normalFloor(floor) && floor.end[0] > floor.start[0] && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
          Math.abs(floor.end[2]-floor.start[2]) <= 25) {
        const [edge,back] = direction > 0 ? [floor.end[0],floor.start[0]] : [floor.start[0],floor.end[0]];
        // A natural knockdown near the pit can lead to an unsafe forward roll.
        // Back away while the same deck can support the full retreat.
        if ((edge-self.x)*direction < standupRollRunway && bungeeBeyondEdge(map,floor,direction))
          return (self.x-back)*direction >= standupRollRunway ? [direction > 0 ? 'LEFT' : 'RIGHT'] : [];
      }
      return [forward];
    }
    if (recovering || self.manaBreak.pendingDown || self.manaBreak.active) {
      armoredDash.reset();
      combo.reset();
      breakHeld = false;
      return [];
    }
    const armoredRush = self.superArmor && self.state === 'RSI_OVER_TAKER_DASH_COMBO_ZX';
    if (hurt || (lastIncoming === tick && !armoredRush) ||
        (breakHeld && tick - lastIncoming < 18 && opponentThreat && distance < 220)) {
      armoredDash.reset();
      combo.reset();
      pressureHits = 0;
      // At the knockdown cap, LK's next standing jab can already end this
      // string. Resume the usual break decision if the attacker switches moves.
      const naturalDown = opponent.professionId === 'LK' && self.grounded && self.hp > self.hpMax * .25 &&
        self.knockdown?.max > 0 && self.knockdown.now >= self.knockdown.max &&
        /^RSI_DAMAGE_(SMALL|BIG)_/.test(self.state) && opponent.skillId == null && /^RSI_COMBO_Z{1,3}$/.test(opponent.state);
      // Start the half-second hold after a heavy hit while there is still time to charge.
      const heavyHit = self.hp <= .45 * self.hpMax && self.mp >= self.manaBreak.minimumCharge + 30 &&
        self.knockdown?.now < .8 * self.knockdown?.max && events.some(event=>
          event.type==='hit' && event.actorId===opponent.id && event.targetId===self.id &&
          !event.guarded && !event.countered && event.amount >= .03 * self.hpMax);
      // A confirmed Armor Break in a sustained LK string is a cue to start the
      // hold before the defense debuff extends the damage taken on later jabs.
      const armorBreakPressure = opponent.professionId === 'LK' &&
        self.mp >= self.manaBreak.minimumCharge + 50 && incomingPressure >= 3.5 &&
        self.knockdown?.now < .75 * self.knockdown?.max && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId && distance <= 165 &&
        Math.abs(height) <= 55 && Math.abs(dz) <= 45 &&
        events.some(event=>event.type === 'skillStarted' && event.actorId === opponent.id &&
          event.skillId === knightArmorBreak);
      // A spike can reset knockdown while leaving room for the next string.
      // Start charging on the confirmed reset, before the landing pickup.
      const ravenLoop = opponent.professionId === 'RF' && incomingPressure >= 3.5 &&
        self.mp >= self.manaBreak.minimumCharge + 30 && self.hp >= self.hpMax * .55 &&
        self.hp / self.hpMax - opponent.hp / opponent.hpMax >= .15;
      const knightCanExtend = opponent.mp >= (opponent.wayOfSword?.state === 2 ? 70 : 100);
      const knightLoop = opponent.professionId === 'LK' && knightCanExtend && incomingPressure >= 5 &&
        self.mp >= self.manaBreak.minimumCharge + 5;
      const loopSpike = (ravenLoop || knightLoop) &&
        self.state === 'RSI_DAMAGE_AIR_DOWN' && self.knockdown.now < .2 * self.knockdown.max && self.lastTouchLineId != null &&
        self.lastTouchLineId === opponent.lastTouchLineId && Math.abs(dz) < 45 &&
        events.some(event=>event.type==='hit' && event.actorId===opponent.id && event.targetId===self.id &&
          event.origin?.state==='RSI_JUMP_COMBO_X' && event.amount>0 && !event.guarded && !event.countered);
      // A long falling catch leaves room for ZZZ before another dash X.
      // Begin the hold as the air X starts. Waiting for impact can leave
      // the gauge one to four active ticks short on the next launcher.
      const spikeWindup = !breakHeld && knightLoop && self.state==='RSI_DAMAGE_AIR_FALL' &&
        opponent.state==='RSI_JUMP_COMBO_X' && opponent.animationTime<=.04 &&
        self.mp>=self.manaBreak.minimumCharge+20 && self.mp<self.mpMax*.45 &&
        self.knockdown.now>=self.knockdown.max*.2 && !self.knockdown.activated &&
        self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lastTouchLineId &&
        Math.abs(dz)<35 && height> -280 && height< -210 && opponent.facing===-direction &&
        distance>=115 && distance<=165 && !self.hitStop && !self.worldStop && !self.superArmor;
      const floor = (loopSpike || spikeWindup) && map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
      const canRepeat = normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) < 12 &&
        (opponent.facing > 0 ? floor.end[0]-self.x : self.x-floor.start[0]) >= (spikeWindup ? 1200 : 450);
      if (naturalDown || self.manaBreak.noDetonation || self.buffControls?.manaBreakBlock) breakHeld = false;
      else if (wantsManaBreak(self) || heavyHit || armorBreakPressure || canRepeat ||
          anticipateGmLoop(self,opponent) || prepareKnightJabBreak(self,opponent) || anticipateKnightFollowup(self,opponent) ||
          breakRetap.anticipate(self,opponent,map,tick)) breakHeld = true;
      const hold = self.manaBreak.holdIntent?.z ?? 0;
      const impact=breakHeld?impactHold.keys(self,opponent,map,tick,previous):impactHold.reset();
      if (impact!==null) return impact;
      if (breakHeld && previous.includes('Z') && breakRetap.release(self,opponent,map,tick)) return [];
      if (breakHeld && previous.includes('Z') && rearmAtKnightLedge(self,opponent,map,hold)) return [];
      if (breakHeld && previous.includes('Z') && rearmRavenAgainstKnight(self,opponent)) return [];
      if (breakHeld && previous.includes('Z') && retapRfBreak(self,opponent,map)) return [];
      if (breakHeld && (rearmOnKnightDrop(self,opponent,hold) || rearmAfterImpact(self,opponent,hold,map))) return [];
      // Reset a partial hold after a trailing X Crash hit from the upper deck.
      // The next sample starts a fresh charge while the caster descends.
      if (breakHeld && self.hp >= self.hpMax*.65 && self.mp >= self.manaBreak.minimumCharge + 35 &&
          self.manaBreak.charge === 0 && hold >= .15 && hold <= .24 &&
          self.grounded && opponent.grounded && self.lineId != null && opponent.lineId != null &&
          self.lineId !== opponent.lineId && opponent.state === 'RSI_WALK' && opponent.skillId == null &&
          height >= 265 && height <= 360 && distance >= 225 && distance <= 370 && Math.abs(dz) <= 40 &&
          events.some(event=>event.type === 'hit' && event.actorId === opponent.id && event.targetId === self.id &&
            (event.skillId ?? event.origin?.skillId) === xCrash && event.amount > 0 && !event.guarded && !event.countered)) return [];
      // Do not schedule a second release from the same jab in hit stop.
      if (breakHeld && !breakRetap.justReleased(tick) && openingPulse.release(self,opponent,tick)) return [];
      return breakHeld ? openingPulse.hold(self,opponent,tick) : [];
    }
    breakHeld = false;
    if (canAct && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0) {
      const crossing = navigation.portalKeys(self,opponent,map,previous);
      if (crossing !== null) return crossing;
    }
    // A deep jump Z lets LK land and roll before Raven. Close the gap on
    // foot, slash early in the rise and dive immediately. Only the confirmed
    // stagger allows a landing jab. A change of lane or protection ends it.
    if (assaultPickup) {
      const {start, floor, y, launch, contact} = assaultPickup;
      if (tick-start > 44 || lastIncoming >= start || self.facing !== direction || Math.abs(dz)>40 ||
          opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
          opponent.manaBreak?.pendingDown || opponent.knockdown?.activated || opponentDown ||
          !opponent.state.startsWith('RSI_DAMAGE_') || (self.grounded && self.lineId !== floor)) {
        assaultPickup = null;
      } else if (self.state === 'RSI_WALK' && opponent.stateSerial === launch) {
        return distance < 180 && tick-start < 3 ? [forward] : [forward,'UP'];
      } else if (self.state === 'RSI_JUMP_UP' && opponent.stateSerial === launch) {
        return [forward,'DOWN','Z'];
      } else if (self.state === 'RSI_JUMP_COMBO_Z') {
        return self.y < y+90 && self.vy>0 ? [forward,'DOWN'] : ['DOWN'];
      } else {
        assaultPickup = null;
        if (contact != null && contact === opponent.stateSerial && self.grounded && opponent.grounded &&
            opponent.lineId === floor && ['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state) &&
            distance <= 260 && Math.abs(height) < 45 && !previous.includes('Z')) return ['Z'];
      }
    }
    const crestRetreatKeys = crestRetreat.keys(self,opponent,map,tick,previous);
    if (crestRetreatKeys !== null) return crestRetreatKeys;
    const diveTurn = turnFromFundedDive(self,opponent,map,direction,distance,height,dz);
    if (diveTurn !== null) return diveTurn;
    // Prepare the escape while the Knight is still approaching. Once a
    // screen stop begins it is too late to turn a wall-facing Shadow Step.
    if (self.state === 'RSI_WAIT' && self.grounded && self.facing === -direction &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        opponent.professionId === 'LK' && opponent.superArmor && opponent.facing === -direction &&
        (opponent.state === 'RSI_DASH' || opponent.state === 'RSI_DASH_JUMP') &&
        distance >= 480 && distance <= 1200 && Math.abs(height) <= 150 && Math.abs(dz) <= 45 &&
        atArenaFloorEnd(self, map, self.lineId, self.facing) && affordable(self,[shadowStep],0))
      return [forward];
    // A platform drop can enter Charged Bolt's vertical hitbox before the
    // screen stop. Read the cast on its first sample while Shadow Step is legal.
    if (opponent.professionId === 'RF' && opponent.skillId === chargedBolt &&
        opponent.animationTime <= 1/120 && opponent.grounded &&
        !self.grounded && self.state === 'RSI_JUMP_DOWN' && self.animationTime <= .1 &&
        self.vy <= 0 && self.lineId != null && self.lineId !== opponent.lineId &&
        self.lastTouchLineId === opponent.lineId && self.facing === opponent.facing &&
        -dx*opponent.facing >= 0 && distance <= 95 && height >= -225 && height <= -95 &&
        Math.abs(dz) <= 35 && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        !self.invincible && !self.buffControls?.inputBlock &&
        events.some(event=>event.type==='skillStarted' && event.actorId===opponent.id && event.skillId===chargedBolt)) {
      const floor = map?.lines?.find(line=>line.lineId===opponent.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
          self.x >= floor.start[0] && self.x <= floor.end[0]) {
        const minimum = self.manaBreak.minimumCharge;
        const reserve = self.hp <= self.hpMax*.32 || self.mp >= minimum ? minimum : 0;
        const dodge = affordable(self,[shadowStep],reserve);
        if (dodge && !previous.includes(dodge)) return [dodge];
      }
    }
    // A protected knight can accelerate as soon as the drop animation changes
    // to dash jump. Leave the lower lane before its first slash.
    if (canStepAwayFromKnightDrop(self,opponent,map,distance,height,dz)) {
      const dodge = affordable(self,[shadowStep],self.manaBreak.minimumCharge);
      if (dodge && !previous.includes(dodge)) return [dodge];
    }
    // Leave a protected drop from behind while the lower deck still has room.
    if (canWalkOutOfProtectedKnightDrop(self,opponent,map,height,dz)) {
      const breakCost = self.manaBreak.minimumCharge;
      const reserve = self.hp <= self.hpMax*.32 || self.mp >= breakCost ? breakCost : 25;
      const dodge = affordable(self,[shadowStep],reserve);
      if (dodge && !previous.includes(dodge)) return [dodge];
    }
    // Turn the first rising step downhill while the visible cast still
    // permits airborne Shadow Step to establish protection.
    if (opponent.professionId === 'LK' && opponent.skillId === mortalBlow &&
        opponent.animationTime <= 1/120 && opponent.grounded &&
        self.lastTouchLineId != null && self.lastTouchLineId === opponent.lineId &&
        !self.grounded && self.state === 'RSI_JUMP_UP' && self.animationTime <= .045 &&
        self.vy >= 1300 && self.facing === direction && self.vx*direction >= 350 &&
        opponent.facing === -direction && opponent.vx*opponent.facing >= 550 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        !self.invincible && !self.buffControls?.inputBlock &&
        distance >= 195 && distance <= 330 && Math.abs(height) <= 65 && Math.abs(dz) <= 35 &&
        events.some(event=>event.type === 'skillStarted' && event.actorId === opponent.id && event.skillId === mortalBlow) &&
        hasDownhillShadowStepExit(self,map,-direction)) {
      const minimum = self.manaBreak.minimumCharge;
      const dodge = affordable(self,[shadowStep],self.mp >= minimum ? minimum : 0);
      if (dodge && !previous.includes(dodge)) return [direction > 0 ? 'LEFT' : 'RIGHT',dodge];
    }
    // The cast becomes visible before its screen stop. Shadow Step can still
    // move RF out of the hit at this point, even when LK is armored.
    if (opponent.professionId === 'LK' && knightScreenStops.has(opponent.skillId) && opponent.animationTime <= .10 &&
        self.grounded && canAct && self.worldStop <= 0 && self.inputLock <= 0 &&
        self.hitStop <= 0 && Math.abs(height) < 190 && Math.abs(dz) < 105 &&
        (distance < 720 || canStepOutOfMortalBlow(self,opponent,map,direction,distance,height,dz)) &&
        (opponent.facing === -direction || distance < 90)) {
      const dodge = affordable(self, [shadowStep], 0);
      if (dodge && !previous.includes(dodge)) return [dodge];
    }
    // If GM lands before Crash, the shelf supports a roll or a charge.
    // Let the roll pass, and step only after seeing a charge start.
    if (crashRead && tick<=crashRead.until && crashRead.target===opponent.id &&
        self.grounded && opponent.grounded && self.facing===direction && opponent.facing===-direction &&
        self.skillId==null && !self.worldStop && !self.hitStop && !self.inputLock && !self.invincible &&
        distance>=320 && distance<=500 && Math.abs(dz)>=175 && Math.abs(height)<5) {
      if (opponent.state==='RSI_JUMP_LANDING' && self.state==='RSI_JUMP_LANDING') {
        nextCatch=tick+3;
        return [];
      }
      const start=events.find(e=>e.type==='skillStarted' && e.actorId===opponent.id);
      if (start?.skillId===dodgeAndSlash || start?.skillId===drasticCharge) nextCatch=tick+60;
      if (start?.skillId===drasticCharge && opponent.skillId===drasticCharge && opponent.animationTime<=1/120) {
        const dodge=affordable(self,[shadowStep],0);
        if (dodge && !previous.includes(dodge)) return [dodge];
      }
    }
    // A Drastic Charge from behind can hit on its first visible sample.
    // Continue out of the rush before giving up the Mana Break reserve.
    if (opponent.professionId === 'GM' && opponent.skillId === drasticCharge && opponent.animationTime <= 1/120 &&
        self.state === 'RSI_DASH' && self.grounded && opponent.grounded && self.lineId != null &&
        self.lineId === opponent.lineId && self.facing === -direction && opponent.facing === -direction &&
        opponent.vx*opponent.facing >= 650 && distance >= 65 && distance <= 145 &&
        Math.abs(height) < 40 && Math.abs(dz) < 40 && self.hitStop <= 0 && self.worldStop <= 0 &&
        self.inputLock <= 0 && !self.invincible &&
        events.some(event=>event.type==='skillStarted' && event.actorId===opponent.id && event.skillId===drasticCharge) &&
        hasFlatRunway(self,map)) {
      const dodge = affordable(self,[shadowStep],self.manaBreak.minimumCharge);
      if (dodge && !previous.includes(dodge)) return [dodge];
    }
    // A launch can carry Raven directly into Sonic Blade. Step back over
    // the spring on actual startup if there is room on the launch side.
    if (opponent.professionId==='GM' && opponent.skillId===grandMasterSonicBlade &&
        opponent.animationTime<=1/120 && opponent.grounded && opponent.facing===-direction &&
        self.state==='RSI_JUMP_UP' && !self.grounded && self.skillId==null &&
        self.facing===direction && self.vy>2600 && self.vx*direction>0 &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.invincible &&
        height>=20 && height<=125 && distance>=80 && distance<=220 && Math.abs(dz)<25) {
      const pad=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
      const edge=pad && (direction>0?pad.end:pad.start);
      if (pad && isJumpPlatform(pad) && Math.abs(self.x-edge[0])<25 &&
          self.y-edge[1]>410 && self.y-edge[1]<620 &&
          Math.abs(self.z-edge[2])<25 && Math.abs(pad.start[2]-pad.end[2])<25 && pad.end[0]-pad.start[0]>950 &&
          Math.abs(pad.start[1]-pad.end[1])<8 &&
          !surfaceBelow(map,self.x-direction*800,self.y+25,self.z,25)) {
        const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
        if (step && !previous.includes(step)) return [direction>0?'LEFT':'RIGHT',step];
      }
    }
    // The trailing hitbox can outlive Sonic Blade's cast. A follow-up
    // Z breaks invulnerability and only travels farther away from GM.
    if (self.state==='RSI_SI_A_RF_SHADOW_STEP' && self.invincible && !self.grounded &&
        self.facing!==direction && opponent.professionId==='GM' &&
        isJumpPlatform(map?.lines?.find(l=>l.lineId===self.lastTouchLineId))) return [];
    // React on Sonic Blade's first visible sample, before its stop prevents a new cast.
    if (opponent.professionId === 'GM' && opponent.skillId === grandMasterSonicBlade && opponent.animationTime <= 1/120 &&
        self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !self.invincible &&
        Math.abs(height) < 45 && map?.lines?.length) {
      const [lx,ly,lz] = lineMotionBasis(self,map).direction;
      const along = dx*lx + height*ly + dz*lz;
      const towardBlade = Math.sign(along);
      const gap = Math.abs(along);
      const outward = self.state === 'RSI_DASH' && self.facing === -towardBlade && self.vx*self.facing >= 650;
      const closeCross = self.state === 'RSI_JUMP_LANDING' && self.facing === towardBlade && gap <= 105;
      if ((outward || closeCross) && gap >= 45 && gap <= 330 && towardBlade === -opponent.facing &&
          Math.abs(dz*lx-dx*lz) < 48 && hasShadowStepLanding(self,map)) {
        const reserve = self.hp <= self.hpMax*.32 ? self.manaBreak.minimumCharge : 0;
        const dodge = affordable(self,[shadowStep],reserve);
        if (dodge && !previous.includes(dodge)) return [dodge];
      }
    }
    // Critical Dive locks the target two ticks after its first visible frame.
    // Use the authored lane to recognize the threat on diagonal floors too.
    if (opponent.professionId === 'GM' && opponent.skillId === criticalDive && opponent.animationTime <= .045 &&
        canAct && opponent.grounded && self.worldStop <= 0 && self.hitStop <= 0 && self.inputLock <= 0 &&
        opponent.lineId != null && (self.grounded ? self.lineId : self.lastTouchLineId) === opponent.lineId &&
        map?.lines?.length) {
      const [lx, ly, lz] = lineMotionBasis(self,map).direction;
      const along = dx*lx + height*ly + dz*lz;
      const across = dz*lx - dx*lz;
      // An advancing dash jump is still in reach. The first visible cue is
      // early enough for the airborne Shadow Step to establish protection.
      const castStarted = events.some(event => event.type === 'skillStarted' &&
        event.actorId === opponent.id && event.skillId === criticalDive);
      const airborneDodge = !self.grounded && self.state === 'RSI_DASH_JUMP' &&
        self.facing === Math.sign(along) && self.vx*self.facing >= 1050 &&
        self.vy >= 500 && self.vy <= 1200 && height <= -30 && height >= -140 &&
        Math.abs(along) >= 325 && hasFlatRunway(self,map,self.lastTouchLineId) && castStarted;
      // Up close the cast will freeze a rising RF before a directional turn can clear it.
      const closeAirborneDodge = !self.grounded && freeJumpStates.has(self.state) &&
        self.facing === Math.sign(along) && self.vx*self.facing >= 700 &&
        self.vy >= 350 && self.vy <= 1300 && height <= -32 && height >= -145 &&
        Math.abs(along) >= 55 && Math.abs(along) <= 225 && castStarted;
      if ((self.grounded || airborneDodge || closeAirborneDodge) && along*opponent.facing < -18 &&
          Math.abs(along) <= 715 && Math.abs(across) < 65) {
        const reserve = self.hp <= self.hpMax*.32 ? self.manaBreak.minimumCharge : 0;
        const dodge = affordable(self, [shadowStep], reserve);
        if (dodge && !previous.includes(dodge)) return [dodge];
      }
    }
    // The knight's committed dash Z gains ground faster than an ordinary outward dash.
    if (opponent.professionId === 'LK' && opponent.superArmor && opponent.state === 'RSI_DASH_COMBO_Z' &&
        opponent.animationTime <= .03 && self.state === 'RSI_DASH' && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId && self.facing === -direction &&
        opponent.facing === self.facing && self.vx*self.facing >= 600 && opponent.vx*self.facing >= 850 &&
        self.worldStop <= 0 && self.hitStop <= 0 && self.inputLock <= 0 && !self.invincible &&
        distance >= 250 && distance <= 425 && Math.abs(height) < 45 && Math.abs(dz) < 45 && hasFlatRunway(self,map)) {
      const reserve = self.hp <= self.hpMax*.32 ? self.manaBreak.minimumCharge : 0;
      const dodge = affordable(self, [shadowStep], reserve);
      if (dodge && !previous.includes(dodge)) return [dodge];
    }
    const rushEscape = advantage?.paid ? paidRushEscape.keys(self,opponent,map,tick,previous) : null;
    if (rushEscape !== null) return rushEscape;
    let drillKey;
    const stacked=stackedReturn.keys(self,opponent,map,tick,previous,advantage,
      () => drillKey=tick>=nextCatch && attackKey([megaDrill],self.manaBreak.minimumCharge));
    if (stacked!==null) {
      if (drillKey && stacked[0]===drillKey) nextCatch=tick+50;
      return stacked;
    }
    if (escapeShelter) {
      const {from,landing,direction,target,until,launchY,steerHeight} = escapeShelter;
      if (tick > until || !freeJumpStates.has(self.state) || self.grounded ||
          (self.lastTouchLineId !== from && self.lastTouchLineId !== landing) ||
          self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock) {
        escapeShelter = null;
      } else {
        escapeShelter.canSteer ||= self.y-launchY >= steerHeight;
        if (!escapeShelter.canSteer || (target-self.x)*direction<=0) return [];
        if (escapeShelter.turnOnly) escapeShelter=null;
        return [direction > 0 ? 'RIGHT' : 'LEFT'];
      }
    }
    const outward = -direction, awayKey = outward > 0 ? 'RIGHT' : 'LEFT';
    if (previous.includes(awayKey) && !previous.includes('UP')) {
      const upper = outerShelfAgainstArmoredChase(self,opponent,map,outward);
      if (upper) {
        const target = (outward > 0 ? upper.end[0] : upper.start[0])-outward*60;
        escapeShelter = {from:self.lineId,landing:upper.lineId,direction:outward,target,
          until:tick+45,launchY:self.y,steerHeight:0};
        return [awayKey,'UP'];
      }
    }
    if (opponent.skillId===21217 && canStepPastDownhillRoll(self,opponent,map,combatProfile)) {
      const dodge=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
      if (dodge && !previous.includes(dodge)) return [dodge];
    }
    // A direction input during landing can take the walk transition first.
    // Use a fresh vertical jump while LK's roll is still starting.
    if (opponent.professionId === 'LK' && opponent.skillId === 21217 &&
        opponent.state === 'ESSI_SI_A_ES_ROLLING' && opponent.superArmor && opponent.animationTime <= .05 &&
        (self.state === 'RSI_JUMP_LANDING' || self.state === 'RSI_WAIT') && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId && map?.lines?.length &&
        !previous.includes('UP') && !(self.canNotJumpTime > 0) && self.hitStop <= 0 &&
        self.worldStop <= 0 && self.inputLock <= 0 && !self.buffControls?.inputBlock) {
      const [lx,ly,lz] = lineMotionBasis(self,map).direction;
      const along = dx*lx + height*ly + dz*lz;
      const towardRoll = Math.sign(along);
      const gap = Math.abs(along);
      if (Math.abs(ly) < .05 && Math.abs(dz*lx-dx*lz) < 40 && opponent.facing === -towardRoll &&
          opponent.vx*opponent.facing >= 850) {
        if (self.state === 'RSI_JUMP_LANDING' && gap >= 50 && gap <= 130 && self.facing === towardRoll) return ['UP'];
        // At the end of an isolated deck, jump above the roll without running off the lip.
        if (self.state === 'RSI_WAIT' && self.facing === -towardRoll && gap >= 110 && gap <= 195) {
          const floor = map.lines.find(line=>line.lineId===self.lineId);
          const edge = towardRoll > 0 ? floor?.start : floor?.end;
          const neighbor = towardRoll > 0 ? floor?.beforeLine : floor?.nextLine;
          const room = edge ? (self.x-edge[0])*towardRoll : Infinity;
          if (normalFloor(floor) && neighbor===-1 && room >= 0 && room <= 45) {
            const target = self.x+towardRoll*300;
            const upper = map.lines.find(line=>normalFloor(line) && line.start[1]-self.y >= 170 &&
              line.start[1]-self.y <= 280 && Math.abs(line.end[1]-line.start[1]) <= 8 &&
              Math.abs(line.start[2]-self.z) <= 35 && Math.abs(line.end[2]-self.z) <= 35 &&
              [target,target+towardRoll*130].every(x=>x >= line.start[0]+20 && x <= line.end[0]-20));
            if (upper) escapeShelter={from:self.lineId,landing:upper.lineId,direction:towardRoll,target,until:tick+55,launchY:self.y,steerHeight:140};
            return ['UP'];
          }
        }
      }
    }
    // Leave the ground before an armored pursuer can reach the outward dash.
    const rearArmorBreak = opponent.skillId === knightArmorBreak && opponent.animationTime <= 1/120 &&
        distance >= 130 && distance <= 210 && opponent.vx*self.facing >= 540 &&
        events.some(event=>event.type==='skillStarted' && event.actorId===opponent.id && event.skillId===knightArmorBreak);
    // The first dash sample can still have zero speed after Shadow Step.
    // Keep the slash startup eligible until the running jump is available.
    const rearDashJab = opponent.state === 'RSI_DASH_COMBO_Z' &&
        opponent.animationTime <= (self.cooldowns?.[shadowStep]>0 ? .025 : 1/120) &&
        distance >= 205 && distance <= 330 && opponent.vx*self.facing >= self.vx*self.facing+160;
    if (!advantage?.protected && !advantage?.cautious && opponent.professionId === 'LK' && opponent.superArmor &&
        self.state === 'RSI_DASH' && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId &&
        self.facing === -direction && opponent.facing === -direction &&
        self.vx*self.facing >= 675 && Math.abs(height) < 36 && Math.abs(dz) < 35 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && self.canNotJumpTime <= 0 &&
        !self.buffControls?.inputBlock && !previous.includes('UP') &&
        (rearArmorBreak && hasFlatRunway(self,map,self.lineId,820) ||
         rearDashJab && (hasFlatRunway(self,map,self.lineId,760) || distance <= 275 && hasUpperDashJumpLanding(self,map)))) {
      armoredDash.reset();
      combo.reset();
      return [self.facing > 0 ? 'RIGHT' : 'LEFT','UP'];
    }
    if (self.cooldowns?.[shadowStep]>0 && !previous.includes('UP') &&
        canJumpPastKnightTurn(self,opponent,map)) {
      armoredDash.reset();
      combo.reset();
      return [self.facing>0?'RIGHT':'LEFT','UP'];
    }
    const slopeEscape = slopeRetreat.keys(self,opponent,map,tick,advantage);
    if (slopeEscape !== null) {
      armoredDash.reset();
      combo.reset();
      return slopeEscape;
    }
    if (advantage?.paid && !advantage.groundFire && canStepThroughKnightDash(self,opponent,map,direction,distance)) {
      const step=attackKey([shadowStep],self.manaBreak.minimumCharge);
      if (step && !previous.includes(step)) return [forward,step];
    }
    // Meet a rising sword on the way onto this deck. Earlier swings
    // can pass overhead and Weapon Crash starts too late for the jump Z.
    if (opponent.professionId==='GM' && !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
        opponent.state==='RSI_JUMP_UP' && opponent.vy>950 && opponent.vx*direction< -360 &&
        self.state==='RSI_WALK' && self.facing===direction && self.grounded && self.skillId==null &&
        !self.inputLock && !self.worldStop && !self.hitStop && distance<=255 && distance>=110 &&
        self.y-opponent.y>=95 && self.y-opponent.y<=120 && Math.abs(dz)<35 && !previous.includes('Z') &&
        opponent.skillId==null && !opponent.worldStop && !self.buffControls?.inputBlock &&
        !self.manaBreak?.active && !self.manaBreak?.pendingDown && self.lineId!=null &&
        surfaceBelow(map,opponent.x,self.y+25,opponent.z,25)?.lineId===self.lineId) {
      return ['Z'];
    }
    const escape = armorRetreatKeys(self, opponent, map, previous, () =>
      attackKey([shadowStep], self.hp <= self.hpMax*.32 ? self.manaBreak.minimumCharge : 0));
    const rearKeys=rearEscape.keys(self,opponent,map,tick,previous,self.cooldowns?.[shadowStep]>0);
    if (rearKeys!==null) {
      armoredDash.reset();
      combo.reset();
      return rearKeys;
    }
    const runKeys=armorRun.keys(self,opponent,map,tick,previous,escape);
    if (runKeys!==null) return runKeys;
    const climbKeys=shortClimb.keys(self,opponent,map,tick,previous,escape);
    if (climbKeys!==null) return climbKeys;
    const deck=deckFeint.keys(self,opponent,map,tick,previous,escape);
    if (deck!==null) return deck;
    if (escape !== null) {
      armoredDash.reset();
      combo.reset();
      // A short retreat can end under a second deck. Jump vertically
      // before the armored dash closes, then turn in above the lip.
      if (!escape.length && map?.lines && opponent.professionId==='GM' && opponent.superArmor &&
          self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
          opponent.state==='RSI_DASH' && opponent.facing===-direction && opponent.vx*direction<=0 &&
          opponent.lineId===self.lineId && distance>405 && distance<800 && Math.abs(dz)<30 &&
          !self.inputLock && !self.worldStop && !self.hitStop && !self.canNotJumpTime &&
          !self.buffControls?.jumpBlock && !self.buffControls?.inputBlock && !previous.includes('UP')) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const top=surfaceBelow(map,self.x,self.y+340,self.z,25);
        if (normalFloor(floor) && (self.x-floor[direction>0?'start':'end'][0])*direction<145 &&
            normalFloor(top) && Math.abs(top.start[1]-top.end[1])<10 &&
            top.start[1]-self.y>=245 && top.start[1]-self.y<=330 &&
            surfaceBelow(map,self.x+160*direction,self.y+340,self.z,25)===top &&
            surfaceBelow(map,self.x-60*direction,self.y+340,self.z,25)===top) {
          escapeShelter={from:self.lineId,landing:top.lineId,direction,target:self.x+direction*160,
            until:tick+45,launchY:self.y,steerHeight:top.start[1]-self.y+10,turnOnly:true};
          return ['UP'];
        }
      }
      return escape;
    }
    if (!advantage && !airBladeHits && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 &&
        self.canNotAttackTime<=0 && !previous.includes('Z') && !self.buffControls?.inputBlock) {
      const catchKeys=meetReturningKnight(self,opponent,map);
      if(catchKeys!==null)return catchKeys;
    }
    if (upperBladePickup) {
      const pickup = upperBladePickup;
      const available = tick <= pickup.until && opponent.stateSerial === pickup.serial &&
        !opponent.invincible && !(opponent.forceInvincible > 0) && !opponent.manaBreak?.pendingDown &&
        !opponent.knockdown?.activated && opponent.lineId === pickup.floor && opponent.grounded &&
        self.facing === direction && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0;
      if (available && !self.grounded && self.state === 'RSI_JUMP_COMBO_Z') return ['DOWN'];
      upperBladePickup = null;
      if (available && self.grounded && self.state === 'RSI_JUMP_LANDING' && self.lineId === pickup.floor &&
          distance <= 195 && Math.abs(height) < 35 && Math.abs(dz) < 35 && !(self.canNotAttackTime > 0) &&
          !previous.includes('Z')) {
        // The pickup can enter ZZX without spending Weapon Crash to relieve earlier pressure.
        incomingPressure = 0;
        return ['Z'];
      }
    }
    if (self.grounded && self.state === 'RSI_DASH_END' && tick <= risingJumpBrakeUntil) return [];
    if (canAct && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0) {
      const recovery = navigation.recoveryKeys(self,opponent,map);
      if (recovery !== null) return recovery;
    }
    const crestKeys = crestEscape.keys(self,opponent,map,tick,previous,advantage);
    if (crestKeys !== null) return crestKeys;
    // Only exceed the normal half-break budget for a funded finishing route.
    // Keep 50 MP for the landing follow-up before counting any contact MP.
    if (tick>=nextCatch && tick-lastOutgoing>24 && canFinishKnightDescent(self,opponent,map,advantage) &&
        affordable(self,[chargedBolt],0)) {
      const crash=affordable(self,[xCrash],50,advantage.paid);
      if (crash && !previous.includes(crash)) {
        nextCatch=tick+45;
        return [crash];
      }
    }
    if (advantage?.paid && advantage.protected && !advantage.groundFire) {
      const rollExit=ravenRollExit(self,opponent,map,closing,previous);
      if (rollExit!==null) return rollExit;
    }
    // Use RF's native awakening to meet an advancing wakeup at a real cast window.
    if (advantage?.paid && !breakAwakeningUsed && openingReach(self,opponent,map) && self.awakening.orbs > 0 &&
        (!self.awakening.remaining || self.passivePolicy?.awakening?.canReawaken) &&
        !opponentDown && Math.abs(height) < 235 && Math.abs(self.z - opponent.z) < 320 && distance < 640 &&
        (opponentThreat || opponent.facing === -direction && closing > 1.8 && distance < 365)) {
      const awakening = ordinaryAwakeningKeys(self,previous);
      if (awakening && !advantage.protected && !advantage.groundFire) {
        const answer=reawakenIntercept(self,opponent,map,previous,
          // Require a full paid break, an unused catch budget and 50 MP
          // in hand after the cast. Honor any active break charge.
          ()=>advantage.paid>=self.manaBreak.minimumCharge && advantage.budget===Math.min(100,advantage.paid/2) &&
            self.hp>self.hpMax*.25 && affordable(self,[xCrash],Math.max(50,self.manaBreak.charge),80));
        if (answer) return answer;
      }
      if (awakening) return awakening;
    }
    if (awaitingAwakeningCatch && !advantage?.protected && !advantage?.groundFire &&
        frozenCornerDive(self,opponent,map,previous)) return ['DOWN','X'];
    // The awakening aura can deal damage without interrupting a fall.
    // A standing X can still catch LK before landing enables Destruction Rage.
    if (!advantage?.protected && !advantage?.groundFire && self.awakening.remaining>0 &&
        self.state==='RSI_WALK' && self.grounded && self.facing===direction && self.lineId!=null &&
        !self.hitStop && !self.worldStop && !self.inputLock && self.canNotAttackTime<=0 &&
        previous.includes(forward) && !previous.includes('X') &&
        opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 &&
        opponent.state==='RSI_JUMP_DOWN' && !opponent.grounded && opponent.lastTouchLineId===self.lineId &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && opponent.worldStop>0 &&
        opponent.skillId==null && !opponent.manaBreak?.active &&
        map?.lines && height>=45 && height<=110 && opponent.vy<0 && distance>=245 && Math.abs(dz)<25 &&
        [0,100,220].every(d=>surfaceBelow(map,opponent.x+direction*d,self.y+40,self.z,25)?.lineId===self.lineId)) {
      // Walk through the aura if the approach still leaves time to strike.
      // X needs twelve startup ticks. Take it a step early on the last
      // safe sample, or use the quicker Z before landing enables Rage.
      const left=Math.round(opponent.worldStop*60);
      if (left>=14 && (distance<=275 || left===14 && distance<=300)) return ['X'];
      if (left>=7 && left<14 && distance<=300 && !previous.includes('Z')) return ['Z'];
      if (distance>275 && left>=7+Math.ceil(Math.max(0,distance-300)/8.8)) return [forward];
    }
    // A bend can split one downhill approach into several short lines.
    // Walk to jab range while the opponent is stopped. The electric
    // field may already have touched them without stopping their jump.
    if (!advantage?.protected && !advantage?.groundFire && self.awakening.remaining>0 &&
        map?.lines && self.grounded && self.lineId!=null && self.facing===direction &&
        ['RSI_WAIT','RSI_WALK'].includes(self.state) && !self.hitStop && !self.worldStop &&
        !self.inputLock && self.canNotAttackTime<=0 && !previous.includes('Z') &&
        opponent.professionId==='LK' && opponent.wayOfSword?.state!==-2 &&
        opponent.skillId==null && !opponent.grounded && opponent.state==='RSI_DASH_JUMP' && opponent.vy>0 &&
        opponent.vx*direction<0 && opponent.lastTouchLineId!==self.lineId &&
        !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.superArmor &&
        !opponent.manaBreak?.active && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        height>=50 && height<115 && distance>=185 && distance<=360 && Math.abs(dz)<35 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        Math.round(opponent.worldStop*60)>=10+Math.ceil(Math.max(0,distance-230)/8)) {
      const floor=surfaceBelow(map,opponent.x,opponent.y,opponent.z,25);
      const lane=retreatArc(map,self,direction);
      if (normalFloor(floor) && floor.lineId===opponent.lastTouchLineId &&
          lane?.lines.has(floor) && lane.reach>=distance+120 &&
          (floor.end[1]-floor.start[1])*direction<0)
        return distance>230?[forward]:['Z'];
    }
    // A low frozen jump is already in reach of the standing blade.
    // A weakened GM can still evade a jump above her. Take the free
    // jab unless she can counter or is already in finisher range.
    if (awaitingAwakeningCatch && !advantage?.protected && !advantage?.groundFire &&
        !opponent.superArmor && !opponent.invincible && opponent.wayOfSword?.state!==-2 &&
        !(opponent.forceInvincible>0) && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        (opponent.hp>opponent.hpMax*.20 ||
          opponent.professionId==='GM' && opponent.hp>opponent.hpMax*RF_FINISHER_HEALTH_RATIO &&
          !hasEndurance(opponent) && !canBreakWithIronBody(opponent)) &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        !opponent.grounded && ['RSI_JUMP_DOWN','RSI_JUMP_UP','RSI_DASH_JUMP'].includes(opponent.state) &&
        self.grounded && ['RSI_WAIT','RSI_WALK'].includes(self.state) &&
        self.awakening.remaining>0 && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 &&
        self.canNotAttackTime<=0 && self.facing===direction &&
        self.lineId!=null && opponent.lastTouchLineId===self.lineId &&
        Math.abs(dz)<35 &&
        (opponent.worldStop>.32 && distance<=148 && height>=0 && height<115 ||
         // A jumper rising through the deck can be struck just below
         // foot level. Walking closer would waste the last startup frames.
         opponent.professionId==='GM' && opponent.state==='RSI_JUMP_UP' && opponent.vy>0 &&
         self.state==='RSI_WALK' && self.vx*direction>0 && !self.buffControls?.attackBlock &&
         !hasEndurance(opponent) && !opponent.manaBreak?.active && height<0 && height>=-35 &&
         Math.round(opponent.worldStop*60)>=8+Math.ceil(Math.max(0,distance-225)*60/Math.abs(self.vx)))) {
      if (distance>225) return [forward];
      incomingPressure=0;
      nextCatch=tick+30;
      return previous.includes('Z')?[]:['Z'];
    }
    // A falling knight held just above our floor cannot leave before Z.
    // Keep the normal approach if a drill is unavailable or would spend
    // the break reserve. Destruction Rage still calls for armored contact.
    if (awaitingAwakeningCatch && canCleanse && !advantage?.protected && !advantage?.groundFire &&
        opponent.wayOfSword?.state!==-2 && opponent.hp>opponent.hpMax*.20 &&
        opponent.worldStop>=.3 && opponent.sourceStopQueues?.world.at(-1)?.sourceId===self.id &&
        !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.manaBreak?.pendingDown &&
        self.awakening.remaining>0 && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 &&
        self.canNotAttackTime<=0 && self.grounded && !opponent.grounded &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && self.facing===direction &&
        (opponent.state==='RSI_DASH_JUMP' || opponent.state==='RSI_JUMP_DOWN') &&
        self.lineId!=null && opponent.lastTouchLineId===self.lineId && opponent.vy<-1500 &&
        height>=30 && height<=110 && distance<=160 && Math.abs(dz)<35 &&
        attackKey([megaDrill], self.hp<self.hpMax*.55 || self.mp>=self.manaBreak.minimumCharge*.8 ?
          self.manaBreak.minimumCharge : 0)) {
      incomingPressure=0;
      nextCatch=tick+30;
      return previous.includes('Z')?[]:['Z'];
    }
    const runCatch=frozenRun.keys(self,opponent,map,tick,previous,events,
      awaitingAwakeningCatch && !advantage?.protected && !advantage?.groundFire);
    if (runCatch) {
      // The dash blade has already staggered LK. Let the landing jab
      // build MP instead of spending Drill to answer the previous exchange.
      // Preserve Weapon Crash when LK cannot cleanse it or is low on HP.
      if (self.grounded && runCatch.includes('Z') && canCleanse) incomingPressure=0;
      return runCatch;
    }
    // A command paused by RF's own Awakening cannot interrupt a jab that
    // connects before thaw. Match the actual stop owner and keep a startup margin.
    if (awaitingAwakeningCatch && self.awakening.remaining > 0 && opponent.worldStop > .15 &&
        opponent.sourceStopQueues?.world.at(-1)?.sourceId === self.id && opponent.skillId == null &&
        !advantage?.protected && !advantage?.groundFire && !opponentDown && !opponent.invincible &&
        !(opponent.forceInvincible > 0) && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !(self.canNotAttackTime > 0) &&
        self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
        (self.state === 'RSI_WAIT' || self.state === 'RSI_WALK') && self.facing === direction &&
        Math.abs(height) < 45 && Math.abs(dz) < 45 && distance <= 315) {
      // Do not cancel the jab into Drill to answer pressure from the last exchange.
      if (!opponent.superArmor && !(opponent.professionId==='LK' && opponent.wayOfSword?.state===-2) && opponent.worldStop>.32 &&
          ['RSI_WAIT','RSI_WALK'].includes(opponent.state)) {
        if (distance>182) return [direction>0?'RIGHT':'LEFT'];
        incomingPressure=0;
        nextCatch=tick+24;
      }
      return previous.includes('Z') ? [] : ['Z'];
    }
    // After the paid break, clear the rising sword from the corner.
    // Finish the leap to the adjoining shelf before turning back.
    if (jabExit && (tick>jabExit.until || opponent.id!==jabExit.id || self.skillId!=null ||
        hurt || self.grounded && self.lineId!==jabExit.floor)) jabExit=null;
    if (jabExit && canFeint &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
        (self.grounded ? ['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state) :
          self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===jabExit.floor)) {
      const out=jabExit.side>0?'RIGHT':'LEFT';
      if (self.state==='RSI_WALK' && previous.includes(out)) return [];
      if (self.state==='RSI_DASH' && self.facing===jabExit.side && !self.canNotJumpTime && !previous.includes('UP'))
        return [out,'UP'];
      return [out];
    }
    if (advantage?.protected || advantage?.cautious) {
      knockdownPressure.reset();
      armoredDash.reset();
      combo.reset();
      if (!canAct || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return [];
      const crossing=canFeint ? shelfCrossing.keys(self,opponent,map,tick,previous) : null;
      if (crossing!==null) return crossing;
      const feintRun=canFeint ? runwayFeint.keys(self,opponent,map,tick,previous) : null;
      if (feintRun!==null) return feintRun;
      const jumpKeys=standupJump.keys(self,opponent,map,tick,previous,advantage);
      if (jumpKeys!==null) return jumpKeys;
      const exit = recoveryExit.follow(self,opponent,map,tick,previous);
      if (exit!==null) return exit;
      const runway=canFeint ? airBreakClimb.keys(self,opponent,map,tick,previous,direction,distance) : null;
      if (runway!==null) return runway;
      const retreat = canFeint ? wakeupFeint.keys(self,opponent,map,tick,direction) : null;
      if (retreat !== null) return retreat;
      if (canFeint && canThreatenMortalBlow(opponent)) {
        const canStep=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
        const climb=paidClimbKeys(self,opponent,map,previous,canStep);
        if (climb) {
          // Keep the generic retreat from overriding the turn or takeoff.
          wakeupMobility.reset();
          return climb;
        }
      }
      const response = paidKnightResponse(self,opponent,map,direction,distance,previous,advantage);
      if (response !== null) return response;
      if (canFeint && canClimbFromCorner(self,opponent,map,previous,combatProfile) &&
          attackKey([megaDrill],self.manaBreak.minimumCharge)) return ['UP'];
      const hop = canFeint ? paidKnightHop.keys(self,opponent,map,tick,previous,direction,distance) : null;
      if (hop !== null) return hop;
      const feint = !advantage.groundFire ? wakeupFootwork.keys(self,opponent,map,tick,previous,Boolean(advantage.paid)) : null;
      if (feint !== null) return feint;
      const spacing = breakWakeupKeys(self, opponent, map, advantage.groundFire);
      const reposition=()=>{
        // Keep the lip for the returning Knight. Walking back as he drops
        // below it gives up the free pickup on the lower deck.
        if (opponent.professionId==='LK' && opponent.state==='RSI_JUMP_DOWN' &&
            opponent.y<self.y && opponent.vy<0 && opponent.vx*direction<0) return null;
        return wakeupFootwork.reposition(self,opponent,map,tick,previous,advantage,()=>{
          const key=affordable(self,[xCrash],self.manaBreak.minimumCharge,80);
          return key && !previous.includes(key) ? [key] : null;
        });
      };
      if (advantage.paid && !advantage.groundFire && spacing?.length===0) {
        const exit = canFeint ? recoveryExit.start(self,opponent,map,tick,previous) : null;
        return exit ?? wakeupFootwork.watch(self,opponent,map,tick,previous) ?? ravenWakeupBend(self,opponent,map,previous) ??
          reposition() ?? (canFeint ? lowerDeck.keys(self,opponent,map,tick,previous) : null) ?? spacing;
      }
      if (spacing !== null) return spacing;
      if (advantage.cautious) return reposition() ?? [];
      return navigation.laneKeys(self, opponent, map) ?? approach(self, opponent, map, direction, distance, height);
    }
    const higherWakeup = !advantage ? combo.higherWakeupKeys(self,opponent,map) : null;
    if (higherWakeup !== null) return higherWakeup;
    const lowerWakeup = !advantage ? upperWakeup.keys(self,opponent,map,tick,previous,
      () => affordable(self,[shadowStep],self.hp<=self.hpMax*.32 ? self.manaBreak.minimumCharge : 0)) : null;
    if (lowerWakeup !== null) return lowerWakeup;
    const feint = !advantage ? wakeupFootwork.keys(self,opponent,map,tick,previous) : null;
    if (feint !== null) return feint;
    const wakeup = !advantage ? knockdownPressure.keys(self, opponent, map, tick, previous,
      () => affordable(self, [shadowStep], 0) !== null) : null;
    if (wakeup !== null) {
      armoredDash.reset();
      combo.reset();
      return wakeup;
    }
    if (canAct && !advantage && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0) {
      const intercept=interceptShortStep(self,opponent,map,direction,distance,height,dz,previous);
      if (intercept) return intercept;
    }
    // A fresh direction on dash-jump landing wins over Up. Dash first,
    // then tap Up on its own edge and coast until the blade reaches the deck.
    if (dashBladePickup?.grounded && opponent.grounded && self.facing===direction &&
        opponent.professionId==='LK' && opponent.wayOfSword?.state!==-2 &&
        !opponent.invincible && !opponent.superArmor && !(opponent.forceInvincible>0) &&
        !opponent.manaBreak?.active && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 && self.canNotAttackTime<=0 &&
        !self.buffControls?.dashBlock && Math.abs(dz)<25) {
      const up=dashBladePickup.climb;
      if (up && tick===up.last+1 && opponent.lineId===up.target && tick-up.at<=10) {
        up.last=tick;
        if (tick===up.at+1 && self.state==='RSI_DASH' && self.lineId===up.base &&
            self.canNotJumpTime<=0 && !previous.includes('UP')) return [forward,'UP'];
        if (self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===up.base && self.vy>0) {
          if (height>55) return [];
          if (height>=10 && distance<=180 && !previous.includes('Z')) {
            // The lower hit won the exchange. Don't cancel the upcoming
            // free landing jab into a response to older incoming damage.
            incomingPressure=0;
            return ['Z'];
          }
        }
      }
      // On a diagonal seam the dash can leave the lower edge before
      // the jump registers. Lift in place if the decks share an endpoint.
      if (!up && self.grounded && self.state==='RSI_DASH_JUMP_LANDING' && self.canNotJumpTime<=0 &&
          !self.buffControls?.jumpBlock && !previous.includes('UP') && distance<65 &&
          height>=228 && height<=252 && map?.lines && opponent.animationTime<=.32) {
        const base=map.lines.find(l=>l.lineId===self.lineId);
        const next=map.lines.find(l=>l.lineId===opponent.lineId);
        if (normalFloor(base) && normalFloor(next)) {
          const lip=direction>0?base.end:base.start;
          const entry=direction>0?next.start:next.end;
          if (Math.hypot(lip[0]-self.x,lip[2]-self.z)<16 &&
              Math.hypot(lip[0]-entry[0],lip[2]-entry[2])<8 && Math.abs(entry[1]-lip[1]-240)<8) {
            dashBladePickup.climb={vertical:true,at:tick,forward,base:self.lineId,target:opponent.lineId};
            return ['UP'];
          }
        }
      }
      if (!up && self.grounded && self.state==='RSI_DASH_JUMP_LANDING' && self.canNotJumpTime<=0 &&
          !previous.includes(forward) && distance>=105 && height>=222 && height<=255 &&
          map?.lines && opponent.animationTime<=.32) {
        // Close to the lip there is no room to dash. Up alone takes
        // off before directional input would walk Raven off the step.
        if (distance>215 && distance<=265 && !previous.includes('UP') &&
            shortStepAhead(self,opponent,map,direction,0,35)) return ['UP'];
        const upper=map.lines.find(l=>l.lineId===opponent.lineId);
        if (distance<=215 && normalFloor(upper) && Math.abs(upper.start[1]-upper.end[1])<5 &&
            [95,160,220].every(x=>surfaceBelow(map,self.x+direction*x,opponent.y+75,self.z,24)===upper)) {
          dashBladePickup.climb={at:tick,last:tick,base:self.lineId,target:opponent.lineId};
          return [forward];
        }
      }
    }
    // The landing accepts a standing Z before it accepts sideways movement.
    // Running again after a clean dash-jump blade leaves time for a jab back.
    // A target hit in the air may already have landed in the same stagger.
    if (dashBladePickup && self.state === 'RSI_DASH_JUMP_LANDING' && self.grounded &&
        self.lineId != null && self.facing === direction && Math.abs(dz) < 45 &&
        (opponent.grounded ? self.lineId === opponent.lineId && Math.abs(height) < 35 :
          !dashBladePickup.grounded && settlingOnJabFloor(self,opponent,map,height)) &&
        distance + Math.max(0,(opponent.vx ?? 0)*direction)*5/60 <= paidIntercept.jabRange(self,opponent,map,tick) &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !(self.canNotAttackTime > 0) &&
        !opponent.invincible && !(opponent.forceInvincible > 0) && !opponent.superArmor &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated) {
      if (previous.includes('Z')) return [];
      dashBladePickup = null;
      return ['Z'];
    }
    // Stay on the diagonal after a close dash blade. Running along X
    // carries Raven past the fall before his next blade becomes active.
    if (fallingDashPickup && opponent.professionId==='GM' && self.grounded &&
        self.state==='RSI_DASH_JUMP_LANDING' && self.facing===direction &&
        opponent.vy<0 && height>0 && height<430 && self.hitStop<=0 && self.inputLock<=0 &&
        self.worldStop<=0 && opponent.hitStop<=0 && opponent.worldStop<=0) {
      const lane=diagonalAirBladeLane(self,opponent,map,dx,dz,self.lineId);
      if (lane && lane.gap<=155 && lane.depth<25 && surfaceBelow(map,opponent.x,opponent.y,opponent.z)?.lineId===self.lineId) {
        const contact=projectedFallHeight(height,opponent.vy,6/60);
        if (contact>130) return [];
        if (contact>15 && !previous.includes('Z') && self.canNotAttackTime<=0) {
          fallingDashPickup=null;
          return ['Z'];
        }
      }
    }
    if (fallingDashPickup && opponent.professionId === 'GM' && !previous.includes('Z')) {
      const pickup = fallingGrandMasterKeys(self,opponent,map,direction,distance,height);
      if (pickup !== null) {
        if (pickup.length) fallingDashPickup = null;
        return pickup;
      }
    }
    if (fallingDashPickup && opponent.professionId === 'RF' && !advantage) {
      const pickup = fallingMirrorPickupKeys(self,opponent,map,direction,distance,height,previous,forward);
      if (pickup !== null) return pickup;
    }
    // With surplus MP, Weapon Crash holds LK low for the follow-up on the
    // incline. The faster standing jab also covers the fall on a low bank.
    if (fallingDashPickup && opponent.professionId==='LK' && self.grounded && self.state==='RSI_DASH_JUMP_LANDING' &&
        self.facing===direction && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 &&
        self.canNotAttackTime<=0 && !previous.includes('Z') &&
        fallingKnightOverRamp(self,opponent,map,direction,distance,height)) {
      fallingDashPickup=null;
      const sweep=self.mp>=self.mpMax*.75 && !opponent.buffs?.some(buff=>buff.templateId===48) &&
        affordable(self,[weaponCrash],self.manaBreak.minimumCharge,30);
      return [sweep && !previous.includes(sweep) ? sweep : 'Z'];
    }
    // Use the landing jab when a quick descent brings LK into its startup window.
    if (fallingDashPickup && opponent.professionId === 'LK' && self.state==='RSI_DASH_JUMP_LANDING' && self.grounded && self.facing===direction &&
        self.lineId!=null && self.lineId===opponent.lastTouchLineId && Math.abs(dz)<35 &&
        self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 && self.canNotAttackTime<=0 &&
        opponent.vy< -600 && distance>240 && !previous.includes('Z')) {
      const floor=map?.lines?.find(line=>line.lineId===self.lineId);
      const enabled=floor?.nativeFields?.ENABLE??floor?.ENABLE;
      // The first landing Z lunges before contact. See the standing jab's
      // reachable gap after that movement instead of judging the takeoff gap.
      const finishable = opponent.hp <= opponent.hpMax*.08 && opponent.mp < opponent.manaBreak?.minimumCharge;
      const carries = combatProfile && finishable && self.animationTime <= 1/60 && distance > 305;
      const lead=(carries ? 7 : 6)/60;
      const afterHeight=projectedFallHeight(height,opponent.vy,lead);
      const afterGap=distance+Math.max(0,opponent.vx*direction)*lead-(carries ? 85 : 0);
      if ([0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) &&
          ![false,0,'FALSE'].includes(enabled?.symbol??enabled?.$symbol??enabled) &&
          Math.abs(floor.end[1]-floor.start[1])<=8 && Math.abs(floor.end[2]-floor.start[2])<=25 &&
          (floor[direction>0?'end':'start'][0]-opponent.x)*direction>100 &&
          afterHeight>=40 && afterHeight<=130 && afterGap<=305) {
        fallingDashPickup=null;
        if (carries) combo.expectWideLandingJab();
        return ['Z'];
      }
    }
    // Include shorter descents where RF has time to dash, release and jab.
    if (fallingDashPickup && opponent.professionId === 'LK' && self.grounded && !fallingDashPickup.pursuing) {
      const hasTimeToRun = projectedFallHeight(height,opponent.vy,18/60)>0;
      const canBrake = distance<=270 && opponent.vy<0 && projectedFallHeight(height,opponent.vy,12/60)>=55;
      if (self.state === 'RSI_DASH_JUMP_LANDING' && distance>=175 && distance<340 && height>=160 &&
          (hasTimeToRun || canBrake))
        fallingDashPickup.pursuing = true;
      else fallingDashPickup = null;
    }
    if (fallingDashPickup?.pursuing && canAct && self.grounded && self.facing===direction && self.lineId!=null &&
        self.lineId===opponent.lastTouchLineId && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 &&
        opponent.vy < -50 && height>15 && height<320 && distance<340 && Math.abs(dz)<40) {
      const floor = map?.lines?.find(line=>line.lineId===self.lineId);
      const enabled = floor?.nativeFields?.ENABLE ?? floor?.ENABLE;
      if ([0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) &&
          ![false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) &&
          Math.abs(floor.end[1]-floor.start[1])<=8 && Math.abs(floor.end[2]-floor.start[2])<=25 &&
          (floor[direction>0?'end':'start'][0]-opponent.x)*direction>145) {
        // A dash Z can hit after LK has already pressed Counter Attack.
        // Release while the slide still carries RF into standing Z range.
        // Allow six frames for the dash cancel, then six for the jab.
        const afterBrake=projectedFallHeight(height,opponent.vy,12/60);
        if (self.state==='RSI_DASH' && distance>=170 && distance<=270 && afterBrake>=45 && afterBrake<=90) {
          fallingDashPickup.braking=true;
          return [];
        }
        if (fallingDashPickup.braking && self.state==='RSI_DASH_END') {
          const contact=projectedFallHeight(height,opponent.vy,6/60);
          if (contact>65) return [];
          if (contact>=15 && distance<=225 && self.canNotAttackTime<=0 && !previous.includes('Z')) {
            fallingDashPickup=null;
            return ['Z'];
          }
        }
        const startup = 8/60;
        const landingHeight = height + opponent.vy*startup - 2000*startup*startup;
        const pickupGap = (dx + (opponent.vx-self.vx)*startup)*direction;
        if (self.state === 'RSI_DASH' && landingHeight > -30 && landingHeight<70 && pickupGap>0 && pickupGap<185 &&
            self.canNotAttackTime<=0 && !previous.includes('Z')) {
          fallingDashPickup = null;
          return [forward,'Z'];
        }
        return [forward];
      }
    }
    const armored = armoredDash.keys(self, opponent, events, map, previous);
    if (armored !== null) return armored;
    // Commit the drill while a frontal jab is still starting. Its armor
    // can preserve the cast through contact before the jab becomes a string.
    if (canAct && self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && tick >= nextCatch &&
        !opponentDown && !opponent.invincible && !(opponent.forceInvincible > 0) &&
        self.facing === direction && opponent.facing === -direction && opponent.skillId == null &&
        frontalJabs.has(opponent.state) && opponent.animationTime <= .12 &&
        distance >= 175 && distance <= 380 && Math.abs(height) < 55 && Math.abs(dz) < 50) {
      const reserve = self.hp / self.hpMax < .55 ? self.manaBreak.minimumCharge : 0;
      const drill = attackKey([megaDrill], reserve);
      if (drill && !previous.includes(drill)) {
        nextCatch = tick + 50;
        return [drill];
      }
    }
    // Use the air blade's startup against the observed head-on dash jump.
    if (!advantage && !airBladeHits && opponent.professionId === 'RF' &&
        self.state === 'RSI_DASH_JUMP' && opponent.state === 'RSI_DASH_JUMP' &&
        self.facing === direction && opponent.facing === -direction &&
        self.vx*direction >= 1000 && opponent.vx*direction <= -1000 &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible > 0) &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && self.canNotAttackTime <= 0 &&
        !previous.includes('Z') && airBladeDepth < 50 && distance > 220 && distance <= 260) {
      const contactHeight = height + (opponent.vy-self.vy)*.09;
      if (contactHeight >= -80 && contactHeight <= 100) return [forward,'Z'];
    }
    if (lowerBladePickup || bladeLanded) {
      const pickup=lowerBladePickup;
      lowerBladePickup=null;
      if (!hurt && !opponentDown && !opponent.invincible && !(opponent.forceInvincible>0) &&
          !opponent.superArmor && !opponent.knockdown?.activated && !opponent.manaBreak?.pendingDown &&
          opponent.hp>0 && /^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(opponent.state) &&
          self.facing===direction && distance<=110 && Math.abs(dz)<25 &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock) {
        if (pickup && tick===pickup.last+1 && tick-pickup.start<=22 &&
            opponent.stateSerial===pickup.serial && (opponent.lineId??opponent.lastTouchLineId)===pickup.floor) {
          // During a drop lineId still names the upper floor while the
          // support query has already moved lastTouchLineId to the lower one.
          if (!self.grounded && self.state==='RSI_JUMP_DOWN' && self.lineId===pickup.upper &&
              self.lastTouchLineId===pickup.floor) {
            lowerBladePickup={...pickup,last:tick};
            return [];
          }
          if (self.grounded && self.lineId===pickup.floor && self.state==='RSI_JUMP_LANDING' &&
              opponent.grounded && !previous.includes('Z')) return ['Z'];
        } else if (bladeLanded && !previous.includes('DOWN')) {
          const floor=bladeLandingDeck(self,opponent,map,combatProfile);
          if (floor!=null) {
            lowerBladePickup={floor,upper:self.lineId,serial:opponent.stateSerial,start:tick,last:tick};
            return ['DOWN'];
          }
        }
      }
    }
    if (edgeAirDrop) {
      const {upper,lower,start,spiked,downSerial} = edgeAirDrop;
      if (tick-start <= 24 && downSerial === opponent.stateSerial && opponent.state === 'RSI_DAMAGE_AIR_DOWN') {
        // The spike already ended this catch. Keep Weapon Crash for the next opening.
        return [];
      }
      if (tick-start > 22 || self.grounded || !['RSI_JUMP_DOWN','RSI_JUMP_COMBO_X'].includes(self.state) ||
          (self.lastTouchLineId !== upper && self.lastTouchLineId !== lower) || opponent.lastTouchLineId !== lower ||
          opponent.state !== 'RSI_DAMAGE_AIR_SMALL' || !airBladeHits || self.facing !== direction ||
          self.worldStop > 0 || self.hitStop > 0 || self.inputLock > 0) {
        edgeAirDrop = null;
      } else if (!spiked && self.state === 'RSI_JUMP_DOWN' && self.canNotAttackTime <= 0 && !previous.includes('X')) {
        edgeAirDrop.spiked = true;
        return ['DOWN','X'];
      } else if (self.state === 'RSI_JUMP_COMBO_X' && tick-start <= 6 && height < -48) {
        return ['DOWN'];
      }
    }
    if (awaitingAwakeningCatch && !advantage && opponent.worldStop > .20 &&
        opponent.sourceStopQueues?.world.at(-1)?.sourceId === self.id &&
        opponent.skillId == null && !opponentDown && !opponent.superArmor &&
        !opponent.invincible && !(opponent.forceInvincible > 0) &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && self.canNotAttackTime <= 0 &&
        !self.buffControls?.dashBlock) {
      const shelf = frozenUpperShelf(self,opponent,map);
      if (shelf && shelf.height >= -90 && shelf.height <= 230 &&
          shelf.height < self.vy ** 2/8000 - self.vy/120-12) {
        if (self.state === 'RSI_JUMP_UP' && self.vx*self.facing >= 90 && shelf.reachShelf >= 35)
          return shelf.height > -40 || previous.includes(forward) ? [] : [forward];
        if (self.state === 'RSI_DASH_JUMP' && self.facing === direction && self.vx*direction >= 350)
          return shelf.height <= -40 && shelf.reachShelf <= 95 && !previous.includes('Z') ? [forward,'Z'] : [forward];
      }
    }
    // The sword classes can touch first if both fighters start their dash
    // blades together. Use the earlier window on a shared, supported lane.
    if (!advantage && !airBladeHits && (opponent.professionId === 'LK' || opponent.professionId === 'GM') &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible > 0) &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && self.canNotAttackTime <= 0 &&
        !self.buffControls?.inputBlock && !previous.includes('Z') &&
        closingSwordDashJump(self,opponent,map,direction,distance,height,dz)) return [forward,'Z'];

    // An air blade can meet an approaching fighter before either lands.
    // Project their observed closing paths along the lane through startup.
    if (canAct && !self.grounded && !airBladeHits && !advantage && !opponentDown && map?.lines?.length &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && opponent.professionId === 'LK' &&
        !opponent.invincible && opponent.forceInvincible <= 0 && !opponent.superArmor &&
        freeJumpStates.has(self.state) && interceptableMovement.has(opponent.state) &&
        distance < 375 && Math.abs(dz) < 280 && !(self.vy > 750 && opponent.vy > 750 && Math.abs(closing) < 3)) {
      if (canLandRisingBlade(self,opponent,map,direction,distance,height,dz))
        return height>75 || distance>190 || previous.includes('Z') ? [forward] : ['Z'];
      const [axisX,,axisZ] = lineMotionBasis(self,map).direction;
      const projectedX = dx + relativeX * 6, projectedZ = dz + relativeZ * 6;
      const along = projectedX * axisX + projectedZ * axisZ;
      const across = projectedZ * axisX - projectedX * axisZ;
      const atHeight = height + (opponent.vy - self.vy) * .10;
      if (Math.abs(along) < 245 && Math.abs(across) < 85 && atHeight > -125 && atHeight < 165) {
        const facing = Math.sign(along) || self.facing;
        if (facing !== self.facing) return [facing > 0 ? 'RIGHT' : 'LEFT'];
        if (!previous.includes('Z')) return ['Z'];
      }
    }
    if (airBladeHits) {
      const blade=bladeUnderBend(self,opponent,map,airBladeHits,previous);
      if (blade) {
        if (self.grounded && blade.includes('Z')) { airBladeHits=0; incomingPressure=0; }
        return blade;
      }
    }
    // Land ahead of the staggered victim if a high, slow air blade is holding this deck.
    if (airBladeHits && !self.grounded && self.state === 'RSI_JUMP_COMBO_Z' &&
        !opponent.grounded && opponent.state === 'RSI_DAMAGE_AIR_SMALL' && self.facing === direction &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        diagonalBlade && airBladeDepth <= 35 && airBladeGap <= 150 &&
        self.vy > 0 && height >= 50 && height <= 160) {
      const floor = map.lines.find(line=>line.lineId===self.lastTouchLineId);
      if (Math.abs(floor.end[1]-floor.start[1]) <= 8 && self.y-floor.start[1] >= 180) return ['DOWN'];
    }

    // Keep the confirmed catch when a diagonal deck shares the landing lane.
    // Start Z late enough for its native forward step to meet the victim from the front.
    if (airBladeHits && self.grounded && ['RSI_JUMP_LANDING','RSI_WAIT'].includes(self.state) &&
        !opponent.grounded && opponent.state === 'RSI_DAMAGE_AIR_SMALL' && self.facing === direction &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !(self.canNotAttackTime > 0)) {
      const close=airBladeHits===1 && closeBladeLanding(self,opponent,map,combatProfile);
      if (close) {
        // The blade already reversed the exchange. Do not spend Drill
        // against pressure from before the catch.
        incomingPressure=0;
        if (close==='settle' || previous.includes('Z')) return [];
        airBladeHits=0;
        return ['Z'];
      }
      const pickup = diagonalAirBladeLane(self,opponent,map,dx,dz,self.lineId);
      // A target inside the native support radius on the next tick can use the usual grounded pickup.
      const remainsAirborne = height + (opponent.vy - 4000/60)/60 >= 30;
      if (pickup && pickup.gap >= 40 && pickup.gap <= 220 && pickup.depth <= 35 && height > 0 && height <= 250 && remainsAirborne) {
        const startup = 7/60;
        const contactHeight = height + opponent.vy*startup - 2000*startup*(startup + 1/60);
        if (opponent.vy < 0 && contactHeight <= 110 && !previous.includes('Z')) {
          airBladeHits = 0;
          incomingPressure = 0;
          return ['Z'];
        }
        return [];
      }
    }

    // The knight has already jumped from the deck. Strike from this descent
    // before landing and jumping again would put Raven below the rising slash.
    if (!advantage && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        self.canNotAttackTime <= 0 && !previous.includes('Z') &&
        canMeetKnightReboundFromAbove(self,opponent,map,direction,distance,height,dz)) return [forward,'Z'];
    const airBladeAligned = !self.grounded && self.facing === direction && freeJumpStates.has(self.state) &&
      airBladeGap <= 220 && airBladeDepth < 50;
    // The blade becomes active about five ticks after a tap. Give parallel
    // rises time to separate before committing to contact.
    const airBladeHeight = height + ((opponent.vy ?? 0) - (self.vy ?? 0)) * .09;
    const parallelRise = !opponent.grounded && !opponentThreat && !airBladeHits && self.vy > 750 &&
      opponent.vy > 0 && Math.abs(closing) < 3 && airBladeGap <= 150;
    const airBladeCanHit = airBladeAligned && !parallelRise && !previous.includes('Z') &&
      airBladeHeight >= -100 && airBladeHeight <= 140;
    const protectedTarget = opponentDown || opponent.forceInvincible > 0 || opponent.invincible;
    if (!advantage && !confirmed && opponent.professionId === 'RF' && !protectedTarget && !opponent.superArmor &&
        opponent.skillId == null && !self.superArmor && self.hitStop <= 0 && self.worldStop <= 0 &&
        self.inputLock <= 0 && self.canNotAttackTime <= 0) {
      if (mirrorRebound) {
        const age = tick-mirrorRebound.frame;
        if (age <= 5 && self.state === 'RSI_DASH_JUMP' && self.downForce && !self.grounded &&
            self.stateSerial === mirrorRebound.serial && self.facing === direction) {
          // Queue the rebound while still falling. Keep the dash direction
          // until the landing callback can consume the queued jump.
          return age === 1 && self.canNotJumpTime <= 0 && !previous.includes('UP') ? [forward,'UP'] : [forward];
        }
        mirrorRebound = null;
      }
      const mirrorKey = mirrorAirApproach(self,opponent,map,direction,distance);
      if (mirrorKey === 'CROSS') return [forward];
      if (mirrorKey === 'Z' && !previous.includes('Z')) return [forward,'Z'];
      if (mirrorKey === 'DOWN' && self.canNotJumpTime <= 0 && !previous.includes('DOWN')) {
        mirrorRebound = {frame:tick,serial:self.stateSerial};
        return [forward,'DOWN'];
      }
    }
    if (canAct && self.hitStop <= 0 && self.worldStop <= 0) {
      const retreat = !confirmed ? disengage.keys(self, opponent, map, tick) : null;
      if (retreat !== null) return retreat;
      const detour = navigation.laneKeys(self,opponent,map);
      if (detour !== null) {
        // A transfer can keep steering after both fighters reach its lane.
        // Let an in-range blade connect while they are airborne on that lane.
        if (diagonalBlade && !opponent.grounded && airBladeCanHit &&
            self.inputLock <= 0 && !(self.canNotAttackTime > 0) &&
            !opponentDown && !opponent.invincible && !(opponent.forceInvincible > 0) && !opponent.superArmor &&
            !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated)
          return airBladeGap > 150 ? [forward,'Z'] : ['Z'];
        return detour;
      }
    }
    const inHitstun = !protectedTarget && !opponent.superArmor && opponent.state.startsWith('RSI_DAMAGE_');
    // Shadow Step can leave the confirmed heavy stagger behind RF.
    // Reach it with the moving hitbox before the defender can act.
    if (inHitstun && shadowStagger!=null && shadowStagger===opponent.stateSerial &&
        lastIncoming<lastOutgoing && self.state==='RSI_DASH' && self.facing===direction &&
        opponent.state==='RSI_DAMAGE_BIG_BACK' && opponent.wayOfSword?.state!==-2 &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        distance>=290 && distance<=370 && Math.abs(dz)<25 && Math.abs(height)<20 &&
        !self.canNotAttackTime && !previous.includes('X') && hasFlatRunway(self,map,self.lineId,distance+180))
      return [forward,'X'];
    if (inHitstun && assaultLaunch!=null && assaultLaunch===opponent.stateSerial &&
        tick-lastOutgoing<=8 && lastIncoming<lastOutgoing && canFinishWithCore(self,opponent,map)) {
      if (!canChainAssault) {
        assaultPickup = {start:tick, floor:self.lineId, y:self.y, launch:assaultLaunch, contact:null};
        return [forward];
      }
      const crash=attackKey([xCrash],self.manaBreak.minimumCharge);
      if (crash && !previous.includes(crash)) return [crash];
    }
    if (opponent.professionId === 'GM' && canAct && self.grounded && opponent.grounded && !protectedTarget &&
        self.lineId != null && self.lineId === opponent.lineId && airBladeFloor != null &&
        self.lineId !== airBladeFloor && tick - lastAirBlade <= 19 && self.canNotJumpTime > 0 &&
        !inHitstun && opponent.skillId == null && ['RSI_JUMP_LANDING','RSI_WALK','RSI_WAIT'].includes(opponent.state) &&
        opponent.facing === -direction && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        Math.abs(dz) < 45 && Math.abs(height) < 45 && distance >= 75 && distance <= 190 &&
        canFundCriticalDive(opponent)) {
      // The upper floor cleared the air stagger. Keep a legal response to her
      // next cast instead of starting a jab during the landing race.
      return [];
    }
    const canStartStandingZ = self.grounded && opponent.grounded && self.facing === direction &&
      (self.state === 'RSI_WAIT' || self.state === 'RSI_WALK') && !protectedTarget && !opponent.superArmor &&
      Math.abs(dz) < 45;
    const finisher = opponent.hp <= opponent.hpMax * RF_FINISHER_HEALTH_RATIO;
    const nearMpCap = self.mp >= self.mpMax * .90;
    if (inHitstun && tick-lastOutgoing<=18 && lastIncoming<lastOutgoing &&
        canFinishFallingKnight(self,opponent,map)) {
      const crash=attackKey([weaponCrash],self.manaBreak.minimumCharge);
      if (crash && !previous.includes(crash)) return [crash];
    }
    // Destruction Rage can interrupt the next grounded jab even during
    // stagger. When a hit has pinned LK just above our floor, Charged Bolt
    // lifts him again before he lands. Keep enough MP for a break.
    if (finisher && inHitstun && opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 &&
        !opponent.grounded && /^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(opponent.state) &&
        !(opponent.destructionRageRemaining>0) && !opponent.manaBreak?.active &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        self.grounded && self.state==='RSI_WAIT' && self.awakening.remaining>0 &&
        self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0 && opponent.hitStop>=10/60 &&
        self.lineId!=null && self.lineId===opponent.lastTouchLineId &&
        tick-lastOutgoing<=8 && lastIncoming<lastOutgoing &&
        distance<=80 && Math.abs(dz)<=25 && height>=15 && height<=75 &&
        Math.abs(opponent.vx)<100 && opponent.vy===0) {
      const bolt=attackKey([chargedBolt],self.manaBreak.minimumCharge);
      if (bolt && !previous.includes(bolt)) return [bolt];
    }
    const raisedWall=sawPaidBreak && (nearMpCap || opponent.hp<=opponent.hpMax*.1) &&
      raisedKnightWall(self,opponent,map);
    // End the first ZZX short when the next launch would run into
    // the wall midway through the jump. Restart closer for the dive.
    if (raisedWall && inHitstun && self.state==='RSI_COMBO_ZZX' &&
        Math.abs(opponent.x-(direction>0?map.bounds.max[0]:map.bounds.min[0]))>210) {
      combo.reset();
      return [];
    }
    if (raisedWall && inHitstun && self.state==='RSI_JUMP_LANDING' && opponent.state==='RSI_DAMAGE_AIR_DOWN' &&
        opponent.lastTouchLineId===self.lineId && opponent.vy< -700 && height>=200 && height<=310 &&
        distance<=95 && !opponent.manaBreak?.active && !opponent.manaBreak?.pendingDown &&
        !opponent.knockdown?.activated && !opponent.invincible && !opponent.superArmor) {
      const bolt=attackKey([chargedBolt],self.manaBreak.minimumCharge);
      if (bolt && !previous.includes(bolt)) return [bolt];
    }
    // Power Assault can lose most of its hits to a funded break.
    // Collect it with the next command when the target is on our
    // floor or pinned against the wall. Keep open-air conversions.
    const escaping=opponent.manaBreak;
    const wall=direction>0 ? map?.bounds?.max : map?.bounds?.min;
    const closeToBreak = inHitstun && self.grounded && self.lineId!=null && distance<155 &&
      Math.abs(height)<110 && Math.abs(dz)<35 && self.facing===direction &&
      (opponent.grounded ? opponent.lineId===self.lineId :
        opponent.vy<0 && opponent.lastTouchLineId===self.lineId && Math.abs(wall?.[0]-opponent.x)<35) &&
      opponent.mp>=escaping?.minimumCharge && escaping.charge>=escaping.minimumCharge*.8 &&
      !escaping.noDetonation && !opponent.buffControls?.manaBreakBlock;
    // The command driver counts this jab after the spend decision.
    const firstPickup=combo.cycles===1 && !(confirmed && self.state==='RSI_COMBO_Z');
    // In a continuous string keep the screen stop for the next catch.
    // Only widen the normal finishing margin slightly at full MP.
    const damageSpend = finisher || nearMpCap && (!inHitstun || opponent.hp<=opponent.hpMax*.07) &&
      !closeToBreak && !raisedWall &&
      !(sawPaidBreak && drivesPastCrest(self,opponent,map,direction)) &&
      !(inHitstun && combo.cycles>0 && self.facing===direction && canKeepKnightLoop(self,opponent,map,firstPickup));
    const damageReserve = finisher && self.hp > self.hpMax * .32 ? 0 : self.manaBreak.minimumCharge;
    // LK can trigger a funded break on the first punch of Power Assault.
    // Take the landing jab instead, including on a diagonal and just
    // beyond a lip where the descending target is still in reach.
    if (finisher && inHitstun && tick>=nextDamage && pressureHits>=3 && tick-lastOutgoing<28 &&
        self.state==='RSI_JUMP_LANDING' && self.grounded &&
        self.lineId!=null && self.facing===direction && !previous.includes('Z') && map?.lines &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.canNotAttackTime &&
        !self.buffControls?.attackBlock && opponent.professionId==='LK' &&
        opponent.hp>opponent.hpMax*.02 && opponent.wayOfSword?.state!==-2 &&
        escaping?.canCharge && !escaping.active && !escaping.pendingDown && !escaping.noDetonation &&
        !opponent.buffControls?.manaBreakBlock && escaping.minimumCharge>0 &&
        opponent.mp>=escaping.minimumCharge && escaping.charge>=escaping.minimumCharge*.9) {
      const [ax,,az]=lineMotionBasis(self,map).direction;
      const along=(dx*ax+dz*az)*direction,across=Math.abs(dx*az-dz*ax);
      const level=opponent.grounded && opponent.lineId===self.lineId && Math.abs(height)<10 &&
        opponent.state==='RSI_DAMAGE_SMALL_BACK' && opponent.animationTime<=.12;
      const falling=!opponent.grounded && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
        opponent.vy<0 && height<0 && height+opponent.vy*5/60>=-75 &&
        opponent.lastTouchLineId!==self.lineId &&
        surfaceBelow(map,opponent.x,opponent.y,opponent.z,25)?.lineId===opponent.lastTouchLineId;
      if ((level || falling) && along>=35 && along<=(level?100:90) && across<=20) {
        const deck=d=>surfaceBelow(map,self.x+d*ax*direction,self.y+300,self.z+d*az*direction,25);
        const shelf=level ? deck(390) : null;
        if (normalFloor(shelf) && deck(500)===shelf && shelf.start[1]-self.y>=180 &&
            shelf.start[1]-self.y<=250 && Math.abs(shelf.start[1]-shelf.end[1])<5)
          jabExit={id:opponent.id,side:direction,floor:self.lineId,until:tick+85};
        // Let the free string finish if LK releases the charge.
        nextDamage=tick+48;
        return ['Z'];
      }
    }
    // Let the first spear cover a jumping Z from the lower lane.
    // A knight running toward the lip will reach the blade before
    // another dash input. Keep Awakening for the next exchange.
    const spearApproach=self.sourceArcEnemy?.data?.length>=3 && self.awakening.orbs===1 &&
      self.grounded && self.state==='RSI_WALK' && self.facing===direction &&
      opponent.professionId==='LK' && opponent.grounded && opponent.state==='RSI_DASH' &&
      opponent.facing===-direction && opponent.vx*direction< -650 && !opponent.superArmor &&
      !protectedTarget && opponent.y-self.y>=210 && opponent.y-self.y<=265 &&
      distance>=280 && distance<600 && Math.abs(dz)<25 &&
      surfaceBelow(map,opponent.x,opponent.y,opponent.z,25)?.lineId===self.lineId &&
      surfaceBelow(map,opponent.x-direction*115,opponent.y+40,opponent.z,25)?.lineId===opponent.lineId;
    // A dive into Strong Iron Body can be ejected even on the first
    // stagger. Retain Awakening when we'd need to approach from behind before dropping.
    const loadedBelow=self.grounded && opponent.grounded && distance>=170 && self.y-opponent.y>=200 &&
      self.y-opponent.y<=305 && Math.abs(dz)<35 && opponent.skillId==null &&
      opponent.facing===direction && canBreakWithIronBody(opponent);
    if (!inHitstun && !loadedBelow && openingReach(self,opponent,map) && self.awakening.orbs > 0 && self.awakening.remaining <= 0 && !spearApproach &&
        inOpeningReach(self,opponent,()=>affordable(self,[chargedBolt],0))) {
      const awakening = ordinaryAwakeningKeys(self,previous);
      if (awakening) return awakening;
    }
    // A close Z can hold the catch and build core charge during Awakening.
    // Save the drill for gaps or active threats a safe jab cannot cover.
    // A confirmed two-hit dash X still needs its descent and pickup.
    if (!combo.carryingDrop && self.awakening.remaining > 0 && canStartStandingZ && self.lineId != null &&
        self.lineId === opponent.lineId && self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        !opponentThreat && opponent.state !== 'RSI_HYPER_MODE' && !opponent.manaBreak?.pendingDown &&
        !opponent.knockdown?.activated && Math.abs(height) < 45 && distance <= (closing < -2 ? 145 : 185))
      return previous.includes('Z') ? [] : ['Z'];

    // Complete the movement skill with an actual command when the partner
    // is crossing the target. Its forward motion alone does no damage.
    if (self.state === 'RSI_SI_A_RF_SHADOW_STEP' && !protectedTarget &&
        Math.abs(height) < 100 && distance < 175 && self.stateTime > 0.2)
      return previous.includes('Z') ? [] : ['Z'];

    // A dash jumper with too little MP to guard can be finished in
    // one pass. Keep the break reserve instead of preloading spears.
    if (finisher && self.awakening.remaining>1 && self.state==='RSI_DASH' &&
        self.grounded && self.facing===direction && self.lineId!=null && Math.abs(dz)<25 &&
        opponent.professionId==='LK' && opponent.hp<=opponent.hpMax*.014 && opponent.mp<15 &&
        !opponent.grounded && !opponent.downForce && opponent.lastTouchLineId===self.lineId &&
        !protectedTarget && !opponent.superArmor && opponent.wayOfSword?.state!==-2 &&
        opponent.state==='RSI_DASH_JUMP' && opponent.vx*direction< -1000 && opponent.vy>1900 &&
        distance>=980 && distance<=1125 && height>=50 && height<=100 &&
        hasFlatRunway(self,map,self.lineId,distance+100)) {
      const assault=attackKey([powerAssault],self.manaBreak.minimumCharge);
      if (assault && !previous.includes(assault)) return [assault];
    }
    // An incoming dash jump can cross the lane before a spear preload
    // pays off. Keep the break and a follow-up if 105 MP for the orbit
    // would leave less than a Drill beyond the break reserve.
    const reserveApproach = self.grounded && self.lineId!=null && !opponentDown &&
      self.awakening.remaining>2 && self.mp<self.manaBreak.minimumCharge+105+50 &&
      !self.sourceArcEnemy?.data?.length && opponent.mp>=90 && opponent.skillId==null &&
      opponent.state==='RSI_DASH_JUMP' && opponent.lastTouchLineId===self.lineId &&
      opponent.vx*direction< -1050 && Math.abs(dz)<25 &&
      (opponent.professionId==='RF' || opponent.professionId==='GM' &&
        self.state==='RSI_DASH' && self.facing===direction);
    // Match a rising GM after her protection expires. The last steps
    // of her jump and our dash carry both into the enlarged spikes.
    if (reserveApproach && opponent.professionId==='GM' && !protectedTarget &&
        !opponent.superArmor && !hasEndurance(opponent) && !opponent.forceInvincible &&
        !self.hitStop && !self.worldStop && !self.inputLock &&
        height>=220 && height<=315 && opponent.vy>0 && opponent.vy<1500 &&
        distance>=525 && distance<=615) {
      const bolt=attackKey([chargedBolt],self.manaBreak.minimumCharge);
      if (bolt && !previous.includes(bolt)) return [bolt];
    }
    // The spear summon leaves a short freeze. Use it on an exposed jump
    // only if a dash slash can reach before thaw and land on this floor.
    if (canAct && self.state==='RSI_WAIT' && self.grounded && !previous.length &&
        !self.awakening?.orbs && !self.awakening?.remaining && !self.sourceArcEnemy?.data?.length &&
        !self.buffControls?.dashBlock && !self.buffControls?.attackBlock && !self.buffControls?.jumpBlock &&
        !self.canNotAttackTime && !self.canNotJumpTime && !self.hitStop && !self.worldStop && !self.inputLock &&
        self.lineId!=null && self.lineId===opponent.lastTouchLineId && self.facing===direction &&
        opponent.skillId==null && openScreenTarget(opponent) && !opponent.grounded &&
        (opponent.state==='RSI_JUMP_UP' || opponent.state==='RSI_JUMP_DOWN') &&
        Math.abs(opponent.vx)<10 && Math.abs(dz)<20 && distance>=270 && distance<=390 &&
        height>=95 && height<=355 && !opponent.downForce && !opponent.core?.canParry) {
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      const key=affordable(self,[archenemy],self.manaBreak.minimumCharge+45);
      if (key && normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<=8 &&
          Math.abs(deck.end[2]-deck.start[2])<=25 &&
          [self.x,(self.x+opponent.x)/2,opponent.x,opponent.x+direction*245].every(x=>
            surfaceBelow(map,x,self.y+475,self.z,25)===deck)) return [key];
    }
    // Preload the spears on approach or while the opponent is getting up.
    // Their summon has no direct hit. Keep enough MP to actually win the
    // approach after summoning and never replace spears still in orbit.
    if (canAct && self.grounded && self.hitStop <= 0 && self.worldStop <= 0 &&
        (opponentDown || !inHitstun && !opponent.hitStop) &&
        !reserveApproach && !self.sourceArcEnemy?.data?.length && Math.abs(height) < 330 &&
        ((distance > 630 && distance < 1100 && (opponent.grounded || opponent.vx*direction< -450)) ||
          (opponentDown && distance > 220 && distance < 620))) {
      const key = attackKey([archenemy], Math.max(80, self.manaBreak.minimumCharge));
      // A dash jumper closing from behind can land on our lane before
      // the spears are ready. Keep moving if the knight can spend on
      // Mortal Blow and still cover a second approach.
      if (key && opponent.professionId==='LK' && !opponent.grounded && !opponent.superArmor &&
          self.state==='RSI_DASH' && self.facing!==direction && self.lineId!=null &&
          opponent.lastTouchLineId===self.lineId && opponent.state==='RSI_DASH_JUMP' &&
          opponent.vx*direction< -1000 && opponent.vy>1700 && height>25 && height<120 &&
          (opponent.mp<150 || opponent.cooldowns?.[21034]>1.8) &&
          Math.abs(dz)<25 && distance>750) return [forward];
      // A funded opponent dropping through our deck can reach the
      // ledge before a spear preload gives us control again.
      if (key && !opponentDown && opponent.professionId==='GM' && opponent.mp>=70 &&
          (!opponent.grounded || opponent.state==='RSI_JUMP_LANDING') &&
          self.lineId!=null && opponent.lastTouchLineId!==self.lineId &&
          height<0 && height> -295 && Math.abs(dz)<30 && distance>630 && map?.lines &&
          surfaceBelow(map,opponent.x,self.y+20,opponent.z,30)?.lineId===self.lineId)
        return [forward];
      if (key) return [key];
    }

    // A shared landing supports an immediate jab. At a seam keep moving
    // across the joint before attacking, as the regular approach does.
    if (crashBlade && tick-crashBlade.tick<=5 && opponent.stateSerial===crashBlade.serial &&
        opponent.professionId==='LK' && opponent.wayOfSword?.state!==-2 && inHitstun &&
        self.state==='RSI_JUMP_LANDING' && self.grounded && opponent.grounded && self.lineId!=null &&
        self.lineId===opponent.lineId && self.facing===direction && distance<=185 && Math.abs(dz)<25 &&
        Math.abs(height)<25 && !self.hitStop && !self.worldStop && !self.inputLock &&
        self.canNotAttackTime<=0 && !previous.includes('Z') && !opponent.manaBreak?.pendingDown &&
        !opponent.knockdown?.activated && !finisher) return ['Z'];
    // Keep the normal follow-up when ZZXX has already won the exchange.
    const risingLaunch = self.state === 'RSI_COMBO_ZZXX' && !opponent.grounded &&
      opponent.state === 'RSI_DAMAGE_AIR_UP' && opponent.vy > 0;
    // Arm the spears before RF slides off the short deck. The four
    // spears can pursue a low-health GM even if she pays for a break.
    if (risingLaunch && !finisher && opponent.professionId==='GM' && opponent.hp<=opponent.hpMax*.27 &&
        opponent.mp<=opponent.manaBreak.minimumCharge*1.2 && !opponent.manaBreak?.active &&
        !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated && !protectedTarget &&
        !opponent.superArmor && !self.sourceArcEnemy?.data?.length && self.awakening.remaining>3 &&
        self.grounded && self.facing===direction && self.vx*direction>350 && Math.abs(dz)<=20 &&
        distance>=110 && distance<=155 && height>=40 && height<=95 &&
        opponent.vy>=1450 && opponent.vx*direction>750 && self.lineId!=null) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      const room=(floor?.[direction>0?'end':'start']?.[0]-self.x)*direction;
      if (normalFloor(floor) && room>=5 && room<=52 && !joinedFloor(map,floor,direction)) {
        const lower=surfaceBelow(map,opponent.x,self.y+10,self.z,25);
        const upper=surfaceBelow(map,opponent.x+direction*150,self.y+300,self.z,25);
        if (normalFloor(lower) && normalFloor(upper) && lower.lineId===opponent.lastTouchLineId &&
            Math.abs(self.y-lower.start[1]-240)<=15 && Math.abs(upper.start[1]-self.y-240)<=15 &&
            surfaceBelow(map,opponent.x,self.y+300,self.z,25)===upper) {
          const key=attackKey([archenemy],self.manaBreak.minimumCharge);
          if (key && !previous.includes(key)) { combo.reset(); return [key]; }
        }
      }
    }
    // On regaining a legal cast window against sustained pressure, blunt the
    // next exchange. Reapplying Weapon Crash to an already debuffed fighter
    // would waste the escape reserve and give up initiative.
    if (incomingPressure >= 2 && !risingLaunch && !protectedTarget && self.grounded && self.facing === direction &&
        tick >= nextCatch && distance < 205 && Math.abs(height) < 100 &&
        !opponent.buffs?.some(buff => buff.templateId === 48)) {
      // A standing jab already stabilized the catch. Keep the next Z and
      // preserve the newly earned break instead of cancelling into Weapon Crash.
      if (lastOutgoing>lastIncoming && tick-lastOutgoing<12 &&
          self.state==='RSI_COMBO_Z' && self.grounded && self.mp>=self.manaBreak.minimumCharge &&
          self.mp<self.manaBreak.minimumCharge+30 && !self.awakening?.remaining &&
          opponent.professionId==='GM' && opponent.state==='RSI_DAMAGE_SMALL_BACK' &&
          opponent.grounded && !opponent.superArmor && !opponent.knockdown?.activated &&
          !opponent.manaBreak?.pendingDown && self.lineId!=null && self.lineId===opponent.lineId &&
          distance<100 && Math.abs(dz)<25 && !finisher && !opponent.invincible) {
        incomingPressure=0;
        return [];
      }
      const mana = opponent.manaBreak;
      const fundedBreak = mana?.charge >= mana?.minimumCharge && opponent.mp >= mana.minimumCharge &&
        !mana.noDetonation && !opponent.buffControls?.manaBreakBlock;
      // The dash jump already won the exchange. On the same floor,
      // standing Z reaches the falling target sooner than a new cast.
      // Clear only pressure that predates the confirmed launch.
      if (lastIncoming<lastOutgoing && tick-lastOutgoing<=36 &&
          self.awakening.remaining>0 && self.state==='RSI_COMBO_Z' && self.animationTime<.10 &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
          !opponent.grounded && !opponent.superArmor && !opponent.knockdown?.activated &&
          !opponent.manaBreak?.pendingDown && self.lineId!=null && self.lineId===opponent.lastTouchLineId &&
          opponent.vy<0 && height>0 && distance<=150 && Math.abs(dz)<35) {
        incomingPressure=0;
        return [];
      }
      // Let the standing jab already in startup challenge a funded Mana Break.
      if (fundedBreak && self.awakening.remaining > 0 && self.state === 'RSI_COMBO_Z' && self.animationTime < .10 &&
          inHitstun && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
          distance <= 102 && Math.abs(height) < 35 && Math.abs(dz) < 35) return [];
      if (airBladeHits && fallingToLowerDeck(self,opponent,map)) {
        // The jump Z has already reversed the exchange. Keep the standing
        // pickup instead of cancelling it into a strike on the upper deck.
        incomingPressure = 0;
      } else {
        const key = attackKey([cheapCatches[0]],self.hp / self.hpMax <= 0.25 ? self.manaBreak.minimumCharge : 0);
        if (key) {
          nextCatch = tick + 30;
          // When RF is still building a Mana Break reserve, wait out GM's
          // immediate counter window before paying for Weapon Crash.
          if (confirmed && self.mp < self.manaBreak.minimumCharge &&
              canCounterLandingWithIronBody(self,opponent,dz)) return [];
          return [key];
        }
      }
    }

    // A landing Z can lead into ZZ, ZZX and ZZXX without spending MP.
    // The remaining cuts deal over 13000 without criticals on this build,
    // even if Awakening ends before ZZXX. Allow for damage variation and
    // leave room for the launch. LK must be unable to fund a Mana Break.
    if (finisher && confirmed && inHitstun && tick>=nextDamage && pressureHits>=3 &&
        distance<=165 && Math.abs(dz)<=20 && height>40 && height<=100 &&
        self.state==='RSI_COMBO_Z' && self.grounded && self.facing===direction && self.lineId!=null &&
        opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
        !opponent.grounded && opponent.lastTouchLineId===self.lineId && opponent.vy< -1200 &&
        opponent.wayOfSword?.state!==-2 && opponent.mp<=55 && opponent.manaBreak?.minimumCharge>=100 &&
        opponent.hp<=12000 && !opponent.knockdown?.activated && opponent.knockdown?.now<20 &&
        self.awakening.remaining>=1 && self.stats?.physicalAttack>=1800 &&
        opponent.stats?.damageReduction<=.42 && opponent.stats?.physicalDefence<=365 &&
        !opponent.buffs?.some(b=>b.templateId===230) && hasFlatRunway(self,map,self.lineId,550))
      nextDamage=tick+66;
    // A connecting dash or air command is ordinarily a chance to earn more MP.
    if (damageSpend && confirmed && inHitstun && self.facing === direction &&
        tick >= nextCatch && /(?:DASH|JUMP)_COMBO/.test(self.state) && Math.abs(height) < 125 && distance < 310) {
      const key = attackKey(self.grounded ? [powerAssault,xCrash] : [javelin],damageReserve);
      if (key) { nextCatch = tick + 39; return [key]; }
    }

    // On an unreachable shelf the free spike offers two more contacts. X Crash
    // offers three. Buy the extra contact only when it can complete an orb.
    if (confirmedZzx && self.state === 'RSI_COMBO_ZZX' && tick >= nextDamage && self.facing === direction &&
        self.hp / self.hpMax >= .65 && inHitstun && spikeWouldLosePickup(self, opponent, map)) {
      const missingGauge = 100 - gauge;
      const buysOrb = self.awakening.orbs === 0 && lastIncoming !== tick && gaugeGain > 0 &&
        missingGauge > 2 * gaugeGain && missingGauge <= 3 * gaugeGain;
      if (opponent.hp <= opponent.hpMax * .025 ||
          buysOrb && !canJabBeforeLowShelf(self,opponent,map,combatProfile)) {
        const key = attackKey([xCrash], damageReserve);
        if (key) {
          nextDamage = tick + 280;
          pressureHits = 0;
          combo.reset();
          return [key];
        }
      }
    }
    // Power Assault travels underneath the rising ZZXX launch and can carry
    // RF beyond the next pickup. Let the confirmed aerial follow-up start.
    // A grounded jab is about to catch the descending victim. Power
    // Assault here cancels the jab and runs into the knockdown.
    const wallPickup = combo.wallPickup && self.state === 'RSI_COMBO_Z' && opponent.state === 'RSI_DAMAGE_AIR_DOWN';
    const keepBlade=finisher && inHitstun && keepZzxAgainstAnnihilation(self,opponent);
    const collectBreak=finisher && inHitstun && canCollectBreak(self,opponent,map);
    // Keep the jab when a locked Arch Enemy spear is already in range
    // to finish. Bolt can still protect the impact from a late Endurance.
    const spearFinish=finisher && inHitstun && self.grounded && self.mp<120 &&
      ['RSI_COMBO_Z','RSI_COMBO_ZZ'].includes(self.state) && distance<120 && Math.abs(dz)<25 &&
      opponent.professionId==='GM' && opponent.hp<=opponent.hpMax*.005 &&
      opponent.state==='RSI_DAMAGE_SMALL_BACK' && !protectedTarget && !opponent.superArmor &&
      !opponent.buffs?.some(b=>b.templateId===230 || b.templateId===238) &&
      (opponent.cooldowns?.[strongIronBody]>.25 || opponent.mp<90 ||
        !opponent.loadout?.some(s=>s?.skillId===strongIronBody)) &&
      self.sourceArcEnemy?.effects?.some(e=>e.alive && e.dirSpeed>0 && e.lockOnUnitUID>0 &&
        e.lockOnUnitUID!==0xffffffff && e.position &&
        Math.hypot(e.position[0]-opponent.x,e.position[1]-opponent.y-100,e.position[2]-opponent.z)<
          Math.min(520,e.dirSpeed*(e.maxLifeTime-e.nowLifeTime)));
    // Endurance can interrupt a drive after the first hit. Keep
    // the free follow-up when that hit cannot finish a buffed GM.
    const burstRisk=finisher && self.state==='RSI_COMBO_Z' && self.grounded &&
      opponent.professionId==='GM' && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
      opponent.hp>6500 && opponent.grounded && self.lineId===opponent.lineId &&
      opponent.mp>=opponent.manaBreak.minimumCharge && opponent.buffs?.some(b=>b.templateId===230);
    if (damageSpend && !burstRisk && !spearFinish && !keepBlade && !collectBreak && inHitstun && !risingLaunch && !wallPickup &&
      tick >= nextDamage && tick - lastOutgoing < 28 && pressureHits >= 3 &&
      !keepCrossFloorJab(self,opponent,map) && !imminentAirPickup(self,opponent,map,combatProfile) &&
      distance < 195 && Math.abs(height) < 110 && (finisher || combo.cycles > 0 || pressureHits >= 8)) {
      // A short wall keeps the knight within reach of both punches.
      // Budget below the fixed build's non-critical damage. Once a
      // break can fire on ZZX, count only the first punch.
      if (self.state==='RSI_COMBO_ZZX' && self.animationTime>0 && self.animationTime<=.05 && self.grounded &&
          self.lineId!=null && opponent.lineId===self.lineId && opponent.grounded &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
          opponent.wayOfSword?.state!==-2 && !opponent.superArmor && !protectedTarget &&
          self.facing===direction && distance<=130 && Math.abs(height)<8 && Math.abs(dz)<20 &&
          !previous.includes('X') && !self.buffControls?.attackBlock && !self.canNotAttackTime &&
          self.stats?.physicalAttack>=1800 && opponent.stats?.damageReduction<=.42 &&
          opponent.stats?.physicalDefence<=365 && !opponent.buffs?.some(b=>b.templateId===230) &&
          escaping?.canCharge && escaping.minimumCharge>0 && opponent.mp>=escaping.minimumCharge &&
          opponent.hp<=(escaping.charge<escaping.minimumCharge*.77 ? 10000 : 4500) &&
          !escaping.noDetonation && !opponent.buffControls?.manaBreakBlock && map?.lines) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const ledge=surfaceBelow(map,opponent.x+direction*75,self.y+280,self.z,25);
        if (normalFloor(floor) && normalFloor(ledge) && Math.abs(ledge.start[1]-self.y-240)<8 &&
            Math.abs(floor[direction>0?'end':'start'][0]-opponent.x)<45) {
          nextDamage=tick+44;
          return ['X'];
        }
      }
      // Dash X can collect a funded break over the lip before the
      // second Power Assault hit. If LK releases, follow the two cuts
      // with the free jumping pickup on the lower deck.
      if (self.state==='RSI_DASH' && self.facing===direction && self.grounded && self.lineId!=null &&
          !previous.includes('X') && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
          !opponent.grounded && opponent.vy>=550 && opponent.vy<=700 &&
          opponent.hp>opponent.hpMax*.03 && opponent.hp<=opponent.hpMax*.035 &&
          height>=-60 && height<=-30 && Math.abs(dz)<20 && !protectedTarget &&
          !opponent.superArmor && opponent.wayOfSword?.state!==-2 &&
          escaping?.minimumCharge>0 && escaping.charge>=escaping.minimumCharge &&
          opponent.mp>=escaping.minimumCharge && !escaping.noDetonation && !escaping.active &&
          !escaping.pendingDown && !opponent.buffControls?.manaBreakBlock && map?.lines) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const edge=floor?.[direction>0?'end':'start'][0];
        const room=(edge-self.x)*direction,over=(opponent.x-edge)*direction;
        const lower=normalFloor(floor) && room>=60 && room<=80 && over>=0 && over<=8 &&
          clearDropDeck(map,floor,direction,335,25);
        if (lower && lower.lineId===opponent.lastTouchLineId &&
            Math.abs(lower.start[1]-lower.end[1])<8 && Math.abs(self.y-lower.start[1]-250)<=15) {
          nextDamage=tick+48;
          return ['X'];
        }
      }
      let weaponFinish;
      // A level-five core can finish after a single critical Crash.
      // Even if one guild recovery pulse restores 40% of the first
      // hit, the fixed build keeps over 14k damage before the break.
      const heavyCrash=opponent.hp>11200 && opponent.hp<=14000 && self.core?.level===5 &&
        self.stats?.criticalRate>=100 && self.stats.criticalAttack>=1.64 &&
        opponent.stats?.antiCriticalRate===0 && opponent.stats.criticalDefence<=1 &&
        (self.buffBaseStats?.criticalRate>=100 || self.buffs?.some(b=>b.templateId===57 &&
          b.finalizers?.some(x=>x.kind==='time' && x.remaining>=.5) &&
          b.finalizers?.some(x=>x.kind==='hit' && x.remaining>=2)));
      // A held break can interrupt the second Power Assault hit. With
      // six frames of hit stop LK gains less than 0.1 MP before Crash,
      // then its 31 gauge raises a live core to level three. Budget
      // below the fixed build's 5155 + 6166 noncritical damage.
      if (finisher && confirmedZzx && self.state==='RSI_COMBO_ZZX' && self.grounded &&
          self.facing===direction && self.lineId!=null && self.lineId===opponent.lineId &&
          self.awakening.remaining>.75 && self.core?.phase==='idle' && self.core.helperLive &&
          !self.core.parrying && self.core.gauge>=30 && self.stats?.animationSpeedMultiplier>=1.37 &&
          self.stats.physicalAttack>=1800 && self.stats.magicAttack>=1790 &&
          opponent.professionId==='LK' && opponent.grounded && opponent.state==='RSI_DAMAGE_BIG_FRONT' &&
          !protectedTarget && !opponent.superArmor && opponent.wayOfSword?.state!==-2 &&
          opponent.hp>8000 && (opponent.hp<=11200 || heavyCrash) && opponent.knockdown?.now<=50 &&
          opponent.stats?.physicalDefence<=365 && opponent.stats?.magicDefence<=295 &&
          opponent.stats?.damageReduction<=.42 && !opponent.buffs?.some(b=>b.templateId===230) &&
          escaping?.canCharge && !escaping.active && !escaping.pendingDown && !escaping.noDetonation &&
          !opponent.buffControls?.manaBreakBlock && opponent.hitStop>=6/60 &&
          distance<=110 && Math.abs(height)<8 && Math.abs(dz)<20) {
        const nearlyFunded=escaping.charge>=escaping.minimumCharge*(heavyCrash ? .85 : .9) &&
          opponent.mp>=escaping.minimumCharge-5 && opponent.mp<=escaping.minimumCharge-.1 &&
          hasFlatRunway(self,map,self.lineId,300);
        // Against a wall the core can finish after Weapon Crash before
        // a funded but half-charged break reaches the next impact.
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        const corner=self.core.level>=4 && opponent.hp<=10000 &&
          opponent.mp>=escaping.minimumCharge && escaping.charge<=escaping.minimumCharge*.6 &&
          normalFloor(floor) && floor[direction>0?'nextLine':'beforeLine']===-1 &&
          Math.abs(floor.start[1]-floor.end[1])<8 &&
          Math.abs(floor[direction>0?'end':'start'][0]-opponent.x)<35;
        if (nearlyFunded || corner) weaponFinish=attackKey([weaponCrash],self.manaBreak.minimumCharge);
      }
      // Four noncritical Power Assault hits deal about 13.1k in this
      // matchup. Keep LK on the lip for ZZX and the jump down instead.
      if (finisher && confirmedZzx && self.state==='RSI_COMBO_ZZX' && self.grounded &&
          self.facing===direction && !self.awakening.remaining && opponent.professionId==='LK' &&
          opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
          opponent.state==='RSI_DAMAGE_BIG_FRONT' && !opponent.superArmor && !protectedTarget &&
          opponent.wayOfSword?.state!==-2 && opponent.mp<=40 && opponent.hp>13200 &&
          opponent.knockdown?.now<=35 && distance<=90 && Math.abs(height)<8 && Math.abs(dz)<20) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        const room=((direction>0?floor?.end:floor?.start)?.[0]-opponent.x)*direction;
        const lower=normalFloor(floor) && room>=55 && room<=95 && Math.abs(floor.start[1]-floor.end[1])<8 &&
          Math.abs(floor.start[2]-floor.end[2])<20 && clearDropDeck(map,floor,direction,300,25);
        if (lower && Math.abs(lower.start[1]-lower.end[1])<8 && Math.abs(self.y-lower.start[1]-250)<=15)
          weaponFinish=attackKey([weaponCrash],damageReserve);
      }
      // At high knockdown a drive can leave GM directly overhead,
      // outside the landing jab. X Crash keeps the hits together
      // and leaves the next screen stop funded.
      if (!finisher && nearMpCap && opponent.professionId==='GM' &&
          self.state==='RSI_WAIT' && self.grounded && self.facing===direction &&
          self.lineId!=null && opponent.lineId===self.lineId && opponent.grounded &&
          opponent.state==='RSI_DAMAGE_SMALL_FRONT' && !opponent.superArmor && !protectedTarget &&
          opponent.wayOfSword?.state!==-2 && !opponent.buffs?.some(b=>b.templateId===238) &&
          opponent.mp<70 && opponent.knockdown?.now>=60 && opponent.knockdown.now<=78 &&
          distance>=70 && distance<=125 && Math.abs(height)<8 && Math.abs(dz)<20) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<8 &&
            (floor[direction>0?'end':'start'][0]-opponent.x)*direction<=55)
          weaponFinish=attackKey([xCrash],damageReserve);
      }
      // A launch can leave the victim behind Raven. Power Assault
      // only drives forward, so keep the turn into a cheap pickup
      // available if the radial follow-up is still on cooldown.
      const key = weaponFinish ?? attackKey(self.facing === direction ? [powerAssault, chargedBolt] : [chargedBolt], damageReserve);
      if (key) {
        nextDamage = tick + 280;
        pressureHits = 0;
        combo.reset();
        return [key];
      }
    }
    // Mega Drill can leave its victim staggered just beyond point-blank range.
    if (canStartStandingZ && tick - lastDrillHit <= 55 && self.hitStop <= 0 && self.worldStop <= 0 &&
        /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(opponent.state) && Math.abs(height) < 50 &&
        distance > 145 && distance <= 190 && !previous.includes('Z')) {
      lastDrillHit = -Infinity;
      return ['Z'];
    }
    // A confirmed close jab can leave too little room for the next slash.
    if (confirmed && self.state === 'RSI_COMBO_Z' && self.animationTime >= .1 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && inHitstun && opponent.hp > 0 &&
        !opponent.knockdown?.activated && !opponent.manaBreak?.pendingDown) {
      const shelf = ledgeBehindStandingJab(self,opponent,map);
      if (shelf) {
        const inner = self.facing > 0 ? shelf.end[0] : shelf.start[0];
        const reserve = self.hp <= self.hpMax*.32 ? self.manaBreak.minimumCharge : 0;
        const key = (inner-self.x)*self.facing >= 1200 ? attackKey([shadowStep],reserve) : null;
        if (key && !previous.includes(key)) {
          combo.reset();
          return [key];
        }
        combo.reset();
        return [];
      }
    }

    const comboKeys = combo.keys(self, opponent, confirmed, map);
    // A confirmed ZZXX can leave RF waiting at the lip for the 2X window.
    // Do not count these inputs as idle time underneath a funded pursuer.
    if (combo.trackingDrop && comboKeys?.length===0 && !opponent.manaBreak?.pendingDown &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
        /^RSI_DAMAGE_AIR_(UP|FALL)$/.test(opponent.state)) armorSpacing.reset();
    if (comboKeys !== null) return comboKeys;
    // One confirmed air blade may leave enough height for a second jump.
    // Releasing down on the first swing preserves the immediate takeoff.
    // Fast-fall the second swing to pick it up with the standing Z opener.
    if (airBladeHits && self.facing === direction && distance <= 220 && Math.abs(opponent.z - self.z) < 50 &&
        self.worldStop <= 0 && self.hitStop <= 0 && self.inputLock <= 0) {
      if (!self.grounded && self.state === 'RSI_JUMP_COMBO_Z') {
        const targetDroppingAway = self.vy > 0 && height + (opponent.vy - self.vy) * .2 < -35;
        return airBladeHits >= 2 || targetDroppingAway ? ['DOWN'] : [];
      }
      if (self.grounded && ['RSI_JUMP_LANDING','RSI_WAIT','RSI_WALK'].includes(self.state)) {
        // The standing jab swings above the victim. Drop first and finish with the faster spike.
        if (!advantage && airBladeHits === 1 && self.state === 'RSI_JUMP_LANDING' && self.animationTime > 0 &&
            opponent.professionId === 'RF' && distance <= 110 && height >= -170 && height <= -85 &&
            !previous.includes('DOWN') && fallingToLowerDeck(self,opponent,map,true)) {
          edgeAirDrop = {upper:self.lineId,lower:opponent.lastTouchLineId,start:tick,spiked:false,downSerial:null};
          return ['DOWN'];
        }
        const pickupHeight = height + opponent.vy * .09;
        // The second air Z can leave a mirror above the forward step of the jab.
        // Wait for body contact on this deck so the next slash stays in front.
        if (airBladeHits>=2 && opponent.professionId==='RF' && !opponent.grounded &&
            opponent.state==='RSI_DAMAGE_AIR_SMALL' && self.lineId!=null && self.lineId===opponent.lastTouchLineId &&
            distance<=100 && Math.abs(dz)<25 && opponent.vy<=0 && pickupHeight>160) return [];
        // A close crossing on a steep bend leaves the knight directly
        // overhead. The forward step of Z would pass under the falling body.
        if (airBladeHits===1 && opponent.professionId==='LK' && !opponent.grounded &&
            opponent.state==='RSI_DAMAGE_AIR_SMALL' && self.lineId!=null &&
            self.lineId===opponent.lastTouchLineId && distance<35 && pickupHeight>125 && pickupHeight<=245) {
          const [,slope,depth]=lineMotionBasis(self,map).direction;
          if (Math.abs(slope)>.25 && Math.abs(depth)>.35) return [];
        }
        if (airBladeHits === 1 && pickupHeight > 245 && self.canNotJumpTime <= 0)
          return previous.includes('UP') ? [] : ['UP'];
        if (pickupHeight <= 245 && opponent.vy <= 0 && !previous.includes('Z')) {
          airBladeHits = 0;
          return ['Z'];
        }
        return [];
      }
    }
    if (!canAct || self.hitStop > 0 || self.worldStop > 0) return [];
    // An early Raven dash X crosses the dash Z lane before the fist starts.
    // Take the air while there is still room to clear the long ground step.
    if (!advantage && opponent.professionId === 'RF' && opponent.state === 'RSI_DASH_COMBO_X' &&
        opponent.animationTime <= 1/120 && opponent.grounded && opponent.facing === -direction &&
        opponent.vx*direction <= -700 && !opponent.superArmor && !protectedTarget &&
        self.state === 'RSI_DASH' && self.grounded && self.facing === direction && self.vx*direction >= 700 &&
        self.lineId != null && self.lineId === opponent.lineId && Math.abs(height) < 30 && Math.abs(dz) < 35 &&
        distance >= 425 && distance <= 550 && self.inputLock <= 0 && self.canNotJumpTime <= 0 &&
        !previous.includes('UP') && clearDashClashFloor(self,map,direction)) {
      mirrorDashXHop = {frame:tick,floor:self.lineId,sign:direction,falling:false};
      return [forward,'UP'];
    }
    // Hop over an advancing Grand Master dash slash once the windup is visible.
    if (!advantage && opponent.professionId === 'GM' && self.state === 'RSI_DASH' && self.grounded &&
        opponent.state === 'RSI_DASH_COMBO_Z' && opponent.grounded &&
        self.facing === direction && opponent.facing === -direction && self.vx*direction >= 700 &&
        opponent.vx*direction <= -725 && opponent.animationTime >= .02 && opponent.animationTime < .065 &&
        self.lineId != null && self.lineId === opponent.lineId && Math.abs(height) < 45 && Math.abs(dz) < 40 &&
        distance >= 380 && distance <= 470 && self.inputLock <= 0 && self.canNotJumpTime <= 0 &&
        !opponent.superArmor && !protectedTarget && !previous.includes('UP') && clearDashClashFloor(self,map,direction))
      return [forward,'UP'];
    if (mirrorClashRead) {
      const read = mirrorClashRead;
      mirrorClashRead = null;
      if (tick <= read.frame+5 && self.state === 'RSI_DASH' && self.grounded && opponent.grounded &&
          self.facing === direction && direction === read.sign && opponent.facing === -direction &&
          self.lineId === read.floor && opponent.lineId === read.floor && self.inputLock <= 0 &&
          !protectedTarget && !opponent.superArmor && opponent.skillId == null && Math.abs(dz) < 35 &&
          distance >= 395 && distance <= 550 && self.vx*direction >= 700) {
        if (opponent.state === 'RSI_DASH_COMBO_Z' && opponent.animationTime <= 1/120 &&
            self.canNotJumpTime <= 0 && !previous.includes('UP')) {
          dashClashHop = {frame:tick,floor:self.lineId,sign:direction};
          return [forward,'UP'];
        }
        if (opponent.state === 'RSI_DASH' && !previous.includes('Z')) {
          // A pair of uninterrupted dashes will reach the grounded fist
          // together. Use the longer step of dash X before that clash.
          if (tick === read.frame+4 && distance >= 425 && distance <= 455 &&
              self.canNotAttackTime <= 0 && self.mp < 20 && opponent.mp < 20 &&
              opponent.vx*direction <= -700 && !previous.includes('X')) return [forward,'X'];
          // Keep reading while there is room to hop over a late dash fist.
          if (tick < read.frame+5 && distance > 425 && opponent.vx*direction <= -700 && self.canNotJumpTime <= 0) {
            mirrorClashRead = read;
            return [forward];
          }
          return [forward,'Z'];
        }
      }
    }
    // A knight still landing can start a longer jab after our fist commits.
    // Take the free second jump while the knight has to finish landing.
    if (opponent.professionId === 'LK' && !advantage && !protectedTarget &&
        !opponent.superArmor && opponent.skillId == null && !opponent.awakening?.orbs && !opponent.awakening?.remaining &&
        self.mp < 20 && opponent.mp < 20 &&
        self.grounded && self.state === 'RSI_DASH' && self.animationTime <= .015 && self.facing === direction &&
        opponent.grounded && opponent.state === 'RSI_DASH_JUMP_LANDING' && opponent.animationTime <= .012 &&
        opponent.facing === -direction && self.lineId != null && self.lineId === opponent.lineId &&
        self.vx*direction >= 710 && opponent.vx*direction <= -475 &&
        distance >= 520 && distance <= 550 && Math.abs(height) < 25 && Math.abs(dz) < 35 &&
        self.inputLock <= 0 && self.canNotJumpTime <= 0 && !previous.includes('UP') &&
        clearDashClashFloor(self,map,direction)) {
      dashClashHop = {frame:tick,floor:self.lineId,sign:direction,landingRead:true};
      return [forward,'UP'];
    }
    // The dash fist needs to start before either sword can reach RF. Require
    // a committed run from both fighters for the longer Grand Master window.
    if (self.state === 'RSI_DASH' && self.grounded && self.facing === direction &&
        opponent.state === 'RSI_DASH' && opponent.grounded &&
        opponent.facing === -direction && !protectedTarget && !opponent.superArmor &&
        self.lineId != null && self.lineId === opponent.lineId && Math.abs(height) < 65 &&
        Math.abs(dz) < 60) {
      const versusKnight = opponent.professionId === 'LK' && closing > 5 && distance >= 530 && distance <= 690;
      const versusGrandMaster = opponent.professionId === 'GM' && self.mp < 30 && self.inputLock <= 0 &&
        Math.abs(height) < 55 && Math.abs(dz) < 50 && self.vx*direction > 560 && opponent.vx*direction < -560 &&
        closing > 8 && distance >= 650 && distance <= 770;
      // Both dashes can carry their full air velocity through the touchdown.
      // Strike during that sample to avoid reaching the usual dash Z together.
      const landingMirror = sharedLandingFloor === self.lineId && self.animationTime <= 1/120 &&
        opponent.animationTime <= 1/120 && self.vx*direction >= 1100 && opponent.vx*direction <= -1100 &&
        distance > 515 && distance <= 560;
      const versusRaven = !advantage && opponent.professionId === 'RF' && self.inputLock <= 0 &&
        self.canNotAttackTime <= 0 && Math.abs(height) < 55 && Math.abs(dz) < 50 &&
        self.vx*direction >= 700 && opponent.vx*direction <= -700 && closing > 8 &&
        (landingMirror || self.animationTime >= 1/60 && opponent.animationTime >= 1/60 &&
          distance > 450 && distance <= 515);
      if ((versusKnight || versusGrandMaster || versusRaven) && !attackKey(cheapCatches, 0)) {
        // On a shared Raven touchdown, a short read can distinguish an early
        // opposing fist from a continued dash before committing the same startup.
        if (versusRaven && landingMirror && self.mp < 20 && opponent.mp < 20 &&
            self.canNotJumpTime <= 0 && clearDashClashFloor(self,map,direction)) {
          mirrorClashRead = {frame:tick,floor:self.lineId,sign:direction};
          return [forward];
        }
        if (versusKnight && !advantage && sharedLandingFloor === self.lineId && self.mp < 20 && opponent.mp < 20 &&
            opponent.awakening?.orbs <= 0 && opponent.awakening?.remaining <= 0 &&
            self.vx*direction >= 1100 && opponent.vx*direction <= -1100 &&
            distance <= 600 && !previous.includes('UP') && !(self.canNotJumpTime > 0) &&
            self.inputLock <= 0 && clearDashClashFloor(self,map,direction)) {
          dashClashHop = {frame:tick,floor:self.lineId,sign:direction};
          return [forward,'UP'];
        }
        return previous.includes('Z') ? [forward] : [forward,'Z'];
      }
    }
    // Allow time for dash recovery and standing Z startup. A joined section
    // of the same deck can support the same pickup.
    if (self.grounded && self.facing === direction && self.inputLock <= 0 && !protectedTarget && !advantage &&
        !opponent.grounded && opponent.state === 'RSI_DAMAGE_AIR_SMALL' && self.lineId != null &&
        Math.abs(self.y - opponent.landPosition?.[1]) < 55 && Math.abs(dz) < 45 && Math.abs(opponent.vx) < 310 &&
        opponent.vy <= -560 && joinedLandingFloor(self, opponent, map)) {
      const lead = 11/60;
      const landingHeight = opponent.y - opponent.landPosition[1] + (opponent.vy - 2000*lead)*lead;
      if (self.state === 'RSI_DASH' && distance >= 168 && distance <= 240 && landingHeight >= -35 && landingHeight <= 50) return [];
      if (self.state === 'RSI_DASH_END' && height >= 35 && height <= 280 && distance < 240) {
        if (distance <= 160 && height <= 125 && self.animationTime >= .1 && !previous.includes('Z')) return ['Z'];
        return [];
      }
    }
    // Stay on the supported deck while the rising jump crosses overhead.
    // With a clear descent, use the standing jab before taking another jump.
    if (self.grounded && tick > risingJumpBrakeUntil && tick <= risingJumpBrakeUntil + 50 &&
        ['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state) &&
        !opponent.grounded && self.lineId != null && self.lineId === opponent.lastTouchLineId &&
        !protectedTarget && !opponent.superArmor && Math.abs(dz) < 45) {
      const floor = map?.lines?.find(line => line.lineId === self.lineId);
      if (floor) {
        if (height >= -15 && height <= 140 && opponent.vy < -320 &&
            distance >= 55 && distance <= 285 && self.facing === direction &&
            ['RSI_WAIT','RSI_WALK'].includes(self.state) && !opponentThreat && !(self.canNotAttackTime > 0))
          return previous.includes('Z') ? [] : ['Z'];
        const edge = direction > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
        if (height > 125 && distance < 400 && (self.x-edge)*direction > 175) {
          const away = direction > 0 ? 'LEFT' : 'RIGHT';
          if (distance < 195 && self.state === 'RSI_WALK' && previous.includes(away)) return [];
          return [away];
        }
      }
    }
    const takeoff = airCatchTakeoff(self, opponent, map, previous);
    if (takeoff !== null) return takeoff;
    if (advantage && canStartStandingZ && !opponentThreat && self.lineId != null && self.lineId === opponent.lineId &&
        Math.abs(height) < 45 && distance <= (closing < -1.5 ? 165 : 235))
      return previous.includes('Z') ? [] : ['Z'];

    // Commit to screen stop against a visible approach, whiff or retreat.
    // X Crash reaches farther in front. Charged Bolt covers either side
    // and can catch an airborne opponent that would clear the X slashes.
    const verticalGap = Math.abs(height);
    const facingTarget = self.facing === direction;
    if (self.grounded && !protectedTarget && !inHitstun && tick >= nextCatch && tick - lastOutgoing > 24) {
      const crossing = !facingTarget || !opponent.grounded || closing > 2 && distance < 155;
      const boltRange = distance < 495 && verticalGap < 230;
      const xRange = facingTarget && distance < 610 && verticalGap < 145;
      // A different lane can share our screen position on a bend.
      // Keep moving toward the join before attempting a screen catch.
      if (!opponent.grounded && Math.abs(dz)>540 && self.lineId!=null && map?.lines &&
          self.lineId!==opponent.lastTouchLineId && (boltRange || xRange)) {
        const [ax,,az]=lineMotionBasis(self,map).direction;
        const along=(opponent.x-self.x)*ax+dz*az;
        const path=retreatArc(map,self,Math.sign(along));
        if (!(path?.reach>=160))
          return approach(self,opponent,map,direction,distance,height,!advantage);
        // Joined ramps may span several line IDs while staying on one attack axis.
        // Meet an incoming jump with X Crash, but follow one moving away.
        const sameRamp=!boltRange && freeJumpStates.has(opponent.state) && opponent.vy>0 &&
          along*direction>0 && Math.abs(dx*az-dz*ax)<35 &&
          path.lines.has(map.lines.find(line=>line.lineId===opponent.lastTouchLineId));
        if (!sameRamp) {
          const key=along>0?'RIGHT':'LEFT';
          return self.state==='RSI_WALK' && previous.includes(key)?[]:[key];
        }
        if (opponent.vx*direction>=0) return [forward];
      }
      const committed = opponentThreat || tick <= punishUntil || Math.abs(closing) > 1.5;
      if ((committed || distance >= 265) && (xRange || boltRange)) {
        // A descending red knight can land behind the ledge before
        // Charged Bolt connects. Step out over the lower floor so the
        // next attempt meets him in the air instead of triggering rage.
        if (!facingTarget && boltRange && self.state==='RSI_JUMP_LANDING' && self.lineId!=null &&
            opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 &&
            !opponent.grounded && opponent.state==='RSI_JUMP_COMBO_Z' && opponent.vy< -850 &&
            height< -120 && distance<160 && Math.abs(dz)<30 && !finisher && map?.lines) {
          const lower=x=>surfaceBelow(map,x,self.y-30,self.z,25);
          const deck=lower(opponent.x);
          if (normalFloor(deck) && self.y-deck.start[1]<320 && self.y-deck.start[1]>165 &&
              Math.abs(deck.start[1]-deck.end[1])<8 && lower(self.x+610*self.facing)===deck) {
            const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge+80);
            if (step && !previous.includes(step)) {
              stepReturn.arm(opponent,map,deck,-self.facing,tick);
              return [step];
            }
          }
        }
        // A side switch and a depleted MP bar do not disarm Endurance.
        // Decide on the escape before paying for a new screen stop.
        if (hasEndurance(opponent) && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock) {
          // Cross the rising slash with Drill's armor before the
          // counter can absorb a full Bolt. Keep a break at low HP.
          if (boltRange && !opponent.grounded && opponent.state==='RSI_DASH_JUMP_COMBO_Z' &&
              distance<70 && Math.abs(dz)<25 && height< -145 && opponent.vy>=0 && opponent.vy<=450 &&
              self.lineId!=null && self.lineId!==opponent.lastTouchLineId && map?.lines &&
              surfaceBelow(map,opponent.x,self.y+20,opponent.z,25)?.lineId===self.lineId &&
              self.facing===opponent.facing && !self.inputLock && !self.worldStop && !self.hitStop) {
            const drill=attackKey([megaDrill],self.hp/self.hpMax<.55?self.manaBreak.minimumCharge:0);
            if (drill && !previous.includes(drill)) return [drill];
          }
          if (!enduranceExit?.cross && boltRange && crossing && self.facing===direction &&
              shelfPassUnder(self,opponent,map,direction)) {
            const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
            if (step && !previous.includes(step)) {
              enduranceExit={side:direction,cross:true,shadow:true,base:self.lineId,start:tick};
              return [step];
            }
          }
          if (!enduranceExit?.cross && boltRange && crossing && wallPass(self,opponent,map,direction)) {
            enduranceExit={side:direction,cross:true,base:self.lineId,start:tick};
            return ['DOWN'];
          }
          // A retreat chosen on the previous deck can expire at a wall.
          // Recheck it before a stale exit allows a paid attack into Endurance.
          if (enduranceExit && !enduranceExit.cross && !enduranceExit.wall &&
              !enduranceRunway(self,map,enduranceExit.side)) enduranceExit=null;
          if (!enduranceExit && !self.superArmor && !self.invincible) {
            if (enduranceRunway(self,map,-direction)) {
              enduranceExit={side:-direction,jump:true};
              return [direction>0?'LEFT':'RIGHT'];
            }
            return [forward,'UP'];
          }
        }
        // The return jump below the shelf is still out of jab range.
        // Without a core, Bolt would knock the target down before RF
        // recovers. Close on the lip and intercept the rising crossing.
        if (!finisher && !self.awakening.remaining && self.state==='RSI_WALK' &&
            facingTarget && !opponentThreat && opponent.state==='RSI_JUMP_UP' &&
            !opponent.grounded && opponent.vy>950 && opponent.vx*direction< -275 &&
            distance>=235 && distance<=325 && height< -150 && Math.abs(dz)<25 &&
            self.lineId!=null && opponent.lastTouchLineId!==self.lineId &&
            surfaceBelow(map,opponent.x,self.y+25,self.z,25)?.lineId===self.lineId) {
          nextCatch=tick+18;
          return [forward];
        }
        const moves = [];
        // The first few frames of a fast closing jump bring GM into
        // Bolt range and above X Crash before either screen stop.
        if (xRange && !boltRange && self.state==='RSI_DASH' && self.vx*direction>650 &&
            !self.awakening.remaining && self.lineId!=null && opponent.lastTouchLineId===self.lineId &&
            opponent.professionId==='GM' && !opponent.superArmor && !opponent.downForce &&
            opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && opponent.vy>1800 &&
            opponent.vx*direction< -1100 && height>=85 && Math.abs(dz)<20 &&
            distance+(opponent.vx-self.vx)*direction*4/60<495)
          moves.push(chargedBolt);
        if (crossing && boltRange) moves.push(chargedBolt);
        if (xRange) moves.push(xCrash);
        if (!crossing && boltRange) moves.push(chargedBolt);
        const reserve = self.hp / self.hpMax < 0.55 ? self.manaBreak.minimumCharge : 0;
        const key = attackKey(moves, reserve);
        if (key) {
          // GM is rising over the ramp into a shared upper floor.
          // Clear the lip with a short dash jump, cancel the landing
          // immediately and meet her at platform height with a free Z.
          if (xRange && boltRange && self.state==='RSI_WALK' && previous.includes(forward) &&
              self.mp>=self.manaBreak.minimumCharge && key===attackKey([xCrash],0) &&
              !attackKey([xCrash],self.manaBreak.minimumCharge) &&
              opponent.professionId==='GM' && opponent.state==='RSI_JUMP_UP' &&
              !opponent.grounded && !opponent.downForce && opponent.vy>1450 && opponent.vy<1800 &&
              opponent.vx*direction< -400 && opponent.vx*direction> -700 && Math.abs(dz)<20 &&
              height>40 && height<95 && distance>=355 && distance<=420 &&
              !self.canNotJumpTime && !self.canNotAttackTime && !self.inputLock &&
              !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock && map?.lines) {
            const ground=map.lines.find(l=>l.lineId===self.lineId);
            const shelf=surfaceBelow(map,self.x+direction*155,self.y+385,self.z,20);
            if (normalFloor(ground) && normalFloor(shelf) &&
                joinedFloor(map,ground,direction)?.lineId===opponent.lastTouchLineId &&
                shelf.start[1]-self.y>=315 && shelf.start[1]-self.y<=355 &&
                Math.abs(shelf.start[1]-shelf.end[1])<5 &&
                surfaceBelow(map,opponent.x+opponent.vx*.3,self.y+385,self.z,20)===shelf) {
              walkIntercept={id:opponent.id,start:tick,dir:direction,step:true};
              return [];
            }
          }
          // A fast rising jump can pass over X Crash while the blade is
          // still coming out. Preserve a break and intercept on the way up.
          if (xRange && !boltRange && self.state==='RSI_WALK' && self.vx*direction>400 &&
              self.mp>=self.manaBreak.minimumCharge && !attackKey([xCrash],self.manaBreak.minimumCharge) &&
              !self.canNotJumpTime && !self.canNotAttackTime && !self.inputLock &&
              !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
              !previous.includes('UP') && !previous.includes('Z') && map?.lines &&
              opponent.professionId==='GM' && opponent.state==='RSI_DASH_JUMP' &&
              !opponent.grounded && !opponent.superArmor && !opponent.downForce &&
              opponent.vy>1050 && opponent.vx*direction< -1100 && height>=-20 && Math.abs(dz)<20 &&
              distance+(opponent.vx-self.vx)*direction*4/60<495) {
            const floor=map.lines.find(l=>l.lineId===self.lineId);
            if (normalFloor(floor) && (opponent.lastTouchLineId===floor.lineId ||
                joinedFloor(map,floor,direction)?.lineId===opponent.lastTouchLineId)) {
              walkIntercept={id:opponent.id,start:tick,dir:direction};
              return [forward,'UP'];
            }
          }
          // Turn first. Re-evaluate X Crash against the next visible approach.
          if (!facingTarget && distance>=325 && canDodgeRearBolt(self,opponent,map,distance) &&
              attackKey([xCrash],reserve)) return [forward];
          if (xRange && waitForCrashDrop(self,opponent,map,direction,distance,height,dz) &&
              attackKey([xCrash],reserve)===key) {
            if (opponent.professionId==='GM' && !(opponent.cooldowns?.[drasticCharge]>.05) &&
                opponent.loadout?.some(s=>s?.skillId===drasticCharge) && affordable(self,[shadowStep],reserve))
              crashRead={target:opponent.id,until:tick+3};
            return [];
          }
          if (opponent.professionId==='RF' && self.mp>=self.manaBreak.minimumCharge &&
              !attackKey(moves,self.manaBreak.minimumCharge)) {
            const entry=rfMirrorApproach(self,opponent,map,previous);
            if (entry) return entry;
          }
          // A funded mirror can contest a long X Crash from the same lane.
          // Refresh the expiring awakening before spending the charged break's MP.
          if (moves[0] === xCrash && !advantage && opponent.professionId === 'RF' &&
              self.state === 'RSI_WAIT' && self.animationTime <= .025 && opponent.grounded &&
              self.lineId != null && self.lineId === opponent.lineId && Math.abs(dz) < 45 &&
              verticalGap < 45 && distance >= 400 && opponent.facing === -direction &&
              opponent.vx * direction < -430 && opponent.skillId == null && !opponent.superArmor &&
              opponent.mp >= 80 && !(opponent.cooldowns?.[xCrash] > .05) &&
              opponent.loadout?.some(slot => slot?.skillId === xCrash) &&
              self.awakening.orbs >= 2 && self.awakening.remaining > 0 && self.awakening.remaining <= 8 &&
              self.passivePolicy?.awakening?.canReawaken && self.manaBreak.charge >= self.manaBreak.minimumCharge) {
            const crash = skillAvailability(self.loadout.findIndex(slot => slot?.skillId === xCrash));
            if (crash?.key === key && self.mp - crash.mpCost < self.manaBreak.charge) {
              const awakening = openingReach(self,opponent,map) && ordinaryAwakeningKeys(self, previous);
              if (awakening) return awakening;
            }
          }
          nextCatch = tick + 45;
          return [key];
        }
      }
    }

    if (!protectedTarget && self.facing === direction && Math.abs(height) < 110 && self.grounded) {
      const reserve = self.hp / self.hpMax <= 0.55 ? self.manaBreak.minimumCharge : 0;
      const lunge = distance > 165 && distance < 440 &&
        (tick <= punishUntil || closing < -2 || closing > 1.5 || opponentThreat && tick - threatSince >= 5);
      // Let a retreating Raven reveal an Awakening cancel before spending the
      // remaining MP from a protected rise on a grounded lunge.
      const retreatCanAwaken = opponent.professionId === 'RF' && opponent.state === 'RSI_DASH' &&
        opponent.facing === direction && opponent.vx * direction > 700 && distance >= 195 &&
        opponent.awakening.orbs > 0 && (!opponent.awakening.remaining || opponent.passivePolicy?.awakening?.canReawaken) &&
        self.state === 'RSI_WALK' && self.forceInvincible > 0 && self.mp < 80;
      if (lunge && !retreatCanAwaken && !inHitstun && tick >= nextCatch) {
        // A fast drop can turn into a retreat before a long Drill reaches.
        // Brake the dash for one sample, or meet the landing with a walking jab.
        if (opponent.professionId === 'LK' && (self.state === 'RSI_WALK' || self.state === 'RSI_DASH') &&
            self.lineId != null && opponent.lastTouchLineId === self.lineId && !opponent.grounded &&
            opponent.state === 'RSI_DASH_JUMP' && !opponent.superArmor && !opponentThreat &&
            opponent.vy < -1400 && opponent.vx * direction < -700 && distance > 350 && height >= 0 &&
            Math.abs(dz) < 40 && !previous.includes('Z') && !(self.canNotAttackTime > 0)) {
          return self.state === 'RSI_DASH' ? [] : [forward, 'Z'];
        }
        // The strike lands after startup. Include the distance a visibly
        // advancing fighter will travel before Weapon Crash makes contact.
        const intercept = distance < 350 && distance - Math.max(0, closing) * 8 <= 285;
        const moves = intercept ? cheapCatches : [megaDrill];
        const key = attackKey(moves, reserve);
        if (key) {
          // After a paid break, the knight can cancel a fast landing into
          // a turn. Wait for an actual advance before committing a long Drill.
          if (!intercept && advantage?.paid > 0 && opponent.professionId === 'LK' &&
              self.lineId != null && self.lineId === opponent.lineId && !opponentThreat &&
              !opponent.superArmor && opponent.grounded && distance >= 350 &&
              (opponent.state === 'RSI_DASH_JUMP_POWER_LANDING' ||
               opponent.state === 'RSI_WALK' || opponent.state === 'RSI_WAIT'))
            return [forward];
          const entry = !intercept && rfPaidMirrorEntry(self,opponent,map,previous,advantage);
          if (entry) return [forward,entry];
          nextCatch = tick + 50;
          return [key];
        }
      }
      if (distance <= 185 && opponentThreat && repeatedAttack >= 1 && tick - threatSince >= 5 &&
          tick >= nextShadow && tick - lastOutgoing > 25 && opponent.facing === -direction) {
        const key = affordable(self, [shadowStep], reserve);
        if (key) { nextShadow = tick + 65; return [key]; }
      }
      if (self.state === 'RSI_DASH' && closing > 1.5 && distance > 100) {
        if (distance < 225) {
          // A rising GM can already be above the running jab when it becomes active.
          // Let the native dash recovery run for five samples before choosing a new entry.
          if (opponent.professionId === 'GM' && opponent.state === 'RSI_JUMP_UP' && !opponent.grounded &&
              self.lineId != null && self.lineId === opponent.lastTouchLineId && Math.abs(dz) < 45 &&
              height >= 70 && distance >= 125 && distance <= 220 && opponent.vy > 1000 &&
              opponent.facing === -direction && opponent.vx * direction < -300) {
            risingJumpBrakeUntil = tick + 4;
            return [];
          }
          return [forward, 'Z'];
        }
        // The fist needs a running start against an approaching fighter. A frontal
        // Lord Knight dash can threaten this entire gap before the fist connects.
        const swordRush = opponent.professionId === 'LK' && opponent.state === 'RSI_DASH' && opponent.facing === -direction;
        if (distance <= 450 && opponent.grounded && !opponent.superArmor && !swordRush &&
            !opponent.state.includes('DASH_COMBO_') && self.lineId != null && self.lineId === opponent.lineId &&
            Math.abs(height) < 55 && Math.abs(self.z - opponent.z) < 45 && !previous.includes('Z') &&
            !attackKey(cheapCatches, reserve)) return [forward, 'Z'];
      }
    }
    if (damageSpend && !self.grounded && !protectedTarget && tick >= nextDamage && distance < 305 && height > -230 && height < 100 &&
        (tick - lastOutgoing < 30 || opponentThreat && tick - threatSince >= 5)) {
      const key = attackKey([javelin], damageReserve);
      if (key) { nextDamage = tick + 240; return [key]; }
    }
    if (tick >= nextEvade && opponentThreat && tick - threatSince >= 5 &&
      opponent.facing === -direction && distance < (opponent.skillId != null ? 320 : 180) &&
      Math.abs(height) < 140 && tick - lastOutgoing > 20) {
      const bound = direction > 0 ? map?.bounds?.min?.[0] : map?.bounds?.max?.[0];
      const cornered = Number.isFinite(bound) && Math.abs(self.x - bound) < 140;
      evadeDirection = cornered ? forward : direction > 0 ? 'LEFT' : 'RIGHT';
      evadeUntil = tick + 16;
      nextEvade = tick + 43;
      return cornered || opponent.skillId != null ? [evadeDirection, 'UP'] : [evadeDirection];
    }
    if (tick < evadeUntil) return [evadeDirection];
    if (opponentDown || opponent.invincible || opponent.forceInvincible > 0) {
      combo.reset();
      if (distance < 130) return [direction > 0 ? 'LEFT' : 'RIGHT'];
      if (distance < 220) return [];
      return approach(self, opponent, map, direction, distance, height);
    }
    // Dash X reaches a frozen runner on its eighth tick. Strike while
    // the stop still covers startup, before Roll can beat the drill.
    if (self.state==='RSI_DASH' && self.grounded && self.facing===direction &&
        self.awakening.remaining>0 && self.canNotAttackTime<=0 && !previous.includes('X') &&
        opponent.professionId==='LK' && opponent.state==='RSI_DASH' &&
        opponent.facing===-direction && opponent.grounded && opponent.lineId===self.lineId &&
        Math.round(opponent.worldStop*60)>=9 && opponent.worldStop<=13/60 && !opponent.superArmor &&
        !protectedTarget && distance>=115 && distance<=215 && Math.abs(height)<10 && Math.abs(dz)<15 &&
        [0,180,340].every(d=>surfaceBelow(map,opponent.x+d*direction,opponent.y+50,opponent.z,25)?.lineId===self.lineId))
      return [forward,'X'];
    if (Math.abs(height) < 100 && distance <= 160 && self.facing === direction && self.grounded) {
      approachTicks = 0;
      if (!inHitstun && tick >= nextCatch && tick - lastOutgoing > 38) {
        const weaponDebuff = opponent.buffs?.some(buff => buff.templateId === 48);
        const catches = !canCleanse && (weaponDebuff || distance > 120) ? [megaDrill, weaponCrash] : cheapCatches;
        const breakCost = self.manaBreak.minimumCharge;
        // Preserve a reachable break. At healthy HP and low MP, inexpensive
        // openers can still be used while building resources from command hits.
        const reserve = self.hp / self.hpMax < 0.55 || self.mp >= breakCost * 0.8 ? breakCost : 0;
        const key = attackKey(catches, reserve);
        if (key) {
          if (awaitingAwakeningCatch && !advantage?.protected && !advantage?.groundFire &&
              canCatchFrozenMirror(self,opponent,map,previous)) {
            // Charge only if the first spike will reach before thaw.
            const cap = advantage ? Math.min(80,2*advantage.budget) : 80;
            const bolt = opponent.worldStop >= 36/60 && affordable(self,[chargedBolt],breakCost,cap);
            if (bolt && !previous.includes(bolt)) {
              nextCatch = tick + 85;
              return [bolt];
            }
            // The lower pickup after dash-Z needs Javelin. Do not start
            // the drop if it would leave a gap or consume the break reserve.
            const slot = self.loadout.findIndex(entry=>entry?.skillId===javelin);
            const air = slot>=0 && skillAvailability(slot);
            if (air && air.cooldownRemaining<=0 && self.mp>=breakCost+air.mpCost) {
              nextCatch = tick + 20;
              return [];
            }
          }
          nextCatch = tick + 85;
          return [key];
        }
      }
      if (distance <= 102) return previous.includes('Z') ? [] : ['Z'];
    }
    // Beyond this range the first Z can still clip, but its follow-up may miss.
    if (tick > 1 && canStartStandingZ && self.lineId != null && self.lineId === opponent.lineId && Math.abs(height) < 45 &&
        !opponent.state.startsWith('RSI_DAMAGE_') && (!opponentThreat || opponent.facing === direction) &&
        distance > 102 && distance <= (closing < -1.5 ? 265 : 320))
      return previous.includes('Z') ? [] : ['Z'];
    if (airBladeAligned && !isClimbingToOpponent(self,opponent)) {
      const movement = airBladeGap > 150 ? [forward] : [];
      if (airBladeCanHit && !movement.length && waitForRisingCarry(self,opponent,map)) return [];
      return airBladeCanHit ? [...movement,'Z'] : movement;
    }
    return approach(self, opponent, map, direction, distance, height, !advantage);
  }

  return {
    reset,
    input(self, opponent, events = [], map) {
      tick++;
      const packet = keys => {
        const held=adjustIntent ? adjustIntent(self,opponent,map,tick,previous,keys,events) : keys;
        const bait=guardBait.keys(self,opponent,map,tick);
        if (bait) return finishPacket(bait);
        if (!held.length && previous.includes('Z') && keepRfClashHold(self,opponent)) return finishPacket(['Z']);
        const intent=held.length ? held : lakeStep(self,opponent,map,previous) ?? held;
        return finishPacket(standoffStep.keys(self,opponent,map,tick,previous,intent) ?? intent);
      };
      const fallStep=priorJump && priorJump.target===opponent.id && priorJump.action===opponent.stateSerial
        ? priorJump.vy-opponent.vy : 0;
      priorJump=opponent.state==='RSI_DASH_JUMP' && !opponent.hitStop && !opponent.worldStop
        ? {target:opponent.id,action:opponent.stateSerial,vy:opponent.vy}:null;
      const stop=opponent.sourceStopQueues?.world?.at(-1);
      if (self.state==='RSI_JUMP_COMBO_Z' && !self.grounded && !opponent.grounded &&
          stop?.sourceId===self.id && stop.remaining>0 && opponent.worldStop>0)
        stoppedSlash={target:opponent.id,serial:self.stateSerial,tick};
      // On split ramps the landing point below RF can belong to a
      // different depth lane. Down cannot bridge that gap in a stop.
      const splitRamp=opponent.professionId==='GM' && self.y-opponent.y>275 &&
        Math.abs(self.z-opponent.z)>210 && self.lastTouchLineId!==opponent.lastTouchLineId;
      allowOpening=!splitRamp && openingReach(self,opponent,map);
      guardReply.observe(self,events,tick);
      // The sword was interrupted. Do not spend the newly built
      // break reserve on a counter to the previous exchange.
      if (swordApproach.confirmed(self,opponent,tick,events) ||
          frozenRamp.confirmed(self,opponent,tick,events)) incomingPressure=0;
      const keys=choose(self,opponent,events,map);
      const passage=standupPass.keys(self,opponent,map,tick,previous);
      if (passage) return packet(passage);
      const floorRun=floorEscape.keys(self,opponent,map,tick,previous,paidWindow,keys);
      if (floorRun) return packet(floorRun);
      const close=gmFreeze.approach(self,opponent,map,tick,allowOpening && keys.includes('AWAKEN'),allowOpening);
      if (close) return packet(close);
      const gmPickup=gmFreeze.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch,keys,events);
      if (gmPickup) return packet(gmPickup);
      const shelfRise=shelfClimb.keys(self,opponent,map,tick,previous,paidWindow,keys,events);
      if (shelfRise) return packet(shelfRise);
      const turn=raisedTurn.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (turn) {
        if (self.grounded && turn.includes('Z')) incomingPressure=0;
        return packet(turn);
      }
      const chase=lowChase.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (chase) {
        if (self.grounded && chase.includes('Z')) incomingPressure=0;
        return packet(chase);
      }
      const lipRiseKeys=lipRise.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (lipRiseKeys) return packet(lipRiseKeys);
      const falling=fallingSlash.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (falling) {
        if (self.grounded && falling.includes('Z') && opponent.state==='RSI_DAMAGE_SMALL_BACK')
          incomingPressure=0;
        return packet(falling);
      }
      const dropCatch=ledgeStop.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (dropCatch) return packet(dropCatch);
      const riseKeys=frozenRise.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (riseKeys) return packet(riseKeys);
      const rampKeys=frozenRamp.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (rampKeys) return packet(rampKeys);
      if (awaitingAwakeningCatch && opponent.worldStop>0) {
        const turn=turnAtFrozenLip(self,opponent,map,previous);
        if (turn) return packet(turn);
        const run=uphillStopRush(self,opponent,map,previous);
        if (run) return packet(run);
      }
      const meeting=airMeet.keys(self,opponent,tick,previous,keys,events);
      if (meeting) return packet(meeting);
      const lift=shelfLift.keys(self,opponent,map,tick,previous,keys,affordable,xCrash);
      if (lift) return packet(lift);
      const turnSlash=shelfTurnSlash.keys(self,opponent,map,tick,previous,events,
        ()=>affordable(self,[megaDrill],0,50));
      if (turnSlash) return packet(turnSlash);
      const dropRunKeys=enduranceDropRun.keys(self,opponent,map,tick);
      if (dropRunKeys) return packet(dropRunKeys);
      const swordApproachKeys=swordApproach.keys(self,opponent,map,tick,previous);
      if (swordApproachKeys) return packet(swordApproachKeys);
      const destructionCrossKeys=destructionCross.keys(self,opponent,map,tick,previous,events);
      if (destructionCrossKeys) return packet(destructionCrossKeys);
      const slopeTurnKeys=slopeTurn.keys(self,opponent,map,tick,previous,events);
      if (slopeTurnKeys) return packet(slopeTurnKeys);
      const crossed=wakeCross.keys(self,opponent,map,tick,previous,paidWindow,keys);
      if (crossed) return packet(crossed);
      const awayGuard=armoredJabExit.keys(self,opponent,map,tick,keys);
      if (awayGuard) {combo.reset();return packet(awayGuard);}
      // A walking jump carries RF above a rising knight just beyond
      // the shelf. Finish the dash input before pressing Up.
      if (awaitingAwakeningCatch && self.awakening?.remaining>0 && self.grounded && self.lineId!=null &&
          ['RSI_WAIT','RSI_WALK'].includes(self.state) && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !self.buffControls?.inputBlock &&
          !self.canNotJumpTime && !self.canNotAttackTime && map?.lines &&
          opponent.professionId==='LK' && opponent.state==='RSI_DASH_JUMP' && !opponent.grounded &&
          opponent.lastTouchLineId===self.lineId && stop?.sourceId===self.id && opponent.worldStop>.48 &&
          !opponent.invincible && !opponent.forceInvincible && !opponent.superArmor &&
          opponent.vx*self.facing<0 && opponent.vy>0 && Math.abs(opponent.z-self.z)<25) {
        const dir=self.facing,forward=dir>0?'RIGHT':'LEFT';
        const gap=(opponent.x-self.x)*dir,rise=opponent.y-self.y;
        if (gap>=300 && gap<=365 && rise>=145 && rise<200 && keys.every(k=>k===forward || k==='UP')) {
          const shelf=surfaceBelow(map,self.x,self.y+275,self.z,25);
          const lip=shelf?.[dir>0?'end':'start'];
          const beyond=(opponent.x-lip?.[0])*dir;
          if (normalFloor(shelf) && beyond>0 && beyond<=100 && Math.abs(shelf.start[1]-shelf.end[1])<8 &&
              lip[1]-opponent.y>=40 && lip[1]-opponent.y<=85)
            return packet(self.state==='RSI_WALK' && self.vx*dir>0 && previous.includes(forward)?[]:[forward]);
        }
      }
      const lowerKeys=lowerWallCatch.keys(self,opponent,map,tick,previous,events);
      if (lowerKeys!==null) return packet(lowerKeys);
      const reboundKeys=upperReturn.keys(self,opponent,map,tick,events,previous);
      if (reboundKeys!==null)return packet(reboundKeys);
      const raisedKeys=raisedLanding.keys(self,opponent,map,tick,events,previous);
      if (raisedKeys!==null)return packet(raisedKeys);
      const carry=shelfCarry.keys(self,opponent,map,tick,events,previous);
      if (carry!==null)return packet(carry);
      // A dash-jump landing resumes the dash first. Keep the Up edge
      // for the next frame, including a second cut at an airborne target.
      if (self.grounded && self.state==='RSI_DASH_JUMP_LANDING' && self.lineId!=null &&
          self.lineId===opponent.lastTouchLineId && !opponent.grounded &&
          opponent.professionId==='LK' && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock && !(self.canNotJumpTime>0) &&
          !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
          !opponent.worldStop && !opponent.hitStop && opponent.skillId==null &&
          keys.length===2 && keys.includes('UP') && keys.includes(self.facing>0?'RIGHT':'LEFT') &&
          Math.abs(self.z-opponent.z)<20) {
        const gap=(opponent.x-self.x)*self.facing,rise=opponent.y-self.y;
        const first=opponent.state==='RSI_JUMP_UP' && rise>=90 && rise<170 &&
          opponent.vy>950 && opponent.vx*self.facing< -300;
        const again=opponent.state==='RSI_DAMAGE_AIR_SMALL' && rise>=215 && rise<=300 &&
          Math.abs(opponent.vy)<270 && opponent.vx*self.facing>360 && tick-lastOutgoing<=14;
        if ((first || again) && gap>140 && gap<265) return packet(keys.filter(k=>k!=='UP'));
      }
      // A second rising cut too early lets the target land and roll.
      // Close the vertical gap before swinging across the falling target.
      if (self.state==='RSI_DASH_JUMP' && !self.grounded && self.lastTouchLineId!=null &&
          self.lastTouchLineId===opponent.lastTouchLineId && !opponent.grounded &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
          !self.hitStop && !opponent.hitStop && !self.worldStop && !opponent.worldStop &&
          !opponent.invincible && !opponent.superArmor && !opponent.forceInvincible &&
          !self.inputLock && !self.buffControls?.attackBlock && !self.buffControls?.inputBlock &&
          !self.canNotAttackTime && Math.abs(self.z-opponent.z)<20 &&
          self.vy>750 && opponent.vy<0 && self.facing*opponent.vx>150 &&
          tick-lastOutgoing<=22 && !previous.includes('Z')) {
        const gap=(opponent.x-self.x)*self.facing,dy=opponent.y-self.y;
        if (gap>45 && gap<225 && dy> -50 && dy<300)
          return packet(dy>15 || gap>100 ? [self.facing>0?'RIGHT':'LEFT']:['Z']);
      }
      // When turning on landing, the dash consumes the first input.
      // Leave Up released so the following frame can start a dash jump
      // to the approaching fighter's shelf instead of running off the lip.
      if (opponent.professionId==='GM' && lastIncoming===-Infinity && lastOutgoing===-Infinity &&
          opponent.state==='RSI_WALK' && opponent.grounded && opponent.lineId!=null &&
          !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
          map?.lines && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.inputBlock && !self.manaBreak?.active &&
          (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_JUMP_DOWN')) {
        const dx=opponent.x-self.x,dz=opponent.z-self.z,dy=opponent.y-self.y;
        const [x,y,z]=lineMotionBasis(opponent,map).direction;
        const gap=Math.hypot(dx,dz);
        if (opponent.vx*dx<0 && Math.abs(dx*z-dz*x)<30 && Math.abs(z)>.2 && Math.abs(y)<.08) {
          if (self.grounded && self.state==='RSI_JUMP_LANDING' && self.lineId!==opponent.lineId &&
              dx*self.facing<0 && dy>205 && dy<270 && gap>285 && gap<495 &&
              keys.includes('UP') && keys.includes(dx>0?'RIGHT':'LEFT') &&
              !self.buffControls?.jumpBlock) return packet(keys.filter(k=>k!=='UP'));
          // Once above that floor, lead the last few frames of descent
          // with Z. Waiting for landing gives the walking jab priority.
          if (!self.grounded && self.lastTouchLineId===opponent.lineId &&
              self.state==='RSI_JUMP_DOWN' && dx*self.facing>0 && self.vy<0 &&
              dy< -35 && dy> -105 && gap>50 && gap<140 &&
              !self.buffControls?.attackBlock && !(self.canNotAttackTime>0) &&
              !previous.includes('Z')) return packet(['Z']);
        }
      }
      const turnBack=stepReturn.keys(self,opponent,map,tick,keys);
      if (turnBack!==null) return packet(turnBack);
      const highCut=highKnightCut.keys(self,opponent,map,tick,previous,events,keys,tick-lastOutgoing);
      if (highCut!==null) return packet(highCut);
      const landingKeys=stopLanding.keys(self,opponent,map,tick,previous,events,keys,
        awaitingAwakeningCatch,stoppedSlash);
      if (landingKeys!==null) return packet(landingKeys);
      const risingExit=burstLanding.keys(self,opponent,map,tick,previous,events,keys,
        ()=>{
          // Allow only the recovery from the first four protected
          // ticks of Step. A stopped clock grants no extra recovery.
          const recovery=naturalMpGain({baseRate:combatProfile?.(self)?.components?.MP_CHANGE_RATE,elapsed:4/60});
          return affordable(self,[shadowStep],self.grounded?self.manaBreak.minimumCharge-(recovery??0):0);
        });
      if (risingExit!==null) {
        if (burstLanding.escaping()) combo.reset();
        return packet(risingExit);
      }
      const passKeys=guardedPass.keys(self,opponent,map,previous,()=>affordable(self,[shadowStep],0));
      if (passKeys!==null) return packet(passKeys);
      const pickupKeys=pickupExit.keys(self,opponent,map,tick,previous,
        lastOutgoing>lastIncoming?tick-lastOutgoing:Infinity,
        ()=>affordable(self,[shadowStep],self.manaBreak.minimumCharge));
      if (pickupKeys!==null) {
        combo.reset();
        return packet(pickupKeys);
      }
      const wakeKeys=lowerWakeEscape.keys(self,opponent,map,tick,previous,keys,events,
        ()=>affordable(self,[shadowStep],self.manaBreak.minimumCharge));
      if (wakeKeys) return packet(wakeKeys);
      // Charged Bolt needs the entire remaining stop to reach an
      // incoming Raven below the lip. If the core is ready to follow,
      // cast from rest instead of spending the startup margin walking.
      if (opponent.professionId==='RF' && self.state==='RSI_WAIT' && self.grounded &&
          self.lineId!=null && !self.inputLock && !self.hitStop && !self.worldStop &&
          !self.canNotAttackTime && !self.buffControls?.inputBlock && !self.buffControls?.attackBlock &&
          self.awakening?.remaining>.75 && self.core?.phase==='idle' && self.core.level>=2 &&
          self.core.helperLive && !self.core.parrying && !paidWindow?.groundFire && !paidWindow?.protected &&
          keys.length===1 && keys[0]===(self.facing>0?'RIGHT':'LEFT') &&
          stop?.sourceId===self.id && opponent.worldStop>=36/60 &&
          opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && !opponent.invincible &&
          !opponent.superArmor && !opponent.core?.parrying && !opponent.forceInvincible &&
          opponent.facing===-self.facing && opponent.vx*self.facing< -1000 && opponent.vy< -950 &&
          opponent.hp<=opponent.hpMax*.12 && Math.abs(opponent.z-self.z)<25 &&
          self.y-opponent.y>110 && self.y-opponent.y<190) {
        const gap=(opponent.x-self.x)*self.facing;
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        const edge=self.facing>0?floor?.end:floor?.start;
        if (gap>=210 && gap<=310 && normalFloor(floor) && Math.abs(edge[0]-opponent.x)<=85) {
          const bolt=affordable(self,[chargedBolt],self.manaBreak.minimumCharge);
          if (bolt && !previous.includes(bolt)) return packet([bolt]);
        }
      }
      // Do not spend the stop on the first frame of a fast landing
      // below the ramp. Close into standing Z range while GM recovers.
      if (self.grounded && self.state==='RSI_DASH' && self.vx*self.facing>650 &&
          opponent.professionId==='GM' && opponent.state==='RSI_DASH_JUMP_POWER_LANDING' &&
          opponent.facing===-self.facing && opponent.vx*self.facing< -500 &&
          self.y>opponent.y && self.y-opponent.y<80 && Math.abs(self.z-opponent.z)<30 &&
          !opponent.superArmor && !opponent.invincible && keys.includes('AWAKEN') &&
          !self.buffControls?.dashBlock && map?.lines) {
        const gap=(opponent.x-self.x)*self.facing;
        const ramp=map.lines.find(l=>l.lineId===self.lineId);
        if (gap>320 && gap<395 && normalFloor(ramp) && (ramp.start[1]-ramp.end[1])*self.facing>=80 &&
            joinedFloor(map,ramp,self.facing)?.lineId===opponent.lineId)
          return packet([self.facing>0?'RIGHT':'LEFT']);
      }
      // A rising dash jump clears X Crash on a downhill approach. Meet the
      // jump without spending the break reserve and follow a visible fast fall.
      if (opponent.professionId==='GM' && opponent.state==='RSI_DASH_JUMP' &&
          !opponent.grounded && !opponent.superArmor && !opponent.invincible &&
          self.facing===-opponent.facing && Math.abs(self.z-opponent.z)<30 &&
          opponent.vx*self.facing< -1100 && !self.inputLock && !self.hitStop &&
          !self.worldStop && self.skillId==null && !self.canNotAttackTime && map?.lines) {
        const gap=(opponent.x-self.x)*self.facing,height=self.y-opponent.y;
        const forward=self.facing>0?'RIGHT':'LEFT';
        // Above the slope the rising target clears the front of X Crash.
        // Close on the connected lower floor instead. If she fast-falls,
        // let her land before committing the available Awakening.
        if (self.grounded && self.state==='RSI_DASH' && self.vx*self.facing>650 &&
            self.awakening?.orbs>0 && !self.awakening.remaining && !self.buffControls?.dashBlock &&
            self.mp<self.manaBreak.minimumCharge+80 && height<0 && height> -155 &&
            (gap>540 && gap<620 && opponent.vy>2100 && keys.includes(affordable(self,[xCrash],0)) ||
             gap>345 && gap<535 && opponent.vy< -1600 && keys.includes('AWAKEN'))) {
          const ramp=map.lines.find(l=>l.lineId===self.lineId);
          const lower=normalFloor(ramp) && joinedFloor(map,ramp,self.facing);
          if (lower && lower.lineId===opponent.lastTouchLineId && Math.abs(lower.end[1]-lower.start[1])<8 &&
              (ramp.start[1]-ramp.end[1])*self.facing>=80) return packet([forward]);
        }
        const takeoff=self.state==='RSI_DASH' && self.grounded && self.vx*self.facing>650 &&
          gap>540 && gap<620 && height>15 && height<140 && opponent.vy>2100 &&
          !self.canNotJumpTime && !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock &&
          self.mp<self.manaBreak.minimumCharge+80 && keys.includes(affordable(self,[xCrash],0));
        const follow=self.state==='RSI_DASH_JUMP' && self.vx*self.facing>1000 && self.vy>1000 &&
          gap>=320 && gap<=385 && height>160 && height<230 && opponent.vy< -1600 &&
          keys.every(k=>k===forward);
        if (takeoff || follow) {
          const floor=map.lines.find(l=>l.lineId===(takeoff?self.lineId:self.lastTouchLineId));
          const next=normalFloor(floor) && joinedFloor(map,floor,self.facing);
          const ramp=next && (next.lineId===opponent.lastTouchLineId?floor:next);
          if (ramp && (ramp.start[1]-ramp.end[1])*self.facing>=80 &&
              (ramp===floor || joinedFloor(map,ramp,self.facing)?.lineId===opponent.lastTouchLineId))
            return packet([forward,takeoff?'UP':'DOWN']);
        }
      }
      // The knight can roll under the screen stop. Use the shelf overhead
      // when his descending jump is already about to touch the floor.
      if (self.grounded && self.lineId!=null && self.state==='RSI_WALK' &&
          opponent.professionId==='LK' && opponent.state==='RSI_DASH_JUMP' && opponent.vy< -1800 &&
          opponent.vx*self.facing< -1100 && opponent.y>self.y && opponent.y-self.y<90 &&
          opponent.lastTouchLineId===self.lineId && opponent.wayOfSword?.state===-2 &&
          Math.abs(opponent.z-self.z)<30 && (opponent.x-self.x)*self.facing>520 &&
          !self.inputLock && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
          keys.includes(affordable(self,[xCrash],0)) && map?.lines) {
        const shelf=surfaceBelow(map,self.x+185*self.facing,self.y+325,self.z,25);
        if (normalFloor(shelf) && shelf.start[1]-self.y>=180 && shelf.end[1]-self.y<=300)
          return packet([self.facing>0?'RIGHT':'LEFT','UP']);
      }
      const shelfKeys=risingShelf.intercept(self,opponent,map,tick,keys,previous,lastOutgoing,lastIncoming);
      if (shelfKeys!==null) return packet(shelfKeys);
      // A reverse jump stalls in Drastic Charge. Use the uphill lane
      // until the armored pursuit falls behind, then keep the crest.
      if (opponent.professionId==='GM' && opponent.skillId===drasticCharge &&
          opponent.wayOfSword?.state===-2 && opponent.superArmor && opponent.grounded &&
          self.mp<self.manaBreak.minimumCharge && self.facing===opponent.facing &&
          Math.abs(self.z-opponent.z)<40 && !self.inputLock && !self.hitStop && !self.worldStop &&
          self.skillId==null && !self.invincible && !self.buffControls?.jumpBlock && map?.lines) {
        const dir=self.facing,gap=(self.x-opponent.x)*dir;
        const forward=dir>0?'RIGHT':'LEFT',back=dir>0?'LEFT':'RIGHT';
        if (gap>180 && gap<450 && self.vx*dir>600 &&
            (self.lineId??self.lastTouchLineId)===opponent.lineId) {
          if (opponent.state==='ESI_A_SGM_DRASTIC_CHARGE_END' && self.state==='RSI_DASH' &&
              self.grounded && self.y-opponent.y>80 && (!keys.length || keys.includes(back)) &&
              retreatArc(map,self,dir)?.reach>=550) return packet([forward]);
          if (opponent.vx*dir>400 && gap<350) {
            const ramp=surfaceBelow(map,self.x+500*dir,opponent.y+300,self.z,25);
            if (normalFloor(ramp) && (ramp.end[1]-ramp.start[1])*dir>60) {
              if (self.state==='RSI_DASH' && !self.canNotJumpTime && keys.includes(back) &&
                  keys.includes('UP') && retreatArc(map,self,dir)?.reach>=900)
                return packet([forward,'UP']);
              if (self.state==='RSI_DASH_JUMP' && self.vy>0 && !keys.length)
                return packet([forward]);
            }
          }
        }
      }
      const gmKeys=grandMasterApproach(self,opponent,map,previous,keys,affordable);
      if (gmKeys) return packet(gmKeys);
      // Repeated Down inputs on a solid sloping ramp leave RF still.
      // Follow its depth toward the lower lane until the lanes align.
      if (opponent.professionId==='GM' && self.grounded && self.y-opponent.y>180 &&
          Math.abs(self.z-opponent.z)>210 && Math.abs(self.x-opponent.x)<430 &&
          self.lineId!==opponent.lastTouchLineId && map?.lines &&
          ['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state) &&
          !self.inputLock && !self.worldStop && !self.hitStop && self.skillId==null &&
          keys.every(k=>k==='DOWN' || k==='AWAKEN') && !opponent.worldStop) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[2]-floor.start[2])>100) {
          const dir=Math.sign((floor.end[2]-floor.start[2])*(opponent.z-self.z));
          const room=(floor[dir>0?'end':'start'][0]-self.x)*dir;
          if (room>260) return packet([dir>0?'RIGHT':'LEFT']);
        }
      }
      // Iron Body can start while Raven is still landing a jump slash.
      // Turning to dash exposes his back before the dash can clear Z.
      // Face the jab for the core guard, then let the normal Shadow Step cancel run.
      if (self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId!=null &&
          opponent.professionId==='LK' && opponent.grounded && self.lineId===opponent.lineId &&
          opponent.superArmor && opponent.state==='RSI_COMBO_Z' && opponent.animationTime<.14 &&
          self.facing===-opponent.facing && (opponent.x-self.x)*self.facing>0 &&
          Math.abs(opponent.x-self.x)<140 && Math.abs(opponent.z-self.z)<25 && Math.abs(opponent.y-self.y)<20 &&
          self.awakening?.remaining>.75 && self.core?.phase==='idle' && self.core.level>=1 &&
          self.core.helperLive && !self.core.parrying && !self.inputLock && !self.worldStop && !self.hitStop &&
          affordable(self,[shadowStep],self.mp>=self.manaBreak.minimumCharge?self.manaBreak.minimumCharge:0))
        return packet([]);
      // A knight with an orb can awaken on landing before a fresh dash
      // reaches him. At a wall, exceed the usual half-payment cap only
      // when X Crash still leaves a full mana break.
      if (paidWindow?.paid>0 && !paidWindow.protected && !paidWindow.groundFire &&
          self.state==='RSI_WAIT' && self.grounded && self.lineId!=null && map?.lines &&
          !self.inputLock && !self.hitStop && !self.worldStop && !self.canNotAttackTime &&
          keys.every(k=>k===(self.facing>0?'RIGHT':'LEFT')) &&
          opponent.professionId==='LK' && opponent.state==='RSI_JUMP_LANDING' &&
          opponent.grounded && opponent.lineId===self.lineId && opponent.facing===-self.facing &&
          opponent.vx*self.facing < -350 && opponent.awakening?.orbs>0 &&
          !opponent.awakening.remaining && !opponent.superArmor && !opponent.invincible &&
          !(opponent.forceInvincible>0) && opponent.wayOfSword?.state!==-2 &&
          Math.abs(opponent.y-self.y)<20 && Math.abs(opponent.z-self.z)<20 &&
          (opponent.x-self.x)*self.facing>=460 && (opponent.x-self.x)*self.facing<=535) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && floor[self.facing>0?'beforeLine':'nextLine']===-2 &&
            retreatArc(map,self,-self.facing)?.reach<=230) {
          const crash=affordable(self,[xCrash],self.manaBreak.minimumCharge);
          if (crash && !previous.includes(crash)) return packet([crash]);
        }
      }
      // RF lands on the shelf, but the rising knight was clipped just
      // below its lip. Step off the back edge to turn for the next air Z.
      if (self.state==='RSI_JUMP_LANDING' && self.grounded && self.lineId!=null && map?.lines &&
          opponent.professionId==='LK' && !opponent.grounded && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
          !opponent.superArmor && !opponent.invincible && !opponent.manaBreak?.pendingDown &&
          !opponent.knockdown?.activated && opponent.wayOfSword?.state!==-2 &&
          !self.inputLock && !self.hitStop && !self.worldStop && self.skillId==null &&
          !self.buffControls?.dashBlock && !self.buffControls?.inputBlock &&
          Math.abs(self.z-opponent.z)<25 && (opponent.x-self.x)*self.facing>0 &&
          Math.abs(opponent.x-self.x)>=65 && Math.abs(opponent.x-self.x)<=105 &&
          opponent.vy<0 && opponent.vy>=-200 &&
          self.y-opponent.y>=40 && self.y-opponent.y<=55 &&
          events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_Z')) {
        const lower=surfaceBelow(map,opponent.x,opponent.y+5,opponent.z,25);
        const reach=retreatArc(map,self,-self.facing)?.reach;
        if (reach>=12 && reach<=35 && normalFloor(lower) && lower.lineId===opponent.lastTouchLineId &&
            self.y-lower.start[1]>=210 && self.y-lower.start[1]<=270 &&
            [self.x,self.x-self.facing*60,opponent.x+self.facing*170].every(x=>
              surfaceBelow(map,x,self.y-25,self.z,25)===lower))
          return packet([self.facing>0?'LEFT':'RIGHT']);
      }
      const lipKeys=lipRun.keys(self,opponent,map,tick);
      if (lipKeys) return packet(lipKeys);
      // Sprint under a descending opponent. Brake with down + Z as
      // RF reaches the frozen feet and jab on the first safe landing.
      if (!risingVault && self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
          self.awakening?.remaining>0 && opponent.professionId==='GM' && opponent.worldStop>=35/60 &&
          opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
          opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && !opponent.invincible &&
          !opponent.superArmor && !opponent.forceInvincible && opponent.lastTouchLineId===self.lineId && opponent.mp<100 &&
          Math.abs(self.z-opponent.z)<25 && opponent.facing===-self.facing &&
          (opponent.x-self.x)*self.facing>=310 && (opponent.x-self.x)*self.facing<=345 &&
          opponent.y-self.y>=240 && opponent.y-self.y<=265 && opponent.vy< -650 &&
          opponent.vx*self.facing< -1000 && !self.buffControls?.dashBlock &&
          !self.buffControls?.jumpBlock && !self.canNotJumpTime)
        risingVault={start:tick,side:self.facing,foe:opponent.id};
      if (risingVault) {
        const p=risingVault,age=tick-p.start,f=p.side>0?'RIGHT':'LEFT';
        if (age>40 || opponent.id!==p.foe || self.skillId!=null || self.hitStop || self.worldStop ||
            self.inputLock || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
            self.buffControls?.downBlock || self.buffControls?.jumpBlock || self.buffControls?.dashBlock ||
            opponent.superArmor || opponent.invincible || opponent.forceInvincible || opponent.hp<=0 ||
            !(opponent.worldStop>0 || opponent.state.startsWith('RSI_DAMAGE_'))) risingVault=null;
        else if (p.slash) {
          if (!self.grounded) return packet(['DOWN']);
          risingVault=null;
          if (self.state==='RSI_DASH_JUMP_LANDING' && opponent.state.startsWith('RSI_DAMAGE_'))
            return packet(['Z']);
        } else if (age===1) return packet([]);
        else if (self.grounded) {
          if (self.state==='RSI_DASH' && (opponent.x-self.x)*p.side<=250) return packet([f,'UP']);
          return packet([f]);
        } else if (self.state==='RSI_DASH_JUMP') {
          if (self.y<opponent.y) return packet([f]);
          p.slash=true;
          return packet(['DOWN','Z']);
        } else risingVault=null;
      }
      // Stay below a knight's high dash jump. Turning back in the air leaves
      // Raven above the landing point when the knight can awaken.
      if (paidWindow?.paid>0 && !paidWindow.protected && !paidWindow.groundFire &&
          (self.state==='RSI_WALK' || self.state==='RSI_DASH') && self.grounded && self.lineId!=null &&
          !self.inputLock && !self.hitStop && !self.worldStop && !self.canNotAttackTime && self.skillId==null &&
          opponent.professionId==='LK' && opponent.state==='RSI_DASH_JUMP' &&
          opponent.awakening?.orbs>0 && !opponent.awakening?.remaining && !opponent.superArmor &&
          !opponent.invincible && !opponent.worldStop && !opponent.hitStop &&
          opponent.lastTouchLineId===self.lineId && opponent.vx*opponent.facing>1000 &&
          Math.abs(self.z-opponent.z)<35) {
        const gap=(self.x-opponent.x)*opponent.facing,height=opponent.y-self.y;
        const away=opponent.facing>0?'RIGHT':'LEFT',toward=opponent.facing>0?'LEFT':'RIGHT';
        const retreat=self.facing===opponent.facing && self.vx*self.facing>400;
        const safe=self.awakening?.remaining>0 && opponent.wayOfSword?.state!==-2;
        const surplus=safe && opponent.mp<opponent.manaBreak.minimumCharge && self.mp>=self.mpMax*.9;
        if (self.state==='RSI_WALK' && safe && keys.every(k=>k===away || k===toward || k==='UP')) {
          // Reverse the step into a ground dash under the rising blade.
          if (retreat && gap>590 && gap<685 && height>305 && opponent.vy>350 &&
              keys.includes(away) && keys.includes('UP')) return packet([toward]);
          // With a nearly full bar, shorten the approach to Charged Bolt range.
          if (surplus && gap>275 && gap<490 && height>250 && opponent.vy<0 &&
              (self.facing===opponent.facing || keys.includes(away)) &&
              affordable(self,[chargedBolt],self.manaBreak.minimumCharge)) {
            if (!retreat || keys.length!==1 || keys[0]!==away ||
                !walkIntoBoltRange(gap,height,(self.vx-opponent.vx)*opponent.facing,opponent.vy,fallStep))
              return packet([toward]);
          }
        }
        // Catch the descending knight while preserving a full mana break.
        if (retreat && (self.state==='RSI_WALK' || surplus && self.vx*self.facing>650 && gap>185) &&
            opponent.vy< -1000 && gap>160 && gap<265 && height>0 && height<185 &&
            keys.length===1 && keys[0]===away) {
          const bolt=affordable(self,[chargedBolt],self.manaBreak.minimumCharge);
          if (bolt && !previous.includes(bolt)) return packet([bolt]);
        }
      }
      // After the core hit, jumping here lets the knight land first.
      // Turn on the ground, then jab the falling body into the normal loop.
      if (tick-lastBolt<42 && self.grounded && self.lineId!=null &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_BIG_BACK' &&
          !opponent.superArmor && !opponent.invincible && !opponent.knockdown?.activated &&
          !opponent.manaBreak?.pendingDown && !opponent.manaBreak?.active && !opponent.grounded &&
          self.skillId==null && !self.canNotAttackTime && !self.hitStop && !self.worldStop && !self.inputLock &&
          Math.abs(self.x-opponent.x)<140 && Math.abs(self.z-opponent.z)<35 &&
          opponent.y-self.y<145 && opponent.y-self.y>75 && opponent.vy<0) {
        const turn=opponent.x>self.x?'RIGHT':'LEFT';
        if (self.state==='RSI_WAIT' && (opponent.x-self.x)*self.facing<0)
          return packet([turn]);
        if (self.state==='RSI_WALK' && (opponent.x-self.x)*self.facing>0)
          return packet(['Z']);
      }
      const springKeys=springCounter.keys(self,opponent,map,tick,previous,()=>affordable(self,[shadowStep],0));
      if (springKeys) {
        if (self.state==='RSI_COMBO_ZZX') nextShadow=tick+65;
        combo.reset();
        return packet(springKeys);
      }
      const leaveBurst=burstRetreat.keys(self,opponent,map,tick,previous,events,tick-lastAirBlade,
        lastIncoming<lastCrash && lastOutgoing===lastCrash ? tick-lastCrash : Infinity,
        lastIncoming<lastBolt ? tick-lastBolt : Infinity);
      if (leaveBurst) {
        combo.reset();
        return packet(leaveBurst);
      }
      const slashKeys=closeSlash.keys(self,opponent,map,tick,previous,events);
      if (slashKeys) return packet(slashKeys);
      const landing=paidWindow?.protected || paidWindow?.groundFire ? frozenLanding.reset() :
        frozenLanding.keys(self,opponent,map,tick,previous,events,awaitingAwakeningCatch);
      if (landing) {
        if (self.grounded && landing.includes('Z')) incomingPressure=0;
        return packet(landing);
      }
      const turnJump=rearLedgeCatch.keys(self,opponent,map,tick);
      if (turnJump) return packet(turnJump);
      // A stored spear still in flight can lift GM over a landing jab.
      if (spikeLandingJab.ready(self,opponent,map,tick,events) && !spearLanding &&
          lastIncoming<lastOutgoing && !previous.includes('Z')) {
        incomingPressure=0;
        return packet(['Z']);
      }
      const underKeys=lowerSpringSprint.keys(self,opponent,map,tick,previous,keys);
      if (underKeys) return packet(underKeys);
      const stepOnRebound=reboundPickup.keys(self,opponent,map,tick,previous,keys);
      if (stepOnRebound) return packet(stepOnRebound);
      if (canCrossEnduranceChase(self,opponent,map)) {
        const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
        if (step && !previous.includes(step)) {
          nextShadow=tick+65;
          return packet([self.facing>0?'LEFT':'RIGHT',step]);
        }
      }

      const doubleExit=doubleAwakeningExit.keys(self,opponent,map,tick,previous,awaitingAwakeningCatch);
      if (doubleExit) return packet(doubleExit);
      const ledgeKeys=ledgeJump.keys(self,opponent,map,tick,previous);
      if (ledgeKeys) return packet(ledgeKeys);
      const rearKeys=rearShelf.keys(self,opponent,map,tick,previous,
        awaitingAwakeningCatch && !paidWindow?.protected && !paidWindow?.groundFire);
      if (rearKeys) return packet(rearKeys);
      const dropStrike=frozenKnightDrop.keys(self,opponent,map,tick,previous);
      if (dropStrike) {
        if (tick===lastAirBlade && lastIncoming<lastOutgoing) incomingPressure=0;
        return packet(dropStrike);
      }
      const crestFall=frozenCrestFall.keys(self,opponent,map,tick,events);
      if (crestFall) {
        // The confirmed aerial strike ended the previous pressure.
        // Keep the landing jab free of a defensive Drill cancel.
        if (tick===lastAirBlade) incomingPressure=0;
        return packet(crestFall);
      }
      const rampSpike=frozenRampSpike.keys(self,opponent,map,tick,previous,events,
        awaitingAwakeningCatch && !paidWindow?.protected && !paidWindow?.groundFire);
      if (rampSpike) {
        if (self.grounded && rampSpike.includes('Z')) incomingPressure=0;
        return packet(rampSpike);
      }
      const rearSpike=frozenRearSpike.keys(self,opponent,map,tick,previous,events,
        awaitingAwakeningCatch && !paidWindow?.protected && !paidWindow?.groundFire,keys);
      if (rearSpike) {
        if (self.grounded && rearSpike.includes('Z')) incomingPressure=0;
        return packet(rearSpike);
      }

      const backTurn=frozenBackTurn.keys(self,opponent,map,tick,previous,events,
        awaitingAwakeningCatch && !paidWindow?.protected && !paidWindow?.groundFire);
      if (backTurn) return packet(backTurn);
      const landingJab=ravenLandingJab.keys(self,opponent,map,tick,previous,events,stoppedSlash);
      if (landingJab) {
        if (self.grounded && landingJab.includes('Z')) incomingPressure=0;
        return packet(landingJab);
      }

      if (self.hp<=self.hpMax*.12 && self.grounded && opponent.professionId==='LK' &&
          !opponent.grounded && (opponent.state==='RSI_JUMP_UP' || opponent.state==='RSI_DAMAGE_BIG_BACK')) {
        const bolt=affordable(self,[chargedBolt],self.manaBreak.minimumCharge);
        const lift=ledgeLift;
        const confirmed=lift && lift.target===opponent.id && lift.swing===self.stateSerial &&
          lift.reaction===opponent.stateSerial && tick-lift.tick<18;
        const route=ledgeBolt(self,opponent,map,previous,bolt,confirmed);
        if (route) {
          if (route[0]===bolt)
            ledgeFinish={target:opponent.id,deck:self.lineId,tick};
          return packet(route);
        }
      }
      // Only complete our own ledge cast. The attacking core leaves LK
      // suspended for a short airborne hit before the lower landing.
      if (ledgeFinish) {
        const f=ledgeFinish;
        // An input alone cannot authorize the follow-up. Confirm the
        // cast on the next sample and wait for its own damage.
        if (!f.started) f.started=events.some(e=>e.type==='skillStarted' &&
          e.actorId===self.id && e.skillId===chargedBolt);
        if (!f.started || f.target!==opponent.id || tick-f.tick>90 || self.hp<=0 || opponent.hp<=0 ||
            self.state.startsWith('RSI_DAMAGE_') || opponent.manaBreak?.pendingDown ||
            opponent.grounded || opponent.invincible || opponent.superArmor) ledgeFinish=null;
        else if (f.hit && self.state==='RSI_JUMP_UP' && previous.includes('UP') &&
            self.lastTouchLineId===f.deck && self.core?.phase==='attack' &&
            opponent.state==='RSI_DAMAGE_AIR_SMALL' && opponent.hp<=5200 &&
            !self.hitStop && !self.inputLock && !self.worldStop && !self.canNotAttackTime &&
            !self.buffControls?.attackBlock && !self.buffControls?.inputBlock &&
            !opponent.forceInvincible && !opponent.knockdown?.activated &&
            Math.abs(self.z-opponent.z)<20 && (opponent.x-self.x)*self.facing>20 &&
            (opponent.x-self.x)*self.facing<145 && opponent.y-self.y>95 && opponent.y-self.y<210) {
          ledgeFinish=null;
          return packet(['X']);
        }
      }

      if (allowOpening && holdForCrossing(self,opponent,map)) allowOpening=false;
      // Let a crossing GM commit to the descent before spending the
      // orb. Cancelling the dash too early leaves the target behind.
      if ((orbCross || allowOpening && keys.includes('AWAKEN')) && self.grounded &&
          self.lineId!=null && opponent.professionId==='GM' &&
          self.awakening?.orbs>0 && !(self.awakening.remaining>0) &&
          !self.hitStop && !self.worldStop && !self.inputLock && self.skillId==null &&
          openScreenTarget(opponent) && opponent.skillId==null && !hasEndurance(opponent)) {
        const rise=opponent.y-self.y,dx=opponent.x-self.x,dz=opponent.z-self.z;
        if (!orbCross && self.state==='RSI_DASH' && opponent.state==='RSI_JUMP_DOWN' &&
            self.facing===opponent.facing && dx*self.facing< -65 && dx*self.facing> -160 &&
            rise>=330 && rise<=410 && opponent.vy<0 && opponent.vx*self.facing>350 &&
            Math.abs(dz)<25 && opponent.lastTouchLineId===self.lineId)
          orbCross={start:tick,target:opponent.id,follow:false};
        if (!orbCross && self.state==='RSI_WALK' && opponent.state==='RSI_JUMP_UP' &&
            self.facing!==opponent.facing && Math.hypot(dx,dz)<18 && rise>=190 && rise<=250 &&
            opponent.vy>=800 && opponent.vy<1300 && opponent.vx*opponent.facing>400 &&
            opponent.lastTouchLineId===self.lineId && !canBreakWithIronBody(opponent))
          orbCross={start:tick,target:opponent.id,follow:true};
        if (orbCross && orbCross.target===opponent.id && tick-orbCross.start<=22 &&
            !opponent.grounded && Math.hypot(dx,dz)<175 && rise>100 && rise<=420 &&
            ['RSI_JUMP_DOWN','RSI_JUMP_UP'].includes(opponent.state)) {
          if (orbCross.follow && opponent.vy> -125) return packet([opponent.facing>0?'RIGHT':'LEFT']);
          if (!orbCross.follow && rise>230) return packet([]);
          orbCross=null;
          allowOpening=true;
          return packet(['AWAKEN']);
        }
      }
      orbCross=null;
      const approach=highIntercept.keys(self,opponent,map,tick,previous,keys.includes('AWAKEN'),allowOpening);
      if (approach) return packet(approach);
      const crossingKeys=landingCross.keys(self,opponent,map,tick,previous,keys.includes('AWAKEN'),allowOpening);
      if (crossingKeys) return packet(crossingKeys);
      if (rampCatch) {
        // Endurance can activate during hitstun. Do not buffer another
        // strike across a visible counter while coming down on the shelf.
        const r=rampCatch,away=r.dir>0?'LEFT':'RIGHT';
        if (r.id!==opponent.id || tick>r.until || self.skillId!=null || self.hp<=0 || opponent.hp<=0 ||
            self.state.startsWith('RSI_DAMAGE_') || self.inputLock || self.worldStop ||
            self.buffControls?.inputBlock || Math.abs(self.z-opponent.z)>65) rampCatch=null;
        else if (hasEndurance(opponent)) {
          if (!self.grounded && self.state==='RSI_JUMP_COMBO_Z') return packet(['DOWN']);
          if (self.state==='RSI_WALK' && previous.includes(away)) return packet([]);
          return packet([away]);
        }
      }
      const climbAway=knightShelfExit.keys(self,opponent,map,tick,tick-lastOutgoing);
      if (climbAway) return packet(climbAway);
      const sendExit=boltExit.keys(self,opponent,map,previous,tick-lastBolt,keys,tick);
      if(sendExit!==null)return packet(sendExit);
      const takeHeight=destructionClimb.keys(self,opponent,map,tick,previous,allowOpening && keys.includes('AWAKEN'));
      if (takeHeight!==null) return packet(takeHeight);
      const spearExit=spearClimb.keys(self,opponent,map,tick,previous,keys.includes('AWAKEN'));
      if (spearExit!==null) return packet(spearExit);
      const crossing=mortalCrossing.keys(self,opponent,map,tick,previous);
      if (crossing) return packet(crossing);
      const followThrough=keys.includes('Z') || self.state==='RSI_COMBO_ZZX' && keys.includes('X');
      const leave=fallingExit.keys(self,opponent,map,tick,previous,lastOutgoing===tick && followThrough);
      if (leave!==null) {
        combo.reset();
        return packet(leave);
      }
      // The cancel inherits the attack direction. On a short platform,
      // let Step cover the wind, then use its paid return into open ground.
      if (tick===burstSlideAt) {
        const step=self.sourceShadowStep;
        if (step?.enhanced && shadowStepReturnAvailable(self,step.key) && !previous.includes(step.key) &&
            self.grounded && !self.inputLock && !self.hitStop && !self.worldStop && !self.buffControls?.inputBlock &&
            retreatArc(map,self,-self.facing)?.reach>=step.range*1.5) return packet([step.key]);
      }
      // A GM who can afford Endurance can arm it on the same sample
      // as the first or second hit. Keep one input edge in reserve.
      if (landingRead) {
        if (tick>landingRead.until || opponent.id!==landingRead.target || self.hp<=0 || opponent.hp<=0 ||
            self.buffControls?.inputBlock || opponent.manaBreak?.pendingDown ||
            self.skillId!=null && self.skillId!==shadowStep || self.hitStop || self.worldStop ||
            self.state.startsWith('RSI_DAMAGE_') || !hasEndurance(opponent) &&
            (!opponent.state.startsWith('RSI_DAMAGE_') || !self.grounded || self.inputLock)) landingRead=null;
        else if (hasEndurance(opponent)) {
          if (!landingRead.cross) {
            // Step through only when the far side has room to run,
            // including one step down from the current platform.
            const floorAhead=d=>surfaceBelow(map,self.x+self.facing*d,self.y+35,self.z,25);
            const lane=map?.lines && floorAhead(550);
            if (!normalFloor(lane) || self.y-lane.start[1]>265 || self.cooldowns?.[shadowStep]>0 ||
                self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
                ![800,1100,1400,1700].every(d=>floorAhead(d)===lane)) {
              landingRead=null;
              return packet([]);
            }
            landingRead.cross=self.facing;
            landingRead.until=tick+105;
          }
          const key=landingRead.cross>0?'RIGHT':'LEFT';
          if (self.skillId===shadowStep) return packet([]);
          if (self.state==='RSI_JUMP_DOWN' && previous.includes(key)) return packet([]);
          if (!landingRead.passed && self.grounded && (opponent.x-self.x)*landingRead.cross>0) {
            const dive=opponent.mp>=70 && !(opponent.cooldowns?.[criticalDive]>0) &&
              opponent.loadout?.some(s=>s?.skillId===criticalDive);
            if (dive && self.state==='RSI_COMBO_Z') return packet([]);
            const dodge=affordable(self,[shadowStep],0);
            if (dodge && !previous.includes(dodge)) {
              landingRead.passed=true;
              return packet([dodge]);
            }
          }
          if (self.state==='RSI_WALK' && previous.includes(key)) return packet([]);
          return packet(self.state==='RSI_DASH'?[key,'UP']:[key]);
        } else if (landingRead.pending) {
          const {serial,key}=landingRead.pending;
          landingRead.pending=null;
          if (self.stateSerial===serial && !keys.length && !opponent.invincible && !opponent.superArmor &&
              !opponent.manaBreak?.pendingDown) return packet([key]);
        } else if (canBreakWithIronBody(opponent) && events.some(e=>e.type==='hit' && e.actorId===self.id &&
            e.targetId===opponent.id && e.amount>0 && !e.guarded && !e.countered)) {
          const key=self.state==='RSI_COMBO_Z'?'Z':self.state==='RSI_COMBO_ZZ'?'X':null;
          if (key && keys.includes(key)) {
            landingRead.pending={serial:self.stateSerial,key};
            return packet([]);
          }
        }
      }
      // Keep a confirmed escape route through the platform. A generic
      // reversal in midair can steer back into the same armed opponent.
      const crashKeys=crashDrop.keys(self,opponent,map,tick,previous,tick-lastCrash,events);
      if (crashKeys!==null) {
        airTurn.reset();
        return packet(crashKeys);
      }
      const flightExit=airTurn.keys(self,opponent,keys,previous);
      if (flightExit!==null) return packet(flightExit);
      // On the first rising dash jump, a face-to-face Mortal Blow can
      // stop RF during fast fall. Keep rising until Shadow Step clears
      // the blade. An earlier Step can land beside the grounded knight.
      if (opponent.professionId==='LK' && opponent.skillId===mortalBlow && opponent.grounded &&
          opponent.wayOfSword?.state===-2 &&
          opponent.animationTime<=.06 && opponent.facing===-self.facing &&
          self.state==='RSI_DASH_JUMP' && !self.grounded && self.vy>=1800 && self.vx*self.facing>950 &&
          self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lineId && !self.skillId &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
          !self.invincible && !self.forceInvincible && Math.abs(self.z-opponent.z)<25 && map?.lines) {
        const gap=(opponent.x-self.x)*self.facing,rise=self.y-opponent.y;
        if (gap>=340 && gap<=465 && rise>25 && rise<145 &&
            [0,600,1100].every(d=>surfaceBelow(map,self.x+self.facing*d,opponent.y+35,self.z,25)?.lineId===opponent.lineId)) {
          const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
          if (step && !previous.includes(step))
            return packet(rise<95?[self.facing>0?'RIGHT':'LEFT']:[step]);
        }
      }
      // The upgraded slash has passed a falling knight. A dash back
      // would meet Iron Body. Rise to the shelf while he lands.
      if (shadowStagger!=null && lastIncoming<lastOutgoing && tick-lastOutgoing<36 &&
          opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 &&
          !self.inputLock && !self.hitStop && !self.worldStop && !self.skillId &&
          !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock && map?.lines &&
          (self.x-opponent.x)*self.facing>=425 && (self.x-opponent.x)*self.facing<=600 &&
          Math.abs(self.z-opponent.z)<25) {
        if (self.state==='RSI_WAIT' && self.grounded && !self.canNotJumpTime &&
            shadowStagger===opponent.stateSerial && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
            opponent.vy<0 && opponent.y>self.y && opponent.y-self.y<185) {
          const shelf=surfaceBelow(map,self.x,self.y+275,self.z,25);
          if (normalFloor(shelf) && Math.abs(shelf.start[1]-self.y-240)<8 &&
              [self.x-75,self.x+75].every(x=>surfaceBelow(map,x,self.y+275,self.z,25)===shelf))
            return packet(['UP']);
        }
        if (self.state==='RSI_JUMP_UP' && !self.vx &&
            (shadowStagger===opponent.stateSerial || opponent.state==='RSI_JUMP_LANDING'))
          return packet([]);
      }
      // A fast landing with Destruction can punish a walk-in jab as well.
      // Jump back on a clear lane. The next input can meet LK in the air.
      if (!allowOpening && self.grounded && self.state==='RSI_WALK' && self.lineId!=null &&
          self.awakening?.orbs>0 && self.awakening.remaining<=0 && self.skillId==null &&
          !self.canNotJumpTime && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.jumpBlock && !self.buffControls?.inputBlock && !previous.includes('UP') &&
          opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 && opponent.mp>=100 &&
          !opponent.grounded && opponent.state==='RSI_DASH_JUMP' && opponent.vy< -750 &&
          opponent.vx*self.facing< -900 && (opponent.x-self.x)*self.facing>400 &&
          (opponent.x-self.x)*self.facing<560 && opponent.lastTouchLineId===self.lineId &&
          opponent.y-self.y>125 && opponent.y-self.y<160 && Math.abs(self.z-opponent.z)<25 &&
          openScreenTarget(opponent) && map?.lines &&
          surfaceBelow(map,self.x-self.facing*380,self.y+30,self.z,25)?.lineId===self.lineId)
        return packet([self.facing>0?'LEFT':'RIGHT','UP']);
      // On a short upper step the knight can pass through the floor
      // into a standing jab. Catch the ascent before he lands and can
      // cancel his dash into Iron Body.
      if (self.grounded && self.lineId!=null && self.state==='RSI_WALK' &&
          self.awakening?.orbs>0 && self.awakening.remaining<=0 && self.skillId==null &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.canNotAttackTime &&
          !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && map?.lines &&
          opponent.professionId==='LK' && opponent.wayOfSword?.state!==-2 &&
          opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && openScreenTarget(opponent) &&
          opponent.facing===-self.facing && opponent.vx*self.facing< -1000 &&
          opponent.vy>900 && opponent.y-self.y>=20 && opponent.y-self.y<=65 &&
          Math.abs(self.z-opponent.z)<20 && (opponent.x-self.x)*self.facing>=60 &&
          (opponent.x-self.x)*self.facing<=95 && opponent.hp<=opponent.hpMax*RF_FINISHER_HEALTH_RATIO &&
          !previous.includes('Z') && keys.every(k=>k==='LEFT'||k==='RIGHT')) {
        const lane=surfaceBelow(map,opponent.x,opponent.y+30,opponent.z,25);
        if (normalFloor(lane) && lane.lineId===self.lineId && lane.end[0]-lane.start[0]<400)
          return packet([self.facing>0?'RIGHT':'LEFT','Z']);
      }
      // GM's dash slash reaches over a ledge even if her arc peaks
      // below it. Step away on solid ground and keep the orbs for
      // her return. A forward step would put RF in the same pit.
      if (allowOpening && keys.includes('AWAKEN') && self.grounded && self.lineId!=null && map?.lines &&
          self.state==='RSI_WALK' && opponent.professionId==='GM' && !opponent.grounded &&
          opponent.state==='RSI_DASH_JUMP_COMBO_Z' && opponent.vy>=0 && opponent.vy<=4000*5/60 &&
          opponent.y+opponent.vy**2/8000<self.y-25 && Math.abs(opponent.z-self.z)<25 &&
          opponent.facing===-self.facing && opponent.vx*self.facing<0 &&
          (opponent.x-self.x)*self.facing>0 && (opponent.x-self.x)*self.facing<380 &&
          isBungee(surfaceBelow(map,opponent.x,opponent.y+25,opponent.z,25))) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const lip=deck?.[self.facing>0?'end':'start'];
        const beyond=(opponent.x-lip?.[0])*self.facing;
        if (normalFloor(deck) && !joinedFloor(map,deck,self.facing) && beyond>=0 && beyond<25 &&
            Math.abs(lip[1]-self.y)<5 && surfaceBelow(map,self.x-self.facing*720,self.y+25,self.z,25)===deck) {
          const reserve=self.manaBreak.minimumCharge;
          const step=affordable(self,[shadowStep],self.mp>=reserve?reserve:0);
          if (step && !previous.includes(step)) {
            nextShadow=tick+65;
            return packet([self.facing>0?'LEFT':'RIGHT',step]);
          }
        }
      }
      if (allowOpening && keys.includes('AWAKEN') && jumpBeforeShelfCrossing(self,opponent,map,previous))
        return packet(['UP']);
      const stepKeys=stepIntercept.keys(self,opponent,map,tick,previous,allowOpening && keys.includes('AWAKEN'));
      if (stepKeys) {
        if (stepKeys.includes('AWAKEN')) allowOpening=true;
        return packet(stepKeys);
      }

      const inset=insetAwakening.keys(self,opponent,map,tick,keys,previous,allowOpening);
      if (inset) return packet(inset);
      const opening=allowOpening && claimJump(self,opponent,map,previous);
      if (opening) return packet(opening);
      const higher=chargeClimb.keys(self,opponent,map,tick,previous);
      if (higher!==null) return packet(higher);
      // A pursuing jump can catch the back of a dash from the lower step.
      // Step as the pursuer reaches this deck, before the rising slash.
      if (opponent.professionId==='GM' && opponent.state==='RSI_JUMP_UP' && !opponent.grounded &&
          self.grounded && self.lineId!=null && opponent.lastTouchLineId===self.lineId &&
          self.state==='RSI_DASH' && self.facing===opponent.facing &&
          self.vx*self.facing>650 && opponent.vx*self.facing>400 && opponent.vy>500 &&
          opponent.y<self.y && opponent.y+opponent.vy/60>=self.y && Math.abs(self.z-opponent.z)<20 &&
          (self.x-opponent.x)*self.facing>=60 && (self.x-opponent.x)*self.facing<165 && !self.hitStop && !self.worldStop &&
          !self.inputLock && hasEndurance(opponent)) {
        const step=affordable(self,[shadowStep],self.manaBreak.minimumCharge);
        if (step && !previous.includes(step)) {
          nextShadow=tick+65;
          return packet([step]);
        }
      }
      const jumpAcross=crossingJump.keys(self,opponent,map,tick,previous);
      if (jumpAcross!==null) return packet(jumpAcross);
      const escape=rampEscape.keys(self,opponent,map,tick,previous,keys);
      if (escape) return packet(escape);
      const tierKeys=tierIntercept.keys(self,opponent,map,tick,previous,keys);
      if (tierKeys) return packet(tierKeys);
      const shelfTurn=shelfTurns.keys(self,opponent,map,keys);
      if (shelfTurn!==null) return packet(shelfTurn);
      const fallCatch=opponent.professionId==='GM' && keys.every(k=>k==='LEFT' || k==='RIGHT' || k==='UP') &&
        !hasEndurance(opponent) && fallingGmCatch(self,opponent,map,previous,
        ()=>affordable(self,[weaponCrash],.9*self.manaBreak.minimumCharge,30));
      if (fallCatch) return packet(fallCatch);
      const slopeExit=bridgeRollJump(self,opponent,map,previous,keys);
      if (slopeExit) return packet(slopeExit);
      const corner=cornerExit.keys(self,opponent,map,tick,previous,events);
      if (corner) return packet(corner);
      // Escape body overlap on the low side of a split before wake-up.
      if (overlap && (tick-overlap.tick>50 || self.skillId!=null || self.hitStop ||
          self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
          !/^RSI_DAMAGE_DOWN_/.test(opponent.state) || self.state.startsWith('RSI_DAMAGE'))) overlap=null;
      if (overlap) {
        if (!self.grounded) return packet([overlap.key]);
        if (tick===overlap.tick+1 && self.state==='RSI_WALK' && self.canNotJumpTime<=0)
          return packet([overlap.key,'UP']);
        overlap=null;
      }
      if (!keys.length && self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
          opponent.grounded && self.lineId===opponent.lineId && opponent.professionId==='GM' &&
          /^RSI_DAMAGE_DOWN_/.test(opponent.state) && Math.hypot(self.x-opponent.x,self.z-opponent.z)<15 &&
          !self.hitStop && !self.inputLock && !self.worldStop && self.canNotJumpTime<=0 &&
          !previous.includes('UP') && !self.buffControls?.jumpBlock && !self.buffControls?.inputBlock) {
        const [ax,,az]=lineMotionBasis(self,map).direction;
        const side=-self.facing;
        const top=d=>surfaceBelow(map,self.x+side*ax*d,self.y+330,self.z+side*az*d,25);
        const step=top(300);
        if (Math.abs(az)>.15 && normalFloor(step) && step===top(450) &&
            step.start[1]-self.y>150 && Math.abs(step.start[1]-step.end[1])<10) {
          overlap={tick,key:side>0?'RIGHT':'LEFT'};
          return packet([overlap.key,'UP']);
        }
      }
      const route=rageExit.keys(self,opponent,map,tick,previous,keys,
        ()=>affordable(self,[shadowStep],self.manaBreak.minimumCharge));
      if (route!==null) return packet(route);
      const rage=rageClimb.keys(self,opponent,map,tick,previous,()=>affordable(self,[shadowStep],self.manaBreak.minimumCharge));
      if (rage) return packet(rage);
      if (keys.every(k=>k==='UP' || k==='LEFT' || k==='RIGHT') && finishCrestDive(self,opponent,map)) {
        const bolt=affordable(self,[chargedBolt],self.manaBreak.minimumCharge);
        if (bolt && !previous.includes(bolt)) return packet([bolt]);
      }
      const leap=leapOverStandup(self,opponent,map,previous,keys);
      if (leap) return packet(leap);
      const evade=wallEvasion.keys(self,opponent,map,tick,previous);
      if (evade) return packet(evade);
      const rebound=rampRebound.keys(self,opponent,map,tick,previous,paidWindow,
        paid=>affordable(self,[chargedBolt],self.manaBreak.minimumCharge,paid));
      if (rebound!==null) return packet(rebound);
      if (!sawPaidBreak) sawPaidBreak=events.some(e=>e.actorId===opponent.id && e.type==='manaBreakConsumed');
      const climb=breakClimb.keys(self,opponent,map,previous,keys);
      if (climb) return packet(climb);
      if (self.skillId===chargedBolt && lastOutgoing===tick) lastBolt=tick;
      // Strong Iron Body can arm after a landing jab has already
      // started. Cancel before contact only on a visible guard, with
      // enough floor to finish the pass beyond the falling defender.
      if (tick-lastBolt<=65 && self.state==='RSI_COMBO_Z' && self.grounded && self.lineId!=null &&
          self.animationTime<.15 && !self.hitStop && !self.worldStop && !self.inputLock &&
          opponent.professionId==='GM' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
          !opponent.grounded && opponent.vy<0 && opponent.buffs?.some(b=>b.templateId===238) &&
          (opponent.x-self.x)*self.facing>0 && Math.abs(opponent.x-self.x)<250 &&
          map?.lines && hasShadowStepLanding(self,map)) {
        const step=affordable(self,[shadowStep],0);
        if (step && !previous.includes(step)) return packet([step]);
      }
      const landingBlade=boltLanding.keys(self,opponent,map,tick,previous,tick-lastBolt,()=>{
        const step=affordable(self,[shadowStep],self.mp>=self.manaBreak.minimumCharge?self.manaBreak.minimumCharge:0);
        if (!step || previous.includes(step)) return null;
        landingRead={target:opponent.id,until:tick+66,cross:self.facing,passed:true};
        return [step];
      });
      // A low rising knight stays in hit stop as Charged Bolt ends.
      // Let that stop run down to its last sample before tapping Z.
      // A previous debit and a funded, hurt opponent suggest another break.
      // Apply the timing to the selected input, including a core pickup.
      const boltInput=landingBlade ?? keys;
      if (sawPaidBreak && tick-lastBolt<25 && pressureHits>=5 &&
          boltInput.length===1 && boltInput[0]==='Z' && self.state==='RSI_WAIT' && self.grounded &&
          !self.hitStop && !self.worldStop && !self.inputLock && self.facing===opponent.facing &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
          !opponent.grounded && !opponent.worldStop && !opponent.invincible && !opponent.superArmor &&
          opponent.hitStop>1/60 && opponent.hitStop<=3/60 && opponent.vy>0 &&
          opponent.hp<=opponent.hpMax*.5 && opponent.mp>=opponent.mpMax*.45 &&
          self.y-opponent.y>25 && self.y-opponent.y<85 && Math.abs(self.z-opponent.z)<24 &&
          (opponent.x-self.x)*self.facing>=65 && (opponent.x-self.x)*self.facing<=115)
        return packet([]);
      if (landingBlade) {
        // Do not cancel a planned jab into a pressure response before its
        // hitbox appears. A new incoming hit still takes priority.
        if (landingBlade.includes('Z') && lastIncoming<lastBolt) incomingPressure=0;
        return packet(landingBlade);
      }
      const bend=rollingExit.keys(self,opponent,map,tick,previous,keys);
      if (bend) return packet(bend);
      const follow=guardReply.pickup(self,opponent,map,tick,previous,clearDashClashFloor);
      if (follow) return packet(follow);
      const exitKeys=coreExit.keys(self,opponent,map,tick,previous,events,keys);
      if (exitKeys) return packet(exitKeys);
      const pickup=turnPickup.keys(self,opponent,map,tick,events,keys,previous,paidWindow);
      if (pickup!==null) return packet(pickup);
      const underpass=rfUnderpass(self,opponent,keys,paidWindow,map);
      if (underpass) return packet(underpass);
      const rear=rfPaidRearApproach(self,opponent,keys,paidWindow,map);
      if (rear==='jump') {
        if (!previous.includes('UP')) return packet(['UP']);
      } else if (rear && (rear!=='step' || hasShadowStepLanding(self,map))) {
        const move=affordable(self,[rear==='drill'?megaDrill:shadowStep],self.manaBreak.minimumCharge,paidWindow.budget);
        if (move && !previous.includes(move))
          return packet(rear==='drill' || rear==='cross'?[self.facing>0?'LEFT':'RIGHT',move]:[move]);
      }
      // Only the committed cross-up can use up to the paid amount. Each
      // earlier spend already reduces the usual half-break budget.
      const intercept=paidIntercept.keys(self,opponent,map,tick,previous,keys,paidWindow,
        ()=>affordable(self,[chargedBolt],self.manaBreak.minimumCharge,Math.min(80,2*paidWindow.budget)));
      if (intercept!==null) return packet(intercept);
      // Keep the existing free jump-Z route when the roll was tracked from the start.
      const shelfReply=rfPaidShelfReply(self,opponent,keys,paidWindow,map);
      if (shelfReply) {
        const drill=shelfReply==='drill';
        const move=affordable(self,[drill?megaDrill:shadowStep],drill?self.manaBreak.minimumCharge:0,paidWindow.budget);
        if (move && !previous.includes(move)) return packet([move]);
      }
      // The wake-up pause can expire while LK is still bounding toward
      // Raven and he cannot start a second Awakening. Keep running on the open deck. Turning or jumping here
      // gives the knight an airborne target for the landing Awakening.
      if (self.awakening?.remaining>0 && paidWindow?.paid>0 && !paidWindow.protected && !paidWindow.cautious && !paidWindow.groundFire &&
          self.state==='RSI_DASH' && self.grounded && self.lineId!=null && self.vx*self.facing>650 &&
          !self.worldStop && !self.hitStop && !self.inputLock && self.skillId==null &&
          !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
          opponent.professionId==='LK' && !opponent.grounded && opponent.state==='RSI_DASH_JUMP' &&
          opponent.lastTouchLineId===self.lineId && opponent.facing===self.facing &&
          opponent.vx*self.facing>self.vx*self.facing+250 && opponent.skillId==null &&
          !opponent.worldStop && !opponent.hitStop && opponent.awakening?.orbs>0 &&
          !(opponent.awakening.remaining>0) && opponent.mp>=opponent.manaBreak.minimumCharge &&
          Math.abs(self.z-opponent.z)<20 && opponent.y>=self.y-5 && opponent.y-self.y<=165 &&
          keys.every(k=>k==='LEFT' || k==='RIGHT') && map?.lines) {
        const dir=self.facing,away=dir>0?'RIGHT':'LEFT',lead=(self.x-opponent.x)*dir;
        if (lead>=790 && lead<=1100 && previous.includes(away)) {
          const floor=map.lines.find(l=>l.lineId===self.lineId);
          if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
              Math.abs(floor.start[2]-floor.end[2])<20 &&
              ((dir>0?floor.end:floor.start)[0]-self.x)*dir>=750) return packet([away]);
        }
      }
      const sprint=paidRollRun.keys(self,opponent,map,tick,previous,keys,paidWindow);
      if (sprint!==null) return packet(sprint);
      // Slip below the pursuit, then cross back on the lower lane while
      // there is still enough vertical separation for a full dash jump.
      if (burstReturn) {
        const {dir,landing,start}=burstReturn,side=dir>0?'RIGHT':'LEFT';
        const span=Math.hypot(self.x-opponent.x,self.z-opponent.z);
        if (burstReturn.map!==map || tick-start>420 || !opponent.superArmor ||
            self.skillId!=null && self.skillId!==shadowStep || self.hp<=0 || opponent.hp<=0 ||
            self.inputLock>0 && self.skillId!==shadowStep || self.hitStop>0 || self.worldStop>0 ||
            self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
            self.manaBreak?.pendingDown || self.state.startsWith('RSI_DAMAGE')) burstReturn=null;
        else if (tick>start && self.skillId==null && (burstReturn.running || self.grounded)) {
          const lane=self.grounded && retreatArc(map,self,dir);
          if (!burstReturn.running) {
            if (self.lineId!==landing.lineId || opponent.y-self.y<=550 || span>=660 ||
                !(retreatArc(map,self,-dir)?.reach<175) || !(lane?.reach>=1300)) burstReturn=null;
            else burstReturn.running=true;
          }
          if (burstReturn && self.grounded && !(lane?.reach>=180)) {
            // A short landing needs another reachable deck ahead.
            const [ax,,az]=lineMotionBasis(self,map).direction;
            const floor=d=>surfaceBelow(map,self.x+dir*ax*d,self.y+350,self.z+dir*az*d,25);
            const step=floor(270);
            if (!normalFloor(step) || floor(360)!==step || step.start[1]-self.y<150) burstReturn=null;
          }
          if (burstReturn && (self.x-opponent.x)*dir>0 && span>1500) burstReturn=null;
          if (burstReturn) {
            if (self.state==='RSI_WALK' && previous.includes(side)) return packet([]);
            if (self.state==='RSI_DASH' && self.facing===dir && self.canNotJumpTime<=0 &&
                !self.buffControls?.jumpBlock && !previous.includes('UP')) return packet([side,'UP']);
            return packet([side]);
          }
        }
      }
      const drop=enduranceDrop.keys(self,opponent,map,tick);
      if (drop!==null) return packet(drop);
      const launchKeys=enduranceExit?.cross ? launchRetreat.reset() :
        launchRetreat.keys(self,opponent,map,tick,previous);
      if (launchKeys!==null) {
        combo.reset();
        return packet(launchKeys);
      }
      // Endurance can be armed during the fall from jump X. On landing
      // RF can dash out before the jab. Once Z has started, reversing
      // into a jump needs the extra time GM spends turning to chase.
      const armed=hasEndurance(opponent);
      const gap=Math.abs(opponent.x-self.x), away=Math.sign(self.x-opponent.x);
      // Endurance can arm between the aerial Z and the landing. Leave on
      // the first ground tick instead of triggering the counter with a jab.
      if (armed && crashBlade && tick-crashBlade.tick<=5 && opponent.stateSerial===crashBlade.serial &&
          self.state==='RSI_JUMP_LANDING' && self.grounded && opponent.grounded && self.lineId!=null &&
          away && gap<=210 && Math.abs(self.z-opponent.z)<30 && Math.abs(self.y-opponent.y)<30 &&
          (self.lineId===opponent.lineId || map?.lines?.some(line=>line.lineId===self.lineId &&
            joinedFloor(map,line,-away)?.lineId===opponent.lineId)) &&
          !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !self.hitStop &&
          !self.worldStop && !self.inputLock && enduranceRunway(self,map,away))
        enduranceExit={side:away,jump:true,retreat:true};
      const shelfExit=shelfRun.keys(self,opponent,map,tick,previous,keys);
      if (shelfExit) return packet(shelfExit);
      // GM can arm Endurance on the same sample that confirms the
      // second jab. Keep X local until the end of the buffer window.
      if (opponent.professionId==='GM' && self.state==='RSI_COMBO_ZZ' && tick-lastAirBlade<60 && self.grounded && opponent.grounded &&
          self.lineId!=null && self.lineId===opponent.lineId && self.facing===opponent.facing &&
          opponent.state==='RSI_DAMAGE_SMALL_BACK' && gap<=145 && Math.abs(self.z-opponent.z)<35 &&
          enduranceRunway(self,map,away)) {
        if (armed) {
          pendingBladeX=null;
          enduranceExit={side:away,jump:true,retreat:true};
        } else {
          if (lastOutgoing===tick && keys.includes('X') && canBreakWithIronBody(opponent))
            pendingBladeX={serial:self.stateSerial,start:tick};
          if (pendingBladeX && pendingBladeX.serial===self.stateSerial && tick-pendingBladeX.start<=6)
            return packet(tick-pendingBladeX.start===6 ? ['X'] : []);
        }
      }
      if (armed && !enduranceExit && keys.includes('DOWN')) {
        const side=crossingDrop(self,opponent,map);
        if (side) {
          enduranceExit={side,cross:true,base:self.lineId,start:tick};
          return packet(dropInput(self,previous));
        }
      }
      if (opponent.professionId==='GM' && self.state==='RSI_JUMP_LANDING' &&
          self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
          gap>=95 && gap<=205 && self.facing===-away && Math.abs(self.z-opponent.z)<35 &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
          !self.invincible && !(self.forceInvincible>0) && self.mp>=self.manaBreak.minimumCharge) {
        // With jump still locked, turning exposes RF's back to the jab.
        // Keep the core facing an armed GM and save the escape reserve.
        if (armed && opponent.facing===away && ['RSI_WALK','RSI_COMBO_Z'].includes(opponent.state) &&
            self.canNotJumpTime>0 && self.awakening?.remaining>.75 && self.core?.phase==='idle' &&
            self.core.level>=2 && self.core.helperLive && !self.core.parrying &&
            self.mp<self.manaBreak.minimumCharge+30) return packet([]);
        // An Archenemy projectile is already on its way. Use a free jab
        // to avoid paying for Weapon Crash into a ready counter.
        if (!armed && !previous.includes('Z') && !(self.canNotAttackTime>0) &&
            canCounterLandingWithIronBody(self,opponent,self.z-opponent.z) &&
            self.sourceArcEnemy?.effects?.some(e=>e.alive && e.dirSpeed>0) &&
            keys.includes(affordable(self,[weaponCrash],0))) return packet(['Z']);
      }
      // A wall pickup leaves both fighters on a short shelf. Watch for
      // Endurance before committing the next jab. The lower deck must
      // support the escape even if the running jump cannot take off.
      const queuedJab=guardJab;
      guardJab=null;
      if (queuedJab && queuedJab.tick===tick-1 && queuedJab.serial===self.stateSerial && !armed &&
          self.state==='RSI_COMBO_Z' && /^RSI_DAMAGE_SMALL_/.test(opponent.state) &&
          !opponent.superArmor && !opponent.invincible && !opponent.manaBreak?.pendingDown &&
          !keys.length && self.facing===-away && gap<=(queuedJab.reach??120)) return packet(['Z']);
      // Keep the follow-up flexible for one input sample. A funded GM
      // can arm Strong Iron Body on the first grounded jab.
      if (!enduranceExit && self.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
          self.state==='RSI_COMBO_Z' && self.awakening?.remaining>0 && self.facing===-away &&
          opponent.professionId==='GM' && opponent.grounded && opponent.facing===away &&
          opponent.state==='RSI_DAMAGE_SMALL_FRONT' && gap>=150 && gap<=225 &&
          Math.abs(self.z-opponent.z)<25 && !self.buffControls?.dashBlock &&
          !self.buffControls?.jumpBlock && enduranceRunway(self,map,away)) {
        if (armed) enduranceExit={side:away,jump:true,retreat:true};
        else if (lastOutgoing===tick && keys.includes('Z') && canBreakWithIronBody(opponent)) {
          guardJab={tick,serial:self.stateSerial,reach:225};
          return packet([]);
        }
      }
      if (!enduranceExit && away && opponent.professionId==='GM' && self.grounded &&
          (self.state==='RSI_JUMP_LANDING' || self.state==='RSI_COMBO_Z') &&
          !opponent.grounded && opponent.vy<0 && opponent.y>self.y && gap<=110 &&
          self.facing===-away && Math.abs(opponent.z-self.z)<20 &&
          /^RSI_DAMAGE_(AIR_DOWN|SMALL_)/.test(opponent.state) && !self.buffControls?.dashBlock) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        const edge=away>0?'start':'end';
        if (normalFloor(floor) && floor[away>0?'beforeLine':'nextLine']===-2 &&
            Math.abs(floor[edge][0]-opponent.x)<12 && floor.end[0]-floor.start[0]<=320) {
          const deck=surfaceBelow(map,self.x+away*660,self.y+50,self.z,20);
          if (normalFloor(deck) && self.y-deck.start[1]>=200 && self.y-deck.start[1]<510 &&
              surfaceBelow(map,self.x+away*2100,self.y+50,self.z,20)===deck) {
            if (armed) enduranceExit={side:away,jump:true,wall:true,origin:self.x,start:tick};
            else if (self.state==='RSI_COMBO_Z' && self.animationTime<.17 && keys.includes('Z') &&
                !(opponent.cooldowns?.[28218]>0) && opponent.mp>=102) {
              guardJab={tick,serial:self.stateSerial};
              return packet([]);
            }
          }
        }
      }
      if (enduranceExit?.cross) {
        const {side,base,start}=enduranceExit;
        if (enduranceExit.shadow && self.skillId===shadowStep && tick-start<=70) return packet([]);
        if (!armed || tick-start>(enduranceExit.shadow?110:70) || self.skillId!=null || self.state.startsWith('RSI_DAMAGE') ||
            self.buffControls?.inputBlock || self.buffControls?.dashBlock) enduranceExit=null;
        else if (enduranceExit.shadow && tick===start) return packet(keys);
        else if (enduranceExit.shadow && self.grounded && self.lineId===base) enduranceExit=null;
        else if (self.grounded && self.lineId===base) {
          // Dash braking consumes the first Down. Release it before
          // retrying so the command receives a new press edge.
          if (tick-start<=4) return packet(dropInput(self,previous));
          enduranceExit=null;
        } else if (!self.grounded || enduranceRunway(self,map,side)) {
          const back=side>0?'RIGHT':'LEFT';
          // Tap twice while falling out of Shadow Step. The air dash
          // carries through landing before the pursuit can reach RF.
          if (enduranceExit.shadow && self.state==='RSI_JUMP_DOWN' && !enduranceExit.tapped && previous.includes(back)) {
            enduranceExit.tapped=true;
            return packet([]);
          }
          return packet(self.state==='RSI_WALK'?[]:[back]);
        } else enduranceExit=null;
      }
      if (enduranceExit?.wall) {
        const back=away>0?'RIGHT':'LEFT',walked=(self.x-enduranceExit.origin)*away;
        if (!armed || tick-enduranceExit.start>560 || away!==enduranceExit.side || self.skillId!=null ||
            self.state.startsWith('RSI_DAMAGE_') || opponent.skillId!=null || walked>2050 ||
            self.buffControls?.inputBlock || self.buffControls?.dashBlock) enduranceExit=null;
        else if (walked>520 && gap>1150 && (enduranceExit.returning || gap>1670 || walked>1650)) {
          enduranceExit.returning=true;
          return packet([away>0?'LEFT':'RIGHT']);
        }
        else if (self.state==='RSI_WALK') return packet([]);
        else if (self.state==='RSI_DASH' && self.canNotJumpTime<=0) return packet([back,'UP']);
        else {enduranceExit.returning=false;return packet([back]);}
      }
      // A falling GM may arm Endurance on the landing jab, facing RF.
      // Cancel the queued second slash only with enough runway for the
      // full retreat before she can jump after him.
      const facingExit=armed && away && self.grounded && !opponent.grounded && opponent.facing===away &&
        (self.state==='RSI_COMBO_Z' || self.state==='RSI_JUMP_LANDING') &&
        opponent.lastTouchLineId===self.lineId && opponent.vy<0 &&
        facingEnduranceEscape(self,opponent,map,away);
      const ascent=wakeShelfJump.keys(self,opponent,map,tick,previous,keys);
      if (ascent!==null) return packet(ascent);
      if (!armed || self.state.startsWith('RSI_DAMAGE_') || self.skillId!=null || opponent.hp<=0 ||
          Math.abs(opponent.z-self.z)>45 || !away || (enduranceExit && enduranceExit.side!==away)) {
        enduranceExit=null;
      } else if (!enduranceExit && self.grounded && !opponent.grounded && opponent.vy<0 &&
          gap<140 && opponent.y>self.y && opponent.y-self.y<150 &&
          ((self.state==='RSI_COMBO_Z' && (opponent.facing===-away || facingExit) && /^RSI_DAMAGE_SMALL_/.test(opponent.state)) ||
           (self.state==='RSI_JUMP_LANDING' && opponent.state==='RSI_DAMAGE_AIR_DOWN'))) {
        enduranceExit={side:away,jump:self.state==='RSI_COMBO_Z' || facingExit==='climb',climb:facingExit==='climb'};
      }
      if (enduranceExit && gap<=660) {
        if (self.grounded && !enduranceRunway(self,map,away)) enduranceExit=null;
        else {
          const back=away>0?'RIGHT':'LEFT';
          if (enduranceExit.retreat && self.state==='RSI_DASH_JUMP' && self.canNotJumpTime<=0) {
            if (self.downForce && previous.includes('DOWN')) return packet([back,'UP']);
            const deck=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
            if (gap<500 && self.vy>0 && !previous.includes('UP') && !self.downForce && normalFloor(deck) &&
                self.y-Math.max(deck.start[1],deck.end[1])>20) return packet([back,'DOWN']);
          }
          if (self.state==='RSI_WALK') return packet([]);
          if (enduranceExit.jump && self.state==='RSI_DASH' &&
              (!enduranceExit.climb || !(self.canNotJumpTime>0))) return packet([back,'UP']);
          return packet([back]);
        }
      }
      if (!keys.length && prepareRavenJabBreak(self,opponent)) return packet(['Z']);
      const sink=holdFrozenSlash(self,opponent,map,keys,previous);
      if (sink) return packet(sink);
      const pass=shelfPass.keys(self,opponent,map,tick,previous,keys);
      if (pass) return packet(pass);
      const runway=pitRunway.keys(self,opponent,map,tick,previous,keys);
      if (runway!==null) return packet(runway);
      const release=slopeRelease.keys(self,map,tick);
      if (release!==null) return packet(release);
      sharedLandingFloor = sharedDashDescent(self,opponent);
      const dropFloor = lastDropFloor;
      lastDropFloor = !opponent.grounded && opponent.vy < 0 && opponent.lineId !== opponent.lastTouchLineId
        ? opponent.lineId : null;
      const crossReturn = mirrorDashXReturn(self,opponent);
      if (crossReturn) return packet(crossReturn);
      const airZ = dashClashAirZ(self,opponent,keys);
      if (airZ) return packet(airZ);
      const retreat=canReadKnightScreenStop(self,opponent,map,keys)?keys.filter(key=>key!=='UP'):keys;
      const next = frozenDropKeys(self,opponent,map,retreat) ??
        descendingGrandMasterKeys(self,opponent,map,retreat) ??
        shelfRiseEscapeKeys(self,opponent,map,retreat) ?? fastFallBladeKeys(self,opponent,map,retreat,dropFloor);
      // A double-tap held through DashEnd can restart the old dash without
      // turning. Release a failed pursuit input, without disturbing close
      // feints, retreats or interceptions between different floors.
      if (self.state === 'RSI_DASH' && self.grounded && next.length === 1 &&
          (self.x-opponent.x)*self.facing > 330 && Math.abs(self.y-opponent.y) <= 150 &&
          Math.abs(self.z-opponent.z) < 60 && !opponent.superArmor &&
          !recoveringFromKnockdown(opponent) && !opponent.invincible && !(opponent.forceInvincible > 0) &&
          next[0] === (self.facing > 0 ? 'LEFT' : 'RIGHT') && previous.includes(next[0])) return packet([]);
      const decided=switchback.keys(self,opponent,map,tick,previous,next) ??
        blockedDash.keys(self,opponent,map,tick,previous,next,
        ()=>affordable(self,[shadowStep],self.mp>=self.manaBreak.minimumCharge?self.manaBreak.minimumCharge:0)) ?? next;
      const motion=wakeupMobility.keys(self,opponent,map,tick,previous,decided,paidWindow) ?? decided;
      const outside=riseRefuge.outside(self,opponent,map,tick,previous,motion,paidWindow);
      if (outside) return packet(outside);
      const rollFeint=feintRavenDashZ(self,opponent,map,previous,motion,skillAvailability);
      if (rollFeint) return packet(rollFeint);
      const below=riseRefuge.below(self,opponent,map,tick,previous,motion);
      if (below) return packet(below);
      const feint=inclineFeint.keys(self,opponent,map,tick,previous,motion,
        ()=>affordable(self,[shadowStep],self.manaBreak.minimumCharge));
      if (feint) return packet(feint);
      // A forward slash would carry the launch under the next shelf.
      // Brake the dash jump, clear the blade and turn toward open ground.
      if (opponent.professionId==='LK' && opponent.state==='RSI_DASH_COMBO_Z' &&
          opponent.grounded && !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
          self.state==='RSI_DASH_JUMP' && self.lastTouchLineId===opponent.lineId &&
          self.facing===-opponent.facing && self.awakening?.remaining>0 &&
          motion.length===1 && motion[0]===(self.facing>0?'RIGHT':'LEFT') && previous.includes('UP') &&
          self.vy>2300 && opponent.vx*self.facing< -650 && opponent.animationTime<=.02 &&
          (opponent.x-self.x)*self.facing>0 && gap>=415 && gap<=485 &&
          Math.abs(self.y-opponent.y)<30 && Math.abs(self.z-opponent.z)<30) {
        const landing=surfaceBelow(map,opponent.x+320*self.facing,opponent.y+310,opponent.z,25);
        const back=surfaceBelow(map,self.x-400*self.facing,opponent.y+40,self.z,25);
        if (back?.lineId===opponent.lineId && landing && Math.abs(landing.start[1]-opponent.y-240)<20) {
          crossover={key:self.facing>0?'LEFT':'RIGHT',tick};
          return packet([crossover.key]);
        }
      }
      // The brake may leave a pending directional tap. Turning back before
      // its 0.4 s window expires would re-enter dash jump above the target.
      if (crossover) {
        const {key,tick:start}=crossover;
        if (tick-start>60 || self.grounded)
          crossover=null;
        else if (tick-start<=24 && self.tapTimes?.[key]!=null && self.tapReleased?.[key] &&
            freeJumpStates.has(self.state) && motion.length===1 && motion[0]===key) return packet([]);
      }
      if (shortClimb.pending(self,opponent,map,tick)) return packet(motion);
      const charge=chargeExit.keys(self,opponent,map,tick,previous,motion);
      if (charge) return packet(charge);
      const exit=overhangExit.keys(self,opponent,map,tick,previous,motion);
      const chosen=exit ?? armorSpacing.keys(self,opponent,map,tick,previous,motion) ?? motion;
      const intended=rageClimb.spacing(self,opponent,map,chosen) ?? chosen;
      // Keep moving in the middle of the landing while GM still has
      // armor below us. Yield as soon as a chase or a defense is ready.
      if (burstPerch && (tick>burstPerch.until || !opponent.superArmor || self.hp<=0 || opponent.hp<=0))
        burstPerch=null;
      if (burstPerch && !intended.length && self.grounded && self.lineId===burstPerch.line &&
          self.y-opponent.y>=420 && !self.inputLock && !self.worldStop && !self.hitStop &&
          !self.buffControls?.inputBlock && self.skillId==null && ['RSI_WAIT','RSI_WALK'].includes(self.state)) {
        if ((self.x-burstPerch.mid)*burstPerch.dir>=250) burstPerch.dir=-burstPerch.dir;
        return packet([burstPerch.dir>0?'RIGHT':'LEFT']);
      }
      // At this gap LK's first dash slash beats the grounded answer.
      // Clear the blade before turning for a falling Z. A funded knight
      // in Destruction can armor through that landing and stop the chase.
      if (opponent.professionId==='LK' && opponent.state==='RSI_DASH_COMBO_Z' &&
          opponent.grounded && !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
          (opponent.wayOfSword?.state!==-2 || opponent.mp<opponent.manaBreak?.minimumCharge) &&
          self.state==='RSI_DASH' && self.grounded && self.lineId===opponent.lineId &&
          self.facing===-opponent.facing && self.vx*self.facing>650 && opponent.vx*self.facing< -700 &&
          opponent.animationTime<.01 && (opponent.x-self.x)*self.facing>0 && gap>=385 && gap<=480 &&
          Math.abs(self.y-opponent.y)<30 && Math.abs(self.z-opponent.z)<30 &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
          !self.superArmor && !self.invincible && !(self.forceInvincible>0) && !self.buffControls?.jumpBlock &&
          !(self.canNotJumpTime>0) && !previous.includes('UP') && intended.length===1 &&
          intended[0]===(self.facing>0?'RIGHT':'LEFT') && clearDashClashFloor(self,map,self.facing)) {
        // Iron Body can beat the delayed landing strike. Keep facing
        // the dash slash when the Nasod Core can cover the approach
        // and Shadow Step is available after the guard.
        if (opponent.mp>=opponent.manaBreak?.minimumCharge+50 &&
            !(opponent.cooldowns?.[21218]>0) && opponent.loadout?.some(slot=>slot?.skillId===21218) &&
            self.awakening?.remaining>.75 && self.core?.phase==='idle' && self.core.level>=1 &&
            self.core.helperLive && !self.core.parrying && affordable(self,[shadowStep],0))
          return packet(intended);
        return packet([intended[0],'UP']);
      }
      // When the two dashes converge below a ledge, the grounded
      // punch trades too late. Take the rising blade on touchdown or
      // start it during the fall if Grand Master is already below.
      if (opponent.professionId==='GM' && self.mp<20 && opponent.mp<20 &&
          self.facing===-opponent.facing && self.vx*self.facing>1100 && opponent.vx*self.facing< -700 &&
          (opponent.x-self.x)*self.facing>0 && Math.abs(self.z-opponent.z)<30 &&
          !opponent.invincible && !(opponent.forceInvincible>0) && !opponent.superArmor &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
          !self.downForce && !opponent.downForce && !self.superArmor && !self.invincible &&
          !(self.forceInvincible>0) && intended.length===1 && intended[0]===(self.facing>0?'RIGHT':'LEFT')) {
        if (self.state==='RSI_DASH' && self.grounded && self.animationTime<.01 &&
            opponent.state==='RSI_DASH_JUMP' && opponent.lastTouchLineId===self.lineId &&
            opponent.vy< -1050 && opponent.vx*self.facing< -1100 && gap>=520 && gap<=570 &&
            opponent.y-self.y>=135 && opponent.y-self.y<=205 &&
            !(self.canNotJumpTime>0) && !previous.includes('UP') && clearDashClashFloor(self,map,self.facing))
          return packet([intended[0],'UP']);
        if (self.state==='RSI_DASH_JUMP' && self.vy< -950 && opponent.state==='RSI_DASH' &&
            opponent.grounded && self.lastTouchLineId===opponent.lineId && gap>=280 && gap<=340 &&
            self.y-opponent.y>=150 && self.y-opponent.y<=210 &&
            !(self.canNotAttackTime>0) && !previous.includes('Z') &&
            clearDashClashFloor({lineId:opponent.lineId,x:self.x,y:opponent.y,z:self.z},map,self.facing))
          return packet([intended[0],'Z']);
      }
      // With the retreat exhausted, do not wait at the lip while an
      // armored knight closes. A vertical jump keeps this landing open.
      // Finish braking instead of dropping into a second corner.
      if (!previous.length && self.grounded && self.lineId!=null && self.skillId==null && map?.lines &&
          ((!intended.length && self.state==='RSI_WAIT') ||
           (self.state==='RSI_DASH_END' && intended.length===1 &&
            intended[0]==='DOWN' && opponent.y>self.y+190)) &&
          !self.hitStop && !self.worldStop && !self.inputLock && !self.canNotJumpTime &&
          !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock &&
          opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 && opponent.superArmor && !opponent.skillId &&
          // Allow for the knight's motion during the first 16 ticks of
          // the rise. At jab range this jump gives up the grounded escape.
          gap>325 && gap<930 && (opponent.x-self.x)*self.facing<0 &&
          (gap>250+opponent.vx*self.facing*16/60 || self.y-opponent.y>190 && opponent.grounded) &&
          (opponent.grounded || opponent.vy<=0 || opponent.state==='RSI_DASH_JUMP') &&
          Math.abs(self.z-opponent.z)<25 && Math.abs(self.y-opponent.y)<=270 &&
          opponent.vx*self.facing>450 && retreatArc(map,self,self.facing)?.reach<145 &&
          surfaceBelow(map,self.x,self.y+405,self.z,25)?.lineId===self.lineId)
        return packet(self.state==='RSI_WAIT'?['UP']:[]);
      return packet(airChaseTurn.keys(self,opponent,map,tick,previous,intended) ?? intended);
    },
  };
}

// A DOWN pressed on the last walking sample can leave Raven standing
// on the same floor. Holding it produces no second edge. While a break
// is still resolving against the wall, take the next shelf instead.
export function createRfBreakClimb() {
  let run;
  function reset() { run=null;return null; }
  function keys(self,foe,map,previous,wanted) {
    if (!map?.lines || self.skillId!=null || self.hp<=0 || foe.hp<=0 ||
        self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.manaBreak?.active || self.manaBreak?.pendingDown ||
        !(foe.manaBreak?.pendingDown || foe.invincible || foe.forceInvincible>0)) return reset();
    if (!run) {
      if (!foe.manaBreak?.pendingDown || !self.grounded || self.state!=='RSI_WAIT' ||
          self.canNotJumpTime>.13 || self.lineId==null || foe.lastTouchLineId!==self.lineId ||
          wanted.length!==1 || wanted[0]!=='DOWN' || !previous.includes('DOWN') ||
          Math.abs(self.z-foe.z)>35 || (Math.abs(self.y-foe.y)>180 &&
          !(foe.state==='RSI_DAMAGE_AIR_DOWN' && foe.y>self.y && foe.vy<=0))) return null;
      const sign=self.facing,gap=sign*(self.x-foe.x);
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (!(gap>0 && gap<200) || !normalFloor(floor) ||
          (sign>0?floor.beforeLine:floor.nextLine)!==-2 ||
          Math.abs(foe.x-(sign>0?floor.start:floor.end)[0])>35) return null;
      const at=dx=>surfaceBelow(map,self.x+sign*dx,self.y+340,self.z,35);
      const high=at(555);
      if (!normalFloor(high) || high.start[1]-self.y<150 || high.start[1]-self.y>230 ||
          Math.abs(high.end[1]-high.start[1])>8 || at(110)!==floor ||
          at(490)!==high || at(950)!==high) return null;
      run={map,sign,floor:self.lineId,age:0,x:self.x};
    }
    const {sign,floor}=run;
    const age=run.age++,key=sign>0?'RIGHT':'LEFT';
    if (map!==run.map || self.facing!==sign || sign*(self.x-foe.x)<=0) return reset();
    if (!run.jumped) {
      if (!self.grounded || self.lineId!==floor || age>9 ||
          !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END'].includes(self.state)) return reset();
      if (age===1) return [];
      if (age>=3) {
        if (self.state!=='RSI_DASH') return reset();
        // A break on the spike can leave a short landing lock. Build
        // speed on the shelf and jump as soon as that lock clears.
        if (self.canNotJumpTime>0) return [key];
        run.jumped=true;
        return [key,'UP'];
      }
      return [key];
    }
    if (self.state!=='RSI_DASH_JUMP' || self.vy<=0 ||
        (self.x-run.x)*sign>=260 || age>=18) return reset();
    return [key];
  }
  return {keys,reset};
}
