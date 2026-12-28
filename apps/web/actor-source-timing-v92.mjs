// Explicit source-time snapshot for renderer-private FX clones only. Default
// actor views retain their independently mutable Maps. The opaque handle never
// exposes a writable Map, and one view's disposal cannot clear another's data.
const snapshots=new WeakMap();
export function actorTimingMaps(sourcePose){
  return {
    durations:new Map((sourcePose?.clips||[]).map(clip=>[clip.name,
      clip.durationSeconds??Math.max(...clip.tracks.flatMap(track=>['translation','rotation','scale'].map(k=>track[k].times.at(-1))))])),
    playback:new Map((sourcePose?.clips||[]).map(clip=>[clip.name,clip.nativePlaybackField])),
  };
}
const readOnly=map=>Object.freeze({get:key=>map.get(key),has:key=>map.has(key),get size(){return map.size;}});
export function createPrivateActorTiming(sourcePose){
  const maps=actorTimingMaps(sourcePose),handle=Object.freeze({});
  snapshots.set(handle,Object.freeze({sourcePose,durations:readOnly(maps.durations),playback:readOnly(maps.playback)}));return handle;
}
export function privateActorTiming(handle,sourcePose){
  const value=snapshots.get(handle);
  if(!value||value.sourcePose!==sourcePose)throw new TypeError('Private actor timing source mismatch');
  return value;
}
