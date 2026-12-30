import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createCommandContacts} from './confirmed-inputs.mjs';
import {createRfLowChase,createRfShelfClimb} from '../../packages/combat-core/rf-sparring-reentry.mjs';

test('RF reaches the low falling LK on a refill and a higher runner on a fresh stop',async()=>{
  const {sim,map,attack,defend,match,advance,attacker:rf,defender:lk}=
    await opening('sander-garpai-rock-pvp',20111,['RF','LK'],0,1);
  const records=[],read=createCommandContacts();
  let events=[],prior=[],previous=[],active,previousStop;
  while (match.state.phase!=='fight') events=advance();
  for (let i=0;i<6700 && match.state.phase==='fight';i++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    const frozen=lk.worldStop>0 && lk.sourceStopQueues?.world?.at(-1)?.sourceId===rf.id;
    const ready=rf.state==='RSI_WAIT' && frozen && !rf.skillId;
    if (ready && !active && createRfLowChase().keys(rf,lk,map,i,previous,true)) {
      assert.ok(x.pressed.includes(rf.facing>0?'RIGHT':'LEFT'));
      const check=(foe,stage=map)=>createRfLowChase().keys(rf,foe,stage,i,previous,true);
      for(const patch of [{superArmor:true},{invincible:true},{worldStop:.1},{sourceStopQueues:{}},
        {z:rf.z+100},{x:rf.x+rf.facing*650},{facing:rf.facing}])
        assert.equal(check({...lk,...patch}),null);
      assert.equal(check(lk,{lines:[]}),null);
      active={higher:lk.grounded,start:sim.snapshot(),prior,previous,hits:[],inputs:[]};
      records.push(active);
    }
    if(active) active.inputs.push(x);
    // Replay the late defensive press during the first freeze. The
    // current LK breaks on ZZXX and never sets up the second approach.
    // The live early hold has its own air-refill regression.
    const wait=active && !active.higher && !active.hits.length && frozen &&
      rf.state==='RSI_DASH_JUMP_COMBO_Z' && lk.state==='RSI_JUMP_DOWN';
    const defense=packet(wait?y.held.filter(k=>k!=='Z'):y.held,prior);
    prior=defense.held;
    previous=x.held;
    events=advance({[rf.id]:x,[lk.id]:defense});
    for(const e of events) {
      if(e.actorId===rf.id && ['reawakenCoreRefill','awakeningStarted'].includes(e.type))
        previousStop=e.type;
      const contact=read(e);
      if(!active)continue;
      if (e.type==='skillStarted') assert.fail('A skill interrupted the free pickup');
      if(!contact || e.actorId!==rf.id || e.targetId!==lk.id)continue;
      if(!active.hits.length) {
        assert.ok(frozen);
        assert.equal(previousStop,active.higher?'awakeningStarted':'reawakenCoreRefill');
      }
      active.hits.push(contact);
      if(active.hits.length===3) active=null;
    }
    if(records.length===2 && !active)break;
  }
  assert.deepEqual(records.map(r=>r.higher),[false,true]);
  const firstThree=['RSI_DASH_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ'];
  for(const r of records) {
    assert.deepEqual(r.hits,firstThree);
    for(const offset of [0,-12,12,null]) for(const phase of [0,1]) for(const slot of [0,2]) {
      sim.restore(r.start);
      const self=sim.actor(rf.id),foe=sim.actor(lk.id),scan=createCommandContacts();
      const key=sim.skillAvailability(foe.id,slot).key;
      foe.mp=foe.mpMax;
      foe.x+=self.facing*(offset??0);
      const hits=[],ai=createRfLowChase();
      let before=r.prior,last=r.previous,escape;
      for(let i=0;i<130 && hits.length<3 && !escape;i++) {
        const frozen=foe.worldStop>0 && foe.sourceStopQueues?.world?.at(-1)?.sourceId===self.id;
        const intent=ai.keys(self,foe,map,i,last,frozen);
        const held=offset==null && hits.length?[]:intent??r.inputs[i]?.held??[];
        const press=i%2===phase?[key]:[];
        sim.step(1/60,{[self.id]:packet(held,last),[foe.id]:packet(press,before)},{snapshot:false});
        last=held;
        before=press;
        for(const e of sim.drainEvents()) {
          if(e.type==='skillStarted' && e.actorId===foe.id) escape=e.skillId;
          const action=scan(e);
          if(action && e.actorId===self.id && e.targetId===foe.id) {
            if (!hits.length) assert.ok(frozen);
            hits.push(action);
          }
        }
      }
      assert.equal(!!escape,offset==null,[r.higher,offset,phase,slot,hits,escape].join('/'));
      assert.deepEqual(hits,offset==null?firstThree.slice(0,1):firstThree);
    }
  }
});

test('RF converts a paid break into a high jump, a second jump Z and a landing string',async()=>{
  const {sim,map,match,advance,attacker:rf,defender:lk,attack,defend,policy}=
    await opening('elder-wally-castle-center-stage4',22214,['RF','LK'],0,1,true);
  const read=createCommandContacts();
  let events=[],prev=[],paid=false,climbing=false,turned=false,middle=false,first,start,ready;
  const hits=[];
  while (match.state.phase!=='fight') events=advance();
  for(let i=0;i<3700 && hits.length<3 && match.state.phase==='fight';i++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    if (start)start.inputs.push(x);
    if (paid && !ready && rf.grounded && rf.state==='RSI_WAIT' && lk.state==='RSI_DAMAGE_STANDUP_FRONT' &&
        lk.y-rf.y>=700 && x.held.includes('RIGHT')) {
      const take=(w,foe=lk,held=[],stage=map)=>createRfShelfClimb().keys(rf,foe,stage,i,prev,w,held);
      const advantage={protected:true,paid:105};
      assert.deepEqual(take(advantage),['RIGHT']);
      for(const w of [{...advantage,paid:0},{...advantage,protected:false},{...advantage,groundFire:true}])
        assert.equal(take(w),null);
      for(const patch of [{superArmor:true},{cooldowns:{}},{skillId:21218},{invincible:false},
        {state:'RSI_STANDUP_ROLLING_FRONT_BACK'},{y:rf.y+240},{x:rf.x+440}])
        assert.equal(take(advantage,{...lk,...patch}),null);
      assert.equal(take(advantage,lk,[],{lines:[]}),null);
      assert.equal(take(advantage,lk,['AWAKEN']),null);
      ready=true;
    }
    if(ready && x.pressed.includes('UP') && rf.state==='RSI_DASH') climbing=true;
    if(climbing && rf.state==='RSI_DASH_JUMP' && rf.vy>0 && x.pressed.includes('LEFT')) turned=true;
    if(turned && rf.grounded && rf.y===480) middle=true;
    prev=x.held;
    events=advance({[rf.id]:x,[lk.id]:y});
    for(const e of events) {
      if(e.type==='manaBreakConsumed' && e.actorId===lk.id) paid=true;
      if(!ready)continue;
      assert.ok(!['skillStarted','awakeningStarted','reawakenCoreRefill'].includes(e.type));
      if(e.type==='hit' && e.actorId===lk.id && e.amount>0)assert.fail('LK reached RF first');
      const action=read(e);
      if (!action || e.actorId!==rf.id || e.targetId!==lk.id) continue;
      if(!hits.length) {
        first=rf.y;
        start={state:sim.snapshot(),events,round:match.snapshot(),last:y.held,inputs:[]};
      }
      hits.push(action);
    }
  }
  assert.ok(ready && climbing && turned && middle && first>480);
  assert.deepEqual(hits,['RSI_JUMP_COMBO_Z','RSI_COMBO_Z','RSI_COMBO_ZZ']);
  // Keep both original controllers running. On the next break LK
  // has Iron Body available. Climbing the first shelf would feed him
  // a jump Z and merely dashing along the floor loses to Mortal Blow.
  let nextBreak=false,armor=false,crossed=false,raised=false,turnedBack=false,top=false;
  let cancels=0,previousDown=false,free=false,watch=0;
  for(let i=0;i<975 && match.state.phase==='fight';i++) {
    const x=attack.input(rf,lk,events,map),y=defend.input(lk,rf,events,map);
    if(nextBreak) {
      if(lk.superArmor)armor=true;
      if(armor && !lk.superArmor) {free=true;break;}
      if (armor && !crossed && previousDown && rf.downForce && x.pressed.includes('UP'))cancels++;
      previousDown=x.held.includes('DOWN');
      if(armor && rf.x>lk.x && lk.y-rf.y>300)crossed=true;
      if(crossed && rf.grounded && rf.y===480 && rf.x>lk.x)raised=true;
      if(raised && x.pressed.includes('UP') && x.held.includes('LEFT'))turnedBack=true;
      if(turnedBack && rf.grounded && rf.y===720 && rf.x<lk.x)top=true;
      if(armor)watch++;
    }
    events=advance({[rf.id]:x,[lk.id]:y});
    for(const e of events) {
      if(e.type==='manaBreakConsumed' && e.actorId===lk.id)nextBreak=true;
      if(armor && e.type==='hit' && e.actorId===lk.id && e.amount>0)
        assert.fail('The armored knight caught the escape');
    }
  }
  assert.ok(nextBreak && armor && crossed && cancels>=2 && raised && turnedBack && top &&
    free && watch>160,JSON.stringify({nextBreak,armor,crossed,cancels,raised,turnedBack,top,free,watch}));
  for(const phase of [0,1]) for(const slot of [0,2]) for(const mode of ['live','resume','stop']) {
    const stop=mode==='stop';
    sim.restore(start.state);
    match.restore(start.round);
    const self=sim.actor(rf.id),foe=sim.actor(lk.id);
    const key=sim.skillAvailability(foe.id,slot).key,scan=createCommandContacts(),confirm=[];
    foe.mp=foe.mpMax;
    const fresh=policy(self);
    let before=start.last,ev=start.events,escape;
    for(let i=0;i<110 && !escape && confirm.length<2;i++) {
      const x=stop?packet([],[]):mode==='resume'?fresh.input(self,foe,ev,map):start.inputs[i]??packet([],[]);
      const held=i%2===phase?[key]:[];
      ev=advance({[self.id]:x,[foe.id]:packet(held,before)});
      before=held;
      for (const event of ev) {
        if(event.type==='skillStarted' && event.actorId===foe.id) escape=event.skillId;
        const action=scan(event);
        if (action && event.actorId===self.id && event.targetId===foe.id)confirm.push(action);
      }
    }
    assert.equal(!!escape,stop,[mode,slot,phase,escape,confirm].join('/'));
    if(!stop)assert.deepEqual(confirm,['RSI_COMBO_Z','RSI_COMBO_ZZ']);
  }
});
