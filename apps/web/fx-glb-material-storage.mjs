import {Engine,LoadAssetContainerAsync,SceneLoader} from '@babylonjs/core';

// The cache key is the URL, not the referring profession. Any incompatible
// owner, including a relative alias or a costume, excludes the whole file.
export function rigidFxMaterialFiles(professions,costumes){
 const aliases=new Map(),blocked=new Set();
 for(const [id,{base,fxIndex}] of professions){
  function consider(t,privateFx){
   if(typeof t?.glb!=='string'||!t.glb)return;
   let path;try{path=new URL(base+t.glb,'http://profession-assets.local').pathname;}catch{return;}
   if(!/^\/assets\/(mm|de|lp)\/(summons\/apocalypse\/|v32\/|v37\/)?(mutation-)?fx\/meshes\/[^/]+\.glb$/.test(path))return;
   const f=t.fields;
   if(!privateFx||/[\\?#%]/.test(t.glb)||typeof t.name!=='string'||t.name.startsWith('AN_PARTICLE_PRISM_')||
      !f||(f.RenderType??f.MeshRenderType??'RT_REAL_COLOR')!=='RT_REAL_COLOR'||
      !Array.isArray(t.events)||t.events.some(e=>typeof e?.property!=='string'||e.property.toUpperCase()==='TEX0UV'))
     blocked.add(path);
   else aliases.set(base+t.glb,path);
  }
  const add=['LP','MM','DE'].includes(id);
  for(const t of Object.values(fxIndex.templates))consider(t,add);
  for(const t of Object.values(costumes?.templates??{}))consider(t,false);
 }
 const allowed=new Set();
 for(const [key,path] of aliases)if(!blocked.has(path))allowed.add(key);
 return allowed;
}

function equal(a,b){
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
}

// onParsed runs before Babylon constructs a PBRMaterial and Texture wrapper
// per material index. Only change this load's private JSON. Keep all material
// declarations, nodes, primitives, animation targets and binary data intact.
export function shareRigidFxMaterials({json:g,bin}){
 const first=g?.materials?.[0],pbr=first?.pbrMetallicRoughness,image=g?.images?.[0];
 if(!bin||g?.asset?.generator!=='Elsword 2016 RF exporter v1'||g.asset.version!=='2.0'||
    g.extensions||g.extensionsRequired||!equal(g.extensionsUsed,['KHR_materials_unlit'])||g.skins||
    !Array.isArray(g.materials)||g.materials.length<2||!Array.isArray(g.meshes)||g.meshes.length!==g.materials.length||
    g.buffers?.length!==1||!g.buffers[0]||g.buffers[0].uri!=null||
    g.images?.length!==1||!Number.isInteger(image?.bufferView)||image.bufferView<0||!g.bufferViews?.[image.bufferView]||
    image.uri!=null||image.mimeType!=='image/png'||image.extensions||
    !equal(g.textures,[{source:0,sampler:0}])||g.samplers?.length!==1)return;
 if(!equal(first?.extensions,{KHR_materials_unlit:{}})||Object.keys(first).length!==6||!first.name||!first.extras||
    !equal(pbr,{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:1,baseColorTexture:{index:0}})||
    first.alphaMode!=='BLEND'||first.doubleSided!==true||!g.materials.every(m=>equal(m,first)))return;
 if(g.animations!=null&&(!Array.isArray(g.animations)||g.animations.some(a=>!Array.isArray(a?.channels)||a.extensions||
    a.channels.some(c=>c?.extensions||c?.target?.extensions||!['translation','scale','rotation'].includes(c?.target?.path)))))return;
 if(!Array.isArray(g.nodes)||g.nodes.some(n=>!n||n.skin!=null||n.extensions||n.weights))return;
 // Validate the entire mapping before writing anything. Each original
 // primitive must have its own node, mesh and matching material slot.
 const used=new Set();
 for(const n of g.nodes)if(n.mesh!=null){
  if(used.has(n.mesh)||!Number.isInteger(n.mesh)||n.mesh<0||n.mesh>=g.meshes.length)return;
  used.add(n.mesh);
 }
 for(const [i,m] of g.meshes.entries()){
  const p=m?.primitives?.[0];
  if(!used.has(i)||!p||!Array.isArray(m.primitives)||m.primitives.length!==1||m.extensions||m.weights||
     p.material!==i||p.mode!==4||p.targets||p.extensions||
     p.attributes?.POSITION==null||p.attributes.TEXCOORD_0==null||!Object.getOwnPropertyDescriptor(p,'material')?.writable)return;
 }
 for(const m of g.meshes)m.primitives[0].material=0;
}

export function loadProfessionContainer(scene,base,file,files){
 if(!files?.has(base+file)||Engine.Version!=='9.29.0'||!scene.useRightHandedSystem||
    scene.getEngine().isWebGPU||SceneLoader.OnPluginActivatedObservable.hasObservers())
   return SceneLoader.LoadAssetContainerAsync(base,file,scene);
 return LoadAssetContainerAsync(file,scene,{rootUrl:base,pluginOptions:{gltf:{onParsed:shareRigidFxMaterials}}});
}
