export function offlineEntry(parent,options){
  let opening=null;
  let closed=false;
  parent.once('close',()=>{
    closed=true;
    opening?.then(host=>host.close()).catch(()=>{});
  });
  return async(req,res)=>{
    const address=parent.address();
    const names=['127.0.0.1','localhost','[::1]'];
    if(req.method!=='GET'||!address||!['127.0.0.1','::1'].includes(address.address)||
      !names.some(name=>req.headers.host===name+':'+address.port)||req.headers['x-forwarded-for']||req.headers.forwarded){
      res.writeHead(403);return res.end();
    }
    if(!opening){
      opening=(async()=>{
        const {createOfflinePractice}=await import('../server/offline-practice.mjs');
        const host=await createOfflinePractice({...options,returnOrigin:'http://'+req.headers.host});
        if(closed)throw Error('Practice host closed');
        await new Promise((resolve,reject)=>{host.server.once('error',reject);host.server.listen(0,'127.0.0.1',resolve);});
        return host;
      })().catch(error=>{opening=null;throw error;});
    }
    try{
      const host=await opening;
      res.writeHead(303,{Location:'http://127.0.0.1:'+host.server.address().port+'/', 'Cache-Control':'no-store'});res.end();
    }catch{res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});res.end('Full local practice resources are unavailable.');}
  };
}
