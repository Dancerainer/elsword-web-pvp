import test from 'node:test';
import assert from 'node:assert/strict';
import {assets} from './combat-assets.mjs';
import {createSimulation} from '../../packages/combat-core/index.mjs';
import {createSparringAI,createSparringLoadout} from '../../packages/combat-core/sparring.mjs';
import {createPressure} from '../../packages/combat-core/sparring-pressure.mjs';

// Reduced corner setups based on LK vs GM at the castle shelf and the
// Garpai Rock spring. Only the latter starts with stand-up protection.
// Both controllers choose every input on the original map after setup.
const seed=21513;
async function stage(castle){
  const scene=assets.forScene(castle?'elder-wally-castle-center-stage4':'sander-garpai-rock-pvp');
  const {map,profiles,presets,commonBuffs,versions}=scene;
  const {native,samplers}=await scene.createRuntime();
  return function setup(dir,id='LK') {
    const first=dir>0;
    const mine=castle?(first?8:7):(first?1:7), theirs=castle?4:(first?0:6);
    const actor=(team,job,lineId,x)=>{
      const [,y,z]=map.lines.find(l=>l.lineId===lineId).start;
      return {id:team?'foe':'bot',team,professionId:job,lineId,position:[-x*dir,y,z],
        facing:team?-dir:dir,loadout:createSparringLoadout(job)};
    };
    const sim=createSimulation({actors:[actor(0,id,mine,castle?1499:2194),actor(1,'GM',theirs,castle?975:1886)],
      seed,map,profiles,presets,commonBuffs,versions,...samplers,profile:profiles[id],preset:{...presets[id],onlineMatch:true},
      nativeGeometry:native.geometry,nativeCommands:native.commands,nativeSkills:native.skills,
      nativeSkillValues:native.skillValues,nativeManaBreak:native.manaBreak,nativeNasod:native.nasod,nativeCritical:native.critical});
    const [bot,foe]=sim.state.actors;
    for(const p of [bot,foe])sim.enter(p,'RSI_WAIT','platform setup');
    bot.mp=143;
    foe.mp=200;
    if (!castle)bot.forceInvincible=20/60;
    sim.grantBuff(foe,foe,18,5);
    sim.step(1/60,{},{snapshot:false});
    sim.drainEvents();
    const ai=p=>createSparringAI(p.professionId,{seed,skillAvailability:i=>sim.skillAvailability(p.id,i),combatProfile:t=>sim.profileFor(t)});
    return {sim,map,bot,foe,attack:ai(bot),opponent:ai(foe)};
  };
}

for(const castle of [true,false]) {
  const setup=await stage(castle);
  const name=castle?'drops to the lower floor':'crosses under armor after getting up';
  test('LK '+name+' only with a safe landing and a free input',()=>{
    const {map,bot,foe}=setup(1);
    const p=createPressure({});
    const unsafe={...map,lines:map.lines.filter(l=>l.lineId!==(castle?0:8))};
    const decide=(m,t,held=[])=>p.keys(bot,foe,m,t,[],held,[],null);
    for(let t=1;t<8;t++)assert.ok(!decide(unsafe,t)?.includes(castle?'DOWN':'RIGHT'));
    p.reset();
    for(let t=1;t<8;t++)assert.equal(decide(map,t,['AWAKEN']),null);
    p.reset();
    const start=castle?5:1;
    for(let t=1;t<start;t++)assert.equal(decide(map,t),null);
    assert.deepEqual(decide(map,start),castle?['DOWN']:['RIGHT']);
    assert.equal(decide(map,start+1,['Z']),null);
  });
  for(const id of ['LK','RF','GM']) test(id+' '+name+' and cancels the low hops on both sides',()=>{
    for(const side of [1,-1]){
      const {sim,map,bot,foe,attack,opponent}=setup(side,id);
      const start=bot.x, hp=bot.hp, toward=side===1?'RIGHT':'LEFT';
      let events=[],dives=0,cancel=false,crossed=false;
      assert.ok(foe.superArmor);
      for(let frame=0;frame<75;frame++){
        const a=attack.input(bot,foe,events,map), b=opponent.input(foe,bot,events,map);
        if (frame===(castle?4:0))assert.deepEqual(a.held,castle?['DOWN']:[toward]);
        if(frame<32){
          if(cancel) assert.ok(a.pressed.includes('UP'));
          cancel=bot.state==='RSI_DASH_JUMP' && a.pressed.includes('DOWN');
          if(cancel)dives++;
          assert.notEqual(bot.state,'RSI_DASH_JUMP_POWER_LANDING');
        }
        sim.step(1/60,{bot:a,foe:b},{snapshot:false});
        events=sim.drainEvents();
        assert.ok(!events.some(e=>e.type==='hit' && e.targetId===bot.id && e.amount>0));
        if ((bot.x-foe.x)*side>100 && (bot.x-start)*side>500)crossed=true;
      }
      assert.ok(dives>=2 && crossed);
      assert.equal(bot.hp,hp);
    }
  });
}
