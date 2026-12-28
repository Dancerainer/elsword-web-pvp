import test from 'node:test';
import assert from 'node:assert/strict';
import {createArenaRenderer,createRenderQuality,renderPixelRatio} from '../../apps/web/render-quality.mjs';

test('automatic pixel budget bounds high DPI and large windows without changing CSS size',()=>{
  const size={width:1920,height:1080,devicePixelRatio:2};
  const ratio=renderPixelRatio(size);assert.ok(ratio<=1);assert.ok(size.width*size.height*ratio*ratio<=1600001);
  assert.ok(renderPixelRatio({...size,mode:'performance'})<ratio);
  assert.ok(renderPixelRatio({...size,mode:'sharp'})>ratio);
  assert.equal(renderPixelRatio({width:800,height:600,devicePixelRatio:1}),1);
  assert.equal(renderPixelRatio({width:0,height:0}),1);
});

test('adaptive resolution ignores isolated spikes and paused/background gaps, degrades gradually and recovers slowly',()=>{
  let changes=0;const q=createRenderQuality({onChange:()=>changes++});
  const run=(n,ms,active=true)=>{for(let i=0;i<n;i++)q.sample(ms,{active});};
  run(119,16);run(1,100);assert.equal(changes,0);
  run(120,30);assert.equal(q.proof().scale,.9);assert.equal(changes,1);
  run(600,1000);run(600,30,false);assert.equal(q.proof().scale,.9);
  run(599,16);assert.equal(q.proof().scale,.9);run(1,16);assert.equal(q.proof().scale,.95);
  run(1200,30);assert.equal(q.proof().scale,.65);run(12000,16);assert.equal(q.proof().scale,1);
});

test('explicit quality persists, stays fixed under load, and denied storage remains usable',()=>{
  let saved;const storage={getItem:()=>saved,setItem:(_key,value)=>{saved=value;}};
  const q=createRenderQuality({storage});q.setMode('performance');assert.equal(saved,'performance');
  for(let i=0;i<1000;i++)q.sample(60);assert.equal(q.proof().scale,1);
  assert.equal(createRenderQuality({storage}).mode,'performance');
  assert.throws(()=>q.setMode('invalid'),/quality/);
  const denied=createRenderQuality({storage:{getItem(){throw Error();},setItem(){throw Error();}}});
  denied.setMode('sharp');assert.equal(denied.mode,'sharp');
});

test('80 fps budget responds to missed refreshes and heavy callbacks without punishing a locked display',()=>{
  const quality=createRenderQuality();
  function sample(n,interval,workMs){
    for(let i=0;i<n;i++)quality.sample(interval,{workMs});
  }
  sample(120,1000/60,4);sample(120,1000/75,5);
  assert.equal(quality.proof().scale,1);
  sample(120,1000/80,10);
  assert.equal(quality.proof().targetFps,80);
  assert.equal(quality.proof().measuredFps,80);
  assert.equal(quality.proof().scale,1);
  sample(120,1000/60,13);
  assert.equal(quality.proof().scale,.9);
  sample(90,1000/144,6);sample(30,2000/144,9);
  assert.equal(quality.proof().scale,.9);
  assert.equal(quality.proof().overBudgetFraction,.25);
  sample(120,2000/144,9);
  assert.equal(quality.proof().scale,.8);
  sample(600,1000/120,7);
  assert.equal(quality.proof().scale,.85);
  quality.sample(16,{active:false});
  assert.equal(quality.proof().highRefresh,false);
  assert.equal(quality.proof().measuredFps,null);
  sample(120,1000/60,5);
  assert.equal(quality.proof().scale,.85);
});

test('repeated missed refreshes at 115 FPS preserve detail, deep reductions require pressure',()=>{
  const q=createRenderQuality();
  const run=(n,frameMs,workMs)=>{for(let i=0;i<n;i++)q.sample(frameMs,{workMs});};
  for(let i=0;i<8;i++){run(90,1000/144,6);run(30,2000/144,9);}
  assert.equal(q.proof().measuredFps,115.2);
  assert.equal(q.proof().scale,.9);
  run(480,2000/144,13);
  assert.equal(q.proof().scale,.65);
  run(90,1000/144,6);run(30,2000/144,9);
  assert.equal(q.proof().scale,.65,'no sudden upscale under uneven pacing');
});

test('moving to a 60 or 75 Hz display while focused releases high refresh pressure',()=>{
  for(const hz of [60,75]){
    const q=createRenderQuality();
    for(let i=0;i<120;i++)q.sample(1000/144,{workMs:5});
    assert.equal(q.proof().highRefresh,true);
    for(let i=0;i<1320;i++)q.sample(1000/hz,{workMs:5});
    assert.equal(q.proof().highRefresh,false);
    assert.equal(q.proof().changes,3);
    assert.equal(q.proof().scale,1);
  }
});

function arena(){
  const canvas={clientWidth:1280,clientHeight:623};
  const surface={frame:0,draws:0,sizes:[]};
  // Resizing the WebGL drawing buffer invalidates the previously drawn color.
  const engine={setHardwareScalingLevel(level){
    surface.sizes.push([Math.floor(canvas.clientWidth/level),Math.floor(canvas.clientHeight/level)]);
    surface.frame=0;
  }};
  const scene={render(){surface.frame=++surface.draws;}};
  return {...createArenaRenderer({canvas,engine,scene}),canvas,surface};
}

test('automatic resolution changes preserve the submitted frame until the next draw',()=>{
  const {quality,surface,renderScene}=arena();
  renderScene();
  for(const [n,ms,scale] of [[120,30,.9],[600,16,.95]]){
    for(let i=0;i<n;i++){
      const last=surface.frame;
      quality.sample(ms);
      assert.equal(surface.frame,last);
      renderScene();
      assert.equal(surface.frame,last+1);
    }
    assert.equal(quality.proof().scale,scale);
  }
  assert.deepEqual(surface.sizes,[[1280,623],[1152,560],[1216,591]]);
  assert.equal(surface.draws,721);
});

test('manual quality and observed resizes coalesce using the last visible size',()=>{
  const {quality,canvas,surface,requestResize,renderScene}=arena();
  renderScene();
  quality.setMode('sharp');
  requestResize();
  quality.setMode('performance');
  canvas.clientWidth=0;
  requestResize();
  assert.equal(surface.frame,1);
  renderScene();
  assert.equal(surface.sizes.length,1);
  canvas.clientWidth=1000;
  renderScene();
  assert.deepEqual(surface.sizes,[[1280,623],[800,498]]);
  canvas.clientHeight=600;
  requestResize();
  requestResize();
  assert.equal(surface.frame,3);
  renderScene();
  renderScene();
  assert.equal(surface.frame,5);
  assert.deepEqual(surface.sizes,[[1280,623],[800,498],[800,480]]);
});
