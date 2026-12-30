import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {createBendFeint} from '../../packages/combat-core/sword-sparring-bend-feint.mjs';

function place(sim,map,actor,id,x,facing) {
  const {start,end}=map.lines.find(line=>line.lineId===id);
  const u=(x-start[0])/(end[0]-start[0]);
  assert.ok(u>=0 && u<=1);
  const [,y,z]=start.map((v,i)=>v+u*(end[i]-v));
  Object.assign(actor,{x,y,z,lineId:id,lastTouchLineId:id,grounded:true,facing});
  sim.enter(actor,'RSI_WAIT','armor standoff');
}

for (const profession of ['GM','LK']) {
  test(profession+' spaces on curves against armor and contests with protection',async()=>{
    const {sim,map,advance,match,attacker,defender,policy}=
      await opening('besma-besma-lake-pvpmap',87877,[profession,'LK'],0,1,true);
    while (match.state.phase!=='fight') advance();
    const initial=sim.snapshot();
    for (const [id,x,other,x2] of [[55,3764,41,3489],[43,4011,55,3650],
        [40,2971,43,3823],[38,2438,40,2947]]) {
      // On the crest and the outside drop, fresh armor now calls for a
      // trade. Check the same retreat against a protected opponent alone.
      const armorStates=id===40?[false]:id===43?[true]:[false,true];
      for (const protectedSelf of armorStates) for (const offset of [-12,0,12]) {
        const contest=protectedSelf && id!==43;
        sim.restore(initial);
        const p=sim.actor(attacker.id),q=sim.actor(defender.id),ai=policy(p);
        place(sim,map,p,id,x+offset,Math.sign(x2-x));
        place(sim,map,q,other,x2,Math.sign(x-x2));
        sim.grantBuff(q,q,18,5);
        if (protectedSelf) sim.grantBuff(p,p,18,5);
        let events=sim.drainEvents(),idle=0,peak=0,travel=0,closest=Infinity;
        const start={x:p.x,y:p.y,z:p.z};
        let contact;
        for (let i=0;i<(contest?60:30) && !contact;i++) {
          const input=ai.input(p,q,events,map);
          if (!input.held.length && p.state.includes('WAIT')) peak=Math.max(peak,++idle);
          else idle=0;
          sim.step(1/60,{[p.id]:input,[q.id]:packet([],[])},{snapshot:false});
          events=sim.drainEvents();
          if (contest) for (const e of events) {
            assert.notEqual(e.type,'skillStarted');
            if (e.type==='hit' && e.actorId===p.id && e.targetId===q.id && e.amount>0 &&
                !e.guarded && !e.countered) contact=e.origin?.state;
          }
          travel=Math.max(travel,Math.hypot(p.x-start.x,p.y-start.y,p.z-start.z));
          closest=Math.min(closest,Math.hypot(p.x-q.x,p.z-q.z));
        }
        const msg=JSON.stringify({profession,id,protectedSelf,offset,peak,travel,closest});
        if (contest) {
          assert.ok(p.superArmor && q.superArmor && peak<22 && travel>50,msg);
          assert.ok(['RSI_COMBO_X','RSI_DASH_COMBO_X'].includes(contact),msg);
          continue;
        }
        assert.ok(peak<22 && travel>50 && closest>245,msg);
        assert.ok(p.y>start.y-40,msg);
      }
    }

    // With the shorter armor, a drop here gives the lower knight a
    // pickup at expiry. Check the high landing and a live pursuit.
    for (const [remaining,mp,chase] of [[.8,0,false],[1.2,260,false],[.8,260,true]]) {
      for (const offset of [-12,0,12]) {
        sim.restore(initial);
        const p=sim.actor(attacker.id),q=sim.actor(defender.id),ai=policy(p),rival=policy(q);
        place(sim,map,p,55,3764+offset,-1);
        place(sim,map,q,41,3489,1);
        p.mp=p.manaBreak.minimumCharge;
        q.mp=mp;
        sim.grantBuff(q,q,18,5);
        sim.grantBuff(p,p,18,5).finalizers.find(f=>f.kind==='time').remaining=remaining;
        const start=p.y,hp=p.hp;
        let events=sim.drainEvents(),rise=0,closest=Infinity,exit,landing;
        for (let i=0;i<90 && (!exit || !landing);i++) {
          const input=ai.input(p,q,events,map);
          const reply=chase?rival.input(q,p,events,map):packet([],[]);
          sim.step(1/60,{[p.id]:input,[q.id]:reply},{snapshot:false});
          events=sim.drainEvents();
          const gap=Math.hypot(p.x-q.x,p.z-q.z);
          closest=Math.min(closest,gap);
          rise=Math.max(rise,p.y-start);
          if (!p.superArmor && q.superArmor) exit??=gap;
          if (rise>150 && p.grounded) landing??=p.lineId;
          assert.ok(p.mp>=p.manaBreak.minimumCharge && p.hp===hp);
        }
        const msg=JSON.stringify({profession,remaining,mp,chase,offset,rise,closest,exit,landing});
        assert.ok(exit>350 && closest>(chase?235:350),msg);
        assert.equal(landing,55,msg);
      }
    }

    sim.restore(initial);
    const p=sim.actor(attacker.id),q=sim.actor(defender.id);
    place(sim,map,p,44,2053,1);
    place(sim,map,q,39,2707,-1);
    const rival={...q,superArmor:true};
    for (const interrupt of [false,true]) {
      const feint=createBendFeint();
      let takeoff;
      for (let frame=0;frame<24;frame++) {
        const input=feint.keys(p,rival,map,frame,[]);
        if (!input) continue;
        assert.deepEqual(input,['UP']);
        takeoff=frame;
        break;
      }
      assert.ok(takeoff>5);
      const rise={...p,grounded:false,state:'RSI_JUMP_UP'};
      assert.deepEqual(feint.keys(rise,rival,map,takeoff+1,interrupt?['Z']:[]),
        interrupt?null:['DOWN']);
      assert.equal(feint.keys({...rise,worldStop:.25},rival,map,takeoff+2,[]),null);
    }

    place(sim,map,p,40,2971,1);
    place(sim,map,q,43,3823,-1);
    const armored={...q,superArmor:true};
    for (const [actor,target,held] of [[p,armored,['AWAKEN']],[p,armored,['Z']],
        [p,{...armored,worldStop:.4},[]],[p,{...armored,state:'RSI_DAMAGE_SMALL_FRONT'},[]],
        [{...p,state:'RSI_COMBO_Z'},armored,[]],[p,{...armored,skillId:1},[]]]) {
      const route=createBendFeint();
      for (let frame=0;frame<40;frame++) assert.equal(route.keys(actor,target,map,frame,held),null);
    }
  });
}
