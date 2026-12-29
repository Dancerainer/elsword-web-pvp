import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createSampledKeyboardBuffer} from '../../apps/web/sampled-keyboard.mjs';
import {createNativeRuntime} from '../../packages/native-source/runtime.mjs';
import {createOpeningBreakPulse} from '../../packages/combat-core/sparring-break-rhythm.mjs';
import {createBreakRetap} from '../../packages/combat-core/sparring-break-retap.mjs';
import {sampleManaBreakIntent} from '../../packages/combat-core/mana-break-intent-v62.mjs';
import {advanceManaBreak,createManaBreak,manaBreakEvent,manaBreakStateStart,reserveManaBreak} from '../../packages/combat-core/mana-break.mjs';

const root=resolve(import.meta.dirname,'../..');
const assetRoot=resolve(process.env.WEB_PVP_ASSET_ROOT || process.env.RF_ASSET_ROOT || resolve(root,'artifacts'));
const read=p=>JSON.parse(readFileSync(resolve(root,p)));
const scene=resolve(assetRoot,'scene/sander-garpai-rock-pvp')+'/';
const map={...read(scene+'manifest.json'),...read(scene+'collision.json')};
const native=await createNativeRuntime({map,manifest:read(resolve(assetRoot,'native/manifest.json')),
  loadBinary:p=>readFileSync(resolve(assetRoot,'native',p))});
const gauge=native.manaBreak;
const rate=read('packages/combat-core/rf-profile.json').components.MP_CHARGE_RATE;

// Fixed contact samples isolate the input clock and the actual payment
// consumer. This is a web gauge test, not a recreation of hit geometry.
const strikes=new Map([[0,'RSI_JUMP_COMBO_Z'],[15,'RSI_COMBO_Z'],[32,'ESI_COMBO_ZZ'],
  [52,'ESI_COMBO_ZZZ'],[64,'RSI_DASH_COMBO_Z'],[77,'ESI_DASH_COMBO_SSK_ZZ'],[117,'RSI_COMBO_Z']]);
function payment({enabled=true,hp=700,override}={}) {
  const self={id:'a',professionId:'RF',state:'RSI_DAMAGE_SMALL_BACK',hp,hpMax:1000,mp:250,mpMax:300,
    x:90,y:0,z:0,lineId:0,grounded:true,buffs:[],buffControls:{},manaBreak:createManaBreak()};
  const foe={id:'b',professionId:'GM',x:0,y:0,z:0,lineId:0,facing:1,grounded:true};
  const timing=createBreakRetap(),keyboard=createSampledKeyboardBuffer();
  let events=[],held=false,release=null,press=null;
  for(let t=0;t<=117;t++) {
    if(strikes.has(t))foe.state=strikes.get(t);
    foe.animationTime=(t-19)/60;
    timing.observe(self,foe,events,t);
    const retap=override!=null?t===override:enabled&&held&&timing.release(self,foe,map,t);
    const want=t>=2&&!retap;
    if(want&&!held){keyboard.down('Z');if(release!=null)press=t;}
    if(!want&&held){keyboard.up('Z');release=t;}
    held=want;
    const input=keyboard.consume();
    sampleManaBreakIntent(self,{held:new Set(input.held),released:new Set(input.released),edges:input.edges},1/60);
    if(retap){
      assert.deepEqual(input.released,['Z']);
      assert.equal(self.manaBreak.charge,0);
      assert.equal(self.manaBreak.holdIntent.z,0);
    }
    advanceManaBreak(gauge,self,1/60,rate);
    manaBreakEvent(gauge,self,{heldZ:input.held.includes('Z')});
    events=[];
    if(!strikes.has(t))continue;
    events.push({type:'hit',actorId:'b',targetId:'a',origin:{state:strikes.get(t)},amount:2500});
    const requested=reserveManaBreak(gauge,self,{grounded:true,fromFront:false});
    if(!requested.triggered)continue;
    const before=self.mp;
    self.state=requested.state;
    assert.equal(manaBreakStateStart(gauge,self),true);
    assert.ok(Math.abs(before-self.mp-requested.cost)<.05);
    return {trigger:t,release,press,paid:before-self.mp};
  }
  return {release,press,trigger:null};
}

test('A single release in the landing string saves MP at the same payable hit',()=>{
  assert.equal(rate,130);
  const old=payment({enabled:false}),live=payment();
  assert.equal(old.trigger,117);
  assert.equal(live.trigger,old.trigger);
  assert.equal(live.release,37);
  assert.equal(live.press,38);
  assert.ok(live.paid>=100&&live.paid<=110);
  assert.ok(old.paid-live.paid>70);
  // Restarting five samples later would leave fewer than 47 charging
  // samples after the 30-sample latch on that same hit.
  assert.equal(payment({override:42}).trigger,null);
});

test('At critical HP the input and payment are identical to holding without interruption',()=>{
  const danger=payment({hp:180});
  assert.equal(danger.release,null);
  assert.deepEqual(danger,payment({hp:180,enabled:false}));
});

// Freeze the contact and stop schedule separately from the controller.
// In this sampled Power Break string the opponent acts before the next
// gauge step. Frame 0 is the first decision after the opening hit.
function afterPowerBreak(hp,override) {
  const self={professionId:'RF',state:'RSI_DAMAGE_BIG_FRONT',hp,hpMax:1000,mp:215,mpMax:330,
    x:51,y:0,z:52,lineId:1,grounded:true,buffs:[],buffControls:{},manaBreak:createManaBreak()};
  const foe={professionId:'GM',skillId:28203,state:'ESI_SI_A_SSK_POWER_BREAK',x:0,y:0,z:0,
    lineId:1,facing:1,grounded:true,animationTime:19/60};
  const pulse=createOpeningBreakPulse(),keyboard=createSampledKeyboardBuffer();
  const stopped=new Set([0,1,2,3,4,51,52,53,54,68]);
  let held=false,release=null,firstCharge=null;
  for(let t=0;t<=88;t++){
    self.animationTime=Math.max(0,t-5)/60;
    self.stateSerial=t<=51?3:t<=68?4:5;
    if(t===51||t===68||t===88){
      const down=reserveManaBreak(gauge,self,{grounded:true,fromFront:true});
      if (down.triggered) {
        const before=self.mp;
        self.state=down.state;
        assert.ok(manaBreakStateStart(gauge,self));
        return {release,firstCharge,hit:t,paid:before-self.mp};
      }
    }
    const up=override==null?pulse.release(self,foe,t):t===override;
    if (up) {keyboard.up('Z');release=t;}
    else if (!held) keyboard.down('Z');
    held=!up;
    const input=keyboard.consume();
    sampleManaBreakIntent(self,{held:new Set(input.held),released:new Set(input.released),edges:input.edges},1/60);
    if (up) assert.equal(self.manaBreak.charge,0);
    advanceManaBreak(gauge,self,stopped.has(t)?0:1/60,rate);
    manaBreakEvent(gauge,self,{heldZ:input.held.includes('Z')});
    if (self.manaBreak.charge>0 && firstCharge===null) firstCharge=t;
  }
  return {release,firstCharge,hit:null};
}

test('Power Break into ZZZ pays on the same contact with one short restart',()=>{
  const full=afterPowerBreak(750,-1),live=afterPowerBreak(750);
  assert.equal(full.hit,88);
  assert.equal(live.hit,full.hit);
  assert.equal(live.release,5);
  assert.equal(live.firstCharge,full.firstCharge+6);
  assert.ok(full.paid>114 && full.paid<115);
  assert.ok(live.paid>101 && live.paid<102);
  assert.equal(afterPowerBreak(750,6).hit,null,'one more sample loses the break');
  assert.deepEqual(afterPowerBreak(170),full);
});

// Fixed web contact schedule relative to the possible release. The
// hit at +30 produces two stopped gauge samples before the last pulse.
// Model the existing sampled keyboard and native payment, not the AI's
// prediction of when or where a drill should hit.
function rearDrill(hp,enabled) {
  const state='RSI_A_RF_MEGADRILL_BREAK';
  const self={id:'a',professionId:'LK',state:'RSI_DAMAGE_BIG_BACK',hp,hpMax:1000,mp:210,mpMax:330,
    facing:1,x:97,y:0,z:0,lineId:0,grounded:true,buffs:[],buffControls:{},manaBreak:createManaBreak()};
  const foe={id:'b',professionId:'RF',state,skillId:24203,x:0,y:0,z:0,lineId:0,facing:1,grounded:true};
  const timing=createBreakRetap(),keyboard=createSampledKeyboardBuffer();
  const contacts=new Set([-34,-18,5,12,19,26,30,33,81]),releases=[];
  let held=false,events=[];
  for (let t=-34;t<=81;t++){
    self.hitStop=t===32||t===33?(51-t)/60:0;
    foe.animationTime=(68+t*1.5)/60;
    if(t>=76)Object.assign(foe,{state:'RSI_COMBO_Z',skillId:null});
    timing.observe(self,foe,events,t+34);
    const tap=enabled&&held&&timing.release(self,foe,map,t+34);
    if(tap){
      assert.ok(Math.abs(self.manaBreak.charge-6.5)<.01);
      keyboard.up('Z');
      releases.push(t);
    }else if(t>-34&&!held)keyboard.down('Z');
    const input=keyboard.consume();
    held=input.held.includes('Z');
    sampleManaBreakIntent(self,{held:new Set(input.held),released:new Set(input.released),edges:input.edges},1/60);
    advanceManaBreak(gauge,self,t===31||t===32?0:1/60,rate);
    manaBreakEvent(gauge,self,{heldZ:held});
    events=[];
    if(!contacts.has(t))continue;
    events.push({type:'hit',actorId:'b',targetId:'a',amount:1600,origin:{state:t===30||t===81?null:state}});
    const down=reserveManaBreak(gauge,self,{grounded:true,fromFront:false});
    if(!down.triggered)continue;
    const before=self.mp;
    self.state=down.state;
    assert.ok(manaBreakStateStart(gauge,self));
    return {releases,hit:t,paid:before-self.mp};
  }
  assert.fail('Missed the first jab after the drill');
}

test('Two confirmed rear drill hits let LK spend less on the same first payable jab',()=>{
  const base=rearDrill(700,false),live=rearDrill(700,true);
  assert.equal(base.hit,81);
  assert.equal(live.hit,base.hit);
  assert.deepEqual(live.releases,[0]);
  assert.ok(base.paid>179 && base.paid<181);
  assert.ok(live.paid>105 && live.paid<107);
  assert.deepEqual(rearDrill(190,true),base);
});

// Fixed contact offsets from landing strings, relative to the air pickup.
// Move the launch and spike earlier to challenge the available charge time.
// These tests exercise the web input and payment clocks, not hit geometry.
const knightStrings=[
  {label:'an awakened rear jab',rear:true,jab:26,launch:73,spike:109,release:25},
  {label:'an armored rear landing',rear:true,armor:true,jab:27,launch:72,spike:107,release:21},
  {label:'a socket before the landing jab',armor:true,socket:true,stop:61,jab:25,launch:79,spike:114,release:29},
  {label:'a quick second jab',stop:50,jab:14,launch:68,spike:104,release:22}
];

function knightPayment(route,{early=0,off=false,health=700,edit}={}) {
  const {jab,launch,spike,release,rear=false,armor=false,socket=false,stop}=route;
  const air=socket?'RSI_JUMP_COMBO_X':'RSI_JUMP_COMBO_Z';
  const lineId=0;
  const self={id:'def',professionId:'RF',hp:health,hpMax:1000,mp:255,mpMax:330,
    x:70,y:0,z:0,facing:rear?1:-1,lineId,lastTouchLineId:lineId,grounded:true,buffs:[],buffControls:{},
    knockdown:{now:9,max:100},awakening:{remaining:rear?0:12},manaBreak:createManaBreak()};
  const foe={id:'atk',professionId:'LK',x:0,y:0,z:0,facing:1,lineId,grounded:true,mp:rear?20:135,
    superArmor:armor,awakening:{remaining:rear&&!armor?7:0},cooldowns:{21204:!rear&&!armor?4:0}};
  const contacts=new Map([[0,air],[jab,'RSI_COMBO_Z'],[jab+15,'RSI_COMBO_ZZ'],
    [launch-early,'RSI_DASH_COMBO_X'],[spike-early,'RSI_JUMP_COMBO_X']]);
  if(socket)contacts.set(jab-1,21402);
  if(!rear)contacts.set(jab+35,'RSI_COMBO_ZZZ');
  const timing=createBreakRetap(),keyboard=createSampledKeyboardBuffer();
  let events=[],held=false;
  const taps=[];
  for(let t=0;t<=spike;t++) {
    const strike=contacts.get(t);
    const falling=rear && t<=jab;
    Object.assign(self,{state:falling?'RSI_DAMAGE_AIR_SMALL':rear?'RSI_DAMAGE_SMALL_BACK':'RSI_DAMAGE_SMALL_FRONT',
      lineId:falling?null:lineId,grounded:!falling,vy:falling?-920:0,y:falling?145:0});
    foe.grounded=t>=jab-6;
    foe.state=t<jab-3?air:t<jab+8?'RSI_COMBO_Z':'RSI_COMBO_ZZ';
    foe.animationTime=(t<jab+8?Math.max(0,t-jab+5):t-jab-7)/60;
    timing.observe(self,foe,events,t);
    if(t>=release)edit?.(self,foe);
    const tap=held && !off && timing.release(self,foe,map,t);
    if(tap) {
      assert.equal(self.manaBreak.charge,0);
      taps.push(t);
    }
    const want=t>0 && !tap;
    if(want && !held)keyboard.down('Z');
    if(!want && held)keyboard.up('Z');
    held=want;
    const keys=keyboard.consume();
    if(tap)assert.deepEqual(keys.released,['Z']);
    events=[];
    // Impact sees the previous sampled gauge.
    if(strike) {
      const hit=reserveManaBreak(gauge,self,{grounded:true,fromFront:!rear});
      if(hit.triggered) {
        const mp=self.mp;
        self.state=hit.state;
        assert.ok(manaBreakStateStart(gauge,self));
        return {trigger:t,taps,cost:mp-self.mp};
      }
      events.push({type:'hit',actorId:foe.id,targetId:self.id,amount:2400,origin:{state:strike}});
    }
    sampleManaBreakIntent(self,{held:new Set(keys.held),released:new Set(keys.released),edges:keys.edges},1/60);
    // In two captures a grounded strike held the animation for two
    // samples. The input clock continued while the gauge was stopped.
    if (stop!=null && (t===stop || t===stop+1)) continue;
    advanceManaBreak(gauge,self,1/60,rate);
    manaBreakEvent(gauge,self,{heldZ:held});
  }
  return {trigger:null,taps};
}

for (const route of knightStrings) {
  test('RF keeps the original payable hit after '+route.label,()=>{
    for(const early of [0,2,4]) {
      const old=knightPayment(route,{off:true,early}),live=knightPayment(route,{early});
      assert.equal(old.trigger,route.spike-early);
      assert.equal(live.trigger,old.trigger);
      assert.deepEqual(live.taps,[route.release]);
      assert.ok(live.cost>=100 && live.cost<=120);
      assert.ok(old.cost-live.cost>40);
    }
    assert.deepEqual(knightPayment(route,{health:190}),knightPayment(route,{off:true}));
    for (const edit of [
      a=>a.manaBreak.charge=12,a=>a.manaBreak.noDetonation=true,
      a=>a.knockdown.now=85,a=>a.mp=130,(a,b)=>b.lineId=1
    ]) assert.deepEqual(knightPayment(route,{edit}).taps,[]);
  });
}
