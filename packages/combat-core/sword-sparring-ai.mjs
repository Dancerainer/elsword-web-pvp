import {createStoppedSlash} from './sparring-stopped-slash.mjs';
import {createGmBendRetreat,createGmBendReturn} from './gm-sparring-bend-retreat.mjs';
import {createGmHighPass} from './gm-sparring-frozen-pickup.mjs';
import {gmPaidCrossing} from './gm-sparring-paid-crossing.mjs';
import {createArmorLift} from './lk-sparring-armor-lift.mjs';
import {createFrozenCoreCross} from './sword-sparring-frozen-core-cross.mjs';
import {createGmBlueDescent} from './gm-sparring-blue-descent.mjs';
import {createLkBlueDescent} from './lk-sparring-blue-descent.mjs';
import {lkFrozenAirFinish} from './lk-sparring-frozen-air-finish.mjs';
import {gmBlueReturn} from './gm-sparring-blue-return.mjs';
import {createSwordLakeDrop} from './gm-sparring-lake-drop.mjs';
import {createBendFeint} from './sword-sparring-bend-feint.mjs';
import {createGmStairReturn} from './sparring-paid-escape.mjs';
import {createGmRollIntercept} from './gm-sparring-roll-intercept.mjs';
import {createArmorDuel} from './sword-sparring-armor-duel.mjs';
import {createGmShelfReturn} from './gm-sparring-shelf-return.mjs';
import {createGmChainPressure} from './gm-sparring-chain-pressure.mjs';
import {gmRedPressure} from './gm-sparring-red-pressure.mjs';
import {createLkDrillHops} from './lk-sparring-drill-hops.mjs';
import {createLkVitalityEntry} from './lk-sparring-vitality-entry.mjs';
import {lkRedRoll} from './lk-sparring-red-roll.mjs';
import {createLkBladeReset} from './lk-sparring-blade-reset.mjs';
import {createLkDrillClimb,lkHopFallingDrill} from './lk-sparring-drill-climb.mjs';
import {createLkBendIntercept} from './lk-sparring-bend-intercept.mjs';
import {createLkIronBend} from './lk-sparring-iron-bend.mjs';
import {createCrossingJump} from './sparring-crossing-jump.mjs';
import {createGmRunningCut,createGmDiveRead} from './gm-sparring-running-cut.mjs';
import {createLkSmashCross} from './lk-sparring-smash-cross.mjs';
import {createLkBlueReturn} from './lk-sparring-blue-return.mjs';
import {createWallRecovery} from './lk-sparring-wall-recovery.mjs';
import {createLateLaunch} from './lk-sparring-late-launch.mjs';
import {coverShadowExit,lkCoverHighDrop,lkContinueMortal,lkRollPastShadowStep} from './lk-sparring-funded-landing.mjs';
import {createLkUpperRun} from './lk-sparring-upper-run.mjs';
import {createLkRollDropCut,lkPaidUpperRoll} from './lk-sparring-paid-upper-roll.mjs';
import {prepareRavenJabBreak} from './sparring-raven-jab-break.mjs';
import {createLkDrillExit} from './lk-sparring-drill-exit.mjs';
import {createLkRollShelf} from './lk-sparring-roll-shelf.mjs';
import {gmRavenRollJump} from './gm-sparring-roll-jump.mjs';
import {createGmLandingWalkBrake} from './gm-sparring-landing-walk-brake.mjs';
import {createGmShelfClimb} from './gm-sparring-shelf-climb.mjs';
import {createGmSpringEscape,pinnedKnightEscape,createGmPaidClimb} from './gm-sparring-spring-escape.mjs';
import {createGmArmorFootwork,createGmChaseEscape,gmDashIntercept} from './gm-sparring-armor-footwork.mjs';
import {anticipateKnightFollowup,anticipateWeaponCrash,createOpeningBreakPulse,holdThroughDrillGuard,retapAirBreak,retapWeaponCrashCore} from './sparring-break-rhythm.mjs';
import {createLkRearShelf} from './lk-sparring-rear-shelf.mjs';
import {createLkRfSpacing} from './lk-sparring-rf-spacing.mjs';
import {createLkPinnedRaven} from './lk-sparring-pinned-raven.mjs';
import {createLkRavenRebound,createLkRavenWallClimb} from './lk-sparring-raven-rebound.mjs';
import {createPitRunway} from './sparring-pit-runway.mjs';
import {createSparringPitFootwork} from './sparring-pit-footwork.mjs';
import {createHighEdgeCatch} from './lk-sparring-high-catch.mjs';
import {createGmPortalGuard} from './gm-sparring-portal-guard.mjs';
import {createLkCrashCrossing} from './lk-sparring-crash-crossing.mjs';
import {createGmBreakSpacing,createGmShelfGuard} from './gm-sparring-shelf-guard.mjs';
import {createGmLateArmorApproach} from './gm-sparring-late-return.mjs';
import {createGmHighTurn,gmCanCoverUphillDash} from './gm-sparring-high-turn.mjs';
import {createGmWallReturn} from './gm-sparring-wall-return.mjs';
import {createArmorRoute} from './sparring-armor-route.mjs';
import {createArmorSpacing} from './sparring-armor-spacing.mjs';
import {ridgeKeys,ridgeRetreat} from './lk-sparring-ridge-retreat.mjs';
import {createSparringArmorRun,retreatLane} from './sparring-armor-run.mjs';
import {createGmPursuitTurn} from './gm-sparring-pursuit-turn.mjs';
import {createArmorPace,createArmorFootwork,createEnduranceRetreat,createArmorJumpFeint,createSlopeRelease,createSparringArmorStandoff,clearRunway,knightArmorRemaining,retreatArc} from './sparring-armor-standoff.mjs';
import {createBlockedDashExit} from './sparring-blocked-dash.mjs';
import {createSwitchbackExit} from './sparring-switchback.mjs';
import {createBreakRetap} from './sparring-break-retap.mjs';
import {coverPaidCommand} from './sword-sparring-paid-reply.mjs';
import {createWakeupMobility} from './sparring-wakeup-mobility.mjs';
import {createPaidRollRun} from './sparring-paid-roll-run.mjs';
import {createRetreatDive} from './sparring-dive-recovery.mjs';
import {createLkBurstRun} from './lk-sparring-burst-run.mjs';
import {createLkRollRun} from './lk-sparring-roll-run.mjs';
import {baitRavenStep} from './lk-sparring-bait-step.mjs';
import {guardEscape} from './sparring-guard-escape.mjs';
import {paidDropReply} from './sparring-paid-drop.mjs';
import {createSpringRetreat} from './sparring-spring-retreat.mjs';
import {createWallBreakRun} from './sword-sparring-wall-break-run.mjs';
import {createLkStandoffExit} from './lk-sparring-standoff-exit.mjs';
import {createLkRisingDash} from './lk-sparring-rising-dash.mjs';
import {createLkArmorFootwork} from './lk-sparring-armor-footwork.mjs';
import {createLkSlopeRebound} from './lk-sparring-slope-rebound.mjs';
import {createLkRavenLip} from './lk-sparring-raven-lip.mjs';
import {createLkRavenLedgeReturn} from './lk-sparring-raven-ledge-return.mjs';
import {coverBackslide,createSlideExit} from './lk-sparring-backslide.mjs';
import {createLkBreakTiming} from './lk-sparring-break-timing.mjs';
import {createGmJabBreak,retapGmBreak} from './gm-sparring-break-timing.mjs';
import {createArmoredDashCross,createRavenGuardCross,createRavenTurnCatch,rollThroughRavenSlash} from './lk-sparring-raven-read.mjs';
import {createLkRisingGuardCatch,lkCutClimb} from './lk-sparring-rising-guard-catch.mjs';
import {swordRavenCastEscape} from './sword-sparring-rf-cast.mjs';
import {shelfDefenseKeys} from './sparring-shelf-defense.mjs';
import {createStandupJump} from './sparring-standup-jump.mjs';
import {createGmChargeVault} from './gm-sparring-charge-vault.mjs';
import {guardShelf,guardShelfInput} from './lk-sparring-guard-shelf.mjs';
import {createLkFreezeCatch} from './lk-sparring-freeze-catch.mjs';
import {createLkCoveredWalk,createLkPaidPressure} from './lk-sparring-paid-pressure.mjs';
import {createGmPaidBendRun} from './gm-sparring-paid-bend-run.mjs';
import {createGmPaidPressure,gmDropToWakeSpring} from './gm-sparring-paid-pressure.mjs';
import {landAfterFallingCut} from './lk-sparring-falling-cut.mjs';
import {createGmShelfCut} from './gm-sparring-shelf-cut.mjs';
import {createGmHoldHighJab} from './gm-sparring-hold-high-jab.mjs';
import {createGmShelfIntercept} from './gm-sparring-shelf-intercept.mjs';
import {createGmSeparatedFootwork} from './gm-sparring-separated-footwork.mjs';
import {createGmDashLanding,gmCutRisingJump,gmSettleFlyer} from './gm-sparring-drop-cut.mjs';
import {createGmBendFootwork,createGmBendPatrol,gmCanTurnInAir} from './gm-sparring-bend-footwork.mjs';
import {createGmRimFootwork} from './gm-sparring-rim-footwork.mjs';
import {createLkRampFootwork} from './lk-sparring-ramp-footwork.mjs';
import {createGmDelayedJab} from './gm-sparring-delayed-jab.mjs';
import {gmRampRebound,gmSpaceBelowRoll,gmWalkOffWalledShelf} from './gm-sparring-lower-roll.mjs';
import {actionAnimationSpeed} from './action-animation-speed.mjs';
import {gmPaidUpperJab} from './gm-sparring-paid-upper-jab.mjs';
import {gmCanCatchLkLanding,gmMeetLkAboveLip,gmPaidRampIntercept,gmHopLandingDash,gmCarrySlideToLip} from './gm-sparring-landing-dash-z.mjs';
import {SKILL_FREE_STATES, SKILL_SLOT_KEYS, ordinaryAwakeningKeys} from './skill-availability.mjs';
import {createRfSparringNavigation} from './rf-sparring-navigation.mjs';
import {createSwordFlow,protectBlue} from './sword-sparring-flow.mjs';
import {armorRetreatKeys, createLkThreatenedClimb, createSparringDisengage} from './sparring-disengage.mjs';
import {createSparringBreakAdvantage} from './sparring-break-advantage.mjs';
import {createSwordSparringJuggle,gmKeepsStepPressure} from './sword-sparring-juggle.mjs';
import {createGmDashDrop} from './gm-sparring-dash-drop.mjs';
import {createSwordSparringAirCatch,frozenRampJab} from './sword-sparring-air-catch.mjs';
import {createLkSpringCarry} from './lk-sparring-spring-carry.mjs';
import {createLkFallingPickup,createSwordSparringDrop} from './sword-sparring-drop.mjs';
import {createGmDodgePickup} from './gm-sparring-dodge-pickup.mjs';
import {createGmDrillRetreat,createGmDodgeAfterPaidRoll,createGmFundedDropHold,gmCanCutLateWeaponCrash,gmCanDodgeRisingJavelin,gmCanDodgeMegaDrill,gmCanHopAwayBeforeRavenRollEnds,gmJumpDuringShadowStep,gmCanHopBeforeMegaDrill,gmCanSteerAfterDrillHop,gmCanJumpOverFundedDrill,gmCanDodgeUpperRavenAwakening} from './gm-sparring-rf-defense.mjs';
import {canInterceptPaidRavenDrop,createLkPaidPursuitRetreat,lkCanArmorRavenPursuit,lkCatchReturningDrop} from './lk-paid-pursuit-retreat.mjs';
import {createLkRavenLandingRoll} from './lk-sparring-raven-landing-roll.mjs';
import {lkPaidDrillRoll} from './lk-sparring-paid-drill.mjs';
import {createSparringPaidRushEscape,paidDashReply,paidLungeLanding} from './sparring-paid-rush.mjs';
import {createLkArmorExpiryRetreat} from './lk-sparring-armor-expiry-retreat.mjs';
import {createLkGuardClimb,createLkGuardReturn} from './lk-sparring-guard-return.mjs';
import {createLkChargeHop} from './lk-sparring-charge-hop.mjs';
import {canPrepLkIronBodyForDrop,observeGroundedSupport} from './lk-drop-armor-read.mjs';
import {breakCounterThreat,breakWakeupKeys,impactSmashReady} from './sparring-break-standup.mjs';
import {createPaidRebound,lkPaidAirApproach,paidJumpSlash,waitForDashLanding,lkPaidDropDefense,lkPaidClimbJab} from './lk-sparring-paid-air.mjs';
import {createSparringKnockdownPressure,createSparringWakeupFootwork} from './sparring-knockdown-pressure.mjs';
import {canPayForShadowStep,claimJump,destructionReady,openScreenTarget,openingReach,createSuspendedCatch} from './sparring-screen-pickup.mjs';
import {airCatchTakeoff} from './sparring-air-approach.mjs';
import {bungeeBeyondEdge,clearDropDeck,joinedFloor,normalFloor,offsetShelfApproach,surfaceBelow} from './sparring-lane-navigation.mjs';
import {isBungee,lineType} from './map-mechanics.mjs';
import {REACTION_REFERENCE} from './reaction-policy.mjs';
import {parryStates} from './nasod-guard.mjs';
import {DRASTIC_CHARGE_MIN_LOOP_SECONDS, DRASTIC_CHARGE_MP_PER_SECOND} from './elesis-skills.mjs';

// On a spring the first landing forces another jump. A jab on an
// ordinary lower floor would have a completely different follow-up.
function springAtLip(self,foe,map,includeEdge=false,maxOutside=150) {
  if (!self.grounded || self.lineId==null || !map?.lines || foe.grounded ||
      foe.lastTouchLineId==null || Math.abs(self.z-foe.z)>20) return null;
  const dir=self.facing,edge=dir>0?'end':'start',entry=dir>0?'start':'end';
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  const pad=map.lines.find(l=>l.lineId===foe.lastTouchLineId);
  if (!normalFloor(deck) || deck[dir>0?'nextLine':'beforeLine']!==-1 ||
      !pad || ![4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(pad))) return null;
  const fields=pad.nativeFields,enabled=fields?.ENABLE ?? pad.ENABLE;
  if ([false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
      !(fields?.JUMP_SPEED_Y>=3700 && fields.JUMP_SPEED_Y<=4000) ||
      ![deck,pad].every(l=>Math.abs(l.start[1]-l.end[1])<=8 &&
        Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25)) return null;
  const lip=deck[edge][0],outside=(foe.x-lip)*dir,drop=self.y-pad.start[1];
  if (Math.abs(pad[entry][0]-lip)>8 || (includeEdge ? outside<0 : outside<=0) || outside>maxOutside || drop<570 || drop>630 ||
      (pad[edge][0]-foe.x)*dir<550 || surfaceBelow(map,foe.x,self.y+10,foe.z,25)) return null;
  return (lip-self.x)*dir;
}

// A rising spring launch crosses the deck high enough to meet an
// immediate jump Z. Preserve the break reserve if Sonic Blade would
// spend it. Raven can still step away from a telegraphed freeze.
function gmSpringJab(self,foe,map,previous) {
  if (foe.professionId!=='RF' || foe.state!=='RSI_JUMP_UP' || foe.downForce ||
      foe.vy<2900 || foe.vy>3500 || foe.vx*self.facing>=0 || foe.facing===self.facing ||
      self.skillId!=null || foe.skillId!=null || self.hitStop || self.worldStop ||
      self.inputLock || self.canNotJumpTime>0 || self.canNotAttackTime>0 ||
      self.buffControls?.jumpBlock || self.buffControls?.attackBlock || previous.includes('UP') ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
      foe.invincible || foe.superArmor || foe.core?.parrying || foe.forceInvincible>0 ||
      foe.knockdown?.activated || foe.manaBreak?.pendingDown || foe.worldStop || foe.hitStop) return false;
  const drop=self.y-foe.y,gap=(foe.x-self.x)*self.facing;
  if (drop<75 || drop>130 || gap<100 || gap>185) return false;
  const room=springAtLip(self,foe,map,true);
  return room!=null && Math.abs(room-gap)<=20;
}

// Keep walking under a retreating roll on the upper deck. A second
// tap would start a dash jump into Charged Bolt's vertical reach.
// On the ground GM can still dodge if Raven commits to the burst.
function gmCoverBelowRoll(self,foe,map,previous,cast) {
  if (self.state!=='RSI_WALK' || !self.grounded || self.skillId!=null ||
      self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
      previous.length!==1 || previous[0]!==forwardKey(self.facing) ||
      foe.professionId!=='RF' || !foe.grounded || foe.facing!==self.facing) return null;
  const burst=foe.skillId===chargedBolt && foe.stateTime<=.035 && !self.invincible;
  const rolling=foe.state.startsWith('RSI_STANDUP_ROLLING_') && foe.state.endsWith('_BACK') &&
    foe.invincible && foe.skillId==null && foe.mp>=80;
  if (!burst && !rolling) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir,height=foe.y-self.y;
  if (gap<0 || gap>(burst?420:160) || height<210 || height>270 || Math.abs(foe.z-self.z)>20) return null;
  const deck=map?.lines?.find(l=>l.lineId===self.lineId);
  const upper=map?.lines?.find(l=>l.lineId===foe.lineId);
  const ahead=self.x+dir*400;
  if (![deck,upper].every(l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<8 &&
      Math.abs(l.start[2]-l.end[2])<25 && ahead>=l.start[0] && ahead<=l.end[0]) ||
      surfaceBelow(map,ahead,self.y+25,self.z,25)!==deck) return null;
  return burst?cast(self,'dodge',0,20):[previous[0]];
}

function springApproach(self,foe,map,previous,held) {
  if (foe.professionId!=='RF' || self.skillId!=null || foe.skillId!=null || self.hp<=0 || foe.hp<=0 ||
      self.hitStop || self.inputLock || self.worldStop || self.buffControls?.inputBlock ||
      foe.invincible || foe.superArmor || foe.forceInvincible>0 || foe.core?.parrying ||
      foe.knockdown?.activated || foe.manaBreak?.pendingDown || foe.manaBreak?.active || Math.abs(foe.vx)>80)
    return null;
  const forward=forwardKey(self.facing),height=self.y-foe.y;
  // The body collision stops LK short of the edge throughout Awakening.
  // Close on foot, then catch the rebound when Raven is above the sword.
  if (self.professionId==='LK' && held.includes('AWAKEN') && self.state==='RSI_WALK' &&
      foe.state==='RSI_JUMP_DOWN' && foe.vy< -900 && height>=0 && height<200) {
    const room=springAtLip(self,foe,map);
    if (room>=160 && room<=320) return [forward];
  }
  // When GM has already frozen a dash slash below the lip, standing X
  // travels over the edge. An early jab would pass above the target.
  const owner=foe.sourceStopQueues?.world?.at(-1);
  if (self.professionId==='GM' && owner?.sourceId===self.id && foe.worldStop>=.35 && owner.remaining>=.35 &&
      self.awakening?.remaining>0 && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
      ['ESSI_SWORD_WAIT','RSI_WAIT','RSI_WALK'].includes(self.state) && !previous.includes('X') &&
      foe.state==='RSI_DASH_JUMP_COMBO_Z' && foe.facing===self.facing &&
      foe.vy< -800 && height>=75 && height<=115) {
    const room=springAtLip(self,foe,map);
    if (room>=135 && room<=205) return room>148 ? [forward] : ['X'];
  }
  return null;
}

// The first jab after a spike can leave just enough room for Armor
// Break. Waiting for another jab pushes Raven off this short platform.
function shortArmorPickup(self,foe,map,sign) {
  if (foe.professionId!=='RF' || self.state!=='RSI_COMBO_Z' ||
      !foe.state.startsWith('RSI_DAMAGE_SMALL_') || self.lineId!==foe.lineId ||
      !(foe.knockdown?.now<15) || !(foe.mp>=foe.manaBreak?.minimumCharge)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || floor.end[0]-floor.start[0]>310 ||
      Math.abs(floor.end[1]-floor.start[1])>=5) return false;
  const space=((sign>0?floor.end:floor.start)[0]-foe.x)*sign;
  return space>=145 && space<=205 && (sign>0?floor.nextLine:floor.beforeLine)===-1;
}

// A standing Z can pass below Raven on the first free frame after
// Awakening. Sonic Blade can stop the incoming dash jump above LK.
// A rising jab from below also offers a finish against a low HP target.
function interceptRaven(self,foe,held,cast) {
  if (foe.professionId!=='RF' || self.superArmor || foe.invincible || !self.grounded ||
      Math.abs(self.z-foe.z)>=20 || self.facing!==Math.sign(foe.x-self.x)) return null;
  const gap=Math.abs(foe.x-self.x),rise=foe.y-self.y;
  if (self.state==='RSI_JUMP_LANDING' && held.includes('Z') && foe.state==='RSI_DASH_JUMP' &&
      foe.awakening?.remaining>0 && rise>65 && rise<115 && gap<115 && foe.vx*self.facing< -800)
    return cast(self,'sonic',100);
  if (!held.length && self.state==='RSI_WALK' && foe.state==='RSI_JUMP_COMBO_Z' &&
      foe.vy>900 && rise< -85 && rise> -190 && gap<335 && self.facing===-foe.facing &&
      foe.hp<.12*foe.hpMax && foe.mp<50 && self.hp>.6*self.hpMax)
    return cast(self,'sonic',50);
  return null;
}

// At a drop, Power Break pulls the target away from the falling X.
// Keep the command pickup available until both fighters land below.
function saveGmBreakAtLip(self,foe,map) {
  const kd=foe.knockdown,charge=foe.manaBreak;
  // On a short diagonal deck LK can Roll through Power Break on
  // Auto Guard. After the third jab connects, X needs no extra
  // allowance. Otherwise reserve enough knockdown for three jabs.
  const readyToCut=self.state==='ESI_COMBO_ZZZ' && foe.state==='RSI_DAMAGE_BIG_FRONT';
  if (foe.professionId==='LK' && foe.passivePolicy?.skillLevels?.[21401] &&
      !(foe.sourceLordKnight?.autoGuardCooldown>0) && !foe.superArmor &&
      foe.loadout?.some(s=>s?.skillId===21217) && !(foe.cooldowns?.[21217]>0) &&
      foe.mp>=15 && foe.facing===-self.facing && self.lineId!=null && self.lineId===foe.lineId &&
      kd?.max>0 && kd.now+Math.max(0,kd.pending??0)+(readyToCut?0:22)<kd.max && !kd.activated &&
      !charge?.active && !charge?.pendingDown && Math.abs(self.x-foe.x)<125) {
    const deck=map?.lines?.find(l=>l.lineId===self.lineId);
    if (deck && normalFloor(deck) && Math.abs(deck.end[2]-deck.start[2])>=180 &&
        Math.abs(deck.end[1]-deck.start[1])<=6 && Math.abs(deck.end[0]-deck.start[0])<=320 &&
        Math.abs((self.facing>0?deck.end:deck.start)[0]-foe.x)<=130) return true;
  }
  if (!(kd?.max>0 && kd.now>=.75*kd.max && kd.now<kd.max) || kd.activated ||
      charge?.active || charge?.pendingDown || charge?.charge>0 ||
      self.lineId==null || self.lineId!==foe.lineId || Math.abs(self.z-foe.z)>35) return false;
  const line=map?.lines?.find(l=>l.lineId===self.lineId),sign=self.facing;
  if (!line || !normalFloor(line) || Math.abs(line.start[1]-line.end[1])>8 ||
      (sign>0?line.nextLine:line.beforeLine)>=0) return false;
  const room=((sign>0?line.end:line.start)[0]-foe.x)*sign;
  if (room<40 || room>65) return false;
  const lower=clearDropDeck(map,line,sign,360);
  if (!lower || Math.abs(lower.start[1]-lower.end[1])>8) return false;
  const rise=line.start[1]-lower.start[1];
  return rise>=220 && rise<=265;
}

const skills = {
  LK: {roll:21217, counter:21206, ironBody:21218, sonic:21011, armorBreak:21204, impact:21203, mortal:21034, blade:21008},
  GM: {dodge:28217, charge:28206, rush:28219, powerBreak:28203, dive:28036, ironBody:28218, sonic:28011, blade:28008},
};
// Each trait belongs to its equipped skill, independent of slot ordering.
const traits = new Map([
  [21217,12],[21206,66],[21218,24],[21011,56],[21204,41],[21203,43],[21034,33],[21008,47],
  [28217,18],[28206,63],[28219,28],[28203,42],[28036,41],[28218,27],[28011,56],[28008,58],
]);
const free = new Set(SKILL_FREE_STATES);
const down = state => /DAMAGE_(DOWN_|STANDUP_|AIR_DOWN)|STANDUP_(ROLLING|ATTACK)/.test(state);
const attack = actor => actor.skillId != null || /COMBO|ATTACK_[XZ]|DASH_ATTACK|STANDUP_ATTACK/.test(actor.state);
const weaponCrash = 24204, xCrash = 24010, chargedBolt = 24032, megaDrill = 24203;
const forwardKey = sign => sign > 0 ? 'RIGHT' : 'LEFT';
// Weapon Crash lowers attack. Power Break lowers physical and magical defense.
const enemyBreakDebuffs = new Set([48, 237, 249]);
const knightOpeners = new Set(['RSI_COMBO_Z', 'RSI_COMBO_ZZ', 'RSI_DASH_COMBO_Z', 'RSI_DASH_COMBO_ZZ']);
const lkDashZ = 'RSI_DASH_COMBO_Z';
const lkDashZCharge = 'ESSI_ESK_DASH_COMBO_ZChargeX';
const rfParry = 'RSI_PARRYING_SMALL';

// At the wall, start Rushing Sword during the last part of the protected
// hop. It needs about eight ticks to cover this gap. Waiting for the landing
// lets Impact Smash start before the sword can connect.
function gmCanRushPaidLanding(self,foe,map,sign,gap) {
  if (!self.grounded || self.lineId==null || self.facing!==sign || self.superArmor ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || foe.professionId!=='LK' ||
      foe.state!=='RSI_DASH_JUMP' || foe.grounded || !foe.downForce || foe.skillId!=null ||
      foe.superArmor || !foe.invincible || !(foe.forceInvincible>0 && foe.forceInvincible<=5/60) || foe.facing!==-sign ||
      foe.lastTouchLineId!==self.lineId || foe.vy>-1500 || foe.vx*sign>-900 ||
      foe.mp>=70 || !impactSmashReady(foe) || Math.abs(self.z-foe.z)>25) return false;
  const height=foe.y-self.y;
  const landingGap=gap-foe.vx*sign*height/foe.vy;
  if (height<40 || height>145 || landingGap<470 || landingGap>530) return false;
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return false;
  const back=sign>0?floor.start:floor.end,front=sign>0?floor.end:floor.start;
  return (sign>0?floor.beforeLine:floor.nextLine)===-2 && (self.x-back[0])*sign<=90 &&
    (front[0]-self.x)*sign>=650;
}

function sharesGroundLane(self,opponent,map,maxJoins=1) {
  if (!self.grounded || !opponent.grounded || self.lineId == null || opponent.lineId == null) return false;
  if (self.lineId === opponent.lineId) return true;
  let floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor)) return false;
  const towards = opponent.x < self.x ? -1 : 1;
  for (let step=0; step<maxJoins; step++) {
    floor=joinedFloor(map,floor,towards);
    if (!floor) return false;
    if (floor.lineId===opponent.lineId) return true;
  }
  return false;
}

function canWalkThroughParryRecovery(self, opponent, map, sign, gap, height) {
  if (opponent.professionId !== 'RF' || !self.grounded || !opponent.grounded ||
      self.lineId == null || self.lineId !== opponent.lineId ||
      self.facing !== sign || opponent.facing !== -sign ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.buffControls?.inputBlock ||
      opponent.skillId != null || opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
      gap <= 300 || gap > 545 || Math.abs(height) > 20 || Math.abs(opponent.z-self.z) > 35) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  const enabled = floor?.nativeFields?.ENABLE ?? floor?.ENABLE;
  if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) ||
      [false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
      Math.abs(floor.end[1]-floor.start[1]) > 8 || Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  const edge = sign > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  return (edge-opponent.x)*sign >= 100;
}

// Keep a break when the opponent can still leave Mortal Blow before
// its freeze and afford the returning attack. A runner touching down
// in the startup window can already use Shadow Step on the next input.
function lkNeedsMortalReserve(self,foe,sign,gap) {
  if (!self.grounded || self.lineId==null || self.facing!==sign || gap<320 ||
      self.invincible || self.forceInvincible>0 || self.cooldowns?.[21034]>0 || self.mp<100 ||
      self.mp>=self.manaBreak.minimumCharge+100 || foe.skillId!=null ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.worldStop>0 ||
      foe.hitStop>0 || foe.inputLock>0 || Math.abs(foe.z-self.z)>65) return false;
  const above=foe.y-self.y,leaving=foe.facing===sign && foe.vx*sign>=650;
  const running=['RSI_DASH','RSI_DASH_END'].includes(foe.state);
  const ready=id=>!(foe.cooldowns?.[id]>0) && foe.loadout?.some(s=>s?.skillId===id);
  if (foe.professionId==='RF' && canPayForShadowStep(foe)) {
    if (leaving && foe.lastTouchLineId===self.lineId && foe.state==='RSI_DASH_JUMP' &&
        !foe.grounded && above>=0 && foe.vy<0 && above+foe.vy*4/60<=0) return true;
    if (!foe.grounded || foe.facing!==sign) return false;
    const waiting=foe.state==='RSI_WAIT' || foe.state==='RSI_WALK';
    if (gap>=400 && !self.superArmor && (waiting || (running && leaving)) &&
        foe.mp>=100 && ready(chargedBolt) && above>=35 && above<=145) return true;
    // At short chase distance keep the dash through the landing.
    // At longer range lingering fire can still cover the exit.
    return gap<=450 && leaving && running && self.lineId===foe.lineId && foe.awakening?.remaining>0;
  }
  // Leave a committed, armored jump chase alone. The carried speed
  // keeps the returning slash in reach even after the dodge.
  if (foe.professionId!=='GM' || foe.facing!==sign || self.superArmor && self.vx*sign>=1100) return false;
  const diveCost=foe.wayOfSword?.state===2?56:70;
  const dodgeCost=foe.buffs?.some(b=>b.templateId===326)?0:20;
  return gap>=390 && foe.grounded && self.lineId===foe.lineId &&
    foe.hp>foe.hpMax*.4 && foe.mp>=diveCost+dodgeCost && ready(28217) && ready(28036) &&
    (running || foe.state==='RSI_WAIT' || foe.state==='RSI_WALK');
}

// A fully stocked Raven can chase down the grade after Shadow Step.
// Give up the ramp only when a continuous lower deck will take a full
// dash jump and still leave space to turn as the pursuer comes down.
// Bait a grounded counter before spending the last break on Mortal Blow.
// A rising Raven cannot step out, so keep the usual intercept in that case.
export function createLkTurnSlash(slotFor) {
  let turn;
  function reset() {turn=null;return null;}
  function keys(self,foe,map,tick,previous,held) {
    if (foe.professionId!=='RF' || self.hitStop || self.worldStop || self.inputLock ||
        self.canNotAttackTime>0 || self.skillId!=null || foe.skillId!=null || foe.superArmor ||
        foe.invincible || foe.worldStop || foe.hitStop || foe.forceInvincible>0 ||
        Math.abs(foe.z-self.z)>25 || self.buffControls?.inputBlock) return reset();
    if (turn) {
      const age=tick-turn.start;
      // Against a dash, press down as soon as the swing starts. A
      // higher arc lets Raven land on the next shelf and Shadow Step.
      if (turn.descend && map===turn.map && age>=3 && age<=16 && !self.grounded &&
          self.state==='RSI_JUMP_COMBO_Z' && (foe.x-self.x)*turn.dir>0) return [turn.forward,'DOWN'];
      if (map!==turn.map || self.grounded || !['RSI_DASH_JUMP','RSI_JUMP_UP'].includes(self.state) ||
          (foe.x-self.x)*turn.dir<=0 || age<1 || age>2) return reset();
      if (age===1) return [turn.back];
      const k=turn.forward;
      if (!turn.descend) reset();
      return [k,'Z'];
    }
    const dir=self.facing,gap=(foe.x-self.x)*dir;
    if (held.length!==1 || !SKILL_SLOT_KEYS.includes(held[0]) || self.superArmor ||
        held[0]!==SKILL_SLOT_KEYS[slotFor(self,'mortal')] ||
        !self.grounded || self.canNotJumpTime>0 || self.buffControls?.jumpBlock || previous.includes('UP') ||
        self.mp>=self.manaBreak.minimumCharge+100 || self.mp<100 || !canPayForShadowStep(foe) ||
        !['RSI_DASH','RSI_WALK'].includes(self.state) || gap<500 || gap>620 ||
        foe.facing!==-dir || foe.mp<100 || !(foe.awakening?.remaining>0)) return null;
    const above=foe.y-self.y;
    const approach=foe.grounded && foe.lineId===self.lineId && foe.state==='RSI_DASH' && Math.abs(above)<15;
    const falling=!foe.grounded && foe.lastTouchLineId===self.lineId && foe.state==='RSI_DASH_JUMP' &&
      above>=0 && foe.vy<0 && above+foe.vy*4/60<=0;
    if (!approach && !falling) return null;
    const floor=map?.lines?.find(l=>l.lineId===self.lineId);
    if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>10 ||
        (self.x-(dir>0?floor.start:floor.end)[0])*dir<90) return null;
    turn={start:tick,map,dir,descend:approach,forward:dir>0?'RIGHT':'LEFT',back:dir>0?'LEFT':'RIGHT'};
    return [turn.back,'UP'];
  }
  return {keys,reset};
}

// When a break freezes Raven above the ground, take the outside step
// before he can roll. Check all three landings in the same depth lane.
function gmRetreatStairs(self,map,dir) {
  const deck=map.lines.find(l=>l.lineId===self.lineId);
  const at=(distance,rise)=>surfaceBelow(map,self.x+dir*distance,self.y+rise+45,self.z,25);
  const step=at(1450,240),ledge=at(1200,480),high=at(850,720);
  if (![deck,step,ledge,high].every((l,i)=>normalFloor(l) &&
      Math.abs(l.start[1]-self.y-240*i)<12 && Math.abs(l.start[1]-l.end[1])<10 &&
      Math.abs(l.start[0]-l.end[0])>=240)) return null;
  const edge=dir>0?'end':'start',inside=dir>0?'start':'end';
  if ((deck[edge][0]-step[edge][0])*dir<60 ||
      Math.abs(step[inside][0]-ledge[edge][0])>20 ||
      Math.abs(ledge[inside][0]-high[edge][0])>20) return null;
  return {deck,step,ledge,edge,inside};
}

// Z and ZZ may fill the knight's red gauge. Spend the stagger on a
// dash jump if the next jab would catch him on the floor. A higher
// victim can still take another hit before Destruction applies.
function createGmRedJabExit() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,events,frame,previous,held) {
    if (foe.professionId!=='LK' || foe.wayOfSword?.state!==-2 || !map?.lines ||
        self.skillId!=null || self.hp<=0 || foe.hp<=0 || self.inputLock ||
        self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.buffControls?.jumpBlock ||
        self.state.startsWith('RSI_DAMAGE_') || Math.abs(foe.z-self.z)>25) return reset();
    if (!run) {
      if (!self.grounded || self.worldStop || foe.worldStop || self.lineId==null || self.superArmor || (self.sourceCommandFlags&1) ||
          (self.state!=='RSI_COMBO_Z' && self.state!=='ESI_COMBO_ZZ') ||
          held.some(k=>k!=='Z') || self.canNotJumpTime>.2 || foe.skillId!=null ||
          foe.hp<=foe.hpMax*.1 || foe.superArmor || foe.invincible || foe.forceInvincible>0 ||
          foe.destructionRageRemaining>0 || foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
          foe.knockdown?.activated || foe.state!=='RSI_DAMAGE_SMALL_FRONT' ||
          (foe.grounded?foe.lineId:foe.lastTouchLineId)!==self.lineId) return null;
      const hit=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
        e.origin?.kind==='character' && e.origin.state===self.state && e.origin.skillId==null &&
        !e.guarded && !e.countered && e.amount>0);
      if (!hit || foe.hp<=hit.amount*3) return null;
      const dir=-self.facing,gap=(self.x-foe.x)*dir,h=foe.y-self.y;
      if (gap<45 || gap>130 || h< -8 || h>150 || foe.vy>0 || h+.2*foe.vy-80>0) return null;
      const lane=retreatLane(map,self,dir);
      if (!lane || Math.abs(lane.origin.start[1]-lane.origin.end[1])>8) return null;
      const at=d=>surfaceBelow(map,self.x+dir*d,self.y+360,self.z,25);
      // A dash jump clears a single step. Leave enough room to
      // reverse before running off the landing into a grounded knight.
      const step=at(540);
      if (lane.local<205 || lane.local>420 || !step || !normalFloor(step) ||
          step.start[1]-self.y<225 || step.start[1]-self.y>255 ||
          Math.abs(step.start[1]-step.end[1])>8 ||
          Math.abs(step[dir>0?'start':'end'][0]-self.x-dir*lane.local)>10 ||
          at(495)!==step || at(565)!==step || at(lane.local+270)!==step) return null;
      run={frame,dir,x:self.x,line:self.lineId,target:foe.id,serial:self.stateSerial,
        shelf:step.lineId,lip:self.x+dir*lane.local};
    }
    const {dir}=run,away=forwardKey(dir);
    if (run.target!==foe.id || frame-run.frame>=180 || (self.x-foe.x)*dir<=0 ||
        foe.manaBreak?.active || foe.manaBreak?.pendingDown) return reset();
    if (self.hitStop || self.worldStop) return [];
    if (self.stateSerial===run.serial) return [away];
    if (self.state==='RSI_DASH_JUMP' && !self.grounded) {
      run.jumped=true;
      return (self.x-run.x)*dir<395?[away]:[];
    }
    if (run.jumped && self.grounded && self.lineId===run.shelf) {
      run.landed??=frame;
      if (!foe.grounded || foe.lineId!==run.line || frame-run.landed>=60) return reset();
      // Bait a chase on the upper step. As soon as LK jumps, return
      // control to the ordinary air catch instead of diving down.
      const room=(self.x-run.lip)*dir;
      if (room<145 || room<225 && run.out==null) run.out=true;
      if (room>240) run.out=false;
      if (run.out) return [away];
      if (room>155 && held.every(k=>k==='LEFT'||k==='RIGHT')) return null;
      return [forwardKey(-dir)];
    }
    if (run.jumped || !self.grounded || self.lineId!==run.line || self.canNotJumpTime>0 ||
        !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return reset();
    if (self.state==='RSI_DASH') return self.facing===dir?[away,'UP']:reset();
    return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
  }
  return {keys,reset};
}

function createGmStairRetreat() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,frame,held,advantage) {
    if (!advantage || foe.professionId!=='RF' || !map?.lines || self.worldStop || self.hitStop ||
        self.inputLock || self.skillId!=null || foe.skillId!=null || self.buffControls?.inputBlock ||
        self.buffControls?.jumpBlock || self.buffControls?.dashBlock || self.state.startsWith('RSI_DAMAGE_') ||
        self.hp<=0 || foe.hp<=0 || Math.abs(self.z-foe.z)>25 ||
        (!foe.state.startsWith('RSI_DAMAGE_') && !foe.state.startsWith('RSI_STANDUP_ROLLING_') &&
         foe.state!=='RSI_WALK' && foe.state!=='RSI_WAIT')) return reset();
    if (!run) {
      if (advantage.paid || held.length || self.state!=='RSI_WAIT' || !self.grounded || self.lineId==null ||
          self.canNotJumpTime>0 || foe.state!=='RSI_DAMAGE_SMALL_FRONT' || foe.grounded || !foe.invincible ||
          foe.mp<180 || foe.y-self.y<=60 || foe.y-self.y>=150 || Math.abs(self.x-foe.x)>=140) return null;
      const dir=Math.sign(self.x-foe.x);
      const stairs=dir && gmRetreatStairs(self,map,dir);
      if (!stairs) return null;
      run={...stairs,map,start:frame,dir,out:forwardKey(dir),back:forwardKey(-dir)};
    }
    const {dir,out,back,deck,step,ledge,edge,inside}=run;
    const t=frame-run.start, gap=(self.x-foe.x)*dir;
    if (run.map!==map || t>=190 || gap<=0 || (foe.grounded && foe.lineId!==deck.lineId)) return reset();
    if (!advantage.paid) {
      // Dash, fast fall, cancel the landing on the very next input.
      if (t>32 || self.y<deck.start[1]-20) return reset();
      if (t===1 || t===7) return [];
      if (t===3) return [out,'UP'];
      if (t===5) return [out,'DOWN'];
      if (t===6) return [back,'UP'];
      return [out];
    }
    if (!run.jump) {
      // Normal wake-up movement builds speed. Extend only the last hop.
      if (!self.downForce || self.vy>=0 || gap<1040 || self.y-deck.start[1]>=55) return null;
      const remaining=(step[edge][0]-self.x)*dir;
      if (remaining<540 || remaining>680 || self.vx*dir<1000) return reset();
      run.jump=true;
      return [out,'UP'];
    }
    if (!run.turn) {
      const room=(step[edge][0]-self.x)*dir;
      if (room<15 || (self.grounded && self.lineId!==step.lineId)) return reset();
      if (!self.grounded || room>=45) return [out];
      run.turn=frame;
      return [back,'UP'];
    }
    if (!run.coast) {
      if (self.grounded && frame-run.turn>2) return reset();
      if (self.vy>=-250) return [back,'UP'];
      run.coast=true;
    }
    if (!self.grounded) return null;
    if (self.lineId!==ledge.lineId || (self.x-ledge[inside][0])*dir<95) return reset();
    if (run.feint==null) {
      if (self.state!=='RSI_WAIT' || held.length) return null;
      if (!foe.state.startsWith('RSI_STANDUP_ROLLING_') || gap<650) return reset();
      run.feint=frame;
    }
    // Reverse briefly on the middle step. Jump to the top only if
    // Raven continues walking underneath, then hand off to the drop.
    const n=frame-run.feint;
    if (n>32 || (ledge[edge][0]-self.x)*dir<5) return reset();
    if (gap>540) return n===5 || n===10 ? [] : [n>5 && n<10 ? out : back];
    reset();
    const reach=(self.x-ledge[inside][0])*dir;
    return foe.state==='RSI_WALK' && foe.vx*dir>0 && gap>380 && self.state==='RSI_DASH' &&
      self.vx*dir< -750 && !self.canNotJumpTime && reach<=170 ? ['UP'] : null;
  }
  return {keys,reset};
}

// On overlapping ledges the lower lane can pass under Weapon Crash.
// A fresh awakening calls for a different exit, up and away before the roll.
// On a short shelf GM has very little room behind her as Raven rolls
// out of a paid break. Keep moving without running off the open edge.
function createGmRollCounter() {
  let step;
  function reset() {step=null;return null;}
  function keys(self,foe,map,frame,held,previous,cast) {
    if (foe.professionId!=='RF' || !self.grounded || !foe.grounded || self.lineId==null ||
        self.lineId!==foe.lineId || self.skillId!=null || self.inputLock || self.hitStop || self.worldStop ||
        self.buffControls?.inputBlock || self.state.startsWith('RSI_DAMAGE_') ||
        self.hp<=0 || foe.hp<=0 || Math.abs(self.y-foe.y)>20 || Math.abs(self.z-foe.z)>25) return reset();
    const dir=self.facing, gap=(foe.x-self.x)*dir;
    if (step && (step.map!==map || step.line!==self.lineId || !foe.invincible || foe.skillId!=null ||
        Math.abs(gap)<90 || frame-step.start>(step.close?4:16))) reset();
    if (!step) {
      if (held.length || self.state!=='RSI_WAIT' || gap<=0 || self.invincible) return null;
      const shelf=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!normalFloor(shelf)) return null;
      const room=(self.x-(dir>0?shelf.start:shelf.end)[0])*dir;
      if (foe.skillId===weaponCrash && foe.facing===-dir) {
        // Evade the actual swing, then start X during its recovery.
        // A late jab is liable to hit the returning Nasod Core.
        if (!self.superArmor && foe.invincible && foe.vx*foe.facing>440 &&
            foe.animationTime>0 && foe.animationTime<.14 && gap>40 && gap<180 && room<130)
          return cast(self,'dodge');
        if (!foe.invincible && !foe.superArmor && foe.animationTime>=.72 &&
            foe.awakening?.remaining>0 && gap<=120 && room<160 &&
            !self.canNotAttackTime && !previous.includes('X')) return ['X'];
        return null;
      }
      if (!foe.invincible || foe.skillId!=null || !foe.awakening?.remaining || foe.mp<30 ||
          foe.cooldowns?.[weaponCrash]>0 || self.buffControls?.dashBlock) return null;
      const far=foe.state==='RSI_DAMAGE_DOWN_FRONT' && gap>600 && gap<800 && room>115 && room<200;
      const close=foe.state==='RSI_STANDUP_ROLLING_FRONT_FRONT' && foe.facing===-dir &&
        foe.animationTime>.65 && foe.animationTime<.78 && gap>125 && gap<185 && room<110;
      if (!far && !close) return null;
      step={start:frame,dir,map,line:self.lineId,close};
    }
    const t=frame-step.start;
    if (step.close) return t===2 ? [] : [forwardKey(t<2?step.dir:-step.dir)];
    return [forwardKey(t<=5?-step.dir:step.dir)];
  }
  return {keys,reset};
}

function createGmUnderRoll() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,frame,held,exchange) {
    if (foe.professionId!=='RF' || !map?.lines || self.worldStop || self.hitStop || self.inputLock ||
        self.skillId!=null || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.buffControls?.jumpBlock || self.state.startsWith('RSI_DAMAGE_') ||
        self.hp<=0 || foe.hp<=0 || foe.superArmor || Math.abs(self.z-foe.z)>25) return reset();
    // Coast to the high ledge, then feint out and back only while
    // Raven is still rolling below. Never buffer a hop through a freeze.
    if (run?.climb) {
      const t=frame-run.start;
      if (map!==run.map || t>=110 || !foe.grounded || foe.skillId!=null || foe.lineId!==run.floor ||
          !foe.invincible || !foe.awakening?.orbs) return reset();
      if (t<34) {
        if (!foe.state.startsWith('RSI_DAMAGE_DOWN_') || (t>2 && self.grounded)) return reset();
        return t>21 ? ['UP'] : [run.forward];
      }
      if (run.launch==null) {
        if (self.state!=='ESSI_SWORD_WAIT') return null;
        if (self.lineId!==run.upper || !foe.state.startsWith('RSI_STANDUP_ROLLING_') ||
            Math.abs(self.x-foe.x)<650 || held.length) return reset();
        run.launch=frame;
      }
      const hop=frame-run.launch;
      if (hop>=32) return reset();
      if (hop===1) return [];
      if (hop===3) return [run.forward,'UP'];
      return [hop<11 ? run.forward : run.back];
    }
    if (!run) {
      const dir=self.facing,gap=(foe.x-self.x)*dir;
      if (self.state==='RSI_DASH' && self.grounded && self.vx*dir>700 && self.canNotJumpTime<=0 &&
          held.length===1 && held[0]==='DOWN' && foe.grounded && foe.invincible &&
          foe.state.startsWith('RSI_DAMAGE_DOWN_') && foe.lineId===self.lineId &&
          foe.mp>=100 && foe.awakening?.orbs>0 && !foe.awakening.remaining && gap<0 && gap>=-200) {
        if (gmDropToWakeSpring(self,foe,map,exchange)) return null;
        const upper=surfaceBelow(map,self.x+dir*850,self.y+540,self.z,25);
        if (normalFloor(upper) && Math.abs(upper.start[1]-self.y-480)<15 &&
            Math.abs(upper.start[1]-upper.end[1])<10 && Math.abs(upper.end[0]-upper.start[0])>=250) {
          run={climb:true,upper:upper.lineId,back:forwardKey(-dir),map,start:frame,forward:forwardKey(dir),floor:self.lineId};
          return [run.forward,'UP'];
        }
      }
      if (self.state!=='RSI_DASH' || !self.grounded || self.vx*dir<600 || self.canNotJumpTime>0 ||
          !foe.invincible || !foe.grounded || foe.facing!==-dir || foe.mp<30 || !(foe.awakening?.remaining>0) ||
          foe.cooldowns?.[weaponCrash]>0 || !foe.loadout?.some(slot=>slot?.skillId===weaponCrash) ||
          !foe.state.startsWith('RSI_STANDUP_ROLLING_') || !foe.state.endsWith('_BACK') ||
          foe.animationTime<.58 || gap<100 || gap>170 || Math.abs(foe.y-self.y-240)>15 ||
          held.some(k=>!['LEFT','RIGHT'].includes(k))) return null;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const top=map.lines.find(l=>l.lineId===foe.lineId);
      const exit=surfaceBelow(map,foe.x+dir*360,foe.y+315,foe.z,25);
      const lip=dir>0?'end':'start',wall=dir>0?'start':'end';
      if (!normalFloor(deck) || !normalFloor(top) ||
          Math.abs(deck.end[1]-deck.start[1])>8 || Math.abs(top.end[1]-top.start[1])>8 ||
          Math.abs(deck[lip][0]-top[lip][0])>10 || (self.x-deck[wall][0])*dir<250 ||
          (deck[lip][0]-self.x)*dir<290 || (deck[lip][0]-self.x)*dir>480 ||
          !normalFloor(exit) || Math.abs(exit.start[1]-foe.y-240)>15) return null;
      run={dir,deck,top,map,start:frame,back:forwardKey(-dir),forward:forwardKey(dir)};
    }
    const {back,forward,top,deck,dir}=run,t=frame-run.start;
    if (run.map!==map || t>=36 || (foe.skillId!=null && foe.skillId!==weaponCrash) ||
        !foe.grounded || foe.lineId!==top.lineId || (self.grounded && self.lineId!==deck.lineId)) return reset();
    // If the roll ends without the expected swing, release control
    // before the second dive. Turn on actual separation after crossing.
    if (t>=15 && foe.skillId!==weaponCrash) return reset();
    if (run.turned) {
      if (self.grounded || (self.x-foe.x)*dir<0 || (self.x-foe.x)*dir>225) return reset();
      // Knockdown can survive a paid roll. At the cap, take the
      // heavier punish instead of investing in a short jab string.
      const spike=foe.knockdown?.max>0 && foe.knockdown.now>=foe.knockdown.max*.92;
      if (!run.cut && self.facing===-dir && !self.canNotAttackTime && self.vy>0 && foe.y-self.y<(spike?15:50)) {
        run.cut=true;
        return spike ? [back,'DOWN','X'] : [back,'Z'];
      }
      return [back];
    }
    if (t>=18 && self.vy>1500 && self.y>deck.start[1]+55 && (self.x-foe.x)*dir>=60) {
      run.turned=true;
      return [back];
    }
    // Two mirrored tap sequences. Reverse and press UP on the
    // sample immediately after DOWN to cancel landing recovery.
    if (t>=18) return [forward];
    const step=t%10, move=t<10 ? back : forward, reverse=t<10 ? forward : back;
    if (step===1 || step===7) return [];
    if (step===3) return [move,'UP'];
    if (step===5) return [move,'DOWN'];
    if (step===6) return [reverse,'UP'];
    return [move];
  }
  return {keys,reset};
}

function createLkRampRetreat() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,frame,held) {
    if (!map?.lines || foe.professionId!=='RF' || foe.skillId!=null || self.skillId!=null ||
        self.canNotJumpTime>0 || self.hitStop>0 || self.worldStop>0 || self.inputLock>0 ||
        self.buffControls?.inputBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        self.state.startsWith('RSI_DAMAGE_') || self.knockdown?.activated ||
        held.some(k=>!['LEFT','RIGHT','UP','DOWN'].includes(k))) return reset();
    if (!run) {
      const sign=self.facing,low=sign>0?'start':'end',high=sign>0?'end':'start';
      if (self.state!=='RSI_DASH' || self.vx*sign<650 || !foe.grounded || foe.state!=='RSI_WAIT' ||
          !(foe.awakening?.remaining>0) || foe.mp<self.mp+100 || foe.y-self.y<50 ||
          !lkNeedsMortalReserve(self,foe,sign,(foe.x-self.x)*sign)) return null;
      const ramp=map.lines.find(l=>l.lineId===self.lineId);
      const deck=normalFloor(ramp) && joinedFloor(map,ramp,-sign);
      if (!deck || !normalFloor(deck) || ramp[high][1]-ramp[low][1]<60 ||
          Math.abs(deck.start[1]-deck.end[1])>8 || Math.abs(deck.start[2]-deck.end[2])>25 ||
          (self.x-ramp[low][0])*sign>150 || deck.end[0]-deck.start[0]<900 ||
          surfaceBelow(map,ramp[low][0]-sign*650,self.y+340,self.z,30)!==deck) return null;
      run={sign,base:deck.lineId,slope:ramp.lineId,heel:ramp[low][0],edge:deck[low][0],start:frame,last:frame-1};
    }
    if (frame!==run.last+1 || frame-run.start>65) return reset();
    run.last=frame;
    const k=run.sign>0?'LEFT':'RIGHT';
    if (!self.grounded) return self.state==='RSI_DASH_JUMP' ? [k] : reset();
    if (self.lineId===run.base) {
      if ((self.x-run.edge)*run.sign>180) return [k];
      return reset();
    }
    if (self.lineId!==run.slope) return reset();
    if (self.state==='RSI_WALK' && self.facing===-run.sign) return [];
    if (self.state==='RSI_DASH' && self.vx*run.sign< -650 && (self.x-run.heel)*run.sign<=55) return [k,'UP'];
    return [k];
  }
  return {keys,reset};
}

// If Raven can still step through the stop, meet the approach with a
// command. Keep the paid catch available for takeoff or recovery.
function lkProbeStep(self,foe,held,previous,slotFor,map,skillAvailability) {
  if (held.length!==1 || held[0]!==SKILL_SLOT_KEYS[slotFor(self,'mortal')] ||
      foe.professionId!=='RF' || !foe.grounded || !self.grounded || !canPayForShadowStep(foe) ||
      foe.worldStop || foe.hitStop || foe.inputLock || foe.invincible || foe.superArmor ||
      foe.skillId!=null || self.skillId!=null || self.worldStop || self.hitStop || self.inputLock ||
      self.invincible || self.forceInvincible>0 || foe.buffControls?.inputBlock || foe.buffControls?.skillBlock || self.buffControls?.inputBlock ||
      self.buffControls?.dashBlock || !map?.lines || self.lineId==null || foe.lineId==null ||
      !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING','RSI_DASH_JUMP_LANDING'].includes(foe.state)) return null;
  const dir=self.facing,gap=(foe.x-self.x)*dir,forward=forwardKey(dir);
  if (gap<120 || gap>=720 || Math.abs(foe.z-self.z)>95 || Math.abs(foe.y-self.y)>90) return null;
  // Keep discounted stops and the long intercept if Raven is already
  // outrunning the chase. A low-health knight should not chase a
  // turned opponent into a corner without protection.
  if (skillAvailability(slotFor(self,'mortal'))?.mpCost<100 ||
      (foe.vx*dir>0 && self.vx*dir<foe.vx*dir) ||
      (self.hp<=self.hpMax*.35 && !self.superArmor && foe.facing===dir)) return null;
  // Across a rising joint, the dash can arrive after the freeze
  // window. Keep the uphill reserve check made by the opener.
  if (self.lineId!==foe.lineId && foe.y-self.y>=35) return null;
  // Keep the existing pursuit if a command would run off the deck.
  const footing=surfaceBelow(map,self.x+dir*Math.min(gap,150),self.y+100,self.z,45);
  if (!normalFloor(footing) || footing.lineId!==self.lineId) return null;
  const closing=(self.vx-foe.vx)*dir;
  if (self.state==='RSI_DASH') {
    if (gap-Math.max(0,closing)*.095<202 && Math.abs(foe.y-self.y)<80 && !previous.includes('Z')) return [forward,'Z'];
    return [forward];
  }
  if (gap<=170 && Math.abs(self.y-foe.y)<=25 && !previous.includes('Z')) return ['Z'];
  return previous.includes(forward) ? [] : [forward];
}

// A wall stops the dash. Brake only at an actual drop with a lower
// landing on the same depth plane.
function exposedChaseEdge(self,map,sign,x,limit) {
  const floor=map.lines.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || joinedFloor(map,floor,sign)) return false;
  const edge=sign>0?floor.end:floor.start;
  const room=(edge[0]-x)*sign;
  if (room<0 || room>=limit) return false;
  const lower=surfaceBelow(map,edge[0]+sign*90,edge[1]+20,edge[2],25);
  return normalFloor(lower) && edge[1]-Math.max(lower.start[1],lower.end[1])>=200;
}

// Releasing a held double tap clears the old dash direction. Keeping
// it pressed in Dash End would keep starting a dash in the old facing.
// Restrict the turn to a chase within a jump of the target's height.
function knightChaseInput(self,foe,map,held,previous) {
  if (!self.grounded || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
      self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
      self.buffControls?.dashBlock || self.manaBreak?.active || self.manaBreak?.pendingDown ||
      !map?.lines || self.lineId==null) return held;
  const sign=self.facing,key=held[0],gap=(foe.x-self.x)*sign,rise=foe.y-self.y;
  // At a close crossover an immediate jump Z can leave one free frame
  // after Raven lands. Turn on the floor and strike into the descent.
  const toward=Math.sign(foe.x-self.x);
  if (toward && held.length===2 && !foe.invincible && !(foe.forceInvincible>0) &&
      !foe.superArmor && !foe.hitStop && !foe.worldStop && Math.abs(self.z-foe.z)<25 &&
      foe.professionId==='RF' && foe.state==='RSI_JUMP_DOWN' && !foe.grounded &&
      self.superArmor && self.lineId===foe.lastTouchLineId && foe.vy< -480 &&
      Math.abs(foe.x-self.x)<=80 && rise>125 && rise<225 &&
      (foe.x-self.x)*foe.vx>=0 && ['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(self.state) &&
      held.includes('UP') && held.includes(forwardKey(toward)) &&
      exposedChaseEdge(self,map,-toward,self.x,130)) {
    return self.state==='RSI_WALK' && sign===toward && gap>=42 &&
      !(self.canNotAttackTime>0) && !previous.includes('Z') ?
      ['Z']:[forwardKey(toward)];
  }
  if (held.length!==1) return held;
  if (self.state==='RSI_DASH_END' && self.vx*sign>500 &&
      key===forwardKey(-sign) && previous.includes(key) &&
      self.doubleHeldDirections?.includes(key) && gap< -760 && rise>150 && rise<=330 &&
      (foe.grounded || foe.vy>=0))
    return [];
  if (self.state!=='RSI_DASH' || !self.superArmor || !foe.grounded ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.skillId!=null ||
      Math.abs(self.z-foe.z)>25) return held;

  // At a short ledge, cross the gap while the dash is still grounded.
  // Check the landing strip on the opponent's deck, including the runout.
  if (key===forwardKey(sign) && self.vx*sign>650 && gap>610 && rise>=160 && rise<260 &&
      !previous.includes('UP') && !self.buffControls?.jumpBlock && self.canNotJumpTime<=0 &&
      self.lineId!==foe.lineId) {
    const floor=map.lines.find(l=>l.lineId===self.lineId);
    const target=map.lines.find(l=>l.lineId===foe.lineId);
    if (normalFloor(floor) && normalFloor(target) && floor.end[0]-floor.start[0]<360 &&
        ((sign>0?floor.end:floor.start)[0]-self.x)*sign<75 &&
        [370,630,825].every(dx=>surfaceBelow(map,self.x+sign*dx,foe.y+80,self.z,25)===target))
      return [key,'UP'];
  }

  // Near the far lip Shadow Step can leave a running Z over thin air.
  // Brake early enough to turn when Raven leaves the deck.
  if (key==='Z' && self.lineId===foe.lineId && foe.professionId==='RF' &&
      foe.facing===sign && gap>=310 && gap<=420 && canPayForShadowStep(foe) &&
      foe.state!=='RSI_JUMP_LANDING' && !foe.state.startsWith('RSI_DAMAGE')) {
    if (exposedChaseEdge(self,map,sign,foe.x,145)) return [];
  }
  return held;
}

function canCutOffRavenDash(self,opponent,map,sign,gap) {
  if (!self.superArmor || !self.grounded || self.facing!==sign || self.lineId==null ||
      opponent.professionId!=='RF' || !opponent.grounded || opponent.lineId!==self.lineId ||
      opponent.state!=='RSI_DASH' || opponent.facing!==sign || opponent.vx*sign<750 ||
      opponent.superArmor || opponent.skillId!=null || gap<=400 || gap>520 ||
      Math.abs(opponent.y-self.y)>20 || Math.abs(opponent.z-self.z)>35) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
    Math.abs(floor.end[2]-floor.start[2])<=35 &&
    ((sign>0 ? floor.end[0] : floor.start[0])-opponent.x)*sign>=350;
}

// Recovery from a jab or landing can end just before the first Drill hit.
// A standing jump is too slow here. Sonic Blade can stop the armored entry
// and leave a grounded jab, provided a full Mana Break stays in reserve.
function lkCanContestDrill(self, raven, map, gap) {
  if (raven.professionId !== 'RF' || raven.skillId !== megaDrill ||
      !(raven.animationTime >= .09 && raven.animationTime <= .28) ||
      !self.grounded || !raven.grounded || self.lineId == null || self.lineId !== raven.lineId ||
      !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) ||
      self.skillId != null || self.superArmor || self.invincible || self.forceInvincible > 0 ||
      self.buffControls?.inputBlock || self.inputLock > 0 || self.hitStop > 0 || self.worldStop > 0 ||
      raven.invincible || raven.forceInvincible > 0 || raven.worldStop > 0 ||
      (self.x-raven.x)*raven.facing <= 0 || gap > 135 ||
      Math.abs(self.z-raven.z) > 30 || Math.abs(self.y-raven.y) > 20) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<=8 &&
    Math.abs(floor.end[2]-floor.start[2])<=25;
}

// The active Roll is much shorter than a stand-up roll. It can also cross
// a short lip if the landing and the end of the slide have solid support.
function hasDrillRollLanding(self,map,sign) {
  const floor = map.lines.find(line=>line.lineId===self.lineId);
  const edge = sign>0 ? floor.end[0] : floor.start[0];
  const room = (edge-self.x)*sign;
  if (room>=465) return true;
  if (room<150 || room>210 || bungeeBeyondEdge(map,floor,sign)) return false;
  const finish = self.x+465*sign;
  return map.lines.some(line=>normalFloor(line) && self.y-line.start[1]>=180 && self.y-line.start[1]<=255 &&
    Math.abs(line.end[1]-line.start[1])<=8 && Math.abs(line.start[2]-self.z)<=25 &&
    Math.abs(line.end[2]-self.z)<=25 && line.start[0]<=Math.min(edge,finish) && line.end[0]>=Math.max(edge,finish));
}

function lkCanStartDuringDrill(self,raven,gap) {
  // A confirmed Drill tick can leave LK just below the usual MP target.
  // When RF rushes forward again, cover the first jab after the last hit.
  return raven.professionId==='RF' && raven.skillId===megaDrill &&
    raven.awakening?.remaining>0 && raven.vx*raven.facing>0 &&
    raven.animationTime>=1.2 && raven.animationTime<=1.25+1e-7 &&
    self.state==='RSI_DAMAGE_BIG_BACK' && self.hp>=self.hpMax*.65 &&
    self.mp>=Math.max(self.manaBreak.minimumCharge,self.mpMax*.60-5) &&
    self.grounded && raven.grounded && self.lineId!=null && self.lineId===raven.lineId &&
    self.facing===raven.facing && (self.x-raven.x)*raven.facing>0 && gap<=100 &&
    Math.abs(self.y-raven.y)<=20 && Math.abs(self.z-raven.z)<=35 &&
    self.hitStop<=0 && self.worldStop<=0 && self.manaBreak.charge===0 &&
    !(self.manaBreak.holdIntent?.z>0);
}

function lkCanRetapRavenBreak(self, raven, map, gap) {
  const gauge = self.manaBreak;
  if (raven.professionId !== 'RF' || !/^RSI_DAMAGE_BIG_(FRONT|BACK)$/.test(self.state) ||
      gap > 165 || Math.abs(self.z-raven.z) > 35 || (self.x-raven.x)*raven.facing <= 0 ||
      self.worldStop > 0 || gauge.pendingDown || gauge.charge > 15 ||
      self.hp < self.hpMax*.65 || self.mp < gauge.minimumCharge+35) return false;
  // A hit can carry the defender across several short ramp segments.
  if (Math.abs(self.y-raven.y)>40 || !sharesGroundLane(self,raven,map,3)) return false;
  if (raven.skillId===weaponCrash) {
    // Reset before the core launches. Waiting for its impact misses the
    // first available ZZXX finish when Raven buffers a jab.
    return raven.core?.phase==='prepare' && Math.abs(raven.animationTime-.30)<.011 &&
      gauge.charge===0 && gauge.holdIntent?.z<.27;
  }
  if (raven.skillId!==megaDrill || self.hitStop>0) return false;
  // Allow for the remaining Drill hits to fund a 30 MP Weapon Crash or an
  // 80 MP screen stop. The stop freezes charge before the hit connects.
  const budget = raven.mp + 15;
  const awake = raven.awakening?.remaining > 0;
  // A hold started before the opener can already break the burst. Keep it.
  if (budget >= 30 && !(gauge.holdIntent?.z <= .15)) return false;
  // A newly formed core can hit earlier and stall the gauge for more frames.
  const idleCore = raven.core?.phase === 'idle' && raven.core.level >= 2;
  if (budget >= 80 && awake && !idleCore) return false;
  // Use one animation sample for the release. With no funded cancel, aim
  // for the first jab and leave a few extra frames for an awakened core.
  const releaseAt = budget >= 80 ? .35 : budget >= 30 ? (idleCore ? .5 : .45) : awake ? 1.125 : 1.2;
  return Math.abs(raven.animationTime-releaseAt) < .0125;
}

function lkCanBackOffEarlyRfWakeup(self, opponent, map, toward, gap) {
  if (opponent.professionId !== 'RF' || !opponent.grounded || opponent.skillId != null ||
      !/^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(opponent.state) ||
      !(opponent.animationTime < REACTION_REFERENCE.downInputAfterAnimationSeconds) ||
      !opponent.invincible && !(opponent.forceInvincible > 0) ||
      opponent.manaBreak?.active || opponent.manaBreak?.pendingDown ||
      self.lineId == null || self.lineId !== opponent.lineId || Math.abs(opponent.z - self.z) > 35) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!normalFloor(floor) || floor.end[0] <= floor.start[0] ||
      Math.abs(floor.end[1] - floor.start[1]) > 8 || Math.abs(floor.end[2] - floor.start[2]) > 25) return false;
  // At this speed LK can start opening a gap before the defender can queue a rise.
  const available = REACTION_REFERENCE.downInputAfterAnimationSeconds - opponent.animationTime - 5/60;
  if (gap + Math.max(0,available)*700 < 375) return false;
  // Leave enough level deck to back out of X Crash range with room to turn.
  const outwardEdge = toward > 0 ? floor.start[0] : floor.end[0];
  return gap + (self.x - outwardEdge) * toward >= 1050 + 125;
}

function lkDashPushKeepsStanding(self, opponent, map, events, gap) {
  if (!self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      gap < 95 || gap > 255 || Math.abs(opponent.z - self.z) > 35 ||
      opponent.knockdown?.activated || opponent.manaBreak?.pendingDown) return false;
  const contact = events.find(event => event.type === 'knockdownCommitted' && event.actorId === opponent.id);
  const remaining = opponent.knockdown?.max - contact?.now;
  // Dash ZZ and its third Z add 24.38 knockdown. Four push hits add 10.2,
  // leaving room for a standing jab when the ordinary dash string fills the gauge.
  if (!(remaining > 20 && remaining <= 24)) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  const enabled = floor?.nativeFields?.ENABLE ?? floor?.ENABLE;
  if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) ||
      [false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
      Math.abs(floor.end[1] - floor.start[1]) > 5 || Math.abs(floor.end[2] - floor.start[2]) > 35) return false;
  const edge = self.facing > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  return (edge - opponent.x) * self.facing >= 550;
}

// A buffered standing follow-up replaces LK's current slide with another
// forward impulse. Reserve room for both before the next Z can latch.
function lkWouldStepIntoPit(self,map,combatProfile) {
  if (!self.grounded || self.lineId==null ||
      (self.state!=='RSI_COMBO_Z' && self.state!=='RSI_COMBO_ZZ')) return false;
  const sign=self.facing, floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>5 ||
      Math.abs(floor.end[2]-floor.start[2])>20 || joinedFloor(map,floor,sign)) return false;
  const room=((sign>0 ? floor.end : floor.start)[0]-self.x)*sign;
  const profile=combatProfile?.(self), decel=profile?.physics?.RELOAD_ACCEL;
  const speed=profile?.states?.[self.state+'Z']?.raw?.SPEED_X;
  if (!(decel>0 && speed>0)) return false;
  function slide(v) {
    const frames=Math.floor(v/decel*60);
    return frames*(v-decel*(frames+1)/120)/60;
  }
  // One tick of travel covers the remaining motion of the opening jab.
  const drift=self.state==='RSI_COMBO_Z' ? speed/60 : slide(Math.max(0,self.vx*sign));
  return room>=0 && room<=drift+slide(speed) &&
    bungeeBeyondEdge(map,floor,sign);
}

// After dash ZZZ crosses through the defender, the turned jab can take the
// late, direct ZZ branch. Hold the last legal press in reserve while waiting.
function lkCanWaitForSecondZ(self,foe,map,combatProfile,charging) {
  // On a rear stagger, vary ZZ only when three extra charge ticks
  // can deny the next break. Use the actual rear hurt clip below.
  const min=foe.manaBreak?.minimumCharge;
  const rear=charging && foe.state==='RSI_DAMAGE_SMALL_BACK' && foe.facing===self.facing &&
    foe.mp>=2*min && foe.mp<=2.25*min;
  if (self.state!=='RSI_COMBO_Z' || (self.sourceCommandFlags&1) || self.hitStop>0 ||
      !self.grounded || !foe.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      (!rear && (foe.state!=='RSI_DAMAGE_SMALL_FRONT' || foe.facing===self.facing)) || Math.abs(foe.vx)>100 ||
      foe.skillId!=null || foe.invincible || foe.forceInvincible>0 || foe.superArmor ||
      foe.worldStop>0 || foe.animationStopped || Math.abs(self.z-foe.z)>25 || Math.abs(self.y-foe.y)>12) return false;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<60 || gap>145) return false;
  // If the break succeeds, leave retreat space on either side of the roll.
  const floor=map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25 ||
      Math.min(self.x,foe.x)<floor.start[0]+300 || Math.max(self.x,foe.x)>floor.end[0]-300) return false;
  const states=combatProfile?.(self)?.states, hurt=combatProfile?.(foe)?.states?.[foe.state];
  const first=states?.RSI_COMBO_Z, second=states?.RSI_COMBO_ZZ;
  if (!first || !second || !hurt) return false;
  // LK Z1 checks .27 and .40 in the command callback. The event clock
  // advances before the input check. Reserve three updates below the cutoff
  // and never assume hitstop will extend stun.
  const speed=actionAnimationSpeed(self,first);
  const start=second.raw.ATTACK_TIME0?.['1'];
  const duration=hurt.clip?.durationSeconds;
  if (!(speed>0 && start>0 && duration>0 && self.animationTime+4*speed/60<=.40)) return false;
  const wait=(.40-self.animationTime)/speed;
  const follow=start/actionAnimationSpeed(self,second,'RSI_COMBO_ZZ');
  const remaining=(duration-Math.max(.03,duration/10)-foe.animationTime)/actionAnimationSpeed(foe,hurt);
  return remaining>wait+follow+5/60;
}

// GM's Z has an early ZZ buffer. Skip it and walk cancel into
// a new Z when a late Mana Break can leave the knight
// short of a second one. Budget the full link without relying on hit stop.
function gmCanRestartJab(self,foe,map,combatProfile,committed) {
  const meter=foe.manaBreak;
  if (self.state!=='RSI_COMBO_Z' || !self.grounded || self.lineId==null ||
      foe.professionId!=='LK' || foe.wayOfSword?.state===-2 ||
      !/^RSI_DAMAGE_SMALL_(FRONT|BACK)$/.test(foe.state) || foe.superArmor || foe.invincible ||
      foe.forceInvincible>0 || foe.skillId!=null || foe.worldStop>0 || self.worldStop>0 ||
      self.hitStop>0 || self.canNotAttackTime>0 || self.buffControls?.inputBlock ||
      !meter || meter.active || meter.pendingDown || meter.noDetonation || foe.buffControls?.manaBreakBlock ||
      !(foe.knockdown?.now<foe.knockdown?.max*.65)) return false;
  // Once ZZ is gone, even a released gauge needs a prompt walk cancel.
  if (!committed && !(self.animationTime<.27 && meter.charge>=meter.minimumCharge*.75 &&
      foe.mp>=meter.minimumCharge*1.9 && foe.mp<=meter.minimumCharge*2.25)) return false;
  const gap=(foe.x-self.x)*self.facing;
  if (gap<40 || gap>130 || Math.abs(foe.vx)>90 || Math.abs(self.z-foe.z)>60 ||
      Math.abs(self.y-foe.y)>155) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8) return false;
  const front=self.facing>0 ? floor.end : floor.start;
  const wall=self.facing>0 ? map.bounds?.max : map.bounds?.min;
  const pinned=foe.grounded && Math.abs(front[0]-wall?.[0])<2 &&
    Math.abs(front[0]-foe.x)<2 && Math.abs(foe.vx)<1 && gap<=75;
  if (!pinned && (Math.min(self.x,foe.x)-floor.start[0]<55 || floor.end[0]-Math.max(self.x,foe.x)<55)) return false;
  if (foe.grounded ? (foe.lineId!==self.lineId || Math.abs(foe.y-self.y)>8) :
      (foe.vy> -900 || foe.y<self.y || surfaceBelow(map,foe.x,foe.y,foe.z,25)?.lineId!==self.lineId)) return false;
  const jab=combatProfile?.(self)?.states?.RSI_COMBO_Z,hurt=combatProfile?.(foe)?.states?.[foe.state];
  if (!jab || !hurt) return false;
  const speed=actionAnimationSpeed(self,jab),length=hurt.clip?.durationSeconds;
  const recovery=jab.raw.WALK_CANCEL_AFTER,windup=jab.raw.ATTACK_TIME0?.['1'];
  const rate=actionAnimationSpeed(foe,hurt);
  if (!(rate>0)) return false;
  const time=(length-Math.max(.03,length/10)-foe.animationTime)/rate;
  return speed>0 && recovery>0 && windup>0 &&
    time>(Math.max(0,recovery-self.animationTime)+windup)/speed+6/60;
}

function lkDashZRange(opponent, direction) {
  const speed = opponent.vx * direction;
  if (speed < -90) {
    if (opponent.state !== 'RSI_DASH') return 515;
    // Meet an opposing sword dash before both jabs reach the same tick.
    if (opponent.facing === -direction) {
      if (opponent.professionId === 'GM') return 670;
      // Two matching dashes close by roughly twice the observed speed each sample.
      if (opponent.professionId === 'LK') return 640 + Math.min(28, -speed / 30);
    }
    return 580;
  }
  return speed > 100 ? 400 : 465;
}

function lkCanCatchDashLanding(self, opponent, map, sign, gap, height) {
  if (self.state !== 'RSI_DASH' || !self.grounded || self.facing !== sign ||
      opponent.professionId !== 'LK' || opponent.grounded || opponent.state !== 'RSI_DASH_JUMP' ||
      self.lineId == null || opponent.lastTouchLineId !== self.lineId ||
      opponent.facing !== -sign || opponent.vx * sign >= -160 || opponent.vy >= -900 ||
      height <= 48 || height > 175 || gap < 195 || gap > 385 ||
      Math.abs(opponent.z - self.z) >= 40) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  const enabled = floor?.nativeFields?.ENABLE ?? floor?.ENABLE;
  if (![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) ||
      [false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
      Math.abs(floor.end[1] - floor.start[1]) > 8) return false;
  // Use the native remembered support and the visible fall to meet the landing,
  // with enough floor left for Dash Z to reach its first active frame.
  const low = Math.min(floor.start[0],floor.end[0]), high = Math.max(floor.start[0],floor.end[0]);
  const landing = opponent.x + opponent.vx * height / -opponent.vy;
  const edge = sign > 0 ? high : low;
  return landing >= low + 40 && landing <= high - 40 && (edge - self.x) * sign >= 230;
}

function sharedDashClashFloor(self, opponent, map, sign, opponentState = 'RSI_DASH_JUMP') {
  if (self.state !== 'RSI_DASH_JUMP' || opponent.state !== opponentState ||
      self.facing !== sign || opponent.facing !== -sign || self.grounded || opponent.grounded ||
      self.lastTouchLineId == null || self.lastTouchLineId !== opponent.lastTouchLineId) return null;
  const floor = map?.lines?.find(line => line.lineId === self.lastTouchLineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
      Math.abs(floor.end[2]-floor.start[2]) <= 25 ? floor : null;
}

function staysOnDashClashFloor(actor, map, floor, travelTime, room) {
  const [startX,ground,depth] = floor.start;
  const endX = floor.end[0], landing = actor.x + actor.vx*travelTime;
  const low = Math.min(actor.x,landing), high = Math.max(actor.x,landing);
  if (Math.abs(actor.z-depth) > 25 || low < Math.min(startX,endX)+room ||
      high > Math.max(startX,endX)-room) return false;
  // An intervening platform can change which floor accepts the landing.
  return !map.lines.some(line => line !== floor && normalFloor(line) &&
    Math.min(line.start[1],line.end[1]) < actor.y && Math.max(line.start[1],line.end[1]) > ground+8 &&
    actor.z >= Math.min(line.start[2],line.end[2])-25 && actor.z <= Math.max(line.start[2],line.end[2])+25 &&
    Math.max(line.start[0],line.end[0]) >= low && Math.min(line.start[0],line.end[0]) <= high);
}

function gmCanDiveBelowMatchedJump(self,opponent,map,sign,gap) {
  if (self.downForce || opponent.downForce || self.vy < 75 || self.vy > 240 ||
      opponent.vy < 75 || opponent.vy > 240 || Math.abs(self.y-opponent.y) > 25 ||
      self.vx*sign < 1100 || opponent.vx*sign > -1100 || Math.abs(self.z-opponent.z) > 25 ||
      opponent.hitStop > 0 || opponent.worldStop > 0 || opponent.inputLock > 0) return false;
  const floor = sharedDashClashFloor(self,opponent,map,sign);
  if (!floor) return false;
  const timeToMeet = gap/((self.vx-opponent.vx)*sign);
  return timeToMeet >= .18 && timeToMeet <= .22 &&
    [self,opponent].every(actor=>actor.y-floor.start[1] >= 285 && actor.y-floor.start[1] <= 365 &&
      staysOnDashClashFloor(actor,map,floor,.22,100));
}

// A fresh direction on dash-jump landing can start another dash instead
// of jumping. On a short lip below an idle opponent, take off first;
// the ordinary approach can steer again on the next frame.
function needsVerticalTakeoff(self,opponent,map,held,previous) {
  if (self.state!=='RSI_DASH_JUMP_LANDING' || !self.grounded || !opponent.grounded ||
      opponent.state!=='RSI_WAIT' || opponent.superArmor || opponent.invincible ||
      !(opponent.stateTime>=1.5) || Math.abs(opponent.vx)>1 ||
      self.canNotJumpTime>0 || self.worldStop>0 || self.hitStop>0 || self.inputLock>0 ||
      self.buffControls?.jumpBlock || previous.includes('UP') || !map?.lines) return false;
  const dir=Math.sign(opponent.x-self.x),rise=opponent.y-self.y;
  if (!dir || rise<100 || rise>300 || Math.abs(opponent.z-self.z)>40 ||
      held.length!==2 || !held.includes('UP') || !held.includes(forwardKey(dir))) return false;
  const lower=map.lines.find(line=>line.lineId===self.lineId);
  const upper=map.lines.find(line=>line.lineId===opponent.lineId);
  if (!lower || !upper || lower===upper || !normalFloor(lower) || !normalFloor(upper)) return false;
  const lip=Math.max(dir*lower.start[0],dir*lower.end[0]);
  const entry=Math.min(dir*upper.start[0],dir*upper.end[0]);
  return lip-dir*self.x<=100 && entry<=lip && entry>=dir*self.x-50;
}

function lkCanRearmOverheadShelf(self,opponent,map,held) {
  const direction = self.facing;
  if (!self.grounded || !opponent.grounded || self.state !== 'RSI_DASH' ||
      self.lineId == null || opponent.lineId == null || self.lineId === opponent.lineId ||
      self.canNotJumpTime > 0 || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      self.buffControls?.inputBlock || self.vx*direction < 400 || Math.abs(self.z-opponent.z) > 25 ||
      held.length !== 2 || !held.includes('UP') || !held.includes(forwardKey(direction))) return false;
  const rise = opponent.y-self.y, gap = (opponent.x-self.x)*direction;
  if (rise < 260 || rise > 320 || gap < 40 || gap > 210) return false;
  const lower = map?.lines?.find(line=>line.lineId===self.lineId);
  const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!normalFloor(lower) || !normalFloor(upper) ||
      ![lower,upper].every(line=>line.end[0] > line.start[0] &&
        Math.abs(line.end[1]-line.start[1]) <= 8 && Math.abs(line.end[2]-line.start[2]) <= 25)) return false;
  const edge = direction < 0 ? lower.start[0] : lower.end[0];
  const link = direction < 0 ? lower.beforeLine : lower.nextLine;
  const space = (edge-self.x)*direction;
  // A neutral dash jump must stay over the upper surface through touchdown.
  const landingX = self.x+direction*85;
  return link === -1 && space >= 0 && space <= 20 && self.x > upper.start[0]+40 &&
    self.x < upper.end[0]-40 && landingX > upper.start[0]+40 && landingX < upper.end[0]-40;
}

function lkCanCatchGmAtLanding(self, opponent, map, direction, gap, height) {
  if (self.state !== 'RSI_DASH' || !self.grounded || self.facing !== direction || self.lineId == null ||
      opponent.professionId !== 'GM' || opponent.grounded || opponent.state !== 'RSI_DASH_JUMP' ||
      self.lineId !== opponent.lastTouchLineId || opponent.facing !== -direction ||
      self.vx * direction < 1100 || opponent.vx * direction > -1180 || opponent.vy > -1500 ||
      gap < 440 || gap > 525 || height < 45 || height > 118 || Math.abs(self.z-opponent.z) > 25) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1]) > 8 ||
      Math.abs(floor.start[2]-floor.end[2]) > 25) return false;
  const landingTime = height / -opponent.vy;
  return landingTime <= 4/60 && [self,opponent].every(actor=>staysOnDashClashFloor(actor,map,floor,9/60,90));
}

function lkRampIntercept(self, opponent, map, sign, gap) {
  const takingOff = !opponent.grounded && opponent.state === 'RSI_DASH_JUMP' &&
    opponent.animationTime <= 1/60 && opponent.vy >= 2250;
  if (opponent.professionId !== 'GM' || !self.grounded || self.state !== 'RSI_DASH' ||
      !(opponent.grounded && opponent.state === 'RSI_DASH' || takingOff && gap <= 580) ||
      self.facing !== sign || opponent.facing !== -sign ||
      self.vx*sign < 650 || opponent.vx*sign > -650 ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      gap < 440 || gap > 940 || Math.abs(self.y-opponent.y) > 55 || Math.abs(self.z-opponent.z) > 35) return null;
  const own = map?.lines?.find(line => line.lineId === self.lineId);
  const other = map?.lines?.find(line => line.lineId === (opponent.lineId ?? opponent.lastTouchLineId));
  if (!normalFloor(own) || !normalFloor(other)) return null;
  const deck = joinedFloor(map,own,sign);
  if (!deck || joinedFloor(map,other,-sign) !== deck ||
      Math.abs(deck.end[1]-deck.start[1]) > 8 || Math.abs(deck.end[2]-deck.start[2]) > 25 ||
      Math.abs(deck.end[0]-deck.start[0]) < 440) return null;
  const climb = (ramp,direction) => {
    const rise = (ramp.end[1]-ramp.start[1])*direction;
    return rise >= 45 && rise <= .35*Math.abs(ramp.end[0]-ramp.start[0]) &&
      Math.abs(ramp.end[2]-ramp.start[2]) <= 25;
  };
  if (!climb(own,sign) || !climb(other,-sign)) return null;
  // Run up the joined ramp instead of taking a second high jump over the deck.
  // Start Dash Z before GM gets underneath or while her takeoff is still low.
  const forward = forwardKey(sign);
  return gap <= 580 ? [forward,'Z'] : [forward];
}

function lkCanJumpAgainstRavenDescent(self, opponent, map, sign, gap) {
  if (self.state !== 'RSI_DASH' || !self.grounded || self.facing !== sign ||
      self.lineId == null || self.lineId !== opponent.lastTouchLineId ||
      opponent.state !== 'RSI_DASH_JUMP' || opponent.grounded || opponent.facing !== -sign ||
      self.canNotJumpTime > 0 || self.vx*sign < 735 || opponent.vx*sign > -1180 ||
      opponent.vy > -1250 || opponent.y-self.y < 115 || opponent.y-self.y > 160 ||
      gap < 390 || gap > 450 || Math.abs(self.z-opponent.z) > 25) return false;
  const floor = map?.lines?.find(line=>line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1]) > 8 ||
      Math.abs(floor.start[2]-floor.end[2]) > 25) return false;
  // Rise into slash range before the descending fighter can hit a grounded dash.
  const timeToMeet = gap / ((self.vx-opponent.vx)*sign);
  return timeToMeet >= .19 && timeToMeet <= .222 &&
    [self,opponent].every(actor=>staysOnDashClashFloor(actor,map,floor,.3,105));
}

function lkCanInterceptRavenDashJump(self, opponent, map, sign, gap) {
  if (opponent.state !== 'RSI_DASH_JUMP' || opponent.grounded || opponent.downForce ||
      opponent.facing !== -sign || self.facing !== sign || self.downForce ||
      self.mp >= 25 || opponent.mp >= 30 || opponent.awakening.orbs || opponent.awakening.remaining ||
      opponent.vx*sign > -1180 || Math.abs(self.z-opponent.z) > 25) return false;
  const timeToMeet = gap / ((self.vx-opponent.vx)*sign);
  const height = opponent.y-self.y;
  if (self.state === 'RSI_DASH' && self.grounded && self.lineId != null &&
      self.lineId === opponent.lastTouchLineId && self.vx*sign >= 735 &&
      opponent.vy <= -970 && height >= 135 && height <= 205 &&
      timeToMeet >= .222 && timeToMeet <= .25) {
    const floor = map?.lines?.find(line=>line.lineId === self.lineId);
    // Start the ground slash while Raven is falling into it. Rebounding
    // here gives his air slash the first contact.
    return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
      Math.abs(floor.end[2]-floor.start[2]) <= 25 &&
      [self,opponent].every(actor=>staysOnDashClashFloor(actor,map,floor,.175,90));
  }
  if (self.vx*sign < 1180 || self.vy < 750 || opponent.vy < 750 ||
      Math.abs(self.vy-opponent.vy) > 375 || Math.abs(height) > 34 ||
      timeToMeet < .129 || timeToMeet > .14) return false;
  const floor = sharedDashClashFloor(self,opponent,map,sign);
  // On a shared deck, use the forward dash slash before both rising
  // trajectories enter the normal close-range attack window.
  return !!floor && [self,opponent].every(actor=>
    actor.y-floor.start[1] >= 195 && staysOnDashClashFloor(actor,map,floor,.14,55));
}

function lkCanCatchRavenOnRamp(self, opponent, map, sign, gap) {
  if (!self.grounded || !opponent.grounded || self.state !== 'RSI_DASH' || opponent.state !== 'RSI_WALK' ||
      self.facing !== sign || opponent.facing !== sign || self.vx*sign < 735 || opponent.vx*sign < 470 ||
      self.lineId == null || opponent.lineId == null || self.lineId === opponent.lineId ||
      opponent.mp >= 20 || self.mp >= 25 || opponent.awakening.orbs || opponent.awakening.remaining ||
      gap < 155 || gap > 185 || Math.abs(self.z-opponent.z) > 25) return false;
  const deck = map?.lines?.find(line=>line.lineId === self.lineId);
  const ramp = normalFloor(deck) ? joinedFloor(map,deck,sign) : null;
  if (!ramp || ramp.lineId !== opponent.lineId || Math.abs(deck.end[1]-deck.start[1]) > 8 ||
      Math.abs(ramp.end[2]-ramp.start[2]) > 25) return false;
  const fall = (ramp.start[1]-ramp.end[1])*sign, height = self.y-opponent.y;
  const seam = sign > 0 ? deck.end[0] : deck.start[0];
  // Reach a retreating Raven before he can turn and jab at the join.
  // Starting at the join can leave the slash above his position on the ramp.
  return fall >= 45 && fall <= .35*Math.abs(ramp.end[0]-ramp.start[0]) &&
    height >= 12 && height <= 36 && (seam-self.x)*sign >= 75;
}

function lkCanFeintBelowRavenRebound(self, opponent, map, sign, gap) {
  if (!self.grounded || !['RSI_DASH_JUMP_LANDING','RSI_DASH'].includes(self.state) ||
      opponent.grounded || opponent.state !== 'RSI_DASH_JUMP' || opponent.downForce ||
      self.facing !== sign || opponent.facing !== -sign ||
      self.lineId == null || self.lineId !== opponent.lastTouchLineId ||
      self.animationTime > .015 || opponent.animationTime > .015 ||
      self.vx*sign < 490 || opponent.vx*sign > -735 || opponent.vy < 2250 ||
      gap < 490 || gap > 560 || Math.abs(self.z-opponent.z) > 25) return false;
  const floor = map?.lines?.find(line=>line.lineId === self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
    Math.abs(floor.end[2]-floor.start[2]) <= 25 &&
    [self,opponent].every(actor=>staysOnDashClashFloor(actor,map,floor,.15,135));
}

function lkCanReboundBeforeDashClash(self, opponent, map, sign, gap) {
  if (opponent.professionId !== 'LK' || self.canNotJumpTime > 0 || self.downForce ||
      self.vy >= 0 || self.vy < -430 || opponent.vy >= 0 || Math.abs(opponent.vy-self.vy) > 265 ||
      self.vx*sign < 700 || opponent.vx*sign > -700 || Math.abs(opponent.y-self.y) > 32) return false;
  const floor = sharedDashClashFloor(self,opponent,map,sign);
  if (!floor) return false;
  const height = self.y-floor.start[1];
  const timeToMeet = gap / ((self.vx-opponent.vx)*sign);
  // Close enough to clash shortly after a natural landing. A fresh rebound
  // changes the timing while both fighters can still see the same approach.
  return height >= 280 && height <= 380 && timeToMeet >= .36 && timeToMeet <= .51 &&
    [self,opponent].every(actor => staysOnDashClashFloor(actor,map,floor,.3,120));
}

function lkCanDiveBelowDashClash(self, opponent, map, sign, gap) {
  if (opponent.professionId !== 'LK' || self.superArmor || self.downForce || opponent.downForce ||
      self.vy < 1540 || opponent.vy < 1540 || Math.abs(self.vy-opponent.vy) > 235 ||
      self.vx*sign < 970 || opponent.vx*sign > -970 ||
      Math.abs(self.y-opponent.y) > 35 || Math.abs(self.z-opponent.z) > 30 ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening.orbs > 0 || opponent.awakening.remaining > 0 ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return false;
  const floor = sharedDashClashFloor(self,opponent,map,sign);
  if (!floor) return false;
  const height = self.y - floor.start[1];
  const timeToMeet = gap / ((self.vx-opponent.vx)*sign);
  // Bring the second jump back to the floor before two matched swings arrive.
  // Preserve a clear lane for the turn and the opponent's landing.
  return height >= 115 && height <= 185 && timeToMeet >= .20 && timeToMeet <= .25 &&
    [self,opponent].every(actor => staysOnDashClashFloor(actor,map,floor,.25,125));
}

// The first turning sample still has walking speed. Once both dash jumps
// face in, meet the descent now. Waiting for the opponent to land loses
// the overlap at the end of the rising slash.
function lkMeetGmDescent(self,foe,map,sign,gap) {
  if (foe.professionId!=='GM' || self.mp>=20 || foe.mp>=20 ||
      foe.awakening?.orbs || foe.awakening?.remaining || gap<40 || gap>100 ||
      self.vx*sign<950 || foe.vx*sign>-950 || self.vy<750 || foe.vy>-1000 ||
      foe.y<self.y || foe.y-self.y>50 || self.downForce || foe.downForce) return false;
  const floor=sharedDashClashFloor(self,foe,map,sign);
  if (!floor) return false;
  const height=foe.y-floor.start[1];
  return height>=120 && height<=205 && height/-foe.vy<=.13 &&
    [self,foe].every(actor=>staysOnDashClashFloor(actor,map,floor,.08,50));
}

// Leave the stick neutral on a confirmed air slash when the standing
// jab can catch the descent. Continuing the air string can leave LK in
// landing recovery while the defender is already free to cast.
function lkLandBeforeAirDrop(self,foe,map,events) {
  if (self.state!=='RSI_DASH_JUMP_COMBO_Z' ||
      self.grounded || foe.grounded || foe.state!=='RSI_DAMAGE_AIR_SMALL' ||
      foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.knockdown?.activated ||
      foe.manaBreak?.active || foe.manaBreak?.pendingDown ||
      self.lastTouchLineId==null || self.lastTouchLineId!==foe.lastTouchLineId) return false;
  const sign=self.facing,gap=(foe.x-self.x)*sign;
  if (self.vx*sign<500 || foe.vx*sign<800 || self.vy<0 || self.vy>450 ||
      foe.vy<750 || foe.vy>1000 || Math.abs(self.z-foe.z)>25) return false;
  if (!events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===foe.id &&
      e.origin?.kind==='character' && e.origin.state===self.state && e.amount>0 && !e.guarded && !e.countered)) return false;
  const floor=map?.lines?.find(l=>l.lineId===self.lastTouchLineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1])>8) return false;
  const height=self.y-floor.start[1];
  if (foe.professionId==='RF') {
    // The first slash carries LK about 120 units to touchdown. Raven
    // slides about 205, sometimes onto the first part of a joined slope.
    if (height<295 || height>360 || gap<85 || gap>120 ||
        self.y-foe.y<15 || self.y-foe.y>50 || self.vy<250 || self.vy>350 ||
        surfaceBelow(map,self.x+120*sign,self.y,self.z,30)!==floor) return false;
    const landing=foe.x+205*sign;
    const support=surfaceBelow(map,landing,foe.y+120,foe.z,30);
    if (support===floor) return true;
    const lip=sign>0?floor.end:floor.start;
    return normalFloor(support) && support===joinedFloor(map,floor,sign) &&
      Math.abs(landing-lip[0])<=65 && Math.abs(support.end[1]-support.start[1])<=.4*Math.abs(support.end[0]-support.start[0]);
  }
  return gap>=55 && gap<=90 && foe.y-self.y>=60 && foe.y-self.y<=110 &&
    height>=100 && height<=185 &&
    staysOnDashClashFloor(self,map,floor,.25,30) &&
    staysOnDashClashFloor({...foe,y:foe.y+100},map,floor,.25,30);
}

function lkCanCutBeforeMatchedDashJump(self, opponent, map, sign, gap) {
  const floor = sharedDashClashFloor(self, opponent, map, sign);
  if (!floor || Math.abs(self.vy - opponent.vy) > 150 ||
      Math.abs(self.y - opponent.y) > 30 || Math.abs(self.z - opponent.z) > 30 ||
      self.vx*sign < 950 || opponent.vx*sign > -950) return false;
  const timeToMeet = gap / ((self.vx - opponent.vx)*sign);
  const steepFall = self.vy <= -700 && opponent.vy <= -700;
  // A full-speed mirror can reach slash range before either jump falls far.
  // Start the free slash as they crest while both fighters are low on MP.
  const cresting = self.vy < 0 && opponent.vy < 0 && self.mp < 25 && opponent.mp < 25 &&
    self.y - floor.start[1] >= 285 && opponent.y - floor.start[1] >= 285 &&
    !opponent.awakening?.orbs && !opponent.awakening?.remaining;
  if (opponent.professionId === 'RF') {
    // Meet Raven's descent from level or above while both trajectories still
    // clear the shared floor throughout the slash approach.
    const approach = .12;
    if (!cresting || self.y < opponent.y || self.downForce || opponent.downForce ||
        [self,opponent].some(actor=>actor.y - floor.start[1] + actor.vy*approach - 4400*approach**2 < 65)) return false;
  }
  if (!steepFall && !cresting) return false;
  return gap > 235 && gap <= 380 && timeToMeet <= .132 + 1/60 &&
    [self,opponent].every(actor => actor.y - floor.start[1] >= 105 &&
        staysOnDashClashFloor(actor,map,floor,.12,65));
}

function lkCanCutOverGroundedDashZ(self, opponent, map, sign, gap) {
  if (self.state !== 'RSI_DASH_JUMP' || self.grounded || self.downForce ||
      self.facing !== sign || self.superArmor || self.invincible || self.forceInvincible > 0 ||
      self.canNotAttackTime > 0 || opponent.professionId !== 'LK' || !opponent.grounded ||
      opponent.state !== lkDashZ || opponent.skillId != null || opponent.animationTime > .012 ||
      opponent.facing !== -sign || opponent.lineId == null || self.lastTouchLineId !== opponent.lineId ||
      self.vx*sign < 1050 || opponent.vx*sign > -670 || self.vy > -1450 || self.vy < -1780 ||
      gap < 285 || gap > 355 || Math.abs(self.z-opponent.z) > 25) return false;
  const floor = map?.lines.find(line => line.lineId === opponent.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1]) > 8 ||
      Math.abs(floor.start[2]-floor.end[2]) > 25) return false;
  const height = self.y-floor.start[1];
  // The opposing ground jab starts before LK can land. Start the air slash
  // while the native dash-jump command is still available on this floor.
  return height >= 70 && height <= 115 &&
    [self, opponent].every(actor => staysOnDashClashFloor(actor,map,floor,4/60,60));
}

function lkCanBufferZBeforeRavenRebound(self, opponent, map, sign, gap) {
  if (opponent.professionId !== 'RF' || self.mp >= 20 || opponent.mp >= 30 ||
      self.canNotAttackTime > 0 || self.superArmor || opponent.superArmor ||
      opponent.invincible || opponent.forceInvincible > 0 || self.downForce || opponent.downForce ||
      self.vy > -1880 || opponent.vy > -1880 || self.vx*sign < 1120 || opponent.vx*sign > -1120 ||
      gap < 555 || gap > 625 || self.y-opponent.y < 9 || self.y-opponent.y > 26) return false;
  const floor = sharedDashClashFloor(self,opponent,map,sign);
  if (!floor) return false;
  const height = self.y-floor.start[1];
  // Give the landing a fresh Z edge while Raven is still below LK. Starting
  // after touchdown can leave the dash slash swinging under the next rebound.
  return height >= 38 && height <= 67 &&
    [self,opponent].every(actor=>staysOnDashClashFloor(actor,map,floor,.15,120));
}

function lkCanDropBelowGmAirSlash(self, opponent, map, sign, gap) {
  const floor = sharedDashClashFloor(self,opponent,map,sign,'RSI_DASH_JUMP_COMBO_Z');
  if (!floor || self.superArmor || opponent.superArmor || self.downForce || self.buffControls?.inputBlock ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      opponent.animationTime > .035 || gap < 285 || gap > 370 ||
      opponent.y-self.y < -18 || opponent.y-self.y > 70 ||
      self.vy < 850 || self.vy > 1650 || self.vx*sign < 900 || opponent.vx*sign > -500) return false;
  const height = self.y-floor.start[1];
  return height >= 180 && height <= 265 &&
    [self,opponent].every(actor => staysOnDashClashFloor(actor,map,floor,.14,28));
}

function lkCanBrakeAgainstGm(self, opponent, map) {
  const sign = self.facing, gap = (opponent.x-self.x)*sign;
  if (gap <= 0 || self.vy > -1530 || self.vy < -1850 || opponent.vy > -1450 ||
      self.vx*sign < 900 || opponent.vx*sign > -900 ||
      Math.abs(opponent.y-self.y) > 30 || Math.abs(opponent.z-self.z) > 30 ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening.orbs > 0 ||
      opponent.awakening.remaining > 0 || opponent.superArmor || opponent.invincible ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return false;
  const floor = sharedDashClashFloor(self,opponent,map,sign);
  if (!floor) return false;
  const height = self.y - (floor.start[1]+floor.end[1])/2;
  if (height < 130 || height > 195) return false;
  const fallTime = height / -self.vy;
  const projectedGap = gap - (self.vx-opponent.vx)*sign*fallTime;
  return projectedGap >= 370 && projectedGap <= 525 &&
    [self,opponent].every(actor => staysOnDashClashFloor(actor,map,floor,fallTime,150));
}

function lkCanRollThroughGmAirJab(self, opponent, map) {
  const direction = self.facing;
  const gap = (opponent.x-self.x)*direction;
  const height = opponent.y-self.y;
  if (!self.grounded || !['RSI_DASH','RSI_WALK'].includes(self.state) || self.animationTime > 1/60 ||
      self.mp >= self.manaBreak.minimumCharge || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      self.superArmor || self.invincible || self.vx*direction < 500 ||
      opponent.grounded || opponent.state !== 'RSI_DASH_JUMP_COMBO_Z' || opponent.facing !== -direction ||
      opponent.invincible || opponent.forceInvincible > 0 || opponent.superArmor ||
      opponent.animationTime < .035 || opponent.animationTime > .11 ||
      opponent.vy <= 0 || opponent.vy > 400 || opponent.vx*direction > -550 ||
      gap < 195 || gap > 310 || height < -45 || height > 65 || Math.abs(opponent.z-self.z) > 35) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 35 || bungeeBeyondEdge(map,floor,direction)) return false;
  const edge = direction > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  return (edge-self.x)*direction >= 320;
}

function lkCutOverGuardingGm(self, opponent, map, sign, gap) {
  const height = self.y-opponent.y;
  if (self.state !== 'RSI_JUMP_DOWN' || self.grounded || self.animationTime > .012 ||
      self.vy > 0 || self.vy < -75 || self.vx*sign < 650 || self.facing !== sign ||
      self.canNotAttackTime > 0 || self.hp > self.hpMax*.22 ||
      opponent.professionId !== 'GM' || !opponent.grounded || opponent.state !== 'RSI_WAIT' ||
      opponent.facing !== -sign || opponent.superArmor || opponent.skillId != null ||
      self.lineId == null || opponent.lineId == null || self.lineId === opponent.lineId ||
      self.lastTouchLineId !== opponent.lineId || gap < 80 || gap > 135 || height < 175 || height > 210 ||
      Math.abs(self.z-opponent.z) > 25) return false;
  const dive = skills.GM.dive;
  const diveCost = opponent.wayOfSword?.state === 2 ? 56 : 70;
  // A grounded screen stop can beat the early slash. Let the ordinary air
  // response read the opponent's next motion if that threat is still ready.
  if (opponent.mp >= diveCost && (opponent.cooldowns?.[dive] ?? 0) <= 0 &&
      opponent.loadout?.some(slot=>slot?.skillId === dive)) return false;
  const upper = map?.lines?.find(line=>line.lineId===self.lineId);
  const lower = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!normalFloor(upper) || !normalFloor(lower) ||
      Math.abs(upper.start[1]-upper.end[1]) > 8 || Math.abs(lower.start[1]-lower.end[1]) > 8 ||
      Math.abs(upper.start[2]-upper.end[2]) > 25 || Math.abs(lower.start[2]-lower.end[2]) > 25) return false;
  const projected = self.x+self.vx*(4/60);
  return upper.start[1]-lower.start[1] >= 220 && upper.start[1]-lower.start[1] <= 265 &&
      projected >= Math.min(lower.start[0],lower.end[0])+45 &&
      projected <= Math.max(lower.start[0],lower.end[0])-45;
}

function lkGmWillFallBelowImpact(self, opponent, map, sign, gap) {
  const height = self.y-opponent.y;
  if (self.state !== 'RSI_WALK' || self.animationTime > .015 || self.vx*sign < 425 ||
      opponent.professionId !== 'GM' || opponent.grounded || opponent.state !== 'RSI_DASH_JUMP' ||
      opponent.facing !== -sign || opponent.vx*sign > -1050 || opponent.vy > -1450 ||
      self.lineId == null || opponent.lastTouchLineId == null || self.lineId === opponent.lastTouchLineId ||
      gap < 335 || gap > 400 || height < 48 || height > 85 || Math.abs(self.z-opponent.z) > 25) return false;
  const upper = map?.lines?.find(line=>line.lineId===self.lineId);
  const lower = map?.lines?.find(line=>line.lineId===opponent.lastTouchLineId);
  if (!normalFloor(upper) || !normalFloor(lower) ||
      Math.abs(upper.start[1]-upper.end[1]) > 8 || Math.abs(lower.start[1]-lower.end[1]) > 8 ||
      Math.abs(upper.start[2]-upper.end[2]) > 25 || Math.abs(lower.start[2]-lower.end[2]) > 25) return false;
  const landing = opponent.x+opponent.vx*(opponent.y-lower.start[1])/-opponent.vy;
  return upper.start[1]-lower.start[1] >= 185 && upper.start[1]-lower.start[1] <= 300 &&
      landing >= Math.min(upper.start[0],upper.end[0]) && landing <= Math.max(upper.start[0],upper.end[0]) &&
      landing >= Math.min(lower.start[0],lower.end[0])+45 && landing <= Math.max(lower.start[0],lower.end[0])-45;
}

function lkHoldsFacingBelowLedge(self, foe, map, dx, dy) {
  const toward = Math.sign(dx);
  if (foe.professionId !== 'RF' || self.grounded || self.state !== 'RSI_JUMP_UP' || self.facing !== toward ||
      self.vx*toward < 240 || self.vy < 0 || self.vy > 560 ||
      !foe.grounded || foe.state !== 'RSI_DASH_END' || foe.vx*toward > -460 ||
      Math.abs(dx) > 165 || dy < 75 || dy > 145 || Math.abs(foe.z-self.z) > 30 ||
      foe.lineId === self.lastTouchLineId) return false;
  const low = map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
  const high = map?.lines?.find(line=>line.lineId===foe.lineId);
  const normal = line => [0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line));
  if (!normal(low) || !normal(high)) return false;
  const lowerEdge = toward > 0 ? Math.max(low.start[0],low.end[0]) : Math.min(low.start[0],low.end[0]);
  const upperEdge = toward > 0 ? Math.min(high.start[0],high.end[0]) : Math.max(high.start[0],high.end[0]);
  const lowerRoom = (lowerEdge-self.x)*toward, upperRoom = (foe.x-upperEdge)*toward;
  return lowerRoom >= 32 && upperRoom >= 0 && upperRoom <= 90;
}

function lowerDeckBelowCharge(self,opponent,map,toward,gap,height) {
  if (!self.grounded || self.state !== 'RSI_JUMP_LANDING' || self.animationTime > .012 ||
      Math.abs(self.vx) > 35 || self.lineId == null || !opponent.grounded ||
      opponent.lineId == null || opponent.lineId === self.lineId ||
      opponent.state !== 'ESI_A_SGM_DRASTIC_CHARGE_LOOP' || opponent.facing !== -toward ||
      opponent.vx*toward > -765 || gap < 55 || gap > 115 || height < 220 || height > 260 ||
      Math.abs(self.z-opponent.z) > 28) return false;
  const lower = map?.lines?.find(line=>line.lineId===self.lineId);
  const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (![lower,upper].every(line=>normalFloor(line) &&
      Math.abs(line.end[1]-line.start[1]) <= 8 && Math.abs(line.end[2]-line.start[2]) <= 25)) return false;
  const edge = toward > 0 ? Math.min(upper.start[0],upper.end[0]) : Math.max(upper.start[0],upper.end[0]);
  const edgeGap = (self.x-edge)*toward;
  const [low,high] = [Math.min(lower.start[0],lower.end[0]),Math.max(lower.start[0],lower.end[0])];
  // Walking works if the charge is already close to crossing as it clears the lip.
  const timeToEdge = (edgeGap+gap)/Math.abs(opponent.vx);
  const gapAtEdge = 540*Math.max(0,timeToEdge-2/60)-edgeGap;
  return edgeGap >= 65 && edgeGap <= 140 && low <= edge-100 && high >= edge+100 && gapAtEdge <= 10;
}

function gmCanHopAwayFromProtectedClimb(self,foe,map,toward,gap,height,previous) {
  if (foe.professionId !== 'GM' || !self.grounded || self.state !== 'RSI_DASH' ||
      self.facing !== toward || self.vx*toward < 720 || self.vx*toward > 960 ||
      foe.grounded || foe.state !== 'RSI_JUMP_UP' || !(foe.forceInvincible > 0) ||
      foe.facing !== -toward || foe.vx*toward > -420 || foe.vy <= 0 ||
      self.canNotJumpTime > 0 || previous.includes('UP') ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      gap < 240 || gap > 330 || height > -70 || height < -140 ||
      Math.abs(foe.z-self.z) > 30 || self.lineId == null || foe.lastTouchLineId == null) return false;
  const risingToLane = -height/foe.vy;
  const closingGap = gap+(foe.vx-self.vx)*toward*.12;
  if (risingToLane > .088 || closingGap > 155) return false;
  const lower = map?.lines?.find(line=>line.lineId===foe.lastTouchLineId);
  const upper = map?.lines?.find(line=>line.lineId===self.lineId);
  if (![lower,upper].every(line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1]) <= 8 &&
      Math.abs(line.end[2]-line.start[2]) <= 25) ||
      upper.start[1]-lower.start[1] < 220 || upper.start[1]-lower.start[1] > 260) return false;
  const backEdge = toward > 0 ? Math.min(upper.start[0],upper.end[0]) : Math.max(upper.start[0],upper.end[0]);
  return (self.x-backEdge)*toward >= 440;
}

function gmCanSlashAtUpperLip(self,opponent,map,toward,gap,previous) {
  if (opponent.professionId !== 'GM' || self.grounded || self.state !== 'RSI_JUMP_UP' ||
      self.facing !== toward || self.vx*toward < 460 || self.vy < 780 || self.vy > 1075 ||
      self.skillId != null || self.canNotAttackTime > 0 || previous.includes('Z') ||
      !opponent.grounded || opponent.state !== 'RSI_WALK' || opponent.animationTime > .014 ||
      opponent.facing !== -toward || Math.abs(opponent.vx) > 125 || opponent.skillId != null ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
      opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      self.lastTouchLineId == null || opponent.lineId == null || self.lastTouchLineId === opponent.lineId ||
      gap < 105 || gap > 152 || self.y-opponent.y < 0 || self.y-opponent.y > 36 ||
      Math.abs(self.z-opponent.z) > 30) return false;
  const lower = map?.lines?.find(line=>line.lineId===self.lastTouchLineId);
  const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (![lower,upper].every(line=>normalFloor(line) && Math.abs(line.end[1]-line.start[1]) <= 8 &&
      Math.abs(line.end[2]-line.start[2]) <= 25) ||
      upper.start[1]-lower.start[1] < 220 || upper.start[1]-lower.start[1] > 260) return false;
  const lip = toward > 0 ? Math.min(upper.start[0],upper.end[0]) : Math.max(upper.start[0],upper.end[0]);
  // Reach over the lip after rising into range, before the visible turn can
  // become a grounded jab. A slash below the deck cuts the climb short.
  return (lip-self.x)*toward >= 40 && (lip-self.x)*toward <= 88 &&
    (opponent.x-lip)*toward >= 25 && (opponent.x-lip)*toward <= 78;
}

function gmCanSlashBeforeSharedLanding(self, opponent, map, toward, gap, previous) {
  if (opponent.professionId !== 'GM' || self.skillId != null || opponent.skillId != null ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      self.superArmor || opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
      self.canNotAttackTime > 0 || previous.includes('Z') ||
      self.vy > -1870 || opponent.vy > -1870 ||
      Math.abs(self.vy-opponent.vy) > 150 || Math.abs(self.y-opponent.y) > 22 ||
      Math.abs(self.z-opponent.z) > 30) return false;
  const powerLanding = self.downForce && opponent.downForce && self.vx*toward >= 1040 &&
    opponent.vx*toward <= -1040 && gap >= 245 && gap <= 308;
  const longDescent = self.vx*toward >= 1200 && opponent.vx*toward <= -1200 && gap >= 500 && gap <= 550;
  if (!powerLanding && !longDescent) return false;
  const floor = sharedDashClashFloor(self,opponent,map,toward);
  if (!floor) return false;
  const height = self.y-floor.start[1];
  // In a close forced descent the air slash reaches before either fighter
  // can start a standing jab. The longer approach waits until nearer the floor.
  const inHeight = powerLanding ? height >= 128 && height <= 176 : height >= 72 && height <= 96;
  return inHeight && [self,opponent].every(actor=>staysOnDashClashFloor(actor,map,floor,.15,100));
}

function gmCanRetreatBelowRisingMirror(self, opponent, map, toward, gap) {
  if (self.state !== 'RSI_DASH_JUMP' || opponent.state !== 'RSI_DASH_JUMP' || self.grounded || opponent.grounded ||
      self.facing !== toward || opponent.facing !== -toward || self.skillId != null || opponent.skillId != null ||
      self.lastTouchLineId === opponent.lastTouchLineId ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      self.downForce || opponent.downForce || opponent.hitStop > 0 || opponent.worldStop > 0 || opponent.inputLock > 0 ||
      self.vx*toward < 1100 || opponent.vx*toward > -1100 || Math.abs(self.z-opponent.z) > 25 ||
      self.vy < 1100 || opponent.vy < 1100 || Math.abs(self.y-opponent.y) > 40) return false;
  const timeToMeet = gap/((self.vx-opponent.vx)*toward);
  if (timeToMeet < .184 || timeToMeet > .203) return false;
  const flat = line => normalFloor(line) && Math.abs(line.end[1]-line.start[1]) <= 8 &&
    Math.abs(line.end[2]-line.start[2]) <= 25;
  const landingDeck = (actor,direction) => {
    const support = map?.lines?.find(line=>line.lineId===actor.lastTouchLineId);
    if (!normalFloor(support)) return null;
    return flat(support) ? support : joinedFloor(map,support,direction);
  };
  const floor = landingDeck(self,toward);
  if (!flat(floor) || floor !== landingDeck(opponent,-toward)) return false;
  // Reserve room on the deck for the turn out of the dive. The two inward
  // samples before the turn can also carry a fighter off a connected ramp.
  return [self,opponent].every(actor=>{
    const height = actor.y-floor.start[1];
    return height >= 105 && height <= 190 &&
      staysOnDashClashFloor({...actor,x:actor.x+actor.vx/30},map,floor,0,22);
  });
}

function gmCanJabOnDashJumpLanding(self,opponent,map,toward,gap,previous) {
  if (opponent.professionId !== 'GM' || self.state !== 'RSI_DASH_JUMP_LANDING' ||
      self.animationTime > .012 || !self.grounded || !opponent.grounded ||
      self.lineId == null || self.lineId !== opponent.lineId ||
      self.facing !== toward || opponent.facing !== -toward ||
      Math.abs(self.vx) > 155 || gap < 160 || gap > 255 || Math.abs(self.y-opponent.y) > 16 ||
      Math.abs(self.z-opponent.z) > 28 || self.skillId != null || opponent.skillId != null ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
      self.canNotAttackTime > 0 || previous.includes('Z')) return false;
  const closing = -opponent.vx*toward;
  const runningIn = opponent.state === 'RSI_DASH' && closing >= 690 && gap <= 213;
  const landingTogether = opponent.state === 'RSI_DASH_JUMP_LANDING' && opponent.animationTime <= .015 &&
    closing >= 70 && gap >= 215;
  const walkingIn = opponent.state === 'RSI_WALK' && closing >= 425 && gap >= 205 && gap <= 240;
  if (!runningIn && !landingTogether && !walkingIn) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  // A standing Z is available on the first landing sample and can intercept
  // a nearby opponent before both dash attacks would become active.
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
      Math.abs(floor.end[2]-floor.start[2]) <= 25 &&
      staysOnDashClashFloor(opponent,map,floor,6/60,85);
}

function gmCanSweepMatchedDash(self, opponent, map, toward, gap, previous) {
  if (opponent.professionId !== 'GM' || !self.grounded || !opponent.grounded ||
      self.state !== 'RSI_DASH' || opponent.state !== 'RSI_DASH' || self.lineId !== opponent.lineId ||
      self.facing !== toward || opponent.facing !== -toward || self.animationTime > .022 ||
      opponent.animationTime > .022 || self.vx*toward < 0 || opponent.vx*toward > 0 ||
      Math.max(Math.abs(self.vx),Math.abs(opponent.vx)) > 610 || gap < 370 || gap > 440 ||
      Math.abs(self.y-opponent.y) > 16 || Math.abs(self.z-opponent.z) > 28 ||
      self.mp >= 20 || opponent.mp >= 20 || self.superArmor || opponent.superArmor ||
      opponent.invincible || opponent.forceInvincible > 0 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      self.canNotAttackTime > 0 || self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 ||
      previous.includes('X')) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  const edge = toward > 0 ? Math.max(floor.start[0],floor.end[0]) : Math.min(floor.start[0],floor.end[0]);
  return (edge-self.x)*toward >= 330;
}

function gmCanWaitOutMirrorFall(self, opponent, map, toward, gap) {
  if (opponent.professionId !== 'GM' || !self.downForce || !opponent.downForce ||
      self.mp >= 20 || opponent.mp >= 20 || self.superArmor || opponent.superArmor ||
      self.vy > -1800 || opponent.vy > -1800 || self.vx*toward < 1000 || opponent.vx*toward > -1000 ||
      gap < 275 || gap > 315 || Math.abs(self.y-opponent.y) > 18 || Math.abs(self.z-opponent.z) > 28 ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.canNotAttackTime > 0) return false;
  const floor = sharedDashClashFloor(self,opponent,map,toward);
  if (!floor) return false;
  const height = self.y-floor.start[1];
  return height >= 150 && height <= 190 &&
    staysOnDashClashFloor({...self,vx:-538*toward},map,floor,.16,90);
}

function gmCanJumpAtMirrorLanding(self, opponent, map, toward, gap, height) {
  if (self.state !== 'RSI_DASH' || self.facing !== toward || opponent.facing !== -toward ||
      self.animationTime > .022 || self.vx*toward < 0 || self.canNotJumpTime > 0 || self.canNotAttackTime > 0 ||
      self.mp >= 20 || opponent.mp >= 20 || opponent.awakening?.orbs || opponent.awakening?.remaining ||
      opponent.animationTime < .33 || opponent.vy >= -500 || opponent.vx*toward > 65 || height <= 25) return false;
  // The floor collision catches the low part of the fall. Jump while there
  // is still time to rise above a jab on the opponent's first landing sample.
  const untilLanding = (height-25)/-opponent.vy;
  if (untilLanding < .065 || untilLanding > .100) return false;
  const landingGap = gap-(Math.max(650,self.vx*toward)-opponent.vx*toward)*untilLanding;
  if (landingGap < 145 || landingGap > 220) return false;
  const floor = map?.lines?.find(line=>line.lineId===self.lineId);
  return normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
      Math.abs(floor.end[2]-floor.start[2]) <= 25 &&
      staysOnDashClashFloor({...self,y:self.y+235,vx:1100*toward},map,floor,.15,75) &&
      staysOnDashClashFloor(opponent,map,floor,untilLanding,75);
}

function gmCanDodgeMortalDuringRetreat(self, opponent, map, sign, gap) {
  if (self.state !== 'RSI_DASH' || self.facing !== -sign || self.vx*sign > -650 ||
      self.invincible || self.forceInvincible > 0 || self.superArmor ||
      gap < 245 || gap >= 300 || Math.abs(opponent.z-self.z) > 25 ||
      !self.buffs.some(buff=>buff.templateId === 326)) return false;
  const floor = map?.lines?.find(line=>line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  const retreatEdge = sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
  // The forward dodge moves in the existing retreat direction. Allow enough
  // runway for its full motion before committing to the screen-stop evade.
  return (self.x-retreatEdge)*sign >= 700;
}

function gmCanSlashClosingMirror(self,opponent,map,sign,gap,previous) {
  if (opponent.professionId !== 'GM' || !opponent.grounded || opponent.state !== 'RSI_DASH' ||
      opponent.lineId == null || self.facing !== sign || opponent.facing !== -sign ||
      self.vx*sign < 750 || opponent.vx*sign > -750 || self.skillId != null || opponent.skillId != null ||
      self.mp >= 20 || opponent.mp >= 20 || self.superArmor || opponent.superArmor ||
      opponent.invincible || opponent.forceInvincible > 0 || Math.abs(opponent.z-self.z) > 30 ||
      self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0 || self.canNotAttackTime > 0 ||
      previous.includes('Z')) return false;
  const height = self.y-opponent.y;
  if (!self.grounded && self.state === 'RSI_DASH_JUMP') {
    // Slash during the final descent while this approach still has height.
    return self.lastTouchLineId === opponent.lineId && self.vx*sign >= 1150 &&
      self.vy <= -1250 && self.vy >= -1750 && height >= 75 && height <= 125 &&
      gap >= 285 && gap <= 400;
  }
  if (!self.grounded || self.state !== 'RSI_DASH' || self.lineId === opponent.lineId ||
      gap <= 575 || gap > 670 || Math.abs(height) > 18) return false;
  const ownFloor = map?.lines?.find(line=>line.lineId===self.lineId);
  const otherFloor = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!normalFloor(ownFloor) || !normalFloor(otherFloor)) return false;
  const shared = joinedFloor(map,ownFloor,sign);
  if (!shared || shared.lineId !== joinedFloor(map,otherFloor,-sign)?.lineId ||
      Math.abs(shared.start[1]-shared.end[1]) > 8 || Math.abs(shared.start[2]-shared.end[2]) > 25) return false;
  // Both running approaches reach the same deck before the slash is active.
  const edge = sign > 0 ? ownFloor.end[0] : ownFloor.start[0];
  const otherEdge = sign > 0 ? otherFloor.start[0] : otherFloor.end[0];
  return (edge-self.x)*sign <= 18 && (opponent.x-otherEdge)*sign <= 18;
}

function gmDashZRange(opponent, direction) {
  const speed = opponent.vx * direction;
  const dashing = opponent.state === 'RSI_DASH';
  if (speed < -90) return dashing ? 625 : 545;
  if (speed > 100) return dashing ? 325 : 365;
  return 445;
}

// Once Roll has passed GM on a bend, brake and follow on foot. Wait for
// the recovery before pressing Z. An early swing at its far edge misses
// the knight and leaves enough time to activate Iron Body or awaken.
function gmFollowRoll(self,foe,map,previous,held,turn) {
  if (foe.professionId!=='LK' || foe.skillId!==skills.LK.roll || knightArmorRemaining(foe)>0 ||
      foe.invincible || foe.forceInvincible>0 || self.hp<=0 || foe.hp<=0 ||
      !foe.grounded || !self.grounded || self.lineId==null || self.lineId!==foe.lineId ||
      self.skillId!=null || self.superArmor || self.hitStop>0 || self.inputLock>0 || self.worldStop>0 ||
      self.buffControls?.inputBlock || self.buffControls?.dashBlock || self.manaBreak?.active ||
      self.manaBreak?.pendingDown || self.canNotAttackTime>0) return null;
  const side=foe.facing,forward=forwardKey(side);
  const gap=Math.hypot(foe.x-self.x,foe.z-self.z);
  if ((foe.x-self.x)*side<=0) return null;
  if (turn && foe.state==='ESSI_SI_A_ES_ROLLING_END' && !foe.superArmor &&
      self.state==='RSI_WALK' && self.facing===side && foe.animationTime<.35 && gap>135 &&
      held.length===1 && (held[0]===forward || held[0]==='Z')) return [forward];
  if (foe.state!=='ESSI_SI_A_ES_ROLLING' || !foe.superArmor || foe.vx*side<300 ||
      !held.every(k=>k==='LEFT'||k==='RIGHT')) return null;
  // Cancel a buffered double tap once, before turning into a walk.
  if (turn && ['RSI_DASH_END','RSI_WALK'].includes(self.state)) {
    return self.state==='RSI_DASH_END' && self.doubleHeldDirections?.includes(forward) ? [] : [forward];
  }
  if (self.state!=='RSI_DASH' || self.facing!==-side || self.vx*side>-400 ||
      foe.vx*side<850 || !previous.includes(forwardKey(-side)) || !foe.awakening?.orbs ||
      foe.mp<50 || self.mp>=100 || gap<115 || gap>195) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(self.y-foe.y)>10 ||
      Math.abs(floor.start[2]-floor.end[2])<.5*Math.abs(floor.start[0]-floor.end[0]) || !(retreatArc(map,foe,side)?.reach>=400))
    return null;
  return [forward];
}

// At the far end of dash Z, LK can armor the approach and still afford
// Mortal Blow. Bait the pair when GM has the only stored awakening.
// Keep the faster close punish when the Knight has already passed.
function gmBrakeBeforeArmor(self,opponent,map,sign,gap,previous,away) {
  if (opponent.professionId !== 'LK' || self.superArmor || self.canNotJumpTime > 0 ||
      !self.awakening?.orbs || opponent.awakening?.orbs !== 0 ||
      previous.includes('UP') || !self.grounded || self.facing !== sign || gap < 400 || gap > 575 ||
      opponent.mp < 150 || opponent.skillId != null ||
      !['RSI_WAIT','ESSI_SWORD_WAIT','RSI_DASH'].includes(opponent.state) ||
      ![skills.LK.ironBody,skills.LK.mortal].every(id=>
        !(opponent.cooldowns?.[id]>0) && opponent.loadout?.some(slot=>slot?.skillId===id))) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25 ||
      (sign>0 ? self.x-floor.start[0] : floor.end[0]-self.x)<330) return null;
  return opponent.facing===-sign && opponent.state==='RSI_DASH' ? [away] : [];
}

// A roll over the lip can leave Raven briefly airborne on the far side.
// Turn underneath and check that he steers back before starting ground Z.
function gmJabReturningRaven(self,foe,map,sign,gap,dy,previous) {
  if (foe.professionId!=='RF' || !self.grounded || self.lineId==null || self.skillId!=null ||
      self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.canNotAttackTime>0 ||
      self.buffControls?.inputBlock || self.downForce || previous.includes('Z') ||
      foe.grounded || foe.state!=='RSI_JUMP_DOWN' || foe.lineId!=null || foe.skillId!=null ||
      foe.invincible || foe.forceInvincible>0 || foe.superArmor || foe.downForce ||
      foe.vy>=0 || foe.vy< -230 || gap<215 || gap>335 || dy<185 || dy>225 ||
      Math.abs(self.z-foe.z)>30) return null;
  const floor=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25) return null;
  const edge=floor[sign>0?'end':'start'][0],past=(foe.x-edge)*sign;
  if (past< -25 || past>40 || (edge-self.x)*sign<210) return null;
  const forward=forwardKey(sign);
  if (foe.vy> -100) {
    if (!['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || previous.length ||
        self.facing===sign || foe.lastTouchLineId===self.lineId || past<0 || Math.abs(foe.vx)>10) return null;
    return [forward];
  }
  if (self.state!=='RSI_WALK' || self.facing!==sign || !previous.includes(forward) ||
      foe.facing!==-sign || foe.vx*sign> -420) return null;
  if (foe.vy> -165) return [forward];
  if (gap<=310 && past+foe.vx*sign*.1< -10) return [forward,'Z'];
  return null;
}

function gmJabAtPaidDrop(self,opponent,map,toward,gap,dy,previous) {
  if (!self.grounded || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.skillId != null ||
      previous.includes('Z') || opponent.grounded || opponent.state !== 'RSI_JUMP_DOWN' || opponent.animationTime > .015 ||
      opponent.skillId != null || opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
      opponent.facing !== -toward || gap < 80 || dy < 150 || dy > 210 ||
      Math.abs(self.z-opponent.z) > 30 || self.canNotAttackTime > 0) return null;
  // The first sample of Raven's stationary drop still has zero velocity.
  // With the sword already facing the lip, jab before either air Z can open.
  const standingDrop = opponent.professionId === 'RF' && self.facing === toward &&
    opponent.vx === 0 && opponent.vy === 0 && gap <= 165 && dy <= 195;
  if (!standingDrop && (opponent.vx*toward > -600 || gap > 135)) return null;
  const lowerId = self.lineId;
  if (lowerId == null || lowerId !== opponent.lastTouchLineId || lowerId === opponent.lineId) return null;
  const lower = map?.lines?.find(line=>line.lineId===lowerId);
  const upper = map?.lines?.find(line=>line.lineId===opponent.lineId);
  if (!normalFloor(lower) || !normalFloor(upper) ||
      Math.abs(lower.start[1]-lower.end[1]) > 8 || Math.abs(upper.start[1]-upper.end[1]) > 8 ||
      upper.start[1]-lower.start[1] < 220 || upper.start[1]-lower.start[1] > 260) return null;
  // The grounded jab reaches before a reactive jump slash becomes active.
  return self.facing === toward ? ['Z'] : [forwardKey(toward),'Z'];
}

function rfFollowingDown(self, opponent, map, toward) {
  const height = opponent.y-self.y;
  if (self.professionId !== 'GM' || opponent.professionId !== 'RF' || opponent.grounded ||
      opponent.lastTouchLineId !== self.lineId || opponent.lineId == null || opponent.lineId === self.lineId ||
      !['RSI_JUMP_DOWN','RSI_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_Z'].includes(opponent.state) ||
      opponent.vy > 0 || (opponent.vx ?? 0)*toward > 0 || height < 65 || height > 260 ||
      Math.abs(self.z-opponent.z) > 35) return false;
  const upper = map.lines.find(line=>line.lineId===opponent.lineId);
  if (!normalFloor(upper)) return false;
  const [x,y,z]=upper.start;
  const length = upper.end[0]-x;
  const t = (opponent.x-x)/length;
  if (!Number.isFinite(t) || t < 0 || t > 1 || Math.abs(opponent.z-(z+(upper.end[2]-z)*t)) > 35)
    return false;
  const rise = y+(upper.end[1]-y)*t-self.y;
  return rise >= 140 && rise <= 300;
}

function gmCanDashJumpAfterRetreat(self, opponent, map, sign, gap, height) {
  if (opponent.professionId !== 'RF' || self.state !== 'RSI_DASH' || opponent.state !== 'RSI_DASH' ||
      !self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      self.facing !== sign || opponent.facing !== sign || self.vx*sign < 650 || opponent.vx*sign < 650 ||
      self.canNotJumpTime > 0 || self.inputLock > 0 || self.hitStop > 0 || self.worldStop > 0 ||
      opponent.superArmor || opponent.invincible || opponent.forceInvincible > 0 ||
      gap < 420 || gap > 490 || Math.abs(height) > 35 || Math.abs(opponent.z-self.z) > 35) return false;
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!normalFloor(floor) || Math.abs(floor.end[1]-floor.start[1]) > 8 ||
      Math.abs(floor.end[2]-floor.start[2]) > 25) return false;
  // In level Garpai runs, stick-held GM dash jumps land after 33 ticks,
  // travel 726 units in either direction and rise 336 above the deck.
  const airTime = 33/60;
  const travel = 726;
  const landingGap = gap + opponent.vx*sign*airTime - travel;
  if (landingGap < 120 || landingGap > gmDashZRange(opponent,sign)) return false;
  const apex = {...self,y:self.y+336,vx:travel/airTime*sign};
  return staysOnDashClashFloor(apex,map,floor,airTime,95);
}

function gmCanJumpOverDash(self, foe, map, gap) {
  // Clear the incoming swing before the two ground jabs reach each other.
  // A completed airborne string can carry GM over 900 units before landing.
  if (gap <= 625 || gap > 700 || self.state !== 'RSI_DASH' || foe.state !== 'RSI_DASH' ||
      !foe.grounded || self.lineId == null || self.lineId !== foe.lineId ||
      self.facing !== -foe.facing || self.vx*self.facing <= 400 || foe.vx*self.facing >= -400 ||
      self.mp >= 20 || foe.mp >= 20 || foe.awakening?.orbs || foe.awakening?.remaining ||
      foe.superArmor || foe.invincible || foe.forceInvincible > 0 || self.canNotJumpTime > 0 ||
      Math.abs(self.y-foe.y) >= 50 || Math.abs(self.z-foe.z) >= 45) return false;
  const line = map?.lines?.find(line => line.lineId === self.lineId);
  if (!line || ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line)) ||
      Math.abs(line.start[2]-line.end[2]) > 45 || Math.abs(line.start[1]-line.end[1]) > 50) return false;
  const edge = self.facing > 0 ? Math.max(line.start[0],line.end[0]) : Math.min(line.start[0],line.end[0]);
  return (edge-self.x)*self.facing >= 1000;
}

function fallingOverGroundedGm(self, foe, gap, height) {
  return self.grounded && self.lineId != null && self.skillId == null && !foe.grounded &&
      !foe.invincible && !foe.superArmor && foe.skillId == null &&
      /^RSI_(?:JUMP_DOWN|DASH_JUMP|JUMP_COMBO_Z)$/.test(foe.state) && foe.vy < -350 &&
      height >= 145 && height <= 420 && gap < 105 && Math.abs(self.z-foe.z) < 50 &&
      foe.vx * Math.sign(foe.x-self.x) <= 240;
}

function gmDiagonalOpener(self, opponent, map, dx, dz) {
  if (!self.grounded || !opponent.grounded || self.lineId == null || self.lineId !== opponent.lineId ||
      self.facing !== Math.sign(dx) || opponent.superArmor ||
      !['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)) return null;
  const staggered = /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(opponent.state);
  if (!staggered && !['RSI_WAIT','RSI_WALK','RSI_DASH','RSI_DASH_END','RSI_JUMP_LANDING'].includes(opponent.state))
    return null;
  const line = map?.lines?.find(surface => surface.lineId === self.lineId);
  if (!line || ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line)) ||
      Math.abs(line.end[1]-line.start[1]) > 10) return null;
  const laneX = line.end[0]-line.start[0], laneZ = line.end[2]-line.start[2];
  const length = Math.hypot(laneX,laneZ);
  if (!length || Math.abs(dz*laneX-dx*laneZ) > 45*length) return null;
  const distance = Math.hypot(dx,dz);
  if (distance <= 150) return null;
  if (self.state === 'RSI_DASH')
    return distance <= gmDashZRange(opponent,self.facing) ? 'Z' : null;
  // The jab reaches an approaching walker on frame six or seven. The heavy
  // opener reaches farther on frame ten, including when the target retreats.
  const speed = opponent.vx*self.facing, running = opponent.state === 'RSI_DASH';
  const jabReach = speed < -90 ? (running ? 340 : 280) : speed > 100 ? 110 : 160;
  const heavyReach = speed < -90 ? (running ? 520 : 460) : speed > 100 ? (running ? 220 : 280) : 340;
  if (distance <= jabReach) return 'Z';
  return distance <= heavyReach ? 'X' : null;
}

function hasRoomToRoll(self, map, direction) {
  const floor = map?.lines?.find(line => line.lineId === self.lineId);
  if (!floor) return false;
  const edge = direction > 0 ? Math.max(floor.start[0], floor.end[0]) : Math.min(floor.start[0], floor.end[0]);
  // The longest of the four rise rolls moves over 900 units from the down pose.
  return (edge - self.x) * direction >= 950;
}

// A moving target can slide off the lip before heavy X reaches it.
// Catch the last grounded frames with Z. ZZ then keeps the fall low
// enough for the usual downward X and a jab on the lower floor.
function gmJabBeforeDrop(self,foe,map,gap,combatProfile) {
  if (self.state!=='RSI_WAIT' || !self.grounded || !foe.grounded || self.lineId==null ||
      self.lineId!==foe.lineId || foe.professionId!=='LK' || foe.state!=='RSI_DAMAGE_BIG_BACK' ||
      foe.facing!==self.facing || gap<105 || gap>145 || Math.abs(self.z-foe.z)>20 ||
      foe.knockdown?.activated || foe.manaBreak?.pendingDown || foe.manaBreak?.active ||
      !(foe.knockdown?.now+18<foe.knockdown?.max)) return false;
  const sign=self.facing,speed=foe.vx*sign,drag=combatProfile?.(foe)?.physics?.RELOAD_ACCEL;
  if (!(speed>=530 && speed<=720 && drag>0)) return false;
  const top=map?.lines?.find(l=>l.lineId===self.lineId);
  if (!normalFloor(top) || Math.abs(top.start[1]-top.end[1])>6 ||
      Math.abs(top.start[2]-top.end[2])>20 || (sign>0?top.nextLine:top.beforeLine)>=0) return false;
  const room=((sign>0?top.end:top.start)[0]-foe.x)*sign;
  const travel=t=>t*(speed-drag*(t+1)/120)/60;
  if (room<travel(5) || room>travel(9)) return false;
  const lower=clearDropDeck(map,top,sign,430);
  return lower && Math.abs(lower.start[1]-lower.end[1])<6 &&
      Math.abs(lower.start[2]-lower.end[2])<20 && Math.abs(self.y-lower.start[1]-240)<12;
}

// Releasing Drastic Charge at full speed carries GM about 490 more units.
// Keep another body of space for contact and the release tick.
const gmChargeBrake=635;

function gmPitRoom(self,map) {
  if (!self.grounded || self.lineId==null || !map?.lines) return Infinity;
  const floor=map.lines.find(l=>l.lineId===self.lineId),dir=self.facing;
  if (!normalFloor(floor) || !dir || Math.abs(floor.start[1]-floor.end[1])>8 ||
      Math.abs(floor.start[2]-floor.end[2])>25 || !bungeeBeyondEdge(map,floor,dir)) return Infinity;
  return ((dir>0?floor.end[0]:floor.start[0])-self.x)*dir;
}

// A target already moving over a pit cannot support the next forward step.
// If the upper deck covers the jump, get there before the victim returns.
function gmPitPickup(self,foe,map,held) {
  if (!held.length || !self.grounded || self.skillId!=null || self.manaBreak?.active ||
      self.manaBreak?.pendingDown || !foe.state.startsWith('RSI_DAMAGE_')) return null;
  const room=gmPitRoom(self,map),dir=self.facing;
  if (room>=240) return null;
  const remaining=room-(foe.x-self.x)*dir,forward=dir>0?'RIGHT':'LEFT';
  // Ground drag is 2000 units/s², applied before stepping.
  const speed=Math.max(0,foe.vx*dir);
  if (remaining<speed*speed/4000-speed/120+5) {
    if (self.state==='ESI_COMBO_ZZZ' && held.includes(forward)) return [];
    if ((self.state==='ESI_COMBO_ZZ' || self.state==='RSI_DASH_COMBO_Z') && held.includes('Z'))
      return held.filter(k=>k!=='Z');
  }
  if (foe.grounded || remaining>=0 || foe.y>=self.y+40 ||
      !(held.includes('X') || held.includes('Z') || held.includes(forward))) return null;
  const above=d=>surfaceBelow(map,self.x+dir*d,self.y+350,self.z,25);
  const deck=above(290);
  if (['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) && self.canNotJumpTime<=0 &&
      normalFloor(deck) && deck.start[1]-self.y>195 && deck.start[1]-self.y<290 &&
      Math.abs(deck.start[1]-deck.end[1])<8 && above(25)===deck && above(440)===deck)
    return room<20?['UP']:[forward,'UP'];
  return [];
}

// A pursuer jumping off a higher lane still carries dash speed over
// the landing. Keep moving beneath them instead of braking into an air Z.
function gmUnderpassJump(self,foe,map,held,previous) {
  if (held.length || self.state!=='RSI_DASH' || !self.grounded || self.canNotJumpTime>0 ||
      foe.professionId!=='GM' || !foe.superArmor || foe.state!=='RSI_DASH_JUMP' ||
      foe.grounded || foe.vy<1600 || self.facing!==foe.facing || Math.abs(self.z-foe.z)>30 ||
      self.vx*self.facing<650 || foe.vx*foe.facing<1000 || previous.includes('UP')) return null;
  const dir=self.facing,gap=(self.x-foe.x)*dir,forward=dir>0?'RIGHT':'LEFT';
  if (!previous.includes(forward) || gap<280 || gap>450 || foe.y-self.y<220 || foe.y-self.y>380) return null;
  const lane=map?.lines?.find(l=>l.lineId===self.lineId);
  const takeoff=map?.lines?.find(l=>l.lineId===foe.lastTouchLineId);
  if (!normalFloor(lane) || !normalFloor(takeoff) || Math.abs(lane.end[1]-lane.start[1])>8 ||
      (lane[dir>0?'end':'start'][0]-self.x)*dir<1150 ||
      takeoff.start[1]-self.y<180 || takeoff.start[1]-self.y>320) return null;
  return [forward,'UP'];
}
function gmPitRetreat(self,foe,map,held) {
  if (!foe.superArmor || !self.grounded || self.state!=='RSI_DASH' || self.canNotJumpTime>0 ||
      held.length!==1 || self.facing*self.vx<650 || self.facing!==foe.facing ||
      (self.x-foe.x)*self.facing<575 || foe.vx*foe.facing<700 || Math.abs(foe.y-self.y)>160) return null;
  const dir=self.facing, forward=dir>0?'RIGHT':'LEFT', room=gmPitRoom(self,map);
  if (held[0]!==forward || room<155 || room>340) return null;
  const above=d=>surfaceBelow(map,self.x+dir*d,self.y+350,self.z,25);
  const deck=above(400);
  if (normalFloor(deck) && deck.start[1]-self.y>195 && deck.start[1]-self.y<290 &&
      Math.abs(deck.start[1]-deck.end[1])<8 && above(220)===deck && above(925)===deck)
    return [forward,'UP'];
  return null;
}

function chargeNearDrop(opponent, facing, map) {
  if (!map?.lines?.length) return false;
  // At charge speed GM pushes the victim about 230 units in a quarter second.
  const ahead = opponent.x + facing * 230;
  return !map.lines.some(line => {
    const enabled = line.nativeFields?.ENABLE ?? line.ENABLE;
    if ([false,0,'FALSE'].includes(enabled?.symbol ?? enabled?.$symbol ?? enabled) ||
        ![0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(line))) return false;
    const {start,end} = line;
    const fraction = (ahead-start[0])/(end[0]-start[0]);
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return false;
    return Math.abs(start[1]+fraction*(end[1]-start[1])-opponent.y) < 75 &&
        Math.abs(start[2]+fraction*(end[2]-start[2])-opponent.z) < 65;
  });
}

export function createSwordSparringLoadout(professionId) {
  if (!Object.hasOwn(skills, professionId)) throw new Error('Unrecognized sword sparring profession');
  return Object.values(skills[professionId]).map(skillId => ({skillId,branchId:'memo-'+traits.get(skillId)}));
}

// Against a low, armored dash jump, a ground dash gives up enough
// distance for GM to land and freeze LK with Critical Dive. Jump while
// she is still closing, before her cast and without reversing course.
// Spend the runway only if GM stays ahead on MP after paying for Dive.
function escapeGmChase(self,foe,map,held) {
  const dir=self.facing;
  if (foe.professionId!=='GM' || !foe.superArmor || foe.mp<200 || foe.mp-self.mp<70 ||
      foe.skillId!=null || foe.grounded || foe.state!=='RSI_DASH_JUMP' || foe.lastTouchLineId!==self.lineId ||
      !self.grounded || self.state!=='RSI_DASH' || self.superArmor || self.invincible ||
      self.canNotJumpTime>0 || self.inputLock>0 || self.hitStop>0 || self.worldStop>0 ||
      held.length!==1 || held[0]!==(dir>0?'RIGHT':'LEFT') || foe.facing!==dir ||
      (foe.vx-self.vx)*dir<=250 || Math.abs(self.z-foe.z)>=35 || Math.abs(self.y-foe.y)>120) return false;
  const gap=(self.x-foe.x)*dir;
  return gap>=550 && gap<=645 && clearRunway(self,map,dir,850);
}

// Use only visible actions, contacts and the fighter's own legal skill-slot query.
// When recovery ends at the lip, the nearest route out can be directly
// overhead. Start moving before the chasing knight can freeze the lane.
function leaveExposedWait(self,foe,map) {
  if (foe.professionId!=='LK' || !foe.superArmor || !foe.buffs?.some(b=>b.templateId===18) ||
      self.superArmor || !self.grounded || !foe.grounded || !map?.lines ||
      self.lineId==null || self.lineId!==foe.lineId || self.skillId!=null || foe.skillId!=null ||
      !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) || self.hp<=0 || foe.hp<=0 ||
      self.worldStop>0 || self.hitStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
      self.manaBreak?.active || self.manaBreak?.pendingDown || Math.abs(self.vx)>10) return null;
  const sign=Math.sign(self.x-foe.x),gap=Math.hypot(self.x-foe.x,self.z-foe.z);
  if (gap<135 || gap>600 || self.facing!==sign) return null;
  const lane=retreatArc(map,self,sign);
  if (!lane) return null;
  const away=sign>0?'RIGHT':'LEFT';
  if (lane.reach>=700 && lane.lines.size>1 && Math.abs(self.z-foe.z)>75) return [away];
  if (lane.reach>55 || self.canNotJumpTime>0 || Math.abs(self.z-foe.z)>25) return null;
  const top=dx=>surfaceBelow(map,self.x+sign*dx,self.y+310,self.z,25);
  const deck=top(0);
  if (!normalFloor(deck) || deck.start[1]-self.y<180 || deck.start[1]-self.y>260 ||
      Math.abs(deck.end[1]-deck.start[1])>8 || top(145)!==deck || top(310)!==deck) return null;
  // A direction on takeoff can turn the jump into a dash against the lip.
  return ['UP'];
}

// A low air slash stopped below a pass-through shelf is already in
// reach of descending X. Wait for the actual spike before arming the
// standing catch; a miss or a protected hit must return to defense.
function createGmFrozenDrop() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,events,map,frame,previous) {
    const raven=foe.professionId==='RF';
    if ((!raven && foe.professionId!=='LK') || self.hp<=0 || foe.hp<=0 || self.skillId!=null ||
        foe.skillId!=null || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
        self.buffControls?.attackBlock || self.manaBreak?.pendingDown || self.manaBreak?.active ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.pendingDown ||
        foe.manaBreak?.active || foe.knockdown?.activated || Math.abs(self.z-foe.z)>25) return reset();
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const left=stop?.sourceId===self.id ? Math.min(stop.remaining,foe.worldStop) : 0;
    const gap=(foe.x-self.x)*self.facing,h=self.y-foe.y;
    if (!run) {
      if (!(left>=.2) || self.hitStop>0 || self.canNotAttackTime>0 || self.canNotJumpTime>0 ||
          self.buffControls?.jumpBlock || previous.includes('DOWN') || previous.includes('X') ||
          !self.grounded || self.lineId==null || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
          foe.grounded || foe.facing===self.facing || !['RSI_JUMP_COMBO_Z','RSI_DASH_JUMP_COMBO_ZZ'].includes(foe.state) ||
          gap<55 || gap>100 || foe.vy>0 || foe.vy< -950 ||
          foe.vx*self.facing>100 || foe.vx*self.facing< -450) return null;
      if (raven) {
        if (foe.state!=='RSI_JUMP_COMBO_Z' || previous.length || h>0 || h< -45 ||
            left<.45 || !(self.awakening?.remaining>0) || Math.abs(foe.vx)>20 || foe.vy>=0 ||
            foe.hitStop>0 || foe.core?.parrying || foe.awakening?.remaining>0 && foe.core?.level>0) return null;
      } else if (h<60 || h>115) return null;
      const shelf=map?.lines?.find(l=>l.lineId===self.lineId);
      const down=shelf?.nativeFields?.CAN_DOWN ?? shelf?.CAN_DOWN;
      const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<=8 &&
        Math.max(Math.abs(l.start[2]-self.z),Math.abs(l.end[2]-self.z))<=25;
      if (!flat(shelf) || [false,0,'FALSE'].includes(down?.symbol ?? down?.$symbol ?? down)) return null;
      const below=d=>surfaceBelow(map,self.x+self.facing*d,self.y,self.z,25);
      const landing=below(0);
      // If the ground below the target is a pit, cover the vertical
      // gap with the standing heavy slash. Do not follow it through.
      if (foe.state==='RSI_DASH_JUMP_COMBO_ZZ' && left>=.32 && h<=85 && gap<=95 &&
          !previous.includes('X') && isBungee(landing) && landing.lineId===foe.lastTouchLineId &&
          below(gap)===landing && surfaceBelow(map,self.x+self.facing*320,self.y+25,self.z,25)===shelf) return ['X'];
      if (!flat(landing) || self.y-landing.start[1]<230 || self.y-landing.start[1]>250 ||
          landing.lineId!==foe.lastTouchLineId || below(gap)!==landing) return null;
      // Rushing Sword clears both steps before Raven can fall. Use X
      // through the lip and save the middle deck for the standing jab.
      if (raven) {
        const edge=l=>((self.facing>0?l.end:l.start)[0]-self.x)*self.facing;
        const lip=edge(shelf),room=edge(landing)-gap,lower=below(320);
        if (lip<0 || lip>25 || room<90 || room>155 || !flat(lower) ||
            Math.abs(landing.start[1]-lower.start[1]-240)>10 || below(500)!==lower) return null;
      } else if (below(340)!==landing) return null;
      run={start:frame,map,sign:self.facing,target:foe.id,line:landing.lineId,serial:foe.stateSerial};
      return ['DOWN'];
    }
    const age=frame-run.start;
    if (map!==run.map || age>25 || self.facing!==run.sign || foe.id!==run.target ||
        gap<20 || gap>195 || self.hitStop>0) return reset();
    if (age===1 && self.state==='RSI_JUMP_DOWN' && left>=.15 && run.serial===foe.stateSerial &&
        !previous.includes('X')) return raven?['X']:['DOWN','X'];
    if (!run.connected && foe.state==='RSI_DAMAGE_AIR_FLY_FRONT' && events.some(e=>
        e.type==='hit' && e.actorId===self.id && e.targetId===foe.id && e.amount>0 &&
        !e.guarded && !e.countered && e.origin?.state==='RSI_JUMP_COMBO_X')) run.connected=true;
    if (self.state==='RSI_JUMP_COMBO_X' && (run.connected || left>0 && foe.stateSerial===run.serial))
      return raven?[]:['DOWN'];
    const jab=run.connected && self.grounded && self.lineId===run.line &&
      self.state==='RSI_JUMP_LANDING' && foe.state==='RSI_DAMAGE_AIR_FLY_FRONT' &&
      !foe.grounded && h>=(raven?-245:-180) && h<=-80 && !previous.includes('Z');
    reset();
    return jab ? ['Z'] : null;
  }
  return {keys,reset};
}

// Raven is stopped just above the same ground. A short dash and four
// braking samples put him in standing Z range without buying another stop.
function createGmLowFreezeRun() {
  let run;
  function reset() {run=null;return null;}
  function keys(self,foe,map,frame,previous,exchange) {
    const stop=foe.sourceStopQueues?.world?.at(-1);
    const left=stop?.sourceId===self.id?Math.min(stop.remaining,foe.worldStop):0;
    if (!(left>0) || foe.professionId!=='RF' || foe.grounded ||
        self.hp<=0 || foe.hp<=0 || self.skillId!=null || foe.skillId!=null || self.worldStop>0 || self.hitStop>0 ||
        self.inputLock>0 || self.buffControls?.inputBlock || self.buffControls?.dashBlock ||
        self.canNotAttackTime>0 || self.manaBreak?.active || self.manaBreak?.pendingDown ||
        foe.superArmor || foe.invincible || foe.forceInvincible>0 || foe.manaBreak?.active ||
        foe.manaBreak?.pendingDown || exchange?.protected || exchange?.cautious || exchange?.groundFire)
      return reset();
    const dx=foe.x-self.x,gap=dx*self.facing,height=foe.y-self.y;
    // Down cannot reach a lower lane that begins beyond the lip.
    // Turn and walk across it, then slash as the first fall starts.
    if (!run && foe.state==='RSI_JUMP_COMBO_Z' && left>=.2 && foe.vy< -900 &&
        Math.abs(foe.vx)<=80 && self.awakening?.remaining>0 && !self.buffControls?.attackBlock &&
        !foe.knockdown?.activated && Math.abs(self.z-foe.z)<20 && map?.lines) {
      const dir=Math.sign(dx),toward=forwardKey(dir),ground=surfaceBelow(map,foe.x,foe.y+20,foe.z,20);
      const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<6 && Math.abs(l.start[2]-l.end[2])<12;
      if (flat(ground) && ground.lineId===foe.lastTouchLineId && foe.facing===-dir &&
          foe.y-ground.start[1]>=55 && foe.y-ground.start[1]<=95 &&
          surfaceBelow(map,foe.x+dir*250,foe.y+20,foe.z,20)===ground) {
        const lip=ground[dir>0?'start':'end'][0],room=(lip-self.x)*dir,reach=(foe.x-lip)*dir;
        const deck=surfaceBelow(map,lip-dir*15,ground.start[1]+275,self.z,20);
        if (flat(deck) && Math.abs(deck[dir>0?'end':'start'][0]-lip)<5 &&
            Math.abs(deck.start[1]-ground.start[1]-240)<10 && reach>=40 && reach<=90) {
          if (self.grounded && self.lineId===deck.lineId && room>=0 && room<=105 &&
              left*60>=Math.ceil(room/8)+8 && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) &&
              !surfaceBelow(map,self.x-dir*5,self.y,self.z,20)) return [toward];
          if (!self.grounded && self.state==='RSI_JUMP_DOWN' && self.facing===dir &&
              self.lastTouchLineId===ground.lineId && Math.abs(room)<=15 && self.vy<=0 && self.vy> -300 &&
              previous.includes(toward) && !previous.includes('Z')) return ['Z'];
        }
      }
    }
    if (!self.grounded) return reset();
    if (!run) {
      if (left<.55 || previous.length || !['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) ||
          foe.state!=='RSI_DASH_JUMP' || !foe.downForce || foe.vy> -1200 || foe.vx*self.facing>=0 ||
          gap<385 || gap>470 || height<10 || height>60 || Math.abs(self.z-foe.z)>20 ||
          self.lineId==null || foe.lastTouchLineId!==self.lineId) return null;
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (!normalFloor(floor) || Math.abs(floor.start[1]-floor.end[1])>8 ||
          Math.abs(floor.start[2]-floor.end[2])>20 ||
          (self.facing>0?floor.end[0]-foe.x:foe.x-floor.start[0])<240) return null;
      run={start:frame,last:frame-1,map,floor:self.lineId,target:foe.stateSerial,sign:self.facing};
    }
    if (run.map!==map || run.last+1!==frame || self.lineId!==run.floor ||
        foe.stateSerial!==run.target || self.facing!==run.sign || gap<=0) return reset();
    run.last=frame;
    const age=frame-run.start,toward=forwardKey(run.sign);
    if (age===0 || age===2) return [toward];
    if (age===1 && self.state==='RSI_WALK') return [];
    if (self.state==='RSI_COMBO_Z') return [];
    if (age>24 || left<.12) return reset();
    if (self.state==='RSI_DASH' && gap>270) return [toward];
    if (!['RSI_DASH','RSI_DASH_END'].includes(self.state)) return reset();
    run.brake??=frame;
    return frame-run.brake>=4 && gap<=230 && !previous.includes('Z') ? ['Z'] : [];
  }
  return {keys,reset};
}

// With a full landing ahead, the fourth Z can lift Raven clear of
// the step. Follow the target's apex, then jab on the same floor.
function createGmShelfLift() {
  let lift=null;
  function reset() {lift=null;return null;}
  function keys(self,foe,map,frame,previous,held) {
    if (!map?.lines || foe.professionId!=='RF' || self.hp<=0 || foe.hp<=0 ||
        self.skillId!=null || foe.skillId!=null || self.buffControls?.inputBlock ||
        foe.invincible || foe.superArmor || foe.forceInvincible || foe.downForce ||
        !foe.state.startsWith('RSI_DAMAGE_') || Math.abs(foe.z-self.z)>20) return reset();
    const dir=self.facing,forward=forwardKey(dir),gap=(foe.x-self.x)*dir;
    const height=foe.y-self.y;
    if (!lift) {
      if (self.state!=='ESI_COMBO_ZZZ' || !self.grounded || !foe.grounded ||
          foe.state!=='RSI_DAMAGE_BIG_BACK' || self.lineId==null || self.lineId!==foe.lineId ||
          self.worldStop || foe.worldStop || !(foe.knockdown?.now>=50) ||
          gap<55 || gap>90 || foe.vx*dir<600 || foe.vx*dir>820 ||
          held.length!==1 || held[0]!==forward) return null;
      const line=map.lines.find(l=>l.lineId===self.lineId);
      if (!normalFloor(line) || Math.abs(line.start[1]-line.end[1])>8 ||
          Math.abs(line.start[2]-line.end[2])>15) return null;
      const end=dir>0?'end':'start',room=(line[end][0]-foe.x)*dir;
      if (room<410 || room>540 || surfaceBelow(map,foe.x+dir*320,self.y+435,self.z,20)!==line)
        return null;
      lift={dir,line:self.lineId,until:frame+100};
    }
    if (lift.dir!==dir || frame>lift.until || gap<25 || gap>270 ||
        (self.grounded?self.lineId:self.lastTouchLineId)!==lift.line ||
        (foe.grounded?foe.lineId:foe.lastTouchLineId)!==lift.line ||
        self.worldStop || foe.worldStop) return reset();
    switch(self.state) {
      case 'ESI_COMBO_ZZZ':
        return previous.includes('Z')?[]:['Z'];
      case 'ESI_COMBO_ZZZZ':
        return foe.grounded?[]:[forward];
      case 'ESSI_SWORD_WAIT':
      case 'RSI_WAIT':
      case 'RSI_WALK':
        if (foe.grounded || height<190 || height>370 || self.buffControls?.jumpBlock)
          return reset();
        return [forward,'UP'];
      case 'RSI_JUMP_UP':
        if (foe.grounded || height<0 || self.buffControls?.attackBlock) return reset();
        if (height<=115 && gap<=155 && foe.vy<=0) return ['DOWN','X'];
        return [forward];
      case 'RSI_JUMP_COMBO_X':
        return [];
      case 'RSI_JUMP_LANDING':
        reset();
        return gap<=215 && height<=250 && foe.state==='RSI_DAMAGE_AIR_FLY_BACK' &&
          foe.vy<0 && !previous.includes('Z')?['Z']:null;
      default:
        return reset();
    }
  }
  return {keys,reset};
}

export function createSwordSparringAI(professionId, {skillAvailability, seed, combatProfile, adjustIntent}) {
  const ids = skills[professionId];
  if (!ids) throw new Error('Unrecognized sword sparring profession');
  const lord = professionId === 'LK';
  const swordFlow=createSwordFlow(lord,cast);
  const bladeReset=lord?createLkBladeReset():null;
  const gmShelf=lord ? null : createGmShelfReturn();
  const gmChain=lord ? null : createGmChainPressure();
  const vitalityEntry=lord ? createLkVitalityEntry() : null;
  const drillHops=lord ? createLkDrillHops() : null;
  const drillClimb=lord ? createLkDrillClimb() : null;
  const turnSlash = lord ? createLkTurnSlash(slotFor) : null;
  const redJabExit = lord ? null : createGmRedJabExit();
  const stairRetreat = lord ? null : createGmStairRetreat();
  const rollCounter = lord ? null : createGmRollCounter();
  const underRoll = lord ? null : createGmUnderRoll();
  const rampRetreat = lord ? createLkRampRetreat() : null;
  const frozenDrop = lord ? null : createGmFrozenDrop();
  const lowFreeze = lord ? null : createGmLowFreezeRun();
  const smashCross = lord ? createLkSmashCross() : null;
  const blueReturn = lord ? createLkBlueReturn() : null;
  const lateLaunch = lord ? createLateLaunch() : null;
  const freezeCatch = lord ? createLkFreezeCatch() : null;
  const coveredWalk = lord ? createLkCoveredWalk() : null;
  const lkPaidPressure = lord ? createLkPaidPressure(cast) : null;
  let gmRollTurn=false;
  const gmBendRetreat=lord?null:createGmBendRetreat();
  const gmHighPass=lord?null:createGmHighPass();
  const gmStairReturn=lord?null:createGmStairReturn();
  const gmShelfLift=lord?null:createGmShelfLift();
  const gmBendReturn=lord?null:createGmBendReturn();
  const gmRollIntercept=lord?null:createGmRollIntercept();
  const gmPaidBendRun = lord ? null : createGmPaidBendRun(cast);
  const gmPaidPressure = lord ? null : createGmPaidPressure();
  const gmHoldHighJab = lord ? null : createGmHoldHighJab();
  const shelfCut = lord ? null : createGmShelfCut();
  const shelfIntercept = !lord ? createGmShelfIntercept() : null;
  const dashReach = lord ? lkDashZRange : gmDashZRange;
  const navigation = createRfSparringNavigation(seed);
  const disengage = createSparringDisengage(skillAvailability);
  const threatenedClimb = lord ? createLkThreatenedClimb() : null;
  const rearShelf = lord ? createLkRearShelf() : null;
  const rfSpacing = lord ? createLkRfSpacing() : null;
  const pinnedRaven = lord ? createLkPinnedRaven() : null;
  const drillExit = lord ? createLkDrillExit() : null;
  const rollShelf = lord ? createLkRollShelf() : null;
  const ravenRebound = lord ? createLkRavenRebound() : null;
  const ravenWallClimb = lord ? createLkRavenWallClimb() : null;
  const pitRunway = createPitRunway();
  const pitFootwork = createSparringPitFootwork();
  const armorRun = createSparringArmorRun();
  const bendIntercept=lord?createLkBendIntercept():null;
  const ironBend=lord?createLkIronBend():null;
  const armorStandoff = createSparringArmorStandoff();
  const armorShift=createArmorFootwork();
  const armorPace=createArmorPace();
  const drillRetreat=lord?null:createGmDrillRetreat();
  const armorDuel=createArmorDuel();
  const armorJump = createArmorJumpFeint();
  const springRetreat = lord ? createSpringRetreat() : null;
  const standoffExit = lord ? createLkStandoffExit() : null;
  const risingDash = lord ? createLkRisingDash() : null;
  const knightSteps = lord ? createLkArmorFootwork() : null;
  const slopeRebound = lord ? createLkSlopeRebound() : null;
  const slopeRelease = createSlopeRelease();
  const enduranceRetreat=createEnduranceRetreat();
  const crashCrossing=lord ? createLkCrashCrossing(combatProfile) : null;
  const blockedDash = createBlockedDashExit();
  const switchback = createSwitchbackExit();
  const ravenLip = lord ? createLkRavenLip() : null;
  const ravenLedge = lord ? createLkRavenLedgeReturn() : null;
  const standupJump = lord ? createStandupJump() : null;
  const openingPulse = createOpeningBreakPulse();
  const breakRetap = createBreakRetap();
  const gmJabBreak = lord ? null : createGmJabBreak();
  const wakeupMobility = createWakeupMobility();
  const rollDropCut=lord ? createLkRollDropCut() : null;
  const upperRun=lord ? createLkUpperRun() : null;
  const edgeCatch=lord ? createHighEdgeCatch() : null;
  const lateReturn = lord ? null : createGmLateArmorApproach();
  const wallReturn = lord ? null : createGmWallReturn();
  const highTurn = lord ? null : createGmHighTurn();
  const armorRoute = createArmorRoute();
  const armorSpacing = createArmorSpacing();
  const portalGuard = lord ? null : createGmPortalGuard();
  const shelfGuard = lord ? null : createGmShelfGuard();
  const pursuitTurn = lord ? null : createGmPursuitTurn(combatProfile);
  const breakSpacing = lord ? null : createGmBreakSpacing();
  const paidRollRun = createPaidRollRun();
  const wallBreakRun = createWallBreakRun();
  const gmDashLanding = lord ? null : createGmDashLanding();
  const lkTiming = lord ? createLkBreakTiming() : null;
  const breakTracker = createSparringBreakAdvantage();
  const knockdownPressure = createSparringKnockdownPressure();
  const wakeupFootwork = createSparringWakeupFootwork(combatProfile);
  const juggle = createSwordSparringJuggle(professionId);
  const shelfClimb = lord ? null : createGmShelfClimb();
  const dashDrop=lord ? null : createGmDashDrop(combatProfile);
  const lakeDrop=createSwordLakeDrop();
  const slideExit=lord?createSlideExit():null;
  const armorLift=lord?createArmorLift():null;
  const frozenCoreCross=createFrozenCoreCross();
  const blueDescent=!lord?createGmBlueDescent():null;
  const blueDrop=lord?createLkBlueDescent():null;
  const wallRecovery=lord?createWallRecovery():null;
  const bendFeint=createBendFeint();
  const stoppedSlash=lord?createStoppedSlash():null;
  const suspended=createSuspendedCatch(cast);
  let rampRun,auraChase,risingZ;
  let mortalFrame=-Infinity,mortalRun;
  const flames=new Map();
  let lastFlame=null;
  let stepJab=false;
  const airCatch = createSwordSparringAirCatch(professionId, lord ? null : upperDiveAvailability);
  const springCarry=lord ? createLkSpringCarry() : null;
  const drop = createSwordSparringDrop(professionId);
  const lkFallingPickup = lord ? createLkFallingPickup() : null;
  const dodgePickup = lord ? null : createGmDodgePickup();
  const delayedJab = !lord && combatProfile ? createGmDelayedJab(combatProfile) : null;
  const fundedDropHold = lord ? null : createGmFundedDropHold();
  const paidRoll = lord ? null : createGmDodgeAfterPaidRoll();
  const paidRetreat = lord ? createLkPaidPursuitRetreat() : null;
  const paidRebound = lord ? createPaidRebound() : null;
  const springEscape = lord ? null : createGmSpringEscape();
  const chargeVault = lord ? null : createGmChargeVault();
  const gmClimb = lord ? null : createGmPaidClimb();
  const separated = lord ? null : createGmSeparatedFootwork();
  const bendFootwork = lord ? null : createGmBendFootwork();
  const rimFootwork = lord ? null : createGmRimFootwork();
  const rampFootwork = lord ? createLkRampFootwork() : null;
  const patrol = lord ? null : createGmBendPatrol();
  const chaseEscape = lord ? null : createGmChaseEscape();
  const armorFootwork = lord ? null : createGmArmorFootwork();
  const paidRushEscape = createSparringPaidRushEscape();
  let previous, frame, lastHit, lastHurt, contacts, contactSerial, lastThreat, threatSince;
  let lastOpening, repeats, breakHeld, approachDirection, approachFrames, nextDefense;
  let mirrorTurn;
  let chargeHits, incomingString, underPressure, usedOpeningSkill, savingForVictory, lastContactDamage, lastJumpCut;
  let rushCost, confirmedRushSerial, groundCancelSerial, guardLeap, rollHop, lkPushSerial, pinnedBreak, secondBreak, shelfLift;
  const measuredStandingJabs = new Map();
  let lastStandingJabSerial;
  let spentRfJumpZSerial, ravenBreakSerial, sonicStunSerial;
  let receivedSkillHit, armorCross;
  let previousClimbX, paidRiseSerial, lkShelfJump, drillDrop;
  let dashSpinEffectId, lastDashSpinHit;
  let parryFollow, followedParrySerial;
  let matchedLanding, mirrorCarryLanding, retreatHop, mirrorJabFeint, ravenTakeoff, ravenLandingFeint;
  let dashClashRebound, descentBrake, mirrorAirSlashRetreat, lowerMirrorRetreat, lowerChargeWalk, gmMirrorDive, gmMirrorFall;
  let gmRisingRetreatUntil;
  let protectedClimbHop;
  const crossingJump=lord?null:createCrossingJump();
  const diveRead=lord?null:createGmDiveRead(canPayForShadowStep);
  const runningCut=lord?null:createGmRunningCut(canPayForShadowStep);
  const landingWalkBrake = !lord ? createGmLandingWalkBrake() : null;
  let activeBreakAdvantage,cornerReturn;
  let deferTurnUntil;
  let paidFallingSlash, returningJabAt, lungeAt;
  let dashCutAt, highCutSerial, airPickup, springSwing, springLift, descendingCut;
  let ravenPaymentSeen, dashThrough;
  let jabCount, jabAt, delayedStandingSerial;
  const armorExpiryRetreat = lord ? createLkArmorExpiryRetreat() : null;
  const retreatDive = lord ? createRetreatDive() : null;
  const burstEscape = lord ? createLkBurstRun() : null;
  const rollRun = lord ? createLkRollRun() : null;
  const guardClimb = lord ? createLkGuardClimb() : null;
  const guardReturn = lord ? createLkGuardReturn() : null;
  const chargeHop = lord ? createLkChargeHop() : null;
  const dashCross=lord ? createArmoredDashCross() : null;
  const ravenGuardCross=lord ? createRavenGuardCross() : null;
  const risingGuardCatch=lord ? createLkRisingGuardCatch() : null;
  const ravenTurnCatch=lord ? createRavenTurnCatch() : null;
  const ravenLandingRoll = lord ? createLkRavenLandingRoll() : null;
  let lastRavenGround, lastKnightLanding;
  let wallPress, waitClimb, lkWasGrounded, releaseLandingDashAt, sonicStep, lkGuardRetreat, lkMortalReadFrame, guardRollAt, rollStamp;

  function reset() {
    bladeReset?.reset();
    gmShelf?.reset();
    gmChain?.reset();
    vitalityEntry?.reset();
    drillHops?.reset();
    drillClimb?.reset();
    dashCross?.reset();
    ravenGuardCross?.reset();
    risingGuardCatch?.reset();
    ravenTurnCatch?.reset();
    navigation.reset();
    swordFlow.reset();
    disengage.reset();
    threatenedClimb?.reset();
    rearShelf?.reset();
    rfSpacing?.reset();
    pinnedRaven?.reset();
    drillExit?.reset();
    rollShelf?.reset();
    ravenRebound?.reset();
    ravenWallClimb?.reset();
    pitRunway.reset();
    pitFootwork.reset();
    armorRun.reset();
    bendIntercept?.reset();
    ironBend?.reset();
    armorStandoff.reset();
    armorShift.reset();
    armorPace.reset();
    drillRetreat?.reset();
    armorDuel.reset();
    armorJump.reset();
    springRetreat?.reset();
    standoffExit?.reset();
    risingDash?.reset();
    knightSteps?.reset();
    slopeRebound?.reset();
    slopeRelease.reset();
    enduranceRetreat.reset();
    crashCrossing?.reset();
    blockedDash.reset();
    switchback.reset();
    ravenLip?.reset();
    ravenLedge?.reset();
    standupJump?.reset();
    turnSlash?.reset();
    redJabExit?.reset();
    stairRetreat?.reset();
    rollCounter?.reset();
    underRoll?.reset();
    rampRetreat?.reset();
    smashCross?.reset();
    blueReturn?.reset();
    lateLaunch?.reset();
    freezeCatch?.reset();
    frozenDrop?.reset();
    lowFreeze?.reset();
    coveredWalk?.reset();
    lkPaidPressure?.reset();
    gmRollTurn=false;
    gmBendRetreat?.reset();
    gmHighPass?.reset();
    gmStairReturn?.reset();
    gmShelfLift?.reset();
    deferTurnUntil=null;
    gmBendReturn?.reset();
    gmRollIntercept?.reset();
    gmPaidBendRun?.reset();
    gmPaidPressure?.reset();
    gmHoldHighJab?.reset();
    shelfCut?.reset();
    shelfIntercept?.reset();
    openingPulse.reset();
    breakRetap.reset();
    gmJabBreak?.reset();
    wakeupMobility.reset();
    rollDropCut?.reset();
    upperRun?.reset();
    edgeCatch?.reset();
    lateReturn?.reset();
    wallReturn?.reset();
    highTurn?.reset();
    armorRoute.reset();
    armorSpacing.reset();
    portalGuard?.reset();
    shelfGuard?.reset();
    pursuitTurn?.reset();
    breakSpacing?.reset();
    paidRollRun.reset();
    wallBreakRun.reset();
    gmDashLanding?.reset();
    lkTiming?.reset();
    breakTracker.reset();
    knockdownPressure.reset();
    wakeupFootwork.reset();
    juggle.reset();
    shelfClimb?.reset();
    activeBreakAdvantage = null;
    cornerReturn = null;
    dashDrop?.reset();
    stoppedSlash?.reset();
    lakeDrop?.reset();
    slideExit?.reset();
    armorLift?.reset();
    frozenCoreCross.reset();
    blueDescent?.reset();
    blueDrop?.reset();
    wallRecovery?.reset();
    bendFeint.reset();
    suspended.reset();
    rampRun=null;
    mortalFrame=-Infinity;
    mortalRun=null;
    flames.clear();
    lastFlame=null;
    stepJab=false;
    auraChase=null;
    risingZ=null;
    airCatch.reset();
    paidFallingSlash = false;
    returningJabAt = -Infinity;
    lungeAt = -Infinity;
    dashCutAt = -Infinity;
    highCutSerial = null;
    airPickup = null;
    springSwing = null;
    springLift = descendingCut = null;
    runningCut?.reset();
    diveRead?.reset();
    crossingJump?.reset();
    ravenPaymentSeen = false;
    dashThrough = null;
    jabCount = 0;
    jabAt = -Infinity;
    delayedStandingSerial = null;
    springCarry?.reset();
    drop.reset();
    lkFallingPickup?.reset();
    dodgePickup?.reset();
    delayedJab?.reset();
    fundedDropHold?.reset();
    paidRoll?.reset();
    paidRetreat?.reset();
    paidRebound?.reset();
    springEscape?.reset();
    patrol?.reset();
    chaseEscape?.reset();
    armorFootwork?.reset();
    paidRushEscape.reset();
    ravenLandingRoll?.reset();
    previousClimbX = lkShelfJump = drillDrop = null;
    paidRiseSerial = null;
    wallPress=null;
    previous = [];
    frame = contacts = approachFrames = repeats = 0;
    armorCross = null;
    lastHit = lastHurt = -1000;
    mirrorTurn=null;
    lastContactDamage = 0;
    lastJumpCut = false;
    contactSerial = lastThreat = lastOpening = approachDirection = null;
    incomingString = chargeHits = threatSince = nextDefense = 0;
    underPressure = usedOpeningSkill = savingForVictory = false;
    rushCost = confirmedRushSerial = groundCancelSerial = guardLeap = rollHop = lkPushSerial = pinnedBreak = secondBreak = shelfLift = null;
    measuredStandingJabs.clear();
    lastStandingJabSerial = null;
    spentRfJumpZSerial = ravenBreakSerial = sonicStunSerial = null;
    receivedSkillHit = false;
    dashSpinEffectId = null;
    lastDashSpinHit = -1000;
    parryFollow = followedParrySerial = null;
    matchedLanding = mirrorCarryLanding = retreatHop = mirrorJabFeint = ravenTakeoff = ravenLandingFeint = null;
    dashClashRebound = descentBrake = mirrorAirSlashRetreat = lowerMirrorRetreat = lowerChargeWalk = gmMirrorDive = gmMirrorFall = null;
    gmRisingRetreatUntil = 0;
    protectedClimbHop = null;
    armorExpiryRetreat?.reset();
    retreatDive?.reset();
    rollRun?.reset();
    guardClimb?.reset();
    guardReturn?.reset();
    burstEscape?.reset();
    chargeHop?.reset();
    landingWalkBrake?.reset();
    chargeVault?.reset();
    gmClimb?.reset();
    separated?.reset();
    bendFootwork?.reset();
    rimFootwork?.reset();
    rampFootwork?.reset();
    lastRavenGround = lastKnightLanding = null;
    waitClimb = null;
    lkWasGrounded = null;
    releaseLandingDashAt = null;
    sonicStep = null;
    lkGuardRetreat = null;
    guardRollAt = rollStamp = -1000;
    lkMortalReadFrame = null;
    breakHeld = false;
  }
  reset();

  function slotFor(self, name) {
    return self.loadout.findIndex(entry => entry?.skillId === ids[name]);
  }
  function upperDiveAvailability(self) {
    const slot = slotFor(self,'dive');
    return slot < 0 ? null : skillAvailability(slot);
  }
  function cast(self, name, reserve = 0, maxCost = Infinity) {
    // Strong Iron Body accepts input during Critical Dive. The dive
    // already protects this contact. Reconsider the counter on recovery.
    if (!lord && name==='ironBody' && self.skillId===ids.dive && self.invincible) return null;
    if (lord && name==='ironBody') reserve=Math.max(reserve,rearShelf.armorReserve(self,frame));
    const slot = slotFor(self, name);
    if (slot < 0) return null;
    const info = skillAvailability(slot);
    if (!info.available || info.mode !== 'cast' || info.mpCost > maxCost || self.mp - info.mpCost < reserve || previous.includes(info.key)) return null;
    return [info.key];
  }
  const tap = key => previous.includes(key) ? [] : [key];

  function approach(self, opponent, map, dx, dy, stayBelow = false) {
    const planned = navigation.keys(self, opponent, map, frame);
    if (planned !== null) {
      // Keep facing the incoming fighter while the intermediate deck still supports the drift.
      if (lord && planned.includes(forwardKey(-Math.sign(dx))) && lkHoldsFacingBelowLedge(self,opponent,map,dx,dy)) return [];
      return stayBelow ? planned.filter(key=>key!=='UP') : planned;
    }
    const sign = Math.sign(dx) || self.facing, key = forwardKey(sign), gap = Math.abs(dx);
    if (approachDirection !== key) approachFrames = 0;
    approachDirection = key;
    approachFrames++;
    if (self.grounded && dy < -105 && gap < 150)
      return offsetShelfApproach(self,opponent,map) ?? tap('DOWN');
    const line = map?.lines?.find(surface => surface.lineId === self.lineId);
    if (line && self.grounded && gap > 200) {
      const edge = sign > 0 ? Math.max(line.start[0], line.end[0]) : Math.min(line.start[0], line.end[0]);
      const ahead = edge + sign * 90;
      // Keep dash speed on a ramp that already joins the next flat deck.
      const rampRun = opponent.professionId === 'LK' && self.state === 'RSI_DASH' &&
        opponent.vx*sign < 0 && self.mp < 20 && opponent.mp < 20 &&
        normalFloor(line) && Math.abs(line.end[2]-line.start[2]) <= 25 &&
        Math.abs(line.end[1]-line.start[1]) <= .35*Math.abs(line.end[0]-line.start[0]);
      const continuation = rampRun ? joinedFloor(map,line,sign) : null;
      const flatContinuation = continuation && Math.abs(continuation.end[1]-continuation.start[1]) <= 8 &&
        Math.abs(continuation.end[2]-continuation.start[2]) <= 25;
      const oppositeRamp = lord && flatContinuation ? joinedFloor(map,continuation,sign) : null;
      // In a head-on LK mirror, stay below the matching second jump. Both
      // ramps must lead to the same deck with enough time before contact.
      const mirrorRamp = oppositeRamp && gap >= 435 && Math.abs(opponent.z-self.z) <= 35 &&
        self.facing === sign && opponent.facing === -sign &&
        self.vx*sign >= 650 && opponent.vx*sign <= -650 &&
        !opponent.awakening?.orbs && !opponent.awakening?.remaining &&
        (line.end[1]-line.start[1])*sign >= 45 &&
        (oppositeRamp.start[1]-oppositeRamp.end[1])*sign >= 45 &&
        Math.abs(oppositeRamp.end[1]-oppositeRamp.start[1]) <= .35*Math.abs(oppositeRamp.end[0]-oppositeRamp.start[0]) &&
        Math.abs(oppositeRamp.end[2]-oppositeRamp.start[2]) <= 25 &&
        (opponent.grounded ? opponent.state === 'RSI_DASH' && opponent.lineId === oppositeRamp.lineId :
          opponent.state === 'RSI_DASH_JUMP' && opponent.vy > 0 &&
          [oppositeRamp.lineId,continuation.lineId].includes(opponent.lastTouchLineId));
      const stayOnDeck = flatContinuation && (lord ? mirrorRamp : opponent.grounded);
      if ((edge - self.x) * sign < 140 && map.lines.some(other => other.lineId !== line.lineId &&
          !(stayOnDeck && other === continuation) &&
          other.start[1] > self.y + 40 && other.start[1] < self.y + 330 &&
          ahead >= Math.min(other.start[0], other.end[0]) && ahead <= Math.max(other.start[0], other.end[0]))) return [key, 'UP'];
    }
    if (self.grounded && dy > 100 && gap < 300) return stayBelow ? [key] : [key,'UP'];
    // Re-arm a dash if a landing or hit ended it, using two physical taps.
    if (self.grounded && gap > 245 && self.state !== 'RSI_DASH' && approachFrames % 14 === 2) return [];
    return [key];
  }

  function decide(self, opponent, events, map) {
    lkTiming?.observe(self,opponent,events,frame);
    // Recognize a real standing Z, ZZ, ZZZ, Z string. Socket hits do
    // not advance the count. Limit the tempo change to its first repeat.
    if (lord) {
      if (frame-jabAt>25) jabCount=0;
      for (const e of events) {
        if (e.type==='manaBreakTriggered' || (e.type==='hit' && e.targetId===self.id)) jabCount=0;
        if (e.type!=='hit' || e.actorId!==self.id || e.targetId!==opponent.id ||
            e.origin?.kind!=='character') continue;
        const state=e.origin.state;
        if (!(e.amount>0) || e.guarded || e.countered) jabCount=0;
        else if (state==='RSI_COMBO_Z') {
          if (jabCount===3 && frame-jabAt<=16 && self.state===state) {
            delayedStandingSerial=self.stateSerial;
            jabCount=4;
          } else if (jabCount<4) jabCount=1;
        } else if (state==='RSI_COMBO_ZZ' && jabCount===1) jabCount=2;
        else if (state==='RSI_COMBO_ZZZ' && jabCount===2) jabCount=3;
        else if (jabCount!==4 || (state!=='RSI_COMBO_ZZ' && state!=='RSI_COMBO_ZZZ')) jabCount=0;
        jabAt=frame;
      }
    }
    breakRetap.observe(self,opponent,events,frame);
    const upcomingJab = gmJabBreak?.observe(self,opponent,events,frame);
    if (lord && opponent.professionId==='RF' && !ravenPaymentSeen)
      ravenPaymentSeen = events.some(e=>e.type==='manaBreakConsumed' && e.actorId===opponent.id);
    if (lord && events.some(event=>event.actorId === self.id && event.type === 'manaBreakConsumed'))
      paidRiseSerial = self.stateSerial;
    const advantage = breakTracker.observe(self,opponent,events,frame);
    if (!advantage?.paid || events.some(event=>event.type==='manaBreakTriggered' && event.actorId===opponent.id))
      paidRushEscape.reset();
    // The first unguarded pickup closes the paid exchange on this tick.
    const climbKeys = shelfClimb?.keys(self,opponent,events,map,previous,activeBreakAdvantage?.paid);
    activeBreakAdvantage = advantage;
    const retreatKeys = paidRetreat?.keys(self,opponent,events,map,frame,previous,advantage,
      () => cast(self,'impact',self.manaBreak.minimumCharge,advantage.budget));
    const springKeys = springEscape?.keys(self,opponent,map,frame,previous,advantage);
    const dodgePaidRoll = paidRoll?.observe(self,opponent,map,advantage);
    knockdownPressure.observe(opponent,events);
    const backJab=delayedJab?.backJab(self,opponent,map,events,previous,advantage,frame);
    if (climbKeys != null || backJab!=null) juggle.reset();
    const juggleKeys = climbKeys ?? backJab ?? juggle.keys(self,opponent,events,map,frame,previous,advantage,
      ()=>cast(self,'impact',self.manaBreak.minimumCharge));
    // Meet a retreating dash from above before it can turn and jump.
    // A deliberate drop through a platform retains its old line until landing.
    // Preserve the ground jab route there to avoid an extra knockdown increment.
    const fallingCatch = self.lineId==null && self.state==='RSI_JUMP_DOWN' && self.vy<0 &&
        opponent.grounded && opponent.state==='RSI_DASH' && opponent.facing===self.facing &&
        opponent.vx*self.facing>0 && self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lineId;
    // Only fast-fall a slash that this approach started. A separate rising
    // cut needs its full height to beat an incoming jump X.
    const followingSlash = paidFallingSlash && self.lineId==null && self.state==='RSI_JUMP_COMBO_Z';
    const freeAirRecatch = advantage?.paid && !advantage.protected && !advantage.cautious &&
        !self.grounded && !opponent.state.startsWith('RSI_DAMAGE_') &&
        (!lord || fallingCatch || followingSlash);
    const airKeys = airCatch.keys(self,opponent,events,map,frame,previous,freeAirRecatch ? null : advantage);
    paidFallingSlash = Boolean(lord && freeAirRecatch && (followingSlash || airKeys?.includes('Z')));
    const dropKeys = drop.keys(self,opponent,events,map,frame,previous,advantage);
    const carryKeys=springCarry?.keys(self,opponent,events,map,frame,previous);
    if (carryKeys!=null) return carryKeys;
    const pitKeys=pitFootwork.keys(self,opponent,map,frame,previous,advantage);
    if (pitKeys!==null) return pitKeys;
    if (self.hp <= 0 || opponent.hp <= 0) return [];
    const dx = opponent.x - self.x, dy = opponent.y - self.y, gap = Math.abs(dx);
    const sign = Math.sign(dx) || self.facing, forward = forwardKey(sign), away = forwardKey(-sign);
    if (mirrorTurn) {
      const turn=mirrorTurn;
      mirrorTurn=null;
      if (frame-turn.frame<=3 && map===turn.map && sign===turn.sign && advantage?.paid &&
          self.grounded && self.lineId===turn.floor && opponent.lineId===turn.floor &&
          self.state==='RSI_DASH' && !self.hitStop && !self.worldStop && !self.inputLock &&
          !self.buffControls?.inputBlock && opponent.facing===-sign && gap<530) {
        if (opponent.skillId===ids.dive || opponent.skillId===ids.rush) {
          const dodge=cast(self,'dodge',self.manaBreak.minimumCharge);
          if (dodge) return dodge;
        }
        if (frame-turn.frame<3 && opponent.state==='RSI_DASH' && !opponent.superArmor) {
          mirrorTurn=turn;
          return [forward];
        }
      }
    }
    const fallingPickup=lkFallingPickup?.keys(self,opponent,map,frame,previous,sign,forward,away,gap,dy);
    if (fallingPickup!=null) return fallingPickup;
    // Strong Iron Body can already be armed while the target is still
    // airborne. Check before the landing confirm queues the standing Z.
    if (lord && opponent.professionId==='GM' && self.grounded && self.state==='RSI_JUMP_COMBO_Z' &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && gap<225 && Math.abs(self.z-opponent.z)<35 &&
        opponent.buffs.some(buff=>buff.templateId===238) && !self.superArmor) {
      const ramp=retreatLane(map,self,-sign);
      if (ramp?.linked && ramp.reach>=800 && ramp.rise>=120)
        lkGuardRetreat={sign,started:frame,lines:ramp.lines};
    }
    // Endurance can arm on the spike before the landing jab. Take
    // the clear return lane instead of setting off its counter.
    if (lord && opponent.professionId==='GM' && !self.superArmor && self.grounded &&
        self.state==='RSI_JUMP_LANDING' && opponent.state==='RSI_DAMAGE_AIR_DOWN' &&
        gap<=210 && Math.abs(self.z-opponent.z)<30 && opponent.buffs.some(b=>b.templateId===238)) {
      const lane=retreatLane(map,self,-sign);
      const shelf=guardShelf(map,self,sign,lane);
      if (lane?.reach>=1000 || shelf)
        lkGuardRetreat={sign,started:frame,lines:lane.lines,fromJab:true,shelf};
    }
    // A guard can arm on the very jab that brings GM down to a slope.
    // The next jab can already be buffered during hitstop. Cancel up
    // the incline before waiting for both fighters to touch the floor.
    if (lord && opponent.professionId==='GM' && self.grounded && self.facing===sign &&
        /^RSI_COMBO_Z{1,2}$/.test(self.state) && !self.skillId &&
        /^RSI_DAMAGE_(SMALL|BIG)_/.test(opponent.state) && gap<=190 &&
        // Strong Iron Body can arm one tick before a falling target enters jab range.
        (Math.abs(dy)<=125 || !opponent.grounded && dy>125 && dy+opponent.vy/60<=125) &&
        Math.abs(self.z-opponent.z)<35 && opponent.buffs.some(b=>b.templateId===238) &&
        events.some(e=>e.type==='skillStarted' && e.actorId===opponent.id && e.skillId===skills.GM.ironBody)) {
      const ramp=retreatLane(map,self,-sign);
      const landing=surfaceBelow(map,self.x-sign*600,self.y+40,self.z,25);
      const drop=ramp && ramp.reach>=220 && ramp.reach<520 && Math.abs(ramp.rise)<25 &&
        self.lineId===opponent.lineId && normalFloor(landing) && self.y-landing.start[1]>=120 &&
        self.y-landing.start[1]<=320 && surfaceBelow(map,self.x-sign*860,self.y+40,self.z,25)===landing;
      const open=ramp?.reach>=1200 && self.lineId===opponent.lineId &&
        self.mp<self.manaBreak?.minimumCharge && ramp.rise<10;
      const shelf=opponent.lastTouchLineId===self.lineId && guardShelf(map,self,sign,ramp);
      // Both fighters may have armor here. A second jab into the
      // guard would waste the opening to leave the low platform.
      if (shelf || (!self.superArmor && (drop || open ||
          (ramp?.linked && ramp.reach>=800 && ramp.rise>=60)))) {
        lkGuardRetreat={sign,started:frame,lines:ramp.lines,fromJab:true,drop,shelf};
        return [away];
      }
    }
    if (lord && !lkGuardRetreat && self.grounded && self.state==='RSI_COMBO_ZZZ' && !self.superArmor &&
        opponent.professionId==='GM' && self.lineId===opponent.lineId && self.facing===sign &&
        gap<150 && Math.abs(dy)<60 && Math.abs(self.z-opponent.z)<30 &&
        opponent.buffs?.some(b=>b.templateId===238) &&
        events.some(e=>e.type==='skillStarted' && e.actorId===opponent.id && e.skillId===skills.GM.ironBody)) {
      lkGuardRetreat=ridgeRetreat(map,self,sign,frame);
    }
    // Armor Break takes ten ticks to connect. During Annihilation the
    // visible break meter can gain 50 per tick. Finish the faster free
    // slash, then leave during stagger instead of triggering the burst.
    const chargingBurst=lord && opponent.professionId==='GM' && opponent.wayOfSword?.state===-2 &&
      !opponent.manaBreak?.noDetonation && opponent.sourceElesisBreakCharge>=1500;
    if (chargingBurst && !lkGuardRetreat && self.state==='RSI_COMBO_ZZZ' && self.grounded &&
        opponent.grounded && self.lineId===opponent.lineId && self.facing===sign &&
        gap<=180 && Math.abs(dy)<40 && Math.abs(self.z-opponent.z)<25 &&
        /^RSI_DAMAGE_(SMALL|BIG)_/.test(opponent.state) && opponent.hp>opponent.hpMax*.2) {
      const lane=retreatLane(map,self,-sign);
      if (lane?.reach>=950) lkGuardRetreat={sign,started:frame,lines:lane.lines,fromJab:true,burst:true,run:true};
    }
    if (lkGuardRetreat?.ridge) {
      const keys=ridgeKeys(lkGuardRetreat,map,self,opponent,sign,gap,frame,previous);
      if (keys) return keys;
      lkGuardRetreat=null;
    }
    if (lkGuardRetreat?.lines) {
      // The landing jump lock can last across a seam. Follow continuous
      // support through the run-up and the jump, then hand back control.
      const plan=lkGuardRetreat;
      const leavingBurst=plan.burst && (chargingBurst || plan.leap!=null);
      const id=self.grounded?self.lineId:self.lastTouchLineId;
      const floor=map?.lines?.find(line=>line.lineId===id);
      const high=guardShelfInput(plan,self,opponent,map,frame,previous);
      if (high) return high;
      if (plan.drop && plan.leap!=null && plan.sign===sign && !self.grounded &&
          !self.skillId && !self.worldStop && !self.hitStop && frame-plan.leap<=54 &&
          /^RSI_(DASH_JUMP|JUMP_DOWN|JUMP_UP)$/.test(self.state) &&
          opponent.buffs.some(buff=>buff.templateId===238))
        return gap>=710?[away,'DOWN']:[away];
      // A rising jump can change its support to a passing shelf.
      // Complete the flight if the original runway still extends ahead.
      if (plan.fromJab && plan.leap!=null && !self.grounded &&
          self.state==='RSI_DASH_JUMP' && frame-plan.leap<=42 && self.facing===-sign &&
          plan.sign===sign && gap<950 && !self.skillId && !self.inputLock && !self.worldStop &&
          !self.hitStop && !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
          (leavingBurst || opponent.buffs.some(b=>b.templateId===238)) &&
          plan.lines.has(surfaceBelow(map,self.x-sign*320,opponent.y+35,self.z,25))) return [away];
      if (plan.sign===sign && plan.lines.has(floor) && normalFloor(floor) && gap<1000 &&
          !self.inputLock && (!self.hitStop || plan.fromJab) && !self.worldStop && self.skillId==null &&
          !self.buffControls?.inputBlock && !self.buffControls?.dashBlock &&
          (leavingBurst || opponent.buffs.some(buff=>buff.templateId===238))) {
        if (plan.leap!=null) {
          // Turning straight back into an armed guard can cost a full
          // special. Cover a close ground chase or run beneath a jumper.
          if (plan.fromJab && self.grounded && frame-plan.leap<95 && self.facing===-sign &&
              /^(RSI_DASH|RSI_DASH_END|RSI_WALK|RSI_WAIT|RSI_DASH_JUMP_LANDING|ESSI_SWORD_WAIT)$/.test(self.state)) {
            if (plan.run==null) {
              if (opponent.grounded && opponent.vx*sign<-600 && gap<=550 && Math.abs(dy)<110 &&
                  !self.superArmor && !self.hitStop && self.mp>=self.manaBreak.minimumCharge+30) {
                const armor=cast(self,'ironBody',65,55);
                if (armor) {lkGuardRetreat=null;return armor;}
              }
              plan.run=!opponent.grounded && opponent.vx*sign<-300 && dy>60;
            }
            // An armed guard can chase the first leap with low dash jumps.
            // Use the second shelf before GM lands in Critical Dive range.
            if (plan.run && !plan.burst && !plan.shelf && self.state==='RSI_DASH' && self.hp<self.hpMax*.15 &&
                self.mp<self.manaBreak?.minimumCharge && !self.superArmor && !self.canNotJumpTime &&
                !self.buffControls?.jumpBlock && !previous.includes('UP') &&
                opponent.professionId==='GM' && opponent.state==='RSI_DASH_JUMP' &&
                opponent.lastTouchLineId===self.lineId && opponent.facing===-sign && opponent.vy<0 &&
                (self.vx-opponent.vx)*sign>250 && gap>=500 && gap<=650 && Math.abs(dy)<125 &&
                opponent.mp>=170 && !opponent.cooldowns?.[28036] && Math.abs(opponent.z-self.z)<25) {
              const at=d=>surfaceBelow(map,self.x-sign*d,self.y+340,self.z,25);
              const tier=at(500);
              if (normalFloor(tier) && Math.abs(tier.start[1]-self.y-240)<8 &&
                  Math.abs(tier.end[1]-tier.start[1])<8 && at(675)===tier && at(300)===floor) {
                plan.leap=frame;
                plan.shelf=tier;
                return [away,'UP'];
              }
            }
            if (plan.run && retreatLane(map,self,-sign)?.reach>=300)
              return self.state==='RSI_WALK' && previous.includes(away) ? [] : [away];
          }
          if (self.state==='RSI_DASH_JUMP' && !self.grounded && self.facing===-sign &&
              frame-plan.leap<=45) return [away];
        } else if (self.grounded && frame-plan.started<=45 && gap<600 &&
            /^(?:RSI_(?:JUMP_COMBO_Z|JUMP_LANDING|COMBO_Z{1,3}|WAIT|WALK|DASH)|ESSI_SWORD_WAIT)$/.test(self.state)) {
          if (self.state==='RSI_WALK' && previous.includes(away)) return [];
          if (self.state==='RSI_DASH' && self.facing===-sign && !(self.canNotJumpTime>0) &&
              !previous.includes('UP') && (plan.drop || plan.shelf || retreatLane(map,self,-sign)?.reach>=800)) {
            plan.leap=frame;
            return [away,'UP'];
          }
          return [away];
        }
      }
      lkGuardRetreat=null;
    }
    const facing = self.facing === sign, aligned = Math.abs(dy) < 110 && Math.abs(opponent.z-self.z) < 120;
    const threatening = attack(opponent) && opponent.facing === -sign;
    const groundedStagger = /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(opponent.state);
    const protectedTarget = opponent.invincible || opponent.forceInvincible > 0 || down(opponent.state);
    // An armored knight can walk up to a fleeing Raven during the stop.
    // Keep a full Mana Break when Shadow Step cannot return before the jab.
    if (lord && self.awakening?.remaining>0 && self.superArmor && facing &&
        (self.state==='ESSI_SWORD_WAIT' || self.state==='RSI_WAIT' || self.state==='RSI_WALK') &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        !self.worldStop && !self.hitStop && !self.inputLock && !(self.canNotAttackTime>0) &&
        !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && self.skillId==null &&
        self.mp>=self.manaBreak?.minimumCharge && self.mp<self.manaBreak.minimumCharge+100 &&
        opponent.professionId==='RF' && opponent.state==='RSI_DASH' && opponent.vx*sign>600 &&
        opponent.cooldowns?.[24217]>.75 && opponent.hp>opponent.hpMax*.2 && opponent.skillId==null &&
        !protectedTarget && !opponent.superArmor && !opponent.knockdown?.activated &&
        !opponent.manaBreak?.pendingDown && Math.abs(dy)<15 && Math.abs(opponent.z-self.z)<25 &&
        gap>=140 && gap<=305 && opponent.worldStop*60>=16+Math.max(0,gap-195)/8 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id)
      return gap<=195 ? tap('Z') : [forward];
    // Start a free sword string while Roll is still locked out. Waiting
    // for Critical Dive can give the knight a turn at the end of the stop.
    if (!lord && self.awakening?.remaining>0 && facing && !previous.length &&
        (self.state==='ESSI_SWORD_WAIT' || self.state==='RSI_WAIT') &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        !self.worldStop && !self.hitStop && !self.inputLock && !(self.canNotAttackTime>0) &&
        !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && self.skillId==null &&
        opponent.professionId==='LK' && opponent.state==='RSI_WALK' && opponent.skillId==null &&
        opponent.wayOfSword?.state!==-2 && opponent.hp>0 && opponent.hp<=opponent.hpMax*.05 &&
        !protectedTarget && !opponent.superArmor && !opponent.knockdown?.activated &&
        !opponent.manaBreak?.pendingDown && opponent.worldStop>=.5 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        opponent.sourceStopQueues.world.at(-1).remaining>=.5 &&
        Math.abs(dy)<15 && Math.abs(opponent.z-self.z)<25 && gap>=60 && gap<=140)
      return ['Z'];
    const ledgeKeys = ravenLedge?.keys(self,opponent,map,frame,advantage);
    if (ledgeKeys!=null) return ledgeKeys;
    const wallKeys = ravenWallClimb?.keys(self,opponent,map,frame,previous,advantage);
    if (wallKeys!=null) return wallKeys;
    const cleanDashClash = lord && !advantage && !protectedTarget &&
        !opponent.superArmor && !self.superArmor && opponent.skillId == null &&
        !self.invincible && !self.forceInvincible && self.canNotAttackTime <= 0 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 &&
        opponent.hitStop <= 0 && opponent.worldStop <= 0 && opponent.inputLock <= 0;
    const lipKeys=ravenLip?.keys(self,opponent,map,frame,cleanDashClash);
    if (lipKeys!=null) return lipKeys;
    if (cleanDashClash && !previous.includes('Z') && lkMeetGmDescent(self,opponent,map,sign,gap)) return ['Z'];
    const cleanMirror = cleanDashClash && opponent.professionId === 'LK';
    if (cleanMirror && self.state === 'RSI_DASH_JUMP_POWER_LANDING' &&
        opponent.state === 'RSI_DASH_JUMP_POWER_LANDING' && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId && facing && opponent.facing === -sign &&
        gap >= 270 && gap <= 385 && Math.abs(dy) <= 12 && Math.abs(self.z - opponent.z) <= 35)
      matchedLanding = {frame, lineId:self.lineId};
    if (cleanMirror && self.state === 'ESSI_ESK_DASH_JUMP_ZZZ_LANDING' && !facing &&
        self.lineId != null && self.lineId === (opponent.lineId ?? opponent.lastTouchLineId) &&
        Math.abs(self.z - opponent.z) <= 30) mirrorCarryLanding = {frame, lineId:self.lineId};
    const standingJab = opponent.professionId === 'LK' && opponent.skillId == null &&
        /^RSI_COMBO_Z{1,3}$/.test(opponent.state);
    if (standingJab && events.length) {
      const contacts = events.filter(event => event.type === 'hit' && event.actorId === opponent.id && event.targetId === self.id);
      if (contacts.some(event => event.origin?.kind === 'character' && event.origin.state === opponent.state)) {
        lastStandingJabSerial = opponent.stateSerial;
        const hit = contacts[0];
        // Skip overlapping contacts so a passive proc cannot inflate the estimate for a jab.
        if (contacts.length === 1 && hit.amount > 0 && !hit.guarded && !hit.countered) {
          const gain = events.find(event => event.type === 'knockdownCommitted' && event.actorId === self.id)?.contribution;
          if (gain > 0) {
            measuredStandingJabs.set(opponent.state, Math.min(measuredStandingJabs.get(opponent.state) ?? Infinity, gain));
          } else {
            measuredStandingJabs.delete(opponent.state);
          }
        }
      }
    }
    let incomingFollowup = false;
    let knightFollowup = false;
    let drillFollowup = false;
    const rfJumpZ = lord && opponent.professionId === 'RF' && opponent.state === 'RSI_JUMP_COMBO_Z' &&
        opponent.skillId == null && !opponent.grounded;
    for (const e of events) {
      if (!lord && e.type === 'skillStarted' && e.actorId === opponent.id) receivedSkillHit = false;
      if (!lord && e.type === 'effectStarted' && e.actorId === self.id &&
          e.name === 'DamageEffect_SGM_Dash_Combo_XX_LOOP_Damage') dashSpinEffectId = e.effectId;
      if (!lord && e.type === 'skillStarted' && e.actorId === self.id) {
        if (e.skillId === ids.charge) chargeHits = 0;
        if (e.skillId === ids.rush) {
          rushCost = e.mpCost;
          confirmedRushSerial = null;
        }
        if (e.skillId !== ids.ironBody && e.skillId !== ids.blade) usedOpeningSkill = true;
      }
      if (e.type !== 'hit') continue;
      if (e.targetId === self.id && e.actorId === opponent.id) {
        if (lord) ravenBreakSerial = (opponent.skillId === megaDrill || opponent.skillId === weaponCrash) &&
          e.origin?.skillId === opponent.skillId && e.amount > 0 && !e.guarded && !e.countered ? opponent.stateSerial : null;
        if (rfJumpZ && e.amount > 0 && !e.guarded && !e.countered && e.origin?.kind === 'character' &&
            e.origin.state === opponent.state && e.origin.id === `state-${opponent.stateSerial}`) spentRfJumpZSerial = opponent.stateSerial;
        if (!lord && !e.guarded && e.amount > 0) {
          const skill = e.origin?.skillId;
          if (opponent.professionId === 'LK' && !e.countered && skill == null &&
              e.origin?.kind === 'character' && e.origin.state === opponent.state && knightOpeners.has(opponent.state))
            knightFollowup = true;
          // The second grounded Drill hit leaves a burst pending while the
          // Mana Break gauge can still be unavailable.
          if (!e.countered && skill === megaDrill && skill === opponent.skillId &&
              self.grounded && !self.manaBreak.canCharge &&
              opponent.animationTime >= .65 && opponent.animationTime <= .85) drillFollowup = true;
          if (!receivedSkillHit && !e.countered && skill != null && skill === opponent.skillId) {
            receivedSkillHit = true;
            if (opponent.professionId === 'LK' && skill === skills.LK.impact && opponent.animationTime < .5) knightFollowup = true;
            // The core's transformation follows Weapon Crash. X Crash and Charged Bolt
            // have further strikes during the early part of their visible animations.
            incomingFollowup = (skill === weaponCrash && opponent.core?.phase === 'prepare') ||
              (skill === xCrash && opponent.animationTime < .65) || (skill === chargedBolt && opponent.animationTime < 1);
          }
          incomingString = frame - lastHurt < 55 ? incomingString + 1 : 1;
          underPressure = incomingString >= 3 || (underPressure && frame - lastHurt < 180);
        }
        lastHurt = frame;
      }
      if (e.actorId === self.id && e.targetId === opponent.id && !e.guarded && !e.countered && e.amount > 0) {
        if (lord && e.origin?.skillId===ids.sonic && opponent.state==='RSI_DAMAGE_GROGGY')
          sonicStunSerial = opponent.stateSerial;
        if (ravenPaymentSeen && e.origin?.state==='ESSI_KNIGHT_DASH_COMBO_Z3')
          dashThrough = {frame,facing:self.facing};
        if (!lord && e.origin?.kind === 'effect' && e.origin.id === dashSpinEffectId) lastDashSpinHit = frame;
        if (!lord && e.origin?.skillId === ids.charge) chargeHits++;
        if (!lord && e.origin?.skillId === ids.rush && self.skillId === ids.rush) confirmedRushSerial = self.stateSerial;
        // Wind Slicer may proc before the jab. It neither establishes
        // control nor adds a command hit toward a debuff or kill estimate.
        if (lord && e.origin?.skillId === 21402) continue;
        contacts = frame - lastHit < 50 ? contacts + 1 : 1;
        lastHit = frame;
        if (lord && opponent.professionId==='GM' && frame-guardRollAt<=30 &&
            (e.origin?.skillId===skills.LK.roll || e.origin?.state==='ESSI_SI_A_ES_ROLLING')) rollStamp=frame;
        if (lord && e.origin?.state==='ESSI_A_ESK_ARMOR_BREAK' && opponent.professionId==='RF' &&
            opponent.awakening?.full && !opponent.grounded && opponent.hp<=opponent.hpMax*.04 &&
            opponent.state==='RSI_DAMAGE_BIG_BACK' && opponent.mp<40 && !opponent.core?.level)
          armorCross={id:opponent.id,frame,line:self.lineId};
        lastContactDamage = e.amount;
        lastJumpCut = e.origin?.state==='RSI_JUMP_COMBO_Z';
        if (lord) {
          lastFlame=e.origin?.skillId===ids.mortal ? e.origin.id : null;
          const fire=flames.get(lastFlame);
          if (fire) fire.earlyHit=e.critical===false && frame-fire.start<=20;
        }
        if (e.origin?.skillId == null && e.origin?.state === self.state) contactSerial = self.stateSerial;
      }
    }
    if (threatening && lastThreat !== opponent.stateSerial) {
      threatSince = frame;
      // Count repeated opening attacks. Later hits in a string are not new approaches.
      if (lastThreat == null) {
        repeats = lastOpening === opponent.state ? Math.min(5,repeats+1) : 0;
        lastOpening = opponent.state;
      }
      lastThreat = opponent.stateSerial;
    } else if (!threatening) lastThreat = null;
    const punished = threatening && frame - threatSince >= 23 && frame-lastHurt > 22;
    // A retreating roll can leave a full screen to cross before the next attack.
    // Roll toward a grounded opponent when the same floor supports the whole roll.
    if (!lord && (self.state.startsWith('RSI_DAMAGE_DOWN_') || self.state === 'RSI_DAMAGE_AIR_DOWN_LANDING') &&
        self.grounded && opponent.grounded && !protectedTarget && !opponent.superArmor &&
        self.lineId != null && self.lineId === opponent.lineId && Math.abs(dy) < 55 && Math.abs(self.z - opponent.z) < 60 &&
        gap >= 245 && gap <= 1800 && hasRoomToRoll(self, map, sign)) {
      breakHeld = false;
      return [forward];
    }
    if (self.state.startsWith('RSI_DAMAGE_DOWN_')) {
      breakHeld = false;
      if (lord && paidRiseSerial === self.stateSerial && self.grounded && opponent.grounded &&
          self.lineId != null && self.lineId === opponent.lineId && !opponent.superArmor && !protectedTarget &&
          opponent.skillId == null && gap >= 245 && gap <= 625 && Math.abs(dy) < 55 && Math.abs(self.z-opponent.z) < 55 &&
          !hasRoomToRoll(self,map,-sign) && hasRoomToRoll(self,map,sign)) {
        const floor = map?.lines?.find(line=>line.lineId === self.lineId);
        if ([0,'LT_NORMAL','LINE_TYPE.LT_NORMAL'].includes(lineType(floor)) &&
            Math.abs(floor.end[1]-floor.start[1]) <= 8 && Math.abs(floor.end[2]-floor.start[2]) <= 35) {
          // Keep the roll's rise protection when the outward direction ends at a ledge.
          return [forward];
        }
      }
      if (opponent.superArmor) return armorRetreatKeys(self, opponent, map, previous);
      return gap < 165 && aligned ? tap('X') : tap(away);
    }
    // A spike can be picked up before it lands. Releasing Z here loses the
    // accumulated break charge even if the next hit keeps the string going.
    const exposedSpike = self.state === 'RSI_DAMAGE_AIR_DOWN' && !self.grounded &&
        !self.invincible && !(self.forceInvincible > 0) && !self.knockdown?.activated;
    if (self.manaBreak.pendingDown || self.manaBreak.active || (down(self.state) && !exposedSpike)) return [];
    const spike=frozenDrop?.keys(self,opponent,events,map,frame,previous);
    if (spike!=null) return spike;
    const runToJab=lowFreeze?.keys(self,opponent,map,frame,previous,advantage);
    if (runToJab!=null) return runToJab;
    const reserve = self.manaBreak.minimumCharge, hp = self.hp / self.hpMax;
    // Raven can renew awakening as LK jumps up to a waiting blade.
    // Cover the ascent while Iron Body still leaves a full break in reserve.
    if (lord && opponent.professionId==='RF' && self.state==='RSI_DASH' && self.grounded &&
        opponent.grounded && opponent.state==='RSI_WAIT' && self.lineId!=null &&
        opponent.lineId!=null && opponent.lineId!==self.lineId && dy>=215 && dy<=265 &&
        Math.abs(self.z-opponent.z)<=35 && facing && gap>=285 && gap<=405 &&
        !self.superArmor && !self.invincible && hp>=.65 && !self.awakening?.remaining &&
        opponent.awakening?.orbs>0 && opponent.awakening?.remaining>0 &&
        !opponent.superArmor && !opponent.invincible && self.mp>=reserve+50 && self.mp<reserve+100) {
      const armor=cast(self,'ironBody',reserve,50);
      if (armor) return armor;
    }
    const edgeDrop=dashDrop?.keys(self,opponent,events,map,frame,previous);
    if (edgeDrop!=null) return edgeDrop;
    const drillExitKeys=drillExit?.follow(self,opponent,map,frame,previous);
    if (drillExitKeys!=null) return drillExitKeys;
    if (lord && self.state.startsWith('ESSI_SI_P_ESK_AUTO_GUARD')) {
      const roll=guardEscape(self,opponent,map,previous,skillAvailability);
      if (roll) {
        drillExit.arm(self,opponent,frame);
        guardRollAt=frame;
        breakHeld=false;
        return roll;
      }
    }

    // Roll crosses the attacker. Keep the outward dash over a joined
    // crest while the armored pursuer is behind us. Turning at the seam
    // loses a full dash start to the next slash.
    if (lord && frame-guardRollAt<=105 && self.state==='RSI_DASH' && self.grounded &&
        self.facing===-sign && self.vx*self.facing>650 && !self.superArmor && !self.invincible &&
        !(self.hitStop>0 || self.worldStop>0 || self.inputLock>0 || self.buffControls?.inputBlock ||
          self.buffControls?.dashBlock || self.knockdown?.activated) &&
        opponent.grounded && opponent.superArmor && opponent.facing===self.facing &&
        gap>=315 && gap<=475 && Math.abs(dy)<=105 && Math.abs(self.z-opponent.z)<=25) {
      const run=retreatLane(map,self,-sign),trail=retreatLane(map,self,sign);
      if (run?.reach>=800 && [...(trail?.lines??[])].some(l=>l.lineId===opponent.lineId)) {
        if (opponent.professionId==='LK' && opponent.skillId==null && run.local<245 &&
            ['RSI_DASH','RSI_WALK','ESSI_SWORD_WAIT','RSI_WAIT'].includes(opponent.state)) return [away];
        if (opponent.professionId==='GM' && opponent.skillId===28219 &&
            opponent.state==='ESI_SI_A_EL_RUSHING_SWORD' && opponent.animationTime<=1/60 &&
            !previous.includes('UP') && !(self.canNotJumpTime>0)) return [away,'UP'];
      }
    }
    if (!lord && advantage?.paid && !advantage.protected && !advantage.groundFire) {
      const jab=gmJabReturningRaven(self,opponent,map,sign,gap,dy,previous);
      if (jab) {
        if (jab.includes('Z')) returningJabAt=frame;
        return jab;
      }
    }
    // After a high catch, waiting for Raven to touch down misses the ZZ window.
    // Power Break pulls him back from the edge and leaves room for the next string.
    if (!lord && frame-returningJabAt===10 && self.state==='RSI_COMBO_Z' &&
        self.stateSerial===contactSerial && self.grounded && facing && !protectedTarget &&
        !opponent.grounded && opponent.lastTouchLineId===self.lineId && groundedStagger &&
        !opponent.superArmor && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        gap<=180 && dy>=95 && dy<=180 && opponent.vy<0 && Math.abs(self.z-opponent.z)<=30 &&
        self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0) {
      if (!opponent.buffs.some(buff=>[237,249].includes(buff.templateId))) {
        const debuff=cast(self,'powerBreak',reserve,40);
        if (debuff) return debuff;
      }
      return tap('Z');
    }
    const upperKeys=shelfIntercept?.keys(self,opponent,map,frame,previous,advantage);
    if (upperKeys) return upperKeys;
    // X Crash can freeze the approach before a late roll becomes safe.
    // On a connected uphill lane, use Mortal Blow while Raven is still
    // running into its reach. Do not spend again after a paid response.
    if (lord && advantage?.paid && !advantage.protected && !advantage.groundFire &&
        advantage.budget>=Math.min(100,advantage.paid/2) && hp>.4 && self.state==='RSI_DASH' &&
        facing && !self.superArmor && !self.invincible && !(self.forceInvincible>0) &&
        opponent.professionId==='RF' && opponent.mp>=80 && !(opponent.cooldowns?.[xCrash]>0) &&
        opponent.loadout?.some(s=>s?.skillId===xCrash) && !opponent.superArmor && !protectedTarget &&
        opponent.skillId==null && opponent.facing===-sign && opponent.vx*sign< -400 &&
        (opponent.state==='RSI_WALK' || opponent.state==='RSI_DASH') &&
        gap>=690 && gap<=(opponent.state==='RSI_DASH' || self.vx*sign<=500?935:835) &&
        (dy>=30 && dy<=150 || self.lineId===opponent.lineId && Math.abs(dy)<=8 && opponent.state==='RSI_DASH') &&
        Math.abs(opponent.z-self.z)<35 && sharesGroundLane(self,opponent,map,4)) {
      const stop=cast(self,'mortal',hp<=.5?reserve:60,100);
      if (stop) return [forward,...stop];
    }
    const dashReply=paidDashReply(self,opponent,map,advantage);
    if (dashReply==='outwardJump' && !previous.includes('UP')) {
      lungeAt=frame;
      return [away,'UP'];
    }
    if (lord && frame-lungeAt<=45) {
      const landing=paidLungeLanding(self,opponent,advantage,frame-lungeAt);
      if (landing!==null) {
        if (landing.length) lungeAt=-Infinity;
        return landing.length && previous.includes('Z') ? [] : landing;
      }
    }
    if (dashReply==='jump' && !previous.includes('UP')) return ['UP'];
    if (dashReply==='counter' || dashReply==='dodge') {
      const guard=cast(self,dashReply,reserve,Math.min(20,advantage.budget));
      if (guard) return [forward,...guard];
      if (!(self.canNotJumpTime>0) && !previous.includes('UP')) return ['UP'];
    }
    if (lord && advantage?.paid && opponent.professionId==='LK' && !advantage.groundFire &&
        self.grounded && self.facing===sign && self.superArmor && !self.invincible && self.skillId==null &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') &&
        opponent.state==='RSI_JUMP_DOWN' && !opponent.grounded && !opponent.superArmor &&
        opponent.lastTouchLineId===self.lineId && opponent.skillId==null && gap<240 &&
        dy>0 && dy<=205 && Math.abs(self.z-opponent.z)<25 && retreatLane(map,self,sign)?.reach>=420) {
      if (dy<=125 && gap<=155 && opponent.forceInvincible<=7/60) return [forward,'Z'];
      return gap>95 || self.state==='RSI_WALK' && previous.includes(forward) ? [forward] : [];
    }
    const dropReply=lord && paidDropReply(self,opponent,map,advantage);
    if (dropReply) {
      const keys=cast(self,dropReply,reserve,advantage.budget);
      if (keys) return keys;
    }
    const protectedDrill=lord ? lkPaidDrillRoll(self,opponent,map,events,advantage,cast) : null;
    if (protectedDrill) return protectedDrill;
    const landingRoll = ()=>cast(self,'roll',hp <= .32 ? reserve : 0,15);
    const drillRoll = ravenLandingRoll?.drillKeys(self,opponent,events,map,frame,advantage,landingRoll);
    if (drillRoll != null) return drillRoll;
    if (lord && !advantage && lkCanContestDrill(self,opponent,map,gap)) {
      const cut = cast(self,'sonic',reserve,100);
      if (cut) return facing ? cut : [forward,...cut];
      if (hasDrillRollLanding(self,map,sign)) {
        const roll = landingRoll();
        if (roll) return facing ? roll : [forward,...roll];
      }
    }
    const rollAtLanding = ravenLandingRoll?.keys(self,opponent,events,map,frame,advantage,landingRoll);
    // Wind Slicer can hit a groggy enemy one tick before standing Z,
    // allowing Weapon Crash between the two hits. X keeps them together.
    if (lord && !advantage && opponent.professionId==='RF' && self.state==='RSI_WAIT' &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        facing && gap<=110 && Math.abs(dy)<20 && Math.abs(self.z-opponent.z)<30 &&
        opponent.state==='RSI_DAMAGE_GROGGY' && opponent.skillId==null && opponent.mp>=30 &&
        !(opponent.cooldowns?.[weaponCrash]>0) && !opponent.invincible && !opponent.superArmor &&
        !(opponent.forceInvincible>0) && !(self.canNotAttackTime>0) && !(self.inputLock>0) &&
        !self.buffControls?.inputBlock && self.hitStop<=0 && self.worldStop<=0 &&
        sonicStunSerial!=null && sonicStunSerial===opponent.stateSerial) return tap('X');
    // After a confirmed Auto Guard Roll, turn back into the stagger or
    // punish a missed running slash before spending 50 MP on a cleanse.
    // Annihilation can burst during the second string of standing jabs.
    const coverBurst=opponent.wayOfSword?.state===-2 && contacts>=5 &&
      self.state==='RSI_COMBO_ZZZ' && self.animationTime>=.1;
    const spentRun=opponent.state==='RSI_DASH_COMBO_Z' && opponent.animationTime>=.55 && gap<=120;
    const holdArmor=lord && !coverBurst && frame-rollStamp<=180 && lastHurt<rollStamp &&
      self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
      !opponent.superArmor && !protectedTarget && !self.superArmor && Math.abs(dy)<40 && gap<330 &&
      (groundedStagger || spentRun);
    if (holdArmor && rollStamp===lastHit && !self.hitStop && !self.worldStop &&
        !self.inputLock && !self.buffControls?.inputBlock && !self.canNotAttackTime) {
      if (self.state==='RSI_WAIT' && !facing)
        return gap>160 && previous.includes(forward) ? [] : [forward];
      if (self.state==='RSI_WALK' && facing && spentRun) return tap('Z');
    }
    // A guard can be armed on the first hit. The initial dash Z cannot
    // clear an already queued second strike with the backwards input.
    if (holdArmor && groundedStagger && self.state==='RSI_DASH_COMBO_Z' &&
        frame===lastHit && contactSerial===self.stateSerial && opponent.mp>=100 &&
        !opponent.buffs.some(buff=>buff.templateId===238)) return [];
    // While healthy but below the break reserve, save the cleanse for
    // contact. Iron Body can expire before the next exchange at long range.
    const saveCleanse = holdArmor || hp >= .65 && self.mp < reserve && (gap > 490 || Math.abs(dy) > 360);
    if (lord && !saveCleanse && !advantage?.protected && (!opponent.superArmor || self.state.startsWith('RSI_DAMAGE_')) &&
        self.grounded && self.manaBreak.charge === 0 &&
        self.buffs.some(buff => buff.sourceActorId === opponent.id && enemyBreakDebuffs.has(buff.templateId)) &&
        !self.buffs.some(buff => buff.templateId === 18)) {
      // Destruction's armor can overlap Iron Body, but only Iron Body removes the debuff.
      const armor = cast(self, 'ironBody', hp <= .32 ? reserve : 0);
      // Keep steering through the cleanse after dash ZZZ crosses Raven.
      // Turning a frame later can put the standing Z outside the stagger.
      if (armor && self.state==='RSI_WAIT' && !facing && previous.includes(forward) &&
          dashThrough?.frame===lastHit && frame-lastHit<=55 && groundedStagger && opponent.grounded &&
          aligned && gap<165) return [forward,...armor];
      if (armor) return armor;
    }
    if (lord && lkTiming.anticipateCrash(self,opponent)) {
      breakHeld=true;
      return ['Z'];
    }
    if (lord && ravenBreakSerial!=null && ravenBreakSerial===opponent.stateSerial &&
        (holdThroughDrillGuard(self,opponent) || lkTiming.braceAfterLanding(self,opponent))) {
      breakHeld=true;
      return ['Z'];
    }
    if (self.state.startsWith('RSI_DAMAGE_') || self.buffControls?.inputBlock ||
        (breakHeld && frame-lastHurt < 16 && threatening && gap < 230)) {
      // Impact Smash blocks ordinary Mana Break. Its second strike and the
      // next sword command can still trigger Iron Body after a confirmed opener.
      const atCap = self.knockdown?.max > 0 && self.knockdown.now >= self.knockdown.max;
      const incomingGain = opponent.stateSerial === lastStandingJabSerial ? 0 : measuredStandingJabs.get(opponent.state) ?? 0;
      const nearNaturalDown = standingJab && hp > .25 && self.wayOfSword?.state !== -2 &&
          threatening && gap <= 145 && Math.abs(dy) < 55 && Math.abs(self.z-opponent.z) < 45 &&
          sharesGroundLane(self,opponent,map) &&
          !self.superArmor && !self.invincible && !(self.forceInvincible > 0) &&
          /^RSI_DAMAGE_(SMALL|BIG)_(FRONT|BACK)$/.test(self.state) && self.knockdown?.max > 0 &&
          (atCap || incomingGain > 0 && self.knockdown.now + incomingGain >= self.knockdown.max);
      // A jab that fills the gauge can still stagger. Keep charging until
      // a subsequent standing jab can knock the defender down for free.
      if (nearNaturalDown && atCap) {
        breakHeld = false;
        return [];
      }
      const inSwordRange = knightFollowup && facing && opponent.facing === -sign && aligned && gap < 270;
      const counterFollowup = (inSwordRange || hp <= .25 && (incomingFollowup || drillFollowup)) && self.manaBreak.charge === 0 && !self.invincible;
      if (!nearNaturalDown && !lord && self.wayOfSword?.state !== -2 && !self.superArmor && !self.buffs.some(buff => buff.templateId === 238) &&
          (counterFollowup || (underPressure && hp > .25 && threatening && gap < 225))) {
        const armor = cast(self,'ironBody');
        if (armor) {
          breakHeld = false;
          return armor;
        }
      }
      if (self.buffControls?.manaBreakBlock || self.manaBreak.noDetonation) breakHeld = false;
      else if ((!lord && self.wayOfSword?.state === -2) || hp <= .25 || (lord && hp<=.30 && self.state==='RSI_DAMAGE_GROGGY' && self.mp>=reserve) ||
          (lord && ravenBreakSerial!=null && ravenBreakSerial===opponent.stateSerial &&
            lkCanStartDuringDrill(self,opponent,gap)) ||
          protectBlue(self,opponent) || self.mp >= Math.max(reserve,self.mpMax*(hp > .55 ? .60 : .45)) ||
          upcomingJab ||
          (lord && (lkTiming.holdOnLanding(self,opponent,frame,map) || anticipateWeaponCrash(self,opponent))) ||
          ((!lord || opponent.state==='RSI_DASH_COMBO_X') && anticipateKnightFollowup(self,opponent))) breakHeld = true;
      if (breakHeld && previous.includes('Z') &&
          (breakRetap.release(self,opponent,map,frame) ||
           retapWeaponCrashCore(self,opponent) || retapAirBreak(self,opponent,map) ||
           (lord ? lkTiming.release(self,opponent,frame,map) : retapGmBreak(self,opponent,map)))) return [];
      // Keep the hold decision armed for the next sample.
      if (lord && breakHeld && previous.includes('Z') && ravenBreakSerial != null &&
          ravenBreakSerial === opponent.stateSerial && lkCanRetapRavenBreak(self,opponent,map,gap)) {
        // A later Drill pulse must not reset the hold covering a
        // funded skill cancel. Both decisions use the same cooldown.
        if (opponent.skillId===megaDrill) breakRetap.markRelease(frame);
        ravenBreakSerial = null;
        return [];
      }
      if (breakHeld && openingPulse.release(self,opponent,frame)) return [];
      return breakHeld ? openingPulse.hold(self,opponent,frame) : [];
    }
    breakHeld = false;
    if (free.has(self.state) && self.hitStop<=0 && self.worldStop<=0 && self.inputLock<=0) {
      const crossing = navigation.portalKeys(self,opponent,map,previous);
      if (crossing !== null) return crossing;
    }
    if (lord) {
      const roll=rollThroughRavenSlash(self,opponent,map,cast);
      if (roll) return roll;
    }
    const castEscape=swordRavenCastEscape(self,opponent,map,events,cast);
    if (castEscape) return castEscape;
    // Sonic Blade and Mortal Blow begin visibly before applying their screen
    // stop. Use the legal movement window while the defender is still free.
    const sonicStop = opponent.skillId === skills.LK.sonic;
    if (!advantage && threatening && opponent.professionId === 'LK' &&
        (sonicStop || opponent.skillId === skills.LK.mortal) && opponent.animationTime <= .13 &&
        self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
        Math.abs(dy) < 55 && Math.abs(self.z-opponent.z) < 75 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && free.has(self.state)) {
      if (!lord && events.some(event => event.type === 'skillStarted' && event.actorId === opponent.id &&
          event.skillId === opponent.skillId)) {
        const ordinaryReach = sonicStop ? gap >= 195 && gap <= 475 : gap >= 300 && gap <= 860;
        const retreatDodge = !sonicStop && gmCanDodgeMortalDuringRetreat(self,opponent,map,sign,gap);
        if (ordinaryReach || retreatDodge) {
          const dodge = cast(self,'dodge',hp <= .32 ? reserve : 0,retreatDodge ? 0 : Infinity);
          if (dodge) return dodge;
        }
      }
      if (lord && sonicStop && !facing && gap >= 435 && gap <= 548) {
        const floor = map?.lines?.find(line => line.lineId === self.lineId);
        const edge = floor && (sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]));
        if (Number.isFinite(edge) && (self.x-edge)*sign >= 140) return [away];
      }
    }
    // Roll on the first visible cast sample. Waiting for the freeze loses the
    // input window, and a dash or jump at this distance can take both strikes.
    if (lord && !advantage && threatening && opponent.professionId === 'GM' && opponent.skillId === skills.GM.dive &&
        self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
        facing && gap >= 235 && gap <= 550 &&
        Math.abs(dy) < 35 && Math.abs(opponent.z-self.z) < 35 && !self.superArmor &&
        !self.invincible && !(self.forceInvincible > 0) && self.hitStop <= 0 && self.worldStop <= 0 &&
        self.inputLock <= 0 && events.some(event => event.type === 'skillStarted' &&
          event.actorId === opponent.id && event.skillId === skills.GM.dive)) {
      const floor = map?.lines?.find(line => line.lineId === self.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
          Math.abs(floor.end[2]-floor.start[2]) <= 35 && (self.mp >= reserve || hp <= .28)) {
        const runningIn = self.state === 'RSI_DASH' && self.vx*sign > 0 && gap >= 390;
        const rearEdge = sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
        const cornered = (self.state === 'RSI_WAIT' || self.state === 'ESSI_SWORD_WAIT') &&
          gap <= 385 && (self.x-rearEdge)*sign < 135;
        if (runningIn || cornered) {
          const roll = cast(self,'roll',self.mp >= reserve ? reserve : 0,15);
          if (roll) return roll;
        }
      }
    }
    // Dodge and Slash applies protection before Critical Dive can freeze movement.
    // At low health, pay for the dodge if a Mana Break is unaffordable.
    const emergencyDiveDodge = hp <= .28 && self.mp < reserve && self.state === 'RSI_DASH' &&
        !self.superArmor && !advantage && gap >= 240 && gap <= 525;
    const frontalDiveDodge = !lord && !advantage && facing && !self.superArmor && hp > .55 &&
        self.state === 'RSI_DASH' && self.animationTime <= .05 && Math.abs(self.vx) <= 150 &&
        self.mp >= reserve && gap >= 400 && gap <= 525 &&
        events.some(event=>event.type === 'skillStarted' && event.actorId === opponent.id && event.skillId === ids.dive);
    if (!lord && opponent.professionId === 'GM' && opponent.skillId === ids.dive &&
        threatening && opponent.animationTime <= .045 && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId &&
        (emergencyDiveDodge || frontalDiveDodge || !facing && gap >= 345 && gap <= 560) &&
        Math.abs(dy) < 35 && Math.abs(opponent.z-self.z) < 35 &&
        !self.invincible && !(self.forceInvincible > 0) && self.hitStop <= 0 && self.worldStop <= 0 &&
        self.inputLock <= 0 && free.has(self.state)) {
      // A single 20-MP dodge can protect both stages while the dash has yet to gain speed.
      const dodgeReserve = emergencyDiveDodge ? 0 : frontalDiveDodge ? Math.max(0,reserve-20) : Math.min(reserve,self.mp);
      const dodge = cast(self,'dodge',dodgeReserve,20);
      if (dodge) return dodge;
    }
    if (!lord && !advantage) {
      if (gmCanHopBeforeMegaDrill(self,opponent,map,previous)) return ['UP'];
      if (gmCanSteerAfterDrillHop(self,opponent,previous)) return [away];
    }
    if (!lord && gmCanDodgeRisingJavelin(self,opponent,map)) {
      const dodge = cast(self,'dodge',0,20);
      if (dodge) return [away,...dodge];
      const cover = cast(self,'sonic',0,100);
      if (cover) return cover;
    }
    if (!lord && !advantage && gmCanDodgeMegaDrill(self,opponent,map)) {
      const dodge = cast(self,'dodge',hp <= .32 ? reserve : 0,20);
      if (dodge) return dodge;
    }
    // Jump over a committed armored dash slash when LK is gaining on GM.
    if (!lord && opponent.professionId === 'LK' && opponent.superArmor &&
        opponent.skillId == null && opponent.state === lkDashZ && opponent.animationTime <= .045 &&
        self.grounded && opponent.grounded && !self.superArmor &&
        opponent.facing === -sign && opponent.vx*sign < -900 &&
        self.lineId != null && self.lineId === opponent.lineId &&
        Math.abs(dy) < 30 && Math.abs(self.z-opponent.z) < 35 && self.canNotJumpTime <= 0 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !previous.includes('UP')) {
      const floor = map?.lines?.find(line=>line.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
          Math.abs(floor.end[2]-floor.start[2]) <= 35) {
        const paidRiseChase = advantage?.paid && gap >= 225 && gap <= 360;
        // Annihilation supplies a free burst if LK can sustain the pressure.
        // Keep the grounded retreat when that escape is already available.
        const fasterPursuit = !advantage && self.wayOfSword?.state !== -2 &&
          previous.includes(away) && (self.vx-opponent.vx)*sign >= 150 && gap >= 305 && gap <= 410;
        if (!facing && self.state === 'RSI_DASH' && self.vx*sign < -600 && (paidRiseChase || fasterPursuit) &&
            staysOnDashClashFloor(self,map,floor,.50,280)) return [away,'UP'];
        // From a standstill, a retreat tap can start a dash and swallow Up.
        // Jump first and let the armored slash run under the landing lane.
        if (facing && advantage?.paid && !advantage.protected && opponent.animationTime <= .01 &&
            ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && Math.abs(self.vx) < 50 &&
            gap >= 220 && gap <= 320 && Math.min(self.x-floor.start[0],floor.end[0]-self.x) >= 140)
          return ['UP'];
        const wall = sign > 0 ? floor.beforeLine : floor.nextLine;
        const edge = sign > 0 ? floor.start[0] : floor.end[0];
        const room = (edge-self.x)*self.facing;
        if (!facing && advantage?.paid && wall === -2 && room >= 0 && room <= 38 && opponent.animationTime <= .01 &&
            ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && gap >= 55 && gap <= 120) return ['UP'];
      }
    }
    // Jump before a protected wakeup rise can reach the dash lane.
    if (protectedClimbHop) {
      if (!self.grounded && ['RSI_DASH_JUMP','RSI_JUMP_UP','RSI_JUMP_DOWN'].includes(self.state) &&
          frame <= protectedClimbHop.until && self.vy >= -500 && self.hitStop <= 0 &&
          self.worldStop <= 0 && self.inputLock <= 0) return [protectedClimbHop.key];
      protectedClimbHop = null;
    }
    if (!lord && !advantage && gmCanHopAwayFromProtectedClimb(self,opponent,map,sign,gap,dy,previous)) {
      protectedClimbHop = {key:away,until:frame+36};
      return [away,'UP'];
    }
    // The defender can still be protected when its wakeup dash starts.
    // Jump as the strike starts if running cannot clear the hit on this floor.
    if (lord && opponent.professionId === 'LK' && protectedTarget && opponent.skillId == null &&
        opponent.state === lkDashZ && opponent.animationTime > 0 && opponent.animationTime <= .025 &&
        opponent.facing === -sign && opponent.vx*sign < -600 && self.facing === -sign &&
        self.state === 'RSI_DASH' && self.grounded && opponent.grounded && !self.superArmor &&
        self.lineId != null && self.lineId === opponent.lineId && gap >= 200 && gap <= 320 &&
        Math.abs(dy) < 45 && Math.abs(self.z-opponent.z) < 35 && !(self.canNotJumpTime > 0) &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && !previous.includes('UP')) {
      const floor = map?.lines?.find(line=>line.lineId === self.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
          Math.abs(floor.end[2]-floor.start[2]) <= 35) {
        const outwardEdge = sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
        if ((self.x-outwardEdge)*sign >= 620) return [away,'UP'];
      }
    }
    // A landing dash carries the previous jump's speed into reach of a grounded skill.
    // Take a short outward hop before committing to a slash at low health.
    if (retreatHop && !self.grounded && self.lastTouchLineId === retreatHop.floor && frame <= retreatHop.until &&
        ['RSI_DASH_JUMP','RSI_JUMP_UP'].includes(self.state) && self.hitStop <= 0 &&
        self.worldStop <= 0 && self.inputLock <= 0) return [retreatHop.key];
    retreatHop = null;
    if (!lord && !advantage && gmCanHopAwayBeforeRavenRollEnds(self,opponent,map,previous)) {
      retreatHop = {floor:self.lineId,until:frame+25,key:away};
      return [away,'UP'];
    }
    if (cleanMirror && hp <= .25 && self.mp < reserve && opponent.mp >= 90 &&
        self.state === 'RSI_DASH' && self.animationTime <= .008 && self.grounded &&
        opponent.grounded && opponent.state === 'RSI_WALK' && self.lineId != null &&
        self.lineId === opponent.lineId && self.facing === sign && opponent.facing === -sign &&
        self.vx*sign >= 1150 && opponent.vx*sign < -420 && gap >= 375 && gap <= 485 &&
        Math.abs(dy) < 35 && Math.abs(opponent.z-self.z) < 35 &&
        self.canNotJumpTime <= 0 && previous.includes(forward) && !previous.includes('UP')) {
      const floor = map?.lines?.find(line=>line.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
          Math.abs(floor.end[2]-floor.start[2]) <= 35) {
        const edge = sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
        if ((self.x-edge)*sign >= 280) {
          retreatHop = {floor:self.lineId,until:frame+3,key:away};
          return [away,'UP'];
        }
      }
    }
    // Air Z can interrupt GM's heavy swing before the fighters finish crossing.
    if (lord && !advantage?.protected && !advantage?.cautious && opponent.professionId === 'GM' && !protectedTarget && !opponent.superArmor &&
        !self.grounded && !opponent.grounded && !self.superArmor && self.lastTouchLineId != null &&
        self.lastTouchLineId === opponent.lastTouchLineId && !self.downForce &&
        self.state === 'RSI_JUMP_UP' &&
        opponent.state === 'RSI_JUMP_COMBO_X' && opponent.skillId == null && opponent.animationTime <= .03 &&
        facing && opponent.facing === -sign && self.vx*sign >= 400 && opponent.vx*sign <= -400 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0 && self.canNotAttackTime <= 0 &&
        gap >= 50 && gap <= 110 && Math.abs(dy) <= 115 && Math.abs(self.z-opponent.z) < 35 && !previous.includes('Z')) {
      const atContact = dy + (opponent.vy-self.vy) * (4/60);
      if (Math.abs(atContact) <= 95 && Math.abs(atContact) < Math.abs(dy)) return ['Z'];
    }
    const rfSpacingKeys = rfSpacing?.keys(self,opponent,map,frame,previous,advantage);
    if (rfSpacingKeys!=null) return rfSpacingKeys;
    const jumpKeys = standupJump?.keys(self,opponent,map,frame,previous,advantage);
    if (jumpKeys!=null) return jumpKeys;
    const rearShelfKeys = rearShelf?.keys(self,opponent,map,frame,previous,advantage);
    if (rearShelfKeys!=null) return rearShelfKeys;
    const pinnedKeys = pinnedRaven?.keys(self,opponent,map,frame,previous,advantage);
    if (pinnedKeys!=null) return pinnedKeys;
    const crossing = rollShelf?.follow(self,opponent,frame,previous);
    if (crossing!=null) return crossing;
    const climbEscape = threatenedClimb?.keys(self,opponent,map);
    if (climbEscape != null) return climbEscape;
    if (!lord && !advantage && opponent.professionId === 'GM' && opponent.skillId === ids.charge &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0) {
      // Walk on the lower deck until the moving charge passes overhead. A
      // second tap starts a dash that stays directly in front of its descent.
      if (lowerChargeWalk?.floor === self.lineId && self.grounded && frame <= lowerChargeWalk.until &&
          ['RSI_WALK','RSI_JUMP_LANDING'].includes(self.state) && dy >= 125 &&
          Math.abs(self.z-opponent.z) <= 35 && (sign === lowerChargeWalk.toward || gap < 50)) return [away];
      lowerChargeWalk = null;
      if (lowerDeckBelowCharge(self,opponent,map,sign,gap,dy)) {
        lowerChargeWalk = {floor:self.lineId,toward:sign,until:frame+29};
        return [away];
      }
    } else lowerChargeWalk = null;
    const rushEscape = advantage?.paid ? paidRushEscape.keys(self,opponent,map,frame,previous) : null;
    if (rushEscape !== null) return rushEscape;
    if (springKeys != null && opponent.superArmor) return springKeys;
    const springExit=springRetreat?.keys(self,opponent,map,frame,previous);
    if (springExit!=null) return springExit;
    const escape = armorRetreatKeys(self, opponent, map, previous, lord ? () =>
      cast(self,'roll',Math.max(hp <= .32 ? reserve : 0, advantage ? self.mp-advantage.budget : 0))?.[0] : undefined);
    const rebound=slopeRebound?.keys(self,opponent,map,frame,previous,escape);
    if (rebound!=null) return rebound;
    const exit=standoffExit?.keys(self,opponent,map,frame,previous,escape,
      ()=>cast(self,'roll',Math.max(reserve,advantage?self.mp-advantage.budget:0)));
    if (exit!=null) return exit;
    const duelKeys=armorStandoff.keys(self,opponent,map,frame,previous,escape);
    if (duelKeys!==null) return duelKeys;
    const runKeys=armorRun.keys(self,opponent,map,frame,previous,escape);
    if (runKeys!==null) return runKeys;
    const hop=armorJump.keys(self,opponent,map,frame,previous,escape);
    if (hop!==null) return hop;
    const movement=knightSteps?.keys(self,opponent,map,frame,previous,escape);
    if (movement!=null) return movement;
    if (escape !== null) {
      if (!lord && !escape.length) return armorFootwork.keys(self,opponent,map,frame,previous,advantage) ?? escape;
      return escape;
    }
    // Leave room for a weaker or noncritical hit when committing another payment.
    const finishable = frame - lastHit <= 34 && opponent.hp <= lastContactDamage * .7;
    const nearCap = self.mpMax - self.mp <= 20;
    const captured = !opponent.superArmor &&
        (groundedStagger || opponent.state === 'RSI_DAMAGE_GROGGY' || opponent.state.startsWith('RSI_DAMAGE_AIR'));
    if (lord && (self.state === lkDashZ || self.state === lkDashZCharge)) {
      if (self.state === lkDashZ && lkPushSerial === self.stateSerial) return [];
      const tradeLane = !advantage?.protected && !advantage?.cautious && !protectedTarget && !captured &&
          !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated && facing &&
          self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId &&
          Math.abs(dy) < 55 && Math.abs(opponent.z-self.z) < 45;
      const incomingCommand = threatening && opponent.skillId == null && opponent.animationTime <= .28;
      if (self.state === lkDashZCharge) {
        // Held X supplies armor while the native charge waits. Release into
        // the push once it absorbs a hit or the other fighter backs out.
        return tradeLane && gap <= 345 && frame-lastHurt > 1 && self.animationTime < .32 &&
            (incomingCommand || self.animationTime < .1) ? ['X'] : [];
      }
      if (previous.includes('X')) return tradeLane ? ['X'] : [];
      // Let the first Z resolve before choosing its X follow-up. A staggered
      // fighter gives us an ordinary Z string, so save the charge for a trade.
      if (tradeLane && incomingCommand && gap <= 275 && !self.superArmor && hp > .25 &&
          self.animationTime >= .27 && self.animationTime < .36 &&
          self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0) return ['X'];
    }
    if (!lord && self.skillId === ids.charge && self.state.startsWith('ESI_A_SGM_DRASTIC_CHARGE_')) {
      if (self.state.endsWith('_END')) return [];
      const key = SKILL_SLOT_KEYS[slotFor(self,'charge')];
      // Hold through startup and the compulsory part of the loop. Release on
      // the first actionable tick if the opponent has escaped or reached a ledge.
      if (self.state.endsWith('_START') || self.sourceElesisSkills.loopTime + 1/60 < DRASTIC_CHARGE_MIN_LOOP_SECONDS) return [key];
      if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return previous.includes(key) ? [key] : [];
      if (gmPitRoom(self,map)<gmChargeBrake) return [];
      // The loop still charges for the tick that consumes a release.
      if (advantage?.protected || hp <= .32 && self.mp - 2 * DRASTIC_CHARGE_MP_PER_SECOND / 60 < reserve) return [];
      const atLedge = chargeHits > 0 && facing && aligned && !protectedTarget && !opponent.superArmor &&
          opponent.grounded && groundedStagger && chargeNearDrop(opponent,self.facing,map);
      const finishCharge = (chargeHits > 0 && !nearCap && !finishable) || (underPressure && chargeHits >= 2) || atLedge;
      return !finishCharge && facing && aligned && !protectedTarget ? [key] : [];
    }
    // While an awakened Raven is crossing the shelf overhead the
    // approach is visible but LK is still frozen. Start the normal Z
    // hold early enough to cover ZZXX. Never reset a live gauge.
    if (lord && self.worldStop>4/60 && self.worldStop<=.42 &&
        self.sourceStopQueues?.world?.at(-1)?.sourceId===opponent.id &&
        self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
        self.hp>=self.hpMax*.75 && self.mp>=Math.max(self.mpMax*.6,reserve+65) &&
        !self.hitStop && !self.invincible && !self.superArmor && !self.forceInvincible &&
        !self.manaBreak.charge && !self.manaBreak.active && !self.manaBreak.pendingDown &&
        !self.manaBreak.noDetonation && !self.buffControls?.manaBreakBlock &&
        opponent.professionId==='RF' && opponent.awakening?.remaining>2 &&
        opponent.skillId==null && !opponent.hitStop && !opponent.worldStop &&
        self.facing===opponent.facing && !facing && Math.abs(self.z-opponent.z)<25) {
      const dir=opponent.facing, rise=opponent.y-self.y;
      if (opponent.state==='RSI_WALK' && opponent.grounded && opponent.vx*dir>400 &&
          gap>=150 && gap<=220 && (previous.includes('Z') || gap>=210 && self.worldStop>=.34) &&
          rise>=225 && rise<=255 && map?.lines) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const top=surfaceBelow(map,self.x,self.y+380,self.z,25);
        const edge=dir>0?'end':'start';
        const down=top?.nativeFields?.CAN_DOWN;
        if (normalFloor(floor) && normalFloor(top) && top.lineId===opponent.lineId &&
            ![false,0,'FALSE'].includes(down?.symbol??down?.$symbol??down) &&
            surfaceBelow(map,opponent.x,opponent.y,opponent.z,25)===floor &&
            Math.abs(top.start[1]-top.end[1])<8 && Math.abs(floor.start[1]-floor.end[1])<8 &&
            Math.abs(top[edge][0]-floor[edge][0])<2 &&
            (dir>0?top.nextLine:top.beforeLine)===-2 &&
            (top[edge][0]-self.x)*dir>=250 && (top[edge][0]-self.x)*dir<=320) return ['Z'];
      }
      if (previous.includes('Z') && self.manaBreak.holdIntent?.z>0 &&
          (opponent.state==='RSI_JUMP_DOWN' || opponent.state==='RSI_JUMP_COMBO_Z') &&
          gap<=185 && rise>0 && rise<=220 && opponent.vy<=0 && opponent.vx*dir>0) return ['Z'];
    }

    if (self.hitStop > 0 || self.worldStop > 0 || self.inputLock > 0) return [];
    if (drop.recovering()) return dropKeys;
    if (free.has(self.state)) {
      const recovery = navigation.recoveryKeys(self,opponent,map);
      if (recovery !== null) return recovery;
    }
    if (!lord && advantage?.paid && !advantage.groundFire) {
      const intercept=gmMeetLkAboveLip(self,opponent,map,sign,gap,previous);
      if (intercept) return intercept;
    }
    const frozenTurn=ravenTurnCatch?.follow(self,opponent,map,previous,frame);
    if (frozenTurn!=null) return frozenTurn;
    if (rollAtLanding != null) return rollAtLanding;
    if (juggleKeys !== null) return juggleKeys;
    if (retreatKeys != null) return retreatKeys;
    if (springKeys != null) return springKeys;
    const reboundKeys=paidRebound?.keys(self,opponent,map,advantage,previous,frame);
    if (reboundKeys!=null) return reboundKeys;
    if (lord && advantage?.paid && !advantage.protected && !advantage.groundFire && !self.superArmor) {
      const catchKeys=lkCatchReturningDrop(self,opponent,map,sign,gap,previous);
      // Do not consume the first Iron Body window while already facing a
      // pursuit. A one-frame delay can let Weapon Crash through after Z.
      if (catchKeys!==null && !(facing && cast(self,'ironBody',Math.max(reserve,self.mp-advantage.budget))))
        return catchKeys;
    }
    if (lord && advantage?.paid && !advantage.groundFire &&
        lkCanArmorRavenPursuit(self,opponent,map,sign,gap)) {
      const armor=cast(self,'ironBody',Math.max(reserve,self.mp-advantage.budget));
      if (armor) return [forward,...armor];
    }
    if (lord && advantage?.paid && !advantage.protected && !advantage.groundFire &&
        canInterceptPaidRavenDrop(self,opponent,map,sign,gap)) {
      // Meet the falling dash before Raven can awaken on the lower deck.
      const impact=cast(self,'impact',Math.max(reserve,self.mp-advantage.budget));
      if (impact) return [forward,...impact];
    }
    const keepFooting = fundedDropHold?.keys(self,opponent,map,frame);
    if (keepFooting != null) return keepFooting;
    if (lowerMirrorRetreat) {
      const sameLane = cleanMirror && self.grounded && self.lineId === lowerMirrorRetreat.floor &&
          (opponent.lineId ?? opponent.lastTouchLineId) === lowerMirrorRetreat.floor &&
          sign === lowerMirrorRetreat.direction && opponent.facing === -sign &&
          gap >= 180 && Math.abs(self.z-opponent.z) <= 25;
      if (sameLane) {
        const descending = !opponent.grounded && opponent.state === 'RSI_DASH_JUMP' && opponent.vy < 0;
        const airSlash = !opponent.grounded && opponent.state === 'RSI_DASH_JUMP_COMBO_Z' &&
            opponent.animationTime < .12;
        const landingDash = opponent.grounded && opponent.state === 'RSI_DASH' &&
            opponent.vx*sign < -650 && opponent.animationTime <= .075;
        if (descending || airSlash || landingDash) return [away];
        if (self.state === 'RSI_WALK' && self.facing === -sign && opponent.grounded &&
            opponent.state === lkDashZ && opponent.animationTime <= .02 &&
            self.canNotJumpTime <= 0 && !previous.includes('UP')) {
          lowerMirrorRetreat = null;
          return [away,'UP'];
        }
      }
      lowerMirrorRetreat = null;
    }
    // A fast descending mirror can cut a grounded dash jab before it becomes
    // active. Take a step back and read whether it slashes or lands first.
    if (cleanMirror && self.mp < 25 && opponent.mp < 25 &&
        gap >= 330 && dy >= 100 && dy <= 145 &&
        self.vx*sign >= 735 && opponent.vx*sign <= -1080 && opponent.vy <= -1450 &&
        lkCanCatchDashLanding(self,opponent,map,sign,gap,dy)) {
      const floor = map.lines.find(line=>line.lineId===self.lineId);
      const rear = sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
      if (Math.abs(floor.start[2]-floor.end[2]) <= 25 && (self.x-rear)*sign >= 260) {
        lowerMirrorRetreat = {direction:sign,floor:self.lineId};
        return [away];
      }
    }
    if (!lord && opponent.professionId === 'GM') {
      const retreat = mirrorAirSlashRetreat;
      if (retreat?.jumpFrame != null) {
        if (!advantage && !protectedTarget && !opponent.superArmor && opponent.skillId == null &&
            frame-retreat.jumpFrame <= 8 && self.state === 'RSI_DASH_JUMP' && !self.grounded && facing &&
            self.lastTouchLineId === retreat.floor && sign === retreat.direction && Math.abs(self.z-opponent.z) < 30 &&
            (opponent.grounded ? opponent.lineId : opponent.lastTouchLineId) === retreat.floor &&
            self.canNotAttackTime <= 0 && self.vy > 1200) {
          if (self.y-retreat.takeoffY >= 165 && dy <= -85 && dy >= -205 &&
              gap >= 65 && gap <= 180 && !previous.includes('Z')) {
            mirrorAirSlashRetreat = null;
            return [forward,'Z'];
          }
          if (opponent.grounded && opponent.state.startsWith('RSI_COMBO_Z')) return [];
          return [forward];
        }
        mirrorAirSlashRetreat = null;
      }
      const visibleAirSlash = !advantage && self.grounded && self.lineId != null &&
          self.lineId === opponent.lastTouchLineId && !opponent.grounded &&
          opponent.state === 'RSI_DASH_JUMP_COMBO_Z' && opponent.skillId == null &&
          Math.abs(self.z-opponent.z) < 30;
      if (visibleAirSlash && mirrorAirSlashRetreat?.serial === opponent.stateSerial &&
          mirrorAirSlashRetreat.floor === self.lineId && mirrorAirSlashRetreat.direction === sign) {
        if (opponent.animationTime < .28) return [away];
        if (!protectedTarget && !opponent.superArmor && !previous.includes('UP') &&
            gmCanJumpAtMirrorLanding(self,opponent,map,sign,gap,dy)) {
          mirrorAirSlashRetreat.jumpFrame = frame;
          mirrorAirSlashRetreat.takeoffY = self.y;
          return ['UP'];
        }
      } else mirrorAirSlashRetreat = null;
      // Stay below a committed slash while the dash turns into a walk.
      // Approach again once it is safe to punish the landing.
      if (visibleAirSlash && self.state === 'RSI_DASH' && facing && opponent.facing === -sign &&
          opponent.animationTime <= .025 && self.vx*sign >= 750 && opponent.vx*sign <= -650 &&
          gap >= 285 && gap <= 345 && dy >= 70 && dy <= 125) {
        const floor = map?.lines?.find(line=>line.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
            Math.abs(floor.end[2]-floor.start[2]) <= 25) {
          const awayEdge = sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
          if ((self.x-awayEdge)*sign >= 200) {
            mirrorAirSlashRetreat = {direction:sign,floor:self.lineId,serial:opponent.stateSerial};
            return [away];
          }
        }
      }
    }
    if (!lord && advantage?.paid && !advantage.protected) {
      if (!advantage.groundFire) {
        const intercept = gmPaidRampIntercept(self,opponent,map,sign,gap,previous);
        if (intercept) return intercept;
      }
      const jab = gmJabAtPaidDrop(self,opponent,map,sign,gap,dy,previous);
      if (jab) return jab;
      if (gmCanCutLateWeaponCrash(self,opponent,map)) return tap('Z');
    }
    if (!lord && !advantage) {
      const evade = gmJumpDuringShadowStep(self,opponent,map,previous);
      if (evade) return evade;
    }
    if (advantage?.protected || advantage?.cautious) {
      knockdownPressure.reset();
      if (!lord && advantage.paid && advantage.protected && !advantage.groundFire) {
        if (gmCanRushPaidLanding(self,opponent,map,sign,gap)) {
          const rush=cast(self,'rush',self.manaBreak.minimumCharge,Math.min(22,advantage.budget));
          if (rush) return rush;
        }
        const ramp=gmRampRebound(self,opponent,map,previous);
        if (ramp) return ramp;
        const walkOff=gmWalkOffWalledShelf(self,opponent,map);
        if (walkOff) return walkOff;
        const exit=pinnedKnightEscape(self,opponent,map,previous,advantage);
        if (exit!==null) return exit;
      }
      if (!advantage.paid || !free.has(self.state)) return [];
      const rebound=ravenRebound?.keys(self,opponent,map,frame,previous,advantage);
      if (rebound!=null) return rebound;
      if (!lord && advantage.protected && !advantage.groundFire) {
        const below=gmSpaceBelowRoll(self,opponent,map,sign,gap);
        if (below!==null) return below;
      }
      const freeDodge = !lord && self.buffs.some(buff=>buff.templateId===326) ? cast(self,'dodge',0,0) : null;
      if (dodgePaidRoll && freeDodge) return freeDodge;
      if (advantage.cautious && freeDodge && self.grounded && facing && gap >= 50 && gap <= 155 &&
          !protectedTarget && !opponent.superArmor && opponent.skillId == null &&
          rfFollowingDown(self,opponent,map,sign)) {
        // Stay grounded until the descending fighter is close or starts the slash.
        return opponent.state === 'RSI_JUMP_DOWN' && gap > 100 ? [] : freeDodge;
      }
      if (!lord && gmCanDodgeUpperRavenAwakening(self,opponent,map)) {
        const dodge = cast(self,'dodge',self.manaBreak.minimumCharge,20);
        if (dodge) return dodge;
      }
      const feint = !advantage.groundFire ? wakeupFootwork.keys(self,opponent,map,frame,previous,true) : null;
      if (feint !== null) return feint;
      const spacing = breakWakeupKeys(self,opponent,map,advantage.groundFire,Boolean(freeDodge));
      if (lord && spacing?.[0]==='UP') {
        const defense=lkPaidDropDefense(self,opponent,map,advantage);
        if (defense) {
          const keys=cast(self,defense,hp<=.32?reserve:0,Math.min(15,advantage.budget));
          if (keys) return facing ? keys : [forward,...keys];
        }
      }
      const reposition=()=>wakeupFootwork.reposition(self,opponent,map,frame,previous,advantage,
        lord ? ()=>cast(self,'mortal',hp>.65?70:reserve,100) : null);
      if (!lord && advantage.cautious && !advantage.groundFire) {
        const upperJab = gmPaidUpperJab(self,opponent,map,spacing,previous,combatProfile);
        if (upperJab) return upperJab;
      }
      // Releasing the retreat direction ends the dash before it can use Down.
      // Release Down once so the lower-deck route can send a fresh press.
      if ((!lord || opponent.professionId==='RF' && advantage.paid) &&
          self.state === 'RSI_DASH_END' && self.animationTime <= .035 &&
          spacing?.length === 1 && spacing[0] === 'DOWN' && previous.includes('DOWN')) return [];
      if (!lord && advantage.protected && !advantage.groundFire) {
        const jump=gmRavenRollJump(self,opponent,map,previous);
        if (jump) return jump;
      }
      if (!advantage.groundFire && spacing?.length===0) {
        const walk=wakeupFootwork.watch(self,opponent,map,frame,previous);
        if (walk!=null) return walk;
        return rollShelf?.start(self,opponent,map,frame,previous) ?? reposition() ?? spacing;
      }
      if (spacing !== null) return spacing;
      if (advantage.cautious) return reposition() ?? [];
      return navigation.laneKeys(self,opponent,map) ??
          (gap > 325 ? approach(self,opponent,map,dx,dy) : []);
    }
    if (dropKeys !== null) return dropKeys;
    if (!lord && !advantage && opponent.professionId==='LK') {
      const intercept=gmHopLandingDash(self,opponent,map,sign,gap,previous);
      if (intercept) return intercept;
    }
    if (!lord && !advantage && gmCanJabOnDashJumpLanding(self,opponent,map,sign,gap,previous)) return ['Z'];
    if (!lord && !advantage && gmCanSweepMatchedDash(self,opponent,map,sign,gap,previous)) return [forward,'X'];
    if (!lord && !advantage && !protectedTarget && !opponent.superArmor) {
      // Both players can fast-fall under the same dash blade. Reverse
      // high enough to let their approach run out, then face the landing
      // with room for a grounded dash Z instead of trading at the apex.
      if (gmMirrorFall?.brake) {
        const r=gmMirrorFall;
        gmMirrorFall=null;
        if (r.frame+1===frame && r.map===map && r.direction===sign &&
            self.state==='RSI_JUMP_DOWN' && self.downForce && self.lastTouchLineId===r.floor &&
            opponent.state==='RSI_DASH_JUMP' && opponent.downForce && opponent.lastTouchLineId===r.floor &&
            !self.hitStop && !self.worldStop && !self.inputLock && self.y-r.level>85) {
          r.frame=frame;
          gmMirrorFall=r;
          return [away];
        }
      }
      if (opponent.professionId==='GM' && self.downForce && opponent.downForce &&
          self.vy<=-1800 && opponent.vy<=-1800 && self.vx*sign>1100 && opponent.vx*sign< -1100 &&
          Math.abs(dy)<18 && Math.abs(self.z-opponent.z)<25 && gap>=385 && gap<=435 &&
          self.mp<20 && opponent.mp<20 && !self.superArmor && !self.hitStop && !self.worldStop &&
          !self.inputLock && !opponent.hitStop && !opponent.worldStop) {
        const floor=sharedDashClashFloor(self,opponent,map,sign);
        if (floor && self.y-floor.start[1]>=240 && self.y-floor.start[1]<=300 &&
            staysOnDashClashFloor({...self,vx:-538*sign},map,floor,.16,90)) {
          gmMirrorFall={brake:true,map,frame,direction:sign,floor:floor.lineId,level:floor.start[1]};
          return [away];
        }
      }
      if (gmMirrorFall) {
        const {start,direction,floor} = gmMirrorFall;
        const elapsed = frame-start;
        if (elapsed <= 9 && sign === direction &&
            (self.lineId ?? self.lastTouchLineId) === floor && self.hitStop <= 0 &&
            self.worldStop <= 0 && self.inputLock <= 0) {
          if (opponent.state === 'RSI_DASH_JUMP_COMBO_Z' &&
              ['RSI_DASH_JUMP','RSI_JUMP_DOWN','RSI_JUMP_LANDING','RSI_WALK'].includes(self.state)) return [away];
          if (elapsed === 1 && self.state === 'RSI_DASH_JUMP' && opponent.state === 'RSI_DASH_JUMP' &&
              self.canNotAttackTime <= 0 &&
              !previous.includes('Z')) {
            gmMirrorFall = null;
            return [forward,'Z'];
          }
        }
        gmMirrorFall = null;
      }
      if (gmCanWaitOutMirrorFall(self,opponent,map,sign,gap)) {
        // Leave one input sample to read the other landing. Turn beneath an
        // air slash or use the next fresh Z if the rival keeps falling.
        gmMirrorFall = {start:frame,direction:sign,floor:self.lastTouchLineId};
        return [];
      }
    }
    if (!lord && !advantage && gmCanSlashClosingMirror(self,opponent,map,sign,gap,previous)) return [forward,'Z'];
    if (!lord && !advantage && gmCanSlashBeforeSharedLanding(self,opponent,map,sign,gap,previous)) return ['Z'];
    const cleanRavenClash = cleanDashClash && opponent.professionId === 'RF';
    // Slip below the first dash slash at the shared apex. Keep the
    // approach velocity, then let the landing logic read the turn.
    if (cleanRavenClash && !opponent.awakening.orbs && !opponent.awakening.remaining &&
        !self.downForce && !opponent.downForce && !previous.includes('DOWN') &&
        self.mp<25 && opponent.mp<20 && self.vx*sign>1000 && opponent.vx*sign< -1000 &&
        gap>=545 && gap<=580 && Math.abs(dy)<20 && Math.abs(self.vy)<80 && Math.abs(opponent.vy)<100 &&
        Math.abs(self.z-opponent.z)<25 && sharedDashClashFloor(self,opponent,map,sign)) return [forward,'DOWN'];
    if (cleanRavenClash && !opponent.awakening.orbs && !opponent.awakening.remaining &&
        opponent.mp < 20 && self.mp < 25) {
      if (ravenLandingFeint && frame <= ravenLandingFeint.until && sign === ravenLandingFeint.direction &&
          self.grounded && self.lineId === ravenLandingFeint.floor &&
          opponent.lastTouchLineId === self.lineId && opponent.state === 'RSI_DASH_JUMP' &&
          opponent.vx*sign < 0 && dy < 175) return [away];
      // Turn only on a fast descent. Meet the next bounce in the air.
      // A jab on the turn lets Raven sail over the active frames.
      if (ravenLandingFeint && sign === ravenLandingFeint.direction && self.grounded &&
          self.lineId === ravenLandingFeint.floor && opponent.lastTouchLineId === self.lineId &&
          opponent.state === 'RSI_DASH_JUMP' && opponent.facing === -sign &&
          opponent.vx*sign < -950 && opponent.vy <= -1500 && dy >= 0 && Math.abs(self.z-opponent.z) <= 25) {
        const elapsed = frame-ravenLandingFeint.until;
        if (elapsed === 1 && self.state === 'RSI_WALK' && previous.includes(away) &&
            self.facing === -sign && dy <= 95 && gap >= 355 && gap <= 410) return [forward];
        if (elapsed === 2 && self.state === 'RSI_DASH' && previous.includes(forward) &&
            !previous.includes('UP') && self.facing === sign && self.canNotJumpTime <= 0 &&
            dy <= 65 && gap >= 315 && gap <= 390) {
          ravenTakeoff = {floor:self.lineId,direction:sign,until:frame+2,rebound:true};
          ravenLandingFeint = null;
          return [forward,'UP'];
        }
      }
      ravenLandingFeint = null;
      if (!previous.includes(away) && lkCanFeintBelowRavenRebound(self,opponent,map,sign,gap)) {
        // Wait for the visible rebound before stepping out of its path.
        ravenLandingFeint = {floor:self.lineId,direction:sign,until:frame+5};
        return [away];
      }
    } else ravenLandingFeint = null;
    if (lord && opponent.professionId === 'RF' && !advantage && !protectedTarget &&
        !opponent.superArmor && !self.superArmor && !opponent.awakening?.orbs &&
        !opponent.awakening?.remaining && opponent.mp < 20 && self.mp < 25 &&
        self.hitStop <= 0 && self.worldStop <= 0 && self.inputLock <= 0) {
      if (ravenTakeoff && frame <= ravenTakeoff.until && sign === ravenTakeoff.direction) {
        if (self.state === 'RSI_DASH_JUMP' && self.vy > 1800 && self.facing === sign &&
            !opponent.grounded && opponent.facing === -sign &&
            self.lastTouchLineId === ravenTakeoff.floor && opponent.lastTouchLineId === ravenTakeoff.floor) {
          if (opponent.state === 'RSI_DASH_JUMP_COMBO_Z' && opponent.animationTime <= .035 &&
              self.y >= opponent.y && self.y-opponent.y <= 85 && gap >= 255 && gap <= 335 &&
              self.canNotAttackTime <= 0 && !previous.includes('Z')) {
            ravenTakeoff = null;
            return [forward,'Z'];
          }
          if (ravenTakeoff.rebound && opponent.state === 'RSI_DASH_JUMP' && opponent.vy > 1800 &&
              Math.abs(dy) <= 70 && gap >= 270 && gap <= 350 && self.canNotAttackTime <= 0 && !previous.includes('Z')) {
            ravenTakeoff = null;
            return [forward,'Z'];
          }
          if (opponent.state === 'RSI_DASH_JUMP') return [forward];
        }
      }
      ravenTakeoff = null;
      if (!previous.includes('UP') && lkCanJumpAgainstRavenDescent(self,opponent,map,sign,gap)) {
        ravenTakeoff = {floor:self.lineId,direction:sign,until:frame+4};
        return [forward,'UP'];
      }
    } else ravenTakeoff = null;
    if (lord && !advantage && !previous.includes('Z') && lkCanBufferZBeforeRavenRebound(self,opponent,map,sign,gap)) return ['Z'];
    if (mirrorJabFeint?.hop) {
      const sameLane = cleanMirror && !self.grounded && self.lastTouchLineId === mirrorJabFeint.floor &&
          (opponent.lineId ?? opponent.lastTouchLineId) === mirrorJabFeint.floor &&
          frame <= mirrorJabFeint.until && sign === mirrorJabFeint.direction &&
          Math.abs(self.z-opponent.z) <= 30;
      if (sameLane && mirrorJabFeint.cut && self.state === 'RSI_DASH_JUMP' &&
          self.facing === sign && !previous.includes('Z')) {
        mirrorJabFeint = null;
        return [forward,'Z'];
      }
      if (sameLane && self.state === 'RSI_JUMP_UP') {
        // Turn while the pursuer is still rising into the space below the hop.
        if (opponent.state === 'RSI_DASH_JUMP' && opponent.facing === -sign && opponent.vx*sign < -1030 &&
            opponent.vy > 1800 && gap >= 235 && gap <= 275 && self.y-opponent.y >= 110 &&
            self.y-opponent.y <= 190 && self.vy >= 700) {
          mirrorJabFeint.cut = true;
          return [forward];
        }
        return [away];
      }
      mirrorJabFeint = null;
    }
    if (mirrorJabFeint) {
      const sameLane = cleanMirror && self.grounded && opponent.grounded &&
          self.lineId === mirrorJabFeint.floor && opponent.lineId === mirrorJabFeint.floor &&
          sign === mirrorJabFeint.direction &&
          Math.abs(dy) <= 12 && Math.abs(self.z-opponent.z) <= 35;
      // Both fighters turned away on the landing. Break the matched timing
      // with an outward hop and check for pursuit before turning back.
      if (sameLane && self.state === 'RSI_WALK' && opponent.state === 'RSI_WALK' &&
          self.facing === -sign && opponent.facing === sign && gap >= 295 && gap <= 325 &&
          self.animationTime <= .02 && opponent.animationTime <= .02 &&
          Math.abs(self.vx) <= 40 && Math.abs(opponent.vx) <= 40 &&
          previous.includes(away) && !previous.includes('UP') && self.canNotJumpTime <= 0) {
        mirrorJabFeint = {...mirrorJabFeint,hop:true,until:frame+15};
        return [away,'UP'];
      }
      if (sameLane && opponent.facing === -sign &&
          ['RSI_WAIT','RSI_WALK'].includes(self.state) && opponent.state === 'RSI_COMBO_Z') {
        if (opponent.animationTime < .45) return [away];
        mirrorJabFeint = null;
        return [forward];
      }
      mirrorJabFeint = null;
    }
    if (cleanMirror && mirrorCarryLanding && frame - mirrorCarryLanding.frame <= 6 &&
        self.grounded && opponent.grounded && self.lineId === mirrorCarryLanding.lineId &&
        self.lineId === opponent.lineId && gap >= 180 && gap <= 255 &&
        Math.abs(dy) <= 12 && Math.abs(self.z - opponent.z) <= 30 && previous.includes(forward)) {
      // Keep the turn as a walk so a jab can beat the approaching dash slash.
      if (self.state === 'RSI_WAIT') return [forward];
      if (self.state === 'RSI_WALK' && facing && opponent.facing === -sign &&
          (['RSI_WALK','RSI_DASH'].includes(opponent.state) ||
           opponent.state === 'RSI_WAIT' && opponent.animationTime <= .035) && !previous.includes('Z')) {
        if (Math.abs(self.vx) < 40) return [forward];
        mirrorCarryLanding = null;
        return ['Z'];
      }
    }
    if (cleanRavenClash && !previous.includes('Z') &&
        (lkCanInterceptRavenDashJump(self,opponent,map,sign,gap) ||
         lkCanCatchRavenOnRamp(self,opponent,map,sign,gap))) return [forward,'Z'];
    if ((cleanMirror || cleanRavenClash) && !previous.includes('Z') &&
        lkCanCutBeforeMatchedDashJump(self,opponent,map,sign,gap)) return ['Z'];
    if (cleanMirror && !previous.includes('Z')) {
      if (matchedLanding && frame - matchedLanding.frame <= 3 && self.state === 'RSI_WAIT' &&
          opponent.state === 'RSI_WAIT' && self.grounded && opponent.grounded && facing &&
          opponent.facing === -sign && self.lineId === matchedLanding.lineId &&
          self.lineId === opponent.lineId && gap >= 270 && gap <= 325 &&
          Math.abs(dy) <= 12 && Math.abs(self.z - opponent.z) <= 35) {
        // At the far end of the landing gap a stationary jab misses. Give
        // the mirror space to swing before turning back into the recovery.
        if (gap >= 295 && self.mp < 25 && opponent.mp < 25) {
          const floor = map?.lines?.find(line=>line.lineId===self.lineId);
          if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1]) <= 8 &&
              Math.abs(floor.end[2]-floor.start[2]) <= 25) {
            const rear = away === 'LEFT' ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]);
            if ((self.x-rear)*sign >= 380) {
              mirrorJabFeint = {floor:self.lineId,direction:sign};
              return [away];
            }
          }
        }
        return ['Z'];
      }
    }
    if (!lord && !advantage && !protectedTarget && opponent.professionId === 'GM' &&
        !self.superArmor && !opponent.superArmor) {
      if (frame <= gmRisingRetreatUntil && self.downForce && !self.grounded &&
          ['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state)) return [away];
      if (!previous.includes('DOWN') && gmCanRetreatBelowRisingMirror(self,opponent,map,sign,gap)) {
        gmRisingRetreatUntil = frame+3;
        return ['DOWN'];
      }
      if (gmMirrorDive === self.stateSerial && self.state === 'RSI_DASH_JUMP' && self.downForce && dy < 75)
        return [];
      gmMirrorDive = null;
      if (!previous.includes('DOWN') && gmCanDiveBelowMatchedJump(self,opponent,map,sign,gap)) {
        // Give up the matched air clash and regain the grounded jab first.
        gmMirrorDive = self.stateSerial;
        return ['DOWN'];
      }
    }
    if (!lord && !advantage && gmCanSlashAtUpperLip(self,opponent,map,sign,gap,previous)) return [forward,'Z'];
    // Start a normal air slash on the first sample below the lip, before the lower jab reaches up.
    if (lord && !protectedTarget && !previous.includes('Z') &&
        lkCutOverGuardingGm(self,opponent,map,sign,gap)) return ['Z'];
    if (lord && advantage?.paid) {
      const intercept=paidJumpSlash(self,opponent,advantage,previous);
      if (intercept!==null) {
        if (intercept.includes('Z') && self.state==='RSI_DASH_JUMP') dashCutAt=frame;
        return intercept;
      }
    }
    if (airKeys !== null) return airKeys;
    if (lord && !advantage && !protectedTarget) {
      if (opponent.professionId === 'GM' && !previous.includes('DOWN') &&
          lkCanDropBelowGmAirSlash(self,opponent,map,sign,gap)) {
        // Release the dash into a descent before the visible air slash reaches us.
        return ['DOWN',away];
      }
      if (dashClashRebound?.frame === frame-1 && dashClashRebound.serial === self.stateSerial &&
          self.state === 'RSI_DASH_JUMP' && !self.grounded && self.downForce && self.vy < 0) {
        dashClashRebound = null;
        return [forward,'UP'];
      }
      if (!previous.includes('UP') && !previous.includes('DOWN') && !opponent.superArmor &&
          lkCanReboundBeforeDashClash(self,opponent,map,sign,gap)) {
        dashClashRebound = {frame,serial:self.stateSerial};
        return [forward,'DOWN'];
      }
      if (!previous.includes('DOWN') && !opponent.superArmor && lkCanDiveBelowDashClash(self,opponent,map,sign,gap)) {
        return ['DOWN',forward];
      }
    }
    if (lord && self.grounded && free.has(self.state) && facing && aligned &&
        down(opponent.state) && gap < 360 && !self.superArmor && !self.buffs.some(buff => buff.templateId === 18)) {
      // Before an invulnerable RF can rise, leave MP for a catch and an escape when the deck offers room.
      const canBackOff = lkCanBackOffEarlyRfWakeup(self,opponent,map,sign,gap);
      const armor = cast(self,'ironBody',canBackOff ? reserve + 100 : hp < .48 ? reserve : 0);
      if (armor) return armor;
    }
    const feint = !advantage ? wakeupFootwork.keys(self,opponent,map,frame,previous) : null;
    if (feint !== null) return feint;
    // Across the crest, corrective steering can restart the outward dash
    // every other frame. Coast to a stop once outside Awakening range.
    if (!lord && opponent.professionId === 'LK' && !advantage && protectedTarget &&
        self.grounded && opponent.grounded && self.lineId !== opponent.lineId &&
        self.state === 'RSI_DASH_END' && !facing && self.vx*sign < -150 &&
        gap >= 765 && breakCounterThreat(opponent) === 'awakening') return [];
    const wakeup = !advantage ? knockdownPressure.keys(self, opponent, map, frame, previous) : null;
    if (wakeup !== null) return wakeup;
    if (lord && !protectedTarget && !opponent.superArmor && !previous.includes('Z') &&
        lkCanCutOverGroundedDashZ(self,opponent,map,sign,gap)) return ['Z'];
    // A grounded landing dash can start its slash during the opponent's final
    // fall. Waiting for both feet to touch lets GM's faster rush start first.
    if (lord && lkWasGrounded === false && !advantage && !protectedTarget && !opponent.superArmor &&
        !previous.includes('Z') && lkCanCatchGmAtLanding(self,opponent,map,sign,gap,dy)) return [forward,'Z'];
    if (lord && !protectedTarget && !opponent.superArmor &&
        lkCanCatchDashLanding(self,opponent,map,sign,gap,dy)) return tap('Z');
    if (cleanDashClash && !previous.includes('Z')) {
      const opening = lkRampIntercept(self,opponent,map,sign,gap);
      if (opening !== null) return opening;
    }
    if (free.has(self.state)) {
      const retreat = disengage.keys(self, opponent, map, frame);
      if (retreat !== null) return retreat;
      const detour = navigation.laneKeys(self,opponent,map);
      if (detour !== null) return detour;
    }
    if (lord && self.state === 'ESSI_SI_A_ES_ROLLING_END' && !protectedTarget &&
        groundedStagger) {
      // A held direction releases the recovery at its native walk-cancel window.
      return [forward];
    }
    if (lord && self.state.startsWith('ESSI_SI_P_ESK_AUTO_GUARD')) return [];
    const dodgeKeys = dodgePickup?.keys(self,opponent,events,map,frame,previous,advantage);
    if (dodgeKeys != null) return dodgeKeys;
    if (!lord && self.skillId === ids.dodge && /^ESI_SI_A_EL_DODGE_AND_SLASH(_BACK)?$/.test(self.state)) {
      const guarding = threatening && opponent.skillId != null && frame-threatSince < 16;
      if (!guarding && aligned && gap < 210 && self.animationTime > .07) return tap('Z');
      return [];
    }
    if (!lord && self.skillId === ids.rush && /RUSHING_SWORD/.test(self.state)) {
      const key = SKILL_SLOT_KEYS[slotFor(self,'rush')];
      // Each follow-up pays the price of the initial cast. Turn through the
      // opponent at the follow-up window if this swing actually staggered them.
      if (confirmedRushSerial === self.stateSerial && opponent.state.startsWith('RSI_DAMAGE_') &&
          !opponent.superArmor && !protectedTarget && aligned) {
        const canRepeat = (finishable || nearCap) && !self.state.endsWith('_3rd') && gap < 415 && rushCost !== null &&
          (!advantage || rushCost <= advantage.budget) &&
          self.mp >= rushCost + (hp <= .35 ? reserve : 0);
        if (canRepeat) {
          if (self.animationTime > .266 && !previous.includes(key)) return [forward,key];
        } else if (groundedStagger) {
          // Turn back at the native walk-cancel window to reach the target before it recovers.
          return [forward];
        }
      }
      return [];
    }
    if (lord && opponent.facing === -sign && opponent.state === 'ESSI_REVENGE_WAIT' &&
        free.has(self.state) && self.grounded && aligned && gap < 255 && frame-threatSince >= 4) {
      // Wait out a visible frontal counter before committing another command.
      return gap < 150 ? [away] : [];
    }
    const lateJab = delayedJab?.keys(self,opponent,map,events,previous,advantage);
    if (lateJab != null) return lateJab;
    if (protectedTarget) {
      // Walk uphill through the stop, then turn once and close on
      // Sonic Blade's recovery. A second turn can trigger dash Z
      // instead of the earlier standing jab.
      const step=sonicStep;
      sonicStep=null;
      if (lord && opponent.professionId==='GM' && opponent.skillId===skills.GM.sonic &&
          opponent.invincible && !opponent.grounded && opponent.vx*sign<0 &&
          self.awakening?.remaining>0 && self.state==='RSI_WALK' && self.grounded &&
          self.lineId!=null && !self.worldStop && !self.inputLock && !self.hitStop &&
          !self.buffControls?.inputBlock && !self.buffControls?.moveBlock) {
        if (step && step.last===frame-1 && step.floor===self.lineId && frame<step.until &&
            step.serial===opponent.stateSerial && step.dir===sign) {
          sonicStep=step;
          step.last=frame;
          return [opponent.worldStop>0 && !facing?away:forward];
        }
        const stop=opponent.sourceStopQueues?.world?.at(-1);
        if (stop?.sourceId===self.id && gap>=155 && gap<165 && !facing && previous.includes(away) &&
            opponent.worldStop>=6/60 && opponent.worldStop<13/60 && opponent.animationTime>=.7) {
          const ramp=map?.lines?.find(l=>l.lineId===self.lineId);
          const edge=sign>0?ramp?.start:ramp?.end;
          if (normalFloor(ramp) && edge[1]>self.y+20 &&
              Math.hypot(self.x-edge[0],self.y-edge[1],self.z-edge[2])>Math.abs(self.vx)*opponent.worldStop+30) {
            sonicStep={last:frame,until:frame+24,serial:opponent.stateSerial,floor:self.lineId,dir:sign};
            return [away];
          }
        }
      }
      if (gap < 155 && free.has(self.state)) return [away];
      return gap > 260 ? approach(self,opponent,map,dx,dy) : [];
    }
    if (lord && opponent.professionId === 'GM') {
      const sameFloor = self.grounded && opponent.grounded && self.lineId != null && self.lineId === opponent.lineId;
      const guardArmed = opponent.buffs.some(buff => buff.templateId === 238);
      const retreating = lkGuardRetreat != null && lkGuardRetreat.lineId === self.lineId && lkGuardRetreat.sign === sign &&
        frame <= lkGuardRetreat.started + 45;
      // Active Iron Body can withstand the guard counter while this jab chain finishes.
      const freshGuard = gap < 225 && groundedStagger && facing &&
        contactSerial === self.stateSerial &&
        (/^RSI_COMBO_Z{1,3}$/.test(self.state) || (holdArmor && /^RSI_DASH_COMBO_Z{1,2}$/.test(self.state))) &&
        events.some(event => event.type === 'skillStarted' &&
          event.actorId === opponent.id && event.skillId === skills.GM.ironBody) &&
        !(self.superArmor && self.buffs.some(buff => buff.templateId === 18 &&
          buff.finalizers?.some(timer => timer.kind === 'time' && timer.remaining >= .5)));
      const started = retreating ? lkGuardRetreat.started : frame;
      lkGuardRetreat = null;
      if (sameFloor && aligned && guardArmed && gap < 320 && (retreating || freshGuard)) {
        const floor = map?.lines?.find(line => line.lineId === self.lineId);
        const edge = floor && (sign > 0 ? Math.min(floor.start[0],floor.end[0]) : Math.max(floor.start[0],floor.end[0]));
        // Strong Iron Body can be armed in hitstun. Releasing Z alone
        // leaves the next jab buffered. Cancel toward a supported incline
        // even when the seam is too close for a full backward step.
        const ramp=retreatLane(map,self,-sign);
        const uphill=ramp?.linked && ramp.reach>=800 && ramp.rise>=120;
        if (uphill) {
          lkGuardRetreat={sign,started,lines:ramp.lines};
          return [away];
        }
        if ((retreating || opponent.facing===sign) && normalFloor(floor) && (self.x-edge)*sign >= 115) {
          lkGuardRetreat = {lineId:self.lineId,sign,started};
          return [away];
        }
      }
    }
    const confirmed = frame - lastHit <= 34 && aligned && !opponent.superArmor;
    const canAct = free.has(self.state);
    if (parryFollow) {
      const follow = parryFollow;
      parryFollow = null;
      // Carry the approach through the first idle sample after the guard.
      // A skipped sample, changed lane, or new action needs a fresh decision.
      const recovering = opponent.state === rfParry && opponent.stateSerial === follow.serial;
      const firstIdle = opponent.state === 'RSI_WAIT';
      if (canAct && !follow.idle && (recovering || firstIdle) && frame === follow.last + 1 &&
          frame <= follow.until && self.lineId === follow.floor && sign === follow.sign &&
          canWalkThroughParryRecovery(self,opponent,map,sign,gap,dy)) {
        follow.last = frame;
        follow.idle = firstIdle;
        parryFollow = follow;
        return [forward];
      }
    }
    const targetHp = opponent.hp/opponent.hpMax;
    const bladeActive = self.buffs.some(buff => buff.templateId === (lord ? 322 : 326));
    const closing = opponent.vx * sign < -90;
    const recentPressure = underPressure && frame - lastHurt < 160;
    const catchRange = lord ? 570 : 500;
    const breakBudget = hp <= .32 ? reserve : 0;
    const pursuitReserve = advantage ? Math.max(breakBudget,self.mp-advantage.budget) : breakBudget;
    // Walk into a jab or use the native dash catch before paying to regain
    // contact on a fighter who has just bought their way out of the string.
    const recatchRange = self.state === 'RSI_DASH' ? dashReach(opponent,sign) : (lord ? 220 : 345);
    // Reach the frozen knight before thaw. Leave room for the second
    // dash slash and its landing, and keep the bar until contact.
    if (lord && opponent.professionId==='GM' && self.awakening.remaining>0 &&
        canAct && facing && !protectedTarget && !advantage?.protected && !opponent.superArmor &&
        !(self.canNotAttackTime>0) && !self.buffControls?.dashBlock && !opponent.manaBreak?.pendingDown &&
        self.skillId==null && opponent.skillId==null && !opponent.knockdown?.activated && !opponent.buffs?.some(b=>b.templateId===238) &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        gap>=180 && gap<=280 && Math.abs(dy)<30 && Math.abs(opponent.z-self.z)<30 &&
        ['RSI_WAIT','RSI_WALK','ESSI_SWORD_WAIT'].includes(opponent.state) &&
        opponent.worldStop>=.35 && opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        opponent.sourceStopQueues.world.at(-1).remaining>=.35) {
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8 &&
          Math.abs(deck.end[2]-deck.start[2])<25) {
        const room=((sign>0 ? deck.end : deck.start)[0]-opponent.x)*sign;
        // At an open edge a short Roll turns the pickup back onto the
        // deck. Approach before crossing to stay close on recovery.
        if (room>=30 && room<95 && (sign>0?deck.nextLine:deck.beforeLine)===-1 &&
            self.superArmor && opponent.wayOfSword?.state!==-2 &&
            (self.x-(sign>0?deck.start:deck.end)[0])*sign>=165) {
          const cross=cast(self,'roll',reserve);
          if (cross) return gap>230 ? [forward] : cross;
        }
        // The falling X needs support beyond the second advancing cut.
        const next=room>=165 && room<198 ? joinedFloor(map,deck,sign) : null;
        const slope=next && Math.abs(next.start[2]-next.end[2])<25 &&
          next.end[0]-next.start[0]>=100 && Math.abs(next.end[1]-next.start[1])<=(next.end[0]-next.start[0])*.33;
        if ((room>=198 || slope) && !(opponent.wayOfSword?.state===-2 && opponent.sourceElesisBreakCharge>=2000)) {
          if (self.state==='RSI_DASH') return tap('Z');
          return previous.includes(forward) ? [] : [forward];
        }
      }
    }
    // The frozen runner is facing away. Save Critical Dive for a later catch.
    if (!lord && self.awakening.remaining>0 && canAct && facing && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && !opponent.superArmor && !protectedTarget &&
        !opponent.invincible && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        self.state==='RSI_WAIT' && opponent.skillId==null && opponent.state==='RSI_WALK' &&
        opponent.facing===sign && opponent.worldStop>=.25 &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
        Math.abs(dy)<40 && Math.abs(opponent.z-self.z)<30 && gap<156)
      return previous.includes('Z') ? [] : ['Z'];
    const commandInReach = advantage && canAct && facing && self.grounded && opponent.grounded &&
        !threatening && !opponent.superArmor && self.lineId != null && self.lineId === opponent.lineId &&
        Math.abs(dy) < 55 && Math.abs(opponent.z-self.z) < 45 && gap <= recatchRange;
    // After the roll, a pursuing GM can freeze the first dash Z.
    // Keep the first three dash samples free for a defensive cancel.
    if (!lord && advantage?.paid && commandInReach && !protectedTarget && !self.superArmor &&
        self.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        self.state==='RSI_DASH' && Math.abs(self.vx)<150 && gap>=430 && gap<=510 &&
        opponent.professionId==='GM' && opponent.state==='RSI_DASH' && opponent.facing===-sign &&
        opponent.vx*sign< -650 && opponent.mp>=(opponent.wayOfSword?.state===2?56:70) &&
        !(opponent.cooldowns?.[ids.dive]>0) && opponent.loadout?.some(slot=>slot?.skillId===ids.dive)) {
      if (cast(self,'dodge',reserve)) {
        mirrorTurn={map,frame,sign,floor:self.lineId};
        return [forward];
      }
    }
    // In the GM mirror, jump Z can reach the fighter directly below the descent.
    const stayBelow = !lord && !advantage && opponent.professionId==='GM' &&
      fallingOverGroundedGm(self,opponent,gap,dy);
    const takeoff = airCatchTakeoff(self, opponent, map, previous);
    if (takeoff !== null) return stayBelow ? [] : takeoff;
    // Both summons hit on activation and extend later commands. Invest a full
    // gauge only with enough fight left and a target that can be staggered.
    // GM can be transferred off the target during the sword cast.
    const leavingPortal=!lord && self.mapMechanics?.portalLineId!=null && self.mapMechanics.portalReady;
    if (wallPress!=null && (!captured || (opponent.lineId??opponent.lastTouchLineId)!==wallPress ||
        (self.lineId??self.lastTouchLineId)!==wallPress || frame-lastHit>=50)) wallPress=null;
    // Power Break at the edge can let LK recover on the way back up.
    // Keep the confirmed string through the shelf until the next launch.
    const afterArmor=lateReturn?.pressingShelf(self,opponent,map,frame,nearCap);
    const pressingShelf=wallReturn?.pressingShelf() || afterArmor;
    // Leave the bar for the next catch against a break-ready Raven.
    // A heavy back hit can outlast the ordinary confirmation window.
    const backCatch = !lord && opponent.professionId==='RF' && captured && groundedStagger &&
      opponent.state.endsWith('_BACK') && self.lineId!=null && self.lineId===opponent.lineId &&
      self.grounded && opponent.grounded && facing && gap<155 && opponent.mp>=opponent.manaBreak?.minimumCharge;
    const pressingWall=facing && !finishable && (backCatch || afterArmor || confirmed &&
      (wallPress!=null && opponent.mp>=reserve || pressingShelf || gmKeepsStepPressure(self,opponent,map)));
    // Finish an armored third jab before spending the bar. Against a
    // funded target and with little life left, a free lift can keep a
    // break in reserve and still force the defender to pay first.
    if (lord && nearCap && hp<.45 && self.superArmor && confirmed && contacts>=4 && !finishable &&
        groundedStagger && facing && gap<145 && self.state==='RSI_COMBO_ZZZ' &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        opponent.professionId==='RF' && opponent.mp>=opponent.manaBreak?.minimumCharge &&
        opponent.knockdown?.now+25.5<opponent.knockdown?.max && targetHp>.5) return [];
    // Strong Iron Body can absorb the next hit before the armor flag
    // appears. Keep the bar for a fresh approach once that guard expires.
    const strongGuard=opponent.professionId==='GM' && opponent.buffs?.some(b=>b.templateId===238);
    if (!(lord && strongGuard) && !pressingWall && !leavingPortal && nearCap && !bladeActive && targetHp > .35 && facing && aligned && self.grounded && opponent.grounded &&
        !opponent.superArmor && !(lord && parryStates.has(opponent.state)) &&
        gap < catchRange && (confirmed || canAct && (gap < 350 || closing || punished))) {
      // Strong Iron Body can interrupt the sword as soon as its
      // cooldown is over. Keep enough MP to leave on the visible guard.
      if (!lord && opponent.professionId==='GM' && opponent.buffs?.some(b=>b.templateId===238) &&
          self.grounded && self.lineId===opponent.lineId && gap<250 && !self.superArmor) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && (self.x-(sign>0?floor.start:floor.end)[0])*sign>550)
          return self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
      }
      if (!lord && confirmed && groundedStagger && opponent.professionId==='GM' &&
          self.state==='ESI_COMBO_ZZZ' && gap<115 && !finishable &&
          opponent.mp>=102 && !(opponent.cooldowns?.[skills.GM.ironBody]>.4) &&
          opponent.loadout?.some(slot=>slot?.skillId===skills.GM.ironBody)) return [];
      // Drastic Charge gets armor after its visible startup. A sword
      // summon cannot hold it, and leaves GM short of a Mana Break.
      const rushing=!lord && !confirmed && opponent.professionId==='GM' && opponent.skillId===ids.charge &&
        opponent.facing===-sign && opponent.state==='ESI_A_SGM_DRASTIC_CHARGE_START';
      const sword = !rushing && cast(self,'blade',pursuitReserve);
      // Armor Break is enough to extend a grounded dash-jump finish
      // toward a nearby wall. Follow the debuff with commands so that
      // a full bar survives for the next catch after a paid break.
      if (sword && lord && confirmed && groundedStagger && contacts>=4 && captured &&
          self.state==='ESSI_ESK_DASH_JUMP_ZZZ_LANDING' && gap<=210 && targetHp>.45 &&
          hp-targetHp>=.10 && self.lineId!=null && self.lineId===opponent.lineId &&
          opponent.professionId==='RF' && opponent.mp>=opponent.manaBreak?.minimumCharge &&
          !opponent.buffs.some(buff=>buff.templateId===78)) {
        const floor=map?.lines?.find(line=>line.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<=8 &&
            (sign>0?floor.nextLine:floor.beforeLine)===-2 &&
            ((sign>0?floor.end[0]:floor.start[0])-opponent.x)*sign<=220) {
          const armor=cast(self,'armorBreak',Math.max(reserve,pursuitReserve));
          if (armor) {
            wallPress=self.lineId;
            return armor;
          }
        }
      }
      // Keep the sword for the next opening. Even a full bar can
      // fall below the cost of Mana Break after a summon.
      // Recent damage alone does not establish a new approach.
      // At a shared landing the sliding Raven is still facing away.
      // Sonic Blade can stop his turn, leave a full break in reserve
      // and put GM above the stagger for a descending jump Z.
      if (sword && !lord && !captured && canAct && !protectedTarget &&
          self.state==='RSI_JUMP_LANDING' && self.lineId!=null && self.lineId===opponent.lineId &&
          opponent.professionId==='RF' && opponent.state==='RSI_DASH_JUMP_LANDING' &&
          opponent.facing===sign && opponent.vx*sign>0 && gap<60 && Math.abs(dy)<35 &&
          Math.abs(opponent.z-self.z)<45 && !opponent.skillId && !opponent.forceInvincible) {
        const stop=cast(self,'sonic',Math.max(reserve,pursuitReserve),100);
        if (stop) return stop;
      }
      if (sword && !captured && canAct && (gap < 350 || closing || punished)) return sword;
    }
    if (bladeActive || hp < .45 || targetHp < .36 || (frame-lastHurt < 40 && targetHp-hp > .12)) savingForVictory = false;
    else if (!lord && usedOpeningSkill && hp > .50 && targetHp > .48 &&
        (self.mp >= 135 || (contacts >= 4 && frame-lastHit < 20 && self.mp >= 70))) savingForVictory = true;
    const savingForBlade = !bladeActive && self.mp >= self.mpMax * .60 && hp > .45 && targetHp > .40;
    let budget = savingForBlade ? Math.max(pursuitReserve,self.mp - 25) : pursuitReserve;
    if (savingForVictory) budget = Math.max(pursuitReserve,recentPressure ? self.mp-25 : self.mp);
    // A running Raven can outrun the ground chase. Mortal Blow's lingering
    // fire can still catch the end of Shadow Step during the retreat.
    const cutOffDash = lord && savingForBlade && canAct && !protectedTarget &&
      canCutOffRavenDash(self,opponent,map,sign,gap);
    // Before accelerating, a distant Mortal Blow can spend the last break on
    // a Shadow Step and leave LK exposed to Charged Bolt. A running cast
    // carries LK close enough to pursue the exit through the lingering fire.
    const boltThreat = lord && !self.superArmor && self.state!=='RSI_DASH' &&
      opponent.professionId==='RF' && opponent.state==='RSI_DASH' && opponent.facing===sign &&
      opponent.vx*sign>=750 && gap>400 && self.grounded && opponent.grounded &&
      self.lineId!=null && self.lineId===opponent.lineId && opponent.mp>=100 &&
      canPayForShadowStep(opponent) && opponent.loadout?.some(slot=>slot?.skillId===chargedBolt) &&
      !(opponent.cooldowns?.[chargedBolt]>0);
    // Protect a life lead when an awakened Raven can still step through
    // the entire startup. Chase through the turn and spend the last break
    // once Raven commits, e.g. to a jump that locks out Shadow Step.
    const guardLastBreak = lord && hp>targetHp && !self.superArmor &&
      !(self.awakening?.remaining>0) && self.mp<reserve+100 &&
      opponent.professionId==='RF' && opponent.awakening?.remaining>0 &&
      self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
      ['RSI_DASH','RSI_DASH_END','RSI_WALK','RSI_WAIT'].includes(opponent.state) &&
      canPayForShadowStep(opponent);
    const readEscape = lord && lkNeedsMortalReserve(self,opponent,sign,gap);
    // Chase the turn from above. Dash Z would commit on the ground
    // just as Critical Dive becomes available, losing the roll window.
    if (readEscape && opponent.professionId==='GM' && opponent.state==='RSI_DASH_END' &&
        opponent.facing===sign && self.state==='RSI_DASH' && self.vx*sign>=650 && gap<=500 &&
        self.canNotJumpTime<=0 && !previous.includes('UP') && Math.abs(dy)<25) {
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<10 &&
          ((sign>0?deck.end[0]:deck.start[0])-self.x)*sign>gap+120) return [forward,'UP'];
    }
    const reserveAgainstEscape = boltThreat || guardLastBreak || readEscape;
    const mortalReserve = reserveAgainstEscape ? Math.max(reserve,budget) : cutOffDash ? pursuitReserve : budget;
    const openingMortal = lord && frame !== lkMortalReadFrame ? cast(self,'mortal',mortalReserve) : null;
    const chargeBudget = breakBudget || advantage ? Math.max(budget,pursuitReserve + DRASTIC_CHARGE_MIN_LOOP_SECONDS * DRASTIC_CHARGE_MP_PER_SECOND) : budget;
    const armorReady = !self.superArmor && !self.buffs.some(buff => buff.templateId === (lord ? 18 : 238));
    // Spending on armored Impact Smash can win a direct dash trade while saving for the sword.
    if (cleanMirror && savingForBlade && armorReady && self.state === 'RSI_DASH' && self.grounded &&
        opponent.grounded && opponent.state === 'RSI_DASH' && self.lineId != null &&
        self.lineId === opponent.lineId && facing && opponent.facing === -sign &&
        self.vx*sign >= 675 && Math.abs(opponent.vx) <= 150 && opponent.animationTime <= .008 &&
        gap >= 420 && gap <= 490 && Math.abs(dy) < 35 && Math.abs(opponent.z-self.z) < 35 &&
        normalFloor(map?.lines?.find(line=>line.lineId===self.lineId))) {
      const impact = cast(self,'impact',Math.max(reserve,pursuitReserve));
      if (impact) return impact;
    }
    // Impact Smash supplies its own armor during an opening jab.
    if (lord && !captured && !commandInReach && armorReady && canAct && facing && self.grounded && opponent.grounded &&
        self.lineId != null && self.lineId === opponent.lineId && gap > 195 && gap <= 400 && Math.abs(dy) < 55 &&
        Math.abs(opponent.z-self.z) < 45 && opponent.skillId == null &&
        (free.has(opponent.state) || knightOpeners.has(opponent.state)) &&
        !openingMortal && !(gap<=345 && (closing || punished) && cast(self,'sonic',budget))) {
      const impact = cast(self,'impact',budget);
      if (impact) return impact;
    }
    if (!captured && (!savingForVictory || hp < .65 || threatening) && armorReady && aligned && self.grounded && gap < (lord ? 410 : 310) &&
        (threatening || !advantage && closing)) {
      // LK can keep advancing through a trade. GM arms a counter before the
      // expected hit; armored Rushing Sword already protects its own swing.
      // When LK is still walking into a full-MP dash on the same
      // floor, Critical Dive can start before the next swing.
      // Preserve the counter for a real attack or an armored pursuit.
      if (!lord && opponent.professionId==='LK' && self.state==='RSI_DASH' &&
          self.mp>=self.mpMax*.9 && self.hp>=self.hpMax*.65 && facing && self.vx*sign>850 &&
          opponent.state==='RSI_WALK' && opponent.facing===-sign && opponent.vx*sign< -300 &&
          opponent.hp<=opponent.hpMax*.22 && opponent.mp<opponent.manaBreak.minimumCharge &&
          opponent.grounded && !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
          self.lineId!=null && self.lineId===opponent.lineId && gap>=205 && gap<=300 &&
          Math.abs(dy)<25 && Math.abs(self.z-opponent.z)<25) {
        const dive=cast(self,'dive',reserve);
        if (dive) return dive;
      }
      const armorReserve = hp <= .32 && threatening ? breakBudget : pursuitReserve;
      const armor = cast(self,'ironBody',armorReserve);
      // The spent jump Z cannot hit twice, but a quick landing jab can interrupt Armor Break.
      // Allow six ticks for the descent and about five more for the first standing jab.
      const landingWindow = 6/60;
      const heightBeforeJab = dy + opponent.vy * landingWindow - 2000 * landingWindow ** 2;
      if (armor && rfJumpZ && spentRfJumpZSerial != null && opponent.stateSerial === spentRfJumpZSerial &&
          !advantage && canAct && facing && threatening && !opponent.superArmor &&
          opponent.animationTime >= .24 && opponent.vy < 0 && heightBeforeJab >= 20 && gap <= 120 &&
          Math.abs(opponent.z - self.z) < 45) {
        const punish = cast(self, 'armorBreak', budget);
        if (punish) return punish;
      }
      if (armor) {
        // If already recovering on the ground and the pursuer has spent
        // the first dash jump sample, wait for the descent and turn once.
        if (lord && !advantage && !threatening && canAct && !protectedTarget && openingMortal &&
            self.state==='RSI_DASH_JUMP_LANDING' && self.animationTime>=.09 && !facing &&
            opponent.professionId==='GM' && !opponent.superArmor && opponent.skillId==null &&
            opponent.mp<20 && opponent.facing===-sign && opponent.vx*sign< -950 &&
            self.lineId!=null && self.lineId===opponent.lastTouchLineId &&
            gap>=280 && dy>=0 && dy<75 && Math.abs(opponent.z-self.z)<40) {
          if (opponent.state==='RSI_DASH_JUMP' && opponent.animationTime>=.02) return [];
          if (opponent.state==='RSI_JUMP_DOWN') return [forward];
        }
        // The grounded dash double slash is already recovering. Keep the
        // first landing sample free and consider a punish as the landing opens.
        const spentDashSlash = lord && !advantage && hp > .45 && facing &&
          self.state === 'RSI_JUMP_LANDING' && self.animationTime <= .08 &&
          opponent.professionId === 'GM' && opponent.state === 'ESI_DASH_COMBO_SSK_ZZ' &&
          opponent.grounded && opponent.skillId == null && opponent.animationTime >= .80 &&
          Math.abs(opponent.vx) <= 90 && self.lineId != null && self.lineId === opponent.lineId &&
          gap <= 120 && Math.abs(dy) <= 35 && Math.abs(opponent.z-self.z) <= 35;
        if (!spentDashSlash) return armor;
        if (self.animationTime <= 1/120) return [];
      }
    }
    if (!lord && canAct && threatening && opponent.skillId != null && aligned && gap < 325 &&
        frame-threatSince >= 2 && frame-threatSince < 16 && !self.superArmor) {
      const evade=cast(self,'dodge');
      if (evade) return evade;
    }
    // A paid fall carrying the opponent past the lip can leave the
    // frozen target underneath the standing blade. Save the orbs.
    // If Z can reach after the turn, preserve the normal lip pickup.
    const jabAtLip=gap<=135 && Math.abs(self.z-opponent.z)<=35 && dy>=-70 &&
      dy+opponent.vy*5/60>=-95 && gap+opponent.vx*sign*5/60<=180;
    const fallingAway=!lord && !jabAtLip && !opponent.grounded && opponent.state==='RSI_DAMAGE_AIR_FALL' &&
      dy< -25 && opponent.vy<0 && opponent.vx*sign>0;
    if (fallingAway && self.grounded && free.has(self.state) && gap<360) {
      const floor=map?.lines?.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor) && (self.x-(sign>0?floor.start:floor.end)[0])*sign>95)
        return [sign>0?'LEFT':'RIGHT'];
      return [];
    }
    if (!fallingAway && self.awakening.orbs > 0 && !self.awakening.remaining &&
        gap < 290 && aligned && openingReach(self,opponent,map) && (threatening || targetHp < .45)) {
      const awakening = ordinaryAwakeningKeys(self,previous);
      // A frontal Shadow Step can start before Awakening freezes Raven.
      // Dash under armor into jab range, leaving room behind us to
      // punish the end of the step with Critical Dive.
      if (awakening && !lord && self.grounded && self.superArmor && facing &&
          self.state==='RSI_DASH' && self.vx*sign>=700 && !previous.includes('Z') &&
          !self.canNotAttackTime && !self.buffControls?.attackBlock &&
          self.lineId!=null && self.lineId===opponent.lineId && !self.buffControls?.dashBlock &&
          opponent.professionId==='RF' && opponent.grounded && opponent.state==='RSI_WAIT' &&
          opponent.facing===-sign && !opponent.buffControls?.skillBlock && canPayForShadowStep(opponent) &&
          Math.abs(self.z-opponent.z)<25 && map?.lines && cast(self,'dive')) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<8 &&
            Math.abs(floor.end[2]-floor.start[2])<25 &&
            [45,0,-gap,-600].every(d=>surfaceBelow(map,opponent.x+d*sign,self.y+40,self.z,25)===floor))
          return gap>=115?[forward]:[forward,'Z'];
      }
      // Raven can spend Shadow Step between the start of Awakening
      // and the stop. Judge the escape lane before choosing a command.
      // A close dash already reaches. Otherwise chase from above.
      if (awakening && lord && self.superArmor && self.grounded && facing &&
          opponent.professionId==='RF' && opponent.grounded && free.has(opponent.state) &&
          self.lineId!=null && self.lineId===opponent.lineId && !opponent.buffControls?.skillBlock &&
          !self.buffControls?.dashBlock && canPayForShadowStep(opponent,5/60) &&
          retreatArc(map,opponent,sign)?.reach>=600) {
        // A missed jump can leave LK walking beside a turning Raven.
        // Keep walking for a jab instead of freezing the new retreat.
        if (awakening.includes(forward) && gap+Math.max(0,opponent.vx*sign)*.1<=170 &&
            Math.abs(dy)<=25 && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
            !previous.includes('Z')) return [forward,'Z'];
        // At point-blank range a turning Raven can start Shadow Step
        // before the stop. Take the armored dash hit while it reaches.
        const fleeing=opponent.state==='RSI_DASH' && opponent.facing===sign && opponent.vx*sign>0;
        if (!fleeing && (self.state!=='RSI_DASH' || gap>170 || Math.abs(dy)>25)) return awakening;
        if (self.state==='RSI_DASH') {
          const closing=Math.max(0,(self.vx-opponent.vx)*sign);
          if (gap-closing*.095<202 && self.vx*sign>0 && knightArmorRemaining(self)>=.2 &&
              !self.canNotAttackTime && !self.buffControls?.attackBlock && !previous.includes('Z'))
            return [forward,'Z'];
          if (!fleeing) return awakening;
          if (!self.canNotJumpTime && !self.buffControls?.jumpBlock && !previous.includes('UP'))
            return [forward,'UP'];
          return [forward];
        }
        return previous.includes(forward) ? [] : [forward];
      }
      // Raven can land and use Shadow Step during Awakening's startup.
      // With armor and a clear escape lane, meet the landing with Z.
      if (awakening && lord && self.superArmor && self.grounded && facing &&
          self.state==='RSI_JUMP_LANDING' && self.lineId!=null &&
          opponent.professionId==='RF' && opponent.state==='RSI_JUMP_COMBO_Z' &&
          !opponent.grounded && opponent.lastTouchLineId===self.lineId && canPayForShadowStep(opponent) &&
          gap<=145 && Math.abs(opponent.z-self.z)<25 && dy>=0 && opponent.vy<0 &&
          dy+opponent.vy*4/60-2000*(4/60)**2<=0 &&
          Math.abs(opponent.vx)<40) {
        const floor=surfaceBelow(map,opponent.x,opponent.y+5,opponent.z,25);
        const landing={x:opponent.x,z:opponent.z,lineId:self.lineId};
        if (floor?.lineId===self.lineId && retreatArc(map,landing,sign)?.reach>=600) return tap('Z');
      }
      if (awakening) return awakening;
    }
    if (confirmed && captured && facing && gap < 345 && self.grounded && opponent.grounded) {
      // At point-blank range Dive can pass through LK. The fourth jab
      // reaches during the fresh front stagger, even if Roll is buffered.
      // Keep a damage margin in case the third slash was a critical.
      if (!lord && finishable && self.awakening.remaining>0 && self.state==='ESI_COMBO_ZZZ' &&
          opponent.professionId==='LK' && (opponent.state==='RSI_DAMAGE_BIG_BACK' ||
            opponent.state==='RSI_DAMAGE_BIG_FRONT' && contactSerial===self.stateSerial &&
            Math.hypot(gap,opponent.z-self.z)<=12 && opponent.facing===-sign && !opponent.manaBreak?.active) &&
          frame-lastHit<=12 && opponent.hp<=lastContactDamage*.6 && targetHp<=.01 &&
          !protectedTarget && !opponent.superArmor && !opponent.knockdown?.activated &&
          !opponent.manaBreak?.pendingDown && self.lineId!=null && self.lineId===opponent.lineId &&
          gap<=105 && Math.abs(dy)<15 && Math.abs(self.z-opponent.z)<25)
        return tap('Z');
      // Keep the standing catch with commands unless a paid hit has a concrete payoff.
      // A full red break absorbs the opener even at lethal HP.
      const canAbsorb=opponent.professionId==='GM' && (strongGuard || destructionReady(opponent));
      // A capped bar alone is no reason to cancel a confirmed jab.
      // The larger finishing margin needs both low HP and no imminent
      // break. Keep the ordinary last-hit estimate at lower MP.
      const gauge=opponent.manaBreak;
      const charging=gauge?.active || gauge?.pendingDown ||
        gauge?.charge>=gauge?.minimumCharge*.75 && !gauge.noDetonation;
      // A rear hit on Raven leaves his core facing away. Avoid cancelling
      // an attack that is already about to land for lethal damage.
      if (finishable && !protectedTarget && !charging && !opponent.knockdown?.activated &&
          opponent.professionId==='RF' && opponent.facing===sign && !opponent.core?.parrying &&
          self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<15 &&
          Math.abs(self.z-opponent.z)<20 && targetHp<=.005) {
        // Mortal Blow's moving hit and its ground fire have different IDs.
        // While the hit stop lasts, the stored launch velocity cannot move
        // the target away from a visible patch of fire.
        if (lord && self.skillId===ids.mortal && lastFlame!=null && frame-lastHit<=20 &&
            opponent.state==='RSI_DAMAGE_BIG_BACK' && opponent.hitStop>=.15 &&
            opponent.hp<=lastContactDamage*.10) {
          for (const {position:[x,y,z]} of flames.values())
            if (Math.abs(x-opponent.x)<65 && Math.abs(y-opponent.y)<15 &&
                Math.abs(z-opponent.z)<20) return [];
        }
        // Do not cancel the first jab into Sonic Blade if the rear
        // stagger and the fire that caused it still cover its startup.
        const ember=flames.get(lastFlame)?.position;
        if (lord && ember && opponent.state==='RSI_DAMAGE_BIG_BACK' &&
            !self.buffControls?.attackBlock && targetHp<=.003 &&
            opponent.hp<=lastContactDamage*.25 && frame-lastHit<=22 &&
            gap<=200 && opponent.vx*sign<=0 && Math.abs(opponent.vx)<=160 &&
            Math.abs(ember[0]-opponent.x)<90 && Math.abs(ember[1]-opponent.y)<15 &&
            Math.abs(ember[2]-opponent.z)<20 &&
            (self.skillId===ids.mortal || ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_COMBO_Z'].includes(self.state)))
          return tap('Z');
        // The first standing Z after a jump cut reaches sooner than Dive.
        if (!lord && lastJumpCut && frame-lastHit<=10 && self.state==='RSI_COMBO_Z' &&
            self.animationTime<=.11 && self.awakening.remaining>1 &&
            opponent.state==='RSI_DAMAGE_SMALL_BACK' && Math.abs(opponent.vx)<35 &&
            gap<=75 && opponent.hp<=lastContactDamage*.4) return tap('Z');
      }
      // A charged Mana Break still takes the triggering hit. A close
      // rear ZZZ can leave LK above jab damage but within the first
      // Dive hit. Keep both a low HP limit and a margin for criticals.
      if (!lord && nearCap && !pressingWall && self.awakening.remaining>1 &&
          self.state==='ESI_COMBO_ZZZ' && contactSerial===self.stateSerial && frame-lastHit<=12 &&
          opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_BIG_BACK' &&
          !protectedTarget && !opponent.knockdown?.activated && !gauge?.active && !gauge?.pendingDown &&
          gauge?.charge>=gauge?.minimumCharge && !gauge.noDetonation && opponent.mp>=gauge.minimumCharge &&
          targetHp<=.02 && opponent.hp<=lastContactDamage*1.5 && gap>=55 && gap<=105 &&
          self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<15 &&
          Math.abs(self.z-opponent.z)<25 && opponent.facing===sign && map?.lines) {
        const floor=map.lines.find(line=>line.lineId===self.lineId);
        if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<8 &&
            surfaceBelow(map,opponent.x+sign*115,opponent.y+40,opponent.z,25)===floor) {
          const dive=cast(self,'dive',pursuitReserve,70);
          if (dive) return dive;
        }
      }
      // Let a confirmed jab finish before cancelling into another skill.
      // Follow a recent ground flame with a free dash slash while the
      // visible fire still covers the staggered opponent.
      if (lord && !canAbsorb && finishable && !protectedTarget && !opponent.superArmor &&
          !opponent.knockdown?.activated && !opponent.manaBreak?.pendingDown &&
          self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<15 &&
          Math.abs(self.z-opponent.z)<20) {
        if ((self.state==='RSI_COMBO_Z' && contactSerial===self.stateSerial ||
             self.state==='RSI_COMBO_ZZ' && contactSerial===self.stateSerial-1) &&
            frame-lastHit<=14 && gap<=110 &&
            opponent.state==='RSI_DAMAGE_SMALL_BACK' && opponent.hp<=lastContactDamage*.35 &&
            targetHp<.005) return tap('Z');
        const fire=flames.get(lastFlame), flame=fire?.position;
        // A rear stagger can outlast the approach. Keep closing for
        // the free dash slash while the same fire still covers the
        // stationary target through the next pulse.
        // Trust a larger margin only on the fresh patch's own noncritical
        // hit. A late tick, a possible break or a fading stagger needs the
        // usual finisher. Keep the dash slash as a free follow-up.
        const covered=fire?.earlyHit && !charging && opponent.mp<gauge?.minimumCharge &&
          opponent.facing===sign && !opponent.core?.parrying && opponent.animationTime<=.35 &&
          Math.abs(flame[0]-opponent.x)<65;
        const rear=opponent.state==='RSI_DAMAGE_BIG_BACK' && opponent.grounded &&
          Math.abs(opponent.vx)<35 && opponent.hp<=lastContactDamage*(covered ? .3 : .2) && targetHp<=.003 &&
          gap<=365 && frame-lastHit<=30;
        if (flame && (rear || frame-lastHit<=25 && opponent.hp<=lastContactDamage*.6 &&
            opponent.state==='RSI_DAMAGE_BIG_FRONT' && gap<=330 && targetHp<=.012) &&
            !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
            Math.abs(flame[0]-opponent.x)<120 && Math.abs(flame[1]-opponent.y)<15 &&
            Math.abs(flame[2]-opponent.z)<20) {
          if (self.state==='RSI_DASH') return gap<250?tap('Z'):[forwardKey(sign)];
          if (self.state==='RSI_WALK' || ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state))
            return tap(forwardKey(sign));
        }
      }
      // A close Dive can pass through a staggered target. Against a knight
      // keep the rear jab chain. Against Raven only finish from the front
      // with a confirmed jab and no core to block the next slash.
      if (!lord && !protectedTarget && !opponent.superArmor &&
          self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<15 &&
          !charging && opponent.mp+20<gauge?.minimumCharge && targetHp<=.015 &&
          opponent.knockdown?.max>0 && !opponent.knockdown.activated &&
          frame-lastHit<=22 && contactSerial!=null && contactSerial>=self.stateSerial-1 &&
          ['RSI_COMBO_Z','ESI_COMBO_ZZ','ESI_COMBO_ZZZ'].includes(self.state)) {
        const distance=Math.hypot(gap,opponent.z-self.z);
        const kd=opponent.knockdown;
        const remaining=kd.max-kd.now-(kd.pending??0);
        if (opponent.professionId==='LK' && opponent.state==='RSI_DAMAGE_SMALL_BACK' &&
            opponent.facing===sign && distance<=110 && !destructionReady(opponent)) {
          // Reserve knockdown room for an extension. A lethal second
          // slash needs only the stagger from the confirmed rear jab.
          // Its damage estimate already uses the jab in the current mode.
          const jab=self.state==='RSI_COMBO_Z' ? contactSerial===self.stateSerial :
            self.state==='ESI_COMBO_ZZ' && contactSerial===self.stateSerial-1;
          if (jab && remaining>0 && targetHp<=.005 &&
              opponent.hp<=lastContactDamage*.4) return tap('Z');
          if (self.awakening.remaining>1 && nearCap && remaining>20 &&
              opponent.hp<=lastContactDamage*1.4) return tap('Z');
        }
        if (self.awakening.remaining>1 && remaining>20 && opponent.professionId==='RF' &&
            opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
            opponent.facing===-sign && distance<=135 && !opponent.core?.level && !opponent.core?.parrying &&
            self.state!=='ESI_COMBO_ZZZ') {
          // A critical opener can leave just more than a noncritical ZZ.
          // Keep the queued second slash, with ZZZ available if it falls short.
          const opener=self.state==='RSI_COMBO_Z' ? contactSerial===self.stateSerial :
            contactSerial===self.stateSerial-1;
          if (opponent.hp<=lastContactDamage*.6 || (opener && finishable)) return tap('Z');
        }
      }
      // Dive can pass through a rear stagger at body contact.
      // At body contact on a diagonal, Dive can clear the target
      // entirely. A rear jab can finish before the next MP gain.
      const closeRearFinish=!lord && targetHp<=.003 && opponent.hp<=lastContactDamage*.25 &&
        opponent.mp<gauge?.minimumCharge && !self.buffControls?.attackBlock &&
        Math.abs(opponent.z-self.z)>20;
      if (!lord && (closeRearFinish || nearCap && self.awakening.remaining>1) && !protectedTarget &&
          self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<12 &&
          Math.hypot(gap,opponent.z-self.z)<=90 && opponent.professionId==='RF' &&
          opponent.state==='RSI_DAMAGE_SMALL_BACK' && opponent.facing===sign &&
          !opponent.core?.parrying && !gauge?.active && !gauge?.pendingDown &&
          targetHp<=.025 && frame-lastHit<=22 && contactSerial!=null &&
          opponent.knockdown?.max>0 && !opponent.knockdown.activated &&
          opponent.knockdown.now+(opponent.knockdown.pending??0)+25<opponent.knockdown.max) {
        const landed=self.stateSerial-contactSerial;
        const two=self.state==='RSI_COMBO_Z' && landed===0 || self.state==='ESI_COMBO_ZZ' && landed===1;
        const one=self.state==='ESI_COMBO_ZZ' && landed===0 || self.state==='ESI_COMBO_ZZZ' && landed===1;
        // ZZ alone can finish a confirmed rear jab before Raven earns
        // enough MP to break. Keep the larger reserve for a longer string.
        if (two && closeRearFinish) return tap('Z');
        if (two && targetHp<=.008 && opponent.hp<=lastContactDamage*.55 &&
            opponent.mp+10<gauge?.minimumCharge && gauge.charge<gauge.minimumCharge)
          return tap('Z');
        if (!charging && opponent.mp+25<gauge?.minimumCharge &&
            (two && opponent.hp<=lastContactDamage*2.55 || one && opponent.hp<=lastContactDamage*1.1))
          return tap('Z');
      }
      // Mortal Blow holds a wall-pinned Raven in its fire for two ticks
      // and leaves time for one jab. In Destruction, budget the sequence
      // against the just-confirmed third slash and leave a full break.
      if (lord && nearCap && !charging && !protectedTarget && !opponent.superArmor &&
          self.state==='RSI_COMBO_ZZZ' && contactSerial===self.stateSerial && frame===lastHit &&
          self.awakening?.remaining>1 && self.wayOfSword?.state===-2 &&
          opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
          !opponent.core?.level && !opponent.awakening?.remaining && !opponent.knockdown?.activated &&
          !opponent.buffs?.some(b=>b.templateId===78) &&
          opponent.mp+28*Math.max(1,opponent.stats?.receivedMpMultiplier??1)<gauge?.minimumCharge &&
          targetHp<=.085 && opponent.hp<=lastContactDamage*6.35 &&
          self.lineId!=null && self.lineId===opponent.lineId && gap<=85 &&
          Math.abs(dy)<10 && Math.abs(self.z-opponent.z)<15) {
        const floor=map?.lines?.find(line=>line.lineId===self.lineId);
        if (normalFloor(floor) && (sign>0?floor.nextLine:floor.beforeLine)===-2 &&
            Math.abs((sign>0?floor.end:floor.start)[0]-opponent.x)<5 &&
            Math.abs(floor.start[1]-floor.end[1])<8) {
          const burn=cast(self,'mortal',Math.max(pursuitReserve,self.manaBreak.minimumCharge),100);
          if (burn) return burn;
        }
      }
      const burstFinish=nearCap && targetHp<=.03 && !charging && !pressingWall;
      if (!canAbsorb && (finishable || burstFinish)) {
        const finisher = lord
          ? cast(self,'mortal',pursuitReserve) ?? cast(self,'sonic',pursuitReserve) ?? cast(self,'impact',pursuitReserve)
          : cast(self,'dive',pursuitReserve) ?? cast(self,'sonic',pursuitReserve) ?? cast(self,'rush',pursuitReserve);
        // The passive projectile can land one tick before the sword. On
        // the first active jab tick let the blade resolve before buying a
        // finisher. A miss or a surviving target is reassessed next tick.
        if (lord && finisher && !protectedTarget &&
            self.state==='RSI_COMBO_Z' && contactSerial!==self.stateSerial &&
            !self.hitStop && !self.worldStop && !opponent.manaBreak?.pendingDown &&
            self.lineId!=null && self.lineId===opponent.lineId && gap<=150 &&
            Math.abs(dy)<15 && Math.abs(self.z-opponent.z)<20 && targetHp<=.008 &&
            opponent.state.startsWith('RSI_DAMAGE_SMALL_') && opponent.animationTime<=.5 &&
            events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
              e.origin?.skillId===21402 && !e.guarded && !e.countered && e.amount>0)) {
          const jab=combatProfile?.(self)?.states?.RSI_COMBO_Z, window=jab?.raw?.ATTACK_TIME0;
          if (window && self.animationTime>=window['1'] && self.animationTime<window['2'] &&
              self.animationTime-window['1']<actionAnimationSpeed(self,jab)/60) return [];
        }
        if (finisher) return finisher;
      }
      const shortPickup=lord && self.mp<self.mpMax*.65 && shortArmorPickup(self,opponent,map,sign);
      if (groundedStagger && contacts >= 3 && gap <= 165 && targetHp > .45 &&
          (self.mp >= self.mpMax * .65 || shortPickup) &&
          (lord || !saveGmBreakAtLip(self,opponent,map)) &&
          !opponent.buffs.some(buff => lord ? buff.templateId === 78 : [237,249].includes(buff.templateId))) {
        // After the spike, a light hit can leave LK ready to roll
        // out of Power Break on auto guard. Finish the jabs first.
        const preserve=!lord && opponent.professionId==='LK' && opponent.state.startsWith('RSI_DAMAGE_SMALL_') &&
          opponent.mp>=opponent.manaBreak?.minimumCharge && !(opponent.cooldowns?.[21217]>0) &&
          self.state==='RSI_COMBO_Z' && self.lineId===opponent.lineId && gap<135 &&
          opponent.knockdown?.now<.56*opponent.knockdown?.max;
        // A capped defender can cash in the last jab's MP for Endurance
        // before the debuff connects. Do not pay for the guard trigger.
        const guardAtCap=!lord && opponent.professionId==='GM' &&
          (opponent.buffs.some(b=>b.templateId===238) ||
          !(opponent.cooldowns?.[ids.ironBody]>0) &&
          opponent.loadout?.some(s=>s?.skillId===ids.ironBody && opponent.mp>=(s.branchId==='memo-27'?102:120))) &&
          opponent.knockdown?.max>0 &&
          opponent.knockdown.now+Math.max(0,opponent.knockdown.pending??0)>=opponent.knockdown.max;
        if (guardAtCap) return tap(away);
        const debuff = !preserve && !pressingShelf && cast(self,lord ? 'armorBreak' : 'powerBreak',
          Math.max(reserve,pursuitReserve,shortPickup?100:0));
        if (debuff) return debuff;
      }
    }
    if (!lord && groundedStagger && facing && self.grounded && opponent.grounded && !opponent.superArmor &&
        self.lineId != null && self.lineId === opponent.lineId && Math.abs(dy) < 48 && Math.abs(opponent.z-self.z) < 45 && gap <= 180) {
      // The state immediately after the cancel takes Z as a fresh opener.
      if (groundCancelSerial !== null && self.stateSerial === groundCancelSerial + 1 &&
          ['RSI_WAIT', 'ESSI_SWORD_WAIT', 'RSI_WALK', 'RSI_DASH'].includes(self.state)) {
        if (!advantage && opponent.hp>lastContactDamage*2 && gmCarrySlideToLip(self,opponent,map,sign,gap))
          return [forward];
        return tap('Z');
      }
      if (contactSerial === self.stateSerial) {
        if (self.state === 'ESI_COMBO_ZZZ' || self.state === 'RSI_COMBO_ZZZ') {
          groundCancelSerial = self.stateSerial;
          return self.animationTime >= .266 ? tap(forward) : [];
        }
        if (self.state === 'ESI_DASH_COMBO_SSK_ZZ' || self.state === 'RSI_DASH_COMBO_ZZ') {
          groundCancelSerial = self.stateSerial;
          return [forward];
        }
      }
    }
    if (attack(self) && self.skillId == null) {
      // A connected dash spin can hit again every 0.2 seconds. Give its
      // effect one more interval before walking out. Skill cancels run above.
      if (!lord && self.state === 'ESI_DASH_COMBO_SGM_XX_ATTACK' && frame - lastDashSpinHit <= 16) return [];
      if (!facing && self.grounded) return [forward];
      if (!lord && /XX_DOWN_X_(START|LOOP)$/.test(self.state) && !protectedTarget && aligned && gap < 200) return tap('X');
      // The second swing hits around .266. Buffer the spin during the .271
      // branch window using the preceding confirmed contact in this string.
      if (!lord && /(?:^|_)COMBO_XX$/.test(self.state) && frame-lastHit < 45 &&
          aligned && gap < 285 && self.animationTime < .271) return ['DOWN',...tap('X')];
      if (contactSerial === self.stateSerial && aligned) {
        if (lord && lkWouldStepIntoPit(self,map,combatProfile)) return [away];
        if (!lord && opponent.hp>lastContactDamage*3 &&
            gmCanRestartJab(self,opponent,map,combatProfile,groundCancelSerial===self.stateSerial)) {
          groundCancelSerial=self.stateSerial;
          return [forward];
        }
        const repeat=lord && delayedStandingSerial===self.stateSerial && jabCount===4 &&
          opponent.mp>=reserve+35 && targetHp>=.20 && !nearCap;
        // Preserve the first jab out of an awakening catch. Only vary
        // an established string, including pickups with retained knockdown.
        const gauge=opponent.manaBreak,kd=opponent.knockdown;
        const established=contacts>=3 || kd?.now>=.4*kd?.max;
        const charging=lord && established && !nearCap && !gauge?.pendingDown && !gauge?.active &&
          gauge?.charge>=gauge?.minimumCharge*.75 && opponent.mp>=gauge.charge+45;
        const turned=dashThrough && frame-dashThrough.frame<=55 && self.facing===-dashThrough.facing;
        if ((charging || (repeat || turned) && !advantage && contacts>=4) && opponent.hp>lastContactDamage*2 &&
            lkCanWaitForSecondZ(self,opponent,map,combatProfile,charging)) return [];
        if (lord && self.state === lkDashZ && facing && groundedStagger && self.animationTime < .31 &&
            !previous.includes('X') && lkDashPushKeepsStanding(self,opponent,map,events,gap)) {
          lkPushSerial = self.stateSerial;
          return ['X'];
        }
        if (self.state === 'RSI_COMBO_ZZZ' && lord && self.animationTime > .27) return [away];
        if (!lord && /(?:^|_)COMBO_X$/.test(self.state)) return tap('X');
        if (!lord && /(?:^|_)COMBO_XX$/.test(self.state)) return ['DOWN',...tap('X')];
        if ((!lord && self.state === 'RSI_DASH_COMBO_X') || /COMBO_ZZZ$/.test(self.state)) return tap('X');
        if (/COMBO_(?:SSK_)?Z{1,2}$/.test(self.state)) return tap('Z');
        if (!self.grounded) return [];
      }
      return self.animationTime > .45 ? [forward] : [];
    }
    if (!canAct) return [];
    if (!self.superArmor && threatening && aligned && gap < 195 && frame >= nextDefense && frame-threatSince >= 3 && !punished && !confirmed) {
      let defense;
      if (lord) defense = facing && opponent.skillId == null ? cast(self,'counter') : cast(self,'roll');
      else defense = (facing && (cast(self,'charge',chargeBudget) ?? cast(self,'rush',budget))) || cast(self,'dodge');
      if (defense) { nextDefense=frame+22; return defense; }
      if (gap > 96 && repeats >= 1) return [away,'UP'];
    }
    // Two fighters can share a flat Besma deck at substantial world-depth
    // separation. Keep the paid approach when its catch is still available.
    if (!lord && !aligned && Math.abs(dy) < 45) {
      const opener = gmDiagonalOpener(self,opponent,map,dx,opponent.z-self.z);
      if (opener && !cast(self,'dive',budget) && !cast(self,'charge',chargeBudget) && !cast(self,'rush',budget))
        return tap(opener);
    }
    if (facing && aligned && self.grounded) {
      let entry = null;
      if (!captured && !commandInReach && lord) {
        if (gap > 195 && gap <= catchRange && Math.abs(dy) < 80) {
          entry = openingMortal;
          if (entry && opponent.professionId==='RF' && canPayForShadowStep(opponent)) {
            // At the end of a flat deck, a Raven facing out can slide
            // back through Mortal Blow before the freeze. Keep a break
            // and meet the turn with the usual dash jump pickup.
            if (self.awakening?.remaining>0 && self.mp<reserve+100 && gap>=280 && gap<=405 &&
                opponent.grounded && opponent.state==='RSI_WAIT' && opponent.facing===sign &&
                !opponent.superArmor && !protectedTarget && !threatening &&
                self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<20 &&
                Math.abs(opponent.z-self.z)<25 && self.canNotJumpTime<=0 &&
                !self.buffControls?.dashBlock && !previous.includes('UP')) {
              const deck=map?.lines?.find(line=>line.lineId===self.lineId);
              if (normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<=8 &&
                  Math.abs((sign>0?deck.end:deck.start)[0]-opponent.x)<=40 &&
                  (sign>0?deck.nextLine:deck.beforeLine)===-1) {
                if (self.state==='RSI_DASH') return [forward,'UP'];
                if (['RSI_WALK','RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state)) return tap(forward);
              }
            }
            // At a short face-to-face gap, Raven can step through Mortal
            // Blow. Keep the break reserve and meet the exit with jump Z.
            if (self.superArmor && self.awakening?.remaining>0 && gap<=305 &&
                opponent.grounded && opponent.state==='RSI_WAIT' && opponent.facing===-sign &&
                !opponent.superArmor && !protectedTarget && !threatening &&
                self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<25 &&
                Math.abs(opponent.z-self.z)<30 && self.canNotJumpTime<=0 &&
                !previous.includes('UP') && !cast(self,'mortal',reserve)) return ['UP'];
            // Keep the armored chase while Raven can step through a moving Mortal Blow.
            if (self.superArmor && gap<=450 && ['RSI_DASH','RSI_DASH_END','RSI_WALK'].includes(opponent.state) && opponent.grounded &&
                opponent.facing===sign && opponent.vx*sign>=750 && !opponent.superArmor &&
                self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<=20 &&
                Math.abs(opponent.z-self.z)<=35) {
              return self.state==='RSI_DASH'?[forward]:tap(forward);
            }
            // Only commit to the turn if the dash can cover the stop.
            // Rejecting the orb at dispatch would erase the approach input.
            const stop=openScreenTarget(opponent) && ravenTurnCatch.start(self,opponent,map,previous,frame);
            if (stop) return stop;
            if (!cast(self,'mortal',reserve)) {
              const probe=baitRavenStep(self,opponent,map,previous);
              if (probe) return probe;
            }
          }
          // Give the first step after a turn a sample to settle. A retreating
          // Raven can take Shadow Step before Mortal Blow stops the screen.
          if (entry && gap <= 400 && self.state === 'RSI_WALK' &&
              self.animationTime <= 1/60 && Math.abs(self.vx) <= 90 &&
              !protectedTarget && opponent.professionId === 'RF' &&
              opponent.state === 'RSI_WALK' && opponent.grounded && opponent.facing === sign &&
              opponent.vx * sign > 300 && self.lineId != null && self.lineId === opponent.lineId &&
              Math.abs(dy) <= 20 && Math.abs(opponent.z-self.z) <= 35 && canPayForShadowStep(opponent)) {
            lkMortalReadFrame = frame + 1;
            return [];
          }
          if (!entry && gap <= 345 && (closing || punished)) entry = cast(self,'sonic',budget);
          if (!entry && !self.superArmor && gap <= 400) {
            entry = cast(self,'impact',readEscape ? Math.max(reserve,budget) : budget);
            // A Raven rising from another platform can already be
            // above Impact Smash by the first active swing.
            if (entry && opponent.professionId==='RF' && !opponent.grounded &&
                (opponent.state==='RSI_JUMP_UP' || opponent.state==='RSI_JUMP_COMBO_Z') &&
                opponent.vy>0 && opponent.lastTouchLineId!=null && opponent.lastTouchLineId!==self.lineId) {
              const startup=11/60;
              if (opponent.y-self.y+opponent.vy*startup-2000*startup*startup>90) return [];
            }
            if (entry && lkGmWillFallBelowImpact(self,opponent,map,sign,gap)) return [];
          }
        } else if (gap <= 195 && (punished || gap > 112)) {
          // Rebuild the break reserve with a close jab against the core.
          // Farther out, Roll can cross the guard and set up a dash catch.
          if (gap<=130 && opponent.professionId==='RF' && parryStates.has(opponent.state) &&
              self.mp<self.manaBreak.minimumCharge && self.superArmor && opponent.grounded && self.lineId!=null &&
              self.lineId===opponent.lineId && Math.abs(dy)<35) return tap('Z');
          // Stay in dash when Armor Break could slide below a guarded GM.
          // Check the ascent too, so we do not spend on the very next tick
          // if GM jumps as the initial ground approach comes into range.
          if (opponent.professionId==='GM' && self.state==='RSI_DASH' && facing &&
              self.superArmor && self.buffs.some(b=>b.templateId===18) &&
              self.mp<self.manaBreak.minimumCharge && opponent.buffs.some(b=>b.templateId===238) &&
              self.grounded && self.lineId!=null && gap>112 && Math.abs(self.z-opponent.z)<35) {
            const low=opponent.grounded && self.lineId===opponent.lineId &&
              opponent.state==='RSI_WAIT' && dy< -35 && gap>145;
            const rising=!opponent.grounded && opponent.lastTouchLineId===self.lineId &&
              (opponent.state==='RSI_JUMP_UP' || opponent.state==='RSI_DASH_JUMP') &&
              opponent.vy>1000 && dy+opponent.vy*.1>100;
            const lane=(low || rising) && retreatLane(map,self,sign);
            if (lane?.reach>=650 && (low || (lane.origin.end[1]-lane.origin.start[1])*sign< -35))
              return [forward];
          }
          // Require space beyond the runner for a dash jump landing.
          // Carry Iron Body over a fleeing Raven. A ground swing here
          // leaves too little MP to buy a second catch and still break.
          if (self.superArmor && facing && self.grounded && self.state==='RSI_DASH' &&
              self.mp>=reserve && self.mp<reserve+100 && opponent.professionId==='RF' &&
              opponent.state==='RSI_DASH' && opponent.facing===sign && !opponent.superArmor && canPayForShadowStep(opponent) &&
              self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<=20 &&
              Math.abs(self.z-opponent.z)<25 && gap>=155 && gap<=195 && self.vx*sign>950 && opponent.vx*sign>=700 &&
              surfaceBelow(map,opponent.x+sign*370,opponent.y+45,opponent.z,25)?.lineId===self.lineId &&
              self.canNotJumpTime<=0 && !previous.includes('UP')) return [forward,'UP'];
          entry = cast(self,'armorBreak',budget) ?? cast(self,'roll',budget);
        }
      } else if (!captured && !commandInReach) {
        // An opening stab that misses refunds half of its payment. With the
        // Reversed trait this is also an economical midrange whiff punish.
        // A dash jumper closing from the same deck reaches stab range
        // on the next sample. Catch takeoff before a fast fall can
        // change which side of the blade the target will occupy.
        const takeoff=opponent.professionId==='GM' && !protectedTarget && !opponent.superArmor &&
          self.state==='RSI_WALK' && self.lineId!=null && opponent.lastTouchLineId===self.lineId &&
          opponent.state==='RSI_DASH_JUMP' && opponent.facing===-sign && opponent.vy>2000 &&
          opponent.vx*sign< -650 && Math.abs(dy)<25 && Math.abs(self.z-opponent.z)<30 &&
          gap+(opponent.vx-self.vx)*sign/60<545;
        if ((!recentPressure || gap > 245) && (gap < 545 || takeoff) && Math.abs(dy) < 75 &&
            (threatening || !opponent.superArmor)) entry = cast(self,'dive',budget);
        // At body contact the dive may travel past a low jumper. The
        // first charge hit reaches the crossing before a landing reply.
        if (entry && self.state==='RSI_JUMP_LANDING' && self.lineId!=null &&
            opponent.professionId==='LK' && !opponent.grounded && opponent.facing===-sign &&
            !protectedTarget && !opponent.superArmor && opponent.wayOfSword?.state!==-2 &&
            opponent.skillId==null && !opponent.worldStop && !opponent.hitStop &&
            self.mp<self.manaBreak.minimumCharge && dy>=0 && dy<=60 &&
            Math.hypot(gap,opponent.z-self.z)<=21 && map?.lines) {
          const rising=opponent.state==='RSI_JUMP_UP' && opponent.vy>0 && opponent.vy<=750 &&
            opponent.lastTouchLineId!=null && opponent.lastTouchLineId!==self.lineId &&
            surfaceBelow(map,opponent.x,self.y,opponent.z,25)?.lineId===opponent.lastTouchLineId;
          // A falling second slash settles on our floor much sooner.
          // Outside body overlap LK can roll between the charge hits.
          const falling=opponent.state==='RSI_DASH_JUMP_COMBO_ZZ' && opponent.vy<0 &&
            opponent.lastTouchLineId===self.lineId && Math.hypot(gap,opponent.z-self.z)<=9;
          const floor=map.lines.find(l=>l.lineId===self.lineId);
          if ((rising || falling) && normalFloor(floor) &&
              Math.abs(floor.start[1]-floor.end[1])<=8 &&
              gmPitRoom(self,map)>gmChargeBrake+850*DRASTIC_CHARGE_MIN_LOOP_SECONDS+
                .15*Math.max(0,self.vx*self.facing)) {
            const charge=cast(self,'charge',chargeBudget);
            if (charge) return charge;
          }
        }
        // A fast armored landing can carry the first running slash into
        // Raven's back. Do not give him the startup of a paid Dive to escape.
        if (entry && !threatening && self.superArmor && self.mp < self.manaBreak?.minimumCharge &&
            self.state==='RSI_DASH' && self.grounded && self.facing===sign && self.vx*sign>=1000 &&
            opponent.professionId==='RF' && opponent.grounded && opponent.state==='RSI_WAIT' &&
            self.lineId!=null && self.lineId===opponent.lineId && opponent.facing===sign &&
            !protectedTarget && !opponent.superArmor && canPayForShadowStep(opponent) &&
            !self.canNotAttackTime && !previous.includes('Z') && gap>=300 && gap<=450 &&
            Math.abs(dy)<20 && Math.abs(self.z-opponent.z)<30) return ['Z'];
        // With Victorious Sword, the first Rushing Sword swing can reach a
        // fleeing Raven before the turn. Keep enough MP to break on a miss.
        if (entry && !threatening && bladeActive && gap>425 &&
            ((self.state==='RSI_DASH' && self.vx*sign>=1000) ||
             (self.state==='RSI_WALK' && self.vx*sign>=500 && gap<=480)) &&
            canCutOffRavenDash(self,opponent,map,sign,gap) && canPayForShadowStep(opponent)) {
          const rush=cast(self,'rush',Math.max(budget,reserve));
          if (rush) return rush;
        }
        if (entry && !threatening && opponent.professionId === 'RF' && opponent.grounded &&
            self.lineId != null && self.lineId === opponent.lineId && opponent.facing === sign &&
            free.has(opponent.state) && gap >= 300 && gap <= 425 && canPayForShadowStep(opponent)) {
          // A retreat-facing Raven can pass through the Dive with Shadow Step.
          return cast(self,'rush',budget) ?? [forward];
        }
        if (entry && opponent.state === rfParry && opponent.stateSerial !== followedParrySerial &&
            canWalkThroughParryRecovery(self,opponent,map,sign,gap,dy)) {
          // Commit only after seeing the guard, with level floor for the approach.
          followedParrySerial = opponent.stateSerial;
          parryFollow = {serial:followedParrySerial,floor:self.lineId,sign,last:frame,until:frame+10,idle:false};
          return [forward];
        }
        if (!entry && gap < 425 && (closing || punished)) entry = cast(self,'sonic',budget);
        if (!entry && bladeActive && gap < 175) entry = cast(self,'dodge',budget);
        if (!entry && (!recentPressure || gap > 155) && gap <= 490) {
          if (threatening) entry = cast(self,'rush',budget);
          if (!entry) {
            // Account for the compulsory loop and the approach carried through startup.
            const runway=gmChargeBrake+850*DRASTIC_CHARGE_MIN_LOOP_SECONDS+.15*Math.max(0,self.vx*self.facing);
            const room=gmPitRoom(self,map);
            if (room<240 && !threatening && gap<=110 && !opponent.superArmor && opponent.grounded &&
                self.lineId===opponent.lineId && self.state==='RSI_WAIT') return tap('Z');
            const charge = room>runway ? cast(self,'charge',chargeBudget) : null;
            // The charge carries GM off the end if Raven jumps. At the
            // start of an armored dash the running jab keeps more options.
            if (charge && self.superArmor && !threatening && !confirmed && self.mp<self.manaBreak?.minimumCharge &&
                self.state==='RSI_DASH' && Math.abs(self.vx)<150 && self.facing===sign &&
                opponent.professionId==='RF' && opponent.grounded && opponent.facing===sign &&
                opponent.state==='RSI_WAIT' && self.lineId!=null && self.lineId===opponent.lineId &&
                !protectedTarget && !opponent.superArmor && !canPayForShadowStep(opponent) &&
                gap>=285 && gap<=385 && Math.abs(dy)<20 && Math.abs(self.z-opponent.z)<30 &&
                !previous.includes('Z') && !self.canNotAttackTime) {
              const floor=map?.lines?.find(l=>l.lineId===self.lineId);
              if (normalFloor(floor) && ((sign>0?floor.end:floor.start)[0]-opponent.x)*sign<185)
                return ['Z'];
            }
            // When the charge would empty the bar before catching a
            // retreating Raven, save the armor for the dash approach.
            if (charge && self.superArmor && !threatening && !confirmed && self.mp<self.manaBreak?.minimumCharge &&
                opponent.professionId==='RF' && self.grounded && opponent.grounded &&
                self.lineId!=null && self.lineId===opponent.lineId && self.facing===sign &&
                opponent.facing===sign && opponent.state==='RSI_DASH' && opponent.vx*sign>=650 &&
                Math.abs(dy)<25 && Math.abs(self.z-opponent.z)<30 && !opponent.superArmor && !protectedTarget) {
              if (self.state==='RSI_WALK' && self.canNotJumpTime<=0 && gap>325) return [forward];
              // At dash-jump landing speed, the launch can reach before
              // the first charge hit and still earn MP for the pickup.
              if (self.state==='RSI_DASH' && self.vx*sign>1000 && gap>=135 && gap<=235 &&
                  !previous.includes('X') && !self.canNotAttackTime) return ['X'];
            }
            if (charge && !threatening && !confirmed && !previous.includes('UP') &&
                gmCanDashJumpAfterRetreat(self,opponent,map,sign,gap,dy)) return [forward,'UP'];
            entry = charge ?? cast(self,'rush',budget);
          }
        }
        if (!entry && gap <= 165 && threatening) entry = cast(self,'dodge',budget);
      }
      if (entry) return entry;
      if (!lord && !advantage && !previous.includes('UP') && gmCanJumpOverDash(self,opponent,map,gap))
        return [forward,'UP'];
      // Dash Z reaches the target on the ninth or tenth tick. A retreating
      // opponent can move out of the swing before then.
      if (!lord && self.state === 'RSI_DASH' && opponent.grounded && !opponent.superArmor &&
          (!threatening || self.superArmor || punished) && self.lineId != null && self.lineId === opponent.lineId &&
          Math.abs(dy) < 55 && Math.abs(opponent.z-self.z) < 45 && gap > 155 &&
          (gap <= gmDashZRange(opponent,sign) || (!advantage && gmCanCatchLkLanding(self,opponent,map,sign,gap,lastKnightLanding,frame)))) {
        if (!advantage && gmCanJumpOverFundedDrill(self,opponent,map,previous)) return [away,'UP'];
        const brake=gmBrakeBeforeArmor(self,opponent,map,sign,gap,previous,away);
        if (brake !== null) return brake;
        return tap('Z');
      }
      // Use the extended sword at range when the paid catch is unavailable.
      if (lord && bladeActive && opponent.grounded && !opponent.superArmor && gap > 205 && gap <= 500 &&
          Math.abs(dy) < 45 && Math.abs(opponent.z-self.z) < 45) return tap('Z');
      // Start the dash attack early enough to meet a moving target. A
      // retreating opponent covers more distance before the ninth-tick hit.
      // A grounded RF dash starts early at low MP. Meet it on the same input sample.
      const lowMpRfDash = !advantage && opponent.professionId==='RF' && opponent.state==='RSI_DASH' &&
          opponent.facing===-sign && opponent.vx*sign < -400 && self.vx*sign > 400 && opponent.mp < 30;
      if (lord && !bladeActive && self.state==='RSI_DASH' && opponent.grounded &&
          self.lineId!=null && self.lineId===opponent.lineId && Math.abs(dy)<60 && Math.abs(opponent.z-self.z)<55 &&
          !opponent.superArmor && (!threatening || self.superArmor || punished) &&
          gap>145 && gap<=(lowMpRfDash ? 690 : lkDashZRange(opponent, sign))) {
        // Keep the fast landing step, then release the direction to re-arm the
        // ground dash. An immediate slash exposes its recovery to a return jump.
        const landingStep = lkWasGrounded === false && self.animationTime < .02 &&
          self.vx * sign > 1050 && previous.includes(forward);
        const retreatingMirror = cleanMirror && opponent.state === 'RSI_WALK' &&
          opponent.facing === sign && opponent.vx * sign > 420 && gap >= 235 && gap <= 325 &&
          self.mp < 25 && opponent.mp < 25 && !opponent.awakening?.orbs && !opponent.awakening?.remaining;
        if (retreatingMirror) {
          if (frame === releaseLandingDashAt) return [];
          if (landingStep) {
            releaseLandingDashAt = frame + 1;
            return [forward];
          }
        }
        return tap('Z');
      }
      // GM's heavy opener reaches a grounded target before either jab would.
      if (!lord && gap > 145 && gap <= 345 && !opponent.superArmor &&
          (commandInReach || recentPressure || punished || opponent.vx * sign > 100)) return tap('X');
      // At a short drop, the tip of standing Z passes above a falling
      // Raven. Walk off before pressing Z to meet him in the air.
      if (lord && !bladeActive && self.state==='RSI_WALK' && self.grounded && self.lineId!=null &&
          opponent.professionId==='RF' && opponent.state==='RSI_DAMAGE_AIR_SMALL' && opponent.vy<0 &&
          gap>=115 && gap<=145 && dy<=-20 && dy>=-95 && Math.abs(self.z-opponent.z)<25) {
        const floor=map?.lines?.find(l=>l.lineId===self.lineId);
        const lower=surfaceBelow(map,opponent.x,opponent.y,opponent.z,25);
        if (normalFloor(floor) && normalFloor(lower) && lower.lineId===opponent.lastTouchLineId) {
          const room=((sign>0?floor.end:floor.start)[0]-self.x)*sign;
          const drop=self.y-lower.start[1];
          if (room>=0 && room<35 && drop>=210 && drop<=275) return [forward];
        }
      }
      if (gap <= (bladeActive ? 205 : lord ? 145 : 155)) {
        approachFrames=0;
        // On the first downhill landing sample, a retreating LK can awaken
        // before dash Z reaches him. Roll reaches the same lane sooner.
        if (lord && !advantage?.cautious && !bladeActive && !confirmed && lkWasGrounded === false &&
            self.state === 'RSI_DASH' && self.animationTime <= 1/120 && self.vx*sign >= 1100 &&
            opponent.professionId === 'LK' && opponent.state === 'RSI_DASH_END' &&
            opponent.animationTime <= 1/120 && opponent.facing === sign && opponent.vx*sign >= 700 &&
            opponent.awakening?.orbs > 0 && !opponent.awakening.remaining && !self.awakening?.orbs &&
            self.lineId != null && self.lineId === opponent.lineId && gap >= 60 && gap <= 110 &&
            dy < -10 && dy >= -45 && Math.abs(opponent.z-self.z) <= 30) {
          const floor = map?.lines?.find(line=>line.lineId===self.lineId);
          if (normalFloor(floor) && Math.abs(floor.end[2]-floor.start[2]) <= 25 &&
              (floor.end[1]-floor.start[1])*sign < -30) {
            const edge = (sign > 0 ? floor.end : floor.start)[0];
            if ((edge-self.x)*sign >= 405) {
              const roll = cast(self,'roll',Math.max(reserve,budget),15);
              if (roll) return roll;
            }
          }
        }
        const heavy = !lord && !advantage?.paid &&
            (self.state === 'RSI_DASH' || (recentPressure && (!threatening || gap > 100)));
        if (heavy && confirmed && gmJabBeforeDrop(self,opponent,map,gap,combatProfile)) return tap('Z');
        return tap(heavy ? 'X' : 'Z');
      }
    }
    return approach(self,opponent,map,dx,dy,stayBelow);
  }
  return {reset,input(self,opponent,events=[],map) {
    frame++;
    if (lord) for (const e of events) {
      if (e.actorId===self.id && e.type==='effectStarted' && e.skillId===ids.mortal &&
          e.name?.endsWith('Fire_Ground') && e.birthAnchor?.position)
        flames.set(e.effectId,{position:e.birthAnchor.position,start:frame});
      if (e.type==='effectEnded') flames.delete(e.effectId);
    }
    delayedJab?.observe(self,opponent,events,frame);
    if (!lord && opponent.professionId === 'LK' && opponent.grounded &&
        opponent.state === 'RSI_JUMP_LANDING') lastKnightLanding = {frame,line:opponent.lineId};
    let held=decide(self,opponent,events,map);
    held=shelfGuard?.keys(self,opponent,map,frame,previous,held) ?? held;
    // Critical Dive pushes the target toward an incline. Walking into
    // jab range preserves the launch instead of spinning past the seam.
    if (!lord && !self.skillId && self.facing===Math.sign(opponent.x-self.x) &&
        (self.state==='RSI_WAIT' || self.state==='RSI_WALK') && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && !opponent.superArmor &&
        opponent.state.startsWith('RSI_DAMAGE_BIG_') && opponent.knockdown?.now<5 &&
        opponent.mp<40 && frame-lastHit>=35 && frame-lastHit<68 &&
        Math.abs(self.z-opponent.z)<15 && Math.abs(self.y-opponent.y)<10 &&
        Math.abs(self.x-opponent.x)<=205 && Math.abs(self.x-opponent.x)>=100 &&
        (held.includes('X') || held.includes('Z'))) {
      const lane=retreatLane(map,self,self.facing);
      if (lane?.linked && lane.local>=400 && lane.local<760 && lane.rise>=150)
        held=Math.abs(self.x-opponent.x)>145?[forwardKey(self.facing)]:['Z'];
    }
    // In a close low-life scramble, prepare for the rising jab before
    // losing the cast window to the roll. Keep the full break reserve.
    if (lord && self.hp>0 && self.hp<=self.hpMax*.20 && opponent.hp>0 && opponent.hp<=opponent.hpMax*.15 &&
        self.state==='RSI_WAIT' && self.grounded && !self.superArmor && self.skillId==null &&
        !self.manaBreak.active && !self.manaBreak.pendingDown && !self.hitStop && !self.worldStop && !self.inputLock &&
        opponent.grounded && opponent.invincible && opponent.mp<opponent.manaBreak.minimumCharge &&
        /^RSI_DAMAGE_DOWN_(FRONT|BACK)$/.test(opponent.state) &&
        self.lineId!=null && self.lineId===opponent.lineId && Math.abs(self.x-opponent.x)<230 &&
        Math.abs(self.y-opponent.y)<45 && Math.abs(self.z-opponent.z)<45 &&
        held.every(k=>k==='LEFT'||k==='RIGHT')) {
      held=cast(self,'ironBody',self.manaBreak.minimumCharge) ?? held;
    }
    // After a paid break, Raven can spend Awakening beneath a high ledge
    // and reach LK with a descending Z before his own rising slash.
    if (lord && activeBreakAdvantage?.paid && !activeBreakAdvantage.groundFire &&
        opponent.professionId==='RF' && opponent.awakening?.remaining>0 &&
        self.grounded && self.lineId!=null && self.state==='RSI_WALK' &&
        self.facing*(opponent.x-self.x)>250 && self.facing*(opponent.x-self.x)<350 &&
        opponent.facing===-self.facing && opponent.vx*self.facing< -400 &&
        !opponent.grounded && opponent.state==='RSI_JUMP_DOWN' && opponent.vy< -600 &&
        opponent.y-self.y>250 && opponent.y-self.y<340 && Math.abs(self.z-opponent.z)<25 &&
        !self.superArmor && !opponent.superArmor && !opponent.invincible &&
        held.length===1 && held[0]===forwardKey(self.facing)) {
      held=cast(self,'ironBody',self.manaBreak.minimumCharge,50) ?? held;
    }
    // When a funded Raven can armor through the returning dash jab,
    // spend the surplus on the approach and keep a full break.
    if (lord && activeBreakAdvantage?.paid && !activeBreakAdvantage.groundFire &&
        opponent.professionId==='RF' && self.state==='RSI_DASH' && self.grounded &&
        opponent.state==='RSI_DASH' && opponent.grounded && self.lineId!=null &&
        self.lineId===opponent.lineId && self.facing===-opponent.facing &&
        self.facing*(opponent.x-self.x)>=440 && self.facing*(opponent.x-self.x)<=530 &&
        self.vx*self.facing>650 && opponent.vx*self.facing< -650 &&
        self.mp>=self.mpMax*.9 && opponent.mp>=50 && !(opponent.cooldowns?.[24203]>0) &&
        opponent.loadout?.some(skill=>skill?.skillId===24203) && Math.abs(self.z-opponent.z)<25 &&
        !self.superArmor && !opponent.superArmor && !opponent.invincible &&
        held.includes('Z') && !previous.includes('Z')) {
      held=cast(self,'ironBody',self.manaBreak.minimumCharge,50) ?? held;
    }
    if (lord && opponent.professionId === 'RF') {
      if (canPrepLkIronBodyForDrop(self,opponent,map,frame,lastRavenGround,held,previous)) {
        // A fresh jump into the descending blade can expose LK before his own swing starts.
        held = cast(self,'ironBody',self.manaBreak.minimumCharge) ?? held;
      }
      lastRavenGround = observeGroundedSupport(lastRavenGround,opponent,frame);
    }
    if (lord && opponent.professionId === 'GM') {
      const stillDescending = !self.grounded && self.lastTouchLineId === descentBrake?.floor &&
          ['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state) && self.vy < 0 &&
          !self.hitStop && !self.worldStop && !self.inputLock &&
          !opponent.grounded && opponent.state === 'RSI_DASH_JUMP';
      if (stillDescending) {
        const {diveUntil,forward,key} = descentBrake;
        if (diveUntil != null && self.downForce && (frame <= diveUntil || self.jumpOnLanding)) {
          const queueJump = frame < diveUntil && !previous.includes('UP');
          // The jump is queued. Reversing before touchdown changes the air
          // state and consumes the approach without the second jump.
          held = queueJump ? [forward,'UP'] : [forward];
        } else held = [key];
      } else {
        descentBrake = null;
        if (lkCanBrakeAgainstGm(self,opponent,map)) {
          // Widen the gap before GM can start the faster ground attack.
          descentBrake = {floor:self.lastTouchLineId,key:forwardKey(-self.facing)};
          // Give matched falls a different ground timing before steering out.
          if (!self.downForce && !self.superArmor && !previous.includes('DOWN') && !previous.includes('UP') &&
              Math.abs(self.y-opponent.y) <= 15 && Math.abs(self.vy-opponent.vy) <= 90) {
            descentBrake.forward = forwardKey(self.facing);
            descentBrake.diveUntil = frame+2;
            held = [descentBrake.forward,'DOWN'];
          } else held = [descentBrake.key];
        }
      }
      held = armorExpiryRetreat.keys(self,opponent,map,frame,held) ?? held;
      held = chargeHop.keys(self,opponent,map,frame,previous) ?? held;
      // Rolling covers the same incoming slash while retaining more MP for a break.
      if (held.includes(SKILL_SLOT_KEYS[slotFor(self,'ironBody')]) && lkCanRollThroughGmAirJab(self,opponent,map)) {
        held = cast(self,'roll',0,15) ?? held;
      }
    }
    held=risingDash?.keys(self,opponent,map,frame,previous,held) ?? held;
    if (needsVerticalTakeoff(self,opponent,map,held,previous)) held=['UP'];
    const lkOverheadShelf = lord && opponent.professionId === 'GM' && lkCanRearmOverheadShelf(self,opponent,map,held);
    if (lkOverheadShelf && lkShelfJump?.frame === frame-1 && self.lineId === lkShelfJump.floor) {
      held = ['UP'];
    } else if (lkShelfJump && !self.grounded && self.state === 'RSI_DASH_JUMP' &&
        self.lastTouchLineId === lkShelfJump.floor && frame-lkShelfJump.frame < 32 &&
        held.every(key=>['LEFT','RIGHT','UP'].includes(key))) {
      held = [];
    } else {
      lkShelfJump = null;
      const canRearmClimb = !lord || opponent.grounded && self.lineId != null && opponent.lineId != null &&
        self.lineId !== opponent.lineId && Math.abs(self.z-opponent.z) < 40;
      if (canRearmClimb && self.grounded && self.state === 'RSI_DASH' && opponent.y - self.y > 100 &&
          held.includes('UP') && (held.includes('LEFT') || held.includes('RIGHT'))) {
        // A jump pressed during dash recovery can be consumed by the direction
        // change. Re-arm it if the grounded dash stops at a platform edge.
        const stalled = previous.includes('UP') && previousClimbX !== null && Math.abs(self.x - previousClimbX) < 0.01;
        previousClimbX = self.x;
        if (stalled) {
          held = held.filter(key => key !== 'UP');
          if (lkOverheadShelf) lkShelfJump = {frame,floor:self.lineId};
        }
      } else previousClimbX = null;
    }
    if (landingWalkBrake) held=landingWalkBrake.keys(self,opponent,map,frame,held,activeBreakAdvantage) ?? held;
    if (gmClimb) held=gmClimb.keys(self,opponent,map,frame,previous,activeBreakAdvantage,held) ?? held;
    held=chargeVault?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=rampFootwork?.keys(self,opponent,map,frame,previous,held) ??
      bendFootwork?.keys(self,opponent,map,frame,previous,held) ??
      rimFootwork?.keys(self,opponent,map,frame,previous,held) ??
      separated?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=slopeRelease.keys(self,map,frame) ?? switchback.keys(self,opponent,map,frame,previous,held) ??
      blockedDash.keys(self,opponent,map,frame,previous,held) ?? held;
    if (lord && (self.state==='RSI_DASH_JUMP_COMBO_Z' || highCutSerial!=null || frame-dashCutAt<=45)) {
      const wait=waitForDashLanding(self,opponent,events,
        frame-dashCutAt,highCutSerial===self.stateSerial,map) || landAfterFallingCut(self,opponent,events,map);
      if (wait) {
        if (highCutSerial!==self.stateSerial) dashCutAt=frame;
        highCutSerial=self.stateSerial;
        held=held.filter(key=>key!=='Z');
      } else if (highCutSerial!=null || frame>dashCutAt && self.state!=='RSI_DASH_JUMP_COMBO_Z') {
        highCutSerial=null;
        dashCutAt=-Infinity;
      }
    }
    if (lord && (opponent.professionId==='GM' || opponent.professionId==='RF')) {
      if (lkLandBeforeAirDrop(self,opponent,map,events)) {
        const raven=opponent.professionId==='RF';
        airPickup={frame,floor:self.lastTouchLineId,sign:self.facing,gap:raven?225:180,height:raven?245:235};
      }
      if (airPickup) {
        const gap=(opponent.x-self.x)*self.facing;
        if (frame-airPickup.frame>36 || self.facing!==airPickup.sign ||
            (self.lineId??self.lastTouchLineId)!==airPickup.floor ||
            opponent.state!=='RSI_DAMAGE_AIR_SMALL' || opponent.grounded ||
            opponent.manaBreak?.active || opponent.manaBreak?.pendingDown ||
            opponent.knockdown?.activated || gap<30 || gap>airPickup.gap) airPickup=null;
        else if (self.state==='RSI_DASH_JUMP_COMBO_Z') held=[];
        else if (self.state==='RSI_DASH_JUMP_LANDING') {
          held=opponent.vy<0 && opponent.y-self.y<=airPickup.height && gap<=200 && !previous.includes('Z') ? ['Z'] : [];
        } else airPickup=null;
      }
    }
    if (guardReturn) held=guardReturn.keys(self,opponent,map,frame-guardRollAt,previous,cast) ?? held;
    held=rollRun?.keys(self,opponent,map,frame,previous,held,frame-guardRollAt) ?? held;
    if (!lord) {
      const turn=activeBreakAdvantage ? null : gmFollowRoll(self,opponent,map,previous,held,gmRollTurn);
      gmRollTurn=turn!=null;
      if (turn) held=turn;
    }
    if (!lord) held=gmDashIntercept(self,opponent,held,cast) ?? held;
    if (!lord) held=gmCutRisingJump(self,opponent,map,previous,activeBreakAdvantage) ?? held;
    if (!lord) held=gmPitRetreat(self,opponent,map,held) ?? gmPitPickup(self,opponent,map,held) ?? held;
    held=pitRunway.keys(self,opponent,map,frame,previous,held) ?? held;
    held=shelfDefenseKeys(self,opponent,map,previous,held) ?? held;
    held=lkPaidPressure?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    if (lord) held=lkPaidClimbJab(self,opponent,map,held,previous,activeBreakAdvantage) ?? held;
    held=gmPaidBendRun?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    if (lord && activeBreakAdvantage?.paid) {
      const rollAfterArmor=self.superArmor && previous.includes(SKILL_SLOT_KEYS[slotFor(self,'ironBody')]) &&
        held.includes(SKILL_SLOT_KEYS[slotFor(self,'roll')]);
      held=lkPaidAirApproach(self,opponent,map,held,activeBreakAdvantage,previous,cast,rollAfterArmor) ?? held;
    }
    held=coverPaidCommand(self,opponent,map,held,activeBreakAdvantage,cast) ?? held;
    held=paidRollRun.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=gmPaidPressure?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=wallBreakRun.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=gmHoldHighJab?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=shelfCut?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    if (!held.length && prepareRavenJabBreak(self,opponent)) held=['Z'];
    held=wakeupMobility.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=retreatDive?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    if (lord) held=lkPaidUpperRoll(self,opponent,map,previous,held,activeBreakAdvantage) ?? held;
    held=rollDropCut?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=upperRun?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    if (lord) held=interceptRaven(self,opponent,held,cast) ?? held;
    if (waitClimb) {
      if (self.state!=='RSI_JUMP_UP' || self.vy<=0 || self.lastTouchLineId!==waitClimb.floor ||
          frame-waitClimb.start>30 || self.downForce || self.manaBreak?.active) waitClimb=null;
      else held=['UP'];
    }
    if (lord && !held.length && !previous.length) {
      held=leaveExposedWait(self,opponent,map) ?? held;
      if (held.includes('UP')) waitClimb={floor:self.lineId,start:frame};
    }
    held=armorSpacing.keys(self,opponent,map,frame,previous,held,lord ? ()=>cast(self,'roll') : null) ?? held;
    held=armorRoute.keys(self,opponent,map,frame,previous,held) ?? held;
    held=portalGuard?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=edgeCatch?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    if (lord) {
      held=lkCoverHighDrop(self,opponent,map,held,activeBreakAdvantage,cast) ?? held;
      if (escapeGmChase(self,opponent,map,held)) held=[...held,'UP'];
      held=coverBackslide(self,opponent,held,cast) ?? held;
      held=lkRollPastShadowStep(self,opponent,map,held,cast) ?? held;
      held=lkContinueMortal(self,opponent,map,held,frame-lastHit) ?? held;
    }
    held=ironBend?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=bendIntercept?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage,events) ?? held;
    held=runningCut?.keys(self,opponent,map,events,frame,previous,held) ?? held;
    held=diveRead?.keys(self,opponent,map,frame,previous,
      held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'dive')],cast) ?? held;
    if (!lord) held=gmUnderpassJump(self,opponent,map,held,previous) ?? held;
    held=drillClimb?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    held=lateReturn?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=wallReturn?.keys(self,opponent,map,frame,previous,held) ?? held;
    const onGuard=guardClimb?.keys(self,opponent,map,frame,previous,held);
    if (onGuard!=null) {
      juggle.reset();
      held=onGuard;
    }
    held=highTurn?.keys(self,opponent,map,frame,previous,held) ?? held;
    if (!lord && held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'charge')] &&
        gmCanCoverUphillDash(self,opponent,map)) {
      const reserve=self.manaBreak.minimumCharge;
      held=cast(self,'sonic',reserve) ?? cast(self,'dive',reserve) ?? held;
    }
    // Dive can pass under an incoming dash jump on a descending ramp.
    // Keep the dash until the knight is close enough for the turn in air.
    if (!lord && (rampRun || held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'dive')])) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir,rise=opponent.y-self.y;
      const approach=self.grounded && self.lineId!=null && self.state==='RSI_DASH' &&
        self.vx*dir>650 && gap>110 && gap<=545 && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock &&
        !self.canNotJumpTime && !self.canNotAttackTime && Math.abs(opponent.z-self.z)<20 &&
        opponent.professionId==='LK' && opponent.state==='RSI_DASH_JUMP' && !opponent.grounded &&
        !opponent.downForce && opponent.vx*dir<(rampRun?-600:-1000) && opponent.vy>0 && !opponent.superArmor &&
        !opponent.invincible && !opponent.forceInvincible && !opponent.worldStop && opponent.wayOfSword?.state!==-2;
      if (approach && !rampRun && map?.lines && gap>=475 && rise>=20 && rise<=70 && opponent.vy>1800) {
        const ramp=map.lines.find(l=>l.lineId===self.lineId);
        const flat=normalFloor(ramp) && joinedFloor(map,ramp,dir);
        if (flat && flat.lineId===opponent.lastTouchLineId && Math.abs(flat.start[1]-flat.end[1])<8 &&
            self.y-flat.start[1]>=45 && self.y-flat.start[1]<=90 && (flat[dir>0?'end':'start'][0]-opponent.x)*dir>90)
          rampRun={target:opponent.id,line:self.lineId,dir,begin:frame};
      }
      if (approach && rampRun && frame-rampRun.begin<16 && self.lineId===rampRun.line &&
          opponent.id===rampRun.target && dir===rampRun.dir) held=[forwardKey(dir)];
      else rampRun=null;
    }
    // Sonic Blade can land a rising Raven on the lip between hits. Catch
    // him below it with Critical Dive and walk off after the second hit.
    if (!lord && opponent.professionId==='RF' && self.grounded && self.lineId!=null &&
        map?.lines && !opponent.invincible && !opponent.superArmor && !(opponent.forceInvincible>0) &&
        Math.abs(self.z-opponent.z)<25 && (opponent.x-self.x)*self.facing>0 &&
        (self.state==='RSI_WALK' || self.state==='ESSI_SWORD_WAIT' || self.state==='RSI_WAIT')) {
      const gap=(opponent.x-self.x)*self.facing, drop=self.y-opponent.y;
      const rising=held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'sonic')] &&
        opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && !opponent.downForce &&
        opponent.vy>=950 && opponent.vy<=1300 && opponent.vx*self.facing< -1000 &&
        gap>=310 && gap<=360 && drop>=75 && drop<=105;
      const falling=opponent.state==='RSI_DAMAGE_BIG_FRONT' && frame-lastHit<=64 && self.cooldowns?.[ids.dive]>7 &&
        opponent.vx*self.facing>0 && opponent.vy<=0 && gap<=150 && drop>55 && drop<=250;
      if (rising || falling) {
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const edge=self.facing>0?floor?.end[0]:floor?.start[0];
        const lower=surfaceBelow(map,edge+self.facing*180,self.y,self.z,25);
        if (normalFloor(floor) && normalFloor(lower) && Math.abs(floor.start[1]-floor.end[1])<8 &&
            Math.abs(lower.start[1]-lower.end[1])<8 && self.y-lower.start[1]>=215 && self.y-lower.start[1]<=260) {
          const room=(edge-opponent.x)*self.facing;
          if (room>=-120 && room<=85 && surfaceBelow(map,edge,self.y,self.z,25)===lower) {
            if (rising && room>=20 && lower.lineId===opponent.lastTouchLineId) held=cast(self,'dive') ?? held;
            if (falling) held=[self.facing>0?'RIGHT':'LEFT'];
          }
        }
      }
    }
    held=patrol?.keys(self,opponent,map,held,frame) ?? held;
    if (!lord && gmCanTurnInAir(self,opponent,map,previous,held)) held=[self.facing>0?'RIGHT':'LEFT','UP'];
    held=burstEscape?.keys(self,opponent,map,events,frame,previous,cast) ?? held;
    held=rampRetreat?.keys(self,opponent,map,frame,held) ?? held;
    held=turnSlash?.keys(self,opponent,map,frame,previous,held) ?? held;
    // Raven's rising jump Z reaches this platform in four ticks.
    // Start Counter on the first swing sample so the guard is live.
    if (lord && self.state==='RSI_WALK' && self.grounded && self.lineId!=null && !self.superArmor &&
        !self.hitStop && !self.worldStop && !self.inputLock && self.mp<self.manaBreak.minimumCharge &&
        self.facing===-opponent.facing && Math.abs(self.z-opponent.z)<25 &&
        opponent.professionId==='RF' && opponent.state==='RSI_JUMP_COMBO_Z' &&
        !opponent.grounded && !opponent.superArmor && !opponent.worldStop && !opponent.hitStop &&
        opponent.lastTouchLineId!=null && opponent.lastTouchLineId!==self.lineId && opponent.animationTime<1/120 &&
        opponent.vy>1400 && opponent.vx*self.facing< -200 && self.y-opponent.y>135 && self.y-opponent.y<215) {
      const reach=(opponent.x-self.x)*self.facing;
      if (reach>=155 && reach<=230) held=cast(self,'counter') ?? held;
    }
    // After a successful Counter across a step, slash straight down.
    // An air dash overshoots and X arrives after the stun expires.
    if (lord && self.state==='RSI_JUMP_DOWN' && self.canNotAttackTime<=0 && !previous.includes('Z') &&
        !self.hitStop && !self.worldStop && !self.inputLock && opponent.professionId==='RF' &&
        opponent.state==='RSI_DAMAGE_REVENGE' && !opponent.invincible && !opponent.superArmor &&
        opponent.lineId!=null && opponent.grounded && !self.grounded && self.lastTouchLineId===opponent.lineId &&
        self.y-opponent.y>=150 && self.y-opponent.y<=205 && Math.abs(self.z-opponent.z)<20 &&
        (opponent.x-self.x)*self.facing>0 && (opponent.x-self.x)*self.facing<85) held=['DOWN','Z'];
    const freezeInput=freezeCatch?.keys(self,opponent,map,events,frame,previous);
    held=freezeInput ?? held;
    held=enduranceRetreat.keys(self,opponent,map,frame,held) ?? held;
    held=breakSpacing?.keys(self,opponent,map,frame,previous,held) ?? held;
    if (!lord) held=gmSettleFlyer(self,opponent,map,held) ?? held;
    held=gmDashLanding?.keys(self,opponent,map,events,frame,previous) ?? held;
    held=pursuitTurn?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=crashCrossing?.keys(self,opponent,map,frame,previous,held,cast) ?? held;
    // Do not start a dash into a fresh orb one platform below.
    if (lord && activeBreakAdvantage?.paid && !activeBreakAdvantage.groundFire &&
        self.state==='RSI_WAIT' && self.grounded && opponent.professionId==='RF' &&
        opponent.state==='RSI_WALK' && opponent.grounded && self.lineId!==opponent.lineId &&
        opponent.facing===-self.facing && opponent.vx*self.facing< -400 && Math.abs(self.z-opponent.z)<25 &&
        opponent.awakening?.orbs>0 && !(opponent.awakening.remaining>0) &&
        self.y-opponent.y>=220 && self.y-opponent.y<=255) {
      const forward=self.facing>0?'RIGHT':'LEFT',gap=(opponent.x-self.x)*self.facing;
      if (gap>=460 && gap<=510 && held.length===1 && held.includes(forward) && !previous.includes(forward)) held=[];
    }
    // Clear the lip before turning. A jab while overlapping can push LK
    // off the deck before the blade connects with the falling target.
    if (lord && opponent.professionId==='RF' && self.grounded && self.lineId!=null && self.skillId==null && frame-lastHit<=22 &&
        !self.worldStop && !self.hitStop && !self.inputLock && !self.buffControls?.inputBlock &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && opponent.vy<0 && !opponent.grounded &&
        Math.abs(self.x-opponent.x)<30 && Math.abs(self.z-opponent.z)<20 &&
        ['RSI_JUMP_LANDING','RSI_WAIT','RSI_WALK'].includes(self.state) &&
        !opponent.invincible && !opponent.superArmor && self.superArmor &&
        opponent.y-self.y>185 && opponent.y-self.y<240) {
      const lane=map.lines.find(l=>l.lineId===self.lineId);
      const dir=lane && (self.x<(lane.start[0]+lane.end[0])/2?1:-1);
      const lip=(dir>0?lane?.start:lane?.end)?.[0];
      if (normalFloor(lane) && (opponent.x-lip)*dir>=0 && (opponent.x-lip)*dir<30 &&
          (self.x-lip)*dir<40 && held.every(k=>k==='UP'||k==='RIGHT'||k==='LEFT'||k==='Z')) {
        if (opponent.y-self.y>215) held=[forwardKey(dir)];
        else if (!self.canNotAttackTime && self.vx*dir>0 && (self.x-opponent.x)*dir>0) held=[forwardKey(-dir),'Z'];
      }
    }
    held=coveredWalk?.keys(self,opponent,map,frame,held) ?? held;
    held=stairRetreat?.keys(self,opponent,map,frame,held,activeBreakAdvantage) ?? held;
    held=rollCounter?.keys(self,opponent,map,frame,held,previous,cast) ?? held;
    held=underRoll?.keys(self,opponent,map,frame,held,activeBreakAdvantage) ?? held;
    // A rising Raven can touch the lip and Shadow Step on the very
    // frame a standing jab would connect. Use the early Charge hit
    // when the lane has enough room, preserving the summon.
    if (!lord && held.length===1 && held[0]==='Z' && self.state==='RSI_JUMP_LANDING' &&
        self.grounded && self.lineId!=null && frame-lastHit<=12 && self.mpMax-self.mp<=20 &&
        self.hp>self.hpMax*.45 && !self.buffs.some(b=>b.templateId===326) &&
        opponent.professionId==='RF' && opponent.awakening?.remaining>0 &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.grounded && opponent.vy>0 &&
        opponent.lastTouchLineId===self.lineId && !opponent.superArmor && !opponent.invincible &&
        self.y>opponent.y && self.y-opponent.y<=45 && Math.abs(self.z-opponent.z)<=25 &&
        (opponent.x-self.x)*self.facing>0 && (opponent.x-self.x)*self.facing<=125 &&
        canPayForShadowStep(opponent)) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(floor) && Math.abs(self.x-(self.facing>0?floor.start:floor.end)[0])<40) {
        const room=((self.facing>0?floor.end:floor.start)[0]-self.x)*self.facing;
        const runway=room>=1150 && Math.abs(floor.start[1]-floor.end[1])<8 &&
          Math.abs(floor.start[2]-floor.end[2])<20;
        // Charge makes contact before the landing escape. On a short
        // shelf it can carry GM off the edge, so keep the freeze there.
        const charge=runway && opponent.mp<opponent.manaBreak.minimumCharge &&
          (opponent.x-self.x)*self.facing<=90 && Math.abs(opponent.vx)<120;
        held=(charge?cast(self,'charge'):null) ?? cast(self,'blade') ?? held;
      }
    }
    held=chaseEscape?.keys(self,opponent,map,frame,previous,held) ?? held;
    if (lord) held=knightChaseInput(self,opponent,map,held,previous);
    // Endurance can arm in the air after a dash slash. Do not extend
    // into ZZ. Roll through the falling guard while the burst is low.
    if (lord && !self.superArmor && self.awakening?.remaining>0 &&
        opponent.professionId==='GM' && opponent.buffs?.some(b=>b.templateId===238) &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.grounded &&
        self.lastTouchLineId!=null && self.lastTouchLineId===opponent.lastTouchLineId &&
        map?.lines && self.mp>=self.manaBreak?.minimumCharge+15 && !(self.cooldowns?.[21217]>0) &&
        (self.state==='RSI_DASH_JUMP_COMBO_Z' || self.state==='RSI_DASH_JUMP_LANDING') &&
        Math.abs(self.z-opponent.z)<30) {
      const gap=(opponent.x-self.x)*self.facing;
      const floor=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      if (normalFloor(floor) && Math.abs(floor.end[1]-floor.start[1])<8 &&
          Math.abs(floor.end[2]-floor.start[2])<25 && gap>=40 && gap<=190 &&
          ((self.facing>0?floor.end:floor.start)[0]-opponent.x)*self.facing>=500) {
        if (self.state==='RSI_DASH_JUMP_COMBO_Z') held=['DOWN'];
        else if (opponent.vy<0 && opponent.y-self.y>230 && opponent.y-self.y<330 &&
            gap>=125 && gap<=175 && self.lineId===floor.lineId) {
          const roll=cast(self,'roll',self.manaBreak.minimumCharge);
          if (roll) held=[forwardKey(self.facing),...roll];
        }
      }
    }
    // After Mortal Blow lifts a target over the flat at the end of a
    // ramp, a jump clears their head. Dash onto the flat and wait for
    // the falling target to enter the reach of the first dash slash.
    if (lord && self.skillId===21034) mortalFrame=frame;
    if (lord && (frame===mortalFrame+1 || mortalRun)) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir,rise=opponent.y-self.y;
      const open=self.hp>0 && opponent.hp>0 && self.grounded && self.lineId!=null && !self.skillId && !self.hitStop &&
        !self.inputLock && !self.worldStop && !self.buffControls?.dashBlock &&
        !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && !opponent.grounded && !opponent.skillId &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.invincible && !opponent.superArmor &&
        !opponent.forceInvincible && !opponent.core?.parrying &&
        !opponent.manaBreak?.pendingDown && !opponent.manaBreak?.active &&
        !destructionReady(opponent) && Math.abs(self.z-opponent.z)<20;
      if (open && frame===mortalFrame+1 && ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) &&
          gap>=310 && gap<=440 && rise>=165 && rise<=195 && opponent.vy>550 && map?.lines &&
          (gap<=360 && opponent.vy<660 || gap>=395 && opponent.vy>=660)) {
        const ramp=map.lines.find(l=>l.lineId===self.lineId);
        const flat=normalFloor(ramp) && joinedFloor(map,ramp,dir);
        if (flat && flat.lineId===opponent.lastTouchLineId && Math.abs(flat.start[1]-flat.end[1])<8 &&
            Math.abs(flat.start[2]-flat.end[2])<20 && self.y>flat.start[1] && self.y-flat.start[1]<18 &&
            (flat[dir>0?'end':'start'][0]-opponent.x)*dir>75)
          mortalRun={dir,target:opponent.id,start:self.lineId,flat:flat.lineId};
      }
      if (mortalRun) {
        const age=frame-mortalFrame-1;
        if (!open || age>23 || mortalRun.target!==opponent.id || mortalRun.dir!==dir ||
            ![mortalRun.start,mortalRun.flat].includes(self.lineId) || gap<110 ||
            age>=3 && self.state!=='RSI_DASH') mortalRun=null;
        else if (self.lineId===mortalRun.flat && age>=3 && gap<=220 && rise<=218 &&
                 opponent.vy<0 && !self.canNotAttackTime) {
          held=['Z'];
          mortalRun=null;
        } else held=age===1?[]:[forwardKey(dir)];
      }
    }
    // A verified escape to the overhead shelf needs the jump input
    // now. The earlier pickup would keep dashing to the lower lip.
    if (lkGuardRetreat?.shelf && lkGuardRetreat.leap===frame && held.includes('UP'))
      suspended.reset();
    const rampJab=lord ? frozenRampJab(self,opponent,map,previous) : null;
    const pickup=rampJab ?? suspended.keys(self,opponent,map,frame,previous,freezeInput?.includes('UP'),events);
    if (pickup) held=pickup;
    const opening=claimJump(self,opponent,map,previous);
    if (opening) held=opening;
    // A break can leave a full gauge. Down is checked before the spike
    // can subtract knockdown. Walk into jab range and save the orb.
    const stepping=stepJab;
    stepJab=false;
    if (!lord && (opening || stepping) && opponent.professionId==='RF' &&
        opponent.knockdown?.max>0 && opponent.knockdown.now>=opponent.knockdown.max &&
        opponent.hp>opponent.hpMax*.1 && opponent.vy<0 && !opponent.invincible &&
        !opponent.superArmor && opponent.skillId==null) {
      const gap=(opponent.x-self.x)*self.facing,h=opponent.y-self.y;
      const forward=forwardKey(self.facing);
      if (stepping && self.state==='RSI_WALK' && previous.includes(forward)) {
        stepJab=opponent.vx*self.facing>150 && !opponent.grounded && h>0;
        held=stepJab ? [forward] : [forward,'Z'];
      } else if (opening && self.state==='RSI_WAIT' && opponent.state==='RSI_JUMP_DOWN' &&
          gap>=190 && gap<=235 && h>=160 && h<=205 && Math.abs(opponent.vx)<150) {
        held=[forward];
        stepJab=true;
      }
    }
    // Raven may spend the roll approaching from below the shelf.
    // Catch the descent before a grounded Shadow Step or screen stop.
    if (!lord && held.every(k=>k==='LEFT' || k==='RIGHT') && activeBreakAdvantage?.paid && !activeBreakAdvantage.groundFire &&
        self.grounded && self.lineId!=null && self.state==='RSI_DASH' &&
        self.awakening?.orbs>0 && !self.awakening.remaining && self.vx*self.facing>500 &&
        !self.superArmor && !self.canNotAttackTime && !self.canNotJumpTime &&
        opponent.professionId==='RF' && opponent.lastTouchLineId===self.lineId &&
        opponent.state==='RSI_JUMP_DOWN' && !opponent.grounded && opponent.vx*self.facing< -180 &&
        opponent.facing===-self.facing && opponent.vy<0 && breakCounterThreat(opponent)==='awakening' &&
        Math.abs(self.z-opponent.z)<25 && openingReach(self,opponent,map)) {
      const ahead=(opponent.x-self.x)*self.facing,rise=opponent.y-self.y;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const landingGap=ahead+opponent.vx*self.facing*4/60;
      if (ahead>=210 && ahead<=360 && rise>=55 && rise<=140 &&
          landingGap>=160 && landingGap<=330 && rise+opponent.vy*4/60>=20 &&
          normalFloor(deck) && (deck[self.facing>0?'end':'start'][0]-opponent.x)*self.facing>=200 &&
          Math.abs(deck.start[1]-deck.end[1])<=6 &&
          surfaceBelow(map,opponent.x,opponent.y+15,opponent.z,25)===deck)
        held=ordinaryAwakeningKeys(self,previous) ?? held;
    }
    // Strong Iron Body already covers the landing. A grounded Raven
    // can start Shadow Step as we commit to the freeze, wasting the orb.
    // Take one step into the gap and read his actual escape next frame.
    if (!lord && held.includes('AWAKEN') && self.state==='RSI_JUMP_LANDING' &&
        self.grounded && self.lineId!=null && self.buffs?.some(b=>b.templateId===238) &&
        opponent.professionId==='RF' && opponent.state==='RSI_JUMP_LANDING' &&
        opponent.grounded && opponent.lineId===self.lineId && opponent.facing===-self.facing &&
        !opponent.inputLock && !opponent.hitStop && !opponent.worldStop && canPayForShadowStep(opponent) &&
        Math.abs(self.z-opponent.z)<15 && Math.abs(self.y-opponent.y)<8 && map?.lines) {
      const gap=(opponent.x-self.x)*self.facing;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (gap>0 && gap<=160 && normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          surfaceBelow(map,opponent.x+180*self.facing,self.y+30,self.z,25)===floor)
        held=[forwardKey(self.facing)];
    }
    if (held.includes('AWAKEN') && !openingReach(self,opponent,map) &&
        !ravenTurnCatch?.started(frame)) held=held.filter(k=>k!=='AWAKEN');
    // Raven's full-awakening field can free him from the stop before
    // the dash slash connects. Meet a head-on hop with an early rising
    // Z, saving the orb and the MP reserve for the next exchange.
    if (lord && held.includes('AWAKEN') && self.state==='RSI_WALK' && self.grounded &&
        self.lineId!=null && self.wayOfSword?.state===-2 && self.hp>self.hpMax*.5 &&
        !self.worldStop && !self.hitStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !self.buffControls?.jumpBlock && !self.buffControls?.attackBlock && !self.canNotJumpTime &&
        !self.canNotAttackTime && previous.includes(forwardKey(self.facing)) && !previous.includes('UP') &&
        opponent.professionId==='RF' && opponent.awakening?.full && opponent.awakening.remaining>1 &&
        opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && opponent.lastTouchLineId===self.lineId &&
        opponent.facing===-self.facing && opponent.vy>2200 && opponent.vx*self.facing< -700 &&
        Math.abs(self.z-opponent.z)<25 && Math.abs(opponent.y-self.y)<35 && map?.lines &&
        openScreenTarget(opponent)) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir;
      if (gap>=470 && gap<=530 && [0,200,350,gap,680].every(d=>
          surfaceBelow(map,self.x+dir*d,self.y+45,self.z,25)?.lineId===self.lineId)) {
        held=[forwardKey(dir),'UP'];
        risingZ={start:frame,target:opponent.id,line:self.lineId,dir};
      }
    }
    if (risingZ && frame!==risingZ.start) {
      const {dir,start,target,line}=risingZ;
      const age=frame-start, gap=(opponent.x-self.x)*dir;
      if (age>2 || self.state!=='RSI_JUMP_UP' || self.lastTouchLineId!==line || self.facing!==dir ||
          opponent.id!==target || opponent.state!=='RSI_DASH_JUMP' || opponent.vx*dir>=0 ||
          self.inputLock || self.hitStop || self.worldStop || self.buffControls?.inputBlock ||
          self.buffControls?.attackBlock || !openScreenTarget(opponent) || gap<365 || gap>510 ||
          Math.abs(self.z-opponent.z)>25) risingZ=null;
      else if (age===1) held=[forwardKey(dir)];
      else {
        if (!self.canNotAttackTime && !previous.includes('Z')) held=['Z'];
        risingZ=null;
      }
    }
    // Raven's full-awakening aura can break the stop as LK recovers.
    // A protected reverse jab can catch the start of a retreat for free.
    if (lord && held.includes('AWAKEN') && self.grounded && self.lineId!=null &&
        self.state==='RSI_WAIT' && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        opponent.professionId==='RF' && opponent.awakening?.full && opponent.awakening.remaining>1 &&
        Math.abs(self.z-opponent.z)<25 && openScreenTarget(opponent)) {
      const ahead=(opponent.x-self.x)*self.facing;
      if (opponent.state==='RSI_WAIT' && opponent.grounded && opponent.lineId===self.lineId &&
          self.superArmor && knightArmorRemaining(self)>.6 && !previous.includes('Z') &&
          opponent.facing===self.facing && ahead<0 && ahead>=-160 && opponent.mp<80 && !canPayForShadowStep(opponent,.25))
        held=[forwardKey(-self.facing),'Z'];
      // Project the descending dash jump to Armor Break's first active frame.
      // Keep enough MP to finish, and avoid a frontal core guard.
      if (!opponent.grounded && opponent.lastTouchLineId===self.lineId &&
          opponent.state==='RSI_DASH_JUMP' && opponent.vy<0 && opponent.vx*self.facing< -1000 &&
          opponent.facing===-self.facing && !opponent.core?.level && opponent.hp<.1*opponent.hpMax &&
          !canPayForShadowStep(opponent,.2) && self.mp>=200) {
        const gap=ahead+opponent.vx*self.facing/6;
        const height=opponent.y-self.y+opponent.vy/6-4400*10*11/3600;
        if (gap>=55 && gap<=105 && height>=130 && height<=170)
          held=cast(self,'armorBreak',100) ?? held;
      }
    }
    held=ravenGuardCross?.keys(self,opponent,map,previous,held,frame) ?? held;
    // Let a fleeing Raven spend the outward half of his full-Awakening
    // jump before closing. Chasing now puts the dash slash inside the
    // aura as he turns into Mega Drill Break. Leave room to turn back.
    if (lord && self.grounded && self.lineId!=null && self.awakening?.orbs>0 &&
        !self.awakening.remaining && ['ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) &&
        !self.worldStop && !self.inputLock && !self.hitStop && !self.buffControls?.inputBlock &&
        self.buffs?.some(b=>b.templateId===322) && opponent.professionId==='RF' &&
        opponent.awakening?.full && opponent.awakening.remaining>1 && !opponent.grounded &&
        opponent.state==='RSI_DASH_JUMP' && opponent.lastTouchLineId===self.lineId &&
        opponent.y-self.y>=265 && Math.abs(opponent.z-self.z)<25 && map?.lines) {
      const dir=Math.sign(opponent.vx), gap=(opponent.x-self.x)*dir;
      const back=forwardKey(-dir);
      if (gap>=260 && gap<720 && Math.abs(opponent.vx)>950 && opponent.facing===dir &&
          (opponent.vy>0 || previous.includes(back)) &&
          surfaceBelow(map,self.x-dir*140,self.y+30,self.z,25)?.lineId===self.lineId)
        held=[back];
    }
    // A frontal dash into Raven's full awakening ends the stop on
    // aura contact. Keep the orb and meet the rising jump with dash Z.
    if (!lord && held.includes('AWAKEN') && self.state==='RSI_DASH' && self.grounded &&
        self.lineId!=null && opponent.lastTouchLineId===self.lineId && !opponent.grounded &&
        !self.canNotJumpTime && !self.buffControls?.jumpBlock && !previous.includes('UP') &&
        opponent.professionId==='RF' && opponent.awakening?.full && opponent.awakening.remaining>1 &&
        opponent.state==='RSI_DASH_JUMP' && opponent.facing===-self.facing &&
        opponent.vx*self.facing< -1000 && opponent.vy>500 && Math.abs(opponent.z-self.z)<25) {
      const gap=(opponent.x-self.x)*self.facing,h=opponent.y-self.y;
      if (gap>=510 && gap<=560 && h>=235 && h<=285 && map?.lines &&
          [0,gap,900].every(d=>surfaceBelow(map,self.x+self.facing*d,self.y+450,self.z,25)?.lineId===self.lineId)) {
        held=['UP'];
        auraChase={start:frame,target:opponent.id,line:self.lineId,dir:self.facing};
      }
    }
    if (auraChase) {
      const age=frame-auraChase.start;
      const gap=(opponent.x-self.x)*auraChase.dir;
      if (age>96 || self.skillId!=null || self.state.startsWith('RSI_DAMAGE_') ||
          opponent.id!==auraChase.target || opponent.invincible || opponent.superArmor ||
          opponent.core?.parrying || opponent.manaBreak?.pendingDown || opponent.manaBreak?.active ||
          self.facing!==auraChase.dir || gap<0 || self.lastTouchLineId!==auraChase.line ||
          self.buffControls?.attackBlock || age>17 && !auraChase.hit) auraChase=null;
      else if (age>0) {
        if (!auraChase.hit && age<4 && self.state==='RSI_DASH_JUMP' && held.includes('Z'))
          held=[forwardKey(self.facing)];
        const hit=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.kind==='character');
        if (hit) auraChase.hit=hit.origin.state;
        if (auraChase.hit && !opponent.state.startsWith('RSI_DAMAGE_AIR_')) auraChase=null;
        else if (auraChase.hit && !opponent.grounded && !self.hitStop && !self.worldStop && !self.inputLock) {
          // Complete the aerial string, then jab while the core is still off the floor.
          if (['RSI_DASH_JUMP_COMBO_Z','ESI_DASH_JUMP_COMBO_ZZ'].includes(self.state) ||
              self.grounded && auraChase.hit==='ESI_DASH_JUMP_COMBO_ZZZ' &&
              opponent.state==='RSI_DAMAGE_AIR_DOWN' && gap<240) {
            held=previous.includes('Z')?[]:['Z'];
            // A normal blade needs the walk input before the jump
            // landing transition. Pressing forward on landing is late.
            if (self.grounded && !self.buffs?.some(b=>b.templateId===326) &&
                ['ESI_DASH_JUMP_COMBO_ZZZ','RSI_DASH_JUMP_LANDING','RSI_WALK'].includes(self.state))
              held=[forwardKey(self.facing),...held];
          }
        }
      }
    }
    // Full Awakening lets Raven's aura break a screen stop on approach.
    // While Shadow Step is cooling down, catch his back with the first
    // Rushing Sword before he lands and can turn his core guard around.
    if (!lord && held.includes('AWAKEN') && self.state==='RSI_DASH' && self.grounded &&
        opponent.professionId==='RF' && opponent.awakening?.full && opponent.awakening.remaining>1 &&
        opponent.cooldowns?.[24217]>.25 && opponent.state==='RSI_DASH_JUMP' && !opponent.grounded &&
        opponent.facing===self.facing && opponent.vy<0 && self.lineId!=null &&
        opponent.lastTouchLineId===self.lineId && Math.abs(opponent.z-self.z)<25 && map?.lines) {
      // Allow one extra frame for the target to fall before the hit.
      const t=7/60,landing=8/60,dir=self.facing,gap=(opponent.x-self.x)*dir,h=opponent.y-self.y;
      const speed=opponent.vx*dir,reach=gap+speed*t;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (speed>1100 && speed<=1350 && gap>=205 && reach<=410 && h>=180 && h<=220 &&
          h+opponent.vy*landing-4400*landing*(landing+1/60)>=32 && normalFloor(floor) &&
          Math.abs(floor.end[1]-floor.start[1])<8 && Math.abs(floor.end[2]-floor.start[2])<25 &&
          [gap,reach,reach+250].every(d=>surfaceBelow(map,self.x+d*dir,opponent.y+20,self.z,25)===floor))
        held=cast(self,'rush',self.manaBreak.minimumCharge,22) ?? held;
    }
    // A fast-falling LK can touch down during Sonic Blade's startup.
    // After turning, take the air hit with Dive while grounded
    // Destruction is still unavailable. Check the common deck through
    // the projected contact, including room behind the target.
    if (!lord && self.state==='RSI_WALK' && self.grounded && self.lineId!=null && map?.lines &&
        previous.includes(forwardKey(self.facing)) && !held.length && !self.skillId &&
        !self.inputLock && !self.worldStop && !self.hitStop && !self.buffControls?.inputBlock &&
        opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 && !opponent.superArmor &&
        !opponent.grounded && opponent.state==='RSI_DASH_JUMP' && opponent.vy< -1850 &&
        !opponent.skillId && !opponent.worldStop && !opponent.hitStop && !opponent.invincible &&
        !opponent.forceInvincible && Math.abs(opponent.z-self.z)<25) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir;
      // Three movement updates precede the first frozen sample.
      const time=3/60, height=opponent.y-self.y+opponent.vy*time;
      const x=opponent.x+opponent.vx*time;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (opponent.vx*dir< -1000 && opponent.facing===-dir && gap>=285 && gap<450 &&
          height>=20 && height<=75 && normalFloor(floor) &&
          Math.abs(floor.end[1]-floor.start[1])<8 &&
          surfaceBelow(map,x,opponent.y+20,opponent.z,25)===floor &&
          surfaceBelow(map,x+dir*135,opponent.y+20,opponent.z,25)===floor)
        held=cast(self,'dive',70,70) ?? held;
    }
    // A descending blade can put LK back on his feet with Destruction
    // ready before the orb freezes him. At low HP a single Critical Dive
    // can cover both sides of that landing and preserve the orb.
    if (!lord && (self.state==='RSI_WAIT' || self.state==='RSI_WALK') &&
        opponent.professionId==='LK' && openingReach(self,opponent,map) &&
        opponent.wayOfSword?.state===-2 && opponent.hp<=opponent.hpMax*.05 &&
        !opponent.grounded && opponent.state==='RSI_DASH_JUMP_COMBO_ZZ' &&
        self.grounded && self.lineId!=null && self.lineId===opponent.lastTouchLineId &&
        Math.abs(self.z-opponent.z)<25 && opponent.vy<0 && Math.abs(opponent.vx)<350 &&
        map?.lines) {
      const t=5/60,dx=(opponent.x-self.x+opponent.vx*t)*self.facing;
      const floor=surfaceBelow(map,opponent.x+opponent.vx*t,opponent.y+10,opponent.z,25);
      if (dx>=35 && dx<=150 && opponent.y>self.y && opponent.y-self.y<=140 &&
          opponent.y+opponent.vy*t-2000*t*t<=self.y+25 && floor?.lineId===self.lineId)
        held=cast(self,'dive',self.manaBreak.minimumCharge) ?? held;
    }
    // A knight falling through our jump can reverse above a side shelf.
    // If the stop will arrive after landing, leave the orb for the next
    // approach rather than jumping into grounded Destruction.
    if (!lord && held.includes('AWAKEN') && self.grounded && self.lineId!=null && map?.lines &&
        opponent.professionId==='LK' && opponent.wayOfSword?.state===-2 &&
        opponent.state==='RSI_JUMP_DOWN' && opponent.vy< -1300 && !opponent.grounded &&
        Math.abs(opponent.x-self.x)<90 && Math.abs(opponent.z-self.z)<25 &&
        opponent.y-self.y>280 && Math.abs(opponent.vx)>750) {
      const t=5/60,y=opponent.y+opponent.vy*t-2000*t*(t+1/60);
      if ([-1,1].some(sign=>{
        const x=opponent.x+sign*Math.abs(opponent.vx)*t;
        const floor=surfaceBelow(map,x,opponent.y+5,opponent.z,25);
        return normalFloor(floor) && Math.abs(floor.start[1]-floor.end[1])<8 &&
          floor.start[1]-self.y>180 && y<=floor.start[1]+30;
      })) held=[];
    }
    // On the higher deck a rising pursuer can enter the dive from
    // underneath. The dive itself covers the crossing, without armor.
    if (!lord && held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'ironBody')] &&
        self.grounded && self.state==='RSI_DASH_END' && opponent.professionId==='LK' &&
        opponent.state==='RSI_DASH_JUMP' && !opponent.grounded && opponent.vy>600 && opponent.wayOfSword?.state===-2 &&
        self.mp>=self.mpMax*.9 && (opponent.x-self.x)*self.facing>0 &&
        Math.abs(opponent.x-self.x)<130 && self.y-opponent.y>=55 && self.y-opponent.y<=145 &&
        opponent.lastTouchLineId!==self.lineId && Math.abs(self.z-opponent.z)<25 &&
        !opponent.invincible && !opponent.superArmor && !(opponent.forceInvincible>0) &&
        opponent.skillId==null && map?.lines && self.lineId!=null) {
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      const below=surfaceBelow(map,opponent.x,self.y+20,opponent.z,25);
      if (normalFloor(floor) && normalFloor(below) && below.lineId===opponent.lastTouchLineId &&
          Math.abs((self.facing>0?floor.end[0]:floor.start[0])-self.x)<65 &&
          Math.abs(below.start[1]-below.end[1])<8 && self.y-below.start[1]>180 && self.y-below.start[1]<280)
        held=cast(self,'dive',self.manaBreak.minimumCharge) ?? held;
    }
    // The last dash Z reaches the wall only after GM can jump.
    // If she cannot pay for a reversal, pin the landing first.
    if (lord && self.grounded && self.lineId!=null && self.state==='RSI_DASH' &&
        self.mp>=self.mpMax*.9 && held.includes('Z') && self.facing*(opponent.x-self.x)>=320 &&
        self.facing*(opponent.x-self.x)<=400 && Math.abs(self.z-opponent.z)<25 &&
        opponent.professionId==='GM' && opponent.grounded && opponent.lineId===self.lineId &&
        opponent.state==='RSI_DASH_JUMP_LANDING' && opponent.hp<=opponent.hpMax*.25 &&
        !opponent.superArmor && !opponent.invincible && !(opponent.forceInvincible>0) &&
        opponent.mp<20 && !opponent.buffs?.some(b=>b.templateId===238)) {
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      if (normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8 &&
          (self.facing>0?deck.nextLine:deck.beforeLine)===-2) {
        const room=((self.facing>0?deck.end[0]:deck.start[0])-opponent.x)*self.facing;
        if (room>=0 && room<70)
          held=cast(self,'mortal',self.manaBreak.minimumCharge) ?? held;
      }
    }
    // With no backward runway left after a paid break, leave the dash
    // lane before the protected knight finishes rolling away from us.
    if (lord && activeBreakAdvantage?.paid && activeBreakAdvantage.protected && !activeBreakAdvantage.groundFire &&
        !previous.length && (!held.length || held.length===1 && held[0]===forwardKey(self.facing)) &&
        self.state==='RSI_WAIT' && self.grounded && self.lineId!=null &&
        self.hp>0 && self.skillId==null && !self.worldStop && !self.hitStop && !self.inputLock &&
        !self.canNotJumpTime && !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock &&
        self.mp<self.manaBreak.minimumCharge && !self.superArmor && Math.abs(self.vx)<25 &&
        opponent.professionId==='LK' && opponent.hp>0 && opponent.mp>=opponent.manaBreak.minimumCharge &&
        opponent.grounded && opponent.lineId===self.lineId && opponent.skillId==null &&
        opponent.state==='ESSI_STANDUP_ROLLING_FRONT_FRONT' && opponent.animationTime>=.86 &&
        opponent.facing===-self.facing &&
        Math.abs(self.z-opponent.z)<20 && Math.abs(self.y-opponent.y)<8) {
      const dir=self.facing,deck=map?.lines?.find(l=>l.lineId===self.lineId);
      // We face the wall. His front roll is taking him farther away.
      // Too close to the wall, or too far from him, the second dash
      // slash reaches the landing. Keep room for a free turning jab.
      const gap=(self.x-opponent.x)*dir;
      const room=deck && ((dir>0?deck.end:deck.start)[0]-self.x)*dir;
      if (gap>=700 && gap<=775 && normalFloor(deck) && Math.abs(deck.end[1]-deck.start[1])<8 &&
          Math.abs(deck.end[2]-deck.start[2])<20 && room>=25 && room<=110 &&
          Math.abs((dir>0?deck.end:deck.start)[0]-(dir>0?map.bounds?.max:map.bounds?.min)?.[0])<2) held=['UP'];
    }
    // Reserve Mortal Blow for a confirmed catch. An armed Endurance
    // consumes the first contact, and a falling Raven can take Shadow
    // Step between landing on our line and the start of the freeze.
    if (lord && held.includes(SKILL_SLOT_KEYS[slotFor(self,'mortal')]) &&
        self.grounded && self.lineId!=null && self.skillId==null && !self.canNotJumpTime &&
        !self.buffControls?.jumpBlock && !opponent.grounded && opponent.skillId==null &&
        (opponent.state==='RSI_DASH_JUMP' || opponent.state==='RSI_JUMP_DOWN')) {
      const dir=self.facing,h=opponent.y-self.y,forward=forwardKey(dir);
      const land=opponent.professionId==='RF' && opponent.lastTouchLineId===self.lineId &&
        h>=0 && opponent.vy<0 && h+opponent.vy*4/60<=0 && canPayForShadowStep(opponent) &&
        !opponent.inputLock && !opponent.buffControls?.inputBlock && !opponent.buffControls?.skillBlock;
      const guard=opponent.professionId==='GM' && opponent.buffs?.some(b=>b.templateId===238);
      if (guard || land) {
        // Cover the incoming dash with armor. Jump after a runner,
        // or bait the burst with a free command on the next approach.
        if (land && opponent.vx*dir<0 && !self.superArmor)
          held=cast(self,'ironBody',0,50) ?? held;
        else if (guard && opponent.vy>0) held=[forwardKey(-dir),'UP'];
        else if (land || h<0 || self.superArmor) held=[forward,'UP'];
        else held=self.state==='RSI_DASH'?[forward]:tap(forward);
      }
    }
    if (lord) held=lkProbeStep(self,opponent,held,previous,slotFor,map,skillAvailability) ?? held;
    else held=crossingJump.keys(self,opponent,map,frame,previous,
      held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'dive')],
      held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'ironBody')] &&
      self.mp-skillAvailability(slotFor(self,'ironBody'))?.mpCost-upperDiveAvailability(self)?.mpCost <
        self.manaBreak.minimumCharge) ?? held;
    held=redJabExit?.keys(self,opponent,map,events,frame,previous,held) ?? held;
    // An airborne Armor Break can carry Raven through LK. Face the
    // stagger on the first actionable tick, before the chase runs past.
    // Low MP and a rear hit leave time to finish the jab string.
    if (armorCross && lord) {
      const side=Math.sign(opponent.x-self.x),gap=Math.abs(opponent.x-self.x);
      if (opponent.id!==armorCross.id || frame-armorCross.frame>62 || self.hp<=0 || opponent.hp<=0 ||
          self.worldStop || self.inputLock || self.buffControls?.inputBlock || self.buffControls?.attackBlock ||
          !self.grounded || self.lineId!==armorCross.line || Math.abs(self.z-opponent.z)>25 ||
          !opponent.state.startsWith('RSI_DAMAGE_') || opponent.manaBreak?.pendingDown ||
          opponent.invincible || opponent.forceInvincible || opponent.superArmor || opponent.knockdown?.activated ||
          opponent.facing!==side || opponent.mp>=60 || gap>190) armorCross=null;
      else if (self.state==='RSI_WAIT') {
        const height=opponent.y-self.y;
        if (!armorCross.jab && !self.canNotAttackTime && !previous.includes('Z') && side!==self.facing &&
            opponent.state==='RSI_DAMAGE_AIR_SMALL' && opponent.lastTouchLineId===self.lineId &&
            opponent.vy<=120 && gap>=55 && height>=130 && height<=215) {
          held=[forwardKey(side),'Z'];
          armorCross.jab=true;
        } else armorCross=null;
      } else if (armorCross.jab && self.facing===side && ['RSI_COMBO_Z','RSI_COMBO_ZZ','RSI_COMBO_ZZZ'].includes(self.state) &&
          opponent.state==='RSI_DAMAGE_SMALL_BACK' && opponent.hp<=opponent.hpMax*.025 &&
          (opponent.grounded ? opponent.lineId : opponent.lastTouchLineId)===self.lineId)
        held=self.state==='RSI_COMBO_ZZZ' ? [] : tap('Z');
      else if (self.state!=='ESSI_A_ESK_ARMOR_BREAK' && !self.state.startsWith('RSI_COMBO_Z')) armorCross=null;
    }
    // Awakening can drift backwards over an open lip on landing. Let
    // inward momentum carry LK onto the deck and reassess on the next tick.
    if (lord && held.includes('AWAKEN') && self.grounded && self.state==='RSI_JUMP_LANDING' &&
        self.stateTime<2/60 && self.vx*self.facing>=420 && self.lineId!=null && map?.lines &&
        opponent.professionId==='RF' && opponent.state==='RSI_JUMP_UP' && opponent.vy>0 &&
        opponent.lastTouchLineId===self.lineId && Math.abs(self.z-opponent.z)<25) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir;
      const deck=map.lines.find(line=>line.lineId===self.lineId);
      if (gap>0 && gap<=110 && normalFloor(deck) && deck[dir>0?'beforeLine':'nextLine']===-1 &&
          Math.abs(deck.end[1]-deck.start[1])<8 && Math.abs(deck.end[2]-deck.start[2])<25) {
        const edge=deck[dir>0?'start':'end'][0],room=(self.x-edge)*dir;
        const below=surfaceBelow(map,edge-dir*10,self.y+25,self.z,25);
        if (room>=0 && room<10 && normalFloor(below) &&
            self.y-Math.max(below.start[1],below.end[1])>=200 &&
            opponent.y+opponent.vy*5/60-self.y>=220) held=[];
      }
    }
    if (!lord && !held.length && activeBreakAdvantage?.paid)
      held=gmCoverBelowRoll(self,opponent,map,previous,cast) ?? held;
    const lift=springLift;
    springLift=null;
    if (lift && lift.frame===frame-1 && lift.target===opponent.id && previous.includes('UP') &&
        self.state==='RSI_JUMP_UP' && !self.grounded && !self.skillId && !self.hitStop &&
        !self.worldStop && !self.inputLock && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        opponent.state==='RSI_JUMP_UP' && !opponent.invincible && !opponent.superArmor &&
        !opponent.skillId && (opponent.x-self.x)*self.facing>0) {
      held=['Z'];
    } else if (!lord && held.length===1 && held[0]===SKILL_SLOT_KEYS[slotFor(self,'sonic')] &&
        gmSpringJab(self,opponent,map,previous) &&
        self.mp-skillAvailability(slotFor(self,'sonic')).mpCost<self.manaBreak.minimumCharge) {
      held=['UP'];
      springLift={target:opponent.id,frame};
    }
    const spring=springApproach(self,opponent,map,previous,held);
    if (spring) {
      held=spring;
      if (spring.includes('X')) springSwing={target:opponent.id,frame};
    }
    if (springSwing && (frame-springSwing.frame>15 || opponent.id!==springSwing.target ||
        self.skillId!=null || self.state.startsWith('RSI_DAMAGE_'))) springSwing=null;
    // A connected heavy cut can take GM off the lip. Spike only while
    // the target is still in front and there is no recovery or guard.
    if (springSwing && self.state==='RSI_JUMP_DOWN' && !self.grounded && !self.hitStop &&
        !self.inputLock && !self.worldStop && !self.buffControls?.attackBlock && !previous.includes('X') &&
        opponent.state==='RSI_DAMAGE_AIR_SMALL' && !opponent.grounded && !opponent.superArmor &&
        !opponent.knockdown?.activated && !opponent.manaBreak?.pendingDown && !opponent.core?.parrying &&
        opponent.y<self.y && self.y-opponent.y<95 && Math.abs(self.z-opponent.z)<20 &&
        (opponent.x-self.x)*self.facing>0 && Math.abs(opponent.x-self.x)<130 &&
        events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
          e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='RSI_COMBO_X')) {
      held=['DOWN','X'];
      springSwing=null;
    }
    // The first shelf ends just beyond the target. Let ZZZX carry GM
    // down to a falling slash before Raven lands on the next floor.
    if (!lord && map?.lines && opponent.professionId==='RF' && self.hp>0 && opponent.hp>0 &&
        self.skillId==null && !self.inputLock && !self.hitStop && !self.worldStop && !self.buffControls?.attackBlock &&
        !self.canNotAttackTime && !opponent.invincible && !opponent.forceInvincible && !opponent.superArmor &&
        !opponent.manaBreak?.active && !opponent.manaBreak?.pendingDown && !opponent.knockdown?.activated &&
        !opponent.core?.parrying && opponent.core?.phase!=='attack' && opponent.skillId==null &&
        Math.abs(self.z-opponent.z)<15 && self.facing===opponent.facing) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir;
      if (!descendingCut && self.state==='ESI_COMBO_ZZZ' && self.grounded && opponent.grounded &&
          opponent.lineId===self.lineId && opponent.state==='RSI_DAMAGE_BIG_BACK' &&
          gap>=65 && gap<=80 && opponent.vx*dir>640 && opponent.vx*dir<850 && !previous.includes('X') &&
          events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
            e.amount>0 && !e.guarded && !e.countered && e.origin?.state==='ESI_COMBO_ZZZ')) {
        const deck=map.lines.find(l=>l.lineId===self.lineId),edge=dir>0?'end':'start';
        const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 && Math.abs(l.start[2]-l.end[2])<10;
        if (flat(deck)) {
          const x=deck[edge][0],room=(x-opponent.x)*dir;
          const lower=surfaceBelow(map,x+dir*10,self.y+25,self.z,20);
          if (flat(lower) && Math.abs(lower.start[1]-self.y+240)<5) {
            const lip=lower[edge][0],run=(lip-x)*dir;
            const floor=surfaceBelow(map,lip+dir*10,lower.start[1]+25,self.z,20);
            const close=room>=12 && room<=23 && run>=130 && run<=150;
            const far=room>=41 && room<=51 && run>=190 && run<=205;
            if ((close || far) && flat(floor) && Math.abs(floor.start[1]-self.y+480)<5 &&
                (floor[edge][0]-lip)*dir>280)
              descendingCut={target:opponent.id,dir,close,begin:frame,last:frame-1};
          }
        }
      }
      const cut=descendingCut;
      if (cut && cut.target===opponent.id && cut.last===frame-1 && cut.dir===dir &&
          frame-cut.begin<22 && gap>0 && gap<=150 &&
          ['RSI_DAMAGE_BIG_BACK','RSI_DAMAGE_AIR_SMALL','RSI_DAMAGE_AIR_FLY_BACK'].includes(opponent.state)) {
        cut.last=frame;
        if (self.state==='ESI_COMBO_ZZZ' || self.state==='ESI_COMBO_SGM_ZZZX')
          held=frame===cut.begin?['X']:[];
        else if (self.state==='RSI_JUMP_DOWN' && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
            !self.grounded && !opponent.grounded && !previous.includes('X') && !previous.includes('Z') &&
            Math.abs(self.y-opponent.y)<65) held=cut.close?['DOWN','X']:['Z'];
        else if (self.state==='RSI_JUMP_COMBO_X' && cut.close) held=['DOWN'];
        else descendingCut=null;
      } else descendingCut=null;
    } else descendingCut=null;
    // After GM's second slash a walking cancel can leave enough stun for
    // another jab. A charged RF with two breaks may lose the second.
    if (!lord && (self.state==='ESI_COMBO_ZZ' || secondBreak) && opponent.professionId==='RF' &&
        self.hp>0 && opponent.hp>opponent.hpMax*.30 && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && self.facing===-opponent.facing &&
        self.skillId==null && opponent.skillId==null && !self.worldStop && !self.inputLock &&
        !self.canNotAttackTime && !self.buffControls?.inputBlock && !self.buffControls?.attackBlock &&
        opponent.state==='RSI_DAMAGE_SMALL_FRONT' && !opponent.worldStop && !opponent.superArmor &&
        !opponent.invincible && !opponent.forceInvincible && !opponent.core?.parrying &&
        opponent.core?.phase!=='attack' && !opponent.knockdown?.activated &&
        opponent.knockdown?.now<opponent.knockdown?.max*.65 && combatProfile && map?.lines) {
      const meter=opponent.manaBreak,min=meter?.minimumCharge,dir=self.facing;
      const deck=map.lines.find(l=>l.lineId===self.lineId),end=dir>0?'end':'start';
      const distance=Math.hypot(opponent.x-self.x,opponent.z-self.z);
      const states=combatProfile(self)?.states,jab=states?.RSI_COMBO_Z,second=states?.ESI_COMBO_ZZ;
      const hurt=combatProfile(opponent)?.states?.[opponent.state];
      if (jab && second && hurt && meter && !meter.active && !meter.pendingDown && !meter.noDetonation &&
          !opponent.buffControls?.manaBreakBlock && normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<5 &&
          (opponent.x-self.x)*dir>0 && distance<=150) {
        const rate=actionAnimationSpeed(opponent,hurt),span=hurt.clip?.durationSeconds;
        const left=(span-Math.max(.03,span/10)-opponent.animationTime)/rate;
        const windup=jab.raw.ATTACK_TIME0?.['1']/actionAnimationSpeed(self,jab,'RSI_COMBO_Z');
        const cancel=Math.max(0,second.raw.WALK_CANCEL_AFTER-self.animationTime)/actionAnimationSpeed(self,second);
        const room=(deck[end][0]-opponent.x)*dir,wall=(dir>0?map.bounds?.max:map.bounds?.min)?.[0];
        if (!secondBreak && self.state==='ESI_COMBO_ZZ' && held.includes('Z') && !(self.sourceCommandFlags&1) &&
            meter.charge>=min*.58 && meter.charge<=min*.70 && opponent.mp>=min*2 && opponent.mp<=min*2.18 &&
            opponent.vx*dir>=680 && opponent.vx*dir<=780 && distance>=60 && distance<=78 &&
            (room>=300 || room<=70 && Math.abs(deck[end][0]-wall)<2) &&
            left>cancel+windup+10/60 && events.some(e=>e.type==='hit' && e.actorId===self.id &&
              e.targetId===opponent.id && e.origin?.state==='ESI_COMBO_ZZ' && e.amount>0 && !e.guarded && !e.countered))
          secondBreak={serial:self.stateSerial,reaction:opponent.stateSerial,target:opponent.id,start:frame,last:frame-1};
        const p=secondBreak;
        if (p && p.last===frame-1 && frame-p.start<32 && p.reaction===opponent.stateSerial && p.target===opponent.id) {
          p.last=frame;
          if (self.stateSerial===p.serial && self.state==='ESI_COMBO_ZZ') held=[dir>0?'RIGHT':'LEFT'];
          else if (self.stateSerial===p.serial+1 && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state)) {
            const wait=meter.charge>=min && Math.round(self.stateTime*60)<3 && left>windup+6/60;
            held=wait?[]:['Z'];
            if (!wait) secondBreak=null;
          } else secondBreak=null;
        }
      }
    }
    if (secondBreak && secondBreak.last!==frame) secondBreak=null;
    // Launch before reaching the lip so a high dash slash cannot strand us
    // below the target. Meet his fall with a rising cut onto the shelf.
    if (lord && opponent.professionId==='LK' && map?.lines && (shelfLift || self.state==='RSI_DASH')) {
      const dir=shelfLift?.dir ?? self.facing,gap=(opponent.x-self.x)*dir,dy=opponent.y-self.y;
      const forward=forwardKey(dir),away=forwardKey(-dir);
      const ready=self.hp>0 && opponent.hp>0 && !self.worldStop && !self.inputLock &&
        !self.skillId && (shelfLift?.escape || !opponent.skillId) && !self.buffControls?.inputBlock &&
        !self.buffControls?.attackBlock && (shelfLift?.escape || !opponent.superArmor && !opponent.invincible &&
        !opponent.forceInvincible) && !opponent.manaBreak?.active && !opponent.manaBreak?.pendingDown &&
        !self.state.includes('DAMAGE') && Math.abs(self.z-opponent.z)<20;
      if (!shelfLift && ready && self.grounded && self.lineId!=null && self.awakening?.remaining>0 &&
          !self.hitStop && !self.canNotAttackTime && self.vx*dir>740 && self.vx*dir<805 &&
          held.includes(forward) && !previous.includes('X') && !opponent.grounded &&
          opponent.state==='RSI_DASH_JUMP' && opponent.facing===-dir && opponent.wayOfSword?.state===-2 &&
          opponent.vy< -550 && opponent.vy> -760 && opponent.vx*dir< -1000 &&
          gap>=307 && gap<=328 && dy>=160 && dy<=170 &&
          opponent.worldStop>=.35 && opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id &&
          opponent.sourceStopQueues.world.at(-1).remaining>=.35) {
        const lower=map.lines.find(l=>l.lineId===self.lineId),lip=dir>0?'start':'end',end=dir>0?'end':'start';
        const flat=l=>normalFloor(l) && Math.abs(l.end[1]-l.start[1])<4 && Math.abs(l.end[2]-l.start[2])<10;
        const upper=map.lines.find(l=>flat(l) && Math.abs(l.start[2]-self.z)<20 &&
          l.start[1]-self.y>=235 && l.start[1]-self.y<=245 && (l[lip][0]-opponent.x)*dir>=60 &&
          (l[lip][0]-opponent.x)*dir<=105 && (l[end][0]-opponent.x)*dir>=390);
        if (upper && flat(lower) && (lower[end][0]-opponent.x)*dir>470 &&
            (opponent.x-lower[lip][0])*dir>950) {
          shelfLift={dir,target:opponent.id,upper:upper.lineId,lower:self.lineId,start:frame};
          held=[forward,'X'];
        }
      } else if (shelfLift) {
        const p=shelfLift;
        const hit=events.find(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
          e.amount>0 && !e.guarded && !e.countered);
        if (!ready || p.target!==opponent.id || frame-p.start>200 ||
            ![p.lower,p.upper].includes(self.lastTouchLineId)) shelfLift=null;
        else if (p.escape || hit?.origin?.state==='RSI_COMBO_Z' && self.lineId===p.upper) {
          // The next grounded hit would trigger Destruction Rage.
          // Keep moving past the edge even when the defender casts.
          p.escape=true;
          if (gap<0 || gap>755) shelfLift=null;
          else held=self.state==='RSI_WALK' && previous.includes(away)?[]:[away];
        } else if (self.state==='RSI_DASH_COMBO_X' && self.lineId===p.lower) held=[];
        else if (!opponent.grounded && ['RSI_DAMAGE_AIR_UP','RSI_DAMAGE_AIR_FALL'].includes(opponent.state) &&
            gap>0 && gap<310 && self.facing===dir && [p.lower,p.upper].includes(self.lastTouchLineId)) {
          if (self.state==='RSI_WAIT' || self.state==='ESSI_SWORD_WAIT') held=[forward];
          else if (self.state==='RSI_WALK') held=[forward,'UP'];
          else if (self.state==='RSI_JUMP_UP') held=dy<220 && gap<180 ? ['Z'] : dy<265?[]:[forward];
        } else if (!opponent.grounded && opponent.state==='RSI_DAMAGE_AIR_SMALL' && gap>0 && gap<=155) {
          if (!self.grounded && self.state==='RSI_JUMP_COMBO_Z') held=['DOWN'];
          else if (self.grounded && self.lineId===p.upper)
            held=self.state!=='RSI_COMBO_Z' && !previous.includes('Z') && dy<230 && opponent.vy< -450 ? ['Z'] : [];
        } else shelfLift=null;
      }
    }
    // A pinned Raven cannot drift out of the walk cancel. Trade ZZ for
    // a fresh Z only when the visible gauge can cost him another break.
    if (!lord && opponent.professionId==='RF' && self.grounded && opponent.grounded &&
        self.lineId!=null && self.lineId===opponent.lineId && opponent.state==='RSI_DAMAGE_SMALL_FRONT' &&
        self.facing===-opponent.facing && opponent.vx===0 && opponent.vy===0 &&
        Math.abs(self.z-opponent.z)<10 && Math.abs(self.y-opponent.y)<5 &&
        self.hp>0 && opponent.hp>opponent.hpMax*.25 && !self.hitStop && !self.worldStop &&
        !self.inputLock && !self.canNotAttackTime && !self.buffControls?.inputBlock &&
        !self.buffControls?.attackBlock && !opponent.superArmor && !opponent.invincible &&
        !opponent.forceInvincible && !opponent.worldStop && !opponent.core?.parrying &&
        opponent.core?.phase!=='attack' && !opponent.knockdown?.activated &&
        opponent.knockdown?.now<opponent.knockdown?.max*.85 && self.skillId==null && opponent.skillId==null &&
        combatProfile && map?.lines) {
      const dir=self.facing,forward=dir>0?'RIGHT':'LEFT',gap=(opponent.x-self.x)*dir;
      const deck=map.lines.find(l=>l.lineId===self.lineId),edge=dir>0?'end':'start';
      const wall=dir>0?map.bounds?.max:map.bounds?.min;
      const meter=opponent.manaBreak,min=meter?.minimumCharge;
      const jab=combatProfile(self)?.states?.RSI_COMBO_Z,hurt=combatProfile(opponent)?.states?.[opponent.state];
      if (meter && !meter.active && !meter.pendingDown && !meter.noDetonation && !opponent.buffControls?.manaBreakBlock &&
          jab && hurt && normalFloor(deck) && Math.abs(deck.start[1]-deck.end[1])<5 &&
          Math.abs(deck[edge][0]-wall?.[0])<2 && Math.abs(opponent.x-wall?.[0])<2 && gap>=65 && gap<=75) {
        const speed=actionAnimationSpeed(self,jab),rate=actionAnimationSpeed(opponent,hurt);
        const duration=hurt.clip?.durationSeconds,windup=jab.raw?.ATTACK_TIME0?.['1']/speed;
        const left=(duration-Math.max(.03,duration/10)-opponent.animationTime)/rate;
        const cancel=Math.max(0,jab.raw?.WALK_CANCEL_AFTER-self.animationTime)/speed;
        if (self.state==='RSI_COMBO_Z' && self.animationTime<.27 && !(self.sourceCommandFlags&1) && held.includes('Z') &&
            meter.charge>=min*.75 && meter.charge<=min*.90 && opponent.mp>=min*2 && opponent.mp<=min*2.25 &&
            speed>0 && rate>0 && left>cancel+windup+8/60 &&
            events.some(e=>e.type==='hit' && e.actorId===self.id && e.targetId===opponent.id &&
              e.origin?.state==='RSI_COMBO_Z' && e.amount>0 && !e.guarded && !e.countered))
          pinnedBreak={target:opponent.id,serial:self.stateSerial,reaction:opponent.stateSerial,start:frame,frame:frame-1};
        const p=pinnedBreak;
        if (p && p.target===opponent.id && p.frame===frame-1 && frame-p.start<30 && p.reaction===opponent.stateSerial) {
          p.frame=frame;
          if (p.serial===self.stateSerial && self.state==='RSI_COMBO_Z') held=[forward];
          else if (self.stateSerial===p.serial+1 && ['RSI_WAIT','ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state)) {
            // Keep eight ticks of slack beyond startup. A released
            // gauge takes the earliest jab instead of waiting.
            const wait=meter.charge>=min && Math.round(self.stateTime*60)<6 && left>windup+8/60;
            held=wait?[]:['Z'];
            if (!wait) pinnedBreak=null;
          } else pinnedBreak=null;
        }
      }
    }
    if (pinnedBreak && pinnedBreak.frame!==frame) pinnedBreak=null;
    // Clear the recovering opponent on the lower level before they
    // can jump through our platform. Aim for the next higher floor.
    if (lord && opponent.professionId==='GM' && self.hp>0 && opponent.hp>0 &&
        opponent.buffs?.some(b=>b.templateId===238) && !self.inputLock && !self.worldStop &&
        !self.hitStop && !self.superArmor && !self.buffControls?.dashBlock && !self.buffControls?.jumpBlock &&
        !self.buffControls?.inputBlock && self.skillId==null && !self.state.includes('DAMAGE') &&
        opponent.skillId==null && Math.abs(self.z-opponent.z)<20 && map?.lines) {
      const dir=Math.sign(opponent.x-self.x),gap=Math.abs(opponent.x-self.x);
      if (!guardLeap && !held.length && !previous.length && self.grounded && !self.canNotJumpTime &&
          ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && self.lineId!=null && self.mp<100 &&
          opponent.grounded && opponent.state==='RSI_DAMAGE_STANDUP_FRONT' && opponent.stateTime<.36 && gap>=160 && gap<=280 &&
          self.y-opponent.y>=220 && self.y-opponent.y<=260) {
        const deck=map.lines.find(l=>l.lineId===self.lineId);
        const lower=map.lines.find(l=>l.lineId===opponent.lineId);
        const upper=surfaceBelow(map,self.x+dir*350,self.y+350,self.z,20);
        const flat=l=>normalFloor(l) && Math.abs(l.start[1]-l.end[1])<5 && Math.abs(l.start[2]-l.end[2])<10;
        if (flat(deck) && flat(lower) && flat(upper) && upper.start[1]-self.y>=220 && upper.start[1]-self.y<=250) {
          const lip=deck[dir>0?'end':'start'][0],entry=upper[dir>0?'start':'end'][0],reach=(entry-self.x)*dir;
          if (reach>=150 && reach<=240 && Math.abs(entry-lip)<5 && upper.end[0]-upper.start[0]>=300 &&
              [300,400,460].every(x=>surfaceBelow(map,self.x+x*dir,self.y+350,self.z,20)===upper))
            guardLeap={dir,entry,aim:Math.min(245,(upper.end[0]-upper.start[0])*.78),target:opponent.id,start:frame,last:frame-1};
        }
      }
      const leap=guardLeap;
      if (leap && leap.last===frame-1 && leap.target===opponent.id) {
        leap.last=frame;
        const age=frame-leap.start,key=forwardKey(leap.dir);
        if (age>28 || (self.x-leap.entry)*leap.dir>=leap.aim ||
            (age>=5 && self.state!=='RSI_DASH_JUMP')) guardLeap=null;
        else held=age===1?[]:age===3?[key,'UP']:[key];
      } else guardLeap=null;
    } else guardLeap=null;
    // When the guarded fighter stays two levels below, brake before
    // landing. Let the charge pass below instead of chasing over the edge.
    if (lord && opponent.professionId==='GM' && opponent.buffs?.some(b=>b.templateId===238) && self.skillId==null &&
        self.hp>0 && opponent.hp>0 && !self.inputLock && !self.worldStop && !self.hitStop && !self.superArmor &&
        !self.buffControls?.inputBlock && !self.manaBreak?.active && !self.manaBreak?.pendingDown &&
        Math.abs(self.z-opponent.z)<30 && map?.lines && self.mp<100) {
      const air=!self.grounded && ['RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state) && self.vy<0;
      if (opponent.grounded && opponent.lineId!=null && self.y-opponent.y>=400 && (air || self.grounded &&
          /^(?:RSI_(?:DASH(?:_JUMP_LANDING|_END)?|JUMP_LANDING|WALK|WAIT)|ESSI_SWORD_WAIT)$/.test(self.state))) {
        const deck=surfaceBelow(map,self.x,self.y+20,self.z,20),left=deck?.start[0],right=deck?.end[0];
        if (normalFloor(deck) && normalFloor(map.lines.find(l=>l.lineId===opponent.lineId)) && right-left>=280 && right-left<=480 && Math.abs(deck.start[1]-deck.end[1])<5 &&
            Math.abs(deck.start[2]-deck.end[2])<=15 && (air || deck.lineId===self.lineId) &&
            deck.start[1]-opponent.y>=400 && deck.start[1]-opponent.y<=550 && self.y-deck.start[1]<145) {
          const margin=air?120:80;
          const turn=self.x-left<margin?1:right-self.x<margin?-1:self.facing;
          held=[forwardKey(turn)];
        }
      }
    }
    // A short shelf over a recovering fighter cuts off a running jump.
    // Jump before retapping away. Release at the lip to clear the roll
    // without carrying the run back into the opponent's charge.
    if (lord && opponent.professionId==='GM' && self.hp>0 && opponent.hp>0 &&
        self.skillId==null && !self.inputLock && !self.hitStop && !self.worldStop &&
        !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock &&
        !self.manaBreak?.active && !self.manaBreak?.pendingDown && !self.state.includes('DAMAGE') &&
        opponent.skillId==null && Math.abs(self.z-opponent.z)<20 && map?.lines) {
      const dir=self.facing,away=forwardKey(dir);
      if (!rollHop && self.grounded && self.lineId!=null && self.state==='RSI_WAIT' &&
          !self.canNotJumpTime && !self.superArmor && self.mp>=100 && previous.includes(away) && !previous.includes('UP') &&
          opponent.grounded && opponent.lineId===self.lineId && opponent.state==='RSI_DAMAGE_DOWN_FRONT' &&
          opponent.invincible && Math.abs(self.y-opponent.y)<12 && self.awakening?.remaining>0) {
        const gap=(self.x-opponent.x)*dir;
        const floor=map.lines.find(l=>l.lineId===self.lineId);
        const upper=surfaceBelow(map,self.x,self.y+355,self.z,20);
        if (normalFloor(floor) && normalFloor(upper) && gap>=75 && gap<=170 &&
            upper.start[1]-self.y>=225 && upper.start[1]-self.y<=255 &&
            Math.abs(upper.end[1]-upper.start[1])<8 && upper.end[0]-upper.start[0]<=370 && upper.end[0]-upper.start[0]>=235 &&
            Math.abs(upper.start[2]-upper.end[2])<15) {
          const reach=(upper[dir>0?'end':'start'][0]-self.x)*dir;
          const drop=(opponent.x-floor[dir>0?'start':'end'][0])*dir;
          if (reach>=115 && reach<=185 && drop>=140 && drop<=280 &&
              [215,430,575].every(d=>surfaceBelow(map,self.x+dir*d,self.y+160,self.z,20)===floor))
            rollHop={dir,base:floor.lineId,until:frame+31,cut:reach+100,x:self.x,target:opponent.id};
        }
      }
      if (rollHop) {
        const hop=rollHop;
        if (frame>hop.until || opponent.id!==hop.target || self.facing!==hop.dir ||
            self.grounded && (self.lineId!==hop.base || hop.lift || self.canNotJumpTime) ||
            !self.grounded && !['RSI_WAIT','RSI_JUMP_UP','RSI_DASH_JUMP','RSI_JUMP_DOWN'].includes(self.state))
          rollHop=null;
        else if (self.grounded) held=['UP'];
        else {
          hop.lift=true;
          held=(self.x-hop.x)*hop.dir<hop.cut?[away]:[];
        }
      }
    } else rollHop=null;
    held=gmBendReturn?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ??
      gmBendRetreat?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ??
      gmRollIntercept?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    // A grounded Drill on the upper lip catches the return jump.
    // Dive under it and carry the landing onto the spring instead.
    if (drillDrop) {
      const {tick,dir,lip}=drillDrop;
      if (frame-tick>18 || (lip-self.x)*dir< -30 || self.facing!==dir ||
          self.hitStop || self.worldStop || self.inputLock || self.buffControls?.inputBlock ||
          opponent.skillId!==megaDrill || opponent.id!==drillDrop.target || drillDrop.map!==map ||
          !['RSI_DASH_JUMP','RSI_DASH_JUMP_POWER_LANDING','RSI_JUMP_DOWN'].includes(self.state)) drillDrop=null;
      else held=[forwardKey(dir),'DOWN'];
    } else if (lord && opponent.professionId==='RF' && opponent.skillId===megaDrill &&
        self.skillId==null && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.buffControls?.inputBlock && !self.manaBreak.active && !self.manaBreak.pendingDown &&
        self.facing===-opponent.facing && Math.abs(self.z-opponent.z)<25 && map?.lines) {
      const dir=self.facing,forward=forwardKey(dir),edge=dir>0?'end':'start';
      const base=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      const top=map.lines.find(l=>l.lineId===(opponent.lineId??opponent.lastTouchLineId));
      if (normalFloor(base) && normalFloor(top) && Math.abs(top[edge][0]-base[edge][0])<8 &&
          top.start[1]-base.start[1]>=225 && top.start[1]-base.start[1]<=255 &&
          base[dir>0?'nextLine':'beforeLine']===-1 && top[dir>0?'nextLine':'beforeLine']===-1) {
        const lip=base[edge][0],room=(lip-self.x)*dir;
        const start=self.state==='RSI_DASH_JUMP' && self.vy>1300 && self.vx*dir>950 &&
          opponent.grounded && opponent.animationTime<.06 && (lip-opponent.x)*dir>=0 &&
          (lip-opponent.x)*dir<50 && room>=175 && room<=215 && opponent.y-self.y>35 &&
          opponent.y-self.y<100;
        if (start && map.lines.some(pad=>{
          const raw=pad.nativeFields, enabled=raw?.ENABLE??pad.ENABLE;
          return [4,'LT_JUMP_UP_REL','LINE_TYPE.LT_JUMP_UP_REL'].includes(lineType(pad)) &&
            ![false,0,'FALSE'].includes(enabled?.symbol??enabled?.$symbol??enabled) &&
            raw?.JUMP_SPEED_X>=1400 && raw.JUMP_SPEED_X<=1600 &&
            !surfaceBelow(map,lip+dir*100,base.start[1]+20,self.z,25) &&
            raw?.JUMP_SPEED_Y>=3700 && raw.JUMP_SPEED_Y<=4000 &&
            Math.abs(pad[dir>0?'start':'end'][0]-lip)<8 && (pad[edge][0]-lip)*dir>900 &&
            Math.abs(pad.start[2]-self.z)<25 && base.start[1]-pad.start[1]>=570 &&
            base.start[1]-pad.start[1]<=630;
        })) {
          drillDrop={map,dir,lip,tick:frame,target:opponent.id};
          held=[forward,'DOWN'];
        }
      }
    }
    // A dash slash at this distance runs into Raven's turnaround jab.
    // Take the low shelf above him, saving the orb for the next catch.
    if (lord && opponent.professionId==='RF' && self.state==='RSI_DASH' &&
        held.length===1 && (held[0]==='Z' || held[0]===forwardKey(self.facing)) &&
        self.animationTime<.04 && !self.canNotJumpTime && !self.buffControls?.jumpBlock &&
        !self.superArmor && self.awakening.orbs>0 && !self.awakening.remaining &&
        self.mp>=100 && opponent.awakening.remaining>1 && opponent.mp>=100 &&
        opponent.state==='RSI_WAIT' && self.facing===opponent.facing &&
        self.grounded && opponent.grounded && self.lineId!=null && self.lineId===opponent.lineId &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !opponent.invincible && !opponent.superArmor && !opponent.worldStop && opponent.skillId==null &&
        Math.abs(self.y-opponent.y)<10 && Math.abs(self.z-opponent.z)<15 && map?.lines) {
      const dir=self.facing, gap=(opponent.x-self.x)*dir;
      const deck=map.lines.find(l=>l.lineId===self.lineId);
      const room=deck && (deck[dir>0?'end':'start'][0]-opponent.x)*dir;
      const high=surfaceBelow(map,opponent.x,opponent.y+320,opponent.z,25);
      if (normalFloor(deck) && normalFloor(high) && Math.abs(high.start[1]-high.end[1])<8 &&
          high.start[1]-self.y>=225 && high.start[1]-self.y<=255 &&
          surfaceBelow(map,opponent.x-dir*175,opponent.y+320,opponent.z,25)===high &&
          gap>=395 && gap<=450 && room>=55 && room<=130 &&
          deck[dir>0?'nextLine':'beforeLine']===-1)
        held=[forwardKey(dir),'UP'];
    }

    // Preserve the lower-deck turn when a protected roll crosses over
    // GM and is about to run off the aligned upper lip into air Z.
    if (!lord && activeBreakAdvantage?.paid && !activeBreakAdvantage.groundFire &&
        self.grounded && opponent.grounded && opponent.professionId==='RF' &&
        opponent.invincible && !opponent.superArmor && opponent.state.includes('STANDUP_ROLLING') &&
        !previous.length && held.length && held.every(k=>k==='LEFT' || k==='RIGHT') &&
        ['RSI_WAIT','ESSI_SWORD_WAIT'].includes(self.state) && self.canNotAttackTime<=0 &&
        Math.abs(opponent.y-self.y-240)<=15 && Math.abs(opponent.z-self.z)<30 && map?.lines) {
      const toward=opponent.state.endsWith('_BACK')?-opponent.facing:opponent.facing;
      const deck=map.lines.find(l=>l.lineId===self.lineId),top=map.lines.find(l=>l.lineId===opponent.lineId);
      if (self.facing===-toward && normalFloor(deck) && normalFloor(top)) {
        const edge=toward>0?'end':'start',lip=deck[edge][0],reach=(lip-self.x)*toward,run=(lip-opponent.x)*toward;
        if (Math.abs(top[edge][0]-lip)<10 && reach>=235 && reach<=280 && run>=0 && run<=reach+25 &&
            Math.abs(deck.start[1]-deck.end[1])<=8 && Math.abs(top.start[1]-top.end[1])<=8) held=[];
      }
    }
    // On the turn above the next shelf, only LK drifts into range.
    // Raven's stored velocity cannot carry him past the rising slash
    // while the owned screen stop still covers its startup.
    if (lord && self.state==='RSI_JUMP_UP' && !self.grounded && self.skillId==null &&
        self.vy>=620 && self.vy<=900 && self.vx*self.facing>=440 && !self.hitStop && !self.inputLock &&
        !self.worldStop && !self.canNotAttackTime && !self.buffControls?.attackBlock &&
        opponent.professionId==='RF' && opponent.state==='RSI_JUMP_DOWN' && opponent.worldStop>=6/60 &&
        !opponent.invincible && !opponent.superArmor && !opponent.grounded && !opponent.skillId &&
        !(opponent.forceInvincible>0) && opponent.vy<0 && opponent.vx*self.facing<0 &&
        Math.abs(self.z-opponent.z)<25 && opponent.y-self.y>=40 && opponent.y-self.y<=85 &&
        held.length===1 && held[0]===forwardKey(self.facing) && previous.includes(held[0]) &&
        !previous.includes('Z') && map?.lines) {
      const stop=opponent.sourceStopQueues?.world?.at(-1);
      const top=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      const base=map.lines.find(l=>l.lineId===opponent.lastTouchLineId);
      const gap=(opponent.x-self.x)*self.facing;
      if (stop?.sourceId===self.id && stop.remaining>=6/60 && normalFloor(top) && normalFloor(base) &&
          Math.abs(top.start[1]-base.start[1]-240)<=15 && Math.abs(top.start[1]-top.end[1])<=8 &&
          self.y-top.start[1]>=50 && self.y-top.start[1]<=110 && gap>=135 && gap-self.vx*self.facing*4/60<=150)
        held=['Z'];
    }
    // A rising knight can interrupt Raven's oncoming air slash from
    // above before either blade crosses. Wait for the visible attack
    // and a short approach on the same deck. A descending knight
    // cannot recover the resulting high separation before wakeup.
    if (lord && activeBreakAdvantage?.paid && opponent.professionId==='RF' &&
        self.state==='RSI_DASH_JUMP' && opponent.state==='RSI_DASH_JUMP_COMBO_Z' &&
        opponent.animationTime<=.04 && !self.downForce && !self.superArmor &&
        self.vx*self.facing>1150 && opponent.vx*self.facing< -620 &&
        self.vy>=240 && self.vy<=600 && self.y-opponent.y>=25 && self.y-opponent.y<=80 &&
        Math.abs(self.z-opponent.z)<=25 && !self.hitStop && !self.worldStop && !self.inputLock &&
        !self.buffControls?.inputBlock && !self.buffControls?.attackBlock && !self.canNotAttackTime &&
        !previous.includes('Z') && !opponent.hitStop && !opponent.worldStop && !opponent.invincible &&
        !opponent.superArmor && !activeBreakAdvantage?.groundFire && held.every(k=>k===forwardKey(self.facing))) {
      const gap=(opponent.x-self.x)*self.facing;
      const floor=sharedDashClashFloor(self,opponent,map,self.facing,'RSI_DASH_JUMP_COMBO_Z');
      if (gap>=355 && gap<=420 && floor && [self,opponent].every(actor=>
          staysOnDashClashFloor(actor,map,floor,.15,50))) held=[forwardKey(self.facing),'Z'];
    }
    // A retreating walk near an open edge leaves LK in range of
    // Charged Bolt on touchdown. Turn into the descent with Impact
    // Smash while both the landing and the runout stay on this deck.
    if (lord && activeBreakAdvantage?.paid && !activeBreakAdvantage.protected && !activeBreakAdvantage.groundFire &&
        self.state==='RSI_WALK' && self.grounded && self.lineId!=null && self.facing===opponent.facing &&
        self.vx*self.facing>430 && self.canNotAttackTime<=0 && self.skillId==null &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        !self.buffControls?.attackBlock && !self.manaBreak?.active && !self.manaBreak?.pendingDown &&
        opponent.professionId==='RF' && opponent.state==='RSI_DASH_JUMP' && !opponent.grounded &&
        opponent.vy< -250 && opponent.vy> -1100 && opponent.vx*self.facing>1150 &&
        opponent.lastTouchLineId===self.lineId && !opponent.superArmor && !opponent.invincible &&
        opponent.skillId==null && !opponent.worldStop && !opponent.hitStop && !opponent.downForce &&
        opponent.mp>=80 && !(opponent.cooldowns?.[24032]>0) && opponent.loadout?.some(s=>s?.skillId===24032) &&
        Math.abs(self.z-opponent.z)<20 && held.every(k=>k==='UP'||k===forwardKey(self.facing))) {
      const dir=-self.facing,gap=(opponent.x-self.x)*dir,height=opponent.y-self.y;
      const deck=map?.lines?.find(l=>l.lineId===self.lineId);
      const room=deck && (self.x-deck[dir>0?'start':'end'][0])*dir;
      const cover=cast(self,'impact',self.manaBreak.minimumCharge,40);
      if (cover && normalFloor(deck) && deck[dir>0?'beforeLine':'nextLine']===-1 &&
          Math.abs(deck.start[1]-deck.end[1])<=8 && Math.abs(deck.start[2]-deck.end[2])<=20 &&
          room>=85 && room<=255 && height>=210 && height<=310 && gap>=420 && gap<=625 &&
          [self.x+dir*605,opponent.x,opponent.x+opponent.vx*8/60].every(x=>
            surfaceBelow(map,x,opponent.y+5,self.z,20)===deck)) {
        // Do not turn on the first falling frame. Wait until the
        // pursuer is about eight ticks from reaching the floor.
        const above=t=>height+opponent.vy*t-4400*t*(t+1/60);
        if (above(8/60)>30) held=[forwardKey(-dir)];
        else if (above(7/60)>30) held=[forwardKey(dir),...cover];
      }
    }
    // A spring launches Raven past the lip before Awakening can
    // freeze him. Keep the orb while a spike would return both
    // fighters to the pad with no supported jab. Jump before the edge.
    if (lord && activeBreakAdvantage?.paid && !activeBreakAdvantage.protected &&
        !activeBreakAdvantage.groundFire && self.state==='RSI_DASH' &&
        previous.includes(forwardKey(self.facing)) && self.vx*self.facing>600 &&
        self.awakening.orbs>0 && self.awakening.remaining<=0 &&
        !self.hitStop && !self.worldStop && !self.inputLock && self.skillId==null &&
        !(self.canNotJumpTime>0) && !self.buffControls?.inputBlock && !self.buffControls?.jumpBlock &&
        opponent.professionId==='RF' && opponent.state==='RSI_JUMP_UP' && !opponent.downForce &&
        opponent.skillId==null && !opponent.worldStop && !opponent.hitStop &&
        opponent.vy>2850 && opponent.vx*self.facing< -360 &&
        held.every(k=>k==='AWAKEN' || k===forwardKey(self.facing) || k==='UP')) {
      const room=springAtLip(self,opponent,map,false,200);
      const rise=opponent.y-self.y, gap=(opponent.x-self.x)*self.facing;
      if (room!=null && room>=40 && room<=115 && gap>=185 && gap<=300 && rise>=-65 && rise<140) {
        const forward=forwardKey(self.facing);
        held=room>60?[forward]:[forward,'UP'];
      }
    }
    held=gmHighPass?.keys(self,opponent,map,frame,previous,held) ?? held;
    held=gmStairReturn?.keys(self,opponent,map,frame,previous,held,activeBreakAdvantage) ?? held;
    // At the seam between two shelves, an early rising Z can send
    // Raven back onto the higher shelf. Check the outward drift as
    // he crests, then meet his descent over the lower landing.
    if (!lord && self.state==='RSI_JUMP_UP' && opponent.state==='RSI_JUMP_DOWN' &&
        opponent.professionId==='RF' && !self.grounded && !opponent.grounded && map?.lines &&
        !self.hitStop && !self.worldStop && !self.inputLock && !self.buffControls?.inputBlock &&
        self.skillId==null && opponent.skillId==null && !opponent.hitStop && !opponent.worldStop &&
        !opponent.superArmor && !opponent.invincible && !opponent.forceInvincible &&
        self.hp>0 && opponent.hp>0 && Math.abs(opponent.z-self.z)<20 &&
        self.vy>900 && self.vy<1400 && opponent.vy<0 && opponent.vy> -165 &&
        opponent.vx*opponent.facing>345 && Math.abs(opponent.x-self.x)<28 &&
        held.every(k=>k==='LEFT' || k==='RIGHT')) {
      const dir=opponent.facing, at=(x,y)=>surfaceBelow(map,x,y,self.z,20);
      const high=at(opponent.x,opponent.y),base=at(self.x,self.y);
      if (normalFloor(base) && normalFloor(high) && high.lineId===opponent.lastTouchLineId &&
          base.lineId===self.lastTouchLineId && Math.abs(high.start[1]-base.start[1]-480)<10) {
        const lip=high[dir>0?'end':'start'][0],room=(lip-opponent.x)*dir;
        const low=at(lip+dir*130,high.start[1]);
        if (room>=30 && room<=115 && normalFloor(low) && Math.abs(low.start[1]-base.start[1]-240)<10 &&
            Math.abs(low[dir>0?'start':'end'][0]-lip)<10 && at(lip+dir*245,high.start[1])===low &&
            [base,low,high].every(l=>Math.abs(l.end[1]-l.start[1])<8))
          held=[forwardKey(-dir)];
      }
    }
    // A landing Raven can start Shadow Step before Critical Dive's
    // freeze. Slip through his descending blade at a short shelf,
    // or keep the armor from the run to catch his landing.
    if (!lord && opponent.professionId==='RF' && self.grounded && !opponent.grounded &&
        self.hp>0 && opponent.hp>0 && self.lineId!=null && self.lineId===opponent.lastTouchLineId &&
        !self.worldStop && !self.hitStop && !self.inputLock && !self.buffControls?.inputBlock &&
        self.skillId==null && opponent.skillId==null && !opponent.hitStop && !opponent.worldStop &&
        !opponent.invincible && !opponent.superArmor && !opponent.buffControls?.skillBlock &&
        Math.abs(self.z-opponent.z)<20 && Math.abs(opponent.vx)<95 && opponent.vy< -700 &&
        opponent.y>=self.y && opponent.y+opponent.vy/30<self.y+12 &&
        held.length===1 && held[0]===upperDiveAvailability(self)?.key && canPayForShadowStep(opponent) && map?.lines) {
      const dir=self.facing,gap=(opponent.x-self.x)*dir;
      const line=map.lines.find(l=>l.lineId===self.lineId);
      if (normalFloor(line) && Math.abs(line.start[1]-line.end[1])<8 &&
          surfaceBelow(map,opponent.x,self.y+30,opponent.z,20)===line) {
        const wall=line[dir>0?'end':'start'][0],rear=line[dir>0?'start':'end'][0];
        if (self.state==='RSI_JUMP_LANDING' && !self.superArmor && opponent.state==='RSI_JUMP_COMBO_Z' &&
            opponent.facing===-dir && gap>=50 && gap<=115 && (self.x-rear)*dir<95 &&
            (wall-opponent.x)*dir>=140 && (wall-opponent.x)*dir<=270)
          held=cast(self,'dodge',self.manaBreak.minimumCharge,20) ?? held;
        else if (self.state==='RSI_DASH' && self.superArmor && self.vx*dir>950 &&
            opponent.state==='RSI_DASH_JUMP' && opponent.facing===dir && gap>=385 && gap<=495 &&
            Math.abs(wall-opponent.x)<25 && !self.canNotJumpTime && !previous.includes('UP') &&
            !self.buffControls?.jumpBlock && !self.buffControls?.dashBlock)
          held=[forwardKey(dir),'UP'];
      }
    }
    // Carry the jump Z toward the next step while the target is
    // still rising past its edge. Release into the landing.
    if (!lord && opponent.professionId==='RF' && self.state==='RSI_JUMP_COMBO_Z' &&
        !self.grounded && self.lastTouchLineId!=null && opponent.state==='RSI_DAMAGE_AIR_SMALL' &&
        !opponent.grounded && !opponent.invincible && !opponent.superArmor &&
        !self.hitStop && !opponent.hitStop && !self.worldStop && !opponent.worldStop &&
        held.length===1 && held[0]==='DOWN' && map?.lines && Math.abs(self.z-opponent.z)<20 &&
        self.vy>=-1000 && self.vy<=575 && opponent.vy>=-200 && opponent.vy<=600 &&
        opponent.y-self.y>=18 && opponent.y-self.y<=125 && Math.abs(opponent.vx)<150) {
      const dir=self.facing,edge=dir>0?'end':'start';
      const deck=map.lines.find(l=>l.lineId===self.lastTouchLineId);
      const lower=surfaceBelow(map,opponent.x,self.y,opponent.z,20);
      if (normalFloor(deck) && normalFloor(lower) && deck!==lower &&
          Math.abs(deck.start[1]-deck.end[1])<8 && Math.abs(lower.start[1]-lower.end[1])<8) {
        const lip=deck[edge][0],room=(lip-self.x)*dir,over=(opponent.x-lip)*dir;
        const height=self.y-deck.start[1],drop=deck.start[1]-lower.start[1];
        if (room>=24 && room<=65 && over>=24 && over<=48 && drop>=210 && drop<=265 &&
            height>=120 && height<=220 && (lower[edge][0]-opponent.x)*dir>=425)
          held=[forwardKey(dir),'DOWN'];
      }
    }

    held=gmShelfLift?.keys(self,opponent,map,frame,previous,held) ?? held;
    // Catch a low descending dash jump with a standing cut while
    // Awakening still holds the target over the same flat floor.
    if (!lord && opponent.professionId==='RF' && self.grounded && self.lineId!=null &&
        self.lineId===opponent.lastTouchLineId && self.awakening?.remaining>0 &&
        self.hp>0 && opponent.hp>0 && self.skillId==null && opponent.skillId==null &&
        !self.hitStop && !self.inputLock && !self.worldStop && !self.buffControls?.attackBlock &&
        !opponent.invincible && !opponent.superArmor && !opponent.forceInvincible &&
        !self.buffControls?.inputBlock && Math.abs(self.z-opponent.z)<20 &&
        !opponent.grounded && opponent.state==='RSI_DASH_JUMP' &&
        opponent.sourceStopQueues?.world?.at(-1)?.sourceId===self.id && opponent.worldStop>=.2 &&
        ['ESSI_SWORD_WAIT','RSI_WALK'].includes(self.state) && map?.lines &&
        opponent.y>=self.y && opponent.y-self.y<65 && opponent.vy< -1400 &&
        opponent.vx*self.facing< -850 && opponent.knockdown.now>=60) {
      const gap=(opponent.x-self.x)*self.facing;
      if (gap>=175 && gap<=410 && gap<=210+(opponent.worldStop-.13)*525 &&
          surfaceBelow(map,opponent.x,self.y+30,opponent.z,20)?.lineId===self.lineId)
        held=gap>215?[forwardKey(self.facing)]:['Z'];
    }
    // A matching chase speed lets us delay the turn while Raven
    // has a fresh awakening orb. Leave enough ground to brake.
    if (!lord && opponent.professionId==='RF' && self.state==='RSI_DASH' &&
        opponent.state==='RSI_DASH' && self.lineId!=null && self.lineId===opponent.lineId &&
        self.facing===opponent.facing && Math.abs(self.z-opponent.z)<20 &&
        self.awakening?.remaining>0 && opponent.awakening?.remaining<=0 &&
        opponent.awakening.orbs>0 && opponent.mp<100 && self.vx*self.facing>700 &&
        Math.abs(self.vx-opponent.vx)<90 && !self.worldStop && !opponent.worldStop && map?.lines) {
      const dir=self.facing,gap=(self.x-opponent.x)*dir;
      const floor=map.lines.find(l=>l.lineId===self.lineId);
      if (gap>910 && gap<1050 && normalFloor(floor) && (floor[dir>0?'end':'start'][0]-self.x)*dir>140) {
        if (deferTurnUntil==null && !held.length && previous.includes(forwardKey(dir))) deferTurnUntil=frame+18;
        if (deferTurnUntil!=null && frame<deferTurnUntil && held.every(k=>k==='LEFT'||k==='RIGHT'||k==='UP'||k==='DOWN')) held=[forwardKey(dir)];
      }
    } else deferTurnUntil=null;


    // A back rise at the lower wall spends the last part of its protection
    // in place. Start the dash on the upper lip before Raven can run out.
    if (lord && opponent.professionId==='RF' && activeBreakAdvantage?.paid &&
        !activeBreakAdvantage.groundFire && self.hp>0 && opponent.hp>0 &&
        !self.skillId && !self.inputLock && !self.worldStop && !self.hitStop &&
        !self.buffControls?.inputBlock && !self.buffControls?.dashBlock && !self.buffControls?.attackBlock &&
        opponent.grounded && opponent.lineId!=null && !opponent.skillId &&
        !opponent.hitStop && !opponent.worldStop && !opponent.superArmor && opponent.mp<120 &&
        Math.abs(self.z-opponent.z)<20 && map?.lines &&
        ['RSI_DAMAGE_STANDUP_BACK','RSI_WAIT'].includes(opponent.state)) {
      const dir=Math.sign(opponent.x-self.x),edge=dir>0?'end':'start',toward=forwardKey(dir);
      const height=self.y-opponent.y,gap=(opponent.x-self.x)*dir;
      if (!cornerReturn && self.grounded && self.lineId!=null && self.state==='RSI_WAIT' &&
          !held.length && !previous.includes(toward) && self.facing===-dir && opponent.facing===dir &&
          opponent.invincible && opponent.state==='RSI_DAMAGE_STANDUP_BACK' &&
          opponent.animationTime>=.7 && height>210 && height<270) {
        const deck=map.lines.find(l=>l.lineId===self.lineId),lower=map.lines.find(l=>l.lineId===opponent.lineId);
        if (normalFloor(deck) && normalFloor(lower) && Math.abs(deck.start[1]-deck.end[1])<8 &&
            Math.abs(lower.start[1]-lower.end[1])<8) {
          const lip=deck[edge][0],run=(lip-self.x)*dir,drop=gap-run,room=(lower[edge][0]-opponent.x)*dir;
          if (room>=0 && room<40 && run>=280 && run<=440 && drop>=290 && drop<=450 &&
              surfaceBelow(map,lip+dir*30,self.y+25,self.z,20)===lower)
            cornerReturn={dir,deck:self.lineId,lower:opponent.lineId,target:opponent.id,start:frame};
        }
      }
      if (cornerReturn && cornerReturn.dir===dir && cornerReturn.target===opponent.id &&
          cornerReturn.lower===opponent.lineId && frame-cornerReturn.start<40 &&
          height>70 && height<270 && (self.state==='RSI_DASH_JUMP' ||
          (self.lineId===cornerReturn.deck && ['RSI_WAIT','RSI_WALK','RSI_DASH'].includes(self.state)))) {
        const cut=self.state==='RSI_DASH_JUMP' && !opponent.invincible && gap<225 && height<155;
        held=cut?['Z']:frame-cornerReturn.start===1?[]:[toward];
      } else cornerReturn=null;
    } else cornerReturn=null;
    held=stoppedSlash?.keys(self,opponent,map,frame,previous,events)??held;
    held=armorShift.keys(self,opponent,map,frame,previous,held)??held;
    held=armorPace.keys(self,opponent,map,frame,previous,held)??held;
    held=smashCross?.keys(self,opponent,map,frame,previous,held,cast)??held;
    if (lord) held=coverShadowExit(self,opponent,map,previous,combatProfile)??held;
    if (!lord) held=gmPaidCrossing(self,opponent,previous,held,activeBreakAdvantage,cast)??held;
    held=swordFlow.keys(self,opponent,map,frame,previous,held,events) ?? held;
    if (!lord) held=gmRedPressure(self,opponent,map,frame,previous,held,events,swordFlow.buildingRed())??held;
    if (!lord) held=gmBlueReturn(self,opponent,map,previous,held)??held;
    held=blueDescent?.keys(self,opponent,map,frame,previous,held,events)??held;
    held=lakeDrop?.keys(self,opponent,map,frame,held)??held;
    held=blueReturn?.keys(self,opponent,map,frame,previous,events) ?? held;
    held=wallRecovery?.keys(self,opponent,map,frame,previous,events) ?? held;
    held=lateLaunch?.keys(self,opponent,map,frame,previous,events) ?? held;
    if (adjustIntent) held=adjustIntent(self,opponent,map,frame,previous,held,events,swordFlow.buildingRed());
    held=gmChain?.keys(self,opponent,map,frame,previous,held,events)??held;
    held=slideExit?.keys(self,opponent,map,frame,held)??held;
    held=bendFeint.keys(self,opponent,map,frame,held)??held;
    if (lord && lkHopFallingDrill(self,opponent,map,previous,held)) held=['UP'];
    held=risingGuardCatch?.keys(self,opponent,map,frame,previous,held)??held;
    if (lord) held=lkCutClimb(self,opponent,map,previous,held,SKILL_SLOT_KEYS[slotFor(self,'ironBody')])??held;
    held=blueDrop?.keys(self,opponent,map,frame,previous,held)??held;
    held=frozenCoreCross.keys(self,opponent,map,frame,previous,held)??held;
    if (lord) held=lkFrozenAirFinish(self,opponent,map,previous,held,cast)??held;
    held=armorLift?.keys(self,opponent,map,frame,previous,events)??held;
    held=bladeReset?.keys(self,opponent,map,frame,previous,held,events,cast)??held;
    held=drillHops?.keys(self,opponent,map,frame,previous,held)??held;
    held=gmShelf?.keys(self,opponent,map,frame,previous,held,events)??held;
    held=vitalityEntry?.keys(self,opponent,map,frame,previous,held,events)??held;
    if (lord) held=lkRedRoll(self,opponent,map,held,events,cast)??held;
    held=dashCross?.keys(self,opponent,map,frame,previous,held)??held;
    held=drillRetreat?.keys(self,opponent,map,frame,previous,held)??held;
    held=armorDuel.keys(self,opponent,map,frame,previous,held,cast,approach,events)??held;
    const pressed=held.filter(key=>!previous.includes(key));
    const released=previous.filter(key=>!held.includes(key));
    previous=held;
    if (lord) lkWasGrounded = self.grounded;
    return {held,pressed,released};
  }};
}
