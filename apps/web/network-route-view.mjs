const latency=value=>Number.isFinite(value)&&value>=0?Math.round(value):null;

/** ICE relay is TURN. `direct` in connectivity means a usable non-TURN
 * route, so it must never be required when identifying a TURN candidate. */
export function networkRouteRows(peers=[],transport={}){
  const relay=()=>({kind:'relay',label:'Server relay',latencyMs:latency(transport.socketAckP50Ms),latencyLabel:'ACK'});
  if(!peers.length)return [relay()];
  return peers.map(peer=>{
    if(!peer.dataUsable||peer.pathArrival?.relayPreferred)return relay();
    if(!['direct','relay'].includes(peer.route))return {kind:'unknown',label:'Checking RTC route',latencyMs:null,latencyLabel:'RTT'};
    return {kind:peer.route==='relay'?'turn':'direct',label:peer.route==='relay'?'TURN':'P2P',
      latencyMs:latency(peer.roundTripTimeMs),latencyLabel:'RTT'};
  });
}

export function createNetworkRouteView({host,document=host.ownerDocument}={}){
  const output=document.createElement('output');output.className='network-route-readout';output.hidden=true;
  output.setAttribute('aria-label','Match network route');host.append(output);
  return {update({visible=false,peers=[],transport={}}={}){
    output.hidden=!visible;if(!visible)return;
    const rows=networkRouteRows(peers,transport);
    output.replaceChildren(...rows.map((row,index)=>{
      const item=document.createElement('span');item.dataset.route=row.kind;
      item.textContent=`${peers.length>1?`${index+1} `:''}${row.label}${row.latencyMs===null?'':` ${row.latencyLabel} ${row.latencyMs}ms`}`;
      return item;
    }));
    output.title='P2P / TURN identifies the selected ICE route. Server relay ACK measures upload acknowledgment, not player-to-player RTT. The server may still provide synchronization data.';
  },dispose(){output.remove();}};
}
