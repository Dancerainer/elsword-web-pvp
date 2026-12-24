import {createHmac} from 'node:crypto';
import {serverSetting} from './environment.mjs';
import {normalizeIceServers} from '../../packages/online/rtc-config.mjs';

/** coturn REST credentials. The shared secret stays on the server. */
export function createTurnCredentials({secret,ttlSeconds=600,now=Date.now}={}){
  if(typeof secret!=='string'||secret.length<1||secret.length>4096||!Number.isSafeInteger(ttlSeconds)
    ||ttlSeconds<60||ttlSeconds>86400||typeof now!=='function')throw Error('invalid-turn-config');
  return {issue(tag){
    if(typeof tag!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(tag))throw Error('invalid-turn-tag');
    const seconds=Math.floor(now()/1000);
    if(!Number.isSafeInteger(seconds)||seconds<0)throw Error('invalid-turn-clock');
    const username=`${seconds+ttlSeconds}:${tag}`;
    return {username,credential:createHmac('sha1',secret).update(username).digest('base64')};
  }};
}

export function createTurnIceConfig({iceServers=[],turn=null,now=Date.now}={}){
  const base=normalizeIceServers(iceServers);
  if(turn===null)return {issue:()=>({rtcIceServers:normalizeIceServers(base)})};
  const {urls,secret,ttlSeconds=600}=turn;
  if(!Array.isArray(urls)||!urls.length||urls.some(url=>typeof url!=='string'||!/^turns?:/.test(url)))throw Error('invalid-turn-urls');
  const issuer=createTurnCredentials({secret,ttlSeconds,now});
  normalizeIceServers([...base,{urls,...issuer.issue('x'.repeat(64))}]);
  return {issue(tag){
    return {rtcIceServers:normalizeIceServers([...base,{urls,...issuer.issue(tag)}]),
      rtcIceRefreshAfterMs:Math.floor(ttlSeconds*1000*.8)};
  }};
}

export function turnOptionsFromEnvironment(env=process.env){
  const rawUrls = serverSetting('RTC_TURN_URLS', env);
  const secret = serverSetting('RTC_TURN_SECRET', env);
  if (!rawUrls && !secret) return null;
  if (!rawUrls || !secret) throw Error('incomplete-turn-config');
  let urls;
  try { urls = JSON.parse(rawUrls); } catch { throw Error('invalid-turn-urls'); }
  return {urls, secret, ttlSeconds: Number(serverSetting('RTC_TURN_TTL_SECONDS', env) ?? 600)};
}
