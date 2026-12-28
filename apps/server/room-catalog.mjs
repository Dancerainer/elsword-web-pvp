/** Trusted parent-to-child launch data only. Never decode network input here.
 * Profiles are installed once with the same rules as the full simulation.
 * An isolated child materializes only referenced professions, including a
 * late cross-class reference. V8 preserves signed zero and shared subtrees.
 * Nothing serialized here is persisted or used as a release fingerprint. */
import {serialize,deserialize} from 'node:v8';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {prepareSimulationProfile} from '../../packages/combat-core/index.mjs';
import {createNativeRuntime} from '../../packages/native-source/runtime.mjs';

export function compileRoomCatalog(assets){
  const rules=Object.entries(assets.profiles).map(([id,profile])=>{
    const installed=prepareSimulationProfile(id,profile,assets.commonBuffs);
    // Only Simulation.step reads these movement curves. Keep clips, timings,
    // original declarations and every rule used for validation or respawn.
    for(const state of Object.values(installed.states))delete state.rootMotion;
    return {id,profileId:profile.profileId,data:deflateRawSync(serialize(installed),{level:1})};
  });
  const {presets,roomNative,commonBuffs}=assets;
  return ({map,versions})=>({
    rules,presets,roomNative,map,versions,commonBuffVersion:commonBuffs?.targetVersion??null,
  });
}

export function openRoomRules(rules){
  const profiles={},profileIds={};
  for(const {id,profileId,data} of rules){
    profileIds[id]=profileId;
    Object.defineProperty(profiles,id,{configurable:true,enumerable:true,get(){
      const value=deserialize(inflateRawSync(data));
      if(value.profileId!==profileId)throw Error('room-profile-identity-mismatch');
      Object.defineProperty(profiles,id,{value,enumerable:true});
      return value;
    }});
  }
  return {profiles,profileIds};
}

export async function openRoomCatalog({rules,presets,roomNative,map,versions,commonBuffVersion}){
  const roomRules=openRoomRules(rules);
  const {manifest,binaries}=roomNative;
  const native=await createNativeRuntime({map,manifest,loadBinary:file=>binaries[file]});
  return {roomRules,profile:roomRules.profiles.RF,preset:presets.RF,presets,
    commonBuffs:{targetVersion:commonBuffVersion},map,versions,native};
}
