import {listenOnSafePort} from '../../tools/validation/browser-gm-remote-v34-analysis.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createDevServer} from '../../apps/server/dev-server.mjs';
import {createTurnCredentials,createTurnIceConfig,turnOptionsFromEnvironment} from '../../apps/server/turn-credentials.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const turn={urls:['turn:turn.example.invalid:3478?transport=udp','turns:turn.example.invalid:5349?transport=tcp'],secret:'fixture-secret'};
const stun=[{urls:['stun:stun.example.invalid:3478']}];
test('TURN expiration and HMAC match an independently calculated .NET SHA1 vector',()=>{
 const issuer=createTurnCredentials({secret:'fixture-secret',now:()=>1700000000123});
 assert.deepEqual(issuer.issue('session-tag'),{username:'1700000600:session-tag',credential:'vIYx0J0uLJ7mNmamJ4adlpNiJyg='});
 assert.throws(()=>issuer.issue('account:injection'),/invalid-turn-tag/);
});

test('optional TURN preserves the static policy and validates the merged startup policy',()=>{
 assert.deepEqual(createTurnIceConfig({iceServers:stun}).issue(),{rtcIceServers:stun});
 const value=createTurnIceConfig({iceServers:stun,turn,now:()=>1700000000000}).issue('random-tag');
 assert.equal(value.rtcIceServers.length,2);assert.equal(value.rtcIceRefreshAfterMs,480000);
 assert.ok(!JSON.stringify(value).includes('fixture-secret'));
 for(const bad of [{...turn,urls:['stun:invalid']},{...turn,ttlSeconds:59},{...turn,ttlSeconds:Infinity},{...turn,secret:''}])
  assert.throws(()=>createTurnIceConfig({turn:bad}));
 assert.throws(()=>createTurnIceConfig({iceServers:Array(8).fill(stun[0]),turn}),/invalid-rtc-ice-servers/);
 assert.deepEqual(turnOptionsFromEnvironment({}),null);
 assert.throws(()=>turnOptionsFromEnvironment({RF_RTC_TURN_URLS:'[]'}),/incomplete-turn-config/);
 assert.throws(()=>turnOptionsFromEnvironment({RF_RTC_TURN_URLS:'bad',RF_RTC_TURN_SECRET:'fixture'}),/invalid-turn-urls/);
});

async function fixture(t,options={}){
 const output=path.join(root,'artifacts/netcode-review/tests');await mkdir(output,{recursive:true});
 const accountRoot=await mkdtemp(path.join(output,'server-'));
 const credential={username:'netcode-player',password:'synthetic-fixture-password',role:'player'};
 const ctx=await createDevServer({root,accountRoot,credentials:credential,additionalCredentials:[],roomWorkers:false,
  driverFactory:async()=>{throw Error('match is not part of this fixture');},rtcIceServers:stun,...options});
 await listenOnSafePort(ctx.server);
 t.after(async()=>{ctx.closeStreams();ctx.online.close();ctx.server.closeAllConnections();await new Promise(resolve=>ctx.server.close(resolve));
  assert.ok(path.resolve(accountRoot).startsWith(path.resolve(output)+path.sep));await rm(accountRoot,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+ctx.server.address().port;let cookie;
 const request=async(url,options={})=>fetch(base+url,{...options,headers:{...(cookie?{Cookie:cookie}:{}),...options.headers}});
 const login=async()=>{const response=await request('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credential)});
  assert.equal(response.status,200);cookie=response.headers.get('set-cookie').split(';')[0];};
 return {ctx,request,login};
}

test('authenticated ICE endpoint issues renewable anonymous credentials with a bounded request rate',async t=>{
 let now=1700000000000;const f=await fixture(t,{rtcTurn:turn,now:()=>now});
 assert.equal((await f.request('/api/online/ice')).status,401);await f.login();
 const session=await (await f.request('/api/session')).json();
 const first=await (await f.request('/api/online/ice')).json();assert.deepEqual(session.rtcIceServers,first.rtcIceServers);
 const tag=first.rtcIceServers[1].username.split(':')[1];assert.match(tag,/^[0-9a-f]{32}$/);
 assert.ok(!JSON.stringify(first).includes('netcode-player'));assert.ok(!JSON.stringify(first).includes(turn.secret));
 now+=480000;const fresh=await (await f.request('/api/online/ice')).json();
 assert.notEqual(fresh.rtcIceServers[1].credential,first.rtcIceServers[1].credential);
 assert.equal(fresh.rtcIceServers[1].username.split(':')[1],tag);
 for(let i=0;i<9;i++)assert.equal((await f.request('/api/online/ice')).status,200);
 assert.equal((await f.request('/api/online/ice')).status,429);
 now+=60000;assert.equal((await f.request('/api/online/ice')).status,200);
});

test('session ICE remains identical when TURN is disabled',async t=>{
 const f=await fixture(t);await f.login();const session=await (await f.request('/api/session')).json();
 assert.deepEqual(session.rtcIceServers,stun);assert.equal(Object.hasOwn(session,'rtcIceRefreshAfterMs'),false);
 assert.deepEqual(await (await f.request('/api/online/ice')).json(),{rtcIceServers:stun});
});

test('invalid relay timing is rejected before a server starts',async()=>{
 for(const relayPacerIntervalMs of [0,15,101,NaN,Infinity])await assert.rejects(createDevServer({relayPacerIntervalMs}),/invalid-owned-relay-pacer-interval/);
 for(const relayPacerMode of ['','fast',true,null])await assert.rejects(createDevServer({relayPacerMode}),/invalid-owned-relay-pacer-mode/);
});
