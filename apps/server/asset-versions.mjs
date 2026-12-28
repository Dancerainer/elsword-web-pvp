import {readdir,stat} from 'node:fs/promises';
import path from 'node:path';
import {staticResourceRevision} from './static-resource-cache.mjs';
const extension=/\.(?:json|json\.gz|glb|wasm|png|jpg|jpeg|webp|ogg|wav|mp3|ttf)$/i;
const proof=/^(?:source|sources|proof|proofs|evidence|receipt|receipts|contracts|superseded|generated)(?:$|[-_])/i;

/** Keep only bounded revision/digest strings outside the HTTP response LRU.
 * Every request still walks/stats files, including mutable development assets. */
export function createAssetVersionInventory(root,cache,{digestCacheLimit=16_384}={}){
  if(!Number.isSafeInteger(digestCacheLimit)||digestCacheLimit<0||digestCacheLimit>16_384)throw new RangeError('Invalid inventory digest cache limit');
  let pending=null,digests=new Map();
  return async()=>{
    if(pending)return pending;
    pending=(async()=>{
      const files=Object.create(null),nextDigests=new Map(),queue=[];
      async function walk(relative=''){
        let entries;try{entries=await readdir(path.join(root,relative),{withFileTypes:true});}catch(error){if(error.code==='ENOENT')return;throw error;}
        for(const entry of entries){
          if(entry.name.startsWith('.')||entry.isSymbolicLink())continue;
          const name=(relative?relative+'/':'')+entry.name;
          if(entry.isDirectory()){if(!proof.test(entry.name))await walk(name);}
          else if(entry.isFile()&&extension.test(entry.name)){
            queue.push(name);
          }
        }
      }
      // Keep enumeration order independent of I/O completion order. When a
      // file fails, stop taking work and drain every outstanding read before
      // releasing the shared promise. A retry starts from the last good map.
      await walk();
      let index=0,failed=false,reason;
      async function verifyNext(){
        try{
          while(!failed&&index<queue.length){
            const current=index++,name=queue[current];
            const filename=path.join(root,name),file=await stat(filename),signature=staticResourceRevision(file),previous=digests.get(name);
            let digest;
            if(previous?.signature===signature)digest=previous.digest;
            else {
              const record=cache.record(filename,file);
              await cache.etag(record,false);digest=await record.digest;
            }
            queue[current]={name,signature,digest};
          }
        }catch(error){if(!failed){failed=true;reason=error;}}
      }
      const limit=cache.limits?.metadataLimit;
      const concurrency=Math.min(4,Number.isSafeInteger(limit)?Math.max(1,limit):4,queue.length);
      await Promise.all(Array.from({length:concurrency},verifyNext));
      if(failed)throw reason;
      for(const {name,signature,digest} of queue){
        files[name]=digest;
        if(nextDigests.size<digestCacheLimit)nextDigests.set(name,{signature,digest});
      }
      digests=nextDigests;return {schemaVersion:1,files};
    })().finally(()=>{pending=null;});return pending;
  };
}
