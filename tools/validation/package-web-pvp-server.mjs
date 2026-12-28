/** Build the Windows server from a committed public tree, independent of the checkout's dist.
 * node tools/validation/package-web-pvp-server.mjs --commit <40 hex digits>
 *   --node <Windows x64 Node 24 exe> --out <new folder> [--verify-assets <prepared runtime>]
 *   [--expect-build <SHA-256 of the matching browser game.js>]
 * The build uses the installed, locked dev dependencies. Nothing is installed or published. */
import assert from 'node:assert/strict';
import {execFile,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createReadStream,realpathSync} from 'node:fs';
import {copyFile,lstat,mkdir,mkdtemp,readFile,readdir,realpath,rename,rm,symlink,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs,promisify} from 'node:util';

const project=fileURLToPath(new URL('../../',import.meta.url));
const run=promisify(execFile);
const command=async(file,args,cwd)=> (await run(file,args,{cwd,windowsHide:true,encoding:'utf8',maxBuffer:4*1024*1024})).stdout;
const sha256=async file=>{
  const hash=createHash('sha256');
  for await(const block of createReadStream(file))hash.update(block);
  return hash.digest('hex');
};
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const portableRoot='Web-PvP-Server';
const includes=[
  'LICENSE','package.json','pnpm-lock.yaml','apps/server','apps/web','packages','config','contracts',
  'apps/arena/roof.mjs','apps/arena/start.mjs','apps/arena/install-runtime.mjs','apps/arena/runtime-release.json',
  'apps/local-client/NODE-LICENSE.txt','apps/local-client/offline-entry.mjs','apps/local-client/update-contract.mjs',
  'tools/assets/character/sample_pose.mjs','tools/build-web.mjs','tools/validation/build-lobby-config-v45.mjs',
];
const entries=['apps/arena/start.mjs','apps/server/dev-server.mjs','apps/server/room-worker-entry.mjs','apps/server/offline-practice.mjs'];

export const launcher=[
  '@echo off','setlocal','cd /d "%~dp0" || exit /b 1',
  'set "WEB_PVP_HOST=127.0.0.1"','set "WEB_PVP_PUBLIC_ORIGIN="','set "RF_PUBLIC_ORIGIN="',
  'set "WEB_PVP_TRUST_LOOPBACK_PROXY=0"','set "WEB_PVP_RESOURCE_DELIVERY=1"',
  'set "WEB_PVP_ACCOUNT_ROOT=%~dp0runtime"','set "WEB_PVP_CLIENT_UPDATE_ROOT=%~dp0runtime\\client-updates"',
  'echo Wait for the listening message, then open the local address in your browser.',
  '"%~dp0bin\\node.exe" "%~dp0apps\\arena\\start.mjs"',
  'if errorlevel 1 (','  echo Server startup failed. See README.md for troubleshooting.','  pause','  exit /b 1',')',''
].join('\r\n');

function guide(commit,release,nodeVersion){
  const repo='https://github.com/Dancerainer/elsword-web-pvp';
  return `# web pvp server for Windows x64

## Play on this computer

1. Extract the entire ZIP into a new writable folder. Double-click **Start-Server.cmd**.
2. Keep the console open. When it reports the listening port, open [the lobby](http://127.0.0.1:4196/) in your browser. Use the displayed port if you configured another one.
3. Choose **Offline practice** or sign in with the player credentials generated in \`runtime/dev-player-account.json\`. Keep this folder and the admin credentials private.
4. Press Ctrl+C in the server console to stop. Back up your private runtime directory before replacing an installation.

Node.js ${nodeVersion} and the web build are bundled. No npm or compiler is needed. The launcher binds only to 127.0.0.1. For a remote deployment, read the [hosting guide](${repo}/blob/${commit}/docs/PUBLIC_ONLINE.md) and run \`bin\\node.exe apps\\arena\\start.mjs\` directly with your deployment settings. Protect your account directory and credentials.

## Game resources

The initial launch needs internet access and the Windows tar command. Allow about 2 GB free. The installer fetches the [pinned v11 runtime](${repo}/releases/tag/${release.tag}) in ${release.archives.length} archives and verifies the contents. Later starts reuse the cache. Retry an interrupted download by starting again. The game assets and reference-derived modules are distributed separately from this ZIP and are outside the project's MIT license.

To use existing files, open PowerShell in this folder and run one of these commands before starting the server.

- \`$env:WEB_PVP_ASSET_ROOT = 'D:\\Games\\WebPvP\\assets'\` selects an extracted runtime containing native/ and scene/.
- \`$env:WEB_PVP_RUNTIME_ARCHIVES = 'D:\\Games\\WebPvP\\archives'\` selects the folder of original compressed release archives for verified offline installation.

Then run \`.\\Start-Server.cmd\` in the same PowerShell window.

## Version and updates

[Source and build instructions](${repo}/tree/${commit}) are available at commit ${commit}. The file server-manifest.json identifies this server and browser build. This ZIP does not contain a desktop updater catalog, accounts, a TURN service or a public network configuration. For desktop updates, prepare a matching client update catalog separately.

See LICENSE, NODE-LICENSE.txt and notices/ for licenses and acknowledgments.
`;
}

// Only sources in the runtime graph or fingerprint inventory may cross from
// the frozen Git export. No installation directories or operator files.
export function validateSourcePath(name){
  const allowed=/^(?:(?:apps\/(?:server|web)|packages\/[\w-]+)\/[\w.-]+\.(?:mjs|js|json|css|html)|apps\/arena\/(?:start\.mjs|install-runtime\.mjs|runtime-release\.json)|apps\/local-client\/(?:offline-entry|update-contract)\.mjs|config\/[a-z]+-preset\.json|contracts\/[\w.-]+\.json|tools\/assets\/character\/sample_pose\.mjs)$/;
  if(!allowed.test(name)||/(?:^|\/)(?:\.|server-config\.json$|dev-accounts?\.json$|dev-player-account\.json$|client-manifest\.json$)/i.test(name)){
    throw Error('Unexpected runtime source: '+name);
  }
}

async function inventory(root){
  const files={};
  async function visit(prefix){
    for(const entry of (await readdir(path.join(root,prefix),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
      const name=prefix+entry.name;
      if(entry.isDirectory())await visit(name+'/');
      else if(entry.isFile())files[name]=await sha256(path.join(root,name));
      else throw Error('Non-regular package entry: '+name);
    }
  }
  await visit('');
  return files;
}

export async function verifyServerFiles(root,expected){
  const files=await inventory(root);
  assert.deepEqual(files,expected,'Unpacked files differ from the verified staging tree');
  const manifest=await json(path.join(root,'server-manifest.json'));
  delete files['server-manifest.json'];
  assert.deepEqual(manifest.files,files,'Server manifest is incomplete');
  assert.equal(manifest.buildSha256,files['dist/game.js'],'Browser build identity mismatch');
  return manifest;
}

// Build in a new export. Locally generated bundles, accounts and an operator's
// dist/deployment.json must never be candidates for inclusion.
async function buildFrozenSource({source,commit,nodeBinary}){
  await mkdir(source);
  const archive=path.join(path.dirname(source),'source.tar');
  const tree=await command('git',['ls-tree','-r','--format=%(objectmode)',commit,'--',...includes],project);
  if(!tree.trim()||tree.trim().split(/\r?\n/).some(v=>!['100644','100755'].includes(v)))throw Error('Expected regular source blobs');
  await command('git',['archive','--format=tar','--output='+archive,commit,...includes],project);
  await command('tar.exe',['-xf',archive,'-C',source],project);
  const before=await sha256(path.join(source,'contracts/lobby-config-v45.json'));
  const moduleDir=path.join(source,'node_modules');
  const dependencies=await realpath(path.join(project,'node_modules'));
  const lock=await readFile(path.join(source,'pnpm-lock.yaml'),'utf8');
  for(const module of ['@babylonjs/core','@babylonjs/loaders','esbuild']){
    const {version}=await json(path.join(dependencies,module,'package.json'));
    if(!lock.includes(module+'@'+version+':')&&!lock.includes("'"+module+'@'+version+"':")){
      throw Error('Use the frozen dependencies for '+module);
    }
  }
  await symlink(dependencies,moduleDir,'junction');
  try{
    await command(nodeBinary,['tools/build-web.mjs'],source);
    assert.equal(await sha256(path.join(source,'contracts/lobby-config-v45.json')),before,'Regenerate and commit the lobby data first');
    // esbuild records the actual Node module graph, including JSON imports
    // outside the program fingerprint. Only original source files ship here.
    const {build}=await import('esbuild');
    const {metafile}=await build({absWorkingDir:source,entryPoints:entries,platform:'node',format:'esm',target:'node24',
      bundle:true,write:false,metafile:true,outdir:'dist'});
    return {dependencies,inputs:Object.keys(metafile.inputs)};
  }finally{await unlink(moduleDir);}
}

async function stagePackage({source,stage,commit,nodeBinary,nodeVersion,dependencies,inputs,expectBuild}){
  const {fingerprintHostProgram}=await import(pathToFileURL(path.join(source,'packages/combat-assets/program-fingerprint.mjs')));
  const fingerprint=await fingerprintHostProgram({root:source});
  const paths=new Set([...fingerprint.files.map(row=>row.file),...inputs,
    'apps/web/index.html','apps/web/login.css','contracts/milestones.json']);
  const send=async(file,relative)=>{
    const target=path.join(stage,relative);
    if(!(await lstat(file)).isFile())throw Error('Expected a regular input: '+relative);
    await mkdir(path.dirname(target),{recursive:true});
    await copyFile(file,target);
  };
  for(const name of paths){
    validateSourcePath(name);
    await send(path.join(source,name),name);
  }
  for(const name of await readdir(path.join(source,'dist'))){
    if(/^(?:game\.css|game\.js|[\w.-]+-[A-Z0-9]{8}\.js)$/.test(name)){
      await send(path.join(source,'dist',name),'dist/'+name);
    }
  }
  await send(path.join(source,'LICENSE'),'LICENSE');
  await send(path.join(source,'apps/local-client/NODE-LICENSE.txt'),'NODE-LICENSE.txt');
  for(const module of ['core','loaders']){
    await send(path.join(dependencies,'@babylonjs',module,'license.md'),'notices/babylon-'+module+'-license.md');
  }
  await send(path.join(dependencies,'@babylonjs/core/NOTICE.md'),'notices/babylon-NOTICE.md');
  await send(path.join(dependencies,'esbuild/LICENSE.md'),'notices/esbuild-LICENSE.md');
  await send(nodeBinary,'bin/node.exe');
  const release=await json(path.join(stage,'apps/arena/runtime-release.json'));
  await writeFile(path.join(stage,'README.md'),guide(commit,release,nodeVersion));
  await writeFile(path.join(stage,'Start-Server.cmd'),launcher);
  const files=await inventory(stage);
  const buildSha256=files['dist/game.js'];
  assert.ok(buildSha256&&files['dist/game.css'],'Missing browser build');
  if(expectBuild)assert.equal(buildSha256,expectBuild,'Desktop and server browser builds differ');
  const host=await fingerprintHostProgram({root:stage});
  assert.deepEqual(host,fingerprint,'Incomplete host program inventory');
  const manifest={schemaVersion:1,sourceCommit:commit,buildSha256,hostProgramSha256:host.sha256,
    nodeVersion,runtimeTag:release.tag,runtimeTreeSha256:release.treeSha256,files};
  await writeFile(path.join(stage,'server-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return {...files,'server-manifest.json':await sha256(path.join(stage,'server-manifest.json'))};
}

async function checkService(root,assets,buildSha256){
  // Directly run the archived executable and entry point, with only a temporary
  // local account store. Do not inherit a listener, proxy, account or secret.
  await lstat(path.join(assets,'native/manifest.json'));
  const child=spawn(path.join(root,'bin/node.exe'),['apps/arena/start.mjs'],{
    cwd:root,windowsHide:true,stdio:['ignore','pipe','inherit'],
    env:{SystemRoot:process.env.SystemRoot,WEB_PVP_ASSET_ROOT:path.resolve(assets),WEB_PVP_PORT:'0'}
  });
  const closed=once(child,'close');
  let timeout;
  try{
    const port=await new Promise((resolve,reject)=>{
      let lines='';
      timeout=setTimeout(()=>reject(Error('Portable server start timed out')),120000);
      child.on('error',reject);
      child.once('close',()=>reject(Error('Portable server exited before listening')));
      child.stdout.on('data',chunk=>{
        lines+=chunk;
        const match=/web pvp listening on 127\.0\.0\.1 port (\d+)/.exec(lines);
        if(match)resolve(Number(match[1]));
      });
    });
    clearTimeout(timeout);
    const request=(url,options={})=>fetch('http://127.0.0.1:'+port+url,{redirect:'error',signal:AbortSignal.timeout(30000),...options});
    const loginPage=await request('/');
    assert.ok(loginPage.ok&&(await loginPage.text()).includes('login-form'),'Login page missing');
    const {username,password}=await json(path.join(root,'runtime/dev-player-account.json'));
    const login=await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
    assert.ok(login.ok&&(await login.json()).role==='player','Player login failed');
    const headers={cookie:login.headers.get('set-cookie').split(';')[0]};
    const get=async(url,method='GET')=>{
      const response=await request(url,{headers,method});
      assert.ok(response.ok,url+' returned '+response.status);
      return response;
    };
    const session=await (await get('/api/session')).json();
    assert.equal(session.buildVersion,buildSha256);
    assert.equal(Object.values(session.professions).filter(Boolean).length,12);
    const status=await (await get('/api/online/status')).json();
    assert.ok(status.available&&status.maps.length>0,'Matchmaking is unavailable');
    const game=await (await get('/game/game.js')).arrayBuffer();
    assert.equal(createHash('sha256').update(new Uint8Array(game)).digest('hex'),buildSha256);
    const native=await (await get('/assets/native/manifest.json')).json();
    assert.equal(native.runtimeVersion,'original-source-functions-v11');
    assert.equal((await request('/api/client-update')).status,404,'Unexpected desktop update catalog');
    assert.ok((await (await get('/api/logout','POST')).json()).ok);
    return {loopback:true,playerLogin:true,professions:12,maps:status.maps.length,gameVerified:true,asset:native.runtimeVersion,logout:true};
  }finally{
    clearTimeout(timeout);
    if(child.exitCode===null)child.kill();
    await closed;
  }
}

export async function packageServer({commit,nodeBinary,out,verifyAssets,expectBuild}){
  assert.equal(process.platform,'win32','Build this ZIP on Windows');
  assert.match(commit,/^[0-9a-f]{40}$/,'Provide the full public source commit');
  if(expectBuild)assert.match(expectBuild,/^[0-9a-f]{64}$/);
  nodeBinary=path.resolve(nodeBinary);
  const nodeVersion=(await command(nodeBinary,['-p',"process.platform+' '+process.arch+' '+process.version"],project)).trim();
  assert.match(nodeVersion,/^win32 x64 v24\.\d+\.\d+$/,'Expected Node 24 for Windows x64');
  const resolved=(await command('git',['rev-parse','--verify',commit+'^{commit}'],project)).trim();
  assert.equal(resolved,commit);
  const destination=path.resolve(out);
  await mkdir(path.dirname(destination),{recursive:true});
  await mkdir(destination); // Require a new directory. Never replace an existing release.
  const scratch=await mkdtemp(path.join(destination,'.package-'));
  const source=path.join(scratch,'source'),stage=path.join(scratch,portableRoot);
  const filename='web-pvp-server-win-x64-'+commit.slice(0,12)+'.zip';
  const archive=path.join(scratch,filename);
  try{
    const build=await buildFrozenSource({source,commit,nodeBinary});
    const expected=await stagePackage({source,stage,commit,nodeBinary,nodeVersion:nodeVersion.split(' ')[2],expectBuild,...build});
    await command('tar.exe',['-a','-cf',archive,portableRoot],scratch);
    const members=(await command('tar.exe',['-tf',archive],scratch)).split(/\r?\n/).filter(Boolean);
    const files=members.filter(name=>!name.endsWith('/'));
    assert.deepEqual(files.sort(),Object.keys(expected).map(name=>portableRoot+'/'+name).sort(),'Unexpected or duplicate ZIP member');
    const unpacked=path.join(scratch,'verification');
    await mkdir(unpacked);
    await command('tar.exe',['-xf',archive,'-C',unpacked],scratch);
    const root=path.join(unpacked,portableRoot);
    const {files:inventoryFiles,...identity}=await verifyServerFiles(root,expected);
    const smoke=verifyAssets?await checkService(root,verifyAssets,identity.buildSha256):null;
    const digest=await sha256(archive);
    const receipt={...identity,filename,bytes:(await lstat(archive)).size,sha256:digest,
      verifiedFiles:Object.keys(inventoryFiles).length+1,smoke};
    await writeFile(path.join(destination,filename+'.sha256'),digest+'  '+filename+'\n');
    await writeFile(path.join(destination,filename+'.json'),JSON.stringify(receipt,null,2)+'\n');
    await rename(archive,path.join(destination,filename));
    return receipt;
  }finally{
    // Only remove the unique scratch directory created above. Never traverse
    // the dependency junction, even if setup or cleanup failed.
    const modules=await lstat(path.join(source,'node_modules')).catch(e=>{if(e.code!=='ENOENT')throw e;});
    if(!modules&&path.dirname(scratch)===destination)await rm(scratch,{recursive:true,force:true,maxRetries:3});
  }
}

if(process.argv[1]&&pathToFileURL(realpathSync(process.argv[1])).href===import.meta.url){
  const {values}=parseArgs({options:{commit:{type:'string'},node:{type:'string'},out:{type:'string'},
    'verify-assets':{type:'string'},'expect-build':{type:'string'}}});
  if(!values.commit||!values.node||!values.out)throw Error('Usage: --commit <full commit> --node <node.exe> --out <new directory> [--verify-assets <directory>] [--expect-build <SHA-256>]');
  const result=await packageServer({commit:values.commit,nodeBinary:values.node,out:values.out,
    verifyAssets:values['verify-assets'],expectBuild:values['expect-build']});
  console.log(JSON.stringify(result,null,2));
}
