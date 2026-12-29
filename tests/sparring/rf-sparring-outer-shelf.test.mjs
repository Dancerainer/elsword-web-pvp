import assert from 'node:assert/strict';
import test from 'node:test';
import {fixture,packet} from './openers-fixture.mjs';
import {createRfChargeExit} from '../../packages/combat-core/rf-sparring-charge-exit.mjs';

// Continue a real retreating dash from the flat below a short roof.
for (const side of [1,-1]) {
  test('RF climbs the outer shelf before the armored rush reaches the wall, side '+side,async()=>{
    const arena=await fixture('elder-wally-castle-roof-stage4',side===1?5:1);
    const {sim,map,me:rf,target:gm}=arena('RF',-417,685,side,70,'GM');
    const ramp=side===1?4:2,shelf=side===1?6:7,forward=side===1?'RIGHT':'LEFT';
    Object.assign(gm,{lineId:ramp,lastTouchLineId:ramp,y:20.8,facing:side,mp:150});
    for (let i=0;i<22;i++) sim.step(1/60,{},{snapshot:false});
    const charge=sim.skillAvailability(gm.id,gm.loadout.findIndex(s=>s.skillId===28206));
    assert.ok(charge.available);
    const initial=sim.snapshot();
    for (const defend of [false,true]) {
      sim.restore(initial);
      const self=sim.actor('ai'),foe=sim.actor('foe'),exit=createRfChargeExit();
      let jump=false,landed=false,damage=0,previous=[];
      for (let frame=0;frame<77;frame++) {
        // Continue out until Drastic Charge gains its own armor.
        const setup=frame<6 ? (frame===1?[]:[forward]) : [];
        const keys=frame<6 ? setup : exit.keys(self,foe,map,frame,previous,[]);
        if (keys?.includes('UP')) {
          assert.ok(foe.superArmor && foe.skillId===28206);
          assert.equal(createRfChargeExit().keys(self,foe,
            {...map,lines:map.lines.filter(l=>l.lineId!==shelf)},frame,previous,[]),null);
          jump=true;
        }
        const held=defend && keys ? keys : setup;
        sim.step(1/60,{ai:packet(held,previous),foe:packet(frame===0?[charge.key]:[],frame===1?[charge.key]:[])},
          {snapshot:false});
        previous=held;
        if (self.grounded && self.lineId===shelf) landed=true;
        for (const e of sim.drainEvents()) {
          if (e.type==='hit' && e.targetId===self.id && e.amount>0) damage+=e.amount;
          if (e.type==='skillStarted') assert.equal(e.actorId,foe.id);
        }
      }
      if (defend) assert.ok(jump && landed && !damage,JSON.stringify({jump,landed,damage}));
      else assert.ok(damage>0);
    }
  });
}
