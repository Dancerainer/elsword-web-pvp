import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {launcher,validateSourcePath,verifyServerFiles} from '../../tools/validation/package-web-pvp-server.mjs';

test('server archive permits public runtime sources and excludes deployment data',()=>{
  for(const valid of ['apps/arena/start.mjs','apps/arena/runtime-release.json','apps/web/login.css',
    'apps/server/room-worker-entry.mjs','apps/local-client/offline-entry.mjs','contracts/milestones.json',
    'packages/combat-core/rf-profile.json','config/lk-preset.json','tools/assets/character/sample_pose.mjs']){
    assert.doesNotThrow(()=>validateSourcePath(valid),valid);
  }
  for(const invalid of ['../runtime/dev-player-account.json','runtime/dev-account.json','apps/server/.env',
    'apps/server/server-config.json','apps/server/dev-account.json','apps/web/client-manifest.json',
    'apps/local-client/client.mjs','config/operator.json','dist/deployment.json','a/../../etc',
    'contracts/../production.json','apps/server/secret.key','contracts/.hidden.json','apps/web/game.js.map',
    'apps/server/file.mjs:stream','packages/online/user.pem','.git/config','node_modules/esbuild/index.js']){
    assert.throws(()=>validateSourcePath(invalid),/Unexpected runtime source/,invalid);
  }
});

test('portable launcher selects the bundled runtime on loopback and keeps private data separate',()=>{
  assert.match(launcher,/set "WEB_PVP_HOST=127\.0\.0\.1"/);
  assert.ok(launcher.includes('"%~dp0bin\\node.exe" "%~dp0apps\\arena\\start.mjs"'));
  assert.ok(launcher.includes('set "WEB_PVP_ACCOUNT_ROOT=%~dp0runtime"'));
  assert.doesNotMatch(launcher,/0\.0\.0\.0|pnpm|npm install|WEB_PVP_ASSET_ROOT=|WEB_PVP_RUNTIME_ARCHIVES=/i);
  assert.doesNotMatch(launcher,/(?<!\r)\n/);
});

test('ZIP verification detects changed, missing, unexpected and incompletely inventoried members',async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'web-pvp-test-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const sha=value=>createHash('sha256').update(value).digest('hex');
  const bundle='export const build=1;';
  const game=path.join(root,'dist/game.js'),receipt=path.join(root,'server-manifest.json');
  const files={'dist/game.js':sha(bundle)};
  const manifest=JSON.stringify({files,buildSha256:files['dist/game.js']});
  const expected={...files,'server-manifest.json':sha(manifest)};
  await mkdir(path.dirname(game));
  await writeFile(receipt,manifest);
  await assert.rejects(verifyServerFiles(root,expected),/Unpacked files differ/);
  await writeFile(game,bundle);
  assert.deepEqual(await verifyServerFiles(root,expected),JSON.parse(manifest));
  await writeFile(game,'changed');
  await assert.rejects(verifyServerFiles(root,expected),/Unpacked files differ/);
  await writeFile(game,bundle);
  await writeFile(path.join(root,'extra'),'x');
  await assert.rejects(verifyServerFiles(root,expected),/Unpacked files differ/);
  await assert.rejects(verifyServerFiles(root,{...expected,extra:sha('x')}),/Server manifest is incomplete/);
});
