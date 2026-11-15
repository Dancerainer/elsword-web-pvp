import {normalizeIceServers} from '../../packages/online/rtc-config.mjs';

/** Refresh before new peer construction without disturbing healthy ICE. */
export function createIceServerRefresh({iceServers=[],refreshAfterMs=null,refreshInitially=false,load,clock=()=>performance.now()}={}){
  const validDelay=value=>Number.isFinite(value)&&value>=1000&&value<=86400000;
  if(refreshAfterMs!==null&&(!validDelay(refreshAfterMs)||typeof load!=='function'))throw Error('invalid-ice-refresh');
  let servers=normalizeIceServers(iceServers),refreshAt=refreshAfterMs===null?Infinity:clock()+(refreshInitially?0:refreshAfterMs),flight=null;
  const metrics={refreshes:0,failures:0};
  return {
    get(){
      if(flight)return flight.then(normalizeIceServers);
      if(clock()<refreshAt)return Promise.resolve(normalizeIceServers(servers));
      flight=(async()=>{
        try{
          const value=await Promise.resolve().then(load),next=normalizeIceServers(value.rtcIceServers);
          if(value.rtcIceRefreshAfterMs!==undefined&&!validDelay(value.rtcIceRefreshAfterMs))throw Error('invalid-ice-refresh');
          servers=next;refreshAt=value.rtcIceRefreshAfterMs===undefined?Infinity:clock()+value.rtcIceRefreshAfterMs;
          metrics.refreshes++;
        }catch{metrics.failures++;refreshAt=clock()+5000;}
        finally{flight=null;}
        return normalizeIceServers(servers);
      })();
      return flight.then(normalizeIceServers);
    },
    performance:()=>({...metrics,pending:flight!==null,refreshInMs:Number.isFinite(refreshAt)?Math.max(0,refreshAt-clock()):null}),
  };
}
