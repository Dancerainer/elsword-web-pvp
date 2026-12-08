import http from 'node:http';
import path from 'node:path';
import {readFile,writeFile,rename,mkdir,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {PROFESSION_IDS,normalizeProfessionId} from '../../packages/professions/catalog.mjs';
import {getProfessionProfile,getProfessionPreset} from '../../packages/professions/profiles.mjs';
import {costumeCharacter,normalizeCostumeId,normalizeCostumePreferences} from '../../packages/professions/costumes.mjs';
import {normalizeNickname} from '../../packages/online/nickname.mjs';
import {MAP_NAMES,DEFAULT_SCENE_ID} from '../../packages/online/map-pool.mjs';
import {createSkillPreferencesStore} from './skill-preferences.mjs';
import {createKeyPreferencesStore} from './key-preferences.mjs';
import {canonicalAssetRequest} from './asset-path-aliases.mjs';
import {StaticResourceCache} from './static-resource-cache.mjs';
import {createAssetVersionInventory} from './asset-versions.mjs';

const flags=Object.fromEntries(PROFESSION_IDS.map(id=>[id,true]));
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.ogg':'audio/ogg','.wav':'audio/wav','.ttf':'font/ttf','.glb':'model/gltf-binary'};
function send(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
async function body(req){
  let text='';
  for await(const chunk of req){text+=chunk;if(text.length>32768)throw RangeError('Request too large');}
  return JSON.parse(text);
}
export async function createOfflinePractice({root,assetRoot,profileDir,inventory,returnOrigin}){
  const version=createHash('sha256').update(await readFile(path.join(root,'dist/game.js'))).digest('hex');
  const files=inventory??(await createAssetVersionInventory(assetRoot,new StaticResourceCache())()).files;
  if(!files['native/manifest.json']||!files['scene/'+DEFAULT_SCENE_ID+'/manifest.json'])throw Error('Full practice resources are missing');
  const maps=Object.entries(MAP_NAMES).filter(([id])=>files['scene/'+id+'/manifest.json']).map(([id,name])=>({id,name,enabled:true,modes:[]}));
  const username='offline-player';
  const preferences=path.join(profileDir,'profile.json');
  let state={professionId:'RF',nickname:'Player',costumes:{}};
  await mkdir(profileDir,{recursive:true});
  try{const saved=JSON.parse(await readFile(preferences,'utf8'));state={professionId:normalizeProfessionId(saved.professionId),nickname:normalizeNickname(saved.nickname),costumes:normalizeCostumePreferences(saved.costumes)};}
  catch(error){if(error.code!=='ENOENT')throw error;}
  let writes=Promise.resolve();
  function update(change){
    const write=writes.then(async()=>{
      const next=change(state),temporary=preferences+'.'+randomUUID()+'.tmp';
      await writeFile(temporary,JSON.stringify(next));await rename(temporary,preferences);state=next;
    });
    writes=write.catch(()=>{});return write;
  }
  const keys=createKeyPreferencesStore({accountRoot:profileDir});
  const skills=new Map();
  function skillStore(id){
    if(!skills.has(id))skills.set(id,createSkillPreferencesStore({accountRoot:profileDir,professionId:id,profile:getProfessionProfile(id),preset:getProfessionPreset(id)}));
    return skills.get(id);
  }
  const session=()=>({...state,username,role:'player',offlinePractice:true,localResourceClient:true,buildVersion:version,professions:flags,professionFlags:flags,traceExport:'download',online:{queued:false}});
  const server=http.createServer(async(req,res)=>{
    const origin='http://127.0.0.1:'+server.address().port;
    if(req.headers.host!==new URL(origin).host || (req.headers.origin && req.headers.origin!==origin) ||
      (req.headers['sec-fetch-site']==='cross-site' && !(req.method==='GET' && req.headers['sec-fetch-mode']==='navigate' && req.url==='/')))
      return send(res,403,{error:'local-origin-required'});
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; connect-src 'self' data: blob:; script-src 'self' blob: 'unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'");
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    try{
      const url=new URL(req.url,origin),p=decodeURIComponent(url.pathname),method=req.method;
      if(method==='GET' && p==='/'){
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
        return res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline practice</title><link rel="stylesheet" href="/game/game.css?v='+version+'"></head><body><div id="app"></div><script type="module" src="/game/game.js?v='+version+'"></script></body></html>');
      }
      if(method==='GET' && p==='/exit'){
        if(returnOrigin){res.writeHead(303,{Location:returnOrigin+'/'});return res.end();}
        res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Offline practice closed.');
      }
      if(method==='GET' && p==='/api/session')return send(res,200,session());
      if(method==='GET' && p==='/api/asset-versions')return send(res,200,{schemaVersion:1,files});
      if(method==='GET' && p==='/api/practice/maps')return send(res,200,{maps,defaultSceneId:DEFAULT_SCENE_ID});
      if(p==='/api/key-preferences' && ['GET','PUT'].includes(method))
        return send(res,200,{preferences:method==='GET'?await keys.load(username):await keys.save(username,await body(req))});
      if(p==='/api/skill-preferences' && ['GET','PUT'].includes(method)){
        const data=method==='PUT'?await body(req):null,id=normalizeProfessionId(data?.professionId??url.searchParams.get('professionId')??state.professionId);
        const store=skillStore(id);
        return send(res,200,{professionId:id,preferences:data?await store.save(username,data):await store.load(username)});
      }
      if(method==='POST' && p==='/api/preferences/profession'){
        const id=normalizeProfessionId((await body(req)).professionId);
        await update(s=>({...s,professionId:id}));return send(res,200,session());
      }
      if(method==='POST' && p==='/api/preferences/costume'){
        const data=await body(req),key=costumeCharacter(data.professionId),id=normalizeCostumeId(data.costumeId);
        await update(s=>({...s,costumes:{...s.costumes,[key]:id}}));return send(res,200,session());
      }
      if(method==='PUT' && p==='/api/nickname-preferences'){
        const nickname=normalizeNickname((await body(req)).nickname);
        await update(s=>({...s,nickname}));return send(res,200,{nickname});
      }
      if(!['HEAD','GET'].includes(method))return send(res,405,{error:'offline-practice-only'});
      let file;
      if(p.startsWith('/assets/')){
        const key=canonicalAssetRequest(p.slice(8));
        if(!Object.hasOwn(files,key)||key.split('/').some(part=>!part||part==='.'||part==='..'||/[\\:\0]/.test(part)))return send(res,404,{error:'unknown-asset'});
        file=path.join(assetRoot,key);
      }else if(/^\/game\/[\w.-]+\.(js|css)$/.test(p))file=path.join(root,'dist',p.slice(6));
      else return send(res,404,{error:'offline-practice-only'});
      const info=await stat(file);
      res.writeHead(200,{'Content-Length':info.size,'Content-Type':mime[path.extname(file)]??'application/octet-stream'});
      if(method==='HEAD')return res.end();
      await pipeline(createReadStream(file),res);
    }catch(error){if(!res.headersSent)send(res,error.code==='ENOENT'?404:400,{error:'invalid-offline-request'});else res.destroy();}
  });
  return {server,close:async()=>{server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));await writes;}};
}
