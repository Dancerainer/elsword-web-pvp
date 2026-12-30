import assert from 'node:assert/strict';
import test from 'node:test';
import {opening,packet} from './rf-sparring-recovery-fixture.mjs';
import {gmBlueReturn} from '../../packages/combat-core/gm-sparring-blue-return.mjs';

// Recorded 5.499 approach inputs. The newer RF ledge pickup changes
// the earlier exchange. Release both controllers before the decision.
const approach=[
  [478,`0:6/4 1:/4 2:6/ 3:6/4 30:68/4 31:6/4 33:6/48 34:6/4 39:6/4Z 40:6/ 46:/ 64:/4 66:/48 67:/4 68:/Z 69:/
88:/48 101:/Z 102:/ 137:/Z 138:/ 143:/Z 144:/ 159:/X 160:/ 180:/X 181:/ 209:/8 210:/2 211:/2X 212:/
219:/24 245:/2 246:/Z 247:/ 252:/Z 253:/ 269:/X 270:/ 289:/X 290:/ 326:/8 327:/2 328:/4 333:/4X
334:/42 353:/4 357:/ 359:/6 364:/ 386:/6 387:/ 388:/6 389:/68 390:/6 392:/62 393:/68 394:/6 398:/62
399:/68 400:/6 404:/62 405:/68 406:/6 410:/62 411:/68 412:/6 415:/62 416:/68 417:/6 420:/62 421:/68
422:/6 425:/62 426:/68 427:/6 428:68/6 430:6/62 431:6/68 432:6/6 435:6/62 436:6/48 437:6/4
477:4/48`],
  [818,`0:4/6 1:/6 2:4/ 3:4/6 31:48/68 32:4/6 39:4/6Z 40:4/ 45:Z/ 46:/ 66:/6 68:/68 69:/Z 70:/ 86:/Z 87:/
92:/Z 93:/ 109:/X 110:/ 129:/X 130:/ 159:/8 160:/2 161:/2X 162:/ 168:/26 195:/Z 196:/ 201:/Z 202:/
217:/X 218:/ 238:/X 239:/ 267:/8 268:/2 269:/2X 270:/ 277:/26 300:/ 302:/4 308:/ 330:/4 331:/ 332:/4
333:/48 334:/4 336:/42 337:/48 338:/4 342:/42 343:/48 344:/4 348:/42 349:/48 350:/4 354:/42 355:/48
356:/4 359:/42 360:/48 361:/4 364:/42 365:/48 366:/4 369:/42 370:/48 371:48/4 373:4/4 374:4/42
375:4/48 376:4/4 379:4/42 380:4/68 381:4/6 397:/6 398:4/6 405:4/A 406:4/ 410:48/ 411:/ 508:/4
514:/4Z 515:/ 520:W/ 521:/ 522:/4 527:/Z 528:/ 540:/6 543:/ 560:6/ 561:/ 562:6/ 575:/ 576:6/ 589:4/
595:/ 617:4/ 618:/ 619:4/ 639:/ 640:6/ 642:/ 676:/4 677:/ 681:6/ 682:6/4 683:6/ 691:6/6 692:S/
693:S/6 696:S/68 697:S/6 721:S/ 722:S/4 723:S/ 728:S/4 729:S/ 732:/ 741:/6 742:/ 743:/6 745:/ 746:/4
747:/ 752:/4 753:/ 756:/6 757:/ 758:/6 761:/ 762:/4 763:/ 768:/4 769:/ 771:68/ 772:68/6 773:6/
774:6/6 777:6/ 778:6/4 779:6/ 784:6/8 785:6/ 810:4/`],
];
function playback(wall) {
  const [until,inputs]=approach[Number(wall)];
  const keys={'2':'DOWN','4':'LEFT','6':'RIGHT','8':'UP','!':'AWAKEN'};
  const changes=new Map(inputs.split(/\s+/).map(token=>{
    const [frame,actors]=token.split(':');
    return [+frame,actors.split('/').map(s=>Array.from(s,k=>keys[k]??k))];
  }));
  let tick=0,prior=[[],[]];
  return (x,y)=>{
    if (tick>=until) return [x,y];
    const next=changes.get(tick++)??prior;
    const packets=next.map((held,i)=>packet(held,prior[i]));
    prior=next;
    return packets;
  };
}

const roof='elder-wally-castle-roof-stage4';
for (const legacy of [false,true]) for (const reverse of [false,true]) {
  const wall=legacy && reverse,freeze=!legacy && !reverse;
  const route=wall?'wall':freeze?'frozen descent':legacy?'rising jump':'fall after Shadow Step';
  test('GM banks Gale on the '+route+' and keeps RF trapped',async()=>{
    const replay=legacy?playback(reverse):(x,y)=>[x,y];
    const {sim,map,attack,defend,match,advance,attacker:gm,defender:rf,policy}=
      await opening(roof,18709,['GM','RF'],0,1,reverse);
    let events=[],contact,prior=[],received=false;
    for (let tick=0;tick<1300 && !contact;tick++) {
      if (match.state.phase!=='fight') {events=advance();continue;}
      const [x,y]=replay(attack.input(gm,rf,events,map),defend.input(rf,gm,events,map));
      if (x.held.includes('X') && gm.wayOfSword.state===0) {
        assert.equal(gmBlueReturn(gm,{...rf,superArmor:true},map,[],[]),null);
        assert.equal(gmBlueReturn({...gm,wayOfSword:{state:-1}},rf,map,[],[]),null);
      }
      prior=y.held;
      events=advance({[gm.id]:x,[rf.id]:y});
      for (const e of events) {
        if (e.type!=='hit' || e.amount<=0) continue;
        if (e.actorId===rf.id) received=true;
        if (e.actorId===gm.id && e.origin?.state) contact=e.origin.state;
      }
    }
    assert.ok(received);
    assert.equal(contact,wall||freeze?'RSI_COMBO_X':'RSI_DASH_COMBO_X');
    assert.ok(gm.wayOfSword.point>1000);
    rf.mp=220;
    const start=sim.snapshot();
    for (const phase of [0,1]) for (const stop of [true,false]) {
      sim.restore(start);
      const self=sim.actor(gm.id),foe=sim.actor(rf.id),ai=policy(self);
      const escape=sim.skillAvailability(foe.id,reverse && !legacy?0:6);
      assert.equal(escape.skillId,reverse && !legacy?24010:24217);
      let prev=prior,ev=events,escaped=false,kd=0,after=Infinity,finish=false;
      const attacks=[];
      for (let n=0;n<320;n++) {
        const x=stop ? packet([],[]) : ai.input(self,foe,ev,map);
        const keys=n%2===phase ? [escape.key] : [];
        kd=Math.max(kd,foe.knockdown.now);
        sim.step(1/60,{[self.id]:x,[foe.id]:packet(keys,prev)},{snapshot:false});
        prev=keys;
        ev=sim.drainEvents();
        for (const e of ev) {
          if (e.type==='skillStarted') {
            assert.equal(e.actorId,foe.id);
            escaped=true;
          }
          if (e.type!=='hit' || e.amount<=0 || e.actorId!==self.id || !e.origin?.state) continue;
          attacks.push(e.origin.state);
          if (e.origin.state===(wall?'ESI_COMBO_SGM_ZZZX':'RSI_JUMP_COMBO_X')) after=foe.knockdown.now;
          if (after<Infinity && e.origin.state==='RSI_COMBO_Z') finish=true;
        }
        if (escaped || finish || foe.knockdown.activated) break;
      }
      const msg=JSON.stringify({phase,stop,escaped,kd,after,attacks,finish,point:self.wayOfSword.point});
      if (stop) {assert.ok(escaped,msg);continue;}
      assert.ok(!escaped && finish && after<kd && self.wayOfSword.point>1200,msg);
      assert.ok(!attacks.includes('ESI_COMBO_SGM_XX_DOWN_X_LOOP'),msg);
    }
  });
}
