import assert from 'node:assert/strict';
import test from 'node:test';
import {createSlopeContest} from '../../packages/combat-core/sparring-slope-contest.mjs';
import {opening} from './rf-sparring-recovery-fixture.mjs';
import {fixture,packet} from './openers-fixture.mjs';

test('GM challenges a knight across linked ground without stacking a second armor skill',async()=>{
  const m=await opening('elder-druid-forest-stage-pvp',63892,['LK','GM'],1,1,true);
  const {sim,map,advance,match}=m;
  let {attacker:gm,defender:lk}=m;
  let events=[],dives=0,trades=0,max=0,idle=0,returns=0,linked=false;
  while (match.state.phase!=='fight') events=advance();
  const initial=sim.snapshot(),round=match.snapshot();
  // The two live controllers now trade at their first armor overlap.
  // Verify that GM connects across the seam and continues with commands.
  const hits=[];
  for (let i=0;i<1300 && hits.length<2;i++) {
    const x=m.attack.input(gm,lk,events,map),y=m.defend.input(lk,gm,events,map);
    const both=gm.superArmor && lk.superArmor;
    const seam=gm.lineId!==lk.lineId && gm.grounded && lk.grounded;
    events=advance({[gm.id]:x,[lk.id]:y});
    if (!both) continue;
    for (const e of events) if (e.actorId===gm.id) {
      assert.notEqual(e.type,'skillStarted');
      if (e.type==='hit' && e.amount>0 && e.targetId===lk.id && !e.guarded && !e.countered) {
        if (!hits.length) assert.ok(seam);
        hits.push(e.origin?.state);
      }
    }
  }
  assert.deepEqual(hits,['RSI_COMBO_Z','ESI_COMBO_ZZ']);

  // That earlier trade changes the next chase. Exercise the slope
  // controller separately on the same connected lines with funded GM
  // armor expiring before LK's. Both actors still use map collision.
  sim.restore(initial);
  match.restore(round);
  gm=sim.actor(gm.id);
  lk=sim.actor(lk.id);
  function place(p,id,x,facing,mp,hp,seconds) {
    const {start,end}=map.lines.find(line=>line.lineId===id);
    const u=(x-start[0])/(end[0]-start[0]);
    assert.ok(u>=0 && u<=1);
    const [,y,z]=start.map((v,i)=>v+(end[i]-v)*u);
    Object.assign(p,{lineId:id,lastTouchLineId:id,x,y,z,facing,mp,hp,grounded:true});
    sim.enter(p,'ESSI_SWORD_WAIT','armor exchange');
    const armor=sim.grantBuff(p,p,18,5);
    armor.finalizers.find(f=>f.kind==='time').remaining=seconds;
  }
  place(gm,16,8488,1,206,148000,2.5);
  place(lk,17,8636,-1,70,172000,3.5);
  sim.drainEvents();
  const slope=createSlopeContest();
  const cast=id=>{
    const skill=sim.skillAvailability(gm.id,4);
    return skill.skillId===id && skill.available?[skill.key]:null;
  };
  let last=[],prior=[];
  for (let t=0;t<180;t++) {
    const keys=slope.keys(gm,lk,map,t,last,[],idle+1,cast)??[];
    const rush=t===7||t===9?['LEFT']:t===10?['LEFT','Z']:t===40?['Z']:[];
    const x=packet(keys,last),y=packet(rush,prior);
    last=keys;
    prior=rush;
    const overlap=gm.superArmor && lk.superArmor;
    if (overlap) {
      idle=!x.held.length && gm.state.endsWith('_WAIT') && !gm.inputLock && !gm.hitStop ? idle+1 : 0;
      max=Math.max(idle,max);
      if (!linked && x.held.includes('RIGHT') && gm.state==='ESSI_SWORD_WAIT' &&
          gm.lineId!==lk.lineId && gm.x<lk.x && gm.y<lk.y && !gm.invincible && !lk.invincible) {
        const tryRun=(me,foe,stage=map)=>createSlopeContest().keys(me,foe,stage,t,[],[],5);
        assert.deepEqual(tryRun(gm,lk),['RIGHT']);
        assert.equal(tryRun({...gm,superArmor:false},lk),null);
        assert.equal(tryRun(gm,{...lk,invincible:true}),null);
        assert.equal(tryRun(gm,lk,{...map,lines:map.lines.filter(l=>l.lineId!==lk.lineId)}),null);
        assert.deepEqual(tryRun({...gm,hp:gm.hpMax*.2},lk),['LEFT']);
        linked=true;
      }
    }
    events=advance({[gm.id]:x,[lk.id]:y});
    for (const e of events) {
      if (!overlap || e.actorId!==gm.id) continue;
      if (e.type==='skillStarted') {
        assert.equal(e.skillId,28036);
        assert.ok(gm.mp>=gm.manaBreak.minimumCharge);
        dives++;
      }
      if (e.type==='hit' && e.targetId===lk.id && e.amount>0 && !e.guarded && !e.countered) {
        if (e.origin?.state==='RSI_DASH_COMBO_Z') trades++;
        if (e.origin?.state==='RSI_COMBO_Z') returns++;
      }
    }
  }
  assert.ok(linked && max<15,'longest wait across the rush and jab was '+max);
  assert.equal(dives,1);
  assert.ok(trades>=1 && returns>=1,'continue the armored rush with a jab at close range');
});

for (const dir of [-1,1]) {
  test('the reverse jump reaches an outside ledge on a depth curve, side '+dir,async()=>{
    const low=dir<0?6:14,high=dir<0?17:30;
    const arena=await fixture('peita-spiral-corridor-pvp',low);
    for (const job of ['GM','LK']) {
      const {map,sim,me,target}=arena(job,240,0,1,200,job==='GM'?'LK':'GM');
      const rim=map.lines.find(l=>l.lineId===low)[dir<0?'start':'end'];
      const base=map.lines.find(l=>l.lineId===low);
      const inset=dir<0?base.end:base.start;
      Object.assign(me,{x:rim[0]*.9+inset[0]*.1,y:rim[1],z:rim[2]*.9+inset[2]*.1,facing:dir});
      Object.assign(target,{x:dir<0?-2900:-1000,y:1117,z:2842,lineId:10,lastTouchLineId:10});
      for (let i=0;i<24;i++) sim.step(1/60,{},{snapshot:false});
      assert.ok(me.grounded && me.lineId===low);
      const foe={...target,invincible:true,grounded:true,state:'RSI_DAMAGE_DOWN_FRONT'};
      const route=createSlopeContest();
      assert.equal(route.keys(me,foe,{...map,lines:map.lines.filter(l=>l.lineId!==high)},1,[],[],0),null);
      assert.equal(route.keys(me,{...foe,invincible:false},map,2,[],[],0),null);
      const side=dir>0?'RIGHT':'LEFT',other=dir>0?'LEFT':'RIGHT';
      let previous=[],jumped=false;
      const moves=[];
      for (let i=0;i<65;i++) {
        const held=route.keys(me,foe,map,i+3,previous,[],0)??[];
        moves.push(held);
        sim.step(1/60,{ai:packet(held,previous),foe:packet([])},{snapshot:false});
        sim.drainEvents();
        previous=held;
        if (!me.grounded) jumped=true;
        if (jumped && me.grounded) break;
      }
      assert.deepEqual(moves.slice(0,5),[[side],[],[side],[side,'UP'],[other]]);
      assert.ok(jumped && me.grounded);
      assert.equal(me.lineId,high);
      assert.ok(me.y-rim[1]>225);
    }
  });
}
