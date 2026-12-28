// Browser presentation choices only. Never read by the combat executor.
export const RENDER_QUALITY_MODES=Object.freeze({
  auto:{label:'Auto',pixelRatio:1,pixels:1600000},
  performance:{label:'Performance',pixelRatio:.8,pixels:1000000},
  sharp:{label:'Sharp',pixelRatio:2,pixels:4000000},
});
const storageKey='elsword-render-quality-v1';
export const TARGET_RENDER_FPS=80;
const budgetMs=1000/TARGET_RENDER_FPS;
export function renderPixelRatio({width,height,devicePixelRatio=1,mode='auto',scale=1}){
  const settings=RENDER_QUALITY_MODES[mode];if(!settings)throw new RangeError('Unknown render quality');
  if(!(width>0&&height>0))return 1;
  const device=Number.isFinite(devicePixelRatio)&&devicePixelRatio>0?devicePixelRatio:1;
  return Math.min(device,settings.pixelRatio,Math.sqrt(settings.pixels/(width*height)))*Math.max(.65,Math.min(1,scale));
}
export function createRenderQuality({storage,onChange=()=>{}}={}){
  let mode='auto';try{const saved=storage?.getItem(storageKey);if(Object.hasOwn(RENDER_QUALITY_MODES,saved))mode=saved;}catch{}
  let scale=1,fastWindows=0,changes=0,highRefresh=false,lockedWindows=0;
  let samples=0,fast=0,misses=0,late=0,stalls=0,busy=0,headroom=0,elapsed=0;
  let measuredFps=null,overBudgetFraction=null;
  function clearWindow(){samples=fast=misses=late=stalls=busy=headroom=elapsed=0;}
  function reset(){clearWindow();fastWindows=lockedWindows=0;highRefresh=false;measuredFps=overBudgetFraction=null;}
  return {
    get mode(){return mode;},
    setMode(next){
      if(!Object.hasOwn(RENDER_QUALITY_MODES,next))throw new RangeError('Unknown render quality');
      mode=next;scale=1;reset();try{storage?.setItem(storageKey,mode);}catch{}onChange();
    },
    pixelRatio(size){return renderPixelRatio({...size,mode,scale});},
    // Windows and hysteresis avoid reallocating the backbuffer for single
    // shader/GC spikes. Background, paused and loading time cannot lower quality.
    sample(frameMs,{active=true,workMs=0}={}){
      if(!active||!Number.isFinite(frameMs)||frameMs<=0||frameMs>250){reset();return;}
      // RAF may be locked to a 60/75 Hz display. Infer high refresh only
      // from repeated fast frames. The current callback's synchronous work
      // also exposes pressure when every RAF has already missed a refresh.
      samples++;elapsed+=frameMs;
      if(frameMs<budgetMs-.5)fast++;
      if(frameMs>budgetMs)misses++;
      if(frameMs>budgetMs+.5)late++;
      if(frameMs>21)stalls++;
      if(workMs>budgetMs)busy++;
      if(workMs<budgetMs-2&&frameMs<17.5)headroom++;
      if(samples<120)return;
      if(fast>=12)highRefresh=true;
      // Moving a focused window to a slower display may not cause a blur.
      // Two windows at a steady lower cadence with cheap callbacks are
      // stronger evidence than an old burst of high-refresh frames.
      lockedWindows=fast===0&&headroom>=114&&late>=114?lockedWindows+1:0;
      if(lockedWindows>=2)highRefresh=false;
      measuredFps=Math.round(samples*10000/elapsed)/10;
      overBudgetFraction=misses/samples;
      const overloaded=busy>12||stalls>12||(highRefresh&&late>12);
      const spare=headroom>=108&&(!highRefresh||fast>=108);
      // On a 144 Hz panel one missed refresh is 13.89 ms. A run of
      // occasional misses can still average well over 100 FPS. Try one
      // reduction there, but reserve further detail loss for real pressure.
      const floor=elapsed<=samples*budgetMs*.8 ? .9 : .65;
      clearWindow();
      if(mode!=='auto')return;
      let next=scale;
      if(overloaded){fastWindows=0;next=Math.min(scale,Math.max(floor,scale-.1));}
      else if(spare){if(++fastWindows>=5){next=Math.min(1,scale+.05);fastWindows=0;}}
      else fastWindows=0;
      next=Math.round(next*100)/100;
      if(next!==scale){scale=next;changes++;onChange();}
    },
    proof:()=>({mode,scale,changes,pixelBudget:RENDER_QUALITY_MODES[mode].pixels,
      targetFps:TARGET_RENDER_FPS,measuredFps,overBudgetFraction,highRefresh}),
  };
}

// Changing the drawing buffer clears it immediately. A quality change or a
// ResizeObserver callback can arrive after drawing but before composition.
// Coalesce requests and resize only when we are about to redraw the scene.
export function createArenaRenderer({canvas,engine,scene,storage}){
  let pending=true;
  function requestResize(){pending=true;}
  const quality=createRenderQuality({storage,onChange:requestResize});

  function renderScene(){
    if(pending){
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(width>0&&height>0){
        const ratio=quality.pixelRatio({width,height,devicePixelRatio:globalThis.devicePixelRatio});
        // Babylon also calls resize() when the scaling level stays the same.
        engine.setHardwareScalingLevel(1/ratio);
        pending=false;
      }
    }
    scene.render();
  }
  return {quality,requestResize,renderScene};
}
