import test from 'node:test';
import assert from 'node:assert/strict';
import {compactPoseDocument,compactPoseDocumentSlab} from '../../packages/combat-assets/compact-pose.mjs';
import {sampleChannelToRef} from '../../tools/assets/character/sample_pose.mjs';
import {createPoseAssetWorkerV94,isLargeProfessionPoseV94,poseAssetWorkerSourceV94} from '../../apps/web/pose-asset-worker-v94.mjs';
import {createProfessionAssetCache} from '../../apps/web/load-profession-assets.mjs';
import {configureAssetUrls} from '../../apps/web/asset-urls.mjs';

function fixture() {
  return {schemaVersion:1,frames:[{name:'root'}],clips:[{name:'run',tracks:[{frame_name:'root',
    translation:{times:[0,.25,.25,1],values:[[0,-0,3],[1,2,3],[4,5,6],[7,8,9]]},
    rotation:{times:[0,1],values:[[0,0,0,1],[.1,.2,.3,.9]]},
    scale:{times:[0,1],values:[[1,1,1],[1.25,1.5,2]]},
  }]}]};
}
const channels = value => value.clips.flatMap(clip=>clip.tracks.flatMap(track=>['translation','rotation','scale'].map(key=>[key,track[key]]).filter(([,channel])=>channel)));
const bytes = value => new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
const tick = () => new Promise(resolve=>setImmediate(resolve));

test('single-slab compaction preserves legacy Float64 bytes and sampled endpoints/duplicates',()=>{
  const legacy=compactPoseDocument(fixture()),packed=compactPoseDocumentSlab(fixture()),buffers=new Set();
  for(let i=0;i<channels(legacy).length;i++){
    const [key,a]=channels(legacy)[i],[,b]=channels(packed)[i];
    assert.deepEqual(bytes(a.times),bytes(b.times));assert.deepEqual(bytes(a.values),bytes(b.values));
    buffers.add(b.times.buffer);buffers.add(b.values.buffer);
    for(const time of [-1,0,.125,.25,.5,1,2]){
      const left=new Float64Array(key==='rotation'?4:3),right=new Float64Array(left.length);
      sampleChannelToRef(a,time,key==='rotation',left);sampleChannelToRef(b,time,key==='rotation',right);
      assert.deepEqual(bytes(left),bytes(right));
    }
  }
  assert.equal(buffers.size,1);
  const buffer=[...buffers][0],length=buffer.byteLength,copy=structuredClone(packed,{transfer:[buffer]});
  assert.equal(buffer.byteLength,0);assert.equal(channels(copy)[0][1].times.buffer.byteLength,length);
  assert.equal(new Set(channels(copy).flatMap(([,c])=>[c.times.buffer,c.values.buffer])).size,1);
  assert.equal(Object.is(channels(copy)[0][1].values[1],-0),true);
});

test('slab accepts compact input, leaves metadata intact and keeps validation errors explicit',()=>{
  const packed=compactPoseDocumentSlab(compactPoseDocument(fixture()));assert.equal(packed.frames[0].name,'root');
  for(const corrupt of [p=>p.clips[0].tracks[0].translation.times[2]=-.1,p=>p.clips[0].tracks[0].rotation.values[0][1]=NaN]){
    const raw=fixture();corrupt(raw);assert.throws(()=>compactPoseDocumentSlab(raw),/Invalid runtime pose channel: run\/root\//);
  }
  const other={schemaVersion:2};assert.equal(compactPoseDocumentSlab(other),other);
});

test('aliased channel objects are packed once and keep their shared identity and signed zero',()=>{
  const raw=fixture(),track=raw.clips[0].tracks[0];raw.clips[0].tracks.push({frame_name:'alias',translation:track.translation});
  const legacy=compactPoseDocument(structuredClone(raw)),packed=compactPoseDocumentSlab(raw);
  assert.equal(packed.clips[0].tracks[0].translation,packed.clips[0].tracks[1].translation);
  assert.deepEqual(bytes(packed.clips[0].tracks[1].translation.values),bytes(legacy.clips[0].tracks[1].translation.values));
  assert.equal(Object.is(packed.clips[0].tracks[1].translation.values[1],-0),true);
  assert.equal(packed.clips[0].tracks[0].translation.values.buffer.byteLength,compactPoseDocumentSlab(fixture()).clips[0].tracks[0].translation.values.buffer.byteLength);
});

test('shared clip supplements use the same slab without changing raw keys, metadata or aliases',()=>{
  const raw=fixture(),track=raw.clips[0].tracks[0],supplement={frame_name:'extra',
    translation:{times:[0,.25,1],values:[[1,-0,3],[4,5,6],[7,8,9]],source:'original-extra-bone'},
    rotation:track.rotation,
  };
  raw.sharedPose='../lp/runtime-pose.json';raw.sharedClips=['shared-run'];raw.sharedClipTrackSupplements={'shared-run':[supplement]};
  const expected=structuredClone(supplement),packed=compactPoseDocumentSlab(raw),value=packed.sharedClipTrackSupplements['shared-run'][0];
  assert.equal(value,supplement);assert.equal(value.rotation,track.rotation);assert.equal(value.translation.source,'original-extra-bone');
  assert.equal(value.translation.times.buffer,track.translation.times.buffer);assert.equal(value.translation.values.buffer,track.translation.values.buffer);
  assert.deepEqual(bytes(value.translation.times),bytes(Float64Array.from(expected.translation.times)));
  assert.deepEqual(bytes(value.translation.values),bytes(Float64Array.from(expected.translation.values.flat())));
  assert.equal(Object.is(value.translation.values[1],-0),true);assert.deepEqual(packed.sharedClips,['shared-run']);
  const invalid=fixture();invalid.sharedClipTrackSupplements={broken:{}};
  assert.throws(()=>compactPoseDocumentSlab(invalid),/Invalid shared character supplements: broken/);
  const invalidKey=fixture();invalidKey.sharedClipTrackSupplements={broken:[{frame_name:'extra',translation:{times:[0],values:[[1,Infinity,3]]}}]};
  assert.throws(()=>compactPoseDocumentSlab(invalidKey),/Invalid runtime pose channel: shared:broken\/extra\/translation/);
});

test('bundled worker source fetches and transfers exactly one backing store, without extra module fetches',async()=>{
  const requests=[],messages=[],scope={fetch:async url=>{requests.push(url);return {ok:true,json:async()=>fixture()};},postMessage:(data,transfer)=>messages.push({data,transfer})};
  new Function('globalThis',poseAssetWorkerSourceV94())(scope);
  await scope.onmessage({data:{kind:'load',id:7,url:'https://game.test/assets/lp/runtime-pose.json?v=abc',sourceUrl:'/assets/lp/runtime-pose.json'}});
  assert.equal(requests.length,1);assert.equal(messages[0].data.kind,'result');assert.equal(messages[0].transfer.length,1);
  assert.equal(messages[0].data.transferCount,1);assert.equal(messages[0].data.packedBytes,messages[0].transfer[0].byteLength);
  scope.fetch=async()=>({ok:false,status:404});await scope.onmessage({data:{kind:'load',id:8,url:'unused',sourceUrl:'/assets/mm/runtime-pose.json'}});
  assert.deepEqual(messages[1].data,{kind:'error',id:8,name:'Error',message:'/assets/mm/runtime-pose.json: HTTP 404'});
});

test('bundled worker also transfers a supplemental-only document exactly once',async()=>{
  const document=fixture(),track=document.clips[0].tracks[0];document.clips=[];document.sharedClipTrackSupplements={borrowed:[track]};
  const messages=[],scope={fetch:async()=>({ok:true,json:async()=>document}),postMessage:(data,transfer)=>messages.push({data,transfer})};
  new Function('globalThis',poseAssetWorkerSourceV94())(scope);
  await scope.onmessage({data:{kind:'load',id:1,url:'test',sourceUrl:'test'}});
  assert.equal(messages[0].data.kind,'result');assert.equal(messages[0].data.transferCount,1);assert.equal(messages[0].transfer.length,1);
  const channel=messages[0].data.document.sharedClipTrackSupplements.borrowed[0].translation;
  assert.equal(channel.values.buffer,messages[0].transfer[0]);
  const transferred=structuredClone(messages[0].data,{transfer:messages[0].transfer});
  assert.equal(channel.values.buffer.byteLength,0);assert.equal(Object.is(transferred.document.sharedClipTrackSupplements.borrowed[0].translation.values[1],-0),true);
});

function harness(options={}) {
  const sent=[],workers=[];let releases=0;
  const loader=createPoseAssetWorkerV94({...options,workerFactory:()=>{
    const worker={postMessage:message=>sent.push(message),terminate(){this.terminated=true;}};workers.push(worker);
    return {worker,release(){releases++;}};
  }});
  const reply=(data)=>workers.at(-1).onmessage({data});
  return {loader,sent,workers,reply,get releases(){return releases;}};
}
const result=(id,document={schemaVersion:1,frames:[],clips:[]})=>({kind:'result',id,document,transferCount:0,packedBytes:0});

test('one worker runs one job, preserves data errors and permits failed URL retry',async()=>{
  const h=harness(),fallback=()=>assert.fail('must not bypass failed asset through fallback');
  try{
    const first=h.loader.load('a',fallback),second=h.loader.load('b',fallback),rejected=assert.rejects(first,/HTTP 503/);
    assert.equal(h.sent.length,1);assert.equal(h.loader.proof().queued,1);
    h.reply({kind:'error',id:1,name:'Error',message:'a: HTTP 503'});await rejected;
    assert.equal(h.sent.length,2);h.reply(result(2));await second;
    const retry=h.loader.load('a',fallback);h.reply(result(3));await retry;
    assert.equal(h.workers.length,1);assert.equal(h.loader.proof().dataFailures,1);
  }finally{h.loader.dispose();}
  assert.equal(h.releases,1);
});

test('transport errors retire worker, release all jobs and use fallback once per request',async()=>{
  const h=harness();let calls=0;
  const a=h.loader.load('a',async()=>++calls),b=h.loader.load('b',async()=>++calls);
  h.workers[0].onerror({preventDefault(){}});
  assert.deepEqual(await Promise.all([a,b]),[1,2]);assert.equal(h.workers[0].terminated,true);assert.equal(h.releases,1);
  assert.equal(await h.loader.load('c',async()=>++calls),3);assert.equal(h.workers.length,1);
  h.loader.dispose();assert.equal(h.loader.proof().fallbacks,3);
});

test('queue is bounded; stale protocol fails safely; worker creation failure falls back',async()=>{
  const h=harness({maximumQueued:1});let calls=0;
  const a=h.loader.load('a',async()=>++calls),b=h.loader.load('b',async()=>++calls),c=h.loader.load('c',async()=>++calls);
  assert.equal(await c,1);assert.equal(h.loader.proof().queued,1);
  h.reply(result(99));assert.deepEqual(await Promise.all([a,b]),[2,3]);h.loader.dispose();
  const unavailable=createPoseAssetWorkerV94({workerFactory(){throw Error('CSP or no Worker');}});
  assert.equal(await unavailable.load('x',async()=>42),42);assert.equal(unavailable.proof().disabled,true);unavailable.dispose();
});

test('disposal rejects active and queued work without fallback, and ignores late result',async()=>{
  const h=harness(),fallback=()=>assert.fail('disposed cache must not fetch');
  const a=assert.rejects(h.loader.load('a',fallback),/disposed/),b=assert.rejects(h.loader.load('b',fallback),/disposed/);
  const stale=h.workers[0].onmessage;h.loader.dispose();h.loader.dispose();stale({data:result(1)});
  await Promise.all([a,b]);assert.equal(h.releases,1);assert.equal(h.loader.proof().queued,0);
  await assert.rejects(h.loader.load('c',fallback),/disposed/);
});

test('idle worker retires its heap; racing new request cancels retirement and later recreates lazily',async()=>{
  const timers=new Map();let timerId=0;
  const h=harness({idleTimeoutMs:250,setTimer:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId;},clearTimer:id=>timers.delete(id)});
  const fallback=()=>assert.fail('idle retirement must not lose a new request');
  const first=h.loader.load('a',fallback);h.reply(result(1));await first;
  const idle=[...timers.values()].find(row=>row.delay===250);assert.ok(idle);
  const second=h.loader.load('b',fallback);idle.fn();assert.equal(h.workers[0].terminated,undefined);
  h.reply(result(2));await second;
  idle.fn();assert.equal(h.workers[0].terminated,undefined,'old queued timer cannot retire a fresh idle generation');
  [...timers.values()].find(row=>row.delay===250).fn();assert.equal(h.workers[0].terminated,true);
  assert.equal(h.loader.proof().liveWorkers,0);assert.equal(h.loader.proof().idleRetires,1);assert.equal(h.releases,1);
  const third=h.loader.load('c',fallback);assert.equal(h.workers.length,2);h.reply(result(3));await third;
  assert.equal(h.loader.proof().workerStarts,2);assert.equal(h.loader.proof().peakActive,1);h.loader.dispose();assert.equal(timers.size,0);
});

test('expired transport falls back once and retires outstanding timers',async()=>{
  const timers=new Map();let timerId=0,calls=0;
  const h=harness({setTimer:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId;},clearTimer:id=>timers.delete(id)});
  const first=h.loader.load('a',async()=>++calls),late=h.workers[0].onmessage;
  [...timers.values()][0].fn();assert.equal(await first,1);late({data:result(1)});
  assert.equal(h.loader.proof().workerFailures,1);assert.equal(timers.size,0);h.loader.dispose();
});

test('cache remains opt-in, deduplicates worker leaves, retries error and disposes worker',async()=>{
  let directCalls=0,workerCalls=0,disposed=0,fail=true;
  const data=async()=>{directCalls++;return fixture();};
  const direct=createProfessionAssetCache({data,loadContainer:async()=>{}});
  await direct.data('/assets/lp/runtime-pose.json');direct.dispose();assert.equal(directCalls,1);
  const cache=createProfessionAssetCache({data,loadContainer:async()=>{},poseWorker:()=>({
    async load(url){workerCalls++;assert.match(url,/\/assets\/lp\/runtime-pose\.json$/);if(fail){fail=false;throw Error('controlled failure');}return compactPoseDocumentSlab(fixture());},
    proof:()=>({workerCalls}),dispose(){disposed++;},
  })});
  await assert.rejects(cache.data('/assets/lp/runtime-pose.json'),/controlled failure/);
  const [a,b]=await Promise.all([cache.data('/assets/lp/runtime-pose.json'),cache.data('/assets/lp/runtime-pose.json')]);
  assert.equal(a,b);assert.equal(workerCalls,2);assert.equal(directCalls,1);
  await cache.data('/assets/lp/fx/anything.pose.json');assert.equal(directCalls,2);
  cache.dispose();cache.dispose();assert.equal(disposed,1);await tick();
  assert.equal(isLargeProfessionPoseV94('/assets/mm/runtime-pose.json?v=a'),true);
  assert.equal(isLargeProfessionPoseV94('/assets/mm/fx/effect.pose.json'),false);
});

test('cache sends versioned canonical URLs to the worker and deduplicates shared pose requests',async()=>{
  const digest='a'.repeat(64),urls=[];
  configureAssetUrls({'lp/runtime-pose.json':digest});
  const cache=createProfessionAssetCache({
    data:async()=>assert.fail('a worker result should not need a second fetch'),loadContainer:async()=>{},
    poseWorker:()=>({
      async load(url){urls.push(url);return compactPoseDocumentSlab(fixture());},
      dispose(){},
    }),
  });
  try{
    const [borrowed,own]=await Promise.all([
      cache.data('/assets/mm/../lp/runtime-pose.json'),cache.data('/assets/lp/runtime-pose.json'),
    ]);
    assert.equal(borrowed,own);
    assert.deepEqual(urls,['http://asset.local/assets/lp/runtime-pose.json?v='+digest]);
  }finally{cache.dispose();configureAssetUrls({});}
});
