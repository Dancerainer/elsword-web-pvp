import test from 'node:test';
import assert from 'node:assert/strict';
import * as runtime from '../../packages/effect-runtime/index.mjs';
import * as previous from '../fixtures/effect-runtime-before-v95.mjs';

// Compare observable state to the frozen Web implementation. Heap samples
// depend on V8 optimization and GC timing and are kept outside these checks.
test('sparse arrays and extra bounds retain nested draws and reentrant RNG ownership',()=>{
  function run({resolveValue}){
    const calls=[];
    const nested=()=>{calls.push('nested');return .75;};
    const rng=()=>{calls.push('outer');return .25;};
    rng.nativeRandom={randomFloat(min,max,word){
      calls.push([min,max,word]);
      const value=resolveValue([{random:[-2,6]}],nested);
      return Math.fround(min+(max-min)*word/32768+value[0]);
    }};
    const source=[-0,,{random:[{random:[0,1]},10,{random:[3,5]}]},[{random:[1,1+1e-10]}]];
    const result=resolveValue(source,rng);
    assert.equal(1 in result,false);
    assert.notEqual(result[3],source[3]);
    assert.equal(calls.length,9);
    return {result,calls};
  }
  assert.deepEqual(run(runtime),run(previous));
});

test('movement accepts ordinary, typed and callback-supplied iterable vectors',()=>{
  function run({createEffectRuntime},makeVector){
    const spark={name:'spark',kind:'particle',unsupported:[],fields:{Lifetime:.2,NumParticles:1},events:[]};
    const vector=makeVector();
    const fx=createEffectRuntime({index:{templates:{spark}},onBirth:p=>{p.velocityAccum=vector;}});
    const p=fx.emitParticle('spark',{axisRotate:[-71.5,24.25,31.125]});
    const move=p.move;
    fx.step(1/60);
    assert.equal(p.move,move);
    assert.equal(p.velocityAccum,vector);
    return {move,position:p.position,trace:p.tracePosition,accum:[vector[0],vector[1],vector[2]]};
  }
  function* custom(){yield 9;yield -6;yield .5;}
  for(const makeVector of [
    ()=>[-0,0,-0],()=>[1e-20,-Math.PI,.25],()=>new Float32Array([3,-4,9]),
    ()=>({length:3,fill:Array.prototype.fill,[Symbol.iterator]:custom}),
    ()=>Object.assign([1,2,3],{[Symbol.iterator]:custom}),
  ])assert.deepEqual(run(runtime,makeVector),run(previous,makeVector));
});
