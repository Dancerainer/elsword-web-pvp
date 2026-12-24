import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const windows = {skip: process.platform !== 'win32'};
const host = 'operator@fixture';

async function fixture(t) {
  const parent = path.join(root, 'runtime', 'cloud-launcher-tests');
  await mkdir(parent, {recursive: true});
  const folder = await mkdtemp(path.join(parent, 'with spaces '));
  t.after(async () => {
    assert.equal(path.dirname(folder), parent);
    await rm(folder, {recursive: true, force: true});
  });
  await mkdir(path.join(folder, 'scripts'));
  for (const file of ['scripts/cloud-service.ps1', 'Start-Cloud-Server.bat', 'Stop-Cloud-Server.bat']) {
    await copyFile(path.join(root, file), path.join(folder, file));
  }

  // Restrict PATH to the mock and Windows PowerShell. No SSH configuration is inherited.
  const system = path.join(process.env.SystemRoot, 'System32');
  const shell = path.join(system, 'WindowsPowerShell', 'v1.0');
  const cmd = path.join(system, 'cmd.exe');
  await writeFile(path.join(folder, 'ssh.cmd'),
    '@echo off\r\necho %1\r\necho %2\r\necho %3\r\necho "%~4"\r\nexit /b 37\r\n');
  return (action, {batch = false, target = host, includeNginx = false} = {}) => {
    const args = batch
      ? ['/d', '/s', '/c', `""${path.join(folder, action + '-Cloud-Server.bat')}""`]
      : ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File',
        path.join(folder, 'scripts/cloud-service.ps1'), '-Action', action, ...(includeNginx ? ['-IncludeNginx'] : [])];
    const result = spawnSync(batch ? cmd : path.join(shell, 'powershell.exe'), args, {
      cwd: parent, encoding: 'utf8', windowsHide: true, windowsVerbatimArguments: batch, timeout: 20000,
      env: {SystemRoot: process.env.SystemRoot, ComSpec: cmd, PATH: folder + ';' + shell,
        PATHEXT: '.CMD;.EXE;.BAT', WEB_PVP_SSH_TARGET: target}
    });
    assert.ifError(result.error);
    return result;
  };
}

function assertSsh(result, command) {
  assert.equal(result.status, 37, 'Propagate the mock SSH exit code');
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), ['-t', '--', host, `"${command}"`]);
}

test('cloud shortcuts only operate on the game from a path with spaces', windows, async t => {
  const run = await fixture(t);
  assertSsh(run('Start', {batch: true}), 'sudo systemctl start rf-pvp && sudo systemctl is-active rf-pvp');
  assertSsh(run('Stop', {batch: true}), 'sudo systemctl stop rf-pvp && sudo systemctl show -p ActiveState --value rf-pvp');
});

test('explicit proxy management retains the original two-service commands', windows, async t => {
  const run = await fixture(t);
  assertSsh(run('Start', {includeNginx: true}),
    'sudo systemctl start nginx rf-pvp && sudo systemctl is-active nginx rf-pvp');
  assertSsh(run('Stop', {includeNginx: true}),
    'sudo systemctl stop rf-pvp nginx && sudo systemctl show -p ActiveState --value rf-pvp nginx');
});

test('invalid SSH targets fail before invoking the mock', windows, async t => {
  const run = await fixture(t);
  for (const target of ['', '-bad-option', 'invalid alias']) {
    const result = run('Stop', {target});
    assert.equal(result.status, 1);
    assert.match(result.stderr, /WEB_PVP_SSH_TARGET/);
    assert.equal(result.stdout, '');
  }
});
