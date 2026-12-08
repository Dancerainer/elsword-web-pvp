import {access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startArena} from './server.mjs';

const server=new URL('../server/dev-server.mjs',import.meta.url);
const assets=process.env.RF_ASSET_ROOT||fileURLToPath(new URL('../../artifacts',import.meta.url));
let full=true;
try{await access(path.join(assets,'native/manifest.json'));}
catch(error){if(error.code!=='ENOENT')throw error;full=false;}
if(full||process.env.RF_ASSET_ROOT){
  // Preserve the full server's CLI entry, configuration and account lifecycle.
  process.argv[1]=fileURLToPath(server);
  await import(server.href);
}else await startArena();
