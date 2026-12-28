/** Exact equivalence to the public JS implementation in c64cb8a.
 * This is not an original-client execution or a new native pose golden. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sampleChannelToRef,nativeQuaternionNlerpToRef} from '../../tools/assets/character/sample_pose.mjs';
import {sampleChannelToRef as beforeSample,nativeQuaternionNlerpToRef as beforeQuaternion} from './pose-sampling-allocation-reference-20261018.mjs';

const fixture=new URL('./pose-sampling-allocation-reference-20261018.mjs',import.meta.url);
const quaternionCases=[
 [0,0,0,0],[-0,+0,-0,+0],[0,0,0,1],[-0,0,0,-1],[1,2,3,4],[-1,-2,-3,-4],
 [Number.MIN_VALUE,0,0,0],[-Number.MIN_VALUE,Number.MIN_VALUE,0,-0],
 [Number.MIN_VALUE,Number.MIN_VALUE,Number.MIN_VALUE,Number.MIN_VALUE],
 [1e-300,2e-300,-3e-300,4e-300],[1e300,2e300,-3e300,4e300],
 [Number.MAX_VALUE,0,-0,0],[Number.MAX_VALUE,Number.MAX_VALUE,Number.MAX_VALUE,Number.MAX_VALUE],
 [Number.MIN_VALUE,Number.MAX_VALUE,0,1],[NaN,0,0,1],[Infinity,0,0,1],[-Infinity,0,0,1],
];
const weights=[-0,0,Number.MIN_VALUE,.125,.5,.875,1-Number.EPSILON,1,-Number.MIN_VALUE,1+Number.EPSILON,NaN,Infinity,-Infinity];
function capture(run,length=4){
 const out=new Float64Array(Array.from({length},(_,i)=>13+i));
 try{assert.equal(run(out),out);return {values:[...out],error:null};}
 catch(error){return {values:[...out],error:{name:error.name,message:error.message}};}
}
function identical(actual,expected,context){
 assert.deepEqual(actual.error,expected.error,context+' rejection');
 assert.equal(actual.values.length,expected.values.length,context+' width');
 for(let i=0;i<actual.values.length;i++)assert.ok(Object.is(actual.values[i],expected.values[i]),context+' component '+i+' exact value/sign');
}

test('reference preserves the pre-optimization public sampler',()=>{
 const lf=readFileSync(fixture,'utf8').replaceAll('\r\n','\n');
 assert.equal(createHash('sha256').update(lf).digest('hex'),'9cbf2e456128ae8840312cc3e66092893c29e406daf204e9019ad1f3178b7260');
});

test('quaternion scalar validation preserves exact results and rejections at numeric extremes',()=>{
 for(let leftIndex=0;leftIndex<quaternionCases.length;leftIndex++)for(let rightIndex=0;rightIndex<quaternionCases.length;rightIndex++)for(const weight of weights){
  const left=quaternionCases[leftIndex],right=quaternionCases[rightIndex];
  identical(capture(out=>nativeQuaternionNlerpToRef(left,right,weight,out)),capture(out=>beforeQuaternion(left,right,weight,out)),`${leftIndex}/${rightIndex}/${weight}`);
 }
});

test('quaternion typed inputs, input/output aliases and malformed widths preserve behavior',()=>{
 for(const left of quaternionCases)for(const right of [quaternionCases[2],quaternionCases[5],quaternionCases[8]])for(const weight of [0,.5,1])for(const alias of ['left','right']){
  const a=Float64Array.from(left),b=Float64Array.from(right),oldA=Float64Array.from(left),oldB=Float64Array.from(right);
  const out=alias==='left'?a:b,oldOut=alias==='left'?oldA:oldB;
  const invoke=(run,x,y,target)=>{try{return {values:[...run(x,y,weight,target)],error:null};}catch(error){return {values:[...target],error:{name:error.name,message:error.message}};}};
  identical(invoke(nativeQuaternionNlerpToRef,a,b,out),invoke(beforeQuaternion,oldA,oldB,oldOut),alias+'/'+weight);
 }
 for(const [left,right,width] of [[[1,2,3],[0,0,0,1],4],[[0,0,0,1],null,4],[[0,0,0,1],[0,0,0,1],3]])
  identical(capture(out=>nativeQuaternionNlerpToRef(left,right,.5,out),width),capture(out=>beforeQuaternion(left,right,.5,out),width),'malformed');
});

test('packed/unpacked channel scalar validation preserves duplicate boundaries, raw exact keys and interpolation',()=>{
 const times=[0,.2,.2,1],testTimes=[-Infinity,-1,-0,0,Number.MIN_VALUE,.1,.2,.5,1,2,Infinity,NaN];
 const rotationRows=[quaternionCases[1],quaternionCases[7],quaternionCases[5],quaternionCases[14]];
 const vectorRows=[[0,-0,1],[Number.MIN_VALUE,-Number.MIN_VALUE,3],[4,5,6],[Number.MAX_VALUE,NaN,Infinity]];
 for(const quaternion of [false,true])for(const packed of [false,true]){
  const rows=quaternion?rotationRows:vectorRows,width=quaternion?4:3;
  const channel=packed?{times:Float64Array.from(times),values:Float64Array.from(rows.flat()),stride:width}:{times,values:rows};
  for(const time of testTimes)identical(capture(out=>sampleChannelToRef(channel,time,quaternion,out),width),capture(out=>beforeSample(channel,time,quaternion,out),width),quaternion+'/'+packed+'/'+time);
 }
});

test('packed quaternion extreme rows retain exact-key bypass and sign correction',()=>{
 for(const left of quaternionCases)for(const right of quaternionCases)for(const time of [0,.125,.5,.875,1]){
  const channel={times:new Float64Array([0,1]),values:Float64Array.from([...left,...right]),stride:4};
  identical(capture(out=>sampleChannelToRef(channel,time,true,out)),capture(out=>beforeSample(channel,time,true,out)),'packed/'+time);
 }
});

test('invalid stride types, shapes and output widths preserve strict validation',()=>{
 for(const stride of [0,-0,2,5,NaN,Infinity,null,false,true,'3',3n,4n,Symbol('3'),new Number(3),{},undefined]){
  const channel={times:[0],values:[1,2,3],stride};
  identical(capture(out=>sampleChannelToRef(channel,0,false,out),3),capture(out=>beforeSample(channel,0,false,out),3),'stride/'+String(stride));
 }
 for(const channel of [null,{}, {times:[],values:[]},{times:[0],values:[]},{times:[0],values:[[1,2,3]]},{times:[0,1],values:[1,2,3],stride:3}])
  identical(capture(out=>sampleChannelToRef(channel,.5,true,out)),capture(out=>beforeSample(channel,.5,true,out)),'shape');
});
