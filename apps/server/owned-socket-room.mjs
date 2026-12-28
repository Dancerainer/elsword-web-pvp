const fields=['id','pvpPresentation','pvpModifiers','onlineBuffs','pvpDead','pvpDisconnected','pvpInvincibleRemaining','pvpWhiteFlash'];

// A reconnect can leave one peer missing a different set of life templates.
// Always advance its own epoch ledger, even on a cache hit.
function lifeMask(data,epochs){
  let mask='';
  for(const actor of data.snapshot.actors){
    const epoch=data.ownership.actors[actor.id]?.epoch;
    if(epochs.get(actor.id)!==epoch){mask+='1';epochs.set(actor.id,epoch);}
    else mask+='0';
  }
  return mask;
}
function project(data,mask){
  const actors=data.snapshot.actors.map((actor,i)=>mask[i]==='1'?actor:
    Object.fromEntries(fields.filter(key=>Object.hasOwn(actor,key)).map(key=>[key,actor[key]])));
  return {...data,snapshot:{...data.snapshot,actors},owners:{},snapshotDelta:true};
}

/** Full life templates plus replaceable room fields. The coordinator expands
 * these into complete snapshots before the existing game entry point. */
export function compactOwnedSocketRoom(data,epochs){
  if(data.ownership?.mode!=='local-owner-v1')return {data,critical:!!data.events?.length};
  const mask=lifeMask(data,epochs);
  return {data:project(data,mask),critical:mask.includes('1')||!!data.events?.length};
}

/** Share one serialization per life mask for this synchronous broadcast only.
 * Each peer's token, generation and connection state remain independent. */
export function createOwnedRoomEncoder(data){
  const cache=new Map();
  return epochs=>{
    if(data.ownership?.mode!=='local-owner-v1')return {json:JSON.stringify(data),critical:!!data.events?.length};
    const mask=lifeMask(data,epochs);
    let json=cache.get(mask);
    if(json===undefined){
      json=JSON.stringify(project(data,mask));
      cache.set(mask,json);
    }
    return {json,critical:mask.includes('1')||!!data.events?.length};
  };
}

/** The worker sends the same snapshot for delivery and reconnect. Measure the
 * two extensions once and charge the original bytes twice. Combining nonempty
 * JSON objects replaces two braces with one comma. Never estimate the UTF-8
 * length of an escaped packet. Alternate drivers use full accounting. */
export function roomStateOutput(data,packets,recentActions,stateBytes){
  const message={kind:'event',type:'state',data:{__roomPackets:packets},seed:{recentActions}};
  const measured=Number.isSafeInteger(stateBytes)&&stateBytes>2
    &&!Object.hasOwn(data,'__roomPackets')&&!Object.hasOwn(data,'recentActions');
  const bytes=measured?Buffer.byteLength(JSON.stringify(message))+2*(stateBytes-1):undefined;
  message.data={...data,...message.data};
  message.seed={...data,...message.seed};
  return {message,bytes};
}
