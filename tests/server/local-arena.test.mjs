import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createArenaServer} from '../../apps/arena/server.mjs';
import {tmpdir} from 'node:os';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';

test('a checkout without assets can practice, join a duel and report the same first hit to both players',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'local-arena-'));
  const server=await createArenaServer({assetRoot:dir});
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    const post=async msg=>(await fetch(base+'/match',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg)})).json();
    assert.equal((await (await fetch(base+'/options')).json()).roof,false);
    const practice=await post({action:'create',map:'public',mode:'practice'});
    assert.equal(practice.view.phase,'playing');
    const a=await post({action:'create',map:'public',mode:'duel'});
    assert.equal(a.view.phase,'waiting');
    const b=await post({action:'join',code:a.code});
    assert.equal(b.view.phase,'playing');
    const sample=(seat,pressed=[])=>post({action:'input',code:a.code,token:seat.token,held:[],pressed});
    assert.ok((await sample({token:'other'})).error);
    await sample(b,['Z']);
    const deadline=Date.now()+3000;
    while((await sample(a)).phase!=='finished' && Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,25));
    assert.equal((await sample(a)).winner,'p2');assert.equal((await sample(b)).winner,'p2');
  }finally{await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});}
});
