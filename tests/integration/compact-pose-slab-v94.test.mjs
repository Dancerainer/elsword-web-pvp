import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {compactPoseDocumentSlab} from '../../packages/combat-assets/compact-pose.mjs';
import {composeCharacterPose} from '../../packages/combat-assets/shared-character.mjs';
import {createPoseLibrary,samplePose} from '../../tools/assets/character/sample_pose.mjs';

const root=resolve(process.env.WEBPVP_CHARACTER_ASSETS??resolve(import.meta.dirname,'../../artifacts'));
const groups=document=>[...document.clips,...Object.entries(document.sharedClipTrackSupplements??{}).map(([name,tracks])=>({name,tracks}))];
function keyDigest(document){
  const hash=createHash('sha256');
  for(const clip of groups(document))for(const track of clip.tracks)for(const key of ['translation','rotation','scale']){
    const channel=track[key];if(!channel)continue;
    const times=channel.times instanceof Float64Array?channel.times:Float64Array.from(channel.times);
    const values=channel.values instanceof Float64Array?channel.values:Float64Array.from(channel.values.flat());
    hash.update(new Uint8Array(times.buffer,times.byteOffset,times.byteLength));
    hash.update(new Uint8Array(values.buffer,values.byteOffset,values.byteLength));
  }
  return hash.digest('hex');
}
function metadataDigest(document){
  const channels=new WeakSet();
  for(const clip of groups(document))for(const track of clip.tracks)for(const key of ['translation','rotation','scale'])if(track[key])channels.add(track[key]);
  return createHash('sha256').update(JSON.stringify(document,function(key,value){
    return channels.has(this)&&['times','values','stride'].includes(key)?undefined:value;
  })).digest('hex');
}
function buffersOf(document){
  const buffers=new Set();
  for(const clip of groups(document))for(const track of clip.tracks)for(const key of ['translation','rotation','scale']){
    const channel=track[key];if(channel){buffers.add(channel.times.buffer);buffers.add(channel.values.buffer);}
  }
  return buffers;
}

// One file at a time; do not retain twelve large raw JSON trees or force GC.
// Expected matrices are sampled from untouched source arrays before replacing
// them with the slab. The existing v29-5 packing oracle remains independent.
test('all twelve composed character poses retain native matrices, original Float64 keys and metadata with one slab per source document',{concurrency:false,skip:!process.env.WEBPVP_CHARACTER_ASSETS&&!existsSync(resolve(root,'rf/manifest.json'))},async t=>{
  for(const id of ['rf','lk','vc','rs','bm','is','gm','bh','ca','lp','mm','de'])await t.test(id,()=>{
    const manifest=JSON.parse(readFileSync(resolve(root,id,'manifest.json')));
    const raw=JSON.parse(readFileSync(resolve(root,id,manifest.runtimePose)));
    const shared=raw.sharedPose?JSON.parse(readFileSync(resolve(root,id,raw.sharedPose))):null;
    const sources=[raw,...(shared?[shared]:[])],sourceEvidence=sources.map(document=>({keys:keyDigest(document),metadata:metadataDigest(document)}));
    // Match production assembly before sampling. This includes every borrowed
    // source clip and the profession's independent supplemental bone channels.
    const originalDocument=composeCharacterPose(raw,shared),original=createPoseLibrary(originalDocument),expected=[];
    const composedKeys=keyDigest(originalDocument),composedMetadata=metadataDigest(originalDocument);
    for(const [name,clip]of original.clips)for(const time of [0,clip.durationSeconds*.37,clip.durationSeconds]){
      expected.push({name,time,matrices:samplePose(original,name,time)});
    }
    let packedBytes=0;
    for(let i=0;i<sources.length;i++){
      compactPoseDocumentSlab(sources[i]);
      assert.equal(keyDigest(sources[i]),sourceEvidence[i].keys,id+' source '+i+' ordinary and supplemental Float64 keys');
      assert.equal(metadataDigest(sources[i]),sourceEvidence[i].metadata,id+' source '+i+' metadata');
      const buffers=buffersOf(sources[i]);assert.equal(buffers.size,1,id+' source '+i+' single transferable backing buffer');
      packedBytes+=[...buffers][0].byteLength;
    }
    const packed=composeCharacterPose(raw,shared),actual=createPoseLibrary(packed);
    assert.equal(keyDigest(packed),composedKeys,id+' complete assembled Float64 keys');
    assert.equal(metadataDigest(packed),composedMetadata,id+' complete assembled metadata');
    assert.deepEqual([...actual.clips.keys()],[...original.clips.keys()],id+' shared clip order');
    for(const row of expected)assert.deepEqual(samplePose(actual,row.name,row.time),row.matrices,id+'/'+row.name+'/'+row.time);
    assert.ok(expected.length>0);t.diagnostic(id+': '+expected.length+' complete composed pose matrix samples; '+sources.length+' source slab(s), '+packedBytes+' packed bytes');
  });
});
