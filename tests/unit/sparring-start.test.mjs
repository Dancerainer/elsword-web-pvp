import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSparringStart} from '../../apps/web/sparring-start.mjs';

test('repeat matchups exchange starts with a shared seed only after admission',()=>{
  const entries=new Map(),storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
  let seed=80;
  const start=(opponent='GM')=>prepareSparringStart({map:'arena',player:'LK',opponent,build:'test-build'},storage,()=>++seed);
  const cancelled=start();assert.equal(cancelled.playerTeam,0);
  const first=start();assert.equal(first.playerTeam,0);first.admit();
  const different=start('RF');assert.equal(different.playerTeam,0);different.admit();
  const second=start();assert.equal(second.seed,first.seed);assert.equal(second.playerTeam,1);second.admit();
  const fresh=start();assert.equal(fresh.playerTeam,0);assert.notEqual(fresh.seed,first.seed);
});
