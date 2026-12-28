import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix,MeshBuilder,NullEngine,Plane,RawTexture,Scene,ShaderMaterial,Vector3} from '@babylonjs/core';
import {createRigidNativeEffectMaterialPool} from '../../apps/web/rigid-native-effect-material-v78.mjs';

// Use Babylon's unmodified binder in a separate scene as the reference. Only
// the GPU calls are recorded. Copy mutable uniforms at the time of each call.
const stockBind=ShaderMaterial.prototype.bindForSubMesh;
function exercise(stock,{textured=true,clips=false,formation=false,extra=false,identity=false}={}){
  const engine=new NullEngine(),scene=new Scene(engine);
  engine._webGLVersion=2;
  assert.equal(engine.webGLVersion,2);
  const pool=createRigidNativeEffectMaterialPool({scene,formationLayers:formation});
  const calls=[],frames=[];
  try{
    scene.setTransformMatrix(Matrix.Translation(0,3,-1),Matrix.Scaling(2,4,1));
    const texture=textured?RawTexture.CreateRGBATexture(new Uint8Array([255,64,128,255]),1,1,scene):null;
    // Changing the identity bit invalidates Babylon's UV defines during bind.
    if(texture){texture.uOffset=identity?0:.125;texture.getInternalTexture().isReady=true;}
    const source={albedoTexture:texture};
    const meshes=['first','second'].map(name=>MeshBuilder.CreatePlane(name,{},scene));
    const owners=meshes.map(mesh=>pool.acquire(source,[mesh])),material=owners[0].material;
    assert.ok(material===owners[1].material);
    assert.ok(material._storeEffectOnSubMeshes);
    if(!stock)assert.notEqual(material.bindForSubMesh,stockBind,'the private WebGL2 binder must be installed');
    const subs=meshes.map(mesh=>mesh.subMeshes[0]);
    const effects=['A','B'].map(id=>{
      const effect={id,getEngine:()=>engine,isReady:()=>true,dispose(){}};
      for(const method of ['setFloat','setFloat2','setFloat4','setInt','setVector3','setMatrix','setMatrices','setFloatArray2','setFloatArray4']){
        effect[method]=(key,...args)=>{
          const data=args.map(v=>typeof v==='number'?v:Array.from(v.asArray?.()??v));
          calls.push([id,method,key,...data]);
          return effect;
        };
      }
      effect.setTexture=(key,value)=>{
        assert.ok(texture&&value===texture);
        calls.push([id,'setTexture',key]);
        return effect;
      };
      return effect;
    });
    for(const [i,mesh] of meshes.entries()){
      mesh.material=material;
      mesh.visibility=.75;
      owners[i].color.setColor(i?[.5,1,.25,.125]:[1,.25,.125,.875]);
      owners[i].uv.setUV(i?[-.25,.5]:[.125,-.5]);
    }
    if(clips){
      for(let i=1;i<=6;i++)scene['clipPlane'+(i===1?'':i)]=new Plane(i,1,-i,i+.25);
      material.clipPlane3=new Plane(-1,2,3,-8);
    }
    // Let Babylon populate the six clip uniforms and the real per-submesh
    // DrawWrappers. Only shader creation is replaced in this NullEngine.
    engine.createEffect=()=>effects[0];
    for(const [i,mesh] of meshes.entries()){
      assert.equal(material.isReady(mesh,false,subs[i]),true);
      assert.ok(subs[i].effect===effects[0]);
      subs[i]._drawWrapper._forceRebindOnNextCall=i===0;
    }
    assert.equal(material.options.uniforms.filter(name=>name.startsWith('vClipPlane')).length,6);
    let scans=0;
    material._ints=new Proxy(material._ints,{ownKeys(target){scans++;return Reflect.ownKeys(target);}});
    material.onBindObservable.add(mesh=>{
      calls.push([material.getEffect()?.id,'onBind',mesh.name,scene._cachedVisibility,
        scene._cachedEffect?.id,mesh.subMeshes[0]._drawWrapper._forceRebindOnNextCall]);
    });
    function draw(index){
      const mesh=meshes[index],sub=subs[index],world=Matrix.Translation(index,frames.length,5);
      const result=stock?stockBind.call(material,world,mesh,sub):material.bindForSubMesh(world,mesh,sub);
      assert.ok(result===undefined);
      assert.ok(material._activeEffect===sub.effect);
      assert.ok(material.getEffect()===sub.effect);
      const cacheCleared=identity&&frames.length===1;
      assert.ok(scene.getCachedMaterial()===(cacheCleared?null:material),'material cache after draw '+frames.length);
      assert.ok(scene._cachedEffect===sub.effect);
      assert.equal(scene._cachedVisibility,cacheCleared?null:mesh.visibility);
      assert.equal(sub._drawWrapper._forceRebindOnNextCall,false);
      frames.push(calls.splice(0));
    }
    draw(0);
    if(texture){
      texture.uOffset=.25;
      texture.getInternalTexture()._useSRGBBuffer=true;
    }
    draw(1); // Same shader, pass and visibility. Only per-view data changes.
    owners[0].color.setColor([.25,.75,1,.5]);
    draw(0);
    meshes[1].visibility=.25;
    draw(1); // Visibility invalidates the cached material.
    if(clips)scene.clipPlane6.d=-13;
    subs[1]._drawWrapper._forceRebindOnNextCall=true;
    draw(1);
    subs[1].setEffect(effects[1]);
    subs[1]._drawWrapper._forceRebindOnNextCall=false;
    draw(1); // Same owner, distinct DrawWrapper effect.
    if(stock)assert.ok(scans>0);
    else assert.equal(scans,0,'ordinary rigid draws should not scan the empty uniform tables');
    if(extra){
      material.setVector3('extraDirection',new Vector3(.5,2,-4));
      material.setInt('extraIndex',17);
      scene.resetCachedMaterial();
      scans=0;
      draw(1);
      draw(0);
      assert.ok(scans>0,'custom uniforms restore Babylon table traversal');
    }
    return frames;
  }finally{
    pool.dispose();scene.dispose();engine.dispose();
  }
}

function compare(options){
  const reference=exercise(true,options),actual=exercise(false,options);
  assert.deepEqual(actual,reference);
  return actual;
}
const data=(frame,key)=>frame.filter(call=>call[2]===key).map(call=>call.slice(3));

test('rigid WebGL2 binding preserves cached draws, visibility, owner uniforms and effect changes',()=>{
  const frames=compare({});
  assert.deepEqual(frames.map(f=>data(f,'viewProjection').length),[1,0,0,1,1,1]);
  assert.deepEqual(frames.map(f=>data(f,'nativeTexture').length),[1,0,0,1,1,1]);
  assert.deepEqual(frames.map(f=>f.find(c=>c[1]==='onBind').slice(0,3)),[
    ['A','onBind','first'],['A','onBind','second'],['A','onBind','first'],
    ['A','onBind','second'],['A','onBind','second'],['B','onBind','second'],
  ]);
  for(const frame of frames)assert.equal(data(frame,'world').length,1);
  assert.deepEqual(data(frames[1],'nativeEffectColor'),[[.5,1,.25,.125]]);
  assert.deepEqual(data(frames[2],'nativeEffectColor'),[[.25,.75,1,.5]]);
  assert.deepEqual(data(frames[1],'nativeUVOffset'),[[-.25,.5]]);
  assert.deepEqual(data(frames[1],'nativeHardwareSRGB'),[[1]]);
  assert.notDeepEqual(data(frames[0],'nativeTextureMatrix').at(-1),data(frames[1],'nativeTextureMatrix').at(-1));
});

test('changing an identity texture matrix preserves stock cache invalidation and rebinds the next draw',()=>{
  const frames=compare({identity:true});
  assert.deepEqual(frames.map(f=>data(f,'viewProjection').length),[1,0,1,1,1,1]);
  assert.notDeepEqual(data(frames[0],'nativeTextureMatrix').at(-1),data(frames[1],'nativeTextureMatrix').at(-1));
});

test('all six clip planes use material precedence and refresh their equations on a forced bind',()=>{
  const frames=compare({clips:true});
  const planes=frame=>frame.filter(c=>c[2].startsWith('vClipPlane')).map(c=>c.slice(2));
  assert.deepEqual(planes(frames[0]),[
    ['vClipPlane',1,1,-1,1.25],['vClipPlane2',2,1,-2,2.25],['vClipPlane3',-1,2,3,-8],
    ['vClipPlane4',4,1,-4,4.25],['vClipPlane5',5,1,-5,5.25],['vClipPlane6',6,1,-6,6.25],
  ]);
  assert.deepEqual(planes(frames[1]),[]);
  assert.deepEqual(planes(frames[4]).at(-1),['vClipPlane6',6,1,-6,-13]);
});

test('a private untextured shader can gain unrelated uniforms after its first cached draws',()=>{
  const frames=compare({textured:false,extra:true});
  assert.ok(frames.every(f=>!f.some(c=>c[1]==='setTexture')));
  for(const frame of frames.slice(-2)){
    assert.deepEqual(data(frame,'extraIndex'),[[17]]);
    assert.deepEqual(data(frame,'extraDirection'),[[[.5,2,-4]]]);
  }
});

test('cached formation draws upload each mesh’s own colour and UV palette',()=>{
  const frames=compare({formation:true});
  assert.deepEqual(data(frames[1],'formationColors')[0][0].slice(0,4),[.5,1,.25,.125]);
  assert.deepEqual(data(frames[1],'formationOffsets')[0][0].slice(0,2),[-.25,.5]);
  assert.deepEqual(data(frames[2],'formationColors')[0][0].slice(0,4),[.25,.75,1,.5]);
});
