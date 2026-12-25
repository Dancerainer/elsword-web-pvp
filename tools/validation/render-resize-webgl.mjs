// Optional browser regression. Uses only a clear color, no game assets or server.
// Set WEB_PVP_PLAYWRIGHT to an existing Playwright module and WEB_PVP_BROWSER
// to a Chromium executable. Readback is confined to this diagnostic fixture.
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const playwright=process.env.WEB_PVP_PLAYWRIGHT;
const {chromium}=await import(playwright?pathToFileURL(playwright).href:'playwright');
const resolveDir=fileURLToPath(new URL('../../',import.meta.url));
const source=`
import {createArenaRenderer,createRenderQuality} from './apps/web/render-quality.mjs';
import {Engine} from '@babylonjs/core/Engines/engine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {Color4} from '@babylonjs/core/Maths/math.color.js';

window.checkResize=async immediate=>{
  const canvas=document.querySelector('canvas');
  const engine=new Engine(canvas,true,{alpha:false,preserveDrawingBuffer:false,stencil:true,antialias:true});
  const scene=new Scene(engine);
  scene.clearColor=new Color4(.2,.6,.8,1);
  new FreeCamera('eye',new Vector3(0,0,-10),scene);
  const gl=canvas.getContext('webgl2');
  if(!gl)throw Error('WebGL2 required');

  // Negative control reproduces the old post-render invalidation.
  function resizeNow(){
    const ratio=quality.pixelRatio({width:canvas.clientWidth,height:canvas.clientHeight,devicePixelRatio});
    engine.setHardwareScalingLevel(1/ratio);
    engine.resize();
  }
  const {quality,requestResize,renderScene}=immediate
    ? {quality:createRenderQuality({onChange:resizeNow}),requestResize:resizeNow,renderScene:()=>scene.render()}
    : createArenaRenderer({canvas,engine,scene});
  function read(){
    const pixel=new Uint8Array(4);
    gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    return [gl.drawingBufferWidth,gl.drawingBufferHeight,...pixel.slice(0,3)];
  }
  function sample(n,ms){for(let i=0;i<n;i++)quality.sample(ms);}
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const rows=[];
  for(const [name,act] of [
    ['down',()=>sample(120,30)],
    ['recover',()=>sample(600,16)],
    ['manual',()=>quality.setMode('performance')],
  ]){
    await frame();
    renderScene();
    const before=read();
    act();
    const after=read();
    await frame();
    renderScene();
    rows.push({name,before,after,next:read()});
  }
  await frame();
  renderScene();
  const before=read();
  const after=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Missing resize notification')),3000);
    const observer=new ResizeObserver(()=>{
      if(canvas.clientWidth!==400)return;
      clearTimeout(timeout);
      observer.disconnect();
      requestResize();
      resolve(read());
    });
    observer.observe(canvas);
    canvas.style.width='400px';
  });
  await frame();
  renderScene();
  rows.push({name:'observer',before,after,next:read()});
  const result={immediate,version:Engine.Version,rows,error:gl.getError()};
  scene.dispose();
  engine.dispose();
  return result;
};
`;
const bundle=await build({stdin:{contents:source,resolveDir},bundle:true,write:false,format:'iife'});
const browser=await chromium.launch({headless:true,executablePath:process.env.WEB_PVP_BROWSER});
try{
  for(const immediate of [true,false]){
    const page=await browser.newPage({viewport:{width:640,height:360},deviceScaleFactor:1});
    await page.setContent('<canvas style="display:block;width:320px;height:180px"></canvas>');
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const result=await page.evaluate(mode=>window.checkResize(mode),immediate);
    console.log(JSON.stringify({browser:browser.version(),...result}));
    assert.equal(result.error,0);
    assert.deepEqual(result.rows.map(row=>row.next.slice(0,2)),[[288,162],[304,171],[256,144],[320,144]]);
    for(const {name,before,after,next} of result.rows){
      for(const pixel of [before,next])assert.deepEqual(pixel.slice(2),[51,153,204],name);
      assert.deepEqual(after,immediate?[...next.slice(0,2),0,0,0]:before,name);
    }
    await page.close();
  }
}finally{await browser.close();}
