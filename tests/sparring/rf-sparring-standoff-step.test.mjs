import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture,packet} from './openers-fixture.mjs';
import {createRfStandoffStep} from '../../packages/combat-core/rf-sparring-standoff-step.mjs';

function place(map,p,lineId,x) {
  const {start,end}=map.lines.find(l=>l.lineId===lineId);
  const u=(x-start[0])/(end[0]-start[0]);
  assert.ok(u>=0 && u<=1);
  const [,y,z]=start.map((v,i)=>v+u*(end[i]-v));
  Object.assign(p,{lineId,lastTouchLineId:lineId,grounded:true,x,y,z});
}

for (const [scene,floor,x,other,at,from,action] of [
  ['besma-air-ship-pvpmap',17,2095,12,1915,-1,'retreat'],
  ['besma-besma-lake-pvpmap',55,3539,28,3768,1,'cross'],
  ['velder-bridge-hope-stage-pvp',13,667,15,1780,-1,'feint']
]) test('RF uses a free '+action+' when armor stalls the approach on '+scene,async()=>{
  const create=await fixture(scene,floor);
  for (const offset of [-8,0,8]) {
    const {me,target,sim,map}=create('RF',100,200,1,0,'LK');
    place(map,me,floor,x+offset);
    place(map,target,other,at);
    me.facing=from;
    const route=createRfStandoffStep(),threat={...target,superArmor:true};
    let previous=[],peak=0,start=me.x;
    const moves=[];
    for (let tick=1;tick<=26;tick++) {
      const held=route.keys(me,threat,map,tick,previous,[])??[];
      if (held.length) moves.push(held.join('+'));
      sim.step(1/60,{ai:packet(held,previous),foe:packet([])},{snapshot:false});
      sim.drainEvents();
      previous=held;
      peak=Math.max(peak,me.y-map.lines.find(l=>l.lineId===floor).start[1]);
    }
    const msg=JSON.stringify({moves,peak,delta:me.x-start});
    assert.ok(moves.includes('DOWN') && peak>20 && peak<245,msg);
    if (action==='feint') assert.ok(moves[0]==='UP' && Math.abs(me.x-start)<5,msg);
    else assert.ok(moves.includes('RIGHT+UP') && me.x-start>25,msg);

    const actor={...me,state:'RSI_WAIT',grounded:true,lineId:floor,x:start,vx:0};
    if (action==='feint') {
      // A descending sword below the ledge is already moving away.
      // Above RF it still threatens a cut and merits a later dodge.
      const movesAt=height=>{
        const falling={...threat,grounded:false,state:'RSI_JUMP_DOWN',y:actor.y+height,vy:-600};
        route.reset();
        for (let t=0;t<24;t++) if (route.keys(actor,falling,map,t,[],[])?.length) return t;
        return Infinity;
      };
      const below=movesAt(-300),above=movesAt(300);
      assert.ok(below<above && above<20);
    }
    for (const [self,foe,keys] of [
      [actor,threat,['AWAKEN']],[actor,threat,['Z']],[actor,{...threat,worldStop:.3},[]],
      [actor,{...threat,state:'RSI_DAMAGE_BIG_FRONT'},[]],[{...actor,inputLock:.2},threat,[]],
      [actor,{...threat,skillId:21204},[]],[actor,{...threat,superArmor:false},[]]
    ]) {
      route.reset();
      for (let t=0;t<24;t++) assert.equal(route.keys(self,foe,map,t,[],keys),null);
    }
  }
});

test('RF walks off the exposed edge of a broad portal without delaying the transfer',async()=>{
  const create=await fixture('peita-spiral-corridor-pvp',35);
  for (const x of [-2974,-2963,-2951]) {
    const {me,target,sim,map}=create('RF',100,200,1,0,'GM');
    place(map,me,35,x);
    place(map,target,31,-2906);
    const start=sim.snapshot();
    const destination=map.lines.find(l=>l.lineId===35).nativeFields.TELEPORT_LINE;
    let normal;
    for (const enabled of [false,true]) {
      sim.restore(start);
      const self=sim.actor('ai'),foe=sim.actor('foe'),step=createRfStandoffStep();
      let prev=[],travel=0,transfer;
      for (let frame=0;frame<60;frame++) {
        const held=enabled?step.keys(self,foe,map,frame,prev,[])??[]:[];
        assert.ok(held.every(k=>k==='LEFT'));
        sim.step(1/60,{ai:packet(held,prev),foe:packet([])},{snapshot:false});
        prev=held;
        const event=sim.drainEvents().find(e=>e.type==='mapTeleported' && e.actorId===self.id);
        if (event) {
          assert.equal(event.toLineId,destination);
          transfer=frame;
          break;
        }
        assert.equal(self.lineId,35);
        travel=Math.max(travel,x-self.x);
      }
      assert.ok(transfer>0);
      if (!enabled) normal=transfer;
      else {
        assert.equal(transfer,normal);
        assert.ok(travel>35,JSON.stringify({x,transfer,travel}));
      }
    }
  }
});

test('RF takes the free space under an armored shelf during wakeup protection',async()=>{
  const create=await fixture('elder-wally-castle-center-stage4',0);
  for (const side of [-1,1]) for (const room of [38,45,57]) {
    const {me,target,sim,map}=create('RF',200,900,1,57,'GM');
    const wall=map.bounds[side>0?'max':'min'][0];
    const top=map.lines.find(l=>l.start[1]===480 && Math.abs(l[side>0?'end':'start'][0]-wall)<3);
    const start=wall-side*room;
    place(map,me,0,start);
    me.facing=-side;
    place(map,target,top.lineId,start-210*side);
    target.facing=side;
    me.forceInvincible=.3;
    me.invincible=true;
    sim.grantBuff(target,target,18,4);
    const route=createRfStandoffStep();
    let previous=[],pulses=0;
    for (let tick=0;tick<22;tick++) {
      const keys=route.keys(me,target,map,tick,previous,[])??[];
      if (keys.length) {
        assert.deepEqual(keys,[side>0?'RIGHT':'LEFT']);
        pulses++;
      }
      sim.step(1/60,{ai:packet(keys,previous),foe:packet([])},{snapshot:false});
      sim.drainEvents();
      previous=keys;
      assert.equal(me.lineId,0);
    }
    assert.ok(pulses>=5 && pulses<=7 && (me.x-start)*side>25,
      JSON.stringify({side,room,pulses,travel:me.x-start}));
    const idle={...me,x:start,vx:0,state:'RSI_WAIT',forceInvincible:.3,invincible:true};
    const armored={...target,superArmor:true,state:'ESSI_SWORD_WAIT'};
    for (const [self,foe,held] of [
      [idle,armored,['AWAKEN']],[idle,armored,['Z']],[idle,armored,['UP']],
      [idle,{...armored,worldStop:.25},[]],[idle,{...armored,superArmor:false},[]],
      [idle,{...armored,grounded:false},[]],[idle,{...armored,y:idle.y-720},[]],
      [{...idle,forceInvincible:0,invincible:false},armored,[]],
      [{...idle,x:idle.x-side*100},armored,[]]
    ]) {
      route.reset();
      for (let tick=0;tick<28;tick++) assert.equal(route.keys(self,foe,map,tick,[],held),null);
    }
  }
});
