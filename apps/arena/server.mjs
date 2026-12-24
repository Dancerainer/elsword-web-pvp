import http from 'node:http';
import {listenOptions} from '../server/environment.mjs';
import {randomBytes} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createMatch,publicMap} from './match.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'};
async function importedPack(assetRoot){
  const folder=path.join(assetRoot,'scene');
  let pointer;
  try{pointer=await readFile(path.join(folder,'local-arena.json'),'utf8');}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
  const {folder:name}=JSON.parse(pointer);
  if(!/^local-arena-[a-zA-Z0-9_-]+$/.test(name))throw Error('Invalid local pack');
  const pack=path.join(folder,name);
  const map=JSON.parse(await readFile(path.join(pack,'map/collision.json')));
  const manifest=JSON.parse(await readFile(path.join(pack,'map/manifest.json')));
  if(map.sceneId!==manifest.sceneId||map.sceneId!=='elder-wally-castle-roof-stage4')throw Error('Invalid roof pack');
  return {pack,map,settings:manifest.worldSettings};
}
function json(response,status,value){
  response.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  response.end(JSON.stringify(value));
}
async function body(request){
  let text='';
  for await(const part of request){
    if(text.length+part.length>2048)throw Error('Input too large');
    text+=part;
  }
  return JSON.parse(text);
}
export async function createArenaServer({assetRoot=path.join(root,'artifacts')}={}){
  const imported=await importedPack(assetRoot);
  const rooms=new Map();
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=new URL(req.url,'http://localhost').pathname;
      if(req.method==='GET'){
        if(pathname==='/options')return json(res,200,{roof:!!imported,worldSettings:imported?.settings.filter(s=>s.callee==='SetOriginColor_LUA')});
        let file;
        if(pathname==='/')file=path.join(root,'apps/arena/index.html');
        if(['/arena.js','/arena.css'].includes(pathname))file=path.join(root,'apps/arena',pathname.slice(1));
        if(pathname==='/roof.js')file=path.join(root,'dist/arena-roof.js');
        if(imported && /^\/pack\/(?:map\/scene\.glb|character\/rf-runtime\.glb|(?:map|character)\/textures\/[\w. -]+\.png)$/i.test(decodeURIComponent(pathname)))
          file=path.join(imported.pack,decodeURIComponent(pathname).slice(6));
        if(!file)return json(res,404,{error:'Unknown file'});
        const info=await stat(file);
        res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':info.size,'X-Content-Type-Options':'nosniff'});
        return await pipeline(createReadStream(file),res);
      }
      if(req.method!=='POST'||pathname!=='/match')return json(res,404,{error:'Unknown route'});
      if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host && req.headers.origin!=='https://'+req.headers.host)
        return json(res,403,{error:'Invalid origin'});
      if(req.headers['content-type']!=='application/json')return json(res,415,{error:'Expected JSON'});
      const msg=await body(req);
      if(msg.action==='create'){
        if(rooms.size>=64)return json(res,429,{error:'All rooms are busy'});
        if(!['practice','duel'].includes(msg.mode)||!['public','roof'].includes(msg.map)||(msg.map==='roof'&&!imported))
          return json(res,400,{error:'Invalid match selection'});
        const code=randomBytes(6).toString('hex'),token=randomBytes(24).toString('hex');
        const match=createMatch(msg.map==='roof'?imported.map:publicMap,msg.mode==='practice');
        rooms.set(code,{match,players:new Map([[token,'p1']]),last:Date.now(),seen:{p1:Date.now(),p2:Date.now()}});
        return json(res,201,{code,token,seat:'p1',view:match.view()});
      }
      const room=rooms.get(msg.code);
      if(!room)return json(res,404,{error:'Room expired or unknown'});
      if(msg.action==='join'){
        if(!room.match.join())return json(res,409,{error:'Room unavailable'});
        const token=randomBytes(24).toString('hex');
        room.players.set(token,'p2');room.last=Date.now();
        return json(res,200,{code:msg.code,token,seat:'p2',view:room.match.view()});
      }
      const seat=room.players.get(msg.token);
      if(!seat)return json(res,403,{error:'Unknown player'});
      if(msg.action!=='input')return json(res,400,{error:'Unknown action'});
      room.match.input(seat,msg.held,msg.pressed);
      room.last=room.seen[seat]=Date.now();
      return json(res,200,room.match.view());
    }catch(error){
      if(!res.headersSent)json(res,error.code==='ENOENT'?404:400,{error:error.code==='ENOENT'?'File unavailable':'Invalid request'});
      else res.destroy();
    }
  });
  const timer=setInterval(()=>{
    const now=Date.now();
    for(const [code,room] of rooms){
      if(now-room.last>60000){rooms.delete(code);continue;}
      for(const seat of ['p1','p2'])if(now-room.seen[seat]>500)room.match.input(seat,[],[]);
      room.match.tick();
    }
  },1000/60);
  timer.unref();server.once('close',()=>clearInterval(timer));
  return server;
}
export async function startArena(){
  const server=await createArenaServer();
  const {host, port} = listenOptions();
  server.listen(port,host,()=>console.log('Local arena: http://'+host+':'+server.address().port));
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await startArena();
