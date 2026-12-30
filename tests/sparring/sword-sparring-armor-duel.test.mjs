import test from 'node:test';
import assert from 'node:assert/strict';
import {opening} from './rf-sparring-recovery-fixture.mjs';
import {protection} from '../../packages/combat-core/sparring-armor-standoff.mjs';
import {createArmorDuel} from '../../packages/combat-core/sword-sparring-armor-duel.mjs';

function neutral(p) {
  return p.grounded && /(_WAIT|_WALK|_DASH|_DASH_END|_JUMP_LANDING)$/.test(p.state);
}

// Measure the overlap itself. Empty inputs alone miss two opponents
// tapping opposite directions at a fixed distance on a curved floor.
async function contest(scene,seed,side=true) {
  const {map,match,advance,attack,defend,attacker:lk,defender:gm}=
    await opening(scene,seed,['LK','GM'],0,1,side);
  const contacts=[],spent=[],roster=[lk,gm];
  let events=[],start,now=0,peak=0,stop=0,gap,exit,finish;
  while (match.state.phase!=='fight') events=advance();
  for(let tick=0;tick<4000 && match.state.phase==='fight';tick++) {
    const times=roster.map(p=>protection(p));
    const both=roster.every(p=>p.superArmor) && times.every(n=>n>0);
    if (!both && start!=null) {
      finish=tick;
      break;
    }
    const x=attack.input(lk,gm,events,map),y=defend.input(gm,lk,events,map);
    const held=[...x.held,...y.held];
    const ready=both && roster.every(p=>!p.worldStop && !p.hitStop && !p.inputLock &&
      !p.invincible && p.skillId==null && !p.state.includes('DAMAGE'));
    if (both) {
      start??=tick;
      const waiting=ready && roster.every(neutral) &&
        held.every(k=>['UP','LEFT','DOWN','RIGHT'].includes(k));
      now=waiting?now+1:0;
      peak=Math.max(peak,now);
      gap=Math.hypot(lk.x-gm.x,lk.z-gm.z);
      if (times[1]<1.1 && times[1]<times[0] && gm.state==='RSI_DASH_JUMP' &&
          gm.vx*(gm.x-lk.x)>0) exit??={gap,mp:gm.mp};
      if (lk.worldStop>0 && lk.sourceStopQueues?.world?.at(-1)?.sourceId===gm.id) stop++;
    }
    events=advance({[lk.id]:x,[gm.id]:y});
    if (!both) continue;
    for (const e of events) {
      if (e.type==='hit' && e.amount>0 && !e.guarded && !e.countered && roster.some(p=>p.id===e.actorId))
        contacts.push({at:tick,actor:e.actorId,attack:e.origin?.state});
      if (e.type==='skillStarted') spent.push({id:e.skillId,actor:e.actorId,times,mp:gm.mp,tick});
    }
  }
  assert.ok(finish-start>200);
  assert.ok(peak<24,'the fighters spent too long pacing together');
  for(const actor of roster) {
    const own=contacts.filter(hit=>hit.actor===actor.id);
    assert.ok(own.length>=2 && own[0].at-start<115,'each fighter must close and strike');
  }
  assert.ok(contacts.some(h=>/COMBO_(XX|ZZ)$/.test(h.attack)),'continue a confirmed command');
  return {lk,gm,stop,spent,exit,gap,contacts};
}

test('LK and GM trade on the roof, then GM jumps out before the shorter armor expires',async()=>{
  const {gm,exit,gap,spent,contacts}=await contest('elder-wally-castle-roof-stage4',17307);
  assert.ok(contacts.some(h=>h.attack?.includes('JUMP_COMBO_Z')));
  assert.ok(exit && exit.mp<100 && gap>300 && gap>exit.gap+100);
  assert.ok(!spent.some(c=>c.actor===gm.id));
});

test('GM can cover the last part of armor with Sonic Blade while retaining a break',async()=>{
  const {gm,stop,spent,contacts}=await contest('peita-offerings-stage-pvp',691534);
  const casts=spent.filter(c=>c.actor===gm.id);
  assert.deepEqual(casts.map(c=>c.id),[28011]);
  const [{times,mp,tick}]=casts;
  assert.ok(times[1]<times[0] && times[1]<1.05 && times[1]>0);
  assert.ok(mp>=gm.manaBreak.minimumCharge);
  assert.ok(stop>=15 && contacts.some(h=>h.actor===gm.id && h.at>tick));
});

test('both swords keep attacking at point blank on adjoining depth lanes',async()=>{
  const {contacts}=await contest('besma-besma-lake-pvpmap',370111,false);
  assert.ok(contacts.some(h=>h.attack==='ESI_COMBO_ZZZ'));
  assert.ok(contacts.some(h=>h.attack==='RSI_COMBO_XX'));
});

test('LK intercepts an armored escape on the way up to the next ledge',async()=>{
  const {sim,map,match,advance,attack,defend,policy,attacker:lk,defender:gm}=
    await opening('elder-druid-forest-stage-pvp',751319,['LK','GM'],0,1,true);
  let events=[];
  while (match.state.phase!=='fight') events=advance();
  // Keep the low-health runner free to take the higher route. Follow
  // the actual duel until both swords are facing away from each other.
  const chase=()=>lk.superArmor && gm.superArmor && protection(lk)>protection(gm) &&
    protection(gm)>2.5 && gm.hp<.14*gm.hpMax && gm.state==='ESSI_SWORD_WAIT' &&
    lk.state==='RSI_DASH' && lk.vx<0 && gm.facing>0 && lk.x<gm.x && lk.lineId===gm.lineId;
  for (let t=0;t<4900 && match.state.phase==='fight' && !chase();t++) {
    events=advance({[lk.id]:attack.input(lk,gm,events,map),[gm.id]:defend.input(gm,lk,events,map)});
  }
  assert.ok(chase());
  const initial=sim.snapshot(),round=match.snapshot(),before=events;
  for (const shift of [0,-24,24]) {
    if (shift) {
      sim.restore(initial);
      match.restore(round);
      events=before;
    }
    const a=sim.actor(lk.id),b=sim.actor(gm.id);
    const hunter=shift?policy(a):attack,runner=shift?policy(b):defend;
    const floor=map.lines.find(l=>l.lineId===a.lineId);
    const u=(a.x+shift-floor.start[0])/(floor.end[0]-floor.start[0]);
    assert.ok(u>=0 && u<=1);
    if (shift) [a.x,a.y,a.z]=floor.start.map((v,i)=>v+u*(floor.end[i]-v));
    const start=a.y,mp=a.mp,hp=a.hp;
    let paired=false,first,second;
    for (let t=0;t<125 && !second;t++) {
      const both=a.superArmor && b.superArmor;
      if (!first && a.state==='RSI_DASH_JUMP' && b.state==='RSI_DASH_JUMP' &&
          a.vx>b.vx && b.vx>0 && b.x-a.x>250) paired=true;
      // A small change in separation can move the intercept from the
      // climb to the runner's first landing on the higher floor.
      const above=!a.grounded && a.y-start>200 && b.y-start>200;
      const airborne=!b.grounded;
      events=advance({[a.id]:hunter.input(a,b,events,map),[b.id]:runner.input(b,a,events,map)});
      for (const e of events) {
        assert.notEqual(e.type,'skillStarted');
        if (e.type!=='hit' || e.amount<=0 || e.guarded || e.countered) continue;
        assert.ok(both && e.actorId===a.id && e.targetId===b.id);
        if (first) second=t;
        else {
          assert.ok(paired && above && (shift!==0 || airborne),JSON.stringify({shift,t,above,airborne,paired}));
          assert.equal(e.origin?.state,'RSI_DASH_JUMP_COMBO_Z');
          first=t;
        }
      }
      if (shift && first) break;
    }
    const msg=JSON.stringify({shift,first,second,paired});
    assert.ok(first<75 && a.mp>=mp && a.hp===hp,msg);
    if (!shift) assert.ok(second<125,msg);
  }
});

test('temporary command armor does not initiate a duel or spend reserved MP',()=>{
  const map={lines:[{lineId:1,start:[-1000,0,0],end:[1000,0,0],nativeFields:{LINE_TYPE:0}}]};
  const armor=seconds=>[{behaviors:[{kind:'superArmor'}],finalizers:[{kind:'time',remaining:seconds}]}];
  for(const dir of [-1,1]) {
    const me={id:'1',professionId:'LK',hp:600,hpMax:800,mp:120,x:0,y:0,z:0,lineId:1,
      state:'RSI_WAIT',grounded:true,facing:dir,superArmor:true,buffs:armor(.6),vx:0,vy:0,
      manaBreak:{minimumCharge:100}};
    const other={...me,id:'2',professionId:'GM',x:dir*160,facing:-dir,buffs:armor(1.5)};
    const side=dir>0?'RIGHT':'LEFT';
    let tried=0;
    const decide=(actor={},foe={},held=[])=>createArmorDuel().keys({...me,...actor},{...other,...foe},
      map,10,[],held,(self,skill,reserve,max)=>{
        tried++;
        assert.equal(skill,'sonic');
        assert.equal(reserve,100);
        return self.mp>=reserve+max?['Q']:null;
      },()=>[side],[]);
    for(const status of [{superArmor:false},{buffs:[]},{invincible:true},{hp:0},{hitStop:1},
      {worldStop:1},{manaBreak:{pendingDown:true}}]) assert.equal(decide({},status),null);
    assert.equal(decide({buffs:[]}),null);
    assert.equal(decide({}, {},['Z']),null);
    assert.equal(tried,0);
    assert.deepEqual(decide(),[dir>0?'LEFT':'RIGHT']);
    assert.deepEqual(decide({mp:230}),['Q']);
    assert.deepEqual(decide({buffs:armor(3)}, {x:dir*670}),[side]);
    const dash={state:'RSI_DASH',buffs:armor(4)};
    const runner={state:'RSI_DASH_JUMP',grounded:false,lineId:null,lastTouchLineId:1,
      x:dir*450,y:175,vx:dir*1200,vy:1500,buffs:armor(3)};
    assert.deepEqual(decide(dash,runner),[side,'UP']);
    assert.deepEqual(decide(dash,{...runner,lastTouchLineId:2}),[side]);
    assert.deepEqual(decide({...dash,buffs:armor(.8)},runner),[dir>0?'LEFT':'RIGHT']);
    assert.equal(tried,2);
  }
});
