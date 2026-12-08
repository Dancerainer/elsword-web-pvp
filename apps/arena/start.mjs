import path from 'node:path';
import {access,readFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const args=process.argv.slice(2);
if(args.length && (args.length!==2||args[0]!=='--client'))throw Error('Usage: node apps/arena/start.mjs [--client <desktop folder>]');
let assets=path.resolve(process.env.RF_ASSET_ROOT??path.join(root,'artifacts'));
if(args.length){
  let content=path.resolve(args[1]);
  try{await access(path.join(content,'client-manifest.json'));}catch{content=path.join(content,'resources','content');}
  const manifest=JSON.parse(await readFile(path.join(content,'client-manifest.json'),'utf8'));
  if(!manifest.assets||!Object.hasOwn(manifest.assets,'native/manifest.json'))throw Error('Incomplete full client manifest');
  assets=path.join(content,'assets');
  for(const [name,digest] of Object.entries(manifest.assets)){
    if(/[\\:\0]/.test(name)||name.split('/').some(s=>!s||s==='..'||s==='.')||!/^[a-f0-9]{64}$/.test(digest))throw Error('Invalid asset manifest');
    const hash=createHash('sha256');for await(const bytes of createReadStream(path.join(assets,name)))hash.update(bytes);
    if(hash.digest('hex')!==digest)throw Error('Damaged full client asset: '+name);
  }
}
try{await access(path.join(assets,'native/manifest.json'));}
catch{throw Error('Full twelve-class resources are missing. Use --client with an authorized full Web PvP package, or set RF_ASSET_ROOT to a prepared asset tree.');}
await access(path.join(root,'dist/game.js')).catch(()=>{throw Error('Build the web client first with pnpm build.');});
process.env.RF_ASSET_ROOT=assets;
process.env.RF_REQUIRE_FULL_ROSTER='1';
if(process.env.RF_RESOURCE_DELIVERY===undefined && ['127.0.0.1','localhost','::1'].includes(process.env.RF_HOST??'127.0.0.1'))process.env.RF_RESOURCE_DELIVERY='1';
const server=new URL('../server/dev-server.mjs',import.meta.url);
process.argv[1]=fileURLToPath(server);
await import(server.href);
